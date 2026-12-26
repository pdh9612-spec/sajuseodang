import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import worker from '../src/index.js';
import { kstDateParts, shiftDateKey } from '../src/util.js';
import {
  FakeKV, makeEnv, interpretBody, requestPost,
  makeInterpretOutput, makeDailyOutput, parseDailyRows,
  geminiJson, jsonResponse, installFetch
} from './helpers.mjs';

const require = createRequire(import.meta.url);
const ZD = require('../../zodiac-daily.js');

const TEST_HEAD = { 'x-test-token': 'local-secret' };

/* ============================================================
   1. health · CORS · Origin
   ============================================================ */

test('health: KV·키 설정 상태를 노출하되 시크릿 값은 내보내지 않는다', async () => {
  const env = makeEnv();
  const res = await worker.fetch(new Request('https://worker.test/api/health'), env, {});
  assert.equal(res.status, 200);
  const txt = await res.text();
  assert.ok(!txt.includes('test-gemini-key'));
  const j = JSON.parse(txt);
  assert.equal(j.ok, true);
  assert.equal(j.checks.kv, 'ok');
  assert.equal(j.checks.geminiKey, true);
  assert.equal(j.checks.portoneSecret, false);
  assert.equal(j.checks.testMode, false);

  const envNoKv = makeEnv({ SAJU_KV: null });
  const res2 = await worker.fetch(new Request('https://worker.test/api/health'), envNoKv, {});
  assert.equal(res2.status, 503);
  const j2 = await res2.json();
  assert.equal(j2.ok, false);
  assert.equal(j2.checks.kv, 'missing');
});

test('OPTIONS: 로컬/프리뷰/운영 허용 목록을 분리 검사한다', async () => {
  const dev = makeEnv();
  let res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:8788', 'Access-Control-Request-Method': 'POST' }
  }), dev, {});
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:8788');
  assert.match(res.headers.get('access-control-allow-headers'), /x-test-token/);

  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'https://evil.example' }
  }), dev, {});
  assert.equal(res.status, 403);

  // 운영에서는 로컬·github.io 프리뷰 Origin 이 빠진다
  const prod = makeEnv({ ENVIRONMENT: 'production', TEST_MODE: 'true', TEST_TOKEN: 'tok' });
  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'http://localhost:8788' }
  }), prod, {});
  assert.equal(res.status, 403);
  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'https://pdh9612-spec.github.io' }
  }), prod, {});
  assert.equal(res.status, 403);
  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'https://sajuseodang.kr' }
  }), prod, {});
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), 'https://sajuseodang.kr');

  // development 에서는 프리뷰(github.io)와 추가 PREVIEW_ORIGINS 허용
  const devPreview = makeEnv({ PREVIEW_ORIGINS: 'https://branch.example.com' });
  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'https://pdh9612-spec.github.io' }
  }), devPreview, {});
  assert.equal(res.status, 204);
  res = await worker.fetch(new Request('https://worker.test/api/interpret', {
    method: 'OPTIONS', headers: { Origin: 'https://branch.example.com' }
  }), devPreview, {});
  assert.equal(res.status, 204);
});

test('POST /api/interpret: 허용되지 않은 Origin·Origin 없음은 403, Gemini 호출 없음', async () => {
  const mock = installFetch({ gemini: () => { throw new Error('should not call gemini'); } });
  try {
    const env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    for (const origin of ['https://evil.example', 'null', null]) {
      const res = await worker.fetch(requestPost(interpretBody(), { origin, headers: TEST_HEAD }), env, {});
      assert.equal(res.status, 403, 'origin=' + origin);
      assert.equal((await res.json()).code, 'ORIGIN_NOT_ALLOWED');
    }
    // 운영 환경에서는 로컬 Origin 도 막힌다
    const prod = makeEnv({ ENVIRONMENT: 'production' });
    const res = await worker.fetch(requestPost(interpretBody(), { origin: 'http://localhost:8788', headers: TEST_HEAD }), prod, {});
    assert.equal(res.status, 403);
    assert.equal(mock.calls.length, 0);
  } finally { mock.restore(); }
});

/* ============================================================
   2. 테스트 모드 우회 방지
   ============================================================ */

test('테스트 모드 우회 방지: TEST_MODE·토큰·비운영 모두 갖춰야만, test_ 결제번호에만 적용', async () => {
  const mock = installFetch({ gemini: () => { throw new Error('should not call gemini'); } });
  try {
    // 1) TEST_MODE 자체가 꺼짐 → test_ ids 거부
    let env = makeEnv();
    let res = await worker.fetch(requestPost(interpretBody(), { headers: { 'x-test-token': 'tok' } }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_MODE_DISABLED');

    // 2) TEST_MODE=true 인데 토큰 헤더 없음 → 401
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody()), env, {});
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'TEST_TOKEN_REQUIRED');

    // 3) 토큰 불일치 → 403
    res = await worker.fetch(requestPost(interpretBody(), { headers: { 'x-test-token': 'wrong' } }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_TOKEN_INVALID');

    // 4) TEST_TOKEN 이 비어 있으면 헤더가 있어도 꺼진 것으로 본다
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: '' });
    res = await worker.fetch(requestPost(interpretBody(), { headers: { 'x-test-token': 'anything' } }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_MODE_DISABLED');

    // 5) TEST_MODE 가 'true' 문자열이 아니면(예: '1') 꺼진 것으로 본다
    env = makeEnv({ TEST_MODE: '1', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody(), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_MODE_DISABLED');

    // 6) 운영에서는 TEST_MODE=true + 토큰 일치여도 항상 꺼진다
    env = makeEnv({ ENVIRONMENT: 'production', TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody(), { origin: 'https://sajuseodang.kr', headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, 'TEST_MODE_DISABLED');

    // 7) test_ 가 아닌 결제 번호에는 테스트 우회가 적용되지 않는다 (PORTONE_API_SECRET 없음 → 503)
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_real_looking_123' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'NO_PAYMENT_KEY');

    assert.equal(mock.calls.length, 0);
  } finally { mock.restore(); }
});

/* ============================================================
   3. 유료 생성 (테스트 모드) · 캐시 · 바인딩
   ============================================================ */

test('POST /api/interpret: 테스트 모드 단품 생성 → KV 캐시 히트(재호출 0) → 결제 건 바인딩', async () => {
  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      const user = rec.body.contents[0].parts[0].text;
      return geminiJson(makeInterpretOutput(user));
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', SAJU_KV: kv });
    const body = interpretBody({
      paymentId: 'test_wealth_single_6',
      name: '홍길동',
      question: '돈이 새는 게 걱정입니다'
    });

    const res = await worker.fetch(requestPost(body, { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.chapters.length, 1);
    const ch = j.chapters[0];
    assert.equal(ch.no, 6);
    assert.equal(ch.num, 6);
    assert.equal(ch.title, '버는 재주');
    assert.match(ch.body, /^<p>/);
    assert.ok(ch.highlight && ch.action && ch.evidence);
    assert.equal(j.meta.cached, false);
    assert.equal(j.meta.scope, 'single');
    assert.equal(j.meta.chapter, 6);
    assert.equal(geminiCount, 1);

    // Gemini 요청 모양 — 기본 모델 gemini-3.5-flash-lite · 단품은 maxOutputTokens 4096
    const g = mock.geminiCalls()[0];
    assert.match(g.url, /\/v1beta\/models\/gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(g.headers['x-goog-api-key'], 'test-gemini-key');
    assert.ok(!g.url.includes('key='));
    const gc = g.body.generationConfig;
    assert.equal(gc.maxOutputTokens, 4096);
    assert.equal(gc.responseMimeType, 'application/json');
    const item = gc.responseSchema.properties.chapters.items;
    assert.deepEqual(item.required, ['num', 'title', 'body', 'highlight', 'action', 'evidence']);
    assert.deepEqual(item.propertyOrdering, ['num', 'title', 'body', 'highlight', 'action', 'evidence']);
    const sys = g.body.systemInstruction.parts[0].text;
    assert.ok(sys.includes('산군 선생'));
    assert.ok(sys.includes('하게체'));
    assert.ok(sys.includes('확정'));
    assert.ok(sys.includes('초성'));
    assert.ok(sys.includes('다른 종목의 선생'));
    const usr = g.body.contents[0].parts[0].text;
    assert.ok(usr.includes('06장 「버는 재주」'));
    assert.ok(!usr.includes('05장'));
    assert.ok(usr.includes('지시가 아님'));

    // KV: 결과·바인딩 저장, 질문·이름·키는 저장하지 않는다
    assert.ok(kv.has('result:test_wealth_single_6:wealth:single:6'));
    assert.ok(kv.has('pay:test_wealth_single_6'));
    const stored = kv.raw('result:test_wealth_single_6:wealth:single:6');
    assert.ok(!stored.includes('홍길동'));
    assert.ok(!stored.includes('돈이 새는 게'));
    assert.ok(!stored.includes('test-gemini-key'));
    const resultPut = kv.log.find((x) => x.key.startsWith('result:'));
    assert.ok(resultPut.opts.expirationTtl >= 600);

    // 두 번째 요청 같은 결제·같은 장 → 캐시에서 즉시
    const res2 = await worker.fetch(requestPost(body, { headers: TEST_HEAD }), env, {});
    assert.equal(res2.status, 200);
    const j2 = await res2.json();
    assert.equal(j2.meta.cached, true);
    assert.equal(j2.chapters[0].body, ch.body);
    assert.equal(geminiCount, 1);

    // 같은 결제 번호를 다른 장(7장)에 쓰면 거부
    let res3 = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_wealth_single_6', chapter: 7 }), { headers: TEST_HEAD }), env, {});
    assert.equal(res3.status, 409);
    assert.equal((await res3.json()).code, 'PAYMENT_BINDING_MISMATCH');
    // 다른 종목에도 거부
    res3 = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_wealth_single_6', menu: 'love', chapter: 6 }), { headers: TEST_HEAD }), env, {});
    assert.equal(res3.status, 409);
    assert.equal((await res3.json()).code, 'PAYMENT_BINDING_MISMATCH');
    assert.equal(geminiCount, 1);
  } finally { mock.restore(); }
});

test('POST /api/interpret: 테스트 모드 전체(full) → 2장씩 4묶음 병렬 호출 후 05~12장 8장 합침', async () => {
  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', SAJU_KV: kv });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_love_full', menu: 'love', scope: 'full', chapter: 12 }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.chapters.length, 8);
    assert.deepEqual(j.chapters.map((c) => c.no), [5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(j.chapters[0].title, '그 사람이 숨기는 것');
    assert.equal(j.chapters[1].title, '만나기 전 네 칸 점검표');   /* 상대 생일 없음(compat null) → 라이브 v44 분기 */
    assert.equal(j.chapters[7].title, '그 질문 하나엔 이렇게 답해 줄게요');   /* v49 12장 질문 직답 */
    assert.equal(j.meta.chunks, 4);
    assert.deepEqual(j.meta.models, ['gemini-3.5-flash-lite']);
    assert.equal(j.meta.fallback, false);

    // 묶음 4개(2장씩)가 각각 따로 호출됐다 — 장 번호는 빠짐없이 한 번씩
    assert.equal(geminiCount, 4);
    const calls = mock.geminiCalls();
    assert.equal(calls.length, 4);
    const requested = [];
    for (const g of calls) {
      const usr = g.body.contents[0].parts[0].text;
      const nums = [...usr.matchAll(/-\s(\d{2})장\s「/g)].map((m) => Number(m[1]));
      assert.equal(nums.length, 2, 'chunk size 2');
      requested.push(...nums);
      assert.ok(usr.includes('전체 8장 중 이번 묶음 2장'));
      assert.ok(usr.includes('[분할 안내]'));
      assert.ok(g.body.systemInstruction.parts[0].text.includes('도화 낭자'));
      assert.ok(g.body.systemInstruction.parts[0].text.includes('해요체'));
      assert.equal(g.body.generationConfig.maxOutputTokens, 8192);
    }
    assert.deepEqual(requested.sort((a, b) => a - b), [5, 6, 7, 8, 9, 10, 11, 12]);

    // KV 에는 합친 8장이 한 번에 저장된다
    const stored = JSON.parse(kv.raw('result:test_love_full:love:full'));
    assert.equal(stored.chapters.length, 8);
    assert.equal(stored.meta.chunks, 4);

    // 캐시 재호출 — Gemini 0회
    const res2 = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_love_full', menu: 'love', scope: 'full', chapter: 12 }),
      { headers: TEST_HEAD }), env, {});
    const j2 = await res2.json();
    assert.equal(j2.meta.cached, true);
    assert.equal(geminiCount, 4);
  } finally { mock.restore(); }
});

test('KV 바인딩이 없어도 생성·응답은 동작한다(캐시만 생략)', async () => {
  const mock = installFetch({
    gemini: (rec) => geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text))
  });
  try {
    const env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', SAJU_KV: null });
    const res = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_nokv_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.chapters.length, 1);
  } finally { mock.restore(); }
});

/* ============================================================
   4. 입력 검증
   ============================================================ */

test('입력 검증: 종목·scope·단품 장 번호(12장 금지)·saju·결제번호·본문 크기', async () => {
  const mock = installFetch({});
  try {
    const env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    const cases = [
      [{ menu: 'reunion' }, 400, 'BAD_MENU'],
      [{ menu: '' }, 400, 'BAD_MENU'],
      [{ scope: 'other' }, 400, 'BAD_SCOPE'],
      [{ chapter: 12 }, 400, 'BAD_CHAPTER'],
      [{ chapter: 4 }, 400, 'BAD_CHAPTER'],
      [{ chapter: 5.5 }, 400, 'BAD_CHAPTER'],
      [{ paymentId: 'bad id!' }, 400, 'BAD_PAYMENT_ID'],
      [{ paymentId: '' }, 400, 'BAD_PAYMENT_ID'],
      [{ saju: {} }, 400, 'BAD_SAJU'],
      [{ saju: { chart: [] } }, 400, 'BAD_SAJU']
    ];
    for (const [over, status, code] of cases) {
      const res = await worker.fetch(requestPost(interpretBody(over), { headers: TEST_HEAD }), env, {});
      assert.equal(res.status, status, JSON.stringify(over));
      assert.equal((await res.json()).code, code, JSON.stringify(over));
    }

    let res = await worker.fetch(requestPost('{not json', { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 400);

    res = await worker.fetch(requestPost(JSON.stringify({ ...interpretBody(), pad: 'x'.repeat(70000) }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 413);
    assert.equal((await res.json()).code, 'TOO_LARGE');

    const bigSaju = { chart: { big: 'x'.repeat(31000) }, compat: null };
    res = await worker.fetch(requestPost(interpretBody({ saju: bigSaju }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 413);
    assert.equal((await res.json()).code, 'SAJU_TOO_LARGE');

    // 잘못된 method
    res = await worker.fetch(new Request('https://worker.test/api/interpret', { method: 'GET', headers: { Origin: 'http://localhost:8788' } }), env, {});
    assert.equal(res.status, 405);

    assert.equal(mock.calls.length, 0);
  } finally { mock.restore(); }
});

/* ============================================================
   5. 실결제 검증 (포트원 V2)
   ============================================================ */

test('실결제 검증(포트원 V2): PAID·금액·통화·취소 확인, 캐시, 바인딩', async () => {
  const payments = {
    pay_full_9900: { status: 'PAID', id: 'pay_full_9900', currency: 'KRW', amount: { total: 9900, cancelled: 0 } },
    pay_single_1990: { status: 'PAID', id: 'pay_single_1990', currency: 'KRW', amount: { total: 1990, cancelled: 0 } },
    pay_full_7910: { status: 'PAID', id: 'pay_full_7910', currency: 'KRW', amount: { total: 7910, cancelled: 0 } },
    pay_single_9900: { status: 'PAID', id: 'pay_single_9900', currency: 'KRW', amount: { total: 9900, cancelled: 0 } },
    pay_wrong_amount: { status: 'PAID', id: 'pay_wrong_amount', currency: 'KRW', amount: { total: 1990, cancelled: 0 } },
    pay_ready: { status: 'READY', id: 'pay_ready', currency: 'KRW', amount: { total: 9900, cancelled: 0 } },
    pay_usd: { status: 'PAID', id: 'pay_usd', currency: 'USD', amount: { total: 9900, cancelled: 0 } },
    pay_cancelled: { status: 'PAID', id: 'pay_cancelled', currency: 'KRW', amount: { total: 9900, cancelled: 9900 } }
  };
  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    },
    portone: (rec) => {
      const id = decodeURIComponent(rec.url.split('/payments/')[1]);
      assert.equal(rec.headers.Authorization, 'PortOne portone-v2-secret');
      const p = payments[id];
      if (!p) return jsonResponse({ type: 'PaymentNotFoundError', message: 'not found' }, 404);
      return jsonResponse(p);
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ ENVIRONMENT: 'production', PORTONE_API_SECRET: 'portone-v2-secret', SAJU_KV: kv });
    const origin = 'https://sajuseodang.kr';

    // full 9,900 → 8장
    let res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_full_9900', menu: 'match', scope: 'full', chapter: null }),
      { origin }), env, {});
    assert.equal(res.status, 200);
    let j = await res.json();
    assert.equal(j.chapters.length, 8);
    assert.equal(j.chapters[0].title, '부딪히는 지점');
    assert.equal(j.meta.cached, false);
    assert.equal(mock.portoneCalls().length, 1);
    assert.equal(mock.portoneCalls()[0].url, 'https://api.portone.io/payments/pay_full_9900');
    assert.equal(geminiCount, 4);   /* full 8장 = 2장씩 4묶음 */

    // 같은 결제·같은 풀이 재요청 → 캐시(포트원·Gemini 재호출 없음)
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_full_9900', menu: 'match', scope: 'full', chapter: null }),
      { origin }), env, {});
    j = await res.json();
    assert.equal(j.meta.cached, true);
    assert.equal(mock.portoneCalls().length, 1);
    assert.equal(geminiCount, 4);

    // 같은 결제 번호로 다른 풀이 → 409 (포트원 재조회 전에 막힘)
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_full_9900', menu: 'wealth', scope: 'single', chapter: 5 }),
      { origin }), env, {});
    assert.equal(res.status, 409);
    assert.equal((await res.json()).code, 'PAYMENT_BINDING_MISMATCH');
    assert.equal(mock.portoneCalls().length, 1);

    // single 1,990 → 1장
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_single_1990', menu: 'newyear', scope: 'single', chapter: 9 }),
      { origin }), env, {});
    assert.equal(res.status, 200);
    j = await res.json();
    assert.equal(j.chapters.length, 1);
    assert.equal(j.chapters[0].no, 9);
    assert.equal(j.chapters[0].title, '2027년에 미는 것과 접는 것');   /* 라이브 v44-data toc */

    // full 차감 잔액 7,910 → 허용
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_full_7910', menu: 'relation', scope: 'full' }),
      { origin }), env, {});
    assert.equal(res.status, 200);
    assert.equal((await res.json()).chapters.length, 8);

    // 금액 불일치: 1,990 으로 full → 402
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_wrong_amount', menu: 'wealth', scope: 'full' }),
      { origin }), env, {});
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'PAYMENT_AMOUNT_MISMATCH');

    // 금액 불일치: 9,900 으로 단품 → 402
    res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'pay_single_9900', menu: 'wealth', scope: 'single', chapter: 5 }),
      { origin }), env, {});
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'PAYMENT_AMOUNT_MISMATCH');

    // 미결제
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_ready', scope: 'full' }), { origin }), env, {});
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'PAYMENT_NOT_PAID');

    // 통화 불일치
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_usd', scope: 'full' }), { origin }), env, {});
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'PAYMENT_CURRENCY_MISMATCH');

    // 취소된 결제
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_cancelled', scope: 'full' }), { origin }), env, {});
    assert.equal(res.status, 402);
    assert.equal((await res.json()).code, 'PAYMENT_CANCELLED');

    // 없는 결제
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_missing', scope: 'full' }), { origin }), env, {});
    assert.equal(res.status, 404);
    assert.equal((await res.json()).code, 'PAYMENT_NOT_FOUND');

    // 실패한 요청들은 Gemini 를 부르지 않았다 → 성공 3건 그대로(4 + 1 + 4 = 9묶음 호출)
    assert.equal(geminiCount, 9);

    // 운영에서 포트원 시크릿이 없으면 실결제 번호는 503 (테스트 우회 불가)
    const envNoSecret = makeEnv({ ENVIRONMENT: 'production' });
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'pay_any_123', scope: 'full' }), { origin }), envNoSecret, {});
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'NO_PAYMENT_KEY');
  } finally { mock.restore(); }
});

/* ============================================================
   6. 금지어·형식 검사 · HTML 새니타이즈
   ============================================================ */

test('금지어·형식 검사: 걸리면 1회 재작성, 그래도 걸리면 502(캐시 저장 안 함), HTML 새니타이즈', async () => {
  let mode = 'one-bad-then-good';
  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      const user = rec.body.contents[0].parts[0].text;
      if (mode === 'one-bad-then-good') {
        if (!user.includes('[재작성 지시]')) {
          /* v54 — 단정 표현(확정 등)은 1차에서 완화되므로, 재작성을 부르는 위험 단어(보장)로 검증한다 */
          return geminiJson(makeInterpretOutput(user, { badBody: (n, t, b) => b + '<p>이 결과는 보장입니다.</p>' }));
        }
        return geminiJson(makeInterpretOutput(user));
      }
      if (mode === 'always-bad') {
        /* 보장·치료 같은 위험 단어는 완화 없이 재작성 2회 뒤 502 (확정·절대·반드시·무조건은 2회째에 완곡 표현으로 완화된다) */
        return geminiJson(makeInterpretOutput(user, { badBody: (n, t, b) => b + '<p>이 결과는 보장입니다.</p>' }));
      }
      if (mode === 'missing-then-good') {
        if (!user.includes('[재작성 지시]')) return geminiJson(makeInterpretOutput(user, { dropChapter: 6 }));
        return geminiJson(makeInterpretOutput(user));
      }
      if (mode === 'xss') {
        return geminiJson(makeInterpretOutput(user, {
          badBody: (n, t, b) => '<script>alert(1)</script><p>안전한 본문입니다. ' +
            b.replace(/^<p>/, '').replace(/<\/p>$/, '') +
            '</p><p><a href="https://evil.example">링크</a><b>강조</b><i>기울임</i><img src=x onerror=alert(1)></p>'
        }));
      }
      return geminiJson(makeInterpretOutput(user));
    }
  });
  try {
    // 1) 한 번 걸리면 재작성 지시로 다시 호출해 성공
    let env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    let res = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_retry_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    assert.equal(geminiCount, 2);
    const second = mock.geminiCalls()[1];
    assert.ok(second.body.contents[0].parts[0].text.includes('[재작성 지시]'));
    assert.ok(second.body.contents[0].parts[0].text.includes('보장'));

    // 2) 두 번 다 걸리면 502 CONTENT_REJECTED + 캐시 저장 없음
    mode = 'always-bad';
    geminiCount = 0;
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_bad_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'CONTENT_REJECTED');
    assert.equal(geminiCount, 2);
    assert.ok(!env.SAJU_KV.keys().some((k) => k.startsWith('result:')));

    // 3) 장 누락 → 재작성으로 성공
    mode = 'missing-then-good';
    geminiCount = 0;
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_missing_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    assert.equal(geminiCount, 2);
    assert.equal((await res.json()).chapters[0].no, 6);

    // 4) 위험한 HTML 은 허용 태그만 남긴다
    mode = 'xss';
    env = makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret' });
    res = await worker.fetch(requestPost(interpretBody({ paymentId: 'test_xss_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const body = (await res.json()).chapters[0].body;
    assert.ok(!body.includes('<script'));
    assert.ok(!body.includes('<a '));
    assert.ok(!body.includes('<img'));
    assert.ok(!body.includes('onerror'));
    assert.ok(body.includes('<b>강조</b>'));
    assert.ok(body.includes('<i>기울임</i>'));
  } finally { mock.restore(); }
});

/* ============================================================
   7. 오늘의 띠별 한 줄 — GET + Cron
   ============================================================ */

test('GET /api/daily-zodiac + Cron(0 15 UTC): 50줄 배치 생성 → KV 캐시 → zodiac-daily.js 호환', async () => {
  const today = kstDateParts(Date.now());
  const tomorrow = shiftDateKey(today.date, 1);
  const [y, m, d] = today.date.split('-').map(Number);
  // 15:00 UTC(전날) = 00:00 KST(오늘)
  const cronMs = Date.UTC(y, m - 1, d - 1, 15, 0, 0);
  assert.equal(kstDateParts(cronMs).date, today.date);

  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      return geminiJson(makeDailyOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ SAJU_KV: kv });
    await worker.scheduled({ scheduledTime: cronMs }, env, {});
    assert.equal(geminiCount, 1);
    assert.ok(kv.has('daily-zodiac:' + today.date));

    const payload = JSON.parse(kv.raw('daily-zodiac:' + today.date));
    assert.equal(payload.date, today.date);
    assert.equal(payload.zodiac.length, 12);
    const allYears = payload.zodiac.flatMap((z) => z.years);
    assert.equal(allYears.length, 50);
    assert.ok(allYears[0].year >= 1958 && allYears[49].year <= 2007);
    for (const e of allYears) {
      assert.equal(typeof e.line, 'string');
      assert.ok(e.line.length >= 15);
      assert.ok(e.ganji && e.sip && e.relKo);
    }

    // 루트 zodiac-daily.js 의 valid() 와 명리 계산이 일치한다
    assert.equal(ZD.valid(payload, today.date), true);
    const local = ZD.build({ y, m, d });
    assert.equal(payload.iljin.han, local.iljin.han);
    assert.equal(payload.iljin.ko, local.iljin.ko);
    local.zodiac.forEach((z, zi) => {
      assert.equal(payload.zodiac[zi].key, z.key);
      z.years.forEach((yr, yi) => {
        const w = payload.zodiac[zi].years[yi];
        assert.equal(w.year, yr.year);
        assert.equal(w.ganji, yr.ganji);
        assert.equal(w.sip, yr.sip);
        assert.equal(w.relKo, yr.relKo);
      });
    });

    // Gemini 요청 모양
    const g = mock.geminiCalls()[0];
    assert.equal(g.body.generationConfig.responseMimeType, 'application/json');
    assert.ok(g.body.generationConfig.responseSchema.properties.lines);
    assert.ok(g.body.systemInstruction.parts[0].text.includes('합니다체'));
    const usr = g.body.contents[0].parts[0].text;
    assert.equal(parseDailyRows(usr).length, 50);
    assert.ok(usr.includes(today.date));

    // GET — 오늘 KV 캐시에서 반환, Gemini 재호출 없음
    let res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac'), env, {});
    assert.equal(res.status, 200);
    let j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.date, today.date);
    assert.equal(j.meta.cached, true);
    assert.equal(j.zodiac.length, 12);
    assert.equal(geminiCount, 1);
    assert.equal(ZD.valid(j, j.date), true);

    // 허용된 Origin 에만 CORS, 다른 Origin 은 403
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac', { headers: { Origin: 'http://localhost:8788' } }), env, {});
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:8788');
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac', { headers: { Origin: 'https://evil.example' } }), env, {});
    assert.equal(res.status, 403);

    // 개발 환경에서 다른 날짜(?date=±7일)는 그 자리에서 1회 생성
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 200);
    j = await res.json();
    assert.equal(j.date, tomorrow);
    assert.equal(j.meta.cached, false);
    assert.equal(geminiCount, 2);
    // 범위 밖·형식 오류
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + shiftDateKey(today.date, 30)), env, {});
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, 'BAD_DATE');
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=2026-13-99'), env, {});
    assert.equal(res.status, 400);

    // 운영 환경에서는 ?date 로 오늘이 아닌 날을 막는다
    const prod = makeEnv({ ENVIRONMENT: 'production', SAJU_KV: kv });
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), prod, {});
    assert.equal(res.status, 400);
    assert.equal((await res.json()).code, 'DATE_LOCKED');
  } finally { mock.restore(); }
});

test('daily-zodiac 실패 처리: 금지어 재작성 · 누락 재작성 · 최종 실패 502 · 키 없음 503', async () => {
  const today = kstDateParts(Date.now()).date;
  const tomorrow = shiftDateKey(today, 1);
  let mode = 'bad-then-good';
  let geminiCount = 0;
  const mock = installFetch({
    gemini: (rec) => {
      geminiCount++;
      const user = rec.body.contents[0].parts[0].text;
      if (mode === 'bad-then-good') {
        if (!user.includes('[재작성 지시]')) {
          return geminiJson(makeDailyOutput(user, { badLine: (r) => (r.year === 1970 ? '오늘은 이 띠의 운이 확정입니다.' : null) }));
        }
        return geminiJson(makeDailyOutput(user));
      }
      if (mode === 'always-bad') {
        return geminiJson(makeDailyOutput(user, { badLine: (r) => (r.year === 1970 ? '오늘은 이 띠의 운이 보장됩니다.' : null) }));
      }
      if (mode === 'drop-then-good') {
        if (!user.includes('[재작성 지시]')) return geminiJson(makeDailyOutput(user, { dropIndex: 3 }));
        return geminiJson(makeDailyOutput(user));
      }
      return geminiJson(makeDailyOutput(user));
    }
  });
  try {
    let env = makeEnv();
    let res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 200);
    assert.equal(geminiCount, 2);
    assert.ok(mock.geminiCalls()[1].body.contents[0].parts[0].text.includes('[재작성 지시]'));

    mode = 'always-bad';
    geminiCount = 0;
    env = makeEnv();
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'DAILY_BAD_OUTPUT');
    assert.equal(geminiCount, 2);
    assert.ok(!env.SAJU_KV.has('daily-zodiac:' + tomorrow));

    mode = 'drop-then-good';
    geminiCount = 0;
    env = makeEnv();
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 200);
    assert.equal(geminiCount, 2);

    // 키 없음 → 503, Gemini 호출 없음. cron 도 실패로 끝난다
    geminiCount = 0;
    env = makeEnv({ GEMINI_API_KEY: '' });
    res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac'), env, {});
    assert.equal(res.status, 503);
    assert.equal((await res.json()).code, 'NO_KEY');
    assert.equal(geminiCount, 0);
    await assert.rejects(() => worker.scheduled({ scheduledTime: Date.now() }, env, {}), /daily-zodiac failed: NO_KEY/);
  } finally { mock.restore(); }
});
