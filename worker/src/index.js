/* ============================================================
   사주서당(四柱書堂) 실시간 API — Cloudflare Worker 진입점
   ------------------------------------------------------------
   엔드포인트
     GET  /api/health         상태 확인
     POST /api/interpret      유료 05~12장 실시간 생성
       · Origin 허용 목록 검사 (운영 / 프리뷰 / 로컬 분리)
       · KV 캐시 조회(같은 paymentId + menu + scope + chapter → 재호출 없음)
       · 포트원 V2 결제 검증(PORTONE_API_SECRET) — status PAID · 금액 · KRW · 취소 여부
       · 로컬/브랜치 테스트는 TEST_MODE=true + x-test-token + paymentId `test_…` 일 때만
         (운영 ENVIRONMENT=production 에서는 테스트 모드가 항상 꺼진다)
       · Gemini 호출 + JSON 스키마 강제 + 5선생 말투/금지어 검사(재작성 1회)
     GET  /api/daily-zodiac   「오늘의 띠별 한 줄」 KV 캐시 반환(없으면 1회 생성)
     Cron 0 15 * * * (UTC) = 매일 00:00 KST — 12띠×50줄 배치 생성 → KV 저장

   시크릿(코드·wrangler.toml 에 값 금지)
     GEMINI_API_KEY · OPENAI_API_KEY(선택 · 크로스 벤더 폴백) · PORTONE_API_SECRET · TEST_TOKEN(테스트 전용)
   ============================================================ */

import {
  MAX_BODY_BYTES, corsHeaders, isOriginAllowed, isProduction, currentEnv,
  json, err, safeEqual, cleanText, safeQuestion,
  kstDateParts, isValidDateKey
} from './util.js';
import {
  MENUS, chaptersFor, SINGLE_CHAPTER_MIN, SINGLE_CHAPTER_MAX,
  buildSystemPrompt, buildUserPrompt, INTERPRET_SCHEMA,
  DAILY_SYSTEM, buildDailyUserPrompt, DAILY_SCHEMA
} from './prompts.js';
import { callGemini, parseJsonLoose, geminiKey, geminiModel } from './gemini.js';
import { openaiKey } from './openai.js';
import { portoneSecret, verifyPortOnePayment } from './portone.js';
import { buildMeta, assembleDaily } from './zodiac.js';
import { validateInterpretOutput, validateDailyLines } from './validate.js';

/* 한 장 1,990원 · 전체 9,900원 (한 장 낸 뒤 남은 7장은 7,910원) */
export var PRICE = { single: 1990, full: 9900, fullAfterSingle: 7910 };

var TTL = {
  result: 60 * 60 * 24 * 30,   /* 유료 결과 캐시 30일 */
  bind: 60 * 60 * 24 * 90,     /* 결제 건 ↔ 풀이 묶음 90일 */
  daily: 60 * 60 * 24 * 7      /* 띠별 한 줄 7일 */
};

var MAX_OUTPUT_TOKENS = { single: 4096, fullChunk: 8192 };
/* 전체(full) 8장은 2장씩 묶음으로 나눠 병렬 호출 — 60초 타임아웃 안에 들어오게 */
var FULL_CHUNK_SIZE = 2;
/* Gemini 호출 전체(재시도 포함)에 주는 시간 예산 — ai.js workerTimeout 60000 보다 짧게 */
var REQUEST_BUDGET_MS = 50000;
var MAX_SAJU_CHARS = 30000;

function originOf(request) { return request.headers.get('origin') || ''; }

function paymentIdOk(id) { return /^[A-Za-z0-9._-]{3,120}$/.test(id); }

function isTestModeConfigured(env) {
  return !isProduction(env) && env.TEST_MODE === 'true' && !!String(env.TEST_TOKEN || '').length;
}

/* 테스트 우회는 ① 운영이 아닌 환경 ② TEST_MODE=true ③ TEST_TOKEN 설정
   ④ 요청 헤더 x-test-token 일치 — 모두 만족할 때만. 하나라도 어긋나면 거부. */
function checkTestMode(request, env) {
  if (!isTestModeConfigured(env)) return { ok: false, status: 403, code: 'TEST_MODE_DISABLED' };
  var given = request.headers.get('x-test-token') || '';
  if (!given) return { ok: false, status: 401, code: 'TEST_TOKEN_REQUIRED' };
  if (!safeEqual(given, String(env.TEST_TOKEN))) return { ok: false, status: 403, code: 'TEST_TOKEN_INVALID' };
  return { ok: true };
}

function testFailMessage(code) {
  if (code === 'TEST_TOKEN_REQUIRED') return '테스트 토큰 헤더(x-test-token)가 필요합니다';
  if (code === 'TEST_TOKEN_INVALID') return '테스트 토큰이 올바르지 않습니다';
  return '테스트 모드가 꺼져 있습니다';
}

function dateDiffDays(a, b) {
  var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
  var ta = Date.UTC(pa[0], pa[1] - 1, pa[2]), tb = Date.UTC(pb[0], pb[1] - 1, pb[2]);
  return Math.round((ta - tb) / 86400000);
}

/* ------------------------------------------------------------
   GET /api/health
   ------------------------------------------------------------ */
async function handleHealth(request, env, origin) {
  if (request.method !== 'GET') return err(405, 'METHOD_NOT_ALLOWED', 'GET만 허용합니다');
  var kvOk = false;
  if (env.SAJU_KV) {
    try { await env.SAJU_KV.get('__health__'); kvOk = true; } catch (e) { kvOk = false; }
  }
  var body = {
    ok: kvOk,
    service: 'sajuseodang-api',
    env: currentEnv(env),
    time: new Date().toISOString(),
    checks: {
      kv: kvOk ? 'ok' : (env.SAJU_KV ? 'error' : 'missing'),
      geminiKey: !!geminiKey(env),
      openaiKey: !!openaiKey(env),
      portoneSecret: !!portoneSecret(env),
      testMode: isTestModeConfigured(env),
      stream: true
    }
  };
  var headers = (origin && isOriginAllowed(origin, env)) ? corsHeaders(origin, env) : {};
  return json(body, kvOk ? 200 : 503, headers);
}

function chunkChapters(list, size) {
  var out = [];
  for (var i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/* 묶음 결과를 장 번호 순으로 합친다 — 중복·누락 검사 */
export function mergeChapters(parts, wanted) {
  var seen = {}, merged = [], dup = [];
  (parts || []).forEach(function (list) {
    (list || []).forEach(function (c) {
      if (seen[c.no]) { dup.push(c.no); return; }
      seen[c.no] = true;
      merged.push(c);
    });
  });
  merged.sort(function (a, b) { return a.no - b.no; });
  var missing = (wanted || []).filter(function (w) { return !seen[w.no]; }).map(function (w) { return w.no; });
  return { ok: dup.length === 0 && missing.length === 0, chapters: merged, dup: dup, missing: missing };
}

/* 한 묶음(1~2장) 생성 → 검증 실패 시 그 묶음만 1회 재작성
   v54 — 첫 생성부터 allowSoften(단정 표현 완곡 치환 + 문두·접속형 AI 티 정리)을 적용해
   사소한 단정 표현 때문에 재작성 호출을 한 번 더 도는 일(왕복 +4~7초)을 없앴다.
   위험 금지어(보장·치료·100% 등)와 형식 문제는 예전처럼 재작성 1회 뒤에도 실패하면 거부한다. */
async function generateChapters(env, ctx) {
  var baseUser = buildUserPrompt({
    menu: ctx.menu, scope: ctx.scope, chapter: ctx.chapter, chapters: ctx.chapters,
    total: ctx.total, saju: ctx.saju, question: ctx.question, name: ctx.name, situ: ctx.situ
  });
  var nums = ctx.chapters.map(function (c) { return c.no; }).join(', ');
  var problems = [];
  var calls = 0;
  for (var attempt = 0; attempt < 2; attempt++) {
    var user = attempt === 0
      ? baseUser
      : baseUser + '\n\n[재작성 지시]\n이전 출력에서 다음 문제가 발견되었다: ' + problems.join(' / ') +
        '. 이번에 요청한 장(' + nums + ')을 모두 처음부터 다시 쓰고 같은 문제를 반복하지 마라.' +
        '\n특히 AI 티 접속 표현(결론적으로·요약하자면·종합하면)과 단정 표현(확정·절대·반드시·무조건)은 쓰지 마라.';
    var g = await callGemini(env, {
      system: ctx.system, user: user, schema: INTERPRET_SCHEMA,
      maxOutputTokens: ctx.maxTokens, temperature: 0.85, deadline: ctx.deadline, label: 'ch' + nums
    });
    calls++;
    if (!g.ok) return { ok: false, code: g.code, errStatus: g.status || null, calls: calls, fallbackProvider: g.fallbackProvider || null };
    /* 1차부터 완화 허용 — 사소한 단정 표현·AI 티 표현만 남았으면 곧바로 정리해 통과시킨다 */
    var checked = validateInterpretOutput(parseJsonLoose(g.raw), ctx.chapters, { allowSoften: true });
    if (checked.ok) {
      var softenedList = checked.softened || [];
      var softenedFlag = softenedList.length > 0;
      if (softenedFlag) {
        console.log(JSON.stringify({
          event: 'interpret_softened', label: 'ch' + nums, softened: true,
          attempt: attempt + 1, rewritten: attempt > 0, items: softenedList.slice(0, 8)
        }));
      }
      return {
        ok: true, chapters: checked.chapters, short: checked.short || [],
        model: g.model || geminiModel(env), models: g.model ? [g.model] : [],
        fallback: !!g.fallback, fallbackProvider: g.fallback ? (g.fallbackProvider || null) : null,
        softened: softenedList, softenedFlag: softenedFlag, calls: calls
      };
    }
    problems = checked.problems;
    console.log(JSON.stringify({ event: 'interpret_rewrite', label: 'ch' + nums, attempt: attempt + 1, problems: problems.slice(0, 8) }));
  }
  return { ok: false, code: 'CONTENT_REJECTED', problems: problems, calls: calls };
}

function interpretFailure(r, cors) {
  if (r.code === 'CONTENT_REJECTED') {
    console.log(JSON.stringify({ event: 'gemini_error', code: r.code, problems: (r.problems || []).slice(0, 8) }));
    return err(502, 'CONTENT_REJECTED', '생성된 풀이가 기준을 통과하지 못했습니다', cors);
  }
  var st = r.code === 'GEMINI_RATE_LIMITED' ? 429 : (r.code === 'NO_KEY' ? 503 : 502);
  console.log(JSON.stringify({ event: 'gemini_error', code: r.code, status: r.errStatus || null }));
  return err(st, r.code, 'AI 호출에 실패했습니다', cors);
}

/* ------------------------------------------------------------
   공통 요청 파싱 — /api/interpret 와 /api/interpret/stream 이 함께 쓴다
   → 실패 시 { error: Response } (HTTP 상태·JSON 에러), 성공 시 검증된 입력값
   ------------------------------------------------------------ */
async function parseInterpretRequest(request, env, origin) {
  if (request.method !== 'POST') return { error: err(405, 'METHOD_NOT_ALLOWED', 'POST만 허용합니다', corsHeaders(origin, env)) };
  if (!isOriginAllowed(origin, env)) return { error: err(403, 'ORIGIN_NOT_ALLOWED', '허용되지 않은 출처입니다') };

  var cors = corsHeaders(origin, env);
  var cl = Number(request.headers.get('content-length') || 0);
  if (cl > MAX_BODY_BYTES) return { error: err(413, 'TOO_LARGE', '요청 본문이 너무 큽니다', cors) };

  var raw = '';
  try { raw = await request.text(); } catch (e) { return { error: err(400, 'BAD_REQUEST', '요청을 읽지 못했습니다', cors) }; }
  if (raw.length > MAX_BODY_BYTES) return { error: err(413, 'TOO_LARGE', '요청 본문이 너무 큽니다', cors) };

  var body;
  try { body = JSON.parse(raw); } catch (e) { return { error: err(400, 'BAD_REQUEST', 'JSON 요청이 아닙니다', cors) }; }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: err(400, 'BAD_REQUEST', 'JSON 요청이 아닙니다', cors) };

  var paymentId = String(body.paymentId || '').trim();
  if (!paymentIdOk(paymentId)) return { error: err(400, 'BAD_PAYMENT_ID', '결제 번호(paymentId)가 없거나 형식이 맞지 않습니다', cors) };

  var menu = String(body.menu || '').trim();
  if (MENUS.indexOf(menu) < 0) return { error: err(400, 'BAD_MENU', '지원하지 않는 종목입니다', cors) };

  var scope = String(body.scope || '').trim();
  if (scope !== 'single' && scope !== 'full') return { error: err(400, 'BAD_SCOPE', 'scope는 single 또는 full 이어야 합니다', cors) };

  var chapter = null;
  if (scope === 'single') {
    chapter = Number(body.chapter);
    if (!Number.isInteger(chapter) || chapter < SINGLE_CHAPTER_MIN || chapter > SINGLE_CHAPTER_MAX) {
      return { error: err(400, 'BAD_CHAPTER', '단품은 5~11장만 열 수 있습니다(12장은 전체 해금 전용)', cors) };
    }
  }

  var saju = body.saju;
  if (!saju || typeof saju !== 'object' || !saju.chart || typeof saju.chart !== 'object' || Array.isArray(saju.chart)) {
    return { error: err(400, 'BAD_SAJU', '사주 계산값(saju.chart)이 필요합니다', cors) };
  }
  var compat = (saju.compat && typeof saju.compat === 'object') ? saju.compat : null;
  var sajuStr = '';
  try { sajuStr = JSON.stringify({ chart: saju.chart, compat: compat }); } catch (e) { sajuStr = ''; }
  if (!sajuStr || sajuStr.length > MAX_SAJU_CHARS) return { error: err(413, 'SAJU_TOO_LARGE', '사주 계산값이 너무 큽니다', cors) };

  var question = safeQuestion(body.question);
  var name = cleanText(body.name, 16);
  var situ = (body.situ && typeof body.situ === 'object' && !Array.isArray(body.situ)) ? body.situ : {};
  try { if (JSON.stringify(situ).length > 4000) situ = {}; } catch (e) { situ = {}; }

  var isTestId = paymentId.indexOf('test_') === 0;
  if (isTestId) {
    /* test_ 결제 번호는 운영·실결제 검증으로 넘어가지 않고, 테스트 모드가 아니면 항상 거부한다 */
    var tm0 = checkTestMode(request, env);
    if (!tm0.ok) return { error: err(tm0.status, tm0.code, testFailMessage(tm0.code), cors) };
  }

  /* 스트림 전용 선택 필드 — 우선 장(기본 5장), 5~12 범위 밖은 5로 보정 */
  var priority = Number(body.priority);
  if (!Number.isInteger(priority) || priority < SINGLE_CHAPTER_MIN || priority > 12) priority = 5;

  return {
    cors: cors, paymentId: paymentId, isTestId: isTestId, menu: menu, scope: scope, chapter: chapter,
    saju: { chart: saju.chart, compat: compat }, question: question, name: name, situ: situ, priority: priority
  };
}

/* KV 캐시 조회 → 없으면 결제 검증·바인딩 (기존 /api/interpret 과 같은 순서)
   full 바인딩은 같은 menu·scope 면 chapter 와 무관하게 허용한다. */
async function bindOrVerifyPayment(env, kv, p) {
  var bindKey = 'pay:' + p.paymentId;
  var binding = null;
  if (kv) { try { binding = await kv.get(bindKey, 'json'); } catch (e) { binding = null; } }
  if (binding) {
    var same = binding.menu === p.menu && binding.scope === p.scope &&
      (p.scope !== 'single' || Number(binding.chapter) === p.chapter);
    if (!same) return { ok: false, status: 409, code: 'PAYMENT_BINDING_MISMATCH', message: '이 결제 건은 다른 풀이에 이미 쓰였습니다' };
    return { ok: true, binding: binding };
  }
  if (p.isTestId) {
    if (kv) {
      try {
        await kv.put(bindKey, JSON.stringify({
          menu: p.menu, scope: p.scope, chapter: p.chapter || null,
          amount: p.scope === 'single' ? PRICE.single : PRICE.fullAfterSingle, mode: 'test', at: Date.now()
        }), { expirationTtl: TTL.bind });
      } catch (e) { /* 캐시 없이도 진행 */ }
    }
    return { ok: true, binding: null };
  }
  var v = await verifyPortOnePayment(env, p.paymentId);
  if (!v.ok) {
    if (v.code === 'NO_PAYMENT_KEY') return { ok: false, status: 503, code: 'NO_PAYMENT_KEY', message: '결제 검증 키가 아직 설정되지 않았습니다' };
    if (v.code === 'PAYMENT_NOT_FOUND') return { ok: false, status: 404, code: 'PAYMENT_NOT_FOUND', message: '결제 건을 찾을 수 없습니다' };
    if (v.code === 'PAYMENT_NOT_PAID') return { ok: false, status: 402, code: 'PAYMENT_NOT_PAID', message: '결제가 완료되지 않았습니다' };
    return { ok: false, status: 502, code: v.code, message: '결제 확인 중 오류가 발생했습니다' };
  }
  var expectedAmounts = p.scope === 'single' ? [PRICE.single] : [PRICE.full, PRICE.fullAfterSingle];
  if (v.cancelled > 0) return { ok: false, status: 402, code: 'PAYMENT_CANCELLED', message: '취소된 결제입니다' };
  if (v.currency !== 'KRW') return { ok: false, status: 402, code: 'PAYMENT_CURRENCY_MISMATCH', message: '결제 통화가 원화가 아닙니다' };
  if (expectedAmounts.indexOf(v.amount) < 0) return { ok: false, status: 402, code: 'PAYMENT_AMOUNT_MISMATCH', message: '결제 금액이 이 풀이의 금액과 다릅니다' };
  if (kv) {
    try {
      await kv.put(bindKey, JSON.stringify({
        menu: p.menu, scope: p.scope, chapter: p.chapter || null,
        amount: v.amount, mode: 'portone', at: Date.now()
      }), { expirationTtl: TTL.bind });
    } catch (e) { /* 캐시 없이도 진행 */ }
  }
  return { ok: true, binding: null };
}

/* ------------------------------------------------------------
   POST /api/interpret — 유료 05~12장 실시간 생성
   ------------------------------------------------------------ */
async function handleInterpret(request, env, origin) {
  var p = await parseInterpretRequest(request, env, origin);
  if (p.error) return p.error;
  var cors = p.cors;
  var menu = p.menu, scope = p.scope, chapter = p.chapter, paymentId = p.paymentId;
  var isTestId = p.isTestId, sajuVal = p.saju, question = p.question, name = p.name, situ = p.situ;

  var kv = env.SAJU_KV || null;
  var cacheKey = 'result:' + paymentId + ':' + menu + ':' + scope + (chapter ? ':' + chapter : '');

  /* 1) 캐시 — 같은 결제 건·같은 풀이면 저장된 결과를 즉시 반환(재호출 0) */
  if (kv) {
    try {
      var hit = await kv.get(cacheKey, 'json');
      if (hit && Array.isArray(hit.chapters) && hit.chapters.length) {
        return json({
          ok: true,
          chapters: hit.chapters,
          meta: Object.assign({}, hit.meta || {}, { cached: true, ms: 0 })
        }, 200, cors);
      }
    } catch (e) { /* KV 오류는 캐시 미스로 본다 */ }
  }

  /* 2) 결제 검증·바인딩 — 같은 paymentId 는 처음 쓴 풀이(menu/scope/chapter)에만 묶인다 */
  var auth = await bindOrVerifyPayment(env, kv, p);
  if (!auth.ok) return err(auth.status, auth.code, auth.message, cors);

  /* 3) Gemini 호출 — full 은 2장씩 묶어 병렬, single 은 한 장 */
  if (!geminiKey(env)) return err(503, 'NO_KEY', 'AI 키가 아직 설정되지 않았습니다', cors);

  /* 장 제목·소제목은 라이브 카드와 1:1 — 질문 유무(12장)·연애운 단계·상대 유무를 반영한 제목 */
  var allWanted = chaptersFor(menu, { question: question, situ: situ, saju: sajuVal });
  var wanted = scope === 'full'
    ? allWanted
    : allWanted.filter(function (c) { return c.no === chapter; });
  var system = buildSystemPrompt(menu);
  var t0 = Date.now();
  var deadline = t0 + REQUEST_BUDGET_MS;
  var finalChapters = null, modelsUsed = [], chunkCount = 1, fallbackAny = false, fallbackProviderAny = null, shortChapters = [], softenedAny = [];
  function collectResult(r) {
    (r.models || (r.model ? [r.model] : [])).forEach(function (m) { if (m && modelsUsed.indexOf(m) < 0) modelsUsed.push(m); });
    if (r.fallback) {
      fallbackAny = true;
      if (r.fallbackProvider === 'openai') fallbackProviderAny = 'openai';
      else if (r.fallbackProvider && !fallbackProviderAny) fallbackProviderAny = r.fallbackProvider;
    }
    (r.short || []).forEach(function (n) { shortChapters.push(n); });
    (r.softened || []).forEach(function (s) { softenedAny.push(s); });
  }

  if (scope === 'full' && wanted.length > FULL_CHUNK_SIZE) {
    var groups = chunkChapters(wanted, FULL_CHUNK_SIZE);
    chunkCount = groups.length;
    var results = await Promise.all(groups.map(function (chapters) {
      return generateChapters(env, {
        menu: menu, scope: scope, chapter: null, chapters: chapters, total: wanted.length,
        saju: sajuVal, question: question, name: name, situ: situ, system: system,
        maxTokens: MAX_OUTPUT_TOKENS.fullChunk, deadline: deadline
      });
    }));
    var failed = null;
    results.forEach(function (r) { if (!r.ok && !failed) failed = r; });
    if (failed) return interpretFailure(failed, cors);
    var merged = mergeChapters(results.map(function (r) { return r.chapters; }), wanted);
    if (!merged.ok) {
      console.log(JSON.stringify({ event: 'interpret_merge_failed', dup: merged.dup, missing: merged.missing }));
      return err(502, 'CONTENT_REJECTED', '생성된 풀이가 기준을 통과하지 못했습니다', cors);
    }
    results.forEach(collectResult);
    finalChapters = merged.chapters;
  } else {
    var one = await generateChapters(env, {
      menu: menu, scope: scope, chapter: chapter, chapters: wanted, total: wanted.length,
      saju: sajuVal, question: question, name: name, situ: situ, system: system,
      maxTokens: MAX_OUTPUT_TOKENS.single, deadline: deadline
    });
    if (!one.ok) return interpretFailure(one, cors);
    finalChapters = one.chapters;
    collectResult(one);
    shortChapters = one.short || [];
  }
  if (!finalChapters || finalChapters.length !== wanted.length) {
    return err(502, 'CONTENT_REJECTED', '생성된 풀이가 기준을 통과하지 못했습니다', cors);
  }

  var ms = Date.now() - t0;
  var meta = {
    provider: 'gemini', model: modelsUsed[0] || geminiModel(env), models: modelsUsed,
    fallback: fallbackAny, fallbackProvider: fallbackAny ? fallbackProviderAny : null,
    chunks: chunkCount, menu: menu, scope: scope,
    chapter: chapter || null, cached: false, ms: ms, generatedAt: new Date().toISOString()
  };

  /* 4) 캐시 저장 후 응답 — 8장은 합친 결과를 한 번에 저장 */
  if (kv) {
    try {
      await kv.put(cacheKey, JSON.stringify({ chapters: finalChapters, meta: meta }), { expirationTtl: TTL.result });
    } catch (e) { /* 저장 실패해도 응답은 준다 */ }
  }
  console.log(JSON.stringify({
    event: 'interpret', menu: menu, scope: scope, chapter: chapter || null,
    cached: false, ms: ms, mode: isTestId ? 'test' : 'portone', chapters: finalChapters.length,
    chunks: chunkCount, models: modelsUsed, fallback: fallbackAny, fallbackProvider: meta.fallbackProvider,
    softened: softenedAny.length > 0, softenedItems: softenedAny, shortChapters: shortChapters
  }));
  return json({ ok: true, chapters: finalChapters, meta: meta }, 200, cors);
}

/* ------------------------------------------------------------
   POST /api/interpret/stream — NDJSON 스트림 (v54)
   ------------------------------------------------------------
   · 결제 검증·바인딩 1회. 스트림 시작 전 오류(Origin·JSON·결제·409 등)는 기존처럼 JSON + HTTP 상태.
   · 200 되면 한 줄에 JSON 하나(NDJSON):
       start → chapter(도착 즉시) → progress(완료 장 수 기준 %) → … → done
       장 실패는 error 이벤트(code, no, retryable) 후 다른 장은 계속, done.failed 에 남는다.
       10초 이상 조용하면 ping. 토큰 단위 스트리밍은 하지 않는다(검증 통과한 장만 내보낸다).
   · full 은 우선 장(기본 05장)을 먼저, 나머지 06~12장은 2장 묶음·최대 4병렬(동시 4청크).
     pct = Math.round(done / total * 100) — 8장: 13,25,38,50,63,75,88,100 / 1장: 100
   · 장별 KV 캐시(result:{id}:{menu}:full:{no})와 합본 캐시(result:{id}:{menu}:{scope})를 함께 쓴다.
     같은 paymentId로 다시 부르면 캐시된 장은 즉시 chapter(cached:true)로, 빠진 장만 새로 만든다.
   ------------------------------------------------------------ */
var STREAM_MAX_PARALLEL = 4;
var STREAM_PING_MS = 10000;

async function handleInterpretStream(request, env, origin) {
  var p = await parseInterpretRequest(request, env, origin);
  if (p.error) return p.error;
  var cors = p.cors;
  var menu = p.menu, scope = p.scope, chapter = p.chapter, paymentId = p.paymentId;
  var isTestId = p.isTestId, sajuVal = p.saju, question = p.question, name = p.name, situ = p.situ;

  var kv = env.SAJU_KV || null;
  var baseKey = 'result:' + paymentId + ':' + menu + ':' + scope + (scope === 'single' && chapter ? ':' + chapter : '');
  var allWanted = chaptersFor(menu, { question: question, situ: situ, saju: sajuVal });
  var wanted = scope === 'full'
    ? allWanted
    : allWanted.filter(function (c) { return c.no === chapter; });
  var total = wanted.length;

  /* 1) 캐시 — 합본 캐시 → 없으면 장별 캐시(병렬로 읽어 첫 이벤트까지의 KV 왕복을 줄인다).
        결제 검증·바인딩은 캐시 읽기와 동시에 진행하고, 실패하면 스트림 전에 에러를 돌려준다. */
  var cacheP = (async function () {
    var cm = {};
    if (!kv) return cm;
    try {
      var hit = await kv.get(baseKey, 'json');
      if (hit && Array.isArray(hit.chapters) && hit.chapters.length) {
        hit.chapters.forEach(function (c) {
          if (!c || typeof c !== 'object') return;
          var n = Number(c.no != null ? c.no : c.num);
          if (n) cm[n] = c;
        });
      }
    } catch (e) { /* 캐시 미스로 본다 */ }
    if (scope === 'full') {
      var remain = wanted.filter(function (w) { return !cm[w.no]; });
      await Promise.all(remain.map(function (w) {
        return Promise.resolve(kv.get(baseKey + ':' + w.no, 'json')).then(function (one) {
          if (one && one.chapter && typeof one.chapter === 'object') cm[w.no] = one.chapter;
        }).catch(function () { /* 캐시 미스 */ });
      }));
    }
    return cm;
  })();
  var authP = bindOrVerifyPayment(env, kv, p);
  var both = await Promise.all([cacheP, authP]);
  var cachedMap = both[0], auth = both[1];
  var cachedNos = wanted.filter(function (w) { return !!cachedMap[w.no]; }).map(function (w) { return w.no; });

  /* 2) 결제 검증·바인딩 — 전부 캐시로 응답할 때도 게이트는 그대로 거친다 */
  if (!auth.ok) return err(auth.status, auth.code, auth.message, cors);

  /* 3) 생성 대상 — 캐시에 없는 장만. 05(우선 장)을 단독 첫 작업으로, 나머지 06~12장은 2장 묶음 */
  var missing = wanted.filter(function (w) { return !cachedMap[w.no]; });
  if (missing.length > 0 && !geminiKey(env)) return err(503, 'NO_KEY', 'AI 키가 아직 설정되지 않았습니다', cors);

  var prio = scope === 'full' ? p.priority : (chapter || wanted[0].no);
  var firstWanted = null, rest = [];
  missing.forEach(function (w) { if (w.no === prio && !firstWanted) firstWanted = w; else rest.push(w); });
  var jobs = [];
  if (firstWanted) jobs.push([firstWanted]);
  if (scope === 'full') {
    chunkChapters(rest, FULL_CHUNK_SIZE).forEach(function (g) { jobs.push(g); });
  } else {
    rest.forEach(function (w) { jobs.push([w]); });
  }

  var system = missing.length ? buildSystemPrompt(menu) : '';
  var t0 = Date.now();
  var deadline = t0 + REQUEST_BUDGET_MS;
  var encoder = new TextEncoder();

  var completed = [];
  var failed = [];
  var chaptersByNo = {};
  var modelsUsed = [], fallbackAny = false, fallbackProviderAny = null;
  var cancelled = false;

  var body = new ReadableStream({
    start: function (controller) {
      var pingTimer = null;
      function send(obj) {
        if (cancelled) return;
        try { controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n')); } catch (e) { cancelled = true; }
      }
      function pct() { return total ? Math.round(completed.length / total * 100) : 0; }
      function stopPing() { if (pingTimer) { clearInterval(pingTimer); pingTimer = null; } }

      send({ type: 'start', v: 1, menu: menu, scope: scope, total: total,
        target: wanted.map(function (w) { return w.no; }), priority: prio, cached: cachedNos });

      /* 캐시 된 장을 먼저 내보낸다 — 우선 장 → 나머지 번호순 */
      var cachedOrder = wanted.filter(function (w) { return !!cachedMap[w.no]; })
        .sort(function (a, b) { return (a.no === prio ? -1 : 0) - (b.no === prio ? -1 : 0) || a.no - b.no; });
      cachedOrder.forEach(function (w) {
        var ch = Object.assign({}, cachedMap[w.no], { no: w.no, num: w.no, title: w.title });
        chaptersByNo[w.no] = ch;
        completed.push(w.no);
        send({ type: 'chapter', no: w.no, chapter: ch, done: completed.length, total: total, pct: pct(), cached: true, source: 'cache', softened: false });
        send({ type: 'progress', done: completed.length, total: total, pct: pct(), no: w.no });
      });

      function sendDone(allCached) {
        stopPing();
        send({ type: 'done', completed: completed.slice().sort(function (a, b) { return a - b; }),
          failed: failed.slice().sort(function (a, b) { return a - b; }),
          done: completed.length, total: total, pct: pct(),
          meta: { provider: 'gemini', models: modelsUsed.slice(), model: modelsUsed[0] || geminiModel(env),
            fallback: fallbackAny, fallbackProvider: fallbackAny ? fallbackProviderAny : null,
            chunks: jobs.length, menu: menu, scope: scope, chapter: scope === 'single' ? chapter : null,
            cached: !!allCached, ms: Date.now() - t0, generatedAt: new Date().toISOString() } });
        try { controller.close(); } catch (e) { /* already closed */ }
      }

      if (jobs.length === 0) {
        console.log(JSON.stringify({ event: 'interpret_stream', menu: menu, scope: scope, chapter: scope === 'single' ? chapter : null,
          ms: 0, mode: isTestId ? 'test' : 'portone', done: completed.length, failed: [], jobs: 0, cachedIn: cachedNos.length }));
        sendDone(true);
        return;
      }

      pingTimer = setInterval(function () { send({ type: 'ping', t: Date.now() }); }, STREAM_PING_MS);

      var queue = jobs.slice();
      var active = 0;

      function failNos(nos, code, message) {
        nos.forEach(function (no) {
          if (failed.indexOf(no) < 0) failed.push(no);
          send({ type: 'error', no: no, code: code, message: message, done: completed.length, total: total, pct: pct(), retryable: true });
        });
      }

      function finish() {
        stopPing();
        /* 8장 전부 성공하면 구버전 클라이언트 호환용 합본 캐시도 저장 */
        if (scope === 'full' && failed.length === 0 && completed.length === total && kv) {
          var all = wanted.map(function (w) { return chaptersByNo[w.no]; }).filter(Boolean);
          if (all.length === total) {
            try {
              var mergedMeta = { provider: 'gemini', models: modelsUsed.slice(), fallback: fallbackAny, fallbackProvider: fallbackAny ? fallbackProviderAny : null, chunks: jobs.length, menu: menu, scope: scope, chapter: null, cached: false, ms: Date.now() - t0, generatedAt: new Date().toISOString() };
              Promise.resolve(kv.put(baseKey, JSON.stringify({ chapters: all, meta: mergedMeta }), { expirationTtl: TTL.result })).catch(function () {});
            } catch (e) { /* 저장 실패해도 스트림 결과는 이미 보냈다 */ }
          }
        }
        console.log(JSON.stringify({ event: 'interpret_stream', menu: menu, scope: scope, chapter: scope === 'single' ? chapter : null,
          ms: Date.now() - t0, mode: isTestId ? 'test' : 'portone', done: completed.length, failed: failed.slice().sort(function (a, b) { return a - b; }),
          jobs: jobs.length, models: modelsUsed.slice(), fallback: fallbackAny, fallbackProvider: fallbackProviderAny, cachedIn: cachedNos.length }));
        sendDone(false);
      }

      function pump() {
        if (cancelled) return;
        while (active < STREAM_MAX_PARALLEL && queue.length) {
          if (Date.now() >= deadline) {
            while (queue.length) {
              failNos(queue.shift().map(function (c) { return c.no; }), 'BUDGET_EXHAUSTED', '요청 시간이 초과되었습니다');
            }
            break;
          }
          (function (chapters) {
            active++;
            generateChapters(env, {
              menu: menu, scope: scope, chapter: scope === 'single' ? chapter : null,
              chapters: chapters, total: total,
              saju: sajuVal, question: question, name: name, situ: situ, system: system,
              maxTokens: chapters.length > 1 ? MAX_OUTPUT_TOKENS.fullChunk : MAX_OUTPUT_TOKENS.single,
              deadline: deadline
            }).then(async function (r) {
              if (r.ok) {
                (r.models || (r.model ? [r.model] : [])).forEach(function (m) { if (m && modelsUsed.indexOf(m) < 0) modelsUsed.push(m); });
                if (r.fallback) {
                  fallbackAny = true;
                  if (r.fallbackProvider === 'openai') fallbackProviderAny = 'openai';
                  else if (r.fallbackProvider && !fallbackProviderAny) fallbackProviderAny = r.fallbackProvider;
                }
                var sorted = r.chapters.slice().sort(function (a, b) { return a.no - b.no; });
                for (var si = 0; si < sorted.length; si++) {
                  var ch = sorted[si];
                  var no = ch.no;
                  chaptersByNo[no] = ch;
                  completed.push(no);
                  if (kv) {
                    try {
                      /* 장별 캐시 저장을 마친 뒤 내보낸다 — 곧바로 재호출해도 캐시가 보이게 */
                      await kv.put(baseKey + ':' + no, JSON.stringify({ chapter: ch, meta: { menu: menu, scope: scope, source: r.fallback ? (r.fallbackProvider || 'fallback') : 'gemini', softened: !!r.softenedFlag } }), { expirationTtl: TTL.result });
                    } catch (e) { /* 저장 실패해도 스트림은 계속 */ }
                  }
                  send({ type: 'chapter', no: no, chapter: ch, done: completed.length, total: total, pct: pct(), cached: false,
                    source: r.fallback ? (r.fallbackProvider || 'fallback') : 'gemini', softened: !!r.softenedFlag });
                  send({ type: 'progress', done: completed.length, total: total, pct: pct(), no: no });
                }
              } else {
                var nn = chapters.map(function (c) { return c.no; });
                failNos(nn, r.code || 'FAILED', r.code === 'CONTENT_REJECTED' ? '생성된 풀이가 기준을 통과하지 못했습니다' : 'AI 호출에 실패했습니다');
                console.log(JSON.stringify({ event: 'stream_chapter_error', label: 'ch' + nn.join(','), code: r.code || null, problems: (r.problems || []).slice(0, 6) }));
              }
            }).catch(function () {
              failNos(chapters.map(function (c) { return c.no; }), 'INTERNAL', 'AI 호출에 실패했습니다');
            }).then(function () {
              active--;
              if (queue.length === 0 && active === 0) finish();
              else pump();
            });
          })(queue.shift());
        }
      }

      pump();
    },
    cancel: function () { cancelled = true; }
  });

  return new Response(body, {
    status: 200,
    headers: Object.assign({
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no'
    }, cors)
  });
}

/* ------------------------------------------------------------
   오늘의 띠별 한 줄 — 하루 1회 배치(50줄) → KV
   ------------------------------------------------------------ */
var dailyInflight = new Map();

async function ensureDailyZodiac(env, dateStr, opts) {
  opts = opts || {};
  var kv = env.SAJU_KV || null;
  var key = 'daily-zodiac:' + dateStr;
  if (kv && !opts.force) {
    try {
      var hit = await kv.get(key, 'json');
      if (hit && Array.isArray(hit.zodiac) && hit.zodiac.length === 12) return { ok: true, payload: hit, cached: true };
    } catch (e) { /* 캐시 미스로 본다 */ }
  }
  if (dailyInflight.has(key)) return dailyInflight.get(key);

  var p = (async function () {
    var meta = buildMeta(dateStr);
    if (!geminiKey(env)) return { ok: false, code: 'NO_KEY', status: 503 };
    var baseUser = buildDailyUserPrompt(meta);
    var problems = [];
    var t0 = Date.now();
    for (var attempt = 0; attempt < 2; attempt++) {
      var user = attempt === 0
        ? baseUser
        : baseUser + '\n\n[재작성 지시]\n이전 출력에서 다음 문제가 발견되었다: ' + problems.join(' / ') +
          '. 50개 항목을 빠짐없이, 같은 문제 없이 다시 써라.';
      var g = await callGemini(env, {
        system: DAILY_SYSTEM, user: user, schema: DAILY_SCHEMA,
        maxOutputTokens: 4096, temperature: 0.9
      });
      if (!g.ok) return { ok: false, code: g.code, status: g.code === 'GEMINI_RATE_LIMITED' ? 429 : 502 };
      var parsed = parseJsonLoose(g.raw);
      var checked = validateDailyLines(parsed && parsed.lines, meta, { allowSoften: attempt === 1 });
      if (checked.ok) {
        if (checked.softened && checked.softened.length) {
          console.log(JSON.stringify({ event: 'daily_softened', date: dateStr, attempt: attempt + 1, softened: checked.softened.slice(0, 8) }));
        }
        var payload = assembleDaily(meta, checked.map, { generatedAt: new Date().toISOString(), model: g.model });
        if (kv) {
          try { await kv.put(key, JSON.stringify(payload), { expirationTtl: TTL.daily }); } catch (e) { /* 저장 실패해도 응답 */ }
        }
        console.log(JSON.stringify({ event: 'daily_zodiac', date: dateStr, cached: false, ms: Date.now() - t0, model: g.model, fallback: !!g.fallback, fallbackProvider: g.fallbackProvider || null }));
        return { ok: true, payload: payload, cached: false };
      }
      problems = checked.problems;
    }
    return { ok: false, code: 'DAILY_BAD_OUTPUT', status: 502 };
  })();

  dailyInflight.set(key, p);
  try { return await p; } finally { dailyInflight.delete(key); }
}

async function handleDailyZodiac(request, env, url, origin) {
  if (request.method !== 'GET') return err(405, 'METHOD_NOT_ALLOWED', 'GET만 허용합니다', corsHeaders(origin, env));
  if (origin && !isOriginAllowed(origin, env)) return err(403, 'ORIGIN_NOT_ALLOWED', '허용되지 않은 출처입니다');
  var cors = (origin && isOriginAllowed(origin, env)) ? corsHeaders(origin, env) : {};

  var today = kstDateParts(Date.now());
  var dateStr = today.date;
  var qDate = url.searchParams.get('date');
  if (qDate) {
    if (!isValidDateKey(qDate)) return err(400, 'BAD_DATE', 'date는 YYYY-MM-DD 형식이어야 합니다', cors);
    if (isProduction(env)) {
      if (qDate !== dateStr) return err(400, 'DATE_LOCKED', '운영에서는 오늘 날짜만 조회할 수 있습니다', cors);
    } else if (Math.abs(dateDiffDays(qDate, dateStr)) > 7) {
      return err(400, 'BAD_DATE', 'date는 오늘 기준 ±7일 이내만 허용합니다', cors);
    }
    dateStr = qDate;
  }

  var r = await ensureDailyZodiac(env, dateStr);
  if (!r.ok) {
    var status = r.status || (r.code === 'NO_KEY' ? 503 : 502);
    var msg = r.code === 'NO_KEY' ? 'AI 키가 아직 설정되지 않았습니다'
      : r.code === 'GEMINI_RATE_LIMITED' ? 'AI 호출 한도를 넘었습니다'
        : '운세 생성에 실패했습니다';
    return err(status, r.code, msg, cors);
  }
  var payload = Object.assign({ ok: true }, r.payload, {
    meta: {
      date: r.payload.date, cached: !!r.cached,
      generatedAt: r.payload.generatedAt || null,
      source: r.payload.source || 'cloudflare-worker-gemini',
      model: r.payload.model || ''
    }
  });
  return json(payload, 200, cors);
}

/* ------------------------------------------------------------
   Worker 진입점
   ------------------------------------------------------------ */
export default {
  async fetch(request, env, ctx) {
    try {
      var url = new URL(request.url);
      var path = url.pathname.replace(/\/+$/, '') || '/';
      var origin = originOf(request);

      if (request.method === 'OPTIONS') {
        if (!isOriginAllowed(origin, env)) return err(403, 'ORIGIN_NOT_ALLOWED', '허용되지 않은 출처입니다');
        return new Response(null, {
          status: 204,
          headers: Object.assign({ 'Cache-Control': 'no-store' }, corsHeaders(origin, env))
        });
      }
      if (path === '/api/health') return handleHealth(request, env, origin);
      if (path === '/api/interpret') return handleInterpret(request, env, origin);
      if (path === '/api/interpret/stream') return handleInterpretStream(request, env, origin);
      if (path === '/api/daily-zodiac') return handleDailyZodiac(request, env, url, origin);
      return err(404, 'NOT_FOUND', '없는 경로입니다', corsHeaders(origin, env));
    } catch (e) {
      console.log(JSON.stringify({ event: 'unhandled', message: String(e && e.message || e).slice(0, 200) }));
      return err(500, 'INTERNAL', '서버 오류가 발생했습니다');
    }
  },

  /* Cron Trigger 0 15 * * * (UTC) = 매일 00:00 KST → 그날(KST) 띠별 한 줄 50개 */
  async scheduled(event, env, ctx) {
    var ms = event && typeof event.scheduledTime === 'number' ? event.scheduledTime : Date.now();
    var dateStr = kstDateParts(ms).date;
    var t0 = Date.now();
    var r = await ensureDailyZodiac(env, dateStr);
    console.log(JSON.stringify({
      event: 'daily_zodiac_cron', date: dateStr, ok: !!r.ok,
      cached: !!r.cached, code: r.code || null, ms: Date.now() - t0
    }));
    if (!r.ok) throw new Error('daily-zodiac failed: ' + r.code);
    return r;
  }
};
