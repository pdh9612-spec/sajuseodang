/* v56.5 — 05장 선행 생성(prefetch) · 결제 뒤 스트림/JSON 이 선행 결과를 캐시처럼 쓰는지 */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {
  FakeKV, makeEnv, interpretBody, makeInterpretOutput, geminiJson, installFetch
} from './helpers.mjs';

const TEST_HEAD = { 'x-test-token': 'local-secret', 'CF-Connecting-IP': '203.0.113.7' };

function testEnv(over = {}) {
  return makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', ...over });
}

function prefetchBody(over = {}) {
  /* 선행 생성은 결제 전 — paymentId 가 없고 scope 도 없다 */
  return {
    menu: 'wealth',
    chapter: 5,
    saju: interpretBody().saju,
    question: '돈이 들어오는 달이 언제인가요',
    name: '테스터',
    situ: {},
    ...over
  };
}

function prefetchRequest(body, opts = {}) {
  const origin = opts.origin === undefined ? 'http://localhost:8788' : opts.origin;
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (origin !== null) headers.Origin = origin;
  return new Request(opts.url || 'https://worker.test/api/interpret/prefetch', {
    method: opts.method || 'POST', headers,
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

function streamRequest(body, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  headers.Origin = opts.origin || 'http://localhost:8788';
  return new Request('https://worker.test/api/interpret/stream', {
    method: 'POST', headers,
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

function jsonRequest(body, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  headers.Origin = opts.origin || 'http://localhost:8788';
  return new Request('https://worker.test/api/interpret', {
    method: 'POST', headers,
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

async function readNdjson(res) {
  const text = await res.text();
  return text.split('\n').filter((l) => l.trim().length > 0).map((l) => JSON.parse(l));
}

function numsInPrompt(usr) {
  return [...usr.matchAll(/-\s(\d{2})장\s「/g)].map((m) => Number(m[1]));
}

function prefetchKeys(kv) {
  return kv.keys().filter((k) => k.indexOf('prefetch:') === 0);
}

const DEFAULT_GEMINI = async (rec) => geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));

/* ============================================================
   1. 선행 생성 계약
   ============================================================ */

test('POST /api/interpret/prefetch: paymentId 없이 05장 1장만 생성 · KV 저장 · 응답에 본문 없음', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const res = await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    assert.equal(res.status, 200);
    const text = await res.text();
    const j = JSON.parse(text);
    assert.equal(j.ok, true);
    assert.equal(j.warmed, true);
    assert.equal(j.cached, false);
    assert.equal(j.chapterNo, 5);

    /* 유료 본문은 응답에 싣지 않는다 */
    assert.equal(j.chapter, undefined);
    assert.equal(j.chapters, undefined);
    assert.ok(!text.includes('이 장은'), 'body text must not be returned before payment');

    /* Gemini 호출은 05장 1장만 다룬다 */
    const calls = mock.geminiCalls();
    assert.equal(calls.length, 1);
    assert.deepEqual(numsInPrompt(calls[0].body.contents[0].parts[0].text), [5]);

    /* KV 선행 키 1개(prefetch:<hash>:wealth:5) + 한도 기록 1개 */
    const pk = prefetchKeys(kv);
    assert.equal(pk.length, 1);
    assert.match(pk[0], /^prefetch:[0-9a-f]{24}:wealth:5$/);
    const saved = JSON.parse(kv.raw(pk[0]));
    assert.equal(saved.chapter.no, 5);
    assert.match(saved.chapter.body, /^<p>/);
  } finally { mock.restore(); }
});

test('같은 내용으로 다시 선행 요청 → cached:true · Gemini 재호출 0', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const r1 = await (await worker.fetch(prefetchRequest(prefetchBody()), env, {})).json();
    assert.equal(r1.cached, false);
    const r2 = await (await worker.fetch(prefetchRequest(prefetchBody()), env, {})).json();
    assert.equal(r2.ok, true);
    assert.equal(r2.cached, true);
    assert.equal(mock.geminiCalls().length, 1);
  } finally { mock.restore(); }
});

test('선행 요청 동시 2건(같은 내용) → 생성 1회만 · 둘 다 200', async () => {
  const mock = installFetch({
    gemini: async (rec) => {
      await new Promise((r) => setTimeout(r, 15));
      return DEFAULT_GEMINI(rec);
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const [a, b] = await Promise.all([
      worker.fetch(prefetchRequest(prefetchBody()), env, {}),
      worker.fetch(prefetchRequest(prefetchBody()), env, {})
    ]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal(mock.geminiCalls().length, 1);
  } finally { mock.restore(); }
});

test('다른 내용(질문이 다름)은 다른 선행 키 — 서로 섞이지 않는다', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    await worker.fetch(prefetchRequest(prefetchBody({ question: '이직할 때가 언제인가요' })), env, {});
    assert.equal(prefetchKeys(kv).length, 2);
    assert.equal(mock.geminiCalls().length, 2);
  } finally { mock.restore(); }
});

test('chapter 7 선행 요청은 07장만 만든다 · 12장(전체 전용)은 400 · 범위 밖은 400', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const r7 = await worker.fetch(prefetchRequest(prefetchBody({ chapter: 7 })), env, {});
    assert.equal(r7.status, 200);
    const j7 = await r7.json();
    assert.equal(j7.chapterNo, 7);
    assert.deepEqual(numsInPrompt(mock.geminiCalls()[0].body.contents[0].parts[0].text), [7]);
    assert.ok(prefetchKeys(kv).some((k) => k.endsWith(':wealth:7')));

    const r12 = await worker.fetch(prefetchRequest(prefetchBody({ chapter: 12 })), env, {});
    assert.equal(r12.status, 400);
    assert.equal((await r12.json()).code, 'BAD_CHAPTER');

    const r4 = await worker.fetch(prefetchRequest(prefetchBody({ chapter: 4 })), env, {});
    assert.equal(r4.status, 400);
  } finally { mock.restore(); }
});

test('선행 요청 검증: Origin 403 · GET 405 · saju 없음 400 · 잘못된 menu 400', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const env = testEnv({ SAJU_KV: new FakeKV() });
    const badOrigin = await worker.fetch(prefetchRequest(prefetchBody(), { origin: 'https://evil.example' }), env, {});
    assert.equal(badOrigin.status, 403);
    assert.equal((await badOrigin.json()).code, 'ORIGIN_NOT_ALLOWED');

    const getReq = new Request('https://worker.test/api/interpret/prefetch', { method: 'GET', headers: { Origin: 'http://localhost:8788' } });
    const rGet = await worker.fetch(getReq, env, {});
    assert.equal(rGet.status, 405);

    const noSaju = await worker.fetch(prefetchRequest(prefetchBody({ saju: undefined })), env, {});
    assert.equal(noSaju.status, 400);
    assert.equal((await noSaju.json()).code, 'BAD_SAJU');

    const badMenu = await worker.fetch(prefetchRequest(prefetchBody({ menu: 'reunion' })), env, {});
    assert.equal(badMenu.status, 400);
    assert.equal((await badMenu.json()).code, 'BAD_MENU');

    assert.equal(mock.geminiCalls().length, 0);
  } finally { mock.restore(); }
});

test('선행 생성 원가 보호: 같은 IP 시간당 상한을 넘기면 429 PREFETCH_RATE_LIMITED', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const bucket = 'pf-rl:203.0.113.7:' + Math.floor(Date.now() / 3600000);
    await kv.put(bucket, '40');
    const res = await worker.fetch(prefetchRequest(prefetchBody(), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 429);
    assert.equal((await res.json()).code, 'PREFETCH_RATE_LIMITED');
    assert.equal(mock.geminiCalls().length, 0);
  } finally { mock.restore(); }
});

/* ============================================================
   2. 결제 뒤 — 선행 결과를 캐시처럼 쓴다
   ============================================================ */

test('선행 생성 뒤 스트림(full): 05장은 cached:true 로 먼저 · Gemini 는 06~12만 생성 · 최종 8장', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const pre = await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    assert.equal(pre.status, 200);
    const before = mock.geminiCalls().length;
    const preChapter = JSON.parse(kv.raw(prefetchKeys(kv)[0])).chapter;

    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_pf_full_1', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const events = await readNdjson(res);
    assert.equal(events[0].type, 'start');
    assert.equal(events[0].total, 8);
    assert.ok(events[0].cached.includes(5), '05장이 캐시로 잡혀야 한다');

    const chapters = events.filter((e) => e.type === 'chapter');
    assert.equal(chapters.length, 8);
    assert.equal(chapters[0].no, 5);
    assert.equal(chapters[0].cached, true);
    assert.equal(chapters[0].chapter.body, preChapter.body, '선행 생성 본문 그대로');

    const done = events[events.length - 1];
    assert.equal(done.type, 'done');
    assert.deepEqual(done.completed, [5, 6, 7, 8, 9, 10, 11, 12]);
    assert.deepEqual(done.failed, []);

    /* 새로 호출된 Gemini 는 06~12만 — 05장 재생성 0 */
    const created = mock.geminiCalls().slice(before);
    assert.ok(created.length >= 1);
    for (const c of created) {
      assert.ok(!numsInPrompt(c.body.contents[0].parts[0].text).includes(5), '05장을 다시 부르면 안 된다');
    }
  } finally { mock.restore(); }
});

test('선행 생성 뒤 /api/interpret(full): 05장 선행 본문 포함 8장 · meta.prefetched · Gemini 는 06~12만', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    const before = mock.geminiCalls().length;
    const preChapter = JSON.parse(kv.raw(prefetchKeys(kv)[0])).chapter;

    const res = await worker.fetch(jsonRequest(
      interpretBody({ paymentId: 'test_pf_json_full_1', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.chapters.length, 8);
    assert.deepEqual(j.chapters.map((c) => c.no), [5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(j.chapters[0].body, preChapter.body);
    assert.equal(j.meta.prefetched, true);

    for (const c of mock.geminiCalls().slice(before)) {
      assert.ok(!numsInPrompt(c.body.contents[0].parts[0].text).includes(5));
    }
  } finally { mock.restore(); }
});

test('선행 생성 뒤 단품(scope single, chapter 5) /api/interpret · stream → Gemini 0회로 즉시', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    const before = mock.geminiCalls().length;

    const res = await worker.fetch(jsonRequest(
      interpretBody({ paymentId: 'test_pf_single_5_a', menu: 'wealth', scope: 'single', chapter: 5 }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.chapters.length, 1);
    assert.equal(j.chapters[0].no, 5);
    assert.equal(mock.geminiCalls().length, before, '선행 결과로 충분 — AI 재호출 없음');

    const sres = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_pf_single_5_b', menu: 'wealth', scope: 'single', chapter: 5 }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(sres.status, 200);
    const events = await readNdjson(sres);
    const ch = events.find((e) => e.type === 'chapter');
    assert.equal(ch.no, 5);
    assert.equal(ch.cached, true);
    assert.equal(ch.total, 1);
    assert.equal(mock.geminiCalls().length, before);
  } finally { mock.restore(); }
});

test('선행 결과가 있어도 결제 검증 게이트는 그대로 — 실결제 번호·키 없음 503, 운영 test_ 403', async () => {
  const mock = installFetch({ gemini: DEFAULT_GEMINI });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    await worker.fetch(prefetchRequest(prefetchBody()), env, {});

    /* 실결제 번호인데 PORTONE_API_SECRET 이 없음 → 503 (선행 본문은 내보내지 않는다) */
    const res = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'pay_real_12345', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 503);
    const j = await res.json();
    assert.equal(j.code, 'NO_PAYMENT_KEY');
    assert.equal(j.chapters, undefined);

    /* 운영 환경에서는 test_ 결제번호 항상 거부 */
    const prod = testEnv({ SAJU_KV: kv, ENVIRONMENT: 'production' });
    const res2 = await worker.fetch(streamRequest(
      interpretBody({ paymentId: 'test_pf_full_prod', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD, origin: 'https://sajuseodang.kr' }), prod, {});
    assert.equal(res2.status, 403);
    assert.equal((await res2.json()).code, 'TEST_MODE_DISABLED');
  } finally { mock.restore(); }
});

test('선행 생성 실패(CONTENT_REJECTED)는 KV 에 남기지 않고 502 · 다음 요청이 다시 시도한다', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: async (rec) => {
      n++;
      /* 첫 두 번(원본 + 재작성)은 금지어가 있는 본문 → CONTENT_REJECTED */
      if (n <= 2) return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text, { badBody: () => '<p>이 풀이는 100% 확실하게 맞습니다. 무조건 성공합니다.</p>' }));
      return DEFAULT_GEMINI(rec);
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const r1 = await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    assert.equal(r1.status, 502);
    assert.equal(prefetchKeys(kv).length, 0);
    const r2 = await worker.fetch(prefetchRequest(prefetchBody()), env, {});
    assert.equal(r2.status, 200);
    assert.equal(prefetchKeys(kv).length, 1);
  } finally { mock.restore(); }
});
