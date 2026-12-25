/* ============================================================
   사주서당 실시간 API Worker — 공통 유틸
   · Origin 허용 목록(운영 / 프리뷰 / 로컬 분리)
   · JSON 응답 · 안전 비교 · 텍스트 정리 · HTML 새니타이즈
   · KST 날짜 계산
   ============================================================ */

export const MAX_BODY_BYTES = 64 * 1024;

/* 운영 — 항상 허용 */
export const PROD_ORIGINS = [
  'https://sajuseodang.kr',
  'https://www.sajuseodang.kr'
];

/* 로컬 — ENVIRONMENT 가 production 이 아닐 때만 허용 */
export const LOCAL_ORIGINS = [
  'http://localhost:8787', 'http://127.0.0.1:8787',
  'http://localhost:8788', 'http://127.0.0.1:8788',
  'http://localhost:8000', 'http://127.0.0.1:8000'
];

/* 브랜치 프리뷰(GitHub Pages 프로젝트 주소) — production 이 아닐 때만 허용 */
export const DEFAULT_PREVIEW_ORIGINS = [
  'https://pdh9612-spec.github.io'
];

export function csv(v) {
  return String(v == null ? '' : v).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

export function currentEnv(env) {
  return String((env && env.ENVIRONMENT) || 'development').trim().toLowerCase();
}

export function isProduction(env) {
  return currentEnv(env) === 'production';
}

/* 운영 / 프리뷰 / 로컬 허용 목록을 분리해 합친다.
   - 운영(production): 운영 도메인만.
   - 그 외(development/staging): 운영 + 로컬 + 프리뷰(기본 github.io + PREVIEW_ORIGINS 환경변수). */
export function allowedOrigins(env) {
  var list = PROD_ORIGINS.slice();
  if (!isProduction(env)) {
    list = list.concat(LOCAL_ORIGINS, DEFAULT_PREVIEW_ORIGINS, csv(env && env.PREVIEW_ORIGINS));
  }
  return Array.from(new Set(list));
}

export function isOriginAllowed(origin, env) {
  return !!origin && allowedOrigins(env).indexOf(origin) >= 0;
}

export function corsHeaders(origin, env) {
  var h = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-test-token',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
  if (isOriginAllowed(origin, env)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

export function json(body, status, headers) {
  status = status || 200;
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }, headers || {})
  });
}

export function err(status, code, message, headers) {
  return json({ ok: false, code: code, message: message }, status, headers);
}

/* 길이가 같은 두 문자열을 타이밍 차이 없이 비교한다. 빈 값은 항상 false */
export function safeEqual(a, b) {
  a = String(a == null ? '' : a);
  b = String(b == null ? '' : b);
  if (!a || !b || a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* 평문 필드 정리 — 태그·제어문자 제거, 공백 하나로, 길이 제한 */
export function cleanPlain(v, max) {
  max = max || 100;
  return String(v == null ? '' : v)
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/* 손님 입력 텍스트 정리(질문·이름·상황) */
export function cleanText(v, max) {
  max = max || 120;
  return String(v == null ? '' : v)
    .replace(/[\u200B-\u200D\uFEFF\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/* 전화번호·주민번호·이메일·긴 숫자열이 보이면 AI로 넘기지 않는다 */
export var PRIVACY_RE = /(01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}|\b\d{6}[-.\s]?[1-4]\d{6}\b|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\d{10,})/;

export function safeQuestion(raw) {
  var q = cleanText(raw, 120);
  if (PRIVACY_RE.test(q)) return '';
  return q;
}

/* 결과지 본문 HTML — ai.js 와 같은 허용 태그만 남긴다 (p, b, strong, em, ul, li, br, h4, i) */
export var ALLOWED_TAGS = ['p', 'b', 'strong', 'em', 'ul', 'li', 'br', 'h4', 'i'];

export function sanitizeHtml(html, maxLen) {
  maxLen = maxLen || 3200;
  var s = String(html == null ? '' : html);
  if (!/<\s*\/?\s*(p|b|strong|em|ul|li|br|h4|i)\b/i.test(s)) {
    /* 태그 없는 평문이면 문단으로 감싼다 */
    s = s.split(/\n{2,}/).map(function (t) {
      return '<p>' + t.trim()
        .replace(/&(?!(amp|lt|gt|quot|#39);)/g, '&amp;')
        .replace(/[<>]/g, function (c) { return c === '<' ? '&lt;' : '&gt;'; })
        .replace(/\n/g, '<br>') + '</p>';
    }).join('');
  } else {
    s = s.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    s = s.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)[^>]*>/g, function (m, close, tag) {
      var t = String(tag).toLowerCase();
      if (ALLOWED_TAGS.indexOf(t) < 0) return '';
      return '<' + (close || '') + t + '>';
    });
    s = s.replace(/&(?!(amp|lt|gt|quot|#39);)/g, '&amp;');
    s = s.replace(/<(?!\/?(p|b|strong|em|ul|li|br|h4|i)>)/gi, '&lt;');
  }
  if (s.length > maxLen) {
    s = s.slice(0, maxLen);
    var lt = s.lastIndexOf('<'), gt = s.lastIndexOf('>');
    if (lt > gt) s = s.slice(0, lt);
  }
  return s;
}

export function stripTags(html) {
  return String(html == null ? '' : html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/* ms(UTC epoch) → 한국 날짜 { date:'YYYY-MM-DD', dateKo:'YYYY년 M월 D일', y, m, d } */
export function kstDateParts(ms) {
  var d = new Date((ms == null ? Date.now() : ms) + 9 * 3600 * 1000);
  var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  return { date: y + '-' + pad2(m) + '-' + pad2(day), dateKo: y + '년 ' + m + '월 ' + day + '일', y: y, m: m, d: day };
}

export function pad2(n) { return (n < 10 ? '0' : '') + n; }

export function isValidDateKey(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  var p = String(s).split('-').map(Number);
  var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return dt.getUTCFullYear() === p[0] && dt.getUTCMonth() === p[1] - 1 && dt.getUTCDate() === p[2];
}

export function shiftDateKey(dateStr, days) {
  var p = String(dateStr).split('-').map(Number);
  var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + days));
  return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
}
