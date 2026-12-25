#!/usr/bin/env node
/* 사주서당 — 무료 SEO 페이지 생성기 (v55 · 2026-12-26)
 *
 * 만드는 파일
 *   · today/index.html — 「오늘의 띠별 운세」 정적 스냅숏(검색 로봇·JS 없는 환경용).
 *     화면에서는 zodiac-daily.js가 오늘 날짜를 다시 계산해 날짜가 바뀌면 그 자리에서 고친다.
 *   · sitemap.xml      — 무료 페이지 3개(/today/ · /2027/ · /manse/)만 싣는다.
 *                          (index.html 앱 화면은 noindex 유지 — 대표 결정 사항)
 *
 * 2027/index.html · manse/index.html 은 정적 파일이라 이 스크립트가 건드리지 않는다.
 * 문장·계산은 zodiac-daily.js 한 곳(브라우저 폴백과 같은 코드)을 그대로 쓴다.
 *
 * 로컬 실행:  node tools/build-seo.mjs [YYYY-MM-DD]
 * 일일 워크플로에 끼워 넣으면 main·gh-pages에 자동 커밋이 생기므로 사전 승인이 필요하다.
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const zd = require(resolve(ROOT, 'zodiac-daily.js'));

const ORIGIN = 'https://sajuseodang.kr';
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

/* 사업자 정보 — app.js CONFIG.BIZ 와 같은 값(푸터용). 바뀌면 여기와 app.js를 함께 고친다. */
const BIZ = {
  name: '유엑트', ceo: '박동화', reg: '731-05-03601', mailorder: '2026-서울마포-3222',
  addr: '서울특별시 마포구 마포대로 73, 1714호(도화동, 에스케이허브그린)',
  tel: '02-716-7778', email: 'pdh9612@gmail.com', host: 'GitHub, Inc.'
};

/* 무료 풀이로 가는 주제 링크 — 앱 해시 라우트(#/) 딥링크 */
const TOPICS = [
  { key: 'wealth', name: '재물운', teacher: '산군 선생', line: '돈이 새는 자리와 버는 재주' },
  { key: 'love', name: '연애운', teacher: '도화 낭자', line: '인연이 오는 때와 마음의 결' },
  { key: 'relation', name: '인간관계·구설운', teacher: '월하 각시', line: '사람 사이의 거리와 말' },
  { key: 'match', name: '궁합', teacher: '애기 동자', line: '두 사람이 부딪히는 자리' },
  { key: 'newyear', name: '신년운세', teacher: '청운 도령', line: '2027 정미년 열두 달의 흐름' }
];

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}

function kstParts() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
}

function footHtml() {
  return '<footer class="seo-foot">' +
    '<p class="foot-brand">사주서당</p>' +
    '<p class="foot-info">' + esc(BIZ.name) + ' · 대표 ' + esc(BIZ.ceo) + ' · 사업자등록번호 ' + esc(BIZ.reg) +
    ' · 통신판매업 ' + esc(BIZ.mailorder) + '</p>' +
    '<p class="foot-info">' + esc(BIZ.addr) + '</p>' +
    '<p class="foot-info">고객센터 ' + esc(BIZ.tel) + ' · 문의 ' + esc(BIZ.email) + ' · 호스팅 ' + esc(BIZ.host) + '</p>' +
    '<nav class="foot-links" aria-label="약관 및 정책">' +
    '<a href="../terms.html">이용약관</a><a href="../privacy.html">개인정보처리방침</a><a href="../refund.html">환불정책</a>' +
    '<a href="../#/wealth">상품 안내</a></nav>' +
    '<p class="foot-copy">오락 목적의 콘텐츠 · © 2026 사주서당 · sajuseodang.kr</p>' +
    '<p class="foot-refund">결제·열람 전에는 전액 환불, 열어 본 뒤에는 청약철회가 제한됩니다</p>' +
    '</footer>';
}

function topicLinksHtml() {
  return '<section class="seo-topics" aria-label="주제별 무료 풀이">' +
    '<h2>주제 골라 무료 풀이 보기</h2><ul>' +
    TOPICS.map(function (t) {
      return '<li><a href="../#/' + t.key + '"><b>' + esc(t.name) + ' · ' + esc(t.teacher) + '</b>' +
        '<span>' + esc(t.line) + ' — 첫 네 장 무료</span></a></li>';
    }).join('') +
    '</ul></section>';
}

function headHtml(o) {
  return '<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8" />\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />\n' +
    '<meta name="theme-color" content="#0C0A0E" />\n<meta name="color-scheme" content="dark" />\n' +
    '<meta name="robots" content="index, follow" />\n' +
    '<title>' + esc(o.title) + '</title>\n' +
    '<meta name="description" content="' + esc(o.desc) + '" />\n' +
    '<link rel="canonical" href="' + o.canonical + '" />\n' +
    '<meta property="og:type" content="website" />\n<meta property="og:site_name" content="사주서당" />\n' +
    '<meta property="og:title" content="' + esc(o.title) + '" />\n' +
    '<meta property="og:description" content="' + esc(o.desc) + '" />\n' +
    '<meta property="og:url" content="' + o.canonical + '" />\n' +
    (o.image ? '<meta property="og:image" content="' + o.image + '" />\n' : '') +
    '<meta name="twitter:card" content="summary" />\n' +
    '<link rel="icon" type="image/svg+xml" href="../favicon.svg" />\n' +
    '<link rel="icon" type="image/png" sizes="32x32" href="../favicon-32.png" />\n' +
    '<link rel="apple-touch-icon" sizes="180x180" href="../apple-touch-icon.png" />\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com" />\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&family=Gowun+Batang:wght@400;700&family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap" rel="stylesheet" />\n' +
    '<link rel="stylesheet" href="../styles.css?v=56" />\n<link rel="stylesheet" href="../seo.css?v=1" />\n' +
    '</head>\n<body class="seo-body">\n';
}

function barHtml(backLabel) {
  return '<header class="seo-bar"><a class="seo-brand" href="../" aria-label="사주서당 홈">' +
    '<span class="seo-seal">四柱<br>書堂</span><b>사주서당</b></a>' +
    '<a class="seo-back" href="../">' + esc(backLabel) + '</a></header>';
}

/* ---- 오늘의 띠별 운세 본문(정적 스냅숏). 페이지 안 스크립트와 같은 모양을 만든다 ---- */
function zodiacSectionsHtml(P) {
  return P.zodiac.map(function (z) {
    return '<section class="seo-zcard" id="z-' + z.key + '">' +
      '<div class="z-head"><h2>' + esc(z.ko) + '띠<span>' + esc(z.han) + '</span></h2><p>출생연도별 오늘의 한 줄</p></div>' +
      '<ul class="z-years">' + z.years.map(function (e) {
        return '<li class="z-year"><div class="z-year-top"><b>' + e.year + '년생</b>' +
          '<span class="z-year-tag">' + esc(e.ganji) + ' · ' + esc(e.sip) + ' · ' + esc(e.relKo) + '</span></div>' +
          '<p class="z-line">' + esc(e.line) + '</p></li>';
      }).join('') + '</ul></section>';
  }).join('');
}
function zodNavHtml(P) {
  return P.zodiac.map(function (z, i) {
    return '<a href="#z-' + z.key + '">' + esc(z.ko) + '띠</a>';
  }).join('');
}
function dateLine(P, parts) {
  const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d));
  return P.dateKo + ' ' + DOW[dt.getUTCDay()] + '요일';
}

function buildToday(parts) {
  const P = zd.build(parts);
  const url = ORIGIN + '/today/';
  const title = '오늘의 띠별 운세 무료 보기 · 출생연도별 운세 - 사주서당';
  const desc = '매일 새로 전하는 열두 띠의 운세를 무료로 확인하세요. 출생연도별 오늘의 한 줄과 하루를 보내는 작은 조언을 회원가입 없이 읽어 보실 수 있습니다.';

  const html = headHtml({ title, desc, canonical: url, image: ORIGIN + '/assets/motif-love.webp' }) +
    '<div class="seo-page" id="seo-today" data-date="' + P.date + '">\n' +
    barHtml('서당 들어가기 →') + '\n<div class="seo-wrap">\n<main class="seo-main">\n' +
    '<p class="seo-kicker">무료 운세 · 매일 갱신</p>\n' +
    '<h1 class="seo-h1">오늘의 띠별 운세</h1>\n' +
    '<p class="seo-lead">열두 띠, 태어난 해마다 전하는 오늘의 한 줄입니다. 매일 새롭게 바뀌는 무료 운세로 하루를 시작해 보세요.</p>\n' +
    '<p class="seo-date"><time id="seo-date" datetime="' + P.date + '">' + esc(dateLine(P, parts)) + '</time></p>\n' +
    '<div class="z-iljin" id="seo-iljin"><span class="z-iljin-k">오늘의 일진</span>' +
    '<b class="z-iljin-han">' + esc(P.iljin.han) + '</b>' +
    '<span class="z-iljin-ko">' + esc(P.iljin.ko) + '일 · ' + esc(P.iljin.dayNote) + '</span></div>\n' +
    '<nav class="seo-znav" id="seo-znav" aria-label="띠 바로 가기">' + zodNavHtml(P) + '</nav>\n' +
    '<div id="seo-zodiac">' + zodiacSectionsHtml(P) + '</div>\n' +
    '<p class="seo-note" id="seo-stale" hidden></p>\n' +
    '<section class="seo-cta"><p>오늘의 한 줄 너머, 내 사주에 관한 이야기도 무료로 들어보세요.</p>' +
    '<a class="cta cta-main" href="../#/">내 사주 무료 풀이 보기</a></section>\n' +
    topicLinksHtml() + '\n' +
    '<p class="seo-note">띠별 한 줄은 태어난 해의 띠와 연간(연도 천간), 그날의 일진으로 지은 짧은 참고입니다. 같은 띠라도 태어난 해와 생일·시에 따라 사주 원국의 풀이는 달라집니다. 날짜가 바뀌면 문장도 새로 바뀝니다.</p>\n' +
    '</main>\n' + footHtml() + '\n</div>\n</div>\n' +
    '<script src="../zodiac-daily.js?v=52"></script>\n' + inlineTodayScript() +
    '</body>\n</html>\n';

  const out = resolve(ROOT, 'today', 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, 'utf8');
  return out;
}

/* 날짜가 바뀐 뒤 정적 스냅숏을 열면 브라우저가 오늘 날짜로 다시 계산한다(앱의 폴백과 같은 방식). */
function inlineTodayScript() {
  return `<script>
(function () {
  var root = document.getElementById('seo-today');
  if (!root || !window.HYZodiacDaily) return;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  var now = new Date(Date.now() + 9 * 3600 * 1000);
  var y = now.getUTCFullYear(), m = now.getUTCMonth() + 1, d = now.getUTCDate();
  var key = y + '-' + pad2(m) + '-' + pad2(d);
  if (key === root.getAttribute('data-date')) return;
  var P = window.HYZodiacDaily.build({ y: y, m: m, d: d });
  var dt = new Date(Date.UTC(y, m - 1, d));
  var dow = ['일', '월', '화', '수', '목', '금', '토'][dt.getUTCDay()];
  var t = document.getElementById('seo-date');
  if (t) { t.textContent = P.dateKo + ' ' + dow + '요일'; t.setAttribute('datetime', P.date); }
  var ij = document.getElementById('seo-iljin');
  if (ij) ij.innerHTML = '<span class="z-iljin-k">오늘의 일진</span><b class="z-iljin-han">' + esc(P.iljin.han) + '</b>' +
    '<span class="z-iljin-ko">' + esc(P.iljin.ko) + '일 · ' + esc(P.iljin.dayNote) + '</span>';
  var zhost = document.getElementById('seo-zodiac');
  if (zhost) zhost.innerHTML = P.zodiac.map(function (z) {
    return '<section class="seo-zcard" id="z-' + z.key + '">' +
      '<div class="z-head"><h2>' + esc(z.ko) + '띠<span>' + esc(z.han) + '</span></h2><p>출생연도별 오늘의 한 줄</p></div>' +
      '<ul class="z-years">' + z.years.map(function (e) {
        return '<li class="z-year"><div class="z-year-top"><b>' + e.year + '년생</b>' +
          '<span class="z-year-tag">' + esc(e.ganji) + ' · ' + esc(e.sip) + ' · ' + esc(e.relKo) + '</span></div>' +
          '<p class="z-line">' + esc(e.line) + '</p></li>';
      }).join('') + '</ul></section>';
  }).join('');
  root.setAttribute('data-date', P.date);
})();
</script>
`;
}

function buildSitemap(parts) {
  const lm = parts.y + '-' + String(parts.m).padStart(2, '0') + '-' + String(parts.d).padStart(2, '0');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    '  <url><loc>' + ORIGIN + '/today/</loc><lastmod>' + lm + '</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>\n' +
    '  <url><loc>' + ORIGIN + '/2027/</loc><lastmod>' + lm + '</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n' +
    '  <url><loc>' + ORIGIN + '/manse/</loc><lastmod>' + lm + '</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>\n' +
    '</urlset>\n';
  const out = resolve(ROOT, 'sitemap.xml');
  writeFileSync(out, xml, 'utf8');
  return out;
}

let parts;
const arg = process.argv[2];
if (arg && /^\d{4}-\d{2}-\d{2}$/.test(arg)) {
  const [y, m, d] = arg.split('-').map(Number);
  parts = { y, m, d };
} else {
  parts = kstParts();
}

const f1 = buildToday(parts);
const f2 = buildSitemap(parts);
console.log('wrote', f1.replace(ROOT + '/', ''));
console.log('wrote', f2.replace(ROOT + '/', ''));
