#!/usr/bin/env node
/* 사주서당 — 04장(「지금 막힌 자리」) 문구 lint (v53)
 *
 * 04장 본문·후킹 문구에는 장 번호 안내와 "답은"·"마지막"·"결제" 같은 판매·예고 문구를 쓰지 않는다.
 * (04장은 "지금 막힌 자리"만 짚고 끝난다 — 봉인 안내·가격은 그 아래 paidZone/v38이 맡는다.)
 *
 * 1층(소스): v49.js의 `lint:ch4-start` ~ `lint:ch4-end` 구간의 문자열 리터럴을 검사한다.
 * 2층(렌더 덤프, 선택): 인자로 넘긴 JSON(실제 렌더 결과 덤프)의 04장 본문도 검사한다.
 *   덤프 형식: [{ "fixture": "박동화-q", "menu": "wealth", "question": "…",
 *                  "chapters": [{ "no": 1, "text": "…" }, …] }]
 *   · 사용자가 직접 적은 질문(question)은 검사에서 뺀다.
 *   · 질문 없이 온 경우 04장이 질문을 언급하면 오류.
 *
 * 로컬 실행:  node tools/lint-content.mjs [dump.json]
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SRC = resolve(ROOT, 'v49.js');

const errors = [];
const BANNED = [
  [/(?<!\d)12\s*장|열두\s*(번째\s*)?장/, '12장'],
  [/마지막/, '마지막'],
  [/결제/, '결제'],
  [/(?<![대정해응])답은/, '답은'],
  [/(?<!\d)05?\s*장/, '05장'],
  [/(?<!\d)\d{1,2}\s*장(부터|에|까지)/, '장 번호 안내'],
];

function ban(text, where) {
  for (const [re, name] of BANNED) {
    if (re.test(text)) {
      const hit = text.match(re)[0];
      errors.push(`${where}: 금지어 '${name}' — "…${snippet(text, hit)}…"`);
    }
  }
}
function snippet(text, hit) {
  const i = text.indexOf(hit);
  if (i < 0) return text.slice(0, 40);
  const a = Math.max(0, i - 18), b = Math.min(text.length, i + hit.length + 18);
  return text.slice(a, b).replace(/\s+/g, ' ');
}

/* ---------- 1층: 소스 표시 구간의 문자열 리터럴 ---------- */
const src = readFileSync(SRC, 'utf8');
const blocks = [...src.matchAll(/\/\* lint:ch4-start \*\/([\s\S]*?)\/\* lint:ch4-end \*\//g)];
if (!blocks.length) errors.push('v49.js: lint:ch4-start ~ lint:ch4-end 표시 구간이 없습니다.');
for (const m of blocks) {
  const body = m[1];
  const baseLine = src.slice(0, m.index).split('\n').length;
  for (const lit of body.matchAll(/'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`/g)) {
    const text = lit[1] ?? lit[2] ?? lit[3] ?? '';
    if (!text.trim()) continue;
    const line = baseLine + body.slice(0, lit.index).split('\n').length - 1;
    ban(text, `v49.js:${line}`);
  }
}

/* ---------- 2층: 렌더 결과 덤프 ---------- */
const dumpArg = process.argv[2];
let dumpCount = 0, ch4Count = 0;
if (dumpArg) {
  const dump = JSON.parse(readFileSync(resolve(process.cwd(), dumpArg), 'utf8'));
  if (!Array.isArray(dump) || !dump.length) errors.push('덤프가 비어 있습니다.');
  const seen = new Map();
  for (const d of dump || []) {
    const qText = String(d.question || '').replace(/\s+/g, ' ').trim();
    for (const ch of d.chapters || []) {
      const id = `${d.fixture || '?'}/${d.menu || '?'}/${ch.no}장`;
      let text = String(ch.text == null ? '' : ch.text).replace(/\s+/g, ' ').trim();
      if (qText) text = text.split(qText).join(' ');
      dumpCount++;
      if (Number(ch.no) === 4) {
        ch4Count++;
        ban(text, id);
        if (!qText && /(적어\s*(준|주신)|물어\s*보[신셨]|자네가 적은)/.test(text)) {
          errors.push(`${id}: 질문이 없는데 질문을 언급합니다.`);
        }
      }
      /* 같은 원국 안에서 25자 이상 문장이 다른 장에 그대로 반복되면 복붙 오류 */
      for (let s of text.split(/(?<=[.!?])\s+|\n+/)) {
        s = s.trim();
        if (s.length < 25) continue;
        const key = `${d.fixture || '?'}|${s}`;
        if (seen.has(key) && seen.get(key) !== id) errors.push(`${id}: ${seen.get(key)}와 같은 문장이 반복됩니다 — "${s.slice(0, 48)}…"`);
        else seen.set(key, id);
      }
    }
  }
}

if (errors.length) {
  console.error(`lint 실패 — ${errors.length}건`);
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`lint 통과 — 소스 표시 구간 ${blocks.length}개` + (dumpArg ? ` · 덤프 ${dumpCount}장(04장 ${ch4Count}개)` : '') + ' · 금지어 0건');
