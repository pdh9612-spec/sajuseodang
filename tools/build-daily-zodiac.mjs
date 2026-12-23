#!/usr/bin/env node
/* 사주서당 — 오늘의 띠별 한 줄 JSON 생성기 (v51)
 *
 * GitHub Actions(.github/workflows/daily-zodiac.yml)가 매일 00:10 KST에 실행해
 * data/daily-zodiac.json 을 새 날짜로 다시 써서 커밋한다.
 * 문장을 만드는 규칙은 zodiac-daily.js 한 곳에만 있다(브라우저 폴백과 같은 코드).
 *
 * 로컬 실행:  node tools/build-daily-zodiac.mjs [YYYY-MM-DD] [out.json]
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const api = require(resolve(ROOT, 'zodiac-daily.js'));

function kstParts() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
}

let parts;
const arg = process.argv[2];
if (arg && /^\d{4}-\d{2}-\d{2}$/.test(arg)) {
  const [y, m, d] = arg.split('-').map(Number);
  parts = { y, m, d };
} else {
  parts = kstParts();
}

const payload = api.build(parts);
payload.generatedAt = new Date().toISOString();
payload.source = 'myeongri-iljin-engine (zodiac-daily.js ' + api.VERSION + ')';

const out = process.argv[3] || resolve(ROOT, 'data', 'daily-zodiac.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(payload, null, 1) + '\n', 'utf8');
console.log('daily-zodiac', payload.date, payload.iljin.han, '->', out);
