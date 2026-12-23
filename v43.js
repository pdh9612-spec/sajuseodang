/* ============================================================
   사주서당(四柱書堂) — v43 레이어 (콘텐츠·부적소 데이터)
   · 02장 과거 문구: '지난 10년(2015~2024년)' 통째 표현 제거 →
     최근 3년 중 세운이 강한 1년 + 현재 반복 패턴 + 확인 질문 (Muse B등급)
     · 연도 범위 3년 이내(올해·작년·재작년) · 간지 표기 금지 · 사건 단정 금지
   · 부적소 고민 유형 5분류(재물·사업 / 연애·인연 / 직장·시험·승진 / 인간관계·구설 / 건강·액막이)
   · 부적 잠금화면 유도 — 5인 선생 말투 한 줄
   · 부적 가격은 단일 9,900원(v43) — 등급·3장 묶음 없음
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent, PR = global.HYPro;
  if (!C) return;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }

  /* ------------------------------------------------------------
     1. 02장 — 최근 3년 중 세운이 강한 1년 + 현재 패턴 + 확인 질문
     ------------------------------------------------------------ */
  var PAST3 = {
    wealth: [
      '{Y}년 무렵에 돈 나가는 일이 몰렸을 걸세. 그때 산 것 중 지금도 쓰는 게 몇 개인지 지금 세어 보겠나?',
      '{Y}년 무렵에 통장이 유난히 바쁘게 오갔을 걸세. 그때와 지금, 돈이 새는 곳이 같은지 한번 짚어 보겠나?',
      '{Y}년 무렵에 들어오는 돈과 나가는 돈이 한꺼번에 겹쳤을 걸세. 그때 막아 두지 못한 게 지금도 그대로인지 보겠나?'
    ],
    love: [
      '{YREL}, 마음은 있는데 말이 안 나가던 시기였죠? 그때 못 한 말이 아직 남아 있는지 지금 돌아보시겠어요?',
      '{Y}년 무렵에 마음이 앞서고 말은 늦던 때가 있었죠? 그때와 지금, 같은 곳에서 망설이는지 한번 봐요.',
      '{Y}년 무렵에 마음이 흔들렸을 거예요. 그때 못 한 말이 지금도 남아 있는지 지금 돌아보시겠어요?'
    ],
    relation: [
      '{Y}년부터 곁에 두는 사람이 조금씩 바뀌었을 거예요. 그때 멀어진 사람과 가까워진 사람, 지금 나눠 볼 수 있겠어요?',
      '{Y}년부터 사람을 보는 눈이 조금씩 바뀌었을 거예요. 그때와 지금, 내게 남은 사람이 같은지 한번 봐요.',
      '{Y}년 무렵에 사람을 고르는 기준이 흔들렸을 거예요. 그때 멀어진 사람과 가까워진 사람을 지금 세어 볼래요?'
    ],
    match: [
      '둘은 싸우고 나서 푸는 데 걸리는 시간이 매번 같아. {Y}년 무렵에도 그랬는지, 지금은 짧아졌는지 한번 봐.',
      '{Y}년 무렵에 둘 사이 속도가 한 번 어긋났을 거야. 그때와 지금, 먼저 손 내미는 쪽이 같은지 봐.',
      '둘은 서운한 말을 삼켰다가 한꺼번에 터뜨리는 차례가 비슷해. {Y}년 무렵에도 그랬는지 지금도 같은지 봐.'
    ],
    newyear: [
      '{Y}년 무렵은 버티는 해였어요. 그래서 2027년 첫 결정이 평소보다 무겁게 느껴지는 거예요. 그 무게가 어디서 오는지 한번 짚어 볼래요?',
      '{Y}년에는 버티는 해가 이어졌어요. 그때 미뤄 둔 일이 지금도 남아 있는지, 2027년 첫 결정 앞에서 한번 세어 볼래요?',
      '{Y}년 무렵에 마음먹은 일이 쉽게 진행되지 않았을 거예요. 그때와 지금, 미루는 버릇이 같은지 한번 돌아보시겠어요?'
    ]
  };

  function curYear() {
    var y = (new Date()).getFullYear();
    if (!(y >= 2026)) y = 2026;
    return y;
  }
  function yearPhrase(y, ty) {
    if (y === ty) return '올해 초 무렵';
    if (y === ty - 1) return '작년 이맘때쯤';
    return '재작년 무렵';
  }
  /* 최근 3년(올해·작년·재작년) 중 세운이 가장 '강한' 1년 — 합·충의 세기 + 종목에 맞는 십성 */
  function seunScore(c, y, menu) {
    var g = c && c.gender === 'm' ? 'm' : 'f';
    var s = null;
    try { s = (PR && PR.seun) ? PR.seun(c.sj, y, g) : null; } catch (e) { s = null; }
    if (!s) return -(hash(y + '|' + menu + '|' + (c.seed || 0)) % 5);
    var h = s.hit || {};
    var act = Math.abs(h.score || 0);
    var ss = h.sipseong || '';
    var bonus = 0;
    if (menu === 'wealth') bonus = /재/.test(ss) ? 2 : /비견|겁재/.test(ss) ? 2 : 0;
    else if (menu === 'love') bonus = (g === 'm' ? /재/.test(ss) : /관/.test(ss)) ? 2 : 0;
    else if (menu === 'relation') bonus = /비견|겁재|인/.test(ss) ? 1 : 0;
    else if (menu === 'match') bonus = /관|재/.test(ss) ? 1 : 0;
    else bonus = 1;
    var relHit = ((h.hap && h.hap.length) ? 1 : 0) + ((h.chung && h.chung.length) ? 2 : 0);
    return act + bonus + relHit;
  }
  function strongYear(c, menu) {
    var ty = curYear(), ys = [ty - 2, ty - 1, ty], bestY = ys[0], best = -1e9;
    for (var i = 0; i < ys.length; i++) {
      var sc = seunScore(c, ys[i], menu) + ((hash([c.seed || 0, menu, ys[i], 'y3'].join('|')) % 100) / 1000);
      if (sc > best) { best = sc; bestY = ys[i]; }
    }
    return bestY;
  }
  function recentPast(c, menu) {
    if (!c || !PAST3[menu]) return '';
    var ty = curYear(), y = strongYear(c, menu);
    var arr = PAST3[menu];
    var h = hash([c.seed || 0, menu, y, 'recent3'].join('|'));
    var txt = arr[h % arr.length];
    /* v50 — 해가 지금 연도(2026)면 과거형 '2026년 무렵에'가 아니라 '올해'로 읽히게 */
    return pastYearFill(txt, y, ty);
  }
  function pastYearFill(txt, y, ty) {
    var s = String(txt || '');
    if (y === ty) {
      s = s.replace(/\{Y\}년 무렵에도/g, '올해도')
        .replace(/\{Y\}년에도/g, '올해도')
        .replace(/\{Y\}년에는/g, '올해는')
        .replace(/\{Y\}년 무렵에/g, '올해')
        .replace(/\{Y\}년 무렵은/g, '올해는')
        .replace(/\{Y\}년부터/g, '올해부터')
        .replace(/\{Y\}년/g, '올해');
    } else {
      s = s.replace(/\{Y\}/g, String(y));
    }
    return s.replace(/\{YREL\}/g, yearPhrase(y, ty));
  }

  /* ------------------------------------------------------------
     2. 부적소 고민 유형 5분류 — 20종을 고민에 맞게 거른다
     ------------------------------------------------------------ */
  var TAL_CATS = [
    { key: 'money', ko: '재물·사업', han: '財', lead: '돈이 자꾸 새거나, 장사·사업이 막혔나요?' },
    { key: 'love', ko: '연애·인연', han: '緣', lead: '마음이 어긋났거나, 인연이 자꾸 스쳐 가나요?' },
    { key: 'work', ko: '직장·시험·승진', han: '學', lead: '취업·이직·시험·소원, 앞이 잘 안 열리나요?' },
    { key: 'relation', ko: '인간관계·구설', han: '言', lead: '사람 사이에서 말이 돌거나, 기댈 곳이 없나요?' },
    { key: 'guard', ko: '건강·액막이', han: '護', lead: '술자리를 줄이고 싶거나, 액운을 막고 싶나요?' }
  ];
  var TAL_CAT_PATCH = { gwiin: 'relation', guseol: 'relation', geumju: 'guard', samjae: 'guard' };
  if (C.TAL_CATS) C.TAL_CATS = TAL_CATS;
  if (C.TAL) {
    Object.keys(TAL_CAT_PATCH).forEach(function (id) {
      if (C.TAL[id]) C.TAL[id].cat = TAL_CAT_PATCH[id];
    });
  }

  /* ------------------------------------------------------------
     3. 잠금화면 유도 — 5인 선생 말투 한 줄 (Muse 원문)
     ------------------------------------------------------------ */
  var TAL_VOICE = {
    wealth: { who: '산군 선생', line: '폰 열 때마다 보게 걸어 두게' },
    love: { who: '도화 낭자', line: '매일 보이면 마음이 먼저 가요' },
    relation: { who: '월하 각시', line: '하루에 몇 번씩 눈에 닿는 자리에 두세요' },
    match: { who: '애기 동자', line: '잠금화면에 걸어 놔, 매일 보게' },
    newyear: { who: '청운 도령', line: '매일 처음 보는 화면에 두는 게 좋아요' }
  };
  /* 부적소(사주 없이 단독)에서 쓰는 고민 유형 → 선생 대응 */
  var CAT_VOICE = { money: 'wealth', love: 'love', work: 'newyear', relation: 'relation', guard: 'match' };
  function talVoice(menuOrCat, isCat) {
    var k = menuOrCat;
    if (isCat) k = CAT_VOICE[menuOrCat] || 'wealth';
    return TAL_VOICE[k] || TAL_VOICE.wealth;
  }

  C.v43 = {
    version: '43',
    past: recentPast,
    pastTemplates: PAST3,
    strongYear: strongYear,
    cats: TAL_CATS,
    catLead: function (key) {
      for (var i = 0; i < TAL_CATS.length; i++) if (TAL_CATS[i].key === key) return TAL_CATS[i].lead;
      return '';
    },
    voices: TAL_VOICE,
    talVoice: talVoice
  };
  global.HYContentV43 = C.v43;
})(window);
