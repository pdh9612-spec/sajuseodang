/* ============================================================
   사주서당(四柱書堂) — v38 레이어
   · 무료 끝: 예외 1줄 → 다음 질문 칩 → 「펼치면 새로 받는 것」 3줄
              → 유료 형식 샘플 1행(가상 사례) → 가격 한 줄
   · 결제 직후: 모의 결제 확인 띠 (새로 연 장으로 바로 이동은 app.js)
   · 공유: 고른 한 문장 후보 3개
   · 시주 미상: 시주(시지)를 전제한 문장 제거
   v31/v37 콘텐츠·화면은 건드리지 않고 5종목만 보탠다.
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent;
  if (!C) return;
  var MENUS = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ------------------------------------------------------------
     1. 종목별 문구 — 예외·미리보기 머리말·형식 샘플(가상 사례)
     ------------------------------------------------------------ */
  var V38 = {
    wealth: {
      excLabel: '다만, 이럴 땐 다르네',
      exc: '다만, 빌려주는 돈은 이 판정에서 빼게. 그건 들어오는 돈이 아니라 나가는 돈일세.',
      prevLabel: '펼치면 새로 받는 것일세',
      nextLabel: '다음 질문은 이걸세',
      sampleLead: '예를 들면 이런 식일세 — ',
      sampleLine: '자동결제·구독은 명세서에 자동으로 빠진 항목이니, 안 쓰는 것 하나만 오늘 끊게.',
      sample: { cols: ['새는 자리', '알아보는 법', '오늘 막는 한 줄'], row: ['자동결제·구독', '명세서에 자동으로 빠진 항목', '안 쓰는 것 하나만 오늘 끊기'] }
    },
    love: {
      excLabel: '근데요, 이럴 땐 얘기가 달라요',
      exc: '근데요, 상대가 먼저 연락하는 달에는 이 얘기 접어 두세요. 그때는 기다리는 쪽이 손해예요.',
      prevLabel: '열면 이런 게 나와요',
      nextLabel: '그럼 다음엔 이게 궁금하시죠?',
      sampleLead: '예를 들면 이래요 — ',
      sampleLine: '썸 단계에서 답장이 늦을 때는 “이번 주에 얼굴 볼 수 있는 날이 있을까?”라고만 보내고, “왜 답이 없어?”는 보내지 마세요.',
      sample: { cols: ['지금 단계', '보낼 말', '보내지 말 것'], row: ['썸 · 답장이 늦을 때', '이번 주에 얼굴 볼 수 있는 날이 있을까?', '왜 답이 없어?'] }
    },
    relation: {
      excLabel: '다만 이런 때는 조심하세요',
      exc: '다만 가족은 이 거리 기준에서 빼세요. 가족은 거리보다 순서가 먼저예요.',
      prevLabel: '펼치시면 새로 받으시는 것',
      nextLabel: '다음 질문이에요',
      sampleLead: '예를 들면 이래요 — ',
      sampleLine: '부탁을 거절할 때는 한 번만 거절하고 이유는 하나만 대세요. 미안하다는 말은 한 번만.',
      sample: { cols: ['상황', '거리', '한마디'], row: ['부탁을 거절할 때', '한 번만 거절하고, 이유는 하나만', '미안하다는 말은 한 번만'] }
    },
    match: {
      excLabel: '근데 이럴 땐 아니야',
      exc: '근데 둘 다 지친 달에는 이 합의 안 통해. 그 달은 그냥 쉬어.',
      prevLabel: '열면 이거 나와',
      nextLabel: '다음에 물어볼 것',
      sampleLead: '예를 들면 이래 — ',
      sampleLine: '답장이 늦을 때는 “궁금해서 물어봤어”와 “무관심한 거야?”를 갈라서, “하루 안에 한 줄만 보내기로” 합의해.',
      sample: { cols: ['부딪히는 자리', '내가 원한 것', '상대가 들은 뜻', '합의 문장'], row: ['답장이 늦을 때', '궁금해서 물어봤어', '무관심한 거야?', '하루 안에 한 줄만 보내기로'] }
    },
    newyear: {
      excLabel: '다만, 이 경우는 다릅니다',
      exc: '다만 이 달력은 큰 결정용입니다. 작은 일까지 달력에 맞추면 오히려 늦어집니다.',
      prevLabel: '펼치면 새로 받는 것입니다',
      nextLabel: '다음에 볼 질문',
      sampleLead: '예를 들면 이렇습니다 — ',
      sampleLine: '별이 네 개인 달 — 움직이는 달. 이직·이사·시험은 여기서 잡으세요.',
      sample: { cols: ['달', '등급', '한 줄'], row: ['별 넷 이상', '★★★★', '움직이는 달 · 이직·이사·시험을 여기서'] }
    }
  };
  var SA = '형식 예시 · 가상 사례';

  /* ------------------------------------------------------------
     2. 무료 끝 블록
        답·장면·근거(01~04장) 뒤에 붙는 마지막 무료 조각.
        잠금·블러 없이 「무엇을 더 받는지」만 또렷하게 보여 준다.
     ------------------------------------------------------------ */
  function tocRows(c) {
    /* v44 — 솔로 연애운은 전용 목차(C.v44.tocRowsFor)를 먼저 본다 */
    var meta = (C.v44 && C.v44.tocRowsFor) ? C.v44.tocRowsFor(c) : ((C.v31 && C.v31.tocMeta && C.v31.tocMeta[c.menu]) || []);
    var rows = [];
    meta.forEach(function (m, i) {
      if (i > 2) return;
      var pv = '';
      try { pv = m[2](c) || ''; } catch (e) { pv = ''; }
      rows.push({ no: m[0], title: m[1], prev: pv, q: m[3] });
    });
    return rows;
  }

  /* v39 — Muse 피드백: 박스 중첩을 걷어내고 「다음 질문」과 「펼치면 새로 받는 것」을
     한 목록으로 합친다. 행마다 05장 라벨 · 질문형 제목 · 예고 한 줄, 행 사이는 먹선 1px.
     점선 표는 지우고 형식 예시는 한 줄 줄글로, 가격은 두 줄로 짧게. */
  function freeEnd(c) {
    if (!c || !MENUS[c.menu]) return '';
    if (c.open && (c.open.full || (c.open.single && c.open.single.length))) return '';
    var d = (C.v44 && C.v44.freeEndVariant && C.v44.freeEndVariant(c)) || V38[c.menu];
    var rows = tocRows(c);
    if (!rows.length) return '';
    var list = rows.map(function (r) {
      return '<button type="button" class="v38-chip v39-toc-row" data-v38-q="' + r.no + '">' +
        '<i class="v39-toc-no">' + pad2(r.no) + '장</i>' +
        '<b class="v39-toc-q">' + esc(r.q || r.title) + '</b>' +
        '<em class="v39-toc-p">' + esc(r.title) + (r.prev ? ' · ' + esc(r.prev) : '') + '</em>' +
        '</button>';
    }).join('');
    return '<section class="sec v38-end v39-end" id="v38-end">' +
      '<p class="v39-exc"><span class="v39-k">' + esc(d.excLabel) + '</span>' + esc(d.exc) + '</p>' +
      '<div class="v39-toc"><p class="v39-k">' + esc(d.nextLabel) + '</p>' + list +
      '<p class="v39-sample"><span class="v39-sample-cap">' + SA + '</span>' + esc((d.sampleLead || '') + (d.sampleLine || '')) + '</p>' +
      '</div>' +
      '<p class="v38-price v39-price">한 장 1,990원부터, 낸 만큼 빼고 전부 9,900원.<br>1회 결제(자동 결제 없음) · 지금은 모의 결제라 실제 청구는 없어요.</p>' +
      '</section>';
  }

  /* ------------------------------------------------------------
     3. 결제 직후 확인 띠 (모의 결제 · 실제 청구 없음)
     ------------------------------------------------------------ */
  /* v39 — Muse: 골드 박스·채움 칩 삭제. 문장 두 줄과 작은 모의 결제 안내만 남긴다 */
  function receipt(c, mode, note) {
    if (!c || !MENUS[c.menu]) return '';
    var mock = '<p class="v39-rchip">모의 결제 · 실제 청구 없음</p>';
    if (mode === 'full') {
      /* v47 — 한 장씩 연 장(single)은 빼고, '지금부터 새로 보는 답'을 최대 세 장 적는다 */
      var seen = (c.open && c.open.single) || [];
      var names = [];
      for (var i = 4; i < c.chapters.length; i++) {
        if (seen.indexOf(i + 1) >= 0) continue;
        if (c.chapters[i] && c.chapters[i].title) names.push(pad2(i + 1) + '장 ' + esc(c.chapters[i].title));
        if (names.length >= 3) break;
      }
      return '<div class="v38-receipt v39-receipt is-full" id="v38-receipt">' +
        '<b class="v39-rb">본편 전체가 열렸습니다.</b>' +
        '<p class="v39-rp">지금부터 새로 보는 답 — ' + names.join(' · ') + '</p>' +
        (note ? '<p class="v39-rnote">' + esc(note) + '</p>' : '') + mock + '</div>';
    }
    var no = c.__v38Last || 0;
    if (!no) { var a = (c.open && c.open.single) || []; no = a.length ? Math.max.apply(null, a) : 0; }
    var cc = c.chapters[no - 1];
    if (!cc) return '';
    return '<div class="v38-receipt v39-receipt" id="v38-receipt">' +
      '<b class="v39-rb">' + pad2(no) + '장 「' + esc(cc.title) + '」이 열렸습니다.' + '</b>' +
      (note ? '<p class="v39-rnote">' + esc(note) + '</p>' : '') + mock + '</div>';
  }

  /* ------------------------------------------------------------
     4. 공유할 한 문장 후보 3개 (이름·생년월일 없이 문장만)
     ------------------------------------------------------------ */
  function shareLines(c) {
    if (!c) return [];
    var out = [];
    function add(s) {
      s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, '');
      if (s.length < 8) return;
      if (out.indexOf(s) >= 0) return;
      out.push(s);
    }
    add(c.toneEnd);
    try {
      var cl = C.util.cardLine(c);
      if (cl) { add(cl.line); add(cl.punch); }
    } catch (e) { }
    return out.slice(0, 3);
  }

  /* ------------------------------------------------------------
     5. 시주 미상 — 시주(시지)를 전제한 문장 제거
     ------------------------------------------------------------ */
  function hourUnknown(c) {
    return !!(c && c.sj && c.sj.pillars && c.sj.pillars[3] && c.sj.pillars[3].s === null);
  }
  function stripHour(ch) {
    if (!ch || typeof ch.body !== 'string') return ch;
    if (!/시주|시지/.test(ch.body)) return ch;
    var out = ch.body.replace(/[^<>]{0,80}(시주|시지)[^<>]*?(?:[.!?。]|<|$)/g, '');
    if (out === ch.body) return ch;
    var o = {};
    for (var k in ch) if (Object.prototype.hasOwnProperty.call(ch, k)) o[k] = ch[k];
    o.body = out;
    return o;
  }
  var oldFree = C.freeCards, oldPaid = C.paidChapters;
  C.freeCards = function (c) {
    var a = oldFree(c);
    if (c && hourUnknown(c)) a = a.map(stripHour);
    return a;
  };
  C.paidChapters = function (c) {
    var a = oldPaid(c);
    if (c && hourUnknown(c)) a = a.map(stripHour);
    return a;
  };

  C.v38 = {
    version: '38', menus: MENUS, data: V38,
    freeEnd: freeEnd, receipt: receipt, shareLines: shareLines, hourUnknown: hourUnknown, tocRows: tocRows
  };
  global.HYContentV38 = C.v38;
})(window);
