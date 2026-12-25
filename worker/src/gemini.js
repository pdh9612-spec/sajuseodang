/* ============================================================
   사주서당 실시간 API Worker — Gemini API 호출
   · 키는 Worker 시크릿 GEMINI_API_KEY (프론트·로그·에러 메시지에 절대 노출 금지)
   · x-goog-api-key 헤더로 보낸다(URL 쿼리에 키를 싣지 않는다)
   · responseMimeType: application/json + responseSchema 로 JSON 강제
   · 429·5xx(일시 과부하)는 짧은 지수 백오프(1s → 2s)로 1~2회 재시도 →
     그래도 실패하면 GEMINI_FALLBACK_MODEL(기본 gemini-3.5-flash)로 1회 폴백
   ============================================================ */

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const DEFAULT_FALLBACK_MODEL = 'gemini-3.5-flash';

/* 일시 오류로 보고 같은 모델에서 재시도하는 HTTP 상태 */
export const RETRYABLE_STATUS = [429, 500, 502, 503, 504];
/* 재시도 없이 곧바로 폴백 모델로 넘기는 HTTP 상태 (모델 제공 중단·이름 오류) */
export const FALLBACK_STATUS = [404];
/* 1차 모델의 재시도 대기(ms) — 지수 백오프: 1s → 2s */
export const RETRY_DELAYS_MS = [1000, 2000];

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

/* 테스트에서 대기 시간을 줄이기 위한 선택 변수(기본 1000ms → 대기 1s, 2s) */
function retryBaseMs(env) {
  var n = Number(env && env.GEMINI_RETRY_BASE_MS);
  return (env && env.GEMINI_RETRY_BASE_MS != null && env.GEMINI_RETRY_BASE_MS !== '' && isFinite(n) && n >= 0) ? n : 1000;
}

function sleep(ms) {
  if (!(ms > 0)) return Promise.resolve();
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

/* generateContent 1회 요청 → { ok, status, text, network } */
async function requestGemini(key, model, body) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  var res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    });
  } catch (e) {
    return { ok: false, network: true, status: 0, text: '' };
  }
  var text = '';
  try { text = await res.text(); } catch (e) { text = ''; }
  return { ok: !!res.ok, network: false, status: res.status, text: text };
}

/* HTTP 응답 → 호출 결과 객체 */
function interpretResponse(r, model) {
  if (r.ok) {
    var j;
    try { j = JSON.parse(r.text); } catch (e) { return { ok: false, code: 'GEMINI_BAD_RESPONSE', status: r.status }; }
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
 * callGemini(env, { system, user, schema, maxOutputTokens, temperature })
 * → 성공: { ok:true, raw, model, fallback, attempts, finishReason, usage }
 * → 실패: { ok:false, code, status?, detail?, model?, attempts }
 *
 * 1) 1차 모델(GEMINI_MODEL, 기본 gemini-3.5-flash-lite)로 최대 3회(초기 1 + 재시도 2, 대기 1s → 2s)
 *    - 재시도 대상: 네트워크 오류 · 429 · 500 · 502 · 503 · 504
 *    - 404(모델 제공 중단)는 재시도 없이 폴백으로 넘어간다
 *    - 400·401·403 등 나머지는 그대로 실패
 * 2) 1차가 일시 오류로 끝나면 폴백 모델(GEMINI_FALLBACK_MODEL, 기본 gemini-3.5-flash)로 1회 호출
 */
export async function callGemini(env, opts) {
  var key = geminiKey(env);
  if (!key) return { ok: false, code: 'NO_KEY', attempts: 0 };
  var primary = geminiModel(env);
  var fallback = geminiFallbackModel(env);
  var models = [primary];
  if (fallback && fallback !== primary) models.push(fallback);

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

  for (var mi = 0; mi < models.length; mi++) {
    var model = models[mi];
    var isFallback = mi > 0;
    var tries = isFallback ? 1 : RETRY_DELAYS_MS.length + 1;
    for (var t = 0; t < tries; t++) {
      attempts++;
      var r = await requestGemini(key, model, body);
      var out = interpretResponse(r, model);
      if (out.ok) {
        out.fallback = isFallback;
        out.attempts = attempts;
        return out;
      }
      last = out;
      var retryable = r.network || RETRYABLE_STATUS.indexOf(r.status) >= 0;
      if (!isFallback && retryable && t < tries - 1) {
        var waitMs = base * Math.pow(2, t);
        console.log(JSON.stringify({
          event: 'gemini_retry', model: model, status: r.status || null,
          network: !!r.network, attempt: t + 1, waitMs: waitMs
        }));
        await sleep(waitMs);
        continue;
      }
      if (retryable || (!isFallback && FALLBACK_STATUS.indexOf(r.status) >= 0)) {
        /* 이 모델은 접고(폴백이 있으면) 다음 모델로 */
        if (!isFallback && models.length > 1) {
          console.log(JSON.stringify({
            event: 'gemini_fallback', from: model, to: models[1], status: r.status || null, network: !!r.network
          }));
        }
        break;
      }
      /* 재시도·폴백 대상이 아닌 오류(400·401·403 등)는 즉시 반환 */
      last.attempts = attempts;
      return last;
    }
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
