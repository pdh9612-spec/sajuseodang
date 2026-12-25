/* ============================================================
   사주서당 실시간 API Worker — 「오늘의 띠별 한 줄」 메타 계산
   · 루트 zodiac-daily.js 와 같은 명리 일진식( JDN → 일주 · 십성 · 지지 관계)을
     Worker 안에 따로 둔다(외부 파일 import 없이 배포되게).
   · 출력은 data/daily-zodiac.json 및 HYZodiacDaily.valid() 와 같은 모양:
       { v, engine, date, dateKo, iljin, zodiac:[{key,ko,han,branch,years:[{year,...,line}]}] }
   ============================================================ */

export var ZODIAC = [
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

export var YEAR_FROM = 1958;
export var YEAR_TO = 2007;

var STEM = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
var STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
var BRANCH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
var BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
var STEM_EL = ['mok', 'mok', 'hwa', 'hwa', 'to', 'to', 'geum', 'geum', 'su', 'su'];
var BRANCH_EL = ['su', 'to', 'mok', 'mok', 'to', 'hwa', 'hwa', 'to', 'geum', 'geum', 'to', 'su'];
var EL_KO = { mok: '목', hwa: '화', to: '토', geum: '금', su: '수' };
var EL_HAN = { mok: '木', hwa: '火', to: '土', geum: '金', su: '水' };
var EL_DAY = { mok: '나무 기운이 오르는 날', hwa: '불 기운이 오르는 날', to: '흙 기운이 고이는 날', geum: '쇠 기운이 서는 날', su: '물 기운이 도는 날' };
var GEN = { mok: 'hwa', hwa: 'to', to: 'geum', geum: 'su', su: 'mok' };
var OVER = { mok: 'to', to: 'su', su: 'hwa', hwa: 'geum', geum: 'mok' };

var YUKHAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
var CHUNG = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3, 4: 10, 10: 4, 5: 11, 11: 5 };
var SAMHAP = [[8, 0, 4], [2, 6, 10], [11, 3, 7], [5, 9, 1]];
var HYEONG_PAIRS = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3], [3, 0]];
var PA = { 0: 9, 9: 0, 1: 4, 4: 1, 2: 11, 11: 2, 3: 6, 6: 3, 5: 8, 8: 5, 7: 10, 10: 7 };
var HAE = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };

export var REL_KO = { same: '같은 지지', hap6: '육합', hap3: '삼합', chung: '충', hyeong: '형', pa: '파', hae: '해', none: '무관' };
var SIP_HAN = {
  '비견': '比肩', '겁재': '劫財', '식신': '食神', '상관': '傷官', '편재': '偏財',
  '정재': '正財', '편관': '偏官', '정관': '正官', '편인': '偏印', '정인': '正印'
};

export function jdn(y, m, d) {
  var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
    - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
export function dayPillar(n) {
  var idx = ((n + 49) % 60 + 60) % 60;
  return { idx: idx, s: idx % 10, b: idx % 12 };
}
function yang(s) { return s % 2 === 0; }
export function sipseong(selfStem, otherStem) {
  var dEl = STEM_EL[selfStem], tEl = STEM_EL[otherStem];
  var same = yang(selfStem) === yang(otherStem);
  if (dEl === tEl) return same ? '비견' : '겁재';
  if (GEN[dEl] === tEl) return same ? '식신' : '상관';
  if (OVER[dEl] === tEl) return same ? '편재' : '정재';
  if (OVER[tEl] === dEl) return same ? '편관' : '정관';
  return same ? '편인' : '정인';
}
export function relationOf(dayB, natalB) {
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
export function yearsOf(branch) {
  var out = [];
  for (var y = YEAR_FROM; y <= YEAR_TO; y++) {
    if ((((y - 4) % 12) + 12) % 12 === branch) out.push(y);
  }
  return out;
}

/* dateStr 'YYYY-MM-DD' → 일진·50개 항목 메타 */
export function buildMeta(dateStr) {
  var p = String(dateStr).split('-').map(Number);
  var y = p[0], m = p[1], d = p[2];
  var dp = dayPillar(jdn(y, m, d));
  var dayEl = STEM_EL[dp.s];
  var iljin = {
    stem: STEM[dp.s], stemKo: STEM_KO[dp.s],
    branch: BRANCH[dp.b], branchKo: BRANCH_KO[dp.b],
    han: STEM[dp.s] + BRANCH[dp.b], ko: STEM_KO[dp.s] + BRANCH_KO[dp.b],
    cycle: dp.idx,
    stemEl: dayEl, stemElKo: EL_KO[dayEl], stemElHan: EL_HAN[dayEl],
    branchEl: BRANCH_EL[dp.b], branchElKo: EL_KO[BRANCH_EL[dp.b]],
    dayNote: EL_DAY[dayEl]
  };
  var entries = [];
  ZODIAC.forEach(function (z) {
    var rel = relationOf(dp.b, z.branch);
    yearsOf(z.branch).forEach(function (yy) {
      var ys = (((yy - 4) % 10) + 10) % 10;
      var sip = sipseong(ys, dp.s);
      entries.push({
        zodiac: z.key, zodiacKo: z.ko, han: z.han, branch: z.branch,
        year: yy, stem: STEM[ys], stemKo: STEM_KO[ys],
        ganji: STEM[ys] + BRANCH[z.branch], ganjiKo: STEM_KO[ys] + BRANCH_KO[z.branch],
        sip: sip, sipHan: SIP_HAN[sip], rel: rel, relKo: REL_KO[rel]
      });
    });
  });
  return { date: dateStr, dateKo: y + '년 ' + m + '월 ' + d + '일', y: y, m: m, d: d, iljin: iljin, entries: entries };
}

/* 검증된 lines map({ 'rat:1960': '…' }) → data/daily-zodiac.json 과 같은 모양 */
export function assembleDaily(meta, lines, info) {
  info = info || {};
  var zodiac = ZODIAC.map(function (z) {
    return {
      key: z.key, ko: z.ko, han: z.han, branch: z.branch,
      years: meta.entries.filter(function (e) { return e.zodiac === z.key; }).map(function (e) {
        return {
          year: e.year, stem: e.stem, stemKo: e.stemKo,
          ganji: e.ganji, ganjiKo: e.ganjiKo,
          sip: e.sip, sipHan: e.sipHan, rel: e.rel, relKo: e.relKo,
          line: String(lines[e.zodiac + ':' + e.year] || '')
        };
      })
    };
  });
  return {
    v: '51',
    engine: 'gemini-batch-v1',
    date: meta.date,
    dateKo: meta.dateKo,
    iljin: meta.iljin,
    zodiac: zodiac,
    generatedAt: info.generatedAt || new Date().toISOString(),
    source: 'cloudflare-worker-gemini',
    model: info.model || ''
  };
}
