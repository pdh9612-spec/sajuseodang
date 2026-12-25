/* 재시도·폴백·전체 8장 분할 병렬 호출·<b> 강조 정리 모의 테스트 */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { mergeChapters } from '../src/index.js';
import { CHAPTERS } from '../src/prompts.js';
import {
  DEFAULT_MODEL, DEFAULT_FALLBACK_MODEL, geminiModel, geminiFallbackModel, callGemini,
  RETRY_DELAYS_MS, RETRY_BACKOFF_UNITS, RETRYABLE_STATUS, FALLBACK_STATUS, DEFAULT_BUDGET_MS
} from '../src/gemini.js';
import { limitBoldTags, validateInterpretOutput } from '../src/validate.js';
import {
  FakeKV, makeEnv, interpretBody, requestPost,
  makeInterpretOutput, geminiJson, installFetch, makeSaju
} from './helpers.mjs';

const TEST_HEAD = { 'x-test-token': 'local-secret' };
/* 1차 모델의 총 시도 횟수(초기 1 + 재시도) */
const PRIMARY_TRIES = 1 + RETRY_BACKOFF_UNITS.length;

function httpError(status, message) {
  return new Response(JSON.stringify({ error: { code: status, message: message || 'err' } }), {
    status, headers: { 'Content-Type': 'application/json' }
  });
}

function testEnv(over = {}) {
  return makeEnv({ TEST_MODE: 'true', TEST_TOKEN: 'local-secret', ...over });
}

/* ============================================================
   1. 모델 기본값
   ============================================================ */

test('기본 모델: gemini-3.5-flash-lite · 폴백 기본값 gemini-3.5-flash · 환경변수로 바꿀 수 있다', () => {
  assert.equal(DEFAULT_MODEL, 'gemini-3.5-flash-lite');
  assert.equal(DEFAULT_FALLBACK_MODEL, 'gemini-3.5-flash');
  assert.equal(geminiModel({}), 'gemini-3.5-flash-lite');
  assert.equal(geminiFallbackModel({}), 'gemini-3.5-flash');
  assert.equal(geminiModel({ GEMINI_MODEL: ' gemini-x ' }), 'gemini-x');
  assert.equal(geminiFallbackModel({ GEMINI_FALLBACK_MODEL: 'gemini-y' }), 'gemini-y');
  // 폴백 모델을 1차 모델과 같게 두면 폴백 호출은 생략된다
  assert.equal(geminiFallbackModel({ GEMINI_FALLBACK_MODEL: 'gemini-3.5-flash-lite' }), 'gemini-3.5-flash-lite');
});

/* ============================================================
   2. 503 재시도 + 지수 백오프
   ============================================================ */

test('503 일시 과부하: 1s→2s 백오프로 재시도해 성공한다(같은 모델, 폴백 아님)', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      if (n <= 2) return httpError(503, 'The model is currently experiencing high demand');
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const env = testEnv({ GEMINI_RETRY_BASE_MS: '5' });
    const t0 = Date.now();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_retry503_6' }), { headers: TEST_HEAD }), env, {});
    const elapsed = Date.now() - t0;
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.model, 'gemini-3.5-flash-lite');
    assert.equal(j.meta.fallback, false);
    assert.equal(n, 3);
    const urls = mock.geminiCalls().map((c) => c.url);
    assert.equal(urls.length, 3);
    assert.ok(urls.every((u) => u.includes('/models/gemini-3.5-flash-lite:generateContent')));
    // 백오프 5ms + 10ms = 15ms 이상 기다렸다
    assert.ok(elapsed >= 10, 'expected exponential backoff, elapsed=' + elapsed);
  } finally { mock.restore(); }
});

test('백오프 배수는 1s → 2s → … (RETRY_BACKOFF_UNITS) · 500 도 재시도 대상 · 마감 안에서만 시도한다', async () => {
  assert.deepEqual(RETRY_DELAYS_MS, [1000, 2000, 2000, 3000, 3000, 4000, 4000, 5000]);
  assert.deepEqual(RETRYABLE_STATUS, [429, 500, 502, 503, 504]);
  assert.deepEqual(FALLBACK_STATUS, [404]);
  assert.equal(DEFAULT_BUDGET_MS, 50000);
  let n = 0;
  const mock = installFetch({ gemini: () => { n++; return httpError(500, 'internal'); } });
  try {
    const env = { GEMINI_API_KEY: 'k', GEMINI_RETRY_BASE_MS: '0' };
    const r = await callGemini(env, {
      system: 's', user: 'u', schema: { type: 'OBJECT' },
      maxOutputTokens: 16, temperature: 0
    });
    assert.equal(r.ok, false);
    assert.equal(r.code, 'GEMINI_UPSTREAM');
    assert.equal(r.attempts, PRIMARY_TRIES + 1);   // 1차 재시도 전부 + 폴백 1회
    assert.equal(n, PRIMARY_TRIES + 1);
  } finally { mock.restore(); }
});

test('마감(deadline): 마감이 임박하면 재시도·폴백을 멈추고 GEMINI_TIMEOUT / 마지막 오류를 돌려준다', async () => {
  let n = 0;
  const mock = installFetch({ gemini: () => { n++; return httpError(503, 'high demand'); } });
  try {
    // ① 마감이 기본 최소 시도 시간보다 짧으면 시도조차 하지 않는다
    let r = await callGemini({ GEMINI_API_KEY: 'k', GEMINI_RETRY_BASE_MS: '0' }, {
      system: 's', user: 'u', schema: { type: 'OBJECT' }, maxOutputTokens: 16, deadline: Date.now() + 500
    });
    assert.equal(r.ok, false);
    assert.equal(r.code, 'GEMINI_TIMEOUT');
    assert.equal(r.attempts, 0);
    assert.equal(n, 0);

    // ② 재시도 대기(1s) + 최소 시도(2s)가 마감을 넘기면 거기서 멈춘다(폴백도 시간이 없어 생략)
    r = await callGemini({ GEMINI_API_KEY: 'k' }, {
      system: 's', user: 'u', schema: { type: 'OBJECT' }, maxOutputTokens: 16, deadline: Date.now() + 2500
    });
    assert.equal(r.ok, false);
    assert.equal(r.code, 'GEMINI_UPSTREAM');
    assert.equal(r.attempts, 1);
    assert.equal(n, 1);
  } finally { mock.restore(); }
});

/* ============================================================
   3. 폴백 모델
   ============================================================ */

test('1차 모델이 재시도까지 모두 503 → 폴백 모델(gemini-3.5-flash) 1회로 성공한다', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      if (rec.url.includes('gemini-3.5-flash-lite')) return httpError(503, 'high demand');
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_fallback_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.ok, true);
    assert.equal(j.chapters.length, 1);
    assert.equal(j.meta.model, 'gemini-3.5-flash');
    assert.equal(j.meta.fallback, true);
    assert.deepEqual(j.meta.models, ['gemini-3.5-flash']);

    const calls = mock.geminiCalls();
    assert.equal(calls.length, PRIMARY_TRIES + 1);
    assert.ok(calls.slice(0, PRIMARY_TRIES).every((c) => c.url.includes('/models/gemini-3.5-flash-lite:generateContent')));
    assert.match(calls[PRIMARY_TRIES].url, /\/models\/gemini-3\.5-flash:generateContent$/);
    assert.equal(calls[PRIMARY_TRIES].headers['x-goog-api-key'], 'test-gemini-key');
    assert.equal(calls[PRIMARY_TRIES].body.generationConfig.maxOutputTokens, 4096);
  } finally { mock.restore(); }
});

test('404(모델 제공 중단)는 재시도 없이 곧바로 폴백 · GEMINI_FALLBACK_MODEL 로 바꿀 수 있다', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      if (rec.url.includes('gemini-3.5-flash-lite')) return httpError(404, 'no longer available to new users');
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const env = testEnv({ GEMINI_FALLBACK_MODEL: 'gemini-3.6-flash' });
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_404_fallback_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.model, 'gemini-3.6-flash');
    assert.equal(j.meta.fallback, true);
    assert.equal(n, 2);
    const calls = mock.geminiCalls();
    assert.match(calls[1].url, /\/models\/gemini-3\.6-flash:generateContent$/);
  } finally { mock.restore(); }
});

test('네트워크 오류도 재시도 → 폴백으로 이어간다', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      n++;
      if (rec.url.includes('gemini-3.5-flash-lite')) throw new TypeError('network down');
      return geminiJson(makeInterpretOutput(rec.body.contents[0].parts[0].text));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_net_fallback_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.meta.fallback, true);
    assert.equal(j.meta.model, 'gemini-3.5-flash');
    assert.equal(n, PRIMARY_TRIES + 1);
  } finally { mock.restore(); }
});

test('429 반복(1차 재시도 전부 + 폴백 1회) → 429 GEMINI_RATE_LIMITED, 결과는 캐시하지 않는다', async () => {
  let n = 0;
  const mock = installFetch({ gemini: () => { n++; return httpError(429, 'quota'); } });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_429_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 429);
    assert.equal((await res.json()).code, 'GEMINI_RATE_LIMITED');
    assert.equal(n, PRIMARY_TRIES + 1);
    assert.ok(!env.SAJU_KV.keys().some((k) => k.startsWith('result:')));
  } finally { mock.restore(); }
});

test('400 같은 비일시 오류는 재시도·폴백 없이 즉시 502 GEMINI_UPSTREAM', async () => {
  let n = 0;
  const mock = installFetch({ gemini: () => { n++; return httpError(400, 'API key not valid'); } });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_400_6' }), { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'GEMINI_UPSTREAM');
    assert.equal(n, 1);
  } finally { mock.restore(); }
});

/* ============================================================
   4. 전체 8장 분할 병렬 호출
   ============================================================ */

test('full 8장: 2장씩 4묶음이 동시에(병렬) 호출되고 장 번호 순으로 합쳐진다', async () => {
  let inFlight = 0, maxInFlight = 0;
  const mock = installFetch({
    gemini: async (rec) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 10));
      const usr = rec.body.contents[0].parts[0].text;
      inFlight--;
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_parallel_full', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.deepEqual(j.chapters.map((c) => c.no), [5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(j.meta.chunks, 4);
    assert.equal(mock.geminiCalls().length, 4);
    assert.equal(maxInFlight, 4, '4묶음이 동시에 진행돼야 한다');
    // 응답 순서와 무관하게 장 번호 순으로 정렬
    assert.deepEqual(j.chapters.map((c) => c.title), [
      '새는 구멍 세 곳', '버는 재주', '큰돈 잃는 세 장면', '두 번째 통장',
      '사람에게 쓰는 돈', '돈 달력', '10년 판이 바뀌는 때', '이 질문에는 이렇게 답하네'
    ]);
  } finally { mock.restore(); }
});

test('full 8장: 한 묶음만 검증에 걸리면 그 묶음만 1회 재작성한다(다른 묶음은 재호출 없음)', async () => {
  const users = [];
  const mock = installFetch({
    gemini: (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      users.push(usr);
      if (!usr.includes('[재작성 지시]') && usr.includes('07장')) {
        /* v54 — 단정 표현(확정 등)은 1차에서 완화되므로, 재작성을 부르는 위험 단어(보장)로 검증한다 */
        return geminiJson(makeInterpretOutput(usr, { badBody: (n, t, b) => b + '<p>이 결과는 보장입니다.</p>' }));
      }
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_rewrite_chunk_full', menu: 'love', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.chapters.length, 8);
    assert.equal(users.length, 5);
    const rewrites = users.filter((u) => u.includes('[재작성 지시]'));
    assert.equal(rewrites.length, 1);
    assert.ok(rewrites[0].includes('07장'));
    assert.ok(rewrites[0].includes('08장'));
    assert.ok(!rewrites[0].includes('05장'));
    assert.ok(!rewrites[0].includes('09장'));
    assert.ok(rewrites[0].includes('금지어(보장):7장'));
  } finally { mock.restore(); }
});

test('full 8장: 한 묶음이 두 번 다 실패하면 502 CONTENT_REJECTED, 결과 캐시 없음', async () => {
  let n = 0;
  const mock = installFetch({
    gemini: (rec) => {
      const usr = rec.body.contents[0].parts[0].text;
      n++;
      if (usr.includes('09장')) {
        /* 위험 단어(보장)는 완화 없이 2회 다 실패 → 502. 확정 같은 단정 표현은 재작성 뒤 완화된다 */
        return geminiJson(makeInterpretOutput(usr, { badBody: (no, t, b) => b + '<p>이 결과는 보장입니다.</p>' }));
      }
      return geminiJson(makeInterpretOutput(usr));
    }
  });
  try {
    const env = testEnv();
    const res = await worker.fetch(requestPost(
      interpretBody({ paymentId: 'test_fail_chunk_full', menu: 'wealth', scope: 'full', chapter: null }),
      { headers: TEST_HEAD }), env, {});
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, 'CONTENT_REJECTED');
    // 4묶음 + 실패 묶음 재작성 1 = 5
    assert.equal(n, 5);
    assert.ok(!env.SAJU_KV.keys().some((k) => k.startsWith('result:')));
  } finally { mock.restore(); }
});

test('mergeChapters: 번호 정렬 · 중복 · 누락 검사', () => {
  const wanted = CHAPTERS.wealth.slice();
  const all = wanted.map((c) => ({ no: c.no, title: c.title }));

  // 뒤죽박죽 합쳐도 번호 순으로 정렬
  const ok = mergeChapters([all.slice(4), all.slice(0, 4)], wanted);
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.chapters.map((c) => c.no), [5, 6, 7, 8, 9, 10, 11, 12]);

  // 중복된 장
  const dup = mergeChapters([all.slice(0, 4), [all[0], ...all.slice(4)]], wanted);
  assert.equal(dup.ok, false);
  assert.deepEqual(dup.dup, [5]);

  // 누락된 장
  const missing = mergeChapters([all.slice(0, 4), all.slice(4, 7)], wanted);
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missing, [12]);
  assert.equal(missing.chapters.length, 7);
});

/* ============================================================
   5. <b> 강조 정리 (보너스)
   ============================================================ */

test('limitBoldTags: 앞의 2쌍만 남기고 초과 강조는 태그만 벗긴다(글자는 유지)', () => {
  assert.equal(limitBoldTags('<p>가<b>하나</b>나<strong>둘</strong>다<b>셋</b>라<b>넷</b>마</p>'),
    '<p>가<b>하나</b>나<b>둘</b>다셋라넷마</p>');
  assert.equal(limitBoldTags('<p><b>하나</b>만</p>'), '<p><b>하나</b>만</p>');
  // 짝이 맞지 않는 태그도 열림 태그가 2개를 넘지 않는다
  const mismatched = limitBoldTags('<p><b>하나<b>둘</b>셋</b></p>');
  assert.equal((mismatched.match(/<b>/g) || []).length, 2);
  assert.ok(mismatched.includes('하나') && mismatched.includes('둘') && mismatched.includes('셋'));
  const three = limitBoldTags('<p><b>가</b><b>나</b><b>다</b></p>');
  assert.equal(three, '<p><b>가</b><b>나</b>다</p>');
});

test('검증: <b> 3쌍 이상이어도 재작성 없이 2쌍만 남기고 통과한다', () => {
  const body = '<p>이 장은 재물의 흐름을 읽은 내용입니다. 일지와 월지가 만나는 자리에서 기운이 오가는 결을 살폈습니다. ' +
    '숨은 비용이 새는 자리를 <b>먼저</b> 막고, 들어오는 <b>문</b>을 넓히며, 남는 시간에는 <b>씨앗</b>을 심고, ' +
    '큰 <b>지출</b>은 말로 약속하지 않습니다. 오늘은 장부를 펼쳐 보십시오.</p>';
  const out = validateInterpretOutput({
    chapters: [{
      num: 6, title: '버는 재주', body,
      highlight: '핵심', action: '장부를 펼친다', evidence: '일지 戊寅, 정재격'
    }]
  }, [{ no: 6, title: '버는 재주', sub: 'x' }]);
  assert.equal(out.ok, true, JSON.stringify(out.problems));
  const ch = out.chapters[0];
  assert.equal((ch.body.match(/<b>/g) || []).length, 2);
  assert.ok(ch.body.includes('씨앗') && ch.body.includes('지출'));
});
