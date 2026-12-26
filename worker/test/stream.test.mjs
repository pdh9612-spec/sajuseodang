/* v54 — NDJSON 스트림(/api/interpret/stream) · 05장 선행 + 4병렬 청크 · 1차 즉시 완화 · 한글 전용 지침 · 폴백 타임아웃 */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { buildSystemPrompt, buildUserPrompt, CHAPTERS, scanForbidden } from '../src/prompts.js';
import { OPENAI_ATTEMPT_TIMEOUT_MS, callOpenAI } from '../src/openai.js';
import { OPENAI_MIN_REMAINING_MS, GEMINI_TRIES_WITH_OPENAI } from '../src/gemini.js';
import {
  FakeKV, makeEnv, interpretBody, makeInterpretOutput, geminiJson, installFetch
} from './helpers.mjs';

const TEST_HEAD = { 'x-test-token': 'local-secret' };

function testEnv(over = {}) {
  return makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', ...over });
}

function streamRequest(body, opts = {}) {
  const origin = opts.origin === undefined ? 'http://localhost:8788' : opts.origin;
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (origin !== null) headers.Origin = origin;
  return new Request('https://worker.test/api/interpret/stream', {
    method: 'POST', headers,
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

/* NDJSON 응답 → 이벤트 배열 + 원문 줄 */
async function readNdjson(res) {
  const text = await res.text();
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  return { text, lines, events: lines.map((l) => JSON.parse(l)) };
}

function numsInPrompt(usr) {
  return [...usr.matchAll(/-\s(\d{2})장\s「/g)].map((m) => Number(m[1]));
}

const CHAPTER_NOS = [5, 6, 7, 8, 9, 10, 11, 12];

/* ============================================================
   1. 스트림 계약 — 이벤트 순서 · 진행률 · 05 선행 · 4병렬 청크
   ============================================================ */

test('POST /api/interpret/stream: NDJSON(application/x-ndjson) start → chapter→progress ×8 → done, pct 13→25→…→100', async () => {
  const mock = installFetch({
    gemini: async (rec) => {
      await new Promise((r) => setTimeout(r, rec.body.contents[0].parts[0].text.includes('05장') ? 2 : 12));
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_full_1', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/x-ndjson/);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:8788');

    const { events } = await readNdjson(res);
    assert.equal(events[0].type, 'start');
    assert.equal(events[0].total, 8);
    assert.deepEqual(events[0].target, CHAPTER_NOS);
    assert.equal(events[0].priority, 5);
    assert.deepEqual(events[0].cached, []);

    const chapters = events.filter((e) => e.type === 'chapter');
    const progress = events.filter((e) => e.type === 'progress');
    const done = events.filter((e) => e.type === 'done');
    assert.equal(chapters.length, 8);
    assert.equal(progress.length, 8);
    assert.equal(done.length, 1);
    assert.equal(events[events.length - 1].type, 'done');

    // 05장이 첫 chapter 이벤트
    assert.equal(chapters[0].no, 5);
    assert.equal(chapters[0].chapter.no, 5);
    assert.equal(chapters[0].chapter.title, '새는 구멍 세 곳');
    assert.equal(chapters[0].cached, false);
    assert.equal(chapters[0].softened, false);
    assert.match(chapters[0].chapter.body, /^<p>/);

    // 이벤트 순서: chapter 뒤에 같은 no 의 progress 가 따라온다
    for (let i = 0; i < 8; i++) {
      assert.equal(progress[i].no, chapters[i].no);
      assert.equal(progress[i].done, i + 1);
    }
    assert.deepEqual(progress.map((p) => p.pct), [13, 25, 38, 50, 63, 75, 88, 100]);

    // 8장 모두, 중복 없이 도착
    assert.deepEqual(chapters.map((c) => c.no).sort((a, b) => a - b), CHAPTER_NOS);
    assert.deepEqual(done[0].completed, CHAPTER_NOS);
    assert.deepEqual(done[0].failed, []);
    assert.equal(done[0].done, 8);
    assert.equal(done[0].pct, 100);
    assert.equal(done[0].meta.scope, 'full');
    assert.equal(done[0].meta.models[0], 'gemini-3.5-flash-lite');

    // KV: 장별 캐시 8개 + 합본 캐시(구버전 호환)
    for (const no of CHAPTER_NOS) assert.ok(kv.has('result:test_stream_full_1:wealth:full:' + no), 'chapter cache ' + no);
    const combined = JSON.parse(kv.raw('result:test_stream_full_1:wealth:full'));
    assert.equal(combined.chapters.length, 8);
    assert.deepEqual(combined.chapters.map((c) => c.no), CHAPTER_NOS);
  } finally { mock.restore(); }
});

test('05장 선행: 첫 Gemini 호출은 05장 단독, 이후 06~12장은 2장 묶음[6,7][8,9][10,11]+[12] · 동시 호출 최대 4', async () => {
  let inFlight = 0, maxInFlight = 0;
  const calls = [];
  const mock = installFetch({
    gemini: async (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      calls.push({ nums: numsInPrompt(usr), usr });
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 10));
      inFlight--;
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_order', menu: 'love', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    const { events } = await readNdjson(res);
    // 첫 호출은 05장 하나만
    assert.deepEqual(calls[0].nums, [5]);
    assert.ok(calls[0].usr.includes('전체 8장 중 이번 묶음 1장'));
    // 나머지 4개 묶음: 2장×3 + 1장×1
    const rest = calls.slice(1).map((c) => c.nums.join(',')).sort();
    assert.deepEqual(rest.sort(), ['10,11', '12', '6,7', '8,9']);
    for (const c of calls.slice(1)) {
      assert.ok(c.nums.every((n) => n !== 5 && n >= 6 && n <= 12));
      assert.ok(c.usr.includes('전체 8장 중 이번 묶음 ' + c.nums.length + '장'));
    }
    // 동시성 최대 4 (05 완료 뒤 나머지 4청크가 동시에)
    assert.ok(maxInFlight <= 4, 'maxInFlight=' + maxInFlight);
    assert.equal(maxInFlight, 4);
    // 첫 chapter 이벤트는 05장
    const chapters = events.filter((e) => e.type === 'chapter');
    assert.equal(chapters[0].no, 5);
    assert.equal(events.filter((e) => e.type === 'done')[0].done, 8);
  } finally { mock.restore(); }
});

test('priority 를 바꾸면 그 장을 먼저 단독 생성해 첫 chapter 로 보낸다', async () => {
  const calls = [];
  const mock = installFetch({
    gemini: async (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      calls.push(numsInPrompt(usr));
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_prio', menu: 'wealth', scope: 'full', chapter: null, priority: 7 }),
      { headers: TEST_HEAD }), env, {});
    const { events } = await readNdjson(res);
    assert.deepEqual(calls[0], [7]);
    const chapters = events.filter((e) => e.type === 'chapter');
    assert.equal(events[0].priority, 7);
    assert.equal(chapters[0].no, 7);
    assert.deepEqual(events.filter((e) => e.type === 'done')[0].completed, CHAPTER_NOS);
  } finally { mock.restore(); }
});

test('단품(single) 스트림: total 1 · chapter 1개 · pct 100 · done', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => { n++; return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text)); }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_single_6', chapter: 6 }), { headers: TEST_HEAD }), env, {});
    const { events } = await readNdjson(res);
    assert.equal(events[0].type, 'start');
    assert.equal(events[0].total, 1);
    assert.deepEqual(events[0].target, [6]);
    const chapters = events.filter((e) => e.type === 'chapter');
    assert.equal(chapters.length, 1);
    assert.equal(chapters[0].no, 6);
    assert.equal(chapters[0].pct, 100);
    assert.equal(events.filter((e) => e.type === 'progress')[0].pct, 100);
    assert.equal(events[events.length - 1].type, 'done');
    assert.equal(n, 1);
  } finally { mock.restore(); }
});

/* ============================================================
   2. 1차 즉시 완화 · 안전 금지어는 error
   ============================================================ */

test('스트림: 첫 생성에 확정·절대만 남으면 재작성 없이 완화해 chapter(softened:true) 로 보낸다', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      const usr = rec.body.contents[0].parts[0].text;
      return geminiJson(makeInterpretOutput(usr, { badBody: (no, t, b) => b + '<p>이 결과는 확정입니다. 절대 잊지 마십시오.</p>' }));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_soften_6', chapter: 6 }), { headers: TEST_HEAD }), env, {});
    const { events } = await readNdjson(res);
    const ch = events.find((e) => e.type === 'chapter');
    assert.ok(ch);
    assert.equal(ch.softened, true);
    assert.deepEqual(scanForbidden([ch.chapter.body, ch.chapter.highlight, ch.chapter.action, ch.chapter.evidence].join('\n')), []);
    assert.equal(n, 1, '재작성 왕복 없음');
    const done = events.find((e) => e.type === 'done');
    assert.deepEqual(done.failed, []);
    assert.equal(done.pct, 100);
  } finally { mock.restore(); }
});

test('스트림: 안전 금지어(보장)는 재작성 1회 뒤에도 error(CONTENT_REJECTED) 이벤트 · 다른 장은 계속 · done.failed', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      const usr = rec.body.contents[0].parts[0].text;
      if (usr.includes('12장')) {
        return geminiJson(makeInterpretOutput(usr, { badBody: (no, t, b) => b + '<p>이 결과는 반드시 보장입니다.</p>' }));
      }
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_hard', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const { events } = await readNdjson(res);
    const errs = events.filter((e) => e.type === 'error');
    assert.equal(errs.length, 1);
    assert.equal(errs[0].no, 12);
    assert.equal(errs[0].code, 'CONTENT_REJECTED');
    assert.equal(errs[0].retryable, true);
    const done = events.find((e) => e.type === 'done');
    assert.deepEqual(done.failed, [12]);
    assert.equal(done.done, 7);
    assert.equal(done.pct, 88);
    assert.equal(done.completed.length, 7);
    // 실패한 장은 완화·캐시하지 않는다 — [12] 는 1차 + 재작성 2회 호출 (05 단독 1 + 묶음 3 + 12장 2 = 6)
    assert.equal(n, 6);
  } finally { mock.restore(); }
});

test('스트림: 장이 두 번 다 실패해도 200 유지, done.failed 에 남고 합본 캐시는 저장하지 않는다', async () => {
  const mock = installFetch({
    gemini: (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      if (usr.includes('09장') || usr.includes('10장')) {
        return geminiJson(makeInterpretOutput(usr, { badBody: (no, t, b) => b + '<p>이 결과는 보장입니다.</p>' }));
      }
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_stream_partial', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const { events } = await readNdjson(res);
    const done = events.find((e) => e.type === 'done');
    assert.deepEqual(done.failed, [8, 9, 10, 11]);
    assert.equal(done.done, 4);
    assert.equal(done.pct, 50);
    assert.ok(!kv.has('result:test_stream_partial:wealth:full'), '합본 캐시 없음');
    assert.ok(kv.has('result:test_stream_partial:wealth:full:5'));
    assert.ok(!kv.has('result:test_stream_partial:wealth:full:8'));
  } finally { mock.restore(); }
});

/* ============================================================
   3. 캐시 재생 · 보안 게이트
   ============================================================ */

test('스트림 재호출: 장별 캐시로 Gemini 0회 — start.cached · chapter(cached:true) · done 100%', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => { n++; return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text)); }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const body = interpretBody({ paymentId: 'test_stream_cache', menu: 'wealth', scope: 'full', chapter: null });
    const res1 = await worker.fetch(streamRequest(body, { headers: TEST_HEAD }), env, {});
    await res1.text();
    assert.equal(n, 5, '05 단독 1 + 4묶음 = 5회');

    const res2 = await worker.fetch(streamRequest(body, { headers: TEST_HEAD }), env, {});
    assert.equal(res2.status, 200);
    const { events } = await readNdjson(res2);
    assert.equal(n, 5, '캐시 재호출 — Gemini 0회');
    assert.deepEqual(events[0].cached, CHAPTER_NOS);
    const chapters = events.filter((e) => e.type === 'chapter');
    assert.equal(chapters.length, 8);
    assert.ok(chapters.every((c) => c.cached === true));
    assert.equal(chapters[0].no, 5);
    assert.equal(events.filter((e) => e.type === 'progress').pop().pct, 100);
    const done = events.find((e) => e.type === 'done');
    assert.equal(done.meta.cached, true);
    assert.deepEqual(done.failed, []);
  } finally { mock.restore(); }
});

test('스트림 보안 게이트: Origin 403 · 테스트 토큰 없음 401/틀림 403 · 바인딩 불일치 409 는 스트림 전 JSON 에러', async () => {
  const mock = installFetch({ gemini: () => { throw new Error('should not call gemini'); } });
  try {
    const env = testEnv();
    let res = await worker.fetch(streamRequest(interpretBody(), { headers: TEST_HEAD, origin: 'https://evil.example' }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'ORIGIN_NOT_ALLOWED');

    res = await worker.fetch(streamRequest(interpretBody()), env, {});
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'TEST_TOKEN_REQUIRED');

    res = await worker.fetch(streamRequest(interpretBody(), { headers: { 'x-test-token': 'wrong' } }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_TOKEN_INVALID');

    // 바인딩: 단품 6장으로 묶인 결제를 7장 스트림에 쓰면 409
    const okMock = installFetch({
      gemini: (rec) => geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text))
    });
    try {
      const kv = new FakeKV();
      const env2 = testEnv({ SAJU_KV: kv });
      const r1 = await worker.fetch(streamRequest(interpretBody({ paymentId: 'test_stream_bind', chapter: 6 }), { headers: TEST_HEAD }), env2, {});
      await r1.text();
      res = await worker.fetch(streamRequest(interpretBody({ paymentId: 'test_stream_bind', chapter: 7 }), { headers: TEST_HEAD }), env2, {});
      assert.equal(res.status, 409);
      assert.equal((await res.json()).code, 'PAYMENT_BINDING_MISMATCH');
      res = await worker.fetch(streamRequest(interpretBody({ paymentId: 'test_stream_bind', menu: 'love', chapter: 6 }), { headers: TEST_HEAD }), env2, {});
      assert.equal(res.status, 409);
    } finally { okMock.restore(); }

    // 운영에서는 test_ 결제번호가 항상 거부
    const prod = makeEnv({ ENVIRONMENT: 'production', TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(streamRequest(interpretBody({ paymentId: 'test_op_6' }), { headers: TEST_HEAD, origin: 'https://sajuseodang.kr' }), prod, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_MODE_DISABLED');
  } finally { mock.restore(); }
});

/* ============================================================
   4. 프롬프트 한글 전용 지침 · 폴백 타임아웃
   ============================================================ */

test('A4 한글 전용 지침: 시스템·사용자 프롬프트 모두에 한글로만(신축월·병오월·화) 지침이 들어간다', () => {
  for (const menu of ['wealth', 'love', 'relation', 'match', 'newyear']) {
    const sys = buildSystemPrompt(menu);
    assert.ok(sys.includes('한글로만'), menu);
    assert.ok(sys.includes('신축월'), menu);
    assert.ok(sys.includes('병오월'), menu);
    assert.ok(sys.includes('한자(漢字)를') || sys.includes('한자(漢字)'), menu);
  }
  const usr = buildUserPrompt({
    menu: 'wealth', scope: 'full', chapter: null, chapters: CHAPTERS.wealth.slice(0, 1), total: 8,
    saju: { chart: { pillars: [] }, compat: null }, question: '', name: '', situ: {}
  });
  assert.ok(usr.includes('[한글]'));
  assert.ok(usr.includes('한글로만'));
});

test('A5 폴백 타임아웃: OpenAI 폴백 상한은 15초(예전 40초)로 짧게 · 요청 마감 예산 안에서만 기다린다', async () => {
  assert.equal(OPENAI_ATTEMPT_TIMEOUT_MS, 15000);
  assert.ok(OPENAI_ATTEMPT_TIMEOUT_MS <= 15000);
  assert.equal(OPENAI_MIN_REMAINING_MS, 15000);
  assert.equal(GEMINI_TRIES_WITH_OPENAI, 4);

  /* deadline 이 짧으면 그 예산(남은 시간 - 250ms)에서 AbortController 로 끊는다 */
  const mock = installFetch({
    openai: (rec) => new Promise((resolve, reject) => {
      const sig = rec.signal;
      const t = setTimeout(() => resolve(new Response('{}', { status: 200 })), 5000);
      if (sig) sig.addEventListener('abort', () => { clearTimeout(t); reject(new Error('aborted')); });
    })
  });
  try {
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key' });
    const t0 = Date.now();
    const r = await callOpenAI(env, {
      system: 's', user: 'u', maxOutputTokens: 100, temperature: 0.8,
      deadline: Date.now() + 2600
    });
    const elapsed = Date.now() - t0;
    assert.equal(r.ok, false);
    assert.equal(r.code, 'OPENAI_TIMEOUT');
    assert.ok(elapsed >= 1900 && elapsed < 3500, 'elapsed=' + elapsed);
  } finally { mock.restore(); }
});
