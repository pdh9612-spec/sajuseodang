/* ============================================================
   사주서당 실시간 API Worker — OpenAI Chat Completions 크로스 벤더 폴백
   ------------------------------------------------------------
   · 1차 Gemini 가 429·5xx·네트워크 오류·404 로 실패하면
     OPENAI_API_KEY 가 설정돼 있을 때 gpt-4o-mini 로 폴백한다.
   · 키는 Worker 시크릿 OPENAI_API_KEY — 로그·에러 메시지·응답에 절대 노출 금지.
     Authorization: Bearer 헤더로만 보내고 URL·로그에 싣지 않는다.
   · response_format: { type: 'json_object' } 로 JSON 객체를 강제하고,
     Gemini 와 같은 system/user 프롬프트·JSON 스키마(chapters / lines)를 돌려받는다.
   · 타임아웃은 AbortController — 남은 요청 마감(deadline) 예산 안에서만 기다린다.
   · 오류 분류: 429(한도) · 401/403(인증) · 404(모델 없음) · 5xx/네트워크 · 기타 4xx
   ============================================================ */

export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
export const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
/* 한 번의 폴백 요청 상한(ms) — 남은 마감이 더 짧으면 그 예산 안에서만 기다린다.
   8장 전체 마감(요청 예산)을 지키도록 폴백은 15초 안에 끝낸다(예전 40초는 36초 폴백을 만들었다). */
export const OPENAI_ATTEMPT_TIMEOUT_MS = 15000;
/* 마감이 이보다 적게 남으면 OpenAI 폴백을 시도하지 않는다 */
export const OPENAI_MIN_ATTEMPT_MS = 2000;

export function openaiModel(env) {
  var m = String((env && env.OPENAI_FALLBACK_MODEL) || '').trim();
  return m || DEFAULT_OPENAI_MODEL;
}

export function openaiKey(env) {
  return String((env && env.OPENAI_API_KEY) || '').trim();
}

/* 테스트에서 타임아웃을 짧게 만들기 위한 선택 변수(기본 40000ms) */
function openaiTimeoutMs(env) {
  var raw = env && env.OPENAI_TIMEOUT_MS;
  var n = Number(raw);
  return (raw != null && raw !== '' && isFinite(n) && n > 0) ? n : OPENAI_ATTEMPT_TIMEOUT_MS;
}

/* HTTP 상태 → 오류 코드 */
export function classifyOpenAIStatus(status) {
  if (status === 429) return 'OPENAI_RATE_LIMITED';
  if (status === 401 || status === 403) return 'OPENAI_AUTH';
  if (status === 404) return 'OPENAI_MODEL_NOT_FOUND';
  if (status >= 500) return 'OPENAI_UPSTREAM';
  if (status >= 400) return 'OPENAI_BAD_REQUEST';
  return 'OPENAI_UPSTREAM';
}

/* Chat Completions 응답 본문 → { raw, finishReason, usage } (없으면 raw='') */
function extractContent(j) {
  var choice = j && Array.isArray(j.choices) ? j.choices[0] : null;
  var msg = choice && choice.message ? choice.message : null;
  var raw = '';
  if (msg) {
    if (typeof msg.content === 'string') raw = msg.content;
    else if (Array.isArray(msg.content)) {
      raw = msg.content.map(function (p) { return (p && typeof p.text === 'string') ? p.text : ''; }).join('');
    }
  }
  return {
    raw: raw,
    finishReason: choice && choice.finish_reason ? String(choice.finish_reason) : null,
    usage: j && j.usage ? j.usage : null
  };
}

/**
 * callOpenAI(env, { system, user, maxOutputTokens, temperature, deadline? })
 * → 성공: { ok:true, raw, model, provider:'openai', finishReason, usage, attempts:1 }
 * → 실패: { ok:false, code, status?, detail?, timedOut?, model, attempts }
 *
 * 1회만 시도한다(재시도는 호출부의 Gemini 체인이 담당). 타임아웃·네트워크 오류·
 * 429·5xx·401/403·404·400 모두 분류해 돌려주고, 최종 응답 코드 변환은 gemini.js 가 한다.
 */
export async function callOpenAI(env, opts) {
  var key = openaiKey(env);
  if (!key) return { ok: false, code: 'NO_KEY', attempts: 0 };
  var model = openaiModel(env);
  var now = Date.now();
  var deadline = (opts && opts.deadline && isFinite(opts.deadline)) ? opts.deadline : now + OPENAI_ATTEMPT_TIMEOUT_MS;
  var remaining = deadline - Date.now() - 250;   /* 응답을 정리해 돌려줄 여유 250ms */
  if (remaining < OPENAI_MIN_ATTEMPT_MS) {
    return { ok: false, code: 'OPENAI_TIMEOUT', status: 0, timedOut: true, model: model, attempts: 0 };
  }
  var timeoutMs = Math.min(remaining, openaiTimeoutMs(env));

  var body = {
    model: model,
    messages: [
      { role: 'system', content: String((opts && opts.system) || '') },
      { role: 'user', content: String((opts && opts.user) || '') }
    ],
    response_format: { type: 'json_object' },
    temperature: opts && opts.temperature != null ? opts.temperature : 0.85,
    max_tokens: (opts && opts.maxOutputTokens) || 2048
  };

  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = null;
  if (ctrl && timeoutMs > 0) {
    timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { /* noop */ } }, timeoutMs);
  }
  var res;
  try {
    res = await fetch(OPENAI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    });
  } catch (e) {
    var aborted = ctrl && ctrl.signal && ctrl.signal.aborted;
    return {
      ok: false,
      code: aborted ? 'OPENAI_TIMEOUT' : 'OPENAI_NETWORK',
      status: 0, network: true, timedOut: !!aborted, model: model, attempts: 1
    };
  } finally {
    if (timer) clearTimeout(timer);
  }

  var text = '';
  try { text = await res.text(); } catch (e) { text = ''; }

  if (!res.ok) {
    /* 업스트림 원문은 detail 로만 남기고 클라이언트에는 코드만 준다 */
    return {
      ok: false,
      code: classifyOpenAIStatus(res.status),
      status: res.status,
      detail: String(text || '').slice(0, 400),
      model: model,
      attempts: 1
    };
  }

  var j;
  try { j = JSON.parse(text); } catch (e) {
    return { ok: false, code: 'OPENAI_BAD_RESPONSE', status: res.status, model: model, attempts: 1 };
  }
  var got = extractContent(j);
  if (!got.raw) {
    return { ok: false, code: 'OPENAI_EMPTY', status: res.status, finishReason: got.finishReason, model: model, attempts: 1 };
  }
  return {
    ok: true, raw: got.raw, model: model, provider: 'openai',
    finishReason: got.finishReason, usage: got.usage, attempts: 1
  };
}
