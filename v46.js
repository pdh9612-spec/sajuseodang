/* ============================================================
   사주서당(四柱書堂) — v46 자유 질문 핵심 키워드 레이어 (5종목 공통)
   · v45 04장 '질문 직답' 줄글 위에, 질문 의도에 맞는 핵심 키워드 2~4개를 띄운다.
   · 키워드는 새 문장을 만들지 않고 v45가 답에 쓴 재료(placeTop·bm/wm·whoTrait·whyCause·thesis·dir)에서
     그대로 뽑아 본문과 어긋나지 않게 한다.
   · 의도 8종 라벨: where 장소 / when 때 / who 사람 / how 방법 / why 이유 / choice 선택 / yesno 답 / general 핵심
   · 질문이 없으면 키워드 줄을 숨긴다.
   · 04장(.v31-hit)과 결제 후 직답 카드(.ans-card)가 같은 함수·같은 마크업을 쓴다.
   · v45 레이어는 건드리지 않고 C.freeCards(04장)와 C.questionAnswer만 감싼다.
   ============================================================ */
(function (global) {
  'use strict';
  var C = global.HYContent, V44 = global.HYContentV44, V45 = global.HYContentV45;
  if (!C || !V44 || !V45) return;

  var MN = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  var HYEngine = global.HYEngine;
  var EL_KO = { mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' };
  var BR_ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function pick(arr, s) { if (!arr || !arr.length) return ''; return arr[Math.abs((s >>> 0)) % arr.length]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function cleanQ(q) { return String(q == null ? '' : q).replace(/\s+/g, ' ').trim(); }

  /* ---------------- 기본 어휘 ---------------- */
  var KW_LABEL = { where: '장소', when: '때', who: '사람', how: '방법', why: '이유', choice: '선택', yesno: '답', general: '핵심' };
  var TOPIC_KO = { money: '돈', work: '일·이직', love: '연애', marriage: '결혼', contact: '연락', mind: '마음', relation: '인간관계', study: '공부', health: '건강', luck: '2027년 흐름', match: '둘 사이', giveup: '정리·포기', default: '종합' };
  var YONG_DIR = { mok: '동쪽', hwa: '남쪽', to: '가까운 곳', geum: '서쪽', su: '북쪽' };
  var YONG_TIME = { mok: '아침 시간대', hwa: '한낮', to: '오후 시간대', geum: '저녁 시간대', su: '밤 시간대' };
  var YONG_COLOR = { mok: '연둣빛', hwa: '붉은빛', to: '황토빛', geum: '흰빛', su: '먹빛' };
  var YONG_SPOT = { mok: '나무 많은 곳', hwa: '볕 드는 창가', to: '오래된 동네', geum: '정돈된 실내', su: '물가 근처' };
  var LACK_SAY = { mok: '나무 기운이 얇음', hwa: '불 기운이 얇음', to: '흙 기운이 얇음', geum: '쇠 기운이 얇음', su: '물 기운이 얇음' };
  var MANY_SAY = { mok: '나무 쪽으로 쏠림', hwa: '불 쪽으로 쏠림', to: '흙 쪽으로 쏠림', geum: '쇠 쪽으로 쏠림', su: '물 쪽으로 쏠림' };

  /* ---------------- 장소·자리 ---------------- */
  var PLACE_KW = {
    move: '낯선 동네·출장', gather: '여럿이 모이는 자리', study: '스터디·수업', lead: '내가 앞서는 자리',
    official: '직장·공식 모임', old: '단골집·동네 모임', neat: '깔끔한 소규모 모임', bright: '발표·행사 자리',
    quiet: '조용한 카페·물가', online: '온라인·글로 이어짐'
  };
  var WORK_KW = {
    jae: '돈을 다루는 일', sik: '만들고 표현하는 일', gwan: '조직을 맡는 자리', inp: '가르치고 기획하는 자리', bi: '팀으로 움직이는 자리'
  };
  var YONG_WORK_KW = { mok: '배우며 크는 회사', hwa: '드러나는 일 많은 곳', to: '안정된 오래된 조직', geum: '규칙·마감 분명한 곳', su: '조용히 몰입하는 곳' };
  var HEALTH_KW = {
    mok: ['공원·산책길', '나무 많은 곳'], hwa: ['볕 드는 곳', '밝게 어울리는 곳'], to: ['동네 길·산책', '규칙적으로 걷는 길'],
    geum: ['정돈된 헬스장', '규칙적 운동 공간'], su: ['물가·수영장', '조용히 쉬는 곳']
  };
  var SRC_SP_KW = { bi: '사람과 함께하는 일', sik: '만들어 파는 일', jae: '거래·장사', gwan: '조직·직장 자리', inp: '배움·자격증·소개' };
  var SRC_Y_KW = { mok: '새로 배우는 쪽', hwa: '드러내는 쪽', to: '오랜 단골 쪽', geum: '정리·마감 쪽', su: '조용한 몰입 쪽' };
  var LEAK_SP_KW = { bi: '사람·모임비', sik: '즉흥 지출', jae: '투자·사업 자금', gwan: '고정비·집안일', inp: '구독·배움·건강' };
  var LEAK_LACK_KW = { mok: '들어온 돈을 못 붙잡음', hwa: '쓸 곳 구분이 늦음', to: '돈 머문 자리를 못 잡음', geum: '줄일 지출을 끌고 감', su: '지난 지출을 곱씹음' };

  /* ---------------- 사람 ---------------- */
  var SP_KEYS = ['jae', 'gwan', 'sik', 'inp', 'bi'];
  var SAL_ORDER_DOHWA = ['양인살', '괴강살', '백호살', '귀문관살', '천라지망', '공망', '화개살', '도화살', '홍염살'];
  var BRANCH_KW = [
    '말수 적고 속 깊은 쪽', '느려도 끝까지 해냄', '앞장서서 움직임', '다정하고 눈치 빠름',
    '큰일에도 흔들림 없음', '속을 잘 안 보여 줌', '표현 분명·속도 있음', '주변을 챙기고 참음',
    '재빠르고 재주 많음', '깔끔하고 기준 분명', '약속·의리 지키는 쪽', '넉넉하고 사람 크게 봄'
  ];
  var AVOID_KW = {
    양인살: '내 말이 맞아야 풀리는 쪽', 괴강살: '한번 정하면 안 꺾이는 쪽', 백호살: '급하면 말이 먼저 나옴',
    귀문관살: '말을 밤새 곱씹게 하는 쪽', 천라지망: '붙잡고 늘어지는 쪽', 공망: '약속을 흐지부지 넘기는 쪽',
    화개살: '속을 끝까지 안 보여 줌', 도화살: '다정하다 쉽게 흔들리는 쪽', 홍염살: '내 얘기를 먼저 꺼내는 쪽'
  };
  var AVOID_GWAN2 = '내 시간을 당연히 씀';
  var AVOID_GI_KW = { mok: '새 일로 내 시간을 늘림', hwa: '기분 오르면 말이 앞섬', to: '결정을 미루게 하는 쪽', geum: '기준에 맞춰 나를 재단함', su: '연락 늦고 말을 흐리는 쪽' };
  var GUIN_KW = { 천을귀인: '막힐 때 손 잡는 윗사람', 문창귀인: '글로 풀어 주는 쪽', 문곡귀인: '말과 글로 풀어 주는 쪽', 태극귀인: '끊긴 인연을 다시 잇는 쪽' };
  var SP_KW = { bi: '같이 가는 친구 같은 쪽', sik: '말·재주로 분위기 여는 쪽', jae: '현실을 챙겨 주는 쪽', gwan: '기준을 세워 주는 쪽', inp: '먼저 가르쳐 주는 쪽' };
  var WHO_ROLE = { guin: '내 편이 되는 사람', partner: '가까운 짝', first: '먼저 손 내미는 쪽', avoid: '거리 둘 사람', general: '자주 보는 얼굴' };

  /* ---------------- 방법·이유·핵심 ---------------- */
  var YONG_KW = { mok: '새로 배우기', hwa: '드러내 보이기', to: '오랜 인연 챙기기', geum: '정리·마감', su: '조용히 기록하기' };
  var SP_HOW_KW = { bi: '기댈 사람 정하기', sik: '느낀 걸 한 줄로', jae: '쓴 돈·시간 세기', gwan: '마감 시간 정하기', inp: '배운 것 한 장 요약' };
  var GEN_KW = {
    money: '새는 곳부터 막기', work: '한 가지를 끝까지', love: '두 번째 만남까지', marriage: '생활·돈부터 맞추기',
    contact: '짧게 한 번 보내기', mind: '한 번 겪어 보기', relation: '한 사람과 거리 정하기', study: '정리·반복하기',
    health: '잠·식사 시간 고정', luck: '시작 날짜부터 적기', match: '부딪히는 차례 알기', giveup: '다음 한 달의 시간 보기', default: '한 가지부터 마무리'
  };
  var WHY_MONEY = { mok: '들어온 돈을 못 붙잡음', hwa: '쓸 곳 구분이 늦음', to: '돈 머문 자리를 못 잡음', geum: '줄일 지출을 끌고 감', su: '지난 지출을 곱씹음' };
  var WHY_WORK = { bi: '일을 혼자 떠안음', sik: '생각이 흩어 마무리가 늦음', jae: '하고 싶은 일을 미룸', gwan: '내 일을 뒤로 미룸', inp: '준비만 하다 시작을 미룸' };
  var WHY_LOVE = { bi: '혼자가 편해 마음을 닫음', sik: '마음은 앞서나 표현이 늦음', jae: '상대를 조건으로 셈', gwan: '눈치 보다 마음을 미룸', inp: '생각이 길어 말을 못 검' };
  var WHY_MARRIAGE = ['마음만 앞섬', '함께하는 시간이 적음', '참다가 한꺼번에 터짐'];
  var WHY_CONTACT = { bi: '먼저 연락하면 지는 느낌', sik: '길게 쓰다 지침', jae: '반응을 계산으로 따짐', gwan: '보내는 때를 놓침', inp: '쓰고 지우길 반복' };
  var WHY_RELATION = { bi: '넓게 만나되 내 편이 없음', sik: '할 말 하고 뒤에 곱씹음', jae: '주는 만큼 돌아와야 서운함', gwan: '책임 다 받다 먼저 지침', inp: '들어도 속을 안 꺼냄' };
  var WHY_STUDY = { bi: '눈치 보다 진도를 놓침', sik: '정리하는 차례를 건너뜀', jae: '결과부터 봐 시작이 늦음', gwan: '계획이 빽빽해 지침', inp: '꺼내 쓰는 연습이 적음' };
  var WHY_HEALTH = { mok: '쉬어도 머리가 멈추지 않음', hwa: '감정 오르면 잠을 잃음', to: '식사 시간이 들쭉날쭉', geum: '건강 관리를 미룸', su: '물 덜 마시고 늦게 잠' };
  var WHY_MATCH = { bi: '내 말이 맞다는 쪽을 세움', sik: '화나면 말이 먼저 나옴', jae: '서로 속도를 재느라 지침', gwan: '서운한 걸 쌓아 둠', inp: '연락 차례가 늦어짐' };
  var WHY_LUCK = { bi: '주변 이야기에 속도를 뺏김', sik: '의욕만 앞서 지침', jae: '돈 걱정에 움직임이 굳음', gwan: '한 해 계획을 많이 잡음', inp: '생각만 길어져 미룸' };

  function topSpOf(s) {
    var best = 'bi', bv = -1;
    SP_KEYS.forEach(function (k) { var v = s.sp[k] || 0; if (v > bv) { bv = v; best = k; } });
    return best;
  }
  function mainGuin(c) {
    var gs = (V45.sig(c).guins) || [], ord = ['천을귀인', '문곡귀인', '문창귀인', '태극귀인'];
    for (var i = 0; i < ord.length; i++) for (var k = 0; k < gs.length; k++) if (gs[k].name === ord[i]) return gs[k];
    return gs[0] || null;
  }

  function whoKind(q) {
    if (/(피해야|피할|조심해야|조심할|나쁜|독|해로운|꺼려|거리|주의)/.test(q)) return 'avoid';
    if (/(누가\s?먼저|먼저\s?양보|먼저\s?사과|먼저\s?다가|먼저\s?손)/.test(q)) return 'first';
    if (/(귀인|도와줄|도와주|득\s?되는|도움을\s?주|나를\s?도와|곁에\s?남는|도와줄\s?사람)/.test(q)) return 'guin';
    if (/(배우자|신랑|신부|남편|아내|인연|짝|맞는\s?사람|만날\s?사람|어떤\s?이성|어떤\s?남자|어떤\s?여자|결혼할)/.test(q)) return 'partner';
    return 'general';
  }
  function traitKw(c, kind) {
    var s = V45.sig(c);
    if (kind === 'avoid') {
      for (var i = 0; i < SAL_ORDER_DOHWA.length; i++) {
        var n = SAL_ORDER_DOHWA[i];
        if (s.salNames.indexOf(n) >= 0 && AVOID_KW[n]) return AVOID_KW[n];
      }
      if (s.sp.gwan >= 2) return AVOID_GWAN2;
      return AVOID_GI_KW[s.gi] || AVOID_GI_KW.geum;
    }
    if (kind === 'partner') return BRANCH_KW[c.sj.dayBranch] || '차분한 쪽';
    if (kind === 'guin') {
      var g = mainGuin(c);
      if (g && GUIN_KW[g.name]) return GUIN_KW[g.name];
      return SP_KW[s.topSp] || SP_KW.inp;
    }
    return SP_KW[s.topSp] || SP_KW.inp;
  }

  /* ---------------- 비교·선택 (v45와 같은 규칙) ---------------- */
  function sideOf(opt) {
    var s = String(opt || '');
    var chg = /(이직|옮|바꾸|바꿔|시작|도전|해\s?볼|해볼|새로|고백|연락|먼저|나가|나갈|창업|사업|유학|이사|결혼|재회|수락|받아|솔직|말하|표현|움직|전진|투자|주식|코인|거리를|떠나|정리|끊|손절|그만|참말)/;
    var stay = /(남|유지|계속|기다|참을|포기|관두|쉬|접|놔|거절|그대로|멈춰|있기|있을까|보류|지켜|버티|모으|모을|저축|적금|예금|갚|상환|말까)/;
    if (chg.test(s)) return 'chg';
    if (stay.test(s)) return 'stay';
    return null;
  }
  function cleanOpt(s) {
    return String(s == null ? '' : s).replace(/[?？!！.]+$/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------------- 의도별 키워드 재료 ---------------- */
  function workTop(c) {
    var s = V45.sig(c);
    var list = [
      { k: 'jae', v: s.sp.jae * 2, kw: WORK_KW.jae },
      { k: 'sik', v: s.sp.sik * 2, kw: WORK_KW.sik },
      { k: 'gwan', v: s.sp.gwan * 2, kw: WORK_KW.gwan },
      { k: 'inp', v: s.sp.inp * 2, kw: WORK_KW.inp },
      { k: 'bi', v: s.sp.bi * 2, kw: WORK_KW.bi },
      { k: 'yong', v: 3, kw: YONG_WORK_KW[s.yong] }
    ];
    list.sort(function (a, b) { return (b.v - a.v) || ((hash(c.seed + '|w' + a.k) % 37) - (hash(c.seed + '|w' + b.k) % 37)); });
    return [list[0].kw, list[1].kw];
  }

  function thesisKw(c, topic, q) {
    var t = String(q || '');
    if (topic === 'work' && /부업/.test(t)) return '본업 안에서 작게';
    if (topic === 'work' && /이직/.test(t)) return '다음 자리 먼저';
    if (topic === 'work' && /사업|창업/.test(t)) return '버틸 기간 먼저';
    if (topic === 'money' && /투자|주식|코인/.test(t)) return '잃지 않는 쪽 먼저';
    if (topic === 'money' && /잃은|돌아와|돌아오|돌려받|찾을 수/.test(t)) return '새는 곳부터 막기';
    if (topic === 'money' && /빚|대출|갚/.test(t)) return '새로 늘리지 않기';
    if (topic === 'love' && /헤어|이별|재회/.test(t)) return '연락 차례 다시 정하기';
    if ((topic === 'love' || topic === 'mind' || topic === 'contact') && /표현|마음|고백|다가/.test(t)) return '짧게 한 번 표현하기';
    if (topic === 'relation' && /구설|뒤말|오해|말/.test(t)) return '말 아끼기';
    if (topic === 'relation' && /거리|피하|조심|지쳐/.test(t)) return '알맞은 거리 두기';
    if (topic === 'match' && /싸우|다투|부딪|화/.test(t)) return '멈추는 차례 정하기';
    if (topic === 'match' && /결혼/.test(t)) return '생활·돈부터 맞추기';
    return GEN_KW[topic] || GEN_KW.default;
  }

  function whyKw(c, topic, q) {
    var s = V45.sig(c), top = s.topSp, out = '';
    if (topic === 'money') out = WHY_MONEY[s.lack];
    else if (topic === 'work') out = WHY_WORK[top];
    else if (topic === 'mind' && /끌리|매력|좋아하/.test(String(q || ''))) out = '내게 없는 쪽에 끌림';
    else if (topic === 'love' || topic === 'mind' || topic === 'marriage') {
      if (topic === 'marriage') out = pick(WHY_MARRIAGE, c.seed + 41);
      else out = WHY_LOVE[top];
    }
    else if (topic === 'contact') out = WHY_CONTACT[top];
    else if (topic === 'relation') out = WHY_RELATION[top];
    else if (topic === 'study') out = WHY_STUDY[top];
    else if (topic === 'health') out = WHY_HEALTH[s.lack];
    else if (topic === 'match') out = (s.chung >= 1 || s.other >= 1) ? '같은 말을 다르게 들음' : (WHY_MATCH[top] || '서로 속도가 다름');
    else if (topic === 'luck') out = WHY_LUCK[top];
    else if (topic === 'giveup') out = '쓰는 시간을 아직 안 셈';
    else out = '부족한 쪽을 안 채움';
    return out || '';
  }

  function yesnoTheme(q, topic) {
    if (/(헤어|이별|작별|관계를 끝|끝낼)/.test(q)) return '이별·정리';
    if (/(포기|그만두|그만둘|접을|손절|놓아|버릴)/.test(q)) return '그만두기';
    return TOPIC_KO[topic] || '종합';
  }

  /* 12자 안팎으로 다듬기: 빈 값·중복·너무 긴 구 제거, 최대 4개 */
  function kwClean(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (x) {
      var t = String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
      if (!t || t.length > 14 || seen[t]) return;
      seen[t] = 1; out.push(t);
    });
    return out.slice(0, 4);
  }

  /* v45가 인사·위기·사주로 단정할 수 없는 질문에 직답 대신 별도 문장을 낼 때는 키워드 줄을 띄우지 않는다 */
  var GREET_RE = /^(안녕|하이|반가|고마|감사|잘\s?부탁|ㅎㅇ|hello|hi\b|헬로)/i;
  var CRISIS_RE = /(죽고\s?싶|죽겠|자살|살기\s?싫|사라지고\s?싶|때려치우고\s?죽|극단적)/;
  var EDGE_RE = /(죽을|죽는|죽나|죽어|수명|언제\s?죽|로또|복권|당첨\s?번호|주식\s?종목|종목\s?추천|암에|질병|임신|아들|딸|날씨|기온|시험\s?문제|정답)/;

  function keywordsFor(c, ans) {
    if (!c || !ans || !ans.hasQ) return null;
    var s = V45.sig(c), it = ans.intent, topic = ans.topic, q = cleanQ(ans.q);
    if (GREET_RE.test(q) || CRISIS_RE.test(q) || EDGE_RE.test(q)) return null;
    var bm = s.bm, wm = s.wm, vals = [];
    if (it === 'where') {
      if (topic === 'work') {
        var wt = workTop(c);
        vals = [wt[0], wt[1], YONG_DIR[s.yong]];
      } else if (topic === 'money') {
        var isSource = /(벌|들어|오는|모으|모을|불리)/.test(q) && !/(새|빠지|나가|줄|잃)/.test(q);
        if (isSource) vals = [SRC_SP_KW[s.topSp], SRC_Y_KW[s.yong], YONG_DIR[s.yong]];
        else vals = [LEAK_SP_KW[s.topSp], LEAK_LACK_KW[s.lack]];
      } else if (topic === 'health') {
        var hk = HEALTH_KW[s.yong] || HEALTH_KW.geum;
        vals = [hk[0], hk[1], YONG_DIR[s.yong]];
      } else {
        var pt = V45.placeTop(c, topic) || [];
        vals = [pt[0] ? PLACE_KW[pt[0].key] : '', YONG_SPOT[s.yong], YONG_DIR[s.yong]];
      }
    } else if (it === 'when') {
      if (!bm) return null;
      /* v50 — 본문에 없는 용신 시간대('한낮' 등) 키워드 제거: 달력·본문에 있는 달만 */
      var askWorst = /(힘들|조심|피할|나쁜|안 좋|막히|최악)/.test(q);
      if (askWorst) vals = [wm.m + '월 조심', bm.m + '월이 나은 때'];
      else {
        var half = bm.score >= 64 ? '상순' : '하순';
        vals = [bm.m + '월 ' + half, wm.m + '월은 피하기'];
      }
    } else if (it === 'who') {
      var kind = whoKind(q);
      vals = [traitKw(c, kind), WHO_ROLE[kind] || WHO_ROLE.general, BR_ZODIAC[s.mateBranch] + '띠'];
    } else if (it === 'how') {
      vals = [thesisKw(c, topic, q), YONG_KW[s.yong], SP_HOW_KW[s.topSp]];
    } else if (it === 'why') {
      vals = [whyKw(c, topic, q), LACK_SAY[s.lack], MANY_SAY[s.many]];
    } else if (it === 'choice') {
      var pair = V45.extractChoice(q);
      var sa = pair ? sideOf(pair.a) : null, sb = pair ? sideOf(pair.b) : null;
      if (!pair || !sa || !sb || sa === sb) {
        /* v45 choiceAnswer가 일반 답으로 넘어간 질문 — 본문과 같은 재료로 '핵심' 키워드를 붙인다 */
        vals = kwClean([thesisKw(c, topic, q), bm ? bm.m + '월이 나은 때' : '', '행운의 색 ' + YONG_COLOR[s.yong]]);
        return vals.length >= 2 ? { label: '핵심', vals: vals } : null;
      }
      var changeOpt = sa === 'chg' ? cleanOpt(pair.a) : cleanOpt(pair.b);
      var stayOpt = sa === 'chg' ? cleanOpt(pair.b) : cleanOpt(pair.a);
      var dir = V44.dir(c, c.menu) || {}, code = dir.code || 'wait';
      var win = code === 'go' ? changeOpt : stayOpt;
      var lose = win === changeOpt ? stayOpt : changeOpt;
      var codeKw = { go: '먼저 움직이는 쪽', wait: '한 박자 늦추는 쪽', turn: '방식을 바꾸는 쪽' }[code] || '한 박자 늦추는 쪽';
      vals = [win, codeKw, lose + '는 뒤로'];
    } else if (it === 'yesno') {
      vals = [ans.dirLabel || '', yesnoTheme(q, topic), bm ? bm.m + '월이 나은 때' : ''];
    } else {
      if (c.menu === 'match' && /(몇\s?점|점수|궁합)/.test(q) && typeof c.pct === 'number') {
        vals = [c.pct + '점', (c.relLabel && c.relLabel[0]) ? c.relLabel[0] : '둘 사이', bm ? bm.m + '월이 나은 때' : ''];
      } else {
        vals = [thesisKw(c, topic, q), bm ? bm.m + '월이 나은 때' : '', '행운의 색 ' + YONG_COLOR[s.yong]];
      }
    }
    vals = kwClean(vals);
    if (vals.length < 2) return null;
    return { label: KW_LABEL[it] || '핵심', vals: vals };
  }

  /* ---------------- 마크업 ---------------- */
  function kwHTML(kw) {
    if (!kw || !kw.vals || kw.vals.length < 2) return '';
    var parts = kw.vals.map(function (v) { return '<span class="v46-kw-v">' + esc(v) + '</span>'; });
    return '<div class="v46-kw">' +
      '<span class="v46-kw-k">' + esc(kw.label) + '</span>' +
      '<span class="v46-kw-dot">·</span>' +
      parts.join('<span class="v46-kw-dot">·</span>') + '</div>';
  }

  /* ---------------- 04장 (v45 chapter4와 같은 틀 + 키워드 줄) ---------------- */
  function doList(items) {
    return '<ul class="dolist">' + items.map(function (t) {
      return '<li><span class="mk">○</span><span>' + esc(t) + '</span></li>';
    }).join('') + '</ul>';
  }
  function evBlock(c, extra) {
    var pro = c.pro, sp = pro.sipseong;
    var pins = c.sj.pillars.map(function (p) { return p.s === null ? '—' : HYEngine.STEM[p.s] + HYEngine.BRANCH[p.b]; }).join(' · ');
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
  var SUB04 = {
    wealth: '질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였네',
    love: '그 질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어요',
    relation: '질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어요',
    match: '그 질문에 바로 답하고, 오늘 해 볼 세 가지를 붙였어',
    newyear: '질문에 바로 답하고, 2027년에 해 볼 세 가지를 붙였어요'
  };
  var NOQ_SUB = { wealth: '먼저 짚은 한 가지와 오늘 해 볼 세 가지일세', love: '먼저 짚은 한 가지와 오늘 해 볼 세 가지예요', relation: '먼저 짚은 한 가지와 오늘 해 볼 세 가지예요', match: '먼저 짚은 한 가지와 오늘 해 볼 세 가지야', newyear: '먼저 짚은 한 가지와 2027년에 해 볼 세 가지예요' };

  function chapter4(c, old) {
    var ans = V45.assemble(c);
    var has = ans.hasQ;
    var kw = keywordsFor(c, ans);
    var blocksHtml = ans.blocks.map(function (t) { return '<span class="v42-c">' + esc(t) + '</span>'; }).join('');
    var body = '<div class="v31-hit"><span class="v31-hit-k">' + (has ? '질문 직답' : '먼저 짚는 것') + '</span>' +
      kwHTML(kw) + '<p>' + blocksHtml + '</p></div>' +
      doList(ans.todos) +
      evBlock(c, ans.extra);
    return { no: 4, title: old.title, sub: has ? (SUB04[ans.menu] || old.sub) : (NOQ_SUB[ans.menu] || old.sub), body: body, sum: null, evi: [] };
  }

  /* ---------------- 기존 레이어 감싸기 ---------------- */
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

  var oldQA = C.questionAnswer;
  C.questionAnswer = function (c) {
    var qa = oldQA(c);
    if (!c || !MN[c.menu]) return qa;
    try {
      var ans = V45.assemble(c);
      var kw = keywordsFor(c, ans);
      qa.kw = kw;
      qa.kwHtml = kwHTML(kw);
    } catch (e) { qa.kw = null; qa.kwHtml = ''; }
    return qa;
  };

  C.v46 = {
    version: '46', keywordsFor: keywordsFor, kwHTML: kwHTML,
    KW_LABEL: KW_LABEL, YONG_DIR: YONG_DIR, YONG_TIME: YONG_TIME
  };
  global.HYContentV46 = C.v46;
})(window);
