/* ============================================================
   사주서당(四柱書堂) — v49 전면 개편 레이어 (2026-12-21)
   · 무료/유료 순서 재편(5종목 전체)
     - 무료 01~03: 유형·이유·상황 맞힘 (그대로)
     - 무료 04: 「지금 막힌 자리」 후킹 — 질문 직답·판정(된다/기다려라/방향을 바꿔라)·
       시기·해법·키워드는 절대 노출하지 않는다. "그래서 지금 여기서 막히는 거야"까지만.
     - 유료 05~11: 해당 종목 본편 (그대로)
     - 유료 12(맨 마지막): 질문 최종 직답 — v45 직답 줄글 + v46 키워드 + 실천 3줄 + 마무리
   · 족자 카드 모순 0: 제목(CARD.h[메뉴]) · 펀치(CARD.f 반복 버릇) · 태그 3(CARD.p/f)
     전부 같은 60일주 카드 한 행에서만 뽑는다. 일간 별명·메뉴 풀 랜덤 제거.
   · v44/v45/v46 레이어는 건드리지 않고 C.freeCards·C.paidChapters·C.util을 감싼다.
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent, V44 = C && C.v44, V45 = C && C.v45, V46 = C && C.v46;
  var D = global.HYV44_DATA, PR = global.HYPro;
  if (!C || !V44 || !D) return;

  var MN = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ============================================================
     1) 12장 = 질문 직답 (제목·소제목 5선생 말투)
     ============================================================ */
  var QT = {
    wealth: '이 질문에는 이렇게 답하네',
    love: '그 질문 하나엔 이렇게 답해 줄게요',
    relation: '적어 주신 질문 하나, 이렇게 답해 드릴게요',
    match: '물어본 그 질문, 이렇게 답해',
    newyear: '물어보신 그 질문, 이렇게 답해요'
  };
  var QT_NOQ = {
    wealth: '묻지 않았지만 먼저 짚어 주겠네',
    love: '묻지 않았지만 먼저 짚어 줄게요',
    relation: '묻지 않았지만 먼저 짚어 드릴게요',
    match: '묻지 않았지만 먼저 짚어 줄게',
    newyear: '묻지 않았지만 먼저 짚어 줄게요'
  };
  /* 12장 아래 '친구한테 보여줄 한 줄' — 기존 마지막 장 문구 유지 */
  var LAST_SHARE = {
    wealth: '돈은 버는 재주보다 막는 습관에서 남네.',
    love: '말로 하지 않으면 상대는 그 마음을 몰라요.',
    relation: '다정함에도 거리도 필요해요. 거리를 두는 게 사람을 잃는 일은 아니에요.',
    match: '둘 사이는 맞는지보다 말할 수 있는지가 먼저야.',
    newyear: '한 해는 무엇을 남기느냐가 답이에요.'
  };

  /* ============================================================
     2) 04장 = 「지금 막힌 자리」 후킹 (판정·시기·해법·직답 금지)
     ============================================================ */
  var HOOK_T = {
    wealth: '그래서 지금 자네 돈이 여기서 막히는 걸세',
    love: '그래서 지금 마음이 여기서 막히는 거예요',
    relation: '그래서 지금 사람 사이가 여기서 막히는 거예요',
    match: '그래서 지금 둘이 여기서 막히는 거야',
    newyear: '그래서 지금 2027년이 여기서 막히는 거예요'
  };
  var HOOK_SUB = {
    wealth: '돈이 새는 게 아니라, 먼저 막아야 할 자리에서 막힌 걸세',
    love: '마음이 없는 게 아니라, 표현이 늦게 도착하는 거예요',
    relation: '사람이 싫은 게 아니라, 거리를 재는 법이 어긋난 거예요',
    match: '안 맞는 게 아니야, 말하는 순서에서 막히는 거야',
    newyear: '운이 없는 해가 아니라, 순서가 바뀐 해예요'
  };
  var HOOK_OPEN = {
    wealth: function (q) { return '「' + q + '」 그 질문, 답은 마지막 12장에서 내겠네. 그 전에 지금 자네 돈이 어디서 막히는지부터 짚어 두겠네.'; },
    love: function (q) { return '어머, 「' + q + '」 그 질문, 답은 마지막 12장에서 다 열어 드릴게요. 그 전에 지금 마음이 어디서 막히는지부터 짚어 볼게요.'; },
    relation: function (q) { return '「' + q + '」 그 질문, 답은 마지막 12장에서 다 비춰 드릴게요. 그 전에 지금 어디서 막히시는지부터 짚어 볼게요.'; },
    match: function (q) { return '「' + q + '」 그 질문, 답은 마지막 12장에서 열어 줄게. 그 전에 지금 둘이 어디서 막히는지부터 짚어 보자.'; },
    newyear: function (q) { return '「' + q + '」 그 질문, 답은 마지막 12장에서 다 펼쳐 보여 드릴게요. 그 전에 2027년에 어디서 막히는지부터 짚어 볼게요.'; }
  };
  var HOOK_NOQ = {
    wealth: '질문은 따로 없었지. 그래도 지금 자네 돈이 어디서 막히는지부터 짚어 두겠네.',
    love: '질문은 따로 없으셨죠. 그래도 지금 마음이 어디서 막히는지부터 짚어 볼게요.',
    relation: '질문은 따로 없으셨죠. 그래도 지금 사람 사이가 어디서 막히시는지부터 짚어 볼게요.',
    match: '질문은 없었네. 그래도 지금 둘이 어디서 막히는지부터 짚어 보자.',
    newyear: '질문은 따로 없으셨죠. 그래도 2027년이 어디서 막히는지부터 짚어 볼게요.'
  };
  var HOOK_KNOT = {
    wealth: {
      yesno: '자네가 결정을 못 내리는 건 이익을 몰라서가 아니라, 나가는 자리부터 눈에 밟혀서일세. 그래서 지금 그 문제로 막히는 걸세.',
      where: '돈이 어디서 들어오고 어디서 새는지, 길은 보이는데 자리가 안 보여 막히는 걸세.',
      when: '시기가 늦게 오는 게 아니라, 자네가 놓치는 달이 따로 있어 막히는 걸세.',
      who: '자네 돈을 좌우하는 사람은 여럿이 아닐세. 그 한 사람을 가려내지 못해 막히는 걸세.',
      how: '벌이는 알겠는데 남기는 순서를 몰라, 같은 자리에서 막히는 걸세.',
      why: '왜 벌어도 남지 않는지는 감으로 알 수 없네. 새는 구멍을 아직 못 짚어서 막히는 걸세.',
      choice: '두 갈래가 다 괜찮아 보이는 게 아니라, 자네 돈이 어느 쪽에서 먼저 새는지를 몰라 막히는 걸세.',
      general: '자네는 버는 재주보다 막는 순서에서 막히는 걸세.'
    },
    love: {
      yesno: '결정을 못 내리시는 건 마음이 없어서가 아니라, 답 오는 속도부터 재게 돼서예요. 그래서 지금 그 문제로 막히는 거예요.',
      where: '인연이 어디서 오는지, 길은 보이는데 자리가 안 잡혀서 막히는 거예요.',
      when: '때가 없는 게 아니라, 마음이 열리는 달을 놓치고 있어서 막히는 거예요.',
      who: '어떤 사람이냐가 문제가 아니라, 어떤 사람에게 마음이 먼저 가는지가 안 보여서 막히는 거예요.',
      how: '마음은 있는데 표현이 한 박자 늦어서, 같은 자리에서 막히는 거예요.',
      why: '왜 같은 자리에서 흔들리는지, 그 이유를 아직 못 짚어서 막히는 거예요.',
      choice: '두 쪽 다 마음이 가는 게 아니라, 어느 쪽이 진심인지를 못 가려서 막히는 거예요.',
      general: '마음이 없는 게 아니라, 답을 재는 버릇에서 막히는 거예요.'
    },
    relation: {
      yesno: '연락할까 말까로 멈추신 건 마음을 몰라서가 아니라, 그 사람 반응부터 재게 돼서예요. 그래서 지금 그 문제로 막히는 거예요.',
      where: '귀인이 어디서 오는지, 길은 보이는데 자리를 못 잡아서 막히시는 거예요.',
      when: '사람이 오는 때가 없는 게 아니라, 말을 아껴야 할 달과 헷갈려서 막히시는 거예요.',
      who: '누가 내 편인지, 사람을 오래 봐야 하는데 마음부터 급해서 막히시는 거예요.',
      how: '거리를 두는 법은 아는데 말이 거칠어질까 봐, 같은 자리에서 막히시는 거예요.',
      why: '왜 자꾸 사람에게 지치시는지, 그 자리를 못 짚어서 막히시는 거예요.',
      choice: '두 쪽 다 아껴서 못 고르시는 게 아니라, 어느 쪽이 나를 지키는 길인지가 안 보여서 막히시는 거예요.',
      general: '사람이 싫은 게 아니라, 거리를 재는 법이 어긋나서 막히시는 거예요.'
    },
    match: {
      yesno: '답을 못 정하는 게 아니라, 둘 다 참다가 말하는 순서에서 막히는 거야. 그래서 지금 그 질문으로 막히는 거야.',
      where: '둘이 어디서 풀리는지, 길은 보이는데 자리를 안 정해서 막히는 거야.',
      when: '때가 없는 게 아니라, 부딪히는 달과 풀리는 달을 헷갈려서 막히는 거야.',
      who: '누가 먼저 양보하느냐가 문제가 아니라, 말하는 차례가 안 정해져서 막히는 거야.',
      how: '말로 풀어야 하는 건 아는데 말 꺼내는 차례를 몰라서, 같은 자리에서 막히는 거야.',
      why: '왜 자꾸 싸우는지, 그 순서를 아직 못 짚어서 막히는 거야.',
      choice: '두 쪽 다 괜찮아 보이는 게 아니라, 어느 쪽이 둘을 덜 지치게 하는지가 안 보여서 막히는 거야.',
      general: '안 맞는 게 아니야. 둘 다 참다가 말하는 순서에서 막히는 거야.'
    },
    newyear: {
      yesno: '결정을 못 내리시는 건 용기가 없어서가 아니라, 먼저 할 일과 나중 할 일이 뒤집혀 있어서예요. 그래서 지금 그 문제로 막히는 거예요.',
      where: '기회가 어디서 오는지, 길은 보이는데 자리를 안 정해서 막히는 거예요.',
      when: '때가 없는 게 아니라, 좋은 달과 조심할 달을 헷갈려서 막히는 거예요.',
      who: '사람이 없는 게 아니라, 누구를 곁에 둬야 하는지가 안 보여서 막히는 거예요.',
      how: '준비는 하고 있는데 순서가 안 잡혀서, 같은 자리에서 막히는 거예요.',
      why: '왜 2027년이 걱정되는지, 그 자리를 아직 못 짚어서 막히는 거예요.',
      choice: '두 갈래 다 괜찮아 보이는 게 아니라, 어느 달에 움직여야 하는지를 몰라 막히는 거예요.',
      general: '운이 없는 해가 아니라, 순서가 바뀐 해라서 막히는 거예요.'
    }
  };
  var HOOK_CLOSE = {
    wealth: '왜 그런지, 어느 달에 움직일지는 05장부터 11장에 있네. 그 질문의 최종 답은 마지막 12장에서 열리네.',
    love: '그 사람 속마음과 먼저 움직일 때는 05장부터 11장에 있어요. 그 질문의 최종 답은 마지막 12장에서 열어 드릴게요.',
    relation: '누가 득이 되고 어느 달에 말을 아껴야 하는지는 05장부터 11장에 있어요. 그 질문의 최종 답은 마지막 12장에서 비춰 드릴게요.',
    match: '상대 속마음과 같이 사는 법은 05장부터 11장에 있어. 그 질문의 답은 마지막 12장에서 열어 줄게.',
    newyear: '달별 흐름과 움직일 때는 05장부터 11장에 있어요. 그 질문의 최종 답은 마지막 12장에서 펼쳐 드릴게요.'
  };
  var HOOK_CLOSE_NOQ = {
    wealth: '왜 그런지, 어느 달에 움직일지는 05장부터 11장에 있네. 가장 급한 한 가지 답은 마지막 12장에서 열리네.',
    love: '그 사람 속마음과 먼저 움직일 때는 05장부터 11장에 있어요. 가장 급한 한 가지 답은 마지막 12장에서 열어 드릴게요.',
    relation: '누가 득이 되고 어느 달에 말을 아껴야 하는지는 05장부터 11장에 있어요. 가장 급한 한 가지 답은 마지막 12장에서 비춰 드릴게요.',
    match: '상대 속마음과 같이 사는 법은 05장부터 11장에 있어. 가장 급한 한 가지 답은 마지막 12장에서 열어 줄게.',
    newyear: '달별 흐름과 움직일 때는 05장부터 11장에 있어요. 가장 급한 한 가지 답은 마지막 12장에서 펼쳐 드릴게요.'
  };
  var HOOK_EV = '질문의 종류(예·아니오 결정, 장소, 시기, 사람, 방법, 이유, 선택)와 타고난 기운의 세기, 빈 오행, 고른 상황으로 지금 막힌 자리를 짚었습니다. 판정·시기·실천은 12장에 있습니다.';
  var HOOK_EV_NOQ = '타고난 기운의 세기와 빈 오행, 고른 상황으로 지금 막힌 자리를 짚었습니다. 먼저 짚은 답과 실천은 12장에 있습니다.';

  function hookChapter(c, freeArr) {
    var menu = c.menu, has = V44.hasQ(c);
    var topic = 'general', intent = 'general';
    try {
      if (V45 && V45.assemble) {
        var a = V45.assemble(c);
        intent = a.intent || 'general';
        topic = a.topic || 'general';
      }
    } catch (e) { }
    var qShow = '';
    try {
      var raw = String(c.question == null ? '' : c.question).replace(/\s+/g, ' ').trim();
      qShow = raw.replace(/^[「『"'“‘]+|[」』"'”’]+$/g, '');
    } catch (e) { }
    var first = has ? HOOK_OPEN[menu](esc(qShow)) : HOOK_NOQ[menu];
    var knotTbl = HOOK_KNOT[menu] || HOOK_KNOT.match;
    var knot = knotTbl[intent] || knotTbl.general;
    var close = has ? HOOK_CLOSE[menu] : HOOK_CLOSE_NOQ[menu];
    var body = '<div class="v31-hit v49-hook"><span class="v31-hit-k">지금 막힌 자리</span><p>' +
      '<span class="v42-c">' + first + '</span>' +
      '<span class="v42-c">' + knot + '</span>' +
      '<span class="v42-c">' + close + '</span></p></div>' +
      '<details class="v31-ev"><summary><span>근거</span></summary><div class="v31-ev-body"><p>' + (has ? HOOK_EV : HOOK_EV_NOQ) + '</p></div></details>';
    return { no: 4, title: HOOK_T[menu], sub: HOOK_SUB[menu], body: body, sum: null, evi: [] };
  }

  /* ============================================================
     3) 12장 = 질문 직답 (v46 04장 본문 재사용 + 마무리 한 줄 + 공유 한 줄)
     ============================================================ */
  function answerChapter(c, ansCh, oldLast) {
    var menu = c.menu, has = V44.hasQ(c);
    var title = has ? QT[menu] : QT_NOQ[menu];
    var sub = ansCh && ansCh.sub ? ansCh.sub : '';
    var body = (ansCh && ansCh.body ? ansCh.body : (oldLast && oldLast.body) || '');
    var share = LAST_SHARE[menu] || '';
    if (share) body += '<div class="v29-share"><span>친구한테 보여줄 한 줄</span><p>“' + esc(share) + '”</p></div>';
    return { no: 12, title: title, sub: sub, body: body, sum: null, evi: [] };
  }

  /* ============================================================
     4) C.freeCards / C.paidChapters 감싸기
     ============================================================ */
  var oldFree = C.freeCards, oldPaid = C.paidChapters;
  if (oldFree && oldPaid) {
    C.freeCards = function (c) {
      var arr = oldFree(c);
      if (!c || !MN[c.menu] || !arr || arr.length < 4 || !arr[3]) return arr;
      try {
        c.__v49ans = arr[3];
        var copy = arr.slice();
        copy[3] = hookChapter(c, arr);
        return copy;
      } catch (e) { return arr; }
    };
    C.paidChapters = function (c) {
      var paid = oldPaid(c);
      if (!c || !MN[c.menu] || !paid || !paid.length) return paid;
      try {
        var ansCh = c.__v49ans || oldFree(c)[3];
        var out = paid.slice();
        out[out.length - 1] = answerChapter(c, ansCh, out[out.length - 1]);
        return out;
      } catch (e) { return paid; }
    };
  }

  /* ============================================================
     5) 목차(12장 제목·예고) 갱신 — 봉인 목록·무료 끝·LP 공통
     ============================================================ */
  if (V44 && typeof V44.tocRowsFor === 'function') {
    var oldTocRows = V44.tocRowsFor;
    V44.tocRowsFor = function (c) {
      var rows = oldTocRows(c);
      if (!c || !MN[c.menu] || !rows) return rows;
      var has = V44.hasQ(c);
      return rows.map(function (e) {
        if (!e || e[0] !== 12) return e;
        return [12, has ? QT[c.menu] : QT_NOQ[c.menu], (function () { return '질문 직답 · 오늘 해 볼 세 가지'; }), '물어본 질문의 답'];
      });
    };
    if (C.v31 && C.v31.tocMeta) {
      Object.keys(MN).forEach(function (m) {
        var rows = C.v31.tocMeta[m]; if (!rows) return;
        C.v31.tocMeta[m] = rows.map(function (e) {
          if (e && e[0] === 12) return [12, QT[m], (function () { return '질문 직답 · 오늘 해 볼 세 가지'; }), '물어본 질문의 답'];
          return e;
        });
      });
    }
  }
  /* LP 목차(C.CHAPTERS)도 실제 12장과 맞춘다: 04 후킹 제목·소제목, 05~11 데이터 목차, 12 질문 직답 */
  if (C.CHAPTERS) {
    Object.keys(MN).forEach(function (m) {
      var cur = (C.CHAPTERS[m] || []).slice();
      var b = D[m] || {};
      var toc = b.toc || [];
      var arr = [];
      for (var i = 0; i < 3; i++) arr.push(cur[i] || ['', '']);
      arr.push([HOOK_T[m], HOOK_SUB[m]]);
      toc.forEach(function (e) {
        if (!e || e[0] < 5 || e[0] > 11) return;
        arr.push([e[1], e[2] || '']);
      });
      arr.push([QT[m], '질문 직답 · 오늘 해 볼 세 가지']);
      C.CHAPTERS[m] = arr;
    });
  }

  /* ============================================================
     6) 족자 카드 모순 0 — 제목·펀치·태그 전부 같은 60일주 카드 한 행에서
     ============================================================ */
  var CARD = D.CARD || [];
  /* 60일주 카드 태그 3 — 카드의 p(기질)·f(반복 버릇)에서만 뽑은 같은 사람의 말 */
  var CARD_TAGS = [
    ['겉은 담담·속은 계산', '속마음 끝까지 감춤', '조용히 오래 참는 사람'],
    ['느려도 끝까지 가는 사람', '몰아붙이면 흐트러짐', '한번 정하면 꾸준'],
    ['시작하면 끝까지 달림', '중간에 식는 게 고비', '앞에서 끄는 추진형'],
    ['분위기와 눈치가 빠름', '기분에 하루가 흔들림', '눈치 빠른 공감형'],
    ['말보다 자리로 신뢰', '표현이 느려 답답 소리', '묵묵히 지키는 사람'],
    ['마음 읽고 셈도 빠름', '손해 먼저 따지는 편', '셈이 빠른 실세'],
    ['결정 빠르게 앞에서 끎', '말이 세서 상처 주는 편', '밀어붙이는 추진형'],
    ['남이 못 보는 걸 봄', '기준 높아 스스로 지침', '깐깐한 완벽주의'],
    ['판 넓게 보고 빨리 틂', '세부 계산을 빠뜨림', '방향 전환 빠른 사람'],
    ['조용히 오래 보는 사람', '말 안 한 것만 세는 편', '속 깊은 관찰자'],
    ['뿌리내리면 안 뽑힘', '고집 세서 손이 늦음', '한 우물 고집'],
    ['남 기분 금방 읽는 사람', '정 때문에 돈이 새는 편', '정에 약한 사람'],
    ['밝게 웃어 분위기 띄움', '집에 오면 말수 줄어듦', '밖은 밝고 안은 조용'],
    ['조용히 오래 버티는 사람', '속을 안 꺼내 답답함', '은근히 오래 타는 사람'],
    ['말보다 행동이 먼저', '표현 서툴러 오해 사는 편', '먼저 부딪혀 보는 사람'],
    ['맞춰 주다 선 넘으면 닫음', '싫은 말 삼키다 거리 둠', '웃다가도 선을 긋는 사람'],
    ['한번 정하면 뒤가 없음', '끊을 땐 칼같이 끊음', '끝까지 가는 결단형'],
    ['판단 날카롭고 말 정확', '정확함이 칼이 되는 편', '말 한마디가 또렷한 사람'],
    ['열정 크고 변덕도 큼', '식으면 차이가 확 남', '뜨겁다 식는 온도차'],
    ['조용하고 마음이 여림', '서운하면 말없이 사라짐', '말없이 챙기다 지치는 사람'],
    ['압박 속에도 버티는 사람', '지고 싶어 먼저 말 못 함', '먼저 못 하는 자존심'],
    ['섬세하고 보는 눈 정확', '기준 높아 쉽게 못 다가감', '눈이 높은 사람'],
    ['편 들면 끝까지 가는 사람', '손해 보고도 끝까지 감', '의리 하나로 오래 감'],
    ['속 깊고 정 많은 사람', '마음 늦게 말해 기회 놓침', '마음 늦게 꺼내는 사람'],
    ['상황 읽고 손실 계산', '계산이 무관심으로 읽힘', '손해부터 재는 사람'],
    ['묵묵히 쌓아 남기는 사람', '느려서 답답하다는 말', '오래 쌓아 남기는 사람'],
    ['시작이 강하고 앞으로만', '멈추는 법을 나중에 배움', '밀고 나가는 추진형'],
    ['부드럽지만 기준 분명', '상처받으면 말없이 물러남', '다정하다 한 번에 닫는 사람'],
    ['포부 크고 품이 넓은 사람', '채우는 속도가 느림', '큰 그림 그리는 사람'],
    ['감수성 좋고 재주 많음', '기분에 하루가 흔들림', '눈치 빠른 감수성'],
    ['열정 앞서 직진하는 사람', '점검 없이 달려서 지침', '달리다 쉬어야 하는 사람'],
    ['인내 길고 정 깊은 사람', '참다가 한 번에 터짐', '오래 참다 한 번에 터짐'],
    ['밝고 결단 빠른 사람', '말이 앞서 손해 보는 편', '말보다 속도가 빠른 사람'],
    ['하나 파면 끝까지 파는 사람', '집요함에 곁 사람이 지침', '한 사람만 깊게 파는 사람'],
    ['신념 강해 안 꺾이는 사람', '부딪히면 나도 아픈 걸 모름', '고집이 신념인 사람'],
    ['포용 크고 정 많은 사람', '내 감정 뒤로 미루다 지침', '남 먼저 챙기는 사람'],
    ['판단 빠르고 미련 없는 사람', '답장이 두 글자에서 끊김', '속으로 결론부터 내림'],
    ['조용히 버티고 끝에 남음', '먼저 말 안 해 기회 놓침', '기다렸다 움직이는 사람'],
    ['크게 흐르며 사람 키움', '한곳에 못 머무는 활동량', '판을 벌이는 사람'],
    ['재주 많지만 결단이 늦음', '결단 늦어 기회 놓침', '미루다 놓치는 사람'],
    ['뿌리 깊은 포부 품은 사람', '속 큰 만큼 말이 늦음', '말보다 시간으로 보여 줌'],
    ['적응 빠르고 분위기 잘 탐', '분위기 타다 자기가 지침', '잘 맞춰 주다 지치는 사람'],
    ['열정과 자존심 함께 큰 사람', '상처받으면 크게 타오름', '자존심 강한 열정형'],
    ['은근히 오래 타는 사람', '속내 안 보여 오해 사는 편', '속을 늦게 보여 주는 사람'],
    ['버티는 힘과 실행력 있는 사람', '무뚝뚝해 오해 사는 편', '말보다 행동으로 보여 줌'],
    ['꼼꼼하고 계산이 정확', '마음 늦게 움직여 기회 놓침', '신중한 판단형'],
    ['책임 혼자 지는 사람', '무게 견디다 확 닫아 버림', '책임 많이 지는 사람'],
    ['판단은 차갑고 마음은 깊음', '상처받으면 말없이 끊음', '겉은 차갑고 속은 깊은 사람'],
    ['깊고 넓게 흐르는 사람', '잡으려 하면 빠져나감', '속을 잘 안 보여 주는 사람'],
    ['조용히 견디고 끝에 남음', '속 여려 상처 혼자 앓음', '속앓이 많은 사람'],
    ['자존심과 추진력 함께 큰 사람', '세게 나가다 부딪힘', '주도권 잡는 사람'],
    ['어디서든 유연하게 자람', '기대다 방향 잃는 편', '남에게 맞춰 주는 사람'],
    ['밝게 비추며 넓게 품는 사람', '속 안 보여 다 챙기다 지침', '챙길 게 많은 사람'],
    ['감정 세밀하고 빠른 사람', '확인 원하다 서운함 커짐', '확인받고 싶은 사람'],
    ['의리와 자존심 함께 센 사람', '화나면 주변이 긴장함', '화가 센 사람'],
    ['묵묵히 쌓으며 재물 감각', '사람 앞에선 약한 편', '부탁을 못 끊는 사람'],
    ['결단과 추진이 가장 강함', '밀어붙이다 사람을 잃음', '먼저 손절하는 사람'],
    ['완벽 따지고 결이 고운 사람', '나를 제일 혹독하게 채찍질', '완벽을 따지는 사람'],
    ['포부 있고 쉽게 안 꺾임', '말이 늦어 휘둘릴 때 있음', '말이 늦어 오해받는 사람'],
    ['감정 깊고 생각 많아 밤이 김', '생각 길어져 밤잠 설침', '혼자 생각 많은 사람']
  ];
  function soloFix(s) {
    return String(s == null ? '' : s).replace(/그 사람/g, '한 사람').replace(/상대/g, '한 사람').replace(/답장/g, '연락');
  }
  /* v50.2 — 카드 한 행(p·f·h)이 5종목 공통이라 연애·재물 문맥에만 맞는 버릇이 다른 종목 표지에 새던 것.
     D.CARD_M[idx][menu] = { f, t } (v44-data.js) 가 있으면 그 종목 문장으로 바꾼다. */
  var CARD_M = D.CARD_M || {};
  function cardOverride(idx, menu, isSolo) {
    var row = CARD_M[idx]; if (!row) return null;
    if (isSolo && row.loveSolo) return row.loveSolo;
    return row[menu] || null;
  }
  var oldKeyTags = C.util.keyTags;
  C.util.keyTags = function (c) {
    if (!c || !MN[c.menu] || !PR || !PR.sexIdx) return oldKeyTags(c);
    try {
      var idx = PR.sexIdx(c.sj.dayStem, c.sj.dayBranch);
      var solo = (c.menu === 'love' && V44.isSolo && V44.isSolo(c));
      var card = CARD[idx];
      var ov = cardOverride(idx, c.menu, solo);
      var tags = (ov && ov.t) ? ov.t : (card && CARD_TAGS[idx]);
      if (!tags) return oldKeyTags(c);
      var out = tags.slice();
      if (solo) out = out.map(soloFix);
      return out;
    } catch (e) { return oldKeyTags(c); }
  };

  /* 펀치 = 같은 카드의 f(반복 버릇) 서술형. 5선생 어미로만 끝맺는다 */
  var PUNCH_END = { wealth: '일세.', love: '이에요.', relation: '이에요.', match: '이야.', newyear: '이에요.' };
  function punchFromF(f, menu) {
    var s = String(f == null ? '' : f).replace(/\s+/g, ' ').trim();
    if (!s) return '';
    if (!/버릇$/.test(s)) return s;
    /* 두 줄 호흡: 중간쯤의 연결 어미 뒤에 쉼표 하나 */
    var re = /(서|면|다가|지만|어도|라서|느라)\s/g, m, best = -1, bestD = 1e9, L = s.length;
    while ((m = re.exec(s))) {
      var pos = m.index + m[1].length;
      if (pos < L * 0.28 || pos > L * 0.78) continue;
      var d = Math.abs(pos - L * 0.52);
      if (d < bestD) { bestD = d; best = pos; }
    }
    if (best > 0) s = s.slice(0, best) + ',' + s.slice(best);
    return s + (PUNCH_END[menu] || '이에요.');
  }
  var oldCardLine = C.util.cardLine;
  C.util.cardLine = function (c) {
    var base = oldCardLine(c);
    if (!c || !MN[c.menu] || !PR || !PR.sexIdx) return base;
    try {
      var idx = PR.sexIdx(c.sj.dayStem, c.sj.dayBranch);
      var solo = (c.menu === 'love' && V44.isSolo && V44.isSolo(c));
      var card = CARD[idx];
      var ov = cardOverride(idx, c.menu, solo);
      var f = (ov && ov.f) ? ov.f : (card && card.f);
      if (!f) return base;
      if (solo) f = soloFix(f);
      var p = punchFromF(f, c.menu);
      if (p) base.punch = p;
    } catch (e) { }
    return base;
  };

  /* ============================================================
     8) v49.1 — 12장(질문 최종 직답) 전체 해금 전용
     · 봉인 목록에서 12장은 단품 선택 대상에서 빠지고 '전체 해금 전용' 라벨만 단다(app.js).
     · 봉인 안내·12장 탭 안내 문구를 5선생 말투로 맞춘다.
       - sealedHead/sealNote: 05~11장 중 한 장만 단품(1,990원), 12장은 전체 해금
       - fullOnlyNote: 12장을 탭했을 때 뜨는 전체 해금 유도 한 줄(남은 장 수·잔액은 app.js가 계산해 넘긴다)
     ============================================================ */
  function won49(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  (function () {
    var ui = C.v29; if (!ui) return;
    var oldHead = ui.sealedHead, oldNote = ui.sealNote;
    var HEADS = {
      wealth: '<b>봉인된 여덟 장일세.</b><br>05~11장 중 한 장 맛보거나, 전체를 펼치면 질문 답 12장까지 열리네.',
      love: '<b>여덟 장이 봉인돼 있어요.</b><br>05~11장 중 한 장만 먼저 보셔도 돼요. 그 질문의 답 12장은 전체 해금에 들어 있어요.',
      relation: '<b>여덟 장이 봉인돼 있어요.</b><br>05~11장 중 한 장부터 천천히 보셔도 돼요. 그 질문의 답 12장은 전체 해금에 들어 있어요.',
      match: '<b>여덟 장 잠겨 있어.</b><br>05~11장 중 한 장만 열어 봐도 되고, 전체를 열면 질문 답 12장까지 다 열려.',
      newyear: '<b>여덟 장이 봉인돼 있어요.</b><br>05~11장 중 한 장 먼저 보거나, 전체를 펼치면 질문 답 12장까지 열려요.'
    };
    var NOTES = {
      wealth: '05~11장 중 하나를 골라 펼치면 되네. 12장 질문 직답은 전체 해금에 들어 있네.',
      love: '05~11장 중 하나를 골라 펼쳐 보세요. 12장 질문 직답은 전체 해금에 들어 있어요.',
      relation: '05~11장 중 하나를 골라 펼쳐 보세요. 12장 질문 직답은 전체 해금에 들어 있어요.',
      match: '05~11장 중 하나를 골라 펼쳐. 12장 질문 직답은 전체 해금에 들어 있어.',
      newyear: '05~11장 중 하나를 골라 펼쳐 보세요. 12장 질문 직답은 전체 해금에 들어 있어요.'
    };
    var GUIDES = {
      wealth: ['12장 질문 직답은 전체 해금에만 들어 있네. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열리네.'],
      love: ['12장 질문 직답은 전체 해금에만 들어 있어요. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열려요.'],
      relation: ['12장 질문 직답은 전체 해금에만 들어 있어요. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열려요.'],
      match: ['12장 질문 직답은 전체 해금에만 들어 있어. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열려.'],
      newyear: ['12장 질문 직답은 전체 해금에만 들어 있어요. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열려요.']
    };
    ui.sealedHead = function (c) {
      if (c && MN[c.menu] && HEADS[c.menu]) return HEADS[c.menu];
      return oldHead ? oldHead(c) : '';
    };
    ui.sealNote = function (c, done) {
      if (!done && c && MN[c.menu] && NOTES[c.menu]) return NOTES[c.menu];
      return oldNote ? oldNote(c, done) : '';
    };
    ui.fullOnlyNote = function (c, n, left) {
      var m = c && c.menu;
      var g = GUIDES[m] || ['12장 질문 직답은 전체 해금에만 들어 있습니다. 아래 「', '」 버튼을 누르면 12장까지 한 번에 열립니다.'];
      return g[0] + '남은 ' + n + '장 전부 · ' + won49(left) + g[1];
    };
  })();

  C.v49 = {
    version: '49.3', hookTitle: HOOK_T, hookSub: HOOK_SUB, qTitle: QT, qTitleNoQ: QT_NOQ,
    cardTags: CARD_TAGS, punchFromF: punchFromF, fullOnlyNo: 12
  };
  global.HYContentV49 = C.v49;
})(window);
