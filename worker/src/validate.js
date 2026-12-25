/* ============================================================
   사주서당 실시간 API Worker — 생성 결과 검증
   · 유료 05~12장: 요청한 장 전부 · 번호 일치 · 본문 길이 · 필수 필드 · 금지어
   · <b> 강조는 한 장에 2번까지 — 초과분은 재작성 대신 태그만 벗겨 평문으로 되돌린다
   · 띠별 한 줄: 50개 전부 · 항목 일치 · 문장 길이 · 중복 · 금지어
   · 금지어가 걸리면 problems 를 돌려주고 호출부가 1회 재작성한다.
     재작성 뒤(allowSoften=true)에도 '확정·절대·반드시·무조건'만 남았으면
     502 대신 가볍게 완곡 표현으로 바꿔 통과시킨다(경고 로그용 softened 반환).
     문두·접속형 AI 티 표현('결론적으로·요약하자면·종합하면·분석 결과·데이터상·당신의 사주는')만
     남았을 때도 지우거나 자연스러운 말로 바꿔 통과시킨다(cleanAiTic).
     보장·치료·투자 추천 같은 위험 단어나 다른 문제가 섞였으면 그대로 실패.
   ============================================================ */

import { cleanPlain, sanitizeHtml, stripTags } from './util.js';
import { scanForbidden, onlySoftenable, softenAssertions, cleanAiTic } from './prompts.js';

/* 완화 = 단정 표현을 완곡하게 + 문두·접속형 AI 티 표현 정리 */
function softenText(text) {
  return cleanAiTic(softenAssertions(text));
}

export const MAX_BOLD_PER_CHAPTER = 2;
export const SHORT_NOTE_CHARS = 350;   /* 프롬프트 목표(500~900자)에 한참 못 미치는 장을 로그용으로 표시(실패 아님) */
export const MIN_BODY_CHARS = 80;

/* <b>…</b> 강조가 max 쌍을 넘으면 앞의 max 쌍만 남기고 나머지는 태그를 벗긴다(글자는 유지).
   짝이 맞지 않는 <b>/</b> 도 같은 규칙으로 처리한다. */
export function limitBoldTags(html, max) {
  max = max == null ? MAX_BOLD_PER_CHAPTER : max;
  var s = String(html == null ? '' : html);
  var kept = 0;
  var stack = [];
  return s.replace(/<\s*(\/?)\s*(?:b|strong)\s*>/gi, function (m, close) {
    if (!close) {
      if (kept < max) { kept++; stack.push(true); return '<b>'; }
      stack.push(false);
      return '';
    }
    var keep = stack.length ? stack.pop() : false;
    return keep ? '</b>' : '';
  });
}

export function validateInterpretOutput(parsed, wantedChapters, opts) {
  opts = opts || {};
  var allowSoften = !!opts.allowSoften;
  var problems = [];
  var short = [];
  var softened = [];
  var list = parsed && Array.isArray(parsed.chapters) ? parsed.chapters : null;
  if (!list) return { ok: false, problems: ['chapters 배열 없음'], chapters: [], short: [], softened: [] };

  var byNo = new Map();
  list.forEach(function (item) {
    if (!item || typeof item !== 'object') return;
    var no = Number(item.num != null ? item.num : item.no);
    if (!Number.isInteger(no)) return;
    if (!byNo.has(no)) byNo.set(no, item);
  });

  var out = [];
  wantedChapters.forEach(function (want) {
    var item = byNo.get(want.no);
    if (!item) { problems.push('누락:' + want.no + '장'); return; }
    var rawBody = String(item.body == null ? '' : item.body);
    var body = limitBoldTags(sanitizeHtml(rawBody, 3200), MAX_BOLD_PER_CHAPTER);
    var highlight = cleanPlain(item.highlight, 80);
    var action = cleanPlain(item.action, 80);
    var evidence = cleanPlain(item.evidence, 110);
    var plain = stripTags(body);

    var hits = scanForbidden([plain, highlight, action, evidence].join('\n'));
    /* 재작성 1회 뒤에도 사소한 단정 표현·문두 AI 티 표현만 남았으면 완화해 통과시킨다 */
    if (allowSoften && onlySoftenable(hits)) {
      var before = hits.slice();
      body = softenText(body);
      highlight = cleanPlain(softenText(highlight), 80);
      action = cleanPlain(softenText(action), 80);
      evidence = cleanPlain(softenText(evidence), 110);
      plain = stripTags(body);
      var after = scanForbidden([plain, highlight, action, evidence].join('\n'));
      if (after.length === 0) softened.push(want.no + ':' + before.join(','));
      hits = after;
    }

    if (plain.length < MIN_BODY_CHARS) problems.push('본문 짧음:' + want.no + '장');
    if (plain.length > 1400) problems.push('본문 김:' + want.no + '장');
    if (!/<p[\s>]/i.test(rawBody)) problems.push('문단 태그 없음:' + want.no + '장');
    if (!highlight) problems.push('highlight 없음:' + want.no + '장');
    if (!action) problems.push('action 없음:' + want.no + '장');
    if (!evidence) problems.push('evidence 없음:' + want.no + '장');
    if (hits.length) problems.push('금지어(' + hits.join(',') + '):' + want.no + '장');

    if (plain.length < SHORT_NOTE_CHARS) short.push(want.no);

    out.push({
      no: want.no,
      num: want.no,
      title: want.title,
      body: body,
      highlight: highlight,
      action: action,
      evidence: evidence
    });
  });

  problems = Array.from(new Set(problems));
  if (problems.length) return { ok: false, problems: problems, chapters: out, short: short, softened: softened };
  return { ok: true, problems: [], chapters: out, short: short, softened: softened };
}


export function validateDailyLines(lines, meta, opts) {
  opts = opts || {};
  var allowSoften = !!opts.allowSoften;
  var problems = [];
  var softened = [];
  var wanted = new Map();
  meta.entries.forEach(function (e) { wanted.set(e.zodiac + ':' + e.year, e); });
  var map = {};
  var seenLines = new Set();

  if (!Array.isArray(lines)) return { ok: false, problems: ['lines 배열 없음'], map: map, softened: softened };

  lines.forEach(function (it) {
    if (!it || typeof it !== 'object') { problems.push('항목 형식 오류'); return; }
    var key = String(it.zodiac == null ? '' : it.zodiac).trim() + ':' + Number(it.year);
    if (!wanted.has(key)) { problems.push('알 수 없는 항목:' + key); return; }
    if (Object.prototype.hasOwnProperty.call(map, key)) { problems.push('중복:' + key); return; }
    var line = cleanPlain(it.line, 160);
    var hits = scanForbidden(line);
    if (allowSoften && onlySoftenable(hits)) {
      var before = hits.slice();
      line = cleanPlain(softenText(line), 160);
      var after = scanForbidden(line);
      if (after.length === 0) softened.push(key + ':' + before.join(','));
      hits = after;
    }
    if (line.length < 15) problems.push('짧음:' + key);
    if (line.length > 140) problems.push('김:' + key);
    if (hits.length) problems.push('금지어(' + hits.join(',') + '):' + key);
    if (seenLines.has(line)) problems.push('같은 문장 반복:' + key);
    seenLines.add(line);
    map[key] = line.slice(0, 140);
  });

  wanted.forEach(function (e, key) {
    if (!Object.prototype.hasOwnProperty.call(map, key)) problems.push('누락:' + key);
  });

  problems = Array.from(new Set(problems));
  if (problems.length) return { ok: false, problems: problems.slice(0, 30), map: map, softened: softened };
  return { ok: true, problems: [], map: map, softened: softened };
}
