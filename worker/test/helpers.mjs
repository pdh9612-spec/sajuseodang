/* 테스트 공용 도구 — Fake KV · 요청 본문 · Gemini/PortOne 모의 응답 */

export class FakeKV {
  constructor(initial = {}) {
    this.map = new Map(Object.entries(initial));
    this.log = [];
  }
  async get(key, type) {
    const v = this.map.get(key);
    if (v === undefined) return null;
    if (type === 'json') {
      try { return JSON.parse(v); } catch (e) { return null; }
    }
    return v;
  }
  async put(key, value, opts) {
    this.log.push({ type: 'put', key, opts });
    this.map.set(key, String(value));
  }
  async delete(key) { this.map.delete(key); }
  has(key) { return this.map.has(key); }
  raw(key) { return this.map.get(key); }
  keys() { return Array.from(this.map.keys()); }
}

export function makeEnv(overrides = {}) {
  const env = {
    ENVIRONMENT: 'development',
    GEMINI_API_KEY: 'test-gemini-key',
    SAJU_KV: new FakeKV(),
    /* 재시도 대기 0ms — 테스트를 빠르게 (실제 기본값은 1000ms → 1s → 2s) */
    GEMINI_RETRY_BASE_MS: '0'
  };
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) delete env[k];
    else env[k] = v;
  }
  if (overrides.SAJU_KV === null) delete env.SAJU_KV;
  return env;
}

export function makeSaju() {
  return {
    chart: {
      pillars: [
        { pos: '년주', stem: '丙', branch: '子' },
        { pos: '월주', stem: '庚', branch: '寅' },
        { pos: '일주', stem: '庚', branch: '子' },
        { pos: '시주', stem: '甲', branch: '申' }
      ],
      ilju: { key: '庚子', ko: '경자' },
      sipseong: { bi: 1, sik: 3, jae: 1, gwan: 1, inp: 2 },
      ohaeng: { mok: 20, hwa: 15, to: 20, geum: 25, su: 20 },
      singang: { level: '중화', score: 50 },
      gyeok: '정관격',
      yongsin: '목', gisin: '금', huisin: '수',
      months: [{ y: 2027, m: 1, pillar: '辛丑', sipseong: '정인', score: 52 }]
    },
    compat: null
  };
}

export function interpretBody(over = {}) {
  return {
    paymentId: 'test_wealth_single_6',
    menu: 'wealth',
    scope: 'single',
    chapter: 6,
    saju: makeSaju(),
    question: '돈이 들어오는 달이 언제인가요',
    name: '테스터',
    situ: {},
    ...over
  };
}

export function requestPost(body, opts = {}) {
  const origin = opts.origin === undefined ? 'http://localhost:8788' : opts.origin;
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (origin !== null) headers.Origin = origin;
  return new Request('https://worker.test/api/interpret', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

export function validChapterBody(title) {
  const t = title || '이 장';
  const p = `이 장은 ${t}의 흐름을 사주 원국에서 읽어 낸 내용입니다. 일지와 월지가 만나는 자리에서 기운이 어떻게 오가는지 살피고, 지금 손님이 서 있는 자리를 차분히 짚었습니다.`;
  return `<p>${p} ${p}</p><p>${p}</p><p>오늘은 작은 것부터 하나 골라 정리해 보십시오.</p>`;
}

export function makeInterpretOutput(userText, opts = {}) {
  const re = /-\s(\d{2})장\s「([^」]+)」/g;
  const chapters = [];
  let m;
  while ((m = re.exec(userText))) {
    const num = Number(m[1]);
    const title = m[2];
    let body = validChapterBody(title);
    if (opts.badBody) body = opts.badBody(num, title, body);
    chapters.push({
      num,
      title,
      body,
      highlight: `${title} — 이 장의 핵심 한 줄`,
      action: `오늘 ${title}에서 하나만 정리하십시오`,
      evidence: '일지와 월지의 관계, 십성 분포로 읽음'
    });
  }
  const out = { chapters };
  if (opts.dropChapter) out.chapters = out.chapters.filter((c) => c.num !== opts.dropChapter);
  return out;
}

export function parseDailyRows(userText) {
  const a = userText.indexOf('[{"zodiac"');
  if (a < 0) throw new Error('daily rows not found');
  let depth = 0, inStr = false, esc = false;
  for (let i = a; i < userText.length; i++) {
    const ch = userText[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') {
      depth--;
      if (depth === 0) return JSON.parse(userText.slice(a, i + 1));
    }
  }
  throw new Error('daily rows not closed');
}

export function makeDailyOutput(userText, opts = {}) {
  const rows = parseDailyRows(userText);
  let lines = rows.map((r) => ({
    zodiac: r.zodiac,
    year: r.year,
    line: (opts.badLine && opts.badLine(r) ? opts.badLine(r) : '오늘은 ' + r.sip + '의 기운이 고개를 드는 날입니다. ' + r.year + '년생은 오늘 지지와 ' + r.relKo + '의 자리에 놓여 한 박자 여유를 두고 움직이십시오.')
  }));
  if (opts.dropIndex !== undefined) lines = lines.filter((_, i) => i !== opts.dropIndex);
  return { lines };
}

export function geminiJson(payload, finishReason = 'STOP') {
  return new Response(JSON.stringify({
    candidates: [{
      content: { parts: [{ text: typeof payload === 'string' ? payload : JSON.stringify(payload) }] },
      finishReason
    }],
    usageMetadata: { totalTokenCount: 123 }
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

export function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}

/* globalThis.fetch 를 모의 라우터로 바꾼다. handlers:{ gemini(rec,calls), openai(rec,calls), portone(rec,calls) } */
export function installFetch(handlers = {}) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    let body = null;
    if (init && init.body) {
      try { body = JSON.parse(init.body); } catch (e) { body = init.body; }
    }
    const rec = { url, method: (init && init.method) || 'GET', headers: init.headers || {}, body, signal: init && init.signal };
    calls.push(rec);
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      if (!handlers.gemini) throw new Error('unexpected gemini call: ' + url);
      return handlers.gemini(rec, calls);
    }
    if (url.startsWith('https://api.openai.com/')) {
      if (!handlers.openai) throw new Error('unexpected openai call: ' + url);
      return handlers.openai(rec, calls);
    }
    if (url.startsWith('https://api.portone.io/')) {
      if (!handlers.portone) throw new Error('unexpected portone call: ' + url);
      return handlers.portone(rec, calls);
    }
    throw new Error('unexpected fetch: ' + url);
  };
  return {
    calls,
    geminiCalls() { return calls.filter((c) => c.url.includes('generativelanguage.googleapis.com')); },
    openaiCalls() { return calls.filter((c) => c.url.includes('api.openai.com')); },
    portoneCalls() { return calls.filter((c) => c.url.includes('api.portone.io')); },
    restore() { globalThis.fetch = original; }
  };
}

/* OpenAI Chat Completions 모의 200 응답 */
export function openaiJson(contentObj, finishReason = 'stop') {
  return new Response(JSON.stringify({
    id: 'chatcmpl-test',
    object: 'chat.completion',
    choices: [{
      index: 0,
      message: { role: 'assistant', content: typeof contentObj === 'string' ? contentObj : JSON.stringify(contentObj) },
      finish_reason: finishReason
    }],
    usage: { prompt_tokens: 100, completion_tokens: 200, total_tokens: 300 }
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
