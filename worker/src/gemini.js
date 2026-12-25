/* ============================================================
   사주서당 실시간 API Worker — Gemini API 호출
   · 키는 Worker 시크릿 GEMINI_API_KEY (프론트·로그·에러 메시지에 절대 노출 금지)
   · x-goog-api-key 헤더로 보낸다(URL 쿼리에 키를 싣지 않는다)
   · responseMimeType: application/json + responseSchema 로 JSON 강제
   ============================================================ */

export const DEFAULT_MODEL = 'gemini-2.5-flash';

export function geminiModel(env) {
  var m = String((env && env.GEMINI_MODEL) || '').trim();
  return m || DEFAULT_MODEL;
}

export function geminiKey(env) {
  return String((env && env.GEMINI_API_KEY) || '').trim();
}

/**
 * callGemini(env, { system, user, schema, maxOutputTokens, temperature })
 * → { ok:true, raw, model, finishReason, usage } | { ok:false, code, status? }
 */
export async function callGemini(env, opts) {
  var key = geminiKey(env);
  if (!key) return { ok: false, code: 'NO_KEY' };
  var model = geminiModel(env);
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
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
  var res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body)
    });
  } catch (e) {
    return { ok: false, code: 'GEMINI_NETWORK' };
  }
  var text = '';
  try { text = await res.text(); } catch (e) { text = ''; }
  if (!res.ok) {
    /* 업스트림 원문은 로그로만 확인하고 클라이언트에는 코드만 준다 */
    return {
      ok: false,
      code: res.status === 429 ? 'GEMINI_RATE_LIMITED' : 'GEMINI_UPSTREAM',
      status: res.status,
      detail: text.slice(0, 400)
    };
  }
  var j;
  try { j = JSON.parse(text); } catch (e) { return { ok: false, code: 'GEMINI_BAD_RESPONSE' }; }
  var cand = j && Array.isArray(j.candidates) ? j.candidates[0] : null;
  var finishReason = cand && cand.finishReason ? String(cand.finishReason) : null;
  var raw = '';
  if (cand && cand.content && Array.isArray(cand.content.parts)) {
    raw = cand.content.parts.map(function (p) { return (p && typeof p.text === 'string') ? p.text : ''; }).join('');
  }
  if (!raw) return { ok: false, code: 'GEMINI_EMPTY', finishReason: finishReason };
  return { ok: true, raw: raw, model: model, finishReason: finishReason, usage: j.usageMetadata || null };
}

/* 모델이 코드펜스나 앞뒤 설명을 붙여도 JSON 객체만 뽑아낸다 */
export function parseJsonLoose(raw) {
  var s = String(raw == null ? '' : raw).trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) { return null; }
}
