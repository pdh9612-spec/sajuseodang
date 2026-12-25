/* ============================================================
   사주서당 실시간 API Worker — 생성 결과 검증
   · 유료 05~12장: 요청한 장 전부 · 번호 일치 · 본문 길이 · 필수 필드 · 금지어
   · <b> 강조는 한 장에 2번까지 — 초과분은 재작성 대신 태그만 벗겨 평문으로 되돌린다
   · 띠별 한 줄: 50개 전부 · 항목 일치 · 문장 길이 · 중복 · 금지어
   하나라도 걸리면 problems 를 돌려주고 호출부가 1회 재작성한다.
   ============================================================ */

import { cleanPlain, sanitizeHtml, stripTags } from './util.js';
import { scanForbidden } from './prompts.js';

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

export function validateInterpretOutput(parsed, wantedChapters) {
  var problems = [];
  var short = [];
  var list = parsed && Array.isArray(parsed.chapters) ? parsed.chapters : null;
  if (!list) return { ok: false, problems: ['chapters 배열 없음'], chapters: [], short: [] };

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
    var plain = stripTags(body);
    var highlight = cleanPlain(item.highlight, 80);
    var action = cleanPlain(item.action, 80);
    var evidence = cleanPlain(item.evidence, 110);

    if (plain.length < MIN_BODY_CHARS) problems.push('본문 짧음:' + want.no + '장');
    if (plain.length > 1400) problems.push('본문 김:' + want.no + '장');
    if (!/<p[\s>]/i.test(rawBody)) problems.push('문단 태그 없음:' + want.no + '장');
    if (!highlight) problems.push('highlight 없음:' + want.no + '장');
    if (!action) problems.push('action 없음:' + want.no + '장');
    if (!evidence) problems.push('evidence 없음:' + want.no + '장');

    var hits = scanForbidden([plain, highlight, action, evidence].join('\n'));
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
  if (problems.length) return { ok: false, problems: problems, chapters: out, short: short };
  return { ok: true, problems: [], chapters: out, short: short };
}

export function validateDailyLines(lines, meta) {
  var problems = [];
  var wanted = new Map();
  meta.entries.forEach(function (e) { wanted.set(e.zodiac + ':' + e.year, e); });
  var map = {};
  var seenLines = new Set();

  if (!Array.isArray(lines)) return { ok: false, problems: ['lines 배열 없음'], map: map };

  lines.forEach(function (it) {
    if (!it || typeof it !== 'object') { problems.push('항목 형식 오류'); return; }
    var key = String(it.zodiac == null ? '' : it.zodiac).trim() + ':' + Number(it.year);
    if (!wanted.has(key)) { problems.push('알 수 없는 항목:' + key); return; }
    if (Object.prototype.hasOwnProperty.call(map, key)) { problems.push('중복:' + key); return; }
    var line = cleanPlain(it.line, 160);
    if (line.length < 15) problems.push('짧음:' + key);
    if (line.length > 140) problems.push('김:' + key);
    var hits = scanForbidden(line);
    if (hits.length) problems.push('금지어(' + hits.join(',') + '):' + key);
    if (seenLines.has(line)) problems.push('같은 문장 반복:' + key);
    seenLines.add(line);
    map[key] = line.slice(0, 140);
  });

  wanted.forEach(function (e, key) {
    if (!Object.prototype.hasOwnProperty.call(map, key)) problems.push('누락:' + key);
  });

  problems = Array.from(new Set(problems));
  if (problems.length) return { ok: false, problems: problems.slice(0, 30), map: map };
  return { ok: true, problems: [], map: map };
}
