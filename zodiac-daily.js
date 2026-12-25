/* ============================================================
   사주서당(四柱書堂) — zodiac-daily.js (v52)
   「오늘의 띠별 한 줄」 — 명리 일진(천간·지지) 기반 일일 생성 엔진

   · 브라우저와 Node 양쪽에서 같은 코드로 동작한다(UMD).
       브라우저: <script src="zodiac-daily.js?v=52"> → window.HYZodiacDaily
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

  var VERSION = '52';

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

  var REL_KO = { same: '겹침', hap6: '육합', hap3: '삼합', chung: '충', hyeong: '형', pa: '파', hae: '해', none: '무관' };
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
     관계별 뒷문장 — 오늘의 일지와 내 띠(연지)의 합·충·형·파·해·겹침·무관.
     v52 (2026-12-25): 명리 관계는 계산에만 쓰고, 문장은 용어 없이
     결과 중심의 생활 조언(합쇼체)으로 쓴다. 관계마다 5개를 두어
     한 띠의 4~5개 출생연도가 같은 날 서로 다른 뒷문장을 받게 한다.
     · 합(육합·삼합): 어우러짐·사람과의 접점, 다만 무조건 좋은 일로 단정하지 않는다.
     · 충: 변화·움직임, 다만 무조건 나쁜 일로 단정하지 않는다.
     · 형: 긴장·마찰·신중한 판단.
     · 무관: 특별한 변화가 없다는 뜻이지, 아무 문제 없다는 뜻은 아니다.
     ------------------------------------------------------------ */
  var TAIL = {
    same: [
      '같은 자리가 한 번 더 겹치는 날입니다. 하던 일을 한 번 더 다지십시오.',
      '어제의 흐름이 이어지기 쉬운 날입니다. 한 번 더 점검하고 나아가십시오.',
      '같은 생각이 되풀이되기 쉬운 날입니다. 결정은 한 번 더 살피고 내리십시오.',
      '익숙한 자리로 눈이 가는 날입니다. 기본으로 돌아가 차근차근 살펴보십시오.',
      '한 가지 일에 마음이 머무는 날입니다. 끝맺음을 분명히 하고 넘어가십시오.'
    ],
    hap6: [
      '사람과 일이 맞물리기 쉬운 날입니다. 함께할 기회를 살려 보십시오.',
      '누군가와 손이 맞는 일이 생기기 쉽습니다. 먼저 다가가 보십시오.',
      '사람 사이가 가까워지기 쉬운 날입니다. 미뤄 둔 연락을 꺼내 보십시오.',
      '혼자 끌던 일에 도움의 손이 닿기 쉬운 날입니다. 곁의 사람을 한 번 불러 보십시오.',
      '오가는 말이 서로 잘 통하는 날입니다. 다만 들뜨기보다 약속을 한 번 더 챙기십시오.'
    ],
    hap3: [
      '여럿이 모이면 일이 풀리는 날입니다. 함께하는 자리에서 힘을 보태 보십시오.',
      '혼자보다 함께할 때 힘이 커지는 날입니다. 다만 약속은 한 번 더 살펴 정하십시오.',
      '서로 다른 사람과 뜻을 맞추기 쉬운 날입니다. 내 생각을 먼저 꺼내 보십시오.',
      '오랜 인연이 다시 이어지기 쉬운 날입니다. 그 사이를 잇는 한마디를 건네 보십시오.',
      '여럿의 힘을 빌리기 좋은 날입니다. 함께할 자리를 찾아보십시오.'
    ],
    chung: [
      '예상과 다른 흐름이 생길 수 있으니 상황에 맞게 대처하십시오.',
      '일이 한꺼번에 움직이기 쉬운 날입니다. 순서를 정해 하나씩 처리하십시오.',
      '계획이 갑자기 바뀔 수 있는 날입니다. 붙잡기보다 흐름을 읽고 자리를 잡으십시오.',
      '걸음이 빨라지기 쉬운 날입니다. 나아가되 방향을 한 번 더 확인하십시오.',
      '약속이 어긋나거나 자리가 바뀌기 쉬운 날입니다. 연락을 한 번 더 확인하십시오.'
    ],
    hyeong: [
      '작은 마찰이 길어지지 않도록 말과 행동에 신중을 기하십시오.',
      '서로 오해가 쌓이기 쉬운 날입니다. 한마디를 골라 건네십시오.',
      '일의 순서를 다투기 쉬운 날입니다. 예의와 차례를 지키는 편이 낫습니다.',
      '급하게 다그치면 일이 꼬이기 쉽습니다. 한 박자 늦춰 말하십시오.',
      '사소한 일로 마음이 상하기 쉬운 날입니다. 판단을 서두르지 마십시오.'
    ],
    pa: [
      '일이 한 번 어긋나기 쉬운 날입니다. 약속과 서류를 한 번 더 확인하십시오.',
      '해 두었던 일의 마무리가 느슨해지기 쉽습니다. 끝까지 다시 살펴 보십시오.',
      '말을 옮기는 길에 뜻이 달라지기 쉽습니다. 전하기 전에 한 번 더 확인하십시오.',
      '계획이 틀어지더라도 당황하지 마시고 순서를 다시 맞춰 보십시오.',
      '정해 둔 일도 흐트러지기 쉬우니 한 번 더 점검하십시오.'
    ],
    hae: [
      '오해가 생기기 쉬운 날입니다. 짐작 대신 말로 확인하십시오.',
      '서로 안다고 여기기 쉬운 날입니다. 중요한 이야기는 글로 한 번 더 남겨 두십시오.',
      '말이 엇갈리기 쉬운 날입니다. 상대의 말을 끝까지 듣고 대답하십시오.',
      '마음에 걸리는 일이 있어도 혼자 넘기지 마십시오. 직접 물어보면 풀립니다.',
      '작은 오해가 쌓이지 않도록 걸리는 말은 그 자리에서 부드럽게 짚어 보십시오.'
    ],
    none: [
      '무리하게 변화를 주기보다 해 오던 일을 이어가십시오.',
      '평소의 흐름을 지키되 말을 한 번 더 가려 하십시오.',
      '새로운 일을 벌이기보다 평소 하던 일에 집중하십시오.',
      '서두르지 말고 한 박자 여유를 두십시오.',
      '큰 변화가 없더라도 작은 일부터 차분히 챙기십시오.'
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
        /* 같은 날 56개 문장이 겹치지 않게 — 겹치면 같은 뒷문장 안에서 앞문장을 바꾼다.
           (앞문장을 먼저 바꾸므로 한 띠 패널의 4~5개 연도가 같은 뒷문장을 쓰지 않는다.) */
        for (var b = 0; b < tails.length && !line; b++) {
          for (var a = 0; a < mains.length && !line; a++) {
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
