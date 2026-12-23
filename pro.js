/* ============================================================
   사주서당(四柱書堂) — pro.js  (v7.0 정밀 분석 엔진)
   [1] 60갑자 일주론      [2] 십성 분포·오행 강약·용신/기신·격국
   [3] 합·충·원진·형·해·파  [4] 세운·월운 계산과 시기 창
   * 만세력(engine.js)은 건드리지 않고 그 결과만 받아 쓴다.
   * 여기서는 '계산'만 한다. 문장은 content.js가 캐릭터 말투로 옮긴다.
   ============================================================ */
(function (global) {
  'use strict';
  var E = global.HYEngine;
  var STEM = E.STEM, BRANCH = E.BRANCH;
  var STEM_KO = E.STEM_KO, BRANCH_KO = E.BRANCH_KO;

  /* ---------------------------------------------------------
     [1-0] 기본 표
     --------------------------------------------------------- */
  var GEN = { mok: 'hwa', hwa: 'to', to: 'geum', geum: 'su', su: 'mok' };   // 상생
  var OVER = { mok: 'to', to: 'su', su: 'hwa', hwa: 'geum', geum: 'mok' };  // 상극
  var ORDER = ['mok', 'hwa', 'to', 'geum', 'su'];
  var EL_KO = E.EL_KO, EL_HAN = E.EL_HAN;

  function genOf(el) { // el을 낳는 오행(인성)
    for (var i = 0; i < ORDER.length; i++) if (GEN[ORDER[i]] === el) return ORDER[i];
    return el;
  }
  function overMe(el) { // el을 극하는 오행(관성)
    for (var i = 0; i < ORDER.length; i++) if (OVER[ORDER[i]] === el) return ORDER[i];
    return el;
  }

  /* 지장간 — [본기, 중기, 여기] */
  var JIJANG = [
    [9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4],
    [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]
  ];
  var JJ_W = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.28, 0.12] };

  var POS_S = ['년간', '월간', '일간', '시간'];
  var POS_B = ['년지', '월지', '일지', '시지'];
  var W_S = [1.0, 1.25, 0.6, 0.85]; // 천간 세력 (일간은 자기라 가장 약하게)
  var W_B = [1.0, 3.0, 1.7, 0.9];   // 지지 세력 (월지 최강)

  /* ---------------------------------------------------------
     [1] 60갑자 일주론 — index i : stem i%10, branch i%12
     core 기질 / love 연애 / part 집착·이별 / look 남에게 보이는 모습
     --------------------------------------------------------- */
  var ILJU = [
    { core: '밤에 생각이 많아지고, 낮에는 그 생각을 숨기는 쪽',
      love: '누가 먼저 다가오면 한 발 물러서고, 멀어지면 먼저 보고 싶어지는 쪽',
      part: '정리했다고 말하고 나서도 그 사람 이름을 검색하는 쪽',
      look: '차분하고 똑똑한 사람. 다만 속을 안 보여 줘서 붙잡기 어려운 쪽' },
    { core: '느리게 시작해서 오래 가는 쪽. 급하게 몰면 흐트러지는 쪽',
      love: '좋아하는 사람 앞에서 말수가 줄고, 대신 챙김으로 표현하는 쪽',
      part: '미련을 인정하지 않고 "정리 중"이라고 우기는 쪽',
      look: '부드러운데 은근히 고집이 세다. 한 번 정한 건 안 바뀌는 쪽' },
    { core: '시작하면 끝까지 가는 쪽. 중간에 식으면 그때가 진짜 위험한 쪽',
      love: '좋으면 좋다고 바로 말하고, 그 속도로 사람을 재촉하는 쪽',
      part: '이별을 받아들이는 데 오래 걸리고, 그동안 연락할 명분을 계속 만드는 쪽',
      look: '밝고 자신감 있는 사람. 어디에 있어도 눈에 띄는 쪽' },
    { core: '섬세하고 취향이 분명한 쪽. 분위기가 틀어지면 하루가 망가지는 쪽',
      love: '한 사람에게 오래, 조용히 마음을 쓰는 쪽',
      part: '헤어지고 나서도 그 사람의 취향을 계속 기억하는 쪽',
      look: '조용한데 눈은 자주 마주치게 되는 사람. 은근히 오래 남는 쪽' },
    { core: '크게 버티는 쪽. 말보다 자리로 신뢰를 만드는 쪽',
      love: '표현이 느린 대신 한 번 정하면 오래 가는 쪽',
      part: '정리한 척하면서 그 사람 물건은 그대로 두는 쪽',
      look: '믿음이 가는 사람. 다만 답답하다는 말을 자주 듣는 쪽' },
    { core: '계산이 빠르고, 그 계산을 밖으로 안 보이는 쪽',
      love: '마음이 있어도 손해를 먼저 따져 보고 말을 고르는 쪽',
      part: '이별 뒤에 이유를 정리해 두고, 그 이유로 다음 사람을 거르는 쪽',
      look: '다정한데 어딘가 정확하다. 그 정확함이 조금 서늘한 쪽' },
    { core: '한 번 마음먹으면 정면으로 부딪히는 쪽',
      love: '좋아하면 직진하고, 거절당하면 바로 거리를 두는 쪽',
      part: '미련을 인정하지 않으면서 그 사람과 비슷한 사람을 찾는 쪽',
      look: '시원하고 강한 사람. 말이 세서 상처를 줬다는 말을 듣는 쪽' },
    { core: '예민하고 눈이 밝은 쪽. 남들이 못 보는 걸 먼저 보는 쪽',
      love: '마음이 커질수록 확인하고 싶고, 확인은 말이 아니라 행동으로 하는 쪽',
      part: '이별을 분석해서 이유를 다 알아내야 마음이 놓이는 쪽',
      look: '결이 고운 사람. 다만 기준이 높아서 쉽게 못 다가가는 쪽' },
    { core: '머리가 빠르고 크게 보는 쪽. 세부에서 자주 새는 쪽',
      love: '끌리면 대화로 시작하고, 지루해지면 조용히 멀어지는 쪽',
      part: '미련보다 호기심이 먼저 오고, 그 뒤에 갑자기 아파오는 쪽',
      look: '재미있는 사람. 잡으려 하면 흐르듯 빠져나가는 쪽' },
    { core: '조용히 오래 보는 쪽. 한 번 마음을 닫으면 소식이 끊기는 쪽',
      love: '표현보다 관찰이 앞서고, 곁에 있는 사람이 지친 뒤에야 마음이 드러나는 쪽',
      part: '말 안 한 것만 세는 쪽. 그 셈이 오래 남는 쪽',
      look: '차분하고 단정한 사람. 조금 차갑다는 말을 듣는 쪽' },

    { core: '뿌리를 내리면 안 뽑히는 쪽. 고집이 신념처럼 보이는 쪽',
      love: '한 사람에게 오래, 대신 표현은 잘 안 하는 쪽',
      part: '이별을 인정하기까지 오래 걸리는 쪽. 그 시간에 그 사람은 이미 떠나는 쪽',
      look: '든든한 사람. 말이 없어서 오해를 사는 쪽' },
    { core: '정이 많고 눈물이 앞서는 쪽. 세상 물정엔 조금 약한 쪽',
      love: '감기듯 사랑하고, 그 사람 기분에 하루가 걸리는 쪽',
      part: '미련을 오래 곱씹고, 그 사람이 좋아하던 걸 계속 사는 쪽',
      look: '다정하고 포근한 사람. 정이 많아서 정리가 느린 쪽' },
    { core: '밖에서는 밝고 안에서는 조용한 쪽. 그 간극을 아무도 모르는 쪽',
      love: '좋아도 티를 안 내고, 대신 약속을 계속 만드는 쪽',
      part: '이별 뒤에도 웃고 다니지만 밤에는 오래 뒤척이는 쪽',
      look: '밝은데 어딘가 어두운 구석이 있다. 그 구석이 사람을 끄는 쪽' },
    { core: '조용히 오래 버티는 쪽. 속에 열이 있는데 밖으로 잘 안 나오는 쪽',
      love: '한 사람을 오래 마음에 두고, 고백은 아주 늦는 쪽',
      part: '이별 뒤에도 그 사람을 미워하지 못해 더 오래 아픈 쪽',
      look: '차분한 사람. 알고 보면 속이 뜨거운 쪽' },
    { core: '산처럼 버티면서도 안에서는 계속 움직이는 쪽',
      love: '표현은 서툰데 행동으로 먼저 움직이는 쪽',
      part: '헤어진 뒤에야 그 사람이 뭘 좋아했는지 떠올리는 쪽',
      look: '듬직한 사람. 말보다 행동이 먼저 보이는 쪽' },
    { core: '부드럽게 보이는데 결정은 단단한 쪽',
      love: '맞춰 주는 척하다가 선을 넘으면 확 닫는 쪽',
      part: '이별 뒤에 그 사람과 자기 기준을 한꺼번에 정리하는 쪽',
      look: '순한 사람. 다만 선을 넘으면 다시 안 돌아오는 쪽' },
    { core: '무게가 있고 결정이 빠른 쪽. 한 번 정하면 뒤를 안 보는 쪽',
      love: '좋아하면 밀어붙이고, 흔들리는 기색이 보이면 더 세게 미는 쪽',
      part: '정리는 빨리 하는데 그 사람에게 왜 그랬는지는 설명을 못 하는 쪽',
      look: '강하고 책임감 있는 사람. 휘두르지 않는데 눌리는 쪽' },
    { core: '판단이 날카롭고 말이 정확한 쪽. 그 정확함이 칼이 되는 쪽',
      love: '마음이 있어도 먼저 다치는 게 싫어 계산이 앞서는 쪽',
      part: '이별의 원인을 정확히 짚고 그걸로 그 사람을 정리하는 쪽',
      look: '세련되고 똑똑한 사람. 말이 아프다는 말을 듣는 쪽' },
    { core: '큰물에 불이 만난 자리. 열정이 크고 변덕도 큰 쪽',
      love: '빠르게 뜨거워지고, 식으면 그 차이가 확 드러나는 쪽',
      part: '이별을 크게 겪고 회복도 빠른데, 같은 자리로 돌아오는 쪽',
      look: '화려하고 힘 있는 사람. 옆에 있으면 지치기도 하는 쪽' },
    { core: '조용하고 마음이 여린 쪽. 대신 한 번 상한 마음은 오래 남는 쪽',
      love: '말없이 챙기다가 서운함이 쌓이면 조용히 사라지는 쪽',
      part: '이별 뒤에 그 사람을 원망하지 못하고 자기를 탓하는 쪽',
      look: '온순한 사람. 조용히 끝내서 당황스럽게 하는 쪽' },

    { core: '자존심이 크고, 부러지는 자리에서 사는 쪽',
      love: '좋아하면 지고 싶지 않아서 먼저 말을 못 하는 쪽',
      part: '이별을 자존심으로 버티다가 더 오래 아픈 쪽',
      look: '당당한 사람. 다만 세게 나가면 부러지는 쪽' },
    { core: '섬세하고 취향이 있어 보는 눈이 정확한 쪽',
      love: '마음이 가면 그 사람의 취향부터 배우는 쪽',
      part: '이별 뒤에도 그 사람의 물건과 취향을 계속 기억하는 쪽',
      look: '결이 고운 사람. 기준이 높아서 함부로 못 대하는 쪽' },
    { core: '의리가 있고 끝까지 가는 쪽. 대신 손해를 크게 보는 쪽',
      love: '한번 정하면 그 사람 편을 끝까지 드는 쪽',
      part: '이별 뒤에도 그 사람을 나쁘게 말하지 못하는 쪽. 그래서 더 오래 남는 쪽',
      look: '뜨겁고 의리 있는 사람. 옆에 있으면 든든한 쪽' },
    { core: '속이 깊고 정이 많아서 말보다 마음이 큰 쪽',
      love: '조용히 오래 사랑하고, 그 마음을 아주 늦게 말하는 쪽',
      part: '이별 뒤에 그 사람 사정을 다 이해해 버려서 정리가 느린 쪽',
      look: '포근한 사람. 말이 적어서 오해를 사는 쪽' },
    { core: '겉은 온화하고 속은 계산이 빠른 쪽',
      love: '좋아해도 손해를 먼저 보는 쪽. 그 계산이 무관심으로 읽히는 자리',
      part: '이별을 정리해 두고 그 기준으로 다음 사람을 거르는 쪽',
      look: '차분하고 안정된 사람. 속을 모르겠다는 말을 듣는 쪽' },
    { core: '묵묵히 쌓아서 남기는 쪽. 느린 대신 안 무너지는 쪽',
      love: '마음이 있어도 말보다 챙김으로 오래 보여 주는 쪽',
      part: '이별 뒤에도 그 사람 몫을 계속 남겨 두는 쪽',
      look: '믿음직한 사람. 다만 답답하다는 말을 듣는 쪽' },
    { core: '시작이 강하고 앞으로만 가는 쪽. 멈추는 법을 나중에 배우는 쪽',
      love: '마음이 생기면 바로 행동하고, 사람의 속도를 못 기다리는 쪽',
      part: '이별을 받아들이기보다 이기는 데 집중하는 쪽',
      look: '힘 있고 추진력 있는 사람. 말이 세서 부딪히는 쪽' },
    { core: '부드러운데 기준이 분명한 쪽. 싫은 건 조용히 거절하는 쪽',
      love: '마음이 가면 예쁘게 표현하고, 상처받으면 조용히 물러나는 쪽',
      part: '이별을 말로 안 하고 거리로 하는 쪽',
      look: '예쁘고 단정한 사람. 다만 선이 분명해서 넘기 어려운 쪽' },
    { core: '포부가 크고 그릇이 넓은 쪽. 대신 채우는 속도가 느린 쪽',
      love: '좋아하면 함께할 계획부터 그리는 쪽',
      part: '이별 뒤에도 그 계획을 혼자 계속 고치는 쪽',
      look: '큰 사람. 다만 아직 뭘 하는지 모르겠다는 말을 듣는 쪽' },
    { core: '감수성이 좋고 재주가 많은 쪽. 대신 감정 기복이 있는 쪽',
      love: '마음이 세밀해서 곁에 있는 사람의 작은 변화를 다 읽는 쪽',
      part: '이별 뒤에도 그 사람의 말투를 계속 다시 듣는 쪽',
      look: '섬세하고 매력 있는 사람. 감정이 앞서면 흔들리는 쪽' },

    { core: '열정이 앞서고 직진하는 쪽. 중간 점검이 없는 쪽',
      love: '좋아하면 불같이 타오르고, 식으면 재가 남는 쪽',
      part: '이별을 크게 앓고, 그 그을음이 오래 남는 쪽',
      look: '밝고 뜨거운 사람. 같이 있으면 속도가 나는 쪽' },
    { core: '인내가 길고 정이 깊은 쪽. 대신 참다가 한 번에 터지는 쪽',
      love: '말없이 오래 곁에 있는 쪽',
      part: '이별 뒤에도 그 사람 자리를 비워 두는 쪽',
      look: '온화한 사람. 다만 속을 모르겠다는 말을 듣는 쪽' },
    { core: '밝고 결단이 빠른 쪽. 말이 앞서 손해를 보는 쪽',
      love: '좋아하면 바로 말하고, 답이 없으면 바로 정리하는 쪽',
      part: '이별을 빨리 털어낸 것처럼 보이는데 안은 오래 뜨거운 쪽',
      look: '시원한 사람. 화가 났다가도 금방 푸는 쪽' },
    { core: '집요하고 예리한 쪽. 하나를 파면 끝까지 파는 쪽',
      love: '좋아하는 사람에게는 집요하고, 나머지에게는 무심한 쪽',
      part: '이별 뒤에 그 사람 소식을 오래 들여다보는 쪽',
      look: '세련되고 매서운 사람. 함부로 못 대하는 쪽' },
    { core: '신념이 강하고 쉽게 안 꺾이는 쪽. 고집이 무기가 되는 쪽',
      love: '한 번 정하면 그 사람을 지키는 쪽. 대신 말이 없는 쪽',
      part: '이별을 오래 인정하지 않고 자리를 남겨 두는 쪽',
      look: '단단한 사람. 부딪히면 아픈 건 부딪힌 쪽' },
    { core: '포용이 크고 정이 많은 쪽. 대신 자기 감정은 뒤로 미루는 쪽',
      love: '그 사람 사정을 다 이해해 주는 쪽. 그래서 손해를 보는 쪽',
      part: '이별 뒤에도 그 사람을 나쁘게 말하지 못하는 쪽',
      look: '따뜻한 사람. 정이 많아 정리가 느린 쪽' },
    { core: '날카롭고 냉정한 쪽. 판단이 빠르고 뒤를 안 돌아보는 쪽',
      love: '마음이 가도 표현을 아끼는 쪽. 그래서 무관심으로 읽히는 자리',
      part: '이별을 빨리 정리하고 다시 안 돌아보는 쪽',
      look: '쿨하고 똑똑한 사람. 조금 차갑다는 말을 듣는 쪽' },
    { core: '조용히 버티고 끝에 남는 쪽. 자존심이 센 쪽',
      love: '좋아해도 먼저 말하지 않고, 저쪽이 먼저 오길 기다리는 쪽',
      part: '이별 뒤에 아무 말 없이 사라지고, 그 침묵이 제일 오래 남는 쪽',
      look: '단정하고 조용한 사람. 속을 알 수 없다는 말을 듣는 쪽' },
    { core: '크게 흐르면서 나무를 키우는 쪽. 활동량이 많은 쪽',
      love: '좋아하면 같이 뭘 하자고 하는 쪽. 말보다 계획',
      part: '이별 뒤에도 그 사람과 가려던 곳을 혼자 가 보는 쪽',
      look: '활기 있고 시원한 사람. 같이 있으면 움직이게 되는 쪽' },
    { core: '부드럽고 재주가 많은 쪽. 다만 결단이 늦는 쪽',
      love: '조용히 오래 좋아하고, 고백은 아주 늦는 쪽',
      part: '이별 뒤에도 그 사람 안부를 몰래 확인하는 쪽',
      look: '순하고 매력 있는 사람. 밀면 물러나고 놓으면 아쉬운 쪽' },

    { core: '뿌리 깊은 포부를 가진 쪽. 겉은 담담하고 속은 큰물',
      love: '좋아해도 크게 표현하지 않고 시간으로 보여 주는 쪽',
      part: '이별을 인정하기까지 오래 걸리는 쪽',
      look: '든든하고 큰 사람. 가까이 가면 따뜻한 쪽' },
    { core: '적응이 빠르고 감수성이 좋은 쪽. 분위기를 잘 타는 쪽',
      love: '사람의 온도에 맞춰 주다가 자기가 지치는 쪽',
      part: '이별 뒤에 그 사람의 말버릇이 옮아 있는 쪽',
      look: '부드럽고 센스 있는 사람. 다만 흔들림이 보이는 쪽' },
    { core: '불이 가장 센 자리. 열정과 자존심이 함께 큰 쪽',
      love: '좋아하면 온 세상에 말하고, 상처받으면 크게 타는 쪽',
      part: '이별을 크게 앓고, 그 화가 오래 남는 쪽',
      look: '화려하고 강한 사람. 시선을 다 가져가는 쪽' },
    { core: '은근히 오래 타는 쪽. 조용한 인내가 무기',
      love: '한 사람에게 오래 마음을 두고 천천히 깊어지는 쪽',
      part: '이별 뒤에도 그 사람 몫의 자리를 남겨 두는 쪽',
      look: '차분한 사람. 알고 보면 속이 깊은 쪽' },
    { core: '큰 산에 바위가 박힌 자리. 버티는 힘과 실행력이 같이 있는 쪽',
      love: '말은 서툰데 할 일은 다 해 두는 쪽',
      part: '이별 뒤에도 그 사람이 필요로 하면 나가는 쪽',
      look: '믿음직한 사람. 무뚝뚝해서 오해를 사는 쪽' },
    { core: '꼼꼼하고 계산이 정확한 쪽. 대신 마음이 늦게 움직이는 쪽',
      love: '좋아해도 조건을 먼저 보고, 정하면 확실히 가는 쪽',
      part: '이별을 정리표처럼 정리해 두는 쪽',
      look: '단정하고 깔끔한 사람. 조금 차갑다는 말을 듣는 쪽' },
    { core: '책임을 혼자 지는 쪽. 무게를 견디다가 어느 날 닫는 쪽',
      love: '말보다 행동으로 오래 보여 주는 쪽',
      part: '이별 뒤에도 그 사람 걱정을 하는 쪽. 그래서 정리가 늦는 쪽',
      look: '단단하고 의리 있는 사람. 부딪히면 아픈 건 먼저 부딪힌 쪽' },
    { core: '냉정한 판단과 깊은 감정이 같이 있는 쪽',
      love: '좋아하면 조용히 깊어지고, 상처받으면 조용히 끊는 쪽',
      part: '이별을 말 없이 끝내고 그 사람 기억만 오래 갖는 쪽',
      look: '차분하고 세련된 사람. 속을 모르겠다는 말을 듣는 쪽' },
    { core: '깊고 넓게 흐르는 쪽. 겉은 담담하고 속은 깊은 쪽',
      love: '좋아하면 오래 곁에 있고, 말은 잘 안 하는 쪽',
      part: '이별 뒤에도 그 사람을 지우지 못하고 흘려보내는 쪽',
      look: '차분하고 깊은 사람. 잡으려 하면 빠져나가는 쪽' },
    { core: '조용히 견디고 끝에 남는 쪽. 속이 여려서 더 조용한 쪽',
      love: '마음이 있어도 표현을 아끼고, 서운함만 쌓이는 쪽',
      part: '이별 뒤에 혼자 오래 앓고 아무에게도 말하지 않는 쪽',
      look: '온순하고 조용한 사람. 알고 보면 고집이 센 쪽' },

    { core: '큰 나무가 뿌리내린 자리. 자존심과 추진력이 같이 큰 쪽',
      love: '좋아하면 먼저 지키고 이끄는 쪽',
      part: '이별을 자존심으로 버티다 더 오래 아픈 쪽',
      look: '당당하고 듬직한 사람. 세게 나가면 부딪히는 쪽' },
    { core: '덩굴처럼 유연하게 자라는 쪽. 부드러움이 무기인 쪽',
      love: '잘 맞춰 주다가, 그 사람이 없으면 방향을 잃는 쪽',
      part: '이별 뒤에도 그 사람 쪽으로 계속 자라 있는 쪽',
      look: '부드럽고 정다운 사람. 다만 기대는 게 습관' },
    { core: '밝게 비추면서 넓게 품는 쪽. 대신 속은 잘 안 보이는 쪽',
      love: '좋아하면 크게 표현하고, 동시에 그 사람을 다 챙기려는 쪽',
      part: '이별 뒤에도 웃고 다니고, 밤에 혼자 오래 앓는 쪽',
      look: '따뜻하고 밝은 사람. 옆에 있으면 편한 쪽' },
    { core: '불꽃이 가장 예민하게 타는 자리. 감정이 세밀하고 빠른 쪽',
      love: '좋아하면 온 마음을 다 주고, 그만큼 확인을 원하는 쪽',
      part: '이별을 오래 앓고 그 사람 기준으로 다음을 재는 쪽',
      look: '매력 있고 예민한 사람. 감정의 온도가 확실한 쪽' },
    { core: '뜨거운 산. 의리와 자존심이 함께 센 쪽',
      love: '한번 마음을 주면 끝까지 가는 쪽',
      part: '이별 뒤에도 그 사람 편을 드는 쪽. 그래서 더 오래 남는 쪽',
      look: '뜨겁고 듬직한 사람. 화나면 무서운 쪽' },
    { core: '묵묵히 쌓는 쪽. 재물 감각이 있고 인내가 긴 쪽',
      love: '좋아해도 말보다 챙김으로 표현하는 쪽',
      part: '이별 뒤에도 그 사람 몫을 남겨 두고 오래 기다리는 쪽',
      look: '포근하고 믿음직한 사람. 다만 속을 모르겠다는 말을 듣는 쪽' },
    { core: '강철이 두 번 겹친 자리. 결단과 추진이 가장 강한 쪽',
      love: '좋아하면 밀어붙이고, 안 되면 바로 끊는 쪽',
      part: '이별을 빠르게 정리하되 그 사람 이야기가 나오면 조용해지는 쪽',
      look: '강하고 시원한 사람. 함부로 못 붙는 쪽' },
    { core: '보석이 두 번 겹친 자리. 완벽을 따지고 결이 고운 쪽',
      love: '마음이 높아서 쉽게 안 열리고, 열면 깊은 쪽',
      part: '이별을 분석하고 원인을 알아야 마음이 놓이는 쪽',
      look: '세련되고 매서운 사람. 기준이 높은 쪽' },
    { core: '큰물이 흙을 만난 자리. 포부가 있고 쉽게 안 꺾이는 쪽',
      love: '좋아하면 넓게 품고, 대신 말이 늦는 쪽',
      part: '이별 뒤에도 그 사람 자리를 지키고 있는 쪽',
      look: '차분하고 큰 사람. 속이 깊어 보이는 쪽' },
    { core: '깊은 물. 감정이 깊고 생각이 많아 밤이 긴 쪽',
      love: '한 사람에게 깊이 빠지고, 그 사람의 말을 오래 해석하는 쪽',
      part: '이별 뒤에 그 사람이 한 말을 몇 년이고 다시 해석하는 쪽',
      look: '조용하고 신비로운 사람. 잡으면 흐르고 놓으면 아쉬운 쪽' }
  ];

  function sexIdx(s, b) {
    for (var i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
    return 0;
  }
  function ilju(sj) {
    var i = sexIdx(sj.dayStem, sj.dayBranch), d = ILJU[i];
    return {
      idx: i, key: STEM[sj.dayStem] + BRANCH[sj.dayBranch],
      ko: STEM_KO[sj.dayStem] + BRANCH_KO[sj.dayBranch],
      core: d.core, love: d.love, part: d.part, look: d.look
    };
  }

  /* ---------------------------------------------------------
     [2] 오행 세력 · 십성 분포 · 신강신약 · 용신 · 격국
     --------------------------------------------------------- */
  function ohaengWeighted(sj) {
    var o = { mok: 0, hwa: 0, to: 0, geum: 0, su: 0 };
    sj.pillars.forEach(function (p, i) {
      if (p.s !== null) o[E.elOfStem(p.s)] += W_S[i];
      if (p.b !== null) {
        var hid = JIJANG[p.b], w = JJ_W[hid.length];
        for (var k = 0; k < hid.length; k++) o[E.elOfStem(hid[k])] += w[k] * W_B[i];
      }
    });
    return o;
  }

  function sipseongCountsHidden(sj) {
    var c = {};
    sj.pillars.forEach(function (p) {
      if (p.s !== null) { var k = E.sipseong(sj.dayStem, p.s); c[k] = (c[k] || 0) + 1; }
      if (p.b !== null) {
        JIJANG[p.b].forEach(function (hs) {
          var k2 = E.sipseong(sj.dayStem, hs);
          c[k2] = (c[k2] || 0) + 1;
        });
      }
    });
    return c;
  }

  function sipseongGroups(sj) {
    var c = E.sipseongCounts(sj);   // 천간 + 지지 본기
    var ch = sipseongCountsHidden(sj); // 지장간(중기·여기 포함)
    return {
      raw: c,
      rawHidden: ch,
      bi: (c['비견'] || 0) + (c['겁재'] || 0),
      sik: (c['식신'] || 0) + (c['상관'] || 0),
      jae: (c['편재'] || 0) + (c['정재'] || 0),
      gwan: (c['편관'] || 0) + (c['정관'] || 0),
      inp: (c['편인'] || 0) + (c['정인'] || 0),
      hiddenJae: (ch['편재'] || 0) + (ch['정재'] || 0),
      hiddenGwan: (ch['편관'] || 0) + (ch['정관'] || 0),
      gak: (c['비견'] || 0) + (c['겁재'] || 0) + (c['식신'] || 0) + (c['상관'] || 0) + (c['편재'] || 0) + (c['정재'] || 0) + (c['편관'] || 0) + (c['정관'] || 0) + (c['편인'] || 0) + (c['정인'] || 0)
    };
  }

  function spScores(sj) { // 오행 이름별 세력(가중)으로 십성 그룹 세력 환산
    var o = ohaengWeighted(sj), me = E.elOfStem(sj.dayStem);
    var g = { in: genOf(me), me: me, out: GEN[me], jae: OVER[me], gwan: overMe(me) };
    return {
      me: o[me], in: o[g.in], out: o[g.out], jae: o[g.jae], gwan: o[g.gwan],
      els: g, total: o.mok + o.hwa + o.to + o.geum + o.su
    };
  }

  function singang(sj) {
    var s = spScores(sj), support = s.me + s.in, drain = s.out + s.jae + s.gwan;
    var ratio = support / (support + drain) * 100;
    var monthEl = E.elOfBranch(sj.pillars[1].b);
    var deungRyeong = (monthEl === s.els.me || monthEl === s.els.in);
    var deungJi = (E.elOfBranch(sj.dayBranch) === s.els.me);
    var score = ratio + (deungRyeong ? 8 : -5) + (deungJi ? 4 : 0);
    score = Math.max(14, Math.min(88, Math.round(score)));
    var level = score >= 57 ? '신강' : (score <= 43 ? '신약' : '중화');
    return {
      score: score, level: level, ratio: Math.round(ratio),
      deungRyeong: deungRyeong, deungJi: deungJi,
      monthEl: monthEl, support: support, drain: drain
    };
  }

  function yongsin(sj) {
    var s = spScores(sj), sg = singang(sj), me = s.els.me;
    var yong, hui, gi, why;
    if (sg.level === '신강') {
      if (s.gwan >= s.total * 0.06) { yong = s.els.gwan; why = '넘치는 기운을 관성이 잡아 주기 때문'; }
      else { yong = s.els.out; why = '넘치는 기운을 식상으로 흘려보내기 때문'; }
      hui = s.els.jae; gi = s.els.in === yong ? s.els.me : s.els.in;
    } else if (sg.level === '신약') {
      if (s.in > 0) { yong = s.els.in; why = '부족한 나를 인성이 채워 주기 때문'; }
      else { yong = s.els.me; why = '같은 기운으로 버텨야 하기 때문'; }
      hui = s.els.me; gi = s.els.gwan;
    } else {
      // 중화 — 가장 약한 오행을 채우는 쪽
      var o = ohaengWeighted(sj), minEl = ORDER[0];
      ORDER.forEach(function (el) { if (o[el] < o[minEl]) minEl = el; });
      yong = minEl; hui = genOf(minEl);
      var maxEl = ORDER[0]; ORDER.forEach(function (el) { if (o[el] > o[maxEl]) maxEl = el; });
      gi = maxEl; why = '비어 있는 오행을 채워야 하기 때문';
    }
    // 조후 보정 — 겨울생은 화, 여름생은 수
    var mb = sj.pillars[1].b, joHu = null;
    if (mb === 11 || mb === 0 || mb === 1) joHu = 'hwa';
    if (mb === 5 || mb === 6 || mb === 7) joHu = 'su';
    return {
      el: yong, hui: hui, gi: gi, why: why, joHu: joHu,
      yongKo: EL_KO[yong], huiKo: EL_KO[hui], giKo: EL_KO[gi],
      joHuKo: joHu ? EL_KO[joHu] : null,
      joHuAligned: !!(joHu && joHu === yong)
    };
  }

  function gyeok(sj) {
    var mb = sj.pillars[1].b, hid = JIJANG[mb];
    var stems = [sj.pillars[0].s, sj.pillars[1].s, sj.pillars[3].s].filter(function (x) { return x !== null; });
    var tul = null;
    for (var i = 0; i < hid.length; i++) if (stems.indexOf(hid[i]) >= 0) { tul = hid[i]; break; }
    var base = (tul !== null) ? tul : hid[0];
    var ss = E.sipseong(sj.dayStem, base);
    var label = ({
      '비견': '건록격', '겁재': '양인격', '식신': '식신격', '상관': '상관격',
      '편재': '편재격', '정재': '정재격', '편관': '편관격', '정관': '정관격',
      '편인': '편인격', '정인': '정인격'
    })[ss] || (ss + '격');
    return { sipseong: ss, base: base, tul: tul !== null, label: label, monthBranch: mb };
  }

  function structures(sj) {
    var g = sipseongGroups(sj), sg = singang(sj), out = [];
    var inner = innerRelations(sj);
    if (g.gwan === 0 && g.hiddenGwan === 0) out.push({ key: 'mugwan', label: '무관(無官)', note: '관성이 없다' });
    if (g.jae === 0 && g.hiddenJae === 0) out.push({ key: 'mujae', label: '무재(無財)', note: '재성이 없다' });
    if ((g.raw['편관'] || 0) > 0 && (g.raw['정관'] || 0) > 0) out.push({ key: 'gwansal', label: '관살혼잡', note: '편관과 정관이 같이 있다' });
    if (g.sik >= 3) out.push({ key: 'siksang', label: '식상발달', note: '식상이 ' + g.sik + '개' });
    if (g.inp >= 3) out.push({ key: 'inseong', label: '인성과다', note: '인성이 ' + g.inp + '개' });
    if (g.bi >= 3) out.push({ key: 'bigyeop', label: '비겁과다', note: '비겁이 ' + g.bi + '개' });
    if (g.jae >= 3 && sg.level === '신약') out.push({ key: 'jaeda', label: '재다신약', note: '재성이 많은데 나가 약하다' });
    if (g.gwan >= 2 && g.inp >= 2) out.push({ key: 'gwanin', label: '관인상생', note: '관성이 인성을 살린다' });
    if (g.sik >= 1 && g.jae >= 2 && sg.level !== '신약') out.push({ key: 'sikjae', label: '식신생재', note: '식상이 재성으로 이어진다' });
    if (inner.chung.length >= 2) out.push({ key: 'naechung', label: '원국 내 충', note: '충이 ' + inner.chung.length + '쌍' });
    if (inner.hap.length >= 2 && inner.chung.length === 0) out.push({ key: 'naehap', label: '원국 내 합', note: '합이 ' + inner.hap.length + '쌍' });
    return out;
  }

  /* 지지 본기의 십성 — 일지가 어떤 십성 자리인지 */
  function sipseongBranch(sj, b) {
    if (b === null || typeof b !== 'number') return '';
    return E.sipseong(sj.dayStem, JIJANG[b][0]);
  }

  /* ---------------------------------------------------------
     [2-1] 12운성(十二運星) — 일간을 기준으로 각 지지가 어느 자리에 앉는가
     장생 · 목욕 · 관대 · 임관 · 제왕 · 쇠 · 병 · 사 · 묘 · 절 · 태 · 양
     --------------------------------------------------------- */
  var UNSEONG = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var UNSEONG_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯
  function unseong(stem, branch) {
    var start = UNSEONG_START[stem];
    var pos = (stem % 2 === 0) ? ((branch - start) + 12) % 12 : ((start - branch) + 12) % 12;
    return { idx: pos, name: UNSEONG[pos] };
  }
  function unseongOf(sj) {
    var out = [];
    sj.pillars.forEach(function (p, i) {
      if (p.s === null || p.b === null) return;
      var u = unseong(sj.dayStem, p.b);
      out.push({ at: POS_B[i], branch: BRANCH[p.b], name: u.name, idx: u.idx });
    });
    return out;
  }

  /* 공망(空亡) — 일주가 속한 순(旬)에서 빠진 두 지지 */
  function gongmang(sj) {
    var idx = sexIdx(sj.dayStem, sj.dayBranch);
    var startBranch = (idx - (idx % 10)) % 12;
    return [BRANCH[(startBranch + 10) % 12], BRANCH[(startBranch + 11) % 12]];
  }

  /* 귀문관살 · 괴강 · 백호 · 천라지망 — 원국에 실제로 있는 것만 */
  var GWIMUN = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
  var GOEGANG = [16, 46, 28, 34];             // 庚辰 庚戌 壬辰 戊戌
  var BAEKHO = [40, 31, 22, 13, 4, 55, 46, 37, 28, 19]; // 甲辰 乙未 丙戌 丁丑 戊辰 己未 庚戌 辛丑 壬辰 癸未

  function sinsalAll(sj) {
    var base = E.sinsal(sj);
    var sal = (base.sal || []).slice();
    var guin = (base.guin || []).slice();
    var branches = [];
    sj.pillars.forEach(function (p, i) { if (p.b !== null) branches.push({ b: p.b, at: POS_B[i] }); });
    var set = branches.map(function (x) { return x.b; });

    /* 공망 */
    var gm = gongmang(sj);
    var gmAt = branches.filter(function (x) { return BRANCH[x.b] === gm[0] || BRANCH[x.b] === gm[1]; });
    if (gmAt.length) sal.push({ name: '공망', at: gmAt.map(function (h) { return h.at; }), note: '채워지지 않는 빈 자리', pair: gm.join('·') });

    /* 귀문관살 — 두 지지가 짝을 이룰 때 */
    var gwimunAt = [];
    GWIMUN.forEach(function (g) {
      var A = branches.filter(function (x) { return x.b === g[0]; });
      var B = branches.filter(function (x) { return x.b === g[1]; });
      if (A.length && B.length) gwimunAt.push(A[0].at + '·' + B[0].at + ' ' + BRANCH[g[0]] + BRANCH[g[1]]);
    });
    if (gwimunAt.length) sal.push({ name: '귀문관살', at: gwimunAt, note: '한 사람에게 마음이 갇히는 자리' });

    /* 천라지망 — 술해와 진사가 함께 */
    if (set.indexOf(10) >= 0 && set.indexOf(11) >= 0) sal.push({ name: '천라지망', at: ['戌·亥'], note: '나가려 해도 그물에 걸리는 자리' });
    else if (set.indexOf(4) >= 0 && set.indexOf(5) >= 0) sal.push({ name: '천라지망', at: ['辰·巳'], note: '나가려 해도 그물에 걸리는 자리' });

    /* 괴강·백호 — 일주 기준 */
    var ji = sexIdx(sj.dayStem, sj.dayBranch);
    if (GOEGANG.indexOf(ji) >= 0) sal.push({ name: '괴강살', at: ['일주'], note: '부러지면 다시 붙지 않는 강한 자리' });
    if (BAEKHO.indexOf(ji) >= 0) sal.push({ name: '백호살', at: ['일주'], note: '기세가 급해 한 번에 지나치는 자리' });

    /* 문곡귀인 — 글과 말로 이름이 나는 자리 (일간 기준 지지) */
    var MUNGGOK = [11, 0, 2, 3, 2, 3, 5, 6, 8, 9];
    var mg = branches.filter(function (x) { return x.b === MUNGGOK[sj.dayStem]; });
    if (mg.length) guin.push({ name: '문곡귀인', at: mg.map(function (h) { return h.at; }), note: '말과 글로 풀리는 자리' });

    return { sal: sal, guin: guin, salCount: sal.length, guinCount: guin.length, gongmang: gm };
  }

  /* ---------------------------------------------------------
     [2-2] 물상(物象) — 일간과 태어난 달이 그리는 그림
     --------------------------------------------------------- */
  var STEM_IMG = [
    { img: '큰 나무', scene: '곧게 자라는 소나무', feel: '한번 방향을 정하면 위로만 자라는' },
    { img: '풀과 덩굴', scene: '돌담을 타고 오르는 덩굴', feel: '붙을 곳을 찾아 유연하게 뻗는' },
    { img: '한낮의 해', scene: '구름을 밀어내는 한낮의 볕', feel: '가림 없이 비추고 그 속도로 사람을 데우는' },
    { img: '촛불', scene: '바람 앞에서도 꺼지지 않는 촛불', feel: '작지만 한곳을 오래 밝히는' },
    { img: '산', scene: '자리에서 움직이지 않는 큰 산', feel: '말없이 버티며 그 자리로 신뢰를 만드는' },
    { img: '논과 밭', scene: '거둔 뒤에도 다시 채워지는 논', feel: '챙기고 가꾸며 사람을 머무르게 하는' },
    { img: '칼과 원석', scene: '쓰임을 기다리는 무쇠', feel: '한 번 마음먹으면 정면으로 베는' },
    { img: '보석', scene: '빛을 모아야 빛나는 보석', feel: '결이 고와서 함부로 다뤄지지 않는' },
    { img: '큰물', scene: '막히면 방향을 바꾸는 큰 강', feel: '넓게 흐르며 가두려 하면 빠져나가는' },
    { img: '비와 이슬', scene: '얼음 밑에서도 흐르는 물', feel: '조용히 스며들어 오래 남는' }
  ];
  var SEASON_OF = { mok: 'spring', hwa: 'summer', to: 'hwanjeol', geum: 'autumn', su: 'winter' };
  var SEASON_LINE = {
    spring: { season: '봄', line: '새로 트는 계절에 앉았습니다', tail: '아직 꺾이지 않은 가지처럼 밖으로 뻗는 힘이 살아 있는 형국입니다' },
    summer: { season: '여름', line: '볕이 가장 센 계절에 앉았습니다', tail: '타오르는 자리라 감정이 빨리 오르고 빨리 마르는 형국입니다' },
    hwanjeol: { season: '환절기', line: '계절이 바뀌는 흙 위에 앉았습니다', tail: '자리를 잡으려는 힘과 갇히려는 힘이 한 몸에 있는 형국입니다' },
    autumn: { season: '가을', line: '서리가 내리기 시작하는 계절에 앉았습니다', tail: '거두고 끊는 결이 먼저 오는 형국입니다' },
    winter: { season: '겨울', line: '땅이 얼어붙은 계절에 앉았습니다', tail: '겉은 조용한데 안에서는 멈추지 않는 형국입니다' }
  };
  function mulsang(sj) {
    var s = STEM_IMG[sj.dayStem];
    var mb = sj.pillars[1].b;
    var se = SEASON_LINE[SEASON_OF[E.elOfBranch(mb)]];
    return {
      img: s.img, scene: s.scene, feel: s.feel,
      season: se.season, seasonLine: se.line, tail: se.tail, monthHan: BRANCH[mb]
    };
  }

  /* 조후 — 태어난 달의 한난조습 */
  function johu(sj, ys) {
    var mb = sj.pillars[1].b;
    var need = null, name = '';
    if (mb === 11 || mb === 0 || mb === 1) { need = 'hwa'; name = '찬 기운(寒氣)'; }
    else if (mb === 5 || mb === 6 || mb === 7) { need = 'su'; name = '건조한 기운(燥氣)'; }
    else if (mb === 4) { need = 'mok'; name = '습한 기운(濕氣)'; }
    else if (mb === 10) { need = 'su'; name = '마른 흙의 기운(燥土)'; }
    return {
      need: need, needKo: need ? EL_KO[need] : null, kind: name,
      aligned: !!(need && ys && need === ys.el),
      monthHan: BRANCH[mb]
    };
  }

  function analyze(sj) {
    var o = ohaengWeighted(sj), total = 0;
    ORDER.forEach(function (k) { total += o[k]; });
    var pct = {}, maxEl = ORDER[0], minEl = ORDER[0];
    ORDER.forEach(function (k) {
      pct[k] = total ? Math.round(o[k] / total * 100) : 0;
      if (o[k] > o[maxEl]) maxEl = k;
      if (o[k] < o[minEl]) minEl = k;
    });
    var g = sipseongGroups(sj);
    var ys = yongsin(sj), gk = gyeok(sj);
    return {
      ilju: ilju(sj),
      ohaeng: { raw: o, pct: pct, total: Math.round(total), max: maxEl, min: minEl, maxKo: EL_KO[maxEl], minKo: EL_KO[minEl] },
      sipseong: g,
      grooves: g.gak,
      singang: singang(sj),
      yongsin: ys,
      gyeok: gk,
      structures: structures(sj),
      inner: innerRelations(sj),
      unseong: unseongOf(sj),
      mulsang: mulsang(sj),
      johu: johu(sj, ys),
      sinsal: sinsalAll(sj),
      gongmang: gongmang(sj)
    };
  }

  /* ---------------------------------------------------------
     [3] 합 · 충 · 원진 · 형 · 해 · 파
     --------------------------------------------------------- */
  var STEM_HAP = [[0, 5, 'to'], [1, 6, 'geum'], [2, 7, 'su'], [3, 8, 'mok'], [4, 9, 'hwa']];
  var STEM_CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9]];
  var YUKHAP = [[0, 1, 'to'], [3, 11, 'mok'], [1, 10, 'hwa'], [4, 9, 'geum'], [5, 8, 'su'], [6, 7, 'to']];
  var SAMHAP = [[8, 0, 4, 'su'], [11, 3, 7, 'mok'], [2, 6, 10, 'hwa'], [5, 9, 1, 'geum']];
  var BANGHAP = [[2, 3, 4, 'mok'], [5, 6, 7, 'hwa'], [8, 9, 10, 'geum'], [11, 0, 1, 'su']];
  var CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var WONJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  var HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var HYEONG = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  var JAHAENG = [4, 6, 9, 11];
  var PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];

  function has(pair, a, b) {
    return (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);
  }

  /* 같은 원국 안의 관계 — 천간/지지 4쌍끼리 */
  function innerRelations(sj) {
    var P = sj.pillars, hap = [], chung = [], other = [];
    var st = [], br = [];
    P.forEach(function (p, i) {
      if (p.s !== null) st.push({ v: p.s, at: POS_S[i] });
      if (p.b !== null) br.push({ v: p.b, at: POS_B[i] });
    });
    for (var i = 0; i < st.length; i++) for (var j = i + 1; j < st.length; j++) {
      STEM_HAP.forEach(function (h) { if (has(h, st[i].v, st[j].v)) hap.push({ kind: '천간합', a: STEM[st[i].v], b: STEM[st[j].v], at: st[i].at + '·' + st[j].at, el: h[2] }); });
      STEM_CHUNG.forEach(function (c) { if (has(c, st[i].v, st[j].v)) chung.push({ kind: '천간충', a: STEM[st[i].v], b: STEM[st[j].v], at: st[i].at + '·' + st[j].at }); });
    }
    for (var m = 0; m < br.length; m++) for (var n = m + 1; n < br.length; n++) {
      var A = br[m], B = br[n];
      YUKHAP.forEach(function (h) { if (has(h, A.v, B.v)) hap.push({ kind: '육합', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at, el: h[2] }); });
      CHUNG.forEach(function (c) { if (has(c, A.v, B.v)) chung.push({ kind: '육충', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at }); });
      WONJIN.forEach(function (c) { if (has(c, A.v, B.v)) other.push({ kind: '원진', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at }); });
      HYEONG.forEach(function (c) { if (has(c, A.v, B.v)) other.push({ kind: '형', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at }); });
      PA.forEach(function (c) { if (has(c, A.v, B.v)) other.push({ kind: '파', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at }); });
      HAE.forEach(function (c) { if (has(c, A.v, B.v)) other.push({ kind: '해', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at }); });
      if (A.v === B.v && JAHAENG.indexOf(A.v) >= 0) other.push({ kind: '자형', a: BRANCH[A.v], b: BRANCH[B.v], at: A.at + '·' + B.at });
    }
    // 삼합·방합 — 세 글자가 다 모였는지
    var bset = br.map(function (x) { return x.v; });
    SAMHAP.forEach(function (s) {
      if (bset.indexOf(s[0]) >= 0 && bset.indexOf(s[1]) >= 0 && bset.indexOf(s[2]) >= 0)
        hap.push({ kind: '삼합', a: BRANCH[s[0]] + BRANCH[s[1]] + BRANCH[s[2]], at: '원국', el: s[3] });
    });
    BANGHAP.forEach(function (s) {
      if (bset.indexOf(s[0]) >= 0 && bset.indexOf(s[1]) >= 0 && bset.indexOf(s[2]) >= 0)
        hap.push({ kind: '방합', a: BRANCH[s[0]] + BRANCH[s[1]] + BRANCH[s[2]], at: '원국', el: s[3] });
    });
    return { hap: hap, chung: chung, other: other, all: hap.concat(chung, other) };
  }

  /* 두 사람 사이 — 모든 기둥을 서로 대 본다 */
  function compat(a, b) {
    var hap = [], chung = [], other = [];
    var aS = [], aB = [], bS = [], bB = [];
    a.pillars.forEach(function (p, i) {
      if (p.s !== null) aS.push({ v: p.s, at: POS_S[i] });
      if (p.b !== null) aB.push({ v: p.b, at: POS_B[i] });
    });
    b.pillars.forEach(function (p, i) {
      if (p.s !== null) bS.push({ v: p.s, at: POS_S[i] });
      if (p.b !== null) bB.push({ v: p.b, at: POS_B[i] });
    });
    aS.forEach(function (x) {
      bS.forEach(function (y) {
        STEM_HAP.forEach(function (h) {
          if (has(h, x.v, y.v)) hap.push({ kind: '천간합', a: STEM[x.v], b: STEM[y.v], at: x.at + '·' + y.at, el: h[2], w: 6 });
        });
        STEM_CHUNG.forEach(function (c) {
          if (has(c, x.v, y.v)) chung.push({ kind: '천간충', a: STEM[x.v], b: STEM[y.v], at: x.at + '·' + y.at, w: 7 });
        });
      });
    });
    aB.forEach(function (x) {
      bB.forEach(function (y) {
        YUKHAP.forEach(function (h) { if (has(h, x.v, y.v)) hap.push({ kind: '육합', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, el: h[2], w: 7 }); });
        CHUNG.forEach(function (c) { if (has(c, x.v, y.v)) chung.push({ kind: '육충', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 8 }); });
        WONJIN.forEach(function (c) { if (has(c, x.v, y.v)) other.push({ kind: '원진', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 6 }); });
        HAE.forEach(function (c) {
          if (has(c, x.v, y.v) && !has([0, 7], x.v, y.v) && !has([1, 6], x.v, y.v))
            other.push({ kind: '해', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 4 });
        });
        HYEONG.forEach(function (c) { if (has(c, x.v, y.v)) other.push({ kind: '형', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 5 }); });
        PA.forEach(function (c) { if (has(c, x.v, y.v)) other.push({ kind: '파', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 3 }); });
        if (x.v === y.v && JAHAENG.indexOf(x.v) >= 0) other.push({ kind: '자형', a: BRANCH[x.v], b: BRANCH[y.v], at: x.at + '·' + y.at, w: 4 });
      });
    });
    // 두 사람 지지 8개 전체에서 삼합·방합 성립 여부
    var both = aB.concat(bB).map(function (x) { return { v: x.v, side: aB.indexOf(x) >= 0 ? 'a' : 'b' }; });
    var set = both.map(function (x) { return x.v; });
    SAMHAP.forEach(function (s) {
      if (set.indexOf(s[0]) >= 0 && set.indexOf(s[1]) >= 0 && set.indexOf(s[2]) >= 0)
        hap.push({ kind: '삼합', a: BRANCH[s[0]] + BRANCH[s[1]] + BRANCH[s[2]], at: '두 원국', el: s[3], w: 10 });
    });
    BANGHAP.forEach(function (s) {
      if (set.indexOf(s[0]) >= 0 && set.indexOf(s[1]) >= 0 && set.indexOf(s[2]) >= 0)
        hap.push({ kind: '방합', a: BRANCH[s[0]] + BRANCH[s[1]] + BRANCH[s[2]], at: '두 원국', el: s[3], w: 8 });
    });

    var pw = 0, cw = 0;
    hap.forEach(function (x) { pw += x.w || 4; });
    chung.forEach(function (x) { cw += x.w || 5; });
    other.forEach(function (x) { cw += x.w || 4; });
    var rel = E.relation(E.elOfStem(a.dayStem), E.elOfStem(b.dayStem));
    var relAdj = { same: 0, igive: 2, iget: 4, ipress: -3, press: -5 }[rel];
    var score = Math.round(38 + 58 * ((pw + 4) / (pw + cw + 10)) + relAdj);
    score = Math.max(28, Math.min(94, score));

    return {
      hap: hap, chung: chung, other: other,
      pull: hap.length, clash: chung.length + other.length,
      pullW: pw, clashW: cw, score: score, elRel: rel,
      dayHap: hap.filter(function (x) { return x.at === '일지·일지' || x.at === '일간·일간'; }),
      dayChung: chung.filter(function (x) { return x.at === '일지·일지'; })
    };
  }

  /* ---------------------------------------------------------
     [4] 세운 · 월운
     --------------------------------------------------------- */
  function yearPillar(y) {
    var idx = ((y - 4) % 60 + 60) % 60;
    return { s: idx % 10, b: idx % 12, idx: idx, han: STEM[idx % 10] + BRANCH[idx % 12] };
  }
  /* 양력 월 → 절기월 간지. 1월(축월)은 전년 절기년에 속한다. */
  function monthPillar(y, m) {
    var jy = (m === 1) ? y - 1 : y;
    var yS = yearPillar(jy).s;
    var base = (2 + 2 * (yS % 5)) % 10;          // 오호둔 — 인월 천간
    var b = m % 12;                               // 2월=인(2) … 12월=자(0), 1월=축(1)
    var k = ((b - 2) + 12) % 12;
    var s = (base + k) % 10;
    return { s: s, b: b, han: STEM[s] + BRANCH[b], y: y, m: m };
  }

  /* 한 간지가 원국에 어떻게 걸리는가 */
  function hitChart(sj, s, b) {
    var r = { hap: [], chung: [], other: [], score: 0 };
    var me = E.elOfStem(sj.dayStem);
    var st = [], br = [];
    sj.pillars.forEach(function (p, i) {
      if (p.s !== null) st.push({ v: p.s, at: POS_S[i] });
      if (p.b !== null) br.push({ v: p.b, at: POS_B[i] });
    });
    st.forEach(function (x) {
      STEM_HAP.forEach(function (h) { if (has(h, x.v, s)) { r.hap.push({ kind: '천간합', a: STEM[x.v], b: STEM[s], at: x.at }); r.score += 5; } });
      STEM_CHUNG.forEach(function (c) { if (has(c, x.v, s)) { r.chung.push({ kind: '천간충', a: STEM[x.v], b: STEM[s], at: x.at }); r.score -= 5; } });
    });
    br.forEach(function (x) {
      YUKHAP.forEach(function (h) { if (has(h, x.v, b)) { r.hap.push({ kind: '육합', a: BRANCH[x.v], b: BRANCH[b], at: x.at }); r.score += 6; } });
      CHUNG.forEach(function (c) { if (has(c, x.v, b)) { r.chung.push({ kind: '육충', a: BRANCH[x.v], b: BRANCH[b], at: x.at }); r.score -= 7; } });
      WONJIN.forEach(function (c) { if (has(c, x.v, b)) { r.other.push({ kind: '원진', a: BRANCH[x.v], b: BRANCH[b], at: x.at }); r.score -= 5; } });
      HYEONG.forEach(function (c) { if (has(c, x.v, b)) { r.other.push({ kind: '형', a: BRANCH[x.v], b: BRANCH[b], at: x.at }); r.score -= 4; } });
      PA.forEach(function (c) { if (has(c, x.v, b)) { r.other.push({ kind: '파', a: BRANCH[x.v], b: BRANCH[b], at: x.at }); r.score -= 2; } });
    });
    var bset = br.map(function (x) { return x.v; });
    SAMHAP.forEach(function (g) {
      var have = [g[0], g[1], g[2]].filter(function (v) { return bset.indexOf(v) >= 0 || v === b; });
      if (have.length === 3) { r.hap.push({ kind: '삼합', a: BRANCH[g[0]] + BRANCH[g[1]] + BRANCH[g[2]], at: '원국과 세운' }); r.score += 8; }
    });
    r.sipseong = E.sipseong(sj.dayStem, s);
    r.rel = E.relation(me, E.elOfStem(s));
    return r;
  }

  /* v50 — 종목별 월 점수 보정.
     같은 달의 합·충 점수(monthScore 기본값)는 하나지만, 재물·연애·인간관계·궁합·신년은
     그 달의 십성이 다르게 작용한다. 고정 규칙(같은 입력 = 항상 같은 값), 보정 폭 ±10 안팎. */
  function spGroupOf(ss) {
    if (ss === '비견' || ss === '겁재') return 'bi';
    if (ss === '식신' || ss === '상관') return 'sik';
    if (ss === '편재' || ss === '정재') return 'jae';
    if (ss === '편관' || ss === '정관') return 'gwan';
    return 'inp';
  }
  /* 도화·홍염 월지 판정용 (engine.js sinsal과 같은 표) */
  var SAMHAP_OF = { 2: 'H', 6: 'H', 10: 'H', 8: 'S', 0: 'S', 4: 'S', 5: 'M', 9: 'M', 1: 'M', 11: 'W', 3: 'W', 7: 'W' };
  var DOHWA_OF = { H: 3, S: 9, M: 6, W: 0 };
  var HONGYEOM = [6, 8, 2, 7, 4, 4, 10, 9, 0, 8];
  function isDohwaMonth(sj, b) {
    for (var pi = 0; pi <= 2; pi += 2) {
      var base = sj.pillars[pi].b;
      if (base === null || base === undefined) continue;
      var t = DOHWA_OF[SAMHAP_OF[base]];
      if (typeof t === 'number' && t === b) return true;
    }
    return false;
  }
  function menuAdj(sj, mpp, h, ss, isPerson, gender, menu, otherSj) {
    if (!menu) return 0;
    var g = spGroupOf(ss), adj = 0;
    if (menu === 'wealth') {
      /* 재물 — 재성·식상 가점, 비겁 감점 */
      adj = g === 'jae' ? 4 : g === 'sik' ? 2 : g === 'bi' ? -3 : -1;
    } else if (menu === 'love') {
      /* 연애 — 관성(여)·재성(남) 가점, 도화·홍염 월지 가점, 식상 가점, 비겁·인성 감점 */
      adj = (isPerson ? 4 : (g === 'gwan' || g === 'jae') ? -1 : 0)
        + (g === 'sik' ? 2 : 0) + (g === 'bi' ? -2 : 0) + (g === 'inp' ? -2 : 0);
      if (mpp && typeof mpp.b === 'number') {
        if (isDohwaMonth(sj, mpp.b)) adj += 3;
        if (HONGYEOM[sj.dayStem] === mpp.b) adj += 2;
      }
    } else if (menu === 'relation') {
      /* 인간관계 — 비겁·인성 가점, 관성 감점 */
      adj = g === 'bi' ? 4 : g === 'inp' ? 3 : g === 'sik' ? 1 : g === 'gwan' ? -3 : -1;
    } else if (menu === 'match') {
      /* 궁합 — 두 사람 보정: 인연 십성 가점 + 상대에게 필요한 오행이 드는 달 가점 */
      adj = (isPerson ? 4 : 0) + (g === 'sik' ? 2 : 0) + (g === 'bi' ? -2 : 0) + (g === 'inp' ? -1 : 0);
      if (otherSj && otherSj.dayStem !== null && otherSj.dayStem !== undefined) {
        var oy = yongsin(otherSj).el;
        if (E.elOfStem(mpp.s) === oy) adj += 2;
      }
    } else if (menu === 'newyear') {
      /* 신년 — 세운(그 해 간지)의 십성과 월지의 합·충(충은 감점, 합·같은 자리는 가점) */
      var yp = yearPillar(mpp.y || 2027);
      var yh = hitChart(sj, yp.s, yp.b);
      var yg = spGroupOf(yh.sipseong);
      if (g === yg) adj += 3;
      if (yg === 'jae') adj += (g === 'sik' || g === 'jae') ? 2 : (g === 'bi' ? -2 : 0);
      else if (yg === 'gwan') adj += (g === 'inp' || g === 'gwan') ? 2 : (g === 'sik' ? -2 : 0);
      else if (yg === 'inp') adj += (g === 'inp' || g === 'bi') ? 2 : (g === 'jae' ? -2 : 0);
      else if (yg === 'sik') adj += (g === 'sik' || g === 'jae') ? 2 : (g === 'inp' ? -1 : 0);
      else adj += (g === 'bi' || g === 'inp') ? 2 : (g === 'gwan' ? -2 : 0);
      if (mpp.b === yp.b) adj += 2;
      else if (YUKHAP.some(function (x) { return has(x, yp.b, mpp.b); })) adj += 2;
      else if (CHUNG.some(function (x) { return has(x, yp.b, mpp.b); })) adj -= 3;
    }
    return Math.max(-10, Math.min(10, adj));
  }

  /* 그 달의 점수. 성별에 따라 관성(여)·재성(남)을 인연으로 보고, menu가 있으면 v50 종목 보정을 더한다. */
  function monthScore(sj, mpp, gender, menu, otherSj) {
    var h = hitChart(sj, mpp.s, mpp.b);
    var sc = 50 + h.score;
    var ss = h.sipseong;
    var isPerson = (gender === 'm')
      ? (ss === '편재' || ss === '정재')
      : (ss === '편관' || ss === '정관');
    if (isPerson) sc += 7;
    if (ss === '식신' || ss === '상관') sc += 2;     // 표현·연락이 나가는 달
    if (ss === '편인' || ss === '정인') sc -= 2;     // 생각만 많아지는 달
    var ds = sj.pillars[2];
    if (ds.b !== null) {
      var SAL = E.sinsal(sj);
      // 도화·홍염이 걸린 달은 사람이 붙는다
      if ((SAL.sal || []).some(function (x) { return x.name === '도화살' || x.name === '홍염살'; })) sc += 1;
    }
    var adj = menuAdj(sj, mpp, h, ss, isPerson, gender, menu || null, otherSj || null);
    sc += adj;
    return { score: Math.max(12, Math.min(96, sc)), hit: h, sipseong: ss, isPerson: isPerson, adj: adj };
  }

  /* 지금부터 n개월 — 시기 창을 실제 간지로 뽑는다. menu를 넘기면 종목별 보정 점수 */
  function windows(sj, gender, partnerSj, n, from, menu) {
    /* 이번 달은 이미 지나가고 있으니 다음 달부터 본다 */
    var t = from || new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
    var list = [], i;
    for (i = 0; i < (n || 12); i++) {
      var d = new Date(t.getFullYear(), t.getMonth() + i, 1);
      var y = d.getFullYear(), m = d.getMonth() + 1;
      var mp = monthPillar(y, m);
      var r = monthScore(sj, mp, gender, menu || null, partnerSj || null);
      var rp = null;
      if (partnerSj) {
        var pm = monthPillar(y, m);
        rp = monthScore(partnerSj, pm, gender === 'm' ? 'f' : 'm', menu || null, sj);
      }
      var sc = partnerSj ? Math.round(r.score * 0.6 + rp.score * 0.4) : r.score;
      list.push({
        y: y, m: m, stem: mp.s, branch: mp.b, han: mp.han,
        score: sc, self: r.score, other: rp ? rp.score : null,
        sipseong: r.sipseong, hit: r.hit, person: r.isPerson,
        date: new Date(y, m - 1, 12)
      });
    }
    var sorted = list.slice().sort(function (a, b) { return b.score - a.score; });
    var best = sorted[0], second = null, third = null;
    sorted.forEach(function (x) {
      if (!second && x !== best) second = x;
    });
    sorted.forEach(function (x) {
      if (!third && x !== best && x !== second) third = x;
    });
    var worst = sorted[sorted.length - 1];
    /* 가까운 위험 — 앞 5개월 중 가장 낮은 달 */
    var near = list.slice(0, Math.min(5, list.length)).slice().sort(function (a, b) { return a.score - b.score; })[0];
    function at(x, day) { return new Date(x.y, x.m - 1, day || 12); }
    return {
      list: list, best: best, second: second, third: third, worst: worst, near: near,
      g1: at(best, 14), g2: at(second, 9), g3: at(third, 21),
      bad: at(near, 19),
      g1p: best, g2p: second, g3p: third, badP: near, worstP: worst,
      months: function (y) { return list.filter(function (x) { return x.y === y; }); }
    };
  }

  /* 세운 한 해 요약. menu를 넘기면 종목별 보정 점수 */
  function seun(sj, year, gender, menu) {
    var yp = yearPillar(year);
    var h = hitChart(sj, yp.s, yp.b);
    var ms = [];
    for (var m = 1; m <= 12; m++) {
      var mp = monthPillar(year, m);
      var r = monthScore(sj, mp, gender, menu || null, null);
      ms.push({
        m: m, stem: mp.s, branch: mp.b, han: mp.han, y: year,
        score: r.score, sipseong: r.sipseong, hit: r.hit, person: r.isPerson
      });
    }
    var good = ms.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    var bad = ms.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 2);
    return { year: year, pillar: yp, hit: h, score: 50 + h.score, months: ms, good: good, bad: bad };
  }

  global.HYPro = {
    ILJU: ILJU, ilju: ilju, sexIdx: sexIdx,
    analyze: analyze, singang: singang, yongsin: yongsin, gyeok: gyeok,
    unseong: unseong, unseongOf: unseongOf, sinsalAll: sinsalAll, mulsang: mulsang, johu: johu,
    sipseongBranch: sipseongBranch,
    gongmang: gongmang, UNSEONG: UNSEONG,
    structures: structures, sipseongGroups: sipseongGroups, ohaengWeighted: ohaengWeighted,
    innerRelations: innerRelations, compat: compat, hitChart: hitChart,
    yearPillar: yearPillar, monthPillar: monthPillar, monthScore: monthScore,
    windows: windows, seun: seun, menuAdj: menuAdj, spGroupOf: spGroupOf,
    EL_KO: EL_KO, EL_HAN: EL_HAN, ORDER: ORDER
  };
})(window);
