/* ============================================================
   사주서당(四柱書堂) — zodiac-daily.js (v51)
   「오늘의 띠별 한 줄」 — 명리 일진(천간·지지) 기반 일일 생성 엔진

   · 브라우저와 Node 양쪽에서 같은 코드로 동작한다(UMD).
       브라우저: <script src="zodiac-daily.js?v=51"> → window.HYZodiacDaily
       Node    : require('../zodiac-daily.js')      → tools/build-daily-zodiac.mjs
   · 오늘 날짜의 일진(日辰)을 만세력 공식(engine.js dayPillar와 같은 식)으로 구해
     띠(연지) × 출생연도(연간)마다 오늘의 십성(十神)과 지지 관계(합·충·형·파·해)를
     계산하고, 그 조합에 맞는 한 줄을 고른다. 같은 날·같은 연도면 항상 같은 문장이다.
   · 외부 유료 API·키 없이 동작한다. 「매일 갱신」은
     ① GitHub Actions가 data/daily-zodiac.json을 날마다 새로 커밋하고
     ② 화면은 그 JSON을 먼저 읽고, 날짜가 다르거나 못 읽으면 이 엔진으로 그 자리에서 계산한다.
   · 기존 engine.js·pro.js·content.js는 건드리지 않는 새 파일이다.
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.HYZodiacDaily = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '51';

  var STEM = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var STEM_EL = ['mok', 'mok', 'hwa', 'hwa', 'to', 'to', 'geum', 'geum', 'su', 'su'];
  var BRANCH_EL = ['su', 'to', 'mok', 'mok', 'to', 'hwa', 'hwa', 'to', 'geum', 'geum', 'to', 'su'];
  var EL_KO = { mok: '목', hwa: '화', to: '토', geum: '금', su: '수' };
  var EL_HAN = { mok: '木', hwa: '火', to: '土', geum: '金', su: '水' };
  var GEN = { mok: 'hwa', hwa: 'to', to: 'geum', geum: 'su', su: 'mok' };   // 상생
  var OVER = { mok: 'to', to: 'su', su: 'hwa', hwa: 'geum', geum: 'mok' };  // 상극

  /* 띠 — 子 쥐부터 亥 돼지까지. branch는 지지 index(子=0) */
  var ZODIAC = [
    { key: 'rat', ko: '쥐', han: '子', branch: 0 },
    { key: 'ox', ko: '소', han: '丑', branch: 1 },
    { key: 'tiger', ko: '호랑이', han: '寅', branch: 2 },
    { key: 'rabbit', ko: '토끼', han: '卯', branch: 3 },
    { key: 'dragon', ko: '용', han: '辰', branch: 4 },
    { key: 'snake', ko: '뱀', han: '巳', branch: 5 },
    { key: 'horse', ko: '말', han: '午', branch: 6 },
    { key: 'goat', ko: '양', han: '未', branch: 7 },
    { key: 'monkey', ko: '원숭이', han: '申', branch: 8 },
    { key: 'rooster', ko: '닭', han: '酉', branch: 9 },
    { key: 'dog', ko: '개', han: '戌', branch: 10 },
    { key: 'pig', ko: '돼지', han: '亥', branch: 11 }
  ];

  /* 출생연도 범위 — 1958~2007년생(2026년 기준 만 19세 이상). 띠마다 4~5개 연도 */
  var YEAR_FROM = 1958;
  var YEAR_TO = 2007;

  /* 지지 관계 — 육합·충·파·해·형 표(지지 index 0=子) */
  var YUKHAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  var CHUNG = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3, 4: 10, 10: 4, 5: 11, 11: 5 };
  /* 삼합 — 申子辰(수) · 寅午戌(화) · 亥卯未(목) · 巳酉丑(금) */
  var SAMHAP = [[8, 0, 4], [2, 6, 10], [11, 3, 7], [5, 9, 1]];
  /* 형 — 寅巳申 · 丑戌未 · 子卯 · 辰午酉亥(자형) */
  var HYEONG_PAIRS = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3], [3, 0]];
  var PA = { 0: 9, 9: 0, 1: 4, 4: 1, 2: 11, 11: 2, 3: 6, 6: 3, 5: 8, 8: 5, 7: 10, 10: 7 };
  var HAE = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };

  var REL_KO = { same: '같은 지지', hap6: '육합', hap3: '삼합', chung: '충', hyeong: '형', pa: '파', hae: '해', none: '무관' };
  var SIP_HAN = {
    '비견': '比肩', '겁재': '劫財', '식신': '食神', '상관': '傷官', '편재': '偏財',
    '정재': '正財', '편관': '偏官', '정관': '正官', '편인': '偏印', '정인': '正印'
  };

  /* ------------------------------------------------------------
     십성별 앞문장 — 오늘의 천간이 내 연간(출생연도 천간)에 대해
     어떤 십성인지에 따라 4개 중 하나를 날짜·연도 해시로 고른다.
     ------------------------------------------------------------ */
  var MAIN = {
    '비견': [
      '오늘은 내 기운과 같은 기운이 나란히 서는 날입니다.',
      '오늘은 내 페이스를 지키면 이기는 날입니다.',
      '오늘은 내 편이 하나 늘어서는 날입니다.',
      '오늘은 밀어붙이기보다 가누는 편이 낫습니다.'
    ],
    '겁재': [
      '오늘은 내 몫을 나눠 가질 일이 생기는 날입니다.',
      '오늘은 남의 말에 휩쓸리기 쉬운 날입니다.',
      '오늘은 지갑을 여는 자리를 한 번 더 살피십시오.',
      '오늘은 승부보다 한 걸음 물러서는 편이 낫습니다.'
    ],
    '식신': [
      '오늘은 하던 일이 술술 풀리는 날입니다.',
      '오늘은 부드러운 말에 사람이 따르는 날입니다.',
      '오늘은 나누어 먹는 자리에 복이 붙는 날입니다.',
      '오늘은 손끝에 재주가 붙는 날입니다.'
    ],
    '상관': [
      '오늘은 말이 앞서 나가 실수가 생기기 쉬운 날입니다.',
      '오늘은 내 표현이 사람을 세우기도 누르기도 합니다.',
      '오늘은 한마디를 고르면 일이 뜻대로 풀립니다.',
      '오늘은 창의보다 조심이 먼저인 날입니다.'
    ],
    '편재': [
      '오늘은 뜻밖의 돈이 스치는 날입니다.',
      '오늘은 크게 벌리기보다 한 번 쥐어 보십시오.',
      '오늘은 여기저기 기웃거리면 놓치는 날입니다.',
      '오늘은 한 곳에 힘을 모으면 결실이 보입니다.'
    ],
    '정재': [
      '오늘은 꾸준히 해 둔 일에 값이 붙는 날입니다.',
      '오늘은 들어오는 것보다 지키는 일이 먼저인 날입니다.',
      '오늘은 약속한 것을 그대로 지키면 신뢰가 쌓입니다.',
      '오늘은 작은 수입도 장부에 적어 두십시오.'
    ],
    '편관': [
      '오늘은 바깥의 압박이 세게 들어오는 날입니다.',
      '오늘은 급한 일일수록 한 박자 늦추십시오.',
      '오늘은 겁이 나도 자리를 지키면 이기는 날입니다.',
      '오늘은 부딪히기보다 흐름을 읽는 편이 낫습니다.'
    ],
    '정관': [
      '오늘은 규칙과 절차가 나를 도와주는 날입니다.',
      '오늘은 맡은 자리에서 바르게 서면 인정받는 날입니다.',
      '오늘은 윗사람의 말을 무겁게 들어 보십시오.',
      '오늘은 한 번 더 확인하고 움직여도 늦지 않습니다.'
    ],
    '편인': [
      '오늘은 남다른 한 수가 떠오르는 날입니다.',
      '오늘은 생각이 많아져 밤이 길어지기 쉬운 날입니다.',
      '오늘은 한 가지에 깊이 파고들면 답이 나옵니다.',
      '오늘은 조용히 혼자 정리할 시간을 두십시오.'
    ],
    '정인': [
      '오늘은 어른의 말이나 오래된 책에서 답을 얻는 날입니다.',
      '오늘은 누군가의 돌봄이 나를 채우는 날입니다.',
      '오늘은 배움을 하나 더 얹기 좋은 날입니다.',
      '오늘은 급할수록 받아들이는 쪽이 이깁니다.'
    ]
  };

  /* ------------------------------------------------------------
     지지 관계 뒷문장 — 오늘의 일지와 내 띠(연지)의 관계.
     관계마다 2개를 두고 같은 띠 안에서 번갈아 쓴다.
     ------------------------------------------------------------ */
  var TAIL = {
    same: [
      '오늘 지지가 내 띠와 같아, 같은 자리에서 한 번 더 다짐하게 합니다.',
      '오늘 지지가 내 띠와 겹쳐, 평소 하던 일을 한 번 더 되새기게 합니다.'
    ],
    hap6: [
      '오늘 지지가 내 띠와 짝을 이뤄, 사람에게서 답이 옵니다.',
      '오늘 지지가 내 띠와 손을 잡아, 막히던 자리가 열립니다.'
    ],
    hap3: [
      '오늘 지지가 내 띠와 한 패를 이뤄, 함께하는 자리에 기운이 모입니다.',
      '오늘 지지가 내 띠와 같은 무리를 이뤄, 여럿이 모이면 일이 풀립니다.'
    ],
    chung: [
      '오늘 지지가 내 띠와 부딪혀, 급한 말 한마디를 미루십시오.',
      '오늘 지지가 내 띠와 맞서니, 서두르지 않고 한 번 더 살펴야 합니다.'
    ],
    hyeong: [
      '오늘 지지가 내 띠를 다잡아, 서두르지 않을 때 풀립니다.',
      '오늘 지지가 내 띠를 누르니, 예의와 순서를 지키는 편이 낫습니다.'
    ],
    pa: [
      '오늘 지지가 내 띠와 어긋나, 약속과 서류를 한 번 더 살피십시오.',
      '오늘 지지가 내 띠와 틀어져, 말을 옮기기 전에 한 번 확인하십시오.'
    ],
    hae: [
      '오늘 지지가 내 띠와 얽혀, 오해가 보이면 먼저 물어보십시오.',
      '오늘 지지가 내 띠와 엇갈려, 짐작 대신 말로 확인하십시오.'
    ],
    none: [
      '오늘 지지는 내 띠와 부딪힘 없이 잔잔히 지나갑니다.',
      '오늘 지지는 내 띠와 얽힘 없이 담담히 흐릅니다.',
      '오늘 지지는 내 띠와 잔잔히 스쳐, 평소 하던 대로 하시면 됩니다.',
      '오늘 지지는 내 띠와 무탈히 지나가니, 한 박자 여유를 두십시오.'
    ]
  };

  /* 오늘 일진의 천간 오행을 풀어 쓰는 짧은 말 */
  var EL_DAY = {
    mok: '나무 기운이 오르는 날',
    hwa: '불 기운이 오르는 날',
    to: '흙 기운이 고이는 날',
    geum: '쇠 기운이 서는 날',
    su: '물 기운이 도는 날'
  };

  /* ------------------------------------------------------------
     계산 — engine.js와 같은 만세력 식(수정 없이 이 파일에 따로 둠)
     ------------------------------------------------------------ */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
      - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayPillar(n) {
    var idx = ((n + 49) % 60 + 60) % 60;
    return { idx: idx, s: idx % 10, b: idx % 12 };
  }
  function elOfStem(s) { return STEM_EL[s]; }
  function yang(s) { return s % 2 === 0; }
  function sipseong(selfStem, otherStem) {
    var dEl = elOfStem(selfStem), tEl = elOfStem(otherStem);
    var same = yang(selfStem) === yang(otherStem);
    if (dEl === tEl) return same ? '비견' : '겁재';
    if (GEN[dEl] === tEl) return same ? '식신' : '상관';
    if (OVER[dEl] === tEl) return same ? '편재' : '정재';
    if (OVER[tEl] === dEl) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }
  function relationOf(dayB, natalB) {
    if (dayB === natalB) return 'same';
    if (YUKHAP[dayB] === natalB) return 'hap6';
    var i, g;
    for (i = 0; i < SAMHAP.length; i++) {
      g = SAMHAP[i];
      if (g.indexOf(dayB) >= 0 && g.indexOf(natalB) >= 0) return 'hap3';
    }
    if (CHUNG[dayB] === natalB) return 'chung';
    for (i = 0; i < HYEONG_PAIRS.length; i++) {
      if (HYEONG_PAIRS[i][0] === dayB && HYEONG_PAIRS[i][1] === natalB) return 'hyeong';
    }
    if (PA[dayB] === natalB) return 'pa';
    if (HAE[dayB] === natalB) return 'hae';
    return 'none';
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h >>> 0;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  /* 띠별 출생연도 — (연도-4) mod 12 == 지지 index */
  function yearsOf(branch) {
    var out = [];
    for (var y = YEAR_FROM; y <= YEAR_TO; y++) {
      if ((((y - 4) % 12) + 12) % 12 === branch) out.push(y);
    }
    return out;
  }
  function zodiacOfYear(year) {
    var b = (((year - 4) % 12) + 12) % 12;
    for (var i = 0; i < ZODIAC.length; i++) if (ZODIAC[i].branch === b) return i;
    return 0;
  }

  /* ------------------------------------------------------------
     build({y, m, d}) → 하루치 띠별 한 줄 묶음
     ------------------------------------------------------------ */
  function build(parts) {
    var y = parts.y, m = parts.m, d = parts.d;
    var key = dateKey(y, m, d);
    var dp = dayPillar(jdn(y, m, d));
    var dayEl = elOfStem(dp.s);
    var used = {};

    var zodiac = ZODIAC.map(function (z) {
      var years = yearsOf(z.branch);
      var rel = relationOf(dp.b, z.branch);
      var tails = TAIL[rel];
      var entries = years.map(function (yy, j) {
        var ys = (((yy - 4) % 10) + 10) % 10;
        var sip = sipseong(ys, dp.s);
        var mains = MAIN[sip];
        var mi = hash(key + '|' + yy + '|m') % mains.length;
        var ti = (hash(key + '|t') + j) % tails.length;
        var line = null;
        /* 같은 날 56개 문장이 겹치지 않게 — 겹치면 다음 문장으로 넘긴다 */
        for (var a = 0; a < mains.length && !line; a++) {
          for (var b = 0; b < tails.length && !line; b++) {
            var cand = mains[(mi + a) % mains.length] + ' ' + tails[(ti + b) % tails.length];
            if (!used[cand]) { used[cand] = 1; line = cand; }
          }
        }
        if (!line) line = mains[mi] + ' ' + tails[ti];
        return {
          year: yy,
          stem: STEM[ys],
          stemKo: STEM_KO[ys],
          ganji: STEM[ys] + BRANCH[z.branch],
          ganjiKo: STEM_KO[ys] + BRANCH_KO[z.branch],
          sip: sip,
          sipHan: SIP_HAN[sip],
          rel: rel,
          relKo: REL_KO[rel],
          line: line
        };
      });
      return { key: z.key, ko: z.ko, han: z.han, branch: z.branch, years: entries };
    });

    return {
      v: VERSION,
      engine: 'myeongri-iljin-v1',
      date: key,
      dateKo: y + '년 ' + m + '월 ' + d + '일',
      iljin: {
        stem: STEM[dp.s], stemKo: STEM_KO[dp.s],
        branch: BRANCH[dp.b], branchKo: BRANCH_KO[dp.b],
        han: STEM[dp.s] + BRANCH[dp.b],
        ko: STEM_KO[dp.s] + BRANCH_KO[dp.b],
        cycle: dp.idx,
        stemEl: dayEl, stemElKo: EL_KO[dayEl], stemElHan: EL_HAN[dayEl],
        branchEl: BRANCH_EL[dp.b], branchElKo: EL_KO[BRANCH_EL[dp.b]],
        dayNote: EL_DAY[dayEl]
      },
      zodiac: zodiac
    };
  }

  /* 받아온 JSON이 오늘 날짜의 쓸 만한 묶음인지 확인 */
  function valid(payload, key) {
    if (!payload || typeof payload !== 'object') return false;
    if (payload.date !== key) return false;
    if (!Array.isArray(payload.zodiac) || payload.zodiac.length !== 12) return false;
    for (var i = 0; i < 12; i++) {
      var z = payload.zodiac[i];
      if (!z || !Array.isArray(z.years) || !z.years.length) return false;
      for (var j = 0; j < z.years.length; j++) {
        var e = z.years[j];
        if (!e || typeof e.line !== 'string' || !e.line || typeof e.year !== 'number') return false;
      }
    }
    return true;
  }

  return {
    VERSION: VERSION,
    ZODIAC: ZODIAC,
    YEAR_FROM: YEAR_FROM,
    YEAR_TO: YEAR_TO,
    REL_KO: REL_KO,
    SIP_HAN: SIP_HAN,
    EL_DAY: EL_DAY,
    STEM: STEM, BRANCH: BRANCH,
    jdn: jdn, dayPillar: dayPillar,
    sipseong: sipseong, relationOf: relationOf,
    yearsOf: yearsOf, zodiacOfYear: zodiacOfYear,
    dateKey: dateKey, hash: hash,
    build: build, valid: valid
  };
});
