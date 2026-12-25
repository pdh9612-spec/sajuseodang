/* ============================================================
   사주서당(四柱書堂) — app.js
   가격 설정은 아래 CONFIG.PRICING 한 곳에서만 바꾼다.
   ============================================================ */
(function () {
  'use strict';

  var E = window.HYEngine, C = window.HYContent, HYPro = window.HYPro;

  /* ---------------------------------------------------------
     0. 설정 — 가격은 여기만 바꾸면 전체(카드·랜딩·페이월·단가)에 반영된다
     --------------------------------------------------------- */
  var CONFIG = {
    PRICING: {
      freeChapters: 4,
      /* v48 — 2단 구조: 한 장 1,990원 · 전체 9,900원(한 장 낸 뒤 남은 7장은 7,910원). '한 장 더 보기' 다회 결제는 없앴다.
         아래 intro는 v28 이하(재회·인연) 호환용으로만 남겨 두고 화면에는 쓰지 않는다 */
      intro: { price: 1990, chapters: 1 },
      /* 한 장 해금 가격 — 낸 만큼 전체 금액에서 전액 차감 */
      snack: { price: 1990 },
      products: {
        /* v48 — 전체 해금 9,900원(6,900 → 9,900). 5종목 모두 12장(무료 4 + 유료 8), 한 장 1,990원 */
        wealth:  { was: 29900, price: 9900, chapters: 12 },
        love:    { was: 29900, price: 9900, chapters: 12 },
        match:   { was: 29900, price: 9900, chapters: 12 },
        newyear: { was: 29900, price: 9900, chapters: 12 },
        relation: { was: 29900, price: 9900, chapters: 12 },
        reunion: { was: 29900, price: 9900, chapters: 12 },
        destiny: { was: 29900, price: 9900, chapters: 10 }
      },
      addQuestions: { count: 3, price: 1990 },
      /* v13 — 사주 맞춤 부적 (결과지 안에서 따로 판다) · v43 단일 9,900원 */
      talisman: { price: 9900 },
      /* v18 — 부적소(단독 도감) · v43 고민별 부적 한 장 단일 9,900원(3장 묶음·등급 구분 없음) */
      bujeok: { one: 9900 }
    },
    /* 오프라인 상담 시중 통상 가격대 — 막대 길이 계산에만 쓴다 */
    ANCHORS: [
      { label: '철학관·점집 대면', range: '5만~10만원대', value: 100000 },
      { label: '사주카페·전화 풀이', range: '3만~5만원대', value: 50000 }
    ],
    /* 실제 집계값만 넣는다. 0이면 화면은 정직하게 0으로 표시한다. */
    LIVE: { reviews: 0, readings: null },
    /* 사업자 정보 — 사업자등록증과 글자 그대로 맞춰 여기만 채우면 푸터·공지·약관 안내에 동시에 반영된다.
       값이 빈 항목은 화면에서 자동으로 빠지고, 전부 비어 있으면 '준비 중' 한 줄만 남는다. */
    BIZ: {
      name: '유엑트',        // 상호 (사업자등록증 그대로)
      ceo: '박동화',         // 대표자
      reg: '731-05-03601',   // 사업자등록번호
      mailorder: '2026-서울마포-3222', // 통신판매업 신고번호 — 2026-12-23 반영
      addr: '서울특별시 마포구 마포대로 73, 1714호(도화동, 에스케이허브그린)', // 사업장 주소 (도로명 + 상세)
      tel: '02-716-7778',    // 고객센터 유선번호 (휴대폰 불가) — 2026-12-22 반영
      email: 'pdh9612@gmail.com', // 고객센터 이메일
      host: 'GitHub, Inc.'   // 호스팅 제공자 (전자상거래법 시행령 제11조의4)
    },
    /* 약관·정책 페이지 — 푸터에서 링크한다 */
    LEGAL: {
      terms: 'terms.html',
      privacy: 'privacy.html',
      refund: 'refund.html'
    }
  };

  var P = CONFIG.PRICING.products;
  /* v49.1 — 12장(질문 최종 직답)은 한 장 먼저 보기(1,990원)에서 빼고 전체 해금으로만 연다 */
  var FULL_ONLY_NO = 12;

  /* ---------------------------------------------------------
     1. 상태
     --------------------------------------------------------- */
  var STATE = {
    view: 'home',
    lpKey: 'wealth',
    menu: 'wealth',
    name: '',
    gender: 'f', genderSet: false,
    y: null, m: null, d: null, birthRaw: '',
    cal: 'solar', leap: false,
    hour: null, hourSet: false, hourAcc: 'exact',   /* v38 — exact 정확히 · approx 대략 · none 몰라요 */
    partner: { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false },
    question: '', questionSet: false,
    questionNote: '', qError: '', nameError: '',
    situ: {}, situSet: false,
    reuse: false, profileOk: false   /* v44 — 저장된 사주 재사용(두 번째 주제부터 확인 1회) */
  };
  var CTX = null;
  var CARD_UNROLLED = false;   /* v29 — 족자 펼침은 첫 진입에만. 해금·재진입 때는 다시 펼치지 않는다 */
  var SEL_NO = 0;              /* v29 — 봉인 두루마리에서 고른 장 번호(단일 선택) */
  var JUST_OPENED = 0;         /* v29 — 방금 펼친 장(두루마리 펼침 모션 한 번) */
  var SEAL_IO = null;          /* v29 — 봉인 바 표시용 IntersectionObserver */
  var BOUNDARY = '';   // v11 — 절입 경계 출생이면 안내 문구를 한 줄 붙인다
  var chatState = { name: '', shown: 0 };

  /* ---------------------------------------------------------
     2. 유틸
     --------------------------------------------------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function dateStr(y, m, d) { return y + '.' + pad2(m) + '.' + pad2(d); }
  function unitPrice(key) {
    var p = P[key]; return Math.round(p.price / p.chapters) * 1;
  }
  function chaptersOf(key) { return P[key].chapters; }
  /* v29 — 해금 상태: 한 장씩 연 번호(c.open.single[])와 전체 열림(c.open.full).
     v48 — 한 장 1,990원 결제는 한 번만. 낸 만큼 전액 차감한다(credit = 1,990 × 연 장 수, 잔액 = 9,900 − 1,990n) */
  function singleNosOf(c) { return (c && c.open && c.open.single) ? c.open.single : []; }
  function snackOf(c) { return C.snackFor(c.menu, !!(c && c.wantsPartner && !c.hasPartner)); }
  function snackNo(c) { return isOpen(c, 'snack') ? snackOf(c).no : 0; }
  function extraNosOf(c) { return (c && c.open && c.open.extra) ? c.open.extra : []; }
  function isChapterOpen(c, no) {
    if (!c || !no) return false;
    if (isOpen(c, 'full')) return true;
    if (c.open && c.open.single) return singleNosOf(c).indexOf(no) >= 0;
    /* v28 이하 호환(재회·인연) — 5종목은 c.open.single만 본다 */
    if (extraNosOf(c).indexOf(no) >= 0) return true;
    if (isOpen(c, 'snack') && snackOf(c).no === no) return true;
    if (isOpen(c, 'intro') && introNo(c) === no) return true;
    return false;
  }
  /* 잠긴 장 번호(오름차순) — 봉인 두루마리 목록 */
  function lockedNos(c) {
    var first = CONFIG.PRICING.freeChapters + 1, arr = [];
    for (var k = first; k <= c.nCh; k++) {
      if (!c.chapters || !c.chapters[k - 1]) continue;
      if (!isChapterOpen(c, k)) arr.push(k);
    }
    return arr;
  }
  function isFullOnlyNo(no) { return +no === FULL_ONLY_NO; }
  function lockedCount(c) { return lockedNos(c).length; }
  function nextLockedNo(c) { var a = lockedNos(c); return a.length ? a[0] : 0; }
  /* v48 — 한 장 결제는 한 번뿐. 한 장이라도 펼쳤으면 그 뒤로는 '남은 장 전부'(차감 잔액)만 연다 */
  function singleUsed(c) { return singleNosOf(c).length > 0; }
  /* 입문(직답)이 여는 장 — v28 이하 호환용 */
  function introNo(c) {
    if (isOpen(c, 'intro') && c.open && c.open.introNo) return c.open.introNo;
    var first = CONFIG.PRICING.freeChapters + 1;
    var ex = extraNosOf(c), sn = isOpen(c, 'snack') ? snackOf(c).no : 0;
    for (var k = first; k <= c.nCh; k++) {
      if (k === sn) continue;
      if (ex.indexOf(k) >= 0) continue;
      if (!c.chapters || !c.chapters[k - 1]) continue;
      return k;
    }
    return first;
  }
  function creditOf(c) {
    if (c && c.open && c.open.single) return singleNosOf(c).length * CONFIG.PRICING.snack.price;
    var s = 0;
    if (c.open.snack) s += CONFIG.PRICING.snack.price;
    if (c.open.intro) s += introPriceOf(c);
    s += extraNosOf(c).length * CONFIG.PRICING.snack.price;
    return s;
  }
  function introPriceOf(c) {
    return Math.max(0, CONFIG.PRICING.intro.price - (c.open.snack ? CONFIG.PRICING.snack.price : 0));
  }
  function fullPriceOf(c) {
    return Math.max(0, P[c.menu].price - creditOf(c));
  }
  function chRange() {
    var f = CONFIG.PRICING.freeChapters;
    return f > 1 ? '01~' + pad2(f) + '장' : '01장';
  }
  function isOpen(c, what) {
    return !!(c && c.open && c.open[what]);
  }
  function today() { var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), dow: d.getDay() }; }
  function dowKo(n) { return ['일', '월', '화', '수', '목', '금', '토'][n]; }
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('is-on'); }, 2000);
  }
  function anim() {
    requestAnimationFrame(function () {
      $$('.gauge-arc').forEach(function (el) {
        var circ = 2 * Math.PI * 42, pct = +el.getAttribute('data-pct') || 0;
        el.style.strokeDashoffset = circ * (1 - pct / 100);
      });
      $$('.oh-bar i').forEach(function (b) { b.style.width = (b.getAttribute('data-w') || 0) + '%'; });
      $$('.anchor-bar i').forEach(function (b) { b.style.width = (b.getAttribute('data-w') || 0) + '%'; });
    });
  }

  /* ---------------------------------------------------------
     3. 저장 (이 기기에만. 이름·일간·요약만 남기고 생년월일은 저장하지 않는다)
     --------------------------------------------------------- */
  var LS = 'hongyeondang.v1';
  function readStore() {
    try { var a = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function writeStore(list) {
    try { localStorage.setItem(LS, JSON.stringify(list.slice(0, 6))); } catch (e) { }
  }
  function saveCurrent(c) {
    var list = readStore();
    var item = {
      id: Date.now(),
      when: new Date().toISOString(),
      name: c.name, menu: c.menu, tone: c.tone.key,
      stem: c.sj.dayStem, mask: c.mask, label: c.sj.igLabel,
      payload: encodeShare(sharePayload(c))
    };
    list = list.filter(function (x) { return !(x.name === item.name && x.menu === item.menu && x.stem === item.stem); });
    list.unshift(item);
    writeStore(list);
  }

  /* ---------------------------------------------------------
     v38 — 로컬 주문(구매 기록). 이 기기에만 저장하고 북마크(위 내 사주)와 분리한다.
     새로고침·뒤로가기 뒤에도 해금 상태를 되찾고, '내 책장'에서 이어서 연다.
     --------------------------------------------------------- */
  var ORD_LS = 'sajuseodang.orders.v1';
  function ordersRead() {
    try { var a = JSON.parse(localStorage.getItem(ORD_LS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function ordersWrite(list) {
    try { localStorage.setItem(ORD_LS, JSON.stringify(list.slice(0, 12))); } catch (e) { }
  }
  function orderSigOf(c) {
    var h = STATE.hourSet ? (STATE.hour === null ? 'x' : STATE.hour) : '';
    var acc = STATE.hourAcc || 'exact';
    var pt = STATE.partner.set ? [STATE.partner.y, STATE.partner.m, STATE.partner.d].join('.') : '';
    return 'o' + String(hash([c.menu, c.name, c.sj.solar.y, c.sj.solar.m, c.sj.solar.d, STATE.cal, STATE.leap ? 'L' : '', h, acc, STATE.gender, pt, String(STATE.question || ''), JSON.stringify(STATE.situ || {})].join('|')));
  }
  function orderSave(c) {
    if (!c || !c.open) return;
    var sig = c.__osig || (c.__osig = orderSigOf(c));
    var rec = {
      id: sig, sig: sig, ts: Date.now(), menu: c.menu, name: c.name,
      open: { full: !!c.open.full, single: (c.open.single || []).slice(), talisman: !!c.open.talisman },
      input: {
        name: STATE.name, gender: STATE.gender, y: STATE.y, m: STATE.m, d: STATE.d, cal: STATE.cal, leap: !!STATE.leap,
        hour: STATE.hour, hourSet: !!STATE.hourSet, hourAcc: STATE.hourAcc || 'exact',
        partner: { y: STATE.partner.y, m: STATE.partner.m, d: STATE.partner.d, set: !!STATE.partner.set, skipped: !!STATE.partner.skipped, hour: STATE.partner.hour, hourSet: !!STATE.partner.hourSet },
        question: STATE.question || '', situ: STATE.situ || {}
      }
    };
    var list = ordersRead().filter(function (x) { return x.sig !== sig; });
    list.unshift(rec);
    ordersWrite(list);
  }
  /* 같은 입력으로 결과지를 다시 세우면 구매 기록의 해금 상태를 그대로 되살린다 */
  function orderApply(c) {
    if (!c) return false;
    c.__osig = orderSigOf(c);
    var rec = null;
    ordersRead().forEach(function (x) { if (x.sig === c.__osig) rec = x; });
    if (!rec || !rec.open) return false;
    c.open.full = !!rec.open.full;
    c.open.single = (rec.open.single || []).slice();
    c.open.talisman = !!rec.open.talisman;
    return true;
  }
  function orderDrop(id) { ordersWrite(ordersRead().filter(function (x) { return x.id !== id; })); }

  /* ---------------------------------------------------------
     4. 컨텍스트
     --------------------------------------------------------- */
  function calcAge(solar) {
    var t = today(), age = t.y - solar.y;
    if (t.m < solar.m || (t.m === solar.m && t.d < solar.d)) age--;
    return Math.max(0, age);
  }
  var DW_WHAT = {
    iget: '사람과 돈이 들어오는 십 년입니다. 벌리는 것보다 받아 두는 쪽이 남는 판',
    igive: '내어주며 지치는 십 년입니다. 사람을 고르는 일이 가장 중요한 판',
    ipress: '본인이 눌러야 하는 십 년입니다. 벌리기보다 지키는 쪽이 나은 판',
    press: '눌리는 십 년입니다. 무리하면 다치는 판이라 속도를 줄이는 것이 이기는 판',
    same: '같은 결이 겹치는 십 년입니다. 편하지만 정체되기 쉬워 하나는 바꿔야 하는 판'
  };
  var Y2027 = {
    iget: { head: '기운이 들어오는 해', body: '애써 벌리지 않아도 사람과 기회가 먼저 오는 판입니다. 다만 받은 것을 그 자리에서 다 쓰면 남는 것이 없는 판입니다', sum: '받는 판, 받은 것을 어디에 둘지가 전부인 판' },
    igive: { head: '기운이 나가는 해', body: '벌리는 만큼 새는 판입니다. 일도 사람도 본인이 내어주는 쪽이라, 중간에 한 번씩 끊어 주어야 끝까지 가는 판입니다', sum: '내주는 판, 누구에게 내주는지를 골라야 하는 판' },
    ipress: { head: '본인이 눌러야 하는 해', body: '밀면 밀수록 상대가 빠져나가는 판입니다. 벌리기보다 정리하고 지키는 쪽이 남는 판입니다', sum: '누르는 판, 세게 가지 말고 오래 가는 쪽을 고르는 판' },
    press: { head: '한 번 눌렸다가 다시 서는 해', body: '봄에 문이 열리고 여름에 한 번 막히는 판입니다. 그때 무리하면 가을의 문을 놓치는 판입니다', sum: '눌렸다가 다시 서는 판, 여름을 버티면 가을에 남는 판' },
    same: { head: '같은 결이 겹치는 해', body: '편하게 흘러가지만 작년과 비슷한 자리로 돌아오기 쉬운 해입니다. 하나를 일부러 바꿔야 달라지는 판입니다', sum: '반복하기 쉬운 해, 하나만 바꿔도 결과가 달라지는 판' }
  };

  function buildContext(sj) {
    var prod = C.PRODUCTS[STATE.menu];
    var oc = E.ohaengCount(sj);
    var order = E.EL_ORDER.slice();
    var lack = order.slice().sort(function (a, b) { return oc[a] - oc[b]; })[0];
    var many = order.slice().sort(function (a, b) { return oc[b] - oc[a]; })[0];
    var ig = C.ILGAN[sj.dayStem];
    var wantsPartner = !!prod.partner;
    var hasPartner = !!(wantsPartner && STATE.partner.y && STATE.partner.m && STATE.partner.d);
    var partnerSj = hasPartner ? E.makeSaju({ y: STATE.partner.y, m: STATE.partner.m, d: STATE.partner.d, hour: pHourValue() }) : null;
    /* v44 — 시드에서 이름을 뺀다: 이름만 바꾸면 카드 유형 태그·본문이 바뀌던 문제 */
    var seed = hash([sj.solar.y, sj.solar.m, sj.solar.d, STATE.hour, STATE.menu,
      STATE.situ[prod.situ.key], STATE.question, STATE.partner.y, STATE.partner.m, pHourValue()].join('|'));
    var meEl = E.elOfStem(sj.dayStem);
    var rel = hasPartner ? E.relation(meEl, E.elOfStem(partnerSj.dayStem)) : null;
    /* v7 — 궁합 점수는 실제 합충 계산값 */
    var cmp = hasPartner ? HYPro.compat(sj, partnerSj) : null;
    var pct = cmp ? cmp.score : null;
    var mask = E.maskScore(sj), maskLv = E.maskLevel(mask);
    var sal = E.sinsal(sj);
    var type8 = C.TYPE8[E.typeIndex(sj)];
    var dw = E.daewoon(sj, STATE.gender === 'm' ? 'm' : 'f');
    var age = calcAge(sj.solar);
    var dwNow = E.dwAt(dw, Math.max(1, age));
    var iNow = dw.list.indexOf(dwNow);
    var dwNext = dw.list[Math.min(iNow + 1, dw.list.length - 1)];
    var energy = E.energySeries(sj, STATE.gender, seed, 20, 80);
    var peak = energy.series[0], low = energy.series[0];
    energy.series.forEach(function (p) { if (p.score > peak.score) peak = p; if (p.score < low.score) low = p; });
    var tone = C.expertFor(STATE.menu);
    var sip = E.sipseongCounts(sj);
    var yrel = E.relation(meEl, E.elOfStem(3)); // 2027 정미년
    var jae = (sip['편재'] || 0) + (sip['정재'] || 0);

    /* v7 정밀 엔진 — 일주·십성·용신·합충·세운·월운 */
    var pro = HYPro.analyze(sj);
    /* 신년운세는 2027년 1~12월을 본다 */
    var winFrom = STATE.menu === 'newyear' ? new Date(2027, 0, 1) : null;
    /* v50 — 종목별 월 점수 보정(재물·연애·인간관계·궁합·신년)을 위해 menu를 넘긴다 */
    var win = HYPro.windows(sj, STATE.gender === 'm' ? 'm' : 'f', partnerSj, 12, winFrom, STATE.menu);
    var s26 = HYPro.seun(sj, 2026, STATE.gender === 'm' ? 'm' : 'f');
    var s27 = HYPro.seun(sj, 2027, STATE.gender === 'm' ? 'm' : 'f', 'newyear');

    var c = {
      sj: sj, oc: oc, lack: lack, many: many, ig: ig, meEl: meEl,
      menu: STATE.menu, prod: prod, nCh: chaptersOf(STATE.menu),
      hasPartner: hasPartner, wantsPartner: wantsPartner, partner: partnerSj,
      pIg: partnerSj ? C.ILGAN[partnerSj.dayStem] : null,
      pLabel: STATE.partner.name || '그 사람',
      pHourSet: hasPartner && !!STATE.partner.hourSet,
      pHour: hasPartner ? (pHourValue() === null ? '시간 모름' : hourLabel(pHourValue())) : '',
      pBirth: hasPartner ? ('상대 · ' + dateStr(STATE.partner.y, STATE.partner.m, STATE.partner.d) + ' · ' + (pHourValue() === null ? '시간 모름(6자)' : hourLabel(pHourValue()))) : '',
      rel: rel, relLabel: hasPartner ? C.REL_LABEL[rel] : null,
      pct: pct, seed: seed, name: STATE.name,
      gender: STATE.gender, age: age,
      mask: mask, maskLv: maskLv, sal: sal, type8: type8,
      dw: dw, dwNow: E.STEM_KO[dwNow.stem] + E.BRANCH_KO[dwNow.branch] + '(' + E.STEM[dwNow.stem] + E.BRANCH[dwNow.branch] + ')',
      dwNowRange: dwNow.ageFrom + '~' + (dwNow.ageTo - 1) + '세',
      dwNowWhat: DW_WHAT[E.relation(meEl, dwNow.el)],
      dwNext: E.STEM_KO[dwNext.stem] + E.BRANCH_KO[dwNext.branch] + '(' + E.STEM[dwNext.stem] + E.BRANCH[dwNext.branch] + ')',
      dwNextAge: dwNext.ageFrom,
      dwNextWhat: DW_WHAT[E.relation(meEl, dwNext.el)],
      dwSame: E.relation(meEl, dwNow.el) === E.relation(meEl, dwNext.el),
      energy: energy,
      peakAge: peak.age, lowAge: low.age,
      tone: tone,
      situ: STATE.situ,
      question: STATE.question,
      ny2027Head: Y2027[yrel].head,
      ny2027Body: Y2027[yrel].body,
      ny2027Sum: Y2027[yrel].sum,
      nyMoney: jae >= 3 ? '들어오는 쪽이 강한 판' : jae === 2 ? '들어오는 만큼 나가는 판' : jae === 1 ? '한 번 크게 들어오고 한 번 크게 나가는 판' : '들어오는 문이 좁은 판, 지키는 쪽으로 움직여야 하는 판'
    };
    c.sjWord = E.STEM[sj.dayStem] + E.BRANCH[sj.dayBranch];
    c.meElWord = ({ mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' })[E.elOfBranch(sj.dayBranch)];
    c.sj.igLabel = ig.ko + ' · ' + ig.img;
    c.pWord = partnerSj ? E.STEM[partnerSj.dayStem] + E.BRANCH[partnerSj.dayBranch] : '';
    c.dates = { g1: win.g1, g2: win.g2, g3: win.g3, bad: win.bad };
    c.g1 = win.g1; c.g2 = win.g2; c.g3 = win.g3; c.bad = win.bad;
    c.pro = pro; c.cmp = cmp; c.win = win; c.s26 = s26; c.s27 = s27;
    c.aiBodies = {}; c.ai = { state: 'idle' };    c.toneEnd = C.endLine(c).replace(/^"|"$/g, '');
    c.open = { full: false, single: [], talisman: false };   /* v29 — 한 장씩 연 번호 · 전체 열림 · 기념품 부적 */
    c.paid = C.paidChapters(c);
    c.chapters = C.freeCards(c).concat(c.paid);
    orderApply(c);   /* v38 — 이 입력으로 산 기록이 이 기기에 있으면 해금 상태 복구 */
    return c;
  }

  /* ---------------------------------------------------------
     5. 라우터
     --------------------------------------------------------- */
  function hideTabs(hide) {
    var t = $('#tabbar'); if (t) t.classList.toggle('is-hidden', !!hide);
  }
  function setTab(name) {
    $$('#tabbar button').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-tab') === name); });
  }
  /* v25 — 스크롤 등장 효과: 화면에 들어오는 블록이 한 번씩 살짝 올라오며 나타난다.
     prefers-reduced-motion이면 효과 없이 바로 보이고, 이미 건 것은 다시 걸지 않는다. */
  function initReveal(host) {
    if (!host) return;
    var kids = [].slice.call(host.children).filter(function (el) {
      if (!el || el.nodeType !== 1) return false;
      if (/^(SCRIPT|STYLE|CANVAS|LINK)$/.test(el.tagName)) return false;
      if (el.classList.contains('subbar') || el.classList.contains('topbar') || el.classList.contains('ribbon') || el.classList.contains('hd-card')) return false;
      if (el.classList.contains('res-card')) return false;
      if (el.classList.contains('rv')) return false;
      return true;
    });
    if (!kids.length) return;
    if (REDUCED || !('IntersectionObserver' in window)) {
      kids.forEach(function (el) { el.classList.add('rv', 'is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { root: null, rootMargin: '0px 0px -5% 0px', threshold: 0.02 });
    kids.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  }
  function show(view) {
    if (view !== 'chat') chatStop();
    var dockHost0 = $('#result-dock');
    if (dockHost0 && view !== 'result') dockHost0.innerHTML = '';
    var tt = $('#toast'); if (tt) tt.classList.remove('is-on');
    $$('.view').forEach(function (v) { v.classList.toggle('is-active', v.getAttribute('data-view') === view); });
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    hideTabs(view === 'chat' || view === 'loading');
    /* v29 — 결과 화면은 renderResult가 첫 진입 때만 reveal을 건다(해금 재렌더 때 이미 본 장이 다시 떠오르지 않게) */
    if (view !== 'chat' && view !== 'loading' && view !== 'result') initReveal($('#view-' + view));
    /* v29 — 봉인 바는 결과 화면에서만. 다른 화면으로 가면 내린다 */
    if (view !== 'result') { var sbar = $('#seal-bar'); if (sbar) { sbar.classList.remove('is-on'); } document.body.style.paddingBottom = ''; }
  }
  function hashFor(v, key) {
    if (v === 'home') return '#/';
    if (v === 'lp') return '#/' + key;
    if (v === 'bujeok') return '#/bujeok';
    return '#/' + v;
  }
  function navigate(name, opts) {
    opts = opts || {};
    STATE.view = name;
    renderView(name);
    if (opts.push !== false) {
      try { history.pushState({ v: name, k: opts.key || STATE.lpKey }, '', hashFor(name, opts.key || STATE.lpKey)); } catch (e) { }
    }
  }
  function renderView(name) {
    STATE.view = name;
    if (name === 'home') { renderHome(); show('home'); setTab('home'); }
    else if (name === 'lp') { renderLP(STATE.lpKey); show('lp'); setTab(''); }
    else if (name === 'chat') { if (!renderChat()) { renderHome(); show('home'); return; } show('chat'); setTab(''); }
    else if (name === 'loading') { show('loading'); }
    else if (name === 'result') {
      if (!CTX) { renderHome(); show('home'); return; }
      renderResult(); show('result'); setTab('');
    }
    else if (name === 'daily') { renderDaily(); show('daily'); setTab('daily'); }
    else if (name === 'mine') { renderMine(); show('mine'); setTab('mine'); }
    else if (name === 'share') { show('share'); setTab(''); }
    else if (name === 'invite') { renderInvite(); setTab(''); }
    else if (name === 'bujeok') { renderBujeok({}); setTab(''); }
    else { renderHome(); show('home'); setTab('home'); }
  }
  function routeFromHash() {
    var h = location.hash || '#/';
    var bjr = bjRoute();
    if (bjr) return bjr;
    if (h.indexOf('#share=') === 0) return { v: 'share' };
    if (inviteParam()) return { v: 'invite' };
    if (h === '#/invite') return { v: 'invite' };
    var m = h.match(/^#\/(wealth|reunion|destiny|love|newyear|match|relation)$/);
    if (m) return { v: 'lp', k: m[1] };
    if (h === '#/daily') return { v: 'daily' };
    if (h === '#/mine') return { v: 'mine' };
    if (h === '#/chat') return { v: 'chat' };
    if (h === '#/result') return { v: 'result' };
    return { v: 'home' };
  }
  function applyRoute(r) {
    if (r.k) STATE.lpKey = r.k;
    if (r.v === 'chat' || r.v === 'result') { renderView(r.v); return; }
    if (r.v === 'share') { renderShare(); return; }
    if (r.v === 'invite') { renderInvite(); return; }
    if (r.v === 'bujeok') { renderBujeok(r); return; }
    renderView(r.v);
  }

  /* ---------------------------------------------------------
     6. 홈
     --------------------------------------------------------- */
  /* 분야별 전담 선생 카드 — 누르면 그 선생의 상품 랜딩으로 간다 */
  function expertCard(key, cls) {
    var ex = C.expertFor(key), p = C.PRODUCTS[key];
    return '<button type="button" class="expert-card' + (cls ? ' ' + cls : '') + '" data-lp="' + key + '">' +
      '<span class="ex-face"><img src="' + ex.portrait + '" alt="" style="object-position:' + (ex.pos || '50% 30%') + '" loading="lazy"></span>' +
      '<span class="ex-body"><b>' + esc(ex.name) + '</b><em>' + esc(ex.title) + '</em>' +
      '<i>' + esc(ex.field) + '</i><u>' + esc(p.name) + '</u></span></button>';
  }
  /* 홈 첫 화면 — 선생 다섯 명을 타로 카드처럼 부채꼴로 펼친다 (v12.2 · v26 5장 대칭)
     슬롯 0 왼쪽 바깥(−17°) · 1 왼쪽 안쪽(−8.5°) · 2 가운데(활성) · 3 오른쪽 안쪽(+8.5°) · 4 오른쪽 바깥(+17°) */
  var FAN_KEYS = ['wealth', 'love', 'relation', 'match', 'newyear'];
  var FAN_TAG = { wealth: '재물운', love: '연애운', relation: '인간관계', match: '궁합', newyear: '신년운세' };
  var FAN_ACTIVE = 0;
  var FAN_AUTO = null, FAN_AUTO_RESUME = null;
  /* 선택한 선생에 맞춰 CTA 문구가 바뀐다 */
  var FAN_BTN = {
    wealth: '산군 선생께 묻기',
    love: '도화 낭자에게 묻기',
    relation: '월하 각시에게 묻기',
    match: '애기 동자에게 묻기',
    newyear: '청운 도령에게 묻기'
  };

  /* v20 — 메인 후킹 한 줄. 가격 얘기를 빼고 '먼저 0원으로 뜯어본다'만 남긴다
     (문구는 사용자가 고른 안 그대로 — 바꿀 때는 이 상수만 고치면 된다) */
  var HOME_HOOK = '복채 0원으로 먼저 뜯어보는 내 사주 — 지금 제일 궁금한 판부터 열어보세요';
  function homeHookHtml() {
    var at = HOME_HOOK.indexOf(' — ');
    var lead = at > 0 ? HOME_HOOK.slice(0, at) : HOME_HOOK;
    var tail = at > 0 ? HOME_HOOK.slice(at + 3) : '';
    return '<p class="home-hook"><b>' + esc(lead) + '</b>' +
      (tail ? '<span>' + esc(tail) + '</span>' : '') + '</p>';
  }

  /* v26 — 5장 대칭: 가운데(슬롯 2)가 활성, 좌우에 두 장씩 (0·1 / 3·4) */
  function fanSlot(idx, active) { var n = FAN_KEYS.length, mid = (n - 1) / 2; return ((idx - active) % n + n + mid) % n; }

  function fanCard(key, idx) {
    var ex = C.expertFor(key);
    var slot = fanSlot(idx, FAN_ACTIVE);
    var on = slot === 2;
    return '<button type="button" class="fan-card' + (on ? ' is-active' : '') + '" data-lp="' + key + '" data-slot="' + slot + '" data-i="' + slot + '"' +
      (on ? ' aria-current="true"' : '') +
      ' aria-label="' + esc(FAN_TAG[key] || C.PRODUCTS[key].name) + ' — ' + esc(ex.name) + ' · ' + esc(ex.title) + ' 풀이 보기">' +
      '<span class="fan-in">' +
      '<img class="fan-art" src="' + ex.hero + '" alt="" ' + (on ? 'fetchpriority="high"' : 'loading="lazy"') +
      ' style="object-position:' + (ex.heroPos || '50% 6%') + '">' +
      '<span class="fan-shade" aria-hidden="true"></span>' +
      '<span class="fan-cap"><i>' + esc(FAN_TAG[key] || C.PRODUCTS[key].name) + '</i><b>' + esc(ex.name) + '</b></span>' +
      '</span></button>';
  }

  function fanHtml() {
    var act0 = FAN_KEYS[FAN_ACTIVE] || 'wealth';
    var tabs = FAN_KEYS.map(function (k, i) {
      var ex = C.expertFor(k);
      return '<button type="button" role="tab" class="fan-tab' + (i === FAN_ACTIVE ? ' is-on' : '') + '" data-fan-pick="' + k + '"' +
        ' aria-selected="' + (i === FAN_ACTIVE ? 'true' : 'false') + '">' +
        '<i>' + esc(FAN_TAG[k]) + '</i><b>' + esc(ex.name) + '</b></button>';
    }).join('');
    return '<section class="fan-wrap" aria-label="다섯 선생">' +
      homeHookHtml() +
      '<div class="fan" id="home-fan">' + FAN_KEYS.map(function (k, i) { return fanCard(k, i); }).join('') + '</div>' +
      '<div class="fan-tabs" role="tablist" aria-label="선생 선택"><span class="fan-tab-ind" aria-hidden="true"></span>' + tabs + '</div>' +
      '<div class="fan-cta"><button type="button" class="cta cta-main" data-start="' + act0 + '" id="fan-start">' +
      '<span class="fan-lbl">' + (FAN_BTN[act0] || '풀이 시작하기') + '</span></button>' +
      '<p class="fan-cta-note">생년월일만 넣으면 바로 열립니다 · 첫 네 장 무료, 봉인된 장은 한 장 ' + won(CONFIG.PRICING.snack.price) + '</p>' +
      '<button type="button" class="fan-more" data-lp="' + act0 + '" id="fan-more"><span class="fan-lbl">' + C.PRODUCTS[act0].name + ' 구성·가격 안내</span></button></div>' +
      '</section>';
  }

  /* ============================================================
     v26.1 (2026-12-18) — 홈 5장 카드를 3D 카드 덱으로
     GitHub 조사(Swiper coverflow / viberdy CardCarousel3D / riffle)에서 고른 방식:
     ① 연속 위치 pos 하나만 두고, 카드 자세는 부호 있는 거리 d의 순수 함수 (coverflow 공식)
     ② CSS perspective + translate3d/rotateY/rotateZ — 뒤 카드는 실제로 뒤(z<0)에서
        기울어져 기다리고, 가운데로 오는 카드가 앞으로 나오며 앞면을 향해 회전
     ③ 손가락 1:1 드래그(고무줄 저항) + 속도 플릭 + 가까운 카드로 스냅 (rAF 직접 보간이라
        iOS 저전력 모드 prefers-reduced-motion에서도 짧게(300ms·시차 없음) 항상 움직인다)
     ④ 탭·금색 막대·CTA 문구·자동 넘김(3.2s·터치 후 6s 정지)과 양방향 동기화
     ============================================================ */
  var FAN_POSE = [
    /* |d| = 0(가운데) / 1(안쪽) / 2(바깥쪽) — x·y·z는 cqw, 회전은 deg */
    { x: 0,    y: -5.2, z: 0,   ry: 0,  rz: 0,   sc: 1.050 },
    { x: 11.2, y: 5.0,  z: -9,  ry: 16, rz: 6.5, sc: 0.995 },
    { x: 22.8, y: 10.8, z: -20, ry: 26, rz: 13,  sc: 0.970 }
  ];
  function fanWrapD(v) { return ((v + 2.5) % 5 + 5) % 5 - 2.5; }
  function fanPose(d) {
    var a = Math.abs(d); if (a > 2) a = 2;
    var s = d < 0 ? -1 : 1;
    var i0 = a < 1 ? 0 : 1, t = a < 1 ? a : a - 1;
    var p0 = FAN_POSE[i0], p1 = FAN_POSE[i0 + 1];
    function L(k) { return p0[k] + (p1[k] - p0[k]) * t; }
    return {
      x: s * L('x'), y: L('y'), z: L('z'),
      ry: s * L('ry'), rz: s * L('rz'), sc: L('sc')
    };
  }
  /* cubic-bezier(.22, 1, .36, 1) — v25.2 Muse 튜닝 이징 그대로 */
  var fanEase = (function () {
    var x1 = .22, y1 = 1, x2 = .36, y2 = 1;
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dsx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 5; i++) {
        var e = sx(t) - x; if (Math.abs(e) < 1e-4) break;
        var dd = dsx(t); if (Math.abs(dd) < 1e-6) break;
        t -= e / dd;
      }
      return sy(t);
    };
  })();

  /* 부채 펼침(3D) · 손가락 1:1 드래그 + 플릭 스냅 · 옆 카드 탭 → 앞으로 · 앞 카드 탭 → 상담 시작 */
  function initFan() {
    var fan = $('#home-fan');
    if (!fan) return;
    var wrap = fan.parentNode;
    var tabsEl = wrap.querySelector('.fan-tabs');
    var startBtn = wrap.querySelector('#fan-start');
    var cards = [].slice.call(fan.querySelectorAll('.fan-card'));
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var seen = false;
    try { seen = sessionStorage.getItem('sd.fan') === '1'; sessionStorage.setItem('sd.fan', '1'); } catch (e) { }
    if (reduce || seen) fan.classList.add('is-dealt');
    else setTimeout(function () { fan.classList.add('is-dealt'); }, 700);

    var N = FAN_KEYS.length;
    var pos = FAN_ACTIVE;          /* 연속 위치 — 정수면 한 장이 정확히 앞 */
    var raf = 0, anim = null;

    function idxOf(key) { return FAN_KEYS.indexOf(key); }
    function paint(posOrFn, dir) {
      var fn = typeof posOrFn === 'function' ? posOrFn : null;
      for (var i = 0; i < N; i++) {
        var c = cards[i];
        var p = fn ? fn(i) : posOrFn;
        var d = fanWrapD(i - p), a = Math.abs(d);
        var ps = fanPose(d);
        c.style.transform = 'translateX(-50%) translate3d(' + ps.x.toFixed(2) + 'cqw,' + ps.y.toFixed(2) + 'cqw,' + ps.z.toFixed(2) + 'cqw)' +
          ' rotateY(' + ps.ry.toFixed(2) + 'deg) rotateZ(' + ps.rz.toFixed(2) + 'deg) scale(' + ps.sc.toFixed(4) + ')';
        /* 뒤로 넘어가는 카드(|d|>2.24)는 감춰서 5장 상자 양끝을 넘어가는 순간을 보이지 않게 */
        var op = a > 2.24 ? Math.max(0, (2.44 - a) / 0.2) : 1;
        c.style.opacity = op < 0.999 ? op.toFixed(3) : '';
        /* 앞으로 오는 쪽에 아주 작은 우선순위를 줘서 가운데서 겹치는 순간을 자연스럽게 */
        var tie = (dir && d !== 0 && (d > 0) === (dir > 0)) ? 0.02 : 0;
        c.style.zIndex = String(Math.round((50 - a + tie) * 100));
        var sh = c._shade || (c._shade = c.querySelector('.fan-shade'));
        if (sh) sh.style.opacity = Math.min(.7, a * 0.17).toFixed(3);
      }
    }
    function norm(n) { return ((n % N) + N) % N; }
    function setCur(n) {
      n = norm(n);
      if (n === FAN_ACTIVE) return;
      FAN_ACTIVE = n;
      sync();
    }
    function sync() {
      cards.forEach(function (c) {
        var slot = fanSlot(idxOf(c.getAttribute('data-lp')), FAN_ACTIVE);
        c.setAttribute('data-slot', slot);
        c.setAttribute('data-i', slot);
        c.classList.toggle('is-active', slot === 2);
        if (slot === 2) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
      if (tabsEl) {
        var onTab = null;
        $$('.fan-tab', tabsEl).forEach(function (t) {
          var on = idxOf(t.getAttribute('data-fan-pick')) === FAN_ACTIVE;
          t.classList.toggle('is-on', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          if (on) onTab = t;
        });
        /* v25.2 — 활성 탭 금색 막대가 옆 탭으로 미끄러지듯 이동 (Muse: 420ms, 같은 이징) */
        var ind = tabsEl.querySelector('.fan-tab-ind');
        if (ind && onTab) {
          var ix = onTab.offsetLeft + (onTab.offsetWidth - ind.offsetWidth) / 2;
          ind.style.transform = 'translateX(' + ix + 'px)';
        }
      }
      if (startBtn) {
        /* v44 — 라벨 글자가 실제로 바뀌는 순간에만 data-start/data-lp 를 같이 바꾼다
           (보이는 선생과 진입 선생이 140ms 엇갈리던 창 제거) */
        var key0 = FAN_KEYS[FAN_ACTIVE];
        swapLabel(startBtn, FAN_BTN[key0] || '풀이 시작하기', function () { startBtn.setAttribute('data-start', key0); });
        var moreBtn = wrap.querySelector('#fan-more');
        if (moreBtn) {
          swapLabel(moreBtn, C.PRODUCTS[key0].name + ' 구성·가격 안내', function () { moreBtn.setAttribute('data-lp', key0); });
        }
      }
    }
    /* v25.2 — CTA 문구가 뚝 바뀌지 않게: 옛 문구 140ms 페이드아웃 → 새 문구 200ms 페이드인 */
    function swapLabel(el, text, apply) {
      if (!el) return;
      var span = el.querySelector('.fan-lbl');
      if (!span) { el.textContent = text; if (apply) apply(); return; }
      /* v45 — 직전 전환이 아직 남긴 타이머가 있으면 취소한다(홈 자동 회전 직후 탭을 누르면
         옛 라벨 타이머가 data-start 를 다른 선생으로 덮어쓰던 문제) */
      if (span._sw) { clearTimeout(span._sw); span._sw = null; }
      if (span.textContent === text) { span.classList.remove('is-out'); if (apply) apply(); return; }
      span.classList.add('is-out');
      span._sw = setTimeout(function () { span.textContent = text; span.classList.remove('is-out'); if (apply) apply(); }, 140);
    }

    /* v25 — 다음 선생 카드로 자동 스와이프. 손대면 잠시 멈췄다가 다시 돌고, 홈을 떠나면 타이머를 끈다.
       v25.1 — prefers-reduced-motion(아이폰 저전력 모드에서 Safari가 true로 보고)에서도 자동 스와이프는 항상 돈다.
       v25.2 — Muse 상의(12-18 19:32): 간격 4.5s→3.2s, 첫 넘김 0.9s 뒤 바로, 손댄 뒤 정지 6s 뒤에 바로 다음 카드로.
       부채꼴이 화면 밖으로 나가면(스크롤·다른 화면) 넘기지 않고 기다린다. */
    if (FAN_AUTO) { clearInterval(FAN_AUTO); FAN_AUTO = null; }
    if (FAN_AUTO_RESUME) { clearTimeout(FAN_AUTO_RESUME); FAN_AUTO_RESUME = null; }
    var AUTO_MS = 3200, AUTO_FIRST_MS = 900, AUTO_PAUSE_MS = 6000;
    var fanVisible = true;
    if ('IntersectionObserver' in window) {
      try {
        new IntersectionObserver(function (es) {
          es.forEach(function (en) { fanVisible = en.isIntersecting; });
        }, { threshold: 0.05 }).observe(fan);
      } catch (err) { }
    }
    var fanStopped = false;
    function stopAuto() { if (FAN_AUTO) { clearInterval(FAN_AUTO); FAN_AUTO = null; } }
    /* v44 — 사용자가 홈 카드·탭·버튼을 만지는 순간 자동 회전을 멈춘다(터치 직후 다른 선생으로 튀던 문제) */
    function stopAutoForGood() { fanStopped = true; stopAuto(); if (FAN_AUTO_RESUME) { clearTimeout(FAN_AUTO_RESUME); FAN_AUTO_RESUME = null; } }
    function startAuto(delay) {
      if (fanStopped) return;
      if (FAN_AUTO_RESUME) clearTimeout(FAN_AUTO_RESUME);
      FAN_AUTO_RESUME = setTimeout(function () {
        stopAuto();
        stepAuto();
        FAN_AUTO = setInterval(stepAuto, AUTO_MS);
      }, delay == null ? AUTO_FIRST_MS : delay);
    }
    function pauseAuto() { if (fanStopped) return; stopAuto(); startAuto(AUTO_PAUSE_MS); }
    function stepAuto() {
      if (!document.body.contains(fan)) { stopAuto(); return; }
      if (document.hidden) return;
      if (!fanVisible) return;
      var vw = fan.closest('.view');
      if (vw && !vw.classList.contains('is-active')) return;
      if (fan.classList.contains('is-dragging') || fan.classList.contains('is-press')) return;
      if (anim || drag) return;
      if (Math.abs(pos - Math.round(pos)) > 0.001) return;
      setCur(FAN_ACTIVE + 1);
      animateTo(pos + 1, {});
    }

    function stopAnim() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      anim = null;
    }
    /* pos를 target까지 rAF로 보간. 카드별로 '목표 슬롯이 가운데에 가까울수록 먼저 출발'하는
       0·55·110ms 시차(v25.2와 같은 결)를 준다. reduce에서는 시차 없이 300ms. */
    function animateTo(target, opts) {
      opts = opts || {};
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      var from = pos, dist = Math.abs(target - from);
      if (dist < 0.0008) {
        pos = target; anim = null;
        paint(pos, 0);
        finishAnim(target);
        return;
      }
      var dur = opts.dur != null ? opts.dur : Math.min(980, 620 + Math.max(0, dist - 1) * 150);
      if (reduce) dur = opts.rdur != null ? opts.rdur : 300;
      var delays = [0, 0, 0, 0, 0];
      if (!reduce && dist <= 1.01) {
        for (var i = 0; i < N; i++) delays[i] = Math.min(2, Math.abs(fanWrapD(i - target))) * 55;
      }
      anim = { from: from, to: target, t0: performance.now(), dur: dur, dir: target > from ? 1 : -1, delays: delays };
      var a = anim;
      function frame(now) {
        if (!document.body.contains(fan)) { raf = 0; anim = null; return; }
        var el = now - a.t0, done = true, lead = a.from;
        for (var i = 0; i < N; i++) { if (el - a.delays[i] < a.dur) { done = false; break; } }
        var tl = el / a.dur; if (tl > 1) tl = 1; if (tl < 0) tl = 0;
        lead = a.from + (a.to - a.from) * fanEase(tl);
        pos = lead;
        paint(function (i) {
          var t = (el - a.delays[i]) / a.dur;
          if (t < 0) t = 0; else if (t > 1) t = 1;
          return a.from + (a.to - a.from) * fanEase(t);
        }, a.dir);
        if (!done) { raf = requestAnimationFrame(frame); }
        else {
          raf = 0; anim = null; pos = a.to;
          finishAnim(a.to);
        }
      }
      raf = requestAnimationFrame(frame);
    }
    function finishAnim(target) {
      var n = norm(target);
      if (n !== FAN_ACTIVE) { FAN_ACTIVE = n; sync(); }
      pos = n;
      paint(pos, 0);
    }
    /* 탭·옆 카드에서 고른 카드로 — 지금 위치에서 가장 짧은 방향으로 부채를 돌린다 */
    function goTo(i) {
      if (raf) stopAnim();
      i = norm(i);
      var base = Math.round(pos);
      var d = norm(i - norm(base));
      if (d > N / 2) d -= N;          /* 0~2는 그 방향, 3~4는 반대로 돌린다 */
      setCur(i);
      animateTo(base + d, {});
    }

    var drag = null, suppressAt = 0, lastDown = null, downActive = FAN_ACTIVE;
    function fanW() { return fan.clientWidth || 390; }
    fan.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pauseAuto();
      /* v44 — 넘어가는 중에 잡으면 가장 가까운 카드로 즉시 고정한 뒤, 그 카드를 기준으로 탭을 판정한다 */
      if (anim) { stopAnim(); var nearP = Math.round(pos); pos = nearP; finishAnim(nearP); }
      downActive = FAN_ACTIVE;   /* 누른 순간의 앞 카드 — 애니메이션 중 탭이 상담으로 튀지 않게 */
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, axis: null, moved: false, t: performance.now(), samples: [], base: pos };
      lastDown = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    fan.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.axis) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          drag.axis = 'x';
          try { fan.setPointerCapture(e.pointerId); } catch (err) { }
          fan.classList.add('is-dragging');
          drag.base = pos;
        } else if (Math.abs(dy) > 8) { drag.axis = 'y'; return; }
        else return;
      }
      if (drag.axis !== 'x') return;
      if (e.cancelable) e.preventDefault();
      drag.moved = true;
      drag.x = e.clientX;
      drag.samples.push({ x: e.clientX, t: performance.now() });
      if (drag.samples.length > 6) drag.samples.shift();
      var raw = -dx / (fanW() * 0.36);     /* 왼쪽으로 밀면 다음 카드(pos +) — 카드 폭의 약 0.8배를 끌면 한 장 */
      if (Math.abs(raw) > 1) {              /* 한 장 넘어는 고무줄 저항 */
        var sg = raw < 0 ? -1 : 1, over = Math.abs(raw) - 1;
        raw = sg * (1 + 0.22 * (1 - Math.exp(-over * 2)));
      }
      pos = drag.base + raw;
      var near = norm(Math.round(pos));
      if (near !== FAN_ACTIVE) setCur(near);
      paint(pos, 0);
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      var dx = d.x - d.x0, v = 0;
      if (d.samples.length >= 2) {
        var a = d.samples[0], b = d.samples[d.samples.length - 1];
        v = (b.x - a.x) / Math.max(1, b.t - a.t);
      }
      fan.classList.remove('is-dragging');
      if (d.axis === 'x' && d.moved) {
        suppressAt = performance.now();
        pauseAuto();
        var baseInt = Math.round(d.base);
        var delta = pos - d.base;
        var dir = 0;
        if (Math.abs(v) > 0.4) dir = v < 0 ? 1 : -1;    /* 왼쪽 플릭 = 다음 카드 */
        if (dir && delta * dir < -0.25) dir = 0;        /* 도중에 반대로 끌었으면 손 위치를 따른다 */
        var target;
        if (dir) target = baseInt + dir;
        else if (Math.abs(delta) >= 0.34) target = baseInt + (delta > 0 ? 1 : -1);
        else target = baseInt;
        target = Math.max(baseInt - 1, Math.min(baseInt + 1, target));
        setCur(target);
        animateTo(target, { dur: 440, rdur: 240 });
      } else {
        pauseAuto();
        if (d.axis === 'y') suppressAt = performance.now();   /* 세로로 쓸어 스크롤한 뒤엔 탭으로 치지 않는다 */
        /* 애니메이션 도중에 잡았거나 세로 스크롤이었으면 멈춘 자리에서 가까운 카드로 */
        var near = Math.round(pos);
        if (Math.abs(pos - near) > 0.001) { setCur(near); animateTo(near, { dur: 300, rdur: 180 }); }
        else if (norm(near) !== FAN_ACTIVE) setCur(near);
      }
    }
    fan.addEventListener('pointerup', endDrag);
    fan.addEventListener('pointercancel', endDrag);

    fan.addEventListener('click', function (e) {
      pauseAuto();
      if (performance.now() - suppressAt < 350) { e.preventDefault(); e.stopPropagation(); return; }
      /* 겹친 카드는 브라우저의 탭 보정이 다른 카드로 넘길 수 있어서, 누른 좌표의 맨 위 카드를 직접 집는다 */
      var c = null;
      if (e.detail && lastDown && performance.now() - lastDown.t < 900) {
        var at = document.elementFromPoint(lastDown.x, lastDown.y);
        c = at && at.closest ? at.closest('.fan-card') : null;
      }
      if (!c) c = e.target && e.target.closest ? e.target.closest('.fan-card') : null;
      if (!c) return;
      e.preventDefault(); e.stopPropagation();
      var key = c.getAttribute('data-lp');
      var ref = (e.detail && lastDown && performance.now() - lastDown.t < 900) ? downActive : FAN_ACTIVE;
      if (idxOf(key) !== ref) { goTo(idxOf(key)); return; }
      function go() {
        c.classList.remove('is-press');
        STATE.lpKey = key;
        /* v19 — 카드 탭과 CTA가 같은 곳(상담 시작)으로 가도록 통일. 상품 안내는 별도 링크로 뺀다 */
        startFunnel(key);
      }
      if (reduce) { go(); return; }
      c.classList.add('is-press');
      setTimeout(go, 150);
    }, true);
    if (tabsEl) tabsEl.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.fan-tab') : null;
      if (!t) return;
      e.preventDefault(); e.stopPropagation();
      pauseAuto();
      goTo(idxOf(t.getAttribute('data-fan-pick')));
    });
    /* v44 — 부채 영역(카드·탭·시작 버튼)을 만지는 순간 자동 회전 정지 */
    wrap.addEventListener('pointerdown', stopAutoForGood, true);
    wrap.addEventListener('touchstart', stopAutoForGood, { passive: true, capture: true });
    /* 첫 렌더 — 카드 자세를 잡고 활성 탭 막대 위치를 계산한 뒤 자동 넘김 시작 */
    sync();
    paint(pos, 0);
    startAuto(AUTO_FIRST_MS);
  }
  /* 결과지 상단 프로필 — 이 리포트를 쓴 선생 */
  function expertHero(c) {
    var ex = c.tone;
    return '<div class="expert-hero"><span class="ex-portrait"><img src="' + ex.portrait + '" alt="" style="object-position:' + (ex.pos || '50% 30%') + '"></span>' +
      '<div class="ex-info"><span class="ex-kicker">' + esc(ex.title) + '</span>' +
      '<b class="ex-name">' + esc(ex.name) + '</b>' +
      '<p class="ex-field">' + esc(ex.field) + '</p>' +
      '<p class="ex-quote">“' + esc(ex.quote) + '”</p></div></div>';
  }

  /* 홈 '무엇이 궁금하십니까' — 2×2 그리드. 초상은 3:4 세로로 크게, 돈 얘기는 두지 않는다 */
  function productCard(key) {
    var p = C.PRODUCTS[key], ex = C.expertFor(key);
    return '<button type="button" class="pcard" data-lp="' + key + '">' +
      '<span class="pcard-art"><img src="' + (ex.hero || p.motif) + '" alt="" loading="lazy" style="object-position:' + (ex.heroPos || '50% 6%') + '"></span>' +
      '<span class="pcard-body"><b>' + esc(ex.name) + '</b>' +
      '<i class="pcard-tag">' + esc(FAN_TAG[key] || p.name) + '</i>' +
      '<em>' + esc(ex.title) + '</em>' +
      '<u class="pcard-go">' + esc(FAN_BTN[key] || '풀이 시작하기') + ' →</u>' +
      '</span></button>';
  }

  function renderHome() {
    var host = $('#view-home');
    var html = '';

    /* v55 — 홈 첫 화면 「오늘의 한 줄」 카드(날짜 · 내 띠 · 한 줄). v51 띠바를 카드로 승격했다.
       저장된 출생연도가 없거나 엔진을 못 읽으면 기존 띠바 그대로. */
    html += homeDailyHtml();

    /* v51 — 우측 부적소·내 사주: 상자 테두리·평면 배경을 걷어내고 서당 씰·명조 글자만 남긴다 */
    html += '<header class="topbar"><div class="brand"><span class="seal">四柱<br>書堂</span><span class="brand-txt">사주서당</span></div>' +
      '<div class="topbar-acts">' +
      '<button type="button" class="ink-link bj-link" data-bujeok-go aria-label="부적소 — 부적 20종 도감"><span class="ink-seal" aria-hidden="true">符</span>부적소</button>' +
      '<span class="ink-sep" aria-hidden="true"></span>' +
      '<button type="button" class="ink-link" data-tab-go="mine"><span class="ink-seal is-line" aria-hidden="true">命</span>내 사주</button>' +
      '</div></header>';

    html += fanHtml();

    /* v19 — 부채꼴과 같은 네 선생을 카드로 한 번 더 늘어놓지 않는다.
       스크롤 아래는 '상담 시작'이 아니라 '구경거리' — 부적소로 역할을 나눈다. */
    html += '<section class="block" id="menu"><div class="block-head"><h2>서당 구경하기</h2>' +
      '<p>사주 말고도 서당에 있는 것들입니다.</p></div>' + bjBannerHtml() + '</section>';

    html += '<section class="block why-sec"><div class="block-head"><h2>사주서당이 다른 이유</h2></div><ul class="why">' +
      '<li><h4>위로하지 않습니다</h4><p>“괜찮아질 거야”는 사주에 없는 말입니다. 원국에 적힌 결만 읽습니다.</p></li>' +
      '<li><h4>한 사람만 보지 않습니다</h4><p>궁합은 두 사람 원국을 나란히 세워야 선이 보입니다.</p></li>' +
      '<li><h4>시기까지 짚습니다</h4><p>“언젠가”는 답이 아닙니다. 연락이 열리는 달을 짚습니다.</p></li>' +
      '<li><h4>만세력은 같은 엔진, 해석은 우리 것</h4><p>절기·음력·윤달까지 직접 계산합니다.</p></li>' +
      '</ul></section>';

    /* v55 — 「서당에 다녀간 이야기」 최근 후기 3개 자리. data/reviews.json을 읽어 그린다 */
    html += '<section class="block reviews-sec" id="reviews-sec" aria-label="서당에 다녀간 이야기">' +
      '<div class="block-head"><h2>서당에 다녀간 이야기</h2><p>먼저 풀이를 읽어 본 분들이 남긴 소감입니다.</p></div>' +
      '<div class="reviews-list" id="reviews-list" aria-live="polite"></div></section>';

    html += footHtml();
    host.innerHTML = html;
    anim();
    initFan();
    loadReviews();
  }

  /* 홈 하단 배너 — 부적소(20종 도감)로 바로 들어가는 자리 */
  function bjBannerHtml() {
    var picks = ['geumju', 'jaesu', 'inyeon'];
    return '<section class="block bj-banner-block"><button type="button" class="bj-banner" data-bujeok-go aria-label="부적소 — 부적 20종 도감 열기">' +
      '<span class="bj-banner-art">' + picks.map(function (id, i) { return bjMini(id, i); }).join('') + '</span>' +
      '<span class="bj-banner-txt"><b>부적소</b>' +
      '<u>스무 장의 부적, 고민 하나 골라 한 장 받아 가세요<em>고민에 맞는 부적 한 장 · ' + won(bjPr().one) + '</em></u></span>' +
      '</button></section>';
  }
  function bjMini(id, i) {
    var t = TAL8[id];
    return '<span class="bj-banner-one" style="--i:' + i + '">' +
      '<img src="' + esc(t.img) + '" alt="" loading="lazy" decoding="async" class="bj-img">' +
      '<span class="bj-ph"><span class="bj-ph-nm">' + esc(t.ko) + '</span></span></span>';
  }

  function anchorBars(key) {
    var price = key ? P[key].price : 0;
    var list = Object.keys(P).map(function (k) { return P[k].price; });
    var max = Math.max.apply(null, CONFIG.ANCHORS.map(function (a) { return a.value; }).concat(list));
    var rows = CONFIG.ANCHORS.map(function (a) {
      return '<div class="anchor-row"><span class="anchor-k">' + esc(a.label) + '</span>' +
        '<span class="anchor-bar"><i data-w="' + Math.round(a.value / max * 100) + '"></i></span>' +
        '<span class="anchor-v">' + esc(a.range) + '</span></div>';
    }).join('');
    if (key) {
      rows += '<div class="anchor-row is-me"><span class="anchor-k">사주서당 본편</span>' +
        '<span class="anchor-bar"><i data-w="' + Math.round(price / max * 100) + '"></i></span>' +
        '<span class="anchor-v">' + won(price) + '</span></div>';
      return '<div class="anchor"><div class="anchor-rows">' + rows + '</div>' +
        '<p class="fine">* 오프라인 풀이 가격은 시중 통상 가격대 기준입니다.</p></div>';
    }
    var lo = Math.min.apply(null, list), hi = Math.max.apply(null, list);
    rows += '<div class="anchor-row is-me"><span class="anchor-k">사주서당 본편</span>' +
      '<span class="anchor-bar"><i data-w="' + Math.round(hi / max * 100) + '"></i></span>' +
      '<span class="anchor-v">' + won(lo) + '~</span></div>';
    return '<div class="anchor"><div class="anchor-rows">' + rows + '</div>' +
      '<p class="fine">* 오프라인 풀이 가격은 시중 통상 가격대 기준입니다.</p></div>';
  }

  /* 하단 푸터 — 2026-12-18 심플 개편.
     전자상거래법 제10조·시행령 제11조의4, PG 심사에 필요한 최소 정보만 남긴다:
     상호·대표·사업자등록번호·주소·고객센터 전화·문의 이메일·통신판매업 신고·호스팅 상호 + 약관 링크 1줄.
     2026-12-25 — 결과지 총평 아래 중복 고지 박스(noticeBlock)를 제거해 이 푸터 한 곳만 남긴다. */
  function footHtml() {
    var b = CONFIG.BIZ;
    var idLine = [];
    if (b.name) idLine.push(esc(b.name));
    if (b.ceo) idLine.push('대표 ' + esc(b.ceo));
    if (b.reg) idLine.push('사업자등록번호 ' + esc(b.reg));
    var subLine = [];
    if (b.tel) subLine.push('고객센터 ' + esc(b.tel));
    if (b.email) subLine.push('문의 ' + esc(b.email));
    if (b.host) subLine.push('호스팅 ' + esc(b.host));
    if (b.mailorder) subLine.push('통신판매업 ' + esc(b.mailorder));
    return '<footer class="foot">' +
      '<p class="foot-brand">사주서당</p>' +
      (idLine.length ? '<p class="foot-info">' + idLine.join(' · ') + '</p>' : '') +
      (b.addr ? '<p class="foot-info">' + esc(b.addr) + '</p>' : '') +
      (subLine.length ? '<p class="foot-info">' + subLine.join(' · ') + '</p>' : '') +
      '<nav class="foot-links" aria-label="약관 및 정책">' +
      '<a href="' + esc(CONFIG.LEGAL.terms) + '">이용약관</a>' +
      '<a href="' + esc(CONFIG.LEGAL.privacy) + '">개인정보처리방침</a>' +
      '<a href="' + esc(CONFIG.LEGAL.refund) + '">환불정책</a>' +
      '<a href="#/wealth">상품 안내</a>' +
      '<span class="foot-break" aria-hidden="true"></span>' +
      '<a href="https://www.ftc.go.kr/www/selectBizCommList.do?key=254" target="_blank" rel="noopener">사업자정보확인</a>' +
      '<a href="https://okbfex.kbstar.com/quics?page=C021590&amp;cc=b034066:b035526&amp;mHValue=44143862fe46d87aa8d60a05b320f01d" target="_blank" rel="noopener" title="KB국민은행 에스크로 구매안전서비스 확인">구매안전서비스</a></nav>' +
      '<p class="foot-copy">오락 목적의 콘텐츠 · © 2026 사주서당 · sajuseodang.kr</p>' +
      '<p class="foot-refund"><a href="' + esc(CONFIG.LEGAL.refund) + '">환불 안내</a> · 결제·열람 전에는 전액 환불, 열어 본 뒤에는 청약철회가 제한됩니다</p></footer>';
  }

  /* ---------------------------------------------------------
     v55 — 후기 자리 (정적 JSON + 외부 폼)
     · 화면은 data/reviews.json만 읽는다. 공개 JSON에는 이름·생년·연락처·동의 기록을 넣지 않는다.
     · 수집은 외부 폼(또는 메일)으로 받고, 공개 동의를 확인한 글만 사람이 손으로 JSON에 옮긴다.
     · 지인에게 무료로 열어 준 후기에는 disclosure(대가 표시)를 반드시 적는다.
     --------------------------------------------------------- */
  var REVIEWS = {
    url: 'data/reviews.json',
    formUrl: '',                       /* 외부 폼 주소(구글 폼 등) — 확정 전까지 비워 둔다. 비면 메일 링크로 연다 */
    formEntries: { teacher: '', menu: '' },   /* 폼 사전 채움 항목 이름(선택, 예: entry.123456) */
    mail: CONFIG.BIZ.email || '',
    minShow: 3,                        /* 홈 「서당에 다녀간 이야기」에 카드를 띄우는 최소 개수 */
    showEmpty: true                    /* 3개 미만일 때 빈 자리 문구를 보여 줄지(숨기려면 false) */
  };
  var REVIEW_ASK = {
    title: '서당에 소감을 남겨 주세요.',
    sub: '좋았던 점도 아쉬웠던 점도 편하게 적어 주세요.',
    lines: {
      wealth: '오늘 들은 이야기가 어떠했나. 마음에 남은 것이 있다면 짧게 적어 두게.',
      love: '오늘 나눈 이야기 중 마음에 남은 말이 있나요? 짧은 소감도 좋아요.',
      relation: '오늘 이야기가 어떠셨는지요. 좋았던 점도 아쉬웠던 점도 편히 남겨 주세요.',
      match: '오늘 내 이야기는 어땠어? 좋았던 것도 아쉬웠던 것도 말해 줘.',
      newyear: '앞으로의 일을 생각하는 데 도움이 되었나요? 오늘 풀이에 대한 소감을 들려주세요.'
    },
    cta: '후기 남기기',
    note: '후기는 선생 이름·풀이 주제·소감만 받습니다. 이름과 생년월일은 받지 않고, 공개에 동의하신 글만 서비스에 싣습니다. 지인에게 무료로 열어 준 분은 그 사실을 함께 적어 주세요.',
    empty: '풀이를 읽은 분들의 소감이 이곳에 차곡차곡 쌓입니다.',
    emptySub: '풀이를 마친 뒤 소감을 남겨 주시면 여기에 실어 드려요.'
  };
  function reviewAskHref(c) {
    var ex = C.expertFor(c.menu), pd = C.PRODUCTS[c.menu] || {};
    if (REVIEWS.formUrl) {
      var q = [];
      if (REVIEWS.formEntries.teacher) q.push(encodeURIComponent(REVIEWS.formEntries.teacher) + '=' + encodeURIComponent(ex.name));
      if (REVIEWS.formEntries.menu) q.push(encodeURIComponent(REVIEWS.formEntries.menu) + '=' + encodeURIComponent(pd.name || c.menu));
      return REVIEWS.formUrl + (q.length ? (REVIEWS.formUrl.indexOf('?') >= 0 ? '&' : '?') + q.join('&') : '');
    }
    var subj = '[사주서당 후기] ' + ex.name + ' · ' + (pd.name || c.menu);
    var body = '선생: ' + ex.name + '\n주제: ' + (pd.name || c.menu) + '\n\n오늘의 소감:\n\n\n' +
      '(공개에 동의하시면 이 문장을 남겨 주세요. 이름·생년월일은 적지 마세요. 무료로 받으셨다면 그 사실도 적어 주세요.)';
    return 'mailto:' + REVIEWS.mail + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
  }
  function reviewAskHtml(c) {
    if (!c || !isOpen(c, 'full')) return '';
    var line = REVIEW_ASK.lines[c.menu] || REVIEW_ASK.lines.wealth;
    /* 월하 각시 요청문은 부제와 문구가 겹쳐 부제를 생략한다 */
    var sub = line.indexOf('아쉬웠던') >= 0 ? '' : REVIEW_ASK.sub;
    return '<section class="sec v55-review-ask" id="review-ask">' +
      '<p class="rva-k">' + esc(REVIEW_ASK.title) + '</p>' +
      '<p class="rva-by">' + esc(line) + '</p>' +
      (sub ? '<p class="rva-sub">' + esc(sub) + '</p>' : '') +
      '<a class="cta cta-sub cta-sm rva-cta" href="' + esc(reviewAskHref(c)) + '"' + (REVIEWS.formUrl ? ' target="_blank" rel="noopener"' : '') + '>' + esc(REVIEW_ASK.cta) + '</a>' +
      '<p class="fine">' + esc(REVIEW_ASK.note) + '</p>' +
      '</section>';
  }
  function reviewCardHtml(it) {
    if (!it || typeof it.text !== 'string' || !it.text.trim()) return '';
    var menu = it.menu || '';
    var ex = C.PRODUCTS[menu] ? C.expertFor(menu) : null;
    var teacher = it.teacher || (ex ? ex.name : '');
    var subject = (C.PRODUCTS[menu] && C.PRODUCTS[menu].name) || it.subject || '';
    var date = it.date ? String(it.date).replace(/-/g, '.') : '';
    return '<li class="rv-card">' +
      '<p class="rv-text">“' + esc(String(it.text).trim()) + '”</p>' +
      '<p class="rv-meta"><b>' + esc(teacher) + '</b>' + (subject ? '<span>' + esc(subject) + '</span>' : '') +
      (date ? '<em>' + esc(date) + '</em>' : '') + '</p>' +
      (it.disclosure ? '<p class="rv-disc">' + esc(it.disclosure) + '</p>' : '') +
      '</li>';
  }
  function renderReviews(el, items, max) {
    if (!el) return;
    max = max || 3;
    var body = document.getElementById('reviews-list');
    if (!body) return;
    var list = (items || []).filter(function (x) { return x && typeof x.text === 'string' && x.text.trim(); }).slice(0, max);
    if (list.length < REVIEWS.minShow) {
      el.classList.add('is-empty');
      if (!REVIEWS.showEmpty) { el.style.display = 'none'; body.innerHTML = ''; return; }
      body.innerHTML = '<div class="rv-empty"><p>' + esc(REVIEW_ASK.empty) + '</p>' +
        '<span>' + esc(REVIEW_ASK.emptySub) + '</span>' +
        (list.length ? '<ul class="rv-list">' + list.map(reviewCardHtml).join('') + '</ul>' : '') + '</div>';
      return;
    }
    el.classList.remove('is-empty');
    body.innerHTML = '<ul class="rv-list">' + list.map(reviewCardHtml).join('') + '</ul>';
  }
  var REVIEWS_CACHE = null;
  function loadReviews() {
    var el = $('#reviews-sec'); if (!el) return;
    if (REVIEWS_CACHE) { renderReviews(el, REVIEWS_CACHE); return; }
    if (typeof fetch !== 'function') { renderReviews(el, []); return; }
    fetch(REVIEWS.url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        REVIEWS_CACHE = (j && Array.isArray(j.items)) ? j.items : [];
        var h = $('#reviews-sec'); if (h) renderReviews(h, REVIEWS_CACHE);
      })
      .catch(function () { var h = $('#reviews-sec'); if (h) renderReviews(h, []); });
  }

  /* ---------------------------------------------------------
     v55 — 12장 직답 아래 「다른 질문으로 다시 묻기」
     기존 상담 동선(data-start)을 그대로 재사용한다: 저장된 사주가 있으면 확인 1회 뒤 상황·질문만 묻는다.
     --------------------------------------------------------- */
  var MORE_ASK_LINE = {
    wealth: '물음이 더 있거든 새로 펴 보게. 펼치는 값은 따로일세.',
    love: '궁금한 게 또 생기면 새 질문으로 다시 열어 봐요. 처음 네 장은 무료예요.',
    relation: '더 궁금한 것이 생기시면 새 질문으로 다시 여시지요. 처음 네 장은 그냥 보세요.',
    match: '물어볼 게 더 있으면 새로 시작해 봐. 처음 네 장은 공짜야.',
    newyear: '새해에 궁금한 점이 더 생기면 새 질문으로 다시 살펴보세요. 처음 네 장은 무료예요.'
  };
  function moreAskHtml(c) {
    if (!c || !isOpen(c, 'full')) return '';
    var cur = c.menu;
    var others = Object.keys(FAN_TAG).filter(function (k) { return k !== cur; });
    return '<section class="sec v55-more" id="more-ask">' +
      '<div class="sec-top"><h3>다른 질문이 생겼다면</h3><span>새 질문으로 풀이 열기</span></div>' +
      '<p class="ma-line">' + esc(MORE_ASK_LINE[cur] || MORE_ASK_LINE.wealth) + '</p>' +
      '<button type="button" class="cta cta-sub cta-sm" data-start="' + esc(cur) + '">' + esc(C.expertFor(cur).name) + '에게 다른 질문으로 다시 묻기</button>' +
      '<div class="ma-topics"><p class="ma-tk">다른 주제의 선생에게 묻기</p><div class="ma-chips">' +
      others.map(function (k) {
        return '<button type="button" class="ma-chip" data-start="' + k + '"><b>' + esc(FAN_TAG[k]) + '</b><span>' + esc(C.expertFor(k).name) + '</span></button>';
      }).join('') + '</div></div>' +
      '<p class="fine">새 질문으로 다시 물으면 풀이가 처음부터 새로 시작됩니다. 처음 네 장은 무료이고, 펼치는 값은 따로예요. 이미 연 장은 이 기기의 「내 사주」에 그대로 남습니다.</p>' +
      '</section>';
  }

  /* ---------------------------------------------------------
     7. 상품 랜딩
     --------------------------------------------------------- */
  function renderLP(key) {
    var p = C.PRODUCTS[key], pr = P[key];
    var host = $('#view-lp');
    var chs = C.CHAPTERS[key];
    var free = CONFIG.PRICING.freeChapters;
    var html = '';

    html += '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">' + esc(p.name) + '</span><span class="tag-free">첫 네 장 열림</span></header>';

    html += '<div class="lp-hero"><img src="' + p.motif + '" alt="" class="lp-art"><div class="lp-fade"></div>' +
      '<div class="lp-body"><p class="eyebrow">' + esc(p.name) + '</p>' +
      '<h1 class="lp-h1">' + esc(p.h1) + '</h1>' +
      '<p class="lp-sub">' + esc(p.lpSub) + '</p>' +
      '<div class="chip-row">' + p.chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</div>' +
      '<button type="button" class="cta cta-main" data-start="' + key + '">내 사주로 다음 궁금증 열기</button>' +
      '<p class="cta-note">3분이면 끝납니다 · 첫 네 장은 그냥 보여 드려요</p></div></div>';

    /* v50.2 — 신년운세은 → 신년운세는: 종목 이름 받침에 맞춰 조사를 고른다 */
    var pnJosa = ((p.name.charCodeAt(p.name.length - 1) - 0xAC00) % 28 === 0) ? '는' : '은';
    html += '<section class="block"><div class="block-head"><h2>이 풀이의 담당 선생</h2>' +
      '<p>' + esc(p.name) + pnJosa + ' ' + esc(C.expertFor(key).title) + ' 선생이 처음부터 끝까지 맡습니다.</p></div>' +
      '<div class="expert-one">' + expertCard(key) + '</div></section>';

    var snPr = CONFIG.PRICING.snack.price;
    html += '<section class="block"><div class="price-card">' +
      '<div class="pc-line"><b>한 장 ' + won(snPr) + '</b><span>→ 전체 ' + won(pr.price) + '</span></div>' +
      '<p class="pc-sub">한 번만 결제 · 한 장씩 펼친 만큼 전체에서 전액 차감</p>' +
      '<p class="pc-note">첫 네 장은 그냥 보여 드립니다. 다섯째 장부터는 말린 두루마리로 봉인되어 있고, 05~11장 중 원하는 한 장을 골라 ' + won(snPr) + '에 펼치거나 남은 장을 한 번에 ' + won(pr.price) + '에 펼칩니다. ' +
      '한 장 낸 돈은 전체 금액에서 그대로 차감됩니다(한 장 펼치면 ' + won(pr.price - snPr) + '). 내 질문에 대한 최종 직답 12장은 한 장 먼저 보기에서 빠져 있고 전체 해금에만 들어 있습니다.</p>' +
      '</div></section>';

    /* 목차 — 실제 화면과 같은 순서: 공통 첫 네 장 → 이 상품 본편(5장부터) */
    var fChs = chs.slice(0, free), paidChs = chs.slice(free);
    html += '<section class="block"><div class="block-head"><h2>' + pr.chapters + '장 구성</h2>' +
      '<p>첫 네 장은 그냥 보여 드려요 — ' + esc(p.name) + '마다 다른 네 장입니다(유형 · 반복 버릇 · 상황별 반응 · 지금 막힌 자리).<br>' +
      pad2(free + 1) + '~' + pad2(pr.chapters) + '장은 ' + esc(p.name) + ' 본편 ' + paidChs.length + '장으로, 한 장씩 ' + won(snPr) + '에 펼치거나 전부 ' + won(pr.price) + '에 펼칩니다.</p></div>' +
      '<ul class="toc">' +
      '<li class="toc-head"><span>첫 네 장 · ' + pad2(1) + '~' + pad2(free) + '장</span><em>그냥 보여 드려요 · 무료</em></li>' +
      fChs.map(function (c, i) {
        return '<li class="is-free"><span class="toc-no">' + pad2(i + 1) + '</span>' +
          '<span class="toc-t">' + esc(c[0]) + '</span><span class="toc-p">' + esc(c[1]) + '</span>' +
          '<span class="toc-badge">열림</span></li>';
      }).join('') +
      '<li class="toc-head"><span>' + esc(p.name) + ' 본편 · ' + pad2(free + 1) + '~' + pad2(pr.chapters) + '장</span><em>한 장 ' + won(snPr) + ' · 전부 ' + won(pr.price) + '</em></li>' +
      paidChs.map(function (c, i) {
        return '<li class="is-locked"><span class="toc-no">' + pad2(free + i + 1) + '</span>' +
          '<span class="toc-t">' + esc(c[0]) + '</span><span class="toc-p">' + esc(c[1]) + '</span>' +
          '<span class="toc-badge">封</span></li>';
      }).join('') + '</ul></section>';

    html += '<section class="block"><div class="block-head"><h2>이렇게 진행됩니다</h2></div><ol class="flow">' +
      '<li><b>이름·생년월일 여섯 자리</b><span>태어난 시간을 몰라도 됩니다.</span></li>' +
      '<li><b>만세력 세우기</b><span>연·월·일·시 네 기둥과 오행을 계산합니다.</span></li>' +
      '<li><b>첫 네 장은 그냥 보여 드려요</b><span>이어지는 장은 한 번만 결제합니다.</span></li></ol></section>';

    html += '<section class="block"><div class="block-head"><h2>가격 비교</h2></div>' + anchorBars(key) + '</section>';
    html += '<section class="block"><div class="block-head"><h2>자주 묻는 것</h2></div><ul class="faq">' +
      '<li><b>' + esc(p.name) + ' — 무엇을 봅니까?</b><p>' + esc(p.lpSub) + ' ' + pr.chapters + '장으로 나눠 읽습니다.</p></li>' +
      '<li><b>어디까지 그냥 볼 수 있습니까?</b><p>01~04장(유형 · 반복 버릇 · 상황별 반응 · 지금 막힌 자리)은 그냥 보여 드립니다. 05~12장은 봉인된 두루마리로 보이고, 05~11장 중 원하는 한 장을 골라 ' + won(snPr) + '에 펼치거나 남은 장을 전부 ' + won(pr.price) + '에 펼칩니다. 한 장 낸 돈은 전체 금액에서 전액 차감되고, 질문에 대한 최종 직답 12장은 전체 해금에만 들어 있습니다.</p></li>' +
      '<li><b>AI가 씁니까?</b><p>사주명리학 원리로 계산하고, 그 계산을 AI로 문장화합니다. 계산 자체는 만세력 엔진이 합니다.</p></li>' +
      '</ul></section>';

    /* v19 — 상품 상세 고지: 제공 시점·이용 기간·차감·청약철회 (PG 심사 요건) */
    html += '<section class="block"><div class="block-head"><h2>결제·제공 안내</h2></div>' +
      '<div class="notice">' +
      '<p><b>제공 시점</b> 결제가 끝나면 잠긴 장이 바로 열립니다. 따로 기다리는 시간은 없습니다.</p>' +
      '<p><b>이용 기간</b> 한 번 열면 계속 읽을 수 있습니다. 다만 열람 기록은 쓰고 계신 기기의 브라우저에 남으므로, 기록을 지우거나 기기를 바꾸면 다시 결제해야 합니다.</p>' +
      '<p><b>금액</b> 한 장 ' + won(snPr) + '(05~11장 중 한 장) · 전체 ' + won(pr.price) + '(한 장 낸 돈은 전체 금액에서 전액 차감). 질문에 대한 최종 직답 12장은 전체 해금에만 포함이며 따로 팔지 않습니다. 맞춤 부적 ' + won(CONFIG.PRICING.talisman.price) + '은 해금과 별개인 기념품입니다.</p>' +
      '<p><b>결제 수단</b> 신용·체크카드</p>' +
      '</div></section>';

    html += footHtml();
    host.innerHTML = html;
    anim();
  }

  /* ---------------------------------------------------------
     8. 채팅형 입력 퍼널
     --------------------------------------------------------- */
  var HOURS = [
    ['자', '23:30~01:29', 0], ['축', '01:30~03:29', 2], ['인', '03:30~05:29', 4], ['묘', '05:30~07:29', 6],
    ['진', '07:30~09:29', 8], ['사', '09:30~11:29', 10], ['오', '11:30~13:29', 12], ['미', '13:30~15:29', 14],
    ['신', '15:30~17:29', 16], ['유', '17:30~19:29', 18], ['술', '19:30~21:29', 20], ['해', '21:30~23:29', 22]
  ];
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  /* v10 — 카톡형 연출.
     말풍선을 한 번에 그리지 않고 '입력 중…' 뒤에 한 줄씩 올린다.
     타이머는 화면을 다시 그릴 때마다 chatStop()으로 끊어, 겹쳐 도는 일이 없게 한다. */
  var CHAT = { timers: [], token: 0, skip: null, react: '' };
  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { REDUCED = false; }

  function chatStop() {
    CHAT.token++;
    CHAT.timers.forEach(function (tm) { clearTimeout(tm); });
    CHAT.timers = [];
    CHAT.skip = null;
  }
  function chatWait(fn, ms) {
    var tk = CHAT.token;
    CHAT.timers.push(setTimeout(function () { if (tk === CHAT.token) fn(); }, ms));
  }
  function bubbleEl(t, text) {
    var row = document.createElement('div');
    row.className = 'brow';
    row.innerHTML = '<img class="avatar" src="' + (t.avatar || t.img) + '" alt=""><div class="bubble">' + esc(text) + '</div>';
    return row;
  }
  function typingEl(t) {
    var row = document.createElement('div');
    row.className = 'brow is-typing';
    row.innerHTML = '<img class="avatar" src="' + (t.avatar || t.img) + '" alt=""><div class="bubble typ" aria-label="입력 중"><i></i><i></i><i></i></div>';
    return row;
  }
  function showPanel(log, ask, p) {
    $$('.is-typing', log).forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    var el = document.createElement('div');
    el.className = 'ask-panel is-in';
    el.id = 'ask-panel';
    el.innerHTML = askPanel(ask, p);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    bindAsk(ask, p);
  }
  /* 남은 말풍선을 한 번에 (되돌아보기·모션 줄이기·화면 두드려 건너뛰기) */
  function flushLog(log, t, ask, p, plan, from) {
    for (var k = from; k < plan.length; k++) {
      if (plan[k].kind === 'b') log.appendChild(bubbleEl(t, plan[k].text));
      else showPanel(log, ask, p);
    }
    log.scrollTop = log.scrollHeight;
  }
  /* 한 줄씩 — 점(입력 중) → 말풍선 → 잠깐 쉼, 마지막에 입력 패널 */
  function playLog(log, t, ask, p, plan) {
    var i = 0, done = false;
    CHAT.skip = function () {
      if (done) return;
      done = true;
      var from = i;
      i = plan.length;
      chatStop();
      flushLog(log, t, ask, p, plan, from);
    };
    function next() {
      if (done) return;
      if (i >= plan.length) { done = true; CHAT.skip = null; return; }
      var item = plan[i++];
      var row = typingEl(t);
      log.appendChild(row);
      log.scrollTop = log.scrollHeight;
      if (item.kind === 'b') {
        var wait = Math.max(380, Math.min(780, 300 + String(item.text).length * 17));
        chatWait(function () {
          if (row.parentNode) row.parentNode.removeChild(row);
          log.appendChild(bubbleEl(t, item.text));
          log.scrollTop = log.scrollHeight;
          chatWait(next, 170);
        }, wait);
      } else {
        chatWait(function () {
          if (row.parentNode) row.parentNode.removeChild(row);
          showPanel(log, ask, p);
          next();
        }, 420);
      }
    }
    next();
  }
  /* 답을 보낸 뒤 짧은 맞장구 한 줄 — 대사는 content.js의 expert.react에 둔다 */
  function reactLine(id) {
    var t = C.expertFor(STATE.menu);
    var r = t.react && t.react[id];
    if (!r) return '';
    return String(r).replace(/\{name\}/g, STATE.name || '');
  }

  /* 2026-12-18 — 상황 선택 도우미
     · situ.before === 'partner' 인 종목(연애운)은 마음의 자리를 먼저 묻는다
     · situ.noPartnerIdx 에 든 선택(솔로)은 상대 생년월일·시각 단계를 자동으로 건너뛴다
     · situ.multi 가 2 이상이면 두 개까지 고르는 토글 (재물운·신년운세) */
  function situNoPartner(p) {
    if (!p || !p.situ || !p.situ.noPartnerIdx) return false;
    var v = STATE.situ[p.situ.key];
    return typeof v === 'number' && p.situ.noPartnerIdx.indexOf(v) >= 0;
  }
  function situCrush(p) {
    if (!p || !p.situ || !p.situ.crushIdx) return false;
    var v = STATE.situ[p.situ.key];
    return typeof v === 'number' && p.situ.crushIdx.indexOf(v) >= 0;
  }
  function situMulti(p) { return (p && p.situ && p.situ.multi) || 0; }
  function situArr(p) {
    var v = p && p.situ ? STATE.situ[p.situ.key] : undefined;
    if (Array.isArray(v)) return v.slice();
    return typeof v === 'number' ? [v] : [];
  }
  function situOptionsByState(p) {
    if (p.qChipsSolo && situNoPartner(p)) return p.qChipsSolo;
    if (p.qChipsCrush && situCrush(p)) return p.qChipsCrush;
    return p.qChips || [];
  }

  function buildAsks() {
    var p = C.PRODUCTS[STATE.menu], t = C.expertFor(STATE.menu), a = t.ask;
    /* v44 — 저장된 내 사주가 있으면 이름·성별·생년월일·시간은 ‘확인 1회’로 건너뛴다 */
    var asks = [];
    if (STATE.reuse) asks.push({ id: 'profile', bubbles: ['지난번에 넣어 주신 사주 그대로 이어서 볼게요. 바뀐 게 없으면 그대로 펴면 돼요.'] });
    asks = asks.concat([
      { id: 'name', bubbles: [t.hello[0], t.hello[1], a.name] },
      { id: 'gender', bubbles: [a.gender] },
      { id: 'birth', bubbles: [a.birth] },
      { id: 'hour', bubbles: [a.hour] }
    ]);
    var situBubble = p.situ.ask || (p.situ.label + '?');
    var situBefore = p.situ.before === 'partner';
    if (situBefore) asks.push({ id: 'situ', bubbles: [situBubble] });
    if (p.partner) {
      asks.push({ id: 'partner', bubbles: [a.partner] });
      /* 상대 생시 — 단계 수가 튀지 않도록 목록에는 늘 넣고, 상대를 건너뛰면 답한 것으로 친다 */
      asks.push({ id: 'phour', bubbles: [a.phour] });
    }
    asks.push({ id: 'question', bubbles: [a.question] });
    if (!situBefore) asks.push({ id: 'situ', bubbles: [situBubble] });
    asks.push({ id: 'confirm', bubbles: [a.confirm] });
    return asks;
  }
  /* 상황 질문 — 캐릭터 어미만 갈아 끼운다 */
  function situAsk(char, label) {
    if (char === 'seobang') {
      if (/건$/.test(label)) return label + '가요?';
      if (/는$/.test(label)) return label + '요?';
      return label + '요?';
    }
    return label + '?';
  }
  function answered(id) {
    var p = C.PRODUCTS[STATE.menu];
    if (id === 'profile') return !!STATE.profileOk;
    if (id === 'name') return !!STATE.name;
    if (id === 'gender') return STATE.genderSet;
    if (id === 'birth') return !!(STATE.y && STATE.m && STATE.d);
    if (id === 'hour') return STATE.hourSet;
    if (id === 'partner') return situNoPartner(p) || STATE.partner.set || STATE.partner.skipped;
    if (id === 'phour') return situNoPartner(p) || !STATE.partner.set || STATE.partner.skipped || !!STATE.partner.hourSet;
    if (id === 'question') return STATE.questionSet;
    if (id === 'situ') return !!STATE.situSet;
    return false;
  }
  function answerText(id) {
    var p = C.PRODUCTS[STATE.menu];
    if (id === 'profile') return '지난번 사주 그대로';
    if (id === 'name') return esc(STATE.name);
    if (id === 'gender') return STATE.gender === 'm' ? '남자' : '여자';
    if (id === 'birth') return dateStr(STATE.y, STATE.m, STATE.d) + (STATE.cal === 'lunar' ? ' 음력' + (STATE.leap ? ' 윤달' : '') : ' 양력');
    if (id === 'hour') return STATE.hourSet ? (STATE.hour === null ? '태어난 시간 모름' : hourLabel(STATE.hour) + (STATE.hourAcc === 'approx' ? ' · 대략' : '')) : '';
    if (id === 'partner') {
      if (situNoPartner(p)) return '솔로 · 상대 없이 내 사주만';
      return STATE.partner.skipped ? '상대 정보 없이 내 사주만' : (STATE.partner.raw ? partnerLabel() : '');
    }
    if (id === 'phour') return STATE.partner.hourSet ? (STATE.partner.hour === null ? '시간 모름' : hourLabel(STATE.partner.hour)) : '';
    if (id === 'question') return STATE.questionSet ? (STATE.question ? esc(STATE.question) : '질문 없이 보기') : '';
    if (id === 'situ') {
      if (situMulti(p) > 1) {
        var arr = situArr(p);
        return arr.filter(function (i) { return p.situ.opts[i]; }).map(function (i) { return p.situ.opts[i]; }).join(' · ');
      }
      var v = STATE.situ[p.situ.key];
      return v === undefined ? '' : p.situ.opts[v];
    }
    return '';
  }
  function hourLabel(h) {
    for (var i = 0; i < HOURS.length; i++) if (HOURS[i][2] === h) return HOURS[i][0] + '시 (' + HOURS[i][1] + ')';
    return '모름';
  }
  function partnerLabel() {
    return '상대 · ' + dateStr(STATE.partner.y, STATE.partner.m, STATE.partner.d);
  }
  /* 상대 생시 — 모르거나 안 골랐으면 null (엔진은 시주를 비우고 세 기둥으로 읽는다) */
  function pHourValue() {
    return STATE.partner.hourSet && typeof STATE.partner.hour === 'number' ? STATE.partner.hour : null;
  }
  function clearAnswer(id) {
    if (id === 'profile') { STATE.profileOk = false; }
    if (id === 'name') { STATE.name = ''; STATE.nameError = ''; }
    if (id === 'gender') { STATE.genderSet = false; }
    if (id === 'birth') { STATE.y = STATE.m = STATE.d = null; STATE.birthRaw = ''; }
    if (id === 'hour') { STATE.hourSet = false; STATE.hour = null; STATE.hourAcc = 'exact'; }
    if (id === 'partner') { STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false }; }
    if (id === 'phour') { STATE.partner.hourSet = false; STATE.partner.hour = null; }
    if (id === 'question') { STATE.questionSet = false; STATE.question = ''; STATE.questionNote = ''; STATE.qError = ''; }
    if (id === 'situ') { STATE.situSet = false; STATE.situ = {}; }
  }

  function renderChat() {
    chatStop();
    var p = C.PRODUCTS[STATE.menu], t = C.expertFor(STATE.menu);
    var asks = buildAsks();
    var ci = -1;
    for (var i = 0; i < asks.length; i++) { if (!answered(asks[i].id)) { ci = i; break; } }
    if (ci === -1) ci = asks.length - 1;
    /* 솔로처럼 건너뛰는 단계는 진행 표시(예: 5/7)에서도 빠진다 */
    /* v44 — 저장된 사주 재사용 중에는 이미 답한 이름·성별·생년월일·시간을 진행 단계에서 뺀다(확인 1회 + 상황·질문) */
    var steps = asks.filter(function (a) {
      if (situNoPartner(p) && (a.id === 'partner' || a.id === 'phour')) return false;
      if (STATE.reuse && (a.id === 'name' || a.id === 'gender' || a.id === 'birth' || a.id === 'hour')) return false;
      return true;
    });
    var ciV = steps.indexOf(asks[ci]);
    if (ciV < 0) ciV = steps.length - 1;
    var host = $('#view-chat');
    var total = steps.length;
    var html = '';

    html += '<header class="subbar"><button type="button" class="icon-btn" data-chat-back aria-label="뒤로">←</button>' +
      '<div class="steps">' + steps.map(function (a, i) { return '<i class="' + (i <= ciV ? 'is-on' : '') + '"></i>'; }).join('') + '</div>' +
      '<span class="step-count">' + Math.min(ciV + 1, total) + ' / ' + total + '</span></header>' +
      '<div class="pbar"><i style="width:' + Math.round((ciV + 1) / total * 100) + '%"></i></div>';

    html += '<div class="chat"><div class="chat-head"><span class="chat-prod">' + esc(p.name) + '</span>' +
      '<span class="chat-who"><img src="' + (t.avatar || t.img) + '" alt=""><b>' + esc(t.name) + '</b></span></div>';
    html += '<div class="chat-log" id="chat-log"><div class="chat-fill"></div></div></div>';
    host.innerHTML = html;

    var log = $('#chat-log');
    if (!log) return true;

    /* 지나온 묻고 답한 것 — 이미 한 대화라 한 번에 그린다 */
    for (var j = 0; j < ci; j++) {
      var a = asks[j];
      if (situNoPartner(p) && (a.id === 'partner' || a.id === 'phour')) continue;
      if (a.id === 'phour' && (!STATE.partner.set || STATE.partner.skipped)) continue;
      log.appendChild(bubbleEl(t, a.bubbles[a.bubbles.length - 1]));
      var row = document.createElement('div');
      row.className = 'arow';
      row.innerHTML = '<button type="button" class="achip" data-edit="' + a.id + '">' + (answerText(a.id) || '건너뜀') + '<u>수정</u></button>';
      log.appendChild(row);
    }
    log.scrollTop = log.scrollHeight;

    /* 지금 묻는 것 — 맞장구 한 줄(있으면) → 말풍선들 → 입력 패널 */
    var plan = [];
    if (CHAT.react) { plan.push({ kind: 'b', text: CHAT.react }); CHAT.react = ''; }
    asks[ci].bubbles.forEach(function (b) { plan.push({ kind: 'b', text: b }); });
    plan.push({ kind: 'panel' });

    /* v44 — 저장된 사주로 다시 들어올 때(두 번째 주제부터)는 타이핑 대기 없이 바로 */
    if (REDUCED || STATE.reuse) flushLog(log, t, asks[ci], p, plan, 0);
    else playLog(log, t, asks[ci], p, plan);
    return true;
  }

  /* 입력 패널만 다시 그린다 — 말풍선을 다시 틀지 않고, 입력값과 포커스를 유지한다 */
  function redrawAskPanel(ask, p) {
    var host = $('#ask-panel'); if (!host) return;
    host.innerHTML = askPanel(ask, p);
    bindAsk(ask, p);
  }
  function askById(id) {
    var asks = buildAsks();
    for (var i = 0; i < asks.length; i++) if (asks[i].id === id) return asks[i];
    return asks[0];
  }

  function askPanel(ask, p) {
    if (ask.id === 'profile') {
      var pr = profileSummary();
      return '<div class="panel v44-profile"><div class="v44-prof-card">' +
        '<span class="v44-prof-k">저장된 내 사주</span>' +
        '<b class="v44-prof-name">' + esc(pr.name || '이름 없음') + '</b>' +
        '<p class="v44-prof-line">' + esc(pr.line) + '</p></div>' +
        '<p class="hint">이 사주 그대로 이어서 볼게요. 바뀐 게 없으면 그대로 펴면 돼요.</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-profile-ok>이 사주로 볼게요</button>' +
        '<button type="button" class="cta cta-ghost cta-sm" data-profile-edit>다시 입력할게요</button></div>';
    }
    if (ask.id === 'name') {
      return '<div class="panel"><input type="text" id="in-name" class="text-in" maxlength="12" placeholder="이름 또는 닉네임" autocomplete="off" value="' + esc(STATE.name) + '" enterkeyhint="done">' +
        (STATE.nameError ? '<p class="hint is-err" id="name-err" role="alert">' + esc(STATE.nameError) + '</p>' : '') +
        '<button type="button" class="cta cta-main cta-sm" data-next="name">말하겠습니다</button></div>';
    }
    if (ask.id === 'gender') {
      return '<div class="panel"><div class="pick2"><button type="button" data-gender="f" class="' + (STATE.genderSet && STATE.gender === 'f' ? 'is-on' : '') + '">여자</button>' +
        '<button type="button" data-gender="m" class="' + (STATE.genderSet && STATE.gender === 'm' ? 'is-on' : '') + '">남자</button></div></div>';
    }
    if (ask.id === 'birth') {
      return '<div class="panel">' +
        '<input type="text" id="in-birth" class="text-in num" inputmode="numeric" maxlength="8" placeholder="960503" autocomplete="off" value="' + esc(STATE.birthRaw) + '" enterkeyhint="done">' +
        '<div class="seg seg-sm" data-cal><button type="button" data-cal-val="solar" class="' + (STATE.cal === 'solar' ? 'is-on' : '') + '">양력</button>' +
        '<button type="button" data-cal-val="lunar" class="' + (STATE.cal === 'lunar' ? 'is-on' : '') + '">음력</button></div>' +
        '<label class="check is-hidden" id="leap-wrap"><input type="checkbox" id="in-leap"><span>윤달입니다</span></label>' +
        '<p class="hint" id="birth-echo">예: 1996년 5월 3일 → 960503. 분석에만 사용합니다.</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-next="birth">다음</button></div>';
    }
    if (ask.id === 'hour') {
      /* v38 — 출생 시간을 얼마나 정확히 아는지 먼저 구분한다(정확히 / 대략 / 몰라요) */
      var acc = STATE.hourAcc || 'exact';
      var hacc = '<div class="seg seg-sm v38-hacc" role="group" aria-label="태어난 시각을 얼마나 정확히 아세요?">' +
        '<button type="button" data-hacc="exact" class="' + (acc === 'exact' ? 'is-on' : '') + '">정확히</button>' +
        '<button type="button" data-hacc="approx" class="' + (acc === 'approx' ? 'is-on' : '') + '">대략</button>' +
        '<button type="button" data-hacc="none" class="' + (acc === 'none' ? 'is-on' : '') + '">몰라요</button></div>';
      if (acc === 'none') return '<div class="panel">' + hacc + '</div>';
      return '<div class="panel">' + hacc + '<div class="hour-grid">' +
        HOURS.map(function (h) {
          return '<button type="button" data-hour="' + h[2] + '"' + (STATE.hourSet && STATE.hour === h[2] ? ' class="is-on"' : '') + '><b>' + h[0] + '시</b><em>' + h[1] + '</em></button>';
        }).join('') +
        '</div>' + (acc === 'approx' ? '<p class="hint">대략 맞으면 가장 가까운 시를 골라 주세요. 경계 시간이면 시주가 한 칸 달라질 수 있다고 봅니다.</p>' : '') + '</div>';
    }
    if (ask.id === 'partner') {
      var skipLabel = p.partnerSkip || '상대 정보 없이 내 사주만 보기';
      var alt = p.partnerAlt ? '<button type="button" class="cta cta-ghost" data-switch="' + esc(p.partnerAlt.key) + '">' + esc(p.partnerAlt.label) + '</button>' : '';
      return '<div class="panel">' +
        '<input type="text" id="in-partner" class="text-in num" inputmode="numeric" maxlength="8" placeholder="상대 생년월일 6자리" autocomplete="off" value="' + esc(STATE.partner.raw) + '" enterkeyhint="done">' +
        '<p class="hint" id="partner-echo">모르시면 아래 버튼을 누르십시오 · 그 사람 원국 없이 내 사주만 봅니다</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-next="partner">다음</button>' +
        '<button type="button" class="cta cta-ghost" data-skip="partner">' + esc(skipLabel) + '</button>' + alt + '</div>';
    }
    if (ask.id === 'phour') {
      return '<div class="panel"><div class="hour-grid">' +
        HOURS.map(function (h) {
          return '<button type="button" data-phour="' + h[2] + '"' + (STATE.partner.hourSet && STATE.partner.hour === h[2] ? ' class="is-on"' : '') + '><b>' + h[0] + '시</b><em>' + h[1] + '</em></button>';
        }).join('') +
        '<button type="button" class="hour-none" data-phour="none"' + (STATE.partner.hourSet && STATE.partner.hour === null ? ' class="is-on"' : '') + '><b>모름</b><em>그 사람 시주 없이</em></button>' +
        '</div><p class="hint">모르셔도 됩니다. 모름을 누르면 그 사람 시주를 비우고 두 원국을 겹칩니다.</p></div>';
    }
    if (ask.id === 'question') {
      var chips = situOptionsByState(p);
      var qEx = chips[0] || '지금 가장 궁금한 것';
      return '<div class="panel"><textarea id="in-q" class="text-in" rows="2" maxlength="80" placeholder="예: ' + esc(qEx) + '">' + esc(STATE.question) + '</textarea>' +
        (STATE.qError ? '<p class="hint is-err" id="q-err" role="alert">' + esc(STATE.qError) + '</p>' : '') +
        '<div class="chip-row chip-row-left">' + chips.map(function (q) { return '<button type="button" class="chip chip-btn" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="cta cta-main cta-sm" data-next="question">다음</button>' +
        '<button type="button" class="cta cta-ghost" data-skip="question">질문 없이 보기</button></div>';
    }
    if (ask.id === 'situ') {
      var multi = situMulti(p);
      if (multi > 1) {
        var sel = situArr(p);
        return '<div class="panel">' +
          '<p class="hint situ-hint">' + esc(p.situ.hint || '해당되는 걸 골라 주세요. ' + (multi === 2 ? '두 개까지' : multi + '개까지') + ' 돼요.') + '</p>' +
          '<div class="pick-wrap pick-multi">' + p.situ.opts.map(function (o, i) {
            var at = sel.indexOf(i), on = at >= 0, dim = !on && sel.length >= multi;
            return '<button type="button" data-situ="' + i + '" class="' + (on ? 'is-on ' : '') + (dim ? 'is-dim' : '') + '"' + (dim ? ' aria-disabled="true"' : '') + '>' +
              (on ? '<span class="pk-ord">' + (at === 0 ? '주된 것' : '함께') + '</span>' : '') + esc(o) + '</button>';
          }).join('') + '</div>' +
          '<button type="button" class="cta cta-main cta-sm" data-next="situ"' + (sel.length ? '' : ' disabled') + '>' + (sel.length ? '다음' : '하나 이상 골라 주세요') + '</button>' +
          '</div>';
      }
      return '<div class="panel"><div class="pick-wrap">' + p.situ.opts.map(function (o, i) {
        return '<button type="button" data-situ="' + i + '"' + (STATE.situ[p.situ.key] === i ? ' class="is-on"' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div></div>';
    }
    /* confirm */
    return '<div class="panel">' +
      (STATE.questionNote ? '<p class="hint is-note" id="q-note">' + esc(STATE.questionNote) + '</p>' : '') +
      '<div class="summary">' + summaryChips() + '</div>' +
      '<p class="fine">입력한 정보는 사주를 세우는 데만 씁니다.</p>' +
      '<button type="button" class="cta cta-main" data-cast>사주 펴고 다음 궁금증 열기</button></div>';
  }

  function summaryChips() {
    var p = C.PRODUCTS[STATE.menu];
    var rows = [
      ['name', '이름', answerText('name')],
      ['gender', '성별', answerText('gender')],
      ['birth', '생년월일', answerText('birth')],
      ['hour', '시간', answerText('hour')]
    ];
    if (p.partner && !situNoPartner(p)) rows.push(['partner', '상대', answerText('partner')]);
    if (p.partner && !situNoPartner(p) && STATE.partner.set && !STATE.partner.skipped) rows.push(['phour', '상대 시간', answerText('phour')]);
    rows.push(['question', '질문', answerText('question') || '없음']);
    rows.push(['situ', '상황', answerText('situ')]);
    return '<div class="sm-grid">' + rows.map(function (r) {
      return '<button type="button" class="sm-row" data-edit="' + r[0] + '"><span class="sm-k">' + r[1] + '</span><span class="sm-v">' + (r[2] || '—') + '</span></button>';
    }).join('') + '</div>';
  }

  function bindAsk(ask, p) {
    var host = $('#ask-panel');
    if (!host) return;
    var t = C.expertFor(STATE.menu);
    if (ask.id === 'name') {
      var n = $('#in-name');
      n.addEventListener('input', function () {
        STATE.name = n.value;
        if (STATE.nameError) {
          STATE.nameError = '';
          var er = $('#name-err'); if (er && er.parentNode) er.parentNode.removeChild(er);
        }
      });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter') commitName(); });
      n.focus();
    }
    if (ask.id === 'birth') {
      var b = $('#in-birth');
      b.addEventListener('input', onBirthInput);
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') commitBirth(); });
      onBirthInput();
      $$('[data-cal-val]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          STATE.cal = btn.getAttribute('data-cal-val');
          $$('[data-cal-val]', host).forEach(function (x) { x.classList.toggle('is-on', x === btn); });
          onBirthInput();
        });
      });
      var lp = $('#in-leap');
      lp.addEventListener('change', function () { STATE.leap = lp.checked; });
      b.focus();
    }
    if (ask.id === 'hour') {
      $$('[data-hacc]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-hacc');
          STATE.hourAcc = v;
          if (v === 'none') { STATE.hourSet = true; STATE.hour = null; renderChat(); return; }
          if (STATE.hourSet && STATE.hour === null) STATE.hourSet = false;
          redrawAskPanel(ask, p);
        });
      });
      $$('[data-hour]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-hour');
          STATE.hourSet = true;
          STATE.hour = v === 'none' ? null : +v;
          if (STATE.hourAcc !== 'approx') STATE.hourAcc = 'exact';
          renderChat();
        });
      });
    }
    if (ask.id === 'phour') {
      $$('[data-phour]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-phour');
          STATE.partner.hourSet = true;
          STATE.partner.hour = v === 'none' ? null : +v;
          CHAT.react = reactLine(v === 'none' ? 'phourNone' : 'phour');
          renderChat();
        });
      });
    }
    if (ask.id === 'partner') {
      var pi = $('#in-partner');
      pi.addEventListener('input', function () {
        var r = readSixInput(pi);
        STATE.partner.raw = r.six;
        var echo = $('#partner-echo');
        var d = parseSix(STATE.partner.raw);
        echo.textContent = (r.fixed ? '여덟 자리를 여섯 자리로 맞췄습니다. ' : '') + (d ? ('상대 · ' + d.y + '.' + pad2(d.m) + '.' + pad2(d.d) + ' 로 봅니다.') : '모르시면 아래 버튼을 누르십시오. 두 사람 원국 없이 내 사주만 읽습니다.');
      });
      pi.addEventListener('keydown', function (e) { if (e.key === 'Enter') commitPartner(); });
      pi.focus();
    }
    if (ask.id === 'question') {
      var q = $('#in-q');
      function clearQErr() {
        if (!STATE.qError) return;
        STATE.qError = '';
        var er = $('#q-err'); if (er && er.parentNode) er.parentNode.removeChild(er);
      }
      $$('[data-q]', host).forEach(function (chip) {
        chip.addEventListener('click', function () { q.value = chip.getAttribute('data-q'); STATE.question = q.value; clearQErr(); });
      });
      q.addEventListener('input', function () { STATE.question = q.value; clearQErr(); });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitQuestion(); } });
      q.focus();
    }
    if (ask.id === 'situ') {
      var multi = situMulti(p);
      if (multi > 1) {
        $$('[data-situ]', host).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = +btn.getAttribute('data-situ');
            var arr = situArr(p);
            var at = arr.indexOf(idx);
            if (at >= 0) arr.splice(at, 1);
            else if (arr.length >= multi) { toast('두 개까지 고를 수 있어요. 가장 큰 것부터 골라 주세요'); return; }
            else arr.push(idx);
            STATE.situ = {}; STATE.situ[p.situ.key] = arr;
            STATE.situSet = false;
            redrawAskPanel(ask, p);
          });
        });
        return;
      }
      $$('[data-situ]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = +btn.getAttribute('data-situ');
          STATE.situ = {}; STATE.situ[p.situ.key] = idx;
          STATE.situSet = true;
          if (p.situ.noPartnerIdx && p.situ.noPartnerIdx.indexOf(idx) >= 0) {
            /* 솔로 — 상대 단계를 비운다. 상대 생년월일을 묻지 않고 내 사주만으로 본다 */
            STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false };
            if (p.situ.reactSolo) CHAT.react = p.situ.reactSolo;
          }
          renderChat();
        });
      });
    }
  }

  function parseSix(raw) {
    if (!/^\d{6}$/.test(raw)) return null;
    var yy = +raw.slice(0, 2), mm = +raw.slice(2, 4), dd = +raw.slice(4, 6);
    var y = yy >= 30 ? 1900 + yy : 2000 + yy;
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    var dt = new Date(y, mm - 1, dd);
    if (dt.getFullYear() !== y || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
    return { y: y, m: mm, d: dd, yy: yy };
  }
  /* 생년월일 입력창 — 여덟 자리(19960503)를 붙여넣어도 여섯 자리로 바로 맞춰 준다 */
  function readSixInput(el) {
    var dg = String(el.value || '').replace(/\D/g, '').slice(0, 8);
    if (dg.length === 8) {
      var six = /^(19|20)/.test(dg) ? dg.slice(2) : dg.slice(0, 6);
      el.value = six;
      return { six: six, fixed: true };
    }
    return { six: dg.length > 6 ? dg.slice(0, 6) : dg, fixed: false };
  }
  function onBirthInput() {
    var el = $('#in-birth'); if (!el) return;
    var r = readSixInput(el);
    var raw = r.six;
    STATE.birthRaw = raw;
    var echo = $('#birth-echo');
    var leapWrap = $('#leap-wrap');
    var d = parseSix(raw);
    if (!d) {
      echo.textContent = r.fixed
        ? '여덟 자리를 여섯 자리로 맞췄습니다. 예: 1996년 5월 3일 → 960503.'
        : '예: 1996년 5월 3일 → 960503 · 여덟 자리 붙여넣기 가능 · 분석에만 사용';
      echo.classList.remove('is-ok');
      if (leapWrap) leapWrap.classList.add('is-hidden');
      return;
    }
    var lunarOk = !!E.LUNAR[String(d.y)];
    var canLunar = STATE.cal === 'lunar' && lunarOk && E.hasLeapMonth(d.y, d.m);
    if (leapWrap) leapWrap.classList.toggle('is-hidden', !canLunar);
    if (!canLunar) { STATE.leap = false; var cb = $('#in-leap'); if (cb) cb.checked = false; }
    var z = ZODIAC[((d.y - 4) % 12 + 12) % 12];
    echo.textContent = (r.fixed ? '여덟 자리를 여섯 자리로 맞췄습니다. ' : '') + d.y + '년생 ' + z + '띠 · ' + dateStr(d.y, d.m, d.d) + (STATE.cal === 'lunar' ? ' 음력' : ' 양력') + ' — 좋습니다, 계속 진행하겠습니다.';
    echo.classList.add('is-ok');
  }
  function commitName() {
    var el = $('#in-name');
    var v = el ? el.value : STATE.name;
    var g = C.guardName(v);
    if (!g.ok) {
      STATE.nameError = g.message;
      STATE.name = String(v || '').slice(0, 12);
      redrawAskPanel(askById('name'), C.PRODUCTS[STATE.menu]);
      return;
    }
    STATE.nameError = '';
    STATE.name = g.text;
    CHAT.react = reactLine('name');
    renderChat();
  }
  function commitBirth() {
    var d = parseSix(STATE.birthRaw);
    if (!d) { toast('생년월일 여섯 자리를 정확히 입력해 주십시오 (예: 960503)'); return; }
    if (d.y < 1930 || d.y > 2026) { toast('1930년 이후 출생만 볼 수 있습니다'); return; }
    if (STATE.cal === 'lunar') {
      if (!E.LUNAR[String(d.y)]) { toast('이 해의 음력 자료가 없습니다. 양력으로 바꿔 주십시오'); return; }
      if (!E.lunarToJdn(d.y, d.m, d.d, STATE.leap)) { toast('그 음력 날짜는 찾을 수 없습니다. 다시 확인해 주십시오'); return; }
    }
    STATE.y = d.y; STATE.m = d.m; STATE.d = d.d;
    renderChat();
  }
  function commitPartner() {
    var raw = (STATE.partner.raw || '').replace(/\D/g, '');
    var d = parseSix(raw);
    if (!d) { toast('여섯 자리로 적어 주십시오. 모르시면 아래 버튼을 누르시면 됩니다'); return; }
    STATE.partner = { raw: raw, y: d.y, m: d.m, d: d.d, set: true, skipped: false, hour: null, hourSet: false };
    CHAT.react = reactLine('partner');
    renderChat();
  }
  function commitQuestion() {
    var el = $('#in-q');
    var raw = el ? el.value : STATE.question;
    if (!String(raw || '').trim()) {
      STATE.question = ''; STATE.questionSet = true; STATE.questionNote = ''; STATE.qError = '';
      renderChat();
      return;
    }
    var g = C.guardQuestion(raw);
    if (g.action === 'block') {
      STATE.qError = g.message;
      STATE.question = String(raw).slice(0, 80);
      redrawAskPanel(askById('question'), C.PRODUCTS[STATE.menu]);
      return;
    }
    STATE.qError = '';
    if (g.action === 'fallback') {
      /* 인젝션·무의미한 입력 — 결과지에 원문을 찍지 않고 '질문 없이 보기'로 대체 */
      STATE.question = '';
      STATE.questionSet = true;
      STATE.questionNote = g.message;
      renderChat();
      return;
    }
    STATE.question = g.text;
    STATE.questionSet = true;
    STATE.questionNote = (g.action === 'mask') ? g.message : '';
    renderChat();
  }
  function commitSitu() {
    var p = C.PRODUCTS[STATE.menu];
    if (situMulti(p) > 1 && !situArr(p).length) { toast('하나라도 골라 주세요'); return; }
    STATE.situSet = true;
    renderChat();
  }

  /* ---------------------------------------------------------
     9. 만세력 연출 → 결과
     --------------------------------------------------------- */
  /* v38 — 현재 STATE로 원국을 세운다. 로딩 연출 없이 바로 결과를 열 때(openOrder)도 같이 쓴다 */
  function ctxFromState() {
    var solar = { y: STATE.y, m: STATE.m, d: STATE.d, hour: STATE.hour };
    var note = '';
    if (STATE.cal === 'lunar') {
      var jn = E.lunarToJdn(STATE.y, STATE.m, STATE.d, STATE.leap);
      if (!jn) return null;
      var s = E.jdnToDate(jn);
      solar.y = s.y; solar.m = s.m; solar.d = s.d;
      note = '음력 ' + dateStr(STATE.y, STATE.m, STATE.d) + (STATE.leap ? ' 윤달' : '') + ' → 양력 ' + dateStr(s.y, s.m, s.d);
    }
    var sj = E.makeSaju(solar);
    sj.note = note;
    BOUNDARY = (sj.flags && sj.flags.showBoundaryNote) ? E.BOUNDARY_NOTE : '';
    try { return buildContext(sj); } catch (err) { return null; }
  }
  /* v38 — '내 책장'에서 구매한 풀이를 다시 연다(로딩 연출 없이, 해금 상태 그대로) */
  function openOrder(id) {
    var rec = null;
    ordersRead().forEach(function (x) { if (x.id === id) rec = x; });
    if (!rec || !rec.input) { toast('구매 기록을 찾지 못했습니다'); return; }
    var inp = rec.input, pp = inp.partner || {};
    STATE.menu = rec.menu; STATE.lpKey = rec.menu;
    STATE.name = inp.name || ''; STATE.gender = inp.gender || 'f'; STATE.genderSet = true;
    STATE.y = inp.y; STATE.m = inp.m; STATE.d = inp.d; STATE.birthRaw = '';
    STATE.cal = inp.cal || 'solar'; STATE.leap = !!inp.leap;
    STATE.hour = (typeof inp.hour === 'number') ? inp.hour : null; STATE.hourSet = true; STATE.hourAcc = inp.hourAcc || 'exact';
    STATE.partner = { raw: '', y: pp.y || null, m: pp.m || null, d: pp.d || null, set: !!pp.set, skipped: !!pp.skipped, hour: (typeof pp.hour === 'number') ? pp.hour : null, hourSet: !!pp.hourSet };
    STATE.question = inp.question || ''; STATE.questionSet = true; STATE.questionNote = ''; STATE.qError = ''; STATE.nameError = '';
    STATE.situ = inp.situ || {}; STATE.situSet = true;
    var ctx = ctxFromState();
    if (!ctx) { toast('구매 기록을 여는 데 문제가 생겼습니다. 다시 시작해 주십시오'); return; }
    CTX = ctx; CARD_UNROLLED = false; SEL_NO = 0; JUST_OPENED = 0;
    SHARE_IDX = 0; SHARE_NAME_ON = false;
    saveCurrent(ctx);
    navigate('result');
  }
  function castSaju() {
    var ctx = ctxFromState();
    if (!ctx) { toast('계산 중 문제가 생겼습니다. 입력을 다시 확인해 주십시오.'); return; }
    profileWrite();     /* v44 — 다음 주제부터 입력 재사용 */
    var sj = ctx.sj;

    navigate('loading', { push: false });
    $$('#load-pillars .lp').forEach(function (lp) { lp.classList.remove('is-live'); });
    $$('#load-steps li').forEach(function (li) { li.classList.remove('is-done'); });
    var cells = $$('#load-pillars .lp .lp-ch');
    cells.forEach(function (el) { el.textContent = '—'; el.classList.add('is-empty'); });
    var line = $('#load-line'); if (line) line.textContent = '';
    /* 로딩 문구도 캐릭터 말투로 */
    var nd = C.narr(ctx);   /* v44 — 상황(솔로·짝사랑)별 로딩 문구 분기 */
    var cap = $('.load-cap'); if (cap) cap.textContent = nd.loadingCap;
    $$('#load-steps li').forEach(function (li, i) { if (nd.loadingSteps[i]) li.textContent = nd.loadingSteps[i]; });

    [0, 1, 2, 3].forEach(function (pi, i) {
      setTimeout(function () {
        var lp = $$('#load-pillars .lp')[pi];
        if (!lp) return;
        lp.classList.add('is-live');
        var p = sj.pillars[pi], chs = $$('.lp-ch', lp);
        if (p.s === null) { chs[0].textContent = '·'; chs[1].textContent = '·'; }
        else {
          chs[0].textContent = E.STEM[p.s]; chs[1].textContent = E.BRANCH[p.b];
          chs[0].classList.remove('is-empty'); chs[1].classList.remove('is-empty');
        }
      }, 340 + i * 380);
    });
    $$('#load-steps li').forEach(function (li, i) {
      setTimeout(function () { li.classList.add('is-done'); }, 380 + i * 380);
    });
    setTimeout(function () {
      if (line) { line.textContent = ctx.tone.first(ctx); line.classList.add('is-on'); }
    }, 2000);    setTimeout(function () {
      CTX = ctx;
      CARD_UNROLLED = false; SEL_NO = 0; JUST_OPENED = 0;
      SHARE_IDX = 0; SHARE_NAME_ON = false;
      saveCurrent(ctx);
      navigate('result');
    }, 3200);
  }

  /* ---------------------------------------------------------
     10. 결과지
     --------------------------------------------------------- */
  var CH_ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째', '열한째', '열두째', '열셋째'];
  function chOrd(no) { return (CH_ORD[no - 1] || (no + '번째')) + ' 장'; }
  function resTagText(c) {
    if (isOpen(c, 'full')) return '본편 열림';
    var nos = singleNosOf(c);
    if (!nos.length) return '첫 네 장 열림';
    return nos.length === 1 ? pad2(nos[0]) + '장 열림' : nos.length + '장 열림';
  }
  /* v29 — 유형 카드(01장) 아래 '친구는 무슨 유형?' 초대 버튼 */
  function inviteRow(c) {
    return '<div class="v29-invite">' +
      '<p class="vi-k"><b>친구는 무슨 유형일까요?</b><span>내 유형 카드를 보낸 사람도 링크로 들어오면 자기 사주를 바로 펼칠 수 있습니다.</span></p>' +
      '<button type="button" class="cta cta-sub cta-sm" data-invite-copy data-invite-url="' + esc(inviteUrl(c)) + '">친구는 무슨 유형?</button>' +
      '</div>';
  }
  /* v44 — 무료 구간 공유 권유는 04장 끝 1회만 */
  function freeSharePrompt(c) {
    var line = (C.v44 && C.v44.freeShare) ? C.v44.freeShare(c) : '';
    if (!line) return '';
    return '<div class="v44-share" id="v44-share">' +
      '<p class="v44-share-k">친구한테 보여줄 한 줄</p>' +
      '<p class="v44-share-line">“' + esc(line) + '”</p>' +
      '<button type="button" class="cta cta-sub cta-sm" data-invite-copy data-invite-url="' + esc(inviteUrl(c)) + '">친구는 무슨 유형?</button>' +
      '</div>';
  }
  function renderResult(opts) {
    opts = opts || {};
    var c = CTX, host = $('#view-result');
    /* v29 — 족자 펼침은 결과 첫 진입 한 번만(재진입·해금 재렌더 때는 완성 상태) */
    var freshEntry = !(host && host.classList.contains('is-active')) && !CARD_UNROLLED;
    var ig = c.ig;
    var html = '';

    html += '<header class="subbar subbar-result"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">' + esc(c.prod.name) + '</span><span class="tag-free" id="res-tag">' + resTagText(c) + '</span></header>';

    html += '<div id="result-body">';

    /* v12 — 결과 첫 화면은 한 장의 카드. v29: 카드 아래 결제 유도는 없다(결제 지점은 봉인 두루마리 한 곳) */
    html += resultCard(c, freshEntry);
    html += '<p class="res-say"><span class="rs-mark">書</span>' + esc(c.tone.first(c)) + '</p>';
    /* v42 — 본문 요약 영역: 사주 포인트 4개(시기·행운의 색·피할 것·잘 통하는 상대) */
    if (C.v42 && C.v42.pointsBlock) html += C.v42.pointsBlock(c);

    html += '<details class="res-more">' +
      '<summary><span>내 사주 원국 자세히 보기</span><em>' + esc(c.sjWord + ' · ' + ig.ko) + '</em></summary>' +
      '<div class="res-more-body">' + chartBlock(c) + ohaengBlock(c) + '</div></details>';

    /* 두 사람 — 상대 원국이 있을 때만 렌더 */
    if (c.hasPartner) {
      var pe = E.elOfStem(c.partner.dayStem), pe2 = E.elOfBranch(c.partner.dayBranch);
      html += '<div class="sec"><div class="sec-top"><h3>두 사람</h3><span>' + esc(c.pLabel) + '</span></div><div class="duo">' +
        '<div class="duo-card"><span class="duo-who">나</span>' +
        '<b class="duo-ch ' + c.meEl + '">' + E.STEM[c.sj.dayStem] + '</b><b class="duo-ch ' + E.elOfBranch(c.sj.dayBranch) + '">' + E.BRANCH[c.sj.dayBranch] + '</b>' +
        '<i>' + E.EL_KO[c.meEl] + ' · ' + E.EL_KO[E.elOfBranch(c.sj.dayBranch)] + '</i></div>' +
        '<div class="duo-rel"><span>' + esc(c.relLabel[0]) + '</span><em></em></div>' +
        '<div class="duo-card"><span class="duo-who">' + esc(c.pLabel) + '</span>' +
        '<b class="duo-ch ' + pe + '">' + E.STEM[c.partner.dayStem] + '</b><b class="duo-ch ' + pe2 + '">' + E.BRANCH[c.partner.dayBranch] + '</b>' +
        '<i>' + E.EL_KO[pe] + ' · ' + E.EL_KO[pe2] + '</i></div></div>' +
        '<p class="fine">' + esc(c.pBirth) + (c.partner.pillars[3].s !== null ? ' · 시주 ' + esc(E.STEM[c.partner.pillars[3].s] + E.BRANCH[c.partner.pillars[3].b]) + '까지 넣어 겹쳤습니다.' : '') + '</p>' +
        '<p class="chart-legend">' + esc(c.relLabel[1]) + '</p></div>';
    }

    /* 첫 네 장 — 무료 구간에는 결제 유도를 두지 않는다 */
    c.free = C.freeCards(c);
    html += '<div class="sec" id="free-zone">';
    var freeN = c.free.length;
    c.free.forEach(function (ch, fi) {
      var parts = String(ch.body).split('<!--more-->');
      var more = parts.slice(1).join('');
      /* v44 — 무료 4장 제목 옆 진행 표시(텍스트만) · 공유 권유는 04장 끝 1회 */
      html += '<article class="ch-card" data-ch-no="' + ch.no + '"><div class="ch-head"><span class="ch-no">' + chOrd(ch.no) + '</span>' +
        '<b class="ch-title">' + esc(ch.title) + '</b><span class="ch-prog" aria-label="무료 ' + (fi + 1) + ' / ' + freeN + '">' + (fi + 1) + '/' + freeN + '</span></div>' +
        '<p class="ch-sub">' + esc(ch.sub) + '</p><div class="ch-body">' + parts[0] +
        (more ? '<details class="ch-more"><summary>더 읽기</summary>' + more + '</details>' : '') +
        '</div></article>';
      if (fi === freeN - 1) html += freeSharePrompt(c);
    });
    html += '</div>';

    /* v38 — 무료 끝: 예외 1줄 · 다음 질문 · 「펼치면 새로 받는 것」 3줄 + 형식 샘플 1행 */
    if (C.v38) html += C.v38.freeEnd(c);

    /* 05장부터 — 한 장씩 펼친 장 + 봉인 두루마리(또는 전체 열림) */
    html += '<div id="paid-zone">' + paidZone(c) + '</div>';

    /* v43.1 — 맞춤 부적은 해금 영역 밖: 무료 4장 + 무료 끝 + 봉인 목록 뒤, 전체 해금 때도 같은 자리 한 번 */
    html += talismanZone(c);

    /* 공유 */
    html += shareZone(c);

    html += '<div class="res-end"><div class="seal seal-sm">四柱<br>書堂</div>' +
      '<h4>' + esc(c.tone.name) + '의 총평</h4>' +
      '<p>“' + esc(c.toneEnd) + '”</p></div>';

    /* v55 — 전체 열람 끝 화면: 선생별 후기 요청 + 폼(또는 메일) 링크. 전체 해금일 때만 */
    html += reviewAskHtml(c);

    /* 2026-12-25 — 총평 바로 아래 중복 고지 박스(AI 고지·사업자 정보 표·약관·절입 안내)를 걷어내고
       아래 AI 고지 한 줄 + 공식 하단 푸터(footHtml)만 남긴다. 절입 경계 출생 안내만 해당 사용자에게 한 줄로 유지. */
    if (BOUNDARY) html += '<p class="fine center">' + esc(BOUNDARY) + '</p>';
    html += '<p class="fine center">동양 사주명리학의 원리로 계산하고 AI로 해석을 작성한 참고·오락용 콘텐츠입니다. 미래를 단정하지 않습니다.</p>';
    html += footHtml();
    html += '</div>';

    host.innerHTML = html;
    setupResultCard(freshEntry);
    CARD_UNROLLED = true;
    var dockHost = $('#result-dock');
    if (dockHost) dockHost.innerHTML = resultDock(c);
    anim();
    /* v29 — 재렌더(전체 해금 등) 때는 이미 본 장이 다시 떠오르지 않게 reveal을 다시 걸지 않는다 */
    if (freshEntry) initReveal($('#result-body'));
    /* v27 — 처음 결과 화면에 들어올 때는 족자 펼침이 끝난 뒤에 공유 카드를 그린다(캔버스 렌더가 펼침 프레임을 막지 않게) */
    if (freshEntry) setTimeout(function () { drawCardPreview(true); }, 1250);
    else {
      var pv = $('#card-preview');
      if (pv && !pv.getAttribute('src')) setTimeout(function () { drawCardPreview(true); }, 150);
    }
    setTimeout(function () { bindDock(); }, 60);
    syncSealBar();
  }

  /* v14.2 — 하단 고정 결제 바는 쓰지 않는다. 결제는 무료장 중간(02·04장 끝)과 잠금 섹션에만 */
  function resultDock(c) { return ''; }
  function bindDock() { /* v14.2 — 고정 결제 바 없음 */ }

  /* v48 — 무료 4장 사이의 결제 CTA·1,990원 직답 업셀(레거시)은 쓰지 않는다. 결제 지점은 봉인 두루마리 한 곳뿐 */

  function lackComment(c) {
    var L = (C.v44 && C.v44.lackSay) ? C.v44.lackSay(c) : C.narr(c).lack;
    return L[c.lack];
  }

  /* ---------- v12 — 결과 첫 화면 카드 ---------- */
  function chartBlock(c) {
    var h = '<div class="sec"><div class="sec-top"><h3>내 사주 원국</h3><span>태어난 연·월·일·시</span></div><div class="chart">';
    c.sj.pillars.forEach(function (p, i) {
      var isDay = i === 2;
      var sEl = p.s === null ? '' : E.elOfStem(p.s);
      var bEl = p.b === null ? '' : E.elOfBranch(p.b);
      var ss1 = isDay ? '일간' : (p.s === null ? '—' : E.sipseong(c.sj.dayStem, p.s));
      var ss2 = p.b === null ? '—' : E.sipseong(c.sj.dayStem, [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8][p.b]);
      h += '<div class="col' + (isDay ? ' is-day' : '') + '">' +
        '<span class="col-lab">' + p.lab + '</span>' +
        (p.s === null ? '<span class="ch-empty">·</span><span class="ch-empty">·</span>'
          : '<b class="ch-big s ' + sEl + '">' + E.STEM[p.s] + '</b><b class="ch-big ' + bEl + '">' + E.BRANCH[p.b] + '</b>') +
        '<span class="col-sub">' + (p.s === null ? '시간 모름' : E.STEM_KO[p.s] + '·' + E.BRANCH_KO[p.b]) + '</span>' +
        '<span class="col-sub dim2">' + (p.s === null ? '' : ss1 + (p.b === null ? '' : ' · ' + ss2)) + '</span></div>';
    });
    h += '</div>';
    h += '<p class="chart-legend">' + esc(C.narr(c).chartLegend) +
      (c.sj.pillars[3].s === null ? ' 시간을 몰라 시주는 비워 두고 여섯 글자로 읽었습니다.' : '') +
      (c.sj.pillars[3].s !== null && STATE.hourAcc === 'approx' ? ' 태어난 시각을 대략으로 들었습니다. 경계 시간이면 시주가 한 칸 달라질 수 있습니다.' : '') + '</p>' +
      '<p class="jeol-note">' + esc(C.narr(c).jeolNote) + '</p></div>';
    return h;
  }
  function ohaengBlock(c) {
    var total = 0;
    E.EL_ORDER.forEach(function (k) { total += c.oc[k]; });
    var h = '<div class="sec"><div class="sec-top"><h3>오행의 균형</h3><span>나무·불·흙·쇠·물</span></div><div class="ohaeng">';
    E.EL_ORDER.forEach(function (k) {
      var v = c.oc[k], w = total ? Math.round(v / total * 100) : 0;
      var col = { mok: 'var(--mok)', hwa: 'var(--hwa)', to: 'var(--to)', geum: 'var(--geum)', su: 'var(--su)' }[k];
      h += '<div class="oh-row"><span class="oh-k">' + E.EL_HAN[k] + '</span>' +
        '<span class="oh-bar"><i data-w="' + (v === 0 ? 0 : Math.max(5, w)) + '" style="background:' + col + '"></i></span>' +
        '<span class="oh-v">' + v + '</span></div>';
    });
    var emptyLack = c.oc[c.lack] === 0;
    h += '<p class="oh-note"><b>' + c.ig.han + '일간 · ' + (C.util.ILGAN_NICK[c.sj.dayStem] || '') + '</b> · ' + C.util.i(E.EL_NAME[c.many]) + ' 가장 많고 ' +
      C.util.i(E.EL_NAME[c.lack]) +
      (emptyLack ? ' 비어 있습니다. ' : ' 가장 적습니다. ') +
      lackComment(c) + '</p>';
    h += '</div></div>';
    return h;
  }

  /* 캐릭터별 구매 유도 한 마디 — 무료장 끝 버튼 위에 붙는다 */
  var PITCH = {
    wealth: { s: '그 구멍이 어딘지, 한 장으로 짚어 드리리다.', i: '올해 그 결정, 돈이 되는지 직접 물어보시오.', f: '돈 들어오는 달과 막아야 할 달까지, 끝까지 보시오.' },
    love: { s: '그 사람 마음, 한 장으로 들여다볼까요?', i: '궁금한 거 하나만 골라요. 아주 솔직하게 답해 줄게요.', f: '언제, 어떻게 다가가야 하는지까지 다 알려 줄게요.' },
    relation: { s: '누가 내 편인지, 한 장으로 비춰 드릴게요.', i: '궁금한 것 하나만 적어 주세요. 다정하게 짚어 드릴게요.', f: '누가 득이 되고 어느 달에 말을 아껴야 하는지, 끝까지 볼게요.' },
    match: { s: '그래서 계속 만나도 되는지, 한 장으로 봐줄게.', i: '궁금한 거 하나만 물어봐. 바로 말해줄게.', f: '둘의 1년치 다 봐줄게. 싸우는 달까지.' },
    newyear: { s: '몇 월에 움직여야 하는지, 한 장으로 봐요.', i: '올해 결정 하나, 직접 물어봐요.', f: '열두 달 흐름을 달마다 짚어 드릴게요.' },
    reunion: { s: '그 사람 속마음, 한 장으로 집어 드리겠습니다.', i: '물어보실 것 하나만 적으십시오.', f: '문이 열리는 달까지 전부 짚겠습니다.' },
    destiny: { s: '인연이 오는 달, 한 장으로 보여 드리겠습니다.', i: '궁금한 것 하나만 적으십시오.', f: '열두 달의 문을 전부 짚겠습니다.' }
  };
  function pitchOf(c, which) {
    var p = PITCH[c.menu] || PITCH.wealth;
    return p[which] || p.s;
  }

  /* v27 — 설명 줄글: 쉼표·마침표 뒤에서 자연스럽게 두 줄로 나눈다(HTML <br>과 캔버스가 같은 지점 사용) */
  function punchSplit(txt) {
    var t = String(txt || ''), re = /[,\.\?!…](?=\s)/g, m, best = -1, bestD = 1e9;
    while ((m = re.exec(t))) {
      var i = m.index + m[0].length;
      var a = t.slice(0, i).trim().length, b = t.slice(i).trim().length;
      if (a < t.length * 0.3 || b < t.length * 0.25) continue;
      var d = Math.abs(a - b);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best < 0) return null;
    return [t.slice(0, best).trim(), t.slice(best).trim()];
  }
  function resultCard(c, unroll) {
    var ex = c.tone, cl = C.util.cardLine(c);
    var kw = C.util.keyTags(c);
    /* v27 — 결과지 전용 일러스트(resultArt)가 있으면 한지 카드·공유 카드 모두 그것을 쓴다.
       나머지 선생은 시안 확정 전까지 hero 유지 → content.js에 resultArt·resultPos만 넣으면 바로 적용 */
    var art = ex.resultArt || ex.hero || c.prod.motif;
    var artPos = ex.resultPos || ex.heroPos || '50% 6%';
    var hourTxt = c.sj.pillars[3].s === null ? '' : hourLabel(STATE.hour).split(' ')[0];
    var f = cl.fun;
    return '<section class="res-card' + (unroll ? ' is-unrolling' : '') + '" id="res-card" aria-label="내 사주 카드">' +
      '<i class="rc-cord" aria-hidden="true"></i>' +
      '<div class="rc-scroll">' +
      '<span class="rc-rod rc-rod-top" aria-hidden="true"><i></i><i></i><b></b></span>' +
      '<div class="rc-paper">' +
      '<div class="rc-head"><span class="rc-brand">四柱書堂</span>' +
      '<span class="rc-prod"><span>' + esc(FAN_TAG[c.menu] || c.prod.name) + '</span><u>' + esc(ex.name) + '</u></span></div>' +
      '<div class="rc-art"><img src="' + art + '" alt="" style="object-position:' + artPos + '"></div>' +
      '<h1 class="rc-h">' + esc(cl.title) + '</h1>' +
      '<p class="rc-punch">' + (function () { var sp = punchSplit(cl.punch); return sp ? esc(sp[0]) + '<br>' + esc(sp[1]) : esc(cl.punch); })() + '</p>' +
      '<div class="rc-kw">' + kw.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
      /* v42 — 표지 카드 안 사주 포인트 2개(시기·행운의 색) */
      (C.v42 && C.v42.cardPointsHtml ? C.v42.cardPointsHtml(c) : '') +
      '<div class="rc-foot">' +
      '<span class="rc-who"><b>' + esc(c.name) + '</b>' +
      '<em>' + dateStr(c.sj.solar.y, c.sj.solar.m, c.sj.solar.d) + ' ' + (STATE.cal === 'solar' ? '양력' : '음력') +
      (hourTxt ? ' ' + esc(hourTxt) : '') + ' · ' + (c.gender === 'm' ? '남' : '여') + '</em></span>' +
      '<span class="rc-seal">' + esc(ex.seal || '書') + '</span>' +
      '</div></div>' +
      '<span class="rc-rod rc-rod-bot" aria-hidden="true"><i></i><i></i><b></b></span>' +
      '</div></section>' +
      '<div class="rc-under">' +
      /* v42 — 근거 없는 지수(재미 지수) 한 줄은 사주 포인트로 대체(Muse) */
      (C.v42 ? '' : '<p class="rc-funline"><span>' + esc(f.label) + '</span><b>' + f.value + '<i>/100</i></b><em>' + esc(f.cap) + '</em></p>') +
      '<div class="rc-links">' +
      '<button type="button" class="rc-link" data-card-share>공유하기</button>' +
      '<i aria-hidden="true"></i>' +
      '<button type="button" class="rc-link" data-card>카드 저장</button>' +
      '<i aria-hidden="true"></i>' +
      '<button type="button" class="rc-link" data-invite-copy data-invite-url="' + esc(inviteUrl(c)) + '">친구는 무슨 유형?</button>' +
      '</div>' +
      '<button type="button" class="rc-free" data-rc-free>아래로 읽어 보세요 ↓</button>' +
      '</div>';
  }

  /* v27 — 족자 카드 타이포 자동 맞춤: 타이틀 무조건 한 줄 · 설명 줄글 2줄 · 키워드 네모칸 2줄 */
  function fitResultCard(card) {
    if (!card) return;
    var h = card.querySelector('.rc-h');
    if (h) {
      var s = 15, min = 10, avail;
      h.style.letterSpacing = '';
      h.style.fontSize = s + 'px';
      avail = h.clientWidth;
      while (s > min && h.scrollWidth > avail + 0.5) { s -= 0.25; h.style.fontSize = s + 'px'; }
      /* 10px에서도 넘치면 자간만 살짝 조이고, 그래도 넘치면 9px까지 줄인다(Muse: 최소 10px 우선) */
      if (h.scrollWidth > avail + 0.5) {
        h.style.letterSpacing = '-.06em';
        while (s > 9 && h.scrollWidth > avail + 0.5) { s -= 0.25; h.style.fontSize = s + 'px'; }
      }
    }
    var p = card.querySelector('.rc-punch');
    if (p) {
      var ps = 12.4, pmin = 11.2;
      p.style.fontSize = ps + 'px';
      var pLine = function () { return parseFloat(getComputedStyle(p).lineHeight) || ps * 1.76; };
      while (ps > pmin && p.scrollHeight > pLine() * 2 + 1.5) { ps -= 0.2; p.style.fontSize = ps.toFixed(1) + 'px'; }
    }
    var kw = card.querySelector('.rc-kw');
    if (kw) {
      var sizes = [10.5, 10.2, 10, 9.7, 9.4, 9.1, 8.8, 8.5], i = 0;
      var rows = function () {
        var tops = [];
        [].forEach.call(kw.children, function (el) {
          var t = el.getBoundingClientRect().top;
          for (var k = 0; k < tops.length; k++) if (Math.abs(tops[k] - t) < 2) return;
          tops.push(t);
        });
        return tops.length;
      };
      kw.style.fontSize = sizes[0] + 'px';
      while (i < sizes.length - 1 && rows() > 2) { i++; kw.style.fontSize = sizes[i] + 'px'; }
    }
  }
  /* v27 — 처음 결과 화면에 들어올 때만 족자가 펼쳐진다(재렌더·해금 때는 그대로 펼쳐진 상태) */
  function setupResultCard(unroll) {
    var card = $('#res-card'); if (!card) return;
    var run = function () { fitResultCard(card); };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    if (!unroll) return;
    var paper = card.querySelector('.rc-paper');
    var setH = function () { if (paper) card.style.setProperty('--rc-h', paper.offsetHeight + 'px'); };
    setH();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        setH(); run();
        /* v27 — Muse 피드백: 펼침은 1.05s cubic-bezier(.3,.7,.2,1).
           내용 페이드 시점은 시간 고정이 아니라 클립 경계가 그 요소를 지나는 순간(--d)에 맞춘다 */
        try {
          var H = paper.offsetHeight, pTop = paper.getBoundingClientRect().top;
          var ease = function (t) { /* cubic-bezier(.3,.7,.2,1)의 y(x=t) */
            var lo = 0, hi = 1, u = 0.5, k, x;
            for (k = 0; k < 22; k++) {
              u = (lo + hi) / 2;
              x = 3 * (1 - u) * (1 - u) * u * 0.3 + 3 * (1 - u) * u * u * 0.2 + u * u * u;
              if (x < t) lo = u; else hi = u;
            }
            u = (lo + hi) / 2;
            return 3 * (1 - u) * (1 - u) * u * 0.7 + 3 * (1 - u) * u * u + u * u * u;
          };
          var D = REDUCED ? 0.35 : 1.05;
          var timeAt = function (frac) {
            var lo = 0, hi = 1, k, mid;
            for (k = 0; k < 22; k++) { mid = (lo + hi) / 2; if (ease(mid) < frac) lo = mid; else hi = mid; }
            return ((lo + hi) / 2) * D;
          };
          var sels = ['.rc-head', '.rc-art', '.rc-h', '.rc-punch', '.rc-kw', '.rc-pts', '.rc-foot'];
          var last = -1;
          sels.forEach(function (sel, idx) {
            var el = card.querySelector(sel); if (!el) return;
            var top = el.getBoundingClientRect().top - pTop;
            var frac = Math.max(0, Math.min(1, top / H));
            var d;
            if (REDUCED) d = frac * 0.16;
            else {
              d = timeAt(frac) + 0.02;
              if (idx >= 2) { if (d < last + 0.075) d = last + 0.075; last = d; }
            }
            el.style.setProperty('--d', d.toFixed(2) + 's');
          });
        } catch (e) { }
        card.classList.add('is-open');
        setTimeout(function () { card.classList.remove('is-unrolling', 'is-open'); }, 1800);
      });
    });
  }

  /* ---------- 05장부터: 입문 · 차감 업셀 ---------- */
  function chapterCard(c, no, badge) {
    var cc = c.chapters[no - 1];
    if (!cc) return '';
    var aiBody = c.aiBodies && c.aiBodies[no];
    var bg = aiBody ? 'AI 실시간' : (badge || '본편');
    return '<div class="sec"><article class="ch-card is-paid' + (JUST_OPENED === no ? ' is-unroll' : '') + '" data-ch-no="' + no + '"><div class="ch-head"><span class="ch-no">' + chOrd(no) + '</span>' +
      '<b class="ch-title">' + esc(cc.title) + '</b><i class="ch-badge is-paid' + (aiBody ? ' is-ai' : '') + '">' + bg + '</i></div>' +
      '<p class="ch-sub">' + esc(cc.sub) + '</p><div class="ch-body">' +
      (aiBody ? (cc.sum ? C.util.sumBox(cc.sum, '3줄 요약') : '') + C.util.evBadge(cc.evi) + aiBody : cc.body) +
      '</div></article></div>';
  }

  function qAnswerCard(c) {
    var qa = C.questionAnswer(c);
    return '<div class="sec"><div class="ans-card">' +
      '<span class="ans-stamp">答</span>' +
      '<p class="seal-kicker">' + (qa.hasQ ? '내 질문 1줄 직답 · 전체 해금에 포함' : '묻지 않으셨지만 먼저 짚는 한 가지') + '</p>' +
      '<p class="seal-quote' + (qa.hasQ ? '' : ' is-noq') + '">' + (qa.hasQ ? '「' + esc(qa.q) + '」' : esc(c.tone.sealNoTitle)) + '</p>' +
      (qa.kwHtml ? qa.kwHtml : '') +
      '<p class="ans-line">' + esc(qa.line) + '</p>' +
      (qa.basis ? '<p class="ans-basis">' + esc(qa.basis) + '</p>' : '') +
      '<p class="seal-desc">' + (qa.hasQ ? '물어본 것에 한 줄로 답함. 왜 그런지는 앞 장부터' : '질문을 적지 않으셔서, 지금 제일 급한 한 가지를 먼저 짚었어요') + '</p>' +
      '</div></div>';
  }

  function snackChapterCard(c) {
    var sn = snackOf(c);
    return chapterCard(c, sn.no, won(CONFIG.PRICING.snack.price) + ' 해금');
  }

  function lockGrid(c, from) {
    var nums = [], k;
    for (k = from; k <= c.nCh; k++) {
      if (!c.chapters[k - 1]) continue;
      if (isChapterOpen(c, k)) continue;
      nums.push(k);
    }
    if (!nums.length) return '';
    var h = '<div class="sec"><div class="sec-top"><h3>아직 잠긴 ' + nums.length + '장</h3><span>' + pad2(nums[0]) + '~' + pad2(nums[nums.length - 1]) + '장</span></div><div class="lock-grid">';
    nums.forEach(function (k) {
      var cc = c.chapters[k - 1];
      h += '<div class="lock-cell"><b>' + esc(cc.title) + '</b><em>' + esc(cc.sub) + '</em></div>';
    });
    return h + '</div></div>';
  }

  /* v29 — 05장부터: 한 장씩 펼친 장(펼쳐진 장) + 아직 잠긴 장(봉인 두루마리) + 버튼 두 개
     · 전체(full)면 05~12장 전부 + 내 질문 1줄 직답 + 마무리
     v47 — 확인 띠를 맨 위가 아니라 방금 연 장(없으면 마지막에 연 장) 바로 위에 둔다:
     해금 직후 띠로 스크롤하면 띠 한 줄 아래에 새로 열린 장 제목·본문이 바로 이어진다 */
  function openedZone(c) {
    var nos = singleNosOf(c).slice().sort(function (a, b) { return a - b; });
    if (!nos.length) return '';
    var rcNo = (c.__v38Last && nos.indexOf(c.__v38Last) >= 0) ? c.__v38Last : nos[nos.length - 1];
    if (c.__v38Last !== rcNo) c.__v38Last = rcNo;   /* v47 — 띠 문구와 띠가 붙는 장을 맞춘다 */
    return '<div class="sec" id="opened-zone">' +
      '<div class="sec-top"><h3>펼쳐진 장</h3><span>' +
      nos.map(function (n) { return pad2(n); }).join(' ') + '</span></div>' +
      nos.map(function (k) {
        return (k === rcNo ? v38ReceiptHtml(c, 'single') : '') + chapterCard(c, k, won(CONFIG.PRICING.snack.price) + ' 해금');
      }).join('') +
      v31UpsellHtml(c) + '</div>';
  }
  /* v38 — 결제 직후 확인 띠: 낸 만큼 차감된 잔액을 함께 보여 준다 (v52.1 — 모의 결제 문구 제거) */
  function v38ReceiptHtml(c, mode) {
    if (!C.v38 || !C.v38.receipt) return '';
    var credit = creditOf(c), left = fullPriceOf(c), note = '';
    if (mode === 'full') {
      note = (credit > 0 ? ('이미 낸 ' + won(credit) + '을 빼고 ' + won(left) + ' · ') : '') + '1회 결제 · 자동 결제 없음';
    } else {
      note = won(credit) + ' 냈으니 남은 ' + lockedNos(c).length + '장은 ' + won(left) + '입니다.';
    }
    return C.v38.receipt(c, mode, note);
  }
  /* v48 — 2단 구조: 한 장을 펼친 직후 곧바로 '남은 장 전부'(차감 잔액)로 이어진다.
     v47까지의 '다음 장 하나만 더 보기'(data-snack-more)·세 장 cap·cap 안내는 없앴다.
     업셀 머리말은 '다음 장'이 아니라 '남은 N장에 든 것' — 다음 장 06장은 그 안의 첫 항목이다(Muse). */
  function nextUpsellNo(c) {
    var locked = lockedNos(c); if (!locked.length) return 0;
    var nos = singleNosOf(c), base = 0;
    if (c.__v38Last && nos.indexOf(c.__v38Last) >= 0) base = c.__v38Last;
    else nos.forEach(function (n) { if (n > base) base = n; });
    for (var i = 0; i < locked.length; i++) { if (locked[i] > base) return locked[i]; }
    return locked[0];
  }
  /* v31 — 업셀 피크: 1,990원 장을 읽은 직후 그 장 끝에 남은 장 예고 + 차감 잔액 전체 해금 버튼 하나 */
  function v31UpsellHtml(c) {
    if (!c || isOpen(c, 'full')) return '';
    var locked = lockedNos(c); if (!locked.length) return '';
    var nextNo = nextUpsellNo(c);
    var cc = c.chapters[nextNo - 1]; if (!cc) return '';
    var preview = (C.v31 && C.v31.preview) ? C.v31.preview(c, nextNo) : (cc.sub || '');
    var left = fullPriceOf(c), credit = creditOf(c), n = locked.length;
    /* v49.1 — 한 장 결제는 한 번뿐이고 12장은 단품 대상이 아니라 '한 장씩이면 얼마' 비교를 뺀다.
       남은 N장(질문 직답 12장 포함)을 차감 잔액에 펼친다는 사실만 5선생 톤으로 적는다 */
    var note;
    switch (c.menu) {
      case 'wealth': note = '이미 낸 ' + won(credit) + '은 전액 빼 주었네. 남은 ' + n + '장은 질문 직답 12장까지 ' + won(left) + '일세.'; break;
      case 'love': note = '이미 낸 ' + won(credit) + '은 빼 드렸어요. 남은 ' + n + '장은 질문 직답 12장까지 ' + won(left) + '이에요.'; break;
      case 'relation': note = '이미 내신 ' + won(credit) + '은 빼 드렸어요. 남은 ' + n + '장은 질문 직답 12장까지 ' + won(left) + '이에요.'; break;
      case 'match': note = '이미 낸 ' + won(credit) + '은 뺐어. 남은 ' + n + '장은 질문 직답 12장까지 ' + won(left) + '이야.'; break;
      case 'newyear': note = '이미 내신 ' + won(credit) + '은 빼 드렸어요. 남은 ' + n + '장은 질문 직답 12장까지 ' + won(left) + '이지요.'; break;
      default: note = '이미 낸 ' + won(credit) + '은 차감됐습니다. 남은 ' + n + '장(질문 직답 포함)은 ' + won(left) + '입니다.';
    }
    return '<div class="v31-upsell" id="v31-upsell">' +
      '<div class="v31-up-head"><span>남은 ' + n + '장에 든 것</span><b>' + pad2(nextNo) + '장 「' + esc(cc.title) + '」</b></div>' +
      '<p class="v31-up-prev">' + esc(preview) + '</p>' +
      '<p class="v31-up-note">' + note + '</p>' +
      '<button type="button" class="cta cta-main v31-up-all" data-seal-all><b>남은 ' + n + '장 전부 · ' + won(left) + '</b>에 펼치기</button>' +
      '</div>';
  }
  function sealCardHtml(c, no, sel, done) {
    var cc = c.chapters[no - 1]; if (!cc) return '';
    /* v49.1 — 12장(질문 최종 직답)은 단품 선택(라디오/클릭 선택) 대상이 아니다.
       '전체 해금 전용' 라벨만 달고, 탭하면 선택·결제 없이 전체 해금 안내(showFullOnlyGuide)를 띄운다 */
    if (isFullOnlyNo(no)) {
      return '<button type="button" class="seal-card is-fullonly' + (done ? ' is-off' : '') + '" data-seal-fullonly="' + no + '">' +
        '<span class="sc-paper">' +
          '<span class="sc-head"><em class="sc-no">' + pad2(no) + '</em><b class="sc-t">' + esc(cc.title) + '</b><span class="sc-fullonly">전체 해금 전용</span></span>' +
          '<span class="sc-sub">' + esc(cc.sub) + '</span>' +
          '<span class="sc-stamp" aria-hidden="true">封</span>' +
        '</span></button>';
    }
    /* v49 — 카드마다 가격 배지('봉인 · 1,990원') 반복 제거. 맛보기 표시는 첫 봉인 카드(05장)에만 작게 */
    var taste = (!done && !singleUsed(c) && !sel && no === CONFIG.PRICING.freeChapters + 1);
    return '<button type="button" class="seal-card' + (sel ? ' is-sel' : '') + (done ? ' is-off' : '') + '" data-seal-pick="' + no + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' + (done ? ' aria-disabled="true"' : '') + '>' +
      '<span class="sc-paper">' +
        '<span class="sc-head"><em class="sc-no">' + pad2(no) + '</em><b class="sc-t">' + esc(cc.title) + '</b>' + (taste ? '<span class="sc-taste">맛보기 1장</span>' : '') + '</span>' +
        '<span class="sc-sub">' + esc(cc.sub) + '</span>' +
        '<span class="sc-stamp" aria-hidden="true">' + (sel ? '選' : '封') + '</span>' +
      '</span></button>';
  }
  function sealedZone(c) {
    var locked = lockedNos(c);
    if (!locked.length) return '';
    var opened = singleNosOf(c).length;
    var done = singleUsed(c);
    var sel = !done && SEL_NO && !isFullOnlyNo(SEL_NO) && locked.indexOf(SEL_NO) >= 0 ? SEL_NO : 0;
    var ui = C.v29 || {};
    var head = opened ? (ui.sealedMore ? ui.sealedMore(c) : '') : (ui.sealedHead ? ui.sealedHead(c) : '');
    return '<div class="sec v29-sealed' + (done ? ' is-done' : '') + '" id="sealed-zone">' +
      '<div class="v29-sealed-head"><p>' + head + '</p></div>' +
      '<div class="seal-list" id="seal-list">' + locked.map(function (k) { return sealCardHtml(c, k, sel === k, done); }).join('') + '</div>' +
      '<p class="seal-more-note">' + (ui.sealNote ? ui.sealNote(c, done) : (done ? '이 장은 남은 장과 함께 열려요.' : '봉인된 장이에요. 누르면 골라지고, 아래 버튼으로 펼칠 수 있어요.')) + '</p>' +
      '</div>';
  }
  /* v29 — 하단 바(#seal-bar)는 .view 밖(body)에 있다. 봉인 구역이 그려질 때 여기만 다시 채운다 */
  function sealBarHtml(c) {
    var locked = lockedNos(c);
    if (!locked.length) return '';
    var done = singleUsed(c);
    var sel = !done && SEL_NO && !isFullOnlyNo(SEL_NO) && locked.indexOf(SEL_NO) >= 0 ? SEL_NO : 0;
    var credit = creditOf(c), left = fullPriceOf(c), n = locked.length;
    var singlePr = CONFIG.PRICING.snack.price;
    var singleLabel = sel ? '선택한 ' + pad2(sel) + '장 먼저 보기 · ' + won(singlePr) + '에 펼치기' : '한 장 먼저 보기 · ' + won(singlePr);
    var allLabel = '남은 ' + n + '장 전부 · ' + won(left) + '에 펼치기' + (credit > 0 ? ' (' + won(credit) + ' 차감됨)' : '');
    var ui = C.v29 || {};
    var note = done ? (ui.doneNote ? ui.doneNote(c) : '남은 장은 한 번에 펼칩니다.') : (ui.barNote ? ui.barNote(c) : '한 장 1,990원 · 펼치면 바로 열려요 · 낸 만큼 전액 차감');
    return '<p class="sb-note">' + note + '</p>' +
      '<div class="sb-btns">' +
        (done ? '' : '<button type="button" class="seal-btn sb-one' + (sel ? '' : ' is-off') + '" data-seal-buy' + (sel ? '' : ' disabled') + '>' + singleLabel + '</button>') +
        '<button type="button" class="seal-btn sb-all" data-seal-all>' + allLabel + '</button>' +
      '</div>';
  }
  /* v44 — 봉인 바: 고르기 전에도 봉인 구역이 화면에 들어오면 보인다.
     바 높이만큼 body 하단 패딩을 동적으로 확보해 부적·본문을 가리지 않게 한다 */
  var SEAL_BOUND = false, SEAL_PAD = false;
  function sealBarShown() {
    var zone = $('#sealed-zone'); if (!zone) return false;
    var r = zone.getBoundingClientRect(), vh = window.innerHeight || 800;
    return r.top < vh - 96 && r.bottom > 140;
  }
  function setSealBarOn(on) {
    var bar = $('#seal-bar'); if (!bar) return;
    bar.classList.toggle('is-on', !!on);
    if (on) {
      var h = bar.offsetHeight || 0;
      if (h > 0) { document.body.style.paddingBottom = (h + 26) + 'px'; SEAL_PAD = true; }
    } else if (SEAL_PAD) {
      document.body.style.paddingBottom = ''; SEAL_PAD = false;
    }
  }
  function syncSealBar() {
    var c = CTX, bar = $('#seal-bar'); if (!bar) return;
    if (!c || !$('#sealed-zone')) { bar.innerHTML = ''; setSealBarOn(false); return; }
    bar.innerHTML = sealBarHtml(c);
    bindSealBar();
    setSealBarOn(sealBarShown());
  }
  function paidZone(c) {
    var full = isOpen(c, 'full');
    var h = '';
    if (full) {
      h += v38ReceiptHtml(c, 'full');
      for (var no = CONFIG.PRICING.freeChapters + 1; no <= c.nCh; no++) {
        h += chapterCard(c, no, no === (CONFIG.PRICING.freeChapters + 1) ? '본편' : '');
      }
      /* v49 — 질문 직답은 12장으로 이동했다. 별도 직답 카드(qAnswerCard)는 띄우지 않는다 */
      h += '<div class="sec"><p class="closing">' + esc(c.tone.close) + '</p></div>';
      /* v55 — 12장 직답 아래 「다른 질문으로 다시 묻기」 (기존 상담 동선 재사용) */
      h += moreAskHtml(c);
      return h;
    }
    h += openedZone(c);
    h += sealedZone(c);
    return h;
  }
  /* v44 — 봉인 구역(#sealed-zone)이 화면에 걸쳐 있는 동안 바를 띄운다(스크롤·리사이즈마다 판정) */
  function bindSealBar() {
    if (SEAL_BOUND) return;
    SEAL_BOUND = true;
    var ticking = false;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        if (CTX && $('#sealed-zone') && $('#view-result') && $('#view-result').classList.contains('is-active')) setSealBarOn(sealBarShown());
        else setSealBarOn(false);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  /* 선택만 바뀌었을 때 — 봉인 구역만 다시 그린다(이미 본 장은 손대지 않는다) */
  function rerenderSealed() {
    var c = CTX; if (!c) return;
    var z = $('#sealed-zone'); if (!z) return;
    z.outerHTML = sealedZone(c);
    syncSealBar();
  }
  function scrollToCh(no) {
    var el = document.querySelector('#view-result .ch-card[data-ch-no="' + no + '"]');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  /* v49.1 — 12장(질문 최종 직답)을 탭했을 때: 단품 선택 대신 전체 해금 안내를 띄우고
     하단 바의 '남은 N장 전부 · 잔액에 펼치기' 버튼을 잠깐 강조한다 */
  function showFullOnlyGuide() {
    var c = CTX; if (!c) return;
    var locked = lockedNos(c); if (!locked.length) return;
    var n = locked.length, left = fullPriceOf(c);
    var ui = C.v29 || {};
    var msg = ui.fullOnlyNote ? ui.fullOnlyNote(c, n, left)
      : ('12장 질문 직답은 전체 해금에만 들어 있습니다. 아래 「남은 ' + n + '장 전부 · ' + won(left) + '」 버튼을 누르면 12장까지 한 번에 열립니다.');
    var zone = $('#sealed-zone');
    if (zone) {
      var card = zone.querySelector('.seal-card.is-fullonly');
      if (card) card.classList.add('is-tip');
      var tip = $('#seal-fullonly-tip');
      if (!tip) {
        var list = $('#seal-list');
        if (list && list.parentNode) {
          tip = document.createElement('p');
          tip.id = 'seal-fullonly-tip';
          tip.className = 'seal-fullonly-tip';
          tip.setAttribute('role', 'status');
          list.parentNode.insertBefore(tip, list.nextSibling);
        }
      }
      if (tip) {
        tip.textContent = msg;
        tip.classList.remove('is-on'); void tip.offsetWidth; tip.classList.add('is-on');
      }
    }
    var bar = $('#seal-bar');
    if (bar) {
      setSealBarOn(true);
      var allBtn = bar.querySelector('[data-seal-all]');
      if (allBtn) {
        allBtn.classList.remove('is-pulse'); void allBtn.offsetWidth; allBtn.classList.add('is-pulse');
        clearTimeout(allBtn._pulseTm);
        allBtn._pulseTm = setTimeout(function () { allBtn.classList.remove('is-pulse'); }, 1800);
      }
    }
  }
  /* v29 — 고른 한 장만 1,990원에 펼친다. 낸 1,990원은 전체 금액에서 그대로 차감. v48 — 한 장 결제는 한 번뿐 */
  function unlockSingle(no) {
    var c = CTX; if (!c || !no) return;
    if (isOpen(c, 'full')) { scrollPaid(); return; }
    if (isFullOnlyNo(no)) { showFullOnlyGuide(); return; }   /* v49.1 — 12장은 단품 해금 금지(전체 해금 전용) */
    if (singleNosOf(c).indexOf(no) >= 0) { scrollToCh(no); return; }
    if (singleUsed(c)) { toast((C.v29 && C.v29.sealNote) ? C.v29.sealNote(c, true) : '이 장은 남은 장과 함께 열려요.'); return; }
    c.open.single = singleNosOf(c).concat([no]).sort(function (a, b) { return a - b; });
    SEL_NO = 0; JUST_OPENED = no; c.__v38Last = no;
    if (lockedNos(c).length === 0) c.open.full = true;
    orderSave(c);                 /* v38 — 로컬 주문 저장(새로고침·뒤로가기 복구) */
    if (c.open.full) {
      /* 마지막 한 장으로 전체가 될 때는 full 화면에 opened-zone이 없다 — 방금 연 장 카드로 스크롤(Muse 검토) */
      renderResult();
      scrollToCh(no);
      /* v39 — 확인 띠(#v38-receipt)가 이미 말하므로 토스트는 띄우지 않는다(Muse) */
      askAI(c);
      return;
    }
    /* 부분 갱신 — 펼쳐진 장과 봉인 목록·버튼만 다시 그리고, 이미 연 장은 DOM을 유지한다 */
    var tag = $('#res-tag'); if (tag) tag.textContent = resTagText(c);
    var oz = $('#opened-zone');
    if (oz) oz.outerHTML = openedZone(c);
    else { var pz = $('#paid-zone'); if (pz) pz.insertAdjacentHTML('afterbegin', openedZone(c)); }
    rerenderSealed();
    var fe = $('#v38-end'); if (fe && fe.parentNode) fe.parentNode.removeChild(fe);   /* v38 — 무료 끝 미리보기는 첫 결제 뒤 사라진다 */
    var card = document.querySelector('#opened-zone .ch-card[data-ch-no="' + no + '"]');
    if (card) {
      card.classList.add('is-unroll');
      setTimeout(function () { card.classList.remove('is-unroll'); }, 1400);
      /* v47 — 방금 연 장 바로 위에 붙은 확인 띠로 스크롤한다: 띠 한 줄 아래에 새로 연 장 제목·본문이 보인다 */
      var rc = $('#v38-receipt') || card;
      setTimeout(function () { rc.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    }
    /* v39 — 확인 띠가 잔액을 말하므로 토스트로 같은 말을 겹쳐 띄우지 않는다(Muse) */
  }

  /* ---------------------------------------------------------
     v13.1 — 사주 맞춤 전통 부적 (v18에서 20종 도감으로 확장)
     미리 그린 붓글씨 부적 이미지 중에서 질문·종목·사주 계산값
     (돈 새는 지수·비겁/재성/식상·도화·합충·삼재·변동운)으로 한 장을 고른다
     --------------------------------------------------------- */
  /* 20종 도감은 content.js의 TAL(부적소)을 그대로 쓴다 — 이름·한자·이미지·소개·유래 */
  var TAL8 = C.TAL, TAL_ORDER = C.TAL_ORDER, TAL_CATS = C.TAL_CATS;
  var EL_TAL = { mok: '生氣木旺', hwa: '光明火旺', to: '安泰土旺', geum: '堅固金旺', su: '智慧水旺' };

  /* 삼재 — 태어난 해 지지로 묶음을 잡고, 그 해 지지가 세 자리 안에 들면 삼재 */
  var SAMJAE = [
    { born: [8, 0, 4], years: [2, 3, 4] },     /* 申子辰 → 寅卯辰 */
    { born: [5, 9, 1], years: [11, 0, 1] },    /* 巳酉丑 → 亥子丑 */
    { born: [2, 6, 10], years: [8, 9, 10] },   /* 寅午戌 → 申酉戌 */
    { born: [11, 3, 7], years: [5, 6, 7] }     /* 亥卯未 → 巳午未 */
  ];
  var SAMJAE_STAGE = ['복삼재', '삼재', '말삼재'];
  function samjaeOf(c, branch) {
    var yb = (c.sj && c.sj.pillars && c.sj.pillars[0]) ? c.sj.pillars[0].b : null;
    if (yb === null || yb === undefined) return null;
    for (var i = 0; i < SAMJAE.length; i++) {
      if (SAMJAE[i].born.indexOf(yb) >= 0) {
        var k = SAMJAE[i].years.indexOf(branch);
        return k >= 0 ? { stage: SAMJAE_STAGE[k], born: ZODIAC[yb] } : null;
      }
    }
    return null;
  }

  /* 스무 장 중 한 장을 사주값으로 고른다 — 고른 이유(why)도 함께 돌려준다
     ① 결과지를 열 때 적은 질문 → ② 메뉴 · 사주 계산값 순으로 좁힌다 */
  var TAL_Q = [
    [/취업|이직|면접|회사|퇴사|사직/, 'chwijik'],
    [/시험|자격증|합격|고시|토익|공무원/, 'hapgyeok'],
    [/공부|집중|학원|수능|논문|과제/, 'gongbu'],
    [/소원|빌고|기원/, 'sowon'],
    [/술|음주|금주|과음|회식/, 'geumju'],
    [/구설|뒷말|험담|소문/, 'guseol'],
    [/사업|장사|가게|매출|개업|스토어/, 'saeop'],
    [/영업|계약|거래처/, 'yeongeop'],
    [/바람|외도|불륜/, 'baram'],
    [/실패|손실|손해|위험/, 'silpae'],
    [/짝사랑|고백|연애|썸/, 'sarang'],
    [/귀인|인복|사람 복/, 'gwiin'],
    [/돈|재물|월급|수입|목돈|투자/, 'jaesu'],
    [/건강|액운|삼재|재앙/, 'samjae']
  ];
  function talFromQuestion(c) {
    var q = String((c && c.question) || '');
    if (!q) return null;
    for (var i = 0; i < TAL_Q.length; i++) {
      var m = q.match(TAL_Q[i][0]);
      if (m) {
        return {
          key: TAL_Q[i][1], byQ: true,
          why: '질문에 적으신 “' + m[0] + '” — 그 자리에 맞춰 스무 장 중에서 골랐습니다'
        };
      }
    }
    return null;
  }

  function talPick(c) {
    var q1 = talFromQuestion(c);
    if (q1) return q1;
    var sip = (c.pro && c.pro.sipseong) || {};
    var bi = sip.bi || 0, jae = sip.jae || 0, gwan = sip.gwan || 0, sik = sip.sik || 0, inp = sip.inp || 0;
    var fi = null;
    try { fi = C.funIndex(c); } catch (e) { fi = null; }
    var fiV = fi ? fi.value : 50;
    var sals = ((c.pro && c.pro.sinsal && c.pro.sinsal.sal) || (c.sal && c.sal.sal) || []);
    var salNames = sals.map(function (x) { return x.name; });
    var hasDohwa = salNames.indexOf('도화살') >= 0 || salNames.indexOf('홍염살') >= 0;
    var m = c.menu;

    /* ① 재물운 — 새는 사주면 막고, 트는 사주면 굴리는 쪽. 버는 방식(식상·관성)으로 한 장 더 가른다 */
    if (m === 'wealth') {
      var leak = fiV;
      if (leak >= 58 || bi >= 2 || jae === 0) {
        return {
          key: 'sonjae',
          why: '돈 새는 지수 ' + leak + ' — 주변에 쓰는 마음 ' + bi + '칸' + (jae === 0 ? ' · 모으는 몫이 비어 있음' : ' · 모으는 몫 ' + jae + '칸') +
            '이라 새는 자리를 먼저 막아야 남습니다'
        };
      }
      if (sik >= 2 && jae >= 2) {
        return {
          key: 'yeongeop',
          why: '돈 새는 지수 ' + leak + ' — 표현하는 재주 ' + sik + '칸 · 모으는 몫 ' + jae + '칸이라 만나서 트는 쪽이 맞습니다'
        };
      }
      if (gwan >= 2 && jae >= 2) {
        return {
          key: 'saeop',
          why: '규율 ' + gwan + '칸 · 모으는 몫 ' + jae + '칸 — 판을 키워 남기는 구조라 사업 쪽으로 잡았습니다'
        };
      }
      if (leak >= 44) {
        return {
          key: 'silpae',
          why: '돈 새는 지수 ' + leak + ' — 들어오는 문은 있으나 결정에서 미끄러지는 사주입니다'
        };
      }
      return {
        key: 'jaesu',
        why: '돈 새는 지수 ' + leak + ' — 모으는 몫 ' + jae + '칸 · 표현하는 재주 ' + sik +
          '칸이라 들어오는 문이 열려 있습니다'
      };
    }

    /* ② 연애·재회·인연 — 지금 붙잡아야 하는 사주면 귀래심부 */
    if (m === 'love' || m === 'reunion' || m === 'destiny') {
      if (c.hasPartner && c.cmp) {
        var cc = c.cmp;
        var hapN = (cc.hap || []).length, chungN = (cc.chung || []).length;
        if (cc.score < 60 || (cc.dayChung && cc.dayChung.length)) {
          return {
            key: 'gwirae',
            why: '이어지는 자리 ' + hapN + '곳 · 부딪히는 자리 ' + chungN + '곳 · 궁합 ' + cc.score + '점 — 지금 붙잡지 않으면 흩어지는 쪽입니다'
          };
        }
        if (hasDohwa && chungN >= 2) {
          return {
            key: 'baram',
            why: '눈에 띄는 기운에 부딪히는 자리 ' + chungN + '곳 — 밖에서 들어오는 인연을 막는 쪽으로 잡았습니다'
          };
        }
        return {
          key: 'inyeon',
          why: '이어지는 자리 ' + hapN + '곳 · 부딪히는 자리 ' + chungN + '곳 · 궁합 ' + cc.score + '점 — 이어지는 인연을 굳히는 쪽입니다'
        };
      }
      if (hasDohwa) {
        return {
          key: 'inyeon',
          why: '눈에 띄는 기운이 걸려 사람이 붙는 사주 · 규율 ' + gwan + '칸 — 들어오는 인연을 세우는 쪽입니다'
        };
      }
      if (inp >= 3) {
        return {
          key: 'sarang',
          why: '받아들이는 몫 ' + inp + '칸 · 눈에 띄는 기운은 없음 — 마음은 깊은데 말이 늦는 사주입니다'
        };
      }
      if (gwan === 0) {
        return {
          key: 'gwiin',
          why: '규율이 비어 있고 눈에 띄는 기운도 없음 — 연이 아니라 사람 복으로 인연이 들어오는 사주입니다'
        };
      }
      return {
        key: 'inyeon',
        why: '눈에 띄는 기운이 없어 인연이 늦게 드는 사주 · 규율 ' + gwan + '칸 — 들어오는 인연을 세우는 쪽입니다'
      };
    }

    /* ③ 궁합 — 부딪히는 사주면 이별방지부, 맞물리는 사주면 화합부 */
    if (m === 'match') {
      var cm = c.cmp;
      if (!cm) {
        return { key: 'hwahap', why: '두 사람 원국을 아직 견주지 못했습니다 — 어긋남을 맞추는 쪽으로 잡았습니다' };
      }
      var clashN = cm.clash || 0;
      /* v50 — 궁합 판정 단일 기준: 궁합 점수 60점(09장 제목·12장 판정과 같은 임계값) */
      if (cm.score < 60) {
        return {
          key: 'ibyeol',
          why: '부딪힘 지수 ' + fiV + ' — 두 사주에서 어긋나는 자리 ' + clashN + '곳 · 궁합 ' + cm.score + '점이라 반반입니다 — 바꿔야 갈 수 있으니 그 자리를 막는 쪽으로 잡았습니다'
        };
      }
      if (hasDohwa && clashN >= 2) {
        return {
          key: 'baram',
          why: '눈에 띄는 기운에 어긋남 ' + clashN + '곳 · 궁합 ' + cm.score + '점 — 갈 수 있는 사이라도 바깥으로 새는 자리를 막는 쪽입니다'
        };
      }
      return {
        key: 'hwahap',
        why: '부딪힘 지수 ' + fiV + ' · 이어지는 자리 ' + (cm.hap || []).length + '곳 · 궁합 ' + cm.score + '점이라 조건 하나만 바꾸면 갈 수 있는 사이 — 맞물리는 부분을 굳히는 쪽입니다'
      };
    }

    /* ④ 인간관계·구설운 — 말이 앞서거나 도화가 겹치면 구설방지부, 기댈 사람이 얇으면 귀인협조부 */
    if (m === 'relation') {
      if (sik >= 3 || hasDohwa) {
        return {
          key: 'guseol',
          why: '표현하는 재주 ' + sik + '칸' + (hasDohwa ? ' · 눈에 띄는 기운' : '') + ' — 말이 먼저 나가는 자리라 구설을 막는 쪽으로 잡았습니다'
        };
      }
      if ((sip.inp || 0) <= 1) {
        return {
          key: 'gwiin',
          why: '받아들이는 몫 ' + (sip.inp || 0) + '칸 — 기댈 사람이 얇은 자리라 귀인이 붙는 쪽으로 잡았습니다'
        };
      }
      return {
        key: 'guseol',
        why: '받아들이는 몫 ' + (sip.inp || 1) + '칸 · 표현하는 재주 ' + sik + '칸 — 말을 다스리는 쪽이 먼저입니다'
      };
    }

    /* ⑤ 신년운세 — 2027 삼재나 큰 변동이면 삼재소멸부, 말이 앞서는 해면 구설방지부 */
    var sj = samjaeOf(c, 7);
    if (sj) {
      return {
        key: 'samjae',
        why: '2027 정미년이 ' + sj.born + '띠의 ' + sj.stage + ' — 삼재가 드는 해라 액을 막는 쪽으로 잡았습니다'
      };
    }
    var chN27 = (c.s27 && c.s27.hit && c.s27.hit.chung) ? c.s27.hit.chung.length : 0;
    if (fiV >= 74 || chN27 >= 2) {
      return {
        key: 'samjae',
        why: '변동운 지수 ' + fiV + ' — 2027년과 부딪히는 자리 ' + chN27 + '곳이라 한 해가 크게 흔들립니다'
      };
    }
    if (sik >= 3 && gwan >= 1) {
      return {
        key: 'guseol',
        why: '표현하는 재주 ' + sik + '칸 — 말이 먼저 나가는 사주라 구설을 막는 쪽으로 잡았습니다'
      };
    }
    if (jae >= 3 && bi <= 1) {
      return {
        key: 'jaesu',
        why: '모으는 몫 ' + jae + '칸 · 주변에 쓰는 마음 ' + bi + '칸 — 들어온 것을 지키는 쪽이 급한 해입니다'
      };
    }
    return {
      key: 'mansa',
      why: '변동운 지수 ' + fiV + ' — 2027년과 부딪히는 자리 ' + chN27 + '곳이라 크게 흔들리지 않는 해예요. 길을 트는 쪽으로 잡았습니다'
    };
  }

  function talOf(c) {
    var p = talPick(c);
    var t = TAL8[p.key] || TAL8.mansa;
    return {
      key: p.key, ko: t.ko, main: t.hanja, hanja: t.hanja, label: t.ko,
      img: t.img, cap: t.cap, origin: t.origin, why: p.why, byQ: !!p.byQ,
      el: EL_TAL[c.pro.lack || c.lack] || '安泰土旺',
      elHan: E.EL_HAN[c.lack] || '土',
      elKo: E.EL_KO[c.lack],
      yongHan: E.EL_HAN[c.pro.yongsin.el] || '土',
      yongKo: E.EL_KO[c.pro.yongsin.el],
      ju: c.sjWord + '日柱',
      name: c.name,
      date: (function () { var d = new Date(); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); })()
    };
  }

  /* ---------------------------------------------------------
     v21 — 잠금 표시 간소화: 사슬(X자 쇠사슬)·붉은 봉인 도장(封印)을 걷어내고
     노란 한지와 붉은 문양의 실루엣이 어렴풋이 보이는 정도로만 덮는다.
     남는 것은 작은 자물쇠와 한 줄 안내뿐. 열리면 전부 사라진다.
     --------------------------------------------------------- */
  var LOCK_ICON = '<svg class="lt-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6"/>' +
    '<path d="M8.2 10.4V7.7a3.8 3.8 0 0 1 7.6 0v2.7"/></svg>';
  /* mini — 부적소 목록 카드용 작은 자물쇠만(카드 모서리에 '잠금' 라벨이 따로 있음)
     그 외 — 상세·결과지용 '잠금됨' 안내 */
  function lockBadgeHtml(price, mini, bare) {
    if (mini) return '<span class="lock-tag is-mini">' + LOCK_ICON + '</span>';
    if (bare) return '<span class="lock-tag">' + LOCK_ICON + '<b>잠금됨</b><em>결제하면 열림</em></span>';
    return '<span class="lock-tag">' + LOCK_ICON + '<b>잠금됨</b>' +
      '<em>' + won(price) + ' 결제 시 열림</em></span>';
  }

  /* 미리 그린 부적 이미지 — 잠금이면 블러 + 가운데 잠금 안내 + 封 도장 */
  function talImg(a, on, bare) {
    /* v24 — 9:16 원본 그대로(확대 없이). 잠김은 블러 + 자물쇠 안내 + 封 도장, 열리면 선명하게 */
    /* v44 — 결과지 부적(bare)의 잠금 안내에는 가격을 넣지 않는다(가격은 버튼 1곳만) */
    return '<div class="tal-frame' + (on ? ' is-open' : ' is-locked') + '">' +
      '<img class="tal-img bj-img" src="' + esc(a.img) + '" alt="' + esc(a.ko + ' 붓글씨 부적') + '" loading="lazy" decoding="async">' +
      '<span class="bj-ph" aria-hidden="true"><span class="bj-ph-han">' + esc(a.main || '') + '</span>' +
      '<span class="bj-ph-nm">' + esc(a.ko) + '</span><span class="bj-ph-now">그리는 중</span></span>' +
      (on ? '<span class="bj-open-mark">열림</span>'
        : lockBadgeHtml(CONFIG.PRICING.talisman.price, false, !!bare) + '<span class="bj-seal" aria-label="잠김">封</span>') +
      '</div>';
  }

  function talismanUnlocked(c) { return !!(c.open && c.open.talisman); }

  /* v43 — 선생 말투 한 줄 + 잠금화면 설정 안내 한 줄 (Muse) */
  function talVoiceLine(menuKey, isCat) {
    var v = (C.v43 && C.v43.talVoice) ? C.v43.talVoice(menuKey, !!isCat) : { who: '산군 선생', line: '폰 열 때마다 보게 걸어 두게' };
    return '<p class="tal-voice"><em>' + esc(v.who) + '</em><span>“' + esc(v.line) + '”</span></p>';
  }
  function talGuideLine() {
    return '<p class="tal-guide">아이폰은 사진 앱에서 사진을 길게 눌러 ‘배경화면으로 설정’, 갤럭시는 갤러리에서 사진을 연 뒤 ‘배경화면으로 설정’을 누르세요.</p>';
  }

  function talismanZone(c) {
    var a = talOf(c), on = talismanUnlocked(c), who = c.tone.name;
    /* v43.1 — 고른 선생이 이 고민·사주를 보고 한 장을 골랐다는 점을 안내와 '왜 이 부적'에 잇는다 */
    var lead = '<p class="tal-lead">' + esc(C.util.i(who)) + ' ' + esc(c.name) + ' 님의 ' +
      (a.byQ ? '고민과 사주' : '사주') + '를 보고 한 장을 골랐습니다. ' +
      '고민으로 고르는 스무 장은 부적소에 있습니다. ' +
      '<a class="tal-link" href="#/bujeok/' + esc(a.key) + '">이 부적 설명</a></p>';
    return '<div class="sec talisman-sec" id="talisman-zone">' +
      '<div class="sec-top"><h3>내 사주 맞춤 부적</h3><span>' + (on ? (esc(a.ko) + ' · 열림') : '봉인됨') + '</span></div>' +
      lead +
      '<div class="tal-wrap' + (on ? ' is-open' : ' is-locked') + '">' +
      talImg(a, on, true) +
      '<p class="tal-name"><b>' + esc(a.ko) + '</b></p>' +
      (on ? '<p class="tal-paid"><b>결제 완료</b> · ' + won(CONFIG.PRICING.talisman.price) + '</p>' : '') +
      '<p class="tal-why"><i>왜 이 부적 · ' + esc(who) + '</i>' + esc(a.why) + '</p>' +
      (C.v44 && C.v44.funBasis ? '<p class="tal-why-basis">' + esc(C.v44.funBasis(c)) + '</p>' : '') +
      '<p class="tal-cap">' + esc(a.cap) + (on ? '. ' + esc(a.origin) : '.') + '</p>' +
      talVoiceLine(c.menu) +
      (on
        ? '<div class="tal-acts"><button type="button" class="cta cta-main cta-sm is-wide" data-talisman-lock>잠금화면에 걸어 두기</button>' +
          '<button type="button" class="cta cta-sub cta-sm" data-talisman-save>9:16 배경화면 저장</button>' +
          '<button type="button" class="cta cta-sub cta-sm" data-talisman-share>공유하기</button></div>' +
          talGuideLine() +
          '<button type="button" class="cta cta-ghost cta-sm" data-bujeok-go>부적소에서 스무 장 더 보기</button>' +
          '<p class="pw-note">잠금화면용은 상단 1/3을 비운 1080×1920 PNG라 시계·위젯에 가리지 않습니다</p>'
        : '<button type="button" class="cta cta-main" data-talisman>내 사주 맞춤 ' + esc(a.ko) + ' 풀기 · ' + won(CONFIG.PRICING.talisman.price) + '</button>' +
          '<button type="button" class="cta cta-ghost cta-sm" data-bujeok-go>부적소에서 스무 장 구경하기</button>' +
          '<p class="pw-note">결제하면 봉인이 풀리고 잠금화면·배경화면으로 저장하고 보낼 수 있습니다</p>') +
      '<canvas id="talisman-canvas" width="1080" height="1920" style="display:none"></canvas>' +
      '</div></div>';
  }

  function othersZone(c) {
    var rest = FAN_KEYS.filter(function (k) { return k !== c.menu; });
    return '<div class="sec others-zone" id="others-zone">' +
      '<div class="sec-top"><h3>다른 선생님은 뭐라 할까?</h3><span>한 장 ' + won(CONFIG.PRICING.snack.price) + '</span></div>' +
      '<p class="others-lead">같은 사주도 보는 자리가 다릅니다. 다른 선생님 카드도 한 장 뽑아 보세요.</p>' +
      '<div class="others-list">' + rest.map(function (k) {
        var ex = C.expertFor(k), p = C.PRODUCTS[k];
        return '<button type="button" class="other-card" data-start="' + k + '">' +
          '<span class="oc-face"><img src="' + ex.portrait + '" alt="" loading="lazy" style="object-position:' + (ex.pos || '50% 20%') + '"></span>' +
          '<span class="oc-body"><i>' + esc(FAN_TAG[k]) + '</i><b>' + esc(ex.name) + '</b>' +
          '<em>“' + esc(ex.quote) + '”</em></span>' +
          '<span class="oc-go">' + won(CONFIG.PRICING.snack.price) + '</span></button>';
      }).join('') + '</div></div>';
  }

  /* v38 — 공유 카드 프라이버시: 고른 한 문장 + 유형·선생만. 이름·생년월일·시각·성별은 카드에 넣지 않는다 */
  var SHARE_IDX = 0, SHARE_NAME_ON = false;
  function shareLinesNow(c) {
    if (C.v38 && C.v38.shareLines) { try { var a = C.v38.shareLines(c); if (a && a.length) return a; } catch (e) { } }
    return (c && c.toneEnd) ? [c.toneEnd] : [];
  }
  function shareLineNow(c) { var a = shareLinesNow(c); return a[SHARE_IDX] || a[0] || ''; }
  function topicUrl(c) { return location.origin + location.pathname + '#/' + c.menu; }
  function shareCopyText(c) { return '“' + shareLineNow(c) + '”\n' + c.tone.name + ' · 사주서당\n' + topicUrl(c); }
  function shareZone(c) {
    var lines = shareLinesNow(c);
    var cur = lines[SHARE_IDX] ? SHARE_IDX : 0;
    return '<div class="sec share-zone" id="share-zone">' +
      '<div class="sec-top"><h3>내 사주 카드</h3><span>한 장으로 간직하기</span></div>' +
      '<div class="card-wrap"><img id="card-preview" alt="내 사주 카드 미리보기"></div>' +
      '<div class="v38-lines" role="group" aria-label="공유할 한 문장 고르기">' +
      '<p class="v38-k">공유할 한 문장</p>' +
      lines.map(function (s, i) { return '<button type="button" class="v38-line' + (i === cur ? ' is-on' : '') + '" data-v38-line="' + i + '">“' + esc(s) + '”</button>'; }).join('') +
      '</div>' +
      '<label class="v38-nameopt"><input type="checkbox" id="v38-nameopt"' + (SHARE_NAME_ON ? ' checked' : '') + '><span>카드에 내 이름 넣기</span></label>' +
      '<div class="share-btns">' +
      '<button type="button" class="cta cta-main" data-share-native>공유하기</button>' +
      '<button type="button" class="cta cta-sub" data-card>카드 이미지 저장</button>' +
      '</div>' +
      '<div class="share-links">' +
      '<button type="button" class="link-btn" data-copy>한 문장 · 링크 복사</button>' +
      '<i class="share-vr" aria-hidden="true"></i>' +
      '<button type="button" class="link-btn" data-invite-copy data-invite-url="' + esc(inviteUrl(c)) + '">친구 초대 링크</button>' +
      '</div>' +
      '<p class="fine">카드와 공유에는 고른 한 문장과 유형·선생만 들어갑니다. 이름·생년월일·태어난 시각은 넣지 않습니다. 링크는 ' + esc(FAN_TAG[c.menu] || c.prod.name) + ' 첫 화면으로 갑니다.</p>' +
      '<canvas id="card-canvas" width="1080" height="1920" style="display:none"></canvas>' +
      '</div>';
  }

  /* ---------------------------------------------------------
     11. 샘플 열기 — 입문(1,900원) → 차감 업셀 → 본편 전체
     --------------------------------------------------------- */
  function scrollPaid() {
    var el = $('#paid-zone');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    anim();
  }
  function unlockIntro() {
    var c = CTX; if (!c) return;
    if (isOpen(c, 'full')) { scrollPaid(); return; }
    if (isOpen(c, 'intro')) { scrollPaid(); return; }
    c.open.introNo = introNo(c);
    c.open.intro = true;
    renderResult();
    scrollPaid();
  }
  /* 9,900원 부적 — 시안에서는 결제 즉시 잠금 해제 (실서비스는 PG 결제 후 같은 플래그를 켠다) */
  function unlockTalisman() {
    var c = CTX; if (!c) return;
    if (talismanUnlocked(c)) return;
    var y = window.scrollY || 0;
    c.open.talisman = true;
    orderSave(c);
    renderResult();
    window.scrollTo(0, y);
    toast(won(CONFIG.PRICING.talisman.price) + ' · 부적을 열었습니다. 잠금화면에 걸어 두세요');
  }
  /* v48 — '한 장 더 보기' 다회 결제(data-snack-more)는 없앴다. 한 장을 펼치면 곧바로 남은 장 전부로 이어진다 */
  /* v29 — 남은 장 전부를 펼친다. 낸 1,990원은 전액 차감된 잔액이 버튼에 적혀 있다 */
  function unlockAll() {
    var c = CTX; if (!c) return;
    if (isOpen(c, 'full')) { scrollPaid(); return; }
    c.open.full = true;
    SEL_NO = 0; JUST_OPENED = 0;
    orderSave(c);
    renderResult();
    var oz = $('#v38-receipt') || $('#opened-zone') || $('#paid-zone');
    if (oz) oz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    /* v39 — 전체 해금 확인 띠가 말하므로 토스트는 띄우지 않는다(Muse) */
    askAI(c);
  }

  /* 실시간 AI 풀이 — 설정이 없거나 응답이 없으면 조용히 로컬 정밀 엔진 그대로 둔다 */
  function askAI(c) {
    var AI = window.HYAI;
    if (!AI || !AI.available() || !c || c.ai.state === 'loading' || c.ai.state === 'done') return;
    c.ai.state = 'loading';
    AI.fetchPaid(c, function (res) {
      if (!res || !res.ok || !res.bodies || !Object.keys(res.bodies).length) {
        c.ai.state = 'fallback';
        renderResult();
        return;
      }
      c.aiBodies = res.bodies;
      c.ai.state = 'done';
      renderResult();
      scrollPaid();
    });
  }

  /* ---------------------------------------------------------
     12. 공유 — 링크(개인정보 없음) / 카드 PNG
     --------------------------------------------------------- */
  function sharePayload(c) {
    var ip = invitePayload(c);
    return {
      v: 1, s: c.sj.dayStem, m: c.mask, t: c.tone.key, p: c.menu,
      d: dailyIndex(),
      e: (c.toneEnd || '').length % 97,
      q: c.toneEnd,
      k: ip.k, ty: ip.t, ic: ip.c
    };
  }
  function encodeShare(o) {
    try {
      var s = JSON.stringify(o);
      return btoa(unescape(encodeURIComponent(s))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    } catch (e) { return ''; }
  }
  function decodeShare(str) {
    try {
      var s = str.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }
  function shareUrl(c) {
    return location.origin + location.pathname + '#share=' + encodeShare(sharePayload(c));
  }

  function fillText(ctx, text, x, y, maxW, lh) {
    var words = String(text).split(' ');
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = t;
    }
    if (line) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return y + lines.length * lh;
  }

  function cardImage(c, cb) {
    var url = (c.tone && (c.tone.resultArt || c.tone.hero)) || c.prod.motif;
    var img = new Image();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = url;
  }

  /* 글자가 넘치면 글자 크기를 줄여 정해진 줄 안에 앉힌다 */
  function cardFit(ctx, text, maxW, maxLines, startSize, minSize, weight, family, step) {
    var size = startSize;
    while (size > minSize) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      var ls = wrapLines(ctx, text, maxW);
      if (ls.length <= maxLines) return { lines: ls, size: size };
      size -= (step || 2);
    }
    ctx.font = weight + ' ' + minSize + 'px ' + family;
    return { lines: wrapLines(ctx, text, maxW).slice(0, maxLines), size: minSize };
  }
  /* v27 — 공유·저장 카드 1080×1920: HTML 족자 카드(.rc-paper)와 같은 디자인.
     어두운 서당 벽에 걸린 한 폭의 족자 — 상·하단 자단목 축 + 금빛 축두 + 비단 배접 + 한지.
     타이틀 한 줄(자동 맞춤) · 설명 줄글 · 키워드 네모칸 3개 · 이름·낙관 */
  function drawSpaced(ctx, txt, x, y, gap) {
    var arr = String(txt).split(''), cur = x;
    for (var i = 0; i < arr.length; i++) {
      ctx.fillText(arr[i], cur, y);
      cur += ctx.measureText(arr[i]).width + (i < arr.length - 1 ? gap : 0);
    }
    return cur;
  }
  function wrapKo(ctx, text, maxW) {
    var words = String(text).split(/\s+/).filter(function (w) { return w.length; });
    var lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
      else line = t;
      /* 한 단어가 한 줄을 넘으면 글자 단위로 끊는다 */
      while (line && ctx.measureText(line).width > maxW) {
        var cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxW) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawCard(canvas, data, img) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    /* 0) 어두운 서당 벽 — 은은한 인주 기운과 금빛 */
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#12101a'); bg.addColorStop(0.5, '#0C0A0E'); bg.addColorStop(1, '#0A080D');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(W * 0.22, H * 0.04, 0, W * 0.22, H * 0.04, H * 0.5);
    rg.addColorStop(0, 'rgba(169,53,43,0.20)'); rg.addColorStop(1, 'rgba(169,53,43,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    var rg2 = ctx.createRadialGradient(W * 0.86, H * 0.10, 0, W * 0.86, H * 0.10, H * 0.42);
    rg2.addColorStop(0, 'rgba(216,178,106,0.10)'); rg2.addColorStop(1, 'rgba(216,178,106,0)');
    ctx.fillStyle = rg2; ctx.fillRect(0, 0, W, H);

    /* 족자 기하 — HTML 320×568.9 카드의 3배(960×1706.7) */
    var PX = 60, PY = 110, PW = 960, PH = 1706.7;
    var BD = 18;                               /* 비단 배접 6px×3 */
    var CX = PX + BD + 33, CW = PW - BD * 2 - 66, CY = PY + BD + 27, CH = PH - BD * 2 - 60;
    var CB = CY + CH;

    /* 1) 족자 위의 매듭 끈 — 가는 곡선 두 가닥 + 매듭 점 (Muse: 직선 삼각형은 아이콘 같다) */
    ctx.strokeStyle = 'rgba(199,165,104,.8)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W / 2, 30); ctx.quadraticCurveTo(W / 2 - 30, 36, W / 2 - 86, PY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2, 30); ctx.quadraticCurveTo(W / 2 + 30, 36, W / 2 + 86, PY - 2); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#d2b478'; ctx.beginPath(); ctx.arc(W / 2, 28, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,.45)'; ctx.beginPath(); ctx.arc(W / 2 - 2, 26, 2, 0, Math.PI * 2); ctx.fill();

    /* 2) 비단 배접 — 먹청 단색에 아주 옅은 결만 (Muse: 이 크기에서 무늬는 노이즈로만 보인다) */
    var silk = ctx.createLinearGradient(PX, PY, PX + PW, PY + PH);
    silk.addColorStop(0, '#2c2e28'); silk.addColorStop(0.5, '#1a1d1a'); silk.addColorStop(1, '#26221d');
    ctx.fillStyle = silk; ctx.fillRect(PX, PY, PW, PH);
    ctx.strokeStyle = 'rgba(214,184,122,.05)'; ctx.lineWidth = 2;
    for (var d = PX + 40; d < PX + PW; d += 90) {
      ctx.beginPath(); ctx.moveTo(d, PY); ctx.lineTo(d, PY + PH); ctx.stroke();
    }

    /* 3) 한지 바탕 */
    var hx = PX + BD, hy = PY + BD, hw = PW - BD * 2, hh = PH - BD * 2;
    var g = ctx.createLinearGradient(0, hy, 0, hy + hh);
    g.addColorStop(0, '#F8F2E4'); g.addColorStop(0.52, '#EFE6D0'); g.addColorStop(1, '#E7DABD');
    ctx.fillStyle = g; ctx.fillRect(hx, hy, hw, hh);
    var hi = ctx.createRadialGradient(hx + hw * 0.14, hy, 0, hx + hw * 0.14, hy, hw * 0.9);
    hi.addColorStop(0, 'rgba(255,255,255,0.5)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hi; ctx.fillRect(hx, hy, hw, hh);
    /* 한지 결 — 옅은 섬유 점 */
    var seed = 20261218;
    var rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (var n = 0; n < 1500; n++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(120,96,58,0.05)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(hx + rnd() * hw, hy + rnd() * hh, 4 + rnd() * 7, 2 + rnd() * 3);
    }
    /* 금박 안쪽 선 · 먹 안쪽 선 */
    ctx.strokeStyle = 'rgba(178,146,84,.62)'; ctx.lineWidth = 3;
    ctx.strokeRect(hx + 1.5, hy + 1.5, hw - 3, hh - 3);
    ctx.strokeStyle = 'rgba(33,29,22,.13)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(hx + 15, hy + 15, hw - 30, hh - 30);

    /* 4) 머리 — 四柱書堂 인장과 맡은 선생 */
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A2F24';
    ctx.font = '800 34.5px "Nanum Myeongjo", serif';
    drawSpaced(ctx, '四柱書堂', CX + 6, CY + 21, 8);
    var pp = String(data.prod || '사주서당').split(/\s{2,}/);
    var prodName = pp.length > 1 ? pp[pp.length - 1] : '';
    var prodTag = pp.length > 1 ? pp.slice(0, -1).join(' ') : pp[0];
    ctx.textAlign = 'right';
    var rx = CX + CW - 6;
    if (prodName) {
      ctx.fillStyle = '#211D16'; ctx.font = '700 36px "Nanum Myeongjo", serif';
      ctx.fillText(prodName, rx, CY + 21);
      rx -= ctx.measureText(prodName).width + 15;
    }
    ctx.fillStyle = '#6A6154'; ctx.font = '500 31.5px "Noto Sans KR", sans-serif';
    ctx.fillText(prodTag, rx, CY + 21);

    /* ---- 타이포 계산 (HTML 카드 CSS×3) ---- */
    var hasPunch = !!(data.punch && String(data.punch).trim());
    var kws = (data.kws && data.kws.length) ? data.kws.slice(0, 3) : [];
    var hasKws = kws.length > 0;

    /* 아래에서 위로: 발(이름·낙관) → 키워드 → 설명 → 타이틀 → 그림 */
    var footBoxH = 15 + 58.125 + 3 + 37.05;
    var footTop = CB - footBoxH;
    var y = footTop - 15;

    var tagFS = 0, tagRows = [], tagRowH = 0, kwTop = 0, kwBlockH = 0, kwText = '';
    if (hasKws) {
      /* v39 (Muse) — 키워드 네모칸 3개를 한 줄 글자로: 「혼자 다 짊어지는 사람 · 지갑에 자물쇠 필요 · 한 번 쓰면 큰손」 */
      kwText = kws.join('  ·  ');
      var kfs = 31.5, kwMaxW = CW - 12;
      ctx.font = '700 ' + kfs + 'px "Nanum Myeongjo", serif';
      while (kfs > 22 && ctx.measureText(kwText).width > kwMaxW) { kfs -= 0.5; ctx.font = '700 ' + kfs + 'px "Nanum Myeongjo", serif'; }
      tagFS = kfs;
      tagRowH = tagFS * 1.3;
      kwBlockH = tagRowH;
      kwTop = y - kwBlockH;
      y = kwTop - 15;
    }

    var pFS = 37.2, pLines = [], pLH = 0, punchTop = 0, punchH = 0;
    if (hasPunch) {
      var pMaxW = CW - 24;
      pFS = 37.2;
      var usedSplit = false;
      for (var loop = 0; loop < 12; loop++) {
        ctx.font = '400 ' + pFS + 'px "Nanum Myeongjo", serif';
        var sp = punchSplit(data.punch);
        usedSplit = !!(sp && ctx.measureText(sp[0]).width <= pMaxW && ctx.measureText(sp[1]).width <= pMaxW);
        pLines = usedSplit ? sp : wrapKo(ctx, data.punch, pMaxW);
        if (pLines.length <= 2 || pFS <= 33.6) break;
        pFS -= 0.6;
      }
      /* 쉼표·마침표가 없어 자동으로 끊은 두 줄이면 앞뒤 줄 길이를 고르게 — 마지막 줄에 한 단어만 남지 않게 */
      if (!usedSplit && pLines.length === 2) {
        var w0 = ctx.measureText(pLines[0]).width, w1 = ctx.measureText(pLines[1]).width;
        if (w0 > w1 * 1.55) {
          for (var bw = 0.98; bw >= 0.68; bw -= 0.02) {
            var tryL = wrapKo(ctx, data.punch, Math.max(pMaxW * bw, w0 * 0.9));
            if (tryL.length === 2) {
              var d0 = ctx.measureText(tryL[0]).width, d1 = ctx.measureText(tryL[1]).width;
              if (Math.abs(d0 - d1) < Math.abs(w0 - w1)) { pLines = tryL; w0 = d0; w1 = d1; }
            }
          }
        }
      }
      pLH = pFS * 1.76;
      punchH = pLines.length * pLH;
      punchTop = y - punchH;
      y = punchTop - 21;
    }

    var titleTxt = String(data.hook || '');
    var tMaxW = CW - 12, tSize = 45, tLines = [], tLH = 0;
    ctx.font = '800 ' + tSize + 'px "Nanum Myeongjo", serif';
    if (hasPunch || hasKws) {
      var tw = ctx.measureText(titleTxt).width;
      if (tw > tMaxW) {
        tSize = Math.max(30, Math.floor(tSize * tMaxW / tw));
        ctx.font = '800 ' + tSize + 'px "Nanum Myeongjo", serif';
      }
      while (tSize > 27 && ctx.measureText(titleTxt).width > tMaxW) { tSize -= 0.5; ctx.font = '800 ' + tSize + 'px "Nanum Myeongjo", serif'; }
      tLines = [titleTxt];
    } else {
      /* 오늘의 한 줄 카드처럼 긴 문장은 두 줄까지 허용 */
      var cf = cardFit(ctx, titleTxt, tMaxW, 2, 45, 30, '800', '"Nanum Myeongjo", serif', 1);
      tSize = cf.size; tLines = cf.lines;
    }
    tLH = tSize * 1.3;
    var titleH = tLines.length * tLH;
    var titleTop = y - titleH;

    /* 5) 그림 한 폭 — 타이틀 위 남는 공간을 채운다 */
    var artTop = CY + 53.4;
    var artH = titleTop - 18 - artTop;
    if (artH > 90) {
      ctx.fillStyle = '#F5EEDC'; ctx.fillRect(CX, artTop, CW, artH);
      ctx.strokeStyle = 'rgba(33,29,22,.55)'; ctx.lineWidth = 3;
      ctx.strokeRect(CX + 1.5, artTop + 1.5, CW - 3, artH - 3);
      var ix = CX + 9, iy = artTop + 9, iw = CW - 18, ih = artH - 18;
      if (img) {
        ctx.save();
        ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
        var pos = String(data.artPos || '50% 50%').split(/\s+/);
        var pxr = (parseFloat(pos[0]) || 50) / 100, pyr = (parseFloat(pos[1]) || 50) / 100;
        var iw0 = img.naturalWidth || img.width, ih0 = img.naturalHeight || img.height;
        if (iw0 && ih0) {
          var sc = Math.max(iw / iw0, ih / ih0);
          var sw = iw / sc, sh = ih / sc;
          var sx = Math.max(0, Math.min(iw0 - sw, (iw0 - sw) * pxr));
          var sy = Math.max(0, Math.min(ih0 - sh, (ih0 - sh) * pyr));
          ctx.drawImage(img, sx, sy, sw, sh, ix, iy, iw, ih);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(33,29,22,.08)'; ctx.fillRect(ix, iy, iw, ih);
      }
      ctx.strokeStyle = 'rgba(33,29,22,.38)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(ix, iy, iw, ih);
    }

    /* 6) 타이틀 — 한 줄 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#211D16';
    ctx.font = '800 ' + tSize + 'px "Nanum Myeongjo", serif';
    tLines.forEach(function (l, k) { ctx.fillText(l, W / 2, titleTop + tLH * (k + 0.5)); });

    /* 7) 설명 — 줄글 */
    if (hasPunch) {
      ctx.fillStyle = '#4A4034';
      ctx.font = '400 ' + pFS + 'px "Nanum Myeongjo", serif';
      pLines.forEach(function (l, k) { ctx.fillText(l, W / 2, punchTop + pLH * (k + 0.5)); });
    }

    /* 8) 키워드 — 네모칸 3개 (한지/먹선, radius 2px×3) */
    if (hasKws) {
      ctx.font = '700 ' + tagFS + 'px "Nanum Myeongjo", serif';
      ctx.fillStyle = '#74592E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(kwText, W / 2, kwTop + tagRowH / 2 + 1);
    }

    /* 9) 발 — 이름·생년월일(왼쪽) · 인주 낙관(오른쪽) */
    ctx.strokeStyle = 'rgba(169,138,79,.55)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(CX + 6, footTop); ctx.lineTo(CX + CW - 6, footTop); ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#211D16';
    ctx.font = '700 46.5px "Nanum Myeongjo", serif';
    ctx.fillText(data.name || '나의 사주', CX + 6, footTop + 15 + 29);
    if (data.birth) {
      ctx.fillStyle = '#5C5446';
      ctx.font = '400 28.5px "Noto Sans KR", sans-serif';
      ctx.fillText(data.birth, CX + 6, footTop + 15 + 58.125 + 3 + 18.5);
    }
    ctx.save();
    ctx.translate(CX + CW - 6 - 60, footTop + 15 + 29 + 12);
    ctx.rotate(-4 * Math.PI / 180);
    ctx.fillStyle = '#B33A2B';
    bjRound(ctx, -60, -60, 120, 120, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(251,238,220,.55)'; ctx.lineWidth = 3.5;
    bjRound(ctx, -52, -52, 104, 104, 6); ctx.stroke();
    ctx.fillStyle = '#FBEFDB';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 68px "Nanum Myeongjo", serif';
    ctx.fillText(data.seal || '書', 0, 4);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';

    /* 10) 상·하단 족자 축 — 자단목 막대 + 금빛 축두 */
    var drawRod = function (cy) {
      var rx = PX - 21, rw = PW + 42, rh = 36;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
      var rgr = ctx.createLinearGradient(0, cy - rh / 2, 0, cy + rh / 2);
      rgr.addColorStop(0, '#5a4232'); rgr.addColorStop(0.3, '#2c1f17'); rgr.addColorStop(0.62, '#19110d'); rgr.addColorStop(1, '#3e2c20');
      bjRound(ctx, rx, cy - rh / 2, rw, rh, 18);
      ctx.fillStyle = rgr; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,224,168,.18)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx + 12, cy - rh / 2 + 6); ctx.lineTo(rx + rw - 12, cy - rh / 2 + 6); ctx.stroke();
      /* 축두 */
      var cap = function (x) {
        var cg = ctx.createLinearGradient(0, cy - 24, 0, cy + 24);
        cg.addColorStop(0, '#d6bb80'); cg.addColorStop(0.16, '#b08f52'); cg.addColorStop(0.55, '#8a6c36'); cg.addColorStop(1, '#5e4620');
        bjRound(ctx, x, cy - 24, 30, 48, 7);
        ctx.fillStyle = cg; ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,200,.28)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x + 5, cy - 20); ctx.lineTo(x + 25, cy - 20); ctx.stroke();
      };
      cap(rx - 12); cap(rx + rw - 18);
    };
    drawRod(PY - 2);                 /* 상단 축 — 위 모서리 */
    drawRod(PY + PH + 2);            /* 하단 축 — 아래 모서리 */

    /* 11) 아래 여백의 서당 이름 */
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(216,178,106,.52)';
    ctx.font = '500 27px "Noto Sans KR", sans-serif';
    ctx.fillText('sajuseodang.kr', W / 2, 1884);
  }

  function wrapLines(ctx, text, maxW) {
    var words = String(text).split(' ');
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }

  function cardDataFor(c) {
    var cl = C.util.cardLine(c);
    /* v38 — 공유 카드 프라이버시: 생년월일·시각·성별은 그리지 않고, 이름은 '넣기'를 켰을 때만. 본문은 고른 한 문장 */
    return {
      prod: (FAN_TAG[c.menu] || c.prod.name) + '   ' + c.tone.name,
      name: SHARE_NAME_ON ? c.name : '',
      birth: '',
      hook: cl.title,
      punch: shareLineNow(c) || cl.punch,
      kws: C.util.keyTags(c),
      artPos: c.tone.resultPos || c.tone.heroPos || '50% 6%',
      seal: c.tone.seal || '書',
      quote: '“' + c.toneEnd + '”',
      foot2: 'sajuseodang.kr'
    };
  }

  /* v30 — 결과 카드 공유 캐시: 카드 PNG(1080×1920)를 결과 화면이 뜬 뒤 미리 만들어 둔다.
     navigator.share를 toBlob 같은 비동기 콜백 뒤에서 부르면 iOS Safari가 NotAllowedError를 내기 때문에,
     '공유하기' 클릭 때는 캐시된 File을 클릭 제스처 안에서 동기로 넘긴다. */
  var RES_CARD = { key: '', blob: null, file: null };
  function resultCardKey(c) {
    var d = cardDataFor(c);
    return [d.name, d.birth, d.hook, d.punch, d.quote, (d.kws || []).join(','), d.seal].join('|');
  }
  function cacheResultCard(c, canvas, cb) {
    if (!canvas || !canvas.toBlob) { if (cb) cb(null); return; }
    var key = resultCardKey(c);
    try {
      canvas.toBlob(function (blob) {
        if (blob) {
          var file = null;
          try { file = new File([blob], 'sajuseodang-card.png', { type: 'image/png' }); } catch (e) { }
          RES_CARD = { key: key, blob: blob, file: file };
        }
        if (cb) cb(blob);
      }, 'image/png');
    } catch (e) { if (cb) cb(null); }
  }
  function drawCardPreview(silent) {
    var c = CTX; if (!c) return;
    var canvas = $('#card-canvas'), preview = $('#card-preview');
    if (!canvas || !preview) return;
    var run = function () {
      cardImage(c, function (img) {
        try {
          drawCard(canvas, cardDataFor(c), img);
          preview.src = canvas.toDataURL('image/png');
          cacheResultCard(c, canvas);
          if (!silent) toast('카드를 만들었습니다. 길게 눌러 저장하거나 아래 버튼을 누르십시오.');
        } catch (e) { if (!silent) toast('카드를 만들지 못했습니다'); }
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
  }

  function downloadCanvas(id, filename) {
    var canvas = $(id); if (!canvas) { toast('카드를 만들지 못했습니다. 화면을 새로 고친 뒤 다시 시도해 주십시오'); return; }
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    try {
      canvas.toBlob(function (blob) {
        if (!blob) { toast('이미지를 만들지 못했습니다'); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        toast(ios
          ? '카드 이미지를 저장했습니다. (iPhone은 파일 앱 > 다운로드에서 확인하십시오)'
          : '카드 이미지를 저장했습니다. (내려받기 폴더에서 확인하십시오)');
      }, 'image/png');
    } catch (e) { toast('이 브라우저에서는 저장이 안 됩니다. 이미지를 길게 눌러 저장하십시오.'); }
  }

  /* v30 — 결과 두루마리 '공유하기'. iOS Safari·Android(삼성 인터넷·크롬) 기본 공유 시트를 연다.
     · 1순위: 미리 만든 카드 PNG 파일 + 링크 — 클릭 제스처 안에서 동기로 navigator.share 호출
     · 2순위: files를 못 쓰거나 실패(AbortError 제외)하면 { title, text, url } 기본 공유 시트
     · 3순위: navigator.share가 없는 PC 등에서만 링크 복사 + 카드 이미지 저장 폴백 */
  function resultCardFileFor(c) {
    var key = resultCardKey(c);
    return (RES_CARD.key === key && RES_CARD.file) ? RES_CARD.file : null;
  }
  function shareTextWithUrl(c) {
    var k = C.util.keyTags(c);
    return '내 사주 키워드 3개 · ' + k.join(' · ') + '\n' + inviteUrl(c);
  }
  function resultShareFallback(c) {
    copyText(shareCopyText(c), '한 문장과 링크를 복사했습니다. 카톡에 붙여 넣으십시오');
    var canvas = $('#card-canvas');
    if (canvas && canvas.toBlob) {
      try {
        canvas.toBlob(function (blob) {
          if (!blob) return;
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = '사주서당_결과카드.png';
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        }, 'image/png');
      } catch (e) { }
    }
  }
  /* 클릭 핸들러 안에서 곧바로(동기로) 불린다 — 앞에 await·setTimeout·toBlob을 두지 않는다 */
  function shareResultCard(c, onNoShare) {
    var url = topicUrl(c);
    var title = '사주서당 · ' + (FAN_TAG[c.menu] || c.prod.name);
    var text = '“' + shareLineNow(c) + '” — ' + c.tone.name + ' · 사주서당';
    var textWithUrl = text + '\n' + url;
    var isAbort = function (err) { return !!(err && err.name === 'AbortError'); };
    var fail = function () { if (onNoShare) onNoShare(url); else resultShareFallback(c); };
    var shareUrlOnly = function () {
      try {
        var p = navigator.share({ title: title, text: text, url: url });
        if (p && p.catch) p.catch(function (err) { if (isAbort(err)) return; fail(); });
        return true;
      } catch (e) { return false; }
    };
    var file = resultCardFileFor(c);
    var canFile = false;
    if (file && navigator.canShare) { try { canFile = navigator.canShare({ files: [file] }); } catch (e) { } }
    if (canFile) {
      try {
        /* Android 일부 브라우저는 files와 함께 넘긴 url을 버리므로 링크를 본문(text)에도 넣는다 */
        navigator.share({ files: [file], title: title, text: textWithUrl, url: url }).catch(function (err) {
          if (isAbort(err)) return;        /* 사용자가 공유 시트를 닫음 — 조용히 무시 */
          if (!shareUrlOnly()) fail();     /* files 실패 → URL·텍스트 공유 시트로 폴백 */
        });
        return;
      } catch (e) { /* 동기 예외 → 아래 URL 공유로 */ }
    }
    if (shareUrlOnly()) return;
    fail();
  }
  function cardShare() {
    var c = CTX; if (!c) return;
    if (!navigator.share) { resultShareFallback(c); return; }
    shareResultCard(c);
    /* 카드 PNG가 아직 준비 전이면 URL 공유를 띄운 뒤 지금 만들어 둔다(다음 탭부터 파일 공유) */
    var key = resultCardKey(c);
    if (!(RES_CARD.key === key && RES_CARD.blob)) drawCardPreview(true);
  }

  function copyShare(anchor) {
    var c = CTX; if (!c) return;
    copyText(shareCopyText(c), '한 문장과 링크를 복사했습니다', anchor);
  }

  /* 복사가 막힌 브라우저에서는 주소창에도 없는 링크라, 화면에 그대로 남겨 직접 복사하게 한다 */
  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.readOnly = true;
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function linkBox(txt, anchor) {
    var old = document.querySelector('.link-box');
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.className = 'link-box';
    box.innerHTML = '<p>자동 복사가 막혔습니다. 아래 주소를 길게 눌러 복사해 주십시오.</p>';
    var input = document.createElement('input');
    input.type = 'text'; input.className = 'link-in'; input.readOnly = true; input.value = txt;
    box.appendChild(input);
    var host = (anchor && anchor.parentNode) ? anchor.parentNode : (document.querySelector('.view.is-active') || document.body);
    host.appendChild(box);
    try { input.focus(); input.setSelectionRange(0, txt.length); } catch (e) { }
    return box;
  }
  function copyText(txt, okMsg, anchor) {
    var done = function () { toast(okMsg); };
    var fail = function () { linkBox(txt, anchor); toast('자동 복사가 막혔습니다. 아래 주소를 길게 눌러 복사해 주십시오'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { if (legacyCopy(txt)) done(); else fail(); });
      return;
    }
    if (legacyCopy(txt)) done(); else fail();
  }

  /* ---------- 친구 초대 링크 (#invite=) — 이름·생년월일 없이 사주 파생값만 ----------
     v55 — 2단계: 일간(s)에 더해 일지(db)와 오행 개수(el, 여섯 글자)를 링크에 담는다.
     이름·생년월일·년주·질문은 넣지 않는다. 파생값도 사주 일부라 복사 전에 고지한다(shareInviteCopy).
     ?invite= v2 링크는 계속 읽는다. 새 링크는 서버 접속 기록에 남지 않게 #을 쓴다. */
  function ocSixOf(sj) {
    var c = { mok: 0, hwa: 0, to: 0, geum: 0, su: 0 };
    for (var i = 0; i < 3; i++) {
      var p = sj.pillars[i]; if (!p) continue;
      if (p.s !== null && p.s !== undefined) c[E.elOfStem(p.s)] += 1;
      if (p.b !== null && p.b !== undefined) c[E.elOfBranch(p.b)] += 1;
    }
    return E.EL_ORDER.map(function (k) { return c[k]; });
  }
  function invitePayload(c) {
    var tIdx = 0;
    C.TYPE8.forEach(function (x, i) { if (x === c.type8) tIdx = i; });
    return {
      v: 3, s: c.sj.dayStem, db: c.sj.dayBranch, el: ocSixOf(c.sj), t: tIdx, p: c.menu,
      k: C.util.keyTags(c),
      c: (hash(String(c.seed || c.sjWord)) % 46656).toString(36)
    };
  }
  function inviteUrl(c) {
    return location.origin + location.pathname + '#invite=' + encodeShare(invitePayload(c));
  }
  function inviteParam() {
    var q = (location.search || '').replace(/^\?/, '');
    var m = q.match(/(?:^|&)invite=([^&]+)/);
    if (m) return decodeURIComponent(m[1]);
    var h = (location.hash || '');
    if (h.indexOf('#invite=') === 0) return h.slice(8);
    return '';
  }

  /* ---------- 네이티브 공유 (카톡·SNS) — 안 되면 링크 복사 ---------- */
  function shareNative(c) {
    if (!c) return;
    var fallback = function () { copyText(shareCopyText(c), '공유 창을 쓸 수 없어 한 문장과 링크를 복사했습니다. 카톡에 붙여 넣으십시오'); };
    if (!navigator.share) { fallback(); return; }
    /* 미리 만들어 둔 카드 파일이 있으면 클릭 제스처 안에서 바로 공유 시트를 연다 */
    if (resultCardFileFor(c) || !$('#card-canvas') || !$('#card-canvas').toBlob) { shareResultCard(c, fallback); return; }
    /* 캐시 전이면 예전처럼 캔버스를 PNG로 만들어 공유(안 되면 링크 복사) */
    var url = topicUrl(c);
    var title = '사주서당 · ' + (FAN_TAG[c.menu] || c.prod.name);
    var text = '“' + shareLineNow(c) + '” — ' + c.tone.name + ' · 사주서당';
    var canvas = $('#card-canvas');
    try {
      canvas.toBlob(function (blob) {
        try {
          var file = blob ? new File([blob], 'sajuseodang-card.png', { type: 'image/png' }) : null;
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: title, text: text + '\n' + url, url: url }).catch(function (err) {
              if (err && err.name === 'AbortError') return;
              navigator.share({ title: title, text: text, url: url }).catch(function (e2) { if (!(e2 && e2.name === 'AbortError')) fallback(); });
            });
            return;
          }
        } catch (e) { }
        navigator.share({ title: title, text: text, url: url }).catch(function (err) { if (!(err && err.name === 'AbortError')) fallback(); });
      }, 'image/png');
    } catch (e) {
      /* v38 — 캔버스를 내보낼 수 없으면(오염 등) 카드 없이 한 문장과 링크만 공유 */
      shareResultCard(c, fallback);
    }
  }
  /* v55 — 초대 링크에는 사주 일부(일간·일지·오행 개수)가 담긴다. 복사 전에 한 번 알리고 확인을 받는다 */
  function shareInviteCopy(anchor) {
    if (!CTX) return;
    var old = document.getElementById('inv-notice');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.id = 'inv-notice';
    box.innerHTML = '<div class="inv-notice" role="note">' +
      '<p><b>복사하기 전에 확인해 주세요.</b> 초대 링크에는 이름과 생년월일이 아니라 사주 일부(일간·일지·오행 개수)와 유형·키워드가 담깁니다. 링크를 받은 사람은 누구나 열어 볼 수 있어요.</p>' +
      '<button type="button" class="cta cta-sub cta-sm" data-invite-copy-now>위 내용 확인, 링크 복사하기</button>' +
      '<button type="button" class="inv-notice-x" data-invite-copy-cancel>닫기</button></div>';
    var host = (anchor.closest && anchor.closest('.v29-invite, .v44-share, .rc-links, .share-links')) || anchor.parentNode;
    host.parentNode.insertBefore(box, host.nextSibling);
    if (box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function inviteCopyNow(btn) {
    if (!CTX) return;
    var box = document.getElementById('inv-notice');
    copyText(inviteUrl(CTX), '초대 링크를 복사했습니다. 카톡에 붙여 넣으십시오', btn);
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  /* ---------- 사주 맞춤 부적 이미지 (미리 그린 붓글씨 한지 부적) ---------- */
  function talBlob(a, cb) {
    var done = false;
    var finish = function (b) { if (done) return; done = true; cb(b); };
    try {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = img.naturalWidth || 720;
          cv.height = img.naturalHeight || 1280;
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) { finish(b); }, 'image/jpeg', 0.93);
        } catch (e) { finish(null); }
      };
      img.onerror = function () { finish(null); };
      img.src = a.img;
    } catch (e) { finish(null); }
    setTimeout(function () { finish(null); }, 8000);
  }
  /* v43 — 부적 PNG 내보내기 공통: 9:16 배경화면(일반) · 잠금화면(상단 1/3 비움) */
  function talCanvasBlob(id, name, wish, opts, cb) {
    bjImage(id, function () {
      var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
      try { bjPaint(cv, id, name, wish, opts); } catch (e) { cb(null); return; }
      try { cv.toBlob(function (b) { cb(b); }, 'image/png'); } catch (e) { cb(null); }
    });
  }
  function downloadTalismanPng(id, name, wish, opts, fileOf, okMsg) {
    var t = TAL8[id]; if (!t) return;
    var run = function () {
      talCanvasBlob(id, name, wish, opts, function (blob) {
        if (!blob) { toast('이미지를 만들지 못했습니다. 화면을 새로 고친 뒤 다시 시도해 주십시오'); return; }
        var url = URL.createObjectURL(blob);
        var el = document.createElement('a');
        el.href = url; el.download = fileOf(t);
        document.body.appendChild(el); el.click();
        setTimeout(function () { URL.revokeObjectURL(url); el.remove(); }, 5000);
        toast(bjIOS() ? okMsg + ' · 파일 앱 > 다운로드에서 확인하십시오' : okMsg + ' · 내려받기 폴더에서 확인하십시오');
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
  }
  function saveTalisman() {
    var c = CTX; if (!c) return;
    var a = talOf(c);
    downloadTalismanPng(a.key, c.name, '', { lock: false }, function (t) { return '사주서당_' + t.ko + '_배경화면.png'; }, a.ko + ' 배경화면을 저장했습니다');
  }
  function saveTalismanLock() {
    var c = CTX; if (!c) return;
    var a = talOf(c);
    downloadTalismanPng(a.key, c.name, '', { lock: true }, function (t) { return '사주서당_' + t.ko + '_잠금화면.png'; }, a.ko + ' 잠금화면을 저장했습니다');
  }
  function shareTalisman() {
    var c = CTX; if (!c) return;
    var a = talOf(c);
    var url = inviteUrl(c);
    var text = a.ko + ' · ' + a.main + ' — 내 사주로 고른 부적';
    var fallback = function () { saveTalisman(); toast('공유 창을 쓸 수 없어 이미지로 저장했습니다'); };
    if (!navigator.share) { fallback(); return; }
    talBlob(a, function (blob) {
      try {
        var file = blob ? new File([blob], 'sajuseodang-' + a.key + '.jpg', { type: 'image/jpeg' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: '사주서당 · 내 맞춤 부적', text: text, url: url }).catch(fallback);
          return;
        }
      } catch (e) { }
      navigator.share({ title: '사주서당 · 내 맞춤 부적', text: text, url: url }).catch(fallback);
    });
  }


  /* ---------------------------------------------------------
     v18 — 부적소(符籍所) · 20종 도감 · 낙관 각인 · 친구에게 보내기
     결과지 없이도 들어오는 단독 화면. 해제 여부와 이름·소원은 이 기기에만 남긴다.
     --------------------------------------------------------- */
  var BJ_KEY = 'sajuseodang.bujeok.v1';
  var BJ = { cat: 'all', tag: '', id: null, gift: null };
  var BJ_IMG = {};
  /* 분류를 고르지 않았을 때 먼저 보여 줄 고민 — 20종 도감에서 가장 많이 걸리는 자리 */
  var BJ_TOP = ['돈이 자꾸 샌다', '취업/이직 앞두고 있다', '술자리 줄이고 싶다', '상대가 요즘 다르다', '시험이 코앞이다', '혼자 다 하고 있다'];

  function bjRead() {
    try { return JSON.parse(localStorage.getItem(BJ_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function bjWrite(o) {
    try { localStorage.setItem(BJ_KEY, JSON.stringify(o)); } catch (e) { }
  }
  function bjHas(id) {
    var b = bjRead(); return !!(b.open && b.open[id]);
  }
  function bjOpenIds(ids) {
    var b = bjRead(); b.open = b.open || {};
    var now = Date.now();
    ids.forEach(function (id) { if (!b.open[id]) b.open[id] = now; });
    bjWrite(b);
  }
  function bjNak() {
    var b = bjRead(); return b.nak || {};
  }
  function bjSetNak(nak) {
    var b = bjRead(); b.nak = nak; bjWrite(b);
  }
  function bjPr() { return CONFIG.PRICING.bujeok; }
  function bjIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function bjCatKo(k) {
    for (var i = 0; i < TAL_CATS.length; i++) if (TAL_CATS[i].key === k) return TAL_CATS[i].ko;
    return '';
  }
  /* 분류(cat)와 고민 태그(tag)로 20종을 걸러 낸다 */
  function bjIds(cat, tag) {
    return TAL_ORDER.filter(function (id) {
      var t = TAL8[id]; if (!t) return false;
      if (cat && cat !== 'all' && t.cat !== cat) return false;
      if (tag && (t.gomin || []).indexOf(tag) < 0) return false;
      return true;
    });
  }
  function bjCount(cat) { return cat === 'all' ? TAL_ORDER.length : bjIds(cat, '').length; }
  function bjToday() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function bjVal(sel) { var el = $(sel); return el ? String(el.value || '').trim() : ''; }

  /* 부적 그림 — 이미지가 아직 없으면 한지 바탕에 이름을 세로로 쓴 대체 그림을 보여 준다 */
  function bjArt(t, on, opt) {
    var mini = opt === 'mini';
    /* v24 — 잠김이면 블러 + 잠금 표시(목록 카드는 작은 자물쇠, 상세는 안내) + 封 도장.
       열리면 도장·자물쇠가 사라지고 선명하게 보인다 */
    return '<img class="tal-img bj-img" src="' + esc(t.img) + '" alt="' + esc(t.ko + ' 부적') + '" loading="lazy" decoding="async">' +
      '<span class="bj-ph" aria-hidden="true"><span class="bj-ph-han">' + esc(t.hanja) + '</span>' +
      '<span class="bj-ph-nm">' + esc(t.ko) + '</span><span class="bj-ph-now">그리는 중</span></span>' +
      (on ? (mini ? '' : '<span class="bj-open-mark">열림</span>')
        : lockBadgeHtml(bjPr().one, mini) + '<span class="bj-seal" aria-label="잠김">封</span>');
  }

  function bjCard(id) {
    var t = TAL8[id], on = bjHas(id);
    var hit = (BJ.tag && (t.gomin || []).indexOf(BJ.tag) >= 0) ? BJ.tag : '';
    return '<button type="button" class="bj-card' + (on ? ' is-open' : '') + (hit ? ' is-hit' : '') + '" data-bj-open="' + esc(id) + '"' +
      ' aria-label="' + esc(t.ko + (on ? ' 열림, 눌러서 보기' : ' 잠금, 눌러서 보기')) + '">' +
      '<span class="bj-art">' + bjArt(t, on, 'mini') + '</span>' +
      '<span class="bj-card-txt"><b>' + esc(t.ko) + '</b>' + (hit ? '<i class="bj-card-hit">' + esc(hit) + '</i>' : '') + '</span></button>';
  }

  function bjListHtml() {
    var cat = BJ.cat || 'all';
    var cats = C.v43 && C.v43.cats ? C.v43.cats : TAL_CATS;
    var chips = [{ key: 'all', ko: '전체' }].concat(cats).map(function (c) {
      var on = cat === c.key;
      return '<button type="button" class="bj-chip' + (on ? ' is-on' : '') + '" data-bj-cat="' + esc(c.key) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c.ko) + '<i>' + bjCount(c.key) + '</i></button>';
    }).join('');

    var pool = [];
    if (cat === 'all') pool = BJ_TOP.slice();
    else bjIds(cat, '').forEach(function (id) {
      (TAL8[id].gomin || []).forEach(function (g) { if (pool.indexOf(g) < 0) pool.push(g); });
    });
    pool = pool.slice(0, 8);
    var tags = pool.map(function (g) {
      return '<button type="button" class="bj-tagchip' + (BJ.tag === g ? ' is-on' : '') + '" data-bj-tag="' + esc(g) + '">' + esc(g) + '</button>';
    }).join('');

    var catLead = (cat !== 'all' && C.v43 && C.v43.catLead) ? C.v43.catLead(cat) : '고민 유형을 고르면 그 고민에 맞는 부적만 골라 걸러 드립니다.';
    var ids = bjIds(cat, BJ.tag);
    var h = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="홈으로">←</button>' +
      '<span class="subbar-title">부적소</span><span class="tag-free">' + TAL_ORDER.length + '종</span></header>' +
      '<div class="bj-hero"><h1 class="bj-hero-h">부적소</h1>' +
      '<p class="bj-hero-l">스무 장의 부적을 벽에 걸어 두었습니다. 고민을 고르면 그 자리에 맞는 부적을 내어 드립니다.</p>' +
      '<p class="bj-hero-n">고민에 맞는 부적 한 장 · ' + won(bjPr().one) + '</p></div>' +
      '<div class="bj-filter" role="group" aria-label="고민 유형">' + chips + '</div>' +
      '<p class="bj-cat-lead">' + esc(catLead) + '</p>' +
      '<div class="bj-tagrow" role="group" aria-label="고민으로 찾기"><span class="bj-tagrow-k">고민으로 찾기</span>' + tags + '</div>' +
      '<p class="bj-count">' + ids.length + '장' + (BJ.tag ? ' · “' + esc(BJ.tag) + '”' : (cat === 'all' ? '' : ' · ' + esc(bjCatKo(cat)))) + '</p>' +
      '<div class="bj-grid">' + ids.map(bjCard).join('') + '</div>' +
      (ids.length ? '' : '<div class="empty"><p>이 고민에 걸린 부적이 없습니다.</p><span>분류를 전체로 바꿔 다시 보십시오.</span></div>') +
      '<section class="bj-note"><p>부적은 마음을 정하는 도구입니다. 진료·법률 판단·투자 결정을 대신하지 않습니다.</p>' +
      '<p>해제한 부적은 이 기기에만 남습니다.</p></section>' +
      footHtml();
    return h;
  }

  function bjThreePicks(id) {
    var t = TAL8[id]; if (!t) return [id];
    var overlap = function (k) {
      return (TAL8[k].gomin || []).filter(function (g) { return (t.gomin || []).indexOf(g) >= 0; }).length;
    };
    var peers = TAL_ORDER.filter(function (k) { return k !== id && TAL8[k] && TAL8[k].cat === t.cat; });
    peers.sort(function (a, b) { return (overlap(b) - overlap(a)) || (TAL_ORDER.indexOf(a) - TAL_ORDER.indexOf(b)); });
    return [id].concat(peers.slice(0, 2));
  }
  function bjThreeNames(id) { return bjThreePicks(id).map(function (k) { return TAL8[k].ko; }); }

  function bjNakHtml(id) {
    var t = TAL8[id];
    var m = bjNak();
    var nm = m.name || (CTX && CTX.name) || '';
    var ws = m.wish || '';
    var hasCtxMenu = !!(CTX && CTX.menu && (C.v43 && C.v43.voices && C.v43.voices[CTX.menu]));
    return '<div class="bj-nak" id="bj-nak">' +
      '<p class="tal-paid"><b>결제 완료</b> · ' + won(bjPr().one) + '</p>' +
      '<div class="bj-sec-top"><h3>낙관 각인 · 잠금화면</h3><span>이름 · 소원 한 줄</span></div>' +
      '<p class="bj-nak-lead">이름과 소원을 넣으면 부적 아래에 붉은 도장으로 찍어 폰 배경화면으로 만들어 드립니다. 상단 1/3을 비운 잠금화면용으로도 저장할 수 있습니다.</p>' +
      '<div class="bj-prev-wrap"><canvas id="bj-prev" class="bj-prev" width="1080" height="1920" aria-label="배경화면 미리보기"></canvas></div>' +
      '<label class="bj-field"><span>이름 (내 이름 또는 친구 이름)</span>' +
      '<input id="bj-name" type="text" maxlength="8" autocomplete="off" placeholder="동글" value="' + esc(nm) + '"></label>' +
      '<label class="bj-field"><span>소원 한 줄</span>' +
      '<input id="bj-wish" type="text" maxlength="24" autocomplete="off" placeholder="올해는 돈이 남게" value="' + esc(ws) + '"></label>' +
      talVoiceLine(t.cat, true) +
      '<div class="bj-acts">' +
      '<button type="button" class="cta cta-main cta-sm" data-bj-lock-save>잠금화면에 걸어 두기</button>' +
      '<button type="button" class="cta cta-sub cta-sm" data-bj-save>9:16 배경화면 저장</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-bj-gift>친구에게 보내기</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-bj-copy>링크 복사</button>' +
      '</div>' +
      talGuideLine() +
      '<p class="pw-note">잠금화면용 PNG 1080×1920 · 상단 1/3 비움(시계·위젯 가림 방지) · 이 기기에서만 만들어지고 서버로 보내지 않습니다</p>' +
      '</div>';
  }

  function bjDetailHtml(id) {
    var t = TAL8[id]; if (!t) return '';
    var on = bjHas(id), idx = TAL_ORDER.indexOf(id) + 1;
    var fitTag = (BJ.tag && (t.gomin || []).indexOf(BJ.tag) >= 0) ? BJ.tag : '';
    var hasCtxMenu = !!(CTX && CTX.menu && (C.v43 && C.v43.voices && C.v43.voices[CTX.menu]));
    var h = '<header class="subbar"><button type="button" class="icon-btn" data-bj-list aria-label="부적소로">←</button>' +
      '<span class="subbar-title">' + esc(t.ko) + '</span><span class="tag-free">' + idx + ' / ' + TAL_ORDER.length + '</span></header>' +
      '<div class="bj-detail">' +
      '<div class="bj-art-big' + (on ? ' is-open' : '') + '">' + bjArt(t, on) + '</div>' +
      '<h1 class="bj-h1">' + esc(t.ko) + '</h1>' +
      '<p class="bj-lead">' + esc(t.cap) + '</p>' +
      (fitTag ? '<div class="bj-fit"><b>고르신 고민 · ' + esc(fitTag) + '</b>' +
        '<p>이 부적이 왜 맞나면 — ' + esc(t.eff) + '.</p>' +
        '<em>' + esc(t.keep) + '.</em></div>' : '') +
      '<div class="bj-gomin">' + (t.gomin || []).map(function (g) {
        return '<button type="button" class="bj-tagchip' + (g === fitTag ? ' is-on' : '') + '" data-bj-tag-go="' + esc(g) + '">' + esc(g) + '</button>';
      }).join('') + '</div>' +
      '<ul class="bj-facts">' +
      '<li><i>전통 효능</i><b>' + esc(t.eff) + '</b></li>' +
      '<li><i>지니는 법</i><b>' + esc(t.keep) + '</b></li>' +
      '</ul>' +
      '<p class="bj-origin">' + esc(t.origin) + '</p>';
    if (!on) {
      h += '<div class="bj-buy">' +
        talVoiceLine(t.cat, true) +
        '<button type="button" class="cta cta-main" data-bj-one="' + esc(id) + '">이 부적 한 장 풀기 · ' + won(bjPr().one) + '</button>' +
        '<button type="button" class="cta cta-ghost cta-sm" data-bj-gift>친구에게 이 부적 보내기</button>' +
        '<p class="pw-note">결제하면 봉인이 풀리고 잠금화면·배경화면으로 저장할 수 있습니다</p></div>';
    } else {
      h += bjNakHtml(id);
    }
    h += '<button type="button" class="cta cta-ghost cta-sm bj-more" data-bj-cat-go="' + esc(t.cat) + '">' +
      esc(bjCatKo(t.cat)) + ' 부적 더 보기</button>';
    h += '</div>';
    return h;
  }

  function bjGiftHtml(g) {
    var t = TAL8[g.gift];
    if (!t) {
      return '<header class="subbar"><button type="button" class="icon-btn" data-bj-list aria-label="부적소로">←</button>' +
        '<span class="subbar-title">받은 부적</span></header>' +
        '<div class="empty"><p>부적 링크가 올바르지 않습니다.</p><span>보낸 사람에게 링크를 다시 받아 주십시오.</span>' +
        '<button type="button" class="cta cta-main" data-bj-list>부적소 둘러보기</button></div>';
    }
    var on = bjHas(g.gift), from = g.from || '친구';
    return '<header class="subbar"><button type="button" class="icon-btn" data-bj-list aria-label="부적소로">←</button>' +
      '<span class="subbar-title">받은 부적</span><span class="tag-free">선물</span></header>' +
      '<div class="bj-gift">' +
      '<p class="bj-gift-k">' + esc(from) + '님이 보낸</p>' +
      '<div class="bj-art-big is-open bj-gift-art">' + bjArt(t, true, 'mini') + '</div>' +
      '<h1 class="bj-h1">[' + esc(t.ko) + ']</h1>' +
      '<p class="bj-lead">' + esc(t.cap) + '</p>' +
      (g.msg ? '<blockquote class="bj-gift-msg">“' + esc(g.msg) + '”</blockquote>' : '') +
      '<p class="bj-gift-hint">' + esc(t.eff) + '. ' + esc(t.keep) + '.</p>' +
      '<div class="bj-gift-acts">' +
      '<button type="button" class="cta cta-main" data-bj-receive="' + esc(g.gift) + '">' +
      (on ? '내 부적으로 열기' : '이 부적 내 부적으로 받기') + '</button>' +
      '<button type="button" class="cta cta-sub" data-bj-list>부적소 둘러보기</button></div>' +
      '<p class="pw-note">선물받은 부적은 받는 사람에게 따로 결제를 받지 않습니다 · 링크에는 보낸 사람이 적은 이름과 소원 한 줄만 담깁니다</p>' + +
      '</div>';
  }

  function renderBujeok(r) {
    r = r || {};
    var host = $('#view-bujeok'); if (!host) return;
    if (typeof r.gift === 'string' && r.gift) {
      BJ.gift = { gift: r.gift, from: r.from || '', msg: r.msg || '' };
      BJ.id = null;
      host.innerHTML = bjGiftHtml(BJ.gift);
      show('bujeok'); setTab(''); hideTabs(true);
      return;
    }
    BJ.gift = null;
    if (r.cat) { BJ.cat = r.cat; BJ.tag = ''; BJ.id = null; }
    if (r.id && TAL8[r.id]) {
      BJ.id = r.id;
      host.innerHTML = bjDetailHtml(r.id);
      show('bujeok'); setTab(''); hideTabs(true);
      bjBindNak();
      return;
    }
    BJ.id = null;
    host.innerHTML = bjListHtml();
    show('bujeok'); setTab(''); hideTabs(true);
  }

  function bjBindNak() {
    ['#bj-name', '#bj-wish'].forEach(function (sel) {
      var el = $(sel); if (!el) return;
      el.addEventListener('input', function () { bjPaintPreview(); });
      el.addEventListener('change', bjSaveNak);
    });
    bjPaintPreview();
  }
  function bjSaveNak() {
    if (!BJ.id) return;
    bjSetNak({ name: bjVal('#bj-name').slice(0, 8), wish: bjVal('#bj-wish').slice(0, 24) });
  }

  /* ---------- 9:16 배경화면 캔버스 (부적 + 낙관 + 소원) ---------- */
  function bjImage(id, cb) {
    var t = TAL8[id];
    if (!t) { cb(null); return; }
    if (BJ_IMG[id] !== undefined) { cb(BJ_IMG[id]); return; }
    var im = new Image();
    im.onload = function () { BJ_IMG[id] = im.naturalWidth ? im : null; cb(BJ_IMG[id]); };
    im.onerror = function () { BJ_IMG[id] = null; cb(null); };
    try { im.src = t.img; } catch (e) { BJ_IMG[id] = null; cb(null); }
    setTimeout(function () { if (BJ_IMG[id] === undefined) { BJ_IMG[id] = null; cb(null); } }, 6000);
  }
  function bjRound(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  /* 이미지가 없을 때 캔버스에 그리는 대체 한지 부적 — 도착하면 이 그림 위에 진짜 부적이 덮인다 */
  function bjPaper(g, t, x, y, w, h) {
    var pg = g.createLinearGradient(x, y, x + w, y + h);
    pg.addColorStop(0, '#F1CB3F'); pg.addColorStop(0.5, '#E8BB2B'); pg.addColorStop(1, '#F3D04B');
    g.fillStyle = pg; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(169,53,43,.8)'; g.lineWidth = 8; g.strokeRect(x + 24, y + 24, w - 48, h - 48);
    g.strokeStyle = 'rgba(169,53,43,.45)'; g.lineWidth = 3; g.strokeRect(x + 42, y + 42, w - 84, h - 84);
    g.fillStyle = '#A9352B';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 38px "Nanum Myeongjo", serif';
    g.fillText('勅 令', x + w / 2, y + 132);
    var chars = String(t.ko || '부적').replace(/부$/, '').split('');
    var top = y + 226, bottom = y + h - 150;
    var fs = Math.min(150, Math.floor((bottom - top) / Math.max(1, chars.length)));
    var startY = top + (bottom - top - fs * chars.length) / 2 + fs * 0.55;
    g.font = '800 ' + fs + 'px "Nanum Myeongjo", serif';
    chars.forEach(function (ch, i) { g.fillText(ch, x + w / 2, startY + fs * i); });
    g.font = '400 24px "Noto Sans KR", sans-serif';
    g.fillStyle = 'rgba(169,53,43,.65)';
    g.fillText(t.hanja || '', x + w / 2, y + h - 96);
  }
  /* 붉은 낙관 — 이름 두 글자를 세로로 새긴다 */
  function bjStamp(g, x, y, s, name) {
    var chars = String(name || '복').replace(/\s+/g, '').slice(0, 2).split('');
    if (!chars.length) chars = ['복'];
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(169,53,43,.94)';
    bjRound(g, 0, 0, s, s, 7); g.fill();
    g.strokeStyle = 'rgba(251,239,219,.6)'; g.lineWidth = 2.5;
    bjRound(g, 5, 5, s - 10, s - 10, 4); g.stroke();
    g.fillStyle = '#FBEFDB';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var fs = Math.round(s * 0.42);
    g.font = '700 ' + fs + 'px "Nanum Myeongjo", serif';
    if (chars.length >= 2) {
      g.fillText(chars[0], s / 2, s * 0.29);
      g.fillText(chars[1], s / 2, s * 0.72);
    } else {
      g.fillText(chars[0], s / 2, s * 0.52);
    }
    g.restore();
  }
  function bjPaint(cv, id, name, wish, opts) {
    var t = TAL8[id]; if (!t || !cv) return;
    opts = opts || {};
    var W = cv.width, H = cv.height, g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#120D13'); bg.addColorStop(0.55, '#0C0910'); bg.addColorStop(1, '#070509');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (opts.lock) { bjPaintLock(g, W, H, id, t, name, wish); return; }
    var rg = g.createRadialGradient(W / 2, H * 0.34, 24, W / 2, H * 0.34, H * 0.62);
    rg.addColorStop(0, 'rgba(169,53,43,.34)'); rg.addColorStop(1, 'rgba(169,53,43,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(216,178,106,.4)'; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
    g.strokeStyle = 'rgba(216,178,106,.14)'; g.lineWidth = 1.5; g.strokeRect(48, 48, W - 96, H - 96);

    var iw = 720, ih = 1280, ix = (W - iw) / 2, iy = 150;
    var draw = function (img) {
      if (img) g.drawImage(img, ix, iy, iw, ih);
      else bjPaper(g, t, ix, iy, iw, ih);
      g.strokeStyle = 'rgba(244,227,190,.5)'; g.lineWidth = 2; g.strokeRect(ix - 1, iy - 1, iw + 2, ih + 2);

      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(216,178,106,.8)';
      g.font = '600 26px "Noto Sans KR", sans-serif';
      g.fillText('符 籍 所', W / 2, 92);

      var by = iy + ih;
      var nm = String(name || '').trim() || '이름 없음';
      var ws = String(wish || '').trim();
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(201,169,108,.92)';
      g.font = '600 21px "Noto Sans KR", sans-serif';
      g.fillText(t.ko + ' · ' + t.hanja, ix, by + 50);

      var fsN = 46;
      g.fillStyle = '#F4E3BE';
      g.font = '700 ' + fsN + 'px "Nanum Myeongjo", serif';
      while (g.measureText(nm).width > 500 && fsN > 24) {
        fsN -= 2; g.font = '700 ' + fsN + 'px "Nanum Myeongjo", serif';
      }
      g.fillText(nm, ix, by + 112);
      var nmW = g.measureText(nm).width;
      g.fillStyle = 'rgba(154,140,121,.92)';
      g.font = '400 20px "Noto Sans KR", sans-serif';
      g.fillText('님의 부적', ix + nmW + 12, by + 112);

      if (ws) {
        g.save();
        g.translate(ix, by + 190);
        g.rotate(-0.011);
        g.fillStyle = '#E8D8B6';
        g.font = 'italic 400 34px "Gowun Batang", "Nanum Myeongjo", serif';
        wrapLines(g, '“' + ws + '”', 650).slice(0, 2).forEach(function (ln, i) { g.fillText(ln, 0, i * 46); });
        g.restore();
      }
      bjStamp(g, ix + iw - 118, by + 44, 108, nm);

      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(216,178,106,.2)'; g.fillRect(W / 2 - 140, H - 196, 280, 1);
      g.fillStyle = 'rgba(154,140,121,.92)';
      g.font = '400 22px "Noto Sans KR", sans-serif';
      g.fillText('사주서당 · 부적소', W / 2, H - 148);
      g.fillStyle = 'rgba(126,118,116,.85)';
      g.font = '400 18px "Noto Sans KR", sans-serif';
      g.fillText(bjToday(), W / 2, H - 112);
    };
    var cached = BJ_IMG[id];
    if (cached === undefined) { draw(null); bjImage(id, function (im) { draw(im); }); }
    else draw(cached || null);
  }
  /* v43 — 잠금화면용 1080×1920: 상단 1/3(640px)은 비워 둔다(시계·위젯 가림 방지).
     부적과 낙관·이름·소원은 아래쪽 2/3에만 둔다. */
  function bjPaintLock(g, W, H, id, t, name, wish) {
    var rg = g.createRadialGradient(W / 2, H * 0.62, 24, W / 2, H * 0.62, H * 0.5);
    rg.addColorStop(0, 'rgba(169,53,43,.30)'); rg.addColorStop(1, 'rgba(169,53,43,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    var iw = 549, ih = 976, ix = (W - iw) / 2, iy = 640;
    var draw = function (img) {
      if (img) g.drawImage(img, ix, iy, iw, ih);
      else bjPaper(g, t, ix, iy, iw, ih);
      g.strokeStyle = 'rgba(244,227,190,.5)'; g.lineWidth = 2; g.strokeRect(ix - 1, iy - 1, iw + 2, ih + 2);
      var by = iy + ih;   /* 1616 */
      var hasName = !!String(name || '').trim();
      var nm = hasName ? String(name).trim() : '사주서당';
      var ws = String(wish || '').trim();
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(201,169,108,.92)';
      g.font = '600 22px "Noto Sans KR", sans-serif';
      g.fillText(t.ko + ' · ' + t.hanja, ix, by + 38);
      var fsN = 40;
      g.fillStyle = '#F4E3BE';
      g.font = '700 ' + fsN + 'px "Nanum Myeongjo", serif';
      while (g.measureText(nm).width > 360 && fsN > 22) { fsN -= 2; g.font = '700 ' + fsN + 'px "Nanum Myeongjo", serif'; }
      g.fillText(nm, ix, by + 92);
      if (hasName) {
        var nmW = g.measureText(nm).width;
        g.fillStyle = 'rgba(154,140,121,.92)';
        g.font = '400 20px "Noto Sans KR", sans-serif';
        g.fillText('님의 부적', ix + nmW + 10, by + 92);
      }
      if (ws) {
        g.fillStyle = '#E8D8B6';
        g.font = 'italic 400 30px "Gowun Batang", "Nanum Myeongjo", serif';
        wrapLines(g, '“' + ws + '”', 500).slice(0, 2).forEach(function (ln, i) { g.fillText(ln, ix, by + 142 + i * 42); });
      }
      bjStamp(g, ix + iw - 88, by + 20, 80, nm);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(154,140,121,.92)';
      g.font = '400 22px "Noto Sans KR", sans-serif';
      g.fillText('사주서당 · 부적소', W / 2, H - 74);
      g.fillStyle = 'rgba(126,118,116,.85)';
      g.font = '400 18px "Noto Sans KR", sans-serif';
      g.fillText(bjToday(), W / 2, H - 40);
    };
    var cached = BJ_IMG[id];
    if (cached === undefined) { draw(null); bjImage(id, function (im) { draw(im); }); }
    else draw(cached || null);
  }
  function bjPaintPreview() {
    var cv = $('#bj-prev');
    if (!cv || !BJ.id) return;
    bjPaint(cv, BJ.id, bjVal('#bj-name'), bjVal('#bj-wish'));
  }

  function bjSave() {
    var id = BJ.id; if (!id) return;
    var t = TAL8[id];
    var nm = bjVal('#bj-name'), ws = bjVal('#bj-wish');
    bjSetNak({ name: nm, wish: ws });
    downloadTalismanPng(id, nm, ws, { lock: false }, function (tt) { return '사주서당_' + tt.ko + '_배경화면.png'; }, t.ko + ' 배경화면을 저장했습니다');
  }
  function bjSaveLock() {
    var id = BJ.id; if (!id) return;
    var t = TAL8[id];
    var nm = bjVal('#bj-name'), ws = bjVal('#bj-wish');
    bjSetNak({ name: nm, wish: ws });
    downloadTalismanPng(id, nm, ws, { lock: true }, function (tt) { return '사주서당_' + tt.ko + '_잠금화면.png'; }, t.ko + ' 잠금화면을 저장했습니다');
  }

  function bjGiftUrl(id, from, msg) {
    return location.origin + location.pathname + '#/bujeok?gift=' + encodeURIComponent(id) +
      '&from=' + encodeURIComponent(from || '') + '&msg=' + encodeURIComponent(msg || '');
  }
  function bjGiftLine(t, from, msg) {
    return (from ? from + '님이 보낸 ' : '') + '[' + t.ko + '] 부적' + (msg ? '\n“' + msg + '”' : '') + '\n사주서당 부적소';
  }
  function bjSend() {
    var id = BJ.id; if (!id) return;
    var t = TAL8[id];
    var nm = bjVal('#bj-name'), ws = bjVal('#bj-wish');
    bjSetNak({ name: nm, wish: ws });
    var url = bjGiftUrl(id, nm, ws);
    var line = bjGiftLine(t, nm, ws);
    var copyFallback = function () {
      copyText(url, '부적 링크를 복사했습니다. 카톡에 붙여 넣으십시오', null);
    };
    if (!navigator.share) { copyFallback(); return; }
    var run = function () {
      bjImage(id, function () {
        var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
        try { bjPaint(cv, id, nm, ws); } catch (e) { }
        var go = function (blob) {
          try {
            if (blob && window.File && navigator.canShare) {
              var file = new File([blob], 'sajuseodang-' + id + '.png', { type: 'image/png' });
              if (navigator.canShare({ files: [file] })) {
                navigator.share({ files: [file], title: line.split('\n')[0], text: line, url: url }).catch(copyFallback);
                return;
              }
            }
          } catch (e) { }
          navigator.share({ title: line.split('\n')[0], text: line, url: url }).catch(copyFallback);
        };
        try { cv.toBlob(go, 'image/png'); } catch (e) { go(null); }
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
  }
  function bjCopyLink() {
    var id = BJ.id; if (!id) return;
    var t = TAL8[id];
    var nm = bjVal('#bj-name'), ws = bjVal('#bj-wish');
    bjSetNak({ name: nm, wish: ws });
    copyText(bjGiftUrl(id, nm, ws), '부적 링크를 복사했습니다. 카톡에 붙여 넣으십시오', null);
  }

  /* 데모 결제 — 시안에서는 결제 즉시 봉인이 풀린다 (실서비스는 PG 결제 후 같은 플래그를 켠다) */
  function bjBuyOne(id) {
    if (bjHas(id)) return;
    bjOpenIds([id]);
    renderBujeok({ id: id });
    toast(won(bjPr().one) + ' · ' + TAL8[id].ko + ' 봉인을 풀었습니다. 잠금화면에 걸어 두세요');
  }
  function bjBuyThree(id) {
    var picks = bjThreePicks(id);
    bjOpenIds(picks);
    renderBujeok({ id: id });
    toast(won(bjPr().three || bjPr().one * 3) + ' · 세 장을 풀었습니다 — ' + picks.map(function (k) { return TAL8[k].ko; }).join(' · '));
  }
  function bjReceive(id) {
    if (!TAL8[id]) return;
    bjOpenIds([id]);
    try { history.pushState({ v: 'bujeok' }, '', '#/bujeok/' + id); } catch (e) { }
    renderBujeok({ id: id });
    toast(TAL8[id].ko + '을 받았습니다. 이름과 소원을 넣어 저장해 보십시오');
  }

  /* 부적소 해시 라우트 — #/bujeok · #/bujeok/jaesu · #/bujeok?gift=jaesu&from=..&msg=.. */
  function bjRoute() {
    var h = location.hash || '';
    var pref = '';
    if (h.indexOf('#/bujeok') === 0) pref = '#/bujeok';
    else if (h.indexOf('#/talisman') === 0) pref = '#/talisman';
    if (!pref) return null;
    var rest = h.slice(pref.length);
    if (rest.charAt(0) === '?') {
      var q = {};
      rest.slice(1).split('&').forEach(function (kv) {
        var i = kv.indexOf('='); if (i < 0) return;
        try { q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { }
      });
      return { v: 'bujeok', gift: q.gift || '', from: q.from || '', msg: q.msg || '', id: q.id || '' };
    }
    var m = rest.match(/^\/([a-z]+)$/);
    if (m) return { v: 'bujeok', id: m[1] };
    return { v: 'bujeok' };
  }
  function bjGo(id) {
    var hash = id ? '#/bujeok/' + id : '#/bujeok';
    try { history.pushState({ v: 'bujeok' }, '', hash); } catch (e) { }
    renderBujeok(id ? { id: id } : {});
  }

  /* ---------- 친구 초대 화면 (?invite=) ---------- */
  var INV_REL = {
    same: { line: '같은 기운끼리 만났습니다. 편한데, 둘 다 물러서지 않습니다.' },
    igive: { line: '한쪽이 내어주는 사이입니다. 내어주는 쪽이 먼저 지칩니다.' },
    iget: { line: '받는 쪽이 채워지는 사이입니다. 오래 갈 결에 가깝습니다.' },
    ipress: { line: '한쪽이 세게 밀면 다른 쪽이 조용히 빠져나갑니다.' },
    press: { line: '눌리는 쪽이 생기는 사이입니다. 좋아서 참는 것과는 다릅니다.' }
  };
  /* 본편 compat()와 같은 산식 — 38 + 58×(합 / (합+충)) + 일간 관계 보정, 28~94로 자른다.
     초대는 두 사람 일간 두 글자만 알고 계산하므로 '간이 점수'로 표기한다. */
  var INV_REL_ADJ = { same: 0, igive: 2, iget: 4, ipress: -3, press: -5 };
  function inviteScore(a, b) {
    var sp = stemPairScore(a, b);
    var pw = sp > 0 ? 6 : 0, cw = sp < 0 ? 7 : 0;
    var rel = E.relation(E.elOfStem(a), E.elOfStem(b));
    var v = Math.round(38 + 58 * ((pw + 4) / (pw + cw + 10)) + (INV_REL_ADJ[rel] || 0));
    return Math.max(28, Math.min(94, v));
  }
  function stemPairScore(a, b) {
    var hap = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];
    var chung = [[0, 6], [1, 7], [2, 8], [3, 9]];
    for (var i = 0; i < hap.length; i++) if ((hap[i][0] === a && hap[i][1] === b) || (hap[i][1] === a && hap[i][0] === b)) return 9;
    for (var j = 0; j < chung.length; j++) if ((chung[j][0] === a && chung[j][1] === b) || (chung[j][1] === a && chung[j][0] === b)) return -7;
    return 0;
  }
  function inviteResult(p, raw) {
    var bd = parseSix(raw);
    if (!bd) return null;
    var sj;
    try { sj = E.makeSaju({ y: bd.y, m: bd.m, d: bd.d, hour: null }); } catch (e) { return null; }
    if (!sj || !sj.pillars || sj.pillars[2].s == null) return null;
    var myEl = E.elOfStem(sj.dayStem);
    var rel = E.relation(myEl, E.elOfStem(p.s));
    var base = INV_REL[rel] || INV_REL.same;
    var score = inviteScore(sj.dayStem, p.s);
    var ig = C.ILGAN[sj.dayStem];
    var type = C.TYPE8[E.typeIndex(sj)] || C.TYPE8[0];
    var oc = E.ohaengCount(sj), lackEl = E.EL_ORDER.slice().sort(function (a, b) { return oc[a] - oc[b]; })[0];
    var kws = [type.name, ig.img, E.EL_KO[lackEl] + ' 부족'];
    return { score: score, line: base.line, rel: rel, ig: ig, type: type, kws: kws, sj: sj };
  }
  /* v55 — 2단계 초대: 「두 사람 미리보기」.
     링크에는 초대자의 파생값(일간·일지·오행 개수)만 있고, 받은 사람의 생년월일은 브라우저 안에서만 계산한다.
     본편 궁합 01~04장과 다른 간이 미리보기라 화면 이름을 「두 사람 미리보기」로 한다(01~02장이라 부르지 않는다). */
  var INV_REL_KO = { same: '같은 기운', igive: '내가 내어주는 사이', iget: '내가 받는 사이', ipress: '내가 누르는 사이', press: '눌리는 사이' };
  var BR_REL = {
    same: { ko: '겹침', line: '두 사람 일지가 같은 자리예요. 닮은 만큼 부딪힐 때도 같은 곳에서 부딪히기 쉬워요.' },
    hap6: { ko: '육합', line: '두 사람 일지가 짝을 이루는 자리예요. 가까워지는 힘이 있는 만큼 서로에게 기대려는 마음도 커지기 쉬워요.' },
    hap3: { ko: '삼합', line: '두 사람 일지가 같은 편을 이루는 자리예요. 함께할 때 힘이 커지지만, 약속은 한 번 더 확인하는 편이 좋아요.' },
    chung: { ko: '충', line: '두 사람 일지가 서로 마주 보는 자리예요. 자극이 되는 만큼 부딪히기 쉬워서, 순서를 정해 말하는 편이 좋아요.' },
    hyeong: { ko: '형', line: '두 사람 일지가 서로를 긁는 자리예요. 사소한 말이 길어지기 쉬우니, 한 박자 늦춰 답해 보세요.' },
    pa: { ko: '파', line: '두 사람 일지가 어긋나기 쉬운 자리예요. 약속과 계획을 글로 남겨 두면 오해가 줄어요.' },
    hae: { ko: '해', line: '두 사람 일지가 서로 어긋나 오해가 생기기 쉬운 자리예요. 짐작 대신 말로 확인해 보세요.' },
    none: { ko: '무관', line: '두 사람 일지 사이에 특별한 합이나 충이 없는 자리예요. 큰 자극 없이 평소의 흐름대로 가기 쉬워요.' }
  };
  function invitePreview(p, raw) {
    var bd = parseSix(raw);
    if (!bd) return null;
    var sj;
    try { sj = E.makeSaju({ y: bd.y, m: bd.m, d: bd.d, hour: null }); } catch (e) { return null; }
    if (!sj || !sj.pillars || sj.pillars[2].s == null) return null;
    var myEl = E.elOfStem(sj.dayStem), invEl = E.elOfStem(p.s);
    var rel = E.relation(myEl, invEl);
    var base = INV_REL[rel] || INV_REL.same;
    var ig = C.ILGAN[sj.dayStem];
    var type = C.TYPE8[E.typeIndex(sj)] || C.TYPE8[0];
    var mySix = ocSixOf(sj);
    var invSix = (p.el && p.el.length === 5) ? p.el : null;
    var br = (typeof HYZodiacDaily !== 'undefined' && HYZodiacDaily.relationOf && typeof p.db === 'number')
      ? HYZodiacDaily.relationOf(sj.dayBranch, p.db) : 'none';
    var myOc = {}, invOc = {}, sum = [];
    E.EL_ORDER.forEach(function (k, i) {
      myOc[k] = mySix[i]; invOc[k] = invSix ? invSix[i] : null;
      sum.push({ k: k, v: mySix[i] + (invSix ? invSix[i] : 0) });
    });
    var many = sum.slice().sort(function (a, b) { return b.v - a.v; })[0];
    var lack = sum.slice().sort(function (a, b) { return a.v - b.v; })[0];
    return { rel: rel, line: base.line, br: br, ig: ig, type: type, sj: sj, myOc: myOc, invOc: invOc, many: many.k, lack: lack.k };
  }
  function invPreviewHtml(p, r) {
    var br = BR_REL[r.br] || BR_REL.none;
    var invIg = C.ILGAN[p.s];
    var invType = C.TYPE8[p.t] || C.TYPE8[0];
    var kws = (p.k && p.k.length ? p.k : [r.type.name, r.ig.img, '']).filter(Boolean).slice(0, 3);
    var rows = E.EL_ORDER.map(function (k) {
      var col = { mok: 'var(--mok)', hwa: 'var(--hwa)', to: 'var(--to)', geum: 'var(--geum)', su: 'var(--su)' }[k];
      var mine = r.myOc[k], theirs = r.invOc[k];
      return '<div class="pvp-el-row"><span class="pvp-el-k">' + esc(E.EL_KO[k]) + '</span>' +
        '<span class="pvp-el-bars"><i style="width:' + (mine ? Math.max(10, Math.round(mine / 6 * 100)) : 0) + '%;background:' + col + '"></i>' +
        (theirs == null ? '' : '<i class="is-them" style="width:' + (theirs ? Math.max(10, Math.round(theirs / 6 * 100)) : 0) + '%;background:' + col + '"></i>') + '</span>' +
        '<span class="pvp-el-v">' + mine + (theirs == null ? '' : ' · ' + theirs) + '</span></div>';
    }).join('');
    return '<div class="inv-out v55-preview">' +
      '<p class="inv-kicker">두 사람 미리보기</p>' +
      '<p class="inv-line">' + esc(r.line) + '</p>' +
      '<div class="pvp-rows">' +
      '<div class="pvp-row"><span>일간</span><b>내 ' + esc(E.STEM[r.sj.dayStem] + ' ' + r.ig.ko) + ' × 친구 ' + esc(invIg.han + ' ' + invIg.ko) + '</b><em>' + esc(INV_REL_KO[r.rel] || '') + '</em></div>' +
      '<div class="pvp-row"><span>일지</span><b>내 ' + esc(E.BRANCH[r.sj.dayBranch]) + ' × 친구 ' + esc(E.BRANCH[p.db]) + '</b><em>' + esc(br.ko) + '</em></div>' +
      '<p class="inv-note">' + esc(br.line) + '</p></div>' +
      '<div class="pvp-el"><p class="pvp-el-legend"><b>오행 개수</b><span>내 · 친구 (여섯 글자씩 · 시간 제외)</span></p>' + rows + '</div>' +
      '<p class="inv-note">둘을 합치면 ' + esc(E.EL_KO[r.many]) + ' 기운이 가장 많고, ' + esc(E.EL_KO[r.lack]) + ' 기운이 가장 적어요.</p>' +
      '<p class="inv-note">두 사람 일간·일지와 오행 개수만 대 본 미리보기예요. 여덟 글자(시간을 알면 시주까지)와 상황·질문까지 함께 보는 궁합 본편 무료 네 장과는 달라요.</p>' +
      '<div class="kw-row">' + kws.map(function (x, i) { return '<span class="kw"><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<p class="inv-my">내 유형은 <b>' + esc(r.type.name) + '</b>, 일간은 <b>' + esc(r.ig.ko) + ' ' + esc(r.ig.img) + '</b>입니다.</p>' +
      '<p class="inv-my">친구는 <b>' + esc(invType.name) + '</b>, 일간은 <b>' + esc(invIg.ko) + ' ' + esc(invIg.img) + '</b>이에요.</p>' +
      '<button type="button" class="cta cta-main" data-start="match">두 사람 궁합 본편 무료로 보기</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-start="wealth">내 사주로 다음 궁금증 열기</button>' +
      '</div>';
  }
  function renderInvite() {
    var raw = inviteParam();
    var p = decodeShare(raw);
    var host = $('#view-invite');
    if (!host) return;
    var isV3 = !!(p && p.v === 3 && typeof p.db === 'number' && p.el && p.el.length === 5);
    if (!p || !C.ILGAN[p.s] || (p.v !== 2 && !isV3)) {
      host.innerHTML = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
        '<span class="subbar-title">친구가 보낸 사주</span></header><div class="empty"><p>초대 링크가 올바르지 않습니다.</p>' +
        '<span>친구에게 링크를 다시 받아 주십시오. 링크에는 이름과 생년월일이 들어가지 않습니다.</span>' +
        '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button></div>';
      show('invite'); setTab(''); hideTabs(false);
      return;
    }
    var ig = C.ILGAN[p.s];
    var type = C.TYPE8[p.t] || C.TYPE8[0];
    var kws = (p.k && p.k.length ? p.k : [type.name, ig.img, '확인을 못 견딤']).slice(0, 3);
    var html = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">친구가 보낸 사주</span><span class="tag-free">초대 코드</span></header>';
    html += '<div class="invite">' +
      '<p class="inv-kicker">초대 코드 ' + esc(String(p.c || '').toUpperCase()) + '</p>' +
      '<h1 class="inv-h"><b>' + esc(type.name) + '</b>이 보낸 사주</h1>' +
      '<p class="inv-sub">' + esc(ig.img) + ' · ' + esc(ig.core) + '</p>' +
      '<div class="kw-row">' + kws.map(function (x, i) { return '<span class="kw"><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="inv-form"><p class="inv-label">' + (isV3 ? '내 생년월일 여섯 자리만 넣으면 두 사람 미리보기가 바로 나옵니다. (양력)' : '내 생년월일 여섯 자리만 넣으면 두 사람 기운이 몇 점인지 바로 나옵니다.') + '</p>' +
      '<input type="tel" inputmode="numeric" id="inv-birth" class="text-in num" maxlength="6" placeholder="예: 960503" autocomplete="off" />' +
      '<button type="button" class="cta cta-main" data-invite-go>' + (isV3 ? '두 사람 미리보기 보기' : '나랑 궁합 몇 점인지 보기') + '</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-start="destiny">내 사주 넣고 키워드 3개 뽑기</button>' +
      '<p class="fine">생년월일은 이 화면에서 계산에만 쓰고 저장하지 않습니다. 친구에게도 전송되지 않습니다.</p></div>' +
      '<div id="inv-out"></div>' +
      '<p class="fine">' + (isV3 ? '이 링크에는 친구의 이름도 생년월일도 없습니다. 일간·일지·오행 개수와 유형·키워드만 담깁니다.' : '이 링크에는 친구의 이름도 생년월일도 없습니다. 유형·일간·키워드 3개만 담깁니다.') + '</p>' +
      '</div>';
    host.innerHTML = html;
    show('invite'); setTab(''); hideTabs(false);
    window.__invPayload = p;
  }
  function inviteGo() {
    var p = window.__invPayload;
    var el = $('#inv-birth');
    var out = $('#inv-out');
    if (!p || !el || !out) return;
    if (p.v === 3) {
      var r3 = invitePreview(p, el.value.trim());
      if (!r3) { toast('생년월일 여섯 자리를 확인해 주십시오. 예: 960503'); return; }
      out.innerHTML = invPreviewHtml(p, r3);
      anim();
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var r = inviteResult(p, el.value.trim());
    if (!r) { toast('생년월일 여섯 자리를 확인해 주십시오. 예: 960503'); return; }
    out.innerHTML = '<div class="inv-out">' +
      C.util.gaugeHtml(r.score, '일간 간이 궁합', '두 사람 일간 두 글자와 천간 합·충만 본 값 · 본편은 여덟 글자를 모두 대조', '/100') +
      '<p class="inv-line">' + esc(r.line) + '</p>' +
      '<p class="inv-note">간이 점수입니다. 본편에서 두 원국의 여덟 글자를 모두 대조하면 보통 ±20점 안팎에서 달라집니다.</p>' +
      '<div class="kw-row">' + r.kws.map(function (x, i) { return '<span class="kw"><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<p class="inv-my">내 유형은 <b>' + esc(r.type.name) + '</b>, 일간은 <b>' + esc(r.ig.ko) + ' ' + esc(r.ig.img) + '</b>입니다.</p>' +
      '<button type="button" class="cta cta-main" data-start="match">두 사람 궁합 본편 보기</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-start="wealth">내 사주로 다음 궁금증 열기</button>' +
      '</div>';
    anim();
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------------------------------------------------
     13. 오늘의 띠별 한 줄 (v51)
     · 날짜·오늘의 일진(천간·지지) → 열두 띠 그리드 → 고른 띠의 출생연도별 한 줄.
     · 문장은 zodiac-daily.js(명리 일진 엔진)가 날짜·띠·출생연도로 계산한다.
     · data/daily-zodiac.json(GitHub Actions가 날마다 새로 커밋)을 먼저 읽고,
       날짜가 다르거나 못 읽으면 그 자리에서 같은 엔진으로 계산한다.
     --------------------------------------------------------- */
  function dailyIndex() {
    var t = today();
    return Math.abs(hash('daily|' + t.y + '-' + t.m + '-' + t.d)) % 12;
  }
  var ZD_JSON = 'data/daily-zodiac.json';
  var ZD_FINE = '띠별 한 줄은 태어난 해의 띠와 연간, 오늘의 일진으로 지은 짧은 참고입니다. 사주 원국으로 본 풀이는 따로 있습니다. 날짜가 바뀌면 문장도 새로 바뀝니다.';
  var ZD_SEL = -1;       /* 고른 띠 index(0=쥐). -1이면 이 기기의 출생연도 → 없으면 쥐띠 */
  var ZD_PAYLOAD = null; /* 지금 화면에 그린 하루치 묶음 */
  var ZD_MINE_YEAR = 0;  /* 이 기기에 남은 주문의 출생연도(있으면 그 해를 표시) */

  /* v55 — 홈 「오늘의 한 줄」 카드 + 띠 선택 기억(기기에 띠 index만 저장, 생년월일 아님) */
  var ZODIAC_PICK_KEY = 'sajuseodang.zodiac.v1';
  function zdPickRead() {
    try { var raw = localStorage.getItem(ZODIAC_PICK_KEY); if (raw === null) return -1; var n = +raw; return (n >= 0 && n <= 11) ? n : -1; } catch (e) { return -1; }
  }
  function zdPickWrite(i) {
    try { localStorage.setItem(ZODIAC_PICK_KEY, String(((i % 12) + 12) % 12)); } catch (e) { }
  }
  /* 홈 카드에 쓸 오늘의 한 줄 고르기.
     · 저장된 출생연도(주문 기록 → 저장 프로필)가 범위(1958~2007) 안이면 내 띠·내 출생연도의 한 줄.
     · 없으면 「오늘의 띠별 한 줄」에서 고른 띠 → 그 띠의 출생연도 중 날짜 해시로 한 해를 골라 그 줄.
     · 띠별 한 줄은 선생 말투가 아니므로 선생 이름은 붙이지 않는다. */
  function homeDailyPick() {
    if (typeof HYZodiacDaily === 'undefined') return null;
    var P = zdBuildLocal(today());
    if (!P || !P.zodiac || !P.zodiac.length) return null;
    var y = zdSavedYear();
    if (y) {
      var zi = HYZodiacDaily.zodiacOfYear(y), z = P.zodiac[zi], e = null;
      (z.years || []).forEach(function (x) { if (x.year === y) e = x; });
      if (e) return { P: P, z: z, e: e, mine: true, year: y };
    }
    var pick = zdPickRead();
    var z2 = P.zodiac[pick >= 0 ? pick : dailyIndex()] || P.zodiac[0];
    if (!z2.years || !z2.years.length) return null;
    var e2 = z2.years[hash('homeDaily|' + P.date + '|' + z2.key) % z2.years.length];
    return { P: P, z: z2, e: e2, mine: false, year: 0 };
  }
  function homeDailyHtml() {
    var pk = homeDailyPick();
    if (!pk || !pk.e) {
      /* 엔진을 못 읽으면 v51 띠바 그대로 */
      return '<button type="button" class="ribbon" data-tab-go="daily" aria-label="오늘의 띠별 한 줄 보러가기">' +
        '<span class="ribbon-mark" aria-hidden="true">今</span><b>오늘의 한 줄</b><i>열두 띠 · 출생연도별</i>' +
        '<span class="ribbon-go">보러가기<u aria-hidden="true">›</u></span></button>';
    }
    var d = today();
    var dtxt = d.m + '월 ' + d.d + '일 ' + dowKo(d.dow) + '요일';
    return '<button type="button" class="hd-card" data-tab-go="daily" aria-label="오늘의 한 줄 — ' + esc(pk.z.ko) + '띠에게 전하는 한마디, 띠별 운세 보기">' +
      '<span class="hd-top"><span class="ribbon-mark" aria-hidden="true">今</span><b>오늘의 한 줄</b><i>' + dtxt + '</i>' +
      '<span class="hd-go">' + (pk.mine ? '내 띠 운세 보기' : '열두 띠 운세 보기') + '<u aria-hidden="true">›</u></span></span>' +
      '<span class="hd-who">' + esc(pk.z.ko) + '띠에게 전하는 한마디' +
      (pk.mine ? '<em>내 출생연도 ' + pk.year + '년생</em>' : '') + '</span>' +
      '<span class="hd-line">“' + esc(pk.e.line) + '”</span>' +
      '</button>';
  }

  function zdSavedYear() {
    try {
      var ords = ordersRead();
      for (var i = 0; i < ords.length; i++) {
        var y = ords[i] && ords[i].input && ords[i].input.y;
        if (y >= HYZodiacDaily.YEAR_FROM && y <= HYZodiacDaily.YEAR_TO) return y;
      }
    } catch (e) { }
    try {
      var pf = profileRead();
      var py = pf && pf.y;
      if (py >= HYZodiacDaily.YEAR_FROM && py <= HYZodiacDaily.YEAR_TO) return py;
    } catch (e2) { }
    return 0;
  }
  function zdBuildLocal(d) {
    if (typeof HYZodiacDaily === 'undefined') return null;
    return HYZodiacDaily.build({ y: d.y, m: d.m, d: d.d });
  }
  function zdGridHtml(P) {
    return '<div class="z-grid" id="z-grid" role="tablist" aria-label="열두 띠">' +
      P.zodiac.map(function (z, i) {
        var on = i === ZD_SEL;
        return '<button type="button" role="tab" class="z-tab' + (on ? ' is-on' : '') + '" data-zodiac="' + i + '"' +
          ' aria-selected="' + (on ? 'true' : 'false') + '" tabindex="' + (on ? '0' : '-1') + '">' +
          '<i aria-hidden="true">' + esc(z.han) + '</i><b>' + esc(z.ko) + '</b></button>';
      }).join('') + '</div>';
  }
  function zdPanelHtml(P) {
    var z = P.zodiac[ZD_SEL] || P.zodiac[0];
    var rows = z.years.map(function (e) {
      var mine = ZD_MINE_YEAR && e.year === ZD_MINE_YEAR;
      return '<li class="z-year' + (mine ? ' is-mine' : '') + '">' +
        '<div class="z-year-top"><b>' + e.year + '년생</b>' +
        '<span class="z-year-tag">' + esc(e.ganji) + ' · ' + esc(e.sip) + ' · ' + esc(e.relKo) + '</span>' +
        (mine ? '<em class="z-mine">내 출생연도</em>' : '') + '</div>' +
        '<p class="z-line">' + esc(e.line) + '</p></li>';
    }).join('');
    return '<div class="z-head"><h3>' + esc(z.ko) + '띠<span>' + esc(z.han) + '</span></h3>' +
      '<p>출생연도별 오늘의 한 줄</p></div>' +
      '<ul class="z-years">' + rows + '</ul>';
  }
  function zdSelect(i) {
    ZD_SEL = ((i % 12) + 12) % 12;
    zdPickWrite(ZD_SEL);   /* v55 — 고른 띠를 기억해 다음에 홈 카드·이 화면에 그 띠부터 */
    var host = $('#zd-panel');
    if (host && ZD_PAYLOAD) host.innerHTML = zdPanelHtml(ZD_PAYLOAD);
    $$('#z-grid [data-zodiac]').forEach(function (b) {
      var on = (+b.getAttribute('data-zodiac')) === ZD_SEL;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
  }
  function zdBindGrid() {
    var g = $('#z-grid');
    if (!g) return;
    g.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-zodiac]') : null;
      if (b) zdSelect(+b.getAttribute('data-zodiac'));
    });
    g.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      zdSelect(ZD_SEL + d);
      var cur = $('#z-grid [data-zodiac="' + ZD_SEL + '"]');
      if (cur) cur.focus();
    });
  }
  /* GitHub Actions가 날마다 새로 커밋하는 data/daily-zodiac.json을 먼저 읽는다.
     오늘 날짜가 맞고 형식이 맞을 때만 받아들이고, 아니면 그 자리에서 엔진으로 계산한다. */
  function zdFetchToday(d, key) {
    if (typeof fetch !== 'function' || typeof HYZodiacDaily === 'undefined') return;
    fetch(ZD_JSON + '?d=' + key.replace(/-/g, ''), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !HYZodiacDaily.valid(j, key)) return;
        if (!(STATE.view === 'daily' && ZD_PAYLOAD && ZD_PAYLOAD.date === key)) return;
        ZD_PAYLOAD = j;
        var host = $('#zd-panel');
        if (host) host.innerHTML = zdPanelHtml(j);
      })
      .catch(function () { });
  }
  function renderDaily() {
    var D = C.DAILY;
    var d = today();
    var key = d.y + '-' + pad2(d.m) + '-' + pad2(d.d);
    var line = D.lines[dailyIndex() % D.lines.length];
    var P = zdBuildLocal(d);
    ZD_PAYLOAD = P;
    ZD_MINE_YEAR = (typeof HYZodiacDaily !== 'undefined') ? zdSavedYear() : 0;
    if (ZD_SEL < 0) ZD_SEL = ZD_MINE_YEAR ? HYZodiacDaily.zodiacOfYear(ZD_MINE_YEAR) : (zdPickRead() >= 0 ? zdPickRead() : 0);
    var html = '';
    html += '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">오늘의 띠별 한 줄</span></header>';
    html += '<div class="daily z-daily">';
    html += '<p class="daily-date">' + d.y + '년 ' + d.m + '월 ' + d.d + '일 ' + dowKo(d.dow) + '요일</p>';
    if (P) {
      var ij = P.iljin;
      html += '<div class="z-iljin">' +
        '<span class="z-iljin-k">오늘의 일진</span>' +
        '<b class="z-iljin-han">' + esc(ij.han) + '</b>' +
        '<span class="z-iljin-ko">' + esc(ij.ko) + '일 · ' + esc(ij.dayNote) + '</span></div>';
      html += '<section class="z-block" aria-label="띠 고르기">' +
        '<div class="z-head"><h3>띠를 고르십시오</h3><p>열두 띠</p></div>' + zdGridHtml(P) + '</section>';
      html += '<section class="z-block z-panel-block" id="zd-panel" role="tabpanel" aria-live="polite">' + zdPanelHtml(P) + '</section>';
    }
    html += '<section class="z-quote">' +
      '<div class="z-head"><h3>오늘의 서당 한 줄</h3><p>날짜로 뽑는 문장</p></div>' +
      '<blockquote class="daily-quote">' + esc(line) + '</blockquote>' +
      '<p class="daily-sub">' + esc(D.sub) + '</p>' +
      '<div class="card-wrap"><img id="daily-preview" alt="오늘의 한 줄 카드 미리보기"></div>' +
      '<canvas id="daily-canvas" width="1080" height="1920" style="display:none"></canvas>' +
      '<button type="button" class="cta cta-sub" data-daily-card>오늘의 한 줄 카드 저장</button>' +
      '</section>';
    html += '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button>';
    html += '<p class="fine">' + esc(ZD_FINE) + '</p>';
    html += '</div>';
    $('#view-daily').innerHTML = html;
    if (P) { zdBindGrid(); zdFetchToday(d, key); }
    setTimeout(function () { drawDailyCard(); }, 120);
  }
  function drawDailyCard() {
    var canvas = $('#daily-canvas'), preview = $('#daily-preview');
    if (!canvas || !preview) return;
    var D = C.DAILY;
    var d = today();
    var line = D.lines[dailyIndex() % D.lines.length];
    var paint = function (img) {
      try {
        drawCard(canvas, {
          prod: '오늘의 한 줄',
          name: d.m + '월 ' + d.d + '일',
          birth: d.y + '년 ' + dowKo(d.dow) + '요일',
          hook: line,
          punch: '',
          kws: [],
          seal: '書',
          quote: '',
          foot2: 'sajuseodang.kr'
        }, img || null);
        preview.src = canvas.toDataURL('image/png');
      } catch (e) { }
    };
    var run = function () {
      var img = new Image();
      img.onload = function () { paint(img); };
      img.onerror = function () { paint(null); };
      img.src = 'assets/motif-love.webp';
      setTimeout(function () { if (!preview.getAttribute('src')) paint(null); }, 1500);
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
  }

  /* ---------------------------------------------------------
     14. 내 사주 (이 기기 보관함)
     --------------------------------------------------------- */
  function renderMine() {
    var list = readStore();
    var ords = ordersRead();
    var html = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">내 사주</span><span class="v39-tagnote">이 기기에만</span></header>';
    html += '<div class="mine v39-mine">';
    /* v38 — 내 책장: 구매한 풀이(로컬 주문).
       v39 (Muse) — 카드+2버튼 그리드를 목록 행으로. 행 전체가 「이어서 보기」, 삭제는 오른쪽 작은 글자.
       알약 배지·반복 안내는 하단 한 줄로. 메타 용어(일간·가면 점수)는 뺀다. */
    if (ords.length) {
      html += '<div class="v38-shelf v39-shelf" id="v38-shelf"><div class="sec-top"><h3>내 책장</h3><span>구매한 풀이</span></div><div class="v39-shelf-list">';
      ords.forEach(function (o) {
        var pd = C.PRODUCTS[o.menu] || {};
        var ex = C.expertFor(o.menu);
        var sn = (o.open && o.open.single) || [];
        var st = (o.open && o.open.full) ? '전체 열림' : (sn.length ? sn.slice().sort(function (a, b) { return a - b; }).map(function (n) { return pad2(n) + '장'; }).join(' · ') + ' 열림' : '열린 장 없음');
        if (o.open && o.open.talisman) st += ' · 부적';
        var d = new Date(o.ts || Date.now());
        html += '<div class="v38-shelf-card v39-shelf-row">' +
          '<button type="button" class="v39-shelf-go" data-order-open="' + esc(o.id) + '">' +
          '<b>' + esc(ex.name) + ' · ' + esc(pd.name || o.menu) + '</b>' +
          '<em>' + esc(st) + ' · ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일' + (o.name ? ' · ' + esc(o.name) : '') + '</em>' +
          '</button>' +
          '<button type="button" class="v39-shelf-del" data-order-del="' + esc(o.id) + '">삭제</button></div>';
      });
      html += '</div></div>';
    }
    if (!list.length) {
      if (!ords.length) {
        html += '<div class="empty"><p>아직 저장된 사주가 없습니다.</p><span>결과지를 보면 이 기기에 자동으로 남습니다. 이름·일간·요약만 저장하고, 생년월일은 저장하지 않습니다.</span>' +
          '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button></div>';
      }
    } else {
      html += '<div class="v39-mine-list"><div class="sec-top"><h3>최근 본 사주</h3><span>최근 6개</span></div>';
      list.forEach(function (it) {
        var pd = C.PRODUCTS[it.menu] || C.PRODUCTS.reunion;
        var ex = C.expertFor(it.menu);
        html += '<div class="mine-card v39-mine-row"><div class="mc-top"><b>' + esc(it.name) + '</b><span>' + esc(ex.name) + ' · ' + esc(pd.name) + '</span></div>' +
          '<div class="mc-btns"><a class="mc-btn" href="#share=' + it.payload + '">공유 결과 열기</a>' +
          '<button type="button" class="mc-btn is-del" data-del="' + it.id + '">삭제</button></div></div>';
      });
      html += '</div>';
    }
    if (list.length || ords.length) html += '<p class="mine-note mine-note-end">이 기기에만 저장됩니다. 이어서 볼 때는 생년월일을 다시 묻지 않습니다.</p>';
    html += '</div>';
    $('#view-mine').innerHTML = html;
  }

  /* ---------------------------------------------------------
     15. 공유 결과 보기 (개인정보 없는 링크)
     --------------------------------------------------------- */
  function renderShare() {
    var raw = (location.hash || '').replace('#share=', '');
    var p = decodeShare(raw);
    var host = $('#view-share');
    if (!p || !C.ILGAN[p.s]) {
      host.innerHTML = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
        '<span class="subbar-title">공유된 결과</span></header><div class="empty"><p>링크가 올바르지 않습니다.</p>' +
        '<span>공유 링크는 결과지 하단에서 만들 수 있습니다.</span>' +
        '<button type="button" class="cta cta-main" data-start="wealth">내 사주 보기</button></div>';
      show('share'); setTab(''); hideTabs(false);
      return;
    }
    var ig = C.ILGAN[p.s], tone = C.TONE[p.t] || C.expertFor(p.p);
    var prod = C.PRODUCTS[p.p] || C.PRODUCTS.reunion;
    var html = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">공유된 결과</span><span class="tag-free">요약</span></header>';
    var kws = (p.k && p.k.length ? p.k : [C.TYPE8[(p.ty || 0) % C.TYPE8.length].name, ig.img, '확인을 못 견딤']).slice(0, 3);
    html += '<div class="shared"><p class="shared-kicker">' + esc(prod.name) + ' · ' + esc(tone.name) + '</p>' +
      '<h2 class="shared-h">' + esc(ig.han) + ' ' + esc(ig.img) + '</h2>' +
      '<p class="shared-sub">' + esc(ig.core) + '</p>' +
      '<div class="kw-row">' + kws.map(function (x, i) { return '<span class="kw"><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="shared-score"><span>사회 가면 점수</span><b>' + p.m + ' / 100</b></div>' +
      (typeof p.d === 'number' && C.DAILY ? '<p class="shared-daily-k">오늘의 한 줄 · 사주서당</p><blockquote class="daily-quote">“' + esc(C.DAILY.lines[p.d % C.DAILY.lines.length]) + '”</blockquote>' : '') +
      (p.q ? '<blockquote class="daily-quote">“' + esc(p.q) + '”</blockquote>' : '') +
      '<p class="shared-note">이 링크에는 이름도 생년월일도 담기지 않습니다. 일간·가면 점수·키워드 3개만 옮겨집니다.</p>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-invite-copy>친구 초대 링크 만들기</button>' +
      '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button>' +
      '</div>';
    host.innerHTML = html;
    show('share'); setTab(''); hideTabs(false);
  }

  /* ---------------------------------------------------------
     16. 이벤트
     --------------------------------------------------------- */
  /* v44 — 입력 재사용: 이름·성별·생년월일·시간을 이 기기에 저장하고 두 번째 주제부터 확인 1회로 건너뛴다 */
  var PROFILE_KEY = 'sajuseodang.profile.v44';
  function profileRead() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY); if (!raw) return null;
      var p = JSON.parse(raw);
      if (!p || !p.y || !p.m || !p.d) return null;
      return p;
    } catch (e) { return null; }
  }
  function profileWrite() {
    try {
      if (!(STATE.y && STATE.m && STATE.d)) return;
      localStorage.setItem(PROFILE_KEY, JSON.stringify({
        name: STATE.name || '', gender: STATE.gender === 'm' ? 'm' : 'f',
        y: STATE.y, m: STATE.m, d: STATE.d, cal: STATE.cal || 'solar', leap: !!STATE.leap,
        hour: (typeof STATE.hour === 'number') ? STATE.hour : null,
        hourSet: !!STATE.hourSet, hourAcc: STATE.hourAcc || 'exact'
      }));
    } catch (e) { }
  }
  function profileApply() {
    var p = profileRead();
    if (!p) return false;
    STATE.name = p.name || '';
    STATE.gender = p.gender === 'm' ? 'm' : 'f'; STATE.genderSet = true;
    STATE.y = p.y; STATE.m = p.m; STATE.d = p.d;
    STATE.birthRaw = pad2(p.y % 100) + pad2(p.m) + pad2(p.d);
    STATE.cal = p.cal === 'lunar' ? 'lunar' : 'solar'; STATE.leap = !!p.leap;
    STATE.hour = (typeof p.hour === 'number') ? p.hour : null;
    STATE.hourSet = p.hourSet !== false; STATE.hourAcc = p.hourAcc || 'exact';
    STATE.reuse = true; STATE.profileOk = false;
    return true;
  }
  function profileSummary() {
    var parts = [];
    parts.push(STATE.gender === 'm' ? '남자' : '여자');
    parts.push(dateStr(STATE.y, STATE.m, STATE.d) + (STATE.cal === 'lunar' ? ' 음력' + (STATE.leap ? ' 윤달' : '') : ' 양력'));
    parts.push(STATE.hourSet ? (STATE.hour === null ? '태어난 시간 모름' : hourLabel(STATE.hour)) : '태어난 시간 모름');
    return { name: STATE.name, line: parts.join(' · ') };
  }
  function resetInputs() {
    STATE.name = ''; STATE.gender = 'f'; STATE.genderSet = false;
    STATE.reuse = false; STATE.profileOk = false;
    STATE.y = STATE.m = STATE.d = null; STATE.birthRaw = '';
    STATE.cal = 'solar'; STATE.leap = false;
    STATE.hour = null; STATE.hourSet = false; STATE.hourAcc = 'exact';
    STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false };
    STATE.question = ''; STATE.questionSet = false;
    STATE.questionNote = ''; STATE.qError = ''; STATE.nameError = '';
    STATE.situ = {}; STATE.situSet = false;
  }
  function startFunnel(key) {
    if (key) { STATE.menu = key; STATE.lpKey = key; }
    resetInputs();
    profileApply();     /* v44 — 저장된 내 사주가 있으면 확인 1회로 건너뛰고 상황·질문만 묻는다 */
    STATE.step = 1;
    renderChat();
    navigate('chat');
  }

  /* v24 — 잠긴 부적은 길게 눌러 저장·끌어내기만 막는다(열린 부적·결과 카드 저장은 그대로) */
  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('.bj-card:not(.is-open), .bj-art-big:not(.is-open), .tal-frame.is-locked')) e.preventDefault();
  });

  function bind() {
    /* 부적 이미지가 아직 없으면 대체 한지 그림(.bj-ph)이 드러나게 한다 */
    document.addEventListener('error', function (e) {
      var el = e.target;
      if (el && el.tagName === 'IMG' && el.classList && el.classList.contains('bj-img')) {
        el.classList.add('is-missing');
      }
    }, true);

    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-start],[data-switch],[data-lp],[data-tab],[data-tab-go],[data-back],[data-chat-back],[data-edit],[data-gender],[data-next],[data-skip],[data-cast],[data-intro],[data-unlock],[data-unlock-jump],[data-rc-jump],[data-rc-free],[data-card],[data-copy],[data-daily-card],[data-del],' +
        '[data-amulet],[data-amulet-card],[data-amulet-share],[data-share-native],[data-invite-copy],[data-invite-go],[data-invite-copy-now],[data-invite-copy-cancel],' +
        '[data-talisman],[data-talisman-save],[data-talisman-lock],[data-talisman-share],[data-card-share],' +
        '[data-seal-pick],[data-seal-fullonly],[data-seal-buy],[data-seal-all],' +
        '[data-v38-line],[data-v38-q],[data-order-open],[data-order-del],' +
        '[data-bujeok-go],[data-bj-cat],[data-bj-tag],[data-bj-open],[data-bj-list],[data-bj-one],[data-bj-three],' +
        '[data-bj-save],[data-bj-lock-save],[data-bj-gift],[data-bj-copy],[data-bj-receive],[data-bj-cat-go],[data-bj-tag-go],' +
        '[data-profile-ok],[data-profile-edit]');
      if (!t) return;

      if (t.hasAttribute('data-bujeok-go')) { bjGo(null); return; }

      if (t.hasAttribute('data-start')) { startFunnel(t.getAttribute('data-start')); return; }
      if (t.hasAttribute('data-switch')) {
        /* 궁합 ↦ 연애운: 이름·생년월일·시간은 그대로 들고, 남은 단계만 새 종목으로 다시 묻는다 */
        STATE.menu = t.getAttribute('data-switch'); STATE.lpKey = STATE.menu;
        STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false };
        STATE.question = ''; STATE.questionSet = false; STATE.questionNote = ''; STATE.qError = '';
        STATE.situ = {}; STATE.situSet = false;
        CHAT.react = '';
        renderChat();
        return;
      }
      if (t.hasAttribute('data-lp')) { STATE.lpKey = t.getAttribute('data-lp'); navigate('lp', { key: STATE.lpKey }); return; }
      if (t.hasAttribute('data-tab')) {
        var v = t.getAttribute('data-tab');
        if (v === 'home') navigate('home');
        else navigate(v);
        return;
      }
      if (t.hasAttribute('data-tab-go')) { navigate(t.getAttribute('data-tab-go')); return; }
      if (t.hasAttribute('data-back')) {
        var to = t.getAttribute('data-back');
        navigate(to || 'home');
        return;
      }
      if (t.hasAttribute('data-chat-back')) {
        var asks = buildAsks(), ci = -1;
        for (var i = 0; i < asks.length; i++) { if (!answered(asks[i].id)) { ci = i; break; } }
        var prev = ci - 1;
        var curProd = C.PRODUCTS[STATE.menu];
        /* 상대를 건너뛰었거나 생년월일이 없으면 상대 생시 단계는 건너뛰고 그 앞으로 돌아간다 */
        while (prev > 0 && asks[prev].id === 'phour' && (!STATE.partner.set || STATE.partner.skipped)) prev--;
        /* 솔로로 골라 상대 단계를 자동으로 건너뛴 경우에는 상대·상대 생시를 지나 상태 질문으로 돌아간다 */
        while (prev > 0 && situNoPartner(curProd) && (asks[prev].id === 'partner' || asks[prev].id === 'phour')) prev--;
        if (prev < 0) { navigate('home'); return; }
        clearAnswer(asks[prev].id);
        renderChat();
        return;
      }
      if (t.hasAttribute('data-profile-ok')) { STATE.profileOk = true; renderChat(); return; }
      if (t.hasAttribute('data-profile-edit')) {
        STATE.reuse = false; STATE.profileOk = false;
        clearAnswer('name'); clearAnswer('gender'); clearAnswer('birth'); clearAnswer('hour');
        renderChat(); return;
      }
      if (t.hasAttribute('data-edit')) { clearAnswer(t.getAttribute('data-edit')); renderChat(); return; }
      if (t.hasAttribute('data-gender')) {
        STATE.gender = t.getAttribute('data-gender'); STATE.genderSet = true; renderChat(); return;
      }
      if (t.hasAttribute('data-next')) {
        var k = t.getAttribute('data-next');
        if (k === 'name') commitName();
        if (k === 'birth') commitBirth();
        if (k === 'partner') commitPartner();
        if (k === 'question') commitQuestion();
        if (k === 'situ') commitSitu();
        return;
      }
      if (t.hasAttribute('data-skip')) {
        var s = t.getAttribute('data-skip');
        if (s === 'partner') { STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: true, hour: null, hourSet: false }; renderChat(); }
        if (s === 'question') { STATE.question = ''; STATE.questionSet = true; STATE.questionNote = ''; STATE.qError = ''; renderChat(); }
        return;
      }
      if (t.hasAttribute('data-cast')) { castSaju(); return; }
      if (t.hasAttribute('data-intro')) { unlockIntro(); return; }
      if (t.hasAttribute('data-rc-jump')) { scrollPaid(); return; }
      if (t.hasAttribute('data-rc-free')) {
        var fz = $('#free-zone');
        if (fz) fz.scrollIntoView({ behavior: 'smooth', block: 'start' });
        anim();
        return;
      }
      if (t.hasAttribute('data-unlock')) { unlockAll(); return; }
      if (t.hasAttribute('data-unlock-jump')) {
        var pz = $('#payzone'); if (pz) pz.scrollIntoView({ behavior: 'smooth', block: 'end' });
        toast('내 사람 얼굴은 ' + (CONFIG.PRICING.freeChapters + 4) + '장에서 새로 그립니다');
        return;
      }
      if (t.hasAttribute('data-card')) { downloadCanvas('#card-canvas', '사주서당_결과카드.png'); return; }
      if (t.hasAttribute('data-daily-card')) { downloadCanvas('#daily-canvas', '사주서당_오늘의한줄.png'); return; }
      if (t.hasAttribute('data-copy')) { copyShare(t); return; }
      if (t.hasAttribute('data-talisman')) { unlockTalisman(); return; }
      if (t.hasAttribute('data-talisman-save')) { saveTalisman(); return; }
      if (t.hasAttribute('data-talisman-lock')) { saveTalismanLock(); return; }
      if (t.hasAttribute('data-talisman-share')) { shareTalisman(); return; }
      /* v18 — 부적소 */
      if (t.hasAttribute('data-bj-cat')) { BJ.cat = t.getAttribute('data-bj-cat'); BJ.tag = ''; renderBujeok({}); return; }
      if (t.hasAttribute('data-bj-tag')) {
        var bg = t.getAttribute('data-bj-tag');
        BJ.tag = (BJ.tag === bg) ? '' : bg;
        renderBujeok({});
        return;
      }
      if (t.hasAttribute('data-bj-cat-go')) { BJ.cat = t.getAttribute('data-bj-cat-go'); BJ.tag = ''; bjGo(null); return; }
      if (t.hasAttribute('data-bj-tag-go')) {
        BJ.cat = 'all'; BJ.tag = t.getAttribute('data-bj-tag-go');
        bjGo(null);
        return;
      }
      if (t.hasAttribute('data-bj-open')) { bjGo(t.getAttribute('data-bj-open')); return; }
      if (t.hasAttribute('data-bj-list')) { bjGo(null); return; }
      if (t.hasAttribute('data-bj-one')) { bjBuyOne(t.getAttribute('data-bj-one')); return; }
      if (t.hasAttribute('data-bj-three')) { bjBuyThree(t.getAttribute('data-bj-three')); return; }
      if (t.hasAttribute('data-bj-save')) { bjSave(); return; }
      if (t.hasAttribute('data-bj-lock-save')) { bjSaveLock(); return; }
      if (t.hasAttribute('data-bj-gift')) { bjSend(); return; }
      if (t.hasAttribute('data-bj-copy')) { bjCopyLink(); return; }
      if (t.hasAttribute('data-bj-receive')) { bjReceive(t.getAttribute('data-bj-receive')); return; }
      if (t.hasAttribute('data-card-share')) { cardShare(); return; }
      /* v49.1 — 12장(전체 해금 전용) 탭: 선택하지 않고 전체 해금 안내 + 하단 전체 버튼 강조 */
      if (t.hasAttribute('data-seal-fullonly')) { showFullOnlyGuide(); return; }
      /* v29 — 봉인 두루마리: 단일 선택 · 고른 한 장 1,990원 펼치기 · 남은 전부 펼치기 */
      if (t.hasAttribute('data-seal-pick')) {
        if (CTX && singleUsed(CTX)) {
          toast((C.v29 && C.v29.sealNote) ? C.v29.sealNote(CTX, true) : '이 장은 남은 장과 함께 열려요.');
          return;
        }
        var pick = +t.getAttribute('data-seal-pick') || 0;
        if (isFullOnlyNo(pick)) { showFullOnlyGuide(); return; }   /* v49.1 — 12장 단품 선택 가드 */
        SEL_NO = (SEL_NO === pick) ? 0 : pick;
        rerenderSealed();
        return;
      }
      /* v38 — 무료 끝의 '다음 질문' 칩: 그 질문을 답하는 봉인 장을 골라 두고 그 자리로 간다 */
      if (t.hasAttribute('data-v38-q')) {
        if (!CTX) return;
        var qn = +t.getAttribute('data-v38-q') || 0;
        if (qn && !isFullOnlyNo(qn) && !isChapterOpen(CTX, qn) && !singleUsed(CTX)) { SEL_NO = qn; rerenderSealed(); }
        var sz = $('#sealed-zone');
        if (sz) sz.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      /* v38 — 공유할 한 문장 고르기 · 이름 넣기 */
      if (t.hasAttribute('data-v38-line')) {
        SHARE_IDX = +t.getAttribute('data-v38-line') || 0;
        $$('#share-zone .v38-line').forEach(function (b, i) { b.classList.toggle('is-on', i === SHARE_IDX); });
        drawCardPreview(true);
        return;
      }
      /* v38 — 내 책장: 구매한 풀이 이어 보기 · 삭제 */
      if (t.hasAttribute('data-order-open')) { openOrder(t.getAttribute('data-order-open')); return; }
      if (t.hasAttribute('data-order-del')) { orderDrop(t.getAttribute('data-order-del')); renderMine(); return; }
      if (t.hasAttribute('data-seal-buy')) { if (SEL_NO) unlockSingle(SEL_NO); return; }
      if (t.hasAttribute('data-seal-all')) { unlockAll(); return; }
      if (t.hasAttribute('data-amulet')) { t.classList.toggle('is-flipped'); return; }
      if (t.hasAttribute('data-amulet-card')) { saveTalisman(); return; }
      if (t.hasAttribute('data-amulet-share')) { shareTalisman(); return; }
      if (t.hasAttribute('data-share-native')) { shareNative(CTX); return; }
      if (t.hasAttribute('data-invite-copy')) { shareInviteCopy(t); return; }
      if (t.hasAttribute('data-invite-copy-now')) { inviteCopyNow(t); return; }
      if (t.hasAttribute('data-invite-copy-cancel')) { var invBox = document.getElementById('inv-notice'); if (invBox && invBox.parentNode) invBox.parentNode.removeChild(invBox); return; }
      if (t.hasAttribute('data-invite-go')) { inviteGo(); return; }
      if (t.hasAttribute('data-del')) {
        var id = +t.getAttribute('data-del');
        writeStore(readStore().filter(function (x) { return x.id !== id; }));
        renderMine();
        return;
      }
    });

    /* v38 — 공유 카드에 내 이름 넣기 (기본은 꺼짐: 익명) */
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'v38-nameopt') { SHARE_NAME_ON = !!e.target.checked; drawCardPreview(true); }
    });
    /* 연출 중 대화록을 두드리면 남은 말풍선을 한 번에 내놓는다(버튼·입력은 그대로 누른다) */
    document.addEventListener('click', function (e) {
      if (!CHAT.skip) return;
      var tgt = e.target;
      if (!tgt || !tgt.closest || !tgt.closest('#chat-log')) return;
      if (tgt.closest('button,input,textarea,a,label,.chip')) return;
      CHAT.skip();
    }, true);

    window.addEventListener('popstate', function (e) {
      var st = e.state || {};
      if (st.v) { if (st.k) STATE.lpKey = st.k; applyRoute({ v: st.v, k: st.k }); return; }
      applyRoute(routeFromHash());
    });
    window.addEventListener('hashchange', function () {
      applyRoute(routeFromHash());
    });
  }

  /* ---------------------------------------------------------
     17. 부트
     --------------------------------------------------------- */
  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    bind();
    var r = routeFromHash();
    if (r.v === 'share') { renderShare(); }
    else if (r.v === 'invite') { renderInvite(); }
    else if (r.v === 'bujeok') { renderBujeok(r); }
    else { if (r.k) STATE.lpKey = r.k; renderView(r.v); }
    try { history.replaceState({ v: r.v, k: r.k }, '', location.href); } catch (e) { }
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
