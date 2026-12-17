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
      /* 입문 단계 — 05장 한 장 + 내 질문 1줄 직답. 본편 값에서 이만큼 차감된다 */
      intro: { price: 1990, chapters: 1 },
      /* v9 스낵 과금 — 가장 궁금한 한 장만 먼저. 본편·입문 결제 시 전액 차감 */
      snack: { price: 990 },
      products: {
        wealth:  { was: 29900, price: 4900, chapters: 12 },
        love:    { was: 29900, price: 4900, chapters: 10 },
        match:   { was: 29900, price: 4900, chapters: 10 },
        newyear: { was: 29900, price: 4900, chapters: 12 },
        reunion: { was: 29900, price: 4900, chapters: 12 },
        destiny: { was: 29900, price: 4900, chapters: 10 }
      },
      addQuestions: { count: 3, price: 990 },
      /* v13 — 사주 맞춤 부적 (결과지 안에서 따로 판다) */
      talisman: { price: 1990 }
    },
    /* 오프라인 상담 시중 통상 가격대 — 막대 길이 계산에만 쓴다 */
    ANCHORS: [
      { label: '철학관·점집 대면', range: '5만~10만원대', value: 100000 },
      { label: '사주카페·전화 상담', range: '3만~5만원대', value: 50000 }
    ],
    /* 실제 집계값만 넣는다. 0이면 화면은 정직하게 0으로 표시한다. */
    LIVE: { reviews: 0, readings: null },
    BIZ: {
      name: '스튜디오 초연',
      ceo: '조미연',
      reg: '396-21-01389',
      addr: '서울 마포구 마포대로 73 17층'
    }
  };

  var P = CONFIG.PRICING.products;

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
    hour: null, hourSet: false,
    partner: { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false },
    question: '', questionSet: false,
    situ: {}, situSet: false
  };
  var CTX = null;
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
  /* 990원 스낵 + 910원 입문(스낵을 먼저 사면 입문가가 910)을 모두 낸 뒤 남는 금액 = 정가 - 1,900 */
  function afterSnackIntroPrice(key) {
    return Math.max(0, P[key].price - CONFIG.PRICING.snack.price - (CONFIG.PRICING.intro.price - CONFIG.PRICING.snack.price));
  }
  /* v9 — 990원 스낵 → 입문 → 본편 차감 계산 */
  function snackOf(c) { return C.snackFor(c.menu); }
  /* 스낵으로 연 장 번호 (안 샀으면 0) */
  function snackNo(c) { return isOpen(c, 'snack') ? snackOf(c).no : 0; }
  /* 입문이 여는 장 — 스낵이 이미 05장이면 입문은 06장으로 열린다 */
  function introNo(c) {
    var first = CONFIG.PRICING.freeChapters + 1;
    return snackNo(c) === first ? first + 1 : first;
  }
  /* v9.2 — 실제로 낸 돈만 차감한다.
     스낵을 먼저 사면 입문가는 910원이므로, 스낵 990 + 입문 910 = 1,900원이 크레딧이다.
     (v9.1은 스낵 990을 입문가 할인에서 한 번, 차감액에서 또 한 번 세어 2,890원으로 부풀렸다) */
  function creditOf(c) {
    var s = 0;
    if (c.open.snack) s += CONFIG.PRICING.snack.price;
    if (c.open.intro) s += introPriceOf(c);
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
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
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
     4. 컨텍스트
     --------------------------------------------------------- */
  function calcAge(solar) {
    var t = today(), age = t.y - solar.y;
    if (t.m < solar.m || (t.m === solar.m && t.d < solar.d)) age--;
    return Math.max(0, age);
  }
  var DW_WHAT = {
    iget: '사람과 돈이 들어오는 십 년입니다. 벌리는 것보다 받아 두는 쪽이 남는 판',
    igive: '대주며 지치는 십 년입니다. 사람을 고르는 일이 가장 중요한 판',
    ipress: '본인이 눌러야 하는 십 년입니다. 벌리기보다 지키는 쪽이 나은 판',
    press: '눌리는 십 년입니다. 무리하면 다치는 판이라 속도를 줄이는 것이 이기는 판',
    same: '같은 결이 겹치는 십 년입니다. 편하지만 정체되기 쉬워 하나는 바꿔야 하는 판'
  };
  var Y2027 = {
    iget: { head: '기운이 들어오는 해', body: '애써 벌리지 않아도 사람과 기회가 먼저 오는 판입니다. 다만 받은 것을 그 자리에서 다 쓰면 남는 것이 없는 판입니다', sum: '받는 판, 받은 것을 어디에 둘지가 전부인 판' },
    igive: { head: '기운이 나가는 해', body: '벌리는 만큼 새는 판입니다. 일도 사람도 본인이 대주는 쪽이라, 중간에 한 번씩 끊어 주어야 끝까지 가는 판입니다', sum: '내주는 판, 누구에게 내주는지를 골라야 하는 판' },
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
    var seed = hash([STATE.name, sj.solar.y, sj.solar.m, sj.solar.d, STATE.hour, STATE.menu,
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
    var win = HYPro.windows(sj, STATE.gender === 'm' ? 'm' : 'f', partnerSj, 12, winFrom);
    var s26 = HYPro.seun(sj, 2026, STATE.gender === 'm' ? 'm' : 'f');
    var s27 = HYPro.seun(sj, 2027, STATE.gender === 'm' ? 'm' : 'f');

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
    c.open = { snack: false, intro: false, full: false };
    c.paid = C.paidChapters(c);
    c.chapters = C.freeCards(c).concat(c.paid);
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
  function show(view) {
    if (view !== 'chat') chatStop();
    var dockHost0 = $('#result-dock');
    if (dockHost0 && view !== 'result') dockHost0.innerHTML = '';
    var tt = $('#toast'); if (tt) tt.classList.remove('is-on');
    $$('.view').forEach(function (v) { v.classList.toggle('is-active', v.getAttribute('data-view') === view); });
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
    hideTabs(view === 'chat' || view === 'loading');
  }
  function hashFor(v, key) {
    if (v === 'home') return '#/';
    if (v === 'lp') return '#/' + key;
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
    else { renderHome(); show('home'); setTab('home'); }
  }
  function routeFromHash() {
    var h = location.hash || '#/';
    if (h.indexOf('#share=') === 0) return { v: 'share' };
    if (inviteParam()) return { v: 'invite' };
    if (h === '#/invite') return { v: 'invite' };
    var m = h.match(/^#\/(wealth|reunion|destiny|love|newyear|match)$/);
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
  /* 홈 첫 화면 — 선생 네 명을 타로 카드처럼 부채꼴로 펼친다 (v12.2)
     슬롯 0 왼쪽 끝(−12°) · 1 안쪽 왼쪽(−4°) · 2 앞(활성, +4°) · 3 오른쪽 끝(+12°) */
  var FAN_KEYS = ['wealth', 'love', 'match', 'newyear'];
  var FAN_TAG = { wealth: '재물운', love: '연애운', match: '궁합', newyear: '신년운세' };
  var FAN_ACTIVE = 0;

  function fanSlot(idx, active) { return ((idx - active) % 4 + 4 + 2) % 4; }

  function fanCard(key, idx) {
    var ex = C.expertFor(key);
    var slot = fanSlot(idx, FAN_ACTIVE);
    var on = slot === 2;
    return '<button type="button" class="fan-card' + (on ? ' is-active' : '') + '" data-lp="' + key + '" data-slot="' + slot + '" data-i="' + slot + '"' +
      (on ? ' aria-current="true"' : '') +
      ' aria-label="' + esc(FAN_TAG[key] || C.PRODUCTS[key].name) + ' — ' + esc(ex.name) + ' · ' + esc(ex.title) + ' 상담 보기">' +
      '<span class="fan-in">' +
      '<img class="fan-art" src="' + ex.hero + '" alt="" ' + (on ? 'fetchpriority="high"' : 'loading="lazy"') +
      ' style="object-position:' + (ex.heroPos || '50% 6%') + '">' +
      '<span class="fan-cap"><i>' + esc(FAN_TAG[key] || C.PRODUCTS[key].name) + '</i><b>' + esc(ex.name) + '</b>' +
      '<em class="fan-price">한 장 ' + won(CONFIG.PRICING.snack.price) + '</em></span>' +
      '</span></button>';
  }

  function fanHtml() {
    var tabs = FAN_KEYS.map(function (k, i) {
      var ex = C.expertFor(k);
      return '<button type="button" role="tab" class="fan-tab' + (i === FAN_ACTIVE ? ' is-on' : '') + '" data-fan-pick="' + k + '"' +
        ' aria-selected="' + (i === FAN_ACTIVE ? 'true' : 'false') + '">' +
        '<i>' + esc(FAN_TAG[k]) + '</i><b>' + esc(ex.name) + '</b></button>';
    }).join('');
    return '<section class="fan-wrap" aria-label="네 선생">' +
      '<div class="fan" id="home-fan">' + FAN_KEYS.map(function (k, i) { return fanCard(k, i); }).join('') + '</div>' +
      '<div class="fan-tabs" role="tablist" aria-label="선생 선택">' + tabs + '</div>' +
      '<p class="fan-ask">궁금한 것 하나만 고르세요</p>' +
      '<div class="fan-cta"><button type="button" class="cta cta-main" data-start="wealth" id="fan-start">' +
      esc(C.expertFor('wealth').name) + ' · ' + won(CONFIG.PRICING.snack.price) + '에 한 장 뽑기</button>' +
      '<p class="fan-price-line">직답 ' + won(CONFIG.PRICING.intro.price) + ' · 전체 ' + won(P.wealth.price) + ' · 먼저 낸 돈은 전액 차감</p></div>' +
      '</section>';
  }

  /* 부채 펼침 · 손가락을 1:1로 따라 기울고, 놓으면 가까운 카드로 스냅
     옆 카드를 탭하면 그 카드가 앞(가운데)으로 오고, 앞 카드를 다시 탭하면 그 선생의 상담으로 */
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

    function idxOf(key) { return FAN_KEYS.indexOf(key); }
    function sync() {
      cards.forEach(function (c) {
        var slot = fanSlot(idxOf(c.getAttribute('data-lp')), FAN_ACTIVE);
        c.setAttribute('data-slot', slot);
        c.setAttribute('data-i', slot);
        c.classList.toggle('is-active', slot === 2);
        if (slot === 2) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
      if (tabsEl) $$('.fan-tab', tabsEl).forEach(function (t) {
        var on = idxOf(t.getAttribute('data-fan-pick')) === FAN_ACTIVE;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (startBtn) {
        startBtn.setAttribute('data-start', FAN_KEYS[FAN_ACTIVE]);
        startBtn.innerHTML = esc(C.expertFor(FAN_KEYS[FAN_ACTIVE]).name) + ' · ' + won(CONFIG.PRICING.snack.price) + '에 한 장 뽑기';
      }
    }
    function setActive(key) {
      var i = idxOf(key);
      if (i < 0 || i === FAN_ACTIVE) return;
      FAN_ACTIVE = i;
      sync();
    }

    var drag = null, suppressAt = 0, STEP_PX = 40, lastDown = null;
    function applyDrag(dx) {
      var tilt = Math.max(-6, Math.min(6, dx * 0.045));
      fan.style.setProperty('--gx', dx + 'px');
      fan.style.setProperty('--gr', tilt.toFixed(2) + 'deg');
    }
    function clearDrag() {
      fan.style.removeProperty('--gx');
      fan.style.removeProperty('--gr');
    }
    fan.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, axis: null, moved: false, t: performance.now(), samples: [] };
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
        } else if (Math.abs(dy) > 8) { drag.axis = 'y'; return; }
        else return;
      }
      if (drag.axis !== 'x') return;
      if (e.cancelable) e.preventDefault();
      drag.moved = true;
      drag.x = e.clientX;
      drag.samples.push({ x: e.clientX, t: performance.now() });
      if (drag.samples.length > 6) drag.samples.shift();
      applyDrag(dx);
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
      clearDrag();
      if (d.axis === 'x' && d.moved) {
        suppressAt = performance.now();
        var step = 0;
        if (Math.abs(dx) >= STEP_PX) step = dx < 0 ? 1 : -1;
        else if (Math.abs(v) > 0.45) step = v < 0 ? 1 : -1;
        if (step) { FAN_ACTIVE = (FAN_ACTIVE + step + 4) % 4; sync(); }
      }
    }
    fan.addEventListener('pointerup', endDrag);
    fan.addEventListener('pointercancel', endDrag);

    fan.addEventListener('click', function (e) {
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
      if (+c.getAttribute('data-slot') !== 2) { setActive(key); return; }
      function go() {
        c.classList.remove('is-press');
        STATE.lpKey = key;
        navigate('lp', { key: key });
      }
      if (reduce) { go(); return; }
      c.classList.add('is-press');
      setTimeout(go, 150);
    }, true);
    if (tabsEl) tabsEl.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.fan-tab') : null;
      if (!t) return;
      e.preventDefault(); e.stopPropagation();
      setActive(t.getAttribute('data-fan-pick'));
    });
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

  function productCard(key) {
    var p = C.PRODUCTS[key], pr = P[key];
    return '<button type="button" class="pcard" data-lp="' + key + '">' +
      '<span class="pcard-art"><img src="' + p.motif + '" alt="" loading="lazy"></span>' +
      '<span class="pcard-body"><b>' + esc(p.name) + '</b>' +
      '<em>' + esc(p.h1) + '</em>' +
      '<i class="pcard-ex">' + esc(C.expertFor(key).name) + ' · ' + esc(C.expertFor(key).title) + '</i>' +
      '<span class="pcard-meta"><u>한 장 ' + won(CONFIG.PRICING.snack.price) + '</u><u class="pm-total">전체 ' + won(pr.price) + '</u></span>' +
      '</span></button>';
  }

  function renderHome() {
    var host = $('#view-home');
    var html = '';

    html += '<button type="button" class="ribbon" data-tab-go="daily">' +
      '<span class="ribbon-dot"></span><b>오늘의 한 줄</b><i>· 날짜로 뽑는 한 문장</i><u>→</u></button>';

    html += '<header class="topbar"><div class="brand"><span class="seal">四柱<br>書堂</span><span class="brand-txt">사주서당</span></div>' +
      '<button type="button" class="ghost-pill" data-tab-go="mine"><span class="dot"></span>내 사주</button></header>';

    html += fanHtml();

    html += '<section class="block" id="menu"><div class="block-head"><h2>무엇이 궁금하십니까</h2>' +
      '<p>네 분야 중 하나만 고르십시오. 다 보면 머리가 아픕니다.</p></div>' +
      '<div class="pcard-list">' + FAN_KEYS.map(function (k) { return productCard(k); }).join('') + '</div>' +
      '<p class="block-note">첫 네 장은 그냥 보여 드려요 · 한 장 ' + won(CONFIG.PRICING.snack.price) + ', 전체 ' + won(P.wealth.price) + '</p>' +
      '</section>';

    html += '<section class="block"><div class="block-head"><h2>사주서당이 다른 이유</h2></div><ul class="why">' +
      '<li><span class="why-no">01</span><h4>위로하지 않습니다</h4><p>“괜찮아질 거야”는 사주에 없는 말입니다. 원국에 적힌 결만 읽습니다.</p></li>' +
      '<li><span class="why-no">02</span><h4>한 사람만 보지 않습니다</h4><p>재회든 궁합이든, 두 사람 원국을 나란히 세워야 선이 보입니다.</p></li>' +
      '<li><span class="why-no">03</span><h4>시기까지 짚습니다</h4><p>“언젠가”는 답이 아닙니다. 연락이 열리는 달을 짚습니다.</p></li>' +
      '<li><span class="why-no">04</span><h4>만세력은 같은 엔진, 해석은 우리 것</h4><p>절기·음력·윤달까지 직접 계산합니다.</p></li>' +
      '</ul></section>';

    html += '<section class="block"><p class="home-price-line">한 장 ' + won(CONFIG.PRICING.snack.price) +
      ' · 직답 ' + won(CONFIG.PRICING.intro.price) + ' · 전체 ' + won(P.wealth.price) + '<br>' +
      '<span>첫 네 장은 그냥 보여 드려요. 먼저 낸 돈은 전체 값에서 전액 차감됩니다.</span></p></section>';

    html += footHtml();
    host.innerHTML = html;
    anim();
    initFan();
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
        '<p class="fine">* 오프라인 상담 가격은 시중 통상 가격대 기준입니다.</p></div>';
    }
    var lo = Math.min.apply(null, list), hi = Math.max.apply(null, list);
    rows += '<div class="anchor-row is-me"><span class="anchor-k">사주서당 본편</span>' +
      '<span class="anchor-bar"><i data-w="' + Math.round(hi / max * 100) + '"></i></span>' +
      '<span class="anchor-v">' + won(lo) + '~</span></div>';
    return '<div class="anchor"><div class="anchor-rows">' + rows + '</div>' +
      '<p class="fine">* 오프라인 상담 가격은 시중 통상 가격대 기준입니다.</p></div>';
  }

  function footHtml() {
    var b = CONFIG.BIZ;
    return '<footer class="foot"><div class="seal seal-sm">四柱<br>書堂</div>' +
      '<p class="foot-brand">사주서당 · 인연을 읽는 밤</p>' +
      '<p class="foot-line">동양 사주명리학의 원리로 계산하고 AI로 해석을 작성합니다. 오락 목적의 콘텐츠이며 미래를 단정하지 않습니다.</p>' +
      '<p class="foot-line">' + esc(E.NOTE_JEOL) + '</p>' +
      (BOUNDARY ? '<p class="foot-line">' + esc(BOUNDARY) + '</p>' : '') +
      '<p class="foot-line">' + esc(b.name) + ' · 대표 ' + esc(b.ceo) + ' · 사업자등록번호 ' + esc(b.reg) + ' · ' + esc(b.addr) + '</p>' +
      '<p class="foot-line"><a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a> · 만 19세 미만은 보호자 동의가 필요합니다.</p>' +
      '<p class="foot-line dim">© 2026 사주서당</p></footer>';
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

    html += '<section class="block"><div class="block-head"><h2>이 상담의 담당 선생</h2>' +
      '<p>' + esc(p.name) + '은 ' + esc(C.expertFor(key).title) + ' 선생이 처음부터 끝까지 맡습니다.</p></div>' +
      '<div class="expert-one">' + expertCard(key) + '</div></section>';

    html += '<section class="block"><div class="price-card">' +
      '<div class="pc-line"><b>본편 ' + won(pr.price) + '</b></div>' +
      '<p class="pc-sub">한 번만 결제</p>' +
      '<p class="pc-note">가장 궁금한 한 장은 ' + won(CONFIG.PRICING.snack.price) + '으로 먼저 열어 볼 수 있어요. ' +
      '먼저 낸 돈은 본편에서 전액 차감됩니다.</p>' +
      '</div></section>';

    /* 목차 — 실제 화면과 같은 순서: 공통 첫 네 장 → 이 상품 본편(5장부터) */
    var fChs = C.FREE_CHAPTERS, paidChs = chs.slice(free);
    html += '<section class="block"><div class="block-head"><h2>' + pr.chapters + '장 구성</h2>' +
      '<p>첫 네 장은 그냥 보여 드려요 — 어느 사주든 같은 ' + free + '장입니다.<br>' +
      pad2(free + 1) + '~' + pad2(pr.chapters) + '장은 ' + esc(p.name) + ' 본편 ' + paidChs.length + '장입니다.</p></div>' +
      '<ul class="toc">' +
      '<li class="toc-head"><span>첫 네 장 · ' + pad2(1) + '~' + pad2(free) + '장</span><em>그냥 보여 드려요</em></li>' +
      fChs.map(function (c, i) {
        return '<li class="is-free"><span class="toc-no">' + pad2(i + 1) + '</span>' +
          '<span class="toc-t">' + esc(c[0]) + '</span><span class="toc-p">' + esc(c[1]) + '</span>' +
          '<span class="toc-badge">열림</span></li>';
      }).join('') +
      '<li class="toc-head"><span>' + esc(p.name) + ' 본편 · ' + pad2(free + 1) + '~' + pad2(pr.chapters) + '장</span><em>결제 후 열림</em></li>' +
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
      '<li><b>어디까지 그냥 볼 수 있습니까?</b><p>01~04장(타고난 성격·빈자리와 반복·사람이 들어오는 자리·지금과 앞으로)은 그냥 보여 드립니다. 가장 궁금한 한 장은 ' + won(CONFIG.PRICING.snack.price) + '으로 먼저 열 수 있고, 낸 돈은 본편에서 전액 차감됩니다.</p></li>' +
      '<li><b>AI가 씁니까?</b><p>사주명리학 원리로 계산하고, 그 계산을 AI로 문장화합니다. 계산 자체는 만세력 엔진이 합니다.</p></li>' +
      '</ul></section>';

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

  function buildAsks() {
    var p = C.PRODUCTS[STATE.menu], t = C.expertFor(STATE.menu), a = t.ask;
    var asks = [
      { id: 'name', bubbles: [t.hello[0], t.hello[1], a.name] },
      { id: 'gender', bubbles: [a.gender] },
      { id: 'birth', bubbles: [a.birth] },
      { id: 'hour', bubbles: [a.hour] }
    ];
    if (p.partner) {
      asks.push({ id: 'partner', bubbles: [a.partner] });
      /* 상대 생시 — 단계 수가 튀지 않도록 목록에는 늘 넣고, 상대를 건너뛰면 답한 것으로 친다 */
      asks.push({ id: 'phour', bubbles: [a.phour] });
    }
    asks.push({ id: 'question', bubbles: [a.question] });
    asks.push({ id: 'situ', bubbles: [p.situ.label + '?'] });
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
    if (id === 'name') return !!STATE.name;
    if (id === 'gender') return STATE.genderSet;
    if (id === 'birth') return !!(STATE.y && STATE.m && STATE.d);
    if (id === 'hour') return STATE.hourSet;
    if (id === 'partner') return STATE.partner.set || STATE.partner.skipped;
    if (id === 'phour') return !STATE.partner.set || STATE.partner.skipped || !!STATE.partner.hourSet;
    if (id === 'question') return STATE.questionSet;
    if (id === 'situ') return !!STATE.situSet;
    return false;
  }
  function answerText(id) {
    var p = C.PRODUCTS[STATE.menu];
    if (id === 'name') return esc(STATE.name);
    if (id === 'gender') return STATE.gender === 'm' ? '남자' : '여자';
    if (id === 'birth') return dateStr(STATE.y, STATE.m, STATE.d) + (STATE.cal === 'lunar' ? ' 음력' + (STATE.leap ? ' 윤달' : '') : ' 양력');
    if (id === 'hour') return STATE.hourSet ? (STATE.hour === null ? '태어난 시간 모름' : hourLabel(STATE.hour)) : '';
    if (id === 'partner') return STATE.partner.skipped ? '상대 정보 없이 내 사주만' : (STATE.partner.raw ? partnerLabel() : '');
    if (id === 'phour') return STATE.partner.hourSet ? (STATE.partner.hour === null ? '시간 모름' : hourLabel(STATE.partner.hour)) : '';
    if (id === 'question') return STATE.questionSet ? (STATE.question ? esc(STATE.question) : '질문 없이 보기') : '';
    if (id === 'situ') {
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
    if (id === 'name') STATE.name = '';
    if (id === 'gender') { STATE.genderSet = false; }
    if (id === 'birth') { STATE.y = STATE.m = STATE.d = null; STATE.birthRaw = ''; }
    if (id === 'hour') { STATE.hourSet = false; STATE.hour = null; }
    if (id === 'partner') { STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false }; }
    if (id === 'phour') { STATE.partner.hourSet = false; STATE.partner.hour = null; }
    if (id === 'question') { STATE.questionSet = false; STATE.question = ''; }
    if (id === 'situ') { STATE.situSet = false; STATE.situ = {}; }
  }

  function renderChat() {
    chatStop();
    var p = C.PRODUCTS[STATE.menu], t = C.expertFor(STATE.menu);
    var asks = buildAsks();
    var ci = -1;
    for (var i = 0; i < asks.length; i++) { if (!answered(asks[i].id)) { ci = i; break; } }
    if (ci === -1) ci = asks.length - 1;
    var host = $('#view-chat');
    var total = asks.length;
    var html = '';

    html += '<header class="subbar"><button type="button" class="icon-btn" data-chat-back aria-label="뒤로">←</button>' +
      '<div class="steps">' + asks.map(function (a, i) { return '<i class="' + (i <= ci ? 'is-on' : '') + '"></i>'; }).join('') + '</div>' +
      '<span class="step-count">' + Math.min(ci + 1, total) + ' / ' + total + '</span></header>' +
      '<div class="pbar"><i style="width:' + Math.round((ci + 1) / total * 100) + '%"></i></div>';

    html += '<div class="chat"><div class="chat-head"><span class="chat-prod">' + esc(p.name) + '</span>' +
      '<span class="chat-who"><img src="' + (t.avatar || t.img) + '" alt=""><b>' + esc(t.name) + '</b></span></div>';
    html += '<div class="chat-log" id="chat-log"><div class="chat-fill"></div></div></div>';
    host.innerHTML = html;

    var log = $('#chat-log');
    if (!log) return true;

    /* 지나온 묻고 답한 것 — 이미 한 대화라 한 번에 그린다 */
    for (var j = 0; j < ci; j++) {
      var a = asks[j];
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

    if (REDUCED) flushLog(log, t, asks[ci], p, plan, 0);
    else playLog(log, t, asks[ci], p, plan);
    return true;
  }

  function askPanel(ask, p) {
    if (ask.id === 'name') {
      return '<div class="panel"><input type="text" id="in-name" class="text-in" maxlength="12" placeholder="이름 또는 닉네임" autocomplete="off" value="' + esc(STATE.name) + '" enterkeyhint="done">' +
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
      return '<div class="panel"><div class="hour-grid">' +
        HOURS.map(function (h) {
          return '<button type="button" data-hour="' + h[2] + '"' + (STATE.hourSet && STATE.hour === h[2] ? ' class="is-on"' : '') + '><b>' + h[0] + '시</b><em>' + h[1] + '</em></button>';
        }).join('') +
        '<button type="button" class="hour-none" data-hour="none"' + (STATE.hourSet && STATE.hour === null ? ' class="is-on"' : '') + '><b>모름</b><em>시주 없이 6자로</em></button>' +
        '</div></div>';
    }
    if (ask.id === 'partner') {
      return '<div class="panel">' +
        '<input type="text" id="in-partner" class="text-in num" inputmode="numeric" maxlength="8" placeholder="상대 생년월일 6자리" autocomplete="off" value="' + esc(STATE.partner.raw) + '" enterkeyhint="done">' +
        '<p class="hint" id="partner-echo">모르시면 아래 버튼을 누르십시오 · 그 사람 원국 없이 내 사주만 봅니다</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-next="partner">다음</button>' +
        '<button type="button" class="cta cta-ghost" data-skip="partner">상대 정보 없이 내 사주만 보기</button></div>';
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
      return '<div class="panel"><textarea id="in-q" class="text-in" rows="2" maxlength="80" placeholder="예: 그 사람이랑 다시 만날 수 있을까">' + esc(STATE.question) + '</textarea>' +
        '<div class="chip-row chip-row-left">' + p.qChips.map(function (q) { return '<button type="button" class="chip chip-btn" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="cta cta-main cta-sm" data-next="question">다음</button>' +
        '<button type="button" class="cta cta-ghost" data-skip="question">질문 없이 보기</button></div>';
    }
    if (ask.id === 'situ') {
      return '<div class="panel"><div class="pick-wrap">' + p.situ.opts.map(function (o, i) {
        return '<button type="button" data-situ="' + i + '"' + (STATE.situ[p.situ.key] === i ? ' class="is-on"' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div></div>';
    }
    /* confirm */
    return '<div class="panel"><div class="summary">' + summaryChips() + '</div>' +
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
    if (p.partner) rows.push(['partner', '상대', answerText('partner')]);
    if (p.partner && STATE.partner.set && !STATE.partner.skipped) rows.push(['phour', '상대 시간', answerText('phour')]);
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
      $$('[data-hour]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-hour');
          STATE.hourSet = true;
          STATE.hour = v === 'none' ? null : +v;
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
      $$('[data-q]', host).forEach(function (chip) {
        chip.addEventListener('click', function () { q.value = chip.getAttribute('data-q'); STATE.question = q.value; });
      });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitQuestion(); } });
      q.focus();
    }
    if (ask.id === 'situ') {
      $$('[data-situ]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          STATE.situ = {}; STATE.situ[p.situ.key] = +btn.getAttribute('data-situ');
          STATE.situSet = true; renderChat();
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
    var v = ($('#in-name').value || '').trim();
    if (!v) { toast('이름 또는 닉네임을 한 글자라도 적어 주십시오'); return; }
    STATE.name = v.slice(0, 12);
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
    STATE.question = ($('#in-q').value || '').trim().slice(0, 80);
    STATE.questionSet = true;
    renderChat();
  }

  /* ---------------------------------------------------------
     9. 만세력 연출 → 결과
     --------------------------------------------------------- */
  function castSaju() {
    var solar = { y: STATE.y, m: STATE.m, d: STATE.d, hour: STATE.hour };
    var note = '';
    if (STATE.cal === 'lunar') {
      var jn = E.lunarToJdn(STATE.y, STATE.m, STATE.d, STATE.leap);
      if (!jn) { toast('그 음력 날짜는 찾을 수 없습니다. 다시 확인해 주십시오.'); return; }
      var s = E.jdnToDate(jn);
      solar.y = s.y; solar.m = s.m; solar.d = s.d;
      note = '음력 ' + dateStr(STATE.y, STATE.m, STATE.d) + (STATE.leap ? ' 윤달' : '') + ' → 양력 ' + dateStr(s.y, s.m, s.d);
    }
    var sj = E.makeSaju(solar);
    sj.note = note;
    BOUNDARY = (sj.flags && sj.flags.showBoundaryNote) ? E.BOUNDARY_NOTE : '';
    var ctx;
    try { ctx = buildContext(sj); } catch (err) { toast('계산 중 문제가 생겼습니다. 입력을 다시 확인해 주십시오.'); return; }

    navigate('loading', { push: false });
    $$('#load-pillars .lp').forEach(function (lp) { lp.classList.remove('is-live'); });
    $$('#load-steps li').forEach(function (li) { li.classList.remove('is-done'); });
    var cells = $$('#load-pillars .lp .lp-ch');
    cells.forEach(function (el) { el.textContent = '—'; el.classList.add('is-empty'); });
    var line = $('#load-line'); if (line) line.textContent = '';
    /* 로딩 문구도 캐릭터 말투로 */
    var nd = C.narr({ tone: ctx.tone });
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
      saveCurrent(ctx);
      navigate('result');
    }, 3200);
  }

  /* ---------------------------------------------------------
     10. 결과지
     --------------------------------------------------------- */
  function renderResult() {
    var c = CTX, host = $('#view-result');
    var ig = c.ig;
    var genderTxt = c.gender === 'm' ? '남(乾)' : '여(坤)';
    var html = '';

    var resTag = isOpen(c, 'full') ? '본편 열림'
      : isOpen(c, 'intro') ? pad2(introNo(c)) + '장 열림'
        : isOpen(c, 'snack') ? pad2(snackNo(c)) + '장 열림'
          : '첫 네 장 열림';
    html += '<header class="subbar subbar-result"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">' + esc(c.prod.name) + '</span><span class="tag-free">' + resTag + '</span></header>';

    html += '<div id="result-body">';

    /* v12 — 결과 첫 화면은 한 장의 카드 + 결제 유도. 표·막대는 접어 둔다 */
    html += resultCard(c);
    html += '<p class="res-say"><span class="rs-mark">書</span>' + esc(c.tone.first(c)) + '</p>';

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

    /* 첫 네 장 */
    c.free = C.freeCards(c);
    html += '<div class="sec" id="free-zone"><div class="sec-top"><h3>여기까지는 그냥 보여 드려요</h3><span>첫 네 장</span></div>' +
      C.util.easyWords() +
      '<p class="free-lead">어려운 표보다, 지금 내 이야기부터 읽어 보십시오.</p>';
    c.free.forEach(function (ch) {
      var parts = String(ch.body).split('<!--more-->');
      var more = parts.slice(1).join('');
      html += '<article class="ch-card"><div class="ch-head"><span class="ch-no">' + pad2(ch.no) + '장</span>' +
        '<b class="ch-title">' + esc(ch.title) + '</b><i class="ch-badge">열림</i></div>' +
        '<p class="ch-sub">' + esc(ch.sub) + '</p><div class="ch-body">' + parts[0] +
        (more ? '<details class="ch-more"><summary>더 읽기</summary>' + more + '</details>' : '') +
        '</div></article>';
      html += freeNextCta(c, ch.no);
    });
    html += '</div>';

    /* v13 — 무료 4장 끝: 사주 맞춤 부적 (1,990원 · 잠금) */
    html += talismanZone(c);

    /* 05장부터 — 스낵/입문/본편 상태에 따라 갈린다 */
    html += '<div id="paid-zone">' + paidZone(c) + '</div>';

    /* 다른 선생님은 뭐라 할까? */
    html += othersZone(c);

    /* 공유 */
    html += shareZone(c);

    html += '<div class="res-end"><div class="seal seal-sm">四柱<br>書堂</div>' +
      '<h4>' + esc(c.tone.name) + '의 총평</h4>' +
      '<p>“' + esc(c.toneEnd) + '”</p></div>';

    html += '<p class="fine center">동양 사주명리학의 원리로 계산하고 AI로 해석을 작성한 참고·오락용 콘텐츠입니다. 미래를 단정하지 않습니다.</p>';
    html += '</div>';

    host.innerHTML = html;
    var dockHost = $('#result-dock');
    if (dockHost) dockHost.innerHTML = resultDock(c);
    anim();
    setTimeout(function () { drawCardPreview(true); }, 120);
    setTimeout(function () { bindDock(); }, 60);
  }

  /* 카드 CTA가 화면 밖으로 나가면 아래에 얇은 결제 바를 띄운다 */
  function resultDock(c) {
    if (isOpen(c, 'full')) return '';
    var in1 = '';
    if (isOpen(c, 'intro')) in1 = '<button type="button" class="cta cta-main cta-sm" data-unlock>남은 풀이 전체 · ' + won(fullPriceOf(c)) + '</button>';
    else if (isOpen(c, 'snack')) in1 = '<button type="button" class="cta cta-main cta-sm" data-intro>' + won(introPriceOf(c)) + '만 더 내고 직답</button>' +
      '<button type="button" class="cta cta-sub cta-sm" data-unlock>전체 · ' + won(fullPriceOf(c)) + '</button>';
    else in1 = '<button type="button" class="cta cta-main cta-sm" data-intro>직답 듣기 · ' + won(CONFIG.PRICING.intro.price) + '</button>' +
      '<button type="button" class="cta cta-sub cta-sm" data-snack>한 장 · ' + won(CONFIG.PRICING.snack.price) + '</button>';
    return '<div class="res-dock" id="res-dock"><div class="rd-in">' + in1 + '</div></div>';
  }
  function bindDock() {
    var dock = $('#res-dock'), target = $('#res-card .rc-acts');
    if (!dock || !target) return;
    if (!('IntersectionObserver' in window)) { dock.classList.add('is-on'); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { dock.classList.toggle('is-on', !e.isIntersecting); });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    io.observe(target);
  }

  /* 무료장 끝마다 그 가격대 버튼으로 자연스럽게 잇는다 (990 → 1,990 → 4,900) */
  function freeNextCta(c, no) {
    if (isOpen(c, 'full') || isOpen(c, 'intro')) return '';
    if (no === 1 && !isOpen(c, 'snack')) {
      return '<div class="free-next"><p class="fn-pitch">“' + esc(pitchOf(c, 's')) + '”</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-snack>가장 궁금한 한 장 보기 · ' + won(CONFIG.PRICING.snack.price) + '</button>' +
        '<p class="fn-note">한 장만 먼저. 먼저 낸 돈은 전액 차감돼요</p></div>';
    }
    if (no === 2 && !isOpen(c, 'snack')) {
      return '<div class="free-next"><p class="fn-pitch">“' + esc(pitchOf(c, 'i')) + '”</p>' +
        '<button type="button" class="cta cta-main cta-sm" data-intro>내 질문에 직답 듣기 · ' + won(CONFIG.PRICING.intro.price) + '</button>' +
        '<p class="fn-note">질문 하나에 한 줄로 답해 드려요</p></div>';
    }
    if (no === 3) {
      return '<div class="free-next"><p class="fn-pitch">“' + esc(pitchOf(c, 'f')) + '”</p>' +
        '<button type="button" class="cta cta-sub cta-sm" data-unlock>전체 풀이 열기 · ' + won(fullPriceOf(c)) + '</button>' +
        '<p class="fn-note">첫 네 장 뒤 남은 ' + (c.nCh - CONFIG.PRICING.freeChapters) + '장 전부</p></div>';
    }
    return '';
  }

  function lackComment(c) {
    return C.narr(c).lack[c.lack];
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
      (c.sj.pillars[3].s === null ? ' 시간을 몰라 시주는 비워 두고 여섯 글자로 읽었습니다.' : '') + '</p>' +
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
    h += '<p class="oh-note"><b>' + c.ig.han + '일간 · ' + c.ig.img + '</b> · ' + C.util.i(E.EL_NAME[c.many]) + ' 가장 많고 ' +
      C.util.i(E.EL_NAME[c.lack]) +
      (emptyLack ? ' 비어 있습니다. ' : ' 가장 적습니다. ') +
      lackComment(c) + '</p>';
    h += '</div></div>';
    return h;
  }

  /* 결과 카드 아래 결제 유도 — 기존 버튼(data-intro·data-snack·data-unlock)에 그대로 연결
     v12.2 — 첫 화면에는 1,990원(직답)이 주인공, 990원(한 장)은 보조. 본편 가격은 이 화면에 노출하지 않는다 */
  var SNACK_LINE = {
    wealth: '돈 새는 구멍, 한 장으로',
    love: '그 사람 속마음, 한 장으로',
    match: '둘이 부딪히는 지점, 한 장으로',
    newyear: '올해 터지는 달, 한 장으로',
    reunion: '그 사람 속마음, 한 장으로',
    destiny: '인연이 오는 달, 한 장으로'
  };
  /* 캐릭터별 구매 유도 한 마디 — 무료장 끝과 카드에서 같은 말을 쓴다 */
  var PITCH = {
    wealth: { s: '그 구멍이 어딘지, 한 장으로 짚어 드리리다.', i: '올해 그 결정, 돈이 되는지 직접 물어보시오.', f: '돈 들어오는 달과 막아야 할 달까지, 끝까지 보시오.' },
    love: { s: '그 사람도 같은 마음인지, 한 장으로 확인해요.', i: '궁금한 거 하나만 골라요. 바로 답해 드릴게요.', f: '언제, 어떻게 다가가야 하는지까지 다 알려 드릴게요.' },
    match: { s: '그래서 계속 만나도 되는지, 한 장으로 봐줄게.', i: '궁금한 거 하나만 물어봐. 바로 말해줄게.', f: '둘의 1년치 다 봐줄게. 싸우는 달까지.' },
    newyear: { s: '몇 월에 움직여야 하는지, 한 장으로 봐요.', i: '올해 결정 하나, 직접 물어봐요.', f: '열두 달 흐름을 달마다 짚어 드릴게요.' },
    reunion: { s: '그 사람 속마음, 한 장으로 집어 드리겠습니다.', i: '물어보실 것 하나만 적으십시오.', f: '문이 열리는 달까지 전부 짚겠습니다.' },
    destiny: { s: '인연이 오는 달, 한 장으로 보여 드리겠습니다.', i: '궁금한 것 하나만 적으십시오.', f: '열두 달의 문을 전부 짚겠습니다.' }
  };
  function pitchOf(c, which) {
    var p = PITCH[c.menu] || PITCH.wealth;
    return p[which] || p.s;
  }
  function cardCta(c) {
    var full = isOpen(c, 'full'), intro = isOpen(c, 'intro'), snack = isOpen(c, 'snack');
    var ip = introPriceOf(c), sp = CONFIG.PRICING.snack.price;
    if (full) {
      return '<button type="button" class="cta cta-main rc-main" data-rc-jump>전체 풀이 열려 있습니다 — 이어서 읽기</button>';
    }
    if (intro) {
      return '<button type="button" class="cta cta-main rc-main" data-unlock>남은 풀이 전체 열기 · ' + won(fullPriceOf(c)) +
        '<small>이미 낸 ' + won(creditOf(c)) + '은 뺐습니다</small></button>';
    }
    if (snack) {
      return '<button type="button" class="cta cta-main rc-main" data-intro>' + won(ip) + '만 더 내고 직답 듣기' +
        '<small>이미 낸 ' + won(sp) + '은 차감됩니다</small></button>';
    }
    return '<button type="button" class="cta cta-main rc-main" data-intro>내 질문에 직답 듣기 · ' + won(ip) + '</button>' +
      '<button type="button" class="cta cta-sub rc-sub" data-snack>' + (SNACK_LINE[c.menu] || '가장 궁금한 한 장') + ' · ' + won(sp) + '</button>' +
      '<p class="rc-pitch">“' + esc(pitchOf(c, 's')) + '”</p>';
  }

  function resultCard(c) {
    var ex = c.tone, cl = C.util.cardLine(c);
    var kw = C.util.keyTags(c);
    var art = ex.hero || c.prod.motif;
    var hourTxt = c.sj.pillars[3].s === null ? '시간 모름' : hourLabel(STATE.hour);
    var f = cl.fun;
    return '<section class="res-card" id="res-card">' +
      '<div class="rc-art">' +
      '<img src="' + art + '" alt="" style="object-position:' + (ex.heroPos || '50% 20%') + '">' +
      '<span class="rc-prod">' + esc(c.prod.name) + '</span>' +
      '<span class="rc-seal">' + esc(ex.seal || '書') + '</span>' +
      '<span class="rc-teacher">' + esc(ex.name) + '</span>' +
      '</div>' +
      '<div class="rc-body">' +
      '<div class="rc-id"><b>' + esc(c.name) + '</b>' +
      '<em>' + dateStr(c.sj.solar.y, c.sj.solar.m, c.sj.solar.d) + ' ' + (STATE.cal === 'solar' ? '양력' : '음력') +
      ' · ' + hourTxt + ' · ' + (c.gender === 'm' ? '남' : '여') + '</em></div>' +
      '<p class="rc-kicker">' + esc(ex.name) + ' · ' + esc(ex.field) + '</p>' +
      '<h1 class="rc-h">' + esc(cl.title) + '</h1>' +
      '<p class="rc-line">' + esc(cl.line) + '</p>' +
      '<p class="rc-punch"><span class="rp-who">' + esc(ex.name) + '</span>' + esc(cl.punch) + '</p>' +
      '<div class="rc-fun"><div class="rf-top"><span>' + esc(f.label) + '</span><b>' + f.value + '<i>/100</i></b></div>' +
      '<div class="rf-bar"><i style="width:' + f.value + '%"></i></div>' +
      '<div class="rf-cap">' + esc(f.cap) + '</div></div>' +
      '<div class="rc-kw">' + kw.map(function (x, i) { return '<span><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<p class="rc-tip"><span>福</span>' + esc(cl.tip) + '</p>' +
      '<p class="rc-el"><span>' + esc(cl.key) + ' 일주 · ' + esc(cl.img) + '</span>' + esc(cl.el) + '</p>' +
      '<div class="rc-acts">' + cardCta(c) + '</div>' +
      '<div class="rc-share-row">' +
      '<button type="button" class="rc-share" data-card-share><span>자랑하기 · 카드 저장</span></button>' +
      '</div>' +
      '<button type="button" class="rc-free" data-rc-free>여기까지는 그냥 보여 드려요 ↓</button>' +
      '<p class="rc-note">먼저 낸 돈은 전체 풀이(' + won(P[c.menu].price) + ')에서 전액 차감돼요.</p>' +
      '</div></section>';
  }

  /* ---------- 05장부터: 입문 · 차감 업셀 ---------- */
  function chapterCard(c, no, badge) {
    var cc = c.chapters[no - 1];
    if (!cc) return '';
    var aiBody = c.aiBodies && c.aiBodies[no];
    var bg = aiBody ? 'AI 실시간' : (badge || '본편');
    return '<div class="sec"><article class="ch-card is-paid"><div class="ch-head"><span class="ch-no">' + pad2(no) + '장</span>' +
      '<b class="ch-title">' + esc(cc.title) + '</b><i class="ch-badge is-paid' + (aiBody ? ' is-ai' : '') + '">' + bg + '</i></div>' +
      '<p class="ch-sub">' + esc(cc.sub) + '</p><div class="ch-body">' +
      (aiBody ? (cc.sum ? C.util.sumBox(cc.sum, '3줄 요약') : '') + C.util.evBadge(cc.evi) + aiBody : cc.body) +
      '</div></article></div>';
  }

  function qAnswerCard(c) {
    var qa = C.questionAnswer(c);
    return '<div class="sec"><div class="ans-card">' +
      '<span class="ans-stamp">答</span>' +
      '<p class="seal-kicker">내 질문 1줄 직답 · ' + won(CONFIG.PRICING.intro.price) + '</p>' +
      '<p class="seal-quote' + (qa.hasQ ? '' : ' is-noq') + '">' + (qa.hasQ ? '「' + esc(qa.q) + '」' : esc(c.tone.sealNoTitle)) + '</p>' +
      '<p class="ans-line">' + esc(qa.line) + '</p>' +
      (qa.basis ? '<p class="ans-basis">' + esc(qa.basis) + '</p>' : '') +
      '<p class="seal-desc">' + (qa.hasQ ? '물어본 것에 한 줄로 답함. 왜 그런지는 앞 장부터' : '질문을 안 적어서, 지금 제일 급한 한 가지로 답함') + '</p>' +
      '</div></div>';
  }

  function introCard(c) {
    var no = introNo(c);
    var cc = c.chapters[no - 1] || c.paid[0];
    var priceNow = introPriceOf(c), sn = CONFIG.PRICING.snack.price;
    return '<div class="sec"><div class="intro-card">' +
      '<p class="intro-kicker">' + pad2(no) + '장 + 내 질문 1줄 직답</p>' +
      '<p class="intro-title">' + esc(cc.title) + '</p>' +
      '<p class="intro-sub">' + esc(cc.sub) + '</p>' +
      '<p class="intro-desc">' + esc(String(c.tone.intro).replace(/05장/g, pad2(no) + '장')) + '</p>' +
      '<button type="button" class="cta cta-main cta-intro" data-intro>' +
      (c.open.snack ? won(priceNow) + '만 더 내고 직답까지 열기' : won(priceNow) + '으로 이 장 + 직답 열기') +
      '<small>' + pad2(no) + '장 전체 + 내 질문 1줄 직답</small></button>' +
      '<p class="pw-note">결제 연동 준비 중 · 지금은 결제 없이 열어 볼 수 있습니다 · ' +
      (c.open.snack ? '이미 낸 ' + won(sn) + '은 차감됩니다' : '먼저 낸 돈은 본편에서 전액 차감돼요') + '</p>' +
      '</div></div>';
  }

  /* 990원 한 장 — 가장 궁금한 한 장만 먼저 */
  function snackCard(c) {
    var sn = snackOf(c), price = CONFIG.PRICING.snack.price;
    return '<div class="sec"><div class="snack-card">' +
      '<div class="sn-head"><span class="sn-pill">한 장 · ' + won(price) + '</span></div>' +
      '<p class="sn-title">' + esc(sn.kicker) + '</p>' +
      '<p class="sn-hook">' + esc(sn.hook) + '</p>' +
      '<button type="button" class="cta cta-main cta-sm" data-snack>' + won(price) + '으로 이 한 장만 먼저 열기</button>' +
      '<p class="pw-note">본편을 이어서 살 때 ' + won(price) + '은 그대로 차감됩니다 · 나머지 장은 그대로 봉인</p>' +
      '</div></div>';
  }

  /* 990원으로 연 그 한 장 */
  function snackChapterCard(c) {
    var sn = snackOf(c);
    return chapterCard(c, sn.no, won(CONFIG.PRICING.snack.price) + ' 해금');
  }

  function upsellCard(c) {
    var pr = P[c.menu], after = fullPriceOf(c);
    var paid = creditOf(c);
    var openPaid = 0, k;
    for (k = CONFIG.PRICING.freeChapters + 1; k <= c.nCh; k++) {
      if (snackNo(c) === k || (isOpen(c, 'intro') && introNo(c) === k)) openPaid++;
    }
    var rest = Math.max(0, c.nCh - CONFIG.PRICING.freeChapters - openPaid);
    return '<div class="sec"><div class="upsell-card">' +
      '<p class="upsell-k">이미 ' + won(paid) + ' 냈으니</p>' +
      '<p class="upsell-price"><s>' + won(pr.price) + '</s><b>' + won(after) + '</b></p>' +
      '<p class="upsell-desc">아직 잠긴 ' + rest + '장 전부. 낸 값은 전부 뺐습니다.</p>' +
      '<button type="button" class="cta cta-main" data-unlock>' + won(after) + '으로 나머지 전부 열기</button>' +
      '<p class="pw-note">' + (c.open.snack ? '한 장 ' + won(CONFIG.PRICING.snack.price) + ' + 직답 ' + won(introPriceOf(c)) + ' 차감 반영' : '직답 ' + won(CONFIG.PRICING.intro.price) + ' 차감 반영') + ' · 지금은 결제 없이 바로 열립니다</p>' +
      '</div></div>';
  }

  function lockGrid(c, from) {
    var nums = [], k;
    for (k = from; k <= c.nCh; k++) {
      if (!c.chapters[k - 1]) continue;
      if (snackNo(c) === k) continue;
      if (isOpen(c, 'intro') && introNo(c) === k) continue;
      nums.push(k);
    }
    if (!nums.length) return '';
    var h = '<div class="sec"><div class="sec-top"><h3>아직 잠긴 ' + nums.length + '장</h3><span>' + pad2(nums[0]) + '~' + pad2(nums[nums.length - 1]) + '장</span></div><div class="lock-grid">';
    nums.forEach(function (k) {
      var cc = c.chapters[k - 1];
      h += '<div class="lock-cell"><span class="lock-num">' + pad2(k) + '</span><b>' + esc(cc.title) + '</b><em>' + esc(cc.sub) + '</em></div>';
    });
    return h + '</div></div>';
  }

  function noticeBlock() {
    var b = CONFIG.BIZ;
    return '<div class="sec"><div class="notice">' +
      '<p><b>AI 고지</b> 이 리포트는 동양 사주명리학의 원리(천간·지지·오행·대운)로 계산하고 AI로 해석을 작성한 <b>참고·오락용 콘텐츠</b>입니다. 의료·법률·투자 판단의 근거로 쓰지 마십시오. 미래를 단정하지 않습니다.</p>' +
      '<p><b>환불</b> 디지털 콘텐츠 특성상 결과 열람을 시작한 뒤에는 청약철회가 제한됩니다. 시스템 오류로 결과를 받지 못한 경우 전액 환불합니다.</p>' +
      '<p><b>사업자</b> ' + esc(b.name) + ' · 대표 ' + esc(b.ceo) + ' · 사업자등록번호 <span class="nowrap">' + esc(b.reg) + '</span> · ' + esc(b.addr) + '</p>' +
      '<p><b>약관</b> <a href="/terms">이용약관</a> · <a href="/privacy">개인정보 처리방침</a> · 만 19세 미만은 보호자 동의가 필요합니다.</p>' +
      '<p class="dim">' + esc(E.NOTE_JEOL) + '</p>' +
      (BOUNDARY ? '<p class="dim">' + esc(BOUNDARY) + '</p>' : '') +
      '</div></div>';
  }

  /* 입문 · 스낵 · 본편 상태에 따라 05장부터를 그린다
     v9.1 — 연 장은 번호 순서(05 → 06 → … → n)대로, 같은 장은 한 번만 그린다 */
  function paidZone(c) {
    var intro = isOpen(c, 'intro'), full = isOpen(c, 'full'), snack = isOpen(c, 'snack');
    var first = CONFIG.PRICING.freeChapters + 1;
    var h = '';

    if (full) {
      h += '<div class="sec"><div class="unlock-banner">지금은 결제 없이 본편 전체를 열어 둔 상태입니다 · 실제 서비스에서는 ' + won(P[c.menu].price) + ' 결제 후 열립니다</div></div>';
      h += chapterCard(c, first, '본편');
      h += qAnswerCard(c);
      for (var no = first + 1; no <= c.nCh; no++) h += chapterCard(c, no);
      h += '<div class="sec"><p class="closing">' + esc(c.tone.close) + '</p></div>';
      h += noticeBlock();
      return h;
    }

    if (!snack && !intro) return payzone(c);

    /* 입문을 산 상태 — 연 장을 번호 순서대로 그리고, 질문 직답은 입문 장 뒤에 붙인다 */
    if (intro) {
      var inNo = introNo(c), snNo = snackNo(c), qDone = false;
      for (var k = first; k <= c.nCh; k++) {
        if (k === inNo) {
          h += chapterCard(c, inNo, '열림');
          h += qAnswerCard(c);
          qDone = true;
        } else if (k === snNo) {
          h += snackChapterCard(c);
        }
      }
      h += upsellCard(c);
      h += lockGrid(c, first);
      h += '<div class="sec"><h3 class="pay-h3">같은 풀이, 다른 값</h3>' + anchorBars(c.menu) + '</div>';
      h += '<div class="sec"><p class="closing">' + esc(c.tone.close) + '</p></div>';
      h += noticeBlock();
      return h;
    }

    /* 스낵만 산 상태 — 그 한 장은 제자리에, 05장(또는 다음 장)으로 이어지는 입문을 함께 */
    if (snackOf(c).no === first) {
      h += snackChapterCard(c);
      h += introCard(c);
    } else {
      h += introCard(c);
      h += snackChapterCard(c);
    }
    h += lockGrid(c, first);
    h += '<div class="sec"><div class="count-row"><div class="count-card"><span>지금까지 낸 값</span><b>' + won(creditOf(c)) + '</b><em>본편에서 전부 차감됩니다</em></div>' +
      '<div class="count-card"><span>본편 남은 값</span><b>' + won(fullPriceOf(c)) + '</b><em>' + won(P[c.menu].price) + '에서 차감한 금액</em></div></div></div>';
    h += '<div class="sec"><div class="trust-row">' +
      '<div><b>명리학 + AI</b><em>원리는 만세력, 문장은 AI</em></div>' +
      '<div><b>차감 보장</b><em>먼저 낸 돈은 본편에서 전액 차감</em></div>' +
      '<div><b>단정하지 않음</b><em>시기와 조건만 짚습니다</em></div>' +
      '</div></div>';
    h += '<div class="sec"><p class="closing">' + esc(c.tone.close) + '</p>' +
      '<button type="button" class="cta cta-ghost" data-unlock>본편 전체 한 번에 열기 (' + won(fullPriceOf(c)) + ')</button>' +
      '<p class="pw-note">결제 연동 준비 중입니다. 지금은 결제 없이 열어 볼 수 있습니다.</p></div>';
    h += noticeBlock();
    return h;
  }

  /* ---------- 봉인 8종 + 페이월 ---------- */
  function payzone(c) {
    var n = c.nCh, free = CONFIG.PRICING.freeChapters, rest = n - free;
    var pr = P[c.menu];
    var salTxt = c.sal.salCount > 0
      ? '살(殺) ' + c.sal.salCount + '개 — 어느 기둥에 박혔는지 봉인'
      : '살(殺) 0개 — 이 사주는 살이 비어 있습니다. 대신 비어 있는 자리가 약점입니다';
    var h = '';

    /* #1 장부 */
    h += '<div class="sec"><div class="seal-ledger">' +
      '<h4>' + esc(c.tone.ledger) + '</h4><ul>' +
      '<li><span class="led-check">✓</span><div><b>사주 원국 + 타고난 그릇</b><span class="led-pill">' + c.sjWord + ' · ' + c.ig.ko + '</span><em>' + C.util.pad2(1) + '장에서 확인함</em></div></li>' +
      '<li><span class="led-check">✓</span><div><b>' + esc(c.ig.ko) + '의 말투와 이별 후 태도</b><em>' + C.util.pad2(1) + '장에서 확인함</em></div></li>' +
      '<li><span class="led-check">✓</span><div><b>사회 가면 ' + c.mask + '점 — 겉과 속의 간극</b><em>' + C.util.pad2(2) + '장에서 확인함</em></div></li>' +
      '<li><span class="led-check">✓</span><div><b>인생 에너지 흐름 — 20~80세 곡선</b><em>' + C.util.pad2(4) + '장에서 확인함</em></div></li>' +
      '</ul>' +
      '<div class="led-progress"><i style="width:' + Math.round(free / n * 100) + '%"></i><span>풀이 ' + pad2(free) + ' / ' + n + '장</span></div>' +
      '<p class="led-foot">05장부터는 값이 있다. 다만 한 장만 먼저 열 수 있게 해 뒀다.</p>' +
      '</div></div>';

    /* v9 — 페이월 위 확률 게이지 · 온도계 (숫자는 보여 주고, 어느 달인지는 봉인) */
    if (c.menu === 'reunion') {
      h += '<div class="sec"><div class="pw-gauge">' +
        C.util.gaugeHtml(C.chanceOf(c), '재회 가능성', c.hasPartner ? '두 원국의 합·충과 지금 대운을 함께 계산' : '내 원국 기준 · 상대 원국 없이 계산', '/100') +
        '<p class="pw-gauge-note">몇 점인지보다 <b>어느 달에 문이 열리는지</b>가 답입니다. 그 달은 ' + pad2(free + 3) + '장에 있습니다.</p>' +
        '</div></div>';
    } else if (c.menu === 'match' && c.cmp) {
      h += '<div class="sec"><div class="pw-gauge">' +
        C.util.gaugeHtml(c.cmp.score, '두 사람 궁합', '두 원국 모든 기둥의 합·충 전수 대조', '/100') +
        '<p class="pw-gauge-note">점수는 요약입니다. <b>어디서 부딪히는지</b>가 본론이고, 그것은 ' + pad2(free + 1) + '장부터입니다.</p>' +
        '</div></div>';
    } else if (c.menu === 'love') {
      h += '<div class="sec">' +
        C.util.thermo(c.cmp ? Math.round(c.cmp.score * 0.6 + 20) : Math.round(c.mask * 0.5 + 25), '지금 두 사람 사이의 온도', '뜨거움', '식어 있음') +
        '<p class="pw-gauge-note" style="margin-top:-4px">온도가 다른 건 괜찮습니다. <b>그 차이를 말했는지</b>가 갈림길이고, 그 이야기는 ' + pad2(free + 1) + '장에 있습니다.</p></div>';
    } else if (c.menu === 'newyear') {
      h += '<div class="sec">' + C.util.monthBars(c, { plain: true, cap: '2027년 열두 달의 흐름입니다. 어느 달에 무엇이 오는지는 ' + pad2(free + 1) + '장부터 짚습니다.' }) + '</div>';
    }

    /* ★ 첫 CTA — 990원 스낵(가장 궁금한 한 장) → 그다음 1,900원 입문 */
    h += snackCard(c);
    h += introCard(c);

    /* #2 내 질문 봉인 — 질문을 안 적었으면 기본 질문을 인용하지 않고 제목으로 분기 */
    h += '<div class="sec"><div class="seal-card">' +
      '<span class="seal-stamp">封</span>' +
      '<p class="seal-kicker">내 질문 1줄 직답 · 봉인</p>' +
      '<p class="seal-quote' + (c.question ? '' : ' is-noq') + '">' +
      (c.question ? '「' + esc(c.question) + '」' : esc(c.tone.sealNoTitle)) + '</p>' +
      '<p class="seal-desc">' + (c.question ? esc(c.tone.sealQ) : esc(c.tone.sealNoQ)) + '</p>' +
      '</div></div>';

    /* #3 대운 타임라인 절단 */
    var ages = [10, 20, 30, 40, 50, 60];
    var nodes = ages.map(function (a) {
      var d = E.dwAt(c.dw, Math.max(1, a));
      var isNow = (c.age >= a - 5 && c.age < a + 5);
      var future = a > c.age + 5;
      return '<div class="tlnode' + (isNow ? ' is-now' : '') + '"><span class="tl-age">' + a + '세</span>' +
        '<b class="tl-gz">' + (future ? '封' : E.STEM[d.stem] + E.BRANCH[d.branch]) + '</b>' +
        (isNow ? '<i class="tl-now">지금</i>' : '') + '</div>';
    }).join('');
    h += '<div class="sec"><div class="sec-top"><h3>10년 대운</h3><span>일부 공개</span></div>' +
      '<div class="timeline">' + nodes + '</div>' +
      '<p class="seal-desc">지금 ' + c.age + '세, <b>' + c.dwNow + '</b> 대운(' + c.dwNowRange + ') 위. 다음 판은 <b>' + c.dwNextAge + '세</b>. 이 판이 무슨 판인지, 다음 판은 뭐가 다른지는 ' + pad2(free + 1) + '장에서</p></div>';

    /* #4 유형 그리드 */
    var myType = c.type8;
    var grid = '';
    for (var i = 0; i < 8; i++) {
      if (i === 0) {
        grid += '<div class="tcell is-mine"><b>' + esc(myType.name) + '</b></div>';
      } else if (i <= 3) {
        grid += '<div class="tcell is-sealed"><span class="tstamp">封</span><b>○○○</b></div>';
      } else {
        grid += '<div class="tcell is-dim"><b>○○○</b></div>';
      }
    }
    var typeTitle = { reunion: '재회 유형', destiny: '인연 유형', love: '연애 유형', newyear: '신년 유형', match: '궁합 유형' }[c.menu] || '유형';
    h += '<div class="sec"><div class="sec-top"><h3>' + typeTitle + ' 8종</h3><span>1칸 공개</span></div>' +
      '<div class="type-grid">' + grid + '</div>' +
      '<p class="type-cap">지금 이 사주의 유형은 <b>' + esc(myType.name) + '</b>입니다. ' + esc(myType.line) + '.</p>' +
      '<p class="seal-desc">첫 갈래만 먼저 보여줬다. 나머지 일곱 갈래의 이름과, 그 유형이 어느 달에 움직이는지는 봉해 뒀다.</p></div>';

    /* #5 개수 공개 */
    h += '<div class="sec"><div class="count-row">' +
      '<div class="count-card"><span>살(殺)</span><b>' + c.sal.salCount + '<small>개</small></b><em>' + esc(salTxt) + '</em></div>' +
      '<div class="count-card"><span>귀인</span><b>' + c.sal.guinCount + '<small>종</small></b><em>' +
      (c.sal.guinCount > 0 ? '귀인 ' + c.sal.guinCount + '종 — 누가, 언제 돕는지 봉인' : '귀인이 드문 자리 — 대신 내가 남의 귀인이 되는 명. 그 시기는 봉인') + '</em></div>' +
      '</div></div>';

    /* #6 잘린 시기 캘린더 */
    var gateList = [
      { d: c.g1, label: '가장 크게 열리는 문' },
      { d: c.g2, label: '두 번째로 센 문' },
      { d: c.g3, label: '방향이 갈리는 달' }
    ].sort(function (x, y) { return x.d - y.d; });
    h += '<div class="sec"><div class="sec-top"><h3>시기 캘린더</h3><span>3개월만</span></div><ul class="cut-list">' +
      gateList.map(function (g) { return '<li><span>' + C.util.ym(g.d) + '</span><b>' + g.label + '</b></li>'; }).join('') +
      '<li class="is-cut"><span>＋</span><b>더 보려면 ' + pad2(free + 1) + '장이 필요합니다</b></li>' +
      '<li class="is-cut"><span>＋</span><b>' + (c.menu === 'newyear' ? '나머지 9개월은 봉인' : '나머지 시기와 달은 봉인') + '</b></li>' +
      '</ul></div>';

    /* #7 얼굴 예고 */
    h += '<div class="sec"><div class="face-card">' +
      '<div class="face-img"><img src="assets/spouse-preview.webp" alt="미래 인연 얼굴 예고 (흐림)"><span class="face-blur"></span></div>' +
      '<p class="face-kicker">내 사람 얼굴</p>' +
      '<p class="face-desc">지금 그림은 예시. 얼굴과 성격 특징은 본편에서 새로 그림</p>' +
      '<button type="button" class="cta cta-sub" data-unlock-jump>내 사람 얼굴 보기</button>' +
      '</div></div>';

    /* #8 남은 장 그리드 */
    h += '<div class="sec"><div class="sec-top"><h3>본편 ' + rest + '장</h3><span>' + pad2(free + 1) + '~' + pad2(n) + '장</span></div><div class="lock-grid">';
    for (var k = free; k < n; k++) {
      var cc = c.chapters[k];
      h += '<div class="lock-cell"><span class="lock-num">' + C.util.pad2(k + 1) + '</span><b>' + esc(cc.title) + '</b><em>' + esc(cc.sub) + '</em></div>';
    }
    h += '</div></div>';

    /* 후기 — 실제 0건 */
    h += '<div class="sec"><div class="review-box">' +
      (CONFIG.LIVE.reviews > 0
        ? '<p class="rv-head">실제 후기 ' + CONFIG.LIVE.reviews + '건</p>'
        : '<p class="rv-head">아직 후기가 없습니다</p><p class="rv-desc">후기는 결제하신 분만 남길 수 있습니다. 첫 번째가 되어 주십시오.</p>') +
      '</div></div>';

    /* 가격 앵커 — 바로 위 비교 줄에 값이 이미 나오므로 가격을 또 반복하지 않는다 */
    h += '<div class="sec"><h3 class="pay-h3">같은 풀이, 다른 값</h3>' + anchorBars(c.menu) + '</div>';

    /* 신뢰 */
    h += '<div class="sec"><div class="trust-row">' +
      '<div><b>명리학 + AI</b><em>원리는 만세력, 문장은 AI</em></div>' +
      '<div><b>입력 정보는 분석에만</b><em>공유 링크에 개인정보 없음</em></div>' +
      '<div><b>단정하지 않음</b><em>시기와 조건만 짚습니다</em></div>' +
      '</div></div>';

    /* 클로징 — 보조 CTA(본편 전체) */
    h += '<div class="sec"><p class="closing">' + esc(c.tone.close) + '</p>' +
      '<button type="button" class="cta cta-ghost" data-unlock>본편 전체 한 번에 열기 (' + won(fullPriceOf(c)) + ')</button>' +
      '<p class="pw-note">결제 연동 준비 중입니다. 지금은 결제 없이 열어 볼 수 있습니다.</p></div>';

    /* 고지 */
    h += noticeBlock();
    return h;
  }

  /* ---------------------------------------------------------
     v13 — 사주 맞춤 부적: 괴황지 + 주사 붓글씨, 잠금/해제
     --------------------------------------------------------- */
  var TAL = {
    wealth: {
      names: [['招財進寶', '초재진보부'], ['財數大吉', '재수대길부']], motif: 'coin',
      cap: '엽전과 재물 길상 문양을 넣어 돈이 들어오는 문을 여는 부적'
    },
    love: {
      names: [['因緣成就', '인연성취부'], ['桃花合心', '도화합심부']], motif: 'knot',
      cap: '쌍희와 연결 매듭을 넣어 마음이 닿게 하는 부적'
    },
    match: {
      names: [['男女和合', '남녀화합부'], ['琴瑟和鳴', '금슬화명부']], motif: 'yinyang',
      cap: '음양 조화와 이음 문양을 넣어 두 사람이 부딪히지 않게 하는 부적'
    },
    newyear: {
      names: [['萬事亨通', '만사형통부'], ['所望成就', '소망성취부']], motif: 'chilseong',
      cap: '삼재 액막이와 칠성을 넣어 한 해의 문을 여는 부적'
    },
    reunion: {
      names: [['再會成就', '재회성취부'], ['因緣再續', '인연재속부']], motif: 'knot',
      cap: '끊긴 인연을 잇는 부적'
    },
    destiny: {
      names: [['良緣到來', '양연도래부'], ['百年偕老', '백년해로부']], motif: 'knot',
      cap: '오는 사람을 알아보게 하는 부적'
    }
  };
  var EL_TAL = { mok: '生氣木旺', hwa: '光明火旺', to: '安泰土旺', geum: '堅固金旺', su: '智慧水旺' };
  function talOf(c) {
    var m = TAL[c.menu] || TAL.wealth;
    var s = (c.seed >>> 0);
    var pick = m.names[s % m.names.length];
    return {
      main: pick[0],
      ko: pick[1],
      label: pick[1],
      first: pick[0].charAt(0),
      el: EL_TAL[c.pro.lack || c.lack] || '安泰土旺',
      elHan: E.EL_HAN[c.lack] || '土',
      elKo: E.EL_KO[c.lack],
      yongHan: E.EL_HAN[c.pro.yongsin.el] || '土',
      yongKo: E.EL_KO[c.pro.yongsin.el],
      ju: c.sjWord + '日柱',
      motif: m.motif, cap: m.cap,
      name: c.name,
      date: (function () { var d = new Date(); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); })()
    };
  }

  /* 부적 문양 — 종목별 */
  function talMotif(kind, x, y, s) {
    var R = '#B91C1C';
    if (kind === 'coin') {
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="none" stroke="' + R + '" stroke-width="3.4">' +
        '<circle r="17"/><rect x="-6" y="-6" width="12" height="12"/>' +
        '<circle cx="0" cy="30" r="12" stroke-width="2.6"/><rect x="-4" y="26" width="8" height="8" stroke-width="2.2"/></g>';
    }
    if (kind === 'knot') {
      /* 매듭 — 고리 두 개가 겹친 모양 + 아래 술 */
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="none" stroke="' + R + '" stroke-width="3.2" stroke-linecap="round">' +
        '<circle cx="-8" cy="-2" r="11"/><circle cx="8" cy="-2" r="11"/>' +
        '<path d="M0-13v-9"/>' +
        '<path d="M-7 12v12M0 13v15M7 12v12" stroke-width="2.6"/></g>';
    }
    if (kind === 'yinyang') {
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="none" stroke="' + R + '" stroke-width="3.2">' +
        '<circle r="19"/><path d="M0-19a9.5 9.5 0 0 1 0 19 9.5 9.5 0 0 0 0 19"/></g>';
    }
    /* 칠성 · 액막이 */
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="none" stroke="' + R + '" stroke-width="3">' +
      '<path d="M-18 12h10v-8h10v-8h10v8h10v-8h10" stroke-width="3.2"/>' +
      '<circle cx="-18" cy="-14" r="2.6" fill="' + R + '" stroke="none"/><circle cx="2" cy="-20" r="2.6" fill="' + R + '" stroke="none"/>' +
      '<circle cx="22" cy="-14" r="2.6" fill="' + R + '" stroke="none"/></g>';
  }

  /* 부적 SVG — 괴황지(치자물 든 한지) + 경면주사 붓획 */
  function talSvg(a, on) {
    var R = '#B91C1C', RD = '#9A1717';
    var chars = a.main.split('');
    var ju = a.ju.replace(/\s/g, '').split('');
    var el = a.el.replace(/\s/g, '').split('');
    var G = on ? '' : ' filter="url(#tal-blur)" opacity=".42"';
    var h = '';
    h += '<svg class="tal-svg" viewBox="0 0 300 420" role="img" aria-label="' + esc(a.ko + ' ' + a.main) + '">';
    h += '<defs>' +
      '<linearGradient id="talPaper" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#F7E7B4"/><stop offset=".45" stop-color="#F0DC9E"/><stop offset="1" stop-color="#E3C783"/></linearGradient>' +
      '<filter id="talFiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" seed="11" result="n"/>' +
      '<feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".16"/></feComponentTransfer></filter>' +
      '<filter id="talInk" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="t"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="t" scale="1.7" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="talBlur"><feGaussianBlur stdDeviation="2.6"/></filter>' +
      '<linearGradient id="talBand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C81E1E"/><stop offset="1" stop-color="#8E1212"/></linearGradient>' +
      '</defs>';
    /* 종이 */
    h += '<rect x="0" y="0" width="300" height="420" fill="url(#talPaper)"/>';
    h += '<rect x="0" y="0" width="300" height="420" filter="url(#talFiber)" opacity=".55"/>';
    h += '<g stroke="#B98A3C" fill="none" opacity=".55"><path d="M0 7h300M0 413h300M7 0v420M293 0v420" stroke-width="2.2"/></g>';
    h += '<g stroke="#A9712E" fill="none" opacity=".55"><path d="M10 14h280M10 406h280M14 10v400M286 10v400" stroke-width="1"/></g>';

    /* 勅令 */
    h += '<g filter="url(#talInk)"><text x="150" y="52" text-anchor="middle" font-family="Nanum Myeongjo,serif" font-size="30" font-weight="700" fill="' + R + '" letter-spacing="6">勅 令</text></g>';
    h += '<g stroke="' + R + '" opacity=".75" stroke-width="2.4" filter="url(#talInk)"><path d="M92 62h116"/></g>';

    /* 북두칠성 */
    var sx = 96, sy = 82, pts = [[0,0],[16,7],[32,12],[50,8],[64,20],[80,26],[96,17]];
    h += '<g filter="url(#talInk)">';
    for (var i = 0; i < pts.length; i++) {
      if (i < pts.length - 1) h += '<line x1="' + (sx + pts[i][0]) + '" y1="' + (sy + pts[i][1]) + '" x2="' + (sx + pts[i + 1][0]) + '" y2="' + (sy + pts[i + 1][1]) + '" stroke="' + R + '" stroke-width="1.4" opacity=".6"/>';
      h += '<circle cx="' + (sx + pts[i][0]) + '" cy="' + (sy + pts[i][1]) + '" r="' + (i === 3 ? 3.4 : 2.6) + '" fill="' + R + '"/>';
    }
    h += '</g>';

    /* 측면 세로글씨 — 일주 / 부족 오행 보강 한자 */
    h += '<g font-family="Nanum Myeongjo,serif" font-size="15" font-weight="700" fill="' + RD + '" filter="url(#talInk)">';
    for (var j = 0; j < ju.length; j++) h += '<text x="26" y="' + (150 + j * 21) + '" text-anchor="middle">' + esc(ju[j]) + '</text>';
    for (var k = 0; k < el.length; k++) h += '<text x="274" y="' + (150 + k * 21) + '" text-anchor="middle" fill="' + R + '">' + esc(el[k]) + '</text>';
    h += '</g>';

    /* 중심 한자 — 붓획처럼 살짝 기울여 크게 */
    h += '<g' + G + ' font-family="Nanum Myeongjo,serif" font-weight="700" fill="' + R + '" filter="url(#talInk)">';
    for (var m2 = 0; m2 < chars.length; m2++) {
      var ty = 150 + m2 * 55;
      var rot = (m2 % 2 ? 1.4 : -1.6);
      h += '<text x="150" y="' + ty + '" text-anchor="middle" font-size="50" transform="rotate(' + rot + ' 150 ' + ty + ')">' + esc(chars[m2]) + '</text>';
    }
    h += '</g>';
    /* 중심 받침 — 붓으로 한 번 그은 듯한 긴 세로획 */
    h += '<g stroke="' + R + '" stroke-linecap="round" opacity=".16" filter="url(#talInk)"><path d="M150 132v206" stroke-width="7"/></g>';

    /* 와문(계단형) + 소용돌이 */
    h += '<g' + G + ' fill="none" stroke="' + R + '" stroke-width="3.2" stroke-linecap="square" filter="url(#talInk)">';
    h += '<path d="M80 340h13v-13h13v13h13v-13h13v13h13v-13h13v13h13v-13h13"/>';
    h += '<path d="M112 362c0-5 4-9 9-9s9 4 9 9-4 9-9 9" stroke-width="2.2" opacity=".9"/>';
    h += '<path d="M188 362c0 5-4 9-9 9s-9-4-9-9 4-9 9-9" stroke-width="2.2" opacity=".9"/>';
    h += '</g>';

    /* 종목 문양 */
    h += '<g' + G + '>' + talMotif(a.motif, 252, 250, .85) + '</g>';
    h += '<g' + G + '>' + talMotif(a.motif, 48, 250, .85) + '</g>';

    /* 낙관 */
    h += '<g' + G + '><rect x="106" y="374" width="88" height="32" rx="2" fill="' + R + '" opacity=".93"/>' +
      '<rect x="109" y="377" width="82" height="26" rx="1" fill="none" stroke="#F8E9C6" stroke-width="1"/>' +
      '<text x="150" y="396" text-anchor="middle" font-family="Nanum Myeongjo,serif" font-size="14" font-weight="700" fill="#FBEEDC" letter-spacing="3">四柱書堂</text></g>';

    /* 잠금 띠 */
    if (!on) {
      h += '<g><rect x="-46" y="196" width="392" height="64" fill="url(#talBand)" transform="rotate(-13 150 228)"/></g>';
      h += '<g opacity=".22"><rect x="-46" y="196" width="392" height="64" fill="none" stroke="#FBEEDC" stroke-width="1.2" transform="rotate(-13 150 228)"/></g>';
      h += '<g filter="url(#talInk)"><text x="150" y="236" text-anchor="middle" font-family="Nanum Myeongjo,serif" font-size="21" font-weight="700" fill="#FBEEDC" letter-spacing="10">封 印</text></g>';
    }
    h += '</svg>';
    return h;
  }
  function talismanUnlocked(c) { return !!(c.open && c.open.talisman); }

  function talismanZone(c) {
    var a = talOf(c), on = talismanUnlocked(c);
    return '<div class="sec talisman-sec" id="talisman-zone">' +
      '<div class="sec-top"><h3>내 사주 맞춤 부적</h3><span>' + (on ? '열림' : won(CONFIG.PRICING.talisman.price)) + '</span></div>' +
      '<div class="tal-wrap' + (on ? ' is-open' : ' is-locked') + '">' +
      '<div class="tal-frame">' + talSvg(a, on) +
      (on ? '' : '<div class="tal-lock-ui"><span>🔒</span></div>') +
      '</div>' +
      '<p class="tal-name"><b>' + esc(a.ko) + '</b><em>' + esc(a.main) + '</em>' +
      '<span>' + esc(a.elKo) + ' 보강 ' + esc(a.el) + ' · ' + esc(a.ju) + ' · 용신 ' + esc(a.yongKo) + '</span></p>' +
      '<p class="tal-cap">' + esc(a.cap) + '</p>' +
      (on
        ? '<div class="tal-acts"><button type="button" class="cta cta-main cta-sm" data-talisman-save>부적 저장</button>' +
        '<button type="button" class="cta cta-sub cta-sm" data-talisman-share>자랑하기</button></div>' +
        '<p class="pw-note">내 사주로 그린 부적입니다 · 화면을 길게 눌러 저장해도 됩니다</p>'
        : '<button type="button" class="cta cta-main" data-talisman>내 사주 맞춤 ' + esc(a.ko) + ' 풀기 · ' + won(CONFIG.PRICING.talisman.price) + '</button>' +
        '<p class="pw-note">결제하면 봉인이 풀리고 저장·공유할 수 있습니다 · 지금은 결제 없이 바로 열립니다</p>') +
      '<canvas id="talisman-canvas" width="1080" height="1440" style="display:none"></canvas>' +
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
          '<span class="oc-go">' + won(CONFIG.PRICING.snack.price) + ' →</span></button>';
      }).join('') + '</div></div>';
  }

  function shareZone(c) {
    var k = C.util.keyTags(c);
    return '<div class="sec share-zone" id="share-zone">' +
      '<div class="sec-top"><h3>내 사주 한 장 요약</h3><span>이미지 · 링크</span></div>' +
      '<div class="kw-row">' + k.map(function (x, i) {
        return '<span class="kw"><i>' + (i + 1) + '</i>' + esc(x) + '</span>';
      }).join('') + '</div>' +
      '<div class="card-wrap"><img id="card-preview" alt="결과 카드 미리보기"></div>' +
      '<div class="share-btns">' +
      '<button type="button" class="cta cta-main" data-share-native>카톡·SNS로 보내기</button>' +
      '<button type="button" class="cta cta-sub" data-card>카드 이미지 저장</button>' +
      '<button type="button" class="cta cta-ghost" data-copy>공유 링크 복사</button>' +
      '<button type="button" class="cta cta-ghost" data-invite-copy data-invite-url="' + esc(inviteUrl(c)) + '">친구 초대 링크 복사</button>' +
      '</div>' +
      '<p class="fine">친구가 이 링크로 들어오면 \"' + esc(k[1]) + ' 유형이 보낸 사주\"를 보고, 자기 생년월일만 넣어 궁합 점수를 바로 볼 수 있습니다. 링크에는 이름·생년월일·태어난 시각이 들어가지 않고, 일간·유형·키워드 3개만 담깁니다. 카드 이미지에는 이름이 들어가니, 익명으로 보내려면 링크만 보내십시오.</p>' +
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
    c.open.intro = true;
    renderResult();
    scrollPaid();
  }
  /* 990원 스낵 — 가장 궁금한 한 장만 연다 */
  /* 1,990원 부적 — 시안에서는 결제 즉시 잠금 해제 (실서비스는 PG 결제 후 같은 플래그를 켠다) */
  function unlockTalisman() {
    var c = CTX; if (!c) return;
    if (talismanUnlocked(c)) return;
    var y = window.scrollY || 0;
    c.open.talisman = true;
    renderResult();
    window.scrollTo(0, y);
    toast(won(CONFIG.PRICING.talisman.price) + ' 부적을 열었습니다. 저장하거나 보내 보세요');
  }
  function unlockSnack() {
    var c = CTX; if (!c) return;
    if (isOpen(c, 'full') || isOpen(c, 'snack')) { scrollPaid(); return; }
    c.open.snack = true;
    renderResult();
    scrollPaid();
    toast(won(CONFIG.PRICING.snack.price) + '으로 ' + pad2(snackOf(c).no) + '장을 열었습니다. 본편을 이어서 살 때 ' + won(CONFIG.PRICING.snack.price) + '은 그대로 차감됩니다');
  }
  function unlockAll() {
    var c = CTX; if (!c) return;
    if (isOpen(c, 'full')) { scrollPaid(); return; }
    c.open.full = true;
    renderResult();
    scrollPaid();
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
    var url = c.prod.motif;
    var img = new Image();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = url;
  }

  function drawCard(canvas, data, img) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var IMG_H = 800;
    ctx.clearRect(0, 0, W, H);

    /* 배경 */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#141019'); g.addColorStop(0.5, '#0C0A0E'); g.addColorStop(1, '#0A080C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* 모티프 — 위 영역만 잘라서 그린다 */
    if (img) {
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, IMG_H); ctx.clip();
      var iw = img.width, ih = img.height;
      var scale = Math.max(W / iw, IMG_H / ih);
      var dw = iw * scale, dh = ih * scale;
      ctx.drawImage(img, (W - dw) / 2, (IMG_H - dh) / 2, dw, dh);
      var fade = ctx.createLinearGradient(0, IMG_H * 0.42, 0, IMG_H);
      fade.addColorStop(0, 'rgba(12,10,14,0)');
      fade.addColorStop(0.55, 'rgba(12,10,14,.55)');
      fade.addColorStop(1, 'rgba(12,10,14,1)');
      ctx.fillStyle = fade; ctx.fillRect(0, IMG_H * 0.42, W, IMG_H * 0.58);
      ctx.restore();
    }

    /* 금테 */
    ctx.strokeStyle = 'rgba(216,178,106,.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    /* 인주 도장 */
    ctx.fillStyle = '#A9352B';
    ctx.fillRect(96, 96, 104, 104);
    ctx.strokeStyle = 'rgba(251,238,220,.35)'; ctx.lineWidth = 2;
    ctx.strokeRect(105, 105, 86, 86);
    ctx.fillStyle = '#FBEEDC';
    ctx.font = '700 56px "Nanum Myeongjo", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('書', 148, 152);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    var y = 880;
    /* 이름 */
    ctx.fillStyle = '#F7F2E9';
    ctx.font = '700 72px "Nanum Myeongjo", serif';
    ctx.fillText(data.name || '나의 사주', 96, y);
    y += 56;

    /* 선생 · 상품 */
    ctx.fillStyle = '#C9A96C';
    ctx.font = '500 30px "Noto Sans KR", sans-serif';
    ctx.fillText(data.sub, 96, y);
    y += 66;

    /* 큰 판정 — 이 카드의 주인공 */
    ctx.fillStyle = '#FBF2DF';
    ctx.font = '700 58px "Nanum Myeongjo", serif';
    var hl = wrapLines(ctx, data.hook, W - 192);
    hl.slice(0, 3).forEach(function (l, i) { ctx.fillText(l, 96, y + i * 74); });
    y += hl.slice(0, 3).length * 74 + 26;

    /* 팩폭 한 줄 */
    ctx.fillStyle = '#E4CFA6';
    ctx.font = '400 38px "Gowun Batang", "Nanum Myeongjo", serif';
    var pl = wrapLines(ctx, data.punch, W - 200);
    pl.slice(0, 3).forEach(function (l, i) { ctx.fillText(l, 96, y + i * 56); });
    y += pl.slice(0, 3).length * 56 + 30;

    /* 키워드 3개 */
    if (data.kws && data.kws.length) {
      var kx = 96, ky = y + 4;
      ctx.font = '500 28px "Noto Sans KR", sans-serif';
      data.kws.forEach(function (txt) {
        var tw = ctx.measureText(txt).width + 40;
        if (kx + tw > W - 96) { kx = 96; ky += 54; }
        ctx.strokeStyle = 'rgba(216,178,106,.45)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(kx, ky - 34, tw, 46);
        ctx.fillStyle = '#EBD9B4';
        ctx.fillText(txt, kx + 20, ky);
        kx += tw + 12;
      });
      y = ky + 58;
    }

    ctx.strokeStyle = 'rgba(216,178,106,.32)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(96, y); ctx.lineTo(W - 96, y); ctx.stroke();
    y += 62;

    /* 재미 지수 */
    if (data.fun) {
      ctx.fillStyle = '#8C847E';
      ctx.font = '400 28px "Noto Sans KR", sans-serif';
      ctx.fillText(data.fun.label, 96, y);
      ctx.fillStyle = '#F3DCA4';
      ctx.font = '700 58px "Nanum Myeongjo", serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(data.fun.value), W - 96, y + 4);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7C7364';
      ctx.font = '400 26px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('/ 100', W - 96, y + 40);
      ctx.textAlign = 'left';
      /* 막대 */
      var bw = W - 192;
      ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(96, y + 22, bw, 8);
      ctx.fillStyle = '#D8B26A'; ctx.fillRect(96, y + 22, bw * Math.min(1, data.fun.value / 100), 8);
      ctx.fillStyle = '#9C9184';
      ctx.font = '400 26px "Noto Sans KR", sans-serif';
      ctx.fillText(data.fun.cap, 96, y + 70);
      y += 108;
    }

    /* 일주 워터마크 — 남는 자리를 채운다 */
    if (data.pillar) {
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#D8B26A';
      ctx.font = '700 140px "Nanum Myeongjo", serif';
      ctx.textAlign = 'right';
      ctx.fillText(data.pillar, W - 96, H - 470);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    /* 인용 — 아래쪽에 균형 맞춰 배치 */
    ctx.fillStyle = '#EBDCC0';
    ctx.font = '400 44px "Gowun Batang", "Nanum Myeongjo", serif';
    var qlines = wrapLines(ctx, data.quote, W - 192);
    var lh = 60;
    var qy = H - 330 - (qlines.length - 1) * lh;
    if (qy < y + 26) qy = y + 26;
    qlines.forEach(function (l, i) { ctx.fillText(l, 96, qy + i * lh); });

    /* 하단 */
    ctx.strokeStyle = 'rgba(216,178,106,.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(96, H - 210); ctx.lineTo(W - 96, H - 210); ctx.stroke();
    ctx.fillStyle = '#8C817A';
    ctx.font = '400 30px "Noto Sans KR", sans-serif';
    ctx.fillText(data.foot1, 96, H - 148);
    ctx.fillStyle = '#6A6366';
    ctx.fillText(data.foot2, 96, H - 104);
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
    return {
      name: c.name,
      pillar: c.sjWord,
      sub: c.tone.name + ' · ' + c.prod.name,
      hook: cl.title,
      punch: '“' + cl.punch + '”',
      kws: C.util.keyTags(c),
      fun: cl.fun,
      score: c.mask,
      quote: '“' + c.toneEnd + '”',
      foot1: '사주서당 · ' + c.tone.name,
      foot2: 'pokokuji.kr/saju'
    };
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

  function cardShare() {
    var c = CTX; if (!c) return;
    drawCardPreview(true);
    setTimeout(function () { shareNative(c); }, 60);
  }

  function copyShare(anchor) {
    var c = CTX; if (!c) return;
    copyText(shareUrl(c), '공유 링크를 복사했습니다', anchor);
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

  /* ---------- 친구 초대 링크 (?invite=) — 이름·생년월일 없이 유형만 ---------- */
  function invitePayload(c) {
    var tIdx = 0;
    C.TYPE8.forEach(function (x, i) { if (x === c.type8) tIdx = i; });
    return {
      v: 2, s: c.sj.dayStem, t: tIdx, p: c.menu,
      k: C.util.keyTags(c),
      c: (hash(String(c.seed || c.sjWord)) % 46656).toString(36)
    };
  }
  function inviteUrl(c) {
    return location.origin + location.pathname + '?invite=' + encodeShare(invitePayload(c));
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
    var url = inviteUrl(c);
    var k = C.util.keyTags(c);
    var text = '내 사주 키워드 3개 · ' + k.join(' · ');
    var fallback = function () { copyText(url, '공유 창을 쓸 수 없어 링크를 복사했습니다. 카톡에 붙여 넣으십시오'); };
    if (!navigator.share) { fallback(); return; }
    var canvas = $('#card-canvas');
    if (canvas && canvas.toBlob && navigator.canShare) {
      canvas.toBlob(function (blob) {
        try {
          var file = blob ? new File([blob], 'hongyeondang.png', { type: 'image/png' }) : null;
          if (file && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: '사주서당 · 내 사주 요약', text: text, url: url }).catch(fallback);
            return;
          }
        } catch (e) { }
        navigator.share({ title: '사주서당 · 내 사주 요약', text: text, url: url }).catch(fallback);
      }, 'image/png');
      return;
    }
    navigator.share({ title: '사주서당 · 내 사주 요약', text: text, url: url }).catch(fallback);
  }
  function shareInviteCopy(anchor) {
    if (!CTX) return;
    copyText(inviteUrl(CTX), '친구 초대 링크를 복사했습니다. 카톡에 붙여 넣으십시오', anchor);
  }

  /* ---------- 사주 맞춤 부적 이미지 (괴황지 + 주사) ---------- */
  function talBg(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, '#F6E7B8'); g.addColorStop(.45, '#EFDCA6'); g.addColorStop(1, '#E2C88A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 한지 섬유 결 — 결정적 난수로 결을 흩뿌린다 */
    var s = 20261217;
    function rnd() { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }
    ctx.strokeStyle = 'rgba(120,88,40,.10)'; ctx.lineWidth = 1;
    for (var i = 0; i < 220; i++) {
      var x = rnd() * W, y = rnd() * H, len = 6 + rnd() * 26;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rnd() - .5) * 4); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120,88,40,.07)';
    for (var j = 0; j < 260; j++) { ctx.fillRect(rnd() * W, rnd() * H, 2, 2); }
    /* 테두리 */
    ctx.strokeStyle = 'rgba(150,40,28,.55)'; ctx.lineWidth = 4;
    ctx.strokeRect(52, 52, W - 104, H - 104);
    ctx.strokeStyle = 'rgba(150,40,28,.30)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(74, 74, W - 148, H - 148);
  }
  function drawTalisman(canvas, c) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var a = talOf(c);
    var RED = '#B91C1C', DEEP = '#8E1F16';
    ctx.clearRect(0, 0, W, H);
    talBg(ctx, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

    /* 勅令 */
    ctx.fillStyle = RED;
    ctx.font = '700 84px "Nanum Myeongjo", serif';
    ctx.fillText('勅 令', W / 2, 150);
    ctx.strokeStyle = 'rgba(185,28,28,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2 - 190, 178); ctx.lineTo(W / 2 + 190, 178); ctx.stroke();

    /* 칠성 */
    var stars = [[0, 0], [70, 26], [140, 44], [214, 30], [268, 74], [330, 96], [392, 66]];
    stars.forEach(function (p, i) {
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(W / 2 - 196 + p[0], 226 + p[1], i === 3 ? 12 : 9, 0, Math.PI * 2); ctx.fill();
      if (i < stars.length - 1) {
        ctx.strokeStyle = 'rgba(185,28,28,.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(W / 2 - 196 + p[0], 226 + p[1]); ctx.lineTo(W / 2 - 196 + stars[i + 1][0], 226 + stars[i + 1][1]); ctx.stroke();
      }
    });

    /* 중심 한자 */
    ctx.fillStyle = RED;
    ctx.font = '700 150px "Nanum Myeongjo", "Noto Serif CJK KR", serif';
    for (var i = 0; i < a.main.length; i++) {
      ctx.save();
      ctx.translate(W / 2, 400 + i * 156);
      ctx.rotate((i % 2 ? 1.2 : -1.4) * Math.PI / 180);
      ctx.fillText(a.main.charAt(i), 0, 0);
      ctx.restore();
    }

    /* 측면 — 일주 / 부족 오행 */
    ctx.font = '700 46px "Nanum Myeongjo", serif';
    ctx.fillStyle = DEEP;
    var ju = a.ju.replace(/\s/g, '');
    for (var m = 0; m < ju.length; m++) ctx.fillText(ju.charAt(m), 140, 420 + m * 56);
    ctx.fillStyle = RED;
    var el = a.el.replace(/\s/g, '');
    for (var n = 0; n < el.length; n++) ctx.fillText(el.charAt(n), W - 140, 420 + n * 56);

    /* 문양 — 종목별 */
    ctx.strokeStyle = RED; ctx.lineWidth = 7; ctx.fillStyle = RED;
    var mx = 220, my = 760, R2 = 62;
    if (a.motif === 'coin' || a.motif === 'chilseong') {
      [mx, W - mx].forEach(function (cx) {
        ctx.beginPath(); ctx.arc(cx, my, R2, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeRect(cx - 22, my - 22, 44, 44);
      });
    } else if (a.motif === 'yinyang') {
      [mx, W - mx].forEach(function (cx) {
        ctx.beginPath(); ctx.arc(cx, my, R2, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, my - R2 / 2, R2 / 2, -Math.PI / 2, Math.PI / 2, false);
        ctx.arc(cx, my + R2 / 2, R2 / 2, -Math.PI / 2, Math.PI / 2, true);
        ctx.stroke();
      });
    } else {
      [mx, W - mx].forEach(function (cx) {
        ctx.beginPath();
        ctx.moveTo(cx - 50, my); ctx.bezierCurveTo(cx - 50, my - 60, cx + 50, my - 60, cx + 50, my);
        ctx.bezierCurveTo(cx + 50, my + 60, cx - 50, my + 60, cx - 50, my);
        ctx.stroke();
      });
    }

    /* 와문 */
    ctx.strokeStyle = 'rgba(185,28,28,.85)'; ctx.lineWidth = 6;
    ctx.beginPath();
    var cx2 = W / 2 - 150, cy2 = H - 400;
    ctx.moveTo(cx2, cy2 + 60);
    for (var k = 0; k < 5; k++) {
      ctx.lineTo(cx2 + k * 60 + 24, cy2 + 60);
      ctx.lineTo(cx2 + k * 60 + 24, cy2 + 12);
      ctx.lineTo(cx2 + k * 60 + 54, cy2 + 12);
      ctx.lineTo(cx2 + k * 60 + 54, cy2 + 60);
    }
    ctx.lineTo(cx2 + 324, cy2 + 60);
    ctx.stroke();

    /* 낙관 */
    ctx.fillStyle = 'rgba(185,28,28,.95)';
    ctx.fillRect(W - 250, H - 330, 150, 96);
    ctx.fillStyle = '#FBEEDC';
    ctx.font = '700 38px "Nanum Myeongjo", serif';
    ctx.fillText('四柱書堂', W - 175, H - 268);

    /* 아래 — 부적 이름과 날짜 */
    ctx.strokeStyle = 'rgba(150,40,28,.30)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(120, H - 150); ctx.lineTo(W - 120, H - 150); ctx.stroke();
    ctx.fillStyle = '#6B4A22';
    ctx.font = '500 34px "Noto Sans KR", sans-serif';
    ctx.fillText(a.ko + ' · ' + a.main + ' · ' + a.name + ' 님 · ' + a.date, W / 2, H - 96);
  }
  function saveTalisman() {
    var c = CTX; if (!c) return;
    var canvas = $('#talisman-canvas');
    if (!canvas) { toast('부적을 만들지 못했습니다'); return; }
    try { drawTalisman(canvas, c); } catch (e) { }
    downloadCanvas('#talisman-canvas', '사주서당_맞춤부적.png');
  }
  function shareTalisman() {
    var c = CTX; if (!c) return;
    var canvas = $('#talisman-canvas');
    var a = talOf(c);
    var url = inviteUrl(c);
    var fallback = function () { saveTalisman(); toast('공유 창을 쓸 수 없어 이미지로 저장했습니다'); };
    if (!navigator.share || !canvas || !canvas.toBlob) { fallback(); return; }
    try { drawTalisman(canvas, c); } catch (e) { }
    canvas.toBlob(function (blob) {
      try {
        var file = blob ? new File([blob], 'sajuseodang-talisman.png', { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: '사주서당 · 내 맞춤 부적', text: a.label + ' · ' + a.main, url: url }).catch(fallback);
          return;
        }
      } catch (e) { }
      navigator.share({ title: '사주서당 · 내 맞춤 부적', text: a.label + ' · ' + a.main, url: url }).catch(fallback);
    }, 'image/png');
  }

  /* ---------- 친구 초대 화면 (?invite=) ---------- */
  var INV_REL = {
    same: { line: '같은 기운끼리 만났습니다. 편한데, 둘 다 물러서지 않습니다.' },
    igive: { line: '한쪽이 대주는 사이입니다. 대주는 쪽이 먼저 지칩니다.' },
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
  function renderInvite() {
    var raw = inviteParam();
    var p = decodeShare(raw);
    var host = $('#view-invite');
    if (!host) return;
    if (!p || !C.ILGAN[p.s] || p.v !== 2) {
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
      '<div class="inv-form"><p class="inv-label">내 생년월일 여섯 자리만 넣으면 두 사람 기운이 몇 점인지 바로 나옵니다.</p>' +
      '<input type="tel" inputmode="numeric" id="inv-birth" class="text-in num" maxlength="6" placeholder="예: 960503" autocomplete="off" />' +
      '<button type="button" class="cta cta-main" data-invite-go>나랑 궁합 몇 점인지 보기</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-start="destiny">내 사주 넣고 키워드 3개 뽑기</button>' +
      '<p class="fine">생년월일은 이 화면에서 계산에만 쓰고 저장하지 않습니다. 친구에게도 전송되지 않습니다.</p></div>' +
      '<div id="inv-out"></div>' +
      '<p class="fine">이 링크에는 친구의 이름도 생년월일도 없습니다. 유형·일간·키워드 3개만 담깁니다.</p>' +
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
     13. 오늘의 한 줄
     --------------------------------------------------------- */
  function dailyIndex() {
    var t = today();
    return Math.abs(hash('daily|' + t.y + '-' + t.m + '-' + t.d)) % 12;
  }
  function renderDaily() {
    var D = C.DAILY;
    var d = today();
    var idx = dailyIndex();
    var line = D.lines[idx % D.lines.length];
    var html = '';
    html += '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">오늘의 한 줄</span></header>';
    html += '<div class="daily">' +
      '<p class="daily-date">' + d.y + '년 ' + d.m + '월 ' + d.d + '일 ' + dowKo(d.dow) + '요일</p>' +
      '<div class="char-line"><span class="cl-mark">紅</span>' +
      '<div class="cl-body"><b>사주서당</b><p>' + esc(D.greet) + '</p></div></div>' +
      '<blockquote class="daily-quote">' + esc(line) + '</blockquote>' +
      '<p class="daily-sub">' + esc(D.sub) + '</p>' +
      '<div class="card-wrap"><img id="daily-preview" alt="오늘의 한 줄 카드 미리보기"></div>' +
      '<canvas id="daily-canvas" width="1080" height="1920" style="display:none"></canvas>' +
      '<button type="button" class="cta cta-sub" data-daily-card>오늘의 한 줄 카드 저장</button>' +
      '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button>' +
      '<p class="fine">' + esc(D.fine) + '</p>' +
      '</div>';
    $('#view-daily').innerHTML = html;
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
          name: d.m + '월 ' + d.d + '일',
          sub: '오늘의 한 줄 · 사주서당',
          score: null,
          quote: '“' + line + '”',
          foot1: '사주서당 · 인연을 읽는 밤',
          foot2: 'pokokuji.kr/saju'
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
    var html = '<header class="subbar"><button type="button" class="icon-btn" data-back="home" aria-label="뒤로">←</button>' +
      '<span class="subbar-title">내 사주</span><span class="tag-free">이 기기에만</span></header>';
    html += '<div class="mine">';
    if (!list.length) {
      html += '<div class="empty"><p>아직 저장된 사주가 없습니다.</p><span>결과지를 보면 이 기기에 자동으로 남습니다. 이름·일간·요약만 저장하고, 생년월일은 저장하지 않습니다.</span>' +
        '<button type="button" class="cta cta-main" data-start="wealth">내 사주로 다음 궁금증 열기</button></div>';
    } else {
      html += '<p class="mine-note">최근 6개 · 이 기기에만 저장됩니다.</p>';
      list.forEach(function (it) {
        var pd = C.PRODUCTS[it.menu] || C.PRODUCTS.reunion;
        var tone = C.TONE[it.tone] || C.expertFor(it.menu);
        html += '<div class="mine-card"><div class="mc-top"><b>' + esc(it.name) + '</b><span>' + esc(pd.name) + '</span></div>' +
          '<p class="mc-meta">' + esc(C.ILGAN[it.stem] ? C.ILGAN[it.stem].ko + ' · ' + C.ILGAN[it.stem].img : '') + ' · 가면 ' + it.mask + '</p>' +
          '<p class="mc-tone">' + esc(tone.name) + ' · ' + esc(tone.title) + '</p>' +
          '<div class="mc-btns"><a class="mc-btn" href="#share=' + it.payload + '">공유 결과 열기</a>' +
          '<button type="button" class="mc-btn is-del" data-del="' + it.id + '">삭제</button></div></div>';
      });
    }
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
  function resetInputs() {
    STATE.name = ''; STATE.gender = 'f'; STATE.genderSet = false;
    STATE.y = STATE.m = STATE.d = null; STATE.birthRaw = '';
    STATE.cal = 'solar'; STATE.leap = false;
    STATE.hour = null; STATE.hourSet = false;
    STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: false, hour: null, hourSet: false };
    STATE.question = ''; STATE.questionSet = false;
    STATE.situ = {}; STATE.situSet = false;
  }
  function startFunnel(key) {
    if (key) { STATE.menu = key; STATE.lpKey = key; }
    resetInputs();
    STATE.step = 1;
    renderChat();
    navigate('chat');
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-start],[data-lp],[data-tab],[data-tab-go],[data-back],[data-chat-back],[data-edit],[data-gender],[data-next],[data-skip],[data-cast],[data-intro],[data-unlock],[data-unlock-jump],[data-rc-jump],[data-rc-free],[data-card],[data-copy],[data-daily-card],[data-del],' +
        '[data-snack],[data-amulet],[data-amulet-card],[data-amulet-share],[data-share-native],[data-invite-copy],[data-invite-go],' +
        '[data-talisman],[data-talisman-save],[data-talisman-share],[data-card-share]');
      if (!t) return;

      if (t.hasAttribute('data-start')) { startFunnel(t.getAttribute('data-start')); return; }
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
        /* 상대를 건너뛰었거나 생년월일이 없으면 상대 생시 단계는 건너뛰고 그 앞으로 돌아간다 */
        while (prev > 0 && asks[prev].id === 'phour' && (!STATE.partner.set || STATE.partner.skipped)) prev--;
        if (prev < 0) { navigate('home'); return; }
        clearAnswer(asks[prev].id);
        renderChat();
        return;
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
        return;
      }
      if (t.hasAttribute('data-skip')) {
        var s = t.getAttribute('data-skip');
        if (s === 'partner') { STATE.partner = { raw: '', y: null, m: null, d: null, set: false, skipped: true, hour: null, hourSet: false }; renderChat(); }
        if (s === 'question') { STATE.question = ''; STATE.questionSet = true; renderChat(); }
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
      if (t.hasAttribute('data-talisman-share')) { shareTalisman(); return; }
      if (t.hasAttribute('data-card-share')) { cardShare(); return; }
      if (t.hasAttribute('data-snack')) { unlockSnack(); return; }
      if (t.hasAttribute('data-amulet')) {
        t.classList.toggle('is-flipped');
        if (t.classList.contains('is-flipped') && CTX) {
          var ac = $('#amulet-canvas');
          if (ac) { try { drawTalisman(ac, CTX); } catch (e) { } }
        }
        return;
      }
      if (t.hasAttribute('data-amulet-card')) { saveTalisman(); return; }
      if (t.hasAttribute('data-amulet-share')) { shareTalisman(); return; }
      if (t.hasAttribute('data-share-native')) { shareNative(CTX); return; }
      if (t.hasAttribute('data-invite-copy')) { shareInviteCopy(t); return; }
      if (t.hasAttribute('data-invite-go')) { inviteGo(); return; }
      if (t.hasAttribute('data-del')) {
        var id = +t.getAttribute('data-del');
        writeStore(readStore().filter(function (x) { return x.id !== id; }));
        renderMine();
        return;
      }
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
    else { if (r.k) STATE.lpKey = r.k; renderView(r.v); }
    try { history.replaceState({ v: r.v, k: r.k }, '', location.href); } catch (e) { }
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
