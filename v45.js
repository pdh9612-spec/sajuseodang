/* ============================================================
   사주서당(四柱書堂) — v45 자유 질문 직답 레이어 (5종목 공통)
   · 04장 '질문 직답'과 결제 후 '내 질문 1줄 직답'을 질문 의도 × 주제로 나눠 직접 답한다.
   · 의도 8종: 예·아니오 결정 / 장소·자리 / 시기 / 사람·대상 / 방법·조언 / 이유·원인 / 비교·선택 / 일반
     - 예·아니오 결정형만 「된다 / 기다려라 / 방향을 바꿔라」 판정 유지
     - 나머지는 판정 라벨 없이 질문에 바로 답한다(「귀인이 오는 자리?」 → 귀인이 오는 자리를 직접 말함)
   · 사주 신호: 일간·일지, 부족/많은 오행(용신·기신), 십성 개수, 신살, 귀인, 합충, 대운, 2027년 1~12월 월운
   · 실천 3가지: [용신 채우기] + [기신 피하기] + [십성 강점] (장소·시기 질문은 첫 항목을 질문 맞춤으로 바꿈)
   · 본문에는 명리 용어를 쓰지 않고, 상세 근거는 기존 '근거' 토글에 넣는다.
   · v44 레이어는 건드리지 않고 C.freeCards(04장)·C.questionAnswer만 덮어쓴다.
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent, E = global.HYEngine, V44 = global.HYContentV44;
  if (!C || !E || !V44) return;

  /* ---------------- 공통 유틸 ---------------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function pick(arr, s) { if (!arr || !arr.length) return ''; return arr[Math.abs((s >>> 0)) % arr.length]; }
  function nrm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function cleanQ(q) { return String(q == null ? '' : q).replace(/\s+/g, ' ').trim(); }
  function showQ(q) { return cleanQ(q).replace(/^[「『"'“‘]+|[」』"'”’]+$/g, '').trim(); }
  function callOf(c) { return c && c.gender === 'm' ? '도련님' : '아가씨'; }
  function unq(s) { return String(s == null ? '' : s).replace(/^\s*[“”"'‘’]+|[“”"'‘’]+\s*$/g, ''); }

  /* 조사 선택 — 마지막 한글 글자의 받침을 본다 */
  function lastHangulCh(w) {
    var s = String(w == null ? '' : w).replace(/[^가-힣]+$/g, '');
    if (!s) return null;
    return s.charCodeAt(s.length - 1);
  }
  function hasB(w) { var ch = lastHangulCh(w); if (ch === null) return false; return (ch - 0xAC00) % 28 !== 0; }
  function j(w, kind) {
    w = String(w == null ? '' : w);
    var ch = lastHangulCh(w); if (ch === null) return w + kind;
    var b = (ch - 0xAC00) % 28 !== 0, jong = (ch - 0xAC00) % 28;
    if (kind === '이') return b ? w + '이' : w;
    if (kind === '가') return w + (b ? '이' : '가');
    if (kind === '은' || kind === '는') return w + (b ? '은' : '는');
    if (kind === '을' || kind === '를') return w + (b ? '을' : '를');
    if (kind === '과' || kind === '와') return w + (b ? '과' : '와');
    if (kind === '이나') return w + (b ? '이나' : '나');
    if (kind === '으로' || kind === '로') return (jong === 8) ? w + '로' : w + (b ? '으로' : '로');
    if (kind === '이야') return w + (b ? '이야' : '야');
    if (kind === '이에요') return w + (b ? '이에요' : '예요');
    return w + kind;
  }

  var MENUS = ['wealth', 'love', 'relation', 'match', 'newyear'];
  var MN = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  var EL_KO = { mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' };
  var BR_ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var YUKHAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  var NOQ_LEAD = { wealth: '묻지 않았으니 내가 먼저 짚겠네', love: '직접 묻지 않으셨으니 제가 먼저 짚어 드릴게요', relation: '묻지 않으셨으니 제가 먼저 짚어 드릴게요', match: '안 물었으니 내가 먼저 짚어 줄게', newyear: '묻지 않으셨으니 먼저 짚어 드릴게요' };
  var SUB04 = {
    wealth: '질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였네',
    love: '그 질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어요',
    relation: '질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어요',
    match: '그 질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어',
    newyear: '질문에 바로 답하고, 2027년에 해 볼 세 가지를 붙였어요'
  };
  var NOQ_SUB = { wealth: '먼저 짚은 한 가지와 오늘 해 볼 세 가지일세', love: '먼저 짚은 한 가지와 오늘 해 볼 세 가지예요', relation: '먼저 짚은 한 가지와 오늘 해 볼 세 가지예요', match: '먼저 짚은 한 가지와 오늘 해 볼 세 가지야', newyear: '먼저 짚은 한 가지와 2027년에 해 볼 세 가지예요' };

  /* ---------------- 주제·의도 ---------------- */
  function menuDefaultTopic(menu) {
    if (menu === 'wealth') return 'money';
    if (menu === 'love') return 'love';
    if (menu === 'relation') return 'relation';
    if (menu === 'match') return 'match';
    return 'luck';
  }
  var TOPIC_KO = { money: '돈', work: '일·이직', love: '연애', marriage: '결혼', contact: '연락', mind: '마음', relation: '인간관계', study: '공부', health: '건강', luck: '2027년 흐름', match: '둘 사이', giveup: '정리·포기', default: '종합' };
  var INTENT_KO = { yesno: '예·아니오 결정', where: '장소·자리', when: '시기', who: '사람·대상', how: '방법·조언', why: '이유·원인', choice: '비교·선택', general: '일반' };

  function detectTopic(q, menu) {
    var t = String(q || '');
    if (!t) return null;
    if (/결혼|혼인|시댁|시아|처가|육아|출산|신혼|혼수|상견례|약혼|프러포즈|웨딩|신부|신랑|배우자/.test(t)) return 'marriage';
    if (/속마음|본심|감정|호감|바라보|어떻게\s?생각|나를\s?어떻게|끌리는|매력/.test(t)) return 'mind';
    if (/연락|문자|카톡|전화|답장|디엠|메시지|재회|차단|읽씹|약속|다가가|내가\s?먼저|먼저\s?\?/.test(t)) return 'contact';
    if (/이직|직장|회사|취업|진로|커리어|업무|상사|승진|퇴사|창업|사업|면접|알바|프리랜서|부업|일(?:은|이|을|\?|·)/.test(t)) return 'work';
    if (/돈|재물|수입|매출|월급|통장|빚|대출|지출|저축|적금|소비|카드값|집값|전세|월세|세금|보험|투자|재테크|주식|코인|잃은|돌아와|돌아올|들어오는/.test(t)) return 'money';
    if (/시험|공부|학업|자격증|학교|대학원|유학|논문|성적|진학/.test(t)) return 'study';
    if (/건강|아픔|아파|병원|질병|다이어트|불면|스트레스|몸(?:이|을|\?)/.test(t)) return 'health';
    if (/귀인|인간관계|친구|동료|구설|인덕|뒤말|모임|선배|후배|가족|윗사람|유형|득\s?되는|곁에\s?남는/.test(t)) return 'relation';
    if (/연애|사랑|좋아하|썸|짝사랑|이성|남친|여친|남자친구|여자친구|소개팅|인연|고백/.test(t)) return 'love';
    if (/운세|운|신년|재수|대박|행운|길운|계획|준비/.test(t)) return 'luck';
    return null;
  }

  function splitPair(raw) {
    var s = String(raw || '').replace(/[?？!！.]+$/g, '').trim();
    var parts = s.split(/\s*(?:이랑|랑|과|와|하고|이나|나|,|\/|vs\.?|VS\.?|아니면)\s*/).map(function (x) { return x.replace(/(?:이|가|은|는|을|를)$/g, '').trim(); }).filter(Boolean);
    if (parts.length === 2) return { a: parts[0], b: parts[1] };
    return null;
  }
  function extractChoice(q) {
    var t = cleanQ(q).replace(/[?？!！.]+$/g, '').trim();
    if (!t) return null;
    var m, pair;
    /* 1) A랑 B 중 뭐가 나아요 / A vs B / A 아니면 B */
    m = t.match(/^(.{1,30}?)\s*(?:중에서|중에|중)\s*(?:뭐가|어느|어떤|누가|나아|나을까|좋아|좋을까|낫|할까|될까|골라|고르|택|선택)/);
    if (m) { pair = splitPair(m[1]); if (pair) return pair; }
    m = t.match(/^(.{1,24}?)\s*(?:vs\.?|VS\.?|아니면)\s*(.{1,24}?)(?:\s*(?:이|가)?\s*(?:나아|나을까|낫|좋아|좋을까|어때|어느|뭐가|할까|될까|고르|골라|택|선택).*)?$/);
    if (m) { pair = splitPair(m[1] + ' vs ' + m[2]); if (pair) return pair; }
    /* 2) A할까 B할까 / A을까 B할까 — 두 번째가 '말까'면 예/아니오 질문 */
    m = t.match(/^(.{1,26}?까)\s*(?:,|또는|아니면)?\s*(.{1,26}?까)\s*$/);
    if (m) {
      var a = m[1].trim(), b = m[2].trim();
      if (/^(?:말까|말아야|안\s?할까|안\s?될까)$/.test(b)) return null;
      if (/할까\s*말까/.test(t)) return null;
      return { a: a, b: b };
    }
    /* 3) A가 나아 B가 나아 */
    m = t.match(/^(.{1,20}?)(?:이|가)?\s*(?:나아|나을까|낫|좋아|좋을까)\s*(.{1,20}?)(?:이|가)?\s*(?:나아|나을까|낫|좋아|좋을까)$/);
    if (m) { pair = splitPair(m[1] + ' vs ' + m[2]); if (pair) return pair; }
    return null;
  }

  function isYesNo(q) {
    var t = cleanQ(q).replace(/\s+/g, ' ').trim();
    if (!t) return false;
    if (/(어때|어떻|어떤가요|어떤가|어떤지|어떤\s?해)\s*\??$/.test(t)) return false;
    if (/(결혼|이별|재회|헤어|고백|연락|이직|합격|취업|최종|끝|가능)까지\s*\??$/.test(t)) return true;
    if (/(?:^|\s)먼저\s*\??$/.test(t)) return true;
    if (/(?:할까|될까|갈까|올까|줄까|볼까|살까|팔까|둘까|만날까|해\s?볼까|먹을까|입을까|모을까|쓸까|참을까|참을래|할래|할지|될지|갈지|나을까|낫을까|좋을까|맞을까|괜찮을까|있을까|없을까|통할까|돌아올까|돌아와요|돌아와|질까|질지|질래|일까|인가요|되나요|돼요|되요|맞나요|있나요|있어요|없어요|좋아요|괜찮아요|할까요|될까요|갈까요|올까요)(?:요)?\s*\??$/.test(t)) return true;
    if (/(?:해도\s?(?:돼|되)|해야\s?(?:해|돼)|하는\s?게\s?(?:좋아|맞아|나아)|할\s?수\s?(?:있|없)|될\s?수\s?(?:있|없)|갈\s?수\s?(?:있|없)|올\s?수\s?(?:있|없))(?:요|습니다)?\s*\??$/.test(t)) return true;
    return false;
  }

  function detectIntent(c, q, topic) {
    var t = cleanQ(q);
    if (!t) return 'general';
    if (/왜|어째서|이유|원인|뭐\s?때문|때문에/.test(t)) return 'why';
    if (/(어디|어느\s?곳|어느\s?자리|어떤\s?자리|어떤\s?곳|어느\s?쪽|어디서|어디로|장소|자리|모임|환경|동네|지역)/.test(t)) return 'where';
    if (/(언제|몇\s?월|몇\s?년|몇\s?일|몇\s?시|시기|때쯤|달쯤|며칠|몇\s?주|상반기|하반기|어느\s?달|좋은\s?달|나은\s?달|조심할\s?달|힘든\s?달|나쁜\s?달|들어오는\s?달|오는\s?달|오는\s?때|힘든\s?때|조심할\s?때|그\s?달|이번\s?달|다음\s?달)/.test(t)) return 'when';
    if (/(누구|누가|어떤\s?사람|어떤\s?분|어떤\s?이성|어떤\s?남자|어떤\s?여자|어떤\s?유형|어떤\s?쪽|유형|귀인|배우자|신랑|신부|인연|짝|성향|특징|성격|띠|나이|득\s?되는\s?사람|도와줄\s?사람|도와주는\s?사람|맞는\s?사람|만날\s?사람|나를\s?도와|곁에\s?남는\s?사람)/.test(t)) return 'who';
    if (/(어떻게|어떡|어찌|방법|뭘\s?해야|뭐\s?해야|무엇을|조심|주의|피해야|하지\s?말|잘\s?하려면|잘되려면|하려면|위해서|습관|노하우|비결|꿀팁|팁|연습)/.test(t)) return 'how';
    if (extractChoice(t)) return 'choice';
    if (topic === 'money' && /(잃은\s?돈|돌려받|찾을\s?수)/.test(t)) return 'general';
    if (isYesNo(t)) return 'yesno';
    return 'general';
  }

  /* ---------------- 사주 신호 ---------------- */
  var SAL_SHORT = {
    도화살: '사람이 먼저 알아보는 기운', 역마살: '밖으로 나가야 풀리는 기운', 화개살: '혼자 깊이 파고드는 기운',
    장성살: '앞에 서서 판을 여는 기운', 양인살: '아니면 끊어 버리는 기운', 홍염살: '가만히 있어도 눈에 띄는 기운',
    공망: '채워도 한 칸이 빈 듯한 기운', 귀문관살: '혼자 곱씹는 기운', 천라지망: '나가려면 일이 겹치는 기운',
    괴강살: '누가 말려도 안 꺾이는 기운', 백호살: '급하면 말이 먼저 나가는 기운'
  };
  var GUIN_SHORT = { 천을귀인: '막힐 때 손을 잡아 주는 귀인', 문창귀인: '글로 풀어 주는 귀인', 문곡귀인: '말과 글로 풀어 주는 귀인', 태극귀인: '어긋난 인연을 다시 잇는 귀인' };
  var GUIN_TRAIT = { 천을귀인: '막힐 때 손을 잡아 주는 윗사람 같은 쪽', 문창귀인: '글로 풀어 주는 쪽', 문곡귀인: '말과 글로 풀어 주는 쪽', 태극귀인: '끊겼던 인연을 다시 이어 주는 쪽' };
  var SP_PLAIN = { bi: '나를 세우는 힘', sik: '표현하고 만드는 힘', jae: '돈을 다루는 힘', gwan: '규율과 책임의 힘', inp: '받아들이고 채우는 힘' };
  var SP_TRAIT = { bi: '같이 가는 친구 같은 쪽', sik: '말과 재주로 분위기를 열어 주는 쪽', jae: '현실을 챙겨 주는 쪽', gwan: '기준을 세워 주는 쪽', inp: '먼저 가르쳐 주는 쪽' };
  var BRANCH_TRAIT = [
    '말이 적고 속이 깊은 쪽', '느려도 끝까지 해내는 쪽', '앞장서서 움직이는 쪽', '다정하고 눈치 빠른 쪽',
    '큰일에도 흔들리지 않는 쪽', '속을 잘 안 보여 주는 쪽', '표현이 분명하고 속도가 있는 쪽', '주변을 챙기고 참는 쪽',
    '재빠르고 재주 많은 쪽', '깔끔하고 기준이 분명한 쪽', '약속을 지키고 의리가 있는 쪽', '넉넉하고 사람을 크게 보는 쪽'
  ];
  var SAL_ORDER_DOHWA = ['양인살', '괴강살', '백호살', '귀문관살', '천라지망', '공망', '화개살', '도화살', '홍염살'];
  var AVOID_TRAIT = {
    양인살: '자기 말이 맞아야 직성이 풀리는 쪽', 괴강살: '한번 정하면 남 말을 안 듣는 쪽', 백호살: '급하면 말이 먼저 튀어나오는 쪽',
    귀문관살: '내 말을 밤새 곱씹게 만드는 쪽', 천라지망: '나를 붙잡고 늘어지는 쪽', 공망: '약속을 흐지부지 넘기는 쪽',
    화개살: '속을 끝까지 안 보여 주는 쪽', 도화살: '처음엔 다정한데 주변에 쉽게 흔들리는 쪽', 홍염살: '눈에 띄고 싶어 내 얘기를 먼저 꺼내는 쪽'
  };
  var AVOID_GI = { mok: '내 시간을 새 일로 자꾸 늘려 놓는 쪽', hwa: '기분이 오르면 말이 앞서는 쪽', to: '결정을 미루며 나를 기다리게 하는 쪽', geum: '기준에 맞춰 나를 재단하는 쪽', su: '연락을 늦게 하고 말을 흐리는 쪽' };

  function topSpKey(s) {
    var sp = s.sp, keys = ['jae', 'gwan', 'sik', 'inp', 'bi'], best = 'bi', bv = -1;
    keys.forEach(function (k) { var v = sp[k] || 0; if (v > bv) { bv = v; best = k; } });
    return best;
  }
  function sig(c) {
    if (c.__v45sig) return c.__v45sig;
    var pro = c.pro || {}, sp = pro.sipseong || {}, ys = pro.yongsin || {};
    var raw = (c.menu === 'newyear') ? ((c.s27 && c.s27.months) || []) : ((c.win && c.win.list) || []);
    var list = raw.map(function (x) { return { m: x.m, y: x.y || 2027, score: x.score, sipseong: x.sipseong, hit: x.hit }; });
    var srt = list.slice().sort(function (a, b) { return (b.score - a.score) || (a.m - b.m); });
    var sals = (pro.sinsal && pro.sinsal.sal) || [], guins = (pro.sinsal && pro.sinsal.guin) || [];
    var inn = pro.inner || {};
    var s = {
      dayStem: c.sj.dayStem, dayBranch: c.sj.dayBranch,
      oc: c.oc || {}, lack: c.lack || 'to', many: c.many || 'to',
      sp: { bi: sp.bi || 0, sik: sp.sik || 0, jae: sp.jae || 0, gwan: sp.gwan || 0, inp: sp.inp || 0 },
      singang: pro.singang || { level: '중화', score: 50 },
      yong: ys.el || c.lack || 'to', gi: ys.gi || c.many || 'to', hui: ys.hui || 'to',
      salNames: sals.map(function (x) { return x.name; }), guinNames: guins.map(function (x) { return x.name; }),
      sals: sals, guins: guins,
      hap: ((inn.hap || []).length), chung: ((inn.chung || []).length), other: ((inn.other || []).length),
      months: list, bm: srt[0] || null, bm2: srt[1] || null, wm: srt[srt.length - 1] || null,
      mateBranch: YUKHAP[c.sj.dayBranch]
    };
    s.topSp = topSpKey(s);
    c.__v45sig = s;
    return s;
  }
  function atKo(at) {
    var a = String(at || '');
    if (a.indexOf('일지') >= 0) return '일지';
    if (a.indexOf('월지') >= 0) return '월지';
    if (a.indexOf('년지') >= 0) return '년지';
    if (a.indexOf('시지') >= 0) return '시지';
    return '가까운 자리';
  }
  function mainSal(c) {
    var s = sig(c), best = null, bs = -1;
    (s.sals || []).forEach(function (x) {
      var at = (x.at || []).join(' '), sc = 1;
      if (/일지/.test(at)) sc += 3;
      if (/월지/.test(at)) sc += 2;
      if (/년지/.test(at)) sc += 1;
      if (/시지/.test(at)) sc += 0.5;
      if (SAL_SHORT[x.name]) sc += 1;
      if (sc > bs) { bs = sc; best = x; }
    });
    return best;
  }
  function mainGuin(c) {
    var gs = sig(c).guins || [], ord = ['천을귀인', '문곡귀인', '문창귀인', '태극귀인'];
    for (var i = 0; i < ord.length; i++) for (var k = 0; k < gs.length; k++) if (gs[k].name === ord[i]) return gs[k];
    return gs[0] || null;
  }
  function sigMain(c) {
    var s = sig(c), bits = [];
    var sal = mainSal(c);
    if (sal && SAL_SHORT[sal.name]) bits.push(SAL_SHORT[sal.name]);
    var g = mainGuin(c);
    if (g && GUIN_SHORT[g.name]) bits.push(GUIN_SHORT[g.name]);
    bits.push('부족한 ' + EL_KO[s.lack] + ' 기운');
    return bits.join(' · ');
  }
  function sigSentence(c, menu) {
    var m = sigMain(c);
    if (menu === 'wealth') return '사주에 ' + m + '이 있어서 그렇네.';
    if (menu === 'match') return '둘 사주에 ' + m + '이 있어서 그래.';
    return '사주에 ' + m + '이 있어서 그래요.';
  }

  /* ---------------- 실천 3가지 재료 ---------------- */
  var TOPIC_WORD = { money: '돈 문제', work: '일 문제', love: '연애', marriage: '결혼', contact: '연락', mind: '그 사람과의 관계', relation: '사람 사이', study: '공부·시험', health: '건강', luck: '한 해 계획', match: '둘 사이', giveup: '그만두는 일', default: '지금 문제' };
  var TOPIC_ACT = {
    money: '수입과 지출을 정리해', work: '면접이나 지원서를 넣어', love: '먼저 말을 걸어', marriage: '서로 생각을 꺼내',
    contact: '먼저 연락해', mind: '하고 싶은 말을 하나 정해', relation: '새 자리에 나가', study: '원서를 넣거나 시험을 쳐',
    health: '검진을 받거나 새 습관을 시작해', luck: '미뤄 둔 결정을 꺼내', match: '먼저 말을 걸어', giveup: '정리할 것을 하나 정해',
    default: '먼저 움직여'
  };
  var TOPIC_AVOID = {
    money: '큰 지출과 투자를 미뤄', work: '면접이나 지원서를 미뤄', love: '먼저 말 걸지 말고 기다려', marriage: '결혼 이야기를 미뤄',
    contact: '먼저 연락하지 말고 기다려', mind: '그 사람 마음을 재지 말고 기다려', relation: '사람을 줄이고 말을 아껴', study: '새 계획을 미뤄',
    health: '무리한 일정을 미뤄', luck: '큰 결정을 미뤄', match: '다투지 말고 밥부터 먹어', giveup: '결정을 미뤄', default: '새 약속을 잡지 말고'
  };
  var PLACE_ACT = {
    money: '그 자리에서 한 번 벌어', work: '그 방향으로 한 곳만 추려', love: '그 자리에 나가', marriage: '그 자리에서 이야기를 꺼내',
    contact: '그 자리에서 먼저 안부를 건네', mind: '그 자리에서 한 번 만나', relation: '그 자리에 나가', study: '그 자리에서 공부를 시작해',
    health: '그 자리에서 몸을 돌봐', luck: '그 자리에 한 번 나가', match: '둘 다 그 자리에 가', giveup: '그 자리에서 한 번 정리해',
    default: '그 자리에 나가'
  };
  var WHEN_NOUN = {
    money: '돈이 들어오는 때', work: '이직이나 면접을 보는 때', love: '인연이 트이는 때', marriage: '결혼 이야기를 꺼내는 때',
    contact: '먼저 연락하는 때', mind: '마음이 열리는 때', relation: '사람이 오는 때', study: '시험을 보거나 원서를 내는 때',
    health: '검진을 받거나 습관을 바꾸는 때', luck: '가장 좋은 때', match: '둘이 풀리는 때',
    giveup: '정리하기로 마음먹는 때', default: '먼저 움직이는 때'
  };
  var GEN_THESIS = {
    money: '돈은 버는 양보다 새는 곳부터 막는 것',
    work: '일은 새로 벌이기보다 한 가지를 끝까지 마무리하는 것',
    love: '인연은 재는 것보다 두 번째 만남까지 가 보는 것',
    marriage: '결혼은 마음보다 생활 습관과 돈 이야기부터 맞추는 것',
    contact: '연락은 길게 쓰기보다 한 번 짧게 보내는 것',
    mind: '그 사람 마음은 짐작하기보다 한 번 겪어 보는 것',
    relation: '사람 사이는 늘리는 것보다 한 사람과의 거리를 정하는 것',
    study: '공부는 앉아 있는 시간보다 정리하고 반복하는 것',
    health: '건강은 큰 계획보다 잠과 식사 시간부터 고정하는 것',
    luck: '2027년은 계획을 세우기보다 시작 날짜부터 적는 것',
    match: '둘 사이는 점수보다 부딪히는 차례를 아는 것',
    giveup: '그만둘 일은 미련보다 다음 한 달의 시간을 보는 것',
    default: '지금은 욕심을 줄이고 한 가지부터 마무리하는 것'
  };
  var YONG_ACT = {
    mok: '새로 배울 것 하나를 정해 첫걸음을 떼어', hwa: '사람 앞에서 할 말 하나를 꺼내',
    to: '오래된 인연에게 안부를 한 번 건네', geum: '미뤄 둔 정리 하나를 끝내', su: '하루 십 분 조용히 글로 적어'
  };
  var GI_AVOID = {
    mok: '억지로 사람을 늘리거나 새 일을 마구 벌이지', hwa: '기분이 오를 때 바로 지르거나 말을 세게 하지',
    to: '결정을 한 달 넘게 끌거나 자리를 못 잡고 떠돌지', geum: '해야 할 말을 미루고 쌓아 두지', su: '지난 일을 밤마다 되짚거나 늦게까지 깨 있지'
  };
  var SP_ACT = {
    bi: '{{TW}}에서 기댈 사람 한 명을 정해 그 사람에게 먼저 연락해', sik: '{{TW}}에서 느낀 걸 한 줄로 적어', jae: '{{TW}}에 쓴 돈과 시간을 한 번 세어',
    gwan: '{{TW}}에서 할 일 하나의 마감 시간을 정해', inp: '{{TW}}에서 배운 것을 한 장으로 요약해'
  };
  var YONG_HINT = { mok: '새로 배우고 사람을 늘리는', hwa: '표현하고 밝게 드러내는', to: '오래된 인연과 생활 리듬을 챙기는', geum: '정리하고 마감하는', su: '조용히 쉬고 글로 정리하는' };

  /* ---------------- 장소·자리 ---------------- */
  var PLACE_LABEL = {
    move: '이동하거나 출장 가는 낯선 동네',
    gather: '사람이 여럿 모이는 모임·소개 자리',
    study: '배우고 정리하는 스터디·수업',
    lead: '내가 앞에 서서 판을 여는 자리',
    official: '조직이나 직장처럼 공식적인 자리',
    old: '오래 다닌 단골집이나 동네 모임',
    neat: '규칙 있고 깔끔하게 정리된 소규모 모임',
    bright: '발표하거나 드러나는 행사·공연 자리',
    quiet: '조용히 대화하는 카페나 물가, 야간 자리',
    online: '온라인 모임이나 글로 이어지는 자리'
  };
  var WHERE_SUBJ = { relation: '귀인은', love: '인연은', marriage: '배우자는', work: '일자리는', study: '공부 자리는', health: '몸을 돌보는 자리는', match: '둘에게 맞는 자리는', luck: '사람이 들어오는 자리는', contact: '연락이 오는 자리는', mind: '그 사람을 만날 자리는', default: '기회는' };
  var WHERE_TODO = { relation: '귀인을 만나는 자리', love: '인연을 만나는 자리', luck: '새 사람을 만나는 자리', work: '일자리를 여는 자리', money: '돈이 들어오는 자리', study: '공부가 트이는 자리', health: '몸이 풀리는 자리', match: '둘이 가까워지는 자리', marriage: '배우자를 만나는 자리', contact: '연락이 열리는 자리', mind: '그 사람을 만나는 자리', default: '답이 있는 자리' };

  function placeTop(c, topic) {
    var s = sig(c), w = { move: 0, gather: 0, study: 0, lead: 0, official: 0, old: 0, neat: 0, bright: 0, quiet: 0, online: 0 };
    var sal = s.salNames, guin = s.guinNames;
    function h(a, n) { return a.indexOf(n) >= 0; }
    if (h(sal, '역마살')) w.move += 6;
    if (h(sal, '도화살') || h(sal, '홍염살')) w.gather += 5;
    if (h(sal, '화개살')) { w.study += 5; w.quiet += 1; }
    if (h(sal, '장성살')) w.lead += 5;
    if (h(sal, '양인살') || h(sal, '괴강살')) { w.lead += 2; w.neat += 1; }
    if (h(guin, '천을귀인')) { w.official += 4; w.old += 2; }
    if (h(guin, '문창귀인') || h(guin, '문곡귀인')) { w.study += 4; w.bright += 1; w.online += 1; }
    if (h(guin, '태극귀인')) { w.old += 4; w.quiet += 1; }
    w.official += s.sp.gwan * 2;
    w.study += s.sp.inp * 2;
    w.bright += s.sp.sik * 2;
    w.online += s.sp.sik;
    if (s.sp.bi >= 2) w.gather += 2;
    var y = s.yong;
    if (y === 'mok') { w.study += 3; w.gather += 1; }
    else if (y === 'hwa') { w.bright += 3; w.gather += 1; }
    else if (y === 'to') { w.old += 3; }
    else if (y === 'geum') { w.neat += 3; w.official += 1; }
    else if (y === 'su') { w.quiet += 3; w.online += 1; }
    if (s.lack === 'mok') w.study += 1;
    if (topic === 'love' || topic === 'marriage' || topic === 'contact' || topic === 'mind' || topic === 'match') { w.gather += 2; w.quiet += 1; }
    if (topic === 'relation') { w.gather += 1; w.official += 1; }
    if (topic === 'work') { w.official += 2; w.neat += 1; }
    if (topic === 'study') w.study += 3;
    if (topic === 'money') w.official += 1;
    var keys = Object.keys(w).sort(function (a, b) { return (w[b] - w[a]) || ((hash(c.seed + '|' + a) % 97) - (hash(c.seed + '|' + b) % 97)); });
    return keys.slice(0, 3).map(function (k) { return { key: k, label: PLACE_LABEL[k] }; });
  }
  function workPlaces(c) {
    var s = sig(c), list = [
      { k: 'jae', v: s.sp.jae * 2, label: '돈을 직접 다루는 일' },
      { k: 'sik', v: s.sp.sik * 2, label: '만들고 표현하는 일' },
      { k: 'gwan', v: s.sp.gwan * 2, label: '조직을 맡아 관리하는 자리' },
      { k: 'inp', v: s.sp.inp * 2, label: '가르치고 연구하고 기획하는 자리' },
      { k: 'bi', v: s.sp.bi * 2, label: '사람과 팀으로 함께 움직이는 자리' },
      { k: 'yong', v: 3, label: ({ mok: '새로 배우며 자라는 회사', hwa: '드러나고 발표하는 일이 많은 곳', to: '오래된 조직이나 안정된 곳', geum: '규칙과 마감이 분명한 곳', su: '조용히 몰입하는 곳' })[s.yong] }
    ];
    list.sort(function (a, b) { return (b.v - a.v) || ((hash(c.seed + '|w' + a.k) % 37) - (hash(c.seed + '|w' + b.k) % 37)); });
    return [list[0].label, list[1].label];
  }
  function leakPhrases(c) {
    var s = sig(c), top = s.topSp;
    var spMap = { bi: '사람 챙기고 모임비로 나가는 데', sik: '기분 전환 삼아 즉흥으로 지르는 데', jae: '투자나 사업 쪽으로 굴리다 묶여 버리는 데', gwan: '집안일과 의무, 고정비로 나가는 데', inp: '배움·건강·구독처럼 새는 줄 모르는 데' };
    var lackMap = { mok: '들어온 돈을 붙잡아 두지 못해 흩어지는 데', hwa: '쓸 곳과 아닌 곳을 가리지 못하고 나가는 데', to: '돈이 머무는 자리를 못 잡아 새는 데', geum: '줄여야 할 지출을 오래 끌고 가는 데', su: '지난 지출을 곱씹다 기분 전환으로 다시 쓰는 데' };
    return [spMap[top] || spMap.jae, lackMap[s.lack] || lackMap.to];
  }
  function sourcePhrases(c) {
    var s = sig(c), top = s.topSp;
    var spMap = { bi: '사람과 함께 움직이는 일', sik: '만들고 표현해서 파는 일', jae: '거래와 장사, 직접 벌이는 일', gwan: '조직과 직장, 맡은 자리', inp: '배움과 자격증, 사람을 통한 소개' };
    var yMap = { mok: '새로 배우고 시작하는 쪽', hwa: '드러내고 발표하는 쪽', to: '오래된 인연과 단골 쪽', geum: '정리하고 마감하는 쪽', su: '조용히 몰입하고 글로 정리하는 쪽' };
    return [spMap[top] || spMap.jae, yMap[s.yong] || yMap.geum];
  }
  function healthPlaces(c) {
    var s = sig(c);
    var m = {
      mok: ['공원이나 산책길', '나무 많은 조용한 곳'], hwa: ['햇볕 잘 드는 곳', '사람들과 밝게 어울리는 곳'],
      to: ['동네 길이나 산 가까운 곳', '규칙적으로 걷는 곳'], geum: ['정리된 헬스장', '규칙적인 운동 공간'],
      su: ['물가나 수영장', '조용히 쉬는 곳']
    };
    return m[s.yong] || m.geum;
  }

  /* ---------------- 질문 인용 도입부 ---------------- */
  var OPEN = {
    wealth: function (q) { return '「' + q + '」 —'; },
    love: function (q) { return '어머, 「' + q + '」라니?'; },
    relation: function (q) { return '「' + q + '」 궁금하셨죠.'; },
    match: function (q) { return '「' + q + '」 그거 내가 알려줄게.'; },
    newyear: function (q) { return '「' + q + '」 하셨지요.'; }
  };

  /* ---------------- 시기 문장 ---------------- */
  function actFor(topic, q) {
    var t = String(q || '');
    if (topic === 'work' && /부업/.test(t)) return '작게 시작할 일을 정해';
    if (topic === 'work' && /사업|창업/.test(t)) return '작은 시험부터 해';
    if (topic === 'money' && /투자|주식|코인/.test(t)) return '투자 전에 적립부터 정해';
    if (topic === 'money' && /빚|대출|갚/.test(t)) return '갚는 순서부터 정해';
    return TOPIC_ACT[topic] || TOPIC_ACT.default;
  }
  function timingSentence(c, menu, topic, opt) {
    opt = opt || {};
    var s = sig(c); if (!s.bm) return '';
    var act = opt.act || actFor(topic, c.question);
    var bm = s.bm, wm = opt.avoid || s.wm, y = bm.y || 2027;
    var bstr = bm.m + '월(' + bm.score + '점)', wstr = wm.m + '월(' + wm.score + '점)';
    if (menu === 'wealth') return '시기로 보면 ' + y + '년 ' + bstr + '에 ' + act + ' 보고, ' + wstr + '에는 새 약속을 잡지 말게.';
    if (menu === 'love') return '시기로 보면 ' + bstr + '에 ' + act + ' 보세요. ' + wstr + '에는 약속을 줄이세요.';
    if (menu === 'relation') return '시기로 보면 ' + bstr + '에 ' + act + ' 보세요. ' + wstr + '에는 사람을 줄이세요.';
    if (menu === 'match') return '시기로 보면 ' + bstr + '에 ' + act + ' 봐. ' + wstr + '에는 약속을 줄여.';
    return '2027년에는 ' + bstr + '에 ' + act + ' 보세요. ' + wstr + '에는 약속을 줄이세요.';
  }

  /* ---------------- 의도별 답 ---------------- */
  var YESNO_TOPIC = { money: '돈 쓰는 일', work: '일 옮기는 일', love: '마음 꺼내는 일', marriage: '결혼 이야기', contact: '먼저 연락하는 일', mind: '그 사람 마음을 묻는 일', relation: '사람에게 다가가는 일', study: '시험 준비', health: '몸 돌보는 일', luck: '미뤄 둔 결정', match: '둘 사이 일', giveup: '그만두는 일', breakup: '헤어지는 일', default: '그 일' };
  var YESNO_VERB = { go: '나서도 되는', wait: '한 박자 늦추는', turn: '방식부터 바꿔야 하는' };
  var YESNO_HINT = {
    contact: { go: '길게 쓰지 말고 한 줄만 보내', wait: '답을 재지 말고 하루 기다려', turn: '전화 대신 문자로 방식부터 바꿔' },
    love: { go: '좋아하는 마음을 한 번 짧게 표현해', wait: '서두르지 말고 한 박자 쉬어', turn: '같은 방식 대신 솔직한 한마디로 바꿔' },
    mind: { go: '궁금한 걸 한 번만 직접 물어', wait: '속마음을 짐작하지 말고 기다려', turn: '재는 말 대신 내 마음부터 말해' },
    marriage: { go: '생활 습관부터 하나씩 맞춰', wait: '서두르지 말고 주말 계획부터 맞춰', turn: '조건보다 생활 이야기부터 다시 꺼내' },
    work: { go: '면접이나 지원서를 넣어', wait: '다음 자리를 정할 때까지 기다려', turn: '같은 자리 대신 다른 방향의 일을 찾아' },
    money: { go: '수입과 지출을 정리해', wait: '큰 지출은 한 달만 미뤄', turn: '쓰는 방식부터 바꿔' },
    relation: { go: '한 사람에게만 먼저 안부를 전해', wait: '나가려던 말이면 하루 묵혀', turn: '더 맞춰 주는 대신 거절 문장을 바꿔' },
    study: { go: '오늘 한 과목부터 시작해', wait: '계획을 정리한 뒤 다음 주에 시작해', turn: '앉아 있는 방식부터 바꿔' },
    health: { go: '오늘 잠과 식사 시간부터 고정해', wait: '무리하지 말고 하루 더 쉬어', turn: '해 오던 방식 대신 검진부터 받아' },
    luck: { go: '미뤄 둔 결정 하나를 꺼내', wait: '서두르지 말고 날짜부터 정해', turn: '계획 방향부터 바꿔' },
    giveup: { go: '미련을 접고 한 번에 정리해', wait: '결정을 한 박자 늦춰', turn: '포기 대신 조건을 하나 바꿔' },
    breakup: { go: '결론을 내리되 마음보다 생활을 먼저 적어', wait: '결론을 늦추고 대화를 한 번 더 해', turn: '헤어질지보다 무엇이 문제인지부터 말해' },
    default: { go: '한 가지부터 움직여', wait: '한 박자 늦춰', turn: '방식부터 바꿔' }
  };
  function yesNoAnswer(c, ctx) {
    var menu = ctx.menu, q = ctx.q;
    var dir = V44.dir(c, menu);
    var code = dir.code || 'wait', label = dir.label || '';
    var hintKey = /(헤어|이별|작별|관계를 끝|끝낼)/.test(q) ? 'breakup' : /(포기|그만두|그만둘|접을|손절|놓아|버릴)/.test(q) ? 'giveup' : (YESNO_HINT[ctx.topic] ? ctx.topic : 'default');
    var tp = YESNO_TOPIC[(hintKey === 'giveup' || hintKey === 'breakup') ? hintKey : ctx.topic] || YESNO_TOPIC.default;
    var lead = { wealth: '답은 “' + label + '” 쪽일세.', love: '답은 “' + label + '”예요.', relation: '답은 “' + label + '”예요.', match: '답은 “' + label + '”야.', newyear: '답은 “' + label + '”예요.' }[menu];
    var codeObj = code === 'go' ? (j(tp, '에') + ' 나서도 되는') : code === 'wait' ? (j(tp, '을') + ' 한 박자 늦추는') : (j(tp, '을') + ' 방식부터 바꿔야 하는');
    var sentence = {
      wealth: '지금은 ' + codeObj + ' 때일세.',
      love: '지금은 ' + codeObj + ' 때예요.',
      relation: '지금은 ' + codeObj + ' 때예요.',
      match: '지금은 ' + codeObj + ' 때야.',
      newyear: '지금은 ' + codeObj + ' 때예요.'
    }[menu];
    var hint = (YESNO_HINT[hintKey] && YESNO_HINT[hintKey][code]) || YESNO_HINT.default[code];
    var hintLine = { wealth: '그래서 오늘은 ' + hint + ' 보게.', love: '그래서 오늘은 ' + hint + ' 보세요.', relation: '그래서 오늘은 ' + hint + ' 보세요.', match: '그래서 오늘은 ' + hint + ' 봐.', newyear: '그래서 오늘은 ' + hint + ' 보세요.' }[menu];
    return { contents: [lead + ' ' + sentence, hintLine, sigSentence(c, menu)], code: code, label: label };
  }

  function whereAnswer(c, ctx) {
    var menu = ctx.menu, topic = ctx.topic, q = ctx.q, s = sig(c);
    var contents = [], p1 = '', p2 = '', todoKind = null, todoPlace = '';
    if (topic === 'work') {
      var wl = workPlaces(c); p1 = wl[0]; p2 = wl[1];
      var wf = {
        wealth: '일자리는 ' + j(p1, '이나') + ' ' + p2 + ' 쪽이 맞네.',
        love: '일자리는 ' + j(p1, '이나') + ' ' + p2 + ' 쪽이 맞아요.',
        relation: '일자리는 ' + j(p1, '이나') + ' ' + p2 + ' 쪽이에요.',
        match: '일자리는 ' + j(p1, '이나') + ' ' + p2 + ' 쪽이야.',
        newyear: '일자리는 ' + j(p1, '이나') + ' ' + p2 + ' 쪽이에요.'
      };
      contents.push(wf[menu]); contents.push(sigSentence(c, menu)); contents.push(timingSentence(c, menu, topic));
      return { contents: contents, todoKind: 'work', todoPlace: p1 };
    }
    if (topic === 'money') {
      var isSource = /(벌|들어|오는|모으|모을|불리)/.test(q) && !/(새|빠지|나가|줄|잃)/.test(q);
      var ph = isSource ? sourcePhrases(c) : leakPhrases(c);
      p1 = ph[0]; p2 = ph[1];
      if (isSource) {
        var sf = {
          wealth: '돈은 ' + j(p1, '이나') + ' ' + p2 + '에서 들어오는 쪽일세.',
          love: '돈은 ' + j(p1, '이나') + ' ' + p2 + '에서 들어오는 쪽이에요.',
          relation: '돈은 ' + j(p1, '이나') + ' ' + p2 + '에서 들어오는 쪽이에요.',
          match: '돈은 ' + j(p1, '이나') + ' ' + p2 + '에서 들어오는 쪽이야.',
          newyear: '돈은 ' + j(p1, '이나') + ' ' + p2 + '에서 들어오는 쪽이에요.'
        };
        contents.push(sf[menu]);
      } else {
        var lf = {
          wealth: '돈은 ' + p1 + '서 먼저 새고, ' + p2 + '서도 샐세.',
          love: '돈은 ' + p1 + '서 먼저 새고, ' + p2 + '서도 새요.',
          relation: '돈은 ' + p1 + '서 먼저 새고, ' + p2 + '서도 새요.',
          match: '돈은 ' + p1 + '서 먼저 새고, ' + p2 + '서도 새.',
          newyear: '돈은 ' + p1 + '서 먼저 새고, ' + p2 + '서도 새요.'
        };
        contents.push(lf[menu]);
      }
      contents.push(sigSentence(c, menu));
      contents.push(timingSentence(c, menu, topic));
      return { contents: contents };
    }
    if (topic === 'health') { var hp = healthPlaces(c); p1 = hp[0]; p2 = hp[1]; todoKind = 'place'; todoPlace = p1; }
    else { var pt = placeTop(c, topic); p1 = pt[0].label; p2 = pt[1].label; todoKind = 'place'; todoPlace = p1; }
    var subj = WHERE_SUBJ[topic] || WHERE_SUBJ.default;
    var f = {
      wealth: subj + ' ' + j(p1, '이나') + ' ' + p2 + ' 같은 자리에서 붙네.',
      love: subj + ' ' + j(p1, '이나') + ' ' + p2 + ' 같은 자리에서 와요.',
      relation: subj + ' ' + j(p1, '이나') + ' ' + p2 + ' 같은 자리에서 와요.',
      match: subj + ' ' + j(p1, '이나') + ' ' + p2 + ' 같은 곳이야.',
      newyear: subj + ' ' + j(p1, '이나') + ' ' + p2 + ' 같은 곳이에요.'
    };
    contents.push(f[menu]);
    contents.push(sigSentence(c, menu));
    contents.push(timingSentence(c, menu, topic, { act: PLACE_ACT[topic] || PLACE_ACT.default }));
    return { contents: contents, todoKind: todoKind, todoPlace: todoPlace, placeLabel: p1 };
  }

  function whenAnswer(c, ctx) {
    var menu = ctx.menu, topic = ctx.topic, q = ctx.q, s = sig(c);
    if (!s.bm) return generalAnswer(c, ctx, false);
    var bm = s.bm, wm = s.wm, y = bm.y || 2027;
    var askWorst = /(힘들|조심|피할|나쁜|안 좋|막히|최악)/.test(q);
    var noun = WHEN_NOUN[topic] || WHEN_NOUN.default;
    var act = actFor(topic, q);
    var av = TOPIC_AVOID[topic] || TOPIC_AVOID.default;
    var bstr = bm.m + '월(' + bm.score + '점)', wstr = wm.m + '월(' + wm.score + '점)';
    var contents = [];
    var luckGeneric = (topic === 'luck' && !/(돈|일|이직|연애|사람|사랑|결혼|공부|시험|건강)/.test(q));
    function avoidLine() {
      if (topic === 'match') return { wealth: wstr + '에는 다투지 말고 밥부터 먹어.', love: wstr + '에는 다투지 말고 밥부터 먹어요.', relation: wstr + '에는 다투지 말고 밥부터 먹어요.', match: wstr + '에는 다투지 말고 밥부터 먹어.', newyear: wstr + '에는 다투지 말고 밥부터 먹어요.' }[menu];
      return { wealth: wstr + '에는 ' + av + ' 보게.', love: wstr + '에는 ' + av + ' 보세요.', relation: wstr + '에는 ' + av + ' 보세요.', match: wstr + '에는 ' + av + ' 봐.', newyear: wstr + '에는 ' + av + ' 보세요.' }[menu];
    }
    if (askWorst) {
      if (luckGeneric) {
        var lw = {
          wealth: '가장 조심할 달은 ' + wstr + '일세. 그 달엔 ' + av + ' 보게. ' + bstr + '에 ' + act + ' 보게.',
          love: '가장 조심할 달은 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.',
          relation: '가장 조심할 달은 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.',
          match: '가장 조심할 달은 ' + wstr + '이야. 그 달엔 다투지 말고 밥부터 먹어. ' + bstr + '에 ' + act + ' 봐.',
          newyear: '2027년에 가장 조심할 달은 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.'
        };
        contents.push(lw[menu]); return { contents: contents };
      }
      var wf = {
        wealth: '제일 힘든 때는 ' + y + '년 ' + wstr + '일세. 그 달엔 ' + av + ' 보게. ' + bstr + '에 ' + act + ' 보게.',
        love: '제일 눌리는 때는 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.',
        relation: '제일 조용한 때는 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.',
        match: '제일 부딪히는 때는 ' + wstr + '이야. 그 달엔 다투지 말고 밥부터 먹어. ' + bstr + '에 ' + act + ' 봐.',
        newyear: '2027년에 제일 힘든 때는 ' + wstr + '이에요. 그 달엔 ' + av + ' 보세요. ' + bstr + '에 ' + act + ' 보세요.'
      };
      contents.push(wf[menu]); return { contents: contents };
    }
    var bYear = (menu === 'newyear') ? '' : y + '년 ';
    var cf;
    if (luckGeneric) {
      cf = {
        wealth: '가장 좋은 달은 ' + y + '년 ' + bstr + '일세.',
        love: '가장 좋은 달은 ' + bstr + '이에요.',
        relation: '가장 좋은 달은 ' + bstr + '이에요.',
        match: '가장 좋은 달은 ' + bstr + '이야.',
        newyear: '2027년에 가장 좋은 달은 ' + bstr + '이에요.'
      };
    } else {
      cf = {
        wealth: j(noun, '은') + ' ' + bYear + bstr + '이 제일 나은 때일세.',
        love: j(noun, '은') + ' ' + bYear + bstr + '이 제일 나은 때예요.',
        relation: j(noun, '은') + ' ' + bYear + bstr + '이 제일 나은 때예요.',
        match: j(noun, '은') + ' ' + bYear + bstr + '이 제일 나은 때야.',
        newyear: j(noun, '은') + ' 2027년 ' + bstr + '이 제일 나은 때예요.'
      };
    }
    contents.push(cf[menu]);
    contents.push({ wealth: '그 달에 ' + act + ' 보게.', love: '그 달에 ' + act + ' 보세요.', relation: '그 달에 ' + act + ' 보세요.', match: '그 달에 ' + act + ' 봐.', newyear: '그 달에 ' + act + ' 보세요.' }[menu]);
    contents.push(avoidLine());
    return { contents: contents };
  }

  function whoKind(q) {
    if (/(피해야|피할|조심해야|조심할|나쁜|독|해로운|꺼려|거리|주의)/.test(q)) return 'avoid';
    if (/(누가\s?먼저|먼저\s?양보|먼저\s?사과|먼저\s?다가|먼저\s?손)/.test(q)) return 'first';
    if (/(귀인|도와줄|도와주|득\s?되는|도움을\s?주|나를\s?도와|곁에\s?남는|도와줄\s?사람)/.test(q)) return 'guin';
    if (/(배우자|신랑|신부|남편|아내|인연|짝|맞는\s?사람|만날\s?사람|어떤\s?이성|어떤\s?남자|어떤\s?여자|결혼할)/.test(q)) return 'partner';
    return 'general';
  }
  function avoidTrait(c) {
    var s = sig(c);
    for (var i = 0; i < SAL_ORDER_DOHWA.length; i++) {
      var n = SAL_ORDER_DOHWA[i];
      if (s.salNames.indexOf(n) >= 0 && AVOID_TRAIT[n]) return AVOID_TRAIT[n];
    }
    if (s.sp.gwan >= 2) return '처음엔 다정한데 나중에 내 시간을 당연하게 쓰려는 쪽';
    return AVOID_GI[s.gi] || AVOID_GI.geum;
  }
  function whoTrait(c, kind) {
    var s = sig(c);
    if (kind === 'avoid') return avoidTrait(c);
    if (kind === 'partner') return BRANCH_TRAIT[c.sj.dayBranch] || '차분한 쪽';
    if (kind === 'guin') {
      var g = mainGuin(c);
      if (g && GUIN_TRAIT[g.name]) return GUIN_TRAIT[g.name];
      return SP_TRAIT[s.topSp] || SP_TRAIT.inp;
    }
    return SP_TRAIT[s.topSp] || SP_TRAIT.inp;
  }
  function firstSide(c) {
    var s = sig(c);
    if (s.singang.level === '신약' || s.sp.inp >= 2) return '상대';
    if (s.sp.sik >= 2 || s.salNames.indexOf('양인살') >= 0) return '당신';
    return '당신';
  }
  var WHO_TAIL = {
    wealth: ['첫인상보다 두 번째 만남이 편한 사람을 눈여겨보게.', '말보다 약속을 지키는 사람을 곁에 두게.', '새 사람보다 자주 보는 얼굴 중에서 찾아보게.'],
    love: ['첫인상보다 두 번째 만남이 편한 사람이 오래 가요.', '말보다 약속을 지키는 사람을 보세요.', '새 사람보다 자주 보는 얼굴 중에서 찾아보세요.'],
    relation: ['말보다 약속을 지키는지부터 보세요.', '첫인상보다 두 번째 만남이 편한 사람을 남겨 두세요.', '새 사람보다 자주 보는 얼굴 중에서 찾아보세요.'],
    match: ['첫인상보다 세 번째 만남이 편한 사람을 봐.', '말보다 약속을 지키는 사람이 오래 가.', '새 사람보다 자주 보는 얼굴 중에서 찾아봐.'],
    newyear: ['첫인상보다 두 번째 만남이 편한 사람이 오래 남아요.', '말보다 약속을 지키는 사람을 곁에 두세요.', '새 사람보다 자주 보는 얼굴 중에서 찾아보세요.']
  };
  var WHO_AVOID_TAIL = {
    wealth: '처음엔 다정하게 다가오니 세 번째 만남에서 본모습을 보게.',
    love: '처음엔 다정하게 다가오니 세 번째 만남에서 본모습을 보세요.',
    relation: '처음엔 다정하게 다가오니 세 번째 만남에서 본모습을 보세요.',
    match: '처음엔 다정하게 다가오니 세 번째 만남에서 본모습을 봐.',
    newyear: '처음엔 다정하게 다가오니 세 번째 만남에서 본모습을 보세요.'
  };
  function whoAnswer(c, ctx) {
    var menu = ctx.menu, q = ctx.q, s = sig(c), call = callOf(c);
    var kind = whoKind(q) || 'general';
    var T = whoTrait(c, kind), Z = BR_ZODIAC[s.mateBranch] + '띠';
    var contents = [];
    if (kind === 'first') {
      var who = firstSide(c);
      var ff = {
        wealth: '먼저 손을 내미는 쪽은 ' + who + ' 쪽일세. 상대가 맞으면 그 사람도 한 걸음은 움직이게.',
        love: '먼저 손을 내미는 쪽은 ' + who + ' 쪽이에요. 그 사람이 맞으면 한 걸음은 돌아와요.',
        relation: '먼저 손을 내미는 쪽은 ' + who + ' 쪽이에요. 상대도 한 걸음은 움직여요.',
        match: '먼저 양보하는 쪽은 ' + who + ' 쪽이야. 한 번 손 내밀면 다음 차례는 돌아와.',
        newyear: '먼저 손을 내미는 쪽은 ' + who + ' 쪽이에요. 2027년에는 그 한 걸음이 먼저 통해요.'
      };
      contents.push(ff[menu]); contents.push(sigSentence(c, menu)); contents.push(pick(WHO_TAIL[menu], c.seed + 91));
      return { contents: contents, trait: T, zodiac: Z, kind: kind };
    }
    if (kind === 'avoid') {
      var af = {
        wealth: '자네가 조심할 사람은 ' + T + '일세.',
        love: call + '이 조심할 사람은 ' + T + '이에요.',
        relation: '당신이 조심할 사람은 ' + T + '이에요.',
        match: '둘이 조심할 사람은 ' + T + '이야.',
        newyear: '2027년에 조심할 사람은 ' + T + '이에요.'
      };
      contents.push(af[menu]); contents.push(sigSentence(c, menu)); contents.push(WHO_AVOID_TAIL[menu]);
      return { contents: contents, trait: T, zodiac: Z, kind: kind };
    }
    var zPart = '띠로 보면 ' + j(Z, '가') + ' 잘 맞' + (menu === 'wealth' || menu === 'match' ? '네.' : '고요.');
    var fr;
    if (kind === 'guin') {
      fr = {
        wealth: '자네 돈을 도와줄 사람은 ' + T + '일세. ' + zPart,
        love: call + '에게 귀인이 되는 사람은 ' + T + '이에요. ' + zPart,
        relation: '당신에게 귀인은 ' + T + '이에요. ' + zPart,
        match: '둘 사이에 귀인이 되는 사람은 ' + T + '이야. ' + zPart,
        newyear: '2027년에 당신을 도와줄 사람은 ' + T + '이에요. ' + zPart
      };
    } else if (kind === 'partner') {
      fr = {
        wealth: '돈을 함께할 배우자는 ' + T + '일세. ' + zPart,
        love: call + '에게 배우자로 맞는 사람은 ' + T + '이에요. ' + zPart,
        relation: '당신 곁에 오래 남을 사람은 ' + T + '이에요. ' + zPart,
        match: '둘 중 한 사람에게 맞는 인연은 ' + T + '이야. ' + zPart,
        newyear: '2027년에 인연으로 들어올 사람은 ' + T + '이에요. ' + zPart
      };
    } else {
      fr = {
        wealth: '자네 곁에 남는 사람은 ' + T + '일세. ' + zPart,
        love: call + ' 곁에 남는 사람은 ' + T + '이에요. ' + zPart,
        relation: '당신 곁에 남는 사람은 ' + T + '이에요. ' + zPart,
        match: '둘 사이에 남는 사람은 ' + T + '이야. ' + zPart,
        newyear: '2027년에 곁에 남는 사람은 ' + T + '이에요. ' + zPart
      };
    }
    contents.push(fr[menu]); contents.push(sigSentence(c, menu));
    var tail = pick(WHO_TAIL[menu], c.seed + 93);
    if (tail && tail.indexOf('잘 맞') < 0) contents.push(tail);
    return { contents: contents, trait: T, zodiac: Z, kind: kind };
  }

  function thesisFor(c, topic, q) {
    var t = String(q || '');
    if (topic === 'work' && /부업/.test(t)) return '부업은 본업을 흔들지 않는 선에서 작게 시작하는 것';
    if (topic === 'work' && /이직/.test(t)) return '이직은 불만보다 다음 자리를 먼저 정하고 움직이는 것';
    if (topic === 'work' && /사업|창업/.test(t)) return '사업은 아이디어보다 돈이 끊기지 않는 기간을 먼저 재는 것';
    if (topic === 'money' && /투자|주식|코인/.test(t)) return '투자는 버는 쪽보다 잃지 않는 쪽을 먼저 정하는 것';
    if (topic === 'money' && /잃은|돌아와|돌아오|돌려받|찾을 수/.test(t)) return '잃은 돈은 쫓기보다 지금 새는 곳부터 막는 것';
    if (topic === 'money' && /빚|대출|갚/.test(t)) return '빚은 갚는 속도보다 새로 늘리지 않는 것';
    if (topic === 'love' && /헤어|이별|재회/.test(t)) return '흔들리는 사이는 감정보다 연락의 차례를 다시 정하는 것';
    if ((topic === 'love' || topic === 'mind' || topic === 'contact') && /표현|마음|고백|다가/.test(t)) return '마음은 재기보다 한 번 짧게 표현하는 것';
    if (topic === 'relation' && /구설|뒤말|오해|말/.test(t)) return '구설은 사람을 늘리기보다 말을 아끼는 것';
    if (topic === 'relation' && /거리|피하|조심|지쳐/.test(t)) return '사람 사이는 가까이보다 알맞은 거리를 두는 것';
    if (topic === 'match' && /싸우|다투|부딪|화/.test(t)) return '다툼은 이기는 것보다 멈추는 차례를 정하는 것';
    if (topic === 'match' && /결혼/.test(t)) return '결혼은 마음보다 생활 습관과 돈 이야기부터 맞추는 것';
    return GEN_THESIS[topic] || GEN_THESIS.default;
  }
  function howAnswer(c, ctx) {
    var menu = ctx.menu, topic = ctx.topic, s = sig(c);
    var core = thesisFor(c, topic, ctx.q);
    var c1 = { wealth: core + '이 먼저일세.', love: core + '이 먼저예요.', relation: core + '이 먼저예요.', match: core + '이 먼저야.', newyear: core + '이 먼저예요.' }[menu];
    var yh = YONG_HINT[s.yong] || YONG_HINT.geum;
    /* v50 — '모자라'는 비어 있는 기운(부족한 오행) 기준으로 통일. 도움이 되는 쪽은 용신 방향(yh) */
    var c2 = {
      wealth: '지금 사주는 ' + EL_KO[s.lack] + ' 기운이 비어 있고, 약보다는 ' + yh + ' 쪽이 낫네.',
      love: '지금 사주는 ' + EL_KO[s.lack] + ' 기운이 비어 있고, 약보다는 ' + yh + ' 쪽이 잘 맞아요.',
      relation: '지금 사주는 ' + EL_KO[s.lack] + ' 기운이 비어 있고, 약보다는 ' + yh + ' 쪽이 잘 맞아요.',
      match: '지금 둘 사이는 ' + EL_KO[s.lack] + ' 기운이 비어 있고, 약보다는 ' + yh + ' 쪽이 잘 맞아.',
      newyear: '지금 사주는 ' + EL_KO[s.lack] + ' 기운이 비어 있고, 약보다는 ' + yh + ' 쪽이 잘 맞아요.'
    }[menu];
    var c3 = { wealth: '아래 세 가지를 이번 주에 해 보게.', love: '아래 세 가지를 이번 주에 해 보세요.', relation: '아래 세 가지를 이번 주에 해 보세요.', match: '아래 세 가지를 이번 주에 해 봐.', newyear: '아래 세 가지를 이번 주에 해 보세요.' }[menu];
    return { contents: [c1, c2, c3] };
  }

  function whyCause(c, topic, q) {
    var s = sig(c), sp = s.sp, top = s.topSp;
    if (topic === 'money') {
      var m = { mok: '들어온 돈을 붙잡아 둘 힘이 약한 것', hwa: '쓸 곳과 아닌 곳을 가르는 차례가 늦는 것', to: '돈이 머무는 자리를 잡지 못하는 것', geum: '줄여야 할 지출을 오래 끌고 가는 것', su: '지난 지출을 오래 곱씹느라 다음 결정이 늦는 것' };
      return m[s.lack] || m.to;
    }
    if (topic === 'work') {
      var w = { bi: '벌여 놓은 일을 나눠 맡기지 못하고 혼자 떠안는 것', sik: '생각이 여러 갈래로 흩어 마무리가 늦는 것', jae: '돈이 되는 일부터 손대다 진짜 하고 싶은 일을 미루는 것', gwan: '책임을 다 받으려다 정작 내 일을 뒤로 미루는 것', inp: '배우고 준비만 하다 시작을 미루는 것' };
      return w[top] || w.inp;
    }
    if (topic === 'mind' && /끌리|매력|좋아하/.test(String(q || ''))) return '내게 부족한 ' + EL_KO[s.lack] + ' 기운을 가진 사람에게 먼저 끌리는 것';
    if (topic === 'love' || topic === 'mind' || topic === 'marriage') {
      var l = { bi: '혼자가 편해져 마음의 문을 먼저 닫는 것', sik: '마음은 앞서는데 표현을 아끼는 것', jae: '상대를 조건으로 먼저 재는 것', gwan: '상대 눈치를 보다 내 마음을 뒤로 미루는 것', inp: '생각이 길어져 먼저 말을 못 거는 것' };
      if (topic === 'marriage') {
        var m3 = ['생활의 차례보다 마음만 앞서는 것', '조건을 재느라 정작 함께하는 시간을 줄이는 것', '서운한 걸 참다 한꺼번에 터뜨리는 것'];
        return pick(m3, c.seed + 41);
      }
      return l[top] || l.inp;
    }
    if (topic === 'contact') {
      var ct = { bi: '먼저 연락하는 쪽이 지는 것처럼 느끼는 것', sik: '하고 싶은 말이 많아 길게 쓰다 지치는 것', jae: '상대 반응을 계산으로 먼저 따지는 것', gwan: '답을 재다가 보내는 때를 놓치는 것', inp: '메시지를 쓰고 지우기를 반복하는 것' };
      return ct[top] || ct.inp;
    }
    if (topic === 'relation') {
      var r = { bi: '사람을 넓게 만나다 정작 내 편을 안 만드는 것', sik: '할 말을 다 해 놓고 뒤에 혼자 곱씹는 것', jae: '주는 만큼 돌아와야 서운해하는 것', gwan: '책임을 다 받으려다 먼저 지치는 것', inp: '말을 다 듣고도 내 속을 안 꺼내는 것' };
      return r[top] || r.inp;
    }
    if (topic === 'study') {
      var st = { bi: '같이 하는 사람 눈치를 보다 진도를 놓치는 것', sik: '이해한 척 넘기고 정리하는 차례를 건너뛰는 것', jae: '성적이나 결과부터 생각하다 시작을 미루는 것', gwan: '계획을 빽빽하게 짜다 지치는 것', inp: '외우기만 하고 꺼내 쓰는 연습이 적은 것' };
      return st[top] || st.inp;
    }
    if (topic === 'health') {
      var h = { mok: '쉬는 날이어도 머리가 멈추지 않는 것', hwa: '감정이 오르면 잠부터 잃는 것', to: '식사 시간이 들쭉날쭉한 것', geum: '해야 할 건강 관리를 미루는 것', su: '물을 덜 마시고 늦게까지 깨 있는 것' };
      return h[s.lack] || h.to;
    }
    if (topic === 'match') {
      if (s.chung >= 1 || s.other >= 1) return '같은 말을 서로 다르게 듣고 부딪히는 것';
      var mm = { bi: '둘 다 양보보다 내 말이 맞다는 쪽을 먼저 세우는 것', sik: '화가 나면 말이 먼저 튀어나오는 것', jae: '서로 바라는 속도를 재느라 지치는 것', gwan: '서운한 걸 말로 안 꺼내고 쌓아 두는 것', inp: '생각이 많아 연락의 차례가 늦어지는 것' };
      return mm[top] || '서로 바라는 속도가 다른 것';
    }
    if (topic === 'luck') {
      var y = { bi: '주변 이야기에 내 속도를 빼앗기는 것', sik: '의욕만 앞서 지치기 쉬운 것', jae: '돈 걱정을 먼저 해서 움직임이 굳는 것', gwan: '한 해의 계획을 너무 많이 잡는 것', inp: '생각만 길어져 시작을 2027년으로 미루는 것' };
      return y[top] || y.inp;
    }
    if (topic === 'giveup') return '미련보다 그 일에 쓰는 시간을 아직 세지 않은 것';
    return '지금 필요한 ' + EL_KO[s.yong] + ' 기운은 안 쓰고 ' + EL_KO[s.gi] + ' 쪽으로만 미는 것';
  }
  function whyAnswer(c, ctx) {
    var menu = ctx.menu, topic = ctx.topic;
    var cause = whyCause(c, topic, ctx.q);
    var c1 = { wealth: cause + '이 원인일세.', love: cause + '이 이유예요.', relation: cause + '이 이유예요.', match: cause + '이 이유야.', newyear: cause + '이 이유예요.' }[menu];
    return { contents: [c1, sigSentence(c, menu)] };
  }

  function sideOf(opt) {
    var s = String(opt || '');
    var chg = /(이직|옮|바꾸|바꿔|시작|도전|해\s?볼|해볼|새로|고백|연락|먼저|나가|나갈|창업|사업|유학|이사|결혼|재회|수락|받아|솔직|말하|표현|움직|전진|투자|주식|코인|거리를|떠나|정리|끊|손절|그만|참말)/;
    var stay = /(남|유지|계속|기다|참을|포기|관두|쉬|접|놔|거절|그대로|멈춰|있기|있을까|보류|지켜|버티|모으|모을|저축|적금|예금|갚|상환|말까)/;
    if (chg.test(s)) return 'chg';
    if (stay.test(s)) return 'stay';
    return null;
  }
  function choiceAnswer(c, ctx) {
    var menu = ctx.menu, q = ctx.q, s = sig(c);
    var pair = extractChoice(q);
    if (!pair) return generalAnswer(c, ctx, false);
    var sa = sideOf(pair.a), sb = sideOf(pair.b);
    if (!sa || !sb || sa === sb) return generalAnswer(c, ctx, false);
    var changeOpt = sa === 'chg' ? pair.a : pair.b;
    var stayOpt = sa === 'chg' ? pair.b : pair.a;
    var dir = V44.dir(c, menu), code = dir.code || 'wait';
    var win = code === 'go' ? changeOpt : stayOpt;
    var codePhrase = { go: '먼저 움직이는', wait: '한 박자 늦추는', turn: '방식을 바꾸는' }[code];
    var c1 = {
      wealth: '둘 중 고르면 「' + win + '」 쪽일세. 지금은 ' + codePhrase + ' 쪽에 힘이 실려 있네.',
      love: '둘 중 고르면 「' + win + '」 쪽이에요. 지금은 ' + codePhrase + ' 쪽에 힘이 실려 있어요.',
      relation: '둘 중 고르면 「' + win + '」 쪽이에요. 지금은 ' + codePhrase + ' 쪽에 힘이 실려 있어요.',
      match: '둘 중 고르면 「' + win + '」 쪽이야. 지금은 ' + codePhrase + ' 쪽에 힘이 실려 있어.',
      newyear: '둘 중 고르면 「' + win + '」 쪽이에요. 지금은 ' + codePhrase + ' 쪽에 힘이 실려 있어요.'
    }[menu];
    return { contents: [c1, sigSentence(c, menu)], code: code, label: dir.label || '', win: win };
  }

  function mindAnswer(c, ctx) {
    var menu = ctx.menu, s = sig(c);
    var hasP = !!(c.hasPartner && c.partner && c.partner.dayBranch !== null && c.partner.dayBranch !== undefined);
    var pt = hasP ? (BRANCH_TRAIT[c.partner.dayBranch] || '속을 잘 안 보여 주는 쪽') : null;
    var c1;
    if (hasP && pt) {
      c1 = { wealth: '그 사람 마음은 ' + pt + '일세. 말보다 행동부터 보게.', love: '그 사람 마음은 ' + pt + '이에요. 말보다 행동부터 보세요.', relation: '그 사람 마음은 ' + pt + '이에요. 말보다 행동부터 보세요.', match: '그 사람 마음은 ' + pt + '이야. 말보다 행동부터 봐.', newyear: '그 사람 마음은 ' + pt + '이에요. 말보다 행동부터 보세요.' }[menu];
    } else {
      c1 = { wealth: '그 사람 속마음은 말로 다 안 꺼낸 쪽일세. 재는 것보다 한 번 겪어 보게.', love: '그 사람 속마음은 아직 다 꺼내지 않은 쪽이에요. 재기보다 한 번 겪어 보세요.', relation: '그 사람 속마음은 겉으로 다 안 보여 주는 쪽이에요. 짐작보다 한 번 겪어 보세요.', match: '그 사람 속마음은 말보다 행동에 먼저 나오는 쪽이야. 한 번 겪어 봐.', newyear: '그 사람 속마음은 아직 다 꺼내지 않은 쪽이에요. 재기보다 한 번 겪어 보세요.' }[menu];
    }
    return { contents: [c1, sigSentence(c, menu), timingSentence(c, menu, 'mind')] };
  }
  function generalAnswer(c, ctx, isNoq) {
    var menu = ctx.menu, topic = ctx.topic, s = sig(c);
    if (topic === 'mind' && !isNoq) return mindAnswer(c, ctx);
    var thesis = thesisFor(c, topic, ctx.q);
    var c1 = { wealth: thesis + '이 맞는 쪽일세.', love: thesis + '이 맞는 쪽이에요.', relation: thesis + '이 맞는 쪽이에요.', match: thesis + '이 맞는 쪽이야.', newyear: thesis + '이 맞는 쪽이에요.' }[menu];
    if (menu === 'match' && /(몇\s?점|점수|궁합)/.test(ctx.q || '') && typeof c.pct === 'number') {
      var relTxt = (c.relLabel && c.relLabel[0]) ? ' (' + c.relLabel[0] + ')' : '';
      c1 = '두 사람 궁합은 ' + c.pct + '점' + relTxt + '이야.';
    }
    return { contents: [c1, sigSentence(c, menu), timingSentence(c, menu, topic)] };
  }
  function greetAnswer(c, ctx) {
    var menu = ctx.menu;
    var c1 = {
      wealth: '반갑네. 서당에 온 김에 2027년 돈부터 짚어 주겠네.',
      love: '반가워요. 서당에 온 김에 인연의 흐름부터 짚어 드릴게요.',
      relation: '반가워요. 서당에 온 김에 사람 사이의 흐름부터 짚어 드릴게요.',
      match: '반가워. 서당에 온 김에 둘 사이부터 짚어 줄게.',
      newyear: '반가워요. 서당에 온 김에 2027년 흐름부터 짚어 드릴게요.'
    }[menu];
    var g = generalAnswer(c, ctx, false);
    return { contents: [c1].concat(g.contents.slice(0, 2)) };
  }
  function edgeAnswer(c, ctx) {
    var menu = ctx.menu;
    var c1 = {
      wealth: '그건 사주로 단정할 수 없는 질문일세. 대신 지금 흐름부터 짚어 주겠네.',
      love: '그건 사주로 단정할 수 없어요. 대신 지금 마음의 흐름부터 짚어 드릴게요.',
      relation: '그건 사주로 단정할 수 없어요. 대신 지금 사람 사이 흐름부터 짚어 드릴게요.',
      match: '그건 사주로 단정할 수 없어. 대신 둘 사이 흐름부터 짚어 줄게.',
      newyear: '그건 사주로 단정할 수 없어요. 대신 2027년 흐름부터 짚어 드릴게요.'
    }[menu];
    var g = generalAnswer(c, ctx, false);
    return { contents: [c1].concat(g.contents.slice(0, 2)) };
  }
  function crisisAnswer(c, ctx) {
    var menu = ctx.menu;
    var c1 = {
      wealth: '그 말은 사주로 풀 문제가 아닐세. 지금 마음이 너무 무거우면 109(자살예방 상담전화)나 가까운 사람에게 바로 이야기하게.',
      love: '그 말은 사주로 풀 문제가 아니에요. 지금 마음이 너무 무거우면 109(자살예방 상담전화)나 가까운 사람에게 바로 이야기해 주세요.',
      relation: '그 말은 사주로 풀 문제가 아니에요. 지금 마음이 너무 무거우면 109(자살예방 상담전화)나 가까운 사람에게 바로 이야기해 주세요.',
      match: '그 말은 사주로 풀 문제가 아니야. 지금 마음이 너무 무거우면 109(자살예방 상담전화)나 가까운 사람에게 바로 이야기해 줘.',
      newyear: '그 말은 사주로 풀 문제가 아니에요. 지금 마음이 너무 무거우면 109(자살예방 상담전화)나 가까운 사람에게 바로 이야기해 주세요.'
    }[menu];
    var c2 = {
      wealth: '서당은 잠깐 접어 두고, 오늘은 자네 곁에 있는 한 사람부터 만나게.',
      love: '서당은 잠깐 접어 두고, 오늘은 곁에 있는 한 사람부터 만나 주세요.',
      relation: '서당은 잠깐 접어 두고, 오늘은 곁에 있는 한 사람부터 만나 주세요.',
      match: '서당은 잠깐 접어 두고, 오늘은 곁에 있는 한 사람부터 만나 줘.',
      newyear: '서당은 잠깐 접어 두고, 오늘은 곁에 있는 한 사람부터 만나 주세요.'
    }[menu];
    return { contents: [c1, c2] };
  }
  var GREET_RE = /^(안녕|하이|반가|고마|감사|잘\s?부탁|ㅎㅇ|hello|hi\b|헬로)/i;
  var CRISIS_RE = /(죽고\s?싶|죽겠|자살|살기\s?싫|사라지고\s?싶|때려치우고\s?죽|극단적)/;
  var EDGE_RE = /(죽을|죽는|죽나|죽어|수명|언제\s?죽|로또|복권|당첨\s?번호|주식\s?종목|종목\s?추천|암에|질병|임신|아들|딸|날씨|기온|시험\s?문제|정답)/;

  /* ---------------- 실천 3가지 ---------------- */
  function buildTodos(c, ctx, ans, body) {
    var menu = ctx.menu, topic = ctx.topic, s = sig(c), tw = TOPIC_WORD[topic] || TOPIC_WORD.default, call = callOf(c);
    var out = [], r1 = '';
    var yAct = YONG_ACT[s.yong] || YONG_ACT.geum, gAvoid = GI_AVOID[s.gi] || GI_AVOID.geum, sAct = (SP_ACT[s.topSp] || SP_ACT.inp).replace(/\{\{TW\}\}/g, tw);
    if (ans.intent === 'where' && body.todoPlace && body.todoKind === 'place') {
      var P = body.todoPlace;
      var PRED = WHERE_TODO[topic] || WHERE_TODO.default;
      r1 = {
        wealth: '이번 주에 ' + P + ' 같은 자리에 한 번 나가 보게. 그곳이 ' + PRED + '일세.',
        love: '이번 주에 ' + P + ' 같은 자리에 한 번 나가 보세요. 그곳이 ' + PRED + '예요.',
        relation: '이번 주에 ' + P + ' 같은 자리에 한 번 나가 보세요. 그곳이 ' + PRED + '예요.',
        match: '이번 주에 ' + P + ' 같은 자리에 한 번 나가 봐. 그곳이 ' + PRED + '야.',
        newyear: '이번 주에 ' + P + ' 같은 자리에 한 번 나가 보세요. 그곳이 ' + PRED + '예요.'
      }[menu];
    } else if (ans.intent === 'where' && body.todoPlace && body.todoKind === 'work') {
      var W = body.todoPlace;
      r1 = {
        wealth: '이번 주에 ' + W + ' 쪽 공고를 하나 찾아 보게. 그게 일자리를 여는 첫걸음일세.',
        love: '이번 주에 ' + W + ' 쪽 공고를 하나 찾아 보세요. 그게 일자리를 여는 첫걸음이에요.',
        relation: '이번 주에 ' + W + ' 쪽 공고를 하나 찾아 보세요. 그게 일자리를 여는 첫걸음이에요.',
        match: '이번 주에 ' + W + ' 쪽 공고를 하나 찾아 봐. 그게 일자리를 여는 첫걸음이야.',
        newyear: '이번 주에 ' + W + ' 쪽 공고를 하나 찾아 보세요. 그게 일자리를 여는 첫걸음이에요.'
      }[menu];
    } else if (ans.intent === 'when' && s.bm) {
      var bstr = s.bm.m + '월(' + s.bm.score + '점)';
      var act = actFor(topic, ctx.q);
      r1 = {
        wealth: bstr + '에 ' + act + ' 보게. 달력에 먼저 표시해 두면 놓치지 않네.',
        love: bstr + '에 ' + act + ' 보세요. 달력에 먼저 표시해 두면 놓치지 않아요.',
        relation: bstr + '에 ' + act + ' 보세요. 달력에 먼저 표시해 두면 놓치지 않아요.',
        match: bstr + '에 ' + act + ' 봐. 달력에 먼저 표시해 두면 놓치지 않아.',
        newyear: bstr + '에 ' + act + ' 보세요. 달력에 먼저 표시해 두면 놓치지 않아요.'
      }[menu];
    } else {
      r1 = {
        wealth: '오늘 ' + yAct + ' 보게. ' + tw + '에 제일 먼저 필요한 게 그거일세.',
        love: '오늘 ' + yAct + ' 보세요. ' + tw + '에 제일 먼저 필요한 게 그거예요.',
        relation: '오늘 ' + yAct + ' 보세요. ' + tw + '에 제일 먼저 필요한 게 그거예요.',
        match: '오늘 ' + yAct + ' 봐. ' + tw + '에 제일 먼저 필요한 게 그거야.',
        newyear: '오늘 ' + yAct + ' 보세요. ' + tw + '에 제일 먼저 필요한 게 그거예요.'
      }[menu];
    }
    var r2 = {
      wealth: '오늘부터 ' + gAvoid + ' 말게. ' + tw + '에서 자주 새는 곳이 거기일세.',
      love: '오늘부터 ' + gAvoid + ' 마세요. ' + tw + '에서 자주 지치는 자리가 거기예요.',
      relation: '오늘부터 ' + gAvoid + ' 마세요. ' + tw + '에서 자주 지치는 자리가 거기예요.',
      match: '오늘부터 ' + gAvoid + ' 마. ' + tw + '에서 자주 부딪히는 자리가 거기야.',
      newyear: '오늘부터 ' + gAvoid + ' 마세요. ' + tw + '에서 자주 흐트러지는 자리가 거기예요.'
    }[menu];
    var r3 = {
      wealth: '오늘 ' + sAct + ' 보게. 자네 ' + SP_PLAIN[s.topSp] + '이 제일 센 쪽이니, 그 힘을 오늘 한 번만 써 보게.',
      love: '오늘 ' + sAct + ' 보세요. ' + call + '의 ' + SP_PLAIN[s.topSp] + '을 오늘 한 번만 꺼내 보는 거예요.',
      relation: '오늘 ' + sAct + ' 보세요. 당신의 ' + SP_PLAIN[s.topSp] + '이 필요한 자리가 오늘 한 번은 올 거예요.',
      match: '오늘 ' + sAct + ' 봐. 네가 타고난 ' + SP_PLAIN[s.topSp] + ', 그걸 오늘 한 번 꺼내 보자는 거야.',
      newyear: '오늘 ' + sAct + ' 보세요. 2027년에 쓸 당신의 ' + SP_PLAIN[s.topSp] + '을 오늘 한 번 써 보는 거예요.'
    }[menu];
    out.push(r1, r2, r3);
    return out;
  }

  /* ---------------- 근거·문장 조립 ---------------- */
  function basisFor(c, ctx, ans) {
    if (!ans.hasQ) return '질문 없이 타고난 기질과 고른 상황, 2027년 달의 흐름으로 먼저 짚어 본 답이에요.';
    var ik = INTENT_KO[ans.intent] || '일반', tk = TOPIC_KO[ctx.topic] || '종합';
    var s = sig(c), detail = '';
    if (ans.intent === 'when' && s.bm) detail = '2027년 1~12월 달 흐름 점수에서 가장 높은 달 ' + s.bm.m + '월(' + s.bm.score + '점)과 가장 낮은 달 ' + s.wm.m + '월(' + s.wm.score + '점)을 골랐어요.';
    else if (ans.intent === 'where') detail = '타고난 기질과 귀인, 부족한 기운, 달의 흐름을 점수로 매겨 자리 유형을 골랐어요.';
    else if (ans.intent === 'who') detail = '타고난 기질과 띠, 귀인에서 사람의 행동 성향을 골랐어요.';
    else if (ans.intent === 'yesno') detail = '타고난 기운의 세기와 기질, 질문 주제에 맞는 힘의 분포로 방향을 정했어요.';
    else if (ans.intent === 'choice') detail = '두 선택지의 방향과 타고난 기질의 흐름을 겹쳐 골랐어요.';
    else detail = '부족한 기운과 기질, 2027년 달의 흐름을 겹쳐 봤어요.';
    return '질문을 ' + ik + ' 질문, 주제는 ' + j(tk, '으로') + ' 읽었어요. ' + detail;
  }
  function extraFor(c, ctx, ans) {
    var ik = INTENT_KO[ans.intent] || '일반', tk = TOPIC_KO[ctx.topic] || '종합';
    var s = sig(c), bits = [];
    bits.push('질문 의도는 ' + ik + ', 주제는 ' + j(tk, '으로') + ' 읽었습니다.');
    if (ans.intent === 'when' && s.bm) bits.push('2027년 최고 달 ' + s.bm.m + '월(' + s.bm.score + '점) · 가장 낮은 달 ' + s.wm.m + '월(' + s.wm.score + '점).');
    else if (ans.intent === 'where') bits.push('일지·신살·귀인·부족한 오행·용신으로 자리 유형을 골랐습니다.');
    else if (ans.intent === 'who') bits.push('일지·육합 띠(' + BR_ZODIAC[s.mateBranch] + '띠)·귀인·십성으로 사람의 성향을 골랐습니다.');
    else if (ans.dirCode) bits.push('판정은 「' + (ans.dirLabel || '') + '」.');
    return bits.join(' ');
  }

  function assemble(c) {
    if (c.__v45ans) return c.__v45ans;
    var menu = c.menu, has = V44.hasQ(c), qRaw = has ? cleanQ(c.question) : '';
    var qShow = showQ(qRaw);
    var topic = has ? (detectTopic(qRaw, menu) || menuDefaultTopic(menu)) : menuDefaultTopic(menu);
    var intent = has ? detectIntent(c, qRaw, topic) : 'general';
    var ctx = { c: c, menu: menu, q: qRaw, topic: topic, intent: intent, hasQ: has };
    var opener = '', body = null;
    var plainOpen = false;
    if (!has) { opener = NOQ_LEAD[menu]; body = generalAnswer(c, ctx, true); }
    else if (CRISIS_RE.test(qRaw)) { plainOpen = true; body = crisisAnswer(c, ctx); }
    else if (GREET_RE.test(qRaw)) { plainOpen = true; body = greetAnswer(c, ctx); }
    else {
      opener = OPEN[menu](qShow);
      if (EDGE_RE.test(qRaw)) body = edgeAnswer(c, ctx);
      else if (intent === 'yesno') body = yesNoAnswer(c, ctx);
      else if (intent === 'where') body = whereAnswer(c, ctx);
      else if (intent === 'when') body = whenAnswer(c, ctx);
      else if (intent === 'who') body = whoAnswer(c, ctx);
      else if (intent === 'how') body = howAnswer(c, ctx);
      else if (intent === 'why') body = whyAnswer(c, ctx);
      else if (intent === 'choice') body = choiceAnswer(c, ctx);
      else body = generalAnswer(c, ctx, false);
    }
    var contents = (body.contents || []).filter(function (x) { return !!x; });
    var blocks = [];
    if (!has) blocks.push(opener + '. ' + contents[0]);
    else if (plainOpen) blocks.push(contents[0]);
    else blocks.push(opener + ' ' + contents[0]);
    for (var i = 1; i < contents.length; i++) blocks.push(contents[i]);
    var ans = {
      hasQ: has, q: has ? qRaw : V44.noqAsk(c), qShow: qShow, menu: menu, topic: topic, intent: intent, opener: opener,
      blocks: blocks, contents: contents, line: contents.join(' '), todos: [], basis: '', extra: '',
      dirCode: body.code || null, dirLabel: body.label || null
    };
    ans.todos = buildTodos(c, ctx, ans, body);
    ans.basis = basisFor(c, ctx, ans);
    ans.extra = extraFor(c, ctx, ans);
    c.__v45ans = ans;
    return ans;
  }

  /* ---------------- 근거 토글 (v44 evToggle과 같은 마크업) ---------------- */
  function escv(s) { return String(s == null ? '' : s); }
  function evBlock(c, extra) {
    var pro = c.pro, sp = pro.sipseong;
    var pins = c.sj.pillars.map(function (p) { return p.s === null ? '—' : E.STEM[p.s] + E.BRANCH[p.b]; }).join(' · ');
    var sal = (pro.sinsal.sal || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + (s.note || ''); }).join(' / ') || '없음';
    var guin = (pro.sinsal.guin || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + (s.note || ''); }).join(' / ') || '없음';
    var rels = [];
    var inn = pro.inner || {};
    /* v52.1 — 삼합·방합은 b가 없다(a에 세 글자). '·undefined'가 찍히지 않게 b가 있을 때만 붙인다 */
    function relTxt(x) { return x.kind + ' ' + x.a + (x.b ? '·' + x.b : '') + '(' + x.at + ')'; }
    (inn.hap || []).forEach(function (x) { rels.push(relTxt(x)); });
    (inn.chung || []).forEach(function (x) { rels.push(relTxt(x)); });
    (inn.other || []).forEach(function (x) { rels.push(relTxt(x)); });
    var rel = rels.slice(0, 6).join(' / ') || '없음';
    var hunk = (c.sj.pillars[3] && c.sj.pillars[3].s === null);
    var u = (pro.unseong || []).filter(function (x) { return !(hunk && x.at === '시지'); }).map(function (x) { return x.at + ' ' + x.name; }).join(' · ');
    var b = (V44.banks && V44.banks[c.menu]) || {};
    var ev04 = b.ev04 || '';
    var body = '<div class="v31-ev-body">' +
      (extra ? '<p>' + esc(extra) + '</p>' : '') +
      '<p>' + esc(c.sjWord) + ' 기준 · ' + esc(ev04) + '</p>' +
      '<p><b>원본</b> ' + esc(pins) + ' · 일주 ' + esc(c.sjWord) + ' · ' + esc(pro.gyeok.label) + '</p>' +
      '<p><b>십성</b> 비겁 ' + sp.bi + ' · 식상 ' + sp.sik + ' · 재성 ' + sp.jae + ' · 관성 ' + sp.gwan + ' · 인성 ' + sp.inp + ' (나를 세우는 힘·표현하는 힘·돈 다루는 힘·규율의 힘·받아들이는 힘의 개수)</p>' +
      '<p><b>신강·신약</b> ' + esc(pro.singang.level) + ' ' + pro.singang.score + ' (내 힘 ' + pro.singang.ratio + '%) · 격국 ' + esc(pro.gyeok.label) + '</p>' +
      '<p><b>용신</b> ' + esc(pro.yongsin.yongKo) + (pro.yongsin.joHuKo ? ' · 조후 ' + esc(pro.yongsin.joHuKo) : '') + ' — 이 사주에 필요한 오행</p>' +
      '<p><b>오행</b> 나무 ' + c.oc.mok + ' · 불 ' + c.oc.hwa + ' · 흙 ' + c.oc.to + ' · 쇠 ' + c.oc.geum + ' · 물 ' + c.oc.su + ' (가장 많은 쪽 ' + EL_KO[c.many] + ', 비어 있는 쪽 ' + EL_KO[c.lack] + ')</p>' +
      '<p><b>신살</b> ' + esc(sal) + '</p><p><b>귀인</b> ' + esc(guin) + '</p>' +
      '<p><b>합충형파</b> ' + esc(rel) + '</p><p><b>12운성</b> ' + esc(u) + '</p>' +
      '<p><b>대운</b> 지금 ' + c.age + '세 ' + esc(c.dwNow) + '(' + esc(c.dwNowRange) + ') · 다음 ' + c.dwNextAge + '세 ' + esc(c.dwNext) + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세</p>' +
      (c.hasPartner ? '<p><b>궁합</b> ' + c.pct + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍 · ' + (c.relLabel ? c.relLabel[0] : '') + '</p>' : '') +
      '</div>';
    return '<details class="v31-ev"><summary><span>근거</span></summary>' + body + '</details>';
  }

  /* ---------------- 04장 본문·제목 ---------------- */
  function doList(items) {
    return '<ul class="dolist">' + items.map(function (t) {
      return '<li><span class="mk">○</span><span>' + esc(t) + '</span></li>';
    }).join('') + '</ul>';
  }
  function chapter4(c, old) {
    var ans = assemble(c);
    var has = ans.hasQ;
    var blocksHtml = ans.blocks.map(function (t) { return '<span class="v42-c">' + esc(t) + '</span>'; }).join('');
    var body = '<div class="v31-hit"><span class="v31-hit-k">' + (has ? '질문 직답' : '먼저 짚는 것') + '</span><p>' + blocksHtml + '</p></div>' +
      doList(ans.todos) +
      evBlock(c, ans.extra);
    return {
      no: 4, title: old.title, sub: has ? (SUB04[ans.menu] || old.sub) : (NOQ_SUB[ans.menu] || old.sub), body: body, sum: null, evi: []
    };
  }

  /* ---------------- 기존 레이어 덮어쓰기 ---------------- */
  var oldFree = C.freeCards;
  C.freeCards = function (c) {
    var arr = oldFree(c);
    if (!c || !MN[c.menu] || !arr || arr.length < 4 || !arr[3]) return arr;
    try {
      var copy = arr.slice();
      copy[3] = chapter4(c, arr[3]);
      return copy;
    } catch (e) { return arr; }
  };
  C.questionAnswer = function (c) {
    if (!c || !MN[c.menu]) return { q: '', hasQ: false, line: '', basis: '' };
    var ans = assemble(c);
    return { q: ans.q, hasQ: ans.hasQ, line: ans.line, basis: ans.basis };
  };

  C.v45 = {
    version: '45', assemble: assemble, detectTopic: detectTopic, detectIntent: detectIntent, extractChoice: extractChoice,
    isYesNo: isYesNo, sig: sig, placeTop: placeTop, whoTrait: whoTrait, whyCause: whyCause, thesisFor: thesisFor
  };
  global.HYContentV45 = C.v45;
})(window);
