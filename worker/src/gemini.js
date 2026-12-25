/* ============================================================
   사주서당 실시간 API Worker — Gemini API 호출 (+ 크로스 벤더 폴백 체인)
   · 키는 Worker 시크릿 GEMINI_API_KEY (프론트·로그·에러 메시지에 절대 노출 금지)
   · x-goog-api-key 헤더로 보낸다(URL 쿼리에 키를 싣지 않는다)
   · responseMimeType: application/json + responseSchema 로 JSON 강제
   · 1차: Gemini(GEMINI_MODEL, 기본 gemini-3.5-flash-lite). 429·5xx·네트워크 오류를
     지수 백오프(1s → 2s → …)로 재시도.
   · 2차(폴백) — OPENAI_API_KEY 가 있으면 gpt-4o-mini(OPENAI_FALLBACK_MODEL)로
     크로스 벤더 폴백(한 번). 이때는 1차 재시도를 줄이고 마감에 최소 15초를 남겨 넘긴다.
     OPENAI_API_KEY 가 없으면 기존처럼 GEMINI_FALLBACK_MODEL(기본 gemini-3.5-flash) 1회 폴백.
   · 모든 시도는 요청 마감(deadline) 안에서만 — 클라이언트 60초 타임아웃을 넘기지 않는다
   ============================================================ */

import { openaiKey, openaiModel, callOpenAI } from './openai.js';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_FALLBACK_MODEL = 'gemini-3.5-flash';

/* 일시 오류로 보고 같은 모델에서 재시도하는 HTTP 상태 */
export const RETRYABLE_STATUS = [429, 500, 502, 503, 504];
/* 재시도 없이 곧바로 폴백 모델로 넘기는 HTTP 상태 (모델 제공 중단·이름 오류) */
export const FALLBACK_STATUS = [404];
/* 1차 모델의 재시도 대기 배수 — 기본 1000ms 기준: 1s → 2s → 2s → 3s → 3s → 4s → 4s → 5s (합 24s)
   ※ 실측(2026-12-25) 503 'high demand'가 2장 묶음 요청의 절반 이상에서 나와, 1~2회 재시도로는
     8장 전체가 성공할 확률이 낮았다(4묶음 중 하나라도 실패 ≈ 60%). 마감 안에서 재시도를 늘린다. */
export const RETRY_BACKOFF_UNITS = [1, 2, 2, 3, 3, 4, 4, 5];
export const RETRY_DELAYS_MS = RETRY_BACKOFF_UNITS.map(function (u) { return u * 1000; });

/* 요청 기본 마감(ms) — ai.js workerTimeout 60000 보다 짧게 */
export const DEFAULT_BUDGET_MS = 50000;
/* 한 번의 generateContent 요청 상한(ms) */
export const ATTEMPT_TIMEOUT_MS = 30000;
/* 마감까지 이보다 적게 남으면 새 시도(또는 폴백)를 하지 않는다 */
export const MIN_ATTEMPT_MS = 2000;
/* 폴백 모델은 느리므로(실측 2장 ~35s) 이만큼 남았을 때만 시도 */
export const FALLBACK_MIN_REMAINING_MS = 8000;
/* OpenAI 크로스 벤더 폴백에 남겨 둘 최소 마감 예산(ms) — 1차 재시도·시도 타임아웃이 이 시간을 먹지 않는다 */
export const OPENAI_MIN_REMAINING_MS = 15000;
/* OpenAI 폴백이 있으면 1차 Gemini 재시도는 과도하지 않게 이 횟수만 (초기 1 + 재시도 3: 1s→2s→2s) */
export const GEMINI_TRIES_WITH_OPENAI = 4;

export function geminiModel(env) {
  var m = String((env && env.GEMINI_MODEL) || '').trim();
  return m || DEFAULT_MODEL;
}

export function geminiFallbackModel(env) {
  var m = String((env && env.GEMINI_FALLBACK_MODEL) || '').trim();
  return m || DEFAULT_FALLBACK_MODEL;
}

export function geminiKey(env) {
  return String((env && env.GEMINI_API_KEY) || '').trim();
}

/* 테스트에서 대기 시간을 줄이기 위한 선택 변수(기본 1000ms) */
function retryBaseMs(env) {
  var raw = env && env.GEMINI_RETRY_BASE_MS;
  var n = Number(raw);
  return (raw != null && raw !== '' && isFinite(n) && n >= 0) ? n : 1000;
}

function sleep(ms) {
  if (!(ms > 0)) return Promise.resolve();
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

/* generateContent 1회 요청 → { ok, status, text, network, timedOut } */
async function requestGemini(key, model, body, timeoutMs) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  var res;
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = null;
  if (ctrl && timeoutMs > 0) {
    timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { /* noop */ } }, timeoutMs);
  }
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    });
  } catch (e) {
    var aborted = ctrl && ctrl.signal && ctrl.signal.aborted;
    return { ok: false, network: true, timedOut: !!aborted, status: 0, text: '' };
  } finally {
    if (timer) clearTimeout(timer);
  }
  var text = '';
  try { text = await res.text(); } catch (e) { text = ''; }
  return { ok: !!res.ok, network: false, timedOut: false, status: res.status, text: text };
}

/* HTTP 응답 → 호출 결과 객체 */
function interpretResponse(r, model) {
  if (r.ok) {
    var j;
    try { j = JSON.parse(r.text); } catch (e) { return { ok: false, code: 'GEMINI_BAD_RESPONSE', status: r.status, model: model }; }
    var cand = j && Array.isArray(j.candidates) ? j.candidates[0] : null;
    var finishReason = cand && cand.finishReason ? String(cand.finishReason) : null;
    var raw = '';
    if (cand && cand.content && Array.isArray(cand.content.parts)) {
      raw = cand.content.parts.map(function (p) { return (p && typeof p.text === 'string') ? p.text : ''; }).join('');
    }
    if (!raw) return { ok: false, code: 'GEMINI_EMPTY', status: r.status, finishReason: finishReason, model: model };
    return { ok: true, raw: raw, model: model, finishReason: finishReason, usage: j.usageMetadata || null };
  }
  /* 업스트림 원문은 detail 로만 남기고 클라이언트에는 코드만 준다 */
  return {
    ok: false,
    code: r.status === 429 ? 'GEMINI_RATE_LIMITED' : 'GEMINI_UPSTREAM',
    status: r.status,
    detail: String(r.text || '').slice(0, 400),
    model: model
  };
}

/**
 * callGemini(env, { system, user, schema, maxOutputTokens, temperature, deadline?, label? })
 * → 성공: { ok:true, raw, model, provider, fallback, fallbackProvider, attempts, finishReason, usage }
 * → 실패: { ok:false, code, status?, detail?, model?, timedOut?, attempts }
 *
 * 1) 1차 모델(GEMINI_MODEL, 기본 gemini-3.5-flash-lite)로 재시도
 *    - 재시도 대상: 네트워크 오류·시간 초과 · 429 · 500 · 502 · 503 · 504
 *    - 대기: RETRY_BACKOFF_UNITS × GEMINI_RETRY_BASE_MS(기본 1000) — 1s → 2s → 2s → 3s → …
 *    - 마감(deadline, 기본 지금+50s)이 다 되면 재시도를 멈춘다
 *    - 404(모델 제공 중단)는 재시도 없이 폴백으로 넘어간다
 *    - 400·401·403 등 나머지는 그대로 실패
 * 2) 폴백
 *    - OPENAI_API_KEY 가 있으면: 1차 재시도는 GEMINI_TRIES_WITH_OPENAI 회로 줄이고,
 *      마감에 OPENAI_MIN_REMAINING_MS(15s)를 남긴 채 gpt-4o-mini(OPENAI_FALLBACK_MODEL)로
 *      크로스 벤더 폴백 1회 (fallback:true, fallbackProvider:'openai')
 *    - OPENAI_API_KEY 가 없으면: 기존처럼 1차가 일시 오류로 끝나고 마감까지 8초 이상 남았을 때만
 *      GEMINI_FALLBACK_MODEL(기본 gemini-3.5-flash)로 1회 호출 (fallbackProvider:'gemini')
 * 3) 마감 때문에 시도조차 못 하면 GEMINI_TIMEOUT
 *    (OpenAI 폴백은 500/타임아웃이어도 code 는 GEMINI_UPSTREAM — 호출부가 502 로 내보낸다)
 */
export async function callGemini(env, opts) {
  var key = geminiKey(env);
  if (!key) return { ok: false, code: 'NO_KEY', attempts: 0 };
  var primary = geminiModel(env);
  var oaiKey = openaiKey(env);
  var useOpenAI = !!oaiKey;
  var fallback = geminiFallbackModel(env);
  var models = [primary];
  if (!useOpenAI && fallback && fallback !== primary) models.push(fallback);

  var now = Date.now();
  var deadline = (opts.deadline && isFinite(opts.deadline)) ? opts.deadline : now + DEFAULT_BUDGET_MS;

  var generationConfig = {
    temperature: opts.temperature == null ? 0.85 : opts.temperature,
    maxOutputTokens: opts.maxOutputTokens || 2048,
    responseMimeType: 'application/json',
    responseSchema: opts.schema
  };
  var body = {
    systemInstruction: { parts: [{ text: opts.system }] },
    contents: [{ role: 'user', parts: [{ text: opts.user }] }],
    generationConfig: generationConfig
  };
  var base = retryBaseMs(env);
  var attempts = 0;
  var last = null;
  var timedOut = false;
  /* OpenAI 폴백이 있으면 마감의 이 만큼은 1차 재시도·시도 타임아웃이 쓰지 않는다 */
  var reserve = useOpenAI ? OPENAI_MIN_REMAINING_MS : 0;

  function attemptTimeout() {
    var remaining = deadline - Date.now() - reserve;
    return Math.max(MIN_ATTEMPT_MS, Math.min(remaining, ATTEMPT_TIMEOUT_MS));
  }

  for (var mi = 0; mi < models.length; mi++) {
    var model = models[mi];
    var isFallback = mi > 0;
    var maxTries = isFallback ? 1
      : (useOpenAI ? Math.min(GEMINI_TRIES_WITH_OPENAI, RETRY_BACKOFF_UNITS.length + 1) : RETRY_BACKOFF_UNITS.length + 1);
    if (isFallback && (deadline - Date.now()) < FALLBACK_MIN_REMAINING_MS) break;

    for (var t = 0; t < maxTries; t++) {
      if ((deadline - Date.now() - reserve) < MIN_ATTEMPT_MS) { timedOut = true; break; }
      attempts++;
      var r = await requestGemini(key, model, body, attemptTimeout());
      var out = interpretResponse(r, model);
      if (out.ok) {
        out.fallback = isFallback;
        out.fallbackProvider = isFallback ? 'gemini' : null;
        out.provider = 'gemini';
        out.attempts = attempts;
        return out;
      }
      last = out;
      var retryable = r.network || RETRYABLE_STATUS.indexOf(r.status) >= 0;
      if (!isFallback && retryable && t < maxTries - 1) {
        var waitMs = base * RETRY_BACKOFF_UNITS[t];
        /* 429 는 분당 호출 한도 — 짧게 다시 걸어도 소용없어 8배(기본 8s)로 더 길게 쉰다 */
        if (r.status === 429) waitMs = Math.max(waitMs, base * 8);
        if ((Date.now() + waitMs + MIN_ATTEMPT_MS + reserve) > deadline) { timedOut = true; break; }
        console.log(JSON.stringify({
          event: 'gemini_retry', label: opts.label || null, model: model, status: r.status || null, network: !!r.network,
          timedOut: !!r.timedOut, attempt: t + 1, waitMs: waitMs
        }));
        await sleep(waitMs);
        continue;
      }
      if (retryable || (!isFallback && FALLBACK_STATUS.indexOf(r.status) >= 0)) {
        /* 이 모델은 접고(폴백이 있으면) 다음 단계로 */
        if (!isFallback) {
          if (useOpenAI) {
            console.log(JSON.stringify({
              event: 'gemini_fallback', label: opts.label || null, from: model, to: 'openai:' + openaiModel(env),
              status: r.status || null, network: !!r.network, timedOut: !!r.timedOut
            }));
          } else if (models.length > 1) {
            console.log(JSON.stringify({
              event: 'gemini_fallback', label: opts.label || null, from: model, to: models[1], status: r.status || null,
              network: !!r.network, timedOut: !!r.timedOut
            }));
          }
        }
        break;
      }
      /* 재시도·폴백 대상이 아닌 오류(400·401·403 등)는 즉시 반환 */
      last.attempts = attempts;
      return last;
    }
  }

  /* 2-1) 크로스 벤더 폴백 — OpenAI (OPENAI_API_KEY 가 있을 때) */
  if (useOpenAI) {
    var oaiModel = openaiModel(env);
    var o = await callOpenAI(env, {
      system: opts.system, user: opts.user, schema: opts.schema,
      maxOutputTokens: opts.maxOutputTokens, temperature: opts.temperature,
      deadline: deadline, label: opts.label
    });
    attempts += (o.attempts || 0);
    if (o.ok) {
      o.fallback = true;
      o.fallbackProvider = 'openai';
      o.attempts = attempts;
      console.log(JSON.stringify({
        event: 'openai_fallback_success', label: opts.label || null, model: o.model,
        geminiStatus: last ? (last.status || null) : null, attempts: attempts
      }));
      return o;
    }
    console.log(JSON.stringify({
      event: 'openai_fallback_failed', label: opts.label || null, code: o.code, status: o.status || null,
      timedOut: !!o.timedOut, attempts: attempts
    }));
    return {
      ok: false,
      /* OpenAI 429 는 429 로, 그 밖의 5xx·타임아웃·인증 등은 502 GEMINI_UPSTREAM 으로 내보낸다 */
      code: o.code === 'OPENAI_RATE_LIMITED' ? 'GEMINI_RATE_LIMITED' : 'GEMINI_UPSTREAM',
      status: o.status || 0,
      detail: o.detail || null,
      model: oaiModel,
      provider: 'openai',
      fallbackProvider: 'openai',
      timedOut: !!o.timedOut,
      attempts: attempts
    };
  }

  if (!last) {
    return { ok: false, code: 'GEMINI_TIMEOUT', status: 0, attempts: attempts };
  }
  if (timedOut && (last.code === 'GEMINI_RATE_LIMITED' || last.code === 'GEMINI_UPSTREAM')) {
    /* 마감에 밀려 끝난 경우 — 마지막 업스트림 사유를 status 에 남기되 코드는 타임아웃 */
    last.timedOut = true;
  }
  last.attempts = attempts;
  return last;
}

/* 모델이 코드펜스나 앞뒤 설명을 붙여도 JSON 객체만 뽑아낸다 */
export function parseJsonLoose(raw) {
  var s = String(raw == null ? '' : raw).trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) { return null; }
}
