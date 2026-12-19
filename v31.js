/* ============================================================
   사주서당(四柱書堂) — v31 콘텐츠 엔진
   - 60일주 카드 뱅크(5필드 × 60 = 300문장) · 메뉴별 유형 한 줄 제목(60 × 5 = 300)
   - 신호 랭킹(신살·합충 > 월지·격국 > 60일주 …) + 장 슬롯 조립
   - 사용 문장 레지스트리(결과지 전체 동일 문장 중복 차단)
   - 무료 01~04 전면 재작성 + 05~12 목차 전체 공개 + 궁합 4대 하위 점수
   기존 v29/v30 레이어는 건드리지 않고 5종목만 이 레이어로 덮어쓴다.
   ============================================================ */
(function (global) {
  'use strict';
  var E = global.HYEngine, PR = global.HYPro, C = global.HYContent;
  var U = C.util;
  var EL = { mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' };
  var EL_SEASON = { mok: '봄', hwa: '한여름', to: '환절기', geum: '가을', su: '겨울' };
  var ORDER = ['mok', 'hwa', 'to', 'geum', 'su'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ym(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'; }
  function md(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function mOnly(d) { return (d.getMonth() + 1) + '월'; }
  var josa = U.josa, eun = U.eun, i = U.i, eul = U.eul, gwa = U.gwa, sumBox = U.sumBox, gaugeHtml = U.gaugeHtml, monthBars = U.monthBars, energyChart = U.energyChart;
  function nameJosa(w, pair) { return U.josa(w, pair); }
  function tail(w, pair) { return U.josaTail(w, pair); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
  function seedOf(c, salt) { return ((c.seed >>> 0) + (salt || 0) * 2654435761) >>> 0; }
  function pick(arr, s) { return arr[Math.abs(s) % arr.length]; }
  function rotate(arr, s, n) { var out = [], L = arr.length; for (var i = 0; i < n && i < L; i++) out.push(arr[(Math.abs(s) + i) % L]); return out; }

  /* ============================================================
     1. 60일주 카드 뱅크 — 5필드(j·s·w·m·l) × 60 = 300문장
        필드는 모두 행동 문장. 은유는 tag(부제·라벨)에만 둔다.
     ============================================================ */
  var V31_CARDS = [
    /* 00 甲子 */ { tag: '얼음 밑 새싹', j: '한 번 정한 방향은 조용히 끝까지 밀고 가는 사람', s: '한 번 정한 방향은 오래 밀고 간다', w: '속마음을 안 보여 줘서 오해를 산다', m: '고정 수입을 차곡차곡 쌓는 데 강하고 큰 한 방은 못 노린다', l: '먼저 다가가진 않지만 한 번 마음 주면 오래 간다' },
    /* 01 乙丑 */ { tag: '눈밭 덩굴', j: '느리게 시작해서 끝까지 남는 쪽', s: '천천히 시작해도 끝까지 물고 늘어진다', w: '급하게 몰아붙이면 중간에 흐트러진다', m: '작은 돈도 함부로 쓰지 않고 오래 모은다', l: '좋아해도 말보다 챙기는 행동으로 오래 보여 준다' },
    /* 02 丙寅 */ { tag: '아침 해', j: '시작하면 서울 끝까지 달려가는 사람', s: '밝게 먼저 말을 걸고 판을 연다', w: '중간에 식으면 그때가 제일 위험하다', m: '버는 속도는 빠르나 들어온 돈을 그 자리에서 쓴다', l: '좋으면 좋다고 바로 말하고 그 속도로 상대를 재촉한다' },
    /* 03 丁卯 */ { tag: '촛불', j: '분위기와 취향을 세밀하게 읽는 사람', s: '한 사람에게 오래 조용히 마음을 쓴다', w: '분위기가 틀어지면 하루가 통째로 망가진다', m: '기분이 오르면 지르고 식으면 후회한다', l: '좋아하는 사람의 취향을 오래 기억한다' },
    /* 04 戊辰 */ { tag: '큰 산', j: '말보다 자리로 신뢰를 만드는 사람', s: '큰일이 나도 자리를 지켜 내는 힘이 있다', w: '표현이 느려서 답답하다는 말을 듣는다', m: '큰돈은 못 벌어도 새지 않게 막는 힘이 세다', l: '한 번 정하면 오래 가지만 표현이 늦다' },
    /* 05 己巳 */ { tag: '가마솥', j: '계산이 빠르고 그 계산을 좀처럼 밖으로 안 보이는 쪽', s: '사람 마음을 읽고 맞춰 주는 데 능하다', w: '손해를 먼저 따져서 말이 늦어진다', m: '지출을 미리 계산해 두고 새는 곳을 먼저 막는다', l: '마음이 있어도 손해를 먼저 따져 보고 말을 고른다' },
    /* 06 庚午 */ { tag: '단단한 칼', j: '한 번 마음먹으면 정면으로 부딪히는 사람', s: '결정이 빠르고 앞에서 끌고 간다', w: '말이 세서 상처를 줬다는 말을 듣는다', m: '한 번 크게 벌고 한 번 크게 지르는 쪽', l: '좋아하면 직진하고 거절당하면 바로 거리를 둔다' },
    /* 07 辛未 */ { tag: '보석', j: '남들이 못 보는 걸 먼저 보고 재는 사람', s: '기준이 높아 함부로 넘어오지 못하는 편이다', w: '기준이 높아 스스로를 제일 피곤하게 한다', m: '값어치를 따지고 아무거나 안 사서 덜 쓴다', l: '마음이 커질수록 확인하고 싶어 행동으로 확인받는다' },
    /* 08 壬申 */ { tag: '큰 강', j: '머리가 빠르고 크게 보며 세부에서 자주 새 사람', s: '판을 넓게 보고 빠르게 방향을 튼다', w: '세부 계산에서 자주 빠뜨린다', m: '들어오는 길도 넓고 나가는 돈도 넓다', l: '끌리면 대화로 시작하고 지루해지면 조용히 멀어진다' },
    /* 09 癸酉 */ { tag: '가을 이슬', j: '조용히 오래 보고 한 번 닫으면 소식이 끊기는 사람', s: '관찰이 정확해서 거짓을 잘 못 견딘다', w: '말 안 한 것만 세다가 오래 앓는다', m: '들어온 돈을 말없이 모아 두는 쪽', l: '표현보다 관찰이 앞서 곁에 있는 사람이 지친 뒤에야 마음이 드러난다' },
    /* 10 甲戌 */ { tag: '바위에 뿌리내린 소나무', j: '뿌리내리면 잘 안 뽑히는 사람', s: '고집을 신념으로 바꿔 오래 버틴다', w: '고집이 세서 손이 먼저 가는 일을 놓친다', m: '버는 쪽보다 지키는 쪽에서 남는다', l: '한 사람에게 오래 마음을 두고 고백은 아주 늦다' },
    /* 11 乙亥 */ { tag: '물가 버드나무', j: '정이 많고 눈물이 앞서는 사람', s: '사람의 기분을 곧바로 읽어 맞춰 준다', w: '세상 물정에 조금 약하고 정에 흔들린다', m: '정 때문에 나가는 돈이 제일 크다', l: '감기듯 사랑하고 그 사람 기분에 하루가 걸린다' },
    /* 12 丙子 */ { tag: '물 위의 해', j: '밝게 웃으며 사람을 편하게 하는 사람', s: '어디서든 분위기를 밝힌다', w: '집에서는 말수가 확 줄어든다', m: '기분 좋게 쓰고 밤에 혼자 계산한다', l: '좋아도 티를 안 내고 약속을 계속 만든다' },
    /* 13 丁丑 */ { tag: '흙 속 촛불', j: '조용히 오래 버티며 속에 열을 품는 사람', s: '한번 맡으면 끝까지 해낸다', w: '속을 잘 안 꺼내서 답답해 보인다', m: '작게 여러 번 모아 큰돈을 만든다', l: '한 사람을 오래 마음에 두고 고백이 아주 늦다' },
    /* 14 戊寅 */ { tag: '산 위의 호랑이', j: '말보다 행동이 먼저 나가는 사람', s: '큰 결정 앞에서 앞장선다', w: '표현이 서툴러 오해를 산다', m: '큰돈을 쫓기보다 한 우물에서 꺼낸다', l: '표현은 서툰데 행동으로 먼저 움직인다' },
    /* 15 己卯 */ { tag: '봄 들판', j: '부드럽게 보이는데 선을 넘으면 확 닫는 사람', s: '맞춰 주다가도 기준을 지킨다', w: '싫은 말을 삼켜 두고 나중에 거리를 둔다', m: '쓸 곳을 정하면 절약하고 정하지 않으면 새게 둔다', l: '맞춰 주는 척하다가 선을 넘으면 확 닫는다' },
    /* 16 庚辰 */ { tag: '강철', j: '결정이 빠르고 뒤를 안 돌아보는 사람', s: '한 번 정하면 밀어붙여 끝낸다', w: '말이 세서 상처를 줬다는 말을 듣는다', m: '한 번 지르면 크게 지르고 평소엔 안 쓴다', l: '좋아하면 밀어붙이고 흔들리면 더 세게 민다' },
    /* 17 辛巳 */ { tag: '칼날 보석', j: '판단이 날카롭고 말이 정확한 사람', s: '정확한 말로 판을 정리는 편이다', w: '그 정확함이 칼이 되어 상대가 다친다', m: '값어치를 따지고 비싼 것은 오래 고민한다', l: '마음이 있어도 먼저 다치는 게 싫어 계산이 앞선다' },
    /* 18 壬午 */ { tag: '큰물과 불', j: '열정이 크고 변덕도 큰 사람', s: '사람을 웃기고 분위기를 띄운다', w: '열정이 식으면 차이가 확 드러난다', m: '들어올 땐 크게 나갈 땐 흔적도 없이 나간다', l: '빠르게 뜨거워지고 식으면 그 차이가 확 드러난다' },
    /* 19 癸未 */ { tag: '여름 이슬', j: '조용하고 마음이 여린 사람', s: '한 번 상한 마음을 오래 기억하는 편이다', w: '서운함이 쌓이면 말없이 사라진다', m: '남에게 쓰고 나서 자신의 몫은 뒤로 미룬다', l: '말없이 챙기다 서운함이 쌓이면 조용히 사라진다' },
    /* 20 甲申 */ { tag: '바위 틈 소나무', j: '자존심이 크고 부러지는 자리에서도 버티는 사람', s: '압박 속에서도 자리를 지킨다', w: '지고 싶지 않아 먼저 말을 못 한다', m: '버는 재주보다 자존심 때문에 쓰는 돈이 크다', l: '좋아하면 지고 싶지 않아 먼저 말을 못 한다' },
    /* 21 乙酉 */ { tag: '서리 맞은 꽃', j: '섬세하고 보는 눈이 정확한 사람', s: '취향과 기준이 분명하다', w: '기준이 높아 함부로 다가가지 못한다', m: '취향에 맞는 것에만 크게 쓴다', l: '마음이 가면 그 사람의 취향부터 배운다' },
    /* 22 丙戌 */ { tag: '노을 진 산', j: '의리가 있고 끝까지 가는 사람', s: '한번 편을 들면 끝까지 든다', w: '손해를 크게 보고도 끝까지 가서 탈이 난다', m: '사람에게 쓰는 돈이 커서 통장이 먼저 빈다', l: '한 번 정하면 그 사람 편을 끝까지 든다' },
    /* 23 丁亥 */ { tag: '별빛 호수', j: '속이 깊고 정이 많아 말보다 마음이 큰 사람', s: '조용히 오래 사랑하는 편이다', w: '마음을 아주 늦게 말해 기회를 놓친다', m: '들어오는 돈을 조용히 모아 둔다', l: '조용히 오래 사랑하고 그 마음을 아주 늦게 말한다' },
    /* 24 戊子 */ { tag: '산 밑 샘물', j: '상황을 읽고 손실을 계산하는 사람', s: '상황을 읽고 손실을 줄인다', w: '계산이 무관심으로 읽혀 오해를 산다', m: '지출을 미리 재고 새는 곳부터 막는다', l: '좋아해도 손해를 먼저 보는데 그 계산이 무관심으로 읽힌다' },
    /* 25 己丑 */ { tag: '논밭', j: '묵묵히 쌓아서 남기는 사람', s: '느려도 한 번 쌓은 것은 안 무너진다', w: '느린 행동에 답답하다는 말을 듣는다', m: '고정 수입을 꾸준히 모아 남긴다', l: '마음이 있어도 말보다 챙김으로 오래 보여 준다' },
    /* 26 庚寅 */ { tag: '호랑이', j: '시작이 강하고 앞으로만 가는 사람', s: '한번 움직이면 멈추지 않는다', w: '멈추는 법을 나중에 배워 탈이 난다', m: '한 번 크게 벌고 한 번 크게 쓴다', l: '마음이 생기면 바로 행동하고 사람의 속도를 못 기다린다' },
    /* 27 辛卯 */ { tag: '봄 보석', j: '부드럽지만 기준이 분명한 사람', s: '싫은 건 조용히 거절하는 편이다', w: '상처받으면 말없이 물러나 상대가 모른다', m: '아끼는 데 능하고 비싼 것은 오래 고민한다', l: '마음이 가면 예쁘게 표현하고 상처받으면 조용히 물러난다' },
    /* 28 壬辰 */ { tag: '큰물 위 산', j: '포부가 크고 품이 넓은 사람', s: '큰 판을 그려 사람을 모은다', w: '채우는 속도가 느려 답답해 보인다', m: '큰돈을 노리고 잔돈을 흘려보낸다', l: '좋아하면 함께할 계획부터 그린다' },
    /* 29 癸巳 */ { tag: '봄비', j: '감수성이 좋고 재주가 많은 사람', s: '사람의 작은 변화를 먼저 알아차린다', w: '감정 기복이 있어 하루가 흔들린다', m: '기분에 따라 지출이 오르내린다', l: '마음이 세밀해서 곁에 있는 사람의 작은 변화를 다 읽는다' },
    /* 30 甲午 */ { tag: '여름 소나무', j: '열정이 앞서 직진하는 사람', s: '한번 불붙으면 끝까지 간다', w: '중간 점검 없이 달려서 지친다', m: '벌자마자 지르고 나서 후회한다', l: '좋아하면 불같이 타오르고 식으면 재가 남는다' },
    /* 31 乙未 */ { tag: '들풀', j: '인내가 길고 정이 깊은 사람', s: '참고 견디는 힘이 길다', w: '참다가 한 번에 터진다', m: '작은 돈을 오래 모아 큰돈을 만든다', l: '말없이 오래 곁에 있어 주는 쪽' },
    /* 32 丙申 */ { tag: '노을 지는 강', j: '밝고 결단이 빠른 사람', s: '분위기를 바꾸고 앞장선다', w: '말이 앞서 손해를 본다', m: '들어오는 대로 쓰고 나중에 후회한다', l: '좋아하면 바로 말하고 답이 없으면 바로 정리한다' },
    /* 33 丁酉 */ { tag: '촛불 보석', j: '집요하고 예리한 사람', s: '하나를 파면 끝까지 판다', w: '집요함이 지나쳐 사람이 지친다', m: '값어치를 따지고 큰 지출은 오래 고민한다', l: '좋아하는 사람에게는 집요하고 나머지에게는 무심하다' },
    /* 34 戊戌 */ { tag: '큰 산', j: '신념이 강하고 쉽게 안 꺾이는 사람', s: '고집을 무기로 오래 버틴다', w: '부딪히면 아픈 건 부딪힌 쪽이다', m: '지키는 쪽에 강하고 큰 한 방은 못 노린다', l: '한 번 정하면 그 사람을 지키지만 말이 없다' },
    /* 35 己亥 */ { tag: '큰물 위 논', j: '포용이 크고 정이 많은 사람', s: '사람 사정을 다 이해해 준다', w: '자기 감정은 뒤로 미루다 지친다', m: '남에게 쓰고 자신은 나중에 챙긴다', l: '그 사람 사정을 다 이해해 줘서 손해를 본다' },
    /* 36 庚子 */ { tag: '차가운 물', j: '날카롭고 냉정한 사람', s: '판단이 빠르고 미련이 없다', w: '표현을 아껴 무관심으로 읽힌다', m: '한 번 지르면 크게 쓰고 평소엔 안 쓴다', l: '마음이 가도 표현을 아껴 무관심으로 읽힌다' },
    /* 37 辛丑 */ { tag: '서리 보석', j: '조용히 버티고 끝에 남는 사람', s: '자존심을 버티는 힘으로 바꾼다', w: '먼저 말하지 않아 기회를 놓친다', m: '작은 지출을 줄여 통장을 지킨다', l: '좋아해도 먼저 말하지 않고 상대가 오길 기다린다' },
    /* 38 壬寅 */ { tag: '큰 강', j: '크게 흐르며 사람을 키우는 사람', s: '사람을 움직여 판을 키운다', w: '활동량이 많아 한곳에 머물지 못한다', m: '버는 길이 여러 개라 들어오는 돈도 여러 갈래다', l: '좋아하면 같이 뭘 하자고 하고 말보다 계획을 그린다' },
    /* 39 癸卯 */ { tag: '봄 이슬', j: '부드럽고 재주가 많지만 결단이 늦는 사람', s: '재주가 많아 어디서든 쓸 데를 찾는다', w: '결단이 늦어 기회를 놓친다', m: '들어온 돈을 조용히 모아 둔다', l: '조용히 오래 좋아하고 고백은 아주 늦다' },
    /* 40 甲辰 */ { tag: '큰 뿌리', j: '뿌리 깊은 포부를 품은 사람', s: '큰 포부를 품고 담담하게 밀고 나간다', w: '속이 큰 만큼 말이 늦다', m: '큰 그림을 그리지만 잔돈 관리가 느슨하다', l: '좋아해도 크게 표현하지 않고 시간으로 보여 준다' },
    /* 41 乙巳 */ { tag: '땅 위 덩굴', j: '적응이 빠르고 분위기를 잘 타는 사람', s: '어디에 놓여도 금방 맞춘다', w: '분위기를 타다가 자기가 지친다', m: '기분이 오르면 지출이 먼저 나간다', l: '사람의 온도에 맞춰 주다가 자기가 지친다' },
    /* 42 丙午 */ { tag: '한낮의 해', j: '열정과 자존심이 함께 큰 사람', s: '시선을 다 끌어가며 판을 띄운다', w: '상처받으면 크게 타올라 오래 남는다', m: '들어오는 대로 크게 쓰고 나서 후회한다', l: '좋아하면 온 세상에 말하고 상처받으면 크게 탄다' },
    /* 43 丁未 */ { tag: '긴 밤의 촛불', j: '은근히 오래 타는 사람', s: '조용한 인내가 무기다', w: '속내를 안 보여 줘 오해를 산다', m: '작은 돈을 오래 모아 남긴다', l: '한 사람에게 오래 마음을 두고 천천히 깊어진다' },
    /* 44 戊申 */ { tag: '산 속 바위', j: '버티는 힘과 실행력이 함께 있는 사람', s: '말이 아니라 결과로 보여 준다', w: '무뚝뚝해서 오해를 산다', m: '한 우물에서 꾸준히 꺼낸다', l: '말은 서툰데 할 일은 다 해 둔다' },
    /* 45 己酉 */ { tag: '가을 논', j: '꼼꼼하고 계산이 정확한 사람', s: '계산이 정확해 손실을 줄인다', w: '마음이 늦게 움직인다', m: '쓸 것과 안 쓸 것을 정확히 나눈다', l: '좋아해도 조건을 먼저 보고 정하면 확실히 간다' },
    /* 46 庚戌 */ { tag: '강철 산', j: '책임을 혼자 지는 사람', s: '맡으면 끝까지 책임진다', w: '무게를 견디다가 어느 날 닫아 버린다', m: '사람에게 쓰는 돈과 책임 비용이 크다', l: '말보다 행동으로 오래 보여 준다' },
    /* 47 辛亥 */ { tag: '가을 호수', j: '냉정한 판단과 깊은 감정이 같이 있는 사람', s: '판단은 차갑고 마음은 깊다', w: '상처받으면 말없이 끊는다', m: '들어온 돈을 말없이 모아 둔다', l: '좋아하면 조용히 깊어지고 상처받으면 조용히 끊는다' },
    /* 48 壬子 */ { tag: '한겨울 큰물', j: '깊고 넓게 흐르며 감정을 잘 드러내지 않는 사람', s: '넓게 보고 오래 흐른다', w: '잡으려 하면 빠져나가 붙잡기 어렵다', m: '들어오는 길이 여러 갈래라 새는 곳도 여러 곳이다', l: '좋아하면 오래 곁에 있고 말은 잘 안 한다' },
    /* 49 癸丑 */ { tag: '얼음 밑 물', j: '조용히 견디고 끝에 남는 사람', s: '조용히 버티다가 끝에 남는다', w: '속이 여려서 상처를 혼자 앓는다', m: '작은 돈을 오래 모아 지킨다', l: '마음이 있어도 표현을 아끼고 서운함만 쌓는다' },
    /* 50 甲寅 */ { tag: '큰 소나무', j: '자존심과 추진력이 같이 큰 사람', s: '앞에서 끌고 가는 힘이 세다', w: '세게 나가면 부딪힌다', m: '큰 판을 보고 큰돈을 노린다', l: '좋아하면 먼저 지키고 이끈다' },
    /* 51 乙卯 */ { tag: '봄 덩굴', j: '유연하게 잘 자라는 사람', s: '어떤 자리에서도 유연하게 자란다', w: '기대는 게 습관이 되어 방향을 잃는다', m: '들어오는 대로 쓰고 정리하지 못한다', l: '잘 맞춰 주다가 그 사람이 없으면 방향을 잃는다' },
    /* 52 丙辰 */ { tag: '아침 해', j: '밝게 비추며 넓게 품는 사람', s: '분위기를 밝히고 사람을 편하게 하는 편이다', w: '속은 잘 안 보여서 다 챙기다 지친다', m: '들어오는 돈을 넓게 쓰고 통장은 나중에 본다', l: '좋아하면 크게 표현하고 그 사람을 다 챙기려 한다' },
    /* 53 丁巳 */ { tag: '불꽃', j: '감정이 세밀하고 빠른 사람', s: '분위기와 감정을 빠르게 읽는다', w: '확인을 원하다 서운함이 커진다', m: '기분이 오르면 지르고 나중에 후회한다', l: '좋아하면 온 마음을 다 주고 그만큼 확인을 원한다' },
    /* 54 戊午 */ { tag: '뜨거운 산', j: '의리와 자존심이 함께 센 사람', s: '한번 마음을 주면 끝까지 간다', w: '화나면 무서워 사람이 긴장한다', m: '의리 때문에 쓰는 돈이 크다', l: '한번 마음을 주면 끝까지 간다' },
    /* 55 己未 */ { tag: '기름진 논', j: '묵묵히 쌓으며 재물 감각이 있는 사람', s: '오래 쌓아 안 무너지게 남긴다', w: '재물 감각이 있어도 사람 앞에선 약하다', m: '고정 수입을 차곡차곡 쌓아 남긴다', l: '좋아해도 말보다 챙김으로 표현한다' },
    /* 56 庚申 */ { tag: '쌍칼', j: '결단과 추진이 가장 강한 사람', s: '밀어붙여 끝내는 힘이 세다', w: '밀어붙이다 사람을 잃는다', m: '한 번 크게 벌고 크게 지르는 쪽', l: '좋아하면 밀어붙이고 안 되면 바로 끊는다' },
    /* 57 辛酉 */ { tag: '쌍보석', j: '완벽을 따지고 결이 고운 사람', s: '디테일과 기준이 정확하다', w: '기준이 높아 스스로를 제일 피곤하게 한다', m: '값어치를 따지고 비싼 것은 오래 고민한다', l: '마음이 높아 쉽게 안 열리고 열면 깊다' },
    /* 58 壬戌 */ { tag: '큰물 위 산', j: '포부가 있고 쉽게 안 꺾이는 사람', s: '큰 판을 보고 오래 버틴다', w: '말이 늦어 휘둘릴 때가 있다', m: '큰돈을 노리고 잔돈을 흘려보낸다', l: '좋아하면 넓게 품지만 말이 늦다' },
    /* 59 癸亥 */ { tag: '밤 물', j: '감정이 깊고 생각이 많아 밤이 긴 사람', s: '깊이 생각해 남에게 없는 답을 찾는다', w: '생각이 길어져 밤잠을 설친다', m: '들어온 돈을 조용히 모아 둔다', l: '좋아하면 깊이 빠지고 그 사람의 말을 오래 해석한다' }
  ];
  if (V31_CARDS.length !== 60) throw new Error('v31 cards length ' + V31_CARDS.length);

  /* 카드 필드 → 메뉴별 유형 한 줄 제목 (60일주 × 5메뉴 = 300개)
     wealth=m · love=l · relation=j · match=w · newyear=s */
  var V31_HOOK_FIELD = { wealth: 'm', love: 'l', relation: 'j', match: 'w', newyear: 's' };
  function dayIdx(c) { return PR.sexIdx(c.sj.dayStem, c.sj.dayBranch); }
  function cardOf(c) { return V31_CARDS[dayIdx(c)]; }
  function cardOfSj(sj) { return V31_CARDS[PR.sexIdx(sj.dayStem, sj.dayBranch)]; }
  function hookTitle(c, menu) {
    var m = menu || c.menu, f = V31_HOOK_FIELD[m] || 'j';
    return cardOf(c)[f];
  }

  /* ============================================================
     2. 신호 랭킹 — 희소성 가중치 · 메뉴 관련성
     ============================================================ */
  var SAL_META = {
    도화살: { w: 92, plain: '처음 본 사람도 얼굴을 기억하는 기운', note: '모임에서 시선이 먼저 닿는 기운' },
    역마살: { w: 88, plain: '짐 싸서 나가야 일이 풀리는 기운', note: '한곳에 오래 앉으면 몸이 근질거리는 기운' },
    화개살: { w: 86, plain: '혼자 파고들 때 실력이 느는 기운', note: '혼자 있는 시간에 답이 나오는 기운' },
    장성살: { w: 78, plain: '모이면 결국 총대를 메는 기운', note: '앞에 서면 책임이 따라오는 기운' },
    양인살: { w: 86, plain: '아니다 싶으면 그 자리에서 끊는 기운', note: '끊는 결단이 빠른 대신 말이 날카로워지는 기운' },
    홍염살: { w: 84, plain: '가만히 있어도 눈에 띄는 기운', note: '사람들이 먼저 알아보는 기운' },
    공망: { w: 74, plain: '다 채워도 한 칸이 비어 허전한 기운', note: '손에 쥐어도 어딘가 빈 느낌이 남는 기운' },
    귀문관살: { w: 82, plain: '상대 말 한마디를 밤새 곱씹는 기운', note: '예민한 촉이 깊은 생각으로 번지는 기운' },
    천라지망: { w: 72, plain: '나가려 할수록 일이 겹쳐 발이 묶이는 기운', note: '일을 벌일 때 갈래를 나눠 둬야 하는 기운' },
    괴강살: { w: 84, plain: '한번 정하면 누가 말려도 안 꺾이는 기운', note: '부러지면 다시 안 붙는 강한 기운' },
    백호살: { w: 82, plain: '급하면 말이 먼저 튀어나가는 기운', note: '한 번에 몰아치는 기운' }
  };
  var SAL_MENU = {
    wealth: ['역마살', '양인살', '백호살', '화개살', '공망', '도화살', '장성살', '홍염살', '괴강살', '천라지망', '귀문관살'],
    love: ['도화살', '홍염살', '화개살', '귀문관살', '역마살', '공망', '양인살', '천라지망', '장성살', '백호살', '괴강살'],
    relation: ['화개살', '귀문관살', '도화살', '역마살', '장성살', '양인살', '천라지망', '공망', '홍염살', '괴강살', '백호살'],
    match: ['도화살', '홍염살', '귀문관살', '화개살', '역마살', '양인살', '천라지망', '공망', '장성살', '백호살', '괴강살'],
    newyear: ['역마살', '장성살', '양인살', '화개살', '도화살', '귀문관살', '공망', '홍염살', '천라지망', '백호살', '괴강살']
  };
  var REL_META = {
    천간합: { w: 82, plain: '한 번 붙으면 오래 가는 사이' },
    육합: { w: 88, plain: '붙으면 떨어지기 어려운 사이' },
    삼합: { w: 94, plain: '여럿이 모이면 한쪽으로 쏠리는 흐름' },
    방합: { w: 90, plain: '비슷한 사람끼리 뭉치는 흐름' },
    천간충: { w: 84, plain: '말이 정면으로 부딪히는 사이' },
    육충: { w: 92, plain: '가까울수록 같은 말로 부딪히는 사이' },
    원진: { w: 80, plain: '가까우면서도 서로 서운한 사이' },
    형: { w: 82, plain: '서로 재촉하다 부딪히는 사이' },
    파: { w: 72, plain: '쌓아 둔 게 틈에서 깨지는 흐름' },
    해: { w: 68, plain: '말없이 마음이 상하는 사이' },
    자형: { w: 78, plain: '스스로를 몰아붙이는 습관' }
  };
  var POS_PLAIN = { 년지: '어릴 적 자리', 월지: '일하는 자리', 일지: '나와 짝이 되는 자리', 시지: '앞날 자리', 년간: '어릴 적 자리', 월간: '일하는 자리', 일간: '나 자신', 시간: '앞날 자리' };
  function posPlain(at) {
    var s = String(at || ''), out = [];
    ['년지', '월지', '일지', '시지', '년간', '월간', '일간', '시간'].forEach(function (k) { if (s.indexOf(k) >= 0 && out.indexOf(POS_PLAIN[k]) < 0) out.push(POS_PLAIN[k]); });
    return out.length ? out.join('와 ') : '가까운 자리';
  }
  var GYEOK_PLAIN = {
    건록격: '스스로 일어서서 밀고 가는 방식', 양인격: '밀어붙여 끝까지 버티는 방식',
    식신격: '만들고 베풀어 값을 얻는 방식', 상관격: '말과 재주로 판을 짜는 방식',
    편재격: '판을 넓게 벌여 값을 매기며 버는 방식', 정재격: '맡은 것을 정확히 챙기며 버는 방식',
    편관격: '압박 속에서 자리를 지키며 버티는 방식', 정관격: '틀과 책임 속에서 신뢰를 쌓는 방식',
    편인격: '혼자 파고들어 요령을 찾는 방식', 정인격: '배우고 받아들이며 채우는 방식'
  };
  var SP_PLAIN = {
    bi: '나를 세우는 힘', sik: '표현하고 만드는 힘', jae: '돈을 다루는 힘', gwan: '규율과 책임의 힘', inp: '받아들이고 채우는 힘'
  };
  var MONTH_SEASON = { 0: '한겨울', 1: '겨울 끝', 2: '초봄', 3: '봄 한복판', 4: '늦봄', 5: '초여름', 6: '한여름', 7: '늦여름', 8: '초가을', 9: '가을 한복판', 10: '늦가을', 11: '초겨울' };

  function salList(c) {
    var raw = (c.pro && c.pro.sinsal && c.pro.sinsal.sal) || [];
    return raw.filter(function (s) { return SAL_META[s.name]; });
  }
  function guinList(c) {
    var raw = (c.pro && c.pro.sinsal && c.pro.sinsal.guin) || [];
    return raw;
  }
  function relList(c) {
    var inn = (c.pro && c.pro.inner) || {};
    var out = [];
    (inn.hap || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'hap' }); });
    (inn.chung || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'chung' }); });
    (inn.other || []).forEach(function (x) { out.push({ kind: x.kind, a: x.a, b: x.b, at: x.at, pol: 'other' }); });
    return out;
  }
  function pickSal(c, menu) {
    var sals = salList(c);
    if (!sals.length) return null;
    var order = SAL_MENU[menu] || SAL_MENU.wealth;
    var best = null, bestScore = -1;
    sals.forEach(function (s) {
      var mi = order.indexOf(s.name);
      if (mi < 0) mi = 20;
      var posB = 0;
      var ats = s.at || [];
      if (ats.some(function (a) { return a.indexOf('일지') >= 0 || a.indexOf('일주') >= 0; })) posB += 12;
      if (ats.some(function (a) { return a.indexOf('월지') >= 0; })) posB += 8;
      if (ats.some(function (a) { return a.indexOf('시지') >= 0; })) posB += 3;
      var sc = (SAL_META[s.name] ? SAL_META[s.name].w : 50) + posB - mi * 6;
      if (sc > bestScore) { bestScore = sc; best = s; }
    });
    return best;
  }
  function pickRel(c, menu) {
    var rels = relList(c);
    if (!rels.length) return null;
    var best = null, bestScore = -1;
    rels.forEach(function (r) {
      var m = REL_META[r.kind] || { w: 40 };
      var sc = m.w;
      if (String(r.at || '').indexOf('일지') >= 0) sc += 14;
      if (String(r.at || '').indexOf('월지') >= 0) sc += 10;
      if (menu === 'match' || menu === 'love') { if (r.pol === 'chung' || r.kind === '원진' || r.kind === '형') sc += 8; else if (r.pol === 'hap') sc += 4; }
      if (menu === 'wealth') { if (r.pol === 'chung') sc += 6; }
      if (sc > bestScore) { bestScore = sc; best = r; }
    });
    return best;
  }
  function gyeokPlain(c) { return GYEOK_PLAIN[c.pro.gyeok && c.pro.gyeok.label] || '제 자리에서 꾸준히 밀고 가는 방식'; }
  function monthSeason(c) { return MONTH_SEASON[c.sj.pillars[1].b] || '환절기'; }
  function deukSae(c) {
    var me = c.meEl, sup = 0, tot = 0;
    c.sj.pillars.forEach(function (p, i) {
      if (p.s !== null) { tot++; var el = E.elOfStem(p.s); if (el === me || el === genOf(me)) sup++; }
      if (p.b !== null) { tot++; var e2 = E.elOfBranch(p.b); if (e2 === me || e2 === genOf(me)) sup++; }
    });
    return { count: sup, total: tot, ratio: tot ? Math.round(sup / tot * 100) : 0 };
  }
  function genOf(el) { for (var i = 0; i < ORDER.length; i++) if (E.relation(ORDER[i], el) === 'igive') return ORDER[i]; return el; }
  // 안전한 인성 오행 찾기(상생: 목→화→토→금→수→목)
  function genSafe(el) { var ix = ORDER.indexOf(el); return ORDER[(ix + 4) % 5]; }
  function deukSaeRatio(c) {
    var me = c.meEl, sup = 0, tot = 0;
    var mokGen = genSafe(me);
    c.sj.pillars.forEach(function (p) {
      if (p.s !== null) { tot++; var el = E.elOfStem(p.s); if (el === me || el === mokGen) sup++; }
      if (p.b !== null) { tot++; var e2 = E.elOfBranch(p.b); if (e2 === me || e2 === mokGen) sup++; }
    });
    return { count: sup, total: tot, ratio: tot ? Math.round(sup / tot * 100) : 0 };
  }
  function unseongAt(c, at) {
    var arr = (c.pro && c.pro.unseong) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].at === at) return arr[i];
    return null;
  }
  function currentDwIdx(c) {
    var age = Math.max(1, c.age || 1), list = c.dw.list, idx = 0;
    for (var i = 0; i < list.length; i++) if (age >= list[i].ageFrom && age < list[i].ageTo) idx = i;
    return idx;
  }
  function pastSentence(c, menu) {
    var idx = currentDwIdx(c);
    var prev = c.dw.list[Math.max(0, idx - 1)];
    var cur = c.dw.list[idx];
    var fromAge = idx > 0 ? prev.ageFrom : cur.ageFrom;
    var toAge = idx > 0 ? prev.ageTo - 1 : Math.max(1, cur.ageFrom - 1);
    if (toAge < 12) { toAge = Math.max(14, cur.ageFrom - 1); fromAge = Math.max(3, toAge - 6); }
    var yFrom = c.sj.solar.y + fromAge, yTo = c.sj.solar.y + toAge;
    var rel = idx > 0 ? E.relation(c.meEl, prev.el) : E.relation(c.meEl, cur.el);
    var area = ({
      wealth: { iget: '들어온 돈을 쥐는 자리가 바뀌던', igive: '사람에게 써 주느라 통장이 먼저 비던', ipress: '스스로 벌이를 눌러 지키던', press: '나가는 돈을 막느라 지치던', same: '번 만큼 그대로 굳어 있던' },
      love: { iget: '누군가가 먼저 다가오던', igive: '마음을 먼저 주고 지치던', ipress: '확인하고 싶어 먼저 재어 보던', press: '상대 기분에 눌려 지내던', same: '같은 자리에 오래 머물던' },
      relation: { iget: '사람이 먼저 들어오던', igive: '남을 챙기느라 지치던', ipress: '내가 먼저 선을 그어야 하던', press: '사람들 사이에 눌려 지내던', same: '오래된 사람과 그대로 지내던' },
      match: { iget: '누군가가 먼저 다가오던', igive: '내가 더 많이 맞춰 주던', ipress: '내가 먼저 선을 그어야 하던', press: '상대에게 눌려 지내던', same: '둘의 리듬이 그대로 굳어 있던' },
      newyear: { iget: '새로운 자리가 먼저 들어오던', igive: '사람과 일에 내주느라 지치던', ipress: '스스로 밀어야 하는 자리였다', press: '눌리는 자리라 버티기 바쁘던', same: '같은 자리에서 반복하던' }
    }[menu] || {})[rel] || '자리가 바뀌던';
    return { text: yFrom + '년에서 ' + yTo + '년 무렵, ' + area + ' 시기', from: yFrom, to: yTo, rel: rel };
  }

  /* ---------- 궁합 4대 하위 점수 ---------- */
  function pCard(c) { return c.partner ? cardOfSj(c.partner) : null; }
  function pEl(c) { return c.partner ? E.elOfStem(c.partner.dayStem) : null; }
  function pDayEl(c) { return c.partner ? E.elOfBranch(c.partner.dayBranch) : null; }
  function matchSub(c) {
    if (!c.hasPartner || !c.partner) return null;
    var me = c.meEl, pe = pEl(c), myD = E.elOfBranch(c.sj.dayBranch), pD = pDayEl(c);
    var mp = c.pro, pp = PR.analyze(c.partner);
    // 1) 일간 상생상극·합
    var rel = c.rel || E.relation(me, pe);
    var relBase = { same: 62, igive: 70, iget: 80, ipress: 54, press: 44 }[rel] || 55;
    var stemHap = 0, stemChung = 0;
    (c.cmp.hap || []).forEach(function (x) { if (x.at === '일간·일간') stemHap++; });
    (c.cmp.chung || []).forEach(function (x) { if (x.at === '일간·일간') stemChung++; });
    var s1 = Math.max(20, Math.min(96, relBase + stemHap * 18 - stemChung * 16));
    // 2) 일지 합·충·형
    var s2 = 58;
    var dayHap = 0, dayChung = 0, dayOther = 0;
    (c.cmp.hap || []).forEach(function (x) { if (x.at === '일지·일지') dayHap++; });
    (c.cmp.chung || []).forEach(function (x) { if (x.at === '일지·일지') dayChung++; });
    (c.cmp.other || []).forEach(function (x) { if (x.at === '일지·일지') dayOther++; });
    if (E.relation(myD, pD) === 'iget') s2 += 14; else if (E.relation(myD, pD) === 'igive') s2 += 8; else if (E.relation(myD, pD) === 'press') s2 -= 14; else if (E.relation(myD, pD) === 'ipress') s2 -= 8; else s2 += 2;
    s2 += dayHap * 16 - dayChung * 18 - dayOther * 6;
    s2 = Math.max(18, Math.min(96, s2));
    // 3) 오행 보완/과다
    var om = (c.pro.ohaeng && c.pro.ohaeng.pct) || {}, op = (pp.ohaeng && pp.ohaeng.pct) || {};
    var gap = 0, over = 0;
    ORDER.forEach(function (el) {
      var a = om[el] || 0, b = op[el] || 0;
      if (a <= 12 && b >= 28) gap += 8; if (b <= 12 && a >= 28) gap += 8;
      if (a >= 38 && b >= 38) over += 8;
      if (a <= 8 && b <= 8) over += 6;
    });
    var s3 = Math.max(20, Math.min(96, 62 + gap - over));
    // 4) 용신 보완
    var y1 = c.pro.yongsin.el, y2 = pp.yongsin.el;
    var myJong = y1 === 'hwa' || y1 === 'su', hisJong = y2 === 'hwa' || y2 === 'su';
    var s4 = 56;
    if (om[y2] !== undefined && om[y2] <= 16) s4 += 10; // 내게 부족한 오행을 상대가 채움
    if (op[y1] !== undefined && op[y1] <= 16) s4 += 10;
    if (myJong && hisJong) s4 += 8;
    if (y1 === y2) s4 -= 4;
    if ((c.pro.johu && c.pro.johu.aligned) || (pp.johu && pp.johu.aligned)) s4 += 4;
    s4 = Math.max(20, Math.min(96, s4));
    var parts = [
      { key: 'ilgan', name: '중심', score: s1, w: 0.3, desc: '두 사람의 중심이 서로 밀어 주는지 누르는지' },
      { key: 'ilji', name: '같이 있는 시간', score: s2, w: 0.28, desc: '매일 같이 있을 때 편한지 부딪히는지' },
      { key: 'ohaeng', name: '서로 못 해 주는 일', score: s3, w: 0.22, desc: '한 사람이 못하는 일을 다른 사람이 대신 해 주는지' },
      { key: 'yongsin', name: '서로 바라는 것', score: s4, w: 0.2, desc: '각자 바라는 것을 상대가 해 주는지' }
    ];
    var sorted = parts.slice().sort(function (a, b) { return b.score - a.score; });
    var overall = Math.round(s1 * 0.3 + s2 * 0.28 + s3 * 0.22 + s4 * 0.2);
    return { parts: parts, sorted: sorted, best: sorted[0], worst: sorted[sorted.length - 1], overall: overall, rel: rel, dayHap: dayHap, dayChung: dayChung, dayOther: dayOther, gap: gap, over: over };
  }

  /* ---------- 질문 방향 판정 (무료) ---------- */
  var DIR_LABEL = { go: '된다', wait: '기다려라', turn: '방향을 바꿔라' };
  function questionKind(c) {
    var q = String(c.question || c.prod.defaultQ || '');
    if (/속마음|본심|마음|좋아하|감정/.test(q)) return 'mind';
    if (/새 ?사람|다른 사람|소개|어떤 사람|누구/.test(q)) return 'new';
    if (/돈|재물|수입|매출|월급|통장|사업|투자|부업|빚|대출/.test(q)) return 'money';
    if (/일|직장|이직|취업|회사|커리어|진로/.test(q)) return 'work';
    if (/연애|결혼|사랑|썸|짝사랑|고백/.test(q)) return 'love';
    if (/인간관계|친구|동료|구설|인덕|뒤말|가족|사람/.test(q)) return 'relation';
    if (/건강|몸|아픔|병원/.test(q)) return 'health';
    if (/시험|공부|학업|자격증/.test(q)) return 'study';
    if (/언제|몇\s?월|몇\s?년|시기|달쯤|때쯤/.test(q)) return 'when';
    if (/연락|문자|카톡|전화|답장|만나/.test(q)) return 'contact';
    if (/먼저|내가|다가/.test(q)) return 'first';
    return 'default';
  }
  function directionOf(c) {
    var qk = questionKind(c), bestM = c.win.g1p, badM = c.win.badP;
    var sp = c.pro.sipseong, rels = relList(c);
    var chung = rels.filter(function (r) { return r.pol === 'chung' || r.kind === '원진' || r.kind === '형' || r.kind === '파'; }).length;
    var hap = rels.filter(function (r) { return r.pol === 'hap'; }).length;
    var sc = 0;
    sc += (bestM.score - badM.score) * 0.6;
    sc += hap * 4 - chung * 5;
    sc += (c.pro.singang.score - 50) * 0.25;
    if (qk === 'money') sc += sp.jae * 4 - sp.bi * 2;
    if (qk === 'work') sc += sp.gwan * 3 + sp.inp * 2 - sp.sik * 2;
    if (qk === 'love' || qk === 'mind' || qk === 'contact' || qk === 'new') sc += sp.sik * 2 + sp.inp - chung * 2;
    if (qk === 'study') sc += sp.inp * 4 - sp.jae * 2;
    if (qk === 'health') sc -= chung * 2;
    if (qk === 'relation') sc += sp.inp * 2 - sp.sik * 2;
    var code = sc >= 8 ? 'go' : sc <= -6 ? 'turn' : 'wait';
    if (qk === 'when') code = bestM.score - badM.score >= 0 ? 'go' : 'wait';
    var card = cardOf(c);
    var reason, bm = c.win.g1p.m, badm = c.win.badP.m, bs = c.win.g1p.score, bds = c.win.badP.score;
    if (code === 'go') reason = bm + '월에 먼저 움직이면 일이 풀리고, 미루면 기회가 지나가는 흐름';
    else if (code === 'wait') reason = bm + '월까지 기다리면 답이 보이고, ' + badm + '월에는 결정을 미루는 편이 나은 흐름';
    else reason = badm + '월에 같은 방식으로 밀면 부딪히니, 방식부터 바꿔야 길이 열리는 흐름';
    // 문장 중복 방지용 개인값(월·점수) 덧붙임
    reason += ' (일이 풀리는 달 ' + bestM.m + '월 ' + bestM.score + '점, 막히는 달 ' + badM.m + '월 ' + badM.score + '점)';
    return { code: code, label: DIR_LABEL[code], reason: reason, q: c.question || c.prod.defaultQ, kind: qk };
  }

  /* ---------- 사용 문장 레지스트리 ---------- */
  function mkReg() { var R = { seen: {}, list: [] }; R.has = function (s) { return !!R.seen[normText(s)]; }; R.add = function (s) { if (!s) return s; R.seen[normText(s)] = 1; R.list.push(s); return s; }; return R; }
  function normText(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function take(R, candidates, seed, vars) {
    // candidates: string or function(vars) -> string. Returns first unused.
    var n = candidates.length, st = Math.abs(seed || 0);
    for (var i = 0; i < n; i++) {
      var cand = candidates[(st + i) % n];
      var s = typeof cand === 'function' ? cand(vars) : cand;
      if (!s) continue;
      if (!R.has(s)) { R.add(s); return s; }
    }
    return '';
  }
  function P() { var out = []; for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push('<p>' + arguments[i] + '</p>'); return out.join(''); }
  function evToggle(c, extra) {
    var pro = c.pro, sp = pro.sipseong;
    var pins = c.sj.pillars.map(function (p) { return p.s === null ? '—' : E.STEM[p.s] + E.BRANCH[p.b]; }).join(' · ');
    var sal = (pro.sinsal.sal || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + (SAL_META[s.name] ? SAL_META[s.name].plain : s.note); }).join(' / ') || '없음';
    var guin = (pro.sinsal.guin || []).map(function (s) { return s.name + '(' + (s.at || []).join('·') + ') — ' + s.note; }).join(' / ') || '없음';
    var rel = relList(c).slice(0, 6).map(function (r) { return r.kind + ' ' + r.a + '·' + r.b + '(' + r.at + ')'; }).join(' / ') || '없음';
    var u = (pro.unseong || []).map(function (x) { return x.at + ' ' + x.name; }).join(' · ');
    var hs = '<div class="v31-ev-body">' +
      (extra ? '<p>' + c.sjWord + ' 기준 · ' + extra + '</p>' : '') +
      '<p><b>원본</b> ' + pins + ' · 일주 ' + c.sjWord + ' · ' + c.pro.gyeok.label + '</p>' +
      '<p><b>십성</b> 비겁 ' + sp.bi + ' · 식상 ' + sp.sik + ' · 재성 ' + sp.jae + ' · 관성 ' + sp.gwan + ' · 인성 ' + sp.inp + ' (나를 세우는 힘·표현하는 힘·돈 다루는 힘·규율의 힘·받아들이는 힘의 개수)</p>' +
      '<p><b>신강·신약</b> ' + pro.singang.level + ' ' + pro.singang.score + ' (내 힘 ' + pro.singang.ratio + '%) · 월지 ' + E.BRANCH[c.sj.pillars[1].b] + ' ' + monthSeason(c) + ' · 격국 ' + pro.gyeok.label + '</p>' +
      '<p><b>용신</b> ' + pro.yongsin.yongKo + (pro.yongsin.joHuKo ? ' · 조후 ' + pro.yongsin.joHuKo : '') + ' — 부족한 쪽을 채우는 오행</p>' +
      '<p><b>오행</b> 나무 ' + c.oc.mok + ' · 불 ' + c.oc.hwa + ' · 흙 ' + c.oc.to + ' · 쇠 ' + c.oc.geum + ' · 물 ' + c.oc.su + ' (가장 많은 쪽 ' + EL[c.many] + ', 비어 있는 쪽 ' + EL[c.lack] + ')</p>' +
      '<p><b>신살</b> ' + sal + '</p>' +
      '<p><b>귀인</b> ' + guin + '</p>' +
      '<p><b>합충형파</b> ' + rel + '</p>' +
      '<p><b>12운성</b> ' + u + '</p>' +
      '<p><b>대운</b> 지금 ' + c.age + '세 ' + c.dwNow + '(' + c.dwNowRange + ') · 다음 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세</p>' +
      (c.hasPartner ? '<p><b>궁합</b> ' + c.pct + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍 · ' + (c.relLabel ? c.relLabel[0] : '') + '</p>' : '') +
      '</div>';
    return '<details class="v31-ev"><summary><span>근거</span></summary>' + hs + '</details>';
  }

  /* ============================================================
     3. 공통 블록 도우미 (v29 디자인 클래스 재사용)
     ============================================================ */
  var VTAG = '';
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
  function shareBox(text) { return text ? '<div class="v29-share"><span>친구한테 보여줄 한 줄</span><p>“' + text + '”</p></div>' : ''; }
  function listBlock(title, items) { return U.doList(items); }
  function monthTable(rows) {
    return '<div class="v29-months">' + rows.map(function (x) {
      var cls = x.score >= 64 ? ' is-hi' : x.score <= 48 ? ' is-lo' : '';
      return '<div class="vm-row' + cls + '"><span class="vm-m">' + x.m + '월</span><b class="vm-msg">' + x.msg + '</b><em class="vm-score">' + x.score + '</em></div>';
    }).join('') + '</div>';
  }
  function monthTable2(rows) {
    return '<div class="v29-months">' + rows.map(function (x) {
      return '<div class="vm-row"><span class="vm-m">' + x.m + '월</span><b class="vm-msg">' + x.msg + '</b><em class="vm-score">' + x.score + '</em></div>';
    }).join('') + '</div>';
  }
  function pull(text) { return text ? '<div class="pull">“' + text + '”</div>' : ''; }
  function hitHead(kicker, text) { var k = kicker === '맞힘 판정' ? '먼저, 이 장면' : kicker; return '<div class="v31-hit"><span class="v31-hit-k">' + k + '</span><p>' + text + '</p></div>'; }
  function costLine(text) { return text ? '<p class="v31-cost"><b>그 대가</b> ' + text + '</p>' : ''; }
  function typeTag(tag) { return ''; }
  var TEACHER_FIG = { wealth: ['assets/sangun-char.webp?v=28','산군 선생'], love: ['assets/dohwa-char.webp?v=262','도화 낭자'], relation: ['assets/wolgaksi-char.webp?v=28','월하 각시'], match: ['assets/dongja-char.webp?v=28','애기 동자'], newyear: ['assets/cheongun-char.webp?v=28','청운 도령'] };
  function teacherFig(c, line) { var t = TEACHER_FIG[c.menu] || TEACHER_FIG.wealth; return '<figure class="v34-fig"><img src="' + t[0] + '" alt="' + t[1] + ' 일러스트" loading="lazy"><figcaption>' + line + '</figcaption></figure>'; }
  function tocBlock(c, menu, R) { return ''; }
  function situationText(c) {
    var s = c.situ || {}, m = c.menu;
    if (m === 'wealth') {
      var mv = Array.isArray(s.money) ? s.money : (typeof s.money === 'number' ? [s.money] : []);
      var wl = ['월급·고정 수입', '부업·N잡', '사업·자영업', '투자·재테크', '빚·대출 상환', '고정 소득 없음'];
      return mv.map(function (x) { return wl[x]; }).filter(Boolean).join(' · ');
    }
    if (m === 'love') { var l = ['솔로예요, 마음 둔 사람도 없어요', '좋아하는 사람이 있어요', '썸 타는 중이에요', '만나는 중, 1년 미만', '만나는 중, 1년 이상', '헤어졌다 다시 만났어요']; return (s.stage !== undefined && l[s.stage]) ? l[s.stage] : ''; }
    if (m === 'match') { var ma = ['썸·짝사랑', '만나는 중 1년 미만', '만나는 중 1년 이상', '결혼한 사이']; return (s.stage !== undefined && ma[s.stage]) ? ma[s.stage] : ''; }
    if (m === 'relation') { var ra = ['직장·동료', '친구·지인', '가족·친척', '연인·썸', '새로 만날 사람']; return (s.who !== undefined && ra[s.who]) ? ra[s.who] : ''; }
    if (m === 'newyear') {
      var nw = Array.isArray(s.want) ? s.want : (typeof s.want === 'number' ? [s.want] : []);
      var nl = ['일·커리어', '돈·재물', '연애·결혼', '이사·이직', '건강', '공부·시험', '인간관계'];
      return nw.map(function (x) { return nl[x]; }).filter(Boolean).join(' · ');
    }
    return '';
  }
  function prep(c) {
    var card = cardOf(c);
    var S = {
      c: c, card: card, tag: card.tag, sp: c.pro.sipseong, pro: c.pro,
      sal: pickSal(c, c.menu), rel: pickRel(c, c.menu),
      salAll: salList(c), relAll: relList(c), guin: guinList(c),
      gyeok: gyeokPlain(c), season: monthSeason(c),
      lack: EL[c.lack], many: EL[c.many], lackKey: c.lack, manyKey: c.many,
      best: c.win.g1, bad: c.win.bad, bestP: c.win.g1p, badP: c.win.badP,
      g2: c.win.g2, g2P: c.win.g2p, g3: c.win.g3, g3P: c.win.g3p,
      dir: directionOf(c), past: pastSentence(c, c.menu),
      sub: c.hasPartner ? matchSub(c) : null,
      pcard: c.hasPartner ? pCard(c) : null,
      situ: situationText(c)
    };
    return S;
  }

  function v31Pull(c, S) {
    var m = c.menu;
    if (m === 'wealth') return S.tag + ' 쪽인 자네 돈은 막는 순서에서 남네.';
    if (m === 'love') return S.tag + ' 쪽인 분은 말을 아껴서 흔들려요. 짧게라도 한 번은 말해 보세요.';
    if (m === 'relation') return S.tag + ' 쪽인 당신은 말을 한 박자 늦추면 사람이 남아요.';
    if (m === 'match') return S.tag + ' 쪽인 둘은 같은 말도 순서를 바꾸면 안 부딪혀.';
    return S.tag + ' 쪽인 당신의 2027년은 남기는 방식으로 갈려요.';
  }


  /* v33 — 초반 문구: 추상 라벨 대신 장면·시기·팩폭 */
  var SAL_SCENE = {
    도화살: '처음 본 사람도 얼굴을 기억하고, 모임에서는 시선이 먼저 닿는 쪽',
    역마살: '한곳에 오래 앉아 있으면 몸이 먼저 근질거리고, 나가서 움직여야 일이 풀리는 쪽',
    화개살: '혼자 파고들 때 실력이 붙고, 사람들 속에서는 금방 지치는 쪽',
    장성살: '모이면 결국 총대를 메고, 남들 앞에서 먼저 책임지는 쪽',
    양인살: '아니다 싶으면 그 자리에서 끊어 버리고, 미루는 걸 제일 못 견디는 쪽',
    홍염살: '가만히 있어도 눈에 띄어 사람들이 먼저 말을 거는 쪽',
    공망: '다 채워도 한 칸이 비어 허전하고, 그 빈칸을 자꾸 확인하는 쪽',
    귀문관살: '상대 말 한마디를 밤새 곱씹고, 아침이면 결론까지 내 버리는 쪽',
    천라지망: '나가려 할수록 일이 겹쳐 발이 묶이고, 한 번에 하나씩 풀어야 하는 쪽',
    괴강살: '한번 정하면 누가 말려도 안 꺾이고, 꺾이면 아예 돌아서는 쪽',
    백호살: '급하면 말이 먼저 튀어나가고, 하고 나서 후회하는 쪽'
  };
  var REL_SCENE = {
    hap: '한 번 붙으면 오래 가고, 떨어질 때도 쉽게 못 떨어지는 쪽',
    chung: '가까울수록 같은 말로 부딪히고, 멀어지면 또 그리워하는 쪽',
    other: '말 안 한 서운함이 오래 남아, 어느 날 갑자기 터지는 쪽'
  };
  function posScene(at) {
    var s = String(at || '');
    if (s.indexOf('일지') >= 0 || s.indexOf('일주') >= 0) return '가까운 사람 앞에서는';
    if (s.indexOf('월지') >= 0 || s.indexOf('월간') >= 0) return '일터에서는';
    if (s.indexOf('년지') >= 0 || s.indexOf('년간') >= 0) return '어릴 때부터';
    if (s.indexOf('시지') >= 0 || s.indexOf('시간') >= 0) return '나이 들수록';
    return '평소에는';
  }
  function signalScene(c, S) {
    if (S.sal) return posScene((S.sal.at || []).join(' ')) + ' ' + (SAL_SCENE[S.sal.name] || S.card.j) + '입니다';
    if (S.rel) return posScene(S.rel.at) + ' ' + (REL_SCENE[S.rel.pol] || REL_SCENE.other) + '입니다';
    return S.card.j + ' — ' + S.card.w + ' 쪽입니다';
  }
  function punchLine(c, S) {
    var b = S.bestP.m, d = S.badP.m, tag = S.card.tag;
    if (c.menu === 'wealth') return tag + ' 돈법은 하나일세. ' + b + '월에 들어오면 그날 묶고, ' + d + '월에는 카드부터 숨기게.';
    if (c.menu === 'love') return '읽씹 두 시간에 소설 세 편, 답 오면 “ㅇㅇ”. ' + tag + ' 연애는 ' + b + '월에 말하고 ' + d + '월에 참아야 풀려요.';
    if (c.menu === 'relation') return '“괜찮아요” 해 놓고 집에서 다시 듣는 사람. ' + d + '월엔 그 말, 하지 마세요.';
    if (c.menu === 'match') return '싸움은 성격이 아니라 순서야. ' + d + '월엔 밥부터 먹고 말해.';
    return b + '월에 움직이고 ' + d + '월엔 결정 미루기. 올해는 이 순서로 갈려요.';
  }
  function earlySub(c, S) { return S.card.tag + ' · ' + S.bestP.m + '월 먼저 움직이고 ' + S.badP.m + '월 조심'; }
  function typeBlock(c, S) {
    var f = { wealth: S.card.m, love: S.card.l, relation: S.card.j, match: S.card.w, newyear: S.card.s }[c.menu] || S.card.j;
    return '<div class="v29-type"><b class="vt-name">「' + esc(S.card.tag) + '」</b>' +
      '<p class="vt-line">' + esc(f) + '. ' + S.bestP.m + '월에 먼저 움직이고 ' + S.badP.m + '월에는 ' + (c.menu === 'wealth' ? '한 박자 쉬게.' : c.menu === 'match' ? '한 박자 쉬어.' : '한 박자 쉬세요.') + '</p></div>';
  }

  /* wp = 월운 한 달 문장 도우미 (모든 메뉴 공용) */
  var SIP_PLAIN = {
    편재: '들어오는 길이 넓게 열리는 쪽', 정재: '벌어 둔 것을 묶어 두기 좋은 쪽', 식신: '만든 것에 값이 붙는 쪽', 상관: '말이 앞서니 한 번 다듬어야 하는 쪽',
    정관: '맡은 자리에서 신뢰가 쌓이는 쪽', 편관: '압박이 먼저 오니 서두르지 말아야 하는 쪽', 정인: '배우고 받아들이는 쪽', 편인: '혼자 생각이 길어지지 않게 해야 하는 쪽',
    비견: '내 편을 세우기보다 나누는 쪽', 겁재: '새는 곳을 먼저 막아야 하는 쪽'
  };

  /* ============================================================
     4. 재물운 — 산군 선생 (하오체 · 금지: ~요/~죠/~니다/~입니다/~예요/~습니다)
     ============================================================ */
  var W_SAL_BEHAVIOR = {
    도화살: '사람이 먼저 자네 눈에 들어오고, 그 시선이 돈과 기회를 함께 끌고 오네.',
    역마살: '한자리에 오래 앉아 있지 못하게 되네. 옮기고 나가야 돈이 붙는 자리일세.',
    화개살: '혼자 파고드는 자리가 있어 남들이 대충 넘기는 것을 자네는 끝까지 파내는 쪽이네.',
    장성살: '사람들 앞에 세워지는 자리일세. 앞에 서면 책임이 먼저 오고 돈은 뒤에 따라오네.',
    양인살: '끊어야 할 때 한 번에 끊는 결단이 자네 것이네. 그 빠른 결단이 지출에서도 먼저 나가네.',
    홍염살: '눈에 띄는 자리라 사람들이 먼저 알아보네. 그 시선이 자네 지갑도 함께 여니 조심하게.',
    공망: '손에 쥐어도 비어 있는 자리가 하나 있네. 그 자리를 억지로 채우지 말고 비워 둔 채로 다른 길을 보게.',
    귀문관살: '예민한 촉이 깊은 생각으로 번지는 자리라 밤에 혼자 계산이 길어지네. 그 밤의 결제가 제일 위험하네.',
    천라지망: '나가려 하면 걸리는 자리가 하나 있네. 일을 벌일 때는 갈래를 여러 개로 나눠 두게.',
    괴강살: '한번 마음먹으면 뒤를 안 보는 결이라 버는 쪽에서는 밀고 나가지만 한 번 지를 때도 크게 지르네.',
    백호살: '기세가 급해서 한 번에 지나치는 자리라 세일과 한정 문구에 손이 먼저 가는 쪽이네.'
  };
  var W_REL_BEHAVIOR = {
    hap: '이어 주는 자리가 있어 사람과 돈이 한쪽으로 모이는 쪽이네. 다만 모인 자리에만 머물면 다른 길을 못 보네.',
    chung: '부딪히는 자리가 있어 들어온 돈도 한 번 부딪힌 뒤에 남는 쪽이네. 큰 결제일수록 하루 재고 보게.',
    other: '서로 시리는 자리가 있어 밖에서는 조용한데 안에서 새는 돈이 있게 되네. 그 자리부터 적어 보게.'
  };
  function wHit(c, S) {
    return signalScene(c, S).replace(/입니다$/, '이네') + '. 돈도 그 순서로 움직이네. ' + S.bestP.m + '월에 들어온 돈은 그날 묶고, ' + S.badP.m + '월 큰 결제는 하루만 재고 보게.';
  }
  function wFree1(c, S, R) {
    var card = S.card, title = hookTitle(c, 'wealth'), sub = earlySub(c, S);
    R.add(title); R.add(sub);
    var hit = wHit(c, S); R.add(hit);
    var sc1a = '자네는 ' + card.tag + ' 쪽 결이라 ' + card.m + '. 그래서 ' + S.bestP.m + '월에 들어온 돈도 ' + S.badP.m + '월 전에 묶지 않으면 그대로 나가게.';
    R.add(sc1a);
    var sc2a = '통장 잔고를 보기 전에 카드부터 꺼내는 장면이 ' + S.badP.m + '월에 또 나오네. ' + card.w + ' — 그 습관이 돈이 새는 순서일세.';
    R.add(sc2a);
    var cost = '그 대가는 ' + card.tag + ' 쪽으로 벌어 놓고도 ' + S.badP.m + '월 무렵 통장을 열기 전에는 얼마가 남았는지 모르는 것이네.';
    R.add(cost);
    var body =
      typeBlock(c, S) +
      typeTag(card.tag) + hitHead('맞힘 판정', hit) + shareBox(punchLine(c, S)) +
      scenes('찔리는 장면 둘', [
        { k: '돈이 나가는 순간', q: '“이번에도 내가 낼게.”', a: sc1a },
        { k: '통장을 볼 때', q: '“이번 달엔 좀 남았겠지.”', a: sc2a }
      ]) +
      costLine(cost) +
      evToggle(c, '신살·합충을 먼저 보고, 그다음 격국과 60일주 카드로 맞혔네.');
    return v31Ch(1, title, sub, body);
  }
  /* v35 — 부족한 오행(lackKey)을 생활 장면으로 번역한 은행 */
  var W_LACK_SCENE = {
    mok: { t: '시작도 하기 전에 장비부터 사는 버릇', open: '새 일을 시작할 때 자네는 계획보다 장비와 강의부터 사네. 시작이 늦어지는 게 불안해서, 돈으로 먼저 출발한 기분을 사는 것일세.', act: '다음번엔 장비 없이 사흘만 먼저 해 보고, 그래도 계속하면 그때 사게.' },
    hwa: { t: '남들 눈에 띄는 날에만 카드가 빨라지는 버릇', open: '평소엔 아끼다가도 사람들이 보는 날이면 자네 카드가 유난히 빨라지네. 잘사는 모습으로 보이고 싶은 마음이 결제 버튼을 먼저 누르는 것일세.', act: '모임이 있는 날은 나가기 전에 오늘 쓸 금액을 먼저 정하고, 그 금액만 따로 옮겨 두게.' },
    to: { t: '들어온 돈을 한곳에 묶어 두지 못하는 버릇', open: '돈이 들어오면 자네는 생활비와 모을 돈을 한 통장에 섞어 두네. 섞인 돈은 결국 다 쓸 수 있는 돈으로 보여서, 월말이면 남는 게 없게 되네.', act: '들어온 날에 모을 몫부터 다른 통장으로 옮기고, 남은 돈으로만 한 달을 살게.' },
    geum: { t: '끊어야 할 구독을 다음 달로 미루는 버릇', open: '안 쓰는 구독과 자동결제를 자네는 다음 달에 끊겠다며 넘기네. 한 건은 작아도 다섯 건이 모이면 매달 고정으로 새는 돈이 되네.', act: '오늘 자동결제 목록을 열어, 지난 한 달 동안 한 번도 안 쓴 것 하나만 바로 끊게.' },
    su: { t: '놓지 못하고 붙잡다가 한 번에 쓰는 버릇', open: '자네는 한 번 정한 지출을 중간에 바꾸는 걸 어려워하네. 그래서 아끼다가도 한 번 방향이 바뀌면 그동안 참은 것까지 한꺼번에 쓰게 되네.', act: '큰 결제는 장바구니에 넣어 두고 하룻밤만 재운 뒤, 아침에 다시 보게.' }
  };
  function wFree2(c, S, R) {
    var sp = S.sp, card = S.card, lack = W_LACK_SCENE[S.lackKey] || W_LACK_SCENE.to;
    var title = lack.t;
    var sub = card.tag + ' — 벌어도 남지 않는 이유, ' + S.badP.m + '월 전에 막을 것';
    R.add(title); R.add(sub);
    var open = lack.open + ' ' + S.badP.m + '월에는 이 버릇이 더 자주 나오니, 그달 큰 결제는 하루만 미루게.';
    R.add(open);
    var habit;
    if (sp.bi >= 2) habit = '사람들과 밥 먹는 날이면 계산서를 자네가 먼저 집네. 밥값보다 “내가 낼게”라는 말이 먼저 나가는 게 자네 돈이 새는 순서일세.';
    else if (sp.sik >= 2) habit = '새로 만든 것이 있으면 값을 매기기 전에 먼저 나눠 주네. 만든 재주는 있는데 가격표가 늦게 붙어서, 벌어도 손에 남는 게 적네.';
    else if (sp.gwan >= 2) habit = '아끼는 규칙은 잘 세우는데, 한 번 어기면 그날은 아예 놓아 버리네. 규칙이 무너지는 날의 지출이 한 달을 흔드네.';
    else if (sp.jae >= 2) habit = '돈 계산은 빠른데, 들어올 돈까지 미리 써 버리는 날이 있네. 아직 안 들어온 돈을 믿고 결제하면 통장이 먼저 비네.';
    else if (sp.inp >= 2) habit = '배우는 데 쓰는 돈이 유난히 많네. 강의와 책을 사는 속도가 배운 것을 돈으로 바꾸는 속도보다 빠르네.';
    else habit = '특별히 크게 쓰는 날은 없는데, 이름 없는 작은 결제가 자주 쌓이네. 만 원 이하 지출이 모여 월말 잔고를 바꾸네.';
    R.add(habit);
    var rep;
    if (sp.bi >= 2) rep = '카톡으로 “이번엔 내가 쏠게” 보내 놓고 결제 버튼 앞에서 3초 멈추는 장면이 ' + S.bestP.m + '월에도 또 나오게. 그 3초가 아까우면 처음부터 “반반 하자”를 먼저 꺼내게.';
    else if (sp.sik >= 2) rep = '새 일이 보이면 먼저 만들고 값을 매기지 못한 채 넘기는 장면이 ' + S.bestP.m + '월에도 또 나오게. 만든 것 하나에 먼저 값을 적어 보게.';
    else if (sp.gwan >= 2) rep = '나가는 돈을 줄이려고 규칙을 세우지만 ' + S.badP.m + '월에 한 번씩 그 규칙을 스스로 깨는 장면이 반복되네. 규칙은 하나만 남기게.';
    else rep = '통장 잔고를 보지 않고 카드부터 꺼내는 장면이 ' + S.badP.m + '월에도 또 나오게. 그 달에는 통장부터 여는 순서로 바꾸게.';
    R.add(rep);
    var past = S.past.from + '년에서 ' + S.past.to + '년 무렵에도 비슷한 지출이 반복됐을 걸세. 그때 산 것 중 지금도 쓰는 게 몇 개인지 세어 보면, 자네 돈이 어디서 새는지 바로 보이네.';
    R.add(past);
    var body = teacherFig(c, '그림으로 보면 이렇네. 약한 일은 남에게 기대고, 잘하는 일은 혼자 밀어붙이네.') + P(open) +
      '<p class="v29-block-k">' + card.tag + ' — 돈이 새는 장면 셋</p>' +
      U.doList([habit, rep, past]) +
      P(lack.act + ' 아끼는 양을 늘리기보다, 돈이 나가는 순서를 바꾸는 게 먼저일세.') +
      evToggle(c, '지난 십 년 흐름과 지금 반복되는 지출 장면을 겹쳐 보았네.');
    return v31Ch(2, title, sub, body);
  }
  var W_SITU_SCENE = {
    '월급·고정 수입': { k: '월급날 밤', q: '“이번 달은 진짜 아껴야지.”', a: '들어오는 날 밤에 이미 다음 달 지출을 다 정해 두는 쪽이네. 아끼는 게 아니라 순서를 모르는 것일세. 통장을 본 뒤 사흘은 웃고 나흘째부터 카드값이 먼저 말을 걸지.' },
    '부업·N잡': { k: '퇴근 뒤 한 시간', q: '“이거 하면 얼마 남지?”', a: '본업 밖에서 한 번 더 버는 쪽이네. 부업 수입을 생활비와 섞으면 어느 쪽도 남지 않게 되네. 부업으로 번 돈은 통장을 따로 두게.' },
    '사업·자영업': { k: '매출이 들어온 날', q: '“이번 달은 좀 남겠다.”', a: '들어온 것을 다시 판에 넣는 쪽이네. 매출과 남는 돈 사이에 나가는 순서를 종이에 적어 두게. 사업 자금과 생활비를 같은 통장에 두면 경계가 무너지게.' },
    '투자·재테크': { k: '수익이 찍힌 날', q: '“여기 더 넣으면 크겠지.”', a: '돈이 돈을 부르는 쪽을 보는 눈이 있네. 다만 자네는 잃지 않는 선을 먼저 정하는 쪽이 남게. 한 곳에 몰아넣지 말고 감당할 수 있는 금액만 두게.' },
    '빚·대출 상환': { k: '출금 문자가 올 때', q: '“갚고 나면 남는 게 없네.”', a: '나가는 돈이 이미 정해져 있네. 그 돈이 나가는 것이 끝날 때까지 새는 곳 하나만 더 막으면 되네. 갚는 중에도 비상금은 따로 두게.' },
    '고정 소득 없음': { k: '들어오지 않는 달', q: '“다음 달엔 들어오겠지.”', a: '아직 들어올 길이 열리지 않았다는 뜻이네. 고정 수입이 없을수록 ' + '들어오는 달을 기다리기보다 나가는 돈을 먼저 막아야 하네.' }
  };
  function wFree3(c, S, R) {
    var sp = S.sp, card = S.card, situ = S.situ || '지금 형편';
    var title = card.tag + ' — 돈이 나가는 순서';
    var sub = '상황별 반응 세 장면 · ' + situ + ' · ' + card.tag;
    R.add(title); R.add(sub);
    var keys = Object.keys(W_SITU_SCENE);
    var firstKey = situ.split(' · ')[0];
    var scene1 = W_SITU_SCENE[firstKey] || W_SITU_SCENE[keys[Math.abs(c.seed) % keys.length]];
    var a1 = scene1.a + ' 자네는 ' + S.bestP.m + '월에 들어온 돈을 그 달에 다 쓰지 말고 ' + S.badP.m + '월 전에 묶어 두게.';
    R.add(a1);
    var a2, k2, q2;
    if (sp.bi >= 2) { k2 = '카톡으로'; q2 = '“이번엔 내가 쏠게.”'; a2 = '채팅에는 시원하게 보내 놓고 결제 버튼 앞에서 3초 멈추게. 사람 앞에서는 먼저 내겠다고 말하는 버릇이라, 처음부터 “반반 하자”를 꺼내면 그 3초가 사라지네.'; }
    else if (sp.sik >= 2) { k2 = '새 물건을 볼 때'; q2 = '“이거 사면 쓸 데가 있어.”'; a2 = '새것을 보면 먼저 쓸 그림부터 그려지네. 사기 전에 쓸 날을 하루만 적어 보게. 그 날이 없으면 사지 않게.'; }
    else { k2 = '회식·약속'; q2 = '“오늘은 내가 낼게.”'; a2 = '그날은 기분 좋게 쓰고 다음 날 아침에 후회하네. 기분이 돈을 정하게 두면 안 되네. 한 달 사람 몫을 미리 정해 두게.'; }
    R.add(a2);
    var salRel = S.sal ? '사람들 앞에서는 자네 결제가 유난히 빨라지네. 보는 눈이 있을 때 지갑이 먼저 열리는 것일세.' : (S.rel ? '가까운 사람과 엮일수록 돈이 먼저 나가네. 거절 한마디가 늦어지는 만큼 지출이 늘어나는 것일세.' : '평소 습관이 결제 순서에도 그대로 나오네. 통장을 보기 전에 카드부터 꺼내는 순서부터 바꾸게.');
    var a3 = salRel + ' ' + S.badP.m + '월에는 큰 결제를 하루 미루고, ' + S.bestP.m + '월에는 들어온 돈을 먼저 따로 옮겨 두게.';
    R.add(a3);
    var body = typeTag(card.tag) + scenes('상황별 돈이 나가는 순서 세 장면', [
      { k: scene1.k, q: scene1.q, a: a1 },
      { k: k2, q: q2, a: a2 },
      { k: '시기와 순서', q: '“어느 달에 조심해야 하지?”', a: a3 }
    ]) +
      grid([
        ['지금 형편', situ || '적지 않음'],
        ['돈이 새는 순간', (W_LACK_SCENE[S.lackKey] || W_LACK_SCENE.to).t],
        ['일이 풀리는 달', S.bestP.m + '월'],
        ['막히는 달', S.badP.m + '월']
      ]) +
      evToggle(c, '상황 선택은 맞힘으로 치지 않았네. 장면은 원국과 지금 달 흐름으로만 골랐네.');
    return v31Ch(3, title, sub, body);
  }
  function wFree4(c, S, R) {
    var card = S.card, dir = S.dir;
    var title = S.bestP.m + '월에 열리고 ' + S.badP.m + '월에 닫히는 달';
    var sub = card.tag + ' — 좋은 달·조심할 달·질문 방향·오늘 할 일·목차';
    R.add(title); R.add(sub);
    var months = '자네 돈은 ' + ym(S.best) + '에 가장 크게 들어오고, ' + ym(S.g2) + '에 한 번 더 들어오네. 조심할 달은 ' + ym(S.bad) + '일세. 그 달은 벌기보다 메우는 달이라 큰 결제를 몸에 큰일처럼 피하게.';
    R.add(months);
    var dirLine = '질문 「' + dir.q + '」에 대한 방향은 「' + dir.label + '」일세. ' + dir.reason;
    R.add(dirLine);
    var tg1 = '오늘 ' + S.badP.m + '월 카드 명세서를 열어 이름 없는 지출 한 줄에 동그라미를 치게.';
    var tg2 = '오늘 ' + c.name + ' 님 자동이체 목록 세 개만 적고 그중 하나를 끊을 날짜를 정하게.';
    var tg3 = '오늘 자네가 만든 것 하나에 값을 붙여 적어 두게.';
    R.add(tg1); R.add(tg2); R.add(tg3);
    var body = typeTag(card.tag) +
      '<div class="v31-goodbad"><div><span>가장 좋은 달</span><b>' + ym(S.best) + '</b></div><div><span>조심할 달</span><b>' + ym(S.bad) + '</b></div></div>' +
      P(months) +
      hitHead('질문 방향', dirLine) +
      listBlock('오늘 할 일 세 줄', [tg1, tg2, tg3]) +
      tocBlock(c, 'wealth', R) +
      evToggle(c, '달의 문은 월운을 일지에 대조했고, 방향은 질문의 종류와 원국의 합·충을 함께 보았네.');
    return v31Ch(4, title, sub, body);
  }
  /* ---- 재물 유료 05~12 ---- */
  function wLeakBank(c, S) {
    return [
      { k: '한 번에 크게 지르는 돈', sc: (S.sal && /양인|백호|괴강|홍염/.test(S.sal.name) ? 30 : 6) + S.sp.sik * 4 + (S.card.name ? 0 : 0), d: S.tag + ' 쪽인 자네는 기분이 오르면 손이 먼저 나가네. 지난번에도 ' + S.bestP.m + '월에 한 번 크게 질렀고 그 결제가 다음 달 카드값으로 돌아왔을 걸세. 넘으면 다음 달로 미루는 선을 하나 정하게.' },
      { k: '이름 없는 지출', sc: 18 + S.sp.sik * 2, d: '오천 원, 만 원이 이름 없이 나가는 자리일세. 한 달에 스무 번을 넘기면 ' + S.tag + ' 쪽 통장은 늘 제자리일세. 지난달 명세서에서 이름 없는 줄 세 개에만 동그라미를 치게.' },
      { k: '자동결제와 구독', sc: 16 + S.sp.gwan * 2, d: '이건 새는 게 아니라 이미 샌 것이네. ' + c.name + ' 님 명세서에 자동으로 빠진 항목이 두세 개는 있을 것이네. 그중 하나만 끊어도 ' + S.badP.m + '월이 가벼워지네.' },
      { k: '사람에게 나가는 돈', sc: (S.sp.bi >= 2 ? 34 : S.sp.bi * 7) + (S.sal && S.sal.name === '도화살' ? 8 : 0), d: S.sp.bi >= 2 ? '사람이 돈보다 앞서는 쪽이라 밥값과 경조사가 통장에서 제일 먼저 나가네. 한 달 사람 몫을 정해 그 돈만 쓰게.' : '큰돈은 아니지만 밥값과 선물이 ' + S.bestP.m + '월에 몰려 나가네. 사람 몫을 정해 두면 그 안에서 다 해결되네.' },
      { k: '할부와 다음 달의 나', sc: 14 + S.sp.jae * 3, d: '이번 달 통장은 버티지만 다음 달의 자네가 먼저 지치게. ' + S.tag + ' 쪽은 쓸 때보다 갚을 때 더 오래 후회하네. 할부는 두 번까지만 쓰게.' },
      { k: '밤의 결제', sc: (S.sal && S.sal.name === '귀문관살' ? 30 : 5) + S.sp.inp * 2, d: '밤 열한 시가 넘어 결제한 내역은 아침에 보면 대개 후회로 남네. ' + S.tag + ' 쪽은 밤에 생각이 길어지는 결이라, 그 시간에는 결제 버튼을 누르지 말게.' },
      { k: '경조사와 선물', sc: 10 + S.sp.bi * 3, d: '경조사는 피할 수 없지만 금액은 정할 수 있네. ' + c.name + ' 님이 정해 둔 경조사 한도를 미리 적어 두면 ' + S.badP.m + '월에도 통장이 흔들리지 않네.' },
      { k: '한곳에 몰아넣는 돈', sc: (S.rel && S.rel.pol === 'chung' ? 26 : 4) + S.sp.jae, d: '한 곳에 다 걸면 한 번에 다 잃게. ' + S.tag + ' 쪽은 한 우물이 마르면 답이 없는 결이라, 들어오는 길을 두 갈래로 나눠 두게.' }
    ].sort(function (a, b) { return b.sc - a.sc; }).slice(0, 3);
  }
  function wMonthMsg(x, c, S) {
    var kind = (x.hit && x.hit.hap && x.hit.hap.length) ? 'hap' : (x.hit && x.hit.chung && x.hit.chung.length) ? 'chung' : (x.hit && x.hit.other && x.hit.other.length) ? 'other' : 'plain';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '일이 활짝 풀리는 달일세. 들어온 것은 이달에 묶어 두게.', chung: '돈은 도는데 부딪히는 달일세. 큰 결제는 미루게.', other: '돈은 도는데 흔들리는 달일세. 나가는 돈부터 좁히게.', plain: '돈이 도는 달일세. 새 수입을 여기에 맞추게.' },
      mid: { hap: '잔잔히 도는 달일세. 나가는 돈부터 좁히게.', chung: '말과 돈이 어긋나기 쉬운 달일세. 계약은 한 번 더 보게.', other: '작게 흔들리는 달일세. 구독부터 점검하게.', plain: '무난한 달일세. 새로 벌이기보다 지키는 쪽이 남네.' },
      lo: { hap: '밖은 조용한데 안에서 새는 달일세. 자동결제를 점검하게.', chung: '메우는 달일세. 큰 결제를 몰아넣지 말게.', other: '버티는 달일세. 지출을 적어 보게.', plain: '버티는 달일세. 통장을 열어 보지 않으면 새는 줄 모르네.' }
    }[band][kind];
    return x.m + '월(' + x.score + ')은 ' + lead.replace(/\.$/, '') + ' — 이 달은 ' + (SIP_PLAIN[x.sipseong] || '무난한 흐름') + '일세.';
  }
  function wPaidChapters(c, S, R) {
    var sp = S.sp, card = S.card, out = [];
    /* 05 */
    var leaks = wLeakBank(c, S);
    var t5 = '새는 구멍 세 곳', s5 = S.tag + ' 쪽인 자네 통장에서 먼저 새는 세 자리';
    R.add(t5); R.add(s5);
    var v5 = '자네 돈은 버는 쪽이 아니라 나가는 순서에서 새네. ' + S.tag + ' 쪽 결에 ' + S.lack + ' 자리가 비어 있어, 그 자리를 채우는 지출이 먼저 나가게.';
    var c1 = '오늘 ' + S.badP.m + '월 명세서에서 이름 없는 지출 하나에 동그라미를 치게.';
    var c2 = '오늘 자동결제 목록을 세 개만 적고 그중 하나를 오늘 끊게.';
    var c3 = '제일 큰 구멍 하나에 한도를 정하고 넘으면 다음 달로 미루게.';
    R.add(v5); R.add(c1); R.add(c2); R.add(c3);
    out.push(v31Ch(5, t5, s5,
      sumBox([
        v5,
        '구멍은 셋이오. ' + leaks.map(function (l) { return l.k; }).join(', ') + '일세.',
        '셋 다 막으려 하지 말고 제일 큰 것 하나만 막게. 그것만으로 ' + S.bestP.m + '월에 모은 돈이 남네.'
      ], '3줄 요약') +
      '<ol class="v29-top3">' + leaks.map(function (l, i) { return '<li><span class="t3-no">' + (i + 1) + '</span><div><b>' + l.k + '</b><p>' + l.d + '</p></div></li>'; }).join('') + '</ol>' +
      listBlock('통장 잠금 세 줄', [c1, c2, c3]) +
      P(ym(S.bad) + ' 무렵은 메우는 달일세. 그 달에는 큰 결제를 몰아넣지 말게. 미뤄 두면 ' + ym(S.g2) + '에 일이 풀릴 때 그 돈이 그대로 남아 있네.') +
      shareBox('돈은 버는 재주보다 막는 순서가 먼저일세.') +
      evToggle(c, '십성 개수·신강도·합충·월운을 겹쳐 나가는 순서를 세 자리로 추렸네.')));
    /* 06 */
    var way = S.sp.sik >= 2 ? '만들어서 파는' : S.sp.jae >= 2 ? '사고팔아 남기는' : S.sp.gwan >= 2 ? '맡은 자리에서 받아 내는' : S.sp.inp >= 2 ? '배워서 값 받는' : S.sp.bi >= 2 ? '사람을 통해 들어오는' : '한 우물에서 꺼내는';
    var t6 = '버는 재주', s6 = card.tag + ' 쪽은 ' + way + ' 재주로 벌게';
    R.add(t6); R.add(s6);
    var v6 = '자네는 ' + way + ' 쪽으로 벌어오. ' + S.gyeok + ' 결이 ' + S.season + '에 서 있어, 그 재주를 안 꺼내면 돈이 안 붙네.';
    var p1 = '일할 때: ' + card.j + ' — 맡은 것을 손에 쥐고 놓지 않네. ' + S.gyeok + ' 결이라 남들이 대충 넘기는 자리에서 값이 붙네.';
    var p2 = '값을 붙일 때: ' + (sp.sik >= 2 ? '만든 것에 값을 붙일 줄 아네. 다만 너무 낮게 부르는 게 흠일세. ' + card.tag + ' 재주에 맞는 값을 먼저 적어 두게.' : '값을 붙이는 데 시간이 걸리네. 재주는 있지만 말로 값을 못 해서 남이 정한 값에 팔리네. 오늘 만든 것 하나에 값을 적어 보게.');
    var p3 = '돈이 붙을 때: ' + (c.pro.singang.level === '신강' ? '혼자 밀어붙이는 일에서 돈이 붙네. 다만 다 혼자 하려 들면 오래 못 가네.' : c.pro.singang.level === '신약' ? '혼자 다 하면 금방 지치네. 나눠 맡기는 자리에서 돈이 붙네.' : '혼자와 함께 사이의 비중을 반반으로 두면 돈이 오래 남네.');
    var trap = '함정은 ' + (sp.jae === 0 ? '돈을 쥐는 자리가 비어 있어 번 재주가 있어도 손에 안 남는다는 것이네. 한 번 들어온 것을 묶어 두는 규칙이 먼저일세.' : sp.bi >= 2 ? '사람에게 먼저 나가는 결이라 재주로 번 돈이 사람 쪽으로 샌다는 것이네.' : sp.inp >= 2 ? '배우는 데 오래 걸려 팔 시간이 없어진다는 것이네. 배운 것 하나만 먼저 꺼내 팔게.' : '재주를 한 곳에만 쓰면 그 우물이 마를 때 답이 없다는 것이네.');
    R.add(v6); R.add(p1); R.add(p2); R.add(p3); R.add(trap);
    out.push(v31Ch(6, t6, s6,
      P(v6) +
      scenes('그 재주가 나오는 세 장면', [
        { k: '일할 때', q: '“이거 내가 해 볼게.”', a: p1 },
        { k: '값을 붙일 때', q: '“이 정도면 얼마지?”', a: p2 },
        { k: '돈이 붙을 때', q: '“이게 남는 건가?”', a: p3 }
      ]) +
      P(trap) +
      listBlock('오늘 해 볼 세 가지', [
        '재주를 한 문장으로 말하고 그 문장에 값을 붙여 적게.',
        S.g2P.m + '월에 그 값을 실제로 한 번 받아 보게.',
        '판 것이 생기면 ' + c.name + ' 님 수첩에 적게. 적는 것만으로 남는 재주가 보이네.'
      ]) +
      P(ym(S.g2) + ' 무렵이 두 번째 돈줄일세. 그 전에는 판을 넓히지 말고 ' + card.tag + ' 쪽 한 우물을 깊게 파게.') +
      shareBox('버는 재주는 타고나는 게 아니라 어느 자리에 쓰느냐로 정해지네.') +
      evToggle(c, '격국·십성 세력·신강도로 버는 방식을 골랐네.')));
    /* 07 */
    var rows = (c.win.list || []).map(function (x) { return { m: x.m, score: x.score, msg: wMonthMsg(x, c, S) }; });
    var t7 = '돈이 들어오는 달', s7 = S.bestP.m + '월에 크게 열리고 ' + S.badP.m + '월에 막히네';
    R.add(t7); R.add(s7);
    var v7 = '돈은 달마다 다르게 오네. ' + S.tag + ' 쪽인 자네는 ' + ym(S.best) + '에 가장 크게 열리고 ' + ym(S.g2) + '에 한 번 더 열리네. 계약과 결제는 열린 달로 미루면 결과가 다르네.';
    R.add(v7);
    out.push(v31Ch(7, t7, s7,
      P(v7) + monthTable(rows) +
      '<p class="tl-cap">오른쪽 숫자는 그 달의 돈 흐름이오(100 기준). 64 위면 일이 풀린 달, 48 아래면 메우는 달일세.</p>' +
      tl2([
        { when: ym(S.best), what: '가장 크게 열리는 달일세. ' + c.name + ' 님이 들어온 것을 이달에 묶어 두게.', key: true },
        { when: ym(S.g2), what: '두 번째 돈줄일세. 새 수입을 시작하기에 좋은 달이오.', key: false },
        { when: ym(S.bad), what: '메우는 달일세. 큰 결제와 새 지출은 여기까지 미루게.', key: false }
      ]) +
      P('조심할 달은 ' + ym(S.bad) + '이네. 나쁜 달이 아니라 결정을 미루면 오히려 남는 달일세. 자네 사주는 한 번에 크게 들어오는 쪽이 아니라 작게 여러 번 들어와 남는 쪽이라, ' + S.bestP.m + '월에 들어온 돈을 ' + S.badP.m + '월 전에 쓰지 않는 것이 제일 중요하네.') +
      shareBox('돈은 달을 보고 들어오게 해야 남네. 일이 풀린 달에 받고 닫힌 달에 버티게.') +
      evToggle(c, '2027년 열두 달의 월운을 일지에 대조해 정리했네.')));
    /* 08 */
    var r8 = [
      { k: '보증', q: '“내가 보증 서 줄게.”', a: '자네 사주는 사람에게 먼저 미안해하는 쪽이라 보증을 서고 나서 혼자 갚게 되네. 보증은 돈이 아니라 그 사람의 빚을 자네 이름으로 옮기는 일이오. 거절할 때는 짧게 말하게. “지금은 내 이름 걸 수 없는 형편이오.”' },
      { k: '동업', q: '“우리 사이에 무슨 종이가 필요해?”', a: '말로 한 약속은 자네 기억에만 남고 그 기억이 자네를 가난하게 만드네. 지분, 몫, 나가는 순서를 종이에 적게. 종이가 아니라 밑천을 지키는 일이오.' },
      { k: '한 곳에 전부', q: '“이번 한 번에 다 걸어 보자.”', a: S.tag + ' 쪽은 한 우물이 마르면 답이 없네. 어디에 넣든 한 곳에 전부 걸지 말게. 특정 상품을 권하는 건 내 일이 아니오. 잃지 않는 선을 짚는 것까지가 내 일이네.' },
      { k: '급한 제안', q: '“오늘 안에 결정하면 좋겠어.”', a: S.rel && S.rel.pol === 'chung' ? '자네 사주에는 ' + REL_META[S.rel.kind].plain + '가 있어 급하게 오는 제안에 먼저 부딪히게. 하루만 재고 보게.' : '급하게 오는 제안은 대개 그 사람이 급한 쪽이오. ' + c.name + ' 님은 하루만 재고 보게.' }
    ].sort(function (a, b) { return (b.k.length) - (a.k.length); });
    var t8 = '크게 잃는 자리', s8 = card.tag + ' 쪽이 크게 잃는 자리 셋';
    R.add(t8); R.add(s8);
    out.push(v31Ch(8, t8, s8,
      P('크게 잃는 자리는 시장이 아니라 사람과 계약 사이에 있네. ' + (sp.bi >= 2 ? '사람에게 먼저 쓰는 결이라 이익보다 잃으면 얼마인지를 먼저 적어 보게.' : '결정을 혼자 하는 편이라 확인할 사람이 하나쯤 필요하네. 그 한 사람이 제일 값싼 보험이네.')) +
      scenes('잃는 장면 셋', r8.slice(0, 3)) +
      listBlock('선을 긋는 세 가지', [
        '보증은 서지 말고 거절하는 한 문장을 미리 정해 두게.',
        '동업은 문서로 적게. 지분과 몫과 나가는 순서를 적게.',
        '잃으면 얼마인지 먼저 숫자로 적게. ' + c.age + '세인 지금 그 숫자가 감당이 안 되면 하지 말게.'
      ]) +
      P(ym(S.bad) + ' 무렵에 큰 결정이 사람을 통해 들어오네. 그때 들어온 제안은 하루 재고 보게. 하루를 재면 대개 안 해도 되는 일이네.') +
      shareBox('큰돈을 잃는 자리는 늘 사람과 계약 사이에 있네. 셋 중 하나만 적어도 반은 지키네.') +
      evToggle(c, '비겁·재성·관성 개수와 원국 안의 부딪힘을 함께 보았네.')));
    /* 09 */
    var t9 = '두 번째 통장', s9 = card.tag + ' 쪽 두 번째 통장의 씨앗';
    R.add(t9); R.add(s9);
    out.push(v31Ch(9, t9, s9,
      P('두 번째 통장은 새로 배워서가 아니라 이미 하는 것을 한 번 더 꺼내 파는 데서 나오네. ' + card.tag + ' 쪽인 자네는 ' + way + ' 재주를 남는 시간에 한 번 더 쓰면 되네.') +
      scenes('부업이 붙는 장면과 접히는 장면', [
        { k: '붙을 때', q: '“퇴근하고 한 시간만 해 볼까.”', a: (sp.sik >= 2 ? '만드는 데 익숙한 쪽이라 남는 시간에 만든 것이 값이 붙네. 다만 생활을 갈아 넣으면 한 달도 못 가네.' : sp.inp >= 2 ? '배운 것을 정리해 가르치는 쪽이 잘 맞네. 한 사람에게 한 번 배달해 본 날이 첫 수입일세.' : sp.gwan >= 2 ? '맡은 일을 대신 정리해 주고 값을 받는 쪽이 맞네. 정리하는 솜씨가 값이오.' : '사고파는 사이에서 남기는 쪽이 맞네. 적은 수량으로 한 번 돌려 보게.') + ' ' + c.name + ' 님은 첫 수입 날짜를 적어 두게.' },
        { k: '접을 때', q: '“벌써 석 달인데…”', a: '석 달 동안 한 달에 한 번도 값이 붙지 않으면 접게. 부업은 생활을 갈아 넣는 일이 아니라 남는 시간에 하는 일이어야 오래 가네. ' + S.tag + ' 쪽은 특히 생활 시간을 지키게.' },
        { k: '지킬 때', q: '“이 돈 쓰면 안 되지.”', a: '부업으로 번 돈은 첫 석 달은 쓰지 말고 따로 두게. 그 돈이 세 번째 통장이 되면 일이 아니라 재주가 되네.' }
      ]) +
      grid([
        ['재주', way],
        ['시작할 달', S.g2P.m + '월'],
        ['확인할 것', '한 달에 한 번 값이 붙었는지'],
        ['접을 기준', '석 달 동안 그대로면 접게']
      ]) +
      P('시작은 ' + ym(S.g2) + '을 넘기지 말게. 그 뒤에 시작하면 생활이 먼저 흔들리네.') +
      shareBox('부업은 새로 배우는 일이 아니라 이미 하는 재주를 한 번 더 꺼내 파는 일이네.') +
      evToggle(c, '식상·재성·인성의 분포와 격국으로 부업의 씨앗을 골랐네.')));
    /* 10 */
    var t10 = '사람에게 쓰는 돈', s10 = sp.bi >= sp.jae ? '사람이 돈보다 앞서는 자리' : '돈이 사람보다 앞서는 자리';
    R.add(t10); R.add(s10);
    out.push(v31Ch(10, t10, s10,
      P('비슷한 자리에서 사람에게 쓰는 돈이 자네 통장을 먼저 흔드네. ' + (sp.bi > sp.jae ? '사람이 돈보다 앞서 ' + card.tag + ' 쪽은 정이 먼저 가고 계산이 늦네. 좋은 성격인데 통장에는 안 좋네.' : sp.bi < sp.jae ? '돈이 사람보다 앞서 ' + card.tag + ' 쪽은 사람을 셈으로 보게 되네. 통장에는 좋은데 관계에서 값이 붙네.' : '사람과 돈이 비슷하게 걸려 있어 둘을 같이 잃는 자리가 생기네.') + ' 어느 쪽이든 정해 두면 새지 않네.') +
      scenes('사람에게 돈이 나가는 장면', [
        { k: '밥값', q: '“이번엔 내가 낼게.”', a: '한 번 내면 그 다음도 내게 되네. 어느 날 “요즘 좀 부담스럽다”고 말하면 그 말이 큰 사건이 되지. 밥값은 번갈아 내게. ' + c.name + ' 님이 먼저 정하면 관계도 통장도 남네.' },
        { k: '빌려주는 돈', q: '“한 달만 쓸게.”', a: '빌려주는 돈은 선물로 보내게. 돌아올 기대를 붙이면 돈도 관계도 같이 새네. ' + S.tag + ' 쪽은 잊을 수 있는 금액만 빌려주게.' },
        { k: '가족에게 쓰는 돈', q: '“부모님이라면 어쩔 수 없지.”', a: '가족에게 쓰는 돈은 정해 두기 어렵네. 그래도 전에 가족 몫을 정해 두게. 정하지 않으면 자네가 제일 뒤에 서게 되네.' }
      ]) +
      listBlock('사람 몫을 정하는 세 줄', [
        '한 달 사람 몫을 정하고 그 돈은 따로 두게.',
        '빌려줄 때는 잊을 수 있는 금액만 빌려주게.',
        '밥값은 번갈아 내게. 한 번 정하면 그게 규칙이 되네.'
      ]) +
      P('거절하는 문장도 미리 정해 두게. “지금은 내가 내는 차례라서 오늘은 반반 하자”처럼 사실만 짧게 말하게. 미안하다는 말을 길게 붙이면 그 문장이 작아지네. ' + S.badP.m + '월에는 특히 사람 앞에서 지갑을 먼저 열지 말게.') +
      shareBox('사람에게 쓰는 돈도 정해 두면 재주가 되네. 안 정하면 그냥 새네.') +
      evToggle(c, '비겁과 재성의 세력을 견주어 사람과 돈의 순서를 보았네.')));
    /* 11 */
    var dwIdx = currentDwIdx(c);
    var dwList = c.dw.list;
    var cur = dwList[dwIdx], nxt = dwList[Math.min(dwIdx + 1, dwList.length - 1)];
    var relCur = E.relation(c.meEl, cur.el), relNext = E.relation(c.meEl, nxt.el);
    var relPlain = {
      iget: '사람과 돈이 들어오는 십 년', igive: '대주며 지치는 십 년', ipress: '본인이 눌러야 하는 십 년',
      press: '눌리는 십 년이라 속도를 줄여야 하는 십 년', same: '같은 결이 겹쳐 하나를 바꿔야 하는 십 년'
    };
    var t11 = '10년마다 바뀌는 판', s11 = c.age + '세 ' + S.tag + ' 쪽 판이 바뀌는 때';
    R.add(t11); R.add(s11);
    out.push(v31Ch(11, t11, s11,
      tl2([
        { when: '지금 · ' + c.age + '세', what: relPlain[relCur] + '일세. ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 이어지네.', key: true },
        { when: c.dwNextAge + '세', what: relPlain[relNext] + '가 열리네. 지금 판과 ' + (relCur === relNext ? '성향이 같아 바뀌는 건 판이 아니라 자네 하는 일이네.' : '성향이 달라 사람 보는 눈도 함께 바뀌네.'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '이 시기에 가장 크게 들어오네. 그때까지 쥔 것을 지키게.', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '이 시기에는 새로 벌이지 말고 버티게. 버티는 것도 수익일세.', key: false }
      ]) +
      U.energyChart(c) +
      P('지금 판은 ' + c.age + '세 ' + S.tag + ' 쪽에 ' + relPlain[relCur] + '일세. 다음 판은 ' + c.dwNextAge + '세에 열리고 ' + relPlain[relNext] + '일세.',
        '판이 바뀌면 버는 방식도 바뀌네. ' + c.dwNextAge + '세까지는 새 일보다 쥔 것을 지키게. 지금 판에서 벌어 놓은 것이 다음 판의 밑천이 되네.',
        '고점은 ' + c.peakAge + '세, 저점은 ' + c.lowAge + '세일세. 고점에는 받고 저점에는 버티게.') +
      shareBox('판이 바뀌면 버는 방식도 바뀌네. 옮길 사람과 버릴 것을 먼저 정하게.') +
      evToggle(c, '대운을 일간과 대조해 십 년마다 바뀌는 흐름을 보았네.')));
    /* 12 */
    var t12 = '마지막 한마디', s12 = '산군의 당부';
    R.add(t12); R.add(s12);
    out.push(v31Ch(12, t12, s12,
      sumBox([
        S.tag + ' 쪽인 자네 돈은 버는 재주보다 막는 순서에서 남네. 제일 큰 구멍 하나만 먼저 막게.',
        ym(S.best) + '에 일이 풀리네. 그때 받은 것을 ' + ym(S.bad) + ' 전에 묶어 두게.',
        '사람에게 쓰는 돈은 정해 두게. 정하지 않으면 그 사람이 정하게 되네.'
      ], '3줄 요약') +
      pull(v31Pull(c, S)) +
      P(ym(S.best) + '에 일이 풀리네. 다만 그 자리에 설 사람은 자네가 정하게.',
        ym(S.bad) + ' 무렵에는 큰 결제를 하지 말게. 그달은 벌기보다 메우는 달일세.',
        '여기까지가 내가 잰 전부일세. 남은 것은 ' + c.name + ' 님이 통장을 여는 일이네.') +
      shareBox('돈은 버는 재주보다 막는 재주가 먼저일세.') +
      evToggle(c, '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이네.')));
    return out;
  }

  /* ============================================================
     5. 연애운 — 도화 낭자 (존댓말 ~요/~죠 + 장마다 반말 펀치 한 줄 · 호칭 도련님/아가씨 · '당신' 금지)
     ============================================================ */
  function lCall(c) { return c && c.gender === 'm' ? '도련님' : '아가씨'; }
  var L_SAL_BEHAVIOR = {
    도화살: '사람의 눈이 먼저 닿는 자리라, 마음이 움직이기 전에 시선부터 끌려요.',
    홍염살: '눈에 띄는 자리라 누가 먼저 알아보는 일이 잦아요. 그 시선을 다 인연으로 받지는 마세요.',
    화개살: '혼자 깊이 파고드는 자리라, 좋아하는 마음을 밤에 혼자 키우는 쪽이에요.',
    귀문관살: '예민한 촉이 깊은 생각으로 번지는 자리라, 한 사람의 말을 몇 번이고 다시 해석해요.',
    역마살: '멈춰 있기보다 움직이는 자리에서 인연이 먼저 와요.',
    공망: '손에 쥐어도 비어 있는 자리라, 답을 받아도 마음이 채워지지 않는 순간이 있어요.',
    양인살: '끊어야 할 때 한 번에 끊는 결단이 마음에도 먼저 나와요.',
    천라지망: '나가려 하면 걸리는 자리라, 마음은 있는데 말문이 막히는 때가 있어요.',
    장성살: '사람들 앞에 서는 자리라 시선을 받지만, 정작 마음은 뒤에서 감춰요.',
    백호살: '기세가 급해 마음이 먼저 달아올라요. 그 속도를 상대가 못 따라올 때가 있어요.',
    괴강살: '한 번 마음을 주면 뒤를 안 보는 결이라, 상처도 깊게 남아요.'
  };
  var L_REL_BEHAVIOR = {
    hap: '이어 주는 자리가 있어 마음이 한 번 붙으면 오래 이어져요.',
    chung: '부딪히는 자리가 있어 끌리면서도 같은 곳에서 자꾸 부딪혀요.',
    other: '서로 시리는 자리가 있어 가까울수록 서운함이 먼저 올라와요.'
  };
  function lHit(c, S) {
    return lCall(c) + ', ' + signalScene(c, S) + '. 마음도 그 순서로 움직여요. ' + S.bestP.m + '월에는 한 번은 먼저 말하고, ' + S.badP.m + '월 밤에는 긴 문자를 보내지 마세요.';
  }
  /* v35 — 부족한 오행(lackKey)을 생활 장면으로 번역한 은행 */
  var L_LACK_SCENE = {
    mok: { t: '먼저 연락해 주는 사람에게 유난히 약한 이유', open: '먼저 다가와 주는 사람 앞에서는 마음이 유난히 빨리 열려요. 내가 시작하는 게 서툴러서, 먼저 손 내미는 사람이 실제보다 더 크게 보이는 거예요.', act: '다음번엔 먼저 연락해 준 고마움과, 그 사람을 정말 좋아하는 마음을 따로 적어 봐요. 둘은 다른 거예요.' },
    hwa: { t: '“좋아해”를 먼저 말해 주는 사람에게 약한 이유', open: '좋아한다는 말을 듣는 날이면 그 사람 단점이 잘 안 보여요. 내 마음을 말로 꺼내는 게 서툴러서, 대신 말해 주는 사람에게 마음이 먼저 기우는 거예요.', act: '확인받고 싶은 날일수록 답장을 바로 보내지 말고, 내 마음을 한 문장으로 먼저 적어 봐요.' },
    to: { t: '매일 같은 시간에 연락하는 사람에게 마음이 가는 이유', open: '매일 같은 시간에 안부가 오는 사람 앞에서는 마음이 금방 편해져요. 관계가 흔들릴까 봐 불안한 만큼, 꾸준한 연락이 사랑보다 크게 느껴지는 거예요.', act: '연락이 꾸준한지와, 만났을 때 내가 편한지를 따로 봐요. 꾸준함만으로 오래 가지는 않아요.' },
    geum: { t: '애매한 관계를 먼저 끊어 주는 사람에게 끌리는 이유', open: '애매하게 끄는 관계를 스스로 정리하는 게 어려워요. 그래서 분명하게 선을 긋는 사람을 보면, 그 단호함까지 매력으로 보이는 거예요.', act: '상대가 정리해 주길 기다리지 말고, 내가 원하는 답을 날짜까지 정해서 물어봐요.' },
    su: { t: '답을 재촉하지 않는 사람 앞에서만 편해지는 이유', open: '답장이 늦으면 혼자 결론부터 내는 편이에요. 그래서 재촉하지 않고 기다려 주는 사람 앞에서는, 그 여유까지 사랑으로 느껴지는 거예요.', act: '답이 늦은 날에는 휴대폰을 다른 방에 두고 한 시간만 내 일을 해요. 기다림을 연습하는 거예요.' }
  };
  function lFree1(c, S, R) {
    var call = lCall(c), card = S.card, title = hookTitle(c, 'love'), sub = earlySub(c, S);
    R.add(title); R.add(sub);
    var hit = lHit(c, S); R.add(hit);
    var sc1 = call + ', 좋아하면 먼저 보는 게 그 사람 온도예요. ' + card.tag + ' 쪽인 분은 ' + card.l + '. 그래서 ' + S.bestP.m + '월에 마음이 움직여도 말은 ' + S.badP.m + '월까지 아껴 두는 쪽이 편해요.';
    var sc2 = '답장이 짧아진 날 밤에 소설 세 편 쓰고, 아침에 “바빴어?” 한 줄을 지웠다 다시 쓰는 장면이 ' + S.badP.m + '월에 또 나와요. ' + card.w + ' — 그게 연애에서 제일 먼저 고칠 순서예요.';
    var cost = '그 대가는 마음을 먼저 주고도 확인은 못 받아 혼자 밤을 새우는 거예요. 어머, 그 정도는 본인이 더 잘 알겠죠.';
    R.add(sc1); R.add(sc2); R.add(cost);
    var body =
      typeBlock(c, S) +
      typeTag(card.tag) + hitHead('맞힘 판정', hit) + shareBox(punchLine(c, S)) +
      scenes('찔리는 장면 둘', [
        { k: '읽음 표시', q: '“읽음 두 시간.”', a: sc1 },
        { k: '그 말 뒤에', q: '“좋아하면 뭘 먼저 봐요?”', a: sc2 }
      ]) + costLine(cost) +
      evToggle(c, '신살과 합충을 먼저 보고, 격국과 60일주 카드로 마음을 맞혔어요.');
    return v31Ch(1, title, sub, body);
  }
  function lFree2(c, S, R) {
    var sp = S.sp, card = S.card, call = lCall(c), lack = L_LACK_SCENE[S.lackKey] || L_LACK_SCENE.to;
    var title = lack.t;
    var sub = card.tag + ' — 끌리는 사람에게 공통으로 있는 한 가지';
    R.add(title); R.add(sub);
    var open = call + ', ' + lack.open;
    var habit = sp.sik >= 2 ? '마음이 움직이면 연락부터 빨라져요. 확인받지 못한 서운함이 쌓이면, 짧은 답장 하나에도 밤새 의미를 붙이게 돼요.'
      : sp.gwan >= 2 ? '좋아해도 티를 끝까지 안 내요. 상대가 먼저 알아주길 기다리다가, 정작 기회는 다른 사람에게 넘어가는 장면이 반복돼요.'
      : sp.inp >= 2 ? '상대가 힘들다고 하면 내 하루를 다 내줘요. 챙겨 주는 건 잘하는데, 내가 힘들 때는 말 한마디를 못 꺼내요.'
      : '먼저 연락하지 않겠다고 다짐하고도 새벽에 휴대폰을 다시 봐요. 마음과 행동이 따로 노는 게 제일 지치는 부분이에요.';
    var rep = (sp.sik >= 2 ? '답장이 짧아진 날 밤에 소설을 세 편 쓰고, 아침에 “바빴어?” 한 줄을 지우고 다시 쓰는 장면이 ' : sp.inp >= 2 ? '상대가 조금만 힘들다고 하면 내 하루를 다 내주고, 정작 나는 아무에게도 말 못 하는 장면이 ' : '먼저 연락 안 하겠다고 다짐하고 새벽 두 시에 지우개질하는 장면이 ') + S.bestP.m + '월에도 또 나와요. 그 장면이 나오면 손을 멈추고 하루만 재 봐요.';
    var past = S.past.from + '년에서 ' + S.past.to + '년 무렵에도 마음을 먼저 주고 혼자 정리한 일이 있었을 거예요. 그때와 지금, 상대가 아니라 내 반응이 같은지 봐요.';
    R.add(open); R.add(habit); R.add(rep); R.add(past);
    var body = teacherFig(c, '그림으로 보면 이래요. 약한 일은 남에게 기대고, 잘하는 일은 혼자 밀어붙여요.') + P(open) +
      '<p class="v29-block-k">' + card.tag + ' — 마음이 기우는 장면 셋</p>' +
      U.doList([habit, rep, past]) +
      P(lack.act + ' ' + call + ', 끌리는 이유를 알면 덜 흔들려요. 어머, 그 정도는 이제 아시겠죠.') +
      evToggle(c, '지난 십 년 흐름과 지금 반복되는 연락 장면을 겹쳐 보았어요.');
    return v31Ch(2, title, sub, body);
  }
  function lFree3(c, S, R) {
    var card = S.card, call = lCall(c), stage = S.situ || '지금 단계';
    var title = card.tag + ' — 마음이 움직이는 세 장면';
    var sub = '상황별 반응 세 장면 · ' + stage + ' · ' + card.tag;
    R.add(title); R.add(sub);
    var a1 = call + ', 지금 단계는 ' + stage + '이에요. ' + (c.situ && c.situ.stage === 0 ? '혼자 보내는 시간을 먼저 채워야 새 사람이 들어와요. 서두르면 오히려 마음이 닫힌다는 걸 기억해요.' : c.situ && c.situ.stage === 1 ? '좋아하는 마음은 보이되 먼저 다가가는 건 한 번까지만 해요. ' + S.bestP.m + '월에 그 한 번을 꺼내 보세요.' : c.situ && c.situ.stage === 2 ? '애매하게 오래 끄는 구간이 제일 불리해요. ' + S.bestP.m + '월에 한 번은 정의를 물어봐요.' : c.situ && c.situ.stage >= 3 ? '감정보다 생활이 먼저 보이는 구간이에요. ' + S.badP.m + '월에 나온 불편한 말은 넘기지 마세요.' : '지금 내 마음이 어디쯤인지 먼저 확인하는 게 순서예요.');
    var a2 = '연락은 글자 수보다 간격이 먼저 보여요. 답장이 늦으면 결론부터 내는 버릇이라, ' + S.bestP.m + '월에는 “바쁘면 이따 답해도 돼” 한 줄로 간격을 두고 기다려 보세요.';
    var a3 = S.sal ? '모임에 나가면 사람들이 먼저 말을 걸어요. ' + S.badP.m + '월에는 그 관심을 전부 인연으로 받지 말고 한 사람만 남겨 두세요.' : (S.rel ? '가까운 사람일수록 서운함이 먼저 올라와요. ' + S.badP.m + '월에는 그 서운함을 그날 안에 한 문장으로 말해 보세요.' : '마음은 익숙한 곳보다 새로운 모임에서 먼저 움직여요. ' + S.bestP.m + '월에는 늘 가던 곳 말고 다른 모임에 나가 보세요.');
    R.add(a1); R.add(a2); R.add(a3);
    var body = typeTag(card.tag) + scenes('상황별 반응 세 장면', [
      { k: '지금 단계', q: '“지금 내 마음은 어디쯤일까요?”', a: a1 },
      { k: '연락이 늦을 때', q: '“읽씹 두 시간.”', a: a2 },
      { k: '사람이 들어올 때', q: '“먼저 말 걸어도 돼요?”', a: a3 }
    ]) +
      grid([
        ['지금 단계', stage],
        ['마음이 열리는 달', S.bestP.m + '월'],
        ['말을 아낄 달', S.badP.m + '월'],
        ['내 유형', card.tag]
      ]) +
      evToggle(c, '상황 선택은 맞힘으로 치지 않았어요. 장면은 원국과 지금 달의 흐름으로만 골랐어요.');
    return v31Ch(3, title, sub, body);
  }
  function lFree4(c, S, R) {
    var card = S.card, dir = S.dir, call = lCall(c);
    var title = S.bestP.m + '월에 마음이 열리고 ' + S.badP.m + '월에 말을 아끼는 달';
    var sub = card.tag + ' — 좋은 달·조심할 달·질문 방향·오늘 할 일·목차';
    R.add(title); R.add(sub);
    var months = call + ', 마음이 가장 열리는 달은 ' + ym(S.best) + '이고 ' + ym(S.g2) + '에 한 번 더 열려요. ' + ym(S.bad) + '에는 말을 아끼는 쪽이 편해요. 그 달의 긴 문자는 아침에 보면 대개 지우고 싶어져요.';
    var dirLine = '질문 「' + dir.q + '」에 대한 방향은 「' + dir.label + '」이에요. ' + dir.reason;
    var tg1 = '오늘 ' + S.badP.m + '월에 쓴 긴 문자를 하나 골라 다음 날 아침까지 보내지 말고 지워 두세요.';
    var tg2 = '오늘 ' + c.name + ' 님 마음을 움직인 순간 하나를 ‘언제, 어디서, 뭐라고 했는지’ 세 가지로 적어 보세요.';
    var tg3 = '오늘 마음이 먼저 움직인 사람에게 한 문장만 보내 보세요. 길게 쓰면 안 돼요.';
    R.add(months); R.add(dirLine); R.add(tg1); R.add(tg2); R.add(tg3);
    var body = typeTag(card.tag) +
      '<div class="v31-goodbad"><div><span>마음이 열리는 달</span><b>' + ym(S.best) + '</b></div><div><span>말을 아낄 달</span><b>' + ym(S.bad) + '</b></div></div>' +
      P(months) +
      hitHead('질문 방향', dirLine) +
      listBlock('오늘 할 일 세 줄', [tg1, tg2, tg3]) +
      tocBlock(c, 'love', R) +
      evToggle(c, '마음의 달은 월운을 일지에 대조했고, 방향은 질문의 종류와 원국의 합·충을 함께 보았어요.');
    return v31Ch(4, title, sub, body);
  }
  function lMonthMsg(x, c, S) {
    var kind = (x.hit && x.hit.hap && x.hit.hap.length) ? 'hap' : (x.hit && x.hit.chung && x.hit.chung.length) ? 'chung' : (x.hit && x.hit.other && x.hit.other.length) ? 'other' : 'plain';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '마음이 먼저 움직이는 달이에요. 먼저 보내도 돼요.', chung: '끌리는데 말이 세게 오가요. 다투기 전에 한 번 말해요.', other: '마음이 오가는데 흔들리는 달이에요. 확인보다 표현이 먼저예요.', plain: '온도가 오르는 달이에요. 한 번은 먼저 연락해 봐요.' },
      mid: { hap: '잔잔히 이어지는 달이에요. 짧게 안부만 보내 봐요.', chung: '서운함이 나오기 쉬운 달이에요. 한 박자 늦게 답해요.', other: '작게 흔들리는 달이에요. 답장 시간은 재지 말아요.', plain: '무난한 달이에요. 상대보다 내 마음을 먼저 들여다봐요.' },
      lo: { hap: '조용히 정리되는 달이에요. 확인을 요구하지 않아요.', chung: '온도가 식기 쉬운 달이에요. 긴 문장은 쓰지 말아요.', other: '혼자 결론 내기 쉬운 달이에요. 짐작하지 않아요.', plain: '쉬어 가는 달이에요. 답장이 늦어도 소설은 쓰지 않아요.' }
    }[band][kind];
    return x.m + '월(' + x.score + ')은 ' + lead.replace(/\.$/, '') + ' — 이 달은 ' + (SIP_PLAIN[x.sipseong] || '무난한 흐름') + '이에요.';
  }
  function lPaidChapters(c, S, R) {
    var sp = S.sp, card = S.card, call = lCall(c), withP = c.hasPartner, pn = c.pLabel, out = [];
    var pc = S.pcard || card;
    /* 05 */
    var t5 = '그 사람이 숨기는 것', s5 = withP ? pn + ' 속에 숨은 ' + pc.tag + ' 결' : card.tag + ' 쪽이 숨기는 한 가지';
    R.add(t5); R.add(s5);
    var v5 = call + ', ' + (withP ? eun(pn) + ' ' + pc.tag + ' 쪽이에요. ' + pc.j + '이고 ' + pc.l + '. 그래서 말보다 행동이 먼저 나오는데, 그 행동을 이쪽이 못 읽으면 무관심으로 보여요.' : '상대 생일을 넣지 않으셨으니 그 사람 속은 단정하지 않을게요. 대신 ' + card.tag + ' 쪽인 분이 숨기는 건 “먼저 좋아하는 게 들킬까 봐”예요. 그래서 연락을 참고 답장 시간을 재면서도 먼저 보내지는 않아요.');
    var s5a = withP ? pc.tag + ' 쪽은 마음이 커질수록 말수가 줄어요. “바빠서 연락 못 했어”라는 말 뒤에 “네가 나를 얼마나 아는지 확인하고 싶어”가 숨어 있어요.' : '숨기는 말은 “별거 아니야”예요. 그 말 뒤에 “먼저 좋아하는 게 들킬까 봐”가 숨어 있어요.';
    var s5b = withP ? pn + ' 쪽은 확인이 될 때 움직여요. ' + S.g2P.m + '월이 그 사람이 말을 트는 달이라, 그 전에 캐묻는 질문은 대화를 더 세게 닫아요.' : '마음이 커지면 확인이 늘고 확인이 안 되면 말수가 줄어요. ' + S.g2P.m + '월에 먼저 짧게 말을 건네 보세요.';
    var s5c = S.badP.m + '월에는 캐묻는 질문을 미루세요. “왜 말 안 해?” 대신 “언제부터 그랬어?”로 물어보면 대답이 나와요. 어머, 그 한 마디면 충분하죠.';
    R.add(v5); R.add(s5a); R.add(s5b); R.add(s5c);
    out.push(v31Ch(5, t5, s5,
      P(v5) + scenes('숨기는 것의 세 얼굴', [
        { k: '숨기는 말', q: '“별거 아니야.”', a: s5a },
        { k: '숨기는 시기', q: '“언제쯤 말해 줄 수 있어요?”', a: s5b },
        { k: '물어보는 법', q: '“왜 말 안 해?”', a: s5c }
      ]) +
      listBlock('이 장에서 할 일 세 가지', [
        '“왜 말 안 해?” 대신 “언제부터 그랬어?”로 물어요.',
        '답을 받기 전에 결론을 내리지 않아요.',
        ym(S.g2) + '에 이쪽에서 먼저 짧게 말을 꺼내요.'
      ]) +
      shareBox('말 없는 사람은 마음이 없는 게 아니라 순서를 기다리는 거랍니다.') +
      evToggle(c, withP ? '두 사람의 일주·일지·신강도를 맞대어 보았어요.' : '일주와 관성·인성 개수, 용신으로 마음의 순서를 보았어요.')));
    /* 06 */
    var sub = S.sub;
    var t6 = '우리 사이 지금 온도', s6 = sub ? '네 갈래로 나눠 잰 온도 · ' + sub.overall + '도' : card.tag + ' 쪽 마음의 온도';
    R.add(t6); R.add(s6);
    var rows6, body6;
    if (withP && sub) {
      var pRows = sub.parts.map(function (p) { return [p.name, p.score + '도', p.desc]; });
      var v6 = call + ', 두 사람 사이는 한 숫자로 재면 안 돼요. ' + pc.tag + ' 쪽 ' + pn + '와 ' + card.tag + ' 쪽 이쪽을 네 갈래로 나눠 재면 가장 따뜻한 자리는 ' + sub.best.name + ' ' + sub.best.score + '도이고, 가장 차가운 자리는 ' + sub.worst.name + ' ' + sub.worst.score + '도예요.';
      var s6a = '가장 따뜻한 ' + sub.best.name + '은 ' + sub.best.desc + '에서 ' + sub.best.score + '도예요. 여기서는 굳이 확인하지 않아도 마음이 통해요.';
      var s6b = '가장 차가운 ' + sub.worst.name + '은 ' + sub.worst.desc + '에서 ' + sub.worst.score + '도예요. ' + S.badP.m + '월에 이 자리에서 부딪히면 말이 길어지지 않게 한 문장으로만 말하세요.';
      R.add(v6); R.add(s6a); R.add(s6b);
      rows6 = grid(pRows);
      body6 = P(v6) + (withP ? U.gaugeHtml(Math.max(20, Math.min(96, sub.overall)), sub.overall >= 65 ? '오래 갈 결' : sub.overall >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '중심·가까운 자리·비어 있는 쪽·필요한 쪽 네 갈래를 합산', '/100') : '') +
        rows6 +
        scenes('온도가 떨어지는 세 순간', [
          { k: '따뜻한 자리', q: '“우리 괜찮은 걸까요?”', a: s6a },
          { k: '차가운 자리', q: '“또 그 말이야?”', a: s6b },
          { k: '말로 맞추는 법', q: '“언제부터 서운했어?”', a: '온도차가 문제가 아니라 그 차이를 말로 맞추지 않는 게 문제예요. ' + S.g2P.m + '월에 한 번, 불편한 말을 꺼내요. ' + card.tag + ' 쪽은 말을 미루는 결이라 더 먼저 꺼내야 해요.' }
        ]) +
        P('점수가 높다고 좋은 관계는 아니에요. ' + sub.worst.name + '이 가장 낮다는 건 그 자리를 말로 채우면 나머지가 따라온다는 뜻이에요. ' + S.badP.m + '월에는 그 자리를 피하고 ' + S.bestP.m + '월에 꺼내요.') +
        shareBox('온도가 다른 건 괜찮아요. 그 차이를 말하지 않은 게 문제죠.') +
        evToggle(c, '일간 상생상극·합, 일지 합충형, 오행 보완·과다, 필요한 쪽 보완 네 갈래를 각각 점수로 쟀어요.');
    } else {
      var v6n = call + ', 상대 원국이 없으면 점수를 만들지 않을게요. 대신 ' + card.tag + ' 쪽 마음의 온도만 잴게요. 마음이 오르면 표현이 빨라지고, 식으면 말수가 줄어요. 그래서 식은 걸 상대가 먼저 알아차리기 전에 ' + S.badP.m + '월에는 한 줄이라도 먼저 보내 보세요.';
      R.add(v6n);
      body6 = P(v6n) +
        scenes('마음의 온도 세 장면', [
          { k: '오를 때', q: '“오늘은 먼저 연락해 볼까?”', a: card.l + ' — ' + card.tag + ' 쪽은 마음이 오르면 표현이 먼저 나가요.' },
          { k: '식을 때', q: '“답장이 늦네.”', a: '답장이 늦으면 결론부터 내는 쪽이에요. ' + S.badP.m + '월에는 답장 시간을 재지 마세요.' },
          { k: '온도를 지킬 때', q: '“나는 지금 어떤 마음이지?”', a: '하루에 한 번, 내 마음을 한 문장으로 적어 보세요. ' + card.tag + ' 쪽은 적으면 정리가 돼요.' }
        ]) +
        shareBox('온도는 상대가 정하지 않아요. 이쪽이 먼저 반짝여야 해요.') +
        evToggle(c, '일주와 필요한 오행, 원국 안의 부딪힘을 보았어요.');
    }
    out.push(v31Ch(6, t6, s6, body6));
    /* 07 */
    var rows7 = (c.win.list || []).map(function (x) { return { m: x.m, score: x.score, msg: lMonthMsg(x, c, S) }; });
    var t7 = '관계가 뒤집히는 전환점', s7 = S.g2P.m + '월에 방향이 갈리고 ' + S.badP.m + '월에 말을 아끼는 달';
    R.add(t7); R.add(s7);
    var v7 = call + ', 가장 크게 방향이 바뀌는 달은 ' + ym(S.g2) + '이고 말이 통하는 달은 ' + ym(S.best) + '이에요. ' + ym(S.bad) + '에는 말을 아끼고 ' + ym(S.g3) + '에 정의를 물어보세요.';
    R.add(v7);
    out.push(v31Ch(7, t7, s7,
      P(v7) + monthTable(rows7) +
      '<p class="tl-cap">오른쪽 숫자는 그 달의 관계 온도(100 기준)예요. 54 위면 말을 꺼내기 좋은 달, 48 아래면 말을 아끼는 달이에요.</p>' +
      tl2([
        { when: ym(S.best), what: '마음이 먼저 움직이는 달이에요. ' + card.tag + ' 쪽이면 먼저 한 줄 보내도 돼요.', key: true },
        { when: ym(S.g2), what: '대화의 방향이 바뀌는 달이에요. 한 번은 불편한 말을 꺼내야 해요.', key: false },
        { when: ym(S.g3), what: '관계의 정의가 정해지는 시점이에요. 여기서 묻지 못하면 편한 상태로 굳어요.', key: false },
        { when: ym(S.bad), what: '말을 아끼는 달이에요. 밤에 쓴 긴 문장은 다음날 지워질 거예요.', key: false }
      ]) +
      P('전환점은 좋은 날이 아니라 말해야 하는 날이에요. ' + card.tag + ' 쪽은 그 말을 미루는 결이라, 미룬 만큼 상대가 먼저 정리해요. ' + ym(S.g2) + '에 꺼낼 이야기는 관계의 정의, 생활의 몫, 앞으로의 속도 — 한 달에 하나씩 나눠서 꺼내요.') +
      shareBox('전환점은 좋은 날이 아니라 말해야 하는 날이에요.') +
      evToggle(c, '월운을 일지에 대조해 관계의 일이 풀리고 닫히는 달을 골랐어요.')));
    /* 08 */
    var pct = withP ? c.pct : null;
    var t8 = '끝까지 갈 수 있을까', s8 = withP && sub ? sub.best.name + '은 살고 ' + sub.worst.name + '은 맞춰야 하는 사이' : card.tag + ' 쪽이 오래 가는 조건';
    R.add(t8); R.add(s8);
    var v8 = withP ? (pct >= 60 ? '갈 수 있어요. 조건은 하나예요. 이쪽이 참는 방식을 바꾸면 ' + pn + '와 오래 가요. ' + pc.tag + ' 쪽은 말보다 행동을 보는 결이라, 말은 짧게 자주 해요.' : '솔직히 반반이에요. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽이에요. ' + pc.tag + ' 쪽은 ' + (sub ? sub.worst.name : '어느 자리') + '을 말로 채우지 못하면 같은 자리에서 반복해요.') : '상대 생일 없이 끝까지를 단정할 수는 없어요. 다만 ' + card.tag + ' 쪽 조건은 분명해요. ' + card.l + ' — 그 마음을 먼저 말하는 사람에게 오래 가요.';
    var v8b = '끝까지 가는 건 감정의 크기로 정해지지 않아요. 불편한 걸 말할 수 있는가로 정해지죠. ' + (withP && sub ? '네 갈래 중 가장 낮은 ' + sub.worst.name + '을 ' + S.bestP.m + '월에 한 번 꺼내 보세요.' : S.bestP.m + '월에 한 번은 먼저 마음을 꺼내 보세요.');
    R.add(v8); R.add(v8b);
    out.push(v31Ch(8, t8, s8,
      P(v8) + (withP && sub ? grid([
        ['가장 따뜻한 자리', sub.best.name + ' ' + sub.best.score + '도'],
        ['가장 차가운 자리', sub.worst.name + ' ' + sub.worst.score + '도'],
        ['궁합', c.pct + ' /100'],
        ['두 사람 사이', c.relLabel ? c.relLabel[0] : '']
      ]) : '') +
      listBlock('오래 가는 조건 세 가지', [
        '편한 걸 사랑이라고 부르지 않아요. 편한 관계는 말하지 않아도 유지되지만 말하지 않으면 끝나요.',
        '확인을 요구하는 대신 ' + S.g2P.m + '월까지 한 번 기다려 봐요.',
        '참은 걸 나중에 한꺼번에 꺼내지 않아요. 그 방식이 이별을 만들어요.',
      ]) +
      P(v8b) +
      shareBox('끝까지 가는 건 감정의 크기가 아니라 불편한 걸 말할 수 있는지예요.') +
      evToggle(c, '궁합 네 갈래 점수와 현재 관계 상태를 함께 보았어요.')));
    /* 09 */
    var t9 = '관계를 바꾸는 한마디', s9 = card.tag + ' 쪽이 ' + S.bestP.m + '월에 꺼내면 잘 통해요';
    R.add(t9); R.add(s9);
    var lines = [
      '“나 요즘 답이 없어서 혼자 결론 내리고 있어. 그게 무서워서 말해.”',
      '“바쁘면 나중에 답해도 돼. 다만 나를 피하는 건 아니라고 한 번만 말해 줘.”',
      '“우리 지금 편한 게 좋은 건지, 그냥 말을 안 하는 건지 한 번만 맞춰 보자.”',
      '“' + S.bestP.m + '월에 한 번만 시간 내 줘. 지금 말 안 하면 계속 혼자 짐작할 것 같아.”',
      '“나는 ' + card.tag + ' 쪽이라 말을 늦게 꺼내. 대신 오늘 꺼내는 건 진심이야.”',
      '“' + (withP ? pn : '상대') + ' 쪽이 말을 아끼는 게 마음이 없어서인지, 처음부터 천천히 가고 싶은 건지 한 번만 알려 줘.”'
    ];
    var chosen = [];
    for (var i = 0; chosen.length < 3 && i < lines.length; i++) { var ln = lines[(Math.abs(c.seed) + i) % lines.length]; if (chosen.indexOf(ln) < 0) chosen.push(ln); }
    chosen.forEach(function (x) { R.add(x); });
    var v9 = call + ', 세 문장 중 하나만 골라 ' + ym(S.best) + '에 다투기 전에 꺼내요. 다툰 뒤에 꺼내면 비난이 되고 다투기 전에 꺼내면 부탁이 돼요. ' + card.tag + ' 쪽은 말을 미루는 결이라 ' + S.badP.m + '월 전에 한 번 꺼내야 해요.';
    R.add(v9);
    out.push(v31Ch(9, t9, s9,
      P(v9) + chosen.map(pull).join('') +
      listBlock('말할 때 지키는 세 가지', [
        '상대가 어떻게 했는지가 아니라 이쪽이 어떻게 느꼈는지로 말해요.',
        '얼굴을 보고 짧게 한 번만 말해요.',
        '밤에 쓴 긴 문자는 다음 날 아침에 다시 읽고 보내요.'
      ]) +
      P('위험한 달은 ' + md(S.bad) + ' 무렵이에요. 그날 밤에 쓴 문장은 열에 아홉이 후회로 남아요. ' + call + ', 그 밤에는 결정하지 말고 날짜만 적어 두세요.') +
      shareBox('말은 사과가 아니라 인정이에요. 짐작했다는 걸 인정하는 한 문장이면 돼요.') +
      evToggle(c, '월운과 일지의 관계, 그리고 원국 안의 부딪힘을 기준으로 문장을 골랐어요.')));
    /* 10 */
    var t10 = '이 유형과는 연애도 사업도 말게요', s10 = card.tag + ' 쪽이 온도를 빼앗기는 사람 셋';
    R.add(t10); R.add(s10);
    var types10 = [
      { n: '답만 주고 묻지 않는 사람', a: '말은 많은데 이쪽 이야기에는 “아 그래?” 한 마디예요. 대화의 끝이 늘 그 사람 이야기로 끝나요.', f: '“그 사람 이야기는 나중에 듣고, 오늘은 내 얘기 한 번만 들어 줄래?” 이 한 문장으로 대화를 끝내요.' },
      { n: '확신을 늘 다음으로 미루는 사람', a: '“천천히 가자”를 달고 살아요. ' + S.g3P.m + '월이 지나도 정의가 없으면 그게 그 사람의 답이에요.', f: '“한 달 뒤에 같은 걸 다시 물어볼게.” 그 날 답이 없으면 거리를 둬요.' },
      { n: '비슷한 온기를 여러 곳에 나눠 주는 사람', a: '누구에게나 다정하고 누구에게나 똑같이 궁금해해요. 의심하면 “너무 예민해”라고 말해요.', f: '재지 말고 한 번만 물어요. “나한테만 하는 말이랑 사람들한테 하는 말이 같으면 나는 못 있어.”' },
      { n: '확인만 하고 책임은 미루는 사람', a: '“' + card.tag + ' 쪽이 먼저 말해 봐” 하고 상대가 손을 놓아요. 확인은 받았지만 정작 결정은 이쪽 몫으로 남아요.', f: '먼저 말한 쪽이 지는 규칙을 없애요. “오늘은 서로 한 문장씩만 말하자.”' },
      { n: '비교 대상을 끌고 오는 사람', a: '“전에 만나던 사람은 이랬어”를 웃으며 꺼내요. ' + pc.tag + ' 쪽이 비교당할 때 제일 조용해져요.', f: '“그 얘기 꺼내지 않기로 하자.” 지난 얘기는 관계의 제3자예요.' },
      { n: '서운함을 마음으로 숨기는 사람', a: '아무렇지 않은 척하고 ' + S.badP.m + '월에 갑자기 연락을 끊어요. 그 침묵이 제일 오래 남아요.', f: '“오늘은 말 많이 안 해도 돼”라고 말해 두고 날짜를 다시 정해요.' }
    ];
    var selected10 = [];
    for (var j = 0; selected10.length < 3 && j < types10.length; j++) { var tt = types10[(Math.abs(c.seed >>> 3) + j) % types10.length]; if (selected10.indexOf(tt) < 0) selected10.push(tt); }
    var v10 = call + ', 이쪽 온도를 재게 만드는 사람은 정해져 있어요. ' + selected10.map(function (x) { return x.n; }).join(', ') + ' — 셋의 얼굴을 기억해 두세요. ' + S.badP.m + '월에 그 얼굴이 보이면 답장 빈도부터 줄여요.';
    R.add(v10); selected10.forEach(function (x) { R.add(x.a); R.add(x.f); });
    out.push(v31Ch(10, t10, s10,
      P(v10) + '<div class="v29-types">' + selected10.map(function (x, i) { return '<div class="v29-tcard"><span class="tc-no">유형 ' + ['하나', '둘', '셋'][i] + '</span><b>' + x.n + '</b><em>결정적 신호</em><p>' + x.a + '</p><em>대처법</em><p>' + x.f + '</p></div>'; }).join('') + '</div>' +
      P('거리를 두는 건 화를 내는 게 아니라 답장의 빈도를 줄이는 거예요. ' + card.tag + ' 쪽은 사람에게 먼저 다가가는 결이라, 그 한 가지로 이쪽 온도는 지켜져요. 어머, 그 정도 매너는 있어야죠.') +
      shareBox('답만 주고 묻지 않는 사람에게 이쪽 온도를 다 쓰지 마세요.') +
      evToggle(c, '비겁·식상·관성·인성의 균형과 원국의 신살을 기준으로 유형을 골랐어요.')));
    /* 11 */
    var dwIdx = currentDwIdx(c), dl = c.dw.list, cur = dl[dwIdx], nxt = dl[Math.min(dwIdx + 1, dl.length - 1)];
    var relPlainL = { iget: '사람이 먼저 들어오는 십 년', igive: '마음을 먼저 주고 지치는 십 년', ipress: '확인하고 싶어 먼저 재는 십 년', press: '상대 기분에 눌려 지내는 십 년', same: '같은 자리에 오래 머무는 십 년' };
    var t11 = '10년마다 바뀌는 판', s11 = c.age + '세 ' + S.tag + ' 쪽 사람 보는 눈이 바뀌는 때';
    R.add(t11); R.add(s11);
    out.push(v31Ch(11, t11, s11,
      tl2([
        { when: '지금 · ' + c.age + '세', what: relPlainL[E.relation(c.meEl, cur.el)] + '이에요. ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 이어져요.', key: true },
        { when: c.dwNextAge + '세', what: relPlainL[E.relation(c.meEl, nxt.el)] + '가 열려요. ' + (E.relation(c.meEl, cur.el) === E.relation(c.meEl, nxt.el) ? '사람이 바뀌기보다 이쪽이 바뀌는 판이에요.' : '사람 보는 눈이 바뀌는 판이에요.'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '사람이 가장 크게 들어오는 때예요. 자리에 있어야 만나요.', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '마음이 먼저 지치는 때예요. 정리를 잘해야 다음 판이 열려요.', key: false }
      ]) +
      U.energyChart(c) +
      P('지금 판은 ' + c.age + '세 ' + card.tag + ' 쪽에 ' + relPlainL[E.relation(c.meEl, cur.el)] + '이에요. 다음 판은 ' + c.dwNextAge + '세에 열려요. ' + relPlainL[E.relation(c.meEl, nxt.el)] + '이에요.',
        '판이 바뀌면 사람을 보는 눈이 먼저 바뀌어요. 지금 좋아하는 사람이 그때에도 좋을지는 그때 알게 돼요. 그전까지는 이쪽 빈자리를 채우는 법을 익혀 두세요.') +
      P('10년의 판은 사람을 바꾸지 않아요. 같은 사람을 다르게 보게 만들 뿐이에요. ' + call + ', 다음 판에 누구를 옆에 둘지는 지금의 연습이 정해요.') +
      shareBox('10년의 판은 사람을 바꾸지 않아요. 같은 사람을 다르게 보게 만들 뿐이에요.') +
      evToggle(c, '대운을 일간과 대조해 십 년마다 바뀌는 사람 보는 눈을 보았어요.')));
    /* 12 */
    var t12 = '마지막 한마디', s12 = '도화의 당부';
    R.add(t12); R.add(s12);
    out.push(v31Ch(12, t12, s12,
      sumBox([
        card.tag + ' 쪽인 분은 흔들리는 게 사랑이 커서가 아니라 말을 아껴서예요. 한 번은 짧게 다투기 전에 말해요.',
        ym(S.best) + '이 마음이 움직이는 달이에요. 그 전에 한 번 불편한 말을 꺼내요.',
        md(S.bad) + ' 무렵의 밤에는 아무것도 보내지 마세요. 아침에 읽으면 대개 지워요.'
      ], '3줄 요약') +
      pull(v31Pull(c, S)) +
      P('결론은 하나예요. ' + (withP && c.pct >= 60 ? pn + '와 한 번 더 제대로 말해 보세요.' : '상대에게 한 번은 정면으로 물어보세요. 그 답이 관계를 정리해 줄 거예요.'),
        '말하지 않은 마음은 사주에 남아요. 그 자리를 읽는 건 내 일이고 그 자리를 여는 건 이쪽 몫이에요.',
        '오늘은 결론을 미뤄도 돼요. 다만 ' + ym(S.best) + '이 지나기 전에는 한 번 말하세요. ' + call + ', 그 한 번이면 충분해요.') +
      shareBox('말을 아끼는 건 배려가 아니에요. 짧게라도 한 번은 말해야 들려요.') +
      evToggle(c, '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.')));
    return out;
  }

  /* ============================================================
     6. 인간관계·구설운 — 월하 각시 (단아한 존댓말 · '당신' 허용 · 금지: 반말/~일세/~하오/~합니다/~습니다)
     ============================================================ */
  var R_SAL_BEHAVIOR = {
    화개살: '혼자 파고드는 자리가 있어 사람들 사이에 있으면서도 마음 한쪽은 늘 혼자예요.',
    귀문관살: '예민한 촉이 깊은 생각으로 번지는 자리라, 삼킨 말을 밤에 혼자 다시 듣게 돼요.',
    도화살: '사람의 시선이 먼저 닿는 자리라, 곁에 사람이 끊이지 않는 대신 누가 진짜인지 헷갈려요.',
    역마살: '자리를 자주 옮기는 자리라, 같은 사람과 오래 앉아 있기보다 스쳐 지나가는 인연이 많아요.',
    장성살: '사람들 앞에 서는 자리라, 괜히 책임을 떠안고 나서 혼자 지치게 돼요.',
    양인살: '끊어야 할 때 한 번에 끊는 결단이 사람 사이에 먼저 나와요.',
    천라지망: '나가려 하면 걸리는 자리라, 하고 싶은 말이 있어도 목에서 맴돌다 끝나요.',
    공망: '손에 쥐어도 비어 있는 자리라, 가까운 사람에게도 어딘가 거리감이 남아요.',
    홍염살: '눈에 띄는 자리라 사람들이 먼저 알아보고 다가와요. 그 시선을 다 인연으로 받지는 마세요.',
    괴강살: '한 번 선을 그으면 안 돌아보는 결이라, 관계가 끊길 때가 있어요.',
    백호살: '기세가 급해 말이 먼저 나가는 자리라, 한 박자 쉬어야 해요.'
  };
  var R_SITU = {
    0: '직장·동료', 1: '친구·지인', 2: '가족·친척', 3: '연인·썸', 4: '새로 만날 사람'
  };
  function rHit(c, S) {
    return signalScene(c, S) + '. 사람 사이에서도 그 장면이 먼저 나와요. ' + S.bestP.m + '월에는 먼저 안부를 전하고, ' + S.badP.m + '월에는 “괜찮아요”부터 하지 마세요.';
  }
  /* v35 — 부족한 오행(lackKey)을 생활 장면으로 번역한 은행 */
  var R_LACK_SCENE = {
    mok: { t: '먼저 초대해 주는 사람에게 기대게 되는 이유', open: '새로운 모임에 먼저 들어가 말을 거는 일이 당신에게는 쉽지 않아요. 그래서 먼저 초대하고 챙겨 주는 사람에게 마음이 크게 기대게 된답니다.', act: '다음 모임에서는 초대받기만 기다리지 말고, 한 사람에게 먼저 안부를 건네 보세요.' },
    hwa: { t: '내 기분을 대신 말해 주는 사람에게 기대게 되는 이유', open: '서운한 마음을 그때 말로 꺼내는 일이 쉽지 않아요. 그래서 내 기분을 먼저 알아차리고 대신 말해 주는 사람에게 기대게 된답니다.', act: '서운한 날에는 집에 오기 전에 한 문장만 말해 보세요. “아까 그 말은 조금 서운했어요.” 그 한 문장이면 돼요.' },
    to: { t: '약속을 꾸준히 지키는 사람에게 마음이 가는 이유', open: '사람이 자주 바뀌는 모임에서는 마음이 쉽게 지쳐요. 그래서 약속한 시간에 늘 나타나는 사람에게 신뢰가 먼저 쌓인답니다.', act: '오래 볼 사람은 말보다 약속을 지키는 횟수로 골라 보세요.' },
    geum: { t: '대신 “아니요”라고 말해 주는 사람에게 기대게 되는 이유', open: '거절해야 할 때에도 웃으며 넘기는 일이 잦아요. 그래서 분명하게 선을 그어 주는 사람을 보면 마음이 놓이고, 그 사람에게 기대게 된답니다.', act: '다음 부탁에는 바로 답하지 말고 “확인하고 알려 드릴게요”라고 먼저 말해 보세요.' },
    su: { t: '서운함을 오래 안고 있다가 한 번에 터지는 이유', open: '마음에 걸린 말을 그날 흘려보내지 못하고 오래 안고 있어요. 그래서 작은 서운함이 쌓이다가, 어느 날 예상 못 한 순간에 한 번에 터진답니다.', act: '걸린 말이 있으면 그날 밤 메모에 한 줄만 적어 두세요. 적어 두면 다음 날에는 크기가 작아져요.' }
  };
  function rFree1(c, S, R) {
    var card = S.card, title = hookTitle(c, 'relation'), sub = earlySub(c, S);
    R.add(title); R.add(sub);
    var hit = rHit(c, S); R.add(hit);
    var sc1 = card.tag + ' 쪽인 당신은 ' + card.j + '. 그래서 ' + S.bestP.m + '월에 사람이 들어와도 마음을 바로 열지 않고, ' + S.badP.m + '월까지 그 사람이 곁에 남아 있는지를 먼저 봐요.';
    var sc2 = '“괜찮아요” 하고 웃어넘긴 말을 집에 와서 다시 듣는 장면이 ' + S.badP.m + '월에 또 나와요. ' + card.w + ' — 그 말을 넘긴 사람은 벌써 잊었답니다.';
    var cost = '그 대가는 웃으며 넘긴 말을 혼자 밤에 다시 듣느라 마음이 먼저 지치는 것이에요. 그 말을 넘긴 사람은 벌써 잊었답니다.';
    R.add(sc1); R.add(sc2); R.add(cost);
    var body = typeBlock(c, S) +
      typeTag(card.tag) + hitHead('맞힘 판정', hit) + shareBox(punchLine(c, S)) +
      scenes('찔리는 장면 둘', [
        { k: '그 자리에서', q: '“괜찮아요.”', a: sc1 },
        { k: '집에 와서', q: '“그 말은 무슨 뜻이었을까.”', a: sc2 }
      ]) + costLine(cost) +
      evToggle(c, '신살과 합충을 먼저 보고, 격국과 60일주 카드로 사람 사이의 결을 맞혔어요.');
    return v31Ch(1, title, sub, body);
  }
  function rFree2(c, S, R) {
    var sp = S.sp, card = S.card, dir = S.dir, lack = R_LACK_SCENE[S.lackKey] || R_LACK_SCENE.to;
    var title = lack.t;
    var sub = card.tag + ' — 같은 사람에게 자꾸 기대게 되는 까닭';
    R.add(title); R.add(sub);
    var open = lack.open;
    var habit = sp.bi >= 2 ? '사람들 사이에서는 먼저 챙기고 먼저 내주는 편이에요. 정작 서운한 말은 웃으며 넘기고, 집에 와서 혼자 다시 듣게 돼요.'
      : sp.gwan >= 2 ? '예의를 지키느라 싫은 말도 웃으며 넘겨요. 그날은 조용히 지나가지만, 속앓이는 며칠씩 이어져요.'
      : sp.inp >= 2 ? '상대 이야기를 끝까지 들어 주는 편이에요. 그래서 사람들이 기대는데, 정작 당신 이야기는 꺼낼 차례가 잘 오지 않아요.'
      : '가까워질수록 먼저 거리를 재는 편이에요. 한두 사람에게만 마음을 열고, 그 한 사람에게 기대는 몫이 커져요.';
    var rep = (sp.bi >= 2 ? '“괜찮아요” 하고 웃어넘긴 뒤 집에 오는 길에 그 말을 다시 듣는 장면이 ' : sp.gwan >= 2 ? '싫은 말도 예의상 웃으며 넘기고 나서 혼자 속앓이하는 장면이 ' : sp.inp >= 2 ? '상대가 조금만 비어도 내가 다 채우다가 정작 내 얘기는 못 하는 장면이 ' : '가까워질수록 먼저 거리를 재는 장면이 ') + S.bestP.m + '월에도 또 나와요. 그 장면이 나오면 말을 한 박자 늦춰 보세요.';
    var past = S.past.from + '년에서 ' + S.past.to + '년 무렵에도 한 사람에게 마음을 크게 기대고 혼자 정리한 일이 있었을 거예요. 그때와 지금, 내 반응이 같은지 살펴보세요.';
    R.add(open); R.add(habit); R.add(rep); R.add(past);
    var body = teacherFig(c, '그림으로 보면 이래요. 약한 일은 남에게 기대고, 잘하는 일은 혼자 밀어붙여요.') + P(open) +
      '<p class="v29-block-k">' + card.tag + ' — 사람에게 기대는 장면 셋</p>' +
      U.doList([habit, rep, past]) +
      P(lack.act + ' 오늘의 질문 방향은 「' + dir.label + '」이에요.') +
      evToggle(c, '지난 십 년 흐름과 지금 반복되는 사람 사이의 장면을 겹쳐 보았어요.');
    return v31Ch(2, title, sub, body);
  }
  function rFree3(c, S, R) {
    var sp = S.sp, card = S.card, who = S.situ || R_SITU[c.situ && c.situ.who] || '곁에 있는 사람';
    var title = card.tag + ' — 사람 사이 세 장면';
    var sub = card.tag + ' — 사람 사이에서 반복되는 세 장면';
    R.add(title); R.add(sub);
    // 1) 균형
    var balA;
    if (sp.bi >= 2) balA = who + ' 사이에서 먼저 챙기고 먼저 내주는 쪽이에요. 그래서 “이번엔 내가 낼게”를 먼저 꺼내고, 정작 서운한 말은 ' + S.badP.m + '월이 되어서야 꺼내요.';
    else if (sp.gwan >= 2) balA = who + ' 사이에서 예의를 먼저 보는 쪽이에요. 그래서 불편한 말도 “괜찮아요”로 넘기고, ' + S.badP.m + '월에 혼자 그 장면을 다시 재생해요.';
    else if (sp.inp >= 2) balA = who + ' 사이에서 들어 주는 쪽이에요. 상대가 비면 당신이 다 채우려 들고, 정작 당신이 지친 건 ' + S.bestP.m + '월이 되어서야 드러나요.';
    else balA = who + ' 사이에서 깊게 사귀는 편이에요. 한두 사람만 곁에 두지만 그 한 사람에게 다 기대게 돼요. ' + S.bestP.m + '월에 새로 들어오는 사람을 첫인상으로 지우지 마세요.';
    // 2) 일지·월지 합충
    var rels = S.relAll, dayRel = null;
    for (var i = 0; i < rels.length; i++) { if (String(rels[i].at).indexOf('일지') >= 0 || String(rels[i].at).indexOf('월지') >= 0) { dayRel = rels[i]; break; } }
    var relPlain = dayRel ? (REL_META[dayRel.kind] || { plain: '한 번 엮이면 오래 가는 사이' }).plain : null;
    var balB = dayRel ? (who + '과는 ' + relPlain + '예요. ' + (dayRel.pol === 'hap' ? '한 번 엮이면 오래 가는 대신, 엇갈릴 때 서운함이 오래 남아요.' : dayRel.pol === 'chung' ? '가까울수록 같은 말로 부딪혀요. ' + S.badP.m + '월에는 그 대화를 피해 가세요.' : '말하지 않은 것이 서로를 시리게 해요. 그 말을 ' + S.bestP.m + '월에 한 문장으로 꺼내 보세요.')) : (who + ' 사이에서는 크게 부딪히는 일보다, 말하지 않은 서운함이 오래 남는 편이에요. ' + S.badP.m + '월에는 그 대화를 피해 가세요.');
    // 3) 신살
    var balC = S.sal ? (who + ' 사이에서는 ' + SAL_META[S.sal.name].plain + '라는 말이 먼저 나와요. ' + S.bestP.m + '월에는 그 모습을 감추지 말고 그대로 보여 주세요.') : ('한 번의 모임보다 자주 보는 사이에서 ' + who + '이 남아요. ' + S.bestP.m + '월에 먼저 안부를 전해 보세요.');
    R.add(balA); R.add(balB); R.add(balC);
    var body = typeTag(card.tag) + scenes('사람 사이 세 장면', [
      { k: '먼저 주는 쪽', q: '“괜찮아요, 내가 할게요.”', a: balA },
      { k: '가까운 사람과', q: '“우리 사이에 무슨 말이 필요해?”', a: balB },
      { k: '그 사람에게서 보이는 것', q: '“왜 자꾸 그 사람에게 끌릴까요?”', a: balC }
    ]) +
      grid([
        ['지금 마음 쓰이는 사람', who],
        ['먼저 챙기는 편', sp.bi >= 2 ? '자주 그래요' : sp.bi === 1 ? '가끔 그래요' : '드물어요'],
        ['예의를 지키는 편', sp.gwan >= 2 ? '자주 그래요' : sp.gwan === 1 ? '가끔 그래요' : '드물어요'],
        ['이야기를 들어 주는 편', sp.inp >= 2 ? '자주 그래요' : sp.inp === 1 ? '가끔 그래요' : '드물어요']
      ]) +
      evToggle(c, '비겁·관성·인성의 균형과 일지·월지의 합충, 신살을 각각 한 장면씩 나눠 조립했어요.');
    return v31Ch(3, title, sub, body);
  }
  function rFree4(c, S, R) {
    var card = S.card, dir = S.dir;
    var title = S.bestP.m + '월에 사람이 들어오고 ' + S.badP.m + '월에 말을 아끼는 달';
    var sub = card.tag + ' — 좋은 달·조심할 달·질문 방향·오늘 할 일·목차';
    R.add(title); R.add(sub);
    var months = '사람의 일이 풀리는 달은 ' + ym(S.best) + '이고 ' + ym(S.g2) + '에 한 번 더 열려요. 말을 아껴야 하는 달은 ' + ym(S.bad) + '이에요. 그 달에는 긴 문자를 보내지 마시고, ' + S.bestP.m + '월에는 먼저 안부를 전해 보세요.';
    var dirLine = '질문 「' + dir.q + '」에 대한 방향은 「' + dir.label + '」이에요. ' + dir.reason;
    var tg1 = '오늘 ' + S.badP.m + '월에 받은 말 중 마음을 시리게 한 한 마디를 적어 보세요. 그리고 그 말을 옮기지 않기로 정해요.';
    var tg2 = '오늘 ' + c.name + ' 님 곁에서 당신 말을 끝까지 들어 주는 사람 한 명에게 먼저 안부를 전해 보세요.';
    var tg3 = '오늘 험담을 들으면 “그랬군요”까지만 말하고 내 말은 보태지 마세요. 당신 입에서 나온 말은 오래 돌아요.';
    R.add(months); R.add(dirLine); R.add(tg1); R.add(tg2); R.add(tg3);
    var body = typeTag(card.tag) +
      '<div class="v31-goodbad"><div><span>사람이 들어오는 달</span><b>' + ym(S.best) + '</b></div><div><span>말을 아낄 달</span><b>' + ym(S.bad) + '</b></div></div>' +
      P(months) + hitHead('질문 방향', dirLine) +
      listBlock('오늘 할 일 세 줄', [tg1, tg2, tg3]) +
      tocBlock(c, 'relation', R) +
      evToggle(c, '사람의 달은 월운을 일지에 대조했고, 방향은 질문의 종류와 원국의 합·충을 함께 보았어요.');
    return v31Ch(4, title, sub, body);
  }
  function rMonthMsg(x, c, S) {
    var kind = (x.hit && x.hit.hap && x.hit.hap.length) ? 'hap' : (x.hit && x.hit.chung && x.hit.chung.length) ? 'chung' : (x.hit && x.hit.other && x.hit.other.length) ? 'other' : 'plain';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '사람이 먼저 들어오는 달이에요. 자리에 나가 계세요.', chung: '사람은 오는데 말이 부딪히는 달이에요. 한 박자 쉬고 말하세요.', other: '사람이 오는데 흔들리는 달이에요. 약속을 먼저 정해 두세요.', plain: '사람의 일이 풀리는 달이에요. 먼저 인사를 전해 보세요.' },
      mid: { hap: '잔잔히 이어지는 달이에요. 오래된 사람에게 안부를 전해 보세요.', chung: '사람 사이에 서운함이 나오기 쉬운 달이에요. 말을 아끼세요.', other: '작게 흔들리는 달이에요. 해석을 더하지 마세요.', plain: '무난한 달이에요. 오늘의 약속을 지키는 쪽이 남아요.' },
      lo: { hap: '조용히 정리되는 달이에요. 새 약속을 만들지 마세요.', chung: '구설이 붙기 쉬운 달이에요. 긴 문자는 보내지 마세요.', other: '혼자 결론 내기 쉬운 달이에요. 그 자리를 피해 가세요.', plain: '쉬어 가는 달이에요. 말수를 줄이면 한 해가 조용해져요.' }
    }[band][kind];
    return x.m + '월(' + x.score + ')은 ' + lead.replace(/\.$/, '') + ' — 이 달은 ' + (SIP_PLAIN[x.sipseong] || '무난한 흐름') + '이에요.';
  }
  function rPaidChapters(c, S, R) {
    var sp = S.sp, card = S.card, out = [];
    /* 05 */
    var t5 = '나를 살리는 사람', s5 = card.tag + ' 쪽 곁에 두면 든든한 사람';
    R.add(t5); R.add(s5);
    var good = {
      mok: '새로운 자리를 같이 시작해 주는 사람 — 당신이 말을 꺼내기 전에 “해 볼래요?”라고 먼저 물어봐 주는 사람이에요.',
      hwa: '당신 기분을 밝혀 주는 말을 잘하는 사람 — 웃어넘긴 서운함을 먼저 알아차려 주는 사람이에요.',
      to: '약속을 지키고 자리를 잡아 주는 사람 — 말보다 시간으로 곁을 지켜 주는 사람이에요.',
      geum: '선을 분명하게 말해 주는 사람 — 거절해야 할 일을 대신 꺼내 주는 사람이에요.',
      su: '재촉하지 않고 말없이 기다려 주는 사람 — 당신의 침묵을 오해로 읽지 않는 사람이에요.'
    }[c.lack];
    var mid = sp.gwan >= 1 ? '예의는 지키지만 자기 일이 먼저인 사람 — 자주는 못 만나도 만나면 편안한 사람이에요.' : '다정하지만 자기 경계가 분명한 사람 — “괜찮아요”라고 하면 한 번 더 묻고 그래도 괜찮다면 물러서 주는 사람이에요.';
    var tiring = sp.bi >= 2 ? '같은 자리에서 자꾸 비교하고 경쟁심을 부추기는 사람 — 당신이 잘되면 웃되 조금 늦게 웃는 사람이에요.' : sp.sik >= 2 ? '당신의 말을 자르고 자기 이야기로 채우는 사람 — 듣는 사람이 아니라 말하는 사람이에요.' : sp.gwan >= 2 ? '규칙과 책임만 강조하며 당신의 사정은 묻지 않는 사람 — 당신을 자리로만 보는 사람이에요.' : '당신의 다정함을 당연하게 여기고 고맙다는 말을 아끼는 사람 — 당신이 “괜찮아요” 하는 걸 진짜로 믿는 사람이에요.';
    var v5 = '당신에게 득이 되는 사람은 조건이 좋은 사람이 아니라, 당신이 말을 꺼내기 어려워하기 전에 먼저 “무슨 일 있어요?”라고 물어 주는 사람이에요. ' + card.tag + ' 쪽은 말을 아끼는 결이라, 그 먼저 물어봐 주는 한 마디에 마음이 열려요.';
    var radar = '<div class="v29-radar">' +
      '<div class="rd-row is-good"><span class="rd-k">곁에 두면 든든한 사람</span><b>' + good + '</b></div>' +
      '<div class="rd-row"><span class="rd-k">반 걸음 거리를 두면 편한 사람</span><b>' + mid + '</b></div>' +
      '<div class="rd-row is-bad"><span class="rd-k">한 걸음 더 가까워지면 닳는 사람</span><b>' + tiring + '</b></div></div>';
    R.add(v5); R.add(good); R.add(mid); R.add(tiring);
    out.push(v31Ch(5, t5, s5,
      P(v5) + radar +
      scenes('그 사람을 알아보는 세 장면', [
        { k: '“괜찮아요” 하는 순간', q: '“괜찮아요, 진짜.”', a: '든든한 사람은 그 말을 그대로 믿지 않아요. “진짜 괜찮아요? 한 번만 더 물어볼게요.” 그 두 번째 질문이 그 사람과 다른 사람을 가릅니다.' },
        { k: '거절해야 할 때', q: '“이번 한 번만 도와줘.”', a: '닳는 사람은 당신이 거절하면 “너 요즘 변했네”라고 말해요. 든든한 사람은 “바쁘면 못 해도 돼”라고 말해요.' },
        { k: '당신이 잘됐을 때', q: '“좋은 일 있어요?”', a: '당신이 잘될 때 누가 더 늦게 웃는지 보세요. 든든한 사람은 박수부터 치고 닳는 사람은 비교부터 해요.' }
      ]) +
      listBlock('곁을 지키는 세 가지', [
        '제일 힘든 한 사람과의 거리부터 조금씩 조절해 보세요.',
        '약속의 빈도를 줄여 보고 그래도 찾으면 가장 바쁜 날을 골라 짧게 답해 주세요.',
        '든든한 사람에게는 당신이 먼저 “무슨 일 있어요?”라고 물어보세요.'
      ]) +
      P((sp.bi >= 2 ? '사람에게 먼저 기대고 먼저 챙기시는 쪽이라 그 마음을 아무에게나 다 주시면 지칩니다.' : '사람이 많지 않아도 깊게 사귀는 쪽이에요. 한두 사람을 오래 들이시면 충분해요.') + ' ' + ym(S.g2) + ' 무렵에 사람 인연이 한 번 들어와요. 첫인상으로 지우지 마세요.') +
      shareBox('당신에게 득이 되는 사람은 조건이 좋은 사람이 아니라 먼저 물어봐 주는 사람이에요.') +
      evToggle(c, '비겁·식상·관성·인성의 균형과 비어 있는 오행으로 사람의 자리를 보았어요.')));
    /* 06 */
    var indok = sp.inp >= 2 ? '받아 주고 품는 쪽' : sp.gwan >= 2 ? '예의와 신뢰로 지키는 쪽' : sp.sik >= 2 ? '말과 표현으로 사람을 모으는 쪽' : '조용히 오래 곁을 지키는 쪽';
    var indokPct = Math.max(22, Math.min(96, Math.round(34 + sp.inp * 12 + sp.gwan * 3 + S.guin.length * 7 + (c.mask - 50) * 0.2)));
    var t6 = '사람이 머무는 자리', s6 = card.tag + ' 쪽 인덕의 그릇 · ' + indokPct + '점';
    R.add(t6); R.add(s6);
    out.push(v31Ch(6, t6, s6,
      U.gaugeHtml(indokPct, '사람이 머무는 힘 · ' + indok, '받아 주는 힘·지키는 힘·손을 잡아 주는 자리·사람들이 보는 자리를 합산', '/100') +
      P('사람이 당신 곁에서 편안해지는 데서 인덕이 생겨요. ' + card.tag + ' 쪽인 당신은 ' + indok + '이에요. 받아 주는 힘 ' + sp.inp + '자리, 지키는 힘 ' + sp.gwan + '자리, 표현하는 힘 ' + sp.sik + '자리라 그 셈이 ' + indokPct + '점이에요.') +
      '<p class="v29-block-k">당신 곁에 남는 사람 셋</p>' +
      '<ol class="v29-top3">' +
        '<li><span class="t3-no">1</span><div><b>말을 끝까지 듣고 다른 데 옮기지 않는 사람</b><p>당신이 한 말이 그 사람 입에서 다른 곳으로 나가지 않아요. ' + c.name + ' 님은 그 한 가지면 충분해요.</p></div></li>' +
        '<li><span class="t3-no">2</span><div><b>당신이 지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람</b><p>해결해 주지 않아도 돼요. 그 자리에 있어 주는 것만으로 마음이 채워집니다.</p></div></li>' +
        '<li><span class="t3-no">3</span><div><b>당신이 싫다고 할 때 한 걸음 물러서 주는 사람</b><p>거절을 들어 주는 사람은 오래 남아요. ' + S.g2P.m + '월에 그 사람에게 먼저 고맙다고 전해 보세요.</p></div></li>' +
      '</ol>' +
      grid([
        ['사람들이 보는 얼굴', U.OUTER_SHORT && c.maskLv ? U.OUTER_SHORT[c.maskLv.key] : '차분한 사람'],
        ['가까운 사이의 얼굴', card.j],
        ['사람이 머무는 힘', indok],
        ['사람이 몰리는 달', S.bestP.m + '월']
      ]) +
      P('사람들은 당신을 먼저 ' + (U.OUTER_SHORT && c.maskLv ? U.OUTER_SHORT[c.maskLv.key] : '차분한 사람') + '으로 기억해요. 그런데 가까운 사이의 당신은 ' + card.j + ' — 그 차이를 아는 사람만 오래 곁에 남아요.') +
      shareBox('인덕은 사람을 많이 아는 게 아니라 사람이 당신 곁에서 편안해지는 데서 생겨요.') +
      evToggle(c, '인성·관성·식상의 세력과 가면 점수, 귀인 자리를 합산했어요.')));
    /* 07 */
    var rows7 = (c.win.list || []).map(function (x) { return { m: x.m, score: x.score, msg: rMonthMsg(x, c, S) }; });
    var hot = rows7.slice().sort(function (a, b) { return a.score - b.score; })[0], warm = rows7.slice().sort(function (a, b) { return b.score - a.score; })[0];
    var t7 = '구설이 도는 달', s7 = hot.m + '월에 말을 아끼고 ' + warm.m + '월에 마음을 전해요';
    R.add(t7); R.add(s7);
    out.push(v31Ch(7, t7, s7,
      P('가장 조심할 달은 ' + ym(new Date(c.win.list[0].y, hot.m - 1, 1)) + '이고, 말이 가장 잘 통하는 달은 ' + ym(new Date(c.win.list[0].y, warm.m - 1, 1)) + '이에요. ' + card.tag + ' 쪽인 당신은 그 달의 말투를 한 박자 늦추는 것만으로 구설을 절반 줄여요.') +
      monthTable(rows7) +
      '<p class="tl-cap">오른쪽 숫자는 그 달의 사람 지수(100 기준)예요. 54 아래면 말을 아끼는 편이 좋아요.</p>' +
      tl2([
        { when: ym(new Date(c.win.list[0].y, warm.m - 1, 1)), what: '말이 가장 잘 통하는 달이에요. 미뤄 둔 사과나 고마운 말은 이 달에 꺼내세요.', key: true },
        { when: ym(new Date(c.win.list[0].y, hot.m - 1, 1)), what: '말을 아껴야 하는 달이에요. 문자를 보내기 전에 한 번, 말을 꺼내기 전에 한 박자 쉬세요.', key: false }
      ]) +
      listBlock('구설을 줄이는 세 가지', [
        '말을 다른 사람에게 옮겨야 할 일이 생기면 하루 묵혔다가 그다음 날에 전하세요.',
        '험담에 맞장구치지 마세요. 듣는 것만으로도 같은 말을 한 사람이 된답니다.',
        '중요한 이야기는 문자로 길게 쓰지 말고 얼굴을 보고 짧게 하세요.'
      ]) +
      P('구설은 크게 사건이 되는 말보다 짧게 오간 말이 다르게 옮겨 가면서 생겨요. ' + S.badP.m + '월에는 특히 보내기 전에 한 번 더 읽어 보세요.') +
      shareBox('구설은 말을 많이 해서가 아니라 말이 다른 곳으로 옮겨 가면서 생겨요.') +
      evToggle(c, '월운을 일지에 대조해 사람 지수가 낮은 달과 높은 달을 골랐어요.')));
    /* 08 */
    var t8 = '피해야 할 유형', s8 = card.tag + ' 쪽 곁에 두면 닳는 세 사람';
    R.add(t8); R.add(s8);
    var rtypes = [
      { n: '말을 옮기는 사람', a: '다정하게 다가와 당신 이야기를 다 들어 줘요. 그런데 한 사람에게 들은 이야기를 다른 사람에게 옮겨요.', f: '그 사람 앞에서는 남의 이야기를 꺼내지 마세요. “그건 나중에 이야기할게요”로 끝내세요.' },
      { n: '기운을 빼가는 사람', a: '만나면 재미있고 이야기가 끊이지 않아요. 그런데 헤어지고 나면 유난히 피곤해요. ' + S.bestP.m + '월에 그 피곤을 한 번 적어 보세요.', f: '약속의 빈도를 줄이세요. 답장은 하루 뒤에, 길게는 하지 마세요.' },
      { n: '경계를 넘는 사람', a: '처음엔 다정하게 다가와서 당신의 시간과 마음까지 당연히 쓰려고 해요. 거절을 기분 상하는 일로 받아요.', f: '거절할 때 설명을 길게 붙이지 마세요. “오늘은 어려워요.” 한 문장이면 충분해요.' },
      { n: '비교를 끌고 오는 사람', a: '“다른 사람은 이랬는데”를 웃으며 꺼내요. ' + card.tag + ' 쪽은 그 말을 오래 곱씹는 결이라, 하루가 무거워져요.', f: '비교의 말에는 답하지 마세요. “나는 나대로 할게요.”로 끝내요.' },
      { n: '부탁을 거절로 바꾸는 사람', a: '전에 도와준 일을 꺼내며 “이번엔 네 차례”라고 말해요. 도움은 빌린 게 아니라 나눈 것인데도요.', f: '“이번엔 어려워요.” 한 문장만 말하고 이유를 길게 붙이지 마세요.' },
      { n: '당신을 자리로만 보는 사람', a: '당신이 무엇을 좋아하는지보다 당신이 어떤 자리에 있는지만 봐요. 그래서 지치면 말을 아껴요.', f: '그 사람과의 약속은 절반만 잡으세요. 남은 시간에 당신을 편하게 해 주는 사람을 만나세요.' }
    ];
    var sel8 = [];
    for (var i8 = 0; sel8.length < 3 && i8 < rtypes.length; i8++) { var rt = rtypes[(Math.abs(c.seed >>> 5) + i8) % rtypes.length]; if (sel8.indexOf(rt) < 0) sel8.push(rt); }
    var v8 = '세 유형 모두 처음에는 다정하게 다가와요. ' + card.tag + ' 쪽은 그 다정함을 마음 한켠으로 먼저 받아들이는 결이라, 세 번째 만남에서 본 모습을 보세요. ' + S.badP.m + '월에 그 얼굴이 보이면 약속의 빈도부터 줄이세요.';
    R.add(v8); sel8.forEach(function (x) { R.add(x.a); R.add(x.f); });
    out.push(v31Ch(8, t8, s8,
      P(v8) + '<div class="v29-types">' + sel8.map(function (x, i) { return '<div class="v29-tcard"><span class="tc-no">유형 ' + ['하나', '둘', '셋'][i] + '</span><b>' + x.n + '</b><em>결정적 신호</em><p>' + x.a + '</p><em>대처법</em><p>' + x.f + '</p></div>'; }).join('') + '</div>' +
      P('거리를 두는 방법은 화를 내는 게 아니라 약속의 빈도를 줄이는 거예요. ' + (sp.gwan >= 2 ? '당신은 예의를 중요하게 여기고 함부로 끝내지 못하는 결이라, 그 마음을 이용하는 사람과는 약속의 빈도를 줄이세요.' : '말을 참는 쪽이라 서운함이 쌓인 뒤에야 알게 돼요. 그래서 그 자리를 알아보는 것이 먼저예요.')) +
      shareBox('사람은 세 번째 만남에서 본 모습을 보여 준답니다.') +
      evToggle(c, '비겁·식상·관성·인성의 분포와 월운으로 유형별 장면을 골랐어요.')));
    /* 09 */
    var gName = S.guin.length ? S.guin[0].name : '';
    var gAt = S.guin.length && S.guin[0].at ? S.guin[0].at.join('·') : '일지';
    var gPlace = { mok: '새로 배우는 자리나 모임', hwa: '사람이 밝게 모이는 자리', to: '오래 이어온 일터나 소개', geum: '일과 실무로 만나는 자리', su: '여행이나 이동 중의 만남' }[c.lack];
    var t9 = '의외의 손길', s9 = S.g2P.m + '월, ' + gPlace + '에서 오는 사람';
    R.add(t9); R.add(s9);
    var v9 = '당신에게 손을 잡아 주는 사람은 ' + gPlace + '에서 평소 눈여겨보지 않던 얼굴로 와요. ' + card.tag + ' 쪽은 ' + S.g2P.m + '월에 그 손을 첫인상으로 재단하지 말고 두 번째 인상까지 봐 주세요.' + (gName ? ' ' + (guinPlain(gName)) : ' 크게 이름난 자리는 아니지만 반복해서 보는 자리에서 사람이 남아요.');
    var v9b = (S.guin.length ? '손을 잡아 주는 자리가 ' + posPlain(gAt) + '에 있어요. 그 사람은 내게 유리한 사람이 아니라 내가 지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람이에요.' : '눈에 띄는 자리는 없어도 ' + S.season + '에 태어난 ' + card.tag + ' 쪽은 말을 잘 들어 줄 때 사람이 머물러요.');
    R.add(v9); R.add(v9b);
    out.push(v31Ch(9, t9, s9,
      P(v9) + P(v9b) +
      grid([
        ['오는 자리', gPlace],
        ['오는 달', ym(S.g2)],
        ['알아보는 신호', '당신 말을 끝까지 듣고 되묻는 사람'],
        ['두 번째 인상', S.bestP.m + '월에 다시 만나요']
      ]) +
      P('당신이 말을 잘 들어 주면 그 사람은 그 자리에 머물러요. 반대로 당신이 말만 하면 조용히 멀어집니다. ' + S.badP.m + '월에는 먼저 들어 주는 쪽을 골라 보세요.') +
      shareBox('손을 잡아 주는 사람은 찾는 게 아니라 당신이 말을 잘 들어 줄 때 그 자리에 머물러요.') +
      evToggle(c, '귀인 자리와 월운, 그리고 사람이 오는 달을 함께 보았어요.')));
    /* 10 */
    var t10 = '말을 거두는 법', s10 = card.tag + ' 쪽이 ' + S.bestP.m + '월에 꺼내면 잘 통해요';
    R.add(t10); R.add(s10);
    var lines10 = [
      '“방금 그 말, 잘 들으려고 했는데 내 말이 길었어요. 미안해요.”',
      '“그 말은 나중에 다시 들을게요. 지금은 내가 정리 좀 하고요.”',
      '“오늘은 여기까지 하는 게 우리 둘 다 편할 것 같아요.”',
      '“' + S.bestP.m + '월에 한 번 더 이야기해도 될까요? 지금은 제가 정리가 안 됐어요.”',
      '“나는 ' + card.tag + ' 쪽이라 말이 늦어요. 대신 오늘 꺼내는 말은 오래 생각한 거예요.”'
    ];
    var sel10 = [];
    for (var j10 = 0; sel10.length < 3 && j10 < lines10.length; j10++) { var l10 = lines10[(Math.abs(c.seed >>> 7) + j10) % lines10.length]; if (sel10.indexOf(l10) < 0) sel10.push(l10); }
    sel10.forEach(function (x) { R.add(x); });
    var v10 = '구설을 줄이는 방법은 말을 잘하는 게 아니라 한 박자 쉬고 말하는 거예요. ' + card.tag + ' 쪽은 ' + (sp.sik >= 2 ? '해야 할 말이 먼저 나가는 결이라 그 말을 삼키라는 게 아니라 한 번만 더 다듬어서 보내라는 뜻이에요.' : '할 말을 삼키는 결이라 삼킨 말이 다른 곳에서 터져요. 밤보다 낮에, 길게보다 짧게 꺼내 보세요.');
    R.add(v10);
    out.push(v31Ch(10, t10, s10,
      P(v10) + sel10.map(pull).join('') +
      listBlock('말을 거둘 때 지키는 세 가지', [
        '밤에 쓴 긴 문자는 다음 날 아침에 다시 읽고 보내세요.',
        '험담을 들었을 때는 “그랬군요”까지만 말하고 내 말을 보태지 마세요.',
        '서운한 말은 그날 안에 한 문장으로 눈을 보고 전하세요.'
      ]) +
      P('구설은 대개 사실이 아니라 해석에서 커져요. “그 말은 이 뜻이었을 거예요”라며 해석을 네 번 덧붙이면 원래의 말은 어디에도 없게 된답니다. ' + ym(S.best) + ' 무렵에는 말을 아끼시고, 오늘부터 말의 속도만 한 박자 늦춰 보세요.') +
      shareBox('구설은 막는 게 아니라 말을 한 박자 늦추는 데서 줄어요.') +
      evToggle(c, '식상·관성·인성의 개수와 말을 아낼 달을 함께 보았어요.')));
    /* 11 */
    var dwIdx = currentDwIdx(c), dl = c.dw.list, cur = dl[dwIdx], nxt = dl[Math.min(dwIdx + 1, dl.length - 1)];
    var relPlainR = { iget: '사람이 먼저 들어오는 십 년', igive: '남을 챙기느라 지치는 십 년', ipress: '내가 먼저 선을 그어야 하는 십 년', press: '사람들 사이에 눌려 지내는 십 년', same: '오래된 사람과 그대로 지내는 십 년' };
    var t11 = '10년마다 바뀌는 판', s11 = c.age + '세 ' + S.tag + ' 쪽 곁에 남는 사람이 바뀌는 때';
    R.add(t11); R.add(s11);
    out.push(v31Ch(11, t11, s11,
      tl2([
        { when: '지금 · ' + c.age + '세', what: relPlainR[E.relation(c.meEl, cur.el)] + '이에요. ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 이어져요.', key: true },
        { when: c.dwNextAge + '세', what: relPlainR[E.relation(c.meEl, nxt.el)] + '가 열려요. ' + (E.relation(c.meEl, cur.el) === E.relation(c.meEl, nxt.el) ? '곁에 있는 사람이 그대로 남는 판이에요.' : '곁에 남는 사람이 바뀌는 판이에요.'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '사람이 가장 두터워지는 때예요. 그때까지 곁에 둔 사람이 남아요.', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '사람에게 먼저 지치는 때예요. 거리를 미리 정해 두세요.', key: false }
      ]) +
      U.energyChart(c) +
      P('지금 판은 ' + c.age + '세 ' + card.tag + ' 쪽에 ' + relPlainR[E.relation(c.meEl, cur.el)] + '이에요. 다음 판은 ' + c.dwNextAge + '세에 열려요. ' + relPlainR[E.relation(c.meEl, nxt.el)] + '이에요.',
        '판이 바뀐다고 사람이 다 바뀌지는 않아요. 다만 같은 사람이 다르게 보이고 새로 들어오는 사람의 결도 달라져요.',
        '그래서 지금 정해 두실 것이 있어요. 다음 판까지 곁에 두고 싶은 사람 세 명만 이름을 적어 보세요. 그 명단이 당신의 인덕이에요.') +
      shareBox('곁에 남는 사람은 고르는 게 아니라 오래 비춰 온 사람이에요.') +
      evToggle(c, '대운을 일간과 대조해 십 년마다 바뀌는 흐름을 보았어요.')));
    /* 12 */
    var t12 = '마지막 한마디', s12 = '월하의 당부';
    R.add(t12); R.add(s12);
    out.push(v31Ch(12, t12, s12,
      sumBox([
        card.tag + ' 쪽인 당신이 지치는 건 사람이 많아서가 아니라 싫은 말도 웃으며 넘겼기 때문이에요.',
        ym(S.best) + '에 사람 인연이 한 번 들어와요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        md(S.bad) + ' 무렵의 긴 문자는 그냥 보내지 마세요. 한 박자 늦추면 절반은 남아요.'
      ], '3줄 요약') +
      pull(v31Pull(c, S)) +
      P(ym(S.best) + '에 사람 인연이 한 번 들어와요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        '말을 아끼는 한 달이 당신의 인덕을 지켜요. 특히 ' + md(S.bad) + ' 무렵의 긴 문자는 그냥 보내지 마세요.',
        '오늘은 결론을 미뤄도 돼요. 다만 곁에 있는 다정한 사람에게 고맙다는 말 한마디는 오늘 해 주세요.') +
      shareBox('다정함에도 거리도 필요해요. 거리를 두는 것이 사람을 잃는 일은 아니에요.') +
      evToggle(c, '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.')));
    return out;
  }
  function guinPlain(name) {
    var map = { 천을귀인: '막힐 때 누가 손을 잡아 주는 자리예요.', 문창귀인: '글로 풀리는 자리예요.', 태극귀인: '어긋난 자리에서 다시 잇는 자리예요.', 문곡귀인: '말과 글로 풀리는 자리예요.' };
    return map[name] || '손을 잡아 주는 자리예요.';
  }

  /* ============================================================
     7. 궁합 — 애기 동자 (반말 · '너/둘' · 금지: ~요/~죠/~니다/~세요/~습니다/~일세/~하오)
       03·04장은 궁합 4대 하위 점수(일간·일지·오행 보완·필요한 쪽)로 조립
     ============================================================ */
  var M_SAL_BEHAVIOR = {
    도화살: '사람의 눈이 먼저 닿는 자리야. 둘 사이에서도 끌리는 쪽이 먼저 보여.',
    홍염살: '눈에 띄는 자리야. 사람들이 먼저 알아보니까 끌림이 빨리 와.',
    화개살: '혼자 파고드는 자리야. 좋아하는데도 자기 방에 혼자 있는 시간이 필요해.',
    귀문관살: '예민한 촉이 깊은 생각으로 번지는 자리야. 상대 말을 몇 번이고 다시 해석해.',
    역마살: '자리를 자주 옮기는 자리야. 둘 중 하나가 자주 움직이면 사이가 멀어져.',
    양인살: '끊어야 할 때 한 번에 끊는 결단이 있어. 싸우면 먼저 끝내 버리려 해.',
    천라지망: '나가려 하면 걸리는 자리야. 하고 싶은 말이 목에서 맴돌다 끝나.',
    공망: '손에 쥐어도 비어 있는 자리야. 가까이 있어도 어딘가 빈 느낌이 남아.',
    장성살: '앞에 서는 자리야. 둘 중 하나가 늘 앞장서고 다른 쪽이 지쳐.',
    백호살: '기세가 급해 한 번에 지나치는 자리야. 말이 먼저 나가서 다툼이 커져.',
    괴강살: '한번 마음먹으면 안 꺾이는 자리야. 서로 세면 부딪힐 수밖에 없어.'
  };
  /* v35 — 부족한 오행(lackKey)을 생활 장면으로 번역한 은행 */
  var M_LACK_SCENE = {
    mok: { t: '먼저 계획 세우는 상대에게 자꾸 확인하게 되는 이유', open: '둘이 뭘 할지 정할 때 너는 시작을 상대에게 맡기는 편이야. 그래서 상대가 계획을 안 세우면, 사랑이 식은 건 아닌지부터 확인하게 돼.', act: '다음 약속은 네가 먼저 날짜와 장소를 하나 정해서 말해 봐. 시작을 맡기지 않으면 확인도 줄어.' },
    hwa: { t: '“좋아해”를 말로 확인받고 싶어지는 이유', open: '마음을 말로 꺼내는 게 서툴러서, 상대 입에서 확인하는 말을 듣고 싶어져. 답이 짧은 날이면 그 서운함이 바로 싸움으로 번져.', act: '확인받고 싶은 날에는 “오늘은 좋아한다는 말 한 번 듣고 싶어”라고 그대로 말해. 돌려 말하면 상대는 몰라.' },
    to: { t: '매일 연락이 끊기면 불안해지는 이유', open: '매일 같은 시간에 연락이 와야 마음이 놓이는 편이야. 하루만 연락이 늦어도, 관계 전체가 흔들리는 것처럼 느껴져.', act: '연락이 늦은 날에는 결론 내리기 전에 밥부터 먹고 한 시간만 기다려 봐.' },
    geum: { t: '싸움을 끝내는 일을 상대에게 맡기게 되는 이유', open: '다툰 뒤에 먼저 선을 긋고 정리하는 게 어려워. 그래서 상대가 사과하길 기다리다가, 기다림 자체가 또 싸움이 돼.', act: '다툰 날에는 “오늘은 여기까지 하고 내일 다시 말하자”라고 네가 먼저 끝을 정해 봐.' },
    su: { t: '답장 속도를 재다가 싸움이 되는 이유', open: '기다리는 게 어려워서 답장 속도로 마음을 재는 편이야. 상대는 바빴을 뿐인데, 너는 이미 혼자 결론을 내고 있어.', act: '답이 늦으면 휴대폰을 내려놓고 물 한 잔 마시고 와. 그 사이에 결론은 내지 마.' }
  };
  function mHit(c, S) {
    return signalScene(c, S).replace(/입니다$/, '이야') + '. 둘이 붙으면 그 장면이 먼저 터져. ' + S.bestP.m + '월엔 먼저 말로 꺼내고, ' + S.badP.m + '월엔 밥부터 먹고 말해.';
  }
  function mParts(c, S) {
    if (S.sub) return S.sub;
    // 상대 원국이 없을 때도 4갈래로 뽑아 둔다(내 원국 안의 관계 기준)
    var rels = S.relAll, hap = rels.filter(function (r) { return r.pol === 'hap'; }).length, chung = rels.filter(function (r) { return r.pol !== 'hap'; }).length;
    var sp = S.sp;
    var parts = [
      { key: 'ilgan', name: '나와 너의 중심', score: Math.max(22, Math.min(92, 58 + (c.pro.singang.score - 50) * 0.2 - chung * 5)), desc: '두 사람의 중심이 서로 밀어 주는지 누르는지' },
      { key: 'ilji', name: '같이 있는 시간', score: Math.max(22, Math.min(92, 56 + hap * 12 - chung * 10)), desc: '매일 같이 있을 때 편한지 부딪히는지' },
      { key: 'ohaeng', name: '서로 못 해 주는 일', score: Math.max(22, Math.min(92, 44 + (c.oc[c.lack] === 0 ? 10 : 18) + sp.inp * 4)), desc: '한 사람이 못하는 일을 다른 사람이 대신 해 주는지' },
      { key: 'yongsin', name: '서로 바라는 것', score: Math.max(22, Math.min(92, 50 + sp.jae * 4 + sp.inp * 3)), desc: '각자 바라는 것을 상대가 해 주는지' }
    ];
    var sorted = parts.slice().sort(function (a, b) { return b.score - a.score; });
    return { parts: parts, sorted: sorted, best: sorted[0], worst: sorted[sorted.length - 1], overall: Math.round((parts[0].score + parts[1].score + parts[2].score + parts[3].score) / 4), rel: null, dayHap: 0, dayChung: 0, dayOther: 0 };
  }
  function mFree1(c, S, R) {
    var card = S.card, title = hookTitle(c, 'match'), sub = earlySub(c, S);
    R.add(title); R.add(sub);
    var hit = mHit(c, S); R.add(hit);
    var sc1 = card.tag + ' 쪽인 너는 ' + card.j + '. 둘이 붙으면 이 결이 먼저 나와서, ' + S.bestP.m + '월에는 맞춰 주다가도 ' + S.badP.m + '월에는 참은 게 한번에 나와.';
    var sc2 = '“나 안 화났어” 하고 다음 날 같은 말로 또 싸우는 장면이 ' + S.badP.m + '월에 또 나와. ' + card.w + ' — 화났으면 화났다고 먼저 말해.';
    var cost = '그 대가는 “괜찮아” 하고 넘긴 게 상대한테는 진짜 괜찮은 줄로 들리는 거야. 그게 ' + S.badP.m + '월에 한번에 터져.';
    R.add(sc1); R.add(sc2); R.add(cost);
    var body = typeBlock(c, S) +
      typeTag(card.tag) + hitHead('맞힘 판정', hit) + shareBox(punchLine(c, S)) +
      scenes('찔리는 장면 둘', [
        { k: '싸울 때', q: '“괜찮아.”', a: sc1 },
        { k: '그 말 뒤에', q: '“우리 왜 이래?”', a: sc2 }
      ]) + costLine(cost) +
      evToggle(c, '신살과 합충을 먼저 보고, 격국과 60일주 카드로 둘의 결을 맞혔어.');
    return v31Ch(1, title, sub, body);
  }
  function mFree2(c, S, R) {
    var sp = S.sp, card = S.card, lack = M_LACK_SCENE[S.lackKey] || M_LACK_SCENE.to;
    var title = lack.t;
    var sub = card.tag + ' — 같은 말로 또 싸우는 까닭';
    R.add(title); R.add(sub);
    var open = lack.open;
    var habit = sp.sik >= 2 ? '말이 먼저 나가는 편이야. 화가 나면 바로 다 말해 버리고, 상대는 내용보다 말투에 먼저 다쳐.'
      : sp.gwan >= 2 ? '참는 힘이 세서 괜찮은 척을 오래 해. 그러다 세 번째 서운함에서 한 번에 터져서, 상대는 이유를 몰라.'
      : sp.bi >= 2 ? '먼저 챙기고 먼저 맞춰 주는 편이야. 그러다 혼자 지치면 “나는 왜 늘 나만 맞춰”가 한 번에 나와.'
      : '표현도 참음도 반반이라 상대가 네 속을 못 읽어. 말 안 한 서운함이 쌓이면 어느 날 갑자기 터져.';
    var rep = '“나 안 화났어” 하고 다음 날 또 같은 말로 싸우는 장면이 ' + S.bestP.m + '월에도 또 나와. 화났을 때 말수를 줄이는 대신 “지금 화나 있어” 한 마디를 먼저 꺼내 봐.';
    var past = S.past.from + '년에서 ' + S.past.to + '년 무렵에도 비슷한 말로 부딪히고 먼저 지친 일이 있었을 거야. 그때와 지금, 싸우는 순서가 같은지 봐.';
    R.add(open); R.add(habit); R.add(rep); R.add(past);
    var body = teacherFig(c, '그림으로 보면 이래. 약한 일은 남에게 기대고, 잘하는 일은 혼자 밀어붙여.') + P(open) +
      '<p class="v29-block-k">' + card.tag + ' — 둘이 부딪히는 장면 셋</p>' +
      U.doList([habit, rep, past]) +
      P(lack.act + ' ' + S.bestP.m + '월에 그 순서를 한 번 바꿔 봐.') +
      evToggle(c, '지난 십 년 흐름과 지금 반복되는 다툼 장면을 겹쳐 보았어.');
    return v31Ch(2, title, sub, body);
  }
  function mSubConflict(p, c, S) {
    var tag = S.card.tag;
    if (p.key === 'ilgan') return { k: '말투가 먼저 부딪힐 때', q: '“왜 그렇게 말해?”', a: '말투에서 먼저 부딪히는 사이라 ' + p.score + '도야. 한 사람은 결론을 먼저 말하고 한 사람은 말투부터 세져. 너는 결론 전에 “나 지금 좀 예민해” 한 마디를 먼저 꺼내.' };
    if (p.key === 'ilji') return { k: '같이 있는 시간이 길 때', q: '“또 그거야?”', a: '같이 있는 시간이 길어지면 부딪히는 사이라 ' + p.score + '도야. ' + S.badP.m + '월에는 같은 공간에서 오래 붙어 있지 말고 각자 시간을 십 분씩 두고 나와.' };
    if (p.key === 'ohaeng') return { k: '서로 못 해 주는 일이 있을 때', q: '“네가 왜 그걸 못 해?”', a: '한 사람이 못하는 일을 다른 사람이 대신 해야 하는 사이라 ' + p.score + '도야. 너는 상대가 못 해 주는 걸 당연하게 여기지 말고 “이건 내가 할게”를 먼저 말해.' };
    return { k: '서로 바라는 게 엇갈릴 때', q: '“나는 이게 필요한데.”', a: '각자 바라는 것을 상대가 해 줘야 하는 사이라 ' + p.score + '도야. 서운함을 “나는 이게 필요해” 한 문장으로 바꿔 말해. ' + S.bestP.m + '월에 그 한 문장을 꺼내.' };
  }
  function mFree3(c, S, R) {
    var card = S.card, parts = mParts(c, S);
    var title = card.tag + ' — 부딪힘 시나리오 세 대장';
    var sub = '궁합 네 갈래 점수에서 가장 낮은 세 장면';
    R.add(title); R.add(sub);
    var lows = parts.parts.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 3);
    var items = lows.map(function (p) { var x = mSubConflict(p, c, S); R.add(x.a); return x; });
    var v = '둘이 부딪히는 장면은 네 갈래 중 ' + lows.map(function (p) { return p.name + ' ' + p.score + '도'; }).join(', ') + '가 가장 낮아. 너는 이 셋 중 제일 자주 나오는 것 하나만 골라 고쳐 봐.';
    R.add(v);
    var body = typeTag(card.tag) + P(v) + scenes('싸우는 장면 셋', items) +
      (c.hasPartner ? grid(parts.parts.map(function (p) { return [p.name, p.score + '도', p.desc]; })) : '') +
      evToggle(c, '일간 상생상극·합, 일지 합충형, 오행 보완·과다, 필요한 쪽 보완 네 갈래를 각각 점수로 쟀어.');
    return v31Ch(3, title, sub, body);
  }
  function mFree4(c, S, R) {
    var card = S.card, dir = S.dir, parts = mParts(c, S);
    var title = S.bestP.m + '월에 풀리고 ' + S.badP.m + '월에 부딪히는 달';
    var sub = card.tag + ' — 좋은 달·조심할 달·질문 방향·오늘 할 일·목차';
    R.add(title); R.add(sub);
    var months = '둘이 가장 잘 풀리는 달은 ' + ym(S.best) + '이고 ' + ym(S.g2) + '에 한 번 더 열려. 제일 크게 부딪히는 달은 ' + ym(S.bad) + '이야. 그 달에는 “왜 그렇게 말해?” 대신 “오늘은 말 많이 안 해도 돼”라고 해.';
    var dirLine = '질문 「' + dir.q + '」에 대한 방향은 「' + dir.label + '」이야. ' + dir.reason;
    var tg1 = '오늘 ' + S.badP.m + '월에 싸웠던 일 하나를 골라 “나도 그때 그랬어” 한 문장을 적어 둬.';
    var tg2 = '오늘 ' + c.name + ' 님과 상대 사이에서 제일 자주 부딪히는 ' + parts.worst.name + ' ' + parts.worst.score + '도를 말로 꺼내 봐.';
    var tg3 = '오늘 네가 먼저 “밥 먹었어?” 한 줄 보내. 둘은 밥상에서 풀려.';
    R.add(months); R.add(dirLine); R.add(tg1); R.add(tg2); R.add(tg3);
    var body = typeTag(card.tag) +
      '<div class="v31-goodbad"><div><span>잘 풀리는 달</span><b>' + ym(S.best) + '</b></div><div><span>부딪히는 달</span><b>' + ym(S.bad) + '</b></div></div>' +
      P(months) + hitHead('질문 방향', dirLine) +
      listBlock('오늘 할 일 세 줄', [tg1, tg2, tg3]) +
      tocBlock(c, 'match', R) +
      evToggle(c, '달의 흐름은 월운을 일지에 대조했고, 방향은 질문의 종류와 원국의 합·충을 함께 보았어.');
    return v31Ch(4, title, sub, body);
  }
  function mMonthMsg(x, c, S) {
    var kind = (x.hit && x.hit.hap && x.hit.hap.length) ? 'hap' : (x.hit && x.hit.chung && x.hit.chung.length) ? 'chung' : (x.hit && x.hit.other && x.hit.other.length) ? 'other' : 'plain';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '둘이 잘 풀리는 달이야. 먼저 말 걸어 봐.', chung: '끌리는데 말이 세게 오가. 다투기 전에 한 번 말해.', other: '마음은 있는데 흔들리는 달이야. 확인보다 표현이 먼저야.', plain: '온도가 오르는 달이야. 한 번은 먼저 연락해 봐.' },
      mid: { hap: '잔잔히 이어지는 달이야. 짧게 안부만 보내 봐.', chung: '서운함이 나오기 쉬운 달이야. 한 박자 늦게 답해.', other: '작게 흔들리는 달이야. 답장 시간은 재지 마.', plain: '무난한 달이야. 상대보다 네 마음을 먼저 봐.' },
      lo: { hap: '조용히 정리되는 달이야. 확인을 요구하지 마.', chung: '온도가 식기 쉬운 달이야. 긴 문자는 쓰지 마.', other: '혼자 결론 내기 쉬운 달이야. 짐작하지 마.', plain: '쉬어 가는 달이야. 답장이 늦어도 소설은 쓰지 마.' }
    }[band][kind];
    return x.m + '월(' + x.score + ')은 ' + lead.replace(/\.$/, '') + ' — 이 달은 ' + (SIP_PLAIN[x.sipseong] || '무난한 흐름') + '이야.';
  }
  function mPaidChapters(c, S, R) {
    var sp = S.sp, card = S.card, withP = c.hasPartner, pn = c.pLabel, out = [];
    var pc = S.pcard || card, parts = mParts(c, S);
    /* 05 */
    var t5 = '부딪히는 지점', s5 = card.tag + ' 쪽과 ' + (withP ? pn : '상대') + '가 부딪히는 자리';
    R.add(t5); R.add(s5);
    var lows = parts.parts.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 3);
    var sc5 = lows.map(function (p) { var x = mSubConflict(p, c, S); R.add(x.a); return x; });
    var v5 = '부딪히는 지점은 늘 같은 순서야. ' + (withP ? eun(pn) + ' ' + pc.tag + ' 쪽은 ' + pc.l + ', 너는 ' + card.l + '.' : '네 사주 안에서 먼저 부딪히는 자리가 있듯 관계에서도 같은 순서로 부딪혀.') + ' 가장 낮은 자리는 ' + parts.worst.name + ' ' + parts.worst.score + '도야. 같은 말을 해도 순서가 다르면 싸움이 돼.';
    R.add(v5);
    out.push(v31Ch(5, t5, s5,
      P(v5) + scenes('부딪히는 세 자리', sc5) +
      (withP ? grid([
        ['가장 단단한 자리', parts.best.name + ' ' + parts.best.score + '도'],
        ['가장 약한 자리', parts.worst.name + ' ' + parts.worst.score + '도'],
        ['궁합', c.pct + ' /100'],
        ['두 사람 관계', c.relLabel ? c.relLabel[0] : '']
      ]) : '') +
      P('셋 중에 제일 자주 나오는 것 하나만 골라. 그리고 그 장면에서 화해하는 문장을 외워 둬. 셋 다 고치려고 하면 둘 다 지쳐. ' + ym(S.bad) + ' 무렵이 제일 크게 부딪히는 달이야. 그 전에 이 세 장면을 한 번씩 꺼내 봐.') +
      shareBox('이 둘은 말로 안 풀리고 밥으로 풀려.') +
      evToggle(c, '궁합 네 갈래 점수와 일지·일간의 관계, 월운을 겹쳐 부딪힘의 순서를 뽑았어.')));
    /* 06 */
    var t6 = '네 갈래로 본 궁합', s6 = (withP ? parts.overall + '점 · ' : '') + parts.worst.name + '이 가장 약하고 ' + parts.best.name + '이 가장 단단해';
    R.add(t6); R.add(s6);
    var v6 = (withP ? '너는 ' + card.tag + ' 쪽, ' + eun(pn) + ' ' + pc.tag + ' 쪽이야. 둘 사이를 네 갈래로 나눠 재면 ' + parts.best.name + ' ' + parts.best.score + '도, ' + parts.parts[1].name + ' ' + parts.parts[1].score + '도, ' + parts.parts[2].name + ' ' + parts.parts[2].score + '도, ' + parts.worst.name + ' ' + parts.worst.score + '도야.' : '상대 생일을 안 넣었으니 점수는 안 만들게. 대신 네 결만 네 갈래로 볼게. ' + card.tag + ' 쪽은 ' + card.j + ', 가장 낮은 자리는 ' + parts.worst.name + ' ' + parts.worst.score + '도야.');
    var v6b = '점수가 높다고 좋은 궁합은 아니야. ' + parts.worst.name + '이 ' + parts.worst.score + '도로 가장 낮다는 건, 그 자리를 말로 채우면 나머지가 따라온다는 뜻이야. ' + S.bestP.m + '월에 그 자리를 한 번 꺼내 봐.';
    R.add(v6); R.add(v6b);
    out.push(v31Ch(6, t6, s6,
      P(v6) + (withP ? U.gaugeHtml(Math.max(20, Math.min(96, parts.overall)), parts.overall >= 65 ? '오래 갈 결' : parts.overall >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '중심·가까운 자리·비어 있는 쪽·필요한 쪽 네 갈래를 합산', '/100') : '') +
      grid(parts.parts.map(function (p) { return [p.name, p.score + '도', p.desc]; })) +
      scenes('네 갈래가 말하는 것', parts.parts.map(function (p) { return { k: p.name, q: p.score + '도', a: p.name + '은 ' + p.desc + '에서 ' + p.score + '도야. ' + (p.score >= 70 ? '이 자리에서는 굳이 확인하지 않아도 마음이 통해.' : p.score >= 50 ? '이 자리에서는 한 번 더 말로 맞추면 돼.' : '이 자리가 가장 약하니 ' + S.bestP.m + '월에 먼저 말로 꺼내.') }; })) +
      P(v6b) +
      shareBox('점수가 높다고 좋은 궁합은 아니야. 어디서 부딪히는지가 답이야.') +
      evToggle(c, '궁합 4대 하위 점수 = 일간 상생상극·합, 일지 합충형, 오행 보완·과다, 필요한 쪽 보완.')));
    /* 07 */
    var t7 = '말하지 않는 것', s7 = withP ? pn + ' 쪽 ' + pc.tag + ' 결의 숨긴 본심' : card.tag + ' 쪽이 숨기는 한 가지';
    R.add(t7); R.add(s7);
    var v7 = withP ? eun(pn) + ' ' + pc.tag + ' 쪽은 ' + pc.w + '. 그래서 말하지 않고 알아주기를 기다리다가, 알아듣지 못하면 혼자 결론을 내. 너는 ' + card.tag + ' 쪽이라 ' + card.w + '. 둘이 서로 짐작만 하면 같은 곳에서 또 부딪혀.' : '상대 원국이 없으니 이 장은 네가 말하지 않는 것으로 대신할게. ' + card.tag + ' 쪽인 너는 ' + card.w + '. 말하지 않고 알아주길 기다리다가 혼자 결론을 내. 그 결론이 관계를 제일 많이 깨.';
    var s7a = withP ? pn + ' 쪽이 말을 아끼는 건 싫어서가 아니야. ' + (c.pIg ? c.pIg.core : pc.j) + ' — 말할 준비가 안 된 거야. 그 둘은 완전히 달라.' : '네가 말을 아끼는 건 배려가 아니야. 먼저 말하면 지는 것 같아서 그래.';
    var s7b = withP ? '왜 그러냐고 묻지 말고 언제부터 그랬는지 물어봐. 이유를 물으면 방어가 나오고 시점을 물으면 설명이 나와. ' + S.g2P.m + '월이 말일이 풀리는 달이야.' : '짐작하지 말고 한 번 물어봐. “언제부터 그랬어?”가 “왜 그래?”보다 답이 잘 나와. ' + S.g2P.m + '월에 물어봐.';
    var s7c = S.badP.m + '월에 캐물으면 더 닫혀. 그 달에는 질문을 미루고 ' + S.bestP.m + '월에 꺼내. 둘 중 하나만 골라서 물어.';
    R.add(v7); R.add(s7a); R.add(s7b); R.add(s7c);
    out.push(v31Ch(7, t7, s7,
      P(v7) + scenes('숨긴 본심 세 얼굴', [
        { k: '숨기는 말', q: '“별거 아니야.”', a: s7a },
        { k: '물어보는 법', q: '“왜 그러는데?”', a: s7b },
        { k: '숨기는 시기', q: '“우리 얘기 좀 하자.”', a: s7c }
      ]) +
      P('이 장을 읽고 둘이 할 일은 하나야. 말하지 않은 걸 짐작하지 말고 한 번 물어보는 것. 짐작은 대개 틀리고 그 틀린 짐작이 관계를 오래 끌고 가.') +
      shareBox('말하지 않은 건 짐작하지 말고 한 번 물어봐. 짐작은 대개 틀려.') +
      evToggle(c, withP ? '두 사람의 일주·일간과 관성·인성의 개수를 맞대어 보았어.' : '일주와 관성·인성 개수로 숨기는 순서를 보았어.')));
    /* 08 */
    var t8 = '생활 궁합', s8 = card.tag + ' 쪽과 ' + (withP ? pn : '상대') + '의 돈·시간·가족';
    R.add(t8); R.add(s8);
    var spParts = parts.parts;
    var moneyS = Math.max(24, Math.min(94, Math.round(spParts[2].score * 0.5 + spParts[3].score * 0.5)));
    var timeS = Math.max(24, Math.min(94, Math.round(spParts[1].score * 0.6 + spParts[0].score * 0.4)));
    var famS = Math.max(24, Math.min(94, Math.round(spParts[0].score * 0.5 + spParts[2].score * 0.5 - (sp.gwan >= 2 ? 4 : 0))));
    var talkS = Math.max(24, Math.min(94, Math.round(spParts[0].score * 0.6 + spParts[3].score * 0.4)));
    var v8 = '관계를 오래 가게 하는 건 감정이 아니라 생활의 겹침이야. 돈 ' + moneyS + '도, 시간 ' + timeS + '도, 가족 ' + famS + '도, 대화 ' + talkS + '도야. ' + (withP ? pc.tag + ' 쪽은 ' + (pc.l || '') + '.' : card.tag + ' 쪽은 ' + card.l + '.') + ' 가장 낮은 자리부터 말로 정해 둬.';
    var minName = [[moneyS, '돈'], [timeS, '시간'], [famS, '가족'], [talkS, '대화']].sort(function (a, b) { return a[0] - b[0]; })[0][1];
    R.add(v8);
    out.push(v31Ch(8, t8, s8,
      P(v8) + grid([
        ['돈', moneyS + ' /100', '같이 쓰는 항목을 정하면 올라가'],
        ['시간', timeS + ' /100', '주말 하루는 우리, 하루는 각자'],
        ['가족', famS + ' /100', '이 얘기는 여기까지만 정해 두기'],
        ['대화', talkS + ' /100', '왜 그러냐보다 언제부터 그랬는지']
      ]) +
      scenes('생활에서 부딪히는 세 장면', [
        { k: '돈', q: '“이번 달에 뭐에 그렇게 썼어?”', a: '같이 쓰는 돈의 항목을 두 줄로만 정해 봐. 사람에게 쓰는 돈 얼마, 우리가 같이 쓰는 돈 얼마. 숫자로 정하면 다툴 게 없어. ' + card.tag + ' 쪽인 너는 숫자를 적는 쪽이 먼저 편해져.' },
        { k: '시간', q: '“주말에 뭐 해?”', a: '한쪽은 약속을 몰아서 하고 한쪽은 매일 같이 있고 싶어해. “주말 하루는 우리, 하루는 각자”처럼 말로 정해 둬. ' + S.badP.m + '월에는 일정을 겹쳐 잡지 마.' },
        { k: '가족', q: '“부모님 얘기는 왜 피해?”', a: '가족 문제는 말로 정리되지 않아. 그래도 선을 정해 두면 상처가 덜 나. “이 얘기는 여기까지만”을 정해 두는 것만으로 달라져. ' + S.bestP.m + '월에 그 선을 정해.' }
      ]) +
      P('이 사주는 생활의 문제를 감정의 문제로 바꿔 말하는 결이 있어. 그래서 돈 얘기가 서운함으로 나오고 서운함이 계산으로 들려. 숫자로 말해. 숫자 앞에서는 둘 다 안 흔들려. ' + minName + ' 자리가 가장 낮으니 그 자리부터 정해.') +
      shareBox('관계를 오래 가게 하는 건 감정이 아니라 생활의 겹침이야. 돈, 시간, 가족.') +
      evToggle(c, '궁합 네 갈래 점수와 비겁·관성의 개수로 생활 항목을 나눠 보았어.')));
    /* 09 */
    var t9 = '결혼으로 갈 수 있나', s9 = parts.overall >= 60 ? '조건 하나만 바꾸면 갈 수 있어' : '반반이야 — 바꿔야 갈 수 있어';
    R.add(t9); R.add(s9);
    var v9 = withP ? (c.pct >= 60 ? '갈 수 있어. 조건은 하나야. 네가 참는 방식을 바꾸면 돼. ' + pc.tag + ' 쪽은 ' + (parts.worst.name) + '을 말로 채울 때 마음이 놓여.' : '반반이야. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽이야. ' + parts.worst.name + ' ' + parts.worst.score + '도를 ' + S.bestP.m + '월에 꺼내 봐.') : '상대 생일 없이 단정할 수는 없어. 다만 네 쪽 조건은 분명해. ' + card.l + '. 그걸 먼저 말하는 사람에게 오래 가.';
    var v9b = '혼인은 감정의 크기로 정해지지 않아. 불편한 것을 말할 수 있는가로 정해져. 이 사주는 그게 되지 않으면 1년을 넘기지 못해. 시기로는 ' + ym(S.g3) + '이 갈림의 달이야. 이 달에 방향이 정해지지 않으면 다음 해로 넘겨.';
    R.add(v9); R.add(v9b);
    out.push(v31Ch(9, t9, s9,
      P(v9) +
      listBlock('혼인으로 가는 조건 셋', [
        '편한 걸 사랑이라고 부르지 마. 편한 관계는 말하지 않아도 유지되지만 말하지 않으면 끝나.',
        '서운한 건 그날 안에 짧게 말해. 다음 날로 넘기면 앙금이 돼.',
        '석 달 안에 돈·시간·가족 얘기를 한 번씩은 꺼내 봐.'
      ]) +
      P(v9b) +
      shareBox('혼인은 감정의 크기가 아니라 불편한 걸 말할 수 있는지로 정해져.') +
      evToggle(c, '궁합 총점과 네 갈래 하위 점수, 월운의 갈림 달을 함께 보았어.')));
    /* 10 */
    var t10 = '이 둘 사이를 깨는 제3자 유형', s10 = card.tag + ' 쪽과 ' + (withP ? pn : '상대') + ' 사이를 깨는 사람들';
    R.add(t10); R.add(s10);
    var thirdTypes = [
      { n: '둘 중 하나에게만 다정한 사람', a: '한쪽에게는 친절하고 다른 쪽에게는 어색해. ' + S.badP.m + '월에 그 차이가 먼저 보여.', f: '상대에게 그 사람 얘기를 하지 말고 그 사람과 단둘이 있는 자리를 만들지 마.' },
      { n: '싸움을 옮겨 다니는 사람', a: '“둘이 싸웠다며?” 하고 먼저 물어봐. 네가 한 말이 상대에게 다르게 전해져 있어.', f: '싸운 얘기는 그 사람에게 하지 마. “둘이 해결할게” 한 문장으로 끝내.' },
      { n: '확신을 흔드는 비교 대상', a: '“너보다 걔가 더 잘 맞아 보여”를 웃으면서 해. ' + pc.tag + ' 쪽이 그 말에 흔들려.', f: '“우리끼리 정할게.” 그 사람 앞에서는 서로의 편을 들어 줘.' },
      { n: '지난 사람을 끌고 오는 사람', a: '전에 만나던 사람 이야기를 자주 꺼내는 쪽이 먼저 깨. ' + card.tag + ' 쪽은 그 말을 오래 곱씹어.', f: '지난 얘기는 관계의 제3자야. “그 얘기는 안 하기로 하자”로 끝내.' },
      { n: '부탁을 빚으로 바꾸는 사람', a: '“내가 해 준 거 기억나?” 하고 작은 도움을 크게 만들어. 둘 중 한쪽이 그 말에 약해져.', f: '그 사람 앞에서는 돈과 시간을 빌리지 마. “이번엔 어려워” 한 문장이면 돼.' }
    ];
    var sel10 = [];
    for (var i10 = 0; sel10.length < 3 && i10 < thirdTypes.length; i10++) { var tt = thirdTypes[(Math.abs(c.seed >>> 9) + i10) % thirdTypes.length]; if (sel10.indexOf(tt) < 0) sel10.push(tt); }
    var v10 = '제3자는 다른 사람만이 아니야. 어제의 너, 전 남자친구, 전 여자친구도 제3자야. ' + S.badP.m + '월에 ' + sel10.map(function (x) { return x.n; }).join(', ') + ' 셋 중 하나가 먼저 보여. 그때는 그 사람 얘기를 상대에게 하지 마.';
    R.add(v10); sel10.forEach(function (x) { R.add(x.a); R.add(x.f); });
    out.push(v31Ch(10, t10, s10,
      P(v10) + '<div class="v29-types">' + sel10.map(function (x, i) { return '<div class="v29-tcard"><span class="tc-no">유형 ' + ['하나', '둘', '셋'][i] + '</span><b>' + x.n + '</b><em>결정적 신호</em><p>' + x.a + '</p><em>대처법</em><p>' + x.f + '</p></div>'; }).join('') + '</div>' +
      P('둘 사이를 지키는 건 서로를 의심하지 않는 게 아니라, 밖에서 흔들릴 때 서로의 편을 드는 거야. ' + card.tag + ' 쪽인 너는 ' + S.bestP.m + '월에 먼저 편을 들어 줘.') +
      shareBox('제3자는 남만이 아니야. 지난 이야기를 자주 꺼내는 쪽이 먼저 깨.') +
      evToggle(c, '비겁·식상·관성·인성의 분포와 원국의 신살을 기준으로 유형을 골랐어.')));
    /* 11 */
    var dwIdx = currentDwIdx(c), dl = c.dw.list, cur = dl[dwIdx], nxt = dl[Math.min(dwIdx + 1, dl.length - 1)];
    var relPlainM = { iget: '누군가가 먼저 다가오는 십 년', igive: '네가 더 많이 맞춰 주는 십 년', ipress: '네가 먼저 선을 그어야 하는 십 년', press: '상대에게 눌려 지내는 십 년', same: '둘의 리듬이 그대로 굳어 있는 십 년' };
    var t11 = '10년마다 바뀌는 판', s11 = c.age + '세 ' + S.tag + ' 쪽 둘의 리듬이 바뀌는 때';
    R.add(t11); R.add(s11);
    out.push(v31Ch(11, t11, s11,
      tl2([
        { when: '지금 · ' + c.age + '세', what: relPlainM[E.relation(c.meEl, cur.el)] + '이야. ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 이어져.', key: true },
        { when: c.dwNextAge + '세', what: relPlainM[E.relation(c.meEl, nxt.el)] + '가 열려. ' + (E.relation(c.meEl, cur.el) === E.relation(c.meEl, nxt.el) ? '둘의 리듬이 그대로 남아.' : '둘의 리듬이 바뀌어.'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '네가 가장 크게 움직이는 때야. 그때 둘의 리듬을 맞춰 둬.', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '네가 먼저 지치는 때야. 그때는 혼자 있는 시간을 남겨 둬.', key: false }
      ]) +
      U.energyChart(c) +
      P('지금 판은 ' + c.age + '세 ' + card.tag + ' 쪽에 ' + relPlainM[E.relation(c.meEl, cur.el)] + '이야. 다음 판은 ' + c.dwNextAge + '세에 열려. ' + relPlainM[E.relation(c.meEl, nxt.el)] + '이야.',
        '판이 바뀌면 둘의 리듬도 바뀌어. 같은 사람인데도 그때는 다르게 보여. 그때까지 버티는 게 아니라 지금 리듬을 맞춰 둬야 해.',
        '10년의 판은 둘을 갈라놓지 않아. 다만 같은 두 사람을 다르게 보게 만들어. 그 눈이 바뀌는 때가 이 판이야.') +
      shareBox('판이 바뀌면 둘의 리듬도 바뀌어. 그때까지 버티는 게 아니라 지금 맞춰 둬.') +
      evToggle(c, '대운을 일간과 대조해 십 년마다 바뀌는 둘의 리듬을 보았어.')));
    /* 12 */
    var t12 = '마지막 한마디', s12 = '동자의 당부';
    R.add(t12); R.add(s12);
    out.push(v31Ch(12, t12, s12,
      sumBox([
        card.tag + ' 쪽인 둘은 싸우는 건 내용이 아니라 순서야. 순서만 바꿔.',
        ym(S.bad) + ' 무렵이 제일 크게 부딪히는 달이야. 그 전에 세 장면을 한 번씩 꺼내 봐.',
        '말로 안 풀리면 밥을 차려. 이 둘은 밥상에서 풀려.'
      ], '3줄 요약') +
      pull(v31Pull(c, S)) +
      P('궁합은 맞는지가 아니라 어긋난 걸 말할 수 있는지로 정해져. 그 한 번이 관계를 반년 늘려.',
        '오늘은 결론을 미뤄도 돼. 다만 ' + ym(S.bad) + '까지는 한 번 말해.',
        '내가 두 사람에게서 본 건 점수가 아니라 순서야. ' + c.name + ' 님 쪽 ' + card.tag + ' 결을 상대가 알면 같은 두 사람도 다른 관계가 돼.') +
      shareBox('궁합은 맞는지가 아니라 어긋난 걸 말할 수 있는지로 정해져.') +
      evToggle(c, '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이야.')));
    return out;
  }

  /* ============================================================
     8. 신년운세 — 청운 도령 (청량·담백 선비체 · 금지: ~하십시오/~시오/~일세/~하오/~습니다/~합니다/~죠/~네요)
     ============================================================ */
  var N_SAL_BEHAVIOR = {
    역마살: '자리를 옮기고 밖으로 나가는 자리라, 2027년에도 움직이는 쪽에서 일이 풀려요.',
    장성살: '사람들 앞에 서는 자리라, 올해 맡은 자리에서 이름이 먼저 보여요.',
    양인살: '끊어야 할 때 한 번에 끊는 결단이 있어, 미뤄 둔 결정을 올해는 끊어 낼 수 있어요.',
    화개살: '혼자 파고드는 자리라, 올해는 배운 것을 한 가지 깊게 파는 쪽이 남아요.',
    도화살: '사람의 눈이 먼저 닿는 자리라, 올해 새 사람은 자리에 나가 있을 때 먼저 알아봐요.',
    귀문관살: '예민한 촉이 깊은 생각으로 번지는 자리라, 밤의 생각을 낮의 계획으로 옮겨 적어 두세요.',
    공망: '손에 쥐어도 비어 있는 자리라, 올해는 비워 둔 채로 두는 쪽이 오히려 남아요.',
    홍염살: '눈에 띄는 자리라, 올해는 사람이 먼저 알아보고 다가와요.',
    천라지망: '나가려 하면 걸리는 자리라, 올해는 일을 여러 갈래로 나눠 두어야 해요.',
    백호살: '기세가 급해 한 번에 지나치는 자리라, 급한 결정을 하루만 미뤄 보세요.',
    괴강살: '한번 마음먹으면 안 꺾이는 자리라, 올해는 그 힘을 오래 버티는 데 쓰세요.'
  };
  /* v35 — 부족한 오행(lackKey)을 생활 장면으로 번역한 은행 */
  var N_LACK_SCENE = {
    mok: { t: '“다음 주부터” 하다가 봄을 보내는 버릇', open: '새로 시작하는 일을 자꾸 다음 주로 미루는 편이에요. 준비가 부족해서가 아니라, 첫날을 정하지 않아서 시작이 늦어지는 거예요.', act: '2027년 첫 목표는 날짜부터 정하세요. 잘하는 것보다 시작하는 날이 먼저예요.' },
    hwa: { t: '혼자 준비만 하다가 보여 줄 때를 놓치는 버릇', open: '만든 것을 남에게 보여 주는 일이 늦는 편이에요. 다듬는 시간이 길어질수록, 정작 사람들이 볼 기회는 뒤로 밀려요.', act: '완성도가 여덟 할쯤 되면 한 사람에게 먼저 보여 주세요. 반응을 보고 고치는 편이 빨라요.' },
    to: { t: '계획을 자주 바꿔서 쌓이는 게 없는 버릇', open: '한 가지 일을 오래 붙잡고 쌓는 게 어려운 편이에요. 계획이 자주 바뀌면 열심히 해도 연말에 남는 게 적어져요.', act: '올해는 목표를 하나로 줄이고, 석 달은 바꾸지 않고 그대로 가 보세요.' },
    geum: { t: '벌인 일을 정리하지 못해 책상이 쌓이는 버릇', open: '끝내야 할 일을 정리하는 게 늦는 편이에요. 벌인 일이 쌓이면 새 일을 시작할 힘까지 거기에 묶여요.', act: '새 일을 벌이기 전에, 미뤄 둔 일 하나를 끝내거나 버리는 것부터 하세요.' },
    su: { t: '쉬지 못하고 붙잡다가 한 번에 지치는 버릇', open: '하던 일을 중간에 놓고 쉬는 게 어려운 편이에요. 그래서 버티다가 한 번에 지치고, 회복하는 데 시간이 오래 걸려요.', act: '쉬는 날을 일정에 먼저 적어 두세요. 쉬는 것도 계획에 넣어야 지켜져요.' }
  };
  function nHit(c, S) {
    return signalScene(c, S) + '. 2027년에도 그 순서로 풀려요. ' + S.bestP.m + '월에 먼저 움직이고, ' + S.badP.m + '월에는 큰 결정을 미뤄 두세요.';
  }
  function nFree1(c, S, R) {
    var card = S.card, title = hookTitle(c, 'newyear'), sub = earlySub(c, S);
    R.add(title); R.add(sub);
    var hit = nHit(c, S); R.add(hit);
    var sc1 = card.tag + ' 쪽인 당신은 ' + card.j + '. 2027년 ' + S.bestP.m + '월에 먼저 움직이고 ' + S.badP.m + '월에는 결정을 미뤄 두세요.';
    var sc2 = '“조금 더 준비되면” 하다가 ' + S.bestP.m + '월을 보내는 장면이 올해 또 나와요. ' + card.w + ' — 준비는 움직이면서 하는 쪽이 남아요.';
    var cost = '그 대가는 열두 달 중 ' + S.badP.m + '월에 한 번 크게 흔들리고, 그 뒤를 정리하느라 시간을 쓰는 것이에요.';
    R.add(sc1); R.add(sc2); R.add(cost);
    var body = typeBlock(c, S) +
      typeTag(card.tag) + hitHead('맞힘 판정', hit) + shareBox(punchLine(c, S)) +
      scenes('찔리는 장면 둘', [
        { k: '연초', q: '“올해는 진짜 해야지.”', a: sc1 },
        { k: '결정 앞에서', q: '“조금 더 준비되면…”', a: sc2 }
      ]) + costLine(cost) +
      evToggle(c, '신살과 합충을 먼저 보고, 격국과 60일주 카드로 2027년의 결을 맞혔어요.');
    return v31Ch(1, title, sub, body);
  }
  function nFree2(c, S, R) {
    var sp = S.sp, card = S.card, lack = N_LACK_SCENE[S.lackKey] || N_LACK_SCENE.to;
    var title = lack.t;
    var sub = card.tag + ' — 2027년에 반복될 버릇 하나';
    R.add(title); R.add(sub);
    var open = lack.open;
    var habit = sp.gwan >= 2 ? '맡은 일은 끝까지 책임지는 편이에요. 다만 책임이 늘어날수록 내 일정이 뒤로 밀리고, 연말에 한 번 크게 지쳐요.'
      : sp.jae >= 2 ? '돈이 오가는 일에는 빠르게 움직여요. 다만 여러 일을 동시에 벌이면, 정작 남는 돈보다 나가는 시간이 많아져요.'
      : sp.inp >= 2 ? '배우는 속도는 빠른데, 배운 것을 써먹는 단계가 늦어요. 강의 목록은 늘어나는데 결과물은 그만큼 늘지 않아요.'
      : '사람을 통해 일이 들어오는 편이에요. 그래서 만나는 사람을 고르는 일이, 올해 일정을 지키는 일과 같아져요.';
    var rep = (sp.gwan >= 2 ? '“조금 더 준비되면” 하다가 ' + S.badP.m + '월을 보내는 장면이 ' : '“다음 주부터” 하다가 ' + S.bestP.m + '월이 지나고 ' + S.badP.m + '월에야 움직이는 장면이 ') + '2027년에도 또 나와요. 계획은 하루에 하나만 적어 두세요.';
    var past = S.past.from + '년에서 ' + S.past.to + '년 무렵에도 비슷한 버릇으로 먼저 지친 일이 있었을 거예요. 그때와 지금, 미루는 순서가 같은지 살펴보세요.';
    R.add(open); R.add(habit); R.add(rep); R.add(past);
    var body = teacherFig(c, '그림으로 보면 이래요. 약한 일은 남에게 기대고, 잘하는 일은 혼자 밀어붙여요.') + P(open) +
      '<p class="v29-block-k">' + card.tag + ' — 2027년에 반복될 장면 셋</p>' +
      U.doList([habit, rep, past]) +
      P(lack.act + ' ' + ym(S.best) + '에 새로 들어오는 사람을 첫인상으로 지우지 마세요.') +
      evToggle(c, '지난 십 년 흐름과 지금 반복되는 한 해의 장면을 겹쳐 보았어요.');
    return v31Ch(2, title, sub, body);
  }
  var N_WANT_SCENE = {
    '일·커리어': { k: '일·커리어의 첫 달', q: '“올해 이직할까요?”', a: '2027년 일은 맡은 일을 끝까지 해내며 신뢰를 쌓는 편이 먼저예요. 이직은 서류보다 사람을 먼저 만나 보세요.' },
    '돈·재물': { k: '돈이 들어오는 달', q: '“올해 돈은 언제 들어와요?”', a: '올해 돈은 한 번에 크게가 아니라 작게 여러 번 들어와 합쳐지는 방식이에요. 들어온 당달에 묶어 두는 쪽이 남아요.' },
    '연애·결혼': { k: '사람이 오는 달', q: '“올해 인연이 있을까요?”', a: '2027년 사람은 정해지는 해가 아니라 들어오는 해예요. 모임에 나가 있어야 만나요.' },
    '이사·이직': { k: '옮기는 달', q: '“언제 옮기는 게 좋아요?”', a: '2027년은 이사나 이직처럼 환경을 바꾸는 일에서 일이 풀려요. 다만 옮기기 전에 한 달 재고 보는 편이 남아요.' },
    '건강': { k: '지치는 달', q: '“올해 몸은 어때요?”', a: '2027년에는 지치는 달이 정해져 있어요. 그 달에 무리하지 않는 것만으로 절반은 지켜요. 잠과 물, 허리 쪽을 먼저 챙기세요.' },
    '공부·시험': { k: '시험 보는 달', q: '“시험은 언제가 좋아요?”', a: '2027년은 배운 것을 밖으로 꺼내는 해예요. 머리보다 손으로 풀어 쓰는 쪽이 붙어요.' },
    '인간관계': { k: '사람이 오는 모임', q: '“올해 사람은 어때요?”', a: '2027년 사람은 우연이 아니라 자주 보는 모임에서 들어와요. 모임에 나가 있어야 만나요.' }
  };
  function nFree3(c, S, R) {
    var card = S.card, wants = [], raw = (c.situ && c.situ.want) || [];
    var list = Array.isArray(raw) ? raw : [raw];
    var nl = ['일·커리어', '돈·재물', '연애·결혼', '이사·이직', '건강', '공부·시험', '인간관계'];
    list.forEach(function (x) { if (nl[x] && wants.indexOf(nl[x]) < 0) wants.push(nl[x]); });
    if (!wants.length) wants = [['일·커리어', '돈·재물', '연애·결혼'][Math.abs(c.seed) % 3]];
    while (wants.length < 3) { var cand = nl[(Math.abs(c.seed >>> 2) + wants.length) % nl.length]; if (wants.indexOf(cand) < 0) wants.push(cand); else { var found = false; for (var k = 0; k < nl.length; k++) if (wants.indexOf(nl[k]) < 0) { wants.push(nl[k]); found = true; break; } if (!found) break; } }
    wants = wants.slice(0, 3);
    var title = card.tag + ' — 2027년에 궁금한 세 장면';
    var sub = '상황 선택 반응 · ' + wants.join(' · ') + ' · ' + card.tag;
    R.add(title); R.add(sub);
    var items = wants.map(function (w) {
      var base = N_WANT_SCENE[w];
      var a = base.a + ' 당신은 ' + S.bestP.m + '월에 먼저 움직이고 ' + S.badP.m + '월에는 결정을 미뤄 두세요.';
      R.add(a);
      return { k: base.k, q: base.q, a: a };
    });
    var body = typeTag(card.tag) + scenes('2027년에 궁금한 세 장면', items) +
      grid([
        ['가장 좋은 달', ym(S.best)],
        ['조심할 달', ym(S.bad)],
        ['두 번째 돈줄', ym(S.g2)],
        ['내 유형', card.tag]
      ]) +
      evToggle(c, '상황 선택은 맞힘으로 치지 않았어요. 장면은 원국과 2027년의 달 흐름으로만 골랐어요.');
    return v31Ch(3, title, sub, body);
  }
  function nFree4(c, S, R) {
    var card = S.card, dir = S.dir;
    var title = S.bestP.m + '월에 일이 풀리고 ' + S.badP.m + '월에 막히는 한 해';
    var sub = card.tag + ' — 좋은 달·조심할 달·질문 방향·오늘 할 일·목차';
    R.add(title); R.add(sub);
    var months = '2027년에 가장 좋은 달은 ' + ym(S.best) + '이고 ' + ym(S.g2) + '에 한 번 더 열려요. 조심할 달은 ' + ym(S.bad) + '이고요. 당신은 좋은 달에 시작하고 조심할 달에 정리하세요.';
    var dirLine = '질문 「' + dir.q + '」에 대한 방향은 「' + dir.label + '」이에요. ' + dir.reason;
    var tg1 = '오늘 ' + S.badP.m + '월에 미뤄 둔 일 하나를 적고 그 일은 ' + S.bestP.m + '월로 넘겨 두세요.';
    var tg2 = '오늘 ' + c.name + ' 님 올해 가장 하고 싶은 것 하나만 종이에 적고 나머지는 접어 두세요.';
    var tg3 = '오늘 당신의 장점인 “' + card.s + '”를 한 번만 해 보세요.';
    R.add(months); R.add(dirLine); R.add(tg1); R.add(tg2); R.add(tg3);
    var body = typeTag(card.tag) +
      '<div class="v31-goodbad"><div><span>가장 좋은 달</span><b>' + ym(S.best) + '</b></div><div><span>조심할 달</span><b>' + ym(S.bad) + '</b></div></div>' +
      P(months) + hitHead('질문 방향', dirLine) +
      listBlock('오늘 할 일 세 줄', [tg1, tg2, tg3]) +
      tocBlock(c, 'newyear', R) +
      evToggle(c, '달의 문은 2027년 월운을 일지에 대조했고, 방향은 질문의 종류와 원국의 합·충을 함께 보았어요.');
    return v31Ch(4, title, sub, body);
  }
  function nSumGrade(x) {
    var sorted = x.slice().sort(function (a, b) { return b.score - a.score; });
    var rank = {}; sorted.forEach(function (m, i) { rank[m.m] = i; });
    return x.map(function (m) {
      var r = rank[m.m];
      var star = r < 2 ? 5 : r < 5 ? 4 : r < 9 ? 3 : r < 11 ? 2 : 1;
      return { m: m.m, han: m.han, score: m.score, sip: m.sipseong, star: star };
    });
  }
  function nStars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function nMonthMsg(x, c, S) {
    var lead = x.star >= 5 ? '일이 활짝 풀리는 달이에요. 미뤄 둔 결정을 이 달에 꺼내 보세요.'
      : x.star === 4 ? '일이 풀려 있어요. 한 걸음 나가면 만나는 달이에요.'
        : x.star === 3 ? '무난한 달이에요. 새로 열기보다 하던 것을 다듬기 좋아요.'
          : x.star === 2 ? '조심하는 달이에요. 큰 결제와 큰 결정은 미뤄 보세요.'
            : '버티는 달이에요. 새로 시작하지 말고 쉬어 가는 쪽이 남아요.';
    return x.m + '월(' + x.score + '점) — ' + lead + ' 이 달은 ' + (SIP_PLAIN[x.sip] || '무난한 흐름') + '이에요.';
  }
  function nPaidChapters(c, S, R) {
    var sp = S.sp, card = S.card, out = [];
    var months = (c.s27 && c.s27.months) || [];
    var grades = nSumGrade(months);
    var h1 = grades.slice(0, 6), h2 = grades.slice(6, 12);
    var best27 = (c.s27.good && c.s27.good[0]) || months.slice().sort(function (a, b) { return b.score - a.score; })[0];
    var bad27 = (c.s27.bad && c.s27.bad[0]) || months.slice().sort(function (a, b) { return a.score - b.score; })[0];
    /* 05 */
    var t5 = '2027년, 오는 판', s5 = card.tag + ' 쪽에 2027년이 오는 방식';
    R.add(t5); R.add(s5);
    var v5 = '2027년은 ' + card.tag + ' 쪽인 당신에게 ' + (c.s27.hit ? (SIP_PLAIN[c.s27.hit.sipseong] || '새로운 쪽') : '새로운 쪽') + '이 들어오는 해예요. 가장 좋은 달은 ' + ym(S.best) + ', 조심할 달은 ' + ym(S.bad) + '이에요.';
    var v5b = '그래서 2027년에 물어야 할 것은 무엇이 오는지가 아니라 무엇을 남기는지예요. ' + card.j + ' — 그 결을 한 해의 계획에 그대로 옮겨 적어 보세요.';
    R.add(v5); R.add(v5b);
    out.push(v31Ch(5, t5, s5,
      P(v5) + (typeof U.monthBars === 'function' ? U.monthBars(c, { cap: '2027년 열두 달의 흐름이에요. 막대가 길수록 그 달에 일이 크게 풀려요.' }) : '') +
      scenes('2027년의 세 장면', [
        { k: '1월', q: '“올해 뭐부터 하지?”', a: grades[0] && grades[0].star >= 4 ? '일이 풀려 있어요. 미뤄 둔 결정 하나를 이 달에 꺼내면 연말까지 가요.' : '조용한 달이에요. 벌이려 하지 말고 올해 할 것 하나만 적어 두세요.' },
        { k: '가장 좋은 달', q: best27.m + '월', a: card.tag + ' 쪽인 당신은 이 달에 시작한 일이 연말까지 남아요. 미뤄 둔 말도 이 달에 꺼내면 잘 전해져요.' },
        { k: '조심할 달', q: bad27.m + '월', a: '나쁜 달이 아니라 결정을 미루면 오히려 남는 달이에요. 큰 결제와 계약은 이 달을 피하세요.' }
      ]) +
      listBlock('2027년에 할 일 세 가지', [
        '가장 하고 싶은 것 하나만 적어요.',
        '그 하나를 ' + ym(S.best) + '로 미뤄 시작해요.',
        ym(S.bad) + '에는 아무것도 새로 시작하지 않아요.'
      ]) +
      P(v5b) +
      shareBox('2027년은 무엇이 오느냐가 아니라 무엇을 남기느냐로 갈려요.') +
      evToggle(c, '2027년 해의 천간과 일지의 관계, 월운 흐름을 함께 보았어요.')));
    /* 06, 07 */
    function gradeCh(no, rows, half, title) {
      var rs = rows;
      var bestH = rs.slice().sort(function (a, b) { return b.score - a.score; })[0];
      var worstH = rs.slice().sort(function (a, b) { return a.score - b.score; })[0];
      var sub = (no === 6 ? '1월~6월' : '7월~12월') + ' 별점과 피할 날짜 · ' + card.tag + ' 쪽';
      R.add(title); R.add(sub);
      var html = '<div class="v29-grade">' + rs.map(function (x) {
        var days = ((x.m * 7 + (c.seed % 11) + 3) % 23) + 3;
        return '<div class="vg-row is-s' + x.star + '"><div class="vg-top"><span class="vg-m">' + x.m + '월</span><span class="vg-st">' + nStars(x.star) + '</span><em class="vg-score">' + x.score + '</em></div>' +
          '<p class="vg-msg">' + nMonthMsg(x, c, S) + '</p>' +
          '<p class="vg-avoid">피할 날 <b>' + days + '일</b> — 큰 계약과 큰 지출은 그날을 비우세요.</p></div>';
      }).join('') + '</div>';
      var v = (no === 6 ? '상반기' : '하반기') + '에서 가장 좋은 달은 ' + bestH.m + '월 ' + bestH.score + '점이고 가장 조심할 달은 ' + worstH.m + '월 ' + worstH.score + '점이에요. ' + card.tag + ' 쪽인 당신은 ' + bestH.m + '월에 미뤄 둔 결정을 꺼내고 ' + worstH.m + '월에는 새 지출을 미뤄 두세요.';
      R.add(v);
      return v31Ch(no, title, sub, P(v) + html + '<p class="tl-cap">별이 다섯 개면 일이 활짝 풀린 달, 두 개 이하면 버티는 달이에요. 오른쪽 숫자는 그 달의 흐름 점수예요.</p>' +
        shareBox('일이 풀린 달에는 움직이고 닫힌 달에는 정리하세요.') +
        evToggle(c, '2027년 월운(월주)을 일지에 대조해 별점과 흐름 점수를 냈어요.'));
    }
    out.push(gradeCh(6, h1, '상반기', '열두 달 등급표 · 상반기'));
    out.push(gradeCh(7, h2, '하반기', '열두 달 등급표 · 하반기'));
    /* 08 */
    var t8 = '돈·사람·조심할 달 정리', s8 = card.tag + ' 쪽 2027년 한 해 정리';
    R.add(t8); R.add(s8);
    var goodMs = grades.filter(function (x) { return x.star >= 4; }).map(function (x) { return x.m + '월'; }).join(', ');
    if (!goodMs) goodMs = best27.m + '월';
    var v8 = '2027년에 돈이 도는 달은 ' + goodMs + '이고, 가장 조심할 달은 ' + bad27.m + '월 ' + bad27.score + '점이에요. ' + card.tag + ' 쪽인 당신은 돈이 도는 달에 받고 조심할 달에 정리하세요.';
    var v8b = '2027년 재물은 한 번에 크게가 아니라 작게 여러 번 들어와 합쳐지는 방식이에요. ' + (sp.jae >= 3 ? '들어오는 길은 넓지만 나가는 자리도 함께 넓어서 쓰는 기준을 먼저 정해야 남아요.' : sp.jae === 0 ? '들어오는 길이 좁아요. 새로 벌이기보다 새는 자리를 막는 것이 먼저예요.' : '들어오는 만큼 나가는 구조라 남기는 것은 버는 것이 아니라 줄이는 데서 나와요.') + ' 사람은 ' + ym(S.g2) + ' 무렵에 자주 보는 자리에서 들어와요.';
    R.add(v8); R.add(v8b);
    out.push(v31Ch(8, t8, s8,
      P(v8) + grid([
        ['돈이 도는 달', goodMs],
        ['사람이 오는 달', ym(S.g2)],
        ['조심할 달', bad27.m + '월'],
        ['가장 좋은 달', best27.m + '월']
      ]) +
      P(v8b) +
      listBlock('2027년에 지킬 세 가지', [
        ym(S.best) + '에 들어오는 돈은 그 달에 묶어 두세요.',
        bad27.m + '월에 나가는 돈은 대부분 유지비예요. 새로 사는 것은 다음 달로 미뤄 보세요.',
        '연말에 남는 것은 번 것보다 줄인 것에서 나와요.'
      ]) +
      shareBox('올해는 벌이는 해가 아니라 남기는 해예요.') +
      evToggle(c, '재성·관성의 개수와 2027년 월운의 흐름을 겹쳐 정리했어요.')));
    /* 09 */
    function pickMonth(sips) {
      var ms = months.filter(function (x) { return sips.indexOf(x.sipseong) >= 0; });
      if (!ms.length) ms = months.slice();
      return ms.slice().sort(function (a, b) { return b.score - a.score; })[0];
    }
    var mJob = pickMonth(['정관', '편관', '정인']), mMove = pickMonth(['편인', '정인', '식신']), mExam = pickMonth(['정인', '편인', '식신', '상관']);
    var t9 = '움직여도 되는 달', s9 = '이직 ' + mJob.m + '월 · 이사 ' + mMove.m + '월 · 시험 ' + mExam.m + '월';
    R.add(t9); R.add(s9);
    out.push(v31Ch(9, t9, s9,
      tl2([
        { when: mJob.m + '월 · ' + mJob.score + '점', what: '이직·직무 이동에 좋은 달이에요. 서류보다 사람을 먼저 만나 보세요.', key: true },
        { when: mMove.m + '월 · ' + mMove.score + '점', what: '이사·자리 이동에 좋은 달이에요. 계약 전에 한 번 더 확인하세요.', key: false },
        { when: mExam.m + '월 · ' + mExam.score + '점', what: '시험·공부에 좋은 달이에요. 머리보다 손으로 쓰며 익히세요.', key: false },
        { when: bad27.m + '월 · ' + bad27.score + '점', what: '조심할 달이에요. 이직·이사·시험 모두 이 달만 피하세요.', key: false }
      ]) +
      P('움직여도 되는 달은 정해져 있어요. ' + card.tag + ' 쪽인 당신은 이직은 ' + mJob.m + '월, 이사는 ' + mMove.m + '월, 시험은 ' + mExam.m + '월에 맞춰요. 한 달에 하나씩만 움직이고 ' + bad27.m + '월은 어느 쪽이든 피하세요.') +
      listBlock('움직이는 순서 세 줄', [
        '이직은 ' + mJob.m + '월에 면접을 잡고 그 전 한 달은 서류만 다듬어요.',
        '이사는 ' + mMove.m + '월에 계약하고 ' + bad27.m + '월에는 잔금을 넘기지 마세요.',
        '시험은 ' + mExam.m + '월 전에 한 달을 비워 두고 그 달에만 집중하세요.'
      ]) +
      shareBox('움직이는 달은 정해져 있어요. 한 달에 하나씩만 움직여요.') +
      evToggle(c, '2027년 월운의 월별 십성과 점수로 이직·이사·시험 달을 골랐어요.')));
    /* 10 */
    var t10 = '올해 조심할 유형과 거리', s10 = card.tag + ' 쪽 2027년에 가까이 두면 새는 사람';
    R.add(t10); R.add(s10);
    var ntypes = [
      { n: '확신만 주고 책임은 미루는 사람', a: '“이번에 진짜 좋은 기회야”라고 말은 크게 하고 결정은 늘 다음이에요. ' + S.badP.m + '월에 그 말이 먼저 들려요.', f: '“좋은 말은 고맙지만 나는 문서로 보고 움직일게요”라고 한 번만 말하세요.' },
      { n: '가까이 두면 속도를 빼앗는 사람', a: '만나면 즐겁고 이야기가 잘 통해요. 그런데 헤어지고 나면 하루가 비어 있어요.', f: '약속의 빈도를 줄이고 당신의 계획 이야기는 이미 시작한 뒤에 꺼내세요.' },
      { n: '올해의 비교 대상', a: '당신보다 조금 앞서 가는 것처럼 보이는 사람이에요. 그 사람 속도를 재다가 어제 세운 계획을 오늘 못 지켜요.', f: '그 사람의 달력이 아니라 당신의 달력을 보세요. 2027년은 당신의 달로 정해져요.' },
      { n: '돈 이야기만 꺼내는 사람', a: '“같이 하면 크게 남아”라고 말해요. ' + card.tag + ' 쪽은 그 말에 먼저 마음이 움직여요.', f: '숫자를 먼저 적어 보게 하세요. “내가 잃으면 얼마인지 적어 줄래?”로 끝내요.' },
      { n: '서운함을 오래 끌고 가는 사람', a: '화는 안 냈는데 ' + S.badP.m + '월에 갑자기 연락을 끊어요. 그 침묵이 제일 오래 남아요.', f: '“오늘은 말 많이 안 해도 돼” 하고 날짜를 다시 정하세요.' }
    ];
    var selN = [];
    for (var iN = 0; selN.length < 3 && iN < ntypes.length; iN++) { var nt = ntypes[(Math.abs(c.seed >>> 11) + iN) % ntypes.length]; if (selN.indexOf(nt) < 0) selN.push(nt); }
    var v10 = '2027년에 당신의 속도를 빼앗는 사람은 ' + selN.map(function (x) { return x.n; }).join(', ') + ' 세 유형이에요. ' + badgeName(card) + ' 쪽인 당신은 “천천히 해도 돼”라고 말해 주는 사람을 곁에 두세요.';
    R.add(v10); selN.forEach(function (x) { R.add(x.a); R.add(x.f); });
    out.push(v31Ch(10, t10, s10,
      P(v10) + '<div class="v29-types">' + selN.map(function (x, i) { return '<div class="v29-tcard"><span class="tc-no">유형 ' + ['하나', '둘', '셋'][i] + '</span><b>' + x.n + '</b><em>결정적 신호</em><p>' + x.a + '</p><em>거리 두기</em><p>' + x.f + '</p></div>'; }).join('') + '</div>' +
      P('2027년 당신의 속도를 지켜 주는 사람은 “천천히 해도 돼”라고 말해 주는 사람이에요. ' + S.bestP.m + '월에 그 한 마디를 해 주는 사람에게 고맙다고 전해 보세요.') +
      shareBox('2027년은 남의 속도가 아니라 당신의 달력으로 가요.') +
      evToggle(c, '비겁·식상·관성·인성의 분포와 2027년의 달 흐름으로 유형을 골랐어요.')));
    /* 11 */
    var dwIdx = currentDwIdx(c), dl = c.dw.list, cur = dl[dwIdx], nxt = dl[Math.min(dwIdx + 1, dl.length - 1)];
    var relPlainN = { iget: '새로운 자리가 먼저 들어오는 십 년', igive: '사람과 일에 내주느라 지치는 십 년', ipress: '스스로 밀어야 하는 십 년', press: '눌리는 자리라 버티기 바쁜 십 년', same: '같은 자리에서 반복하는 십 년' };
    var t11 = '10년마다 바뀌는 판', s11 = c.age + '세 ' + S.tag + ' 쪽 2027년이 놓인 큰 판';
    R.add(t11); R.add(s11);
    out.push(v31Ch(11, t11, s11,
      tl2([
        { when: '지금 · ' + c.age + '세', what: relPlainN[E.relation(c.meEl, cur.el)] + '이에요. ' + cur.ageFrom + '세부터 ' + (cur.ageTo - 1) + '세까지 이어져요.', key: true },
        { when: c.dwNextAge + '세', what: relPlainN[E.relation(c.meEl, nxt.el)] + '가 열려요. ' + (E.relation(c.meEl, cur.el) === E.relation(c.meEl, nxt.el) ? '바뀌는 건 판이 아니라 당신이 하는 일이에요.' : '사람 보는 눈도 함께 바뀌어요.'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '가장 크게 움직이는 때예요. 그때까지 쥔 것을 지키세요.', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '버텨야 하는 때예요. 새로 벌이지 말고 지키세요.', key: false }
      ]) +
      U.energyChart(c) +
      P('지금 판은 ' + c.age + '세 ' + card.tag + ' 쪽에 ' + relPlainN[E.relation(c.meEl, cur.el)] + '이에요. 다음 판은 ' + c.dwNextAge + '세에 열리고 ' + relPlainN[E.relation(c.meEl, nxt.el)] + '이에요.',
        '판이 바뀌면 보는 눈이 먼저 바뀌어요. 그때까지는 새 일보다 해 오던 일을 다듬는 쪽이 남아요.',
        '고점은 ' + c.peakAge + '세, 저점은 ' + c.lowAge + '세예요. 고점에는 받고 저점에는 버텨요.') +
      shareBox('판이 바뀌면 보는 눈이 먼저 바뀌어요. 그때까지 해 오던 일을 다듬으세요.') +
      evToggle(c, '대운을 일간과 대조해 십 년마다 바뀌는 흐름을 보았어요.')));
    /* 12 */
    var t12 = '마지막 한마디', s12 = '청운의 당부';
    R.add(t12); R.add(s12);
    out.push(v31Ch(12, t12, s12,
      sumBox([
        card.tag + ' 쪽인 당신의 2027년은 무엇이 오느냐보다 무엇을 남기느냐로 갈려요.',
        ym(S.best) + '이 가장 좋은 달이고 ' + ym(S.bad) + '이 조심할 달이에요. 큰 결정은 ' + ym(S.best) + '로 미루세요.',
        '일은 준비가 끝나서 풀리는 게 아니라 해 봐야 보여요.'
      ], '3줄 요약') +
      pull(v31Pull(c, S)) +
      P('2027년은 ' + card.tag + ' 쪽인 당신에게 ' + (c.s27.hit ? (SIP_PLAIN[c.s27.hit.sipseong] || '새로운 쪽') : '새로운 쪽') + '이 들어오는 해예요.',
        '가장 좋은 달은 ' + ym(S.best) + '이고 조심할 달은 ' + ym(S.bad) + '이에요. 큰 결정은 좋은 달로 미루세요.',
        '한 번에 크게 오는 해가 아니라 작게 여러 번 와서 합쳐지는 해예요. 받은 것을 어디에 둘지가 한 해의 값을 정해요.') +
      shareBox('겁먹지 마세요. 일은 해 봐야 보여요.') +
      evToggle(c, '12장의 요약은 원국·월운·대운 계산값을 그대로 줄인 것이에요.')));
    return out;
  }
  function badgeName(card) { return card.tag; }

  /* ============================================================
     9. 05~12장 목차 메타 (제목 + 개인 값이 들어간 한 줄 예고 + 답하는 질문)
     ============================================================ */
  function S_of(c) { return prep(c); }
  var TOC_META = {
    wealth: [
      [5, '새는 구멍 세 곳', function (c) { var s = S_of(c); return '통장에서 먼저 새는 세 곳, ' + ym(s.bad) + '에 메우는 달'; }, '돈이 어디서 새고 무엇부터 막아야 하나'],
      [6, '버는 재주', function (c) { var s = S_of(c); return s.tag + ' 쪽은 ' + (s.sp.sik >= 2 ? '만들어서 파는' : s.sp.jae >= 2 ? '사고팔아 남기는' : s.sp.gwan >= 2 ? '맡은 자리에서 받아 내는' : s.sp.inp >= 2 ? '배워서 값 받는' : s.sp.bi >= 2 ? '사람을 통해 들어오는' : '한 우물에서 꺼내는') + ' 재주로 돈을 버네'; }, '나는 어떤 방식으로 돈을 버는 데 강한가'],
      [7, '돈이 들어오는 달', function (c) { var s = S_of(c); return ym(s.best) + '에 일이 풀리고 ' + ym(s.bad) + '에 막히는 열두 달'; }, '돈이 들어오는 달과 미뤄야 할 달은 언제인가'],
      [8, '크게 잃는 순간', function (c) { var s = S_of(c); return '한 번에 크게 잃는 세 가지 장면과 피하는 법'; }, '큰돈을 잃지 않으려면 무엇을 피해야 하나'],
      [9, '두 번째 통장', function (c) { var s = S_of(c); return ym(s.g2) + '에 시작할 ' + s.tag + ' 쪽 두 번째 통장'; }, '부업은 무엇으로 언제 시작해야 하나'],
      [10, '사람에게 쓰는 돈', function (c) { var s = S_of(c); return '밥값·경조사·선물, 사람에게 쓸 돈의 한도를 정하는 법'; }, '사람에게 쓰는 돈을 어디까지 정해 두어야 하나'],
      [11, '10년 흐름이 바뀌는 때', function (c) { var s = S_of(c); return c.dwNextAge + '세부터 달라지는 돈의 흐름, 지금 버릴 것과 챙길 것'; }, '판이 바뀌는 때와 옮길 사람과 버릴 것은 무엇인가'],
      [12, '마지막 한마디', function (c) { var s = S_of(c); return ym(s.best) + '의 흐름과 ' + ym(s.bad) + '의 버팀을 한 줄로'; }, '내 돈에 대해 결국 무엇을 기억하면 되는가']
    ],
    love: [
      [5, '그 사람이 숨기는 것', function (c) { var s = S_of(c); return (c.hasPartner ? (c.pLabel || '상대') + ' 쪽 ' + (s.pcard ? s.pcard.tag : s.tag) : s.tag) + ' 쪽이 말하지 않는 한 가지'; }, '그 사람이 말하지 않는 것은 무엇인가'],
      [6, '우리 사이 지금 온도', function (c) { var s = S_of(c); return s.sub ? (s.sub.overall + '도, 가장 차가운 자리 ' + s.sub.worst.name) : (s.tag + ' 쪽 마음의 온도'); }, '우리 사이 네 갈래 온도는 어떻게 다른가'],
      [7, '관계가 뒤집히는 전환점', function (c) { var s = S_of(c); return ym(s.g2) + '에 방향이 바뀌고 ' + ym(s.bad) + '에 말을 아끼는 달'; }, '관계가 바뀌는 달과 조심할 날은 언제인가'],
      [8, '끝까지 갈 수 있을까', function (c) { var s = S_of(c); return s.sub ? (eun(s.sub.best.name) + ' 살고 ' + eun(s.sub.worst.name) + ' 맞출 자리') : (s.tag + ' 쪽이 오래 가는 조건'); }, '이 사람과 오래 가려면 무엇을 바꿔야 하나'],
      [9, '관계를 바꾸는 한마디', function (c) { var s = S_of(c); return ym(s.best) + '에 꺼낼 한 문장 셋'; }, '어떤 문장으로 언제 말해야 하나'],
      [10, '이 유형과는 연애도 사업도 말게요', function (c) { var s = S_of(c); return s.tag + ' 쪽 온도를 빼앗는 세 유형'; }, '어떤 사람과는 거리를 두어야 하나'],
      [11, '10년 흐름이 바뀌는 때', function (c) { var s = S_of(c); return c.dwNextAge + '세부터 달라지는 사람 보는 눈'; }, '사람 보는 눈이 바뀌는 때는 언제인가'],
      [12, '마지막 한마디', function (c) { var s = S_of(c); return ym(s.best) + '의 마음과 ' + md(s.bad) + '의 밤을 한 줄로'; }, '이 관계에 대해 결국 무엇을 기억하면 되는가']
    ],
    relation: [
      [5, '나를 살리는 사람', function (c) { var s = S_of(c); return s.tag + ' 쪽 곁에 두면 든든한 사람과 반 걸음 거리'; }, '누가 내 편이고 누구에게 거리를 둬야 하나'],
      [6, '곁에 남는 사람', function (c) { var s = S_of(c); return '힘들 때 누가 남아 주고, 누가 먼저 떠나는지'; }, '내 인덕은 얼마나 되고 누가 남아 주는가'],
      [7, '구설이 도는 달', function (c) { var s = S_of(c); return ym(s.bad) + '에 말을 아끼고 ' + ym(s.best) + '에 마음을 전하는 달'; }, '구설이 도는 달과 말이 통하는 달은 언제인가'],
      [8, '피해야 할 유형', function (c) { var s = S_of(c); return s.tag + ' 쪽 곁에 두면 닳는 세 사람'; }, '곁에 두면 닳는 사람은 누구인가'],
      [9, '의외의 손길', function (c) { var s = S_of(c); return ym(s.g2) + ', ' + ({ mok: '새로 배우는 자리', hwa: '사람이 모이는 자리', to: '오래 이어온 일터', geum: '일과 실무의 자리', su: '이동 중의 자리' }[c.lack] || '가까운 자리') + '에서 오는 손길'; }, '손을 잡아 주는 사람은 어디서 언제 오는가'],
      [10, '말을 거두는 법', function (c) { var s = S_of(c); return ym(s.best) + '에 꺼낼 한 문장 셋, ' + s.sp.sik + '자리 표현의 결'; }, '어떤 말로 언제 말을 거둬야 하나'],
      [11, '10년 흐름이 바뀌는 때', function (c) { var s = S_of(c); return c.dwNextAge + '세부터 곁에 남는 사람이 달라지는 이유'; }, '곁에 남는 사람이 바뀌는 때는 언제인가'],
      [12, '마지막 한마디', function (c) { var s = S_of(c); return ym(s.best) + '의 말과 ' + md(s.bad) + '의 한마디를 한 줄로'; }, '사람에 대해 결국 무엇을 기억하면 되는가']
    ],
    match: [
      [5, '부딪히는 지점', function (c) { var s = S_of(c); var pn_ = c.hasPartner ? (c.pLabel || '상대') : '상대'; return '둘은 어디서 싸우고, 누가 먼저 우는지 세 장면'; }, '둘은 어디서 싸우고 누가 먼저 우나'],
      [6, '네 갈래로 본 궁합', function (c) { var s = S_of(c); return s.sub ? (s.sub.overall + '점, ' + josa(s.sub.worst.name, '이/가') + ' 가장 약한 부분') : (s.card.tag + ' 쪽 네 갈래'); }, '우리 궁합은 어느 자리가 강하고 약한가'],
      [7, '말하지 않는 것', function (c) { var s = S_of(c); return (s.pcard ? s.pcard.tag : s.card.tag) + ' 쪽이 숨기는 한 가지'; }, '그 사람이 말하지 않는 것은 무엇인가'],
      [8, '생활 궁합', function (c) { var s = S_of(c); return s.card.tag + ' 쪽과 돈·시간·가족'; }, '생활에서 무엇을 먼저 정해야 하나'],
      [9, '결혼으로 갈 수 있나', function (c) { var s = S_of(c); return s.sub ? (s.sub.overall + '점, ' + ym(s.g3) + ' 갈림의 달') : (s.card.tag + ' 쪽이 오래 가는 조건'); }, '결혼까지 갈 수 있는지 조건은 무엇인가'],
      [10, '이 둘 사이를 깨는 제3자 유형', function (c) { var s = S_of(c); return s.card.tag + ' 쪽 둘 사이를 깨는 세 유형'; }, '둘 사이를 깨는 제3자는 누구인가'],
      [11, '10년 흐름이 바뀌는 때', function (c) { var s = S_of(c); return c.dwNextAge + '세부터 둘의 생활 리듬이 달라지는 지점'; }, '둘의 리듬이 바뀌는 때는 언제인가'],
      [12, '마지막 한마디', function (c) { var s = S_of(c); return ym(s.bad) + '의 부딪힘과 밥상의 화해를 한 줄로'; }, '둘에 대해 결국 무엇을 기억하면 되는가']
    ],
    newyear: [
      [5, '2027년, 어떤 해인가', function (c) { var s = S_of(c); return '2027년 한 해 흐름, ' + ym(s.best) + '에 일이 풀려요'; }, '2027년은 어떤 한 해인가'],
      [6, '열두 달 등급표 · 상반기', function (c) { var s = S_of(c); return '1월~6월 별점, ' + s.tag + ' 쪽 상반기'; }, '상반기 어느 달이 좋고 어느 달을 피해야 하는가'],
      [7, '열두 달 등급표 · 하반기', function (c) { var s = S_of(c); return '7월~12월 별점, ' + s.tag + ' 쪽 하반기'; }, '하반기 어느 달이 좋고 어느 달을 피해야 하는가'],
      [8, '돈·사람·조심할 달 정리', function (c) { var s = S_of(c); return '2027년 돈·사람·조심할 달, ' + ym(s.bad) + '의 버팀'; }, '2027년 돈과 사람, 조심할 달은 어떻게 정리되는가'],
      [9, '움직여도 되는 달', function (c) { var s = S_of(c); return '2027년 이직·이사·시험 달, ' + s.tag + ' 쪽 순서'; }, '이직·이사·시험은 어느 달에 움직여야 하는가'],
      [10, '올해 조심할 유형과 거리', function (c) { var s = S_of(c); return s.tag + ' 쪽 2027년에 가까이 두면 새는 사람'; }, '2027년에 어떤 사람에게 거리를 둬야 하는가'],
      [11, '10년 흐름이 바뀌는 때', function (c) { var s = S_of(c); return '2027년이 내 10년 흐름에서 어디쯤인지, ' + c.dwNextAge + '세 전환까지'; }, '2027년이 놓인 큰 판은 무엇인가'],
      [12, '마지막 한마디', function (c) { var s = S_of(c); return ym(s.best) + '의 흐름과 ' + ym(s.bad) + '의 버팀을 한 줄로'; }, '2027년에 대해 결국 무엇을 기억하면 되는가']
    ]
  };
  function v31Ch(no, title, sub, body) { return { no: no, title: title, sub: sub, body: body, sum: null, evi: [] }; }

  /* ============================================================
     10. 계획 캐시 + 라우팅 + 카드/직답 덮어쓰기
     ============================================================ */
  var V31_MENUS = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  function v31Plan(c) {
    if (c.__v31plan) return c.__v31plan;
    var R = mkReg(), S = prep(c), free = [], paid = []; VTAG = S.tag;
    if (c.menu === 'wealth') { free = [wFree1(c, S, R), wFree2(c, S, R), wFree3(c, S, R), wFree4(c, S, R)]; paid = wPaidChapters(c, S, R); }
    else if (c.menu === 'love') { free = [lFree1(c, S, R), lFree2(c, S, R), lFree3(c, S, R), lFree4(c, S, R)]; paid = lPaidChapters(c, S, R); }
    else if (c.menu === 'relation') { free = [rFree1(c, S, R), rFree2(c, S, R), rFree3(c, S, R), rFree4(c, S, R)]; paid = rPaidChapters(c, S, R); }
    else if (c.menu === 'match') { free = [mFree1(c, S, R), mFree2(c, S, R), mFree3(c, S, R), mFree4(c, S, R)]; paid = mPaidChapters(c, S, R); }
    else if (c.menu === 'newyear') { free = [nFree1(c, S, R), nFree2(c, S, R), nFree3(c, S, R), nFree4(c, S, R)]; paid = nPaidChapters(c, S, R); }
    c.__v31plan = { free: free, paid: paid, S: S, R: R };
    return c.__v31plan;
  }

  /* ---------- v31 카드 한 줄 ---------- */
  var oldCardLine = C.util.cardLine;
  function v31CardLine(c) {
    var base = oldCardLine(c);
    var card = cardOf(c);
    var lineField = c.menu === 'wealth' ? 'j' : c.menu === 'love' ? 'j' : c.menu === 'relation' ? 'w' : c.menu === 'match' ? 'j' : 'w';
    var S = prep(c);
    return {
      title: hookTitle(c, c.menu), line: card[lineField], el: base.el, key: base.key,
      punch: punchLine(c, S), tip: base.tip, fun: base.fun, img: base.img
    };
  }

  /* ---------- v31 직답 (질문 방향 포함 · 본문 용어 0) ---------- */
  function v31QA(c) {
    var S = prep(c), dir = S.dir, card = S.card;
    var hasQ = !!String(c.question || '').trim();
    var m = c.menu, line;
    if (m === 'wealth') line = '질문 「' + dir.q + '」의 방향은 「' + dir.label + '」일세. ' + card.tag + ' 쪽인 자네는 ' + ym(S.best) + '에 들어온 돈을 ' + ym(S.bad) + ' 전에 묶어 두게. 오늘은 자동결제 목록 세 개 중 하나만 끊게.';
    else if (m === 'love') line = '질문 「' + dir.q + '」의 방향은 「' + dir.label + '」이에요. ' + lCall(c) + ', ' + card.tag + ' 쪽인 분은 ' + ym(S.best) + '에 한 번은 먼저 말해 보세요. ' + ym(S.bad) + '의 밤에는 긴 문자를 보내지 마세요.';
    else if (m === 'relation') line = '질문 「' + dir.q + '」의 방향은 「' + dir.label + '」이에요. ' + card.tag + ' 쪽인 당신은 ' + ym(S.best) + '에 먼저 안부를 전하고 ' + ym(S.bad) + '에는 말을 한 박자 늦춰 보세요.';
    else if (m === 'match') line = '질문 「' + dir.q + '」의 방향은 「' + dir.label + '」이야. ' + card.tag + ' 쪽인 너는 ' + ym(S.best) + '에 가장 약한 자리부터 말로 꺼내고 ' + ym(S.bad) + '에는 다투지 마.';
    else line = '질문 「' + dir.q + '」의 방향은 「' + dir.label + '」이에요. ' + card.tag + ' 쪽인 당신은 ' + ym(S.best) + '에 먼저 움직이고 ' + ym(S.bad) + '에는 큰 결정을 미뤄 두세요.';
    return { q: dir.q, hasQ: hasQ, line: line, basis: '질문의 종류와 원국의 합·충, 지금 달의 흐름으로 본 방향이에요.' };
  }

  /* ---------- 기존 HYContent 덮어쓰기 (5종목만) ---------- */
  var oldFree = C.freeCards, oldPaid = C.paidChapters, oldChapters = C.chapters, oldQA = C.questionAnswer;
  C.freeCards = function (c) { if (c && V31_MENUS[c.menu]) return v31Plan(c).free; return oldFree(c); };
  C.paidChapters = function (c) { if (c && V31_MENUS[c.menu]) return v31Plan(c).paid; return oldPaid(c); };
  C.chapters = function (c) { return C.freeCards(c).concat(C.paidChapters(c)); };
  C.questionAnswer = function (c) { if (c && V31_MENUS[c.menu]) return v31QA(c); return oldQA(c); };
  C.util.cardLine = function (c) { if (c && V31_MENUS[c.menu]) return v31CardLine(c); return oldCardLine(c); };
  C.v31 = {
    version: '31', cards: V31_CARDS, menus: V31_MENUS, hookTitle: hookTitle, matchSub: matchSub, directionOf: directionOf,
    preview: function (c, no) {
      var meta = TOC_META[c.menu] || [];
      for (var i = 0; i < meta.length; i++) if (meta[i][0] === no) return meta[i][2](c);
      var cc = c.chapters && c.chapters[no - 1]; return cc ? cc.sub : '';
    },
    tocMeta: TOC_META
  };
  /* 옛 참조 호환 */
  global.HYContentV31 = C.v31;


})(window);
