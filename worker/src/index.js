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
  MENUS, CHAPTERS, SINGLE_CHAPTER_MIN, SINGLE_CHAPTER_MAX,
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
      testMode: isTestModeConfigured(env)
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

/* 한 묶음(1~4장) 생성 → 검증 실패 시 그 묶음만 1회 재작성 */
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
    /* 재작성 1회 뒤에도 사소한 단정 표현·문두 AI 티 표현만 남았으면 완화해 통과시킨다 */
    var checked = validateInterpretOutput(parseJsonLoose(g.raw), ctx.chapters, { allowSoften: attempt === 1 });
    if (checked.ok) {
      if (checked.softened && checked.softened.length) {
        console.log(JSON.stringify({ event: 'interpret_softened', label: 'ch' + nums, attempt: attempt + 1, softened: checked.softened.slice(0, 8) }));
      }
      return {
        ok: true, chapters: checked.chapters, short: checked.short || [],
        model: g.model || geminiModel(env), models: g.model ? [g.model] : [],
        fallback: !!g.fallback, fallbackProvider: g.fallback ? (g.fallbackProvider || null) : null,
        softened: checked.softened || [], calls: calls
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
   POST /api/interpret — 유료 05~12장 실시간 생성
   ------------------------------------------------------------ */
async function handleInterpret(request, env, origin) {
  if (request.method !== 'POST') return err(405, 'METHOD_NOT_ALLOWED', 'POST만 허용합니다', corsHeaders(origin, env));
  if (!isOriginAllowed(origin, env)) return err(403, 'ORIGIN_NOT_ALLOWED', '허용되지 않은 출처입니다');

  var cors = corsHeaders(origin, env);
  var cl = Number(request.headers.get('content-length') || 0);
  if (cl > MAX_BODY_BYTES) return err(413, 'TOO_LARGE', '요청 본문이 너무 큽니다', cors);

  var raw = '';
  try { raw = await request.text(); } catch (e) { return err(400, 'BAD_REQUEST', '요청을 읽지 못했습니다', cors); }
  if (raw.length > MAX_BODY_BYTES) return err(413, 'TOO_LARGE', '요청 본문이 너무 큽니다', cors);

  var body;
  try { body = JSON.parse(raw); } catch (e) { return err(400, 'BAD_REQUEST', 'JSON 요청이 아닙니다', cors); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return err(400, 'BAD_REQUEST', 'JSON 요청이 아닙니다', cors);

  var paymentId = String(body.paymentId || '').trim();
  if (!paymentIdOk(paymentId)) return err(400, 'BAD_PAYMENT_ID', '결제 번호(paymentId)가 없거나 형식이 맞지 않습니다', cors);

  var menu = String(body.menu || '').trim();
  if (MENUS.indexOf(menu) < 0) return err(400, 'BAD_MENU', '지원하지 않는 종목입니다', cors);

  var scope = String(body.scope || '').trim();
  if (scope !== 'single' && scope !== 'full') return err(400, 'BAD_SCOPE', 'scope는 single 또는 full 이어야 합니다', cors);

  var chapter = null;
  if (scope === 'single') {
    chapter = Number(body.chapter);
    if (!Number.isInteger(chapter) || chapter < SINGLE_CHAPTER_MIN || chapter > SINGLE_CHAPTER_MAX) {
      return err(400, 'BAD_CHAPTER', '단품은 5~11장만 열 수 있습니다(12장은 전체 해금 전용)', cors);
    }
  }

  var saju = body.saju;
  if (!saju || typeof saju !== 'object' || !saju.chart || typeof saju.chart !== 'object' || Array.isArray(saju.chart)) {
    return err(400, 'BAD_SAJU', '사주 계산값(saju.chart)이 필요합니다', cors);
  }
  var compat = (saju.compat && typeof saju.compat === 'object') ? saju.compat : null;
  var sajuStr = '';
  try { sajuStr = JSON.stringify({ chart: saju.chart, compat: compat }); } catch (e) { sajuStr = ''; }
  if (!sajuStr || sajuStr.length > MAX_SAJU_CHARS) return err(413, 'SAJU_TOO_LARGE', '사주 계산값이 너무 큽니다', cors);

  var question = safeQuestion(body.question);
  var name = cleanText(body.name, 16);
  var situ = (body.situ && typeof body.situ === 'object' && !Array.isArray(body.situ)) ? body.situ : {};
  try { if (JSON.stringify(situ).length > 4000) situ = {}; } catch (e) { situ = {}; }

  var isTestId = paymentId.indexOf('test_') === 0;
  if (isTestId) {
    /* test_ 결제 번호는 운영·실결제 검증으로 넘어가지 않고, 테스트 모드가 아니면 항상 거부한다 */
    var tm0 = checkTestMode(request, env);
    if (!tm0.ok) return err(tm0.status, tm0.code, testFailMessage(tm0.code), cors);
  }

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

  /* 2) 결제 검증 — 같은 paymentId 는 처음 쓴 풀이(menu/scope/chapter)에만 묶인다 */
  var bindKey = 'pay:' + paymentId;
  var binding = null;
  if (kv) { try { binding = await kv.get(bindKey, 'json'); } catch (e) { binding = null; } }
  if (binding) {
    var same = binding.menu === menu && binding.scope === scope &&
      (scope !== 'single' || Number(binding.chapter) === chapter);
    if (!same) return err(409, 'PAYMENT_BINDING_MISMATCH', '이 결제 건은 다른 풀이에 이미 쓰였습니다', cors);
  } else {
    if (isTestId) {
      if (kv) {
        try {
          await kv.put(bindKey, JSON.stringify({
            menu: menu, scope: scope, chapter: chapter || null,
            amount: scope === 'single' ? PRICE.single : PRICE.fullAfterSingle, mode: 'test', at: Date.now()
          }), { expirationTtl: TTL.bind });
        } catch (e) { /* 캐시 없이도 진행 */ }
      }
    } else {
      var v = await verifyPortOnePayment(env, paymentId);
      if (!v.ok) {
        if (v.code === 'NO_PAYMENT_KEY') return err(503, 'NO_PAYMENT_KEY', '결제 검증 키가 아직 설정되지 않았습니다', cors);
        if (v.code === 'PAYMENT_NOT_FOUND') return err(404, 'PAYMENT_NOT_FOUND', '결제 건을 찾을 수 없습니다', cors);
        if (v.code === 'PAYMENT_NOT_PAID') return err(402, 'PAYMENT_NOT_PAID', '결제가 완료되지 않았습니다', cors);
        return err(502, v.code, '결제 확인 중 오류가 발생했습니다', cors);
      }
      var expectedAmounts = scope === 'single' ? [PRICE.single] : [PRICE.full, PRICE.fullAfterSingle];
      if (v.cancelled > 0) return err(402, 'PAYMENT_CANCELLED', '취소된 결제입니다', cors);
      if (v.currency !== 'KRW') return err(402, 'PAYMENT_CURRENCY_MISMATCH', '결제 통화가 원화가 아닙니다', cors);
      if (expectedAmounts.indexOf(v.amount) < 0) return err(402, 'PAYMENT_AMOUNT_MISMATCH', '결제 금액이 이 풀이의 금액과 다릅니다', cors);
      if (kv) {
        try {
          await kv.put(bindKey, JSON.stringify({
            menu: menu, scope: scope, chapter: chapter || null,
            amount: v.amount, mode: 'portone', at: Date.now()
          }), { expirationTtl: TTL.bind });
        } catch (e) { /* 캐시 없이도 진행 */ }
      }
    }
  }

  /* 3) Gemini 호출 — full 은 2장씩 묶어 병렬, single 은 한 장 */
  if (!geminiKey(env)) return err(503, 'NO_KEY', 'AI 키가 아직 설정되지 않았습니다', cors);

  var wanted = scope === 'full'
    ? CHAPTERS[menu].slice()
    : CHAPTERS[menu].filter(function (c) { return c.no === chapter; });
  var system = buildSystemPrompt(menu);
  var sajuVal = { chart: saju.chart, compat: compat };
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
    softened: softenedAny, shortChapters: shortChapters
  }));
  return json({ ok: true, chapters: finalChapters, meta: meta }, 200, cors);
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
