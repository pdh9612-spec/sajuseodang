/* ============================================================
   사주서당(四柱書堂) — v44 통합 개선 레이어 (v42 콘텐츠 위)
   · P0: 질문 없음 처리(‘묻지 않았지만 먼저 짚어줄게’)·상황(솔로/짝사랑)별 전제·종목별 분리 풀
     (type44·flaw44·TAGS·KW44)·장면 used-set dedupe·직답 다양화·달력 문구 일치·궁합 점수 통일·
     비문/따옴표 수정·신년 2027년 통일
   · P1: 본문 은어·명리 용어 제거(부적 이유 생활 언어)·지수 근거 한 줄(앱에서 표시)
   · v44 전용: love.solo(솔로 연애운 팩) · NOQ_TITLE/NOQ_LEAD · WHEN_LINE · MARRY_LINE
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent, PR = global.HYPro, E = global.HYEngine, U = C.util;
  var D = global.HYV44_DATA;
  if (!C || !D) return;

  var MN = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  var B = { wealth: D.wealth, love: D.love, relation: D.relation, match: D.match, newyear: D.newyear };
  var CARD = D.CARD, CAL = D.CAL, SIP40 = D.SIP40;
  var EL = { mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' };
  var ORDER = ['mok', 'hwa', 'to', 'geum', 'su'];
  var DIR_LABEL = { go: '된다', wait: '기다려라', turn: '방향을 바꿔라' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function pick(arr, s) { if (!arr || !arr.length) return ''; return arr[Math.abs((s >>> 0)) % arr.length]; }
  function pickN(arr, s, n) {
    var out = [], L = arr.length, st = Math.abs((s >>> 0)) % Math.max(1, L);
    for (var i = 0; i < L && out.length < n; i++) { var v = arr[(st + i) % L]; if (out.indexOf(v) < 0) out.push(v); }
    return out;
  }
  function callOf(c) { return c && c.gender === 'm' ? '도련님' : '아가씨'; }
  function vc(s, call) { return String(s == null ? '' : s).replace(/\{call\}/g, call || '아가씨'); }
  function nrm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  /* ============================================================
     v44 — 상황·질문 도우미
     · 질문이 비면 없는 질문에 답하지 않는다(직답 장 제목·본문이 ‘묻지 않았지만’으로 시작).
     · 연애운 솔로(stage 0)에게는 상대·답장·다툼 전제를 쓰지 않는다(love.solo 팩).
     ============================================================ */
  function hasQ(c) { return !!(c && c.question && String(c.question).trim()); }
  function loveStage(c) { return (c && c.menu === 'love' && c.situ && typeof c.situ.stage === 'number') ? c.situ.stage : -1; }
  function isSolo(c) { return loveStage(c) === 0; }
  function isCrush(c) { return loveStage(c) === 1; }
  var NOQ_TITLE = { wealth: '묻지 않았지만 먼저 짚어 주겠네', love: '묻지 않았지만 먼저 짚어 줄게요', relation: '묻지 않았지만 먼저 짚어 드릴게요', match: '묻지 않았지만 먼저 짚어줄게', newyear: '묻지 않았지만 먼저 짚어 줄게요' };
  var NOQ_LEAD = { wealth: '묻지 않았으니 내가 먼저 짚겠네', love: '직접 묻지 않으셨으니 제가 먼저 짚어 드릴게요', relation: '묻지 않으셨으니 제가 먼저 짚어 드릴게요', match: '안 물었으니 내가 먼저 짚어 줄게', newyear: '묻지 않으셨으니 먼저 짚어 드릴게요' };
  var NOQ_SEAL = { wealth: '묻지 않았지만 먼저 짚은 한 가지일세', love: '묻지 않았지만 먼저 짚은 한 가지예요', relation: '묻지 않았지만 먼저 짚은 한 가지예요', match: '묻지 않았지만 먼저 짚은 한 가지야', newyear: '묻지 않았지만 먼저 짚은 한 가지예요' };
  var ADV_END = { wealth: '일세.', love: '이에요.', relation: '이에요.', match: '이야.', newyear: '이에요.' };
  var PROB_END = { wealth: '일세', love: '예요', relation: '예요', match: '야', newyear: '예요' };
  var WHEN_LINE = {
    wealth: function (m, s) { return '시기로 보면 제일 나은 때는 ' + m + '월(' + s + '점)일세. 그 달에 먼저 움직이게.'; },
    love: function (m, s) { return '시기로 보면 마음이 트이는 때는 ' + m + '월(' + s + '점)이에요. 그 달에 한 번 먼저 말해 보세요.'; },
    relation: function (m, s) { return '시기로 보면 사람이 트이는 때는 ' + m + '월(' + s + '점)이에요. 그 달에 먼저 안부를 건네 보세요.'; },
    match: function (m, s) { return '시기로 보면 둘이 풀리는 때는 ' + m + '월(' + s + '점)이야. 그 달에 먼저 말 걸어 봐.'; },
    newyear: function (m, s) { return '시기로 보면 가장 좋은 때는 ' + m + '월(' + s + '점)이에요. 그 달에 미뤄 둔 결정을 꺼내 보세요.'; }
  };
  var MARRY_LINE = { love: {
    go: '답은 “된다”예요. 결혼은 마음보다 생활의 차례에서 갈려요. 돈·집안일·양가 이야기를 하나씩 적어 보세요.',
    wait: '답은 “기다려라”예요. 결혼을 서두르기 전에 생활 습관부터 맞춰 보세요. 밥값·집안일·주말 계획이 먼저예요.',
    turn: '답은 “방향을 바꿔라”예요. 맞춰 주는 쪽만 하지 말고, 결혼 전에 꼭 정해야 할 것부터 나눠 적어 보세요.'
  } };
  var MARRY_REASON = { love: {
    go: '지금은 결혼 이야기를 꺼내도 되는 쪽이에요. 다만 조건보다 생활부터 맞춰 보세요.',
    wait: '지금은 결론보다 생활을 맞춰 보는 때예요. 주말 계획과 돈 쓰는 법부터 맞춰 보세요.',
    turn: '같은 방식으로 맞추기만 하면 지쳐요. 결혼 전에 정해야 할 것부터 바꿔 보세요.'
  } };
  function noqAsk(c) {
    var m = c.menu;
    if (m === 'wealth') return '올해 돈이 어디서 새는지';
    if (m === 'love') return isSolo(c) ? '인연은 언제 오는지' : isCrush(c) ? '그 사람 속마음은 어떤지' : (c.hasPartner ? '이 사람과 끝까지 갈 수 있는지' : '인연은 어느 때 오는지');
    if (m === 'relation') return '요즘 신경 쓰이는 사람과 어떻게 지내야 하는지';
    if (m === 'match') return '우리 사이가 어디서 부딪히는지';
    return '2027년에 뭐가 제일 크게 오는지';
  }
  function noqKindText(c) {
    var m = c.menu;
    if (m === 'wealth') return '돈이 어디서 새';
    if (m === 'love') return isSolo(c) ? '인연은 언제 와요?' : isCrush(c) ? '그 사람 속마음은요?' : '끝까지 갈 수 있을까?';
    if (m === 'relation') return '요즘 신경 쓰이는 사람';
    if (m === 'match') return '우리 궁합이 어때';
    return '2027년에 뭐가 제일 크게 오나';
  }
  function unq(s) { return String(s == null ? '' : s).replace(/^\s*[“”"'‘’]+|[“”"'‘’]+\s*$/g, ''); }

  function mkR() {
    var seen = {}, list = [];
    return {
      add: function (s) { if (s) { var k = nrm(s); seen[k] = 1; list.push(s); } return s; },
      has: function (s) { return !!seen[nrm(s)]; },
      list: list
    };
  }

  /* ---------------- 60일주 카드 ---------------- */
  function cardOf(c) { return CARD[PR.sexIdx(c.sj.dayStem, c.sj.dayBranch)]; }
  function cardOfSj(sj) { return CARD[PR.sexIdx(sj.dayStem, sj.dayBranch)]; }

  /* ---------------- 신호 ---------------- */
  var SAL_META = {
    도화살: { w: 92, plain: '처음 본 사람도 얼굴을 기억하는 기운' },
    역마살: { w: 88, plain: '짐 싸서 나가야 일이 풀리는 기운' },
    화개살: { w: 86, plain: '혼자 파고들 때 실력이 느는 기운' },
    장성살: { w: 78, plain: '모이면 결국 총대를 메는 기운' },
    양인살: { w: 86, plain: '아니다 싶으면 그 자리에서 끊는 기운' },
    홍염살: { w: 84, plain: '가만히 있어도 눈에 띄는 기운' },
    공망: { w: 74, plain: '다 채워도 한 칸이 비어 허전한 기운' },
    귀문관살: { w: 82, plain: '상대 말 한마디를 밤새 곱씹는 기운' },
    천라지망: { w: 72, plain: '나가려 할수록 일이 겹쳐 발이 묶이는 기운' },
    괴강살: { w: 84, plain: '한번 정하면 누가 말려도 안 꺾이는 기운' },
    백호살: { w: 82, plain: '급하면 말이 먼저 튀어나가는 기운' }
  };
  var SAL_MENU = {
    wealth: ['역마살', '양인살', '백호살', '화개살', '공망', '도화살', '장성살', '홍염살', '괴강살', '천라지망', '귀문관살'],
    love: ['도화살', '홍염살', '화개살', '귀문관살', '역마살', '공망', '양인살', '천라지망', '장성살', '백호살', '괴강살'],
    relation: ['화개살', '귀문관살', '도화살', '역마살', '장성살', '양인살', '천라지망', '공망', '홍염살', '괴강살', '백호살'],
    match: ['도화살', '홍염살', '귀문관살', '화개살', '역마살', '양인살', '천라지망', '공망', '장성살', '백호살', '괴강살'],
    newyear: ['역마살', '장성살', '양인살', '화개살', '도화살', '귀문관살', '공망', '홍염살', '천라지망', '백호살', '괴강살']
  };
  var REL_META = {
    천간합: { w: 82, plain: '한 번 붙으면 오래 가는 사이' }, 육합: { w: 88, plain: '붙으면 떨어지기 어려운 사이' },
    삼합: { w: 94, plain: '여럿이 모이면 한쪽으로 쏠리는 흐름' }, 방합: { w: 90, plain: '비슷한 사람끼리 뭉치는 흐름' },
    천간충: { w: 84, plain: '말이 정면으로 부딪히는 사이' }, 육충: { w: 92, plain: '가까울수록 같은 말로 부딪히는 사이' },
    원진: { w: 80, plain: '가까우면서도 서로 서운한 사이' }, 형: { w: 82, plain: '서로 재촉하다 부딪히는 사이' },
    파: { w: 72, plain: '쌓아 둔 게 틈에서 깨지는 흐름' }, 해: { w: 68, plain: '말없이 마음이 상하는 사이' }, 자형: { w: 78, plain: '스스로를 몰아붙이는 습관' }
  };
  var SP_PLAIN = { bi: '나를 세우는 힘', sik: '표현하고 만드는 힘', jae: '돈을 다루는 힘', gwan: '규율과 책임의 힘', inp: '받아들이고 채우는 힘' };

  function salList(c) { return ((c.pro && c.pro.sinsal && c.pro.sinsal.sal) || []).filter(function (s) { return SAL_META[s.name]; }); }
  function guinList(c) { return (c.pro && c.pro.sinsal && c.pro.sinsal.guin) || []; }
  function relList(c) {
    var inn = (c.pro && c.pro.inner) || {}, out = [];
    (inn.hap || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'hap' }); });
    (inn.chung || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'chung' }); });
    (inn.other || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'other' }); });
    return out;
  }
  function pickSal(c, menu) {
    var sals = salList(c); if (!sals.length) return null;
    var order = SAL_MENU[menu] || SAL_MENU.wealth, best = null, bs = -1;
    sals.forEach(function (s) {
      var mi = order.indexOf(s.name); if (mi < 0) mi = 20;
      var pos = 0, ats = s.at || [];
      if (ats.some(function (a) { return a.indexOf('일지') >= 0 || a.indexOf('일주') >= 0; })) pos += 12;
      if (ats.some(function (a) { return a.indexOf('월지') >= 0; })) pos += 8;
      if (ats.some(function (a) { return a.indexOf('시지') >= 0; })) pos += 3;
      var sc = (SAL_META[s.name] ? SAL_META[s.name].w : 50) + pos - mi * 6;
      if (sc > bs) { bs = sc; best = s; }
    });
    return best;
  }
  function pickRel(c, menu) {
    var rels = relList(c); if (!rels.length) return null;
    var best = null, bs = -1;
    rels.forEach(function (r) {
      var sc = (REL_META[r.kind] || { w: 40 }).w;
      if (String(r.at || '').indexOf('일지') >= 0) sc += 14;
      if (String(r.at || '').indexOf('월지') >= 0) sc += 10;
      if (menu === 'match' || menu === 'love') { if (r.pol === 'chung' || r.kind === '원진' || r.kind === '형') sc += 8; else if (r.pol === 'hap') sc += 4; }
      if (menu === 'wealth' && r.pol === 'chung') sc += 6;
      if (sc > bs) { bs = sc; best = r; }
    });
    return best;
  }
  function currentDwIdx(c) {
    var age = Math.max(1, c.age || 1), list = c.dw.list, idx = 0;
    for (var i = 0; i < list.length; i++) if (age >= list[i].ageFrom && age < list[i].ageTo) idx = i;
    return idx;
  }
  function pastYears(c) {
    var idx = currentDwIdx(c), prev = c.dw.list[Math.max(0, idx - 1)], cur = c.dw.list[idx];
    var fromAge = idx > 0 ? prev.ageFrom : cur.ageFrom;
    var toAge = idx > 0 ? prev.ageTo - 1 : Math.max(1, cur.ageFrom - 1);
    if (toAge < 12) { toAge = Math.max(14, cur.ageFrom - 1); fromAge = Math.max(3, toAge - 6); }
    return { from: c.sj.solar.y + fromAge, to: c.sj.solar.y + toAge };
  }
  function topSp(c) {
    var sp = c.pro.sipseong, keys = ['jae', 'gwan', 'sik', 'inp', 'bi'], best = 'bi', bv = -1;
    keys.forEach(function (k) { var v = sp[k] || 0; if (v > bv) { bv = v; best = k; } });
    return best;
  }

  /* ---------------- 질문 방향 (월 이름 없이) ---------------- */
  function questionKind(c) {
    var q = String((c.question && String(c.question).trim()) || noqKindText(c) || (c.prod && c.prod.defaultQ) || '');
    if (/결혼|혼인|시댁|시아|처가|육아|출산|신혼|혼수|상견례/.test(q)) return 'marry';
    if (/속마음|본심|마음|좋아하|감정/.test(q)) return 'mind';
    if (/새 ?사람|다른 사람|소개|어떤 사람|누구/.test(q)) return 'new';
    if (/돈|재물|수입|매출|월급|통장|사업|투자|부업|빚|대출/.test(q)) return 'money';
    if (/일|직장|이직|취업|회사|커리어|진로/.test(q)) return 'work';
    if (/연애|사랑|썸|짝사랑|고백/.test(q)) return 'love';
    if (/인간관계|친구|동료|구설|인덕|뒤말|가족|사람/.test(q)) return 'relation';
    if (/건강|몸|아픔|병원/.test(q)) return 'health';
    if (/시험|공부|학업|자격증/.test(q)) return 'study';
    if (/언제|몇\s?월|몇\s?년|시기|달쯤|때쯤/.test(q)) return 'when';
    if (/연락|문자|카톡|전화|답장|만나/.test(q)) return 'contact';
    if (/먼저|내가|다가/.test(q)) return 'first';
    return 'default';
  }

  function dir40(c, menu) {
    var qk = questionKind(c), bestM = c.win.g1p, badM = c.win.badP, sp = c.pro.sipseong;
    var qtxtRaw = String((c.question && String(c.question).trim()) || noqKindText(c) || '');
    var rels = relList(c);
    var chung = rels.filter(function (r) { return r.pol === 'chung' || r.kind === '원진' || r.kind === '형' || r.kind === '파'; }).length;
    var hap = rels.filter(function (r) { return r.pol === 'hap'; }).length;
    var gap = bestM.score - badM.score;
    /* v44 — 원진·해 하나에 판정이 통째로 기울지 않게 가중치를 고르고, 종목·질문 종류별로 갈라 놓는다 */
    var sc = gap * 1.0 + Math.min(hap, 3) * 4 - Math.min(chung, 4) * 2.5 + (c.pro.singang.score - 50) * 0.15;
    if (qk === 'money') sc += sp.jae * 2 - sp.bi * 1.5;
    else if (qk === 'work') sc += sp.gwan * 4 + sp.inp * 2 - sp.sik * 1;
    else if (qk === 'love' || qk === 'mind' || qk === 'contact') sc += sp.sik * 2 + sp.inp * 2 - Math.min(chung, 3) * 1.5;
    else if (qk === 'study') sc += sp.inp * 4 - sp.jae * 1;
    else if (qk === 'health') sc -= 2;
    else if (qk === 'relation') sc += -3 + sp.inp - sp.sik;
    else if (qk === 'marry') sc += -1 + sp.inp * 2 + sp.gwan - sp.sik;
    else if (qk === 'default') {
      if (menu === 'match') sc += sp.gwan * 2 + sp.jae;
      else if (menu === 'newyear') sc += sp.inp + sp.gwan;
      else if (menu === 'love') sc += sp.sik * 2 + sp.inp;
      else if (menu === 'relation') sc -= 3;
      else if (menu === 'wealth') sc -= 1;
    }
    var isWhen = qk === 'when' || /언제|몇\s?월|몇\s?년|시기|달쯤|때쯤/.test(qtxtRaw);
    var code;
    /* v50 — 궁합 판정은 화면의 궁합 점수(c.pct) 하나로, 임계값 60 (09장 제목·부적 추천과 동일):
       60 이상 '된다'(조건부), 그 아래 '방향을 바꿔라'(09장 '반반이야 — 바꿔야 갈 수 있어'와 같은 결) */
    if (menu === 'match' && c.hasPartner && typeof c.pct === 'number') {
      code = c.pct >= 60 ? 'go' : 'turn';
    } else if (qk === 'when') code = (gap >= 8 && bestM.score >= 54) ? 'go' : (gap <= 0 || bestM.score < 44) ? 'turn' : 'wait';
    else code = sc >= 3 ? 'go' : sc <= -2 ? 'turn' : 'wait';
    var b = B[menu];
    var line = b.qa[code], reason = b.dir[code], suffix = '';
    if (menu === 'love') {
      var solo = isSolo(c);
      if (solo && b.solo) { line = b.solo.qa[code]; reason = b.solo.dir[code]; }
      if (qk === 'marry') { line = MARRY_LINE.love[code]; reason = MARRY_REASON.love[code]; }
    }
    if (isWhen && qk !== 'marry') {
      var list = menu === 'newyear' ? ((c.s27 && c.s27.months) || []) : ((c.win && c.win.list) || []);
      var bm = bestMonth(list);
      if (bm) suffix = WHEN_LINE[menu](bm.m, bm.score);
    }
    var has = hasQ(c);
    var q = has ? String(c.question).trim() : noqAsk(c);
    return { code: code, label: DIR_LABEL[code], q: q, reason: reason, line: line, suffix: suffix, kind: qk, hasQ: has };
  }

  /* ---------------- HTML 블록 (v29/v31 클래스 재사용) ---------------- */
  function P() { var out = []; for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push('<p>' + arguments[i] + '</p>'); return out.join(''); }
  function scenes(title, items) {
    return '<div class="v29-scenes">' + items.map(function (it) {
      return '<div class="v29-scene">' + (it.q ? '<i class="scn-q">' + it.q + '</i>' : '') + '<p class="scn-a">' + it.a + '</p></div>';
    }).join('') + '</div>';
  }
  function grid(items) {
    return '<div class="compat">' + items.map(function (it) {
      return '<div><i>' + it[0] + '</i><b>' + it[1] + (it[2] ? '<em>' + it[2] + '</em>' : '') + '</b></div>';
    }).join('') + '</div>';
  }
  function tl2(items) {
    return '<ul class="tl">' + items.map(function (it) {
      return '<li' + (it.key ? ' class="is-key"' : '') + '><i class="tl-when">' + it.when + '</i><span class="tl-what">' + it.what + '</span></li>';
    }).join('') + '</ul>';
  }
  function shareBox(text) { text = unq(text); return text ? '<div class="v29-share"><span>친구한테 보여줄 한 줄</span><p>“' + text + '”</p></div>' : ''; }
  function pull(text) { text = unq(text); return text ? '<div class="pull">“' + text + '”</div>' : ''; }
  function hitHead(kicker, text) { var k = kicker === '맞힘 판정' ? '먼저, 이 장면' : kicker; return '<div class="v31-hit"><span class="v31-hit-k">' + k + '</span><p>' + text + '</p></div>'; }
  function costLine(text) { return text ? '<p class="v31-cost"><b>그 대가는</b> ' + text + '</p>' : ''; }
  function listBlock(items) { return U.doList(items); }
  function typeCards(prefix, items) {
    return '<div class="v29-types">' + items.map(function (x, i) {
      return '<div class="v29-tcard"><span class="tc-no">' + prefix + ' ' + ['하나', '둘', '셋'][i] + '</span><b>' + x.n + '</b>' +
        '<em>' + x.e1 + '</em><p>' + x.a + '</p><em>' + x.e2 + '</em><p>' + x.f + '</p></div>';
    }).join('') + '</div>';
  }
  var TEACHER_FIG = { wealth: ['assets/sangun-char.webp?v=28', '산군 선생'], love: ['assets/dohwa-char.webp?v=262', '도화 낭자'], relation: ['assets/wolgaksi-char.webp?v=28', '월하 각시'], match: ['assets/dongja-char.webp?v=28', '애기 동자'], newyear: ['assets/cheongun-char.webp?v=28', '청운 도령'] };
  function teacherFig(c, line) { var t = TEACHER_FIG[c.menu] || TEACHER_FIG.wealth; return '<figure class="v34-fig"><img src="' + t[0] + '" alt="' + t[1] + ' 일러스트" loading="lazy"><figcaption>' + line + '</figcaption></figure>'; }
  function monthSeason(c) { var M = { 0: '한겨울', 1: '겨울 끝', 2: '초봄', 3: '봄 한복판', 4: '늦봄', 5: '초여름', 6: '한여름', 7: '늦여름', 8: '초가을', 9: '가을 한복판', 10: '늦가을', 11: '초겨울' }; return M[c.sj.pillars[1].b] || '환절기'; }
  function hourUnknown(c) { return !!(c && c.sj && c.sj.pillars && c.sj.pillars[3] && c.sj.pillars[3].s === null); }
  function evToggle(c, extra) {
    var pro = c.pro, sp = pro.sipseong;
    var pins = c.sj.pillars.map(function (p) { return p.s === null ? '—' : E.STEM[p.s] + E.BRANCH[p.b]; }).join(' · ');
    var sal = (pro.sinsal.sal || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + (SAL_META[s.name] ? SAL_META[s.name].plain : (s.note || '')); }).join(' / ') || '없음';
    var guin = (pro.sinsal.guin || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + (s.note || ''); }).join(' / ') || '없음';
    /* v52.1 — 삼합·방합은 b가 없고 a에 세 글자(예: 亥子丑)가 들어 있다. r.b가 없으면 '·undefined'가 찍히던 것 수정 */
    var rel = relList(c).slice(0, 6).map(function (r) { return r.kind + ' ' + r.a + (r.b ? '·' + r.b : '') + '(' + r.at + ')'; }).join(' / ') || '없음';
    var u = (pro.unseong || []).filter(function (x) { return !(hourUnknown(c) && x.at === '시지'); }).map(function (x) { return x.at + ' ' + x.name; }).join(' · ');
    var hs = '<div class="v31-ev-body">' +
      (extra ? '<p>' + c.sjWord + ' 기준 · ' + extra + '</p>' : '') +
      '<p><b>원본</b> ' + pins + ' · 일주 ' + c.sjWord + ' · ' + c.pro.gyeok.label + '</p>' +
      '<p><b>십성</b> 비겁 ' + sp.bi + ' · 식상 ' + sp.sik + ' · 재성 ' + sp.jae + ' · 관성 ' + sp.gwan + ' · 인성 ' + sp.inp + ' (나를 세우는 힘·표현하는 힘·돈 다루는 힘·규율의 힘·받아들이는 힘의 개수)</p>' +
      '<p><b>신강·신약</b> ' + pro.singang.level + ' ' + pro.singang.score + ' (내 힘 ' + pro.singang.ratio + '%) · 월지 ' + E.BRANCH[c.sj.pillars[1].b] + ' ' + monthSeason(c) + ' · 격국 ' + pro.gyeok.label + '</p>' +
      '<p><b>용신</b> ' + pro.yongsin.yongKo + (pro.yongsin.joHuKo ? ' · 조후 ' + pro.yongsin.joHuKo : '') + ' — 이 사주에 필요한 오행</p>' +
      '<p><b>오행</b> 나무 ' + c.oc.mok + ' · 불 ' + c.oc.hwa + ' · 흙 ' + c.oc.to + ' · 쇠 ' + c.oc.geum + ' · 물 ' + c.oc.su + ' (가장 많은 쪽 ' + EL[c.many] + ', 비어 있는 쪽 ' + EL[c.lack] + ')</p>' +
      '<p><b>신살</b> ' + sal + '</p><p><b>귀인</b> ' + guin + '</p>' +
      '<p><b>합충형파</b> ' + rel + '</p><p><b>12운성</b> ' + u + '</p>' +
      '<p><b>대운</b> 지금 ' + c.age + '세 ' + c.dwNow + '(' + c.dwNowRange + ') · 다음 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세</p>' +
      (c.hasPartner ? '<p><b>궁합</b> ' + c.pct + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍 · ' + (c.relLabel ? c.relLabel[0] : '') + '</p>' : '') +
      '</div>';
    return '<details class="v31-ev"><summary><span>근거</span></summary>' + hs + '</details>';
  }

  /* ---------------- v42 호흡 줄바꿈 (한 문단 안 span.v42-c 블록) ---------------- */
  function splitSent(text) {
    var out = [], cur = '', i = 0, n = text.length;
    while (i < n) {
      var ch = text[i];
      cur += ch;
      if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
        var j = i + 1;
        while (j < n && /[”’"')\]]/.test(text[j])) { cur += text[j]; j++; }
        if (j < n && /\s/.test(text[j])) {
          out.push(cur.trim()); cur = '';
          while (j < n && /\s/.test(text[j])) j++;
          i = j; continue;
        }
        i = j; continue;
      }
      i++;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function breathInner(inner) {
    var t = String(inner || '').trim();
    if (!t || t.indexOf('<') >= 0) return inner;
    var ss = splitSent(t);
    if (ss.length <= 1) return inner;
    var groups = [ss[0]];
    for (var i = 1; i < ss.length; i += 2) groups.push(ss.slice(i, i + 2).join(' '));
    return groups.map(function (g) { return '<span class="v42-c">' + g + '</span>'; }).join('');
  }
  function breathe(html) {
    if (!html) return html;
    return String(html).split(/(<details class="v31-ev">[\s\S]*?<\/details>)/g).map(function (seg, idx) {
      if (idx % 2 === 1) return seg;
      return seg.replace(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/g, function (m, attr, inner) {
        if (attr && /v42-nobr/.test(attr)) return m;
        return '<p' + (attr || '') + '>' + breathInner(inner) + '</p>';
      });
    }).join('');
  }
  function v40Ch(no, title, sub, body) { return { no: no, title: title, sub: sub, body: breathe(body), sum: null, evi: [] }; }

  /* ---------------- 공통 상황 ---------------- */
  function situOf(c, menu) {
    var s = c.situ || {}, idx = 0, label = '';
    if (menu === 'wealth') { var mv = Array.isArray(s.money) ? s.money : (typeof s.money === 'number' ? [s.money] : []); idx = mv.length ? mv[0] : -1; var wl = ['월급·고정 수입', '부업·N잡', '사업·자영업', '투자·재테크', '빚·대출 상환', '고정 소득 없음']; label = wl[idx] || '지금 내 돈벌이'; }
    else if (menu === 'love') { idx = (s.stage !== undefined) ? s.stage : -1; var ll = ['솔로', '좋아하는 사람 있음', '썸 타는 중', '만나는 중 1년 미만', '만나는 중 1년 이상', '헤어졌다 다시 만난 사이']; label = ll[idx] || '지금 마음 자리'; }
    else if (menu === 'match') { idx = (s.stage !== undefined) ? s.stage : -1; var ml = ['썸·짝사랑', '만나는 중 1년 미만', '만나는 중 1년 이상', '결혼한 사이']; label = ml[idx] || '지금 두 사람 사이'; }
    else if (menu === 'relation') { idx = (s.who !== undefined) ? s.who : -1; var rl = ['직장·동료', '친구·지인', '가족·친척', '연인·썸', '새로 만날 사람']; label = rl[idx] || '곁에 있는 사람'; }
    else if (menu === 'newyear') { var nw = Array.isArray(s.want) ? s.want : (typeof s.want === 'number' ? [s.want] : []); idx = nw.length ? nw[0] : -1; var nl = ['일·커리어', '돈·재물', '연애·결혼', '이사·이직', '건강', '공부·시험', '인간관계']; label = nl[idx] || '2027년의 관심사'; }
    return { idx: idx >= 0 ? idx : 0, has: idx >= 0, label: label };
  }

  /* ---------------- 01~04장 (공통 뼈대, 메뉴별 문장) ---------------- */
  function hasBatchim(w) { var s = String(w || '').replace(/[^\uAC00-\uD7A3]/g, ''); if (!s.length) return false; var c = s.charCodeAt(s.length - 1); return (c - 0xAC00) % 28 !== 0; }
  function cop(w, menu) { var b = hasBatchim(w); if (menu === 'wealth') return w + '일세'; if (menu === 'match') return w + (b ? '이야' : '야'); return w + (b ? '이에요' : '예요'); }
  var LEAD01 = {
    wealth: function (p) { return '한 줄로 줄이면 — ' + cop(p, 'wealth') + '.'; },
    love: function (p, call) { return call + ', 한 줄로 줄이면 — ' + cop(p, 'love') + '.'; },
    relation: function (p) { return '한 줄로 줄이면 — ' + cop(p, 'relation') + '.'; },
    match: function (p) { return '한 줄로 줄이면 — ' + cop(p, 'match') + '.'; },
    newyear: function (p) { return '한 줄로 줄이면 — ' + cop(p, 'newyear') + '.'; }
  };
  var FLAW_TAIL = {
    wealth: ' — 이게 돈이 새는 시작이네.',
    love: ' — 연애에서 제일 먼저 고칠 거예요.',
    relation: ' — 사람 사이에서 먼저 지치는 자리예요.',
    match: ' — 둘이 부딪히는 차례야.',
    newyear: ' — 2027년에도 같은 자리에서 되풀이될 거예요.'
  };
  var SUB02 = { wealth: '같은 버릇이 반복되는 이유일세', love: '같은 버릇이 반복되는 이유예요', relation: '같은 버릇이 사람 사이에서 반복되는 이유예요', match: '같은 버릇이 둘 사이에서 반복되는 이유야', newyear: '같은 버릇이 2027년에도 반복되는 이유예요' };
  var BLOCK02 = { wealth: '반복되는 장면 셋', love: '반복되는 장면 셋', relation: '반복되는 장면 셋', match: '반복되는 장면 셋', newyear: '반복되는 장면 셋' };
  var END02 = {
    wealth: ' 아끼는 양을 늘리기보다 나가는 차례를 바꾸는 게 먼저일세.',
    love: ' 끌리는 이유를 알면 덜 흔들려요.',
    relation: ' 왜 그 자리에서 지치는지 알면 덜 참게 돼요.',
    match: ' 왜 같은 자리에서 부딪히는지 알면 피할 수 있어.',
    newyear: ' 왜 늘 같은 달에 미루는지 알면 2027년은 바꿀 수 있어요.'
  };
  var TITLE03 = {
    wealth: ['이런 순간, 자네도 그랬을 걸세', '상황이 바뀌면 이렇게 나오네', '세 장면으로 한 번 더 맞혀 보겠네', '이런 자리에서 자네 버릇이 드러나지', '장면 셋으로 확인해 보게'],
    love: ['이런 순간, 어땠어요?', '세 장면으로 한 번 더 찍어 볼게요', '상황이 바뀌면 이렇게 나와요', '이 자리에서 마음이 이렇게 움직여요', '이런 적 있으면 이 장면이 맞아요'],
    relation: ['이런 순간에 당신은 이래요', '세 장면으로 한 번 더 짚어 볼게요', '사람에 따라 이렇게 달라져요', '이런 자리에서 마음이 먼저 움직여요', '이 장면, 낯익지 않으세요?'],
    match: ['이런 순간에 둘은 이래', '세 장면으로 한 번 더 찍어 볼게', '상황이 바뀌면 이렇게 나와', '이 자리에서 둘의 버릇이 드러나', '이런 장면, 둘 다 겪어 봤잖아'],
    newyear: ['2027년에는 이런 순간이 이렇게 와요', '세 장면으로 한 번 더 짚어 볼게요', '상황에 따라 이렇게 달라져요', '이 자리에서 2027년의 방향이 드러나요', '이 장면, 2027년에도 낯익지 않으세요?']
  };
  var SUB03 = { wealth: '고른 상황 기준으로 세 장면일세', love: '지금 마음 자리 기준으로 세 장면이에요', relation: '고른 사람 기준으로 세 장면이에요', match: '둘 사이 자리 기준으로 세 장면이야', newyear: '2027년 관심사 기준으로 세 장면이에요' };

  /* v44 — 한 결과지 안 장면 키워드 used-set dedupe (같은 키워드는 2회까지만) */
  function sceneKw(x) {
    var k = String((x && (x.k || x.q || x.n)) || '');
    var w = k.split(/\s+/)[0] || '';
    w = w.replace(/(이|가|은|는|을|를|에|에서|으로|로|와|과|도|만|부터|까지|랑|이랑|에게|한테|께)$/, '');
    return w || k;
  }
  function usedSet(c) { return c.__v44used || (c.__v44used = {}); }
  function kwOk(c, x) {
    var u = usedSet(c), k = sceneKw(x);
    return (u[k] || 0) < 2;
  }
  function useScenes(c, arr) {
    var u = usedSet(c);
    (arr || []).forEach(function (x) { var k = sceneKw(x); u[k] = (u[k] || 0) + 1; });
  }
  function pickScenes(c, menu, pool, seed, n) {
    var arr = (pool || []).slice(), out = [], st = Math.abs(seed >>> 0) % Math.max(1, arr.length), L = arr.length;
    for (var pass = 0; pass < 2 && out.length < n; pass++) {
      for (var i = 0; i < L && out.length < n; i++) {
        var v = arr[(st + i) % L];
        if (out.indexOf(v) >= 0) continue;
        if (pass === 0 && !kwOk(c, v)) continue;
        out.push(v);
      }
    }
    return out;
  }
  function buildFree(c, S) {
    var menu = c.menu, b = B[menu], card = S.card, call = callOf(c);
    var solo = (menu === 'love' && isSolo(c) && b.solo);
    var out = [];

    /* 01 — 유형·맞힘 (v44: 유형 요약은 종목별 분리 풀 type44 에서만) */
    var t1 = vc(pick(solo ? (b.solo.title01 || b.title01) : b.title01, c.seed + 11), call);
    /* v50.2 — 종목별 분리 풀(type44)은 D.type44[menu]에 있다. b.type44는 없어서 늘 card.p로 떨어지던 버그 */
    var typePool = solo ? (b.solo.type44 || []) : ((D.type44 && D.type44[menu]) || b.type44 || []);
    var typeSay = pick(typePool, c.seed + 9) || card.p;
    var lead = LEAD01[menu](typeSay, call);
    var sig = '';
    if (S.sal && b.sal[S.sal.name]) sig = b.sal[S.sal.name];
    else if (S.rel && b.rel[S.rel.pol]) sig = b.rel[S.rel.pol];
    sig = vc(sig, call);
    var scn = pickScenes(c, menu, solo ? b.solo.scene : b.scene, c.seed + 3, 2).map(function (x) { return { k: x.k, q: x.q, a: vc(x.a, call) }; });
    var cost = pick(solo ? b.solo.cost : b.cost, c.seed + 5);
    /* v44 — 공유 권유는 무료 구간 04장 끝 1회로 모은다(01장 shareBox 제거) */
    var body1 = P(lead) +
      scenes('찔리는 장면 둘', scn) +
      costLine(cost) +
      evToggle(c, b.ev01 + (sig ? ' ' + sig : ''));
    out.push(v40Ch(1, t1, b.sub01, body1));

    /* 02 — 이유·반복 (v43 — 과거 10년 통째 표현 제거: 최근 3년 중 강한 1년 + 현재 패턴 + 확인 질문) */
    var lack = (solo && b.solo.lack && b.solo.lack[S.lackKey]) || b.lack[S.lackKey] || b.lack.to;
    var past;
    if (C.v43 && C.v43.past) past = C.v43.past(c, menu);
    else { var yrs = pastYears(c); past = b.past.replace('{from}', yrs.from).replace('{to}', yrs.to); }
    var spKey = topSp(c);
    /* v50.2 — 종목별 버릇 풀(flaw44)은 D.flaw44[menu]에 있다. b.flaw44가 없어 5종목 모두 60일주 공통 card.f로
       떨어져 '좋아해 놓고도 답장을 두 글자로 끊는 버릇 — 이게 돈이 새는 시작이네' 같은 교차 오염이 나던 버그 */
    var flawPool = solo ? (b.solo.flaw44 || []) : ((D.flaw44 && D.flaw44[menu]) || b.flaw44 || []);
    var flaw = pick(flawPool, c.seed + 13) || card.f;
    var spSay = solo ? b.solo.sp[spKey] : b.sp[spKey];
    var list2 = [flaw + FLAW_TAIL[menu], spSay, past];
    var body2 = teacherFig(c, b.fig02) + P(lack.s) +
      '<p class="v29-block-k">' + BLOCK02[menu] + '</p>' +
      listBlock(list2) +
      P(lack.a) +
      evToggle(c, b.ev02);
    out.push(v40Ch(2, lack.t, SUB02[menu], body2));

    /* 03 — 검증·상황 3장면 */
    var si = situOf(c, menu);
    var s0 = b.situ[Math.min(si.idx, b.situ.length - 1)] || b.situ[0];
    var extraPool = solo ? b.solo.extra : (menu === 'love' && isCrush(c) ? b.extra.filter(function (x) { return !/연인|소개/.test(x.k); }) : b.extra);
    var rest = pickScenes(c, menu, extraPool, c.seed + 17, 2);
    var items3 = [s0].concat(rest).map(function (x) { return { k: x.k, q: x.q, a: vc(x.a, call) }; });
    useScenes(c, [s0].concat(rest));
    var t3 = pick(TITLE03[menu], c.seed + 19);
    /* v42 — 장면 자체가 정보라 3칸 표(grid)는 뺀다(Muse). 고른 상황 라벨은 근거 토글에 남긴다. */
    var body3 = scenes('상황별 반응 세 장면', items3) +
      (si.has ? evToggle(c, b.ev03 + ' 고른 상황은 ' + si.label + ' 기준이에요.') : evToggle(c, b.ev03));
    out.push(v40Ch(3, t3, SUB03[menu], body3));

    /* 04 — 질문 방향·오늘 할 일 (질문이 없으면 ‘묻지 않았지만 먼저 짚는 것’) */
    var dir = S.dir, has = hasQ(c);
    var dirHead;
    if (has) {
      dirHead = '「' + dir.q + '」에 대한 답은 「' + dir.label + '」' + ADV_END[menu] + ' ' + dir.reason + (dir.suffix ? ' ' + dir.suffix : '');
    } else {
      dirHead = NOQ_LEAD[menu] + ' — 「' + dir.q + '」 같은 게 궁금할 때' + PROB_END[menu] + '. 답은 「' + dir.label + '」' + ADV_END[menu] + ' ' + dir.reason + (dir.suffix ? ' ' + dir.suffix : '');
    }
    var todos = pickN(solo ? b.solo.todo : b.todo, c.seed + 23, 3);
    var body4 = hitHead(has ? '질문 방향' : '먼저 짚는 것', dirHead) +
      listBlock(todos) +
      evToggle(c, b.ev04);
    out.push(v40Ch(4, has ? b.qTitle : NOQ_TITLE[menu], SUB04[menu], body4));

    return out;
  }
  var SUB04 = { wealth: '질문 방향과 오늘 바로 할 세 가지일세', love: '그 질문의 방향과 오늘 할 세 가지예요', relation: '질문의 방향과 오늘 해 볼 세 가지예요', match: '질문의 방향과 오늘 해 볼 세 가지야', newyear: '질문의 방향과 2027년에 할 세 가지예요' };

  /* ---------------- 달력 장 (월 이름이 나오는 유일한 장) ---------------- */
  function calEnding(menu) { return menu === 'wealth' ? '일세.' : menu === 'match' ? '이야.' : '이에요.'; }
  function monthRows(c, menu, b) {
    var list = c.win.list || [], out = [];
    var sipKeys = Object.keys(SIP40[menu]);
    var sips = sipKeys.map(function (k) { return SIP40[menu][k]; });
    var used = {}, loN = 0, baseUsed = {}, genN = {};
    var GEN = (D.CAL_GEN && D.CAL_GEN[menu]) || {};
    function takeSip(pref) {
      if (pref && !used[pref]) { used[pref] = 1; return pref; }
      for (var i = 0; i < sips.length; i++) if (!used[sips[i]]) { used[sips[i]] = 1; return sips[i]; }
      return sips[0];
    }
    list.forEach(function (x) {
      var kind = (x.hit && x.hit.hap && x.hit.hap.length) ? 'hap' : (x.hit && x.hit.chung && x.hit.chung.length) ? 'chung' : (x.hit && x.hit.other && x.hit.other.length) ? 'other' : 'plain';
      var band = x.score >= 64 ? 'hi' : x.score > 48 ? 'mid' : 'lo';
      var bk = band + ':' + kind;
      var base;
      if (!baseUsed[bk]) { base = CAL[menu][band][kind].replace(/[.]$/, ''); baseUsed[bk] = 1; }
      else {
        /* v44 — 같은 (등급·종류) 조언이 한 장에 다시 나오면 대체 문구로 바꿔 반복을 없앤다 */
        var g = GEN[band] || [];
        var gi = genN[bk] || 0; genN[bk] = gi + 1;
        base = g.length ? g[gi % g.length] : CAL[menu][band][kind].replace(/[.]$/, '');
      }
      var tail;
      if (band === 'lo') {
        /* v44 — 점수·설명 일치화: 낮은 달에는 긍정적 십성 문구 대신 낮은 달 전용 문구 */
        var lt = (D.LO_TAILS && D.LO_TAILS[menu]) || [];
        tail = lt.length ? lt[loN % lt.length] : takeSip(SIP40[menu][x.sipseong]);
        loN++;
      } else {
        tail = takeSip(SIP40[menu][x.sipseong]);
      }
      var msg = base + ' — ' + tail + calEnding(menu);
      out.push({ m: x.m, score: x.score, msg: msg });
    });
    return out;
  }

  function monthTable(rows) {
    return '<div class="v29-months">' + rows.map(function (x) {
      var cls = x.score >= 64 ? ' is-hi' : x.score <= 48 ? ' is-lo' : '';
      return '<div class="vm-row' + cls + '"><span class="vm-m">' + x.m + '월</span><b class="vm-msg">' + x.msg + '</b><em class="vm-score">' + x.score + '</em></div>';
    }).join('') + '</div>';
  }
  var CAL_SHARE = {
    wealth: '돈이 들어오는 달에는 묶고, 막히는 달에는 지출을 미루게.',
    love: '마음이 열리는 달에는 먼저 말하고, 식는 달에는 긴 문자를 아껴요.',
    relation: '사람이 오는 달에는 자리에 나가고, 구설이 도는 달에는 말을 아껴요.',
    match: '둘이 풀리는 달에는 먼저 말 걸고, 부딪히는 달에는 밥부터 먹어.'
  };
  var CAL_EV = {
    wealth: '월운을 일지에 대조해 들어오는 달과 막히는 달을 골랐네.',
    love: '월운을 일지에 대조해 마음이 오르는 달과 식는 달을 골랐어요.',
    relation: '월운을 일지에 대조해 사람이 오는 달과 구설이 도는 달을 골랐어요.',
    match: '월운을 일지에 대조해 둘이 풀리는 달과 부딪히는 달을 골랐어요.'
  };

  /* v44 — 표 설명을 실제 점수표에 맞춘다(‘위쪽 세 줄/64점 0개’ 같은 모순 제거) */
  function calBestWorst(c) {
    var list = (c.win && c.win.list) || [];
    if (!list.length) return null;
    var bm = list[0], wm = list[0];
    list.forEach(function (x) {
      if (x.score > bm.score || (x.score === bm.score && x.m < bm.m)) bm = x;
      if (x.score < wm.score || (x.score === wm.score && x.m < wm.m)) wm = x;
    });
    return { bm: bm, wm: wm, hi: list.filter(function (x) { return x.score >= 64; }).length, lo: list.filter(function (x) { return x.score <= 48; }).length, list: list };
  }
  var CAL_LEAD44 = {
    wealth: function (bw) { return '표는 1월부터 달 순서대로 놓았네. 돈이 가장 잘 붙는 달은 ' + bw.bm.m + '월(' + bw.bm.score + '점), 가장 막히는 달은 ' + bw.wm.m + '월(' + bw.wm.score + '점)일세. 표에 있는 달 외에는 굳이 찾아보지 않아도 되네.'; },
    love: function (bw) { return '표는 1월부터 달 순서대로 놓았어요. 마음이 가장 열리는 달은 ' + bw.bm.m + '월(' + bw.bm.score + '점), 가장 눌리는 달은 ' + bw.wm.m + '월(' + bw.wm.score + '점)이에요. 이 달력 밖에서는 달을 계산하지 않아도 돼요.'; },
    relation: function (bw) { return '표는 1월부터 달 순서대로 놓았어요. 사람이 가장 잘 오는 달은 ' + bw.bm.m + '월(' + bw.bm.score + '점), 가장 조용한 달은 ' + bw.wm.m + '월(' + bw.wm.score + '점)이에요. 이 달력 밖에서는 달을 계산하지 않아도 돼요.'; },
    match: function (bw) { return '표는 1월부터 달 순서대로 놓았어. 둘 사이가 가장 풀리는 달은 ' + bw.bm.m + '월(' + bw.bm.score + '점), 가장 부딪히는 달은 ' + bw.wm.m + '월(' + bw.wm.score + '점)이야. 이 달력 밖에서는 달을 계산하지 않아도 돼.'; }
  };
  function calLeadFor(c, menu) {
    var bw = calBestWorst(c);
    if (!bw || !CAL_LEAD44[menu]) return '';
    return CAL_LEAD44[menu](bw);
  }
  function calCapFor(c, menu) {
    var bw = calBestWorst(c);
    var flow = { wealth: '돈 흐름', love: '마음 흐름', relation: '사람 흐름', match: '둘 사이 흐름' }[menu] || '흐름';
    var en = { wealth: '일세', love: '이에요', relation: '이에요', match: '이야' }[menu];
    var noneTail = { wealth: '없네', love: '없어요', relation: '없어요', match: '없어' }[menu] || '없어요';
    var hiTxt = { wealth: '들어오는 달', love: '먼저 말해도 되는 달', relation: '자리에 나가 좋은 달', match: '먼저 말해도 되는 달' }[menu];
    var loTxt = { wealth: '막아야 할 달', love: '긴 문자를 아낄 달', relation: '말을 아낄 달', match: '다투지 말아야 할 달' }[menu];
    if (!bw) return '';
    var head = '오른쪽 숫자는 그 달의 ' + flow + '(100 기준)' + en + '. ';
    /* v50 — 문구·카운트·표(is-hi >=64 · is-lo <=48)를 같은 기준으로 통일 */
    var hiPart = bw.hi > 0
      ? '64점 이상인 달이 ' + bw.hi + '개라 그 달이 ' + hiTxt + en + '.'
      : '64점 이상인 달은 ' + noneTail + '. 가장 높은 ' + bw.bm.m + '월(' + bw.bm.score + '점)이 제일 나은 달' + en + '.';
    var loPart = bw.lo > 0
      ? '48점 이하인 달이 ' + bw.lo + '개라 그 달이 ' + loTxt + en + '.'
      : '48점 이하인 달은 ' + noneTail + '.';
    return head + hiPart + ' ' + loPart;
  }
  function calChapter(c, b, menu, no, title, sub, lead) {
    var rows = monthRows(c, menu, b);
    var body = P(calLeadFor(c, menu) || lead) + monthTable(rows) + '<p class="tl-cap">' + calCapFor(c, menu) + '</p>' + shareBox(CAL_SHARE[menu]) + evToggle(c, CAL_EV[menu]);
    return v40Ch(no, title, sub, body);
  }

  /* ---------------- 10년 판 (공통) ---------------- */
  var DW_FIG = {
    wealth: { title: ['10년 흐름이 바뀌는 때'], sub: '지금 자네 돈이 어느 판 위에 올라와 있는지 보게' },
    love: { title: ['10년마다 바뀌는 판'], sub: '사람 보는 눈이 바뀌는 때' },
    relation: { title: ['10년마다 바뀌는 판'], sub: '곁에 남는 사람이 바뀌는 때' },
    match: { title: ['10년마다 바뀌는 판'], sub: '둘의 리듬이 바뀌는 때' },
    newyear: { title: ['10년마다 바뀌는 판'], sub: '2027년이 놓인 큰 판' }
  };
  var DW_SHARE = {
    wealth: '판이 바뀌면 벌이의 차례가 먼저 바뀌네. 지금 쓰는 차례를 적어 두게.',
    love: '판이 바뀌면 사람 고르는 눈이 먼저 달라져요. 그전까지는 내 마음부터 알아 두세요.',
    relation: '판이 바뀌면 사람을 대하는 태도가 먼저 달라져요. 그때까지는 한 사람만 골라 깊게 가세요.',
    match: '판이 바뀌면 둘의 말 차례가 먼저 달라져. 지금 맞춰 둔 말투가 그때 약이 돼.',
    newyear: '해가 바뀌면 결정하는 차례가 먼저 바뀌어요. 지금 적어 둔 계획이 그때 길이 돼요.'
  };
  var DW_NOW = { wealth: '돈', love: '사람 보는 눈', relation: '곁의 사람', match: '둘의 리듬', newyear: '일과 사람' };
  var DW_EV = {
    wealth: '대운을 일간과 대조해 십 년마다 바뀌는 돈의 판을 보았네.',
    love: '대운을 일간과 대조해 십 년마다 바뀌는 사람 보는 눈을 보았어요.',
    relation: '대운을 일간과 대조해 십 년마다 바뀌는 곁의 사람을 보았어요.',
    match: '대운을 일간과 대조해 십 년마다 바뀌는 둘의 리듬을 보았어요.',
    newyear: '대운을 일간과 대조해 십 년마다 바뀌는 판을 보았어요.'
  };
  var DW_REL = {
    wealth: B.wealth.dwRel,
    love: { iget: '누군가가 먼저 다가오는 십 년', igive: '마음을 먼저 주고 지치는 십 년', ipress: '확인하고 싶어 먼저 재는 십 년', press: '상대 기분에 눌려 지내는 십 년', same: '같은 자리에 오래 머무는 십 년' },
    relation: { iget: '사람이 먼저 들어오는 십 년', igive: '남을 챙기느라 지치는 십 년', ipress: '내가 먼저 선을 그어야 하는 십 년', press: '사람들 사이에 눌려 지내는 십 년', same: '오래된 사람과 그대로 지내는 십 년' },
    match: { iget: '누군가가 먼저 다가오는 십 년', igive: '내가 더 많이 맞춰 주는 십 년', ipress: '내가 먼저 선을 그어야 하는 십 년', press: '상대에게 눌려 지내는 십 년', same: '둘의 리듬이 그대로 굳어 있는 십 년' },
    newyear: { iget: '새로운 일이 먼저 들어오는 십 년', igive: '사람과 일에 내주느라 지치는 십 년', ipress: '스스로 밀어야 하는 십 년', press: '눌려서 버티기 바쁜 십 년', same: '같은 일을 반복하는 십 년' }
  };
  function dwChapter(c, b, menu, no, title, sub) {
    var DWREL = DW_REL[menu] || DW_REL.wealth;
    var soloDw = (menu === 'love' && isSolo(c) && b.solo);
    if (soloDw && b.solo.dwRel) DWREL = b.solo.dwRel;
    var idx = currentDwIdx(c), dl = c.dw.list, cur = dl[idx], nxt = dl[Math.min(idx + 1, dl.length - 1)];
    var rel = E.relation(c.meEl, cur.el), relN = E.relation(c.meEl, nxt.el);
    var same = rel === relN;
    var P1 = menu === 'wealth' ? '일세.' : menu === 'match' ? '이야.' : '이에요.';
    var subj = function (w) { return w + (hasBatchim(w) ? '이 ' : '가 '); };
    var untilEnd = { wealth: '이어지네.', match: '이어져.', love: '이어져요.', relation: '이어져요.', newyear: '이어져요.' }[menu];
    var openEnd = same ? { wealth: '그대로 이어지네.', match: '그대로 이어져.', love: '그대로 이어져요.', relation: '그대로 이어져요.', newyear: '그대로 이어져요.' }[menu] : { wealth: '열리네.', match: '열려.', love: '열려요.', relation: '열려요.', newyear: '열려요.' }[menu];
    var peakTxt = {
      wealth: '고점은 ' + c.peakAge + '세. 돈이 가장 크게 움직이는 때일세. 그때 자리에 있어야 받네.',
      love: '고점은 ' + c.peakAge + '세. 사람 보는 눈이 가장 크게 움직이는 때예요. 그 자리에 있어야 받아요.',
      relation: '고점은 ' + c.peakAge + '세. 사람의 일이 가장 크게 움직이는 때예요. 그 자리에 있어야 받아요.',
      match: '고점은 ' + c.peakAge + '세. 둘의 리듬이 가장 크게 움직이는 때야. 그때 리듬을 맞춰 둬.',
      newyear: '고점은 ' + c.peakAge + '세. 2027년의 일이 가장 크게 움직이는 때예요. 그 자리에 있어야 받아요.'
    }[menu];
    var lowTxt = {
      wealth: '저점은 ' + c.lowAge + '세. 나가는 돈을 막느라 지치는 때일세. 그때는 큰 지출을 미루게.',
      love: '저점은 ' + c.lowAge + '세. 마음이 먼저 지치는 때예요. 그때는 혼자 있는 시간을 남겨 둬요.',
      relation: '저점은 ' + c.lowAge + '세. 사람에게 먼저 지치는 때예요. 거리를 미리 정해 두세요.',
      match: '저점은 ' + c.lowAge + '세. 네가 먼저 지치는 때야. 그때는 혼자 있는 시간을 남겨 둬.',
      newyear: '저점은 ' + c.lowAge + '세. 버텨야 하는 때예요. 새로 벌이지 말고 지키세요.'
    }[menu];
    var rows = [
      { when: '지금 · ' + c.age + '세', what: DWREL[rel] + P1 + ' ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 ' + untilEnd, key: true },
      { when: c.dwNextAge + '세', what: same ? ('다음 판도 같은 판이 ' + { wealth: '그대로 이어지네.', match: '그대로 이어져.', love: '그대로 이어져요.', relation: '그대로 이어져요.', newyear: '그대로 이어져요.' }[menu]) : (subj(DWREL[relN]) + openEnd), key: false },
      { when: '고점 · ' + c.peakAge + '세', what: peakTxt, key: false },
      { when: '저점 · ' + c.lowAge + '세', what: lowTxt, key: false }
    ];
    var lang = {
      wealth: '버는 차례도 십 년마다 달라지네. 그때 무엇을 남길지는 다음 판에서 다시 재 보게.',
      love: '사람 보는 눈은 판마다 달라져요. 지금 마음에 드는 사람이 다음 판에는 다르게 보여요.',
      relation: '곁의 사람은 판마다 바뀌지 않아도, 같은 사람이 다르게 보이는 때가 와요.',
      match: '같은 사람인데도 판이 바뀌면 다르게 보여. 그때까지 버티는 게 아니라 지금 말투를 맞춰 둬야 해.',
      newyear: '해가 바뀌면 보는 눈이 먼저 바뀌어요. 그때까지는 새 일보다 해 오던 일을 다듬는 쪽이 남아요.'
    }[menu];
    var turnEnd = { wealth: '바뀌네.', match: '바뀌어.', love: '바뀌어요.', relation: '바뀌어요.', newyear: '바뀌어요.' }[menu];
    /* v44 — ‘지금 판은 … 바뀌어요’ 문장이 종목마다 같던 것을 분리 */
    var nowTxt = {
      wealth: '지금 판은 ' + c.age + '세, 다음 판은 ' + c.dwNextAge + '세에 ' + (same ? '그대로 이어지네. 같은 판이니 버티는 힘을 길러 두게.' : '바뀌네. 바뀌는 판에 맞출 것 하나를 정해 두게.'),
      love: '지금 판은 ' + c.age + '세, 다음 판은 ' + c.dwNextAge + '세에 ' + (same ? '그대로 이어져요. 같은 판이니 내 마음부터 지켜 두세요.' : '바뀌어요. 다음 판에 바꿀 것을 하나만 정해 두세요.'),
      relation: '지금 판은 ' + c.age + '세, 다음 판은 ' + c.dwNextAge + '세에 ' + (same ? '그대로 이어져요. 같은 판이니 사람을 고르는 눈을 길러 두세요.' : '바뀌어요. 다음 판에 곁에 둘 한 사람을 정해 두세요.'),
      match: '지금 판은 ' + c.age + '세, 다음 판은 ' + c.dwNextAge + '세에 ' + (same ? '그대로 이어져. 같은 판이니 말투부터 다듬어 둬.' : '바뀌어. 다음 판에 맞출 말투 하나만 정해 둬.'),
      newyear: '지금 판은 ' + c.age + '세, 다음 판은 ' + c.dwNextAge + '세에 ' + (same ? '그대로 이어져요. 같은 판이니 2027년에 버틸 힘을 길러 두세요.' : '바뀌어요. 2027년에 맞출 것 하나만 정해 두세요.')
    }[menu];
    var body = tl2(rows) + U.energyChart(c) +
      P(nowTxt) +
      P(b.dwLine || '', lang) +
      shareBox(soloDw ? b.solo.dwShare : DW_SHARE[menu]) +
      evToggle(c, DW_EV[menu]);
    return v40Ch(no, title, sub, body);
  }

  /* ---------------- 마지막 장 (공통) ---------------- */
  var SUM12 = {
    wealth: ['자네 돈은 버는 재주보다 막는 버릇에서 남네.', '큰돈은 한 번에 날아가지 않고 작은 구멍 셋을 지나 새네.', '오늘 자동결제 하나만 끊어도 이 장은 충분하네.'],
    love: ['마음을 아껴서 상대 눈에는 무관심으로 보이는 쪽이에요.', '짐작으로 밤을 새우는 대신 질문 한 번이 더 나아요.', '좋아하는 마음은 말로 꺼내야 상대에게 전해져요.'],
    relation: ['웃으며 넘긴 말은 그 사람이 이미 잊었어요.', '거절 한 문장을 못 해서 한 달을 속앓이하지 마세요.', '곁에 있는 다정한 사람에게 고맙다는 말 한마디부터 해 보세요.'],
    match: ['싸우는 건 내용이 아니라 차례야. 차례만 바꿔.', '“괜찮아”는 화해가 아니라 다음 싸움의 예약이야.', '말로 안 풀리면 밥 한 끼 같이 먹어.'],
    newyear: ['준비가 끝나서 풀리는 게 아니라, 해 봐야 보여요.', '좋은 달은 날짜를 적은 사람에게 와요.', '수많은 계획보다 한 번의 시작이 연말을 바꿔요.']
  };
  var LAST_SHARE = {
    wealth: '돈은 버는 재주보다 막는 습관에서 남네.',
    love: '말로 하지 않으면 상대는 그 마음을 몰라요.',
    relation: '다정함에도 거리도 필요해요. 거리를 두는 게 사람을 잃는 일은 아니에요.',
    match: '둘 사이는 맞는지보다 말할 수 있는지가 먼저야.',
    newyear: '한 해는 무엇을 남기느냐가 답이에요.'
  };
  var LAST_EV = {
    wealth: '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이네.',
    love: '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.',
    relation: '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.',
    match: '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이야.',
    newyear: '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.'
  };
  function lastChapter(c, b, menu, S) {
    var sp = S.sp, spKey = topSp(c), sum = SUM12[menu].slice();
    var solo = (menu === 'love' && isSolo(c) && b.solo);
    if (menu === 'wealth') {
      var weak = c.pro.singang && c.pro.singang.level === '신약';
      if (weak) sum[0] = '자네 사주는 힘이 약한 편이라, ' + SP_PLAIN[spKey] + '이 제일 많아도 스스로 밀기보다 ' + (sp.jae >= 3 ? '들어오는 길을 지키는 습관이 먼저일세.' : '막는 쪽이 먼저일세.');
      else sum[0] = '자네 돈은 ' + SP_PLAIN[spKey] + '이 강한 쪽이라, ' + (sp.jae >= 3 ? '들어오는 길이 넓어도 막는 습관이 먼저일세.' : '들어오는 길보다 막는 쪽이 먼저일세.');
    } else if (menu === 'love') {
      if (solo) sum = b.solo.lastSum.slice();
      else sum[0] = (S.sub ? '이 관계의 답은 ' + S.sub.worst.name + ' 쪽을 숨기지 않는 거예요.' : '마음을 말로 꺼내는 것이 이 관계의 답이에요.');
    } else if (menu === 'relation') {
      sum[0] = '당신 곁에 남는 사람은 수가 아니라 오래 편한 한 사람이에요.';
      sum[1] = '거절 한 문장을 못 해서 한 달을 속앓이하지 마세요.';
      sum[2] = '웃으며 넘긴 말은 그 사람이 이미 잊었어요.';
    } else if (menu === 'match') {
      var mp = mParts(c);
      sum[0] = '가장 약한 칸 점수는 ' + mp.worst.score + '도야. 그 칸만 말로 채우면 둘이 풀려.';
    } else if (menu === 'newyear') {
      var jae40 = sp.jae || 0;
      sum[0] = '2027년 한 해는 ' + (jae40 >= 2 ? '버는 쪽보다 남기는 쪽이 먼저 보일 거예요.' : '벌이보다 지키는 쪽이 먼저 보일 거예요.') + ' 준비가 끝나는 날은 없고, 해 봐야 보여요.';
    }
    var closing = pick(solo ? b.solo.close : b.close, c.seed + 37);
    var body = U.sumBox(sum, '3줄 요약') +
      pull(pick(solo ? b.solo.pull : b.pull, c.seed + 31)) +
      P(closing) +
      shareBox(solo ? b.solo.lastShare : LAST_SHARE[menu]) +
      evToggle(c, LAST_EV[menu]);
    return v40Ch(12, b.lastTitle, b.lastSub, body);
  }

  /* ============================================================
     05~11장 — 메뉴별
     ============================================================ */
  function tocTitle(b, no) { for (var i = 0; i < b.toc.length; i++) if (b.toc[i][0] === no) return b.toc[i][1]; return ''; }

  /* ---------- 재물운 ---------- */
  function wealthPaid(c, S) {
    var b = B.wealth, sp = S.sp, card = S.card, out = [], R = mkR();
    var spKey = topSp(c);
    /* 05 새는 구멍 세 곳 */
    var leaks = pickN(b.leak, c.seed + 41, 3);
    var body5 = P(b.leakLead) + typeCards('구멍', leaks.map(function (x) { return { n: x.n, e1: '새는 방식', a: x.a, e2: '막는 법', f: x.f }; })) +
      shareBox('새는 돈은 큰 결제가 아니라 매달 조용히 반복되는 것에서 빠져나가네.') +
      evToggle(c, '한 달 명세서의 반복 결제와 새는 자리를 원국의 재성·십성 개수로 골랐네.');
    out.push(v40Ch(5, tocTitle(b, 5), b.leakSub, body5));

    /* 06 버는 재주 */
    var e = b.earn[spKey];
    var body6 = P(e.s) + P(e.f) +
      shareBox('돈 버는 방식은 저마다 다르네. 자기 방식부터 알면 덜 헤매네.') +
      evToggle(c, '가장 센 십성으로 돈이 들어오는 방식을 골랐네.');
    out.push(v40Ch(6, tocTitle(b, 6), b.earnSub, body6));

    /* 07 큰돈 잃는 세 장면 */
    var losses = pickN(b.loss, c.seed + 43, 3);
    var body7 = P('큰돈은 한 번에 날아가네. 그런데 그 직전에 늘 같은 장면이 있지.') +
      typeCards('함정', losses.map(function (x) { return { n: x.n, e1: '잃는 장면', a: x.a, e2: '피하는 법', f: x.f }; })) +
      shareBox('큰돈은 투자에서 날아가는 게 아니라, 준비 없이 서두를 때 날아가네.') +
      evToggle(c, '재성과 비겁의 균형, 원국의 충(沖) 자리로 큰돈이 나가는 장면을 골랐네.');
    out.push(v40Ch(7, tocTitle(b, 7), b.lossSub, body7));

    /* 08 두 번째 통장 */
    var side = b.side[S.lackKey] || b.side.to;
    var sideTips = ['부업은 첫달 금액을 정하지 말고 횟수부터 정하게.', '본업에 지장이 안 가는 시간으로만 해야 오래 가네.', '첫 달에 번 돈은 그 통장에 그대로 두게. 꺼내 쓰면 부업이 아니라 알바가 되네.', '첫 달부터 큰돈을 노리면 중간에 접게 되네.', '잘하는 것보다 지치지 않고 반복할 수 있는 걸 골라야 남네.'];
    var body8 = P(side.s) +
      listBlock(pickN(sideTips, c.seed + 45, 2)) +
      shareBox('부업은 잘하는 것보다 오래 반복할 수 있는 것을 골라야 남네.') +
      evToggle(c, '빈 오행과 신살의 자리로 부수입이 들어오는 방식을 골랐네.');
    out.push(v40Ch(8, tocTitle(b, 8), b.sideSub, body8));

    /* 09 사람에게 쓰는 돈 */
    var ppl = b.people.slice();
    if (sp.bi >= 2) ppl[0] = '밥값은 “내가 낼게”보다 “반반 하자”를 먼저 꺼내게. 자네는 특히 이 말이 먼저 나오는 쪽이네.';
    var body9 = P('사람에게 쓰는 돈은 줄이라는 게 아니라 한도를 정하라는 걸세.') + listBlock(pickN(ppl, c.seed + 47, 3)) +
      shareBox('사람 좋아하는 마음은 좋은데, 통장까지 좋아할 필요는 없네.') +
      evToggle(c, '비겁과 재성의 개수로 사람에게 쓰는 돈의 한도를 정했네.');
    out.push(v40Ch(9, tocTitle(b, 9), b.peopleSub, body9));

    /* 10 돈 달력 */
    out.push(calChapter(c, b, 'wealth', 10, tocTitle(b, 10), b.calSub, b.calLead));

    /* 11 10년 */
    out.push(dwChapter(c, b, 'wealth', 11, tocTitle(b, 11), b.dwSub));

    /* 12 마지막 */
    out.push(lastChapter(c, b, 'wealth', S));
    return out;
  }

  /* ---------- 연애운 ---------- */
  var L_LINES = [
    '“나 요즘 답이 없어서 혼자 결론 내리고 있어. 그게 무서워서 말해.”',
    '“바쁘면 나중에 답해도 돼. 다만 나를 피하는 건 아니라고 한 번만 말해 줘.”',
    '“우리 지금 편한 게 좋은 건지, 그냥 말을 안 하는 건지 한 번만 맞춰 보자.”',
    '“이번 주에 한 번만 시간 내 줘. 지금 말 안 하면 계속 혼자 짐작할 것 같아.”',
    '“나는 말을 늦게 꺼내는 편이라 오늘 꺼내는 건 진심이야.”',
    '“네가 말을 아끼는 게 마음이 없어서인지, 천천히 가고 싶은 건지 한 번만 알려 줘.”',
    '“오늘은 결론 말고, 그냥 네 하루 이야기만 들려줘.”',
    '“나 지금 서운해서 그래. 네가 싫어서가 아니라 말을 해 두고 싶어서.”'
  ];
  function lovePaid(c, S) {
    var b = B.love, call = callOf(c), card = S.card, out = [], withP = c.hasPartner;
    if (isSolo(c) && b.solo) return loveSoloPaid(c, S);
    var sub = S.sub, pc = S.pcard, pn = c.pLabel || '그 사람';
    /* 05 그 사람이 숨기는 것 */
    var body5, list5;
    if (withP && pc) {
      var pcItem = pc;
      var v5 = '상대는 ' + pcItem.p + '. 그래서 말로 안 하고 행동으로만 보여 주는데, 이쪽이 그걸 못 읽으면 무관심으로 보여요.';
      body5 = P(v5) + scenes('숨기는 것의 세 얼굴', [
        { k: '숨기는 말', q: '말보다 행동으로만 마음을 보여 주는 쪽', a: pn + '는 ' + pcItem.f + ' 그 속을 말로 묻기 전에 행동부터 봐 주세요.' },
        { k: '숨기는 때', q: '말문이 열리기까지 시간이 걸리는 순간', a: pn + '는 말하길 기다리는 쪽이라, 언제부터인지 묻는 쪽이 이유를 묻는 쪽보다 답을 잘 이끌어내요.' },
        { k: '물어보는 법', q: '이유보다 시작점부터 물어보는 게 답인 순간', a: '이유를 묻지 말고 언제부터인지 한 번만 묻고, 그 답을 기다려 주세요.' }
      ]) +
        shareBox('말 없는 사람은 마음이 없는 게 아니라, 확인될 때까지 말을 아끼는 거예요.') +
        evToggle(c, '두 사람의 일주·일지·신강도를 맞대어 보았어요.');
    } else {
      var hi = Math.abs(c.seed + 5) % b.hideNo.say.length;
      var say = b.hideNo.say[hi], why = b.hideNo.why[hi];
      v5 = '상대 생일을 안 넣으셨으니 그 사람 속은 단정하지 않을게요. 대신 이쪽이 숨기는 말부터 볼게요.';
      body5 = P(v5) + scenes('숨기는 것의 세 얼굴', [
        { k: '숨기는 말', q: say, a: why },
        { k: '숨기는 때', q: '답장이 없는 시간을 혼자 해석하는 밤', a: '답이 늦은 날엔 결론을 미루세요. “바쁘면 늦어도 된다고” 한 줄만 남기고 요구하지 마세요.' },
        { k: '물어보는 법', q: '말문이 닫힌 이유를 캐묻고 싶어지는 순간', a: '“왜 말 안 해?” 대신 “언제부터 그랬어요?”로 한 번만 물어보세요.' }
      ]) +
        shareBox('숨기는 말은 “별거 아니야”예요. 그 말 뒤에 진짜 마음이 숨어 있어요.') +
        evToggle(c, '일주와 관성·인성의 개수, 빈 오행으로 마음의 차례를 보았어요.');
    }
    out.push(v40Ch(5, tocTitle(b, 5), b.hideSub, body5));

    /* 06 네 칸 점검표 */
    if (withP && sub) {
      var bestP = sub.best, worstP = sub.worst;
      var v6 = '두 사람 사이는 한 숫자로 재면 안 돼요. 네 칸으로 나눠 재면 가장 편한 칸은 ' + bestP.name + ' ' + bestP.score + '도이고, 가장 약한 칸은 ' + worstP.name + ' ' + worstP.score + '도예요. 위의 ' + sub.overall + '/100은 네 칸을 그대로 평균한 값이 아니라, 네 칸을 바탕으로 두 사람 사주 사이의 합·충과 오행 보완을 함께 가중해 낸 값이에요.';
      var partsHtml = grid(sub.parts.map(function (p) { return [p.name, p.score + '도']; }));
      var body6 = P(v6) + U.gaugeHtml(Math.max(20, Math.min(96, sub.overall)), sub.overall >= 65 ? '오래 갈 사이나요' : sub.overall >= 48 ? '맞출 수 있는 사이나요' : '한쪽이 많이 참아야 하는 사이나요', '네 칸을 바탕으로 가중해 낸 값 (단순 평균 아님)', '/100') + partsHtml +
        scenes('네 칸이 말하는 것', sub.parts.map(function (p) {
          var tm = b.temp[p.key] || { hi: '', lo: '' };
          return { k: p.name, q: p.score + '도', a: p.name + '은 ' + p.desc + ' 칸이에요. ' + (p.score >= 60 ? tm.hi : tm.lo) };
        })) +
        P('점수가 높다고 좋은 관계는 아니고, 약한 쪽은 ' + worstP.name + '이에요. 그 칸(' + worstP.score + '도)만 말로 채우면 나머지가 따라와요.') +
        shareBox('네 칸 중에 제일 약한 칸이 이 관계의 답이에요.') +
        evToggle(c, '일간 관계·일지 합충·오행 보완·바라는 것 보완 네 칸을 각각 점수로 쟀어요.');
      out.push(v40Ch(6, tocTitle(b, 6), '네 칸으로 나눠 본 두 사람 · ' + sub.overall + '도', body6));
    } else {
      var body6n = P('상대 생일이 없으면 두 사람 사이 점수는 만들지 않을게요. 대신 이쪽 마음이 오르고 식는 네 칸을 스스로 점검해 보세요.') +
        grid([['오를 때', '먼저 연락이 나가는지'], ['식을 때', '답장 시간을 재는지'], ['지킬 때', '내 하루를 지키는지'], ['바랄 때', '그 사람에게 바라는 걸 말로 했는지']]) +
        shareBox('마음이 오르고 식는 건 상대가 정하지 않아요. 내 하루가 먼저 정해요.') +
        evToggle(c, '일주와 필요한 오행, 원국 안의 부딪힘을 보았어요.');
      out.push(v40Ch(6, withP ? tocTitle(b, 6) : '만나기 전 네 칸 점검표', '상대 생일 없이 보는 이쪽의 네 칸', body6n));
    }

    /* 07 그냥 바쁜 걸까 */
    var sigs = pickN(b.sig, c.seed + 47, 3);
    var V7I = ['그 사람이 답을 늦게 하는 걸 마음이 식었다고 단정하기 전에, 이 셋만 봐요.', '답이 늦을 때 마음이 식은 건지 바쁜 건지 가르는 건 이 셋이에요.', '그 사람이 늦는 방식만 봐도 바쁜 건지 식은 건지 갈라져요.'];
    var V7C = ['셋 중 두 가지 이상이 한 달 넘게 이어지면 그건 바쁜 게 아니에요. 질문을 늘리지 말고 한 번만 물어보고 나머지는 내려놓아요.', '셋 중 둘이 한 달 넘게 겹치면 바쁜 게 아니라 마음이 멀어진 거예요. 그때는 묻지 말고 한 번만 확인해요.', '둘 이상이 한 달을 넘기면 그건 바쁜 게 아니에요. 한 번 묻고 답이 없으면 내려놓아요.'];
    var body7 = P(pick(V7I, c.seed + 47)) +
      typeCards('신호', sigs.map(function (x) { return { n: x.n, e1: '보이는 모습', a: x.a, e2: '그때 할 일', f: x.f }; })) +
      P(pick(V7C, c.seed + 49)) +
      shareBox('바쁜 사람은 날짜를 주고, 식은 사람은 다음을 말하지 않아요.') +
      evToggle(c, '일지와 월지의 합충, 그리고 상대 원국과의 관계로 신호를 골랐어요.');
    out.push(v40Ch(7, tocTitle(b, 7), b.sigSub, body7));

    /* 08 끝까지 갈 수 있을까 */
    var v8 = withP && sub ? (c.pct >= 60 ? '지금 ' + c.pct + '도면 갈 수 있어요. 조건은 하나예요. ' + sub.worst.name + ' 쪽을 말로 달래 주는 거예요.' : '솔직히 ' + c.pct + '도는 반반이에요. 지금 방식 그대로면 오래 붙어 있다가 조용히 끝나요. ' + sub.worst.name + ' 쪽부터 말로 꺼내야 해요.') :
      '상대 생일이 없으면 끝까지를 단정할 수는 없어요. 다만 ' + (c.pro.singang && c.pro.singang.level === '신약' ? '내 힘이 약한 편이라 혼자 오래 버티기보다 곁에서 채워 주는 사람이 있을 때 오래 가요.' : SP_PLAIN[topSp(c)] + '이 강한 편이라, 그쪽으로 먼저 다가가면 오래 가요.');
    var body8 = P(v8) +
      P(withP && sub ? '다음번 다툼이 생기면 ' + sub.worst.name + ' 쪽을 먼저 꺼내 보세요. 편한 걸 사랑이라고 부르지 않는 것부터요.' : '다음에 마음이 움직이면 그날 안에 한 문장으로 말해 보세요. 편한 걸 사랑이라고 부르지 않는 것부터요.') +
      shareBox('답은 하나예요. 불편한 말을 그날 꺼내는 거예요.') +
      evToggle(c, '궁합 총점과 네 칸 점수, 지금 관계 상태를 함께 보았어요.');
    out.push(v40Ch(8, tocTitle(b, 8), '오래 가는 건 감정이 아니라 말의 차례예요', body8));

    /* 09 관계를 바꾸는 한마디 */
    var lines = pickN(L_LINES, c.seed + 53, 3);
    var V9I = ['지금 상황에 맞는 문장 하나만 골라서, 다투기 전에 꺼내요.', '다툰 뒤에 꺼내면 비난이 되고 다투기 전에 꺼내면 부탁이 돼요. 아래 셋 중 하나만 골라요.', '말이 길어지면 상대는 내용보다 말투에 먼저 걸려요. 아래 셋 중 하나만 짧게 꺼내요.'];
    var V9W = ['밤 열두 시가 넘으면 판단력이 같이 잠들어요. 그때 쓴 문장은 열에 아홉이 후회로 남아요.', '밤에 쓴 긴 문자는 아침에 다시 읽어 보세요. 열에 아홉은 안 보내도 될 말이에요.', '위험한 때는 밤 열두 시가 넘은 뒤예요. 그때는 결정하지 말고 날짜만 적어 두세요.'];
    var body9 = P(pick(V9I, c.seed + 53)) +
      lines.map(pull).join('') +
      P(pick(V9W, c.seed + 55)) +
      shareBox('말은 사과가 아니라 인정이에요. 짐작했다는 걸 인정하는 한 문장이면 돼요.') +
      evToggle(c, '질문의 종류와 원국의 합·충, 지금 달의 흐름을 기준으로 문장을 골랐어요.');
    out.push(v40Ch(9, tocTitle(b, 9), '상황마다 꺼내면 잘 통하는 문장 셋', body9));

    /* 10 마음이 움직이는 달력 */
    out.push(calChapter(c, b, 'love', 10, tocTitle(b, 10), b.calSub, b.calLead));

    /* 11 10년 */
    out.push(dwChapter(c, b, 'love', 11, tocTitle(b, 11), b.dwSub));

    /* 12 */
    out.push(lastChapter(c, b, 'love', S));
    return out;
  }
  /* ---------- 솔로 연애운 (v44) — 상대·답장·다툼 전제를 쓰지 않는다 ---------- */
  function loveSoloPaid(c, S) {
    var b = B.love, so = b.solo, out = [], sp = S.sp, spKey = topSp(c);
    function tt(no) { return so.toc[no - 5]; }
    /* 05 내가 숨기는 한 가지 */
    var hi = Math.abs(c.seed + 5) % b.hideNo.say.length;
    var say = b.hideNo.say[hi], why = b.hideNo.why[hi];
    var body5 = P('인연이 아직 안 왔다는 말보다 먼저 볼 게 있어요. 바로 이쪽이 숨기는 말이에요.') + scenes('숨기는 것의 세 얼굴', [
      { k: '숨기는 말', q: say, a: why },
      { k: '숨기는 때', q: '괜찮다는 말로 끝내는 밤', a: '“괜찮아요”로 끝내면 그 마음을 아무도 몰라요. 그날 한 번은 “조금 서운했어요”를 짧게 말해 보세요.' },
      { k: '물어보는 법', q: '마음이 닫히기 전에 나에게 묻는 순간', a: '“왜?”보다 “언제부터 그랬어요?”라고 나에게 한 번 물어보세요. 이유보다 시작점이 먼저예요.' }
    ]) + shareBox(so.share[0]) + evToggle(c, '일주와 인성·관성의 개수, 빈 오행으로 마음의 차례를 보았어요.');
    out.push(v40Ch(5, tt(5)[1], tt(5)[2], body5));

    /* 06 내 마음 네 칸 점검표 */
    var body6 = P('인연이 올 때를 재는 대신, 오를 때와 식을 때, 지킬 때와 열 때 네 가지로 내 마음을 먼저 재 볼게요.') +
      grid([['오를 때', '먼저 안부를 건네는지'], ['식을 때', '연락 시간을 재는지'], ['지킬 때', '내 하루를 지키는지'], ['열 때', '마음이 움직이면 표현하는지']]) +
      shareBox(so.share[1]) + evToggle(c, '일주와 필요한 오행, 원국 안의 부딪힘을 보았어요.');
    out.push(v40Ch(6, tt(6)[1], tt(6)[2], body6));

    /* 07 설레는 건지, 그냥 외로운 건지 */
    var sigs = pickN(so.sig, c.seed + 47, 3);
    var body7 = P(pick(so.sigIntro, c.seed + 47)) +
      typeCards('신호', sigs.map(function (x) { return { n: x.n, e1: '나타나는 모습', a: x.a, e2: '그때 할 일', f: x.f }; })) +
      P(pick(so.sigOutro, c.seed + 49)) +
      shareBox(so.share[2]) + evToggle(c, '일지와 월지의 흐름, 빈 오행으로 설렘과 외로움을 갈랐어요.');
    out.push(v40Ch(7, tt(7)[1], tt(7)[2], body7));

    /* 08 오래 가는 인연의 모양 */
    var weak = c.pro.singang && c.pro.singang.level === '신약';
    var v8 = '아직 만나지 않았어도 오래 가는 인연의 모양은 정해져 있어요. 한쪽만 애쓰지 않고 서로 말을 꺼낼 수 있어야 해요. ' +
      (weak ? '다만 내 힘이 약한 편이라 혼자 오래 버티기보다 곁에서 채워 주는 사람이 있을 때 오래 가요.'
        : '다만 ' + SP_PLAIN[spKey] + '이 강한 편이라, 그쪽으로 먼저 다가가면 오래 가요.');
    var body8 = P(v8) +
      P('다음에 마음이 움직이면 그날 안에 한 문장으로 말해 보세요. 편한 걸 사랑이라고 부르지 않는 것부터요.') +
      shareBox(so.share[3]) + evToggle(c, '오행의 빈자리와 일주, 지금 달의 흐름을 함께 보았어요.');
    out.push(v40Ch(8, tt(8)[1], tt(8)[2], body8));

    /* 09 인연을 부르는 한마디 */
    var lines = pickN(so.lines, c.seed + 53, 3);
    var body9 = P(pick(so.linesIntro, c.seed + 53)) +
      lines.map(pull).join('') +
      P(pick(so.linesWarn, c.seed + 55)) +
      shareBox(so.share[4]) + evToggle(c, '질문의 종류와 원국의 합·충, 지금 달의 흐름을 기준으로 문장을 골랐어요.');
    out.push(v40Ch(9, tt(9)[1], tt(9)[2], body9));

    /* 10 달력 */
    out.push(calChapter(c, b, 'love', 10, tocTitle(b, 10), b.calSub, b.calLead));
    /* 11 10년 */
    out.push(dwChapter(c, b, 'love', 11, tocTitle(b, 11), b.dwSub));
    /* 12 */
    out.push(lastChapter(c, b, 'love', S));
    return out;
  }

  /* ---------- 인간관계 ---------- */
  var R_LINES = [
    '“방금 그 말, 잘 들으려고 했는데 내 말이 길었어요. 미안해요.”',
    '“그 말은 나중에 다시 들을게요. 지금은 내가 정리 좀 하고요.”',
    '“오늘은 여기까지 하는 게 우리 둘 다 편할 것 같아요.”',
    '“다음에 한 번 더 이야기해도 될까요? 지금은 제가 정리가 안 됐어요.”',
    '“나는 말이 늦어요. 대신 오늘 꺼내는 말은 오래 생각한 거예요.”',
    '“이번 부탁은 어려워요. 대신 다른 건 도와드릴게요.”',
    '“그 말은 나한테는 조금 세게 들렸어요. 그렇게 말한 뜻이 뭐였어요?”'
  ];
  function relationPaid(c, S) {
    var b = B.relation, sp = S.sp, card = S.card, out = [];
    var spKey = topSp(c);
    /* 05 나를 살리는 사람 */
    var good = b.good[S.lackKey] || b.good.to;
    var mid = (sp.gwan >= 1) ? b.midA : b.midB;
    var bad = b.tiring[spKey];
    var v5 = '당신을 살리는 사람은 조건이 아니라, 말을 꺼내기 전에 먼저 “무슨 일 있어요?” 하고 물어 주는 사람이에요.';
    var radar = '<div class="v29-radar">' +
      '<div class="rd-row is-good"><span class="rd-k">곁에 두면 든든한 사람</span><b>' + good + '</b></div>' +
      '<div class="rd-row"><span class="rd-k">반 걸음 거리를 두면 편한 사람</span><b>' + mid + '</b></div>' +
      '<div class="rd-row is-bad"><span class="rd-k">한 걸음 더 가까워지면 닳는 사람</span><b>' + bad + '</b></div></div>';
    var body5 = P(v5) + radar +
      scenes('그 사람을 알아보는 세 장면', [
        { k: '“괜찮아요” 하는 순간', q: '괜찮다는 말 뒤를 한 번 더 묻는 마음', a: '든든한 사람은 그 말을 그대로 믿지 않아요. “진짜 괜찮아요? 한 번만 더 물어볼게요.” 두 번째 질문을 해 주는 쪽이 곁에 남아요.' },
        { k: '거절해야 할 때', q: '거절 한마디에 사람이 갈리는 순간', a: '닳는 사람은 거절하면 “너 요즘 변했네”라고 해요. 든든한 사람은 “바쁘면 못 해도 돼”라고 해요.' },
        { k: '당신이 잘됐을 때', q: '좋은 일이 생긴 날 누가 먼저 웃는지 보는 순간', a: '당신이 잘될 때 누가 더 늦게 웃는지 보세요. 든든한 사람은 박수부터 치고 닳는 사람은 비교부터 해요.' }
      ]) +
      listBlock(pickN(['제일 힘든 한 사람과의 거리부터 조금씩 조절해 보세요.', '약속의 빈도를 줄이고, 그래도 찾으면 바쁜 날을 골라 짧게 답해 주세요.', '든든한 사람에게는 당신이 먼저 안부를 물어보세요.', '만나고 나서 하루가 비는 사람은 한 달에 한 번만 보세요.', '고맙다는 말을 자주 하는 사람을 곁에 두세요.'], c.seed + 55, 2)) +
      shareBox('당신을 살리는 사람은 말보다 먼저 곁에 와 주는 사람이에요.') +
      evToggle(c, '비겁·식상·관성·인성의 균형과 빈 오행으로 사람의 자리를 보았어요.');
    out.push(v40Ch(5, tocTitle(b, 5), b.radarSub, body5));

    /* 06 사람이 머무는 곳 */
    var indok = b.indok[spKey];
    var indokPct = Math.max(22, Math.min(96, Math.round(34 + sp.inp * 12 + sp.gwan * 3 + S.guin.length * 7 + (c.mask - 50) * 0.2)));
    var body6 = U.gaugeHtml(indokPct, '사람이 머무는 힘 · ' + indok, '받아 주는 힘·지키는 힘·손을 잡아 주는 자리·사람들이 보는 자리를 합산', '/100') +
      P('사람이 당신 곁에서 편안해지는 데서 인덕이 생겨요. 지금 받아 주는 힘 ' + sp.inp + ', 지키는 힘 ' + sp.gwan + ', 표현하는 힘 ' + sp.sik + '이라 그 셈이 ' + indokPct + '점이에요.') +
      '<p class="v29-block-k">당신 곁에 남는 사람 셋</p>' +
      '<ol class="v29-top3">' + pickN([
        ['말을 끝까지 듣고 다른 데 옮기지 않는 사람', '당신이 한 말이 그 사람 입에서 다른 곳으로 나가지 않아요. 그 한 가지면 충분해요.'],
        ['지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람', '해결해 주지 않아도 돼요. 곁에 있어 주는 것만으로 마음이 채워져요.'],
        ['당신이 싫다고 할 때 한 걸음 물러서 주는 사람', '거절을 들어 주는 사람은 오래 남아요.'],
        ['당신이 잘됐을 때 제일 먼저 박수 쳐 주는 사람', '비교하지 않고 같이 기뻐해 주는 사람은 드물어요.'],
        ['당신이 말을 안 해도 한 번 더 물어봐 주는 사람', '괜찮다는 말을 그대로 믿지 않는 사람이 오래 남아요.']
      ], c.seed + 57, 3).map(function (it, i) { return '<li><span class="t3-no">' + (i + 1) + '</span><div><b>' + it[0] + '</b><p>' + it[1] + '</p></div></li>'; }).join('') +
      '</ol>' +
      grid([['사람들이 보는 얼굴', U.OUTER_SHORT && c.maskLv ? U.OUTER_SHORT[c.maskLv.key] : '차분한 사람'], ['가까운 사이의 얼굴', (C.INNER_SHORT && C.INNER_SHORT[E.typeIndex(c.sj)]) || '차분한 사람'], ['사람이 머무는 힘', indokPct + '점']]) +
      shareBox('인덕은 사람을 많이 아는 게 아니라 곁에 있는 사람이 편안한 데서 생겨요.') +
      evToggle(c, '인성·관성·식상의 세력과 가면 점수, 귀인 자리를 합산했어요.');
    out.push(v40Ch(6, tocTitle(b, 6), '인덕 점수 · ' + indokPct + '점', body6));

    /* 07 거리 둘 신호 */
    var ds = pickN(b.dist, c.seed + 59, 3);
    var body7 = P(pick(['거리를 두라는 말은 화를 내라는 게 아니에요. 아래 셋 중 하나가 반복해서 보이면 약속의 빈도부터 줄이세요.', '사람을 끊으라는 말이 아니에요. 아래 셋 중 하나가 보이면 약속의 빈도만 줄여 보세요.', '아래 셋 중 하나가 반복해서 보이면 그 사람이 나빠서가 아니라 내가 지치기 전에 거리를 두라는 신호예요.'], c.seed + 58)) +
      typeCards('신호', ds.map(function (x) { return { n: x.n, e1: '보이는 모습', a: x.a, e2: '거리 두는 법', f: x.f }; })) +
      shareBox('거리를 두는 건 화내는 게 아니라 약속의 빈도를 줄이는 거예요.') +
      evToggle(c, '비겁·관성의 개수와 일지 합충으로 사람 사이의 선을 보았어요.');
    out.push(v40Ch(7, tocTitle(b, 7), b.distSub, body7));

    /* 08 피해야 할 유형 */
    var av = pickN(b.avoid, c.seed + 61, 3);
    var body8 = P(pick(['셋 다 처음에는 다정하게 다가와요. 세 번째 만남에서 본모습이 보여요. 그때가 거리를 정할 때예요.', '아래 셋은 첫 만남에서 절대 티가 안 나요. 세 번째 만남에서 본모습이 드러나요.', '처음에는 다 좋게 보여요. 아래 셋 중 하나가 보이면 세 번째 만남에서 거리를 정하세요.'], c.seed + 60)) +
      typeCards('유형', av.map(function (x) { return { n: x.n, e1: '본모습', a: x.a, e2: '거리 두는 법', f: x.f }; })) +
      shareBox('처음 만난 날보다 세 번째 만남을 기억하세요.') +
      evToggle(c, '비겁·식상·관성·인성의 분포와 원국의 신살로 유형을 골랐어요.');
    out.push(v40Ch(8, tocTitle(b, 8), b.avoidSub, body8));

    /* 09 의외의 손길 */
    var g = S.guin.length ? S.guin[0] : null;
    var POS_PLAIN = { '년지': '어릴 적', '월지': '일하는', '일지': '나와 짝이 되는', '시지': '앞날' };
    var gAt = g && g.at ? g.at.map(function (a) { return POS_PLAIN[a] || '가까운'; }).join(' 쪽과 ') + ' 쪽' : '가까운 곳';
    var gPlace = b.guinPlace[c.lack] || '가까운 자리';
    var gPlain = g ? (b.guinKind[g.name] || '막힐 때 손을 잡아 주는 자리예요.') : '눈에 띄는 자리는 아니어도 반복해서 보는 자리에서 사람이 남아요.';
    var gSub09 = '평소 눈여겨보지 않던 자리';
    var body9 = P('당신에게 손을 잡아 주는 사람은 ' + gPlace + '에서 평소 눈여겨보지 않던 얼굴로 와요. 첫인상으로 재단하지 말고 두 번째 인상까지 봐 주세요.') +
      P(g ? '그 힘은 ' + gAt + '에 서 있어요. ' + gPlain + ' 그 사람은 내게 유리한 사람이 아니라, 내가 지칠 때 조용히 곁에 앉아 주는 사람이에요.' : '눈에 띄는 자리는 없어도 말을 잘 들어 줄 때 사람이 머물러요.') +
      grid([['알아보는 신호', '당신 말을 끝까지 듣고 되묻는 사람'], ['두 번째 인상', '첫인상보다 두 번째가 편한 사람']]) +
      shareBox('손을 잡아 주는 사람은 찾는 게 아니라, 당신이 말을 잘 들어 줄 때 그 자리에 머물러요.') +
      evToggle(c, '귀인 자리와 빈 오행, 사람이 오는 자리를 함께 보았어요.');
    out.push(v40Ch(9, tocTitle(b, 9), gSub09, body9));

    /* 10 달력 */
    out.push(calChapter(c, b, 'relation', 10, tocTitle(b, 10), b.calSub, b.calLead));
    /* 11 10년 */
    out.push(dwChapter(c, b, 'relation', 11, tocTitle(b, 11), b.dwSub));
    /* 12 */
    out.push(lastChapter(c, b, 'relation', S));
    return out;
  }

  /* ---------- 궁합 ---------- */
  function mParts(c) {
    var sub = C.v31 && C.v31.matchSub ? C.v31.matchSub(c) : null;
    if (sub) return sub;
    var rels = relList(c), hap = rels.filter(function (r) { return r.pol === 'hap'; }).length, chung = rels.filter(function (r) { return r.pol !== 'hap'; }).length;
    var sp = c.pro.sipseong;
    var parts = [
      { key: 'ilgan', name: '중심', score: Math.max(22, Math.min(92, 58 + (c.pro.singang.score - 50) * 0.2 - chung * 5)), desc: '두 사람의 중심이 서로 밀어 주는지 누르는지' },
      { key: 'ilji', name: '같이 있는 시간', score: Math.max(22, Math.min(92, 56 + hap * 12 - chung * 10)), desc: '매일 같이 있을 때 편한지 부딪히는지' },
      { key: 'ohaeng', name: '서로 못 해 주는 일', score: Math.max(22, Math.min(92, 44 + (c.oc[c.lack] === 0 ? 10 : 18) + sp.inp * 4)), desc: '한 사람이 못하는 일을 다른 사람이 대신 해 주는지' },
      { key: 'yongsin', name: '서로 바라는 것', score: Math.max(22, Math.min(92, 50 + sp.jae * 4 + sp.inp * 3)), desc: '각자 바라는 것을 상대가 해 주는지' }
    ];
    var sorted = parts.slice().sort(function (a, b) { return b.score - a.score; });
    return { parts: parts, sorted: sorted, best: sorted[0], worst: sorted[sorted.length - 1], overall: Math.round((parts[0].score + parts[1].score + parts[2].score + parts[3].score) / 4), rel: null, dayHap: 0, dayChung: 0, dayOther: 0 };
  }
  function matchPaid(c, S) {
    var b = B.match, out = [], withP = c.hasPartner, pn = c.pLabel || '그 사람', pc = S.pcard;
    var parts = mParts(c);
    var lows = parts.parts.slice().sort(function (a, b2) { return a.score - b2.score; }).slice(0, 3);
    function confOf(p) { var x = b.conf[p.key] || b.conf.ilgan; return { k: x.k, q: x.q, a: x.a.replace('{score}', p.score) }; }

    /* 05 부딪히는 지점 */
    var sc5 = lows.map(function (p) { return confOf(p); });
    var v5 = '부딪히는 지점은 늘 같은 차례야. 가장 약한 칸은 점수 ' + parts.worst.score + '도야. 같은 말을 해도 차례가 다르면 싸움이 돼.';
    var body5 = P(v5) + scenes('부딪히는 세 자리', sc5) +
      (withP ? grid([['가장 단단한 칸', parts.best.name + ' ' + parts.best.score + '도'], ['가장 약한 칸', parts.worst.name + ' ' + parts.worst.score + '도'], ['궁합', c.pct + ' /100'], ['두 사람 관계', c.relLabel ? c.relLabel[0] : '']]) : '') +
      P(pick(['셋 중에 제일 자주 나오는 것 하나만 골라. 셋 다 고치려고 하면 둘 다 지쳐.', '셋 다 고치려면 둘 다 먼저 지쳐. 제일 자주 나오는 하나부터 손봐.', '위 셋 중에 제일 자주 터지는 것 하나만 기억해 둬.'], c.seed + 42)) +
      shareBox('이 둘의 화해는 말이 아니라 밥 한 끼야.') +
      evToggle(c, '궁합 네 칸 점수와 일지·일간의 관계, 월운을 겹쳐 부딪힘의 차례를 뽑았어.');
    out.push(v40Ch(5, tocTitle(b, 5), b.conflictSub, body5));

    /* 06 네 갈래 */
    var s6 = withP ? parts.overall + '도 · ' + parts.worst.name + '이 가장 약하고 ' + parts.best.name + '이 가장 단단해' : parts.worst.name + '이 가장 약하고 ' + parts.best.name + '이 가장 단단해';
    var v6 = withP ? '둘 사이를 네 칸으로 나눠 재면 ' + parts.parts.map(function (p) { return p.name + ' ' + p.score + '도'; }).join(', ') + '야.' :
      '상대 생일을 안 넣었으니 점수는 이쪽 결만 볼게. 이쪽 결로 보면 ' + parts.worst.name + ' 칸이 ' + parts.worst.score + '도로 가장 낮아.';
    /* v50 — 총점은 네 칸의 단순 평균이 아니라는 사실을 밝힌다 */
    if (withP) v6 += ' 큰 숫자 ' + parts.overall + '도는 이 네 칸을 그대로 더해 나눈 평균이 아니라, 네 칸을 바탕으로 두 사주 사이의 합·충과 오행 보완을 함께 가중해 낸 궁합 점수야. 05장에 나온 궁합 점수와 같은 값이야.';
    var FOUR_MSG = {
      ilgan: { hi: '말투가 잘 통해. 짧게 말해도 알아들어.', mid: '결론 전에 “나 지금 예민해”를 먼저 꺼내는 연습을 해.', lo: '한 사람은 결론부터, 한 사람은 말투부터 걸려. 결론 전에 한 문장 먼저 꺼내.' },
      ilji: { hi: '같이 붙어 있어도 편해. 같은 공간에서 각자 일을 해도 괜찮아.', mid: '십 분씩 각자 시간을 두고 다시 만나면 부딪힘이 줄어.', lo: '같이 오래 있으면 부딪혀. 십 분씩 각자 시간을 두고 다시 만나.' },
      ohaeng: { hi: '서로 못 하는 걸 정확히 채워 줘. 이쪽이 못 하는 건 저쪽이 해.', mid: '서로 못 하는 건 각자 하나씩 맡아 두면 서운함이 줄어.', lo: '서로 못 하는 걸 당연하게 여기기 쉬워. 내가 못 하는 것부터 서로 적어 보게.' },
      yongsin: { hi: '바라는 게 잘 맞아. 굳이 말 안 해도 챙겨 줘.', mid: '“나는 이게 필요해”를 한 문장으로 말해 두면 편해져.', lo: '“나는 이게 필요해”를 한 문장으로 바꿔 말해. 말 안 하면 평생 몰라.' }
    };
    var body6 = P(v6) + (withP ? U.gaugeHtml(Math.max(20, Math.min(96, parts.overall)), parts.overall >= 65 ? '오래 갈 결' : parts.overall >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '네 칸을 바탕으로 가중해 낸 값 (단순 평균 아님)', '/100') : '') +
      grid(parts.parts.map(function (p) { return [p.name, p.score + '도']; })) +
      scenes('네 칸이 말하는 것', parts.parts.map(function (p) {
        var fm = FOUR_MSG[p.key] || FOUR_MSG.ilgan;
        var lv = p.score >= 70 ? 'hi' : p.score >= 50 ? 'mid' : 'lo';
        return { k: p.name, q: p.score + '도', a: p.name + '은 ' + p.desc + ' 칸이야. ' + fm[lv] };
      })) +
      P('점수가 높다고 좋은 궁합은 아니고, 약한 쪽은 ' + parts.worst.name + '이야. 그 칸만 말로 채우면 나머지가 따라와.') +
      shareBox('네 칸 중에 제일 약한 칸이 둘의 답이야.') +
      evToggle(c, '궁합 4대 하위 점수 = 일간 관계·일지 합충·오행 보완·바라는 것 보완.');
    out.push(v40Ch(6, tocTitle(b, 6), s6, body6));

    /* 07 말하지 않는 것 */
    var hid = Math.abs(c.seed + 67) % b.hide.say.length;
    var say7 = b.hide.say[hid], why7 = b.hide.why[hid];
    var v7 = withP && pc ? ('상대는 ' + pc.p + '. 그래서 말하지 않고 알아주길 기다리다가, 못 알아듣면 혼자 결론을 내. 너는 말을 아끼는 쪽이라, 둘이 서로 짐작만 하면 같은 곳에서 또 부딪혀.') :
      '상대 생일이 없으니 이 장은 네가 말하지 않는 것으로 대신할게. 너는 말을 아끼고 혼자 결론을 내는 편이라, 짐작만 하면 같은 곳에서 또 부딪혀.';
    var body7 = P(v7) + scenes('말하지 않는 것의 세 얼굴', [
      { k: '숨기는 말', q: say7, a: why7 },
      { k: '물어보는 법', q: '이유보다 시작점부터 물어보는 게 답인 순간', a: '이유를 캐묻지 말고 언제부터 그랬는지 시점부터 물어 봐. 그렇게 물으면 대화가 길어져.' },
      { k: '숨기는 때', q: '대화를 꺼내는 날일수록 더 닫히는 밤', a: '캐묻는 날에는 더 닫혀. 그런 날은 질문을 미루고 다음 날 한 가지만 물어.' }
    ]) +
      shareBox('말하지 않은 건 짐작하지 말고 한 번 물어봐. 짐작은 대개 틀려.') +
      evToggle(c, withP ? '두 사람의 일주·일간과 관성·인성의 개수를 맞대어 보았어.' : '일주와 관성·인성 개수로 숨기는 차례를 보았어.');
    out.push(v40Ch(7, tocTitle(b, 7), b.hideSub, body7));

    /* 08 생활 궁합 */
    var spParts = parts.parts;
    var moneyS = Math.max(24, Math.min(94, Math.round(spParts[2].score * 0.5 + spParts[3].score * 0.5)));
    var timeS = Math.max(24, Math.min(94, Math.round(spParts[1].score * 0.6 + spParts[0].score * 0.4)));
    var famS = Math.max(24, Math.min(94, Math.round(spParts[0].score * 0.5 + spParts[2].score * 0.5 - (S.sp.gwan >= 2 ? 4 : 0))));
    var talkS = Math.max(24, Math.min(94, Math.round(spParts[0].score * 0.6 + spParts[3].score * 0.4)));
    var lifeItems = [{ n: '돈', s: moneyS, d: b.life.money }, { n: '시간', s: timeS, d: b.life.time }, { n: '가족', s: famS, d: b.life.fam }, { n: '대화', s: talkS, d: b.life.talk }];
    var lowLife = lifeItems.slice().sort(function (a, b2) { return a.s - b2.s; });
    var v8 = '관계를 오래 가게 하는 건 감정이 아니라 생활의 겹침이야. 돈 ' + moneyS + '도, 시간 ' + timeS + '도, 가족 ' + famS + '도, 대화 ' + talkS + '도야. 가장 낮게 나온 건 ' + lowLife[0].n + ' ' + lowLife[0].s + '도야.';
    var body8 = P(v8) + grid(lifeItems.map(function (x) { return [x.n, x.s + ' /100']; })) +
      scenes('생활 네 칸', lowLife.slice(0, 2).map(function (x, i) {
        return { k: x.n, q: x.s + '/100', a: (i === 0 ? '제일 낮은 칸은 ' : '그다음 낮은 칸은 ') + x.n + ' ' + x.s + '도야. ' + x.d };
      })) +
      shareBox('생활의 겹침을 숫자로 말하면 둘 다 안 흔들려.') +
      evToggle(c, '궁합 네 칸 점수와 비겁·관성의 개수로 생활 항목을 나눠 보았어.');
    out.push(v40Ch(8, tocTitle(b, 8), '돈·시간·가족·대화, 낮은 칸부터', body8));

    /* 09 결혼으로 갈 수 있나 */
    /* 09 결혼으로 갈 수 있나 — v50: 화면의 궁합 점수(c.pct) 하나, 임계값 60 (12장 판정·부적 추천과 동일) */
    var matchPct = (withP && typeof c.pct === 'number') ? c.pct : 50;
    var s9 = matchPct >= 60 ? '조건 하나만 바꾸면 갈 수 있어' : '반반이야 — 바꿔야 갈 수 있어';
    var v9 = withP ? (matchPct >= 60 ? b.marryYes.replace('가장 약한 자리를', parts.worst.name + '을') : b.marryNo.replace('가장 약한 자리를', parts.worst.name + '을')) : b.marryNoP;
    var body9 = P(v9) + listBlock(pickN(b.marryCond, c.seed + 44, 2)) +
      P('제일 약한 칸은 ' + parts.worst.score + '도야. ' + parts.worst.name + '을 말로 채우지 못하면 혼인 얘기는 나중에 꺼내도 늦지 않아.') +
      shareBox('혼인은 감정의 크기가 아니라, 불편한 말을 꺼내는 용기로 정해져.') +
      evToggle(c, '궁합 총점과 네 칸 하위 점수, 두 사람의 관계 상태를 함께 보았어.');
    out.push(v40Ch(9, tocTitle(b, 9), s9, body9));

    /* 10 달력 */
    out.push(calChapter(c, b, 'match', 10, tocTitle(b, 10), b.calSub, b.calLead));
    /* 11 10년 */
    out.push(dwChapter(c, b, 'match', 11, tocTitle(b, 11), b.dwSub));
    /* 12 */
    out.push(lastChapter(c, b, 'match', S));
    return out;
  }
  /* ---------- 신년운세 ---------- */
  var N_YEAR_OF = {
    good: '움직이는 쪽에서 일이 풀려요.',
    mid: '버티면서 정리하는 쪽이 남아요.',
    low: '지키는 데 집중하는 쪽이 맞아요.'
  };
  function starOfScore(score) {
    return score >= 64 ? 5 : score >= 54 ? 4 : score > 48 ? 3 : score >= 40 ? 2 : 1;
  }
  /* v50 — 별점을 순위가 아니라 점수 밴드로: 같은 점수는 항상 같은 별 (64/54/48/40 컷) */
  function gradeRows(months) {
    return months.map(function (m) {
      return { m: m.m, score: m.score, sip: m.sipseong, star: starOfScore(m.score) };
    });
  }
  function nStars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function gradeChapter(c, b, no, rows, title, sub) {
    var usedMsg = c.__v40gradeMsg || (c.__v40gradeMsg = {});
    var usedSip = c.__v40gradeSip || (c.__v40gradeSip = {});
    var sipKeys = Object.keys(SIP40.newyear), sips = sipKeys.map(function (k) { return SIP40.newyear[k]; });
    function takeSip(pref) {
      if (pref && !usedSip[pref]) { usedSip[pref] = 1; return pref; }
      for (var i = 0; i < sips.length; i++) if (!usedSip[sips[i]]) { usedSip[sips[i]] = 1; return sips[i]; }
      return sips[0];
    }
    var half = no === 6 ? '상반기' : '하반기';
    var html = '<div class="v29-grade">' + rows.map(function (x) {
      var jar = (b.gradeMsg[x.star] || b.gradeMsg[3]).slice();
      var pickMsg = '', si = 0;
      for (var t = 0; t < jar.length; t++) {
        var cand = jar[(x.m + t) % jar.length];
        if (!usedMsg[cand]) { pickMsg = cand; usedMsg[cand] = 1; break; }
      }
      if (!pickMsg) { pickMsg = jar[x.m % jar.length]; }
      var sipPh = takeSip(SIP40.newyear[x.sip]);
      var msg = pickMsg + ' — ' + sipPh + '이에요.';
      return '<div class="vg-row is-s' + x.star + '"><div class="vg-top"><span class="vg-m">' + x.m + '월</span><span class="vg-st">' + nStars(x.star) + '</span><em class="vg-score">' + x.score + '</em></div>' + '<p class="vg-msg">' + msg + '</p></div>';
    }).join('') + '</div>';
    /* v44 — 표는 달(월) 순서라 ‘맨 윗줄이 제일 좋은 달’은 거짓이었다: 별 개수 기준으로 설명 */
    var v = no === 6 ? '상반기 표예요. 별이 많을수록 좋은 달이고, 별이 적을수록 조심할 달이에요. 별이 네 개 이상인 달에 미뤄 둔 결정을 꺼내고, 별이 적은 달에는 큰 지출을 미뤄 두세요.' : '하반기 표예요. 별이 많은 달부터 차례로 움직이고, 별이 적은 달은 새 약속을 잡지 마세요. 별이 넷 이상인 달에 이직·이사·시험을 걸어 보세요.';
    var cap = no === 6 ? '별점은 점수 구간으로 매긴 거예요. 64점 이상이 별 다섯 개, 54점 이상이 네 개, 49점 이상이 세 개, 40점 이상이 두 개, 그 아래가 별 하나예요. 별 두 개 이하(48점 이하)가 가장 조심할 달이고 오른쪽 숫자는 그 달의 흐름 점수예요.' : '오른쪽 숫자가 높을수록 그 달이 잘 풀린다는 뜻이에요. 별 하나가 가장 버티기 힘든 달이고, 별이 많을수록 먼저 움직여요. 같은 점수면 별도 같아요.';
    var sh = no === 6 ? '상반기에는 일이 풀린 달에 움직이고, 닫힌 달에는 정리하세요.' : '하반기에는 새 일을 꺼낼 달과 약속을 미룰 달을 갈라 두세요.';
    var body = P(v) + html + '<p class="tl-cap">' + cap + '</p>' + shareBox(sh) +
      evToggle(c, '2027년 월운을 일지에 대조해 별점과 흐름 점수를 냈어요.');
    return v40Ch(no, title, sub, body);
  }
  function newyearPaid(c, S) {
    var b = B.newyear, sp = S.sp, card = S.card, out = [];
    var months = (c.s27 && c.s27.months) || [];
    var grades = months.length ? gradeRows(months) : [];
    var h1 = grades.slice(0, 6), h2 = grades.slice(6, 12);
    var good27 = (c.s27 && c.s27.good && c.s27.good[0]) || months.slice().sort(function (a, b2) { return b2.score - a.score; })[0];
    var bad27 = (c.s27 && c.s27.bad && c.s27.bad[0]) || months.slice().sort(function (a, b2) { return a.score - b2.score; })[0];
    /* 05 2027년 오는 판 */
    var yrel = E.relation(c.meEl, E.elOfStem(3));
    var NYHEAD = { iget: '새로운 것이 먼저 들어오는 해', igive: '내주는 쪽이 큰 해', ipress: '스스로 눌러야 하는 해', press: '한 번 눌렸다가 다시 서는 해', same: '같은 자리를 반복하기 쉬운 해' };
    var hitPh = NYHEAD[yrel] || '새로운 것이 먼저 들어오는 해';
    var v5 = '2027년은 당신에게 ' + hitPh + '예요. 가장 좋은 달은 아래 달력에서 먼저 볼게요. 지금은 큰 결정을 미루기보다, 남기는 데 집중하세요.';
    var body5 = P(v5) + P(pick(['2027년에 가장 비싸게 붙는 버릇은 “조금 더 준비되면” 하고 시작을 미루는 거예요. 완벽히 준비되길 기다리지 마세요.', '2027년에 제일 비싼 지출은 망설이는 동안 사라진 시간이에요. 날짜를 먼저 적어 두세요.', '2027년은 계획을 더 세우지 마세요. 하나를 이미 시작한 상태로 두는 게 나아요.'], c.seed + 63)) +
      listBlock(pickN(['가장 하고 싶은 것 하나만 종이에 적기', '그 하나의 시작 날짜를 지금 적기', '나머지 계획은 접어 두기', '이번 주 안에 할 수 있는 첫 단계 적기', '포기할 계획을 종이에서 지우기'], c.seed + 64, 2)) +
      shareBox('2027년은 계획을 세우는 데 쓰지 말고 시작 날짜를 적는 데 쓰세요.') +
      evToggle(c, '2027년 해의 천간과 일지의 관계, 월운 흐름을 함께 보았어요.');
    out.push(v40Ch(5, tocTitle(b, 5), b.yearSub, body5));

    /* 06, 07 달력 */
    out.push(gradeChapter(c, b, 6, h1, tocTitle(b, 6), b.gradeSub[0]));
    out.push(gradeChapter(c, b, 7, h2, tocTitle(b, 7), b.gradeSub[1]));

    /* 08 돈과 사람 */
    var jae = sp.jae || 0;
    var moneyLine = jae >= 3 ? b.money.many : jae === 2 ? b.money.mid : jae === 1 ? b.money.few : b.money.none;
    var gPlace = (B.relation.guinPlace[c.lack] || '가까운 자리');
    var body8 = P(moneyLine) +
      P('사람은 ' + gPlace + '에서 자주 보는 얼굴로 들어와요. 2027년은 새로운 사람보다 자주 보는 사람 중에 남을 사람이 있어요.') +
      listBlock(pickN(['들어온 돈은 받은 그달에 묶어 두기', '연말에 남는 건 번 것보다 줄인 것에서 나오기', '새 사람보다 자주 보는 사람에게 한 번 더 안부 전하기', '들어온 돈의 절반은 그날 따로 빼 두기', '한 해에 한 번은 쓴 돈을 종이에 적어 보기'], c.seed + 66, 2)) +
      shareBox('2027년은 벌이보다 남기는 쪽에 힘을 쓰세요.') +
      evToggle(c, '재성·관성의 개수와 2027년 월운의 흐름을 겹쳐 정리했어요.');
    out.push(v40Ch(8, tocTitle(b, 8), b.moneySub, body8));

    /* 09 미는 것과 접는 것 */
    var body9 = pickN([b.push.job, b.push.move, b.push.exam], c.seed + 68, 2).map(function (t) { return P(t); }).join('') +
      P('2027년에 밀 것은 딱 하나예요. 나머지는 접어 두고, 점수가 낮은 달에는 아무것도 새로 시작하지 마세요.') +
      shareBox('2027년은 한 달에 하나씩만 움직여요.') +
      evToggle(c, '2027년 월운의 월별 십성과 점수로 미는 일과 접는 일을 골랐어요.');
    out.push(v40Ch(9, tocTitle(b, 9), b.pushSub, body9));

    /* 10 조심할 유형 */
    var av = pickN(b.avoid, c.seed + 71, 3);
    var body10 = P(pick(['2027년에 당신의 속도를 빼앗는 사람은 아래 셋 중 하나로 먼저 다가와요. 처음에는 다 좋게 말해요.', '아래 셋은 처음에 다 좋게 말해요. 정작 당신의 속도를 빼앗는 건 그 다음이에요.', '2027년에 조심할 사람은 얼굴이 아니라 말투로 먼저 보여요. 아래 셋 중 하나면 거리를 두세요.'], c.seed + 70)) +
      typeCards('유형', av.map(function (x) { return { n: x.n, e1: '보이는 모습', a: x.a, e2: '거리 두는 법', f: x.f }; })) +
      P(pick(['“천천히 해도 돼요”라고 말해 주는 사람을 곁에 두세요. 그 한 마디를 해 주는 사람이 2027년에 당신을 지켜 줘요.', '당신이 서두를 때 “천천히 해도 돼요”라고 말해 주는 사람이 2027년에 당신을 지켜 줘요.', '곁에 두면 좋은 사람은 당신이 지칠 때 “쉬어도 돼요”라고 말해 주는 사람이에요.'], c.seed + 72)) +
      shareBox('2027년은 남의 속도가 아니라 당신의 일정으로 가요.') +
      evToggle(c, '비겁·식상·관성·인성의 분포와 2027년의 달 흐름으로 유형을 골랐어요.');
    out.push(v40Ch(10, tocTitle(b, 10), b.avoidSub, body10));

    /* 11 10년 */
    out.push(dwChapter(c, b, 'newyear', 11, tocTitle(b, 11), b.dwSub));
    /* 12 */
    out.push(lastChapter(c, b, 'newyear', S));
    return out;
  }

  /* ---------------- 계획 캐시 + 라우팅 ---------------- */
  function prep(c) {
    var card = cardOf(c);
    return {
      card: card, tag: '', sp: c.pro.sipseong, pro: c.pro,
      sal: pickSal(c, c.menu), rel: pickRel(c, c.menu),
      salAll: salList(c), relAll: relList(c), guin: guinList(c),
      lackKey: c.lack, manyKey: c.many,
      best: c.win.g1, bad: c.win.bad, bestP: c.win.g1p, badP: c.win.badP,
      g2: c.win.g2, g2P: c.win.g2p, g3: c.win.g3, g3P: c.win.g3p,
      sub: c.hasPartner ? (C.v31 && C.v31.matchSub ? C.v31.matchSub(c) : mParts(c)) : null,
      pcard: c.hasPartner ? cardOfSj(c.partner) : null,
      dir: dir40(c, c.menu)
    };
  }
  function v40Plan(c) {
    if (c.__v40plan) return c.__v40plan;
    var S = prep(c), free = buildFree(c, S), paid;
    if (c.menu === 'wealth') paid = wealthPaid(c, S);
    else if (c.menu === 'love') paid = lovePaid(c, S);
    else if (c.menu === 'relation') paid = relationPaid(c, S);
    else if (c.menu === 'match') paid = matchPaid(c, S);
    else paid = newyearPaid(c, S);
    c.__v40plan = { free: free, paid: paid, S: S };
    return c.__v40plan;
  }

  /* ---------------- 기존 레이어 덮어쓰기 ---------------- */
  var oldFree = C.freeCards, oldPaid = C.paidChapters, oldQA = C.questionAnswer, oldCardLine = C.util.cardLine, oldExpert = C.expertFor;

  C.freeCards = function (c) { if (c && MN[c.menu]) return v40Plan(c).free; return oldFree(c); };
  C.paidChapters = function (c) { if (c && MN[c.menu]) return v40Plan(c).paid; return oldPaid(c); };
  C.chapters = function (c) { return C.freeCards(c).concat(C.paidChapters(c)); };

  C.questionAnswer = function (c) {
    if (!c || !MN[c.menu]) return oldQA(c);
    var S = prep(c), dir = S.dir, has = hasQ(c);
    return {
      q: dir.q, hasQ: has, line: dir.line,
      basis: has ? '질문의 종류와 원국의 합·충, 지금 달의 흐름으로 본 방향이에요.' : '질문 없이 원국과 고른 상황, 지금 달의 흐름으로 먼저 짚어 본 방향이에요.'
    };
  };

  /* v44 — 카드 태그: 일간 별명도 종목별 풀(TAGS)에서만, 키워드도 종목별 KW44 에서만 */
  C.util.keyTags = function (c) {
    if (!c || !MN[c.menu]) return [];
    var m = c.menu, solo = (m === 'love' && isSolo(c) && B.love.solo);
    var tagPool = (D.TAGS && D.TAGS[m]) || (C.util && C.util.ILGAN_NICK) || {};
    var dayNick = tagPool[c.sj.dayStem] || '차분한 사람';
    var kwPool = solo ? B.love.solo.KW : (D.KW44 && D.KW44[m]) || [];
    var pool = kwPool.filter(function (x) { return x !== dayNick; });
    var s = (c.seed >>> 0) + 13, out = [dayNick], used = {}; used[dayNick] = 1;
    for (var k = 0; k < 2 && out.length < 3 && pool.length; k++) {
      var idx = (s + k * 3) % pool.length;
      var v = pool.splice(idx, 1)[0];
      if (v && !used[v]) { out.push(v); used[v] = 1; }
      s = (s * 31 + 17) >>> 0;
    }
    return out;
  };

  C.util.cardLine = function (c) {
    var base = oldCardLine(c);
    if (!c || !MN[c.menu]) return base;
    var card = cardOf(c), b = B[c.menu];
    var solo = (c.menu === 'love' && isSolo(c) && b.solo);
    var ctitle = card.h[c.menu];
    /* v44 — 솔로 연애운: 카드 제목에 상대·답장 전제가 남지 않게 말만 바꾼다 */
    if (solo) ctitle = String(ctitle).replace(/그 사람/g, '한 사람').replace(/상대/g, '한 사람').replace(/답장/g, '연락');
    return {
      title: ctitle,
      line: card.p,
      el: base.el, key: base.key, tip: base.tip, fun: base.fun, img: base.img,
      punch: pick(solo ? b.solo.punch : b.punch, c.seed + 29)
    };
  };

  /* 첫 인사말은 카드 제목을 다시 부르지 않고 새로 쓴다 */
  var OPEN = {
    wealth: '자네, 사주 세웠네. 오늘은 통장 이야기부터 하겠네.',
    love: '어머, 사주 세웠어요. {call}, 오늘은 그 사람 앞에서 어떻게 흔들리는지 가까이서 볼게요.',
    relation: '사주 세웠어요. 오늘은 사람들 사이에서 반복되는 장면부터 짚어 드릴게요.',
    match: '사주 세웠어. 오늘은 둘이 어디서 부딪히는지부터 볼게.',
    newyear: '사주 세웠어요. 오늘은 2027년에 뭐부터 해야 하는지 같이 볼게요.'
  };
  /* v56.3 필순 로딩 한마디 — 선생 말투 그대로 두 줄(인사 + 줄바꿈 + 종목 핵심 한마디).
     결과지 .res-say(first)는 그대로 두고 로딩 #load-line에서만 쓴다(줄바꿈은 CSS white-space:pre-line). */
  var LOAD_SAY = {
    wealth: ['자네 사주 세웠네.', '오늘은 통장 이야기부터 하겠네.'],
    love: ['어머, 사주 세웠어요.', '{call}, 그 사람 마음부터 가까이서 볼게요.'],
    relation: ['사주 세웠어요.', '오늘은 사람 사이의 자리부터 비춰 드릴게요.'],
    match: ['사주 세웠어.', '오늘은 둘이 어디서 부딪히는지부터 볼게.'],
    newyear: ['사주 세웠어요.', '오늘은 2027년에 뭐가 오는지 같이 볼게요.']
  };
  var LOAD_SAY_SOLO = ['어머, 사주 세웠어요.', '{call}, 인연이 들어올 자리부터 볼게요.'];
  var LOAD_SAY_CRUSH = ['어머, 사주 세웠어요.', '{call}, 마음 둔 그 사람의 자리부터 볼게요.'];
  function loadingSay(c) {
    if (!c) return '';
    var m = c.menu, call = callOf(c);
    var pair = (m === 'love' && isSolo(c)) ? LOAD_SAY_SOLO : (m === 'love' && isCrush(c)) ? LOAD_SAY_CRUSH : LOAD_SAY[m];
    if (!pair) return '';
    var pre = c.name ? c.name + ' 님, ' : '';
    return pre + vc(pair[0], call) + '\n' + vc(pair[1], call);
  }
  C.loadingSay = loadingSay;
  C.expertFor = function (menu) {
    var t = oldExpert(menu);
    if (!t || !MN[menu]) return t;
    if (!t.__v44) {
      t = Object.assign({}, t);
      t.sealNoTitle = NOQ_SEAL[menu];
      t.loadingSay = loadingSay;
      (function (m) {
        t.first = function (c) {
          if (!c) return OPEN[m];
          if (m === 'love' && isSolo(c)) return (c.name ? c.name + ' 님, ' : '') + '어머, 사주 세웠어요. ' + callOf(c) + ', 오늘은 인연이 들어올 자리부터 가까이서 볼게요.';
          var s = OPEN[m] || '';
          if (m === 'love') s = s.replace('{call}', callOf(c));
          return (c.name ? c.name + ' 님, ' : '') + s;
        };
        t.__v44 = true;
      })(menu);
    }
    return t;
  };

  /* 목차 메타 — v38 freeEnd·업셀 예고가 이걸 읽는다 */
  var V40_TOC = {};
  Object.keys(MN).forEach(function (m) {
    V40_TOC[m] = B[m].toc.map(function (e) {
      return [e[0], e[1], (function (p) { return function () { return p; }; })(e[2]), e[3]];
    });
  });

  if (C.v31) {
    C.v31.tocMeta = V40_TOC;
    C.v31.hookTitle = function (c, menu) { return cardOf(c).h[menu || c.menu]; };
    C.v31.preview = function (c, no) {
      var t = (C.v44 && C.v44.tocRowsFor) ? C.v44.tocRowsFor(c) : (V40_TOC[c.menu] || []);
      for (var i = 0; i < t.length; i++) if (t[i][0] === no) return t[i][2](c);
      var cc = c.chapters && c.chapters[no - 1]; return cc ? cc.sub : '';
    };
  }

  /* ============================================================
     v42 — 사주 포인트: 시기(월운 최고점 달) · 행운의 색(용신) · 피할 것(기신) · 잘 통하는 상대(일지 육합)
     · 시기는 달력 장과 같은 점수표(c.win.list, 신년은 c.s27.months)에서 고른다.
     · 동점이면 이른 달, 최고점이 64점 미만이면 '가장 나은 달'로 낮춘다(Muse).
     ============================================================ */
  var BR_ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var YUKHAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  var CHUNG = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
  var COLOR_KO = { mok: '연둣빛', hwa: '붉은빛', to: '황토빛', geum: '흰빛', su: '먹빛' };
  var COLOR_HEX = { mok: '#7da45a', hwa: '#b23a2b', to: '#c8963e', geum: '#f1ece0', su: '#26221c' };
  var AVOID_KO = { mok: '초록 옷만 고집하기', hwa: '붉은 옷만 고집하기', to: '노란 옷만 고집하기', geum: '흰 옷만 고집하기', su: '검은 옷만 고집하기' };
  var PT_MONTH = { wealth: '재물 트이는 달', love: '인연이 오는 달', relation: '사람이 오는 달', match: '둘 사이 풀리는 달', newyear: '가장 좋은 달' };
  var PT_VOICE = {
    wealth: { hi: '이 달에 움직이면 돈이 붙네.', lo: '이 달에 쓸 곳을 먼저 정리하면 숨통이 트이네.' },
    love: { hi: '이 달에 먼저 말하면 답이 와요.', lo: '이 달엔 긴 문자보다 짧은 한 줄이 어울려요.' },
    relation: { hi: '이 달에 자리에 나가면 사람이 붙어요.', lo: '이 달엔 한 사람에게만 안부를 건네 보세요.' },
    match: { hi: '이 달에 먼저 말 걸면 풀려.', lo: '이 달엔 다투지 않는 것부터.' },
    newyear: { hi: '가장 좋은 달은 이 달이에요. 여기서 시작해 보세요.', lo: '가장 좋은 달은 이 달이에요. 여기서 시작해 보세요.' }
  };
  function bestMonth(list) {
    if (!list || !list.length) return null;
    var best = list[0];
    for (var i = 1; i < list.length; i++) {
      var x = list[i];
      if (x.score > best.score || (x.score === best.score && x.m < best.m)) best = x;
    }
    return best;
  }
  function points(c) {
    if (!c || !MN[c.menu]) return null;
    if (c.__v42pts) return c.__v42pts;
    var menu = c.menu;
    var list = (menu === 'newyear') ? ((c.s27 && c.s27.months) || []) : ((c.win && c.win.list) || []);
    var best = bestMonth(list);
    var hi = menu === 'newyear' ? true : !!(best && best.score >= 64);
    var monthLabel = hi ? (PT_MONTH[menu] || '가장 좋은 달') : '가장 나은 달';
    var ys = (c.pro && c.pro.yongsin) || {};
    var colorKey = COLOR_KO[ys.el] ? ys.el : 'geum';
    var giKey = AVOID_KO[ys.gi] ? ys.gi : 'su';
    var db = c.sj.dayBranch, mate = YUKHAP[db];
    var pv = PT_VOICE[menu] || PT_VOICE.wealth;
    var out = {
      menu: menu, hi: hi, month: best ? best.m : 0, monthScore: best ? best.score : 0,
      monthLabel: monthLabel, monthValue: best ? (best.m + '월') : '',
      colorKey: colorKey, colorValue: COLOR_KO[colorKey], colorHex: COLOR_HEX[colorKey],
      yongKey: ys.el || '', giKey: giKey, avoidValue: AVOID_KO[giKey],
      dayBranch: db, mateBranch: mate, mateZodiac: BR_ZODIAC[mate] + '띠',
      mateLabel: '잘 통하는 사람', mateValue: BR_ZODIAC[mate] + '띠',
      voice: hi ? pv.hi : pv.lo, partner: null
    };
    if (c.hasPartner && c.partner && c.partner.pillars && c.partner.pillars[2]) {
      var pb = c.partner.pillars[2].b;
      var preg = pb === mate ? '합' : (pb === CHUNG[db] ? '부딪힘' : '무난');
      out.partner = { branch: pb, zodiac: BR_ZODIAC[pb] + '띠', reg: preg };
      out.mateLabel = '상대 띠';
      out.mateValue = BR_ZODIAC[pb] + '띠';
    }
    c.__v42pts = out;
    return out;
  }
  function cardPointsHtml(c) {
    var p = points(c);
    if (!p || !p.month) return '';
    return '<div class="rc-pts" aria-label="사주 포인트">' +
      '<div class="rc-pt"><span class="rc-pt-k">' + esc(p.monthLabel) + '</span><b class="rc-pt-v">' + esc(p.monthValue) + '</b></div>' +
      '<div class="rc-pt"><span class="rc-pt-k">행운의 색</span><b class="rc-pt-v"><i class="rc-pt-dot" style="background:' + p.colorHex + '"></i>' + esc(p.colorValue) + '</b></div>' +
      '</div>';
  }
  function pointsBlock(c) {
    var p = points(c);
    if (!p || !p.month) return '';
    var cell = function (k, v) { return '<div><dt>' + esc(k) + '</dt><dd>' + v + '</dd></div>'; };
    var pregKo = p.partner ? (p.partner.reg === '합' ? '나와 합' : p.partner.reg === '부딪힘' ? '나와 부딪힘' : '무난') : '';
    var gridHtml = cell(p.monthLabel, esc(p.monthValue)) +
      cell('행운의 색', '<i class="v42-dot" style="background:' + p.colorHex + '"></i>' + esc(p.colorValue)) +
      cell('피할 것', esc(p.avoidValue)) +
      cell(p.mateLabel, esc(p.mateValue) + (p.partner ? '<em class="v42-tag">' + pregKo + '</em>' : ''));
    var ys = (c.pro && c.pro.yongsin) || {};
    var han = (E && E.EL_HAN) || {};
    var br = (E && E.BRANCH) || [];
    var ev = '<div class="v31-ev-body">' +
      '<p><b>시기</b> ' + (p.menu === 'newyear' ? '2027년' : '앞으로 12개월') + ' 월운 점수를 일지에 대조해 가장 높은 달을 골랐습니다 — ' + p.month + '월(' + p.monthScore + '점). 달력 장과 같은 점수표이고, 동점이면 이른 달을 씁니다.' +
      (p.menu !== 'newyear' && !p.hi ? ' 최고점이 64점 미만이라 「' + p.monthLabel + '」로 낮춰 부릅니다.' : '') + '</p>' +
      '<p><b>행운의 색</b> 용신 ' + (ys.yongKo || '') + '(' + (han[p.yongKey] || '') + ') — ' + p.colorValue + '.</p>' +
      '<p><b>피할 것</b> 기신 ' + (ys.giKo || '') + '(' + (han[p.giKey] || '') + ') — 색을 통째로 금하기보다 이쪽으로 기울지 않게 한다는 뜻입니다.</p>' +
      '<p><b>잘 통하는 상대</b> 일지 ' + (br[p.dayBranch] || '') + '와 육합이 되는 자리는 ' + (br[p.mateBranch] || '') + '(' + p.mateZodiac + ')입니다.' +
      (p.partner ? ' 지금 넣은 상대의 일지 ' + (br[p.partner.branch] || '') + '(' + p.partner.zodiac + ')는 ' + (p.partner.reg === '합' ? '육합' : p.partner.reg === '부딪힘' ? '충' : '합도 충도 아닌') + ' 자리입니다.' : '') + '</p>' +
      '</div>';
    return '<section class="v42-points" id="v42-points" aria-label="사주 포인트">' +
      '<span class="v42-k">사주 포인트</span>' +
      '<p class="v42-lead">' + esc(p.voice) + '</p>' +
      '<dl class="v42-grid">' + gridHtml + '</dl>' +
      '<details class="v31-ev v42-ev"><summary><span>근거</span></summary>' + ev + '</details>' +
      '</section>';
  }

  /* ============================================================
     v44 — 화면과 맞물리는 보조 함수들 (app.js·v38.js 가 읽는다)
     ============================================================ */
  var SOLO_TOC = null;
  function soloToc() {
    if (SOLO_TOC) return SOLO_TOC;
    var t = (B.love && B.love.solo && B.love.solo.toc) || [];
    SOLO_TOC = t.map(function (e) { return [e[0], e[1], (function (p) { return function () { return p; }; })(e[2]), e[3]]; });
    return SOLO_TOC;
  }
  function tocRowsFor(c) {
    if (c && c.menu === 'love' && isSolo(c)) return soloToc();
    var t = (C.v31 && C.v31.tocMeta && C.v31.tocMeta[c.menu]) || [];
    if (c && c.menu === 'love' && isCrush(c)) {
      /* v44 — 짝사랑에 ‘우리 사이’ 전제 목차 제목이 뜨지 않게 */
      return t.map(function (e) { return e[0] === 6 ? [6, '만나기 전 네 칸 점검표', e[2], e[3]] : e; });
    }
    return t;
  }
  function freeShareLine(c) {
    if (!c || !MN[c.menu]) return '';
    var b = B[c.menu], solo = (c.menu === 'love' && isSolo(c) && b.solo);
    return unq(vc(pick(solo ? b.solo.share : b.share, c.seed + 7), callOf(c)));
  }
  var LACK_SAY_W = {
    mok: '새로 벌기보다 버티는 힘이 약하네. 들어온 돈을 붙잡아 두는 일이 늘 숙제로 남네.',
    hwa: '쓸 곳과 아닌 곳을 가르는 표현이 늦네. 마음은 있어도 말로 못 막아 새어 나가네.',
    to: '돈이 머무는 자리를 잡지 못하네. 들어와도 오래 붙어 있지 못하는 이유가 여기에 있네.',
    geum: '끊는 힘이 없네. 줄여야 할 지출을 오래 끌고 가네.',
    su: '흘려보내지 못하네. 지난 지출을 오래 곱씹고, 그 곱씹음이 다음 달에도 먼저 오네.'
  };
  var LACK_SAY_Y = {
    mok: '새로 시작하는 힘보다 버티는 힘이 약해요. 2027년에 먼저 나서는 일이 늘 숙제로 남아요.',
    hwa: '드러내는 표현이 늦어요. 마음은 있어도 밖으로 못 꺼내 묻혀요.',
    to: '한 해의 자리를 잡지 못해요. 벌여 놓아도 뿌리내리지 못하는 이유가 여기에 있어요.',
    geum: '끊는 힘이 없어요. 접어야 할 일을 오래 끌고 가요.',
    su: '흘려보내지 못해요. 지난해 일을 오래 곱씹고, 그 곱씹음이 2027년 첫 결정에 먼저 와요.'
  };
  function lackSay(c) {
    if (c && c.menu === 'wealth') return LACK_SAY_W;
    if (c && c.menu === 'newyear') return LACK_SAY_Y;
    var nd = C.narr ? C.narr(c) : null;
    return (nd && nd.lack) || LACK_SAY_W;
  }
  /* v44 — 지수 숫자 아래 생활 언어 근거 한 줄 */
  function funBasis(c) {
    if (!c || !MN[c.menu]) return '';
    var fi = null; try { fi = C.funIndex(c); } catch (e) { fi = null; }
    if (!fi) return '';
    var sp = (c.pro && c.pro.sipseong) || {};
    var lackKo = (E.EL_KO && E.EL_KO[c.lack]) || '';
    var m = c.menu;
    if (m === 'wealth') return '근거 · 주변에 쓰는 마음 ' + (sp.bi || 0) + ' · 표현하는 재주 ' + (sp.sik || 0) + ' · 모으는 몫 ' + (sp.jae || 0) + ' · 비어 있는 기운 ' + lackKo + '을 세어 100점 만점으로 냈어요';
    if (m === 'love') return '근거 · 표현하는 재주 ' + (sp.sik || 0) + ' · 타고난 불기운 ' + (c.oc.hwa || 0) + ' · 속마음이 드러나는 정도를 세어 100점 만점으로 냈어요';
    if (m === 'relation') return '근거 · 말의 재주 ' + (sp.sik || 0) + ' · 규율 ' + (sp.gwan || 0) + ' · 눈에 띄는 기운 ' + (sp.bi >= 2 ? '많음' : '보통') + '을 세어 100점 만점으로 냈어요';
    if (m === 'match') return '근거 · 두 사주에서 어긋나는 자리와 궁합 점수를 함께 세어 100점 만점으로 냈어요';
    return '근거 · 2027년에 겹치는 자리와 바뀌는 판을 세어 100점 만점으로 냈어요';
  }
  /* v38 freeEnd — 솔로 연애운은 상대 전제 예외·예시를 쓰지 않는다 */
  var FREE_END_SOLO = {
    excLabel: '근데요, 이럴 땐 얘기가 달라요',
    exc: '근데요, 주변의 말에 마음이 급해진 날에는 이 얘기 접어 두세요. 서두른 만남보다 천천히 가는 쪽이 오래 가요.',
    prevLabel: '열면 이런 게 나와요',
    nextLabel: '그럼 다음엔 이게 궁금하시죠?',
    sampleLead: '예를 들면 이래요 — ',
    sampleLine: '소개받은 첫 만남에서는 “이번 주에 차 한잔해요?”라고만 보내고, “저 사람 어때요?”는 친구에게만 물어보세요.'
  };
  function freeEndVariant(c) { return (c && c.menu === 'love' && isSolo(c)) ? FREE_END_SOLO : null; }

  /* v44 — 일간 영문/시드에서 이름은 뺀다(앱 시드와 같은 규칙). 로딩 문구도 상황별 분기 */
  var oldNarr = C.narr;
  C.narr = function (c) {
    var nd = oldNarr(c);
    if (c && c.menu === 'love' && c.situ && c.situ.stage === 0) {
      nd.loadingCap = '사주 세우고, 인연이 들어올 자리까지 읽는 중이에요.';
      nd.loadingSteps = ['생년월일 확인', '천간·지지 배치', '오행 세기', '인연의 자리 뽑기'];
    } else if (c && c.menu === 'love' && c.situ && c.situ.stage === 1) {
      nd.loadingCap = '사주 세우고, 마음 둔 그 사람의 자리까지 읽는 중이에요.';
      nd.loadingSteps = ['생년월일 확인', '천간·지지 배치', '오행 세기', '마음의 자리 뽑기'];
    }
    return nd;
  };
  /* v44 — 마무리 한 줄: 솔로 연애운 전용·신년 2027년 통일·‘온도’ 은어 제거 */
  var oldEndLine = C.endLine;
  C.endLine = function (c) {
    if (c && c.menu === 'love' && isSolo(c) && B.love.solo && B.love.solo.endLines && B.love.solo.endLines.length) return pick(B.love.solo.endLines, c.seed + 9);
    var s = oldEndLine(c);
    if (c && c.menu === 'love') s = String(s).replace('온도가 다른 건 문제가 아니에요', '성격이 다른 건 문제가 아니에요');
    if (c && c.menu === 'newyear') s = String(s).replace('올해는', '2027년은');
    return s;
  };
  /* v44 — 봉인 구역 머리말: 솔로·짝사랑 연애운에 ‘그 사람·우리 온도’ 전제가 남지 않게 */
  if (C.v29 && C.v29.sealedHead) {
    var v44SealedHead = C.v29.sealedHead;
    C.v29.sealedHead = function (c) {
      if (c && c.menu === 'love' && isSolo(c)) return '<b>어머, 진짜 마음은 여기부터예요.</b><br>내가 숨기는 말과 내 마음의 네 칸을 봉인해 뒀어요. 궁금한 장만 살짝 골라 봐요.';
      if (c && c.menu === 'love' && isCrush(c)) return '<b>어머, 진짜 속마음은 여기부터예요.</b><br>그 사람이 숨기는 것과 그냥 바쁜 날의 신호를 봉인해 뒀어요. 궁금한 장만 살짝 골라 봐요.';
      return v44SealedHead(c);
    };
  }
  /* 궁합 총점 통일 — 05/06장의 ‘궁합’ 점수(c.pct)와 06장 네 칸 overall 이 1점 어긋나던 것 */
  if (C.v31 && C.v31.matchSub) {
    var v44MatchSub = C.v31.matchSub;
    C.v31.matchSub = function (c) {
      var r = v44MatchSub(c);
      if (r && c && typeof c.pct === 'number') r.overall = c.pct;
      return r;
    };
  }

  C.v44 = { version: '44', cards: CARD, menus: MN, banks: B, toc: V40_TOC, dir: dir40, cardOf: cardOf, points: points, cardPointsHtml: cardPointsHtml, pointsBlock: pointsBlock, breathe: breathe,
    hasQ: hasQ, isSolo: isSolo, isCrush: isCrush, noqAsk: noqAsk, freeShare: freeShareLine, tocRowsFor: tocRowsFor, lackSay: lackSay, funBasis: funBasis, freeEndVariant: freeEndVariant };
  global.HYContentV44 = C.v44;
  /* app.js 는 C.v42.points* 를 읽는다 — 같은 객체를 가리키게 해 둔다 */
  C.v42 = C.v44;


})(window);
