/* ai.js 클라이언트 — 기본 동작 유지 · Worker URL 설정 시에만 Worker 호출 검증 */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const AI_CODE = fs.readFileSync(new URL('../../ai.js', import.meta.url), 'utf8');

function loadAI(opts = {}) {
  const storage = { ...(opts.store || {}) };
  const localStorage = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
    setItem(k, v) { storage[k] = String(v); },
    removeItem(k) { delete storage[k]; }
  };
  const windowObj = {
    HYEngine: {
      STEM: ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'],
      BRANCH: ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'],
      STEM_KO: ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'],
      BRANCH_KO: ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해']
    },
    HYContent: {
      guardQuestion: (q) => ({ action: q ? 'pass' : 'empty', text: q || '' }),
      guardName: (n) => ({ action: n ? 'pass' : 'empty', text: n || '' })
    }
  };
  const context = {
    window: windowObj,
    localStorage,
    location: { search: opts.search || '' },
    fetch: opts.fetchImpl || (async () => { throw new Error('unexpected fetch'); }),
    AbortController,
    setTimeout,
    clearTimeout,
    console
  };
  vm.createContext(context);
  vm.runInContext(AI_CODE, context);
  return { HYAI: windowObj.HYAI, storage };
}

function fakeCtx(over = {}) {
  const chapters = [];
  for (let i = 1; i <= 12; i++) chapters.push({ no: i, title: '장' + i, sub: '소제목' + i });
  return {
    menu: 'wealth',
    name: '테스터',
    question: '돈이 들어오는 달이 언제인가요',
    situ: { a: 1 },
    prod: { name: '재물운' },
    expert: { key: 'wealth', name: '산군 선생' },
    tone: { key: 'wealth', name: '산군 선생' },
    sj: { pillars: [{ s: 2, b: 0 }, { s: 6, b: 2 }, { s: 6, b: 0 }, { s: 0, b: 8 }] },
    pro: {
      yongsin: { yongKo: '목', giKo: '금', huiKo: '수' },
      ilju: { key: '庚子', ko: '경자', core: '핵심', love: '연애', part: '파트', look: '생김새' },
      sipseong: { bi: 1, sik: 2, jae: 2, gwan: 1, inp: 2 },
      ohaeng: { pct: { mok: 20, hwa: 20, to: 20, geum: 20, su: 20 } },
      singang: { level: '중화', score: 50 },
      gyeok: { label: '정관격' },
      structures: [{ label: '삼합' }],
      inner: { hap: [], chung: [], other: [] },
      unseong: [],
      mulsang: { img: '물', season: '겨울', tail: '끝' },
      johu: { needKo: '화', kind: '한', aligned: true },
      sinsal: { sal: [], guin: [] },
      gongmang: []
    },
    dwNow: '갑자', dwNowRange: '30~39세', dwNextAge: 40, dwNext: '을축',
    s26: { year: 2026, pillar: { han: '丙午' }, score: 50 },
    s27: { year: 2027, pillar: { han: '丁未' }, score: 52 },
    win: { list: [{ y: 2027, m: 1, han: '壬寅', sipseong: '비견', score: 50 }] },
    cmp: null,
    chapters,
    open: { full: false, single: [], talisman: false },
    aiBodies: {},
    ai: { state: 'idle' },
    __v38Last: 6,
    ...over
  };
}

function callFetchPaid(HYAI, c) {
  return new Promise((resolve) => { HYAI.fetchPaid(c, (res) => resolve(res)); });
}

function recordingFetch(responder) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, opts: init || {}, body: init && init.body ? JSON.parse(init.body) : null });
    return responder(url, init, calls);
  };
  return { calls, fetchImpl };
}

function jsonRes(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}

test('ai.js 기본값: Worker URL 도 CONFIG.url 도 없으면 예전처럼 아무 것도 하지 않는다', async () => {
  const rec = recordingFetch(() => { throw new Error('should not fetch'); });
  const { HYAI } = loadAI({ fetchImpl: rec.fetchImpl });
  assert.equal(HYAI.available(), false);
  const r = await callFetchPaid(HYAI, fakeCtx({ open: { full: true, single: [], talisman: false } }));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'NO_URL');
  assert.equal(rec.calls.length, 0);
});

test('Worker URL 은 localStorage 또는 ?worker= 로만 켜지고, http(s)·로컬만 허용', () => {
  let { HYAI } = loadAI({ store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev/' } });
  assert.equal(HYAI.available(), true);
  assert.equal(HYAI.workerUrl(), 'https://api-staging.example.workers.dev');

  ({ HYAI } = loadAI({ store: { 'sajuseodang.workerUrl': 'http://localhost:8787/' } }));
  assert.equal(HYAI.workerUrl(), 'http://localhost:8787');

  ({ HYAI } = loadAI({ search: '?worker=' + encodeURIComponent('https://branch.example.workers.dev/') }));
  assert.equal(HYAI.workerUrl(), 'https://branch.example.workers.dev');

  ({ HYAI } = loadAI({ store: { 'sajuseodang.workerUrl': 'http://evil.example' } }));
  assert.equal(HYAI.available(), false);
  assert.equal(HYAI.workerUrl(), '');

  ({ HYAI } = loadAI({ store: { 'sajuseodang.workerUrl': 'javascript:alert(1)' } }));
  assert.equal(HYAI.available(), false);
});

test('단품(single): Worker 로 { paymentId, menu, scope, chapter, saju, question } 전송 + x-test-token', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, chapters: [{ num: 6, body: '<p>실시간 본문</p>' }], meta: { cached: false } }));
  const { HYAI } = loadAI({
    store: {
      'sajuseodang.workerUrl': 'http://localhost:8787/',
      'sajuseodang.workerTestToken': 'tok123'
    },
    fetchImpl: rec.fetchImpl
  });
  const c = fakeCtx({ open: { full: false, single: [6], talisman: false } });
  const r = await callFetchPaid(HYAI, c);

  assert.equal(rec.calls.length, 1);
  assert.equal(rec.calls[0].url, 'http://localhost:8787/api/interpret');
  assert.equal(rec.calls[0].opts.method, 'POST');
  assert.equal(rec.calls[0].opts.headers['Content-Type'], 'application/json');
  assert.equal(rec.calls[0].opts.headers['x-test-token'], 'tok123');
  const b = rec.calls[0].body;
  assert.equal(b.paymentId, 'test_wealth_single_6');
  assert.equal(b.menu, 'wealth');
  assert.equal(b.scope, 'single');
  assert.equal(b.chapter, 6);
  assert.ok(b.saju && b.saju.chart && b.saju.chart.ilju.key === '庚子');
  assert.equal(b.compat, undefined);
  assert.equal(b.question, '돈이 들어오는 달이 언제인가요');
  assert.equal(b.name, '테스터');
  assert.equal(b.chapters, undefined);   /* 장 목록은 Worker 가 자기 맵으로 정한다 */

  // 응답의 num 만 있어도 no 로 받아들인다
  assert.equal(r.ok, true);
  assert.equal(r.bodies[6], '<p>실시간 본문</p>');
});

test('전체(full): scope full · chapter null 로 요청한다', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, chapters: [{ no: 5, body: '<p>전체</p>' }] }));
  const { HYAI } = loadAI({
    store: {
      'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev',
      'sajuseodang.workerTestToken': 'tok-full'
    },
    fetchImpl: rec.fetchImpl
  });
  const c = fakeCtx({ open: { full: true, single: [6], talisman: false } });
  const r = await callFetchPaid(HYAI, c);
  const b = rec.calls[0].body;
  assert.equal(b.scope, 'full');
  assert.equal(b.chapter, null);
  assert.equal(b.paymentId, 'test_wealth_full');
  assert.equal(rec.calls[0].opts.headers['x-test-token'], 'tok-full');
  assert.equal(r.ok, true);

  /* 테스트 토큰도 결제 번호도 없으면 paymentId 는 빈 값(Worker 가 거부 → 클라이언트는 로컬 문장 유지) */
  const rec2 = recordingFetch(() => jsonRes({ ok: false, code: 'BAD_PAYMENT_ID' }, 400));
  const { HYAI: HYAI2 } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec2.fetchImpl
  });
  const r2 = await callFetchPaid(HYAI2, fakeCtx({ open: { full: true, single: [], talisman: false } }));
  assert.equal(rec2.calls[0].body.paymentId, '');
  assert.equal(rec2.calls[0].opts.headers['x-test-token'], undefined);
  assert.equal(r2.ok, false);
});

test('결제 연동 후: c.paymentId / localStorage paymentId 가 테스트 번호보다 우선한다', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, chapters: [{ no: 5, body: '<p>ok</p>' }] }));
  const { HYAI } = loadAI({
    store: {
      'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev',
      'sajuseodang.workerTestToken': 'tok123',
      'sajuseodang.paymentId': 'pay_from_storage'
    },
    fetchImpl: rec.fetchImpl
  });
  await callFetchPaid(HYAI, fakeCtx({ open: { full: false, single: [6], talisman: false } }));
  assert.equal(rec.calls[0].body.paymentId, 'pay_from_storage');

  const rec2 = recordingFetch(() => jsonRes({ ok: true, chapters: [{ no: 5, body: '<p>ok</p>' }] }));
  const { HYAI: HYAI2 } = loadAI({
    store: {
      'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev',
      'sajuseodang.workerTestToken': 'tok123'
    },
    fetchImpl: rec2.fetchImpl
  });
  await callFetchPaid(HYAI2, fakeCtx({ paymentId: 'pay_from_ctx', open: { full: false, single: [6], talisman: false } }));
  assert.equal(rec2.calls[0].body.paymentId, 'pay_from_ctx');
});

test('기존 Supabase 프록시(CONFIG.url)는 Worker URL 이 없을 때 예전 그대로 동작한다', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, chapters: [{ no: 5, body: '<p>legacy</p>' }] }));
  const { HYAI } = loadAI({ fetchImpl: rec.fetchImpl });
  HYAI.CONFIG.url = 'https://legacy.example/functions/v1/saju-ai-reading';
  HYAI.CONFIG.anonKey = 'anon-key';
  assert.equal(HYAI.available(), true);
  const r = await callFetchPaid(HYAI, fakeCtx({ open: { full: true, single: [], talisman: false } }));
  assert.equal(rec.calls[0].url, 'https://legacy.example/functions/v1/saju-ai-reading');
  assert.equal(rec.calls[0].opts.headers['apikey'], 'anon-key');
  assert.equal(rec.calls[0].body.v, '8.1');
  assert.equal(rec.calls[0].body.product, 'wealth');
  assert.equal(rec.calls[0].body.chapters.length, 8);
  assert.equal(rec.calls[0].opts.headers['x-test-token'], undefined);
  assert.equal(r.ok, true);
  assert.equal(r.bodies[5], '<p>legacy</p>');
});

test('Worker 가 지원하지 않는 종목(reunion·destiny)은 Worker 로 보내지 않는다', async () => {
  const rec = recordingFetch(() => { throw new Error('should not fetch'); });
  const { HYAI } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec.fetchImpl
  });
  const r = await callFetchPaid(HYAI, fakeCtx({ menu: 'reunion', open: { full: true, single: [], talisman: false } }));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'UNSUPPORTED');
  assert.equal(rec.calls.length, 0);
});

test('sanitize: Worker 응답의 script 는 제거된다', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, chapters: [{ num: 7, body: '<script>alert(1)</script><p>안전<b>강조</b></p>' }] }));
  const { HYAI } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec.fetchImpl
  });
  const r = await callFetchPaid(HYAI, fakeCtx({ open: { full: false, single: [7], talisman: false }, __v38Last: 7 }));
  assert.equal(r.ok, true);
  assert.ok(!r.bodies[7].includes('<script'));
  assert.ok(r.bodies[7].includes('<b>강조</b>'));
});

/* ============================================================
   v56.5 — 결제 시트 선행 생성(prefetchChapter)
   ============================================================ */

test('prefetchChapter: Worker 로 { menu, chapter, saju, question, name, situ } 전송 · paymentId/scope 없음 · x-test-token', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: true, warmed: true, cached: false, chapterNo: 5, ms: 123 }));
  const { HYAI } = loadAI({
    store: {
      'sajuseodang.workerUrl': 'http://localhost:8787/',
      'sajuseodang.workerTestToken': 'tok-pf',
      'sajuseodang.paymentId': 'pay_should_not_be_sent'
    },
    fetchImpl: rec.fetchImpl
  });
  const c = fakeCtx({ open: { full: false, single: [], talisman: false } });
  assert.equal(HYAI.available(), true);
  assert.equal(typeof HYAI.prefetchChapter, 'function');
  assert.equal(typeof HYAI.prefetchChapter5, 'function');

  const r = await HYAI.prefetchChapter(c, 5);
  assert.equal(rec.calls.length, 1);
  assert.equal(rec.calls[0].url, 'http://localhost:8787/api/interpret/prefetch');
  assert.equal(rec.calls[0].opts.method, 'POST');
  assert.equal(rec.calls[0].opts.headers['x-test-token'], 'tok-pf');
  const b = rec.calls[0].body;
  assert.equal(b.menu, 'wealth');
  assert.equal(b.chapter, 5);
  assert.equal(b.paymentId, undefined);     /* 결제 전 — 결제 번호를 싣지 않는다 */
  assert.equal(b.scope, undefined);
  assert.ok(b.saju && b.saju.chart && b.saju.chart.ilju.key === '庚子');
  assert.equal(b.question, '돈이 들어오는 달이 언제인가요');
  assert.equal(b.name, '테스터');
  assert.equal(r.ok, true);
  assert.equal(r.warmed, true);
  assert.equal(r.chapterNo, 5);

  /* 인자 없는 prefetchChapter5 는 5장 */
  await HYAI.prefetchChapter5(c);
  assert.equal(rec.calls[1].body.chapter, 5);
});

test('prefetchChapter: Worker URL·지원 종목이 아니면 요청하지 않는다', async () => {
  const rec = recordingFetch(() => { throw new Error('should not fetch'); });
  const { HYAI } = loadAI({ fetchImpl: rec.fetchImpl });
  const r1 = await HYAI.prefetchChapter(fakeCtx(), 5);
  assert.equal(r1.ok, false);
  assert.equal(r1.code, 'NO_WORKER');

  const { HYAI: HYAI2 } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec.fetchImpl
  });
  const r2 = await HYAI2.prefetchChapter(fakeCtx({ menu: 'reunion' }), 5);
  assert.equal(r2.ok, false);
  assert.equal(r2.code, 'NO_WORKER');
  assert.equal(rec.calls.length, 0);
});

test('prefetchChapter: HTTP 오류·네트워크 오류에도 throw 하지 않고 { ok:false, code } 를 돌려준다', async () => {
  const rec = recordingFetch(() => jsonRes({ ok: false, code: 'PREFETCH_RATE_LIMITED' }, 429));
  const { HYAI } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec.fetchImpl
  });
  const r = await HYAI.prefetchChapter(fakeCtx(), 5);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'PREFETCH_RATE_LIMITED');
  assert.equal(r.status, 429);

  const rec2 = recordingFetch(() => { throw new Error('network down'); });
  const { HYAI: HYAI2 } = loadAI({
    store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' },
    fetchImpl: rec2.fetchImpl
  });
  const r2 = await HYAI2.prefetchChapter(fakeCtx(), 5);
  assert.equal(r2.ok, false);
  assert.equal(r2.code, 'FAIL');
});

test('prefetchPayload: 선행 요청 본문과 스트림 요청의 saju 가 같아 서버 캐시 키가 일치한다', async () => {
  const { HYAI } = loadAI({ store: { 'sajuseodang.workerUrl': 'https://api-staging.example.workers.dev' } });
  const c = fakeCtx({ open: { full: false, single: [], talisman: false } });
  const pf = HYAI.prefetchPayload(c, 5);
  const wp = HYAI.workerPayload(c);
  assert.deepEqual(Object.keys(pf.saju), Object.keys(wp.saju));
  assert.equal(JSON.stringify(pf.saju), JSON.stringify(wp.saju));
  assert.equal(pf.question, wp.question);
  assert.equal(pf.name, wp.name);
  assert.deepEqual(pf.situ, wp.situ);
});
