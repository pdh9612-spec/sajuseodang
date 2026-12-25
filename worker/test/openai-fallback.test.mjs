/* OpenAI gpt-4o-mini 크로스 벤더 폴백 · 금지어 단정 표현 완화 모의 테스트 */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {
  callGemini, geminiModel, geminiFallbackModel,
  OPENAI_MIN_REMAINING_MS, GEMINI_TRIES_WITH_OPENAI, RETRY_BACKOFF_UNITS
} from '../src/gemini.js';
import {
  openaiKey, openaiModel, DEFAULT_OPENAI_MODEL, OPENAI_ENDPOINT, classifyOpenAIStatus
} from '../src/openai.js';
import { buildSystemPrompt, DAILY_SYSTEM, softenAssertions, cleanAiTic, scanForbidden, onlySoftenable, AI_TIC_FORBIDDEN, AI_TIC_LABELS } from '../src/prompts.js';
import { kstDateParts, shiftDateKey } from '../src/util.js';
import {
  FakeKV, makeEnv, interpretBody, requestPost,
  makeInterpretOutput, makeDailyOutput, geminiJson, openaiJson, installFetch
} from './helpers.mjs';

const TEST_HEAD = { 'x-test-token': 'local-secret' };
const PRIMARY_TRIES = 1 + RETRY_BACKOFF_UNITS.length;

function testEnv(over = {}) {
  return makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', ...over });
}

function httpError(status, message) {
  return new Response(JSON.stringify({ error: { code: status, message: message || 'err' } }), {
    status, headers: { 'Content-Type': 'application/json' }
  });
}

function openaiSuccess(rec) {
  return openaiJson(makeInterpretOutput(rec.body.messages[1].content));
}

/* ============================================================
   1. 설정 기본값 · 오류 분류
   ============================================================ */

test('OpenAI 폴백 기본값: gpt-4o-mini · OPENAI_FALLBACK_MODEL 로 변경 · 상태 분류', () => {
  assert.equal(DEFAULT_OPENAI_MODEL, 'gpt-4o-mini');
  assert.equal(OPENAI_ENDPOINT, 'https://api.openai.com/v1/chat/completions');
  assert.equal(openaiModel({}), 'gpt-4o-mini');
  assert.equal(openaiModel({ OPENAI_FALLBACK_MODEL: ' gpt-4.1-mini ' }), 'gpt-4.1-mini');
  assert.equal(openaiKey({}), '');
  assert.equal(openaiKey({ OPENAI_API_KEY: ' sk-test ' }), 'sk-test');
  assert.equal(classifyOpenAIStatus(429), 'OPENAI_RATE_LIMITED');
  assert.equal(classifyOpenAIStatus(401), 'OPENAI_AUTH');
  assert.equal(classifyOpenAIStatus(403), 'OPENAI_AUTH');
  assert.equal(classifyOpenAIStatus(404), 'OPENAI_MODEL_NOT_FOUND');
  assert.equal(classifyOpenAIStatus(500), 'OPENAI_UPSTREAM');
  assert.equal(classifyOpenAIStatus(503), 'OPENAI_UPSTREAM');
  assert.equal(classifyOpenAIStatus(400), 'OPENAI_BAD_REQUEST');
  /* OpenAI 폴백이 있으면 1차 재시도는 4회(1+3), 마감에 15초를 남긴다 */
  assert.equal(GEMINI_TRIES_WITH_OPENAI, 4);
  assert.equal(OPENAI_MIN_REMAINING_MS, 15000);
});

/* ============================================================
   2. 크로스 벤더 폴백
   ============================================================ */

test('Gemini 503 연속 → OPENAI_API_KEY 있으면 gpt-4o-mini 폴백 성공 (fallback:true · models 포함)', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'The model is currently experiencing high demand'),
    openai: openaiSuccess
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key', SAJU_KV: kv });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_503_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.chapters.length, 1);
    assert.equal(j.chapters[0].no, 6);
    assert.equal(j.meta.model, 'gpt-4o-mini');
    assert.equal(j.meta.fallback, true);
    assert.equal(j.meta.fallbackProvider, 'openai');
    assert.deepEqual(j.meta.models, ['gpt-4o-mini']);

    /* 일시 오류는 성공 크로스 벤더 폴백이 있으면 과도하게 재시도하지 않는다(1+3회) */
    const gCalls = mock.geminiCalls();
    const oCalls = mock.openaiCalls();
    assert.equal(gCalls.length, GEMINI_TRIES_WITH_OPENAI);
    assert.ok(gCalls.every((c) => c.url.includes('/models/gemini-3.5-flash-lite:generateContent')));
    assert.equal(oCalls.length, 1);

    const o = oCalls[0];
    assert.equal(o.url, OPENAI_ENDPOINT);
    assert.equal(o.method, 'POST');
    assert.equal(o.headers['Authorization'], 'Bearer test-openai-key');
    assert.equal(o.headers['Content-Type'], 'application/json');
    assert.equal(o.body.model, 'gpt-4o-mini');
    assert.deepEqual(o.body.response_format, { type: 'json_object' });
    assert.equal(o.body.max_tokens, 4096);
    assert.equal(o.body.temperature, 0.85);
    assert.equal(o.body.messages.length, 2);
    assert.equal(o.body.messages[0].role, 'system');
    assert.ok(o.body.messages[0].content.includes('산군 선생'));
    assert.equal(o.body.messages[1].role, 'user');
    assert.ok(o.body.messages[1].content.includes('06장 「버는 재주」'));

    /* KV 저장 결과에 키가 남지 않는다 */
    const stored = kv.raw('result:test_oai_503_6:wealth:single:6');
    assert.ok(stored);
    assert.ok(!stored.includes('test-openai-key'));
    assert.ok(!stored.includes('test-gemini-key'));
  } finally { mock.restore(); }
});

test('OPENAI_API_KEY 없으면 기존 GEMINI_FALLBACK_MODEL(gemini-3.5-flash) 폴백 동작 (하위 호환)', async () => {
  const mock = installFetch({
    gemini: (rec) => {
      if (rec.url.includes('gemini-3.5-flash-lite')) return httpError(503, 'high demand');
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    },
    openai: () => { throw new Error('OpenAI must not be called without OPENAI_API_KEY'); }
  });
  try {
    const env = testEnv();
    assert.equal(openaiKey(env), '');
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_nokey_gemini_fb_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.model, 'gemini-3.5-flash');
    assert.equal(j.meta.fallback, true);
    assert.equal(j.meta.fallbackProvider, 'gemini');
    assert.deepEqual(j.meta.models, ['gemini-3.5-flash']);
    /* 기존과 같이 1차 재시도 전부(1+8) + 폴백 1회, OpenAI 호출 0 */
    assert.equal(mock.geminiCalls().length, PRIMARY_TRIES + 1);
    assert.equal(mock.openaiCalls().length, 0);
  } finally { mock.restore(); }
});

test('Gemini 404(모델 제공 중단) → 재시도 없이 곧바로 OpenAI 폴백', async () => {
  const mock = installFetch({
    gemini: () => httpError(404, 'no longer available to new users'),
    openai: openaiSuccess
  });
  try {
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key' });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_404_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.model, 'gpt-4o-mini');
    assert.equal(j.meta.fallback, true);
    assert.equal(j.meta.fallbackProvider, 'openai');
    assert.equal(mock.geminiCalls().length, 1);
    assert.equal(mock.openaiCalls().length, 1);
  } finally { mock.restore(); }
});

test('OPENAI_FALLBACK_MODEL 로 모델을 바꿀 수 있다', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'high demand'),
    openai: openaiSuccess
  });
  try {
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key', OPENAI_FALLBACK_MODEL: 'gpt-4.1-mini' });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_custom_model_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.model, 'gpt-4.1-mini');
    assert.equal(mock.openaiCalls()[0].body.model, 'gpt-4.1-mini');
  } finally { mock.restore(); }
});

test('OpenAI 폴백도 500 → 502 GEMINI_UPSTREAM · 결과는 캐시하지 않는다', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'high demand'),
    openai: () => httpError(500, 'internal server error')
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key', SAJU_KV: kv });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_500_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    const j = await res.json();
    assert.equal(j.code, 'GEMINI_UPSTREAM');
    assert.equal(mock.openaiCalls().length, 1);
    assert.ok(!kv.keys().some((k) => k.startsWith('result:')));
  } finally { mock.restore(); }
});

test('OpenAI 폴백 타임아웃(AbortController) → 502 GEMINI_UPSTREAM · 캐시 없음', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'high demand'),
    openai: (rec) => new Promise((resolve, reject) => {
      if (!rec.signal) return reject(new Error('signal missing'));
      rec.signal.addEventListener('abort', () => reject(new Error('aborted')));
    })
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key', SAJU_KV: kv, OPENAI_TIMEOUT_MS: '40' });
    const t0 = Date.now();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_timeout_6' }), { headers: TEST_HEAD }), env, {});
    const elapsed = Date.now() - t0;
    assert.equal(res.status, 502);
    const j = await res.json();
    assert.equal(j.code, 'GEMINI_UPSTREAM');
    assert.ok(elapsed < 3000, 'timeout should abort quickly in test, elapsed=' + elapsed);
    assert.equal(mock.openaiCalls().length, 1);
    assert.ok(!kv.keys().some((k) => k.startsWith('result:')));
  } finally { mock.restore(); }
});

test('OpenAI 폴백 429 → 429 GEMINI_RATE_LIMITED', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'high demand'),
    openai: () => httpError(429, 'rate limit')
  });
  try {
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key' });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_429_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 429);
    assert.equal((await res.json()).code, 'GEMINI_RATE_LIMITED');
  } finally { mock.restore(); }
});

test('전체 8장 병렬: 일부 묶음만 OpenAI 폴백 → models 에 두 모델 · fallbackProvider openai', async () => {
  const mock = installFetch({
    gemini: (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      if (usr.includes('09장')) return httpError(503, 'high demand');
      return geminiJson(makeInterpretOutput(usr));
    },
    openai: (rec) => openaiJson(makeInterpretOutput(rec.body.messages[1].content))
  });
  try {
    const env = testEnv({ OPENAI_API_KEY: 'test-openai-key' });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_oai_full_mixed', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.deepEqual(j.chapters.map((c) => c.no), [5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(j.meta.chunks, 4);
    assert.equal(j.meta.fallback, true);
    assert.equal(j.meta.fallbackProvider, 'openai');
    assert.ok(j.meta.models.includes('gemini-3.5-flash-lite'));
    assert.ok(j.meta.models.includes('gpt-4o-mini'));
    /* 실패한 묶음(9,10장)만 1차 4회 + OpenAI 1회, 나머지 3묶음은 1회씩 */
    assert.equal(mock.geminiCalls().length, 3 + GEMINI_TRIES_WITH_OPENAI);
    assert.equal(mock.openaiCalls().length, 1);
    assert.ok(mock.openaiCalls()[0].body.messages[1].content.includes('09장'));
  } finally { mock.restore(); }
});

test('OpenAI 폴백 예산: 마감에 15초를 남기고 Gemini 재시도를 4회에서 끊는다', async () => {
  const mock = installFetch({
    gemini: () => httpError(503, 'high demand'),
    openai: openaiSuccess
  });
  try {
    const env = { GEMINI_API_KEY: 'test-gemini-key', OPENAI_API_KEY: 'test-openai-key', GEMINI_RETRY_BASE_MS: '0' };
    const deadline = Date.now() + 25000;
    const r = await callGemini(env, {
      system: 's', user: '요청한 06장을 써라', schema: { type: 'OBJECT' },
      maxOutputTokens: 64, temperature: 0, deadline, label: 'ch6'
    });
    assert.equal(r.ok, true);
    assert.equal(r.fallback, true);
    assert.equal(r.fallbackProvider, 'openai');
    assert.equal(r.provider, 'openai');
    assert.equal(r.model, 'gpt-4o-mini');
    assert.equal(mock.geminiCalls().length, GEMINI_TRIES_WITH_OPENAI);
    assert.equal(mock.openaiCalls().length, 1);
    /* OpenAI 요청에도 같은 system/user 프롬프트가 그대로 전달된다 */
    assert.equal(mock.openaiCalls()[0].body.messages[0].content, 's');
    assert.equal(mock.openaiCalls()[0].body.messages[1].content, '요청한 06장을 써라');
  } finally { mock.restore(); }
});

/* ============================================================
   3. /api/health — openaiKey boolean (값 비노출)
   ============================================================ */

test('/api/health: openaiKey boolean 반환 · 키 값은 내보내지 않는다', async () => {
  const withKey = makeEnv({ OPENAI_API_KEY: 'test-openai-secret-value' });
  let res = await worker.fetch(new Request('https://worker.test/api/health'), withKey, {});
  assert.equal(res.status, 200);
  let txt = await res.text();
  assert.ok(!txt.includes('test-openai-secret-value'));
  let j = JSON.parse(txt);
  assert.equal(j.checks.openaiKey, true);
  assert.equal(j.checks.geminiKey, true);
  assert.equal(typeof j.checks.openaiKey, 'boolean');

  const noKey = makeEnv();
  res = await worker.fetch(new Request('https://worker.test/api/health'), noKey, {});
  txt = await res.text();
  j = JSON.parse(txt);
  assert.equal(j.checks.openaiKey, false);
  assert.equal(typeof j.checks.openaiKey, 'boolean');
});

/* ============================================================
   4. 금지어 완화 — 사소한 단정 표현만 남았을 때
   ============================================================ */

test('v54 — 첫 생성에서 확정·절대·반드시·무조건만 남으면 재작성 없이 곧바로 완곡 표현으로 정리한다(softened:true 로그)', async () => {
  const bad = '<p>이 결과는 확정입니다. 절대 잊지 마시고 반드시 챙기며 무조건 피하십시오.</p>';
  let n = 0;
  const logs = [];
  const origLog = console.log;
  console.log = (...a) => { try { logs.push(JSON.parse(a.map(String).join(' '))); } catch (e) {} };
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text, { badBody: (no, t, b) => b + bad }));
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_soften_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(n, 1, '1차에서 바로 완화 — 재작성 왕복 없음');
    const ch = j.chapters[0];
    const text = [ch.body, ch.highlight, ch.action, ch.evidence].join('\n');
    assert.deepEqual(scanForbidden(text), []);
    assert.ok(!ch.body.includes('확정') && !ch.body.includes('절대') && !ch.body.includes('반드시') && !ch.body.includes('무조건'));
    assert.ok(ch.body.includes('가능성이 큽니다'));
    assert.ok(ch.body.includes('가급적'));
    assert.ok(ch.body.includes('되도록'));
    assert.ok(kv.has('result:test_soften_6:wealth:single:6'));
    const ev = logs.find((e) => e.event === 'interpret_softened');
    assert.ok(ev, 'interpret_softened 이벤트');
    assert.equal(ev.softened, true);
    assert.equal(ev.attempt, 1);
    assert.equal(ev.rewritten, false);
    assert.ok(ev.items.some((s) => s.startsWith('6:') && s.includes('확정')));
  } finally { mock.restore(); console.log = origLog; }
});

test('위험 단어(보장·치료·투자 추천)는 재작성 1회 뒤에도 그대로 502 — 완화 대상 아님', async () => {
  for (const [word, body] of [
    ['보장', '<p>이 결과는 보장입니다.</p>'],
    ['치료', '<p>지금 바로 치료를 받으십시오.</p>'],
    ['투자 추천', '<p>이 종목을 투자 추천으로 남깁니다.</p>']
  ]) {
    const mock = installFetch({
      gemini: (rec) => geminiJson(makeInterpretOutput(
        rec.body.contents[0].parts[0].text, { badBody: (no, t, b) => b + body }))
    });
    try {
      const kv = new FakeKV();
      const env = testEnv({ SAJU_KV: kv });
      const res = await worker.fetch(requestPost(
        interpretBody({ paymentId: 'test_hard_' + word.length + '_6' }), { headers: TEST_HEAD }), env, {});
      assert.equal(res.status, 502, word);
      assert.equal((await res.json()).code, 'CONTENT_REJECTED', word);
      assert.ok(!kv.keys().some((k) => k.startsWith('result:')), word);
    } finally { mock.restore(); }
  }
});

test('단정 표현과 위험 단어가 섞이면 502 · 단정 표현만 남아도 다른 문제가 있으면 502', async () => {
  // ① 반드시 + 치료 혼합 → 완화하지 않는다
  let mock = installFetch({
    gemini: (rec) => geminiJson(makeInterpretOutput(
      rec.body.contents[0].parts[0].text, { badBody: (no, t, b) => b + '<p>반드시 치료를 받으십시오.</p>' }))
  });
  try {
    const env = testEnv();
    let res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_mixed_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'CONTENT_REJECTED');
  } finally { mock.restore(); }

  // ② 반드시만 있지만 본문이 너무 짧다(다른 문제) → 완화해도 실패
  let n = 0;
  mock = installFetch({
    gemini: (rec) => {
      n++;
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text, { badBody: () => '<p>반드시 하십시오.</p>' }));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_soften_short_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'CONTENT_REJECTED');
    assert.equal(n, 2);
  } finally { mock.restore(); }
});

test('띠별 한 줄도 재작성 1회 뒤 확정만 남으면 완곡 표현으로 정리한다', async () => {
  const today = kstDateParts(Date.now()).date;
  const tomorrow = shiftDateKey(today, 1);
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      return geminiJson(makeDailyOutput(rec.body.contents[0].parts[0].text, {
        badLine: (r) => (r.year === 1970 ? '오늘은 이 띠의 운이 확정입니다.' : null)
      }));
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ SAJU_KV: kv });
    const res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 200);
    assert.equal(n, 2);
    const j = await res.json();
    const txt = JSON.stringify(j);
    assert.ok(!txt.includes('확정'));
    assert.ok(txt.includes('가능성이 큽니다'));
  } finally { mock.restore(); }
});

/* ============================================================
   5. 프롬프트 강화 · 완화 함수
   ============================================================ */

test('프롬프트: 단정 표현 대신 부드러운 표현을 쓰라는 지침이 들어간다', () => {
  const sys = buildSystemPrompt('wealth');
  assert.ok(sys.includes('절대'));
  assert.ok(sys.includes('~하는 편'));
  assert.ok(sys.includes('~할 가능성이 큼'));
  assert.ok(sys.includes('~하기 쉬움'));
  assert.ok(DAILY_SYSTEM.includes('~하는 편입니다'));
  assert.ok(DAILY_SYSTEM.includes('~할 가능성이 큽니다'));
  assert.ok(DAILY_SYSTEM.includes('~하기 쉬운 날입니다'));
});

test('softenAssertions: 단정 표현을 완곡하게 바꾸고 금지어를 남기지 않는다 · onlySoftenable 판별', () => {
  const out = softenAssertions('확정입니다. 절대로 무조건 반드시 챙기십시오. 확정된 미래가 확정됩니다.');
  assert.deepEqual(scanForbidden(out), []);
  assert.ok(out.includes('가능성이 큽니다'));
  assert.ok(out.includes('가급적'));
  assert.ok(out.includes('되도록'));
  assert.ok(out.includes('정해진'));
  assert.equal(onlySoftenable(['확정', '절대']), true);
  assert.equal(onlySoftenable(['확정', '보장']), false);
  assert.equal(onlySoftenable(['치료']), false);
  assert.equal(onlySoftenable([]), false);
  assert.equal(onlySoftenable(null), false);
});

/* ============================================================
   6. 문두·접속형 AI 티 표현 완화 (결론적으로·요약하자면·종합하면 등)
   ============================================================ */

test('cleanAiTic: 문두·접속형 AI 티 표현을 지우거나 자연스럽게 바꾸고 공백·쉼표를 정리한다', () => {
  assert.equal(cleanAiTic('결론적으로, 자네의 재물운은 산처럼 묵직하네.'), '자네의 재물운은 산처럼 묵직하네.');
  assert.equal(cleanAiTic('결론적으로 자네는 지금 새는 구멍을 먼저 막아야 하네.'), '자네는 지금 새는 구멍을 먼저 막아야 하네.');
  assert.equal(cleanAiTic('그래서 결론적으로, 자네는 신중해야 하네.'), '그래서 자네는 신중해야 하네.');
  assert.equal(cleanAiTic('결론적으로 말해, 이 시기에는 버티는 것이 좋네.'), '이 시기에는 버티는 것이 좋네.');
  assert.equal(cleanAiTic('결론적으로 말하면 자네는 큰 지출을 피해야 하네.'), '자네는 큰 지출을 피해야 하네.');
  assert.equal(cleanAiTic('결론적으로는 자네가 직접 장부를 챙겨야 하네.'), '자네가 직접 장부를 챙겨야 하네.');
  assert.equal(cleanAiTic('<p>이를 종합하면, 자네는 작은 지출부터 막아야 하네.</p>'), '<p>자네는 작은 지출부터 막아야 하네.</p>');
  assert.equal(cleanAiTic('<p>종합하면 자네의 재물운은 겨울에 트이네.</p>'), '<p>자네의 재물운은 겨울에 트이네.</p>');
  assert.equal(cleanAiTic('종합해 보면 자네는 사입보다 정산이 강하네.'), '자네는 사입보다 정산이 강하네.');
  assert.equal(cleanAiTic('요약하자면, 지금은 지르지 말고 지키는 때라네.'), '지금은 지르지 말고 지키는 때라네.');
  assert.equal(cleanAiTic('<p>분석 결과, 자네의 재물운은 곧 열리네.</p>'), '<p>자네의 재물운은 곧 열리네.</p>');
  assert.equal(cleanAiTic('사주 분석 결과 자네는 정재격이라네.'), '자네는 정재격이라네.');
  assert.equal(cleanAiTic('데이터상으로는 올해 3월이 가장 좋네.'), '올해 3월이 가장 좋네.');
  assert.equal(cleanAiTic('당신의 사주는 겨울 산의 형국이라네.'), '이 사주는 겨울 산의 형국이라네.');
  assert.equal(cleanAiTic('<p>결론적으로,</p><p>자네는 실천해야 하네.</p>'), '<p>자네는 실천해야 하네.</p>');
  assert.equal(cleanAiTic('<p>그래서 결론적으로 , 자네가 움직여야 하네.</p>'), '<p>그래서 자네가 움직여야 하네.</p>');
  /* 결과에는 어떤 AI 티 금지어도 남지 않는다 */
  for (const s of ['결론적으로, 자네는 지켜야 하네.', '<p>요약하자면, 종합하면, 분석 결과, 데이터상 자네는 지켜야 하네.</p>']) {
    assert.deepEqual(scanForbidden(cleanAiTic(s)), []);
  }
  /* AI 티 목록: 요약하자면을 포함해 6개 · onlySoftenable 이 AI 티도 완화 가능으로 판별 */
  assert.deepEqual(AI_TIC_LABELS, ['결론적으로', '요약하자면', '종합하면', '분석 결과', '데이터상', '당신의 사주는']);
  assert.equal(AI_TIC_FORBIDDEN.every((f) => f.re.test(f.label) || f.label === '당신의 사주는'), true);
  assert.equal(onlySoftenable(['결론적으로']), true);
  assert.equal(onlySoftenable(['요약하자면', '당신의 사주는']), true);
  assert.equal(onlySoftenable(['결론적으로', '보장']), false);
  assert.equal(onlySoftenable(['결론적으로', '이모지']), false);
  assert.equal(onlySoftenable(['마크다운']), false);
  assert.equal(onlySoftenable(['AI·모델 용어']), false);
  assert.deepEqual(scanForbidden('이 프롬프트를 따르겠습니다'), ['AI·모델 용어']);
});

test('AI 티 접속 표현만 남으면 첫 생성에서 바로 깔끔히 지워 200 — 본문·highlight·action·evidence 모두 · softened:true 로그', async () => {
  const bad = '<p>결론적으로, 자네는 새는 구멍부터 막아야 하네. 요약하자면, 지금은 지르지 말고 지키는 때라네. 데이터상으로도 그렇네.</p>' +
    '<p>이를 종합하면, 자네의 재물운은 겨울에 트이네.</p>';
  let n = 0;
  const logs = [];
  const origLog = console.log;
  console.log = (...a) => { try { logs.push(JSON.parse(a.map(String).join(' '))); } catch (e) {} };
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      const out = makeInterpretOutput(rec.body.contents[0].parts[0].text, { badBody: (no, t, b) => b + bad });
      out.chapters.forEach((c) => {
        c.highlight = '결론적으로, ' + c.highlight;
        c.action = '종합하면, ' + c.action;
        c.evidence = '분석 결과, ' + c.evidence;
      });
      return geminiJson(out);
    }
  });
  try {
    const kv = new FakeKV();
    const env = testEnv({ SAJU_KV: kv });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_ai_tic_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(n, 1, '1차에서 바로 정리 — 재작성 왕복 없음');
    const ch = j.chapters[0];
    const text = [ch.body, ch.highlight, ch.action, ch.evidence].join('\n');
    assert.deepEqual(scanForbidden(text), []);
    assert.ok(!text.includes('결론적으로') && !text.includes('요약하자면') && !text.includes('종합하면'));
    assert.ok(!text.includes('분석 결과') && !text.includes('데이터상'));
    /* 지운 자리 정리 — 문장이 바로 시작하고, 태그 안쪽·쉼표 앞에 공백이 남지 않는다 */
    assert.ok(ch.body.includes('<p>자네는 새는 구멍부터 막아야 하네. 지금은 지르지 말고 지키는 때라네. 그렇네.</p>'));
    assert.ok(ch.body.includes('<p>자네의 재물운은 겨울에 트이네.</p>'));
    assert.ok(!/<p>\s+,|<\s*p>\s|\s,[^\n]|\s{2,}/.test(ch.body.replace(/<\/p><p>/g, '\n')), ch.body);
    assert.ok(ch.highlight.startsWith('버는 재주'));
    assert.ok(ch.action.startsWith('오늘 버는 재주'));
    assert.ok(ch.evidence.startsWith('일지와 월지'));
    /* 완화 로그가 기존 단정어 완화와 같은 형식으로 남는다 */
    const softenedEv = logs.find((e) => e.event === 'interpret_softened');
    assert.ok(softenedEv, 'interpret_softened 이벤트');
    assert.equal(softenedEv.label, 'ch6');
    assert.equal(softenedEv.softened, true);
    assert.ok(softenedEv.items.some((s) => s.startsWith('6:') && s.includes('결론적으로')));
    assert.ok(kv.has('result:test_ai_tic_6:wealth:single:6'));
  } finally { mock.restore(); console.log = origLog; }
});

test('AI 티 표현이 섞여도 위험 단어·AI 용어·이모지·마크다운은 여전히 502 — 완화 대상 아님', async () => {
  for (const [tag, bad] of [
    ['보장', '<p>결론적으로, 이 결과는 보장입니다.</p>'],
    ['치료', '<p>요약하자면, 지금 치료를 받으십시오.</p>'],
    ['이모지', '<p>종합하면, 운이 좋네요 😀</p>'],
    ['마크다운', '<p>결론적으로, **중요**하네.</p>'],
    ['AI 용어', '<p>결론적으로, 이 프롬프트대로 쓰겠네.</p>']
  ]) {
    let n = 0;
    const mock = installFetch({
      gemini: (rec) => {
        n++;
        return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text, { badBody: (no, t, b) => b + bad }));
      }
    });
    try {
      const kv = new FakeKV();
      const env = testEnv({ SAJU_KV: kv });
      const res = await worker.fetch(requestPost(
        interpretBody({ paymentId: 'test_ai_tic_hard_' + tag.length + '_6' }), { headers: TEST_HEAD }), env, {});
      assert.equal(res.status, 502, tag);
      assert.equal((await res.json()).code, 'CONTENT_REJECTED', tag);
      assert.equal(n, 2, tag);
      assert.ok(!kv.keys().some((k) => k.startsWith('result:')), tag);
    } finally { mock.restore(); }
  }
});

test('띠별 한 줄도 재작성 1회 뒤 결론적으로만 남으면 지워 통과한다', async () => {
  const today = kstDateParts(Date.now()).date;
  const tomorrow = shiftDateKey(today, 1);
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      return geminiJson(makeDailyOutput(rec.body.contents[0].parts[0].text, {
        badLine: (r) => (r.year === 1970 ? '결론적으로, 오늘은 이 띠의 운이 트이는 날입니다.' : null)
      }));
    }
  });
  try {
    const kv = new FakeKV();
    const env = makeEnv({ SAJU_KV: kv });
    const res = await worker.fetch(new Request('https://worker.test/api/daily-zodiac?date=' + tomorrow), env, {});
    assert.equal(res.status, 200);
    assert.equal(n, 2);
    const txt = JSON.stringify(await res.json());
    assert.ok(!txt.includes('결론적으로'));
    assert.ok(txt.includes('오늘은 이 띠의 운이 트이는 날입니다.'));
  } finally { mock.restore(); }
});
