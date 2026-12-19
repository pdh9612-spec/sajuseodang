/* ============================================================
   사주서당(四柱書堂) — content.js  (v9.1 · 2026-12-16)
   · 톤: 정통 명리 전문가 1인 — 상품(파트)별 전담 선생이 처음부터 끝까지 맡는다
        재회 → 연지 선생 · 인연/혼인 → 월하 선생 · 신년/대운 → 태을 선생
        연애/속마음 → 청담 선생 · 궁합 → 삼명 선생
   · 문체: 전원 정중한 존댓말(…입니다 / …로 읽힙니다 / …짚어야 합니다). 반말·2인칭 혼용 없음.
   · 구조: 공통 무료 01~04장(3~4문단 심층 서사) + 상품별 본편 05~N장
   · 상대 원국 미입력 분기에서는 '상대'·'두 사람'을 전제한 문장을 만들지 않는다.
   ============================================================ */
(function (global) {
  'use strict';
  var E = global.HYEngine;
  var PR = global.HYPro;

  /* ---------------------------------------------------------
     0. 문장 도우미
     --------------------------------------------------------- */
  /* 한자 천간·지지 22자와 오행·12운성 한자 — 조사는 한국어 독음의 받침으로 판정 */
  var HAN_READ = {
    '甲': '갑', '乙': '을', '丙': '병', '丁': '정', '戊': '무', '己': '기', '庚': '경', '辛': '신', '壬': '임', '癸': '계',
    '子': '자', '丑': '축', '寅': '인', '卯': '묘', '辰': '진', '巳': '사', '午': '오', '未': '미', '申': '신', '酉': '유', '戌': '술', '亥': '해',
    '木': '목', '火': '화', '土': '토', '金': '금', '水': '수',
    '長': '장', '生': '생', '沐': '목', '浴': '욕', '冠': '관', '帶': '대', '臨': '임', '官': '관', '帝': '제', '旺': '왕', '衰': '쇠', '病': '병',
    '死': '사', '墓': '묘', '絶': '절', '胎': '태', '養': '양', '殺': '살', '命': '명', '三': '삼', '二': '이', '十': '십', '日': '일', '月': '월',
    '心': '심', '智': '지', '干': '간', '合': '합', '淸': '청', '潭': '담', '紅': '홍', '緣': '연', '堂': '당', '太': '태', '空': '공', '旬': '순',
    '星': '성', '無': '무', '物': '물', '象': '상', '財': '재', '節': '절', '下': '하', '燥': '조', '濕': '습', '寒': '한'
  };
  function lastSyllable(w) {
    var s = String(w == null ? '' : w).replace(/\s/g, '').replace(/\(.*\)$/, '').replace(/[)"'”’\]]+$/, '');
    var ch = s.charAt(s.length - 1);
    return HAN_READ[ch] || ch;
  }
  function jong(w) {
    var read = lastSyllable(w);
    var code = read.charCodeAt(read.length - 1) - 0xAC00;
    return code >= 0 && code < 11172 && (code % 28) !== 0;
  }
  function josa(word, pair) {
    var parts = pair.split('/');
    return word + (jong(word) ? parts[0] : parts[1]);
  }
  function josaTail(word, pair) {
    var w = String(word);
    return josa(word, pair).slice(w.length);
  }
  function eun(w) { return josa(w, '은/는'); }
  function i(w) { return josa(w, '이/가'); }
  function eul(w) { return josa(w, '을/를'); }
  function gwa(w) { return josa(w, '과/와'); }
  function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ym(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'; }
  function md(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function ch(no, title, sub, body) { return { no: no, title: title, sub: sub, body: body }; }
  function P() {
    var out = [];
    for (var k = 0; k < arguments.length; k++) if (arguments[k]) out.push('<p>' + arguments[k] + '</p>');
    return out.join('');
  }
  function gaugeHtml(pct, label, note, unit) {
    var circ = 2 * Math.PI * 42, off = circ * (1 - pct / 100);
    return '<div class="gauge">' +
      '<svg class="gauge-svg" viewBox="0 0 104 104" aria-hidden="true">' +
      '<circle cx="52" cy="52" r="42" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="7"/>' +
      '<circle class="gauge-arc" data-pct="' + pct + '" cx="52" cy="52" r="42" fill="none" stroke="url(#gg2)" stroke-width="7" stroke-linecap="round"' +
      ' transform="rotate(-90 52 52)" stroke-dasharray="' + circ + '" stroke-dashoffset="' + circ + '"/>' +
      '<defs><linearGradient id="gg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3DCA4"/><stop offset="1" stop-color="#A9803C"/></linearGradient></defs>' +
      '</svg><div class="gauge-txt"><div class="gauge-pct">' + pct + '<small>' + (unit || '/100') + '</small></div>' +
      '<p class="gauge-lab"><b>' + label + '</b><br>' + note + '</p></div></div>';
  }
  function tl(items) {
    return '<ul class="tl">' + items.map(function (it) {
      return '<li' + (it.key ? ' class="is-key"' : '') + '><span class="tl-when">' + it.when + '</span>' +
        '<span class="tl-what">' + it.what + '</span></li>';
    }).join('') + '</ul>';
  }
  function doList(items, no) {
    return '<ul class="dolist' + (no ? ' no' : '') + '">' + items.map(function (t) {
      return '<li><span class="mk">' + (no ? '✕' : '○') + '</span><span>' + t + '</span></li>';
    }).join('') + '</ul>';
  }
  function compatGrid(items) {
    return '<div class="compat">' + items.map(function (it) {
      return '<div><span>' + it[0] + '</span><b>' + it[1] + (it[2] ? '<em>' + it[2] + '</em>' : '') + '</b></div>';
    }).join('') + '</div>';
  }

  /* ----------------------------------------------------------
     v9 — 쉬운 번역 레이어
     · sumBox  : 장 맨 위 핵심 3줄 요약 (일상어)
     · evBadge : 명리 근거 배지 (작게, 맨 아래 분리)
     · thermo  : 감정 온도계
     · monthBars: 12개월 운세 흐름 막대
     · amulet  : 용신 오행 수호 부적
     ---------------------------------------------------------- */
  function sumBox(lines, kicker) {
    if (!lines || !lines.length) return '';
    return '<div class="sum-box">' +
      '<p class="sum-k">' + (kicker || '3줄 요약') + '</p>' +
      '<ol class="sum-list">' + lines.map(function (l) {
        return '<li>' + l + '</li>';
      }).join('') + '</ol></div>';
  }
  function evBadge(items) {
    /* v23 — '일주 戊寅 · 겉과 속 차이 64점 · 용신 화 · 비어 있는 기운 나무' 같은
       한자·수치 메타 캡션을 결과지에서 걷어냈다. 계산 근거는 원국 접힘 영역에 있다. */
    return '';
  }
  function thermo(pct, note, hot, cold) {
    var p = Math.max(2, Math.min(98, Math.round(pct)));
    var col = p >= 66 ? '#D0604B' : p >= 40 ? '#D8B26A' : '#6089B4';
    return '<div class="thermo">' +
      '<div class="th-row"><span class="th-lab">' + (cold || '식어 있음') + '</span>' +
      '<div class="th-tube"><i style="height:' + p + '%;background:' + col + '"></i>' +
      '<b class="th-bulb" style="background:' + col + '"></b></div>' +
      '<span class="th-lab">' + (hot || '뜨거움') + '</span></div>' +
      '<p class="th-cap"><b>' + p + '°</b> ' + (note || '지금 이 관계의 온도') + '</p></div>';
  }
  function monthBars(c, opts) {
    opts = opts || {};
    var list = (c.win && c.win.list) || [];
    if (!list.length) return '';
    var best = 0, low = 999;
    list.forEach(function (x) { if (x.score > best) best = x.score; if (x.score < low) low = x.score; });
    var hiTh = opts.hi || Math.max(60, best - 3);
    return '<div class="mbar">' +
      '<div class="mb-grid">' + list.map(function (x) {
        var h = Math.max(8, Math.min(100, Math.round((x.score - (low - 8)) / Math.max(20, best - low + 8) * 100)));
        var cls = opts.plain ? '' : (x.score >= hiTh ? ' is-hi' : (x.score <= low + 3 ? ' is-low' : ''));
        return '<div class="mb-col' + cls + '" title="' + x.y + '년 ' + x.m + '월 ' + x.han + ' ' + x.score + '">' +
          '<i style="height:' + h + '%"></i><span>' + x.m + '</span></div>';
      }).join('') + '</div>' +
      '<p class="mb-cap">' + (opts.cap || '막대가 길수록 그 달에 문이 크게 열립니다. 막대 아래 숫자가 월입니다.') + '</p></div>';
  }

  /* 용신 오행별 수호 부적 */
  var AMULET = {
    mok: { name: '청목 수호부', han: '靑木符', el: '목', seal: '木', col: '#7BB07A',
      line: '오늘은 하나만 정하고 나머지는 미루십시오. 시작한 하나가 다음 문을 엽니다.' },
    hwa: { name: '적화 수호부', han: '赤火符', el: '화', seal: '火', col: '#D0604B',
      line: '오늘은 먼저 말하십시오. 한 번 밝히면 오래된 오해가 풀립니다.' },
    to: { name: '황토 수호부', han: '黃土符', el: '토', seal: '土', col: '#C9A05B',
      line: '오늘은 자리를 잡으십시오. 약속 하나를 정하면 흐름이 그 위에 붙습니다.' },
    geum: { name: '백금 수호부', han: '白金符', el: '금', seal: '金', col: '#CFCBC2',
      line: '오늘은 미룬 하나를 끝내십시오. 끊고 정리하는 쪽에 길이 열립니다.' },
    su: { name: '흑수 수호부', han: '黑水符', el: '수', seal: '水', col: '#6089B4',
      line: '오늘은 붙잡지 마십시오. 흘려보낼 때 들어오는 자리가 있습니다.' }
  };
  function amuletFor(c) {
    var el = c && c.pro && c.pro.yongsin ? c.pro.yongsin.el : 'to';
    return AMULET[el] || AMULET.to;
  }
  function amuletZone(c) {
    var a = amuletFor(c), el = c.pro.yongsin.el;
    return '<div class="sec amulet-sec" id="amulet-zone">' +
      '<div class="sec-top"><h3>내 수호 부적</h3><span>용신 ' + E.EL_HAN[el] + ' 기운</span></div>' +
      '<div class="amulet-wrap">' +
      '<div class="amulet" data-amulet role="button" tabindex="0" aria-label="수호 부적을 뒤집어 오늘의 처방 보기">' +
      '<div class="am-inner">' +
      '<div class="am-face am-back"><span class="am-stamp">封</span><p>내 수호 부적<br><b>눌러서 뒤집기</b></p><i class="am-tap">TAP</i></div>' +
      '<div class="am-face am-front" style="--am:' + a.col + '">' +
      '<div class="am-frame"><span class="am-el">' + a.seal + '</span>' +
      '<p class="am-name">' + a.name + '</p><p class="am-han">' + a.han + '</p>' +
      '<p class="am-owner">' + (c.name || '본인') + ' 님</p>' +
      '<p class="am-line">' + a.line + '</p>' +
      '<span class="am-foot">四柱書堂 · ' + a.el + '의 기운</span></div></div>' +
      '</div></div>' +
      '<p class="am-cap">이 부적은 용신 ' + E.EL_HAN[el] + '(' + a.el + ') 기운으로 그렸습니다. 하루 한 번 보면 충분합니다.</p>' +
      '<div class="am-actions"><button type="button" class="cta cta-sub cta-sm" data-amulet-card>부적 카드 저장</button>' +
      '<button type="button" class="cta cta-ghost cta-sm" data-amulet-share>부적 보내기</button></div>' +
      '<canvas id="amulet-canvas" width="1080" height="1350" style="display:none"></canvas>' +
      '</div></div>';
  }

  /* 공유 카드용 키워드 3개 — v14: 사주 용어·물상 비유 대신 일상 별명만
     첫 칩은 그 일간을 한마디로 부르는 생활 별명, 나머지 둘은 그 사주에서 실제로 나오는 별명 */
  var ILGAN_NICK = {
    0: '정하면 끝까지 가는 사람', 1: '맞춰 주다 지치는 사람', 2: '먼저 달려가 먼저 지치는 사람',
    3: '한 사람만 오래 보는 사람', 4: '혼자 다 짊어지는 사람', 5: '챙기다 잔소리 되는 사람',
    6: '말부터 끊는 사람', 7: '속으로 다 재는 사람', 8: '잡으려 하면 빠져나가는 사람',
    9: '다 알면서 말 안 하는 사람'
  };
  var NICKS = {
    wealth: ['통장 스쳐가는 손', '돈 앞엔 냉정', '월급 지나가는 역', '새는 구멍 탐정', '지갑에 자물쇠 필요', '한 번 쓰면 큰손'],
    love: ['눈빛에 다 들키는 사람', '다정하다 혼자 식는 사람', '답장 시간 재는 여우', '한 사람만 오래 보는 사람', '밀고 당기다 지치는 사람', '말보다 손이 먼저인 사람'],
    match: ['둘 다 한 발씩 물러나', '돈 얘기 분리 필요', '냉전 장인', '눈치 백단 커플', '순서만 바꾸면 산다', '말 안 해서 오해'],
    newyear: ['자리 옮기는 사람', '미루기 장인', '작은 복 많이 받는 해', '여름 버티면 가을', '연말에 사람 들어옴', '7월에 돈이 새는 편']
,
    relation: ['사람 속내 다 읽는 분', '말 아끼다 오해 사는 사람', '다정함에 문 단 사람', '곁에 두면 든든한 사람', '구설 앞에서 한 발 뒤', '귀인이 오는 자리']
  };
  function keyTags(c) {
    var m = c.menu;
    if (!NICKS[m]) {
      var ig0 = c.ig, t80 = c.type8 || { name: '미련형' };
      return [t80.name, ILGAN_NICK[c.sj.dayStem] || ig0.core, '확인을 못 견딤'];
    }
    var pool = NICKS[m].slice(), out = [ILGAN_NICK[c.sj.dayStem] || '말 아끼는 사람'];
    var s = (c.seed || 7) >>> 0;
    for (var k = 0; k < 2; k++) {
      var pickIdx = (s + k * 3) % pool.length;
      out.push(pool.splice(pickIdx, 1)[0]);
      s = (s * 31 + 17) >>> 0;
    }
    return out;
  }

  /* ---------------------------------------------------------
     v13 — 결과 첫 화면 카드: 직관적 판정 + 이유 한 조각
     · title : 큰 제목 — 물상 비유 없이 바로 와닿는 판정 (캐릭터 말투)
     · line  : 왜 그런지 한 조각 (계산 근거를 일상어로)
     --------------------------------------------------------- */
  var CARD_HOOKS = {
    wealth: {
      0: { title: '돈은 벌지만, 손에서 다 새 나가오.', line: '벌 때는 시원하게 벌지만, 남기는 재주는 따로 있네.' },
      1: { title: '버는 재주보다 사람 보는 눈이 먼저오.', line: '줄 곳과 안 줄 곳을 가리지 못하니 정 많은 쪽으로 돈이 나가네.' },
      2: { title: '들어오는 문도 넓고, 나가는 문도 넓소.', line: '말이 앞서고 지출도 앞서네. 통장은 세 번째가 되어야 겨우 남네.' },
      3: { title: '한 우물은 깊은데, 마르면 답이 없소.', line: '한 가지에 오래 매달리는 대신 다른 줄을 만들지 않았네.' },
      4: { title: '버는 재주는 없어도, 지키는 힘은 세오.', line: '큰돈은 못 벌어도 새지 않게 막는 힘이 있네. 그게 자네 재산이오.' },
      5: { title: '남 챙기다 자기 몫을 잊는 사주요.', line: '가족 챙기고 남 챙기다 통장은 제일 뒤에 서네.' },
      6: { title: '칼같이 끊는 재주가 곧 돈이오.', line: '미련한 지출은 안 하네. 대신 한 번 지르면 크게 지르네.' },
      7: { title: '돈 세는 손이 정확해서 덜 쓰네.', line: '기준이 높아 아무거나 안 사네. 그게 새는 구멍을 막아 주오.' },
      8: { title: '들어올 땐 크게, 나갈 땐 흔적 없이.', line: '들어올 땐 크게, 나갈 땐 흔적도 없이 오가네. 묶어 두는 습관 하나가 전부일세.' },
      9: { title: '조용히 모으는 쪽이오. 티는 안 나네.', line: '말없이 넣어 두는 저축이 자네 무기요. 남이 모르는 게 낫네.' }
    },
    love: {
      0: { title: '마음이 눈빛으로 먼저 달아나요', line: '좋아하면 눈부터 웃어요. 숨기는 척해도 귀가 먼저 들키죠.' },
      1: { title: '그 사람 답장에 하루가 다 출렁여요', line: '연락 한 통에 기분이 오르내리죠. 그 사람은 아직 모르고요.' },
      2: { title: '먼저 달아오르고 먼저 식어요', line: '처음에 불을 확 지르죠. 상대가 느리면 혼자 먼저 꺼져요.' },
      3: { title: '한 사람한테 오래, 조용히 타요', line: '말은 아끼는데 마음은 다 가 있죠. 그걸 상대가 못 읽어요.' },
      4: { title: '속은 뜨거운데 말이 한 박자 늦어요', line: '챙겨 주는 게 사랑이라 믿죠. 상대는 말 한마디가 서운해요.' },
      5: { title: '챙겨 주는 마음이 잔소리로 들려요', line: '상대 일정까지 다 알아요. 놓아줄 때를 놓치는 게 흠이죠.' },
      6: { title: '차갑게 쏘고 나서 혼자 앓아요', line: '결정적인 순간에 말이 날카로워요. 상대는 그 한마디만 기억해요.' },
      7: { title: '겉은 쿨한 척, 속은 자로 재요', line: '답장 간격 하나로 마음을 재죠. 확인이 안 되면 조용히 멀어져요.' },
      8: { title: '잡힐 듯 말 듯, 그게 매력이에요', line: '다정하다 갑자기 사라지죠. 상대는 그게 제일 궁금해요.' },
      9: { title: '다 알면서 모르는 척해요', line: '변한 걸 제일 먼저 알아요. 말 대신 조용히 발을 빼죠.' }
    },
    match: {
      0: { title: '둘 다 안 물러나. 자존심 싸움 나.', line: '서로 맞다 싶은 게 달라. 먼저 한 발 내리는 쪽이 이겨.' },
      1: { title: '한 명만 맞추고 있어. 속으로 곪아.', line: '겉은 평온해. 근데 말 안 한 불만이 이미 쌓였어.' },
      2: { title: '처음엔 빠른데, 온도 차이로 흔들려.', line: '불붙이는 건 쉬워. 표현량 차이에서 서운함 나와.' },
      3: { title: '둘 다 말 안 꺼내. 그래서 오해만 쌓여.', line: '눈치 빠른 애들끼리 알 거라 넘기는 게 문제야.' },
      4: { title: '버티는 힘은 좋은데, 풀 줄을 모르지.', line: '큰 싸움은 없어. 근데 냉전이 길어. 그게 더 아파.' },
      5: { title: '큰 그림은 맞아. 사소한 데서 걸려.', line: '말투랑 정리 습관에서 부딪혀. 선만 그어 두면 돼.' },
      6: { title: '말 한마디에 팽팽하게 맞서.', line: '둘 다 안 물러나서 커져. 대신 털어내면 금방 풀려.' },
      7: { title: '서로 눈치 보느라 선을 못 넘어.', line: '배려가 지나쳐. 솔직한 한마디가 나와야 돼.' },
      8: { title: '한 명은 빠르고 한 명은 느려.', line: '재촉하는 쪽이랑 미루는 쪽으로 갈려. 속도만 맞추면 돼.' },
      9: { title: '겉은 편한데 속내를 안 보여.', line: '진짜 힘든 얘기를 안 꺼내. 약한 모습 먼저 보이면 확 가까워져.' }
    },
    newyear: {
      0: { title: '올해는 미뤄 둔 걸 정면으로 뚫는 해예요.', line: '혼자 다 끌고 가다 지칠 수 있어요. 사람 힘을 빌려요.' },
      1: { title: '혼자 버티던 일에 손이 붙는 해예요.', line: '올해는 사람 복을 써야 풀려요. 혼자 하면 엔진이 먼저 식어요.' },
      2: { title: '막혔던 자리가 한꺼번에 트여요.', line: '속도가 붙을 때 말실수만 조심하면 돼요.' },
      3: { title: '조용히 쌓아 둔 게 올해 빛을 봐요.', line: '크게 안 흔들리고 하나씩 거둬요. 대신 밤잠은 조금 못 자요.' },
      4: { title: '흔들리던 기반이 올해 자리를 잡아요.', line: '당장 터지진 않아요. 새 일보다 지금 쥔 걸 지키는 게 남아요.' },
      5: { title: '잔일은 많아도 실속은 챙기는 해예요.', line: '남의 일까지 떠안으면 손에 남는 게 없어요.' },
      6: { title: '올해는 끊을 건 끊고 새 판 짜는 해예요.', line: '질질 끌던 관계나 일을 정리하면 그 자리에 새 게 들어와요.' },
      7: { title: '꼼꼼하게 다듬은 만큼 값이 올라요.', line: '예민함만 반쯤 줄이면 결과물이 깔끔하게 남아요.' },
      8: { title: '움직일수록 판이 커지는 해예요.', line: '한 곳에 묶여 있으면 답답해요. 이동과 새 시도가 답이에요.' },
      9: { title: '조용히 준비한 게 올해 밖으로 나와요.', line: '겉으론 요란하지 않은데 속이 단단해요. 한 사람과 연이 깊어져요.' }
    }
,
    relation: {
      0: { title: '한번 정한 사람은 오래 곁에 두시는 분이에요.', line: '사람을 거르는 데는 느긋한데, 한 번 들이면 쉽게 놓지 못하신답니다.' },
      1: { title: '상대에게 맞춰 주시다가 혼자 지치시는 분이에요.', line: '다정한 게 성격이지만, 그 다정함이 상대를 편하게만 해 둬요.' },
      2: { title: '사람에게 먼저 다가가고 먼저 지치시는 분이에요.', line: '표현이 빠른 만큼 말실수도 앞서요. 한 박자만 쉬어 주세요.' },
      3: { title: '한 사람만 오래 마음에 두시는 분이에요.', line: '조용히 오래 보시지만, 그 마음을 말로 못 해서 상대가 모른답니다.' },
      4: { title: '혼자 다 짊어지시다 조용히 닫으시는 분이에요.', line: '말을 아끼는 게 습관이라, 사람들은 당신이 괜찮은 줄 알아요.' },
      5: { title: '챙기다가 잔소리로 전해지는 분이에요.', line: '돌보는 마음이 커서, 놓아줘야 할 때를 놓치기 쉬워요.' },
      6: { title: '말부터 끊고 나서 혼자 아파하시는 분이에요.', line: '결단이 빠른 만큼 그 한마디가 사람을 멀어지게 해요.' },
      7: { title: '속으로 다 재 보시는데, 말은 안 하시는 분이에요.', line: '눈치가 빠르셔서, 상대는 당신이 아는지도 모른답니다.' },
      8: { title: '사람은 넓은데 속내는 잘 안 보이시는 분이에요.', line: '편하게 지내다 정작 중요한 말은 흘려보내요.' },
      9: { title: '다 알면서도 모른 척 넘기시는 분이에요.', line: '조용히 오래 보시고, 어느 날 조용히 멀어지지요.' }
    }
  };

  /* 캐릭터 말투 그대로의 팩폭 한 줄 — 카드에 한 줄만 크게 */
  var PUNCH = {
    reunion: [
      '그 사람이 안 온 게 아니라, 당신이 문 앞에서 확인만 하고 있는 거예요.',
      '미련인지 미안함인지 아직 안 갈랐죠. 그게 먼저예요.',
      '연락을 기다리는 동안 그 사람은 당신을 기다리지 않습니다.'
    ],
    destiny: [
      '사람은 늦게 오는 게 아니라, 알아보는 쪽이 늦은 거예요.',
      '첫눈에 반하지 않는 사람이 오래 갑니다. 두 번째 만남에서 정해져요.',
      '자리에 나가지 않으면 인연은 옆 사람에게 갑니다.'
    ],
    wealth: [
      '통장이 텅 빈 건 많이 써서가 아니라, 나가는 날을 모르고 썼기 때문이오.',
      '돈이 없어서가 아니라, 남기는 습관이 없어서 안 남네.',
      '한 번 크게 지르는 그 손, 올해는 묶어야 하오.',
      '들어오는 대로 밀려나가네. 순서만 바꿔도 달라지오.',
      '돈 얘기를 피하는 동안 돈이 자네를 떠났네.'
    ],
    love: [
      '상대는 몰라요. 그 얼굴 뒤에 마음이 얼마나 큰지.',
      '확인하고 싶은 게 큰 게 아니에요. 말을 아껴서 커진 마음이죠.',
      '참는 동안 상대는 다 괜찮은 줄 알았어요.',
      '설렘은 다 이쪽에서 나왔어요. 상대는 받기만 했고요.',
      '여기서 접으면 아무 일도 안 일어나요. 그게 제일 아깝죠.'
    ],
    match: [
      '둘이 싸우는 건 성격 때문이 아니라 순서 때문이야.',
      '한 명이 말 안 하고 참는 거, 그거 다 계산하고 있어.',
      '점수는 높아도 돈 얘기에서 깨질 거야.',
      '지금 둘 다 확인받고 싶어서 안달이야.',
      '싫은 말을 안 해서 사이가 좋은 게 아니야.'
    ],
    newyear: [
      '올해는 받는 해예요. 받은 걸 어디에 둘지가 전부예요.',
      '문이 열리는 달에 집에 있으면 남한테 가요.',
      '큰 결정은 미루고, 작은 정리를 먼저 해요.',
      '조심할 달은 나쁜 달이 아니라 결정을 미루는 달이에요.',
      '올해는 한 번은 말을 짧게 해야 돈이 남아요.'
    ]
,
    relation: [
      '당신이 지치는 건 사람이 나빠서가 아니라, 싫은 말도 웃으며 넘겼기 때문이에요.',
      '그 사람이 당신 마음을 모르는 게 아니라, 당신이 보여 주지 않은 거예요.',
      '말을 아끼는 건 배려가 아니에요. 상대에게는 문을 닫은 것처럼 보인답니다.',
      '곁에 두면 득이 되는 사람은, 당신이 말을 꺼내기 전에 먼저 물어봐 주는 사람이에요.',
      '당신에게 구설이 붙는다면, 내용이 아니라 말의 속도 때문이에요.'
    ]
  };

  /* 오늘의 복채 — 가볍게 떠들기 좋은 한 줄 (행운의 색·숫자 + 오늘의 팁) */
  var EL_COLOR = { mok: '초록', hwa: '붉은색', to: '노랑·베이지', geum: '흰색·은색', su: '검정·남색' };
  var EL_NUM = { mok: '3 · 8', hwa: '2 · 7', to: '5 · 10', geum: '4 · 9', su: '1 · 6' };
  var TIPS = {
    wealth: ['돈 얘기만 꺼내는 사람은 오늘 한 발 떨어져 있으시오.', '오늘 들어온 돈은 오늘 쓰지 마시오.', '카드값 문자는 열지 말고 적어 두시오.', '무료한 것 하나는 오늘 정리하시오.'],
    love: ['답장이 늦는 사람은 붙잡지 마세요. 오늘은 먼저 보내지도 말고요.', '“보고 싶다”보다 “뭐 해” 한마디가 더 흔들어요. 오늘은 그걸로 가요.', '예쁜 말보다 다정한 말이 오래 남아요. 오늘 미리 연습해 둬요.', '그 사람 얘기는 오늘 세 번까지만. 네 번째는 좀 가벼워 보여요.'],
    match: ['오늘은 "왜" 대신 "그래서"로 시작해.', '돈 얘기 나오면 화내지 말고 숫자만 말해.', '둘이 쓴 영수증 한 번 같이 봐.', '잘 모르겠으면 그냥 안 물어보는 게 나아.'],
    newyear: ['오늘 결정을 미루면 오히려 이득이에요.', '올해 목표는 하나만 적어요. 두 개는 안 지켜져요.', '이번 주에 연락할 사람 한 명만 정해요.', '아침에 본 것을 저녁에 다시 생각하지 마요.']
,
    relation: ['오늘은 누가 한 말을 다른 사람에게 옮기지 마세요.', '오늘은 험담에 맞장구치지 말고 한 번 더 들어 보세요.', '오늘은 고마운 사람에게 먼저 안부를 전해 보세요.', '오늘은 서운한 사람에게 말을 쓰지 말고 저녁에 한 번 정리해 보세요.']
  };

  /* 주제별 재미 지수 — 무료 카드에서 캡처하고 싶게 만드는 숫자 */
  function funIndex(c) {
    var m = c.menu, sp = (c.pro && c.pro.sipseong) || { bi: 0, sik: 0, jae: 0, gwan: 0, in: 0 };
    var v, label, cap;
    if (m === 'wealth') {
      v = 26 + sp.bi * 11 + sp.sik * 5 + (c.oc[c.lack] === 0 ? 9 : 4) + Math.round((c.mask - 50) * 0.35) + (sp.jae === 0 ? 14 : 0);
      label = '돈 새는 지수';
      cap = v >= 78 ? '지갑에 자물쇠 필요' : v >= 60 ? '통장이 자주 휑함' : v >= 42 ? '새는 편, 막을 수 있음' : '새는 편은 아님';
    } else if (m === 'love') {
      v = 24 + sp.sik * 9 + (c.oc.hwa >= 2 ? 10 : 3) + (c.sj.dayStem === 2 || c.sj.dayStem === 3 ? 14 : 4) + Math.round((100 - c.mask) * 0.22);
      label = '티 나는 지수';
      cap = v >= 78 ? '눈빛에서 다 티 남' : v >= 60 ? '얼굴에 다 써 있음' : v >= 42 ? '반은 숨김' : '겉으론 티 안 냄';
    } else if (m === 'relation') {
      var salR = (c.pro && c.pro.sinsal && c.pro.sinsal.sal) || [];
      var dohwaR = salR.some(function (s) { return s.name === '도화살' || s.name === '홍염살'; });
      v = 24 + sp.sik * 9 + sp.gwan * 5 + (dohwaR ? 12 : 0) + (sp.bi >= 2 ? 8 : 2) + Math.round((100 - c.mask) * 0.18);
      label = '구설 지수';
      cap = v >= 78 ? '말을 줄여야 하는 사주' : v >= 60 ? '말이 먼저 나가는 편' : v >= 42 ? '조심하면 괜찮음' : '말조심 크게 필요 없음';
    } else if (m === 'match') {
      if (c.cmp) v = 30 + c.cmp.clash * 13 + (c.cmp.score < 60 ? 8 : 0);
      else v = 28 + ((c.pro.inner.chung || []).length) * 15 + ((c.pro.inner.other || []).length) * 8;
      label = '부딪힘 지수';
      cap = v >= 78 ? '같은 자리에서 또 넘어짐' : v >= 60 ? '말투에서 자주 걸림' : v >= 42 ? '생활 습관에서 걸림' : '크게 안 부딪힘';
    } else {
      v = 34 + ((c.s27.hit.hap || []).length + (c.s27.hit.chung || []).length + (c.s27.hit.other || []).length) * 11 + (c.dwSame ? 4 : 12);
      label = '변동운 지수';
      cap = v >= 78 ? '이사·이직 얘기 나올 해' : v >= 60 ? '자리 하나 바뀜' : v >= 42 ? '조용히 가는 해' : '잔잔한 해';
    }
    v = Math.max(12, Math.min(96, Math.round(v)));
    return { label: label, value: v, cap: cap };
  }

  /* 같은 사주를 '겉'과 '속' 두 쪽으로 찌르는 한 줄 */
  var OUTER_SHORT = {
    thick: '말수 적고 점잖은 사람', mid: '웃는 얼굴이 먼저 나오는 사람', light: '기분이 얼굴에 다 써 있는 사람', thin: '속이 그대로 올라오는 사람'
  };
  var INNER_SHORT = {
    0: '한번 정한 건 못 꺾는 사람', 1: '붙을 곳을 먼저 찾는 사람', 2: '생각보다 발이 먼저 나가는 사람',
    3: '한 사람만 오래 보는 사람', 4: '혼자 다 짊어지는 사람', 5: '다 챙기고 자기는 나중인 사람',
    6: '말부터 끊는 사람', 7: '다 재고 나서야 움직이는 사람', 8: '불편한 건 흘려보내는 사람',
    9: '다 알고도 말 안 하는 사람'
  };

  /* 무료 01~04장 — 선생이 직접 하는 말 (장마다 한 줄) + 클리프행어 */
  var FREE_V = {
    wealth: {
      1: function (c) { return '겉으로는 ' + OUTER_SHORT[c.maskLv.key] + '인데, 속으로는 ' + INNER_SHORT[c.sj.dayStem] + '일세. 그래서 돈도 겉으로는 안 아끼는 척하다가 혼자 계산하네.'; },
      2: function (c) { return '자네 돈이 새는 건 많이 써서가 아니오. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서 그 자리에 먼저 나가네. 웃기지만 진짜 그렇네.'; },
      3: function (c) { return '돈과 사람은 같은 글자에서 갈리네. 자네는 ' + ((c.pro.sipseong.bi >= 2) ? '사람에게 먼저 쓰는 쪽' : '혼자 벌어 혼자 쓰는 쪽') + '이오.'; },
      4: function (c) { return '대운이 바뀌면 사람도 바뀌네. 지금 곁에 있는 사람이 다음 판에도 있을 사람인지가 이 판의 숙제일세.'; }
    },
    love: {
      1: function (c) { return '겉으로는 ' + OUTER_SHORT[c.maskLv.key] + '인데, 속으로는 ' + INNER_SHORT[c.sj.dayStem] + '이에요. 그래서 사랑도 겉과 속이 따로 놀아요. 겉은 시원한데, 속은 한 사람만 오래 봐요.'; },
      2: function (c) { return '당신이 자꾸 다치는 건 성격 때문이 아니에요. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서, 그 자리를 가진 사람에게 끌리는 거예요.'; },
      3: function (c) { return '이 사람은 확인을 받아야 움직여요. 그래서 당신이 먼저 재면, 관계가 먼저 식어요.'; },
      4: function (c) { return '대운이 바뀌면 사람 보는 눈이 먼저 바뀌어요. 지금 좋아하는 사람이 3년 뒤에도 좋을지는… 그때 알게 돼요.'; }
    },
    match: {
      1: function (c) { return '겉으로는 ' + OUTER_SHORT[c.maskLv.key] + '인데, 속으로는 ' + INNER_SHORT[c.sj.dayStem] + '이야. 둘이 붙으면 이 속이 먼저 튀어나와.'; },
      2: function (c) { return '네가 예민한 게 아니야. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서 그 자리에서 자꾸 확인하고 싶은 거야.'; },
      3: function (c) { return '둘 사이는 점수가 아니라 순서야. 누가 먼저 말하고 누가 먼저 참는지, 그거.'; },
      4: function (c) { return '대운 얘기 지루하지? 근데 이 판이 바뀌면 둘이 싸우는 이유도 바뀌어.'; }
    },
    newyear: {
      1: function (c) { return '겉으로는 ' + OUTER_SHORT[c.maskLv.key] + '인데, 속으로는 ' + INNER_SHORT[c.sj.dayStem] + '이에요. 올해도 그렇게 갈 거예요.'; },
      2: function (c) { return '올해 흔들리는 건 운이 나빠서가 아니에요. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서 그 자리에서 먼저 지쳐요.'; },
      3: function (c) { return '올해 사람은 정해지는 게 아니라 들어와요. 그래서 자리에 나가 있어야 만나요.'; },
      4: function (c) { return '올해가 안 풀린다고 조급해하지 마세요. 이 판은 원래 한 칸씩 가는 판이에요.'; }
    },
    reunion: {
      1: function (c) { return '겉으로는 아무 일 없는 사람으로 보이는데, 속으로는 아직 그 장면을 몇 번이고 다시 봅니다. 그래서 먼저 연락을 못 하십니다.'; },
      2: function (c) { return '그 사람에게 끌린 건 마음이 아니라 빈자리입니다. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서, 그 자리를 가진 사람에게 설명 없이 갑니다.'; },
      3: function (c) { return '재회는 감정이 아니라 명분에서 열립니다. 명분이 없으면 연락이 와도 다시 끊깁니다.'; },
      4: function (c) { return '대운이 바뀌면 사람을 보는 눈이 먼저 바뀝니다. 그때까지 붙잡고 있는지가 이 판의 물음입니다.'; }
    },
    destiny: {
      1: function (c) { return '겉으로는 무던한 사람인데, 속으로는 사람 하나를 아주 오래 재고 있습니다. 그래서 늦습니다.'; },
      2: function (c) { return '좋은 사람이 없어서가 아니라, ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서 그 자리를 가진 사람만 눈에 들어옵니다.'; },
      3: function (c) { return '인연은 사람보다 때가 먼저 옵니다. 그때 자리에 나가 계셔야 만납니다.'; },
      4: function (c) { return '대운이 바뀌면 들어오는 사람의 결도 바뀝니다. 지금 문이 좁은 것은 판 때문입니다.'; }
    }
,
    relation: {
      1: function (c) { return '겉으로는 ' + OUTER_SHORT[c.maskLv.key] + '인데, 속으로는 ' + INNER_SHORT[c.sj.dayStem] + '이에요. 그래서 사람들에게는 웃는 얼굴만 보이고, 지친 마음은 혼자 꺼내 보게 된답니다.'; },
      2: function (c) { return '사람에게 지치는 게 성격이 약해서가 아니에요. ' + EL_PLAIN[c.lack] + ' 기운이 비어 있어서, 그 자리를 가진 사람에게 자꾸 마음을 빼앗기는 거예요.'; },
      3: function (c) { return '사람과 말은 한 덩어리예요. 이 사주는 ' + (c.pro.sipseong.sik >= 2 ? '해야 할 말이 먼저 나오는 쪽이라, 한 박자 쉬고 말하는 연습이 필요해요' : '할 말을 삼키는 쪽이라, 그 말이 쌓여 구설이 되는 자리를 봐야 해요') + '.'; },
      4: function (c) { return '대운이 바뀌면 곁에 남는 사람이 먼저 바뀌어요. 지금 그 사람이 다음 판에도 곁에 있어야 할 사람인지 천천히 봐 주세요.'; }
    }
  };
  var CLIFF = {
    wealth: function (c) { return '그 구멍이 어디인지, 그리고 언제 막아야 하는지 — 05장에 있네. 오늘은 여기까지만 말하지.'; },
    love: function (c) { return '그 사람이 같은 마음인지, 그리고 언제 말해야 하는지 — 05장에 있어요. 오늘은 여기까지… 아쉽지만.'; },
    match: function (c) { return '그래서 계속 만나도 되는지, 어디서 깨지는지 — 05장에서 봐줄게. 오늘은 여기까지.'; },
    newyear: function (c) { return '몇 월에 움직여야 하는지, 어느 달을 조심해야 하는지 — 05장에 있어요. 오늘은 여기까지.'; },
    relation: function (c) { return '누가 나를 살리고 누가 나를 깎는지, 그리고 어느 달에 말을 아껴야 하는지 — 05장에 있답니다. 오늘은 여기까지.'; }
  };

  /* 결과 카드에 올릴 세 줄 — 크게 한 줄, 설명 한 줄, 기운 한 줄 */
  var EL_PLAIN = { mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물' };
  /* 일간 10종 — 무료 01장·카드 제목에 쓰는 쉬운 말 (물상 비유 없이 행동으로만) */
  var ILGAN_PLAIN = {
    0: { title: '한번 정하면 끝까지 가는 사람', line: '방향을 정하면 잘 안 꺾입니다. 대신 휘어질 줄을 몰라 곁에 있는 사람이 지칩니다.' },
    1: { title: '맞춰 주다가 지치는 사람', line: '상대에게 잘 맞춥니다. 대신 기대는 게 습관이 되어 무게를 모릅니다.' },
    2: { title: '먼저 달려가고 먼저 지치는 사람', line: '좋으면 바로 말합니다. 그 속도가 상대에게는 재촉으로 들립니다.' },
    3: { title: '한 사람만 오래 보는 사람', line: '조용히 오래 봅니다. 말을 안 해서 상대는 그 마음을 모릅니다.' },
    4: { title: '혼자 다 짊어지다 닫아 버리는 사람', line: '말로 하지 않고 혼자 다 짊어집니다. 그러다 어느 날 닫아 버립니다.' },
    5: { title: '챙기다가 잔소리가 되는 사람', line: '챙기는 게 먼저입니다. 그게 상대에게는 잔소리로 들립니다.' },
    6: { title: '말부터 끊고 나서 후회하는 사람', line: '결정이 빠릅니다. 그 한마디가 오래 남는다는 건 나중에 압니다.' },
    7: { title: '다 재 보고 나서야 움직이는 사람', line: '아무나 안 들입니다. 확인이 안 되면 먼저 차갑게 식은 척합니다.' },
    8: { title: '잡으려 하면 빠져나가는 사람', line: '넓게 사귑니다. 대신 불편한 얘기는 슬쩍 넘겨 버립니다.' },
    9: { title: '다 알면서도 말 안 하는 사람', line: '말없이 오래 남습니다. 다 알면서도 말을 안 합니다.' }
  };

  function cardLine(c) {
    var byMenu = CARD_HOOKS[c.menu];
    var plain = ILGAN_PLAIN[c.sj.dayStem] || { title: c.ig.img, line: c.ig.core + '.' };
    var p = (byMenu && byMenu[c.sj.dayStem]) || { title: plain.title, line: plain.line };
    var manyKo = EL_PLAIN[c.many], lackKo = EL_PLAIN[c.lack];
    var empty = c.oc[c.lack] === 0;
    var s = c.seed >>> 0;
    var punches = PUNCH[c.menu] || PUNCH.newyear;
    var tips = TIPS[c.menu] || TIPS.newyear;
    return {
      title: p.title,
      line: p.line,
      el: '기운은 ' + manyKo + josaTail(manyKo, '이/가') + ' 가장 많고, ' + lackKo + josaTail(lackKo, '은/는') +
        (empty ? ' 하나도 없습니다.' : ' 가장 적습니다.'),
      key: E.STEM[c.sj.dayStem] + E.BRANCH[c.sj.dayBranch],
      punch: punches[s % punches.length],
      tip: '오늘의 복채 — 행운의 색 ' + (EL_COLOR[c.pro.yongsin.el] || '흰색') + ', 숫자 ' + (EL_NUM[c.pro.yongsin.el] || '4 · 9') + '. ' +
        tips[(s >>> 3) % tips.length],
      fun: funIndex(c),
      img: ILGAN_NICK[c.sj.dayStem] || ''
    };
  }

  /* 무료 장마다 선생이 직접 하는 한 줄 */
  function voiceLine(c, no) {
    var m = FREE_V[c.menu];
    if (!m || !m[no]) return '';
    try {
      return '<p class="voice-line"><span class="vl-who">' + c.tone.name + '</span>' +
        '<span class="vl-txt">“' + m[no](c) + '”</span></p>';
    } catch (e) { return ''; }
  }
  /* 02장 — 웃기게 짚는 약점 + 주제별 재미 지수 */
  function funMeter(c) {
    var f = funIndex(c);
    var pct = Math.max(6, Math.min(100, f.value));
    return '<div class="fun-meter"><div class="fm-head"><span class="fm-lab">' + f.label + '</span>' +
      '<b class="fm-val">' + f.value + '<i>/100</i></b></div>' +
      '<div class="fm-bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="fm-cap">' + f.cap + '</p></div>';
  }
  function cliffLine(c) {
    var fn = CLIFF[c.menu];
    return '<p class="cliff-line"><span class="cl-mark">封</span>' + (fn ? fn(c) : '') + '</p>';
  }
  /* 무료 장 앞에 한 번만 붙이는 쉬운 말 풀이 */
  var EASY_WORDS = [
    ['사주 원국', '태어난 해·달·날·시를 여덟 글자로 적은 표'],
    ['일간', '나를 뜻하는 하늘 글자 한 자'],
    ['일주', '나를 뜻하는 두 글자'],
    ['오행', '나무·불·흙·쇠·물, 다섯 기운'],
    ['십성', '사람과 일을 대하는 열 가지 방식'],
    ['대운', '10년마다 바뀌는 큰 흐름'],
    ['세운', '그해의 기운'],
    ['신살', '유난히 힘이 세게 걸리는 자리']
  ];
  function easyWords() {
    return '<details class="easy-words"><summary>어려운 말, 한 번만 풀어 둡니다</summary>' +
      '<dl>' + EASY_WORDS.map(function (w) {
        return '<div><dt>' + w[0] + '</dt><dd>' + w[1] + '</dd></div>';
      }).join('') + '</dl></details>';
  }

  /* ---------------------------------------------------------
     1. 다섯 파트 · 다섯 전담 선생
     --------------------------------------------------------- */
  var COMMON_NARR = {
    chartLegend: '위 글자가 하늘(천간), 아래 글자가 땅(지지)입니다. 붉은 테두리가 나를 뜻하는 일주입니다.',
    jeolNote: '계절이 바뀌는 날(절기)은 태양 위치로 계산했습니다. 그 경계일에 태어났다면 몇 분 차이로 달이 달라질 수 있습니다.',
    dailyGreet: '오늘은 이 한 줄만 가져가시면 됩니다.',
    dailySub: '날짜로 뽑는 문장입니다. 같은 날은 같은 한 줄, 자정이 지나면 바뀝니다.',
    dailyFine: '이 문장은 사주를 보지 않고 뽑은 것입니다. 사주로 본 결과는 따로 있습니다.'
  };

  var EXPERTS = {
    reunion: {
      key: 'reunion', name: '연지 선생', han: '緣智', seal: '緣',
      title: '이별 · 재회 전담',
      field: '헤어진 두 사람 사이, 다시 이어질 명분을 읽는 분',
      tag: '단호하게, 꿰뚫어',
      quote: '재회는 감정에서 열리지 않습니다. 명분에서 열립니다.',
      portrait: 'assets/avatar-yeonji.webp', pos: '52% 16%',
      hero: 'assets/yeonji-hero.webp', heroPos: '50% 8%',
      portraitCap: '연지 선생 · 이별과 재회만 사십 년',
      hello: ['앉으십시오. 오늘은 그 사람 이야기를 하러 오셨겠지요.', '제가 보는 것은 마음이 아니라 팔자입니다. 팔자에 적힌 것만 말하겠습니다.'],
      first: function (c) {
        return c.name + ' 님, 사주를 세웠습니다. ' + cardLine(c).title + '입니다. 끊긴 자리부터 보겠습니다.';
      },
      ask: {
        name: '먼저 이름을 적어 주십시오. 결과지에 새길 이름이면 충분합니다.',
        gender: '여자입니까, 남자입니까.',
        birth: '생년월일 여섯 자리를 적어 주십시오. 예: 1996년 5월 3일이면 960503입니다.',
        hour: '태어난 시간을 아십니까. 모르셔도 됩니다. 그만큼 흐리게 읽겠습니다.',
        partner: '그 사람의 생년월일을 아십니까. 모르시면 그 사람 원국 없이 읽겠습니다.',
        phour: '그 사람이 태어난 때도 아십니까. 모르신다면 그 자리는 비우고 읽겠습니다.',
        question: '하나만 더 여쭙겠습니다. 지금 가장 궁금한 것 하나만 적어 주십시오. 05장에 답을 넣겠습니다.',
        confirm: '이대로 사주를 세우겠습니다.'
      },
      react: {
        name: '{name} 님. 적었습니다.',
        partner: '생년월일만으로 충분합니다.',
        phour: '시주까지 함께 세우겠습니다.',
        phourNone: '그 자리는 비워 두고 세 기둥으로 읽겠습니다.'
      },
      lens: [
        '헤어진 사주는 성격보다 끊긴 자리를 먼저 봅니다. 이 장에서 그 자리를 먼저 짚었습니다.',
        '이 사주에 박힌 살(殺)은 대개 사람 사이에서 드러납니다. 그 살이 어느 기둥에 앉았는지가 반복되는 모양을 정합니다.',
        '끊어진 이유는 감정이 아니라 순서인 경우가 많습니다. 이 장에서 그 순서를 확인했습니다.',
        '재회는 달을 잘 고르는 일이 절반입니다. 문이 열리는 달과 닫히는 달은 서로 다른 얼굴로 옵니다.'
      ],
      dailyGreet: '오늘은 이 한 줄만 가져가십시오.',
      loadingCap: '만세력 세우고 있습니다. 잠시만 기다리십시오.',
      loadingSteps: ['생년월일을 확인합니다', '천간과 지지를 세웁니다', '오행의 세력을 잽니다', '대운과 신살을 뽑습니다'],
      ledger: '제가 이 사주에서 먼저 확인한 것, 네 가지입니다',
      sealQ: '물어보신 것, 답은 여기 있습니다. 다 읽고 다시 물으셔도 됩니다.',
      sealNoQ: '질문을 적지 않으셨습니다. 그래서 지금 가장 급한 한 가지를 대신 짚어 두었습니다.',
      sealNoTitle: '제가 먼저 짚은 한 가지',
      intro: '05장 하나만 열어도 물어보신 것의 답은 함께 나옵니다. 나머지는 그 답을 보고 정하십시오.',
      close: '여기까지가 제가 이 사주에서 확인한 전부입니다. 남은 것은 직접 하십시오.',
      notNow: '아직 끝나지 않았다고 생각하시는 마음, 저도 압니다. 다만 그 생각이 길어지면 다음 사람도 못 만납니다.',
      daily: [
        '오늘은 연락하지 마십시오. 확인이 궁금한 것과 마음이 남은 것은 다릅니다.',
        '오늘 그 사람은 답을 쓰지 않았습니다. 쓰지 않은 답도 답입니다.',
        '오늘 밤에 보내고 싶은 긴 문장은 내일 아침에 읽으면 대개 지워집니다.',
        '오늘 답장이 온다면 두 줄을 넘기지 마십시오. 길면 다 읽힙니다.',
        '오늘은 그 사람 생각 말고 다른 생각 하나를 만드십시오. 그게 더 급합니다.',
        '오늘 안부를 물은 사람이 그 사람이 아니라면, 대충 넘기지 마십시오.',
        '오늘은 기다리는 쪽이 아니라 정하는 쪽에 서십시오.',
        '오늘 그 사람도 무언가를 생각했습니다. 다만 그것이 미련은 아닐 수 있습니다.',
        '오늘 마음이 흔들리면 문장을 쓰지 말고 날짜를 적으십시오.',
        '오늘은 미련과 미안함을 갈라 보십시오. 본인 쪽은 어느 쪽입니까.',
        '오늘 웃는 일을 하나 만드십시오. 그 사람 때문에 하루를 다 쓰지 마십시오.',
        '오늘은 정리하십시오. 사람이 아니라 마음의 순서를.'
      ]
    },

    destiny: {
      key: 'destiny', name: '월하 선생', han: '月下', seal: '緣',
      title: '인연 · 혼인 전담',
      field: '내게 올 사람과 그때를 읽는 분',
      tag: '온화하게, 때를 짚어',
      quote: '인연은 사람보다 때가 먼저 옵니다.',
      portrait: 'assets/avatar-wolha.webp', pos: '50% 20%',
      hero: 'assets/wolha-char.webp', heroPos: '50% 6%',
      portraitCap: '월하 선생 · 인연과 혼인을 보아 온 이',
      hello: ['어서 오십시오. 기다리고 있었습니다.', '오늘은 어떤 사람이 오는지, 언제 오는지를 보겠습니다.'],
      first: function (c) {
        return c.name + ' 님, 사주를 세웠습니다. ' + (ILGAN_PLAIN[c.sj.dayStem] ? ILGAN_PLAIN[c.sj.dayStem].title : '무게 있는 사람') + '입니다. 사람이 어디로 들어오는지 보겠습니다.';
      },
      ask: {
        name: '이름을 먼저 알려 주십시오. 결과지에 새길 이름이면 됩니다.',
        gender: '여자입니까, 남자입니까.',
        birth: '생년월일 여섯 자리를 알려 주십시오. 예: 1996년 5월 3일이면 960503입니다.',
        hour: '태어난 시간을 아십니까. 모르셔도 좋습니다. 그만큼 너그럽게 읽겠습니다.',
        partner: '지금 마음에 둔 사람이 있다면 그분의 생년월일을 알려 주십시오. 없으면 비워 두십시오.',
        phour: '그분이 태어난 때를 아신다면 알려 주십시오. 모르셔도 괜찮습니다.',
        question: '하나만 더 여쭙겠습니다. 지금 가장 궁금한 것이 무엇입니까.',
        confirm: '이대로 사주를 세워 보겠습니다.'
      },
      react: {
        name: '{name} 님, 잘 적었습니다.',
        partner: '마음에 둔 분이 있으시군요. 겹쳐 보겠습니다.',
        phour: '그분의 시주까지 함께 보겠습니다.',
        phourNone: '시간은 몰라도 됩니다. 그만큼 너그럽게 읽겠습니다.'
      },
      lens: [
        '사람을 받는 그릇을 먼저 봅니다. 이 장에서 어떤 그릇으로 사람을 받는지 보았습니다.',
        '오는 사람을 막는 건 대개 부족함이 아니라 습관입니다. 이 장에서 그 습관의 뿌리를 보았습니다.',
        '상대가 있으면 두 사주를, 없으면 내 사주만 봅니다. 이 장에서 사람이 들어오는 자리를 확인했습니다.',
        '때를 읽는 일은 서두르지 않는 일입니다. 문이 열리는 달은 한 번 지나가면 같은 얼굴로 다시 오지 않습니다.'
      ],
      dailyGreet: '오늘은 이 한 줄이면 충분합니다.',
      loadingCap: '만세력을 세우고 있습니다. 잠시만 기다려 주십시오.',
      loadingSteps: ['생년월일을 확인합니다', '천간과 지지를 세웁니다', '오행의 세력을 잽니다', '인연의 자리를 뽑습니다'],
      ledger: '제가 이 사주에서 먼저 확인한 것, 네 가지입니다',
      sealQ: '여쭈신 것에 대한 답입니다. 천천히 읽어 보십시오.',
      sealNoQ: '질문을 적지 않으셨기에, 지금 가장 급한 한 가지를 먼저 적어 두었습니다.',
      sealNoTitle: '제가 먼저 짚은 한 가지',
      intro: '05장만 열어도 인연이 오는 달과 그 사람의 결이 함께 나옵니다. 나머지는 그 뒤에 정하십시오.',
      close: '오늘은 여기까지입니다. 좋은 인연은 서두르지 않는 사람에게 옵니다.',
      notNow: '아직 때가 아니라고 느끼시는 마음, 그 마음도 사주에 적혀 있습니다. 다만 때는 기다린다고 오지 않습니다.',
      daily: [
        '오늘은 자리 하나를 만들면 좋겠습니다. 인연은 문 앞에서 기다리지 않습니다.',
        '오늘 스치는 사람에게 한 번 더 웃어 보십시오. 이 사주의 인연은 두 번째 만남에서 시작됩니다.',
        '오늘 첫인상이 별로였던 사람을 지우지 마십시오.',
        '오늘은 과거의 사람을 정리하기 좋은 날입니다. 자리를 비워야 다음이 앉습니다.',
        '오늘 연락이 온다면 답은 짧게, 대신 다음 약속을 남기십시오.',
        '오늘은 소개받은 자리에 나가 보십시오. 이 사주는 우연보다 소개로 옵니다.',
        '오늘 마음이 급해지면 달력부터 보십시오. 아직 문이 열리지 않았습니다.',
        '오늘은 사람을 조건으로 재지 마십시오. 결이 먼저입니다.',
        '오늘은 오래된 인연에게서 소식이 올 수 있습니다. 반갑게 받으십시오.',
        '오늘 혼자 있는 시간이 길어지면 안 됩니다. 사람이 있는 자리로 나가십시오.',
        '오늘은 고마운 사람에게 먼저 말해 보십시오. 이 사주는 받는 쪽에 인연이 붙습니다.',
        '오늘은 마음이 가는 사람이 있다면 그 마음을 오래 숨기지 마십시오.'
      ]
    },

    newyear: {
      key: 'newyear', name: '청운 도령', han: '靑雲', seal: '運',
      title: '한 해 운세 전담',
      field: '올해 어디서 열리고 어디서 막히는지 달까지 짚는 분',
      tag: '다정하게, 달까지',
      quote: '올해는 자리 옮기는 해예요. 겁먹지 마요.',
      portrait: 'assets/cheongun-char.webp?v=28', pos: '50% 12%',
      hero: 'assets/cheongun-char.webp?v=28', heroPos: '50% 6%',
      resultArt: 'assets/cheongun-result.webp?v=28', resultPos: '50% 0%',
      portraitCap: '청운 도령 · 스물여섯에 갓을 쓴 도령',
      hello: ['어서 오세요. 올해 얘기하러 오셨죠.', '무섭게 말 안 할게요. 대신 숨기지도 않을게요.'],
      first: function (c) {
        return c.name + ' 님, 사주 세웠어요. ' + cardLine(c).title + ' 어느 달이 열리는지 같이 볼게요.';
      },
      ask: {
        name: '이름부터 알려 주세요. 결과지에 새길 이름이면 돼요.',
        gender: '여자예요, 남자예요.',
        birth: '생년월일 여섯 자리요. 1996년 5월 3일이면 960503이에요.',
        hour: '태어난 시간 알아요? 몰라도 괜찮아요. 그만큼 넓게 볼게요.',
        partner: '같이 볼 사람이 있으면 생년월일도 알려 주세요. 없으면 비워 둬요.',
        phour: '그 사람 태어난 때까지 알면 같이 넣을게요. 몰라도 돼요.',
        question: '하나만 더 여쭐게요. 올해 가장 궁금한 것 하나만 적어 주세요.',
        confirm: '이대로 열두 달 펼쳐 볼게요.'
      },
      react: {
        name: '{name} 님, 적었어요.',
        partner: '같이 볼 사람이 있네요. 옆에 놓을게요.',
        phour: '시주까지 넣을게요.',
        phourNone: '시간 몰라도 돼요. 세 기둥으로 볼게요.'
      },
      lens: [
        '한 해를 보기 전에 그릇부터 봐요. 올해 뭘 받을 수 있는 사람인지가 먼저예요.',
        '비어 있는 자리를 봤어요. 올해 지치는 지점은 거의 여기서 나와요.',
        '사람의 축을 봤어요. 올해 사람은 정해지는 게 아니라 들어와요.',
        '달마다 문이 달라요. 같은 말도 열린 달에는 다르게 들려요.'
      ],
      dailyGreet: '오늘은 이 한 줄만 가져가요.',
      loadingCap: '만세력 세우고 열두 달 펼치는 중이에요.',
      loadingSteps: ['생년월일 확인', '천간·지지 배치', '오행 세기', '열두 달 흐름 뽑기'],
      ledger: '제가 이 사주에서 먼저 본 것, 네 가지예요',
      sealQ: '물어보신 것, 답은 여기 있어요. 다 읽고 다시 물어도 돼요.',
      sealNoQ: '질문을 안 적으셨네요. 그래서 제일 급한 한 가지로 답해 둘게요.',
      sealNoTitle: '제가 먼저 짚은 한 가지',
      intro: '05장 하나만 열어도 올해 큰 결이 나와요. 열두 달은 그 결 위에 놓여요.',
      close: '올해는 뭐가 오느냐보다 뭐를 남기느냐로 갈려요.',
      notNow: '아직 멀었다고 느끼실 수 있어요. 그래도 문이 열리는 달은 이미 정해져 있어요.',
      daily: [
        '오늘 들어온 돈은 묶어 둬요. 이 사주는 지키는 쪽에서 남아요.',
        '오늘 결정은 미루는 게 나아요. 미루는 것도 결정이에요.',
        '오늘은 새로 벌이기보다 하던 것을 끝내요.',
        '오늘 계약이나 결제는 한 번 더 확인해요.',
        '오늘 만난 사람이 연말까지 남을 수 있어요.',
        '오늘은 말을 짧게 해요. 길어지면 새는 달이에요.',
        '오늘은 몸을 쓰는 일이 운을 열어요.',
        '오늘 들어온 제안은 하루 재고 봐요.',
        '오늘은 구독과 자동결제를 점검해요. 새는 자리는 늘 같아요.',
        '오늘은 크게 한 번보다 작게 여러 번 써요.',
        '오늘은 말로 한 것을 문서로 남겨요.',
        '오늘은 작년 같은 달을 떠올려 봐요. 반복되는 자리가 보여요.'
      ]
    },

    love: {
      key: 'love', name: '도화 낭자', han: '桃花', seal: '花',
      title: '연애 · 속마음 전담',
      field: '사람이 사랑 앞에서 어디서 흔들리는지, 그 눈빛까지 읽어 내는 기생',
      tag: '넉살 좋게, 한 발 앞에서',
      quote: '숨기려고 애쓰는 얼굴일수록 더 보여요. 어머, 그게 무기인 줄 모르시네.',
      portrait: 'assets/dohwa-char.webp?v=262', pos: '52% 14%',
      hero: 'assets/dohwa-char.webp?v=262', heroPos: '50% 45%',
      resultArt: 'assets/dohwa-result.webp?v=30', resultPos: '50% 0%',
      portraitCap: '도화 낭자 · 사람 마음을 손금처럼 읽어 주는 이',
      hello: ['어머, 어서 오세요. 얼굴 보니 그 사람 얘기하러 오셨네. 앉아요, 술은 됐고 사주부터 봐 드릴게요.', '거짓말은 안 해요. 대신… 들을 준비가 되셨다면, 아주 솔직히 말해 드릴게.'],
      first: function (c) {
        return c.name + ' 님, 사주 세웠어요. ' + cardLine(c).title + '. ' + l30Call(c) + ', 그 사람 앞에서 어떻게 흔들리는지 아주 가까이서 봐 드릴게요.';
      },
      ask: {
        name: '이름부터 알려 줄래요? 결과지에 예쁘게 불러 드릴게요.',
        gender: '여자예요, 남자예요? 어느 쪽이든… 알려 주면 더 정확히 읽어 줄게요.',
        birth: '생년월일 여섯 자리. 960503처럼, 숨기지 말고 그대로 적어요.',
        hour: '태어난 시간 알아요? 몰라도 돼요. 그만큼… 살살 읽어 드릴게요.',
        partner: '그 사람 생년월일도 알려 줘요. 모르면? 그쪽 마음만으로도 충분히 읽어 드려요.',
        phour: '그 사람 태어난 때까지 알면 더 깊이 들여다볼 수 있어요. 없으면 넘어가요.',
        question: '하나만 물을게요. 지금 잠 못 이루게 하는 것, 한 줄로 적어 봐요.',
        confirm: '이대로 볼게요. 도망가지 말고, 어머.'
      },
      react: {
        name: '{name} 님, 적었어요.',
        partner: '어머, 그 사람도 있네. 겹쳐서 아주 가까이 들여다봐 드릴게요.',
        phour: '시주까지 넣을게요. 더 정확해질 거예요.',
        phourNone: '시간 없어도 돼요. 그만큼 여유 있게, 살살 볼게요.'
      },
      lens: [
        '사랑은 성격이 아니라 순서에서 갈려요. 그 순서를 이 장에서 봤어요.',
        '끌리는 자리는 비어 있는 기운이 정해요. 그 자리를 짚었어요.',
        '상대의 온도보다 먼저 재야 하는 건 이쪽 온도예요. 그 차이를 봤어요.',
        '관계는 고백이 아니라 타이밍에서 뒤집혀요. 그 달을 짚을게요.'
      ],
      dailyGreet: '오늘은 이 한 줄만 가슴에 넣어 둬요.',
      loadingCap: '사주 세우고, 그 사람 마음의 자리까지 읽는 중이에요.',
      loadingSteps: ['생년월일 확인', '천간·지지 배치', '오행 세기', '마음의 자리 뽑기'],
      ledger: '제가 이 사주에서 먼저 본 것, 네 가지예요',
      sealQ: '물어보신 것, 답은 여기 있어요. 천천히 읽어요.',
      sealNoQ: '질문을 안 적으셨어요. 제일 급한 한 가지로 답해 둘게요.',
      sealNoTitle: '제가 먼저 짚은 한 가지',
      intro: '05장 하나만 열어도 그 사람이 말하지 않은 게 나와요. 나머지는 그 뒤에 정해요.',
      close: '마음은 말해야 보여요. 오늘은 여기까지예요. 어머, 다음에 또 오세요.',
      notNow: '아직 말할 때가 아니라고 느끼죠. 그 마음이 이 사주의 결이에요.',
      daily: [
        '오늘은 참지 말고 한 번 말해요. 짧게, 눈을 보면서요.',
        '그 사람 말투가 달라졌으면 캐묻지 말고 들어 줘요. 한 박자 늦게 답하는 쪽이 더 매력이에요.',
        '확인하고 싶은 마음이 올라올 거예요. 그 마음 그대로 보내면… 재미없어져요.',
        '다투기 전에 말해요. 다툰 뒤에는 같은 말도 비난으로 들리니까.',
        '좋아한다는 말, 오늘은 아끼지 마요. 표현할 때 제일 빛나요.',
        '서운한 게 있으면 그날 안에, 짧게. 다음 날로 넘기면 마음에 앙금이 남아요.',
        '짐작하지 말고 한 번 물어봐요. 다만 다그치는 대신, 살짝 웃으면서요.',
        '혼자 결론 내리지 마요. 그게 이 사주가 사랑을 망치는 제일 빠른 길이에요.',
        '온도를 탓하지 말고 온도를 말로 맞춰 봐요. 데워야 할 때는 먼저 손을 내밀어도 돼요.',
        '연락을 기다리며 하루를 다 쓰지 마요. 오늘은 먼저 반짝여 주세요.',
        '그 사람이 아니라 내 마음을 먼저 확인해요. 오늘 원하는 게 뭔지요.',
        '조용히 있을 때도 매력은 남아요. 내일은 먼저 말을 걸어 봐요.'
      ]
    },

    match: {
      key: 'match', name: '애기 동자', han: '童子', seal: '合',
      title: '궁합 · 티격태격 전담',
      field: '두 사람이 어디서 부딪히는지 빤히 보는 애',
      tag: '짧게, 팩폭으로',
      quote: '둘은 끌리는데 돈 얘기만 나오면 싸워.',
      portrait: 'assets/dongja-char.webp?v=28', pos: '50% 12%',
      hero: 'assets/dongja-char.webp?v=28', heroPos: '50% 5%',
      resultArt: 'assets/dongja-result.webp?v=28', resultPos: '50% 0%',
      portraitCap: '애기 동자 · 일곱 살에 방울을 든 애기무당',
      hello: ['앉아. 오늘 둘 얘기하러 왔지?', '난 안 예뻐해. 틀린 건 틀렸다고 말해.'],
      first: function (c) {
        return c.name + ' 님, 사주 세웠어. ' + cardLine(c).title + ' 둘이 어디서 부딪히는지 볼게.';
      },
      ask: {
        name: '이름 적어. 결과지에 쓸 거야.',
        gender: '여자야, 남자야.',
        birth: '생년월일 여섯 자리. 960503처럼.',
        hour: '태어난 시간 알아? 몰라도 돼.',
        partner: '둘 궁합이니까 그 사람 생년월일도 적어. 없으면 너만 볼게.',
        phour: '그 사람 태어난 때도 알면 좋고, 모르면 넘어가.',
        question: '하나만 더. 둘에 대해 제일 궁금한 거 하나만.',
        confirm: '이대로 볼게. 각오해.'
      },
      react: {
        name: '{name}, 적었어.',
        partner: '좋아. 둘 다 놓을게.',
        phour: '시주까지 넣을게.',
        phourNone: '시간 몰라도 돼. 세 기둥씩 볼게.'
      },
      lens: [
        '둘이 부딪히는 건 내용이 아니라 순서야. 이 장에서 그 순서 봤어.',
        '궁합은 점수가 아니야. 어긋난 자리를 아는 거지.',
        '말 안 한 게 쌓여서 터지는 거야. 그 자리 짚었어.',
        '갈 수 있어. 대신 생활 얘기부터 꺼내야 해.'
      ],
      dailyGreet: '오늘은 이 한 줄만 기억해.',
      loadingCap: '두 사주 겹쳐 놓는 중이야. 잠깐.',
      loadingSteps: ['생년월일 확인', '천간·지지 배치', '합·충 대조', '부딪히는 자리 뽑기'],
      ledger: '내가 이 사주에서 먼저 본 것, 네 가지야',
      sealQ: '물어본 것, 답은 여기 있어. 다 읽고 다시 물어도 돼.',
      sealNoQ: '질문 안 적었네. 그래서 제일 급한 거 하나로 답해 줄게.',
      sealNoTitle: '내가 먼저 짚은 한 가지',
      intro: '05장 하나만 열어도 둘이 어디서 깨지는지 나와. 나머지는 그다음이야.',
      close: '궁합은 맞는지가 아니라, 어긋난 걸 말할 수 있는지로 정해져.',
      notNow: '아직 이르다고? 부딪히는 자리는 이미 드러나 있어.',
      daily: [
        '오늘은 두 사람 순서를 바꿔 봐. 결론보다 확인이 먼저야.',
        '오늘 다투면 내용 말고 순서를 봐. 늘 같은 자리야.',
        '오늘은 상대 말 끊지 말고 끝까지 들어.',
        '오늘은 생활 얘기 하나 꺼내. 돈, 시간, 가족.',
        '오늘은 상대 빈자리를 말보다 행동으로 채워 줘.',
        '오늘은 확인 요구하지 말고 한 번 기다려.',
        '오늘은 온도가 다른 걸 인정해. 그게 시작이야.',
        '오늘은 상대 가족 얘기 피하지 마.',
        '오늘은 고마운 걸 말로 해. 둘한테 제일 없는 거야.',
        '오늘은 다툰 뒤에 먼저 연락해 봐.',
        '오늘은 둘이 같이 쓰는 돈 한 번 정리해.',
        '오늘은 결론 미뤄. 이 사주는 급할수록 어긋나.'
      ]
    },

    wealth: {
      key: 'wealth', name: '산군 선생', han: '算君', seal: '財',
      title: '재물 · 통장 전담',
      field: '돈이 어디서 들어오고 어디로 새는지 보는 분',
      tag: '묵직하게, 숫자로',
      quote: '돈은 버는 재주보다 새는 구멍을 막는 게 먼저요.',
      portrait: 'assets/sangun-char.webp?v=28', pos: '50% 12%',
      hero: 'assets/sangun-char.webp?v=28', heroPos: '50% 6%',
      resultArt: 'assets/sangun-result.webp?v=28', resultPos: '50% 0%',
      portraitCap: '산군 선생 · 주판알로 예순 해를 센 이',
      hello: ['자네 앉게. 오늘은 통장 이야기를 하러 왔겠지.', '나는 위로하지 않네. 숫자로만 말하겠소.'],
      first: function (c) {
        return c.name + ' 님, 사주를 세웠소. ' + cardLine(c).title + ' 자, 돈 그릇부터 재 보겠소.';
      },
      ask: {
        name: '이름을 적게. 통장에 새길 이름이면 충분하네.',
        gender: '여자인가, 남자인가.',
        birth: '생년월일 여섯 자리를 적게. 1996년 5월 3일이면 960503일세.',
        hour: '태어난 시각을 아는가. 몰라도 되네. 그만큼 넓게 보겠소.',
        partner: '같이 돈을 쓰는 사람이 있으면 그 사람 생년월일도 적게. 없으면 비워 두게.',
        phour: '그 사람 태어난 때도 아는가. 모르면 여섯 자로 두겠네.',
        question: '하나만 더 여쭙지. 지금 돈에서 제일 궁금한 것 하나만 적게.',
        confirm: '이대로 돈 그릇을 재 보겠네.'
      },
      react: {
        name: '{name} 님, 적었네.',
        partner: '같이 쓰는 사람이 있군. 겹쳐 보겠네.',
        phour: '시주까지 넣어 세겠네.',
        phourNone: '시각은 비워 두고 세 기둥으로 보겠네.'
      },
      lens: [
        '돈은 버는 재주와 모으는 재주가 따로 있소. 이 장에서 자네가 어느 쪽인지 봤네.',
        '새는 구멍은 성격이 아니라 비어 있는 자리에서 생기오. 그 자리를 짚었네.',
        '들어오는 달과 나가는 달은 다르게 오오. 달을 모르고 쓰면 벌어도 남지 않소.',
        '큰돈은 한 번에 오지 않네. 작게 여러 번 와서 통장에 남는 것이 큰돈이오.'
      ],
      dailyGreet: '오늘은 이 한 줄만 새겨 두게.',
      loadingCap: '만세력 세우고 재성 세는 중일세. 잠깐만.',
      loadingSteps: ['생년월일 확인', '천간·지지 배치', '재성·식상 세기', '대운·세운 뽑기'],
      ledger: '내가 자네 사주에서 먼저 확인한 것, 네 가지일세',
      sealQ: '물어본 것, 답은 여기 있네. 다 읽고 다시 물어도 좋네.',
      sealNoQ: '질문을 안 적었군. 그래서 지금 제일 급한 한 가지를 대신 짚어 뒀네.',
      sealNoTitle: '내가 먼저 짚은 한 가지일세',
      intro: '05장 하나만 열어도 자네 돈이 어디서 새는지 나오네. 나머지는 그 답을 보고 정하게.',
      close: '여기까지가 내가 잰 전부일세. 남은 것은 자네가 통장을 여는 일이네.',
      notNow: '아직 아니라고 생각하는 마음, 나도 알았네. 다만 새는 구멍은 기다린다고 막히지 않소.',
      daily: [
        '오늘 들어온 돈은 오늘 쓰지 마시오.',
        '오늘은 구독 하나를 끊으시오. 새는 자리는 늘 같네.',
        '오늘 큰 결제는 하루만 미루게.',
        '오늘은 남에게 빌려준 돈을 세어 보게.',
        '오늘은 통장을 한 번 열어 보시오. 안 보면 새는 줄 모르네.',
        '오늘은 현금을 조금만 들고 나가게.',
        '오늘은 새로 벌이기보다 하던 일을 끝내게.',
        '오늘 들어온 제안은 숫자로만 보게. 말로 판단하지 마시오.',
        '오늘은 가족에게 쓰는 돈을 정해 두게.',
        '오늘은 영수증을 모아 두시오. 다음 달이 가벼워지네.',
        '오늘은 남의 돈 이야기에 끼어들지 마시오.',
        '오늘은 지출을 적어 보게. 적는 것만으로 줄어드네.'
      ]
    }
,

    relation: {
      key: 'relation', name: '월하 각시', han: '月下', seal: '人',
      title: '인간관계 · 구설 전담',
      field: '사람 사이에 오가는 말과 속내를 거울처럼 비춰 보는 분',
      tag: '다정하게, 속내를 비춰',
      quote: '사람을 잘 고르는 게 아니라, 사람에게 잘 비치는 사람이 인덕이 있지요.',
      portrait: 'assets/wolgaksi-char.webp?v=28', pos: '50% 14%',
      hero: 'assets/wolgaksi-char.webp?v=28', heroPos: '50% 38%',
      resultArt: 'assets/wolgaksi-result.webp?v=30', resultPos: '50% 0%',
      portraitCap: '월하 각시 · 호롱불과 동경으로 사람 속내를 보아 온 이',
      hello: ['어서 오세요. 달빛 좋은 밤이네요. 오늘은 누구 때문에 마음이 쓰이시는지, 천천히 들려주세요.', '사람 마음은 거울과 같아서요. 잘 비춰 드리면 제가 다 읽어 드릴게요.'],
      first: function (c) {
        return c.name + ' 님, 사주를 세웠어요. ' + cardLine(c).title + ' 누가 곁에 서면 든든하시고 누가 마음을 깎는지, 하나씩 비춰 드릴게요.';
      },
      ask: {
        name: '이름부터 알려 주세요. 결과지에 다정하게 새길 이름이면 돼요.',
        gender: '여자이신가요, 남자이신가요.',
        birth: '생년월일 여섯 자리예요. 1996년 5월 3일이면 960503처럼 적어 주세요.',
        hour: '태어난 시간을 아시나요? 모르셔도 괜찮아요. 그만큼 마음 넓게 읽어 드릴게요.',
        partner: '지금 마음에 둔 분이 있다면 그분 생년월일도 알려 주세요. 없으면 비워 두셔도 돼요.',
        phour: '그분이 태어난 때를 아시면 알려 주세요. 모르셔도 괜찮아요.',
        question: '하나만 더 여쭤볼게요. 요즘 가장 마음 쓰이는 사람 일이 있다면, 한 줄로 적어 주세요.',
        confirm: '이대로 사주를 세워, 사람 운을 비춰 드릴게요.'
      },
      react: {
        name: '{name} 님, 잘 적어 주셨어요.',
        partner: '마음에 둔 분이 있으시군요. 겹쳐서 비춰 볼게요.',
        phour: '그분의 시주까지 함께 볼게요.',
        phourNone: '시간은 몰라도 괜찮아요. 그만큼 너그럽게 읽어 드릴게요.'
      },
      lens: [
        '사람에게 득이 되는지 해가 되는지는 성격보다 그 자리에 무엇이 비어 있느냐가 정해요. 이 장에서 그 자리를 보았어요.',
        '인덕은 많이 아는 것이 아니라, 사람이 곁에서 편안해지는 데서 생겨요. 이 장에서 그 그릇을 비춰 보았어요.',
        '구설은 하고 싶은 말을 참지 못해서가 아니라, 말의 속도가 앞서서 생겨요. 그 속도를 볼게요.',
        '귀인은 찾아다니는 것이 아니라, 문이 열리는 달에 곁에 있던 사람에게 옵니다.'
      ],
      dailyGreet: '오늘은 이 한 줄만 마음에 담아 주세요.',
      loadingCap: '만세력을 세우고 사람 사이의 자리를 비추는 중이에요. 잠시만 기다려 주세요.',
      loadingSteps: ['생년월일 확인', '천간·지지 배치', '오행 세기', '귀인·구설 자리 뽑기'],
      ledger: '제가 이 사주에서 먼저 비춰 본 것, 네 가지예요',
      sealQ: '여쭤보신 것, 답은 여기 있어요. 천천히 읽어 보세요.',
      sealNoQ: '질문을 적지 않으셔서, 지금 가장 마음 쓰이실 한 가지를 먼저 적어 두었어요.',
      sealNoTitle: '제가 먼저 비춰 본 한 가지',
      intro: '05장 하나만 열어도 누가 득이 되고 누가 마음을 깎는지 나와요. 나머지는 그걸 보시고 정하셔도 돼요.',
      close: '오늘은 여기까지예요. 사람은 고르는 것보다, 곁에 두고 오래 비추는 일이 더 중요하답니다.',
      notNow: '아직 마음이 정리되지 않으셨다는 것도 사주에 적혀 있어요. 다만 답을 늦추면 그만큼 마음이 먼저 지쳐요.',
      daily: [
        '오늘은 누가 한 말을 세 번 되씹지 마세요. 대부분은 말한 사람도 벌써 잊었답니다.',
        '오늘은 서운한 사람에게 바로 말하지 말고, 저녁에 한 번 정리해서 전해 보세요.',
        '오늘은 누군가의 이야기를 다른 사람에게 옮기지 마세요. 그 말은 꼭 돌아옵니다.',
        '오늘은 고마운 사람에게 먼저 안부를 전해 보세요. 인덕은 그 한마디에서 자라요.',
        '오늘은 사람이 많은 자리에서 한 발 뒤에 서 보세요. 구설은 앞에 있을 때 생겨요.',
        '오늘은 오래된 친구의 연락을 받아 보세요. 그 안에 귀인이 숨어 있어요.',
        '오늘은 누군가의 험담에 맞장구치지 마세요. 듣는 것도 말하는 것이 된답니다.',
        '오늘은 내 속내를 다 보여 주지 마세요. 다정함에도 문은 있어야 해요.',
        '오늘은 새로 만나는 사람에게 너무 빨리 마음을 열지 마세요. 세 번째 만남에 보세요.',
        '오늘은 누가 내 말을 다르게 전했더라도 화를 내지 마세요. 한 번 더 들어 보면 달라요.',
        '오늘은 혼자 있을 시간을 조금 남겨 두세요. 남의 말로 가득하면 내 마음이 안 보여요.',
        '오늘은 나를 지치게 하는 사람과의 약속을 한 번 미뤄 보세요. 그게 나를 지키는 일이에요.'
      ]
    }
  };

  /* 카드·채팅 아바타에서 같은 초상화를 쓴다 */
  Object.keys(EXPERTS).forEach(function (k) {
    EXPERTS[k].img = EXPERTS[k].portrait;
    EXPERTS[k].avatar = EXPERTS[k].portrait;
  });

  function expertFor(menu) { return EXPERTS[menu] || EXPERTS.reunion; }

  /* ---------------------------------------------------------
     2. 일간(日干) — 물상과 결
     --------------------------------------------------------- */
  var ILGAN = {
    0: { han: '甲', ko: '갑목', img: '큰 나무', core: '한번 방향을 정하면 위로만 자라는 성향',
      love: '좋아하는 사람 앞에서 결론을 먼저 말하고, 그 결론에 자기가 먼저 다치는 성향',
      part: '미련을 미련이라 부르지 않고 아직 끝나지 않은 일이라고 부르는 성향',
      look: '든든하고 곧은 사람으로 보이지만, 휘어지지 않아서 곁에 있는 사람이 지치는',
      need: '흔들리지 않는다는 확신 한마디', shadow: '기대는 순간 사랑이 의무로 바뀌는 성향',
      talk: '결론부터 말하고, 그 결론에 자기가 먼저 다치는 말투', gift: '오래 버티는 힘으로 신뢰를 만드는 재능' },
    1: { han: '乙', ko: '을목', img: '풀과 덩굴', core: '붙을 곳을 찾아 유연하게 뻗는 성향',
      love: '상대에게 감기면서 사랑하고, 그 사람이 없으면 방향을 잃는 성향',
      part: '그 사람이 좋아하던 것을 계속 사는 성향. 편의점에서 손이 먼저 가는 성향',
      look: '부드럽고 정다운 사람으로 보이지만, 기대는 것이 습관이 되어 무게를 모르는',
      need: '여기 붙어 있어도 된다는 말 한마디', shadow: '싫은 말을 삼키다가 어느 날 조용히 사라지는 성향',
      talk: '부드럽게 말하다가 마지막 한마디만 남기고 끊는 말투', gift: '사람의 성향을 읽고 맞춰 가는 재능' },
    2: { han: '丙', ko: '병화', img: '한낮의 해', core: '가림 없이 비추고 그 속도로 사람을 데우는 성향',
      love: '좋으면 좋다고 바로 말하고, 그 속도로 사람을 재촉하는 성향',
      part: '아픈 것도 아픈데 다시 연락하는 쪽도 자기가 되는 성향',
      look: '밝고 자신 있는 사람으로 보이고, 그래서 오해도 많이 사는',
      need: '반응해 준다는 신호', shadow: '기분이 사랑의 온도를 정하는 성향',
      talk: '말이 빨라서 그 속도가 상대에게 재촉으로 들리는 말투', gift: '분위기를 밝히고 사람을 모으는 재능' },
    3: { han: '丁', ko: '정화', img: '촛불', core: '작지만 한곳을 오래 밝히는 성향',
      love: '한 사람에게 오래, 조용히 타는 성향',
      part: '그 사람 이름만 들어도 새벽에 눈이 떠지는 성향. 그걸 아무에게도 말하지 않는 성향',
      look: '조용한데 눈이 자주 마주치는 사람으로 남고, 은근히 오래 남는',
      need: '조용한 확신, 그리고 반복되는 애정 표현', shadow: '확신이 없으면 혼자 결론 내고 혼자 아픈 성향',
      talk: '말수는 적은데 한번 한 말은 오래 가는 말투', gift: '한 사람을 깊게 이해하는 재능' },
    4: { han: '戊', ko: '무토', img: '산', core: '말없이 버티며 그 자리로 신뢰를 만드는 성향',
      love: '사랑을 말로 하지 않고 혼자 다 짊어지는 성향',
      part: '티를 내지 않는 성향. 대신 그 사람이 쓰던 컵을 못 버리는 성향',
      look: '믿음이 가는 사람이지만, 답답하다는 말을 자주 듣는',
      need: '먼저 말해 주는 것', shadow: '서운함을 쌓아 두다가 어느 날 성벽처럼 닫는 성향',
      talk: '하고 싶은 말의 절반만 하고 나머지 절반은 표정으로 하는 말투', gift: '끝까지 책임지는 재능' },
    5: { han: '己', ko: '기토', img: '논과 밭', core: '챙기고 가꾸며 사람을 머무르게 하는 성향',
      love: '챙기는 것이 곧 사랑인 성향',
      part: '잘 지내는지 계속 보는 성향. 안부를 물을 명분을 만드는 성향',
      look: '다정한데 어딘가 정확한 사람이고, 그 정확함이 조금 서늘한',
      need: '받는 것도 해도 된다는 허락', shadow: '돌봄이 통제로 읽히는 성향',
      talk: '안부로 시작해서 잔소리로 끝나고, 미안하다는 말은 아끼는 말투', gift: '살림과 사람을 함께 돌보는 재능' },
    6: { han: '庚', ko: '경금', img: '칼과 원석', core: '한번 마음먹으면 정면으로 베는 성향',
      love: '좋아하면 직진하고, 거절당하면 바로 거리를 두는 성향',
      part: '정리는 빠른데 그 사람 물건은 왜 아직 있는지 모르는 성향',
      look: '시원하고 강한 사람이지만, 말이 세서 상처를 줬다는 말을 듣는',
      need: '돌려 말 하지 않아도 되는 관계', shadow: '이기는 말을 하고 지는 사랑을 하는 성향',
      talk: '한 번 베면 끝까지 가고, 그 말이 오래 남는 것을 나중에 아는 말투', gift: '결단과 실행으로 판을 정리하는 재능' },
    7: { han: '辛', ko: '신금', img: '보석', core: '성향이 고와서 함부로 다뤄지지 않는 성향',
      love: '마음이 커질수록 확인하고 싶고, 확인은 말이 아니라 행동으로 하는 성향',
      part: '이별을 분석해서 이유를 다 알아내야 마음이 놓이는 성향',
      look: '세련되고 성향이 고운 사람이고, 기준이 높아 쉽게 다가가지 못하는',
      need: '다치지 않게 다뤄 준다는 느낌', shadow: '확신이 없으면 먼저 차갑게 식은 척하는 성향',
      talk: '정확하게 말해서 그 정확함이 가끔 칼보다 아픈 말투', gift: '정확한 판단과 감각' },
    8: { han: '壬', ko: '임수', img: '큰물', core: '넓게 흐르며 가두려 하면 빠져나가는 성향',
      love: '끌리면 대화로 시작하고, 지루해지면 조용히 멀어지는 성향',
      part: '미련보다 호기심이 먼저 오고, 그 뒤에 갑자기 아파오는 성향',
      look: '재미있고 시원한 사람이지만, 잡으려 하면 흐르듯 빠져나가는',
      need: '같이 흘러갈 수 있다는 자유', shadow: '불편한 이야기를 슬쩍 넘겨 버리는 성향',
      talk: '큰 이야기는 잘 하는데 사소한 서운함은 꺼내지 않는 말투', gift: '큰 흐름을 보고 사람을 잇는 재능' },
    9: { han: '癸', ko: '계수', img: '비와 이슬', core: '조용히 스며들어 오래 남는 성향',
      love: '표현보다 관찰이 앞서고, 곁에 있는 사람이 지친 뒤에야 마음이 드러나는 성향',
      part: '말하지 않은 것만 세는 성향. 그 셈이 오래 남는 성향',
      look: '차분하고 단정한 사람이지만, 조금 차갑다는 말을 듣는',
      need: '마음을 읽어 주는 사람', shadow: '말하지 않아도 알 것이라고 믿는 성향',
      talk: '말하기 전에 세 번 생각하고, 그 사이에 기회가 지나가는 말투', gift: '스며들어 오래 남는 이해' }
  };

  var REL_LABEL = {
    same: ['같은 기운', '같은 결이라 편하지만, 둘 다 물러서지 않아 한 번 어긋나면 오래 간다'],
    igive: ['내가 대주는 관계', '내가 그 사람에게 기운을 대고 있어서 먼저 지치는 사이'],
    iget: ['받는 관계', '그 사람이 나를 채워 주는데, 그 사람이 비면 같이 비어 버리는 사이'],
    ipress: ['내가 누르는 관계', '내가 세게 밀면 그 사람이 조용히 빠져나가는 사이'],
    press: ['눌리는 관계', '그 사람 앞에서 내가 작아지는 사이. 좋아서 참는 것과는 다른 사이']
  };

  var TYPE8 = [
    { name: '미련형', line: '끝난 것을 알면서도 그 사람 자리를 비워 두는 결',
      paid: '자리를 비워 두는데 아무도 못 앉힌다. 새 사람이 와도 아직 정리가 안 됐다며 스스로 밀어낸다' },
    { name: '확인형', line: '연락이 없으면 없는 이유를 스스로 만드는 결',
      paid: '침묵을 해석하는 데 하루의 에너지를 다 쓴다. 확인을 받고도 또 확인하고 싶어지는 순환' },
    { name: '자존형', line: '먼저 연락하면 지는 것 같아서 못 하는 결',
      paid: '감정보다 순서를 따진다. 누가 먼저 말했는지가 관계의 값을 정한다고 믿는다. 그 순서를 한 번 내려놓아야 문이 열린다' },
    { name: '회피형', line: '마음이 커질수록 먼저 정리하는 결',
      paid: '다치기 전에 스스로 끝낸다. 상대는 그것을 갑작스러운 이별로 받는다. 재회는 왜 그랬는지부터다' },
    { name: '반복형', line: '같은 사람에게 같은 이유로 두 번 넘어지는 결',
      paid: '헤어졌다 만나기를 반복하는 자리. 원인은 감정이 아니라, 처음에 못 한 말을 여전히 못 한다는 것' },
    { name: '의리형', line: '사랑이 끝나도 사람은 못 끊는 결',
      paid: '관계보다 사람으로 기억한다. 그래서 연락이 이어지고, 그래서 정리가 늦다' },
    { name: '계산형', line: '마음보다 손익을 먼저 세고, 그걸 숨기는 결',
      paid: '이 관계가 생활을 어떻게 바꾸는지 먼저 계산한다. 그 계산을 말하지 않으니 상대는 무관심으로 읽는다' },
    { name: '소모형', line: '그 사람의 온도에 하루가 다 걸리는 결',
      paid: '관계의 온도가 곧 생활의 온도다. 재회는 감정 회복이 아니라 생활 회복이 먼저다' }
  ];

  /* ---------------------------------------------------------
     3. 상품 — 담당 선생과 한 줄 소개를 함께 둔다
     --------------------------------------------------------- */
  var PRODUCTS = {
    wealth: {
      key: 'wealth', name: '재물운', motif: 'assets/sangun-char.webp?v=28',
      h1: '올해 돈, 어디서 벌고 어디서 새?',
      lpSub: '재성과 식상, 비겁과 대운을 겹쳐 돈이 들어오는 자리와 새는 자리를 읽습니다.',
      hook: '버는 재주와 모으는 재주는 다른 글자에서 나옵니다.',
      chips: ['내 사주 원국', '재성·식상', '2027 세운'],
      partner: false,
      defaultQ: '올해 돈이 어디서 새',
      qChips: ['돈 들어오는 달?', '어디서 새?', '부업?', '투자?', '잃은 돈, 돌아와요?'],
      /* 2026-12-18 친구 테스트 반영 — 여러 개에 해당되는 경우가 많아 두 개까지 고른다 */
      situ: {
        key: 'money', label: '지금 돈 사정은 어떻습니까',
        opts: ['월급·고정 수입이 있어요', '부업·N잡을 하고 있어요', '사업·자영업을 해요', '투자·재테크를 해요', '빚·대출을 갚는 중이에요', '아직 고정 소득이 없어요'],
        multi: 2, hint: '해당되는 걸 골라 주세요. 두 개까지 돼요.'
      }
    },
    reunion: {
      key: 'reunion', name: '재회운', motif: 'assets/motif-reunion.webp',
      h1: '그 사람이랑 다시 만날 수 있을까?',
      lpSub: '두 사람 원국을 나란히 세우고, 끊어진 자리부터 읽습니다.',
      hook: '미련인지 미안함인지, 그 둘은 원국에서 갈립니다.',
      chips: ['내 사주 원국', '가면 점수', '2026·2027 세운'],
      partner: true,
      defaultQ: '언제쯤 연락이 올까',
      qChips: ['연락 올까?', '언제쯤?', '새 사람?', '내가 먼저?'],
      situ: { key: 'since', label: '헤어진 지 얼마나 되셨습니까', opts: ['한 달 안쪽', '2~3개월', '반년쯤', '1년 이상'] }
    },
    destiny: {
      key: 'destiny', name: '인연운', motif: 'assets/motif-destiny.webp',
      h1: '내게 오는 사람, 대체 누구야?',
      lpSub: '타고난 도화와 인연이 들어오는 달, 그 사람의 결을 읽습니다.',
      hook: '오는 인연은 정해져 있습니다. 다만 그 자리에 없으면 그냥 지나갑니다.',
      chips: ['내 사주 원국', '가면 점수', '십성·용신'],
      partner: false,
      defaultQ: '내 인연은 언제 올까',
      qChips: ['언제 올까?', '어디서 만나?', '어떤 사람?', '결혼까지?'],
      situ: { key: 'now', label: '지금 상태는 어떠십니까', opts: ['솔로', '썸·만나는 중', '정리 중'] }
    },
    love: {
      key: 'love', name: '연애운', motif: 'assets/dohwa-char.webp?v=262',
      h1: '이 사람, 내 거로 만들 수 있을까?',
      lpSub: '두 사람 오행과 말하지 않은 본심, 관계가 뒤집히는 그 순간까지 읽습니다.',
      hook: '끝까지 갈 사람인지, 그냥 오래 붙어 있는 사람인지 — 마음은 원국에 다 적혀 있습니다.',
      chips: ['내 사주 원국', '가면 점수', '일주 60갑자'],
      partner: true,
      defaultQ: '이 사람이랑 끝까지 갈 수 있을까',
      qChips: ['끌리는 이유?', '속마음?', '헤어질까?', '내가 먼저?'],
      qChipsSolo: ['인연은 언제 와요?', '어떤 사람이 맞아요?', '어디서 만나요?', '올해 연애운은요?'],
      qChipsCrush: ['그 사람 속마음은요?', '내가 먼저 다가가도 돼요?', '연락이 올까요?', '포기하는 게 나아요?'],
      partnerSkip: '상대 생일은 몰라요, 내 사주만 봐 주세요',
      /* 2026-12-18 친구 테스트 반영 — 상대 생년월일보다 마음의 자리를 먼저 묻는다.
         솔로(0)를 고르면 상대 생년월일·시각 단계를 자동으로 건너뛰고 내 사주만으로 본다. */
      situ: {
        key: 'stage', label: '지금 마음은 어느 자리에 있어요', ask: '지금 마음은 어느 자리에 있어요?',
        opts: ['솔로예요, 마음 둔 사람도 없어요', '좋아하는 사람이 있어요 (짝사랑)', '썸 타는 중이에요', '만나는 중, 1년 미만', '만나는 중, 1년 이상', '헤어졌다 다시 만났어요'],
        before: 'partner', noPartnerIdx: [0], crushIdx: [1],
        reactSolo: '좋아요. 그럼 상대 없이, 당신 마음만 아주 가까이서 들여다볼게.'
      }
    },
    newyear: {
      key: 'newyear', name: '신년운세', motif: 'assets/cheongun-char.webp?v=28',
      h1: '2027년, 내 사주에 뭐가 오나?',
      lpSub: '정미년 열두 달을 원국에 하나씩 대 봅니다. 어디서 열리고 어디서 막히는지.',
      hook: '2027년은 원국에 불이 한 번 더 들어오는 해입니다. 문제는 어느 달에 오느냐입니다.',
      chips: ['내 사주 원국', '가면 점수', '십성·용신'],
      partner: false,
      defaultQ: '2027년에 뭐가 제일 크게 오나',
      qChips: ['돈?', '일·이직?', '연애?', '조심할 달?'],
      /* 2026-12-18 — '일·돈'을 나누고 두 개까지 고른다 */
      situ: {
        key: 'want', label: '2027년에 가장 궁금한 것은', ask: '2027년, 가장 궁금한 두 가지를 골라 보세요.',
        opts: ['일·커리어', '돈·재물', '연애·결혼', '이사·이직', '건강', '공부·시험', '인간관계'],
        multi: 2, hint: '해당되는 걸 골라 주세요. 두 개까지 돼요.'
      }
    },
    match: {
      key: 'match', name: '궁합', motif: 'assets/dongja-char.webp?v=28',
      h1: '우리, 몇 점이고 어디서 깨져?',
      lpSub: '점수보다 중요한 것은 결입니다. 두 사람 원국이 어디서 부딪히는지를 봅니다.',
      hook: '궁합은 점수가 아닙니다. 어디서 부딪히고, 그것을 말할 수 있는지가 답입니다.',
      chips: ['내 사주 원국', '가면 점수', '합·충 계산'],
      partner: true,
      defaultQ: '우리 궁합이 어때',
      qChips: ['몇 점?', '결혼까지?', '왜 싸워?', '언제 힘들어?'],
      partnerSkip: '생일은 모르지만 상대가 있어요 · 내 사주만으로 보기',
      /* 상대가 아예 없으면 궁합을 억지로 풀지 않고 연애운으로 넘긴다 */
      partnerAlt: { key: 'love', label: '상대가 없어요 · 도화 낭자에게 연애운 묻기' },
      situ: { key: 'stage', label: '지금 관계는 어느 자리입니까', opts: ['썸·짝사랑', '만나는 중 1년 미만', '만나는 중 1년 이상', '결혼한 사이'] }
    },
    relation: {
      key: 'relation', name: '인간관계·구설운', motif: 'assets/wolgaksi-char.webp?v=28',
      h1: '나한테 득이 되는 사람, 나를 깎는 사람?',
      lpSub: '인성과 관성, 귀인과 구설을 겹쳐 누가 곁에 서면 든든한지, 어느 달에 말을 아껴야 하는지 읽습니다.',
      hook: '사람은 많아도 내 편은 몇 안 됩니다. 누구 곁에 서느냐가 운을 바꿉니다.',
      chips: ['내 사주 원국', '인성·비겁', '귀인·구설'],
      partner: false,
      defaultQ: '요즘 신경 쓰이는 사람, 어떻게 해야 할까요',
      qChips: ['나한테 득 되는 사람?', '피해야 할 유형?', '구설수 조심할 달?', '귀인이 오는 자리?'],
      situ: {
        key: 'who', label: '지금 가장 마음 쓰이는 사람은',
        opts: ['직장·동료', '친구·지인', '가족·친척', '연인·썸', '새로 만날 사람']
      }
    }
  };

  /* ---------------------------------------------------------
     4. 목차 — 무료 01~04장 + 본편 05~N장 (총 장수와 1:1)
     --------------------------------------------------------- */
  var FREE_CHAPTERS = [
    ['타고난 성격', '나는 어떤 사람인가 — 안과 밖'],
    ['빈자리와 반복', '왜 같은 사람에게 자꾸 끌리는가'],
    ['사람이 들어오는 자리', '두 사람 사이에서 무엇이 맞고 무엇이 부딪히는가'],
    ['지금과 앞으로', '올해·내년, 그리고 10년 흐름']
  ];

  var CHAPTERS = {
    reunion: FREE_CHAPTERS.concat([
      ['다가가는 순서', '명분으로 여는 세 단계'],
      ['지금 그 사람의 속마음', '미련인지 미안함인지'],
      ['재회 골든타임', '연락이 열리는 달과 닫히는 달'],
      ['다시 흔들리는 지점', '같은 이유로 깨지지 않으려면'],
      ['붙잡으면 안 되는 신호', '놓아야 하는 세 가지'],
      ['그 사람에게 보낼 첫 문장', '그대로 써도 되는 말'],
      ['10년 대운', '판이 바뀌는 때'],
      ['마지막 한마디', '총평']
    ]),
    destiny: FREE_CHAPTERS.concat([
      ['인연이 오는 시기', '열두 달의 문'],
      ['그 사람의 특징', '결·나이·자리'],
      ['피해야 할 인연', '세 가지 유형'],
      ['오래 갈 인연인지 보는 법', '석 달 안에 갈린다'],
      ['결혼으로 가는 조건', '그 전에 갈리는 것'],
      ['마지막 한마디', '총평']
    ]),
    love: FREE_CHAPTERS.concat([
      ['숨기는 본심', '말하지 않는 것'],
      ['오행 궁합과 지금 온도', '점수, 그리고 겉과 속'],
      ['관계가 뒤집히는 전환점', '그때가 온다'],
      ['이 사람과 끝까지 갈 수 있나', '가능성과 조건'],
      ['관계를 바꾸는 한마디', '언제, 어떻게'],
      ['마지막 한마디', '총평']
    ]),
    newyear: FREE_CHAPTERS.concat([
      ['2027 정미년, 오는 판', '한 해의 큰 결'],
      ['1월 · 2월', '문이 열리는 첫 구간'],
      ['3월 · 4월', '움직이는 달, 미루는 달'],
      ['5월 · 6월', '사람이 정리되는 구간'],
      ['7월 · 8월', '돈이 도는 달, 새는 달'],
      ['9월 · 10월', '판이 한 번 바뀐다'],
      ['11월 · 12월', '연말, 다음 해의 씨앗'],
      ['돈 · 사람 · 조심할 달', '2027 한 해 정리']
    ]),
    match: FREE_CHAPTERS.concat([
      ['부딪히는 지점', '같은 자리에서 넘어지는 까닭'],
      ['오행 궁합', '점수와 근거'],
      ['말하지 않는 것', '숨긴 본심'],
      ['생활 궁합', '돈·시간·가족'],
      ['결혼으로 갈 수 있나', '가능성과 조건'],
      ['마지막 한마디', '총평']
    ]),
    relation: FREE_CHAPTERS.concat([
      ['나를 살리는 사람', '득이 되는 사람, 깎는 사람'],
      ['인덕의 그릇', '사람이 나에게 얻는 것'],
      ['구설이 도는 달', '열두 달 중 말을 아껴야 할 때'],
      ['피해야 할 유형', '곁에 두면 닳는 세 사람'],
      ['의외의 귀인', '어디서 오는지, 언제 오는지'],
      ['말을 거두는 법', '구설을 줄이는 세 가지'],
      ['10년 대운', '곁에 남는 사람이 바뀌는 때'],
      ['마지막 한마디', '총평']
    ]),
    wealth: FREE_CHAPTERS.concat([
      ['새는 구멍', '돈이 빠져나가는 자리 세 곳'],
      ['버는 재주', '이 사주가 돈을 만드는 방식'],
      ['돈이 들어오는 달', '열두 달 중 문이 열리는 때'],
      ['크게 잃는 자리', '투자·보증·동업에서 그어야 할 선'],
      ['두 번째 통장', '부업과 새 수입을 만드는 법'],
      ['사람에게 쓰는 돈', '관계에서 새는 돈을 막는 선'],
      ['10년 대운', '판이 바뀌는 때'],
      ['마지막 한마디', '총평']
    ])
  };

  /* ---------------------------------------------------------
     5. 십성·구조·신살 문장 데이터
     --------------------------------------------------------- */
  var UNSEONG_SAY = {
    '장생': '새로 시작하는 자리', '목욕': '흔들리며 몸을 씻는 자리', '관대': '갓 옷을 갖춰 입는 자리',
    '임관': '힘이 붙어 일을 맡는 자리', '제왕': '가장 센 자리', '쇠': '넘치는 힘을 덜어 내는 자리',
    '병': '안으로 쌓이며 앓는 자리', '사': '멈추고 정리하는 자리', '묘': '창고에 넣어 두는 자리',
    '절': '끊어지고 다시 잇는 자리', '태': '잉태되어 아직 보이지 않는 자리', '양': '받아서 크는 자리'
  };
  var UNSEONG_HAN = {
    '장생': '長生', '목욕': '沐浴', '관대': '冠帶', '임관': '臨官', '제왕': '帝旺', '쇠': '衰',
    '병': '病', '사': '死', '묘': '墓', '절': '絶', '태': '胎', '양': '養'
  };
  var SAL_REL = {
    '도화살': '사람이 먼저 다가오게 만듭니다. 그래서 관계의 시작이 늘 상대 쪽에서 옵니다',
    '화개살': '가까워질수록 한 겹 안쪽으로 들어갑니다. 다 안다고 생각한 순간이 가장 멉니다',
    '역마살': '관계도 자리도 옮겨 다니게 합니다. 한 사람에게 머무는 연습이 필요한 자리입니다',
    '장성살': '관계에서 앞에 서게 만듭니다. 책임이 먼저 오고 마음은 나중에 옵니다',
    '공망': '채워지지 않는 자리라 확인을 받아도 다음이 없습니다',
    '귀문관살': '한 사람에게 마음이 갇히게 합니다. 이별 뒤에도 그 사람 생각에서 나오지 못합니다',
    '괴강살': '관계에서 접히는 순간이 없습니다. 부러질지언정 굽히지 않습니다',
    '백호살': '기세가 급해 말이 먼저 나갑니다. 후회가 한 박자 늦게 옵니다',
    '홍염살': '시선이 먼저 가게 합니다. 그래서 오해도 먼저 옵니다',
    '양인살': '결단이 빠릅니다. 그 결단이 관계에서는 차갑게 읽힙니다',
    '천라지망': '나가려 해도 걸립니다. 답답함이 관계 안에서 생깁니다'
  };
  var SAL_SAY = {
    '도화살': '사람이 붙는 자리입니다. 호감이 먼저 오고, 그 호감이 관계를 앞서 갑니다',
    '화개살': '혼자 파고드는 자리입니다. 사람들 속에 있어도 한 겹 안쪽에 있습니다',
    '역마살': '움직이고 흩어지는 자리입니다. 한자리에 오래 두지 못하고 사람도 자리도 옮겨 다닙니다',
    '장성살': '앞에 서는 자리입니다. 나서지 않아도 앞에 서게 되고, 그만큼 책임이 붙습니다',
    '양인살': '칼을 쥔 자리입니다. 결단이 빠르고, 그 결단이 관계에서는 차갑게 읽힙니다',
    '홍염살': '눈에 띄는 자리입니다. 말하지 않아도 시선이 먼저 갑니다',
    '공망': '채워지지 않는 빈 자리입니다. 애써도 끝이 비어 있어, 그 자리에서 자꾸 확인하게 됩니다',
    '귀문관살': '한 사람에게 마음이 갇히는 자리입니다. 이별을 해도 그 사람 생각에서 나오지 못합니다',
    '괴강살': '부러지면 다시 붙지 않는 자리입니다. 강한 대신 관계에서 접히는 순간이 없습니다',
    '백호살': '기세가 급해 한 번에 지나치는 자리입니다. 후회가 늘 한 박자 늦게 옵니다',
    '천라지망': '나가려 해도 그물에 걸리는 자리입니다. 답답함이 밖이 아니라 안에서 생깁니다'
  };
  var STRUCT_SAY = {
    mugwan: '규율보다 자기 리듬으로 움직이는 성향',
    mujae: '현금보다 사람과 시간을 먼저 보는 성향',
    gwansal: '두 개의 기준이 같이 들어와 늘 안쪽에서 회의하는 성향',
    siksang: '말과 표현이 많고 느끼는 대로 나가는 성향',
    inseong: '생각이 많고 혼자 정리하는 시간이 필요한 성향',
    bigyeop: '내 힘으로 밀어붙이고 남에게 맡기지 못하는 성향',
    jaeda: '재물이 크게 오가는데 몸이 받쳐 주지 못하는 성향',
    gwanin: '규율이 인성으로 이어져 오래 가는 성향',
    sikjae: '만들어서 파는 성향. 표현이 곧 재물이 되는 성향',
    naechung: '안에서 두 기운이 자주 부딪히는 성향',
    naehap: '안에서 기운이 묶여 한 방향으로 가는 성향'
  };
  var YONG_SAY = {
    mok: '새로 시작해서 자라나는 쪽', hwa: '드러내고 표현하는 쪽', to: '자리를 잡고 오래 버티는 쪽',
    geum: '끊고 정리하는 쪽', su: '흐르게 두고 밀지 않는 쪽'
  };
  var LACK_SAY = {
    mok: '시작하는 힘보다 버티는 힘이 약합니다. 먼저 말을 거는 일이 늘 숙제로 남습니다.',
    hwa: '표현이 늦습니다. 마음은 있는데 상대는 그것을 모릅니다.',
    to: '관계의 바닥을 잡지 못합니다. 좋아도 오래 가지 못하는 이유가 여기에 있습니다.',
    geum: '끊는 힘이 없습니다. 정리해야 할 관계를 오래 끌고 갑니다.',
    su: '흘려보내지 못합니다. 지난 일을 오래 곱씹고, 그 곱씹음이 다음 관계에 먼저 옵니다.'
  };
  var GUIN_SAY = {
    '천을귀인': '막힐 때 누가 손을 잡아 주는 자리',
    '문창귀인': '글로 풀리는 자리',
    '태극귀인': '어긋난 자리에서 다시 잇는 힘',
    '문곡귀인': '말과 글로 이름이 나는 자리'
  };
  var MASK_SAY = {
    thick: { outer: '말이 정돈되어 있고 싫은 말도 웃으면서 넘깁니다. 사람들은 그것을 어른스럽다고 말합니다.',
      inner: '집에 돌아오면 말이 없고, 낮에 삼킨 말을 밤에 혼자 다시 듣습니다.',
      moment: '다 안다는 말을 들은 순간 한 발 물러서는 자리입니다.' },
    mid: { outer: '웃는 얼굴이 먼저 나오고, 싫은 말도 한 박자 늦게 부드럽게 나갑니다.',
      inner: '서운함을 목록으로 만들어 두고 말 없이 순서만 정리합니다.',
      moment: '괜찮다고 말할 때 상대가 그대로 믿는 자리입니다.' },
    light: { outer: '기분이 얼굴에 먼저 올라와서 사람들이 다 읽습니다.',
      inner: '서운함을 참으려다 목소리에서 먼저 새어 나옵니다.',
      moment: '괜찮다는 말이 이미 지친 상태인 자리입니다.' },
    thin: { outer: '속이 그대로 올라오고, 숨기려 해도 얼굴에 먼저 씁니다.',
      inner: '참아야 할 순간에도 반응이 먼저 나가고 후회가 따라옵니다.',
      moment: '감정이 먼저 나가서 사과부터 하게 되는 자리입니다.' }
  };

  /* ---------------------------------------------------------
     6. 공통 카드 · 표
     --------------------------------------------------------- */
  function unseongAt(c, pos) {
    var list = c.pro.unseong || [];
    for (var k = 0; k < list.length; k++) if (list[k].at === pos) return list[k];
    return null;
  }
  function relList(items, cls) {
    return '<ul class="rel-list ' + (cls || '') + '">' + items.map(function (x) {
      return '<li><b>' + x.kind + '</b><span>' + (x.b ? x.a + ' · ' + x.b : x.a) + '</span><i>' + x.at + '</i></li>';
    }).join('') + '</ul>';
  }
  var REL_SENT = {
    '천간합': '천간합으로 붙어 있는 사이입니다. 말이 통하는 자리에서 시작된 인연입니다',
    '육합': '육합으로 붙어 있는 사이입니다. 한 번 엮이면 잘 끊기지 않습니다',
    '삼합': '삼합이 성립한 사이입니다. 한 방향으로 힘이 모여 크게 움직입니다',
    '방합': '방합이 성립한 사이입니다. 같은 계절의 기운이라 편하고, 대신 자극이 적습니다',
    '천간충': '천간이 충으로 맞서는 사이입니다. 겉은 괜찮은데 속에서 방향이 다릅니다',
    '육충': '육충으로 부딪히는 사이입니다. 같은 자리를 두고 방향이 달라 부딪힙니다',
    '원진': '원진으로 엮인 사이입니다. 가까워질수록 서운함이 쌓입니다',
    '형': '형으로 얽힌 사이입니다. 미워서가 아니라 서로를 너무 똑같이 압니다',
    '해': '해로 걸린 사이입니다. 한쪽 마음이 먼저 상합니다',
    '파': '파로 흔들리는 사이입니다. 결정적이지는 않고 자주 어긋납니다',
    '자형': '같은 글자가 겹쳐 스스로를 누르는 자리입니다. 답답함이 안에서 돕니다'
  };
  function relSentence(x) {
    if (!x) return '';
    return (x.b ? x.a + '·' + x.b : x.a) + ' — ' + (REL_SENT[x.kind] || (josa(x.kind, '으로/로') + ' 엮인 사이입니다')) ;
  }
  function iljuCard(c) {
    var j = c.pro.ilju, sj = c.sj;
    var rel = E.relation(E.elOfBranch(sj.dayBranch), E.elOfStem(sj.dayStem));
    var relTxt = {
      same: '일지와 일간이 같은 기운. 밖으로 나가는 성향이 곧 속',
      igive: '일지가 일간을 낳아 주는 자리. 바닥이 받쳐 주는 사주',
      iget: '일간이 일지를 낳는 자리. 마음이 먼저 나가고 몸이 따라가는 성향',
      ipress: '일간이 일지를 누르는 자리. 내가 관계를 쥐고 흔드는 성향',
      press: '일지가 일간을 누르는 자리. 관계에서 내가 먼저 지치는 성향'
    }[rel];
    function row(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '.</dd></div>'; }
    return '<div class="ilju-card">' +
      '<div class="ij-top"><span class="ij-key">' + j.key + '</span>' +
      '<b>일주 · 60갑자</b><em>' + j.ko + ' · ' + relTxt + '</em></div>' +
      '<dl class="ij-rows">' +
      row('기질', j.core) + row('연애', j.love) +
      row('집착·이별', j.part) + row('남에게', j.look) +
      '</dl></div>';
  }
  function sipseongBars(c) {
    var g = c.pro.sipseong;
    var rows = [
      ['비겁', g.bi, 'var(--mok)'], ['식상', g.sik, 'var(--hwa)'], ['재성', g.jae, 'var(--to)'],
      ['관성', g.gwan, 'var(--geum)'], ['인성', g.inp, 'var(--su)']
    ];
    var max = 1;
    rows.forEach(function (r) { if (r[1] > max) max = r[1]; });
    return '<div class="ohaeng sip-bars">' + rows.map(function (r) {
      return '<div class="oh-row"><span class="oh-k">' + r[0] + '</span>' +
        '<span class="oh-bar"><i data-w="' + Math.round(r[1] / max * 100) + '" style="background:' + r[2] + '"></i></span>' +
        '<span class="oh-v">' + r[1] + '</span></div>';
    }).join('') + '</div>' +
      '<p class="fine-note">십성은 천간과 지지 본기로 셉니다. 비겁·식상·재성·관성·인성 순서입니다.</p>';
  }
  function innerBlock(c) {
    var m = c.pro.inner;
    function col(title, items, cls) {
      return '<div class="rel-col"><h4>' + title + ' <b>' + items.length + '</b></h4>' +
        (items.length ? relList(items.slice(0, 6), cls) : '<p class="rel-none">' + (cls === 'is-hap' ? '맺어진 자리 없음' : '부딪히는 자리 없음') + '</p>') + '</div>';
    }
    return '<div class="rel-cols">' +
      col('안에서 묶인 자리', m.hap, 'is-hap') +
      col('안에서 부딪히는 자리', m.chung.concat(m.other), 'is-clash') +
      '</div><p class="fine-note">원국 안의 기둥끼리 대조한 값입니다. 밖으로 나가기 전에 안에서 먼저 부딪힙니다.</p>';
  }
  function cmpBlock(c) {
    var m = c.cmp;
    function col(title, items, cls) {
      return '<div class="rel-col"><h4>' + title + ' <b>' + items.length + '</b></h4>' +
        (items.length ? relList(items.slice(0, 6), cls) : '<p class="rel-none">' + (cls === 'is-hap' ? '맺어진 자리 없음' : '부딪히는 자리 없음') + '</p>') + '</div>';
    }
    return '<div class="rel-cols">' +
      col('끌리는 자리', m.hap, 'is-hap') +
      col('부딪히는 자리', m.chung.concat(m.other), 'is-clash') +
      '</div><p class="fine-note">두 원국의 모든 기둥을 서로 대조한 값입니다. 끌림 ' + m.pull + '쌍 · 부딪힘 ' + m.clash + '쌍 · 궁합 ' + m.score + '/100</p>';
  }
  function seunBlock(c) {
    function row(s) {
      var h = s.hit, kinds = h.hap.concat(h.chung, h.other).map(function (x) { return x.kind; });
      var uniq = [];
      kinds.forEach(function (k) { if (uniq.indexOf(k) < 0) uniq.push(k); });
      return '<div class="seun-row"><span>' + s.year + '년</span><b>' + s.pillar.han + '</b>' +
        '<em>' + h.sipseong + '</em><i>' + (uniq.length ? uniq.slice(0, 3).join(' · ') : '걸리는 자리 없음') + '</i></div>';
    }
    var w = c.win;
    return '<h4 class="sub-h">지금 지나가는 두 해</h4>' +
      '<div class="seun-box">' + row(c.s26) + row(c.s27) + '</div>' +
      '<p>두 해를 원국에 대조하면, 어느 달에 합이 걸려 흐름이 열리고 어느 달에 기운이 막혀 흐름이 꺾이는지가 갈립니다. 그 달은 월운까지 내려가야 정확히 짚입니다.</p>' +
      '<p class="fine-note">2026·2027 세운과 열두 달의 월운을 원국 여덟 자에 직접 대조한 값입니다. 절기 경계일 출생은 입력 시각 ±1분에 따라 월주가 갈릴 수 있습니다.</p>';
  }
  function energyChart(c) {
    var w = 320, h = 132, padL = 8, padR = 8, padT = 14, padB = 20;
    var s = c.energy.series, min = 100, max = 0;
    s.forEach(function (p) { if (p.score < min) min = p.score; if (p.score > max) max = p.score; });
    var span = Math.max(28, max - min + 12);
    var x = function (age) { return padL + (age - 20) / 60 * (w - padL - padR); };
    var y = function (v) { return padT + (1 - (v - (min - 6)) / span) * (h - padT - padB); };
    var pts = s.map(function (p) { return [x(p.age), y(p.score)]; });
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var k = 1; k < pts.length; k++) {
      var mx = (pts[k - 1][0] + pts[k][0]) / 2;
      d += ' Q' + pts[k - 1][0].toFixed(1) + ' ' + pts[k - 1][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + ((pts[k - 1][1] + pts[k][1]) / 2).toFixed(1);
    }
    d += ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + pts[pts.length - 1][1].toFixed(1);
    var fill = d + ' L' + x(80).toFixed(1) + ' ' + (h - padB) + ' L' + x(20).toFixed(1) + ' ' + (h - padB) + ' Z';
    var grid = '';
    [20, 40, 60, 80].forEach(function (age) {
      grid += '<line x1="' + x(age).toFixed(1) + '" y1="' + padT + '" x2="' + x(age).toFixed(1) + '" y2="' + (h - padB) + '" stroke="rgba(216,178,106,.14)" stroke-width="1"/>';
      grid += '<text x="' + x(age).toFixed(1) + '" y="' + (h - 6) + '" fill="#6B6360" font-size="11" text-anchor="middle">' + age + '세</text>';
    });
    var chartAge = Math.min(80, Math.max(20, c.age));
    function idxOf(age) { return Math.min(pts.length - 1, Math.max(0, age - 20)); }
    var nowX = x(chartAge).toFixed(1);
    var peak = pts[idxOf(c.peakAge)];
    var low = pts[idxOf(c.lowAge)];
    return '<div class="energy">' +
      '<svg viewBox="0 0 ' + w + ' ' + h + '" class="energy-svg" role="img" aria-label="20세부터 80세까지 인생 에너지 흐름 곡선">' +
      '<defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#C8453A" stop-opacity=".34"/><stop offset="1" stop-color="#C8453A" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="el" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9803C"/><stop offset=".5" stop-color="#F3DCA4"/><stop offset="1" stop-color="#A9803C"/></linearGradient></defs>' +
      grid +
      '<path d="' + fill + '" fill="url(#eg)"/>' +
      '<path d="' + d + '" fill="none" stroke="url(#el)" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="' + nowX + '" y1="' + padT + '" x2="' + nowX + '" y2="' + (h - padB) + '" stroke="#C8453A" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<circle cx="' + nowX + '" cy="' + pts[idxOf(chartAge)][1].toFixed(1) + '" r="3.4" fill="#C8453A" stroke="#F3DCA4" stroke-width="1"/>' +
      '<circle cx="' + peak[0].toFixed(1) + '" cy="' + peak[1].toFixed(1) + '" r="2.4" fill="#F3DCA4"/>' +
      '<circle cx="' + low[0].toFixed(1) + '" cy="' + low[1].toFixed(1) + '" r="2.4" fill="#6B6360"/>' +
      '</svg>' +
      '<div class="energy-legend"><span><i class="dot-red"></i>지금 ' + c.age + '세</span><span><i class="dot-gold"></i>고점 ' + c.peakAge + '세</span><span><i class="dot-gray"></i>저점 ' + c.lowAge + '세</span></div>' +
      '</div>';
  }

  /* ---------------------------------------------------------
     7. 무료 01~04장 — 3~4문단 심층 서사
     --------------------------------------------------------- */
  var PR_ = global.HYPro;

  /* ---------------------------------------------------------
     v14 — 무료 01~04장: 교과서 본문을 걷어내고 장당 3~5줄 팩폭
     · 선생 목소리 한 마디(voice-line) → 팩폭 3줄 → 재미/숫자 한 칸 → 핵심 한 줄 → 근거 2개
     · 3줄 요약 상자와 긴 설명 문단은 없앴다
     --------------------------------------------------------- */
  /* 무료 장 공통 조각 — 팩폭 목록 · 핵심 한 줄 · 숫자 칩 */
  function pfList(lines, voice) {
    var list = (lines || []).filter(Boolean);
    if (!list.length && !voice) return '';
    return '<ul class="pf-list">' +
      (voice ? '<li class="is-voice">' + voice + '</li>' : '') +
      list.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>';
  }
  /* 선생이 직접 하는 한 줄 — 상자 없이 팩폭 목록의 첫 줄로 */
  function voiceText(c, no) {
    var m = FREE_V[c.menu];
    if (!m || !m[no]) return '';
    try { return '“' + m[no](c) + '”'; } catch (e) { return ''; }
  }
  function pfKey(line) {
    if (!line) return '';
    return '<p class="pf-key"><span>핵심</span>' + line + '</p>';
  }
  function pfStats(pairs) {
    var list = (pairs || []).filter(Boolean);
    if (!list.length) return '';
    return '<div class="pf-stats">' + list.map(function (p) {
      return '<div><span>' + p[0] + '</span><b>' + p[1] + '</b></div>';
    }).join('') + '</div>';
  }

  var PF = {};
  var PFKEY = {};

  /* 01장 — 타고난 성격 (안과 밖) */
  PF[1] = {
    wealth: function (c) { return [
      '남들 앞에선 돈에 무던한 척하는데, 집에선 영수증 접어서 서랍에 넣어 두네.',
      '돈 얘기가 나오면 말수가 확 줄지. 무관심해서가 아니라, 그 자리에서 계산이 시작된 걸세.',
      '크게 버는 재주보다 안 새게 막는 재주가 먼저 붙은 사주일세. 그래서 남들 벌 때도 조용했지.'
    ]; },
    love: function (c) { return [
      '좋아하면 말보다 눈빛이 먼저 나가요. 그런데 정작 “좋아해요”는 제일 늦어요.',
      '상대 말투가 조금만 달라져도 하루 종일 그 장면만 되감아요. 티는 안 낸다고 생각하지만… 다 들켜요.',
      '이 사주는 사람을 고르는 기준이 얼굴도 조건도 아니에요. 그 사람 앞에서 내가 어떤 사람이 되는지, 그거예요.'
    ]; },
    match: function (c) { return [
      '겉으론 "괜찮아" 하는데, 속으론 다 세고 있어. 그거 상대는 몰라.',
      '참은 거 세 개만 넘어가도 어느 날 한 번에 터져. 상대는 그때 처음 듣는 얘기야.',
      '네가 예민한 게 아니라, 말 안 하고 넘긴 게 쌓인 거야.'
    ]; },
    newyear: function (c) { return [
      '겉으론 쿨한데, 올해 계획은 머릿속에 벌써 다 있어요. 문제는 시작을 안 한다는 거예요.',
      '결정을 미루는 게 성격이 아니라, 확신이 없어서예요. 확신은 생각에서 안 와요.',
      '올해는 하나만 골라서 해 보세요. 나머지는 그다음에 저절로 정리돼요.'
    ]; },
    reunion: function (c) { return [
      '그 사람이 남긴 말보다, 남기지 않은 말이 더 오래 남습니다. 그래서 결론을 못 냅니다.',
      '연락을 안 하는 게 아니라, 연락할 명분을 기다리고 있습니다. 명분이 없으면 또 접습니다.',
      '이 사주는 끝난 일을 끝났다고 부르지 못하는 자리입니다.'
    ]; },
    destiny: function (c) { return [
      '사람을 만나도 "이 사람인가"를 계속 확인합니다. 확인이 안 되면 먼저 물러섭니다.',
      '기준이 높은 게 아니라, 한 번 정하면 오래 갈 사람만 들이려는 것입니다.',
      '이 사주는 사람이 없어서 늦는 게 아니라, 기준이 높아서 늦는 자리입니다.'
    ]; }
,
    relation: function (c) { return [
      '사람을 보면 조건보다 먼저 그 표정을 읽으시지요. 기분이 상해도 티를 잘 안 내시고요.',
      '웃으면서 넘긴 말을 집에 와서야 하나씩 꺼내 보시는 분이에요. 그래서 마음이 먼저 지치죠.',
      '이 사주는 사람을 많이 사귀는 쪽이 아니라, 한 사람을 오래 들이는 쪽이에요. 그런데 그 한 사람을 고르지 못하면 오래 닳는답니다.'
    ]; }
  };
  PFKEY[1] = {
    wealth: function (c) { return '이 사주는 버는 재주를 배우면 되지만, 쓰는 재주는 안 고쳐도 되네.'; },
    relation: function (c) { return '마음이 지치는 건 사람이 많아서가 아니라, 나를 거울처럼 비춰 주는 사람이 없어서예요.'; },
    love: function (c) { return '당신이 아픈 건 사랑이 커서가 아니라, 그 마음을 너무 아껴서예요.'; },
    match: function (c) { return '이 관계는 덜 참고 더 말하면 살아. 순서만 바꿔.'; },
    newyear: function (c) { return '올해는 크게 바꾸는 해가 아니라, 하나만 고르는 해예요.'; },
    reunion: function (c) { return '미련이 남아서가 아니라, 정리가 안 되어서 붙잡고 계신 겁니다.'; },
    destiny: function (c) { return '인연이 없는 게 아니라, 들어올 자리를 아직 안 열어 둔 것입니다.'; }
  };

  /* 02장 — 빈자리와 반복 */
  PF[2] = {
    wealth: function (c) { return [
      '빈 자리가 하나 있는데, 그 자리에 먼저 돈을 내놓네. 취향이 아니라 습관일세.',
      '같은 사람에게 같은 방식으로 새어 나가지. 그 사람이 나쁜 게 아니라, 선을 안 그은 걸세.',
      '그래서 05장에서 사람 몫부터 정하게. 그게 첫 구멍을 막는 일일세.'
    ]; },
    love: function (c) { return [
      '그 기운을 가진 사람에게 설명 없이 끌려요. 첫눈에 반했다는 그 느낌, 맞아요.',
      '그 사람이 그 자리를 못 채우면, 같은 자리에서 자꾸 확인하고 싶어져요. 안 그래도 되는 거 알면서요.',
      '상대를 바꾸려 하지 말고, 뭐가 비었는지부터 봐요. 그 자리 이름을 알면 덜 아파요.'
    ]; },
    match: function (c) { return [
      '그 자리에서 자꾸 확인하고 싶어지는 건 애정이 아니라 확인 욕구야.',
      '같은 자리에서 또 넘어지는 건 성격 때문이 아니야. 그 빈자리 때문이야.',
      '그 자리 이름을 알면, 다음엔 덜 다쳐.'
    ]; },
    newyear: function (c) { return [
      '올해는 그 자리에서 먼저 지쳐요. 운이 나빠서가 아니에요.',
      '그 기운을 가진 사람에게 자꾸 기대게 되고, 그 사람이 흔들리면 내 하루도 같이 흔들려요.',
      '빈자리를 남에게 다 맡기지 말고, 하나는 내가 채워야 해요.'
    ]; },
    reunion: function (c) { return [
      '그 자리를 대신 채워 주는 사람에게 설명 없이 끌립니다. 그게 사랑처럼 느껴집니다.',
      '그 사람이 그 자리를 못 채우면, 헤어진 뒤에도 같은 자리에서 확인하고 싶어집니다.',
      '상대를 바꾸려 하지 마시고, 무엇이 비었는지부터 보십시오.'
    ]; },
    destiny: function (c) { return [
      '조건이 아니라 빈자리가 고르는 겁니다. 그 자리가 없으면 좋은 사람도 눈에 안 들어옵니다.',
      '그 자리가 채워지지 않으면 좋은 사람이 와도 오래 가지 못합니다.',
      '상대를 탓하기 전에, 무엇이 비었는지 먼저 보십시오.'
    ]; }
,
    relation: function (c) { return [
      '당신에게 비어 있는 기운을 가진 사람에게 설명 없이 끌리시지요. 그 사람이 주는 말 한마디가 유난히 커 보여요.',
      '그 사람이 그 자리를 못 채워 주면, 같은 자리에서 자꾸 확인하고 싶어져요. 그게 반복되는 이유예요.',
      '사람을 바꾸려 하지 마시고, 무엇이 비었는지부터 비춰 보세요. 그 자리를 내가 알고 채우면 덜 다치게 돼요.'
    ]; }
  };
  PFKEY[2] = {
    wealth: function (c) { return '돈은 버는 순서가 아니라, 막는 순서대로 모이네.'; },
    relation: function (c) { return '사람에게 끌리는 건 취향이 아니라, 내가 비워 둔 자리예요.'; },
    love: function (c) { return '끌림은 취향이 아니라, 비어 있는 자리예요.'; },
    match: function (c) { return '부딪히는 데는 늘 같은 순서가 있어. 그 순서만 바꿔.'; },
    newyear: function (c) { return '올해 흔들리는 자리는 정해져 있어요. 사람이 아니라 자리예요.'; },
    reunion: function (c) { return '끌림은 취향이 아니라 빈자리입니다.'; },
    destiny: function (c) { return '끌림은 취향이 아니라 빈자리입니다.'; }
  };

  /* 03장 — 사람이 들어오는 자리 (두 사람 / 내 쪽) */
  PF[3] = {
    wealth: function (c) {
      var sp = c.pro.sipseong;
      return [
        '비겁 ' + sp.bi + '개, 재성 ' + sp.jae + '개일세. 사람에게 쓰는 힘과 돈을 부르는 힘이 이렇게 갈리네.',
        sp.bi >= 2 ? '밥값, 회비, 경조사에서 먼저 내는 쪽이면 통장에도 그 순서가 그대로 찍히네.'
          : '사람에게 크게 쓰는 쪽은 아닌데, 한 번 쓰면 크게 쓰고 오래 후회하네.',
        '빌려주는 돈은 잊지 말고, 같이 쓰는 돈은 처음에 정해 두게. 그 둘만 막으면 크게 안 새네.'
      ];
    },
    newyear: function (c) {
      var sp = c.pro.sipseong;
      return [
        '올해 사람은 정해지는 게 아니라 들어와요. 그래서 자리에 나가 있어야 만나요.',
        '관성 ' + sp.gwan + '개, 재성 ' + sp.jae + '개예요. ' +
          (sp.gwan >= 2 ? '일로 만나는 사람이 많고, 그 안에서 정해져요.'
            : sp.jae >= 2 ? '돈이 오가는 자리에서 사람을 만나요. 소개나 일이 인연이 돼요.'
              : '둘 다 많지 않으니, 자주 보는 자리에서 사람이 나와요.'),
        '문이 열리는 달에 집에 있으면, 그 사람은 옆 사람에게 가요.'
      ];
    },
    partner: function (c) {
      var cmp = c.cmp || { score: 0, pull: 0, clash: 0 };
      return [
        '두 사람 사이는 <b>' + c.relLabel[0] + '</b>예요. 궁합은 ' + cmp.score + '점이고요.',
        '끌리는 자리 ' + cmp.pull + '쌍, 부딪히는 자리 ' + cmp.clash + '쌍이에요. 숫자보다 어디서 부딪히는지가 답이에요.',
        '점수보다 순서예요. 누가 먼저 말하고 누가 먼저 참는지… 그 순서가 관계를 바꿔요.'
      ];
    },
    partnerMatch: function (c) {
      var cmp = c.cmp || { score: 0, pull: 0, clash: 0 };
      return [
        '둘 사이 <b>' + c.relLabel[0] + '</b>이야. 궁합은 ' + cmp.score + '점. 점수는 참고고.',
        '끌리는 자리 ' + cmp.pull + '쌍, 부딪히는 자리 ' + cmp.clash + '쌍이야. 부딪히는 데가 생활에서 나와.',
        '말 안 해서 오해하는 쪽이면, 한 번은 네가 먼저 꺼내야 해.'
      ];
    },
    partnerFormal: function (c) {
      var cmp = c.cmp || { score: 0, pull: 0, clash: 0 };
      return [
        '두 사람 사이는 <b>' + c.relLabel[0] + '</b>입니다. 계산된 궁합은 ' + cmp.score + '점입니다.',
        '끌리는 자리 ' + cmp.pull + '쌍, 부딪히는 자리 ' + cmp.clash + '쌍입니다. 부딪히는 자리가 생활에서 드러납니다.',
        '점수보다 순서입니다. 누가 먼저 말하고 누가 먼저 참는지, 그 순서가 관계를 바꿉니다.'
      ];
    },
    noPartner: function (c) {
      var hasDohwa = c.pro.sinsal.sal.some(function (s) { return s.name === '도화살' || s.name === '홍염살'; });
      return [
        '그 사람 사주 없이 당신 쪽만 볼게요. 대신 사람이 들어오는 방식은 짚을 수 있어요.',
        hasDohwa
          ? '당신, 사람이 먼저 다가오는 자리예요. 다만 먼저 오는 사람이 오래 가는 사람은 아니에요.'
          : '알아보는 데 시간이 걸리는 자리예요. 그래서 두 번째 만남에서 관계가 정해져요.',
        '사랑에서 반복하는 모양은 ' + c.ig.shadow + '이에요. 사람이 바뀌어도 그 순서는 안 바뀌어요.'
      ];
    },
    noPartnerFormal: function (c) {
      var hasDohwa = c.pro.sinsal.sal.some(function (s) { return s.name === '도화살' || s.name === '홍염살'; });
      return [
        '그 사람 사주 없이 내 쪽만 보겠습니다. 대신 사람이 들어오는 방식은 짚을 수 있습니다.',
        hasDohwa
          ? '사람이 먼저 다가오는 자리가 있습니다. 다만 먼저 오는 사람이 오래 가는 사람은 아닙니다.'
          : '알아보는 데 시간이 걸리는 자리입니다. 그래서 두 번째 만남에서 관계가 정해집니다.',
        '사람에게 반복해서 다치는 모양은 ' + c.ig.shadow + '입니다. 사람이 바뀌어도 순서는 바뀌지 않습니다.'
      ];
    }
,
    relation: function (c) {
      var sp = c.pro.sipseong;
      return [
        '비겁 ' + sp.bi + '개, 관성 ' + sp.gwan + '개예요. 사람에게 기대는 힘과 말을 다스리는 힘이 이렇게 갈려 있어요.',
        sp.bi >= 2 ? '사람에게 먼저 기대고 먼저 챙기시는 쪽이에요. 그만큼 마음도 먼저 보여 주시고요. 그게 인덕이지만, 아무에게나 다 주시면 지쳐요.'
          : '사람이 많지 않아도 깊게 사귀는 쪽이에요. 한두 사람이 오래 남는 편이에요.',
        '말은 ' + (sp.sik >= 2 ? '표현이 앞서는 편이라, 생각보다 먼저 나가서 오해를 사기 쉬워요'
          : sp.gwan >= 1 ? '예의를 먼저 보는 편이라, 속으로 삼키고 나중에 지치기 쉬워요'
            : '조용하고 신중한 편이라, 정작 해야 할 말을 놓치기 쉬워요') + '. 그 한 곳만 다스리면 구설이 절반으로 줄어요.'
      ];
    }
  };
  PFKEY[3] = {
    wealth: function (c) { return '사람에게 쓰는 돈이 아깝다는 게 아니네. 정해 두지 않아서 새는 걸세.'; },
    relation: function (c) { return '사람에게 잘 보이는 것보다, 다정함에 문 하나를 두는 게 인덕이에요.'; },
    newyear: function (c) { return '올해 사람은 우연이 아니라, 자주 보는 자리에서 나와요.'; },
    partner: function (c) { return '그 사람이 마음을 바꾸는 건 감동이 아니라, 확인이 될 때예요. 그 확인을 요구 말고, 눈빛으로 주세요.'; },
    partnerMatch: function (c) { return '둘이 부딪히는 건 성격 차이가 아니라, 순서 차이야.'; },
    partnerFormal: function (c) { return '그 사람이 돌아오는 건 그리움 때문이 아니라, 명분이 생겼을 때입니다.'; },
    noPartner: function (c) { return '인연은 기다려서 오는 게 아니라, 문이 열린 달에 자리에 나가야 와요. 당신이 나서면 돼요.'; },
    noPartnerFormal: function (c) { return '인연은 사람보다 때가 먼저 옵니다. 그때 자리에 나가 계셔야 합니다.'; }
  };

  /* 04장 — 지금과 앞으로 */
  PF[4] = {
    wealth: function (c) { return [
      '이 판은 벌리는 판이 아니라 지키는 판일세. 크게 늘지 않는다고 조급해할 것 없네.',
      '고점은 지나갔거나 아직 오지 않았네. 어느 쪽이든 지금은 다음 판을 준비하는 자리일세.',
      '지금 줄 하나를 만들어 두게. 다음 판이 열릴 때 그 줄이 먼저 당겨지네.'
    ]; },
    love: function (c) { return [
      '이 판에서는 사람을 고르는 눈이 아직 자라는 중이에요. 급하게 정해도 다시 흔들려요.',
      '가장 센 때와 가장 빈할 때 사이에서, 지금은 버티는 법을 배우는 자리예요. 참는 게 아니라, 다루는 법이요.',
      '다음 판이 열리면 보는 눈이 바뀌어요. 그때는 같은 사람이 다르게 보일 거예요.'
    ]; },
    match: function (c) { return [
      '이 판에서는 네 쪽이 먼저 지치는 자리가 와. 참는 순서를 바꾸면 덜 지쳐.',
      '지금은 판이 크게 안 움직여. 그래서 둘 사이도 크게 안 바뀌어. 그게 오히려 기회야.',
      '다음 판이 열리면 둘 다 조금씩 달라져. 그때 다시 봐도 늦지 않아.'
    ]; },
    newyear: function (c) { return [
      '올해는 그 판의 중턱이에요. 시작도 끝도 아니라 제일 지루한 자리예요.',
      '가장 센 때와 가장 빈할 때는 지나갔거나 아직 안 왔어요. 지금 잘못한 것 같아도 그렇지 않아요.',
      '2027년에 자리가 한 번 바뀌어요. 그때를 위해 지금 하나만 준비해 두세요.'
    ]; },
    reunion: function (c) { return [
      '마음이 먼저 움직이는 판입니다. 그래서 지금 내린 결심은 오래가지 않습니다.',
      '문이 열리는 때는 이 판 안에 있습니다. 다만 그때 무엇을 하고 있는지가 물음입니다.',
      '다음 판이 열리면 사람을 보는 눈이 바뀝니다. 그때는 같은 사람도 다르게 보입니다.'
    ]; },
    destiny: function (c) { return [
      '사람이 들어오는 문이 이 판에 있습니다. 다만 문이 좁아서 아무나 지나가지는 못합니다.',
      '지금은 기준을 세우는 판입니다. 기준이 없으면 좋은 사람도 그냥 지나갑니다.',
      '다음 판이 열리면 문이 넓어집니다. 그때 자리에 나가 계셔야 합니다.'
    ]; }
,
    relation: function (c) { return [
      '지금 판은 사람을 가려내는 판이에요. 이 판에 곁에 둔 사람이 다음 판에도 남아요.',
      '지금은 누가 득이 되는 사람인지 정리하기에 가장 좋은 때예요. 마음이 먼저 지치는 사람은 조금씩 멀리 두세요.',
      '다음 판이 열리면 곁에 남는 사람이 바뀌어요. 지금 정리해 둔 사람이 그때 귀인이 되어 있을 거예요.'
    ]; }
  };
  PFKEY[4] = {
    wealth: function (c) { return '지금 필요한 건 결심이 아니라, 새는 구멍 하나를 막는 일일세.'; },
    love: function (c) { return '지금은 사람을 바꾸는 때가 아니라, 내 빈자리를 아는 때예요. 그 자리를 알면, 덜 흔들려요.'; },
    match: function (c) { return '지금은 바꾸는 때가 아니라, 하나를 고르는 때야.'; },
    newyear: function (c) { return '올해는 버티는 해가 아니라, 문 열린 달에 나가 있는 해예요.'; },
    reunion: function (c) { return '지금 필요한 것은 결심이 아니라, 한 달을 고르는 일입니다.'; },
    destiny: function (c) { return '인연은 사람보다 때가 먼저 옵니다. 그때 자리에 나가 계셔야 합니다.'; },
    relation: function (c) { return '지금 필요한 건 사람을 더 사귀는 게 아니라, 내 마음을 지켜 줄 사람을 남기는 일이에요.'; }
  };

  function pfGen(tbl, key, c) {
    var f = tbl[key] || tbl.wealth || tbl.partner;
    return f ? f(c) : [];
  }

  function chFree1(c) {
    return ch(1, FREE_CHAPTERS[0][0], FREE_CHAPTERS[0][1],
      pfList(pfGen(PF[1], c.menu, c), voiceText(c, 1)) +
      pfKey((PFKEY[1][c.menu] || PFKEY[1].wealth)(c)) +
      evBadge(['일주 ' + c.sjWord, '겉과 속 차이 ' + c.mask + '점']));
  }

  function chFree2(c) {
    return ch(2, FREE_CHAPTERS[1][0], FREE_CHAPTERS[1][1],
      pfList(pfGen(PF[2], c.menu, c), voiceText(c, 2)) +
      funMeter(c) +
      pfKey((PFKEY[2][c.menu] || PFKEY[2].wealth)(c)) +
      evBadge(['용신 ' + c.pro.yongsin.yongKo, '비어 있는 기운 ' + EL_PLAIN[c.lack]]));
  }

  function chFree3(c) {
    var formal = c.menu === 'reunion' || c.menu === 'destiny';
    var branch = c.menu === 'wealth' ? 'wealth'
      : c.menu === 'newyear' ? 'newyear'
        : c.menu === 'relation' ? 'relation'
          : c.hasPartner ? (c.menu === 'match' ? 'partnerMatch' : formal ? 'partnerFormal' : 'partner')
            : (formal ? 'noPartnerFormal' : 'noPartner');
    var stats;
    if (branch === 'wealth') {
      var spw = c.pro.sipseong;
      stats = [['비겁 · 사람', spw.bi + '개'], ['재성 · 돈', spw.jae + '개'], ['관성', spw.gwan + '개']];
    } else if (branch === 'newyear') {
      var spn = c.pro.sipseong;
      stats = [['관성', spn.gwan + '개'], ['재성', spn.jae + '개'], ['2027', c.s27.pillar.han]];
    } else if (branch === 'relation') {
      var spr = c.pro.sipseong;
      stats = [['비겁 · 사람', spr.bi + '개'], ['관성 · 말', spr.gwan + '개'], ['귀인', (c.sal ? c.sal.guinCount : 0) + '종']];
    } else if (branch === 'partner' || branch === 'partnerMatch' || branch === 'partnerFormal') {
      var cmp = c.cmp || { score: 0, pull: 0, clash: 0 };
      stats = [['궁합', cmp.score + '점'], ['끌리는 자리', cmp.pull + '쌍'], ['부딪히는 자리', cmp.clash + '쌍']];
    } else {
      var spf = c.pro.sipseong;
      stats = [['관성', spf.gwan + '개'], ['재성', spf.jae + '개'], ['일지', E.BRANCH[c.sj.dayBranch]]];
    }
    return ch(3, FREE_CHAPTERS[2][0],
      (c.menu === 'love' && !c.hasPartner) ? '사람이 들어오는 방식과 내 쪽 결'
        : c.menu === 'relation' ? '나와 사람 사이에서 무엇이 들어오고 무엇이 부딪히는가' : FREE_CHAPTERS[2][1],
      pfList(pfGen(PF[3], branch, c), voiceText(c, 3)) +
      pfStats(stats) +
      pfKey((PFKEY[3][branch] || PFKEY[3].noPartner)(c)) +
      evBadge(branch.indexOf('partner') === 0
        ? ['내 일주 ' + c.sjWord, c.pLabel + ' 일주 ' + c.pWord]
        : ['일주 ' + c.sjWord, '일간 ' + c.ig.ko]));
  }

  function chFree4(c) {
    return ch(4, FREE_CHAPTERS[3][0], FREE_CHAPTERS[3][1],
      pfList(pfGen(PF[4], c.menu, c), voiceText(c, 4)) +
      pfStats([['지금', c.age + '세'], ['다음 판', c.dwNextAge + '세'], ['고점', c.peakAge + '세'], ['저점', c.lowAge + '세']]) +
      pfKey((PFKEY[4][c.menu] || PFKEY[4].wealth)(c)) +
      evBadge(['대운 ' + c.dwNow, '2027 ' + c.s27.pillar.han]) +
      cliffLine(c));
  }

  function freeCards(c) {
    return [chFree1(c), chFree2(c), chFree3(c), chFree4(c)];
  }

  /* ---------------------------------------------------------
     8. 본편 05~12장 — 재회 (연지 선생)
     --------------------------------------------------------- */
  function partnerPro(c) {
    if (!c.partner) return null;
    try { return PR_.analyze(c.partner); } catch (e) { return null; }
  }
  function evidence(c) {
    var p = c.pro, ys = p.yongsin;
    var cells = [
      ['일주', p.ilju.key], ['격국', p.gyeok.label],
      ['신강·신약', p.singang.level + ' ' + p.singang.score], ['용신', ys.yongKo + '(' + E.EL_HAN[ys.el] + ')']
    ];
    if (c.hasPartner) {
      cells.push(['끌림', c.cmp.pull + '쌍']);
      cells.push(['부딪힘', c.cmp.clash + '쌍']);
      cells.push(['궁합', c.cmp.score + '/100']);
    }
    if (p.unseong && p.unseong.length) cells.push(['일지 운성', p.unseong.filter(function (u) { return u.at === '일지'; })[0].name]);
    cells.push(['2026', c.s26.pillar.han]);
    cells.push(['2027', c.s27.pillar.han]);
    return '<div class="evi-box">' + cells.map(function (x) {
      return '<span><i>' + x[0] + '</i><b>' + x[1] + '</b></span>';
    }).join('') + '</div>' +
      P(c.cmp
        ? (function () {
            var t = c.cmp.chung[0] || c.cmp.other[0] || c.cmp.hap[0];
            return t ? '가장 센 부딪힘은 <b>' + t.kind + ' ' + (t.b ? t.a + '·' + t.b : t.a) + '</b>(' + t.at + ')입니다. 05장의 순서는 그 자리를 피하려고 짠 것입니다.' : '두 원국에 크게 부딪히는 자리가 없습니다. 그래서 05장은 순서가 아니라 태도로 짰습니다.';
          })()
        : (function () {
            var t = c.pro.inner.chung[0] || c.pro.inner.other[0] || c.pro.inner.hap[0];
            return t ? '원국 안에서 가장 센 자리는 <b>' + t.kind + ' ' + (t.b ? t.a + '·' + t.b : t.a) + '</b>(' + t.at + ')입니다. 05장은 그 자리를 기준으로 짰습니다.' : '원국 안에 크게 걸리는 자리가 없습니다. 05장은 결핍을 기준으로 짰습니다.';
          })(),
        '문이 열리는 달은 <b>' + ym(c.win.g1) + ' ' + c.win.g1p.han + '월</b>입니다. 일지에 ' + (c.win.g1p.hit.hap.length ? '합' : '기운') + '이 걸리는 때이고, 그 달의 십성은 ' + c.win.g1p.sipseong + '입니다.');
  }

  function sortGates(c) {
    var arr = [
      { d: c.g1, p: c.win.g1p, rank: 1 },
      { d: c.g2, p: c.win.g2p, rank: 2 },
      { d: c.g3, p: c.win.g3p, rank: 3 }
    ];
    arr.sort(function (a, b) { return a.d - b.d; });
    return arr;
  }

  function chaptersReunion(c) {
    var out = [], pn = c.pLabel, ig = c.ig, sd = c.seed;
    var d1 = c.g1, d2 = c.g2, d3 = c.g3;
    var pp = partnerPro(c);

    out.push(ch(5, CHAPTERS.reunion[4][0], CHAPTERS.reunion[4][1],
      doList([
        '첫 문장은 안부가 아니라 명분입니다. 물어볼 것이 있어서 연락드린다고 여십시오.',
        '감정은 세 번째 대화부터입니다. 첫 대화의 보고 싶었다는 말은 문을 닫습니다.',
        '만남은 본인이 정하지 말고 날짜 두 개만 던지십시오. 상대가 고르게 해야 나옵니다.'
      ]) +
      P(
        '순서를 지키라는 이유는 확률이 아닙니다. 본인이 덜 다치기 위해서입니다. 이 사주는 확인을 받고 나서야 마음이 놓이는 결이라, 답이 없는 시간을 견디지 못하고 먼저 움직입니다. 그 먼저 움직이는 한 번이 관계를 되돌립니다.',
        '1단계는 명분입니다. 상대가 답할 수밖에 없는 것을 하나 골라야 합니다. 물건이든, 정산이든, 물어볼 일이든 상관없습니다. 핵심은 감정이 섞이지 않은 문장입니다. “지난번에 맡긴 것, 아직 있으면 이번 주에 가지러 가겠습니다” 같은 문장이 좋습니다.',
        '2단계는 안부입니다. 첫 답이 오고 사흘이 지난 뒤에 한 번만 보내십시오. 그때도 질문 하나로 끝내야 합니다. 3단계는 만남입니다. 이때는 날짜 두 개만 던지십시오. 정하는 것은 상대에게 맡기고, 본인은 자리만 만들면 됩니다.',
        '이 세 단계를 ' + ym(d1) + ' 중순에 시작하십시오. 그 전에 보내는 연락은 대개 확인 욕구로 읽힙니다. 상대는 문장의 내용이 아니라 보낸 시각을 먼저 봅니다.'
      ) +
      P(ig.shadow + '. 이 결이 나오면 상대는 다시 물러섭니다. 3단계까지 가는 동안 이 한 가지만 참으십시오.') +
      '<p class="fine-note">' + (c.hasPartner ? '두 사람 원국을 대조해 짠 순서입니다. ' + pn + '의 일간은 ' + c.pIg.han + ' ' + josa(c.pIg.img, '으로/로') + ', 밀어붙이는 쪽보다 스스로 고르는 쪽에 반응합니다.' : '그 사람 생년월일 없이 본인 쪽 기준으로만 짠 순서입니다. 상대의 반응은 06장에서 따로 짚습니다.') + '</p>'));

    if (c.hasPartner) {
      var pSal = pp && pp.sinsal ? pp.sinsal.sal : [];
      var pDayU = pp && pp.unseong ? pp.unseong.filter(function (u) { return u.at === '일지'; })[0] : null;
      out.push(ch(6, CHAPTERS.reunion[5][0], CHAPTERS.reunion[5][1],
        P(
          eun(pn) + ' <b>' + c.pIg.ko + ' 일간</b>입니다. ' + c.pIg.core + '입니다. ' + c.pIg.part + '입니다.',
          (pDayU ? '그 사람의 일지는 <b>' + E.BRANCH[c.partner.dayBranch] + '</b>입니다. 일간 기준으로는 <b>' + pDayU.name + '(' + (UNSEONG_HAN[pDayU.name] || '') + ')</b> 자리입니다. ' + josa(UNSEONG_SAY[pDayU.name], '이라/라') + ', 겉으로 드러나는 태도와 속에서 정리하는 속도가 다릅니다. ' : '') +
            (pSal.length ? '원국에는 ' + pSal.slice(0, 2).map(function (s) { return '<b>' + s.name + '</b>'; }).join('과 ') + '이 있습니다. ' + (SAL_SAY[pSal[0].name] || '') + '. 그 자리가 지금 그 사람을 붙잡고 있습니다.' : '원국에 관계를 흔드는 살이 크지 않습니다. 마음이 식어서 끝난 것이 아니라, 말의 순서가 어긋나서 끝난 사이입니다.')
        ) +
        compatGrid([
          ['지금 마음', c.cmp ? (c.cmp.pull >= c.cmp.clash ? '미련 쪽이 큼' : '미안함 쪽이 큼') : '미련과 미안함이 반반'],
          ['연락', '먼저 하지 않음. 대신 보고 있음'],
          ['남긴 것', '흔적은 남김'],
          ['못 한 것', '마지막 한마디']
        ]) +
        P(
          '이 사람이 말을 못 하는 이유는 마음이 없어서가 아닙니다. ' + i(c.pIg.need) + ' 확인되지 않았기 때문입니다. 이 사주는 확인 없이 먼저 나가면 나중에 그 말을 거둡니다.',
          '그래서 안부부터 물으면 안 됩니다. 안부는 이 사람에게 확인 요구로 들립니다. 대신 답할 수 있는 것부터 꺼내십시오. 답을 하면 그 사람 안에서 순서가 다시 잡힙니다.',
          '본인 쪽도 짚어야 합니다. ' + i(ig.need) + ' 채워지지 않으면 이 사람을 다시 만나도 같은 자리에서 멈춥니다. 원하는 것이 그 사람인지, 그때의 본인인지 먼저 갈라야 합니다.'
        ) +
        P(
          '그 사람이 연락을 하지 않는 이유는 세 가지로 좁혀집니다. 첫째, 본인의 반응이 무서운 경우입니다. 둘째, 아직 자기 생활을 정리하지 못한 경우입니다. 셋째, 마음은 있는데 먼저 말하는 순서를 기다리는 경우입니다.',
          '이 원국은 세 번째에 가깝습니다. ' + eul(c.pIg.talk) + ' 가진 사람이라, 먼저 말하는 것을 지는 일로 여깁니다. 그래서 상대가 먼저 문을 열어 주면 생각보다 쉽게 들어옵니다.',
          '그러니 05장의 순서가 중요합니다. 명분으로 문을 열어 주고, 감정은 뒤로 미루고, 만남은 상대가 고르게 하는 것. 이 세 가지가 이 사람의 결에 맞는 유일한 방식입니다.'
        ) +
        '<p class="fine-note">두 원국의 일간과 일지를 함께 본 값입니다. 상대 속마음은 원국으로 읽은 것이지 확인된 사실은 아닙니다.</p>'));
    } else {
      out.push(ch(6, CHAPTERS.reunion[5][0], CHAPTERS.reunion[5][1],
        P(
          '상대의 원국이 없으니 그 사람 속은 단정하지 않겠습니다. 대신 본인이 지금 무엇을 기다리는지는 원국에 그대로 적혀 있습니다. ' + ig.part + '.',
          '기다리는 것은 연락이 아닙니다. 그 사람이 본인을 어떻게 생각하는지에 대한 답입니다. 그 답은 오지 않습니다. 시간이 지나 본인이 정리할 때만 사라집니다.',
          '그러니 지금 붙잡고 있는 것은 그 사람이 아니라 그 질문입니다. 질문을 붙잡고 있으면 다음 사람이 와도 같은 질문을 하게 됩니다.'
        ) +
        doList([
          '연락이 없는 이유를 세 가지쯤 만들어 두고 가장 아픈 것을 골라 믿습니다',
          '확인을 받으면 다음 날 또 확인하고 싶어집니다',
          '정리하지 않은 자리에 새 사람을 앉히지 못합니다'
        ]) +
        P(
          '이 세 가지가 반복되면 재회는 감정의 문제가 아니라 생활의 문제가 됩니다. 잠을 못 자고, 일이 손에 잡히지 않고, 사람을 만나도 그 사람과 비교하게 됩니다.',
          '원국으로 보면 ' + eun(ig.talk) + ' 말투가 이 반복을 만듭니다. 말하지 않고 쌓아 두었다가 한 번에 꺼내는 방식입니다. 상대는 그 한 번만 기억하고, 본인은 그 전에 쌓인 것을 전부 기억합니다.',
          '상대의 원국이 없다고 해서 답이 없는 것은 아닙니다. 본인 쪽에서 정리할 수 있는 것이 두 가지 있습니다. 연락을 기다리는 시간을 줄이는 것, 그리고 그 사람이 남긴 물건과 습관을 정리하는 것입니다. 이 둘이 되면 07장의 달이 왔을 때 판단이 달라집니다.'
        ) +
        '<p class="fine-note">그 사람 생년월일을 넣으면 이 장이 두 원국 기준으로 다시 계산됩니다.</p>'));
    }

    var gates = sortGates(c);
    var holdEnd = new Date(gates[0].d.getFullYear(), gates[0].d.getMonth(), 1);
    if (c.bad < holdEnd) holdEnd = c.bad;
    out.push(ch(7, CHAPTERS.reunion[6][0], CHAPTERS.reunion[6][1],
      tl([{ when: '지금 ~ ' + md(holdEnd), what: '아무것도 하지 않는 구간입니다. 여기서 보내는 연락은 전부 확인 욕구로 읽힙니다' }].concat(
        gates.map(function (g) {
          return {
            when: ym(g.d) + ' · ' + g.p.han,
            what: g.rank === 1
              ? '가장 크게 열리는 문입니다. 첫 연락은 두 문장과 질문 하나로. 답이 오면 거기서 끝내십시오'
              : g.rank === 2
                ? '두 번째로 센 문입니다. 여기서는 만남을 꺼내도 됩니다. 낮, 상대가 편한 곳'
                : '방향이 갈리는 문입니다. 여기까지 진전이 없으면 이 인연은 접는 쪽입니다',
            key: g.rank <= 2
          };
        })
      )) +
      P(
        '문이 열리는 달을 간지로 짚은 이유가 있습니다. ' + ym(d1) + '은 <b>' + c.win.g1p.han + '월</b>이고, 이 달의 기운이 일지에 ' +
          (c.win.g1p.hit.hap.length ? '합으로 걸립니다' : '기운을 보탭니다') + '. 합이 걸리는 달에는 같은 문장도 다르게 읽힙니다. 반대로 문이 닫힌 달에는 다정한 문장도 재촉으로 읽힙니다.',
        md(c.bad) + ' 무렵은 감정이 앞서는 날입니다. 그날 밤에 쓴 긴 문장은 열에 아홉이 후회로 남습니다. 그 밤에 결정하지 마십시오.',
        '가장 센 문은 ' + ym(d1) + ', 그다음은 ' + ym(d2) + ', 방향이 갈리는 문은 ' + ym(d3) + '입니다. 순서대로 오지 않을 수 있으니, 먼저 오는 문에서 시작하십시오. 다만 세 번째 문까지 아무 반응이 없으면 기다리지 마십시오. 세 번째 문은 기다리는 사람에게 열리지 않습니다.',
        '문이 닫힌 달의 특징도 알아 두십시오. 답이 늦고, 짧고, 이모티콘이 사라집니다. 그 달에는 어떤 문장을 써도 오해가 생깁니다. 그때는 문장을 고치는 것이 아니라 보내지 않는 것이 맞습니다.'
      ) +
      '<p class="fine-note">2026·2027 세운과 열두 달 월운을 원국에 대조해 뽑은 창입니다. 절기 경계일 출생은 입력 시각 ±1분에 따라 월주가 갈릴 수 있습니다.</p>'));

    out.push(ch(8, CHAPTERS.reunion[7][0], CHAPTERS.reunion[7][1],
      P(
        '두 번째 이별은 대개 같은 이유로 옵니다. 감정이 식어서가 아니라, 처음에 못 한 말을 여전히 못 하기 때문입니다. 이 사주는 그 말을 미루는 방식이 정해져 있습니다. ' + ig.shadow + '입니다.',
        '그래서 다시 만나면 석 달째에 같은 문제가 보입니다. 그때 말할 수 있으면 이번엔 다릅니다. 말하지 못하면 여섯 달째에 생활의 문제로 바뀝니다. 돈, 시간, 가족입니다.',
        '이 세 가지를 석 달 안에 한 번도 말하지 않으면 편해지다가 조용히 끝납니다. 조용한 이별이 이 사주에 가장 나쁩니다. 이유를 알 수 없어서 오래 남기 때문입니다.'
      ) +
      doList([
        '다툰 뒤에 사과가 아니라 설명부터 하는 습관을 버리십시오',
        '상대가 말을 줄이면 확인을 요구하지 말고 하루를 비워 두십시오',
        '본인이 참은 것을 나중에 한꺼번에 꺼내지 마십시오. 그 방식이 이 사주의 이별을 만듭니다'
      ]) +
      P('이 세 가지 중 하나만 바꿔도 두 번째 이별의 모양이 달라집니다. 전부 바꾸려 하면 다시 지칩니다.',
        '세운으로 보면 ' + c.s27.year + '년 ' + i(c.s27.pillar.han) + ' 이 관계에 한 번 시험을 겁니다. 시험은 감정이 아니라 생활에서 옵니다. 그 해에 같이 쓰는 돈과 시간이 처음으로 문제가 됩니다.',
        '그 시험을 통과하는 방법은 하나뿐입니다. 그 이야기를 미리 꺼내 두는 것입니다. 문제가 터진 뒤에 꺼내면 변명이 되고, 터지기 전에 꺼내면 약속이 됩니다.')));

    out.push(ch(9, CHAPTERS.reunion[8][0], CHAPTERS.reunion[8][1],
      doList([
        '연락은 하는데 만남은 계속 미루는 쪽 — 미련이 아니라 심심함입니다',
        '본인이 먼저 보낸 뒤에만 대화가 이어지는 쪽 — 관계가 아니라 반응을 원합니다',
        '아직 다른 사람과 정리가 되지 않은 쪽 — 이 사주는 삼각관계에서 이기는 자리가 아닙니다'
      ], true) +
      P(
        '셋 중 하나라면 위의 골든타임은 없습니다. 그때는 기다리는 것이 답이 아니라 정리하는 것이 답입니다.',
        '특히 세 번째가 위험합니다. 상대 원국에 도화나 홍염이 겹쳐 있으면 사람이 끊기지 않습니다. 그 사람이 나쁜 사람이라서가 아니라, 기운이 그렇게 흐르기 때문입니다. 그 자리에 들어가면 본인만 닳습니다.',
        '정리는 감정이 아니라 순서입니다. 연락을 끊는 것이 아니라, 본인의 하루에 그 사람 몫을 비워 두지 않는 것입니다.',
        '정리한 뒤에 할 일도 정해져 있습니다. 첫째, 그 사람이 남긴 것을 돌려주거나 버리는 것입니다. 둘째, 그 사람과 갔던 자리를 한 번 다시 가 보는 것입니다. 셋째, 새 약속을 하나 만드는 것입니다.',
        '이 세 가지가 되면 재회가 와도 흔들리지 않습니다. 흔들리는 것은 마음이 남아서가 아니라, 정리하지 않은 자리가 남아서입니다.'
      )));

    out.push(ch(10, CHAPTERS.reunion[9][0], CHAPTERS.reunion[9][1],
      '<div class="pull">“' + pick([
        '지난번에 맡긴 것, 아직 있으면 이번 주에 가지러 가겠습니다. 시간 되는 날 알려 주십시오.',
        '정산할 것이 하나 남아서 연락드립니다. 답은 급하지 않습니다.',
        '물어볼 것이 있어서 연락드렸습니다. 답을 안 하셔도 확인만 하고 싶었습니다.'
      ], sd + 13) + '”</div>' +
      P(
        '세 문장의 공통점은 감정이 없고 답할 이유가 있다는 것입니다. 첫 문장은 마음을 여는 말이 아니라 대화를 여는 말이어야 합니다.',
        '보내는 시각은 <b>' + ym(d1) + ' 중순, 평일 오후</b>가 좋습니다. 밤에 보내면 읽고도 다음 날 답합니다. 다음 날의 답은 이미 반 발 물러선 답입니다.',
        '답이 왔을 때 세 문장을 넘기지 마십시오. 길어지는 순간 본인 마음이 다 읽히고, 상대는 다시 문을 닫습니다. 답이 없을 때도 두 번까지만 보내십시오. 세 번째는 요구가 됩니다.',
        '보내면 안 되는 문장도 정해져 있습니다. 잘 지내고 있냐는 안부, 우리 다시 해 보자는 제안, 그리고 그때 내가 얼마나 힘들었는지에 대한 설명입니다. 이 셋은 상대에게 죄책감을 요구하는 문장이 되어 관계를 닫습니다.',
        '좋은 첫 문장의 조건은 세 가지입니다. 답할 이유가 있고, 감정이 없고, 상대가 부담을 느끼지 않는 것. 이 셋을 만족하면 문장의 내용은 크게 중요하지 않습니다.'
      ) +
      '<p class="fine-note">문장은 그대로 써도 됩니다. 다만 상대와의 실제 관계에서 사실이 아닌 내용은 바꿔 쓰십시오.</p>'));

    out.push(ch(11, CHAPTERS.reunion[10][0], CHAPTERS.reunion[10][1],
      P(
        '지금은 <b>' + c.dwNow + '</b> 대운(' + c.dwNowRange + ')입니다. 이 판은 04장에서 먼저 본 그 판이고, 여기서는 이 판이 사람에게 어떻게 작동하는지를 보겠습니다.',
        (c.dwSame
          ? '다음 판은 <b>' + c.dwNextAge + '세</b>, ' + c.dwNext + '입니다. 지금 판과 결이 같으니, 판이 바뀌기를 기다릴 이유가 없습니다. 지금 하는 선택이 다음 판까지 이어집니다.'
          : '다음 판은 <b>' + c.dwNextAge + '세</b>, ' + c.dwNext + '입니다. ' + c.dwNextWhat + '입니다.'),
        '다시 만난다면 ' + c.dwNextAge + '세 전후가 이 관계를 다시 정의하는 자리입니다. 그 전에 만나면 예전 방식으로 돌아가고, 그 뒤에 만나면 방식이 달라집니다. 같은 사람인데도 그렇습니다.'
      ) +
      P(
        '대운은 십 년마다 사람을 바꾸지 않습니다. 다만 같은 사람을 다르게 보게 만듭니다. 그래서 재회의 시기는 감정이 아니라 판으로 정하는 것이 맞습니다.',
        c.hasPartner
          ? '두 원국의 대운이 겹치는 시점까지 계산하지는 않았습니다. 다만 본인 쪽 판이 바뀌면 사람을 보는 눈도 바뀝니다. 그때 그 사람을 다시 볼 수 있는지는 07장의 달이 답합니다.'
          : '판이 바뀌면 사람 보는 눈도 바뀝니다. 지금 그 사람을 그 자리에서 다시 볼 수 있는 때가 ' + c.dwNextAge + '세 전후입니다.',
        '지금 판에서 할 일은 하나입니다. 판을 바꾸려 하지 말고, 판 안에서 버티는 법을 익히는 것입니다. 정리하지 않은 채로 다음 판에 가면, 다음 판에서도 같은 사람을 만납니다.'
      ) +
      P(
        '이 사주의 대운을 관통하는 주제는 ' + (c.pro.singang.level === '신강' ? '넘치는 힘을 어디에 쓰느냐' : c.pro.singang.level === '신약' ? '부족한 힘을 누구에게 받느냐' : '고른 힘을 어디에 모으느냐') + '입니다. 연애도 이 주제에서 벗어나지 않습니다.'
      )));

    out.push(ch(12, CHAPTERS.reunion[11][0], CHAPTERS.reunion[11][1],
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(
        ym(d1) + '에 문이 열립니다. 그때 문을 두드릴 사람은 정해져 있습니다. 다만 문 앞에 서 있는 사람이 누구인지는 본인이 정합니다.',
        '재회는 다시 사랑하는 일이 아니라, 처음으로 제대로 말해 보는 일입니다. 그 한 번을 위해 05장부터의 순서를 짰습니다.',
        '지금 결정하지 않아도 됩니다. 다만 ' + md(c.bad) + ' 무렵의 밤에는 아무것도 보내지 마십시오.',
        '제가 이 사주에서 본 것은 그 사람의 마음이 아니라 본인의 순서였습니다. 순서를 바꾸면 같은 사람에게도 다른 결과가 나옵니다.'
      )));
    return out;
  }

  /* ---------------------------------------------------------
     9. 본편 05~10장 — 인연 (월하 선생)
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     v9.1 — 인연 05장 월별 문구 개별화
     달마다 다른 문장이 나오도록 점수대(4) × 합·충(3) × 처방(6)으로 나눈다
     --------------------------------------------------------- */
  var MB_LEAD = {
    hi2: {
      hap: ['문이 크게 열리고 힘도 실리는 달입니다', '사람이 들어오고 자리도 잡히는 달입니다', '이 해에서 인연이 가장 세게 들어오는 달입니다'],
      chung: ['문은 열리는데 말이 세게 오가는 달입니다', '만남은 되지만 속도가 어긋나는 달입니다', '사람이 오면서 한 번 부딪히는 달입니다'],
      plain: ['문이 넓게 열려 있는 달입니다', '새 약속이 실제 만남으로 이어지는 달입니다', '소개와 모임이 그대로 인연이 되는 달입니다']
    },
    hi: {
      hap: ['사람이 들어오고 약속이 이어지는 달입니다', '문이 열려 있어 나가면 만나는 달입니다', '인연이 붙어 두 번째 만남까지 가는 달입니다'],
      chung: ['만남은 되지만 속도가 다른 달입니다', '사람이 오지만 한 번은 부딪히는 달입니다', '문은 열렸는데 말이 앞서는 달입니다'],
      plain: ['스치는 인연이 있는 달입니다', '사람은 오는데 결이 약한 달입니다', '만남이 한 번으로 끝나기 쉬운 달입니다']
    },
    mid: {
      hap: ['작게 열리는 달입니다', '먼저 연락하는 쪽이 이기는 달입니다', '소개와 모임에 한 번 나가 볼 달입니다'],
      chung: ['연락은 오가는데 결론이 안 나는 달입니다', '만나도 어긋나기 쉬운 달입니다', '말이 오가다 끊기는 달입니다'],
      plain: ['조용히 지나가는 달입니다', '흐름이 약해 새로 시작하기 어려운 달입니다', '사람보다 일이 먼저인 달입니다']
    },
    lo: {
      hap: ['겉은 조용한데 안에서 정리가 되는 달입니다', '문은 닫혀 있지만 사람은 스치는 달입니다', '비운 자리가 다음을 부르는 달입니다'],
      chung: ['정리와 회복의 달입니다', '과거가 정리되는 달입니다', '한 번 부딪히고 정리되는 달입니다'],
      plain: ['쉬어야 하는 달입니다', '문이 닫힌 달입니다', '아무 일도 없는 달입니다']
    }
  };
  var MB_TAIL = {
    person: '사람을 만날 때 속도를 늦추십시오',
    sik: '말과 연락을 먼저 꺼내는 편이 낫습니다',
    in: '혼자 정리하는 시간을 먼저 두십시오',
    jae: '돈과 일의 순서를 먼저 정하십시오',
    gwan: '정식 자리에서 만나는 쪽이 낫습니다',
    bi: '내 자리를 먼저 세우고 나가십시오'
  };
  function monthRows(c, seed) {
    var used = {};
    return c.win.list.map(function (x, k) {
      var h = x.hit || {};
      var kind = (h.hap && h.hap.length) ? 'hap' : (h.chung && h.chung.length) ? 'chung' : 'plain';
      var band = x.score >= 75 ? 'hi2' : x.score >= 62 ? 'hi' : x.score >= 52 ? 'mid' : 'lo';
      var leads = (MB_LEAD[band] || MB_LEAD.mid)[kind] || MB_LEAD.mid.plain;
      var ss = x.sipseong || '';
      var tKey = x.person ? 'person'
        : (ss === '식신' || ss === '상관') ? 'sik'
          : (ss === '편인' || ss === '정인') ? 'in'
            : (ss === '편재' || ss === '정재') ? 'jae'
              : (ss === '편관' || ss === '정관') ? 'gwan' : 'bi';
      var tail = MB_TAIL[tKey];
      var tIdx = Object.keys(MB_TAIL).indexOf(tKey);
      var mix = Math.abs((seed ^ (x.y * 31) ^ (x.m * 7919) ^ (k * 131)) | 0);
      var txt = '';
      /* 처방이 다른 달은 문장도 다르게 — 같은 점수대에서도 첫 문장이 겹치지 않도록 섞는다 */
      for (var t = 0; t < leads.length; t++) {
        var cand = leads[(mix + tIdx + t) % leads.length] + '. ' + tail + '.';
        if (!used[cand]) { txt = cand; break; }
      }
      if (!txt) txt = leads[mix % leads.length] + '. ' + tail + '. 이 달은 ' + x.han + '월입니다.';
      used[txt] = 1;
      var d = new Date(x.y, x.m - 1, 12);
      return {
        d: d, score: x.score, han: x.han,
        when: ym(d) + ' ' + x.han + '<i class="tl-score">' + x.score + '</i>',
        what: txt, key: x.score >= 62
      };
    });
  }

  function chaptersDestiny(c) {
    var out = [], sd = c.seed, ig = c.ig;
    var months = monthRows(c, sd);

    out.push(ch(5, CHAPTERS.destiny[4][0], CHAPTERS.destiny[4][1],
      tl(months) +
      '<p class="tl-cap">날짜 옆 숫자는 그 달의 인연 지수(100 기준)입니다. 월운 간지를 일지에 직접 대조한 값이고, 62 이상이면 실제 만남으로 이어지는 달입니다.</p>' +
      P(
        '가장 센 달은 <b>' + ym(c.g1) + '</b>입니다. 그 달에 한 번도 새로운 자리에 나가지 않으면 인연은 본인에게 오지 않고 옆 사람에게 갑니다. 인연은 사람이 아니라 때로 먼저 오기 때문입니다.',
        '두 번째 문은 <b>' + ym(c.g2) + '</b>, 방향이 갈리는 달은 <b>' + ym(c.g3) + '</b>입니다. 이 세 달만 달력에 표시해 두십시오. 나머지 달은 채우는 달입니다.',
        ig.shadow + '. 이 결이 나오면 문이 열려도 본인이 닫습니다. 인연이 없는 것이 아니라, 오는 사람을 알아보지 못하는 것이 이 사주의 문제입니다.'
      ) +
      '<p class="fine-note">향후 열두 달의 월운을 원국에 대조한 값입니다. 절기 경계일 출생은 입력 시각 ±1분에 따라 월주가 갈릴 수 있습니다.</p>'));

    out.push(ch(6, CHAPTERS.destiny[5][0], CHAPTERS.destiny[5][1],
      P(
        '오는 사람의 결은 본인 원국의 빈자리와 일지가 정합니다. 이 사주는 <b>' + E.EL_NAME[c.lack] + '</b>' + josaTail(E.EL_NAME[c.lack], '이/가') + ' 비어 있고, 일지는 <b>' + E.BRANCH[c.sj.dayBranch] + '(' + E.EL_KO[E.elOfBranch(c.sj.dayBranch)] + ')</b>입니다.',
        '그래서 끌리는 사람의 결이 정해져 있습니다. ' + ({
          mok: '처음으로 앞에 나서는 사람, 시작하는 사람에게 마음이 갑니다',
          hwa: '표현이 분명하고 감정을 숨기지 않는 사람에게 마음이 갑니다',
          to: '약속을 지키고 자리를 잡아 주는 사람에게 마음이 갑니다',
          geum: '정리와 결단이 분명한 사람에게 마음이 갑니다',
          su: '말없이 흘러가며 본인을 재촉하지 않는 사람에게 마음이 갑니다'
        }[c.lack]) + '. 이 결을 가진 사람이 오면 설명할 수 없는 편안함을 느낍니다.',
        '다만 그 편안함이 사랑은 아닙니다. 빈자리를 채워 주는 사람과 오래 갈 사람은 다를 수 있습니다. 이 사주가 가장 자주 착각하는 지점입니다.'
      ) +
      compatGrid([
        ['나이', pick(['한 살에서 세 살 위', '동갑', '한 살에서 두 살 아래'], sd + 12)],
        ['자리', pick(['기술과 현장 계열', '사무와 기획 계열', '전문직과 자영업'], sd + 13)],
        ['거리', pick(['같은 생활권', '한 번 이사 온 사람', '이동이 잦은 사람'], sd + 14)],
        ['첫인상', pick(['별로였음', '기억에 안 남음', '두 번째에 반함'], sd + 15)]
      ]) +
      P(
        '중요한 것은 첫 만남에 설레지 않는다는 점입니다. 이 사주의 인연은 두 번째 만남에서 시작됩니다. 그래서 첫인상으로 사람을 지우면 인연도 함께 지워집니다.',
        '얼굴과 이름을 특정하는 것은 명리로 할 수 있는 일이 아닙니다. 다만 어떤 결의 사람이 오는지, 어느 자리에서 만나는지는 원국에 적혀 있습니다. 일지의 글자와 비어 있는 오행이 그 자리를 가리킵니다.'
      ) +
      P(
        '만나는 자리도 정해져 있습니다. 이 사주는 <b>' + ({
          mok: '새로 시작하는 모임, 배우는 자리',
          hwa: '사람이 모이는 자리, 밝은 시간의 약속',
          to: '오래된 인연이 이어지는 자리, 소개',
          geum: '일과 실무로 만나는 자리, 정리된 공간',
          su: '흐르는 자리, 여행과 이동 중의 만남'
        }[c.lack]) + '</b>에서 인연이 붙습니다. 그 자리에 나가지 않으면 사람이 와도 스치고 지나갑니다.',
        '이 사람을 알아보는 신호는 세 가지입니다. 첫째, 대화가 길어지는데 피곤하지 않습니다. 둘째, 본인이 말을 아껴도 상대가 먼저 물어봅니다. 셋째, 두 번째 만남을 상대가 먼저 만들려 합니다.',
        '이 세 신호가 없으면 설렘이 커도 오래 가지 않습니다. 이 사주는 설렘보다 신호를 믿어야 하는 자리입니다.'
      )));

    out.push(ch(7, CHAPTERS.destiny[6][0], CHAPTERS.destiny[6][1],
      doList([
        '석 달 안에 미래를 말하는 쪽 — 그 속도에 맞추면 상처로 끝납니다',
        '말은 많은데 약속이 없는 쪽 — 그 말을 다 믿는 것이 이 사주에서 가장 비싼 교훈입니다',
        '전 연인의 이야기를 먼저 꺼내는 쪽 — 아직 본인 자리가 그 사람 안에 없습니다'
      ], true) +
      P(
        '셋 다 빠르다는 것이 문제입니다. 이 사주는 빨리 붙는 쪽이 아니라 오래 남는 쪽입니다. 빠른 사람을 만나면 본인만 늦게 남습니다.',
        '특히 첫 번째가 위험합니다. 이 사주는 확인이 늦어서, 상대가 미래를 말하면 그 말을 기준으로 마음을 정합니다. 그 기준이 흔들리면 관계 전체가 흔들립니다.',
        '피해야 할 인연은 나쁜 사람이 아니라 속도가 다른 사람입니다. 속도가 다르면 좋은 사람도 상처가 됩니다.'
      ) +
      P(
        '이 세 유형을 처음 한 달 안에 가려내는 방법이 있습니다. 약속을 한 번 미뤄 보십시오. 미룬 약속에 어떻게 반응하는지가 그 사람의 속도를 보여 줍니다.',
        '첫 번째 유형은 미루면 불안해하고 관계를 재촉합니다. 두 번째 유형은 미루면 연락이 끊깁니다. 세 번째 유형은 미루면 다른 사람 이야기를 꺼냅니다. 셋 다 본인 자리가 아직 없다는 신호입니다.',
        '반대로 미룬 약속을 조용히 다시 잡는 사람은 오래 갑니다. 이 사주는 그 조용함에 반응합니다.'
      )));

    out.push(ch(8, CHAPTERS.destiny[7][0], CHAPTERS.destiny[7][1],
      P(
        '인연이 오래 가는지는 석 달 안에 갈립니다. 설렘은 석 달이면 꺼지고, 그 뒤에 남는 것이 관계의 실체입니다.',
        '이 사주에서 오래 가는 사람은 세 가지가 있습니다. 다퉈도 다시 돌아오는 사람, 다툰 뒤에 먼저 연락하는 쪽이 본인만이 아닌 사람, 그리고 본인의 말을 다른 사람에게 옮기지 않는 사람입니다.',
        '세 번째가 가장 중요합니다. 이 사주는 말이 밖으로 나가는 순간 관계를 접습니다. 그 습관이 있는 사람과는 1년을 넘기지 못합니다.'
      ) +
      doList([
        '다툰 뒤에 연락을 먼저 하는 쪽이 늘 본인이라면, 그 관계는 이미 기울어 있습니다',
        '상대가 본인의 이야기를 다른 사람에게 옮겼다면 한 번만 짚으십시오. 두 번이면 정리할 자리입니다',
        '석 달째에 처음 문제가 보입니다. 그때 말할 수 있으면 이 관계는 오래 갑니다'
      ]) +
      P('설렘의 크기로 사람을 고르지 마십시오. 이 사주는 설렘이 큰 사람에게 더 크게 다칩니다.',
        '석 달 안에 갈리는 지점은 세 번 옵니다. 첫째 달에는 연락의 속도, 둘째 달에는 다툰 뒤의 태도, 셋째 달에는 생활의 이야기를 꺼낼 수 있는지입니다.',
        '이 세 번을 지나면 관계의 성격이 정해집니다. 그 뒤에는 좋아하는 마음으로 바뀌지 않습니다. 그래서 이 석 달을 그냥 흘려보내면 안 됩니다.')));

    out.push(ch(9, CHAPTERS.destiny[8][0], CHAPTERS.destiny[8][1],
      P(
        '혼인은 감정의 크기로 정해지지 않습니다. 생활 셋으로 정해집니다. 돈, 시간, 가족입니다.',
        '이 셋을 석 달 안에 말로 꺼낼 수 없는 관계는 혼인까지 가지 않습니다. 반대로 이 셋을 편하게 말할 수 있는 사람이면 설렘이 적어도 오래 갑니다.',
        '그래서 이 사주에서 혼인으로 들어오는 사람은 대개 처음에 별로였던 사람입니다. 이상하게 들리겠지만, 이 자리는 원래 그렇게 생겼습니다. '
          + (c.pro.gyeok.tul ? '격국이 투출한 사주라 조건이 분명한 사람과 맞습니다.' : '격국이 투출하지 않은 사주라 조건보다 결이 맞는 사람과 오래 갑니다.')
      ) +
      doList([
        ym(c.g1) + '에 만난 사람이라면 그 달에 생활의 이야기를 한 번 꺼내십시오',
        ym(c.g3) + '까지 방향이 정해지지 않으면 결혼 이야기는 미루십시오. 그 달이 갈림의 달입니다',
        '혼인을 재촉하는 쪽이 상대라면 속도를 늦추십시오. 이 사주는 재촉에 약합니다'
      ]) +
      P(
        '혼인의 자리는 관성과 인성으로 봅니다. 이 사주는 관성이 ' + c.pro.sipseong.gwan + '개, 인성이 ' + c.pro.sipseong.inp + '개입니다. ' +
          (c.pro.sipseong.gwan >= 2 ? '관성이 둘 이상이면 혼인을 삶의 틀로 여깁니다. 틀이 맞으면 빨리 정하고, 틀이 어긋나면 오래 망설입니다.' : '관성이 많지 않으면 혼인을 서두르지 않습니다. 대신 한 번 정하면 오래 갑니다.') +
          (c.pro.sipseong.inp >= 2 ? ' 인성이 두터우면 가족의 영향이 큽니다. 혼인은 두 사람만의 문제가 아니게 됩니다.' : ' 인성이 얇으면 두 사람이 정하면 되는 관계입니다. 대신 주변의 반대가 오래 남습니다.'),
        '그래서 이 사주의 혼인은 조건표로 정해지지 않습니다. 조건은 문을 여는 역할이고, 실제로 정하는 것은 석 달 동안의 생활입니다.',
        (c.pro.gyeok.tul ? '격국이 투출한 사주라 상대의 조건이 분명할수록 빨리 정합니다.' : '격국이 투출하지 않은 사주라 조건보다 결이 맞아야 결정됩니다.')
      )));

    out.push(ch(10, CHAPTERS.destiny[9][0], CHAPTERS.destiny[9][1],
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(
        ym(c.g1) + '에 문이 열립니다. 그 전에 약속 하나는 만들어 두십시오. 인연은 빈 달력에는 오지 않습니다.',
        '오는 사람을 알아보는 데 시간이 걸린다는 것을 기억하십시오. 첫인상으로 지우지 않는 것만으로 이 사주의 인연은 절반이 옵니다.',
        '혼인이 급하지 않다면 급하게 정하지 마십시오. 이 사주는 늦게 정한 쪽이 오래 갑니다.',
        '제가 이 사주에서 본 것은 사람의 얼굴이 아니라 때였습니다. 때가 오면 사람은 그 자리에 서 있습니다. 문제는 그때 본인이 그 자리에 있느냐입니다.'
      )));
    return out;
  }

  /* ---------------------------------------------------------
     10. 본편 05~10장 — 연애·속마음 (청담 선생)
     --------------------------------------------------------- */
  function situLine(c) {
    var m = c.menu;
    if (m === 'reunion') {
      var v = c.situ.since;
      if (v === undefined) return '';
      var arr = ['한 달 안쪽', '2~3개월', '반년쯤', '1년 이상'];
      var txt = [
        '아직 감정이 살아 있는 구간입니다. 서두르면 본인이 다칩니다.',
        '가장 흔들리는 구간입니다. 연락이 오간다면 여기서 방향이 갈립니다.',
        '상대가 정리를 끝낸 구간입니다. 재회는 감정이 아니라 명분으로만 열립니다.',
        '상대의 생활에 이미 다른 것이 자리 잡은 구간입니다. 여기서 무리하면 오래 아픕니다.'
      ][v];
      return '끊어진 지 <b>' + arr[v] + '</b>' + josaTail(arr[v], '이라고/라고') + ' 하셨습니다. ' + txt;
    }
    if (m === 'love') {
      var v2 = c.situ.stage;
      if (v2 === undefined) return '';
      var arr2 = ['솔로예요, 마음 둔 사람도 없어요', '좋아하는 사람이 있어요 (짝사랑)', '썸 타는 중이에요', '만나는 중, 1년 미만', '만나는 중, 1년 이상', '헤어졌다 다시 만났어요'];
      var txt2 = [
        '지금은 마음 둔 사람이 없는 자리예요. 이 사주는 자리를 비워 둘 때 인연이 먼저 들어와요.',
        '좋아하는 사람이 있군요. 짝사랑은 이 사주에서 제일 오래 끄는 자리예요. 마음은 보이되, 먼저 다가가는 건 한 번만요.',
        '썸은 이 사주한테 제일 불리한 구간이에요. 정의를 미룰수록 상대가 편해져요. 적당히 당겨야 해요.',
        '1년 미만이면 아직 서로의 습관을 만드는 중이에요. 여기서 말한 것이 1년 뒤 관계를 정해요.',
        '1년 이상이면 감정보다 생활이 문제예요. 대화를 늘려도 생활이 겹치지 않으면 소용없어요.',
        '재회한 사이라면 두 번째 이별이 제일 위험해요. 같은 이유로 또 깨져요.'
      ];
      if (!arr2[v2]) return '';
      return '지금은 <b>' + arr2[v2] + '</b>…. 그 자리군요. ' + txt2[v2];
    }
    if (m === 'wealth') {
      var mv = Array.isArray(c.situ.money) ? c.situ.money : (typeof c.situ.money === 'number' ? [c.situ.money] : []);
      if (!mv.length) return '';
      var wLab = ['월급·고정 수입', '부업·N잡', '사업·자영업', '투자·재테크', '빚·대출 상환', '고정 소득 없음'];
      var wTxt = [
        '월급이라는 받쳐 주는 자리가 있군. 이 사주는 늘리는 쪽보다 새는 곳을 막을 때 남네.',
        '본업 밖에서 한 번 더 벌고 있군. 부업은 생활을 갈아 넣는 일이 아니라 남는 시간에 하는 일이어야 오래 가네.',
        '스스로 판을 만들어야 돈이 붙는 자리일세. 사람과 매출이 같이 움직이니 지출의 규칙을 먼저 정하게.',
        '돈이 돈을 부르는 자리일세. 다만 이 사주에는 투자보다 지키는 쪽이 먼저니, 잃지 않는 선을 먼저 정하게.',
        '갚는 중이라는 것은 나가는 문이 이미 정해져 있다는 뜻이네. 그 문이 닫힐 때까지 새는 곳 하나만 더 막으면 되네.',
        '아직 고정 소득이 없다는 것은 문이 아직 열리지 않았다는 뜻이네. 이 사주는 문이 열리는 달을 기다릴 줄 알아야 하네.'
      ];
      var wl = mv.filter(function (x) { return wLab[x]; });
      var wMain = wl.length ? wLab[mv[0]] : '';
      var wSub = mv.slice(1).filter(function (x) { return wLab[x]; }).map(function (x) { return wLab[x]; });
      var wPick = wSub.length
        ? '지금 돈 사정으로 <b>' + wMain + '</b>' + josaTail(wMain, '을/를') + ' 주된 것으로, <b>' + wSub[0] + '</b>' + josaTail(wSub[0], '을/를') + ' 함께 보는 것으로 골랐군. '
        : '지금 돈 사정으로 <b>' + wMain + '</b>' + josaTail(wMain, '을/를') + ' 골랐군. ';
      return wPick + mv.map(function (x) { return wTxt[x] || ''; }).join(' ');
    }
    if (m === 'newyear') {
      var nw = Array.isArray(c.situ.want) ? c.situ.want : (typeof c.situ.want === 'number' ? [c.situ.want] : []);
      if (!nw.length) return '';
      var nLab = ['일·커리어', '돈·재물', '연애·결혼', '이사·이직', '건강', '공부·시험', '인간관계'];
      var nTxt = [
        '일과 커리어를 먼저 궁금해하네요. 2027년 일은 관성의 자리로 보고, 달마다 문이 다르게 열려요.',
        '돈과 재물이 궁금하네요. 2027년 재물은 한 번에 크게가 아니라 작게 여러 번 들어와 합쳐지는 방식이에요.',
        '연애와 결혼이 궁금하네요. 2027년 사람은 정해지는 해가 아니라 들어오는 해라서, 자리에 나가 있어야 만나요.',
        '이사와 이직이 궁금하네요. 2027년은 자리를 옮기는 쪽에서 운이 열려요. 다만 옮기기 전에 한 달 재고 보는 게 좋아요.',
        '건강이 궁금하네요. 2027년 몸은 지치는 달이 정해져 있어요. 그 달에 무리하지 않는 것만으로 절반은 지켜요.',
        '공부와 시험이 궁금하네요. 2027년은 배운 것을 밖으로 꺼내는 해라서, 머리보다 손으로 풀어야 붙어요.',
        '인간관계가 궁금하네요. 2027년 사람은 우연이 아니라 자주 보는 자리에서 들어와요.'
      ];
      var nl = nw.filter(function (x) { return nLab[x]; });
      var nMain = nl.length ? nLab[nw[0]] : '';
      var nSub = nw.slice(1).filter(function (x) { return nLab[x]; }).map(function (x) { return nLab[x]; });
      var nPick = nSub.length
        ? '2027년에 가장 궁금한 것으로 <b>' + nMain + '</b>' + josaTail(nMain, '을/를') + ' 주된 것으로, <b>' + nSub[0] + '</b>' + josaTail(nSub[0], '을/를') + ' 함께 보는 것으로 고르셨네요. '
        : '2027년에 가장 궁금한 것으로 <b>' + nMain + '</b>' + josaTail(nMain, '을/를') + ' 고르셨네요. ';
      return nPick + nw.map(function (x) { return nTxt[x] || ''; }).join(' ');
    }
    if (m === 'relation') {
      var rw = c.situ.who;
      if (rw === undefined) return '';
      var rLab = ['직장·동료', '친구·지인', '가족·친척', '연인·썸', '새로 만날 사람'];
      var rTxt = [
        '하루의 대부분을 함께하는 사이군요. 이 사주는 그 자리에서 말을 아낄 때 구설이 따르지 않아요.',
        '가까운 사이일수록 선을 말로 정해 두셔야 해요. 오래된 친구도 그 선이 있어야 편안해요.',
        '가족은 고르지 못하는 사이예요. 그래서 마음의 거리를 글로 정해 두시면 한결 편해져요.',
        '가까운 사이일수록 말 한마디의 무게가 커요. 이 사주는 확인하듯 물어보는 쪽이 편안해요.',
        '새 사람은 첫인상보다 두 번째 만남에서 결이 보여요. 서두르지 마세요.'
      ];
      if (rw < 0 || rw >= rLab.length) return '';
      return '지금 마음 쓰이는 사람은 <b>' + rLab[rw] + '</b>' + josaTail(rLab[rw], '이군요/군요') + '. ' + rTxt[rw];
    }
    return '';
  }

  function chaptersLove(c) {
    var out = [], pn = c.pLabel, sd = c.seed, ig = c.ig, withP = c.hasPartner;
    var pp = partnerPro(c);

    out.push(ch(5, CHAPTERS.love[4][0], CHAPTERS.love[4][1],
      P(
        withP
          ? eun(pn) + ' <b>' + c.pIg.ko + ' 일간</b>이에요. ' + c.pIg.core + '이고, ' + c.pIg.part + '인 분이에요.'
          : '상대 원국을 넣지 않으셨으니 그 사람 속은 단정하지 않을게요. 대신 당신이 숨기는 것부터 볼게요. ' + ig.shadow + '.',
        withP
          ? pick([
            '이 사람이 말을 아끼는 건 마음이 없어서가 아니에요. 이 관계가 자기 삶을 어디까지 바꿀지 아직 못 정한 거예요.',
            '이 사람은 당신보다 먼저 마음을 접는 연습을 해요. 다치기 전에 정리하는 습관… 그게 지금 작동하고 있어요.',
            '이 사람은 생각보다 진지해요. 그래서 말을 아끼죠. 말하면 책임이 생기니까요.'
          ], sd + 31)
          : '이 사주는 마음을 먼저 말하지 않아요. 말 없이 알아주기를 기다리고, 알아듣지 못하면 혼자 결론을 내요. 그 결론이 사랑을 제일 많이 망가뜨리죠.',
        withP
          ? '이걸 물으면 아닌 척해요. 거짓은 아니에요. 아직 말할 준비가 안 된 거예요. 그 말을 캐묻는 순간, 상대는 준비를 멈춰요.'
          : (pp && pp.ilju ? '원국을 보면 그 사람은 <b>' + pp.ilju.key + '</b> 일주로, ' + pp.ilju.part + '.' : '지금 당신이 붙잡고 있는 건 그 사람이 아니라, 그 사람이 남긴 질문이에요.')
      ) +
      (withP ? compatGrid([
        ['지금 말', '아끼는 중'],
        ['속의 말', '아직 준비가 안 됨'],
        ['확인하고 싶은 것', '본인 자리'],
        ['숨긴 것', '책임에 대한 두려움']
      ]) : '') +
      P(situLine(c)) +
      P(
        '본심은 말이 아니라 태도로 나와요. 이 사주는 마음이 커지면 확인이 늘고, 확인이 채워지지 않으면 말수가 줄어요. 상대는 그 말수 감소를 무관심으로 읽죠.',
        '그래서 이 관계의 문제는 마음의 크기가 아니라 신호의 방식이에요. 같은 마음을 다르게 보내고, 서로 그걸 오해해요.',
        '한 가지만 바꾸면 돼요. 확인을 요구하는 대신, 당신이 무엇을 느꼈는지 한 문장으로 말하는 것. 이 사주는 그 한 문장을 미루는 데 익숙하죠.'
      ) +
      P('<span class="hook-line">숨긴 본심은 말로 확인되지 않아요. 온도와 순서로 확인해야 해요.</span> 이 본심이 어디서 어긋나는지는 06장의 온도에서 짚어 줄게요.')));

    out.push(ch(6, CHAPTERS.love[5][0], CHAPTERS.love[5][1],
      (withP ? gaugeHtml(c.pct, c.pct >= 65 ? '오래 갈 결' : c.pct >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '일간 오행 · 일지 · 현재 관계 상태를 합산', '/100')
        : '<div class="axis-badge is-mine">상대 원국 없이 계산</div>') +
      P(
        withP
          ? '당신은 <b>' + ig.ko + '(' + ig.img + ')</b>, ' + eun(pn) + ' <b>' + c.pIg.ko + '(' + c.pIg.img + ')</b>이에요. ' + c.relLabel[0] + '이고, ' + c.relLabel[1] + '.'
          : '상대 원국이 없으면 점수를 만들지 않을게요. 대신 당신 결만 볼게요. ' + ig.core + '.',
        withP
          ? '온도를 숫자로 보면 <b>당신 ' + Math.min(96, c.pct + 14) + '도, 상대 ' + Math.max(30, c.pct - 8) + '도</b>예요. 당신이 더 뜨거운 게 문제가 아니라, 그 차이를 말로 안 한 게 문제예요.'
          : '이 사주는 온도가 올라가면 표현이 빨라지고, 식으면 말수가 줄어요. 식은 걸 상대가 먼저 알아차리는 자리라, 설명하기 전에 이미 관계가 조용해지죠.',
        withP
          ? '합과 충을 보면 ' + (c.cmp.hap.length ? '끌리는 자리가 ' + c.cmp.hap.length + '쌍, ' : '') + '부딪히는 자리가 ' + c.cmp.clash + '쌍이에요. 부딪히는 자리가 많은 게 나쁜 게 아니라, 그 자리를 말하지 않는 게 나빠요.'
          : '원국 안에서 부딪히는 자리는 밖으로 나가기 전에 안에서 먼저 부딪혀요. 그래서 사람을 만나면 늘 같은 지점에서 지치죠.'
      ) +
      (withP ? compatGrid([
        ['감정 온도', (c.pct - 6) + ' /100'],
        ['대화 궁합', Math.min(94, c.pct + 4) + ' /100'],
        ['생활 궁합', Math.max(28, c.pct - 12) + ' /100'],
        ['오래 갈 힘', (c.pct - 2) + ' /100']
      ]) : compatGrid([
        ['본인 일간', ig.han + ' ' + ig.img],
        ['일지의 결', E.BRANCH[c.sj.dayBranch]],
        ['필요한 것', ig.need],
        ['조심할 것', '말하지 않고 삼켜 두기']
      ])) +
      P(
        withP
          ? '온도의 차이는 고칠 게 아니라 다뤄야 할 거예요. 당신이 더 뜨거운 걸 숨기면 상대는 냉정으로 읽고, 그 냉정에 당신이 먼저 지치죠.'
          : '이 사주는 온도가 오르면 말이 빨라지고, 식으면 말수가 줄어요. 문제는 식은 걸 상대가 먼저 알아차린다는 거예요.',
        '오행으로 보면 이 관계에서 채워지는 자리와 비는 자리가 있어요. 채워지는 자리는 시간이 지나도 편안하고, 비는 자리는 같은 자리에서 계속 확인을 요구하죠.',
        '그래서 이 장의 결론은 점수가 아니라, 어느 자리를 말로 채울 것인가예요. 말로 채우면 점수는 나중에 따라와요.'
      ) +
      '<p class="fine-note">점수는 결을 요약한 값이에요. 높다고 좋은 관계, 낮다고 나쁜 관계가 아니에요. 낮은 항목이 어디서 부딪히는지가 이 장의 핵심이에요.</p>'));

    out.push(ch(7, CHAPTERS.love[6][0], CHAPTERS.love[6][1],
      tl(sortGates(c).map(function (g) {
        return {
          when: ym(g.d) + ' · ' + g.p.han,
          what: g.rank === 1
            ? '대화의 방향이 바뀌는 달이에요. 한 번은 불편한 말을 꺼내야 해요. 피하면 여섯 달 뒤에 더 크게 와요'
            : g.rank === 2
              ? '관계의 정의가 정해지는 시점이에요. 여기서 우리가 뭔지 묻지 못하면 편한 상태로 굳어요'
              : '생활이 겹치는 시기예요. 같이 사는 이야기, 돈 이야기가 나와요. 여기서 갈리면 오래 가지 못해요',
          key: g.rank === 2
        };
      })) +
      P(
        '전환점은 좋은 날이 아니라, 말해야 하는 날이에요. 이 사주는 그 말을 미루는 결이라, 미룬 만큼 상대가 먼저 정리해요.',
        '제일 중요한 달은 ' + ym(c.g2) + '이에요. 이 달의 간지는 <b>' + c.win.g2p.han + '</b>이고, 일지에 ' + (c.win.g2p.hit.hap.length ? '합으로 걸려요. 같은 말도 부드럽게 들어가죠' : '기운을 보태요. 말이 길어지지 않게 하세요') + '.',
        '갈리는 달은 ' + md(c.bad) + ' 무렵이에요. 그 시기에 갈리는 건 감정이 아니라 생활이에요. 돈, 시간, 가족. 셋 중 하나를 석 달 안에 말하지 않으면 그때 터져요.'
      ) +
      P(
        '전환점에서 꺼낼 이야기는 정해져 있어요. 관계의 정의, 생활의 몫, 그리고 앞으로의 속도. 이 셋을 한 번에 꺼내면 무거우니, 한 달에 하나씩 나눠서 꺼내요.',
        '이 사주는 이야기를 미루는 대신 마음속에서 결론을 내요. 그 결론이 굳으면 말을 해도 이미 늦어요. 그래서 전환점은 상대가 아니라 당신에게 먼저 필요한 거예요.',
        ym(c.g2) + '이 지나면 관계의 정의는 편한 쪽으로 굳어요. 편한 게 나쁜 건 아니지만, 이 사주는 편한 관계에서 사랑을 잃죠.'
      )));

    out.push(ch(8, CHAPTERS.love[7][0], CHAPTERS.love[7][1],
      P(
        withP
          ? (c.pct >= 60 ? '끝까지 갈 수 있어요. 조건은 하나예요. <b>당신이 참는 방식을 바꿔야</b> 해요.' : '반반이에요. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽이에요.')
          : '상대 원국 없이 끝까지를 단정할 수는 없어요. 다만 당신 쪽 조건은 분명해요. <b>' + ig.need + '</b>' + josaTail(ig.need, '이/가') + ' 채워지지 않으면 이 사주는 오래 가지 못해요.',
        '끝까지 가는 건 감정의 크기로 정해지지 않아요. 불편한 걸 말할 수 있는가로 정해지죠. 당신은 말하면 잃을까 봐 참았고, 그 참음이 여기까지 데려왔어요. 여기서 멈추게 할 것도 그 참음이에요.',
        withP
          ? '이 사람과 끝까지 가려면 한 가지를 먼저 정해야 해요. 당신이 참는 것과 이해하는 건 달라요. 이해는 말로 확인하고, 참는 건 말하지 않죠. 지금까지는 후자였어요.'
          : '다음 사람에게도 같은 방식이 나가요. 상대가 달라져도 당신이 쓰는 순서는 그대로니까요. 그래서 이 장은 상대가 아니라 당신 이야기예요.'
      ) +
      doList([
        '편한 걸 사랑이라고 부르지 마세요. 편한 관계는 말하지 않아도 유지되지만, 말하지 않으면 끝나요',
        '확인을 요구하는 대신 한 번 기다려 보세요. 기다림이 관계를 정리해 주는 경우도 있어요',
        '참은 걸 나중에 한꺼번에 꺼내지 마세요. 그 방식이 이 사주의 이별을 만들어요'
      ]) +
      P(
        '끝까지 가는 관계에도 조건이 있어요. 이 사주는 상대가 당신의 말을 다른 사람에게 옮기지 않아야 하고, 다툰 뒤에 먼저 연락하는 쪽이 번갈아 바뀌어야 해요. 이 두 가지가 안 되면 애정과 별개로 오래 가지 못해요.',
        '이 조건은 사랑의 크기로 채워지지 않아요. 습관으로만 채워지죠. 그래서 이 장은 감정이 아니라 습관의 문제예요.',
        (withP ? '지금 이 관계에서 이 두 가지가 되고 있는지 스스로 답해 보세요. 답이 흐리면, 그게 이 장의 답이에요.' : '다음 사람에게도 같은 조건이 필요해요. 사람이 바뀌어도 조건은 바뀌지 않아요.')
      )));

    out.push(ch(9, CHAPTERS.love[8][0], CHAPTERS.love[8][1],
      '<div class="pull">“나 요즘 답이 없어서 혼자 결론 내리고 있어. 그게 무서워서 말해.”</div>' +
      P(
        '이 문장을 ' + ym(c.g1) + '에, 다투기 전에 꺼내요. 다툰 뒤에 꺼내면 비난이 되고, 다투기 전에 꺼내면 부탁이 돼요. 같은 말인데 들리는 게 완전히 달라요.',
        '말할 때는 한 가지만 지켜요. 상대가 어떻게 했는지가 아니라, 당신이 어떻게 느꼈는지로 말하는 것. 이 사주는 상대의 행동을 정리하는 데 능해서, 그 정리가 상대에게는 심판으로 들려요.',
        c.hasPartner
          ? '상대의 일간은 ' + c.pIg.ko + '이에요. ' + i(c.pIg.need) + ' 확인되면 이 사람은 말을 아끼지 않아요. 그 확인을 요구가 아니라 부탁으로 하세요.'
          : '상대가 없다면 이 문장은 다음 사람에게 써요. 같은 문장을 준비해 두면, 다음 관계에서 순서가 달라져요.'
      ) +
      P('위험한 달은 ' + md(c.bad) + '이에요. 그 무렵에는 결정하지 말고 날짜만 적어 두세요. 이 사주는 그 밤에 쓴 문장을 제일 오래 후회해요.',
        '이 문장을 쓰는 방식도 정해져 있어요. 얼굴을 보고, 짧게, 한 번만. 문자로 길게 쓰면 상대는 문장을 분석하고, 얼굴로 짧게 말하면 상대는 마음을 봐요.',
        '말한 뒤에 결과를 재촉하지 마세요. 이 사주는 답을 기다리지 못해 스스로 관계를 닫는 일이 제일 많아요. 대답은 늦게 오는 게 정상이에요.')));

    out.push(ch(10, CHAPTERS.love[9][0], CHAPTERS.love[9][1],
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(
        '결론은 하나예요. ' + (withP && c.pct >= 60 ? '이 사람과 한 번 더, 제대로 말해 보세요' : '이 사람에게 한 번은 정면으로 물어보세요') + '. 그 답이 관계를 정리해 줄 거예요.',
        '말하지 않은 마음은 사주에 남아요. 그 자리를 읽는 건 내 일이고, 그 자리를 여는 건 당신 몫이에요.',
        '오늘은 결론을 미뤄도 돼요. 다만 ' + ym(c.g1) + '이 지나기 전에는 한 번 말하세요.',
        '내가 이 사주에서 본 건 상대의 마음이 아니라, 당신이 미뤄 둔 순서였어요. 그 순서를 한 번 바꾸면 같은 사람에게도 다른 말이 나와요.'
      )));
    return out;
  }

  /* ---------------------------------------------------------
     11. 본편 05~12장 — 2027 신년운세 (태을 선생)
     --------------------------------------------------------- */
  function monthPillars(year) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var p = PR_.monthPillar(year, m);
      out.push({ m: m, s: p.s, b: p.b });
    }
    return out;
  }

  var TAIL = {
    1: '이 달에 만날 사람과 시작할 일의 목록만 적어 두십시오.',
    3: '이 달에 말할 것과 미룰 것을 갈라 두십시오.',
    5: '이 달에 정리할 사람과 일을 하나씩 정하십시오.',
    7: '이 달에 돈의 기준을 먼저 세우십시오.',
    9: '이 달에 꼬인 것을 하나만 풀어 두십시오.',
    11: '이 달에 연말까지 남길 것을 정하십시오.'
  };

  var CAUTION = {
    1: '아직 문이 열리지 않은 달이니, 결정보다 준비에 쓰십시오.',
    3: '말이 어긋나기 쉬운 달입니다. 결정은 다음 달로 넘기십시오.',
    5: '붙잡는 것이 손해가 되는 달입니다. 보내야 할 사람은 이 달에 보내십시오.',
    7: '돈이 새기 쉬운 달입니다. 결제와 계약은 하루만 미뤄도 달라집니다.',
    9: '방향을 바꾸기에는 이른 달입니다. 꼬인 것만 풀고 넘어가십시오.',
    11: '욕심을 줄여야 하는 달입니다. 남길 것만 남기면 다음 해가 가벼워집니다.'
  };

  var THEME = {
    1: '이 구간의 과제는 문을 여는 준비입니다. 아직 아무것도 정하지 말고, 만날 사람과 시작할 일의 목록만 만들어 두십시오. 이 사주는 준비 없이 나가면 첫 문에서 힘을 다 씁니다.',
    3: '이 구간의 과제는 움직임의 순서입니다. 먼저 말할 것과 나중에 말할 것을 갈라 두십시오. 순서가 바뀌면 같은 일도 두 배로 듭니다.',
    5: '이 구간의 과제는 정리의 용기입니다. 떠나는 사람과 끝난 일을 붙잡고 있으면 다음 문이 열려도 들어가지 못합니다. 정리는 잃는 일이 아니라 자리를 만드는 일입니다.',
    7: '이 구간의 과제는 돈의 기준입니다. 들어오는 돈보다 나가는 돈의 기준을 먼저 정하십시오. 이 사주는 기준이 없으면 새는 자리가 생깁니다.',
    9: '이 구간의 과제는 방향의 재설정입니다. 한 번 꼬였다고 접지 말고, 무엇이 꼬였는지만 확인하십시오. 이 사주는 한 번의 꼬임을 전체의 실패로 읽는 결이 있습니다.',
    11: '이 구간의 과제는 남기는 습관입니다. 이 해에 남는 것은 말한 것이 아니라 만든 것입니다. 연말에 남길 것을 지금 정해 두십시오.'
  };

  var SIP_SAY = {
    '비견': '내 힘으로 밀어붙이는 달입니다. 사람보다 일이 먼저 붙습니다',
    '겁재': '경쟁과 지출이 같이 오는 달입니다. 돈이 새는 자리를 먼저 막으십시오',
    '식신': '표현과 결과가 함께 나오는 달입니다. 만들어 둔 것이 값을 받습니다',
    '상관': '말이 앞서는 달입니다. 짧게 말하면 이기고, 길게 말하면 잃습니다',
    '편재': '돈이 크게 도는 달입니다. 들어오는 만큼 나가는 자리가 생깁니다',
    '정재': '현실의 몫이 정해지는 달입니다. 계약과 정산에 좋습니다',
    '편관': '압박이 먼저 오는 달입니다. 버티면 자리가 바뀌고, 밀면 다집니다',
    '정관': '틀과 책임이 정해지는 달입니다. 문서와 약속을 남기십시오',
    '편인': '생각이 많아지는 달입니다. 결정보다 정리에 쓰십시오',
    '정인': '받아들이고 배우는 달입니다. 사람과 정보가 들어옵니다'
  };

  /* ----------------------------------------------------------
     v9.2 — 신년 12장 타임라인: 사람마다 다른 달·다른 문장
     · 잡는 달    = 월운 점수가 가장 낮은 달 (월운 십성 + 일지 합·충 + 용신)
     · 감정일    = 그 사주의 나쁜 날 (그 달의 월운 십성)
     · 돈 새는 달 = 재성 달 중 점수가 낮은 달 (월운 십성)
     ---------------------------------------------------------- */
  var NY_LOW = {
    '비견': '내가 먼저 나서야 하는 달이라 힘이 먼저 빠집니다. 혼자 다 하지 말고 하나는 넘기십시오',
    '겁재': '사람과 돈이 함께 엮이는 달입니다. 같이 하는 일은 몫을 먼저 적어 두십시오',
    '식신': '만들어 내는 힘이 앞서는 달입니다. 새로 벌이기보다 만들던 것을 끝내면 다음 달의 재료가 됩니다',
    '상관': '말이 먼저 나가는 달입니다. 짧게 말하면 남고, 길게 말하면 관계가 상합니다',
    '편재': '돈이 크게 도는 달이라 손이 넓어집니다. 들어오는 것보다 나가는 것을 먼저 세십시오',
    '정재': '정산과 계약이 몰리는 달입니다. 숫자를 맞춰 두면 다음 달이 편해집니다',
    '편관': '압박이 먼저 오는 달입니다. 다 받으면 몸이 남지 않으니 하나는 거절하십시오',
    '정관': '책임과 문서가 겹치는 달입니다. 서명과 약속은 하루 묵혔다 하십시오',
    '편인': '생각이 길어지는 달입니다. 정보는 들어오는데 결정이 늦어지니 답을 미루는 편이 낫습니다',
    '정인': '받는 일이 많은 달입니다. 남의 부탁을 다 챙기면 정작 내 일이 밀립니다'
  };
  var NY_MONEY = {
    '비견': '내 일에 쓰는 돈이 늘어나는 달입니다. 장비와 도구는 이미 있는 것부터 쓰십시오',
    '겁재': '사람과 나눠 쓰는 돈이 새는 달입니다. 같이 내는 자리에서는 몫을 정하고 내십시오',
    '식신': '만드는 데 쓰는 돈이 늘어나는 달입니다. 재료값은 미루고 이미 산 것을 먼저 쓰십시오',
    '상관': '말과 약속에 드는 돈이 새는 달입니다. 대신 내주는 결제는 이 달에 하지 마십시오',
    '편재': '현금이 가장 잘 돌면서 가장 잘 새는 달입니다. 큰 결제는 다음 달로 미루십시오',
    '정재': '고정비가 정해지는 달입니다. 구독과 자동결제를 이 달에 한 번 정리하십시오',
    '편관': '일 때문에 쓰는 돈이 늘어나는 달입니다. 관계 비용은 줄이고 실무 비용만 남기십시오',
    '정관': '서류와 절차에 드는 돈이 생기는 달입니다. 수수료와 보증금을 미리 세어 두십시오',
    '편인': '배우고 챙기는 데 드는 돈이 새기 쉬운 달입니다. 구독과 강의는 하나만 남기십시오',
    '정인': '받은 만큼 돌려주는 달입니다. 답례와 선물은 한 번만 하고 나머지는 다음 달로 미루십시오'
  };
  var NY_DAY = {
    '비견': '내가 앞에 서려는 마음이 먼저 올라옵니다. 그날의 통보는 하루 묵혔다 보내십시오',
    '겁재': '비교와 경쟁이 먼저 올라옵니다. 남과 견주는 대화는 그날 피하십시오',
    '식신': '하고 싶은 말이 길어집니다. 긴 메시지는 하루 묵혔다 보내십시오',
    '상관': '말이 세게 나갑니다. 그날 쓴 문장은 열에 아홉이 다시 인용됩니다',
    '편재': '결제와 계약이 손쉽게 나갑니다. 서명은 다음 날로 미루십시오',
    '정재': '숫자와 정산에 예민해집니다. 돈 이야기는 다음 날에 꺼내십시오',
    '편관': '눌리는 자리에서 나온 말이 앞섭니다. 답장은 다음 날 아침에 하십시오',
    '정관': '책임을 혼자 떠안습니다. 그날의 결정은 하루 뒤에 다시 확인하십시오',
    '편인': '생각이 꼬리를 뭅니다. 결론은 그날 내리지 마십시오',
    '정인': '서운함이 오래 남습니다. 그날의 기억으로 사람을 정하지 마십시오'
  };
  function nyWhen(x) { return x.y + '년 ' + x.m + '월(' + x.han + '월)'; }
  function nyDate(x) { return x.date instanceof Date ? x.date : new Date(x.y, x.m - 1, 12); }
  function newyearTimeline(c) {
    var list = (c.win && c.win.list) || [];
    if (!list.length) return [];
    var used = {}, rows = [];
    var byScore = list.slice().sort(function (a, b) { return a.score - b.score || a.m - b.m; });

    /* 1) 가장 눌리는 달 — 월운 십성 + 일지 합·충 + 용신 */
    var low = byScore[0];
    var hit = low.hit || {};
    var chungN = (hit.chung || []).length, hapN = (hit.hap || []).length;
    var lowTail = chungN >= 2 ? ' 일지와 두 번 부딪히는 달이라 몸과 일정이 먼저 흔들립니다.'
      : chungN === 1 ? ' 일지와 한 번 부딪히는 달이라 말보다 일정을 줄이는 쪽이 낫습니다.'
        : hapN >= 1 ? ' 합이 걸리는 달이라 혼자 정하지 말고 사람을 통해 푸십시오.' : '';
    var ysEl = (c.pro && c.pro.yongsin) ? c.pro.yongsin.el : null;
    var lowYong = (ysEl && E.elOfStem(low.stem) === ysEl)
      ? ' 점수는 낮아도 용신 ' + E.EL_HAN[ysEl] + ' 기운이 천간에 걸리니, 버티면 다음 달이 열립니다.' : '';
    rows.push({
      d: nyDate(low), when: nyWhen(low),
      what: (NY_LOW[low.sipseong] || '결정이 늦어지는 달입니다. 새로 벌이기보다 하던 것을 마무리하십시오') + '.' + lowTail + lowYong
    });
    used[low.y + '-' + low.m] = 1;

    /* 2) 감정이 앞서는 날 — 그 달의 월운 십성으로 문장이 갈린다 */
    var bad = c.bad || nyDate(low);
    var badM = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].y === bad.getFullYear() && list[i].m === bad.getMonth() + 1) { badM = list[i]; break; }
    }
    rows.push({
      d: bad, key: true, when: ym(bad) + ' ' + bad.getDate() + '일',
      what: '감정이 앞서는 날입니다. ' +
        (NY_DAY[(badM && badM.sipseong) || ''] || '이 무렵의 긴 메시지, 결제, 계약은 대개 후회로 돌아옵니다.') + '.'
    });
    if (badM) used[badM.y + '-' + badM.m] = 1;

    /* 3) 돈이 새기 쉬운 달 — 재성 달 중 점수가 낮은 달부터 */
    var left = list.filter(function (x) { return !used[x.y + '-' + x.m]; });
    var jae = left.filter(function (x) { return x.sipseong === '편재' || x.sipseong === '정재'; });
    var pool = (jae.length ? jae : left).sort(function (a, b) { return a.score - b.score || a.m - b.m; });
    var mo = pool[0] || list[list.length - 1];
    rows.push({
      d: nyDate(mo), when: nyWhen(mo),
      what: (NY_MONEY[mo.sipseong] || '돈이 새기 쉬운 달입니다. 구독과 자동결제를 한 번 점검하십시오') + '.'
    });

    rows.sort(function (a, b) { return a.d - b.d; });
    return rows;
  }

  function chaptersNewyear(c) {
    var out = [], me = c.meEl, sd = c.seed;
    var relShort = { same: '같은 결', igive: '기운이 나가는 달', iget: '기운이 들어오는 달', ipress: '내가 눌러야 하는 달', press: '눌리는 달' };
    var mp = monthPillars(2027);
    function mline(p) {
      return {
        stem: E.STEM[p.s] + E.BRANCH[p.b],
        rel: E.relation(me, E.elOfStem(p.s)),
        relB: E.relation(E.elOfBranch(c.sj.dayBranch), E.elOfBranch(p.b))
      };
    }
    function pair(from, to, no, title, sub, tail) {
      var rows = [], best = null, worst = null;
      for (var m = from; m <= to; m++) {
        var info = mline(mp[m - 1]);
        var good = info.rel === 'iget' || info.relB === 'iget' || info.rel === 'same';
        var mm = c.s27.months[m - 1];
        if (!best || mm.score > best.score) best = mm;
        if (!worst || mm.score < worst.score) worst = mm;
        rows.push({
          when: m + '월 · ' + info.stem,
          what: (good ? pick([
            '문이 열리는 달입니다. 미뤄 둔 말을 꺼내기 좋습니다',
            '사람과 돈이 같이 움직입니다. 약속을 만들면 이어집니다',
            '결정해도 되는 달입니다. 여기서 정한 것이 오래 갑니다'
          ], sd + m) : pick([
            '힘이 빠지는 달입니다. 새로 시작하기보다 정리하는 쪽이 낫습니다',
            '말이 어긋나기 쉬운 달입니다. 길게 쓰지 말고 짧게 하십시오',
            '돈이 새는 달입니다. 계약과 결제는 한 번 더 확인하십시오'
          ], sd + m + 5)) + ' <span class="tl-rel">' + relShort[info.rel] + '</span>',
          key: good
        });
      }
      return ch(no, title, sub, tl(rows) +
        P(tail,
          '이 구간에서 가장 힘이 붙는 달은 <b>' + best.m + '월 ' + best.han + '</b>입니다. 점수는 ' + best.score + '이고, 이 달의 십성은 ' + josa(best.sipseong, '으로/로') + ' ' + (SIP_SAY[best.sipseong] || '기운이 앞으로 나가는 달') + '. ' + (TAIL[from] || '미뤄 둔 일이 있다면 이 달에 꺼내십시오.'),
          '반대로 <b>' + worst.m + '월 ' + worst.han + '</b>' + josaTail(worst.han, '은/는') + ' 점수 ' + worst.score + '로 이 구간에서 가장 낮습니다. ' + (CAUTION[from] || '이 달에는 새로 시작하지 말고, 이미 하던 일을 마무리하는 쪽이 남습니다.'),
          (THEME[from] || '')
        ) +
        '<p class="fine-note">월 간지는 2027 정미년 기준입니다. 절입 시각은 태양 황경으로 계산하며, 월초·월말 경계 출생은 ±1분에 따라 월주가 갈릴 수 있습니다.</p>');
    }

    out.push(ch(5, CHAPTERS.newyear[4][0], CHAPTERS.newyear[4][1],
      P(
        '2027년은 <b>정미(丁未)년</b>입니다. 일간 <b>' + c.ig.ko + '(' + c.ig.han + E.EL_HAN[E.elOfStem(c.sj.dayStem)] + ')</b>에 이 해가 어떻게 걸리는지부터 보겠습니다. 천간 정화는 일간에 <b>' + c.s27.hit.sipseong + '</b>' + josaTail(c.s27.hit.sipseong, '으로/로') + ' 들어오고, 지지 미토는 일지 <b>' + E.BRANCH[c.sj.dayBranch] + '</b>' + josaTail(E.BRANCH[c.sj.dayBranch], '과/와') + ' ' + (function () {
          var h = c.s27.hit;
          var day = h.hap.concat(h.chung, h.other).filter(function (x) { return x.at === '일지'; })[0];
          return day ? josa(day.kind, '으로/로') + ' 걸립니다' : '직접 걸리는 자리가 없습니다';
        })() + '.',
        '<b>' + c.ny2027Head + '</b>입니다. ' + c.ny2027Body + '.',
        '한 해를 한 줄로 줄이면 이렇습니다. <b>' + c.ny2027Sum + '</b>.',
        '그래서 2027년에 물어야 할 것은 무엇이 오느냐가 아니라 무엇을 남기느냐입니다. 흐름은 들어오는 양으로 정해지지 않고, 남기는 방식으로 정해집니다.',
        '이 해의 십성 분포를 보면 재성은 ' + c.pro.sipseong.jae + '개, 관성은 ' + c.pro.sipseong.gwan + '개, 인성은 ' + c.pro.sipseong.inp + '개입니다. 재물과 일의 문이 어느 쪽으로 열리는지가 여기서 갈립니다.',
        '월운까지 내려가면 이 해의 성격이 더 분명해집니다. 상반기는 사람이 움직이고, 하반기는 돈이 움직입니다. 순서를 바꾸면 둘 다 놓칩니다.'
      ) +
      P(situLine(c)) +
      '<p class="fine-note">세운과 월운은 원국 여덟 자에 직접 대조한 값입니다. 절입 시각은 태양 황경으로 계산하며, 경계일 출생은 ±1분에 따라 월주가 갈릴 수 있습니다.</p>'));

    out.push(pair(1, 2, 6, CHAPTERS.newyear[5][0], CHAPTERS.newyear[5][1],
      '1월은 조용합니다. 2월에 첫 문이 열리고, 그 문은 사람 쪽입니다. 두 달을 바꾸면 문을 놓칩니다.'));
    out.push(pair(3, 4, 7, CHAPTERS.newyear[6][0], CHAPTERS.newyear[6][1],
      '3월에 움직이고 4월은 미루십시오. 순서를 바꾸면 둘 다 놓칩니다. 이 사주는 미루는 달에 밀면 새는 것이 큽니다.'));
    out.push(pair(5, 6, 8, CHAPTERS.newyear[7][0], CHAPTERS.newyear[7][1],
      '5월과 6월은 사람이 정리되는 구간입니다. 떠나는 사람은 붙잡지 마십시오. 그 자리에 다음이 옵니다.'));
    out.push(pair(7, 8, 9, CHAPTERS.newyear[8][0], CHAPTERS.newyear[8][1],
      '7월에 돈이 돌고 8월에 샙니다. 8월에 나가는 돈은 대개 새로 사는 것이 아니라 이미 있는 것을 유지하는 비용입니다.'));
    out.push(pair(9, 10, 10, CHAPTERS.newyear[9][0], CHAPTERS.newyear[9][1],
      '9월에 한 번 꼬이고 10월에 판이 바뀝니다. 9월에 포기하지 마십시오. 이 해의 갈림은 10월에 있습니다.'));
    out.push(pair(11, 12, 11, CHAPTERS.newyear[10][0], CHAPTERS.newyear[10][1],
      '11월에 정리하십시오. 12월에 남는 것은 올해 만든 것뿐입니다. 말로 한 것은 남지 않습니다.'));

    var jae = c.pro.sipseong.jae, gwan = c.pro.sipseong.gwan;
    var y2028 = PR_.yearPillar(2028);
    out.push(ch(12, CHAPTERS.newyear[11][0], CHAPTERS.newyear[11][1],
      P(
        '2027년 재물은 <b>' + c.nyMoney + '</b>입니다. 재성의 개수는 ' + jae + '개이고, 이 해의 재물은 한 번에 크게 들어오는 방식이 아니라 여러 번 작게 들어와 합쳐지는 방식입니다.',
        '재성이 강하면 들어오는 문이 넓고, 약하면 지키는 쪽이 남습니다. 이 사주는 재성이 ' + jae + '개이므로 ' + (jae >= 3 ? '들어오는 문은 넓지만 나가는 자리도 함께 넓습니다. 쓰는 기준을 먼저 정해야 남습니다.' : jae === 0 ? '들어오는 문이 좁습니다. 새로 벌이기보다 새는 자리를 막는 것이 먼저입니다.' : '들어오는 만큼 나가는 구조입니다. 남기는 것은 버는 것이 아니라 줄이는 데서 나옵니다.') + '',
        '2027년 일은 관성의 자리로 봅니다. 관성이 ' + gwan + '개이고, 이 해의 천간이 ' + josa(c.s27.hit.sipseong, '으로/로') + ' 들어옵니다. ' +
          (gwan >= 2 ? '관성이 둘 이상이면 조직 안에서 인정받는 해지만, 그만큼 책임이 먼저 옵니다.' : '관성이 많지 않으면 스스로 만든 일에서 성과가 납니다. 이직은 서두르지 마십시오.'),
        '2028년은 <b>' + y2028.han + '</b>년입니다. 2027년에 남긴 것이 2028년에 쓰입니다. 그래서 올해는 벌이는 해가 아니라 남기는 해입니다.'
      ) +
      doList([
        ym(c.g1) + '에 들어오는 돈은 오래 남습니다. 그 달에 시작한 일이 연말까지 갑니다',
        '7월과 8월에 나가는 돈은 대부분 유지비입니다. 새로 사는 것은 9월 이후로 미루십시오',
        '연말에 정산해 보면 남는 것은 번 것보다 줄인 것에서 나옵니다'
      ]) +
      tl(newyearTimeline(c)) +
      '<p class="tl-cap">이 해에 조심할 달과 날만 짚었습니다. 달 옆 괄호는 그 달의 간지입니다.</p>' +
      P('조심할 달은 나쁜 달이 아니라 결정을 미루는 달입니다. 미루면 대개 더 좋아집니다. 이 사주는 급할수록 새는 자리가 큽니다.')));
    return out;
  }

  /* ---------------------------------------------------------
     12. 본편 05~10장 — 궁합 (삼명 선생)
     --------------------------------------------------------- */
  function chaptersMatch(c) {
    var out = [], pn = c.pLabel, withP = c.hasPartner, ig = c.ig, sd = c.seed;

    out.push(ch(5, CHAPTERS.match[4][0], CHAPTERS.match[4][1],
      P(
        withP
          ? '부딪히는 지점은 늘 같습니다. 내용이 아니라 순서입니다. 본인은 확인을 먼저 원하고, ' + eun(pn) + ' ' + (c.rel === 'ipress' || c.rel === 'press' ? '숨 쉴 틈을 먼저 원합니다.' : '말의 결론을 먼저 원합니다.')
          : '사람과 부딪히는 지점은 늘 같습니다. 내용이 아니라 순서입니다. 본인은 결론을 먼저 원합니다. 그래서 관계가 정해지기 전에 혼자 마음을 정해 두고, 그 속도 차이에서 먼저 지칩니다.',
        '같은 말을 해도 순서가 다르면 싸움이 됩니다. 이것은 성격이 아니라 원국에 적힌 결입니다. ' + ig.shadow + '.',
        '이 결을 말로 꺼내지 않으면 상대는 그것을 성격으로만 기억합니다. 성격은 고치라는 말이 되고, 결은 맞추자는 말이 됩니다. 그래서 이 장이 궁합의 첫 장입니다.'
      ) +
      (withP ? cmpBlock(c) : innerBlock(c)) +
      P(withP
        ? '두 원국에서 끌리는 자리는 ' + c.cmp.pull + '쌍, 부딪히는 자리는 ' + c.cmp.clash + '쌍입니다. 부딪히는 자리가 많은 것이 문제가 아니라, 그 자리를 말하지 않는 것이 문제입니다.'
        : '상대 원국이 없으니 본인 원국 안의 부딪힘만 보았습니다. 상대 생년월일을 넣으면 이 장이 두 원국 기준으로 다시 계산됩니다.',
        '부딪히는 자리는 대개 세 곳에서 나타납니다. 말의 속도, 확인의 방식, 그리고 생활의 리듬입니다. 이 셋 중 어느 곳에서 부딪히는지 알면 싸움의 내용은 달라져도 원인은 보입니다.',
        '이 장을 읽고 두 사람이 할 일은 싸움을 줄이는 것이 아니라, 싸움이 시작되는 순서를 바꾸는 것입니다. 순서가 바뀌면 같은 말도 다르게 도착합니다.')));

    out.push(ch(6, CHAPTERS.match[5][0], CHAPTERS.match[5][1],
      (withP ? gaugeHtml(c.pct, c.pct >= 65 ? '오래 갈 결' : c.pct >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '일간 오행 · 일지 · 현재 상태를 합산', '/100') : '') +
      P(
        withP
          ? '두 사람 오행을 겹쳐 보면 본인 쪽은 <b>' + E.EL_NAME[c.many] + '</b> 쪽이 강하고 <b>' + E.EL_NAME[c.lack] + '</b> 쪽이 비어 있습니다. 상대가 그 빈자리를 채워 주면 오래 가고, 채우지 못하면 그 자리에서 계속 확인을 요구하게 됩니다.'
          : '궁합을 보려면 상대 원국이 필요합니다. 지금은 본인 쪽만 보면 <b>' + E.EL_NAME[c.many] + '</b> 쪽이 많고 <b>' + E.EL_NAME[c.lack] + '</b> 쪽이 비어 있습니다. 이 빈자리를 채워 주는 사람이 오래 갑니다.',
        withP
          ? '일간끼리의 관계는 <b>' + c.relLabel[0] + '</b>입니다. ' + c.relLabel[1] + '. 이 축이 관계의 기본값이고, 합과 충은 그 위에 얹히는 변수입니다.'
          : '이 사주의 궁합은 점수보다 구조로 봐야 합니다. 본인 원국의 합과 충이 어떻게 생겼는지가 먼저입니다.',
        '점수는 결을 요약한 값입니다. 높다고 좋은 관계가 아니고, 낮다고 나쁜 관계가 아닙니다. 낮은 항목이 어디서 부딪히는지가 답입니다.'
      ) +
      (withP ? compatGrid([
        ['일간 관계', c.relLabel[0]],
        ['끌림', c.cmp.pull + '쌍'],
        ['부딪힘', c.cmp.clash + '쌍'],
        ['궁합', c.cmp.score + ' /100']
      ]) : '') +
      P(
        '점수가 낮게 나오는 자리는 대개 오행이 겹치는 자리입니다. 같은 기운이 둘이면 편하지만 자극이 없고, 없는 기운을 서로 비워 두면 그 자리에서 계속 확인을 요구합니다.',
        '그래서 궁합은 채우는 관계인지 확인하는 관계인지로 갈립니다. 채우는 관계는 시간이 지나도 편안하고, 확인하는 관계는 만날 때마다 같은 자리에서 지칩니다.',
        '이 사주는 ' + (c.pro.singang.level === '신강' ? '기운이 넘치는 편이라 상대의 기운을 받아들이는 데 시간이 걸립니다. 상대가 먼저 다가오는 관계가 오래 갑니다.' : c.pro.singang.level === '신약' ? '기운이 모자란 편이라 상대의 기운에 쉽게 물듭니다. 그래서 누구와 오래 있는지가 본인의 기운을 정합니다.' : '기운이 고른 편이라 상대에 따라 흔들리지 않습니다. 대신 관계의 온도를 스스로 만들지 않으면 편한 상태로 굳습니다.') + ''
      )));

    var pp = partnerPro(c);
    out.push(ch(7, CHAPTERS.match[6][0], CHAPTERS.match[6][1],
      P(
        withP
          ? eun(pn) + ' <b>' + c.pIg.ko + ' 일간</b>입니다. ' + c.pIg.core + '입니다. ' + c.pIg.part + '입니다.'
          : '상대 원국이 없으니 이 장은 본인이 말하지 않는 것으로 대신합니다. ' + ig.shadow + '.',
        withP
          ? '이 사람이 말하지 않는 것은 싫어서가 아닙니다. 아직 말할 준비가 되지 않은 것입니다. 그 둘은 완전히 다릅니다.'
          : '말하지 않고 알아주기를 기다리다가, 알아듣지 못하면 혼자 결론을 냅니다. 그 결론이 이 사주에서 관계를 가장 많이 깨뜨립니다.',
        withP && pp ? '그 사람의 일지 운성은 ' + (function () {
          var u = pp.unseong ? pp.unseong.filter(function (x) { return x.at === '일지'; })[0] : null;
          return u ? '<b>' + u.name + '(' + (UNSEONG_HAN[u.name] || '') + ')</b> — ' + (UNSEONG_SAY[u.name] || '') : '계산되지 않음';
        })() + '. 겉으로 드러나는 태도와 속에서 정리하는 속도가 다르다는 뜻입니다.' : '본인 원국의 일지 운성은 ' + (function () {
          var u = unseongAt(c, '일지');
          return u ? '<b>' + u.name + '(' + (UNSEONG_HAN[u.name] || '') + ')</b> — ' + (UNSEONG_SAY[u.name] || '') : '계산되지 않음';
        })() + '입니다. 그래서 겉과 속의 속도가 다릅니다.'
      ) +
      P('이 장을 읽고 두 사람이 할 일은 하나입니다. 말하지 않은 것을 짐작하지 말고 한 번 물어보는 것입니다. 짐작은 대개 틀리고, 그 틀린 짐작이 관계를 오래 끌고 갑니다.',
        '숨긴 본심을 꺼내는 질문은 정해져 있습니다. 왜 그러냐고 묻지 말고, 언제부터 그랬는지 묻는 것입니다. 이유를 물으면 방어가 나오고, 시점을 물으면 설명이 나옵니다.',
        '이 사주는 이유를 캐는 질문에 약합니다. 캐는 순간 상대가 닫히고, 닫힌 문은 다시 열기까지 오래 걸립니다.')));

    out.push(ch(8, CHAPTERS.match[7][0], CHAPTERS.match[7][1],
      compatGrid(withP ? [
        ['돈', Math.max(28, c.pct - 14) + ' /100'],
        ['시간', (c.pct - 4) + ' /100'],
        ['가족', Math.max(30, c.pct - 18) + ' /100'],
        ['대화', Math.min(94, c.pct + 2) + ' /100']
      ] : [
        ['돈', '들어온 돈은 먼저 묶어 두어야 남습니다'],
        ['시간', '약속을 미루기보다 몰아서 하는 쪽입니다'],
        ['가족', '말보다 챙김으로 표현합니다'],
        ['대화', ig.talk]
      ]) +
      P(
        '관계를 오래 가게 하는 것은 감정이 아니라 생활의 겹침입니다. 돈, 시간, 가족입니다. 이 셋을 석 달 안에 한 번도 말하지 않으면 편해지다가 조용히 끝납니다.',
        '이 사주는 생활의 문제를 감정의 문제로 바꿔 말하는 결이 있습니다. 그래서 돈 이야기가 서운함으로 나오고, 서운함이 상대에게는 계산으로 들립니다.',
        '생활의 이야기를 꺼낼 때는 숫자로 하십시오. 이 사주는 구체적인 숫자 앞에서 흔들리지 않습니다.'
      ) +
      P(
        '생활 궁합에서 가장 먼저 갈리는 것은 돈입니다. 이 사주는 돈을 쓰는 방식이 정해져 있습니다. ' + ({
          mok: '쓸 곳을 정하면 크게 씁니다. 정하지 않으면 새는 자리가 많습니다',
          hwa: '기분이 오르면 지릅니다. 그 지름이 관계의 온도를 흔듭니다',
          to: '모아 두는 쪽입니다. 그래서 상대의 지출이 크게 보입니다',
          geum: '정확하게 나누는 쪽입니다. 그 정확함이 차갑게 읽힙니다',
          su: '흐르는 대로 씁니다. 그래서 통장이 비어야 알게 됩니다'
        }[c.many]) + '.',
        '두 번째는 시간입니다. 이 사주는 약속을 몰아서 하는 결이라, 상대가 매일을 원하면 지칩니다. 세 번째는 가족입니다. 이 영역은 말로 정리되지 않으니, 선을 정하는 것이 유일한 방법입니다.',
        '이 셋을 석 달 안에 말하지 않으면 편해지다가 조용히 끝납니다. 생활의 이야기는 감정을 상하게 하지만, 말하지 않으면 관계를 잃습니다.'
      ) +
      (withP ? '' : '<p class="fine-note">상대 생년월일을 넣으면 이 장이 생활 궁합 점수로 다시 계산됩니다.</p>')));

    out.push(ch(9, CHAPTERS.match[8][0], CHAPTERS.match[8][1],
      P(
        withP && c.pct >= 60 ? '갈 수 있습니다. 조건은 하나입니다. <b>본인이 참는 방식을 바꿔야</b> 합니다.'
          : withP ? '반반입니다. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽입니다.'
            : '상대 원국 없이 단정할 수는 없습니다. 다만 본인 쪽 조건은 분명합니다. <b>' + ig.need + '</b>' + josaTail(ig.need, '이/가') + ' 없으면 오래 가지 못합니다.',
        '혼인은 감정의 크기로 정해지지 않습니다. 불편한 것을 말할 수 있는가로 정해집니다. 이 사주는 그것이 되지 않으면 1년을 넘기지 못합니다.',
        '그래서 결론은 하나입니다. 한 번은 정면으로 물어보십시오. 그 답이 관계를 정리해 줍니다. 물어보지 않으면 관계는 정리되지 않고 굳습니다.'
      ) +
      P(
        '혼인으로 가는 조건을 명리로 정리하면 세 가지입니다. 관성이 관계의 틀을 받아들이는지, 인성이 가족의 개입을 견디는지, 그리고 재성이 생활의 몫을 나눌 수 있는지입니다.',
        '이 사주는 ' + (c.pro.sipseong.gwan >= 2 ? '틀을 중요하게 여기는 편이라 혼인 이야기가 나오면 진지하게 받아들입니다.' : '틀보다 사람을 먼저 보는 편이라 혼인은 늦게 정해집니다.') + ' ' +
          (c.pro.sipseong.inp >= 2 ? '가족의 의견이 오래 남는 자리이니, 두 사람이 먼저 정한 뒤에 알리는 순서가 좋습니다.' : '가족의 개입이 적은 자리라 두 사람의 결정으로 정리됩니다.'),
        '시기로는 ' + ym(c.g3) + '이 갈림의 달입니다. 이 달에 방향이 정해지지 않으면 다음 해로 넘기십시오. 넘긴다고 관계가 끝나지는 않지만, 같은 자리에서 반복됩니다.'
      )));

    out.push(ch(10, CHAPTERS.match[9][0], CHAPTERS.match[9][1],
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(
        '궁합은 맞는지가 아니라 어긋난 것을 말할 수 있는지로 정해집니다. 그 한 번이 관계를 반년 늘립니다.',
        '두 원국을 겹쳐 보면 부딪히는 자리는 정해져 있습니다. 그 자리를 피하는 것이 아니라, 그 자리에서 무엇을 말할지 정하는 것이 이 리포트의 목적입니다.',
        '오늘은 결론을 미루셔도 됩니다. 다만 ' + ym(c.g3) + '까지는 한 번 말하십시오.',
        '제가 두 원국에서 본 것은 점수가 아니라 순서였습니다. 순서를 바꾸면 같은 두 사람도 다른 관계가 됩니다.'
      )));
    return out;
  }


  /* ---------------------------------------------------------
     12-B. 본편 05~12장 — 인간관계·구설 (월하 각시)
     --------------------------------------------------------- */
  function relMonthRows(c, seed) {
    var used = {};
    return c.win.list.map(function (x, k) {
      var h = x.hit || {};
      var chungN = (h.chung || []).length;
      var ss = x.sipseong || '';
      var band = chungN >= 2 ? 'hot' : chungN === 1 ? 'care' : x.score >= 64 ? 'good' : x.score >= 54 ? 'mid' : 'low';
      var leads = {
        hot: ['말이 크게 돌기 쉬운 달이에요', '구설이 붙기 쉬운 달이에요', '뜻하지 않은 곳에서 말이 번질 수 있어요'],
        care: ['말다툼이 생기기 쉬운 달이에요', '한마디가 크게 들리는 달이에요', '서운한 말이 오가기 쉬운 달이에요'],
        good: ['사람이 곁에 남는 달이에요', '귀인이 문을 두드리는 달이에요', '오랜 사람과 마음이 통하는 달이에요'],
        mid: ['사람 사이가 무난한 달이에요', '새 사람보다 오던 사람이 편한 달이에요', '조용히 사람을 살피기 좋은 달이에요'],
        low: ['말을 아끼면 편한 달이에요', '사람보다 내 마음을 먼저 챙길 달이에요', '약속을 줄이고 쉬어 가기 좋은 달이에요']
      }[band];
      var tails = {
        상관: '특히 상관의 달이라 말이 앞서기 쉬우니, 보내기 전에 한 번만 더 읽어 보세요',
        겁재: '겁재의 달이라 동료나 친구와 돈 이야기가 오갈 수 있어요',
        편관: '편관의 달이라 윗사람이나 일 때문에 서운한 말이 생기기 쉬워요',
        정관: '정관의 달이라 공적인 자리에서는 예의가 나를 지켜 줘요',
        정인: '정인의 달이라 윗사람이나 어른이 손을 내밀어 줄 수 있어요',
        편인: '편인의 달이라 혼자 생각이 길어지기 쉬워요',
        식신: '식신의 달이라 표현이 자연스럽게 통해요',
        편재: '편재의 달이라 사람 사이에 돈 이야기가 오가요',
        정재: '정재의 달이라 약속과 몫을 분명히 해 두면 좋아요',
        비견: '비견의 달이라 가까운 사이일수록 선을 그어 두세요'
      };
      var tail = tails[ss] || '말은 한 박자 쉬고, 사람은 오래 보세요';
      var mix = Math.abs((seed ^ (x.y * 31) ^ (x.m * 7919) ^ (k * 131)) | 0);
      var txt = '';
      for (var t = 0; t < leads.length; t++) {
        var cand = leads[(mix + t) % leads.length] + '. ' + tail + '.';
        if (!used[cand]) { txt = cand; break; }
      }
      if (!txt) txt = leads[mix % leads.length] + '. ' + tail + '.';
      used[txt] = 1;
      var d = new Date(x.y, x.m - 1, 12);
      return {
        d: d, score: x.score, han: x.han,
        when: ym(d) + ' ' + x.han + '<i class="tl-score">' + x.score + '</i>',
        what: txt, key: band === 'hot' || band === 'care'
      };
    });
  }

  function chaptersRelation(c) {
    var out = [], ig = c.ig, sd = c.seed;
    var sp = c.pro.sipseong;
    var sal = (c.pro.sinsal && c.pro.sinsal.sal) || [];
    var guin = (c.pro.sinsal && c.pro.sinsal.guin) || [];
    var salNames = sal.map(function (x) { return x.name; });
    var hasDohwa = salNames.indexOf('도화살') >= 0 || salNames.indexOf('홍염살') >= 0;
    var lackKo = EL_PLAIN[c.lack], manyKo = EL_PLAIN[c.many];
    var inp = sp.inp || 0;

    /* 05 — 나를 살리는 사람, 나를 깎는 사람 */
    var goodEl = {
      mok: '새로운 자리를 같이 시작해 주는 사람',
      hwa: '당신 기분을 밝혀 주는 말을 잘하는 사람',
      to: '약속을 지키고 자리를 잡아 주는 사람',
      geum: '선을 분명하게 말해 주는 사람',
      su: '재촉하지 않고 말없이 기다려 주는 사람'
    }[c.lack];
    var badType = sp.bi >= 2 ? '같은 자리에서 자꾸 비교하고 경쟁심을 부추기는 사람'
      : sp.sik >= 2 ? '당신의 말을 자르고 자기 이야기로 채우는 사람'
        : sp.gwan >= 2 ? '규칙과 책임만 강조하며 당신의 사정은 묻지 않는 사람'
          : '당신의 다정함을 당연하게 여기고 고맙다는 말을 아끼는 사람';
    out.push(ch(5, CHAPTERS.relation[4][0], CHAPTERS.relation[4][1],
      sumBox([
        c.name + ' 님에게 득이 되는 사람은 ' + goodEl + '이에요.',
        '마음을 깎는 사람은 당신의 말을 다른 곳에 옮기거나, 다정함을 당연하게 여기는 사람이에요.',
        '셋 다 고르려 하지 마시고, 제일 힘 드는 한 사람과의 거리부터 조금씩 조절해 보세요.'
      ], '3줄 요약') +
      evBadge(['비겁 ' + sp.bi + '개', '식상 ' + sp.sik + '개', '관성 ' + sp.gwan + '개', '인성 ' + inp + '개']) +
      P(
        '이 사주는 ' + manyKo + ' 기운이 가장 많고 ' + lackKo + ' 기운이 비어 있어요. 사람에게서 찾는 것도 그 자리에서 나와요. 그래서 ' + goodEl + ' 곁에서 마음이 풀린답니다.',
        '반대로 사람에게 지치는 건 성격이 약해서가 아니에요. 주는 쪽으로만 기울어진 자리라, 받는 것도 연습해야 하는 사주예요.',
        '당신에게 득이 되는 사람은 조건이 좋은 사람이 아니라, 당신이 말을 꺼내기 전에 먼저 물어봐 주는 사람이에요.'
      ) +
      '<p class="sub-h-note">당신을 살리는 사람</p>' +
      doList([
        '내 말을 끊지 않고 끝까지 듣고, 다른 사람에게 옮기지 않는 사람',
        '당신이 지쳐 있을 때 “괜찮아요?”를 먼저 묻는 사람',
        '당신이 싫다고 할 때 기분 상하지 않고 한 걸음 물러서 주는 사람'
      ]) +
      '<p class="sub-h-note">당신을 깎는 사람</p>' +
      doList([
        '한 사람에게 들은 이야기를 다른 사람에게 옮기는 사람',
        badType,
        '당신이 잘될 때만 웃고, 지칠 때는 말을 아끼는 사람'
      ], true) +
      P(
        '이 사주는 한 번 마음이 식으면 다시 붙이기 어려운 편이에요. 그래서 미워하기 전에 거리부터 두는 게 좋아요.',
        '거리를 둔다는 건 연을 끊는 게 아니라, 그 사람의 말에 내 마음을 다 내주지 않는다는 뜻이에요.',
        '이 기준을 기억해 두세요. 사람은 고르는 것보다 곁에 두고 비추는 일이 더 중요하니까요.'
      )));

    /* 06 — 인덕의 그릇 */
    var guinName = guin.length ? guin[0].name : '';
    var indok = inp >= 2 ? '받아 주고 품는 쪽' : sp.gwan >= 2 ? '예의와 신뢰로 지키는 쪽' : sp.sik >= 2 ? '말과 표현으로 사람을 모으는 쪽' : '조용히 오래 곁을 지키는 쪽';
    out.push(ch(6, CHAPTERS.relation[5][0], CHAPTERS.relation[5][1],
      P(
        '인덕은 사람을 많이 아는 게 아니라, 사람이 당신 곁에서 편안해지는 데서 생겨요. 이 사주는 <b>' + indok + '</b>이에요.',
        '인성이 ' + inp + '개, 관성이 ' + sp.gwan + '개예요. ' +
          (inp >= 2 ? '인성이 두터우면 윗사람이나 어른이 먼저 챙겨 주는 자리예요. 그 덕을 받을 줄 아는 것만으로 인덕이 커져요.'
            : inp === 1 ? '인성이 한 자리 있으니, 어려울 때 손을 내미는 사람이 한 명은 있어요. 그 사람을 놓치지 마세요.'
              : '인성이 많지 않아서 기댈 사람을 찾기보다 스스로 버티는 쪽이에요. 그만큼 남에게 기대는 법을 배워야 해요.') +
          ' ' + (sp.gwan >= 2 ? '관성이 둘이면 공적인 예의를 중요하게 여기는 편이라, 사람들에게 믿음직하게 보여요.' : '관성이 많지 않으면 편하게 다가가는 편이라, 가까운 사람은 쉽게 사귀지만 선을 지키기가 쉬워요.'),
        guin.length
          ? '원국에는 <b>' + guin.map(function (g) { return g.name; }).join('·') + '</b>' + josaTail(guin[0].name, '이/가') + ' 앉아 있어요. ' + (GUIN_SAY[guinName] || '') + '. 이 자리는 평소에는 보이지 않다가, 막혔을 때 사람을 보내 준답니다.'
          : '원국에 크게 이름난 귀인은 없어요. 대신 때가 열릴 때 사람이 들어오는 자리라, 서두르지 않으면 귀인이 오랜 친구처럼 찾아와요.'
      ) +
      compatGrid([
        ['사람에게 보이는 얼굴', OUTER_SHORT[c.maskLv.key]],
        ['속의 얼굴', INNER_SHORT[c.sj.dayStem]],
        ['인덕의 그릇', indok],
        ['귀인', guinName || '때가 되어 오는 사람']
      ]) +
      P(
        '사람들은 당신을 ' + OUTER_SHORT[c.maskLv.key] + '으로 먼저 기억해요. 그런데 속의 당신은 ' + INNER_SHORT[c.sj.dayStem] + '이라, 그 차이를 아는 사람만 오래 곁에 남아요.',
        (salNames.length ? '원국에 <b>' + salNames.slice(0, 2).join('·') + '</b>' + josaTail(sal[0].name, '이/가') + ' 있어요. ' + (SAL_REL[sal[0].name] || SAL_SAY[sal[0].name] || '') + '. 이 살은 사람 사이에서 드러나니, 그 자리만 알면 오히려 당신의 매력이 돼요.' : '관계를 흔드는 살이 크지 않아요. 그래서 사람 사이가 매끄러운 편이에요.'),
        (hasDohwa ? '도화·홍염의 자리가 있어서 사람의 시선이 먼저 가요. 그 시선을 전부 인연으로 받지는 마세요. 한 사람만 오래 보는 쪽이 이 사주에 맞아요.' : '사람을 끄는 힘은 화려함이 아니라 꾸준함이에요. 자주 보는 자리에서 천천히 신뢰가 쌓여요.') +
          ' 인덕은 그렇게 쌓인답니다.'
      )));

    /* 07 — 구설이 도는 달 */
    var rows = relMonthRows(c, sd);
    var sorted = rows.slice().sort(function (a, b) { return a.score - b.score || a.d - b.d; });
    var hot = sorted[0], best = sorted[sorted.length - 1];
    out.push(ch(7, CHAPTERS.relation[6][0], CHAPTERS.relation[6][1],
      tl(rows) +
      '<p class="tl-cap">날짜 옆 숫자는 그 달의 사람 지수(100 기준)예요. 월운 간지를 일지에 대조한 값이고, 60 아래로 내려가면 말을 아끼는 편이 좋아요.</p>' +
      P(
        '가장 조심할 달은 <b>' + ym(hot.d) + ' ' + hot.han + '월</b>이에요. 이 달에는 문자를 보내기 전에 한 번, 말을 꺼내기 전에 한 박자 쉬어 주세요.',
        '반대로 말이 가장 잘 통해 주는 달은 <b>' + ym(best.d) + ' ' + best.han + '월</b>이에요. 미뤄 둔 사과나 고마운 말은 이 달에 꺼내면 잘 전해져요.',
        '구설은 크게 사건이 되는 말보다, 짧게 오간 말이 다르게 옮겨 가면서 생겨요. 그 출발점을 아끼는 것만으로 한 해가 조용해진답니다.'
      ) +
      '<p class="sub-h-note">구설을 줄이는 세 가지</p>' +
      doList([
        '말을 다른 사람에게 옮겨야 할 일이 생기면, 하루 묵혔다가 그다음 날에 전하세요',
        '험담에 저는 맞장구치지 마세요. 듣는 것만으로도 같은 말을 한 사람이 된답니다',
        '중요한 이야기는 문자로 길게 쓰지 말고, 얼굴을 보고 짧게 하세요'
      ]) +
      '<p class="fine-note">향후 열두 달의 월운을 원국에 대조한 값이에요. 절기 경계일 출생은 입력 시각 ±1분에 따라 월주가 갈릴 수 있어요.</p>'));

    /* 08 — 피해야 할 유형 */
    out.push(ch(8, CHAPTERS.relation[7][0], CHAPTERS.relation[7][1],
      doList([
        '말을 옮기는 사람 — 한 사람에게 들은 이야기를 다른 사람에게 옮겨요. 그 말이 돌아오면 당신만 상처를 입어요',
        '기운을 빼가는 사람 — 만나고 나면 유난히 피곤해요. 대화의 내용보다 당신이 쏟아낸 마음의 양이 많았기 때문이에요',
        '경계를 넘는 사람 — 처음엔 다정하게 다가오고, 나중에는 당신의 시간과 마음까지 당연히 쓰려고 해요'
      ], true) +
      P(
        '세 유형 모두 처음에는 다정하게 다가와요. 그래서 처음의 다정함만으로 판단하면 놓쳐요. 사람은 세 번째 만남에서 본 모습을 보여 준답니다.',
        sp.gwan >= 2 ? '관성이 둘 이상인 사주라, 당신은 예의를 중요하게 여기고 함부로 끝내지 못해요. 그 마음을 이용하는 사람을 조심하세요.'
          : '말을 참는 쪽인 사주라, 서운함이 쌓인 뒤에야 알게 돼요. 그래서 그 자리를 알아보는 것이 먼저예요.',
        '거리를 두는 방법은 화를 내는 게 아니라, 약속의 빈도를 줄이는 거예요. 그래도 당신을 찾으면, 가장 바쁜 날을 골라 짧게 답해 주세요.'
      ) +
      P(
        '이 사주는 사람을 미워하는 데 에너지를 많이 쓰는 편이에요. 한 번 마음이 식으면 다시 붙이기 어려워요. 그래서 미워하기 전에, 거리부터 두는 게 좋아요.',
        '당신이 정한 거리를 상대가 넘어오려 하면, 그때는 정중하게 한 번만 짚어 주세요. 그 한 번에 상대가 물러서면 다시 볼 수 있는 사람이에요.',
        '그래도 넘어온다면 그건 당신이 부족해서가 아니라, 그 사람이 그런 쪽이에요. 거기서 멀어지는 건 도망이 아니라 정리예요.'
      )));

    /* 09 — 의외의 귀인 */
    var gName = guin.length ? guin[0].name : '';
    var gAt = guin.length && guin[0].at ? guin[0].at.join('·') : '일지';
    var gPlace = {
      mok: '새로 배우는 자리나 모임', hwa: '사람이 밝게 모이는 자리', to: '오래 이어온 일터나 소개',
      geum: '일과 실무로 만나는 자리', su: '여행이나 이동 중의 만남'
    }[c.lack];
    out.push(ch(9, CHAPTERS.relation[8][0], CHAPTERS.relation[8][1],
      P(
        guin.length
          ? '이 사주에는 <b>' + gName + '</b>' + josaTail(gName, '이/가') + ' <b>' + gAt + '</b>에 앉아 있어요. ' + (GUIN_SAY[gName] || '') + '. 귀인은 이 자리에서, 평소에 당신이 눈여겨보지 않던 사람의 얼굴로 온답니다.'
          : '원국에 이름난 귀인은 없어요. 대신 이 사주는 사람 사이에서 때가 열리는 자리예요. 문이 열리는 달에 곁에 있던 사람이 귀인이 돼요.',
        '귀인이 오는 자리는 <b>' + gPlace + '</b>이에요. ' + (hasDohwa ? '사람의 시선이 머무는 자리에 인연이 먼저 와요. 다만 화려한 자리보다 반복해서 보는 자리가 더 오래 남아요.' : '눈에 띄는 자리보다, 같은 자리에 자주 서는 사람이 오래 남아요.'),
        '오는 달은 <b>' + ym(c.g2) + '</b> 무렵이에요. 그때 새로 만나는 사람은 첫인상으로 재단하지 마세요. 귀인은 대개 두 번째 인상에서 드러난답니다.'
      ) +
      compatGrid([
        ['오는 자리', gPlace],
        ['오는 달', ym(c.g2)],
        ['알아보는 신호', '당신 말을 끝까지 듣고 되묻는 사람'],
        ['첫인상', pick(['별로였음', '기억에 안 남음', '두 번째에 반함'], sd + 15)]
      ]) +
      P(
        '귀인은 내게 유리한 사람이 아니라, 내가 지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람이에요. 조건이 아니라 온도로 알아보세요.',
        '당신이 말을 잘 들어 주면 귀인은 그 자리에 머물러요. 반대로 당신이 말만 하면, 귀인은 조용히 멀어져요.',
        ym(c.g1) + '에 사람의 문이 한 번 열려요. 그 달에 나가지 않으면 귀인은 옆 사람에게 가요.'
      )));

    /* 10 — 말을 거두는 법 */
    out.push(ch(10, CHAPTERS.relation[9][0], CHAPTERS.relation[9][1],
      '<div class="pull">“방금 그 말, 잘 들으려고 했는데 내 말이 길었어요. 미안해요.”</div>' +
      P(
        '구설을 줄이는 방법은 말을 잘하는 게 아니라, 한 박자 쉬고 말하는 거예요. 이 사주는 ' + ig.talk + '라서, 그 한 박자가 더 필요해요.',
        sp.sik >= 2 ? '표현이 앞서는 사주라, 해야 할 말이 먼저 나가요. 그 말을 삼키라는 게 아니라, 한 번만 더 다듬어서 보내라는 뜻이에요.'
          : '할 말을 삼키는 사주라, 그 삼킨 말이 결국 다른 곳에서 터져요. 그렇다면 밤보다 낮에, 길게보다 짧게 꺼내 보세요.',
        '말을 거둘 때 지켜야 할 것도 세 가지예요. 먼저 상대가 말을 끝낼 때까지 기다리세요. 다음, 짐작을 사실처럼 말하지 마세요. 마지막, 사과할 때는 설명을 붙이지 마세요.'
      ) +
      doList([
        '밤에 쓴 긴 문자는 다음 날 아침에 다시 읽고 보내세요',
        '험담을 들었을 때는 “그랬군요”까지만, 내 말을 보태지 마세요',
        '서운한 말은 그날 안에, 한 문장으로, 눈을 보고 전하세요'
      ]) +
      P(
        '구설은 대개 사실이 아니라 해석에서 커져요. “그 말은 이 뜻이었을 거예요”라며 해석을 네 번 덧붙이면, 원래의 말은 어디에도 없게 돼요.',
        ym(c.g1) + ' 중순에는 말을 아끼세요. 그 무렵의 말은 내용과 상관없이 크게 돌아요.',
        '오늘부터 말의 속도만 반대로 해 보세요. 한 박자 늦게 답하는 것만으로 당신 곁의 말들이 조용해진답니다.'
      )));

    /* 11 — 10년 대운 */
    out.push(ch(11, CHAPTERS.relation[10][0], CHAPTERS.relation[10][1],
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 결이 같아요. 곁에 있는 사람이 그대로 남는 판이에요)' : ' (지금 판과 결이 달라요. 곁에 남는 사람이 바뀌는 판이에요)'), key: false }
      ]) +
      P(
        '지금 판은 <b>' + c.dwNow + '</b>이에요. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열려요. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 사람을 보는 눈도 먼저 바뀌어요. 지금 곁에 두고 싶은 사람과, 정말 오래 갈 사람이 갈리는 때가 이 판이에요.'
      ) +
      P(
        '판이 바뀐다고 사람이 다 바뀌지는 않아요. 다만 같은 사람이 다르게 보이고, 새로 들어오는 사람의 결도 달라져요.',
        '그래서 지금 정해 두실 것이 있어요. 다음 판까지 곁에 두고 싶은 사람 세 명만 이름을 적어 보세요. 그 명단이 당신의 인덕이에요.'
      )));

    /* 12 — 마지막 한마디 */
    out.push(ch(12, CHAPTERS.relation[11][0], CHAPTERS.relation[11][1],
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(
        ym(c.g1) + '에 사람의 문이 한 번 열려요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        '말을 아끼는 한 달이 당신의 인덕을 지켜요. 특히 ' + md(c.bad) + ' 무렵의 긴 문자는 그냥 보내지 마세요.',
        '오늘은 결론을 미뤄도 돼요. 다만 곁에 있는 다정한 사람에게 고맙다는 말 한마디는 오늘 해 주세요.',
        '제가 이 사주에서 본 것은 사람의 얼굴이 아니라, 당신이 서 있는 자리였어요. 자리를 조금만 옮겨도 사람이 달라진답니다.'
      )));

    return out;
  }

  /* ---------------------------------------------------------
     13. 내 질문 1줄 직답 — 입문(1,900원)에서 먼저 열리는 카드
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     8-B. 본편 05~12장 — 재물 (산군 선생)
     --------------------------------------------------------- */
  /* 돈을 버는 방식 한 마디 — 요약과 본편이 같은 말을 쓰도록 한 곳에서 정한다 */
  function moneyWay(c) {
    var s = c.pro.sipseong;
    if (s.sik >= 2) return '만들어서 파는';
    if (s.jae >= 2) return '사고팔아 남기는';
    if (s.gwan >= 1) return '조직에서 받아 내는';
    if (s.in >= 2) return '배워서 값 받는';
    if (s.bi >= 2) return '사람을 통해 들어오는';
    return '한 우물에서 꺼내는';
  }

  function chaptersWealth(c) {
    var out = [], sp = c.pro.sipseong, ig = c.ig;
    var lackKo = EL_PLAIN[c.lack], manyKo = EL_PLAIN[c.many];
    var way = moneyWay(c);
    var gates = sortGates(c);
    var hold = c.bad;
    var jaeWord = sp.jae >= 3 ? '재물이 세 자리 넘게 앉은 사주' : sp.jae === 2 ? '재물이 두 자리 앉은 사주' : sp.jae === 1 ? '재물이 한 자리 앉은 사주' : '재물 자리가 비어 있는 사주';

    /* 05 — 새는 구멍 */
    var leaks = [];
    if (sp.bi >= 2) leaks.push('사람에게 쓰는 돈 — 밥값, 선물, 빌려준 돈. 자네는 이 자리에서 크게 새네.');
    if (sp.sik >= 2) leaks.push('기분 따라 쓰는 돈 — 사고 싶으면 사고, 먹고 싶으면 먹네. 그날 기분이 통장을 정하네.');
    if (sp.gwan === 0) leaks.push('관리하지 않는 돈 — 구독, 자동결제, 할부. 새는 줄도 모르게 빠져나가네.');
    if (c.oc[c.lack] === 0) leaks.push('비어 있는 ' + lackKo + ' 기운을 채우려는 지출 — 그 기운 쪽으로 돈이 먼저 나가네.');
    if (sp.jae === 0) leaks.push('들어오는 문은 하나인데 나가는 문이 여러 개인 것 — 벌어도 손에 안 남네.');
    if (!leaks.length) leaks.push('한 번에 크게 지르는 돈 — 모아 두었다가 하루에 다 나가네.');
    while (leaks.length < 3) leaks.push('이름 붙이지 않은 지출 — 어디에 썼는지 기억나지 않는 돈이 가장 크게 새네.');
    leaks = leaks.slice(0, 3);

    out.push(ch(5, CHAPTERS.wealth[4][0], CHAPTERS.wealth[4][1],
      sumBox([
        '자네 돈은 버는 쪽에서 새는 게 아니라, 나가는 순서에서 새네.',
        '구멍은 세 곳이오. ' + leaks.map(function (x) { return x.split(' — ')[0]; }).join(', ') + '일세.',
        '셋 다 막으려 하지 말고 제일 큰 것 하나만 막게. 그것만으로 통장이 달라지네.'
      ], '3줄 요약') +
      evBadge(['재성 ' + sp.jae + '개', '식상 ' + sp.sik + '개', '비겁 ' + sp.bi + '개', '관성 ' + sp.gwan + '개']) +
      P(
        jaeWord + '일세. 재물이 많다고 통장이 두꺼운 게 아니고, 적다고 가난한 것도 아니네. 중요한 건 어느 문으로 들어와서 어느 문으로 나가느냐일세.',
        '자네는 <b>' + way + '</b> 쪽으로 돈이 들어오는 사주요. 그런데 나가는 쪽은 그 재주를 따라가지 않네. 그래서 번 만큼 남지 않소.'
      ) +
      '<p class="sub-h-note">자네 통장에서 새는 세 곳</p>' +
      doList(leaks) +
      P(
        '첫 번째 구멍부터 막게. 셋을 한꺼번에 막으면 한 달도 못 가네. 제일 큰 것 하나만 정해서 그 자리에 규칙을 하나 두게. 금액을 정하고, 그 금액을 넘으면 다음 달로 미루는 규칙이면 충분하네.',
        '두 번째는 자동으로 빠져나가는 것이네. 구독과 자동결제는 새는 게 아니라 이미 샌 것이네. 한 번만 목록을 적어 보게. 적는 것만으로 두세 개는 끊게 되네.',
        '세 번째는 사람일세. ' + (sp.bi >= 2 ? '자네는 사람에게 쓰는 돈이 크네. 그게 나쁜 게 아니라, 정해 두지 않은 게 문제요.' : '사람에게 쓰는 돈은 크지 않네. 대신 한 번에 크게 쓰는 습관이 그 자리를 대신하네.') + ' 한 달에 쓸 금액을 정해 두게. 정하지 않으면 그 자리에서 정하게 되네.'
      ) +
      P(situLine(c)) +
      '<p class="fine-note">금액은 자네 통장을 보고 정하게. 나는 자리만 짚었네. 특정 상품이나 종목을 권하지는 않네.</p>'));

    /* 06 — 버는 재주 */
    var second = sp.sik >= 2 && sp.jae >= 1 ? '만든 것을 값으로 바꾸는 힘' :
      sp.jae >= 2 ? '들어온 것을 굴리는 힘' :
        sp.in >= 2 ? '배운 것을 정리해 내놓는 힘' :
          sp.gwan >= 1 ? '맡은 자리에서 신뢰를 쌓는 힘' : '사람 사이에서 신용을 얻는 힘';
    out.push(ch(6, CHAPTERS.wealth[5][0], CHAPTERS.wealth[5][1],
      P(
        '이 사주는 <b>' + way + '</b> 쪽으로 벌어오. 그 재주를 안 쓰면 돈이 안 붙네.',
        '구조로 보면 <b>' + c.pro.gyeok.label + '</b>이고, 기운은 <b>' + c.pro.singang.level + '</b>일세. ' +
          (c.pro.singang.level.indexOf('신강') === 0 ? '기운이 센 쪽이라 스스로 밀어붙이는 일에서 돈이 나오네.' : '기운이 약한 쪽이라 혼자 다 하면 오래 못 가네. 나눠서 맡기는 자리에서 돈이 붙네.'),
        '두 번째 재주도 있네. ' + second + '일세. 이건 부업 쪽에서 쓰게 될 재주요.'
      ) +
      compatGrid([
        ['버는 재주', way],
        ['보태는 재주', second],
        ['용신', c.pro.yongsin.yongKo + ' — ' + ({ mok: '시작하는 쪽', hwa: '드러내는 쪽', to: '자리 잡는 쪽', geum: '끊고 정리하는 쪽', su: '흘려보내는 쪽' }[c.pro.yongsin.el] || '균형 잡는 쪽')],
        ['지금 대운', c.dwNow + ' · ' + c.dwNowWhat]
      ]) +
      P(
        '돈이 붙는 자리는 재성이 많은 자리가 아니라, 재성이 쓰이는 자리일세. 자네는 ' + EL_PLAIN[c.many] + '이 강하니 그 기운을 쓰는 일에서 값이 붙네.',
        (c.pro.sinsal.sal.length ? '사주에 <b>' + c.pro.sinsal.sal.slice(0, 2).map(function (x) { return x.name; }).join('·') + '</b>' + josaTail(c.pro.sinsal.sal[0].name, '이/가') + ' 박혀 있네. 이 살은 재물에서 이렇게 작동하네 — ' + (SAL_SAY[c.pro.sinsal.sal[0].name] || '그 자리에서 힘이 세게 걸리네') + '.' : '크게 걸린 살이 없네. 대신 비어 있는 ' + lackKo + ' 자리가 자네 돈의 성격을 정하네.') +
          ' 이 자리가 나쁜 게 아니라, 여기서 결정을 빨리 하면 새고 늦게 하면 남네.'
      ) +
      '<p class="fine-note">재성·식상·관성 개수는 여덟 글자에서 센 값일세. 같은 사주라도 하는 일에 따라 값이 달라지네.</p>'));

    /* 07 — 돈이 들어오는 달 */
    out.push(ch(7, CHAPTERS.wealth[6][0], CHAPTERS.wealth[6][1],
      tl([{ when: '지금 ~ ' + md(hold), what: '버티는 구간일세. 큰 결제와 새 지출은 여기까지 미루게', key: false }].concat(
        gates.map(function (g) {
          return {
            when: ym(g.d) + ' · ' + g.p.han,
            what: g.rank === 1 ? '가장 크게 열리는 달일세. 들어온 것을 이달에 묶어 두게'
              : g.rank === 2 ? '두 번째 문일세. 새 수입을 시작하기에 좋은 달이오'
                : '방향이 갈리는 달일세. 여기서 새면 다음 문까지 메우게 되네',
            key: g.rank <= 2
          };
        })
      )) +
      P(
        '문이 열리는 달을 간지로 짚은 이유가 있네. ' + ym(c.g1) + '은 <b>' + c.win.g1p.han + '월</b>이고, 그 기운이 일지에 ' +
          ((c.win.g1p.hit.hap || []).length ? '합으로 걸리네' : '기운으로 들어오네') + '. 이 달의 십성은 <b>' + c.win.g1p.sipseong + '</b>일세.',
        '돈은 달마다 다르게 오네. 같은 돈도 열린 달에 들어오면 남고, 닫힌 달에 들어오면 그 자리에서 나가네.',
        '그래서 큰 결정은 달을 보고 하게. 계약, 결제, 새 일 시작 — 이 셋은 열린 달로 미루면 결과가 다르네.'
      ) +
      '<p class="sub-h-note">열두 달 흐름</p>' +
      monthBars(c, { plain: true, cap: '막대가 긴 달에 돈이 도네. 아래 숫자가 월일세.' }) +
      P(
        '조심할 달은 <b>' + ym(hold) + '</b>이네. 나쁜 달이 아니라, 결정을 미루면 오히려 남는 달이네.',
        '자네 사주는 한 번에 크게 들어오는 쪽이 아니네. 작게 여러 번 들어와서 통장에 남는 쪽이네. 그래서 들어온 달에 쓰지 않는 것이 제일 중요하네.'
      )));

    /* 08 — 크게 잃는 자리 */
    out.push(ch(8, CHAPTERS.wealth[7][0], CHAPTERS.wealth[7][1],
      doList([
        '보증은 서지 말게. 자네 사주는 사람에게 먼저 미안해하는 쪽이라, 보증을 서고 나서 혼자 갚게 되네.',
        '동업은 문서로 하게. 말로 한 약속은 자네 기억에만 남고, 그 기억이 자네를 가난하게 만드네.',
        '한 곳에 전부 걸지 말게. ' + (sp.sik >= 2 ? '새 일이 많아 보여도 한 번에 다 걸면 한 번에 잃네.' : '이 사주는 한 우물이라, 그 우물이 마르면 답이 없네.')
      ], true) +
      P(
        '크게 잃는 자리는 대개 사람과 계약 사이에 있네. 시장이 아니라 자네 성격에서 나오네.',
        (sp.bi >= 2 ? '비겁이 ' + sp.bi + '개라 사람에게 쓰는 돈이 크네. 이익이 얼마인지보다, 잃으면 얼마인지를 먼저 적어 보게.' : '비겁이 많지는 않네. 대신 결정을 혼자 하니 확인할 사람이 없네. 한 사람에게는 미리 말하게.') +
          ' 이게 자네한테는 제일 값싼 보험이네.',
        '그리고 남의 돈 이야기에 끼어들지 말게. 자네는 남의 판에 들어가서 돈을 잃는 사주가 아니고, 남의 말을 듣고 자기 판을 흔드는 사주일세.'
      ) +
      '<p class="fine-note">특정 종목·상품을 권하지 않네. 잃지 않는 선을 짚는 것까지가 내 일이네.</p>'));

    /* 09 — 두 번째 통장 */
    out.push(ch(9, CHAPTERS.wealth[8][0], CHAPTERS.wealth[8][1],
      P(
        '두 번째 통장은 재주에서 나오네. 새로 배우는 게 아니라, 이미 하는 것을 파는 일이오.',
        '자네 재주는 <b>' + way + '</b> 쪽일세. 이걸 직장 밖에서도 한 번 써 보게. 큰일이 아니라, 한 달에 한 번 값이 붙는지 확인하는 것부터일세.',
        '부업은 생활을 갈아 넣는 일이 아니네. 남는 시간에 하는 일이어야 오래 가네.'
      ) +
      compatGrid([
        ['재주', way],
        ['쓸 기운', c.pro.yongsin.yongKo],
        ['한 달에 확인할 것', '값이 붙었는지 · 시간이 남았는지'],
        ['접을 기준', '세 달 해도 통장이 그대로면 접게']
      ]) +
      P(
        '자네 사주에 맞는 두 번째 통장은 세 가지 중 하나일세. ' +
          (sp.sik >= 2 ? '만들어서 파는 것 — 손으로 만들든 글로 쓰든, 자네가 만든 것에 값이 붙는 일이오.'
            : sp.gwan >= 1 ? '맡아서 하는 것 — 남의 일을 대신 정리해 주고 값을 받는 일이오.'
              : sp.in >= 2 ? '가르치는 것 — 아는 것을 정리해서 알려 주는 일이오.'
                : '사고파는 것 — 중간에서 이어 주고 남기는 일이오.') +
          ' 이 셋은 자네 사주에서 돈이 새지 않는 쪽이네.',
        '시작할 때는 <b>' + ym(c.g2) + '</b>을 넘기지 말게. 그 뒤에 시작하면 생활이 먼저 흔들리네.',
        '부업으로 번 돈은 첫 석 달은 쓰지 말고 따로 두게. 그 돈이 세 번째 통장이 되면, 그때부터는 일이 아니라 재주가 되네.'
      ) +
      '<p class="fine-note">부업은 세금과 시간을 함께 쓰는 일일세. 시작 전에 한 달 시간표를 적어 보게.</p>'));

    /* 10 — 사람에게 쓰는 돈 */
    out.push(ch(10, CHAPTERS.wealth[9][0], CHAPTERS.wealth[9][1],
      sumBox([
        '자네는 사람에게 쓰는 돈이 ' + (sp.bi >= 2 ? '큰 쪽' : '크지 않은 쪽') + '일세. 문제는 크기가 아니라 정해 두지 않은 것이네.',
        '한 달에 쓸 금액을 정해 두게. 정하지 않으면 그 사람이 정하게 되네.',
        '빌려주는 돈은 선물로 보내게. 돌아올 기대를 붙이면 관계까지 새네.'
      ], '3줄 요약') +
      P(
        '비겁은 사람이고, 재성은 돈일세. 비겁이 재성을 누르면 사람 때문에 돈이 나가고, 재성이 비겁을 쓰면 사람으로 돈을 벌게 되네.',
        '자네는 비겁이 <b>' + sp.bi + '개</b>, 재성이 <b>' + sp.jae + '개</b>일세. ' +
          (sp.bi > sp.jae ? '사람이 돈보다 앞서네. 그래서 정이 먼저 가고 계산이 늦네. 이건 좋은 성격인데, 통장에는 안 좋네.'
            : sp.jae > sp.bi ? '돈이 사람보다 앞서네. 그래서 사람을 셈으로 보게 되네. 이건 통장에는 좋은데, 관계에서 값이 붙네.'
              : '사람과 돈이 비슷하게 걸려 있네. 그래서 사람과 돈을 같이 잃는 자리가 생기네.') +
          ' 어느 쪽이든, 정해 두면 새지 않네.',
        '가족에게 쓰는 돈은 정해 두기 어렵네. 그래도 금액을 정해 두게. 정하지 않으면 자네가 제일 뒤에 서게 되네.'
      ) +
      doList([
        '한 달 사람 몫을 정하고, 그 돈은 따로 두게',
        '빌려줄 때는 잊을 수 있는 금액만 빌려주게',
        '밥값은 번갈아 내게. 한 번 정하면 그게 규칙이 되네'
      ])));

    /* 11 — 10년 대운 */
    out.push(ch(11, CHAPTERS.wealth[10][0], CHAPTERS.wealth[10][1],
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 성향이 같네. 바뀌는 건 판이 아니라 자네 하는 일이네)' : ' (지금 판과 성향이 다르네. 사람 보는 눈도 함께 바뀌네)'), key: false }
      ]) +
      P(
        '지금 판은 <b>' + c.dwNow + '</b>일세. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열리네. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 버는 방식도 바뀌네. 그때까지는 새 일보다 쥔 것을 지키게. 지금 판에서 벌어 놓은 것이 다음 판의 밑천이 되네.'
      ) +
      P(
        '대운은 돈을 갑자기 불려 주지 않네. 다만 어느 쪽으로 가면 값이 붙는지를 바꿔 주네.',
        '다음 판에 옮길 사람과 옮기지 않을 사람을 지금 정해 두게. 사람을 정리하는 것이 돈을 정리하는 것보다 먼저일세.'
      )));

    /* 12 — 마지막 한마디 */
    out.push(ch(12, CHAPTERS.wealth[11][0], CHAPTERS.wealth[11][1],
      P(
        endLine(c),
        ym(c.g1) + '에 문이 열리네. 다만 문 앞에 설 사람은 자네가 정하게.',
        ym(hold) + ' 무렵에는 큰 결제를 하지 말게. 그달은 벌기보다 메우는 달일세.'
      ) +
      '<p class="closing">' + '여기까지가 내가 잰 전부일세. 남은 것은 자네가 통장을 여는 일이네.' + '</p>'));

    return out;
  }

  function qKind(q) {
    var s = String(q || '');
    if (/속마음|본심/.test(s)) return 'mind';
    if (/새 ?사람|다른 사람|소개|어떤 사람|누구/.test(s)) return 'new';
    if (/돈|재물|수입|매출|이직|취업|월급|통장|사업/.test(s)) return 'money';
    if (/언제|몇\s?월|몇\s?년|시기|달쯤|때쯤/.test(s)) return 'when';
    if (/연락|문자|카톡|전화|답장|만나|재회/.test(s)) return 'contact';
    if (/먼저|내가|다가|고백/.test(s)) return 'first';
    return 'default';
  }
  function qBasis(c) {
    var g = c.win.g1p, hit = g.hit;
    var all = hit.hap.concat(hit.chung, hit.other).map(function (x) { return x.kind; });
    var u = [];
    all.forEach(function (k) { if (u.indexOf(k) < 0) u.push(k); });
    return '근거 · ' + ym(c.win.g1) + ' ' + g.han + '월' +
      (u.length ? ' (' + u.slice(0, 2).join('·') + ')' : ' (걸리는 자리 없음)') +
      ' · ' + g.sipseong + ' 자리 · ' + c.pro.gyeok.label + ' · 용신 ' + c.pro.yongsin.yongKo +
      (c.pro.unseong && unseongAt(c, '일지') ? ' · 일지 ' + unseongAt(c, '일지').name + '(' + (UNSEONG_HAN[unseongAt(c, '일지').name] || '') + ')' : '');
  }

  function qaCore(c) {
    var raw = String(c.question || '').trim();
    var q = raw || c.prod.defaultQ;
    var k = qKind(q), g1 = ym(c.g1) + ' 중순', menu = c.menu, withP = c.hasPartner;
    var A = {
      reunion: {
        when: g1 + '. 그 전에 보내는 연락은 확인 욕구로 읽힙니다. 기다리십시오.',
        contact: '옵니다. 다만 본인이 보내지 않을 때 옵니다. 답은 두 줄을 넘기지 마십시오.',
        new: '있습니다. 다만 그 사람을 정리한 뒤에 보입니다. 순서를 바꾸면 또 같은 자리입니다.',
        first: '본인이 먼저 하십시오. 다만 명분으로만. 보고 싶었다는 말로 시작하면 거기서 끝납니다.',
        default: '지금은 보내지 마십시오. 이 사주에서 연락은 문이 열리는 달에, 물어볼 것 하나로 시작해야 합니다.'
      },
      destiny: {
        when: g1 + '. 그 달에 자리 하나는 나가야 의미가 있습니다.',
        contact: g1 + '에 사람이 붙습니다. 먼저 다가오는 쪽이 아닙니다. 상대는 두 번째 만남에 반합니다.',
        new: '첫 만남에 별로였던 사람입니다. 두 번째에 반합니다.',
        first: '먼저 다가가면 붙지 않습니다. 이 사주는 알아보는 쪽이 늦습니다.',
        default: '인연은 ' + g1 + '입니다. 지금은 정리하는 쪽이 빠릅니다.'
      },
      love: {
        when: g1 + '. 그 달에 한 번 불편한 이야기를 꺼내요. 피하면 여섯 달 뒤에 더 크게 와요.',
        contact: '온도는 당신 쪽이 더 뜨거워요. 문제는 그 차이를 말하지 않은 거예요.',
        new: '지금 이 사람이 답이에요. 새 사람은 그다음 문제죠.',
        first: '먼저 말해요. 다투기 전에요. 다툰 뒤에는 같은 말도 비난으로 들리니까.',
        mind: '이 사람은 말을 아끼는 쪽이에요. 마음이 없는 게 아니라, 확인이 될 때 움직여요.',
        default: '이 사람은 진지해요. 말을 아끼는 거지, 마음이 없는 게 아니에요.'
      },
      newyear: {
        when: g1 + '이 문입니다. 그 달에 시작한 것이 연말까지 갑니다.',
        contact: '2027년에 사람은 ' + ym(c.g2) + ' 무렵입니다. 정해지는 해가 아니라 들어오는 해입니다.',
        new: '새 사람은 ' + ym(c.g2) + '입니다. 다만 그 해 사람은 빨리 뜨거워지고 빨리 식습니다.',
        money: '돈은 ' + ym(c.g1) + '에 들어옵니다. 크게 한 번이 아니라 작게 여러 번입니다. 7월과 8월에 나가는 것은 유지비입니다.',
        default: '2027년은 받는 해입니다. 받은 것을 어디에 둘지가 전부입니다.'
      },
      match: {
        when: ym(c.g3) + '까지가 승부입니다. 그 전에 생활의 이야기를 꺼내십시오.',
        contact: '부딪히는 것은 내용이 아니라 순서입니다. 본인이 확인을 먼저 원합니다.',
        new: '지금 이 사람이 답입니다. 다른 사람은 그다음입니다.',
        first: '말하십시오. 다투기 전에. 그 한 번이 관계를 반년 늘립니다.',
        default: '점수보다 부딪히는 순서가 답입니다. 그것을 말할 수 있으면 이 관계는 살아납니다.'
      },
      relation: {
        when: g1 + ' 무렵에 사람의 문이 열려요. 그때는 자리에 나가 계셔야 해요.',
        contact: '그 사람이 먼저 연락하기보다, 당신 쪽에서 한 번 더 다정하게 물어봐 주세요. 두 번까지는 괜찮아요.',
        new: '새로 다가올 사람은 첫인상이 무난한 쪽이에요. 두 번째 만남에서 결이 보인답니다.',
        first: '먼저 말을 거셔도 좋아요. 다만 사실만, 짧게요. 감정은 그다음에 꺼내세요.',
        mind: '그 사람 속내는 말로 다 하지 않아요. 태도로 나오는 것을 읽으시면 돼요.',
        default: '사람은 고르는 것보다 곁에 두고 비추는 일이 먼저예요. 지금 그 사람을 조금 더 지켜봐 주세요.'
      }
    };
    var bank = A[menu] || A.reunion;
    /* 솔로로 골라 상대 원국이 없을 때의 연애운 답 — 상대가 있는 문장을 쓰지 않는다 */
    if (menu === 'love' && !withP) {
      bank = {
        when: g1 + '. 그 달에 자리 하나는 나가야 의미가 있어요.',
        contact: '연락을 기다리는 사람은 없어요. 먼저 다가오는 사람이 있는데, 그 사람을 못 알아보는 게 문제죠.',
        new: '첫 만남에 별로였던 사람이에요. 두 번째에 반해요.',
        first: '먼저 다가가도 돼요. 다만 한 번만요. 두 번부터는 상대가 편해져요.',
        mind: '그 사람 마음은 상대 원국 없이 단정하지 않을게요. 다만 이 사주는 좋아하면 눈빛이 먼저 가는 쪽이라, 그 사람도 이미 봤을걸요.',
        default: '인연은 ' + g1 + '이에요. 지금은 마음의 자리를 비워 두는 게 먼저예요.'
      };
    }
    if (k === 'money' && !bank.money) {
      return {
        q: q, hasQ: !!raw,
        line: '돈은 이 상품에서 보지 않습니다. 05장부터는 이 사람에 대한 이야기입니다. 돈은 2027 신년운세에서 짚어 드리겠습니다.'
      };
    }
    var line = bank[k] || bank['default'];
    if (!withP && (menu === 'love' || menu === 'match') && /먼저|다가/.test(k)) {
      line = '상대의 속은 보지 않았습니다. 본인 쪽만 보면 지금은 묻지 말고 기다리는 편이 낫습니다.';
    }
    return { q: q, hasQ: !!raw, line: line };
  }
  function questionAnswer(c) {
    var r = qaCore(c);
    r.basis = qBasis(c);
    return r;
  }

  /* ---------------------------------------------------------
     14. 마지막 한마디 — 상품(전담 선생)별
     --------------------------------------------------------- */
  var END_LINE = {
    reunion: [
      '그 사람이 오지 않은 것이 아니라, 아직 문 앞에 서 있는 것입니다. 문을 두드리는 일은 본인이 정하십시오.',
      '재회는 다시 사랑하는 일이 아니라, 처음으로 제대로 말해 보는 일입니다.',
      '원하는 것이 그 사람인지, 그때의 본인인지 먼저 갈라야 합니다. 그 갈림이 답을 정합니다.',
      '기다리는 것은 전략이 아닙니다. 정하는 것이 전략입니다.',
      '그 사람이 본인을 모르는 것이 아니라, 본인도 본인을 모르고 있는 것입니다.'
    ],
    destiny: [
      '인연은 찾으러 가는 것이 아니라, 본인이 움직일 때 문 앞에 서는 것입니다.',
      '사람은 늦게 오는 것이 아니라, 알아보는 쪽이 늦은 것입니다.',
      '첫눈에 반하지 않는 사람이 오래 갑니다. 두 번째 만남에서 정해집니다.',
      '기다리는 동안에도 자리에 나가야 인연이 본인을 알아봅니다.',
      '붉은 실은 끊어진 것이 아니라, 아직 가 보지 않은 자리에 놓여 있습니다.'
    ],
    love: [
      '이 사람이 답인지, 그냥 오래 붙어 있어서인지 — 한 번은 갈라 봐요.',
      '말하면 잃을까 봐 참았던 그 말… 이번엔 꺼내도 돼요.',
      '끝까지 가는 건 감정의 크기가 아니라, 불편한 걸 말할 수 있는지예요.',
      '온도가 다른 건 문제가 아니에요. 그 차이를 말하지 않은 게 문제죠.',
      '한 번은 정면으로 물어봐요. 눈을 피하지 말고요. 그 답이 관계를 정리해 줄 거예요.'
    ],
    newyear: [
      '올해는 뭐가 오느냐보다 뭐를 남기느냐로 갈려요.',
      '문이 열리는 달은 정해져 있어요. 그때 어디에 있느냐가 답이에요.',
      '한 번에 크게 오는 해가 아니에요. 작게 여러 번 와서 합쳐져요.',
      '조심할 달은 나쁜 달이 아니라 결정을 미루는 달이에요.',
      '받은 걸 어디에 둘지가 한 해의 값을 정해요.'
    ],
    match: [
      '점수 높다고 좋은 궁합 아니야. 어디서 부딪히는지가 답이야.',
      '싸우는 건 내용이 아니라 순서야. 그거만 말할 수 있어도 반년이 달라져.',
      '궁합은 맞는지가 아니라, 어긋난 걸 말할 수 있는지로 정해져.',
      '같은 말도 순서가 다르면 싸움이 돼. 그게 둘의 결이야.',
      '한 번은 정면으로 물어봐. 그 대답이 둘을 정해.'
    ],
    wealth: [
      '돈은 버는 재주보다 막는 재주가 먼저일세.',
      '버는 문은 정해져 있네. 문제는 그 문 앞에 서 있느냐일세.',
      '큰돈은 한 번에 오지 않네. 작게 여러 번 와서 통장에 남는 것이 큰돈이오.',
      '남에게 쓰는 돈도 정해 두면 재주가 되네. 안 정하면 그냥 새네.',
      '자네 통장을 여는 일은 내가 못 하네. 오늘 한 번만 열어 보게.'
    ],
    relation: [
      '사람을 고르는 눈보다, 곁에 둔 사람을 오래 비추는 마음이 인덕이에요.',
      '당신을 살리는 사람은 멀리 있지 않아요. 말 한 번 더 들어 주는 사람이 곁에 있어요.',
      '구설은 막는 게 아니라, 말을 한 박자 늦추는 데서 줄어든답니다.',
      '빈 자리를 채워 주는 사람보다, 내 마음을 지켜 주는 사람이 오래 남아요.',
      '귀인은 찾아다니는 게 아니에요. 당신이 말을 잘 들어 주면 그 자리에 와요.'
    ]
  };
  function endLine(c) {
    var arr = END_LINE[c.menu] || END_LINE.reunion;
    return pick(arr, c.seed + 9);
  }

  /* ---------------------------------------------------------
     15. 오늘의 한 줄 (중립 나레이션)
     --------------------------------------------------------- */
  var DAILY = {
    greet: '오늘은 이 한 줄만 가져가십시오.',
    sub: '날짜로 뽑는 문장입니다. 같은 날은 같은 한 줄, 자정이 지나면 바뀝니다.',
    fine: '이 문장은 사주를 보지 않고 뽑은 것입니다. 사주로 본 결과는 따로 있습니다.',
    lines: [
      '오늘은 먼저 말하지 마십시오. 듣는 쪽에 답이 있습니다.',
      '오늘 마음이 급해지면 달력부터 보십시오. 아직 문이 열리지 않았습니다.',
      '오늘은 참은 것을 한 번 꺼내 보십시오. 짧게 말하는 것이 요령입니다.',
      '오늘 들어온 돈은 묶어 두십시오. 이 사주는 지키는 쪽에서 남습니다.',
      '오늘은 새로 시작하기보다 하던 것을 마무리하십시오.',
      '오늘 스치는 사람에게 한 번 더 웃어 보십시오. 인연은 그 자리에서 시작됩니다.',
      '오늘은 결론을 미루십시오. 미루는 것도 결정입니다.',
      '오늘은 확인을 요구하지 말고 한 번 기다려 보십시오.',
      '오늘은 말을 짧게 하십시오. 길어지면 새는 자리가 생깁니다.',
      '오늘은 정리하십시오. 사람이 아니라 마음의 순서를.',
      '오늘은 고마운 것을 말로 하십시오. 가장 부족한 것이 그것입니다.',
      '오늘은 오래된 인연에게서 소식이 올 수 있습니다. 반갑게 받으십시오.'
    ]
  };

  /* ---------------------------------------------------------
     16. 나레이션 묶음
     --------------------------------------------------------- */
  function narr(c) {
    var t = (c && c.tone) || EXPERTS.reunion;
    return {
      loadingCap: t.loadingCap || COMMON_NARR.chartLegend,
      loadingSteps: t.loadingSteps || ['생년월일 확인', '천간·지지 배치', '오행 세기', '대운·신살'],
      chartLegend: COMMON_NARR.chartLegend,
      jeolNote: COMMON_NARR.jeolNote,
      dailyGreet: t.dailyGreet || COMMON_NARR.dailyGreet,
      dailySub: COMMON_NARR.dailySub,
      dailyFine: COMMON_NARR.dailyFine,
      lack: LACK_SAY
    };
  }

  /* ---------------------------------------------------------
     18. v9 — 장별 3줄 요약 · 근거 배지 · 비주얼 주입 · 스낵
     --------------------------------------------------------- */
  var SUM3 = {
    reunion: {
      5: ['연락은 "보고 싶었다"가 아니라 "물어볼 게 있다"로 여십시오. 그게 유일하게 열리는 문입니다.',
        '첫 대화는 두 문장에 질문 하나. 감정은 세 번째 대화부터입니다.',
        '만남은 본인이 정하지 말고 날짜 두 개만 던지십시오. 고르는 쪽이 오게 됩니다.'],
      6: ['그 사람이 연락을 못 하는 건 마음이 없어서가 아니라, 확인이 안 됐기 때문입니다.',
        '안부부터 물으면 확인 요구로 들립니다. 답할 수 있는 것부터 꺼내십시오.',
        '본인이 원하는 게 그 사람인지, 그때의 본인인지 먼저 갈라야 합니다.'],
      7: ['문이 열리는 달은 정해져 있습니다. 그 전에 보내는 연락은 전부 확인 욕구로 읽힙니다.',
        '가장 센 문은 {{g1}}, 두 번째는 {{g2}}, 방향이 갈리는 달은 {{g3}}입니다.',
        '세 번째 문까지 반응이 없으면 기다리지 마십시오. 그 문은 기다리는 사람에게 열리지 않습니다.'],
      8: ['두 번째 이별은 같은 이유로 옵니다. 감정이 식어서가 아니라, 처음에 못 한 말을 여전히 못 해서입니다.',
        '다시 만나면 석 달째에 같은 문제가 보입니다. 그때 말하면 이번엔 다릅니다.',
        '다툰 뒤 설명하기, 확인 요구하기, 나중에 몰아서 꺼내기 — 이 셋 중 하나만 바꾸십시오.'],
      9: ['연락은 하는데 만남을 계속 미루는 쪽은 미련이 아니라 심심함입니다.',
        '본인이 보낸 뒤에만 대화가 이어지면, 그건 관계가 아니라 반응을 원하는 것입니다.',
        '정리는 감정이 아니라 순서입니다. 하루에서 그 사람 몫을 비워 두지 마십시오.'],
      10: ['첫 문장의 조건은 셋입니다. 답할 이유가 있고, 감정이 없고, 부담이 없어야 합니다.',
        '보내는 시각은 평일 오후가 좋습니다. 밤에 보내면 다음 날의 답은 반 발 물러선 답입니다.',
        '답이 와도 세 문장을 넘기지 마십시오. 길어지면 본인 마음이 다 읽힙니다.'],
      11: ['대운은 사람을 바꾸지 않습니다. 같은 사람을 다르게 보게 만듭니다.',
        '지금 판에서 할 일은 판을 바꾸는 게 아니라, 이 판에서 버티는 법을 익히는 것입니다.',
        '다음 판이 열리면 사람을 보는 눈도 바뀝니다. 그때 그 사람을 다시 볼 수 있는지는 달이 답합니다.'],
      12: ['{{g1}}에 문이 열립니다. 다만 문 앞에 설 사람은 본인이 정합니다.',
        '재회는 다시 사랑하는 일이 아니라, 처음으로 제대로 말해 보는 일입니다.',
        '{{bad}} 무렵의 밤에는 아무것도 보내지 마십시오.']
    },
    destiny: {
      5: ['인연은 사람보다 때가 먼저 옵니다. 문이 열린 달에 자리에 나가지 않으면 옆 사람에게 갑니다.',
        '가장 센 달은 {{g1}}, 두 번째는 {{g2}}입니다. 이 두 달만 달력에 표시하십시오.',
        '나머지 달은 채우는 달입니다. 조급해지면 그달을 놓칩니다.'],
      6: ['끌리는 사람의 결은 본인에게 비어 있는 기운이 정합니다.',
        '편안함과 사랑은 다릅니다. 빈자리를 채워 주는 사람과 오래 갈 사람은 다를 수 있습니다.',
        '그래서 첫 만남의 설렘보다 두 번째 만남의 편안함을 보십시오.'],
      7: ['아직 정리가 안 된 사람, 확인만 원하는 사람, 말보다 약속이 앞서는 사람입니다.',
        '이 셋은 본인이 노력해서 바뀌지 않습니다. 기다리면 본인만 마릅니다.',
        '피하는 기준은 마음이 아니라 생활입니다. 돈·시간·가족 이야기를 꺼내 보십시오.'],
      8: ['석 달이면 갈립니다. 그 안에 불편한 이야기를 한 번도 못 하면 오래 가지 않습니다.',
        '오래 가는 인연은 대화가 편한 사람이 아니라, 불편한 말을 해도 관계가 남는 사람입니다.',
        '두 사람의 첫 갈등이 언제, 무엇이었는지 기억해 두십시오. 그게 이 관계의 답입니다.'],
      9: ['결혼은 감정의 크기가 아니라 생활의 합이 맞을 때 갑니다.',
        '부모·돈·거주지, 이 세 가지가 말이 되면 나머지는 따라옵니다.',
        '그 이야기를 피하면 관계는 편해지고, 대신 결정이 늦어집니다.'],
      10: ['인연은 찾으러 가는 것이 아니라, 본인이 움직일 때 문 앞에 서는 것입니다.',
        '{{g1}}에 자리 하나는 나가십시오. 그게 이 사주의 유일한 요령입니다.',
        '알아보는 데 시간이 걸리는 사주입니다. 첫 만남의 판단은 버리십시오.']
    },
    love: {
      5: ['그 사람이 말하지 않는 건 마음이 없어서가 아니라, 말의 순서를 기다리기 때문이에요.',
        '당신도 같은 방식이죠. 그래서 둘이 조용히 서로를 기다려요.',
        '한 번은 짧게, 다투기 전에 말해요. 그게 이 관계의 유일한 열쇠예요.'],
      6: ['지금 두 사람의 온도는 같지 않아요. 문제는 그 차이를 말하지 않은 거예요.',
        '온도가 다른 건 괜찮아요. 온도를 말로 맞추지 않는 게 문제죠.',
        '서로의 빈자리를 채우면 오래 가요. 확인을 요구하는 순간 그 자리가 비어 버려요.'],
      7: ['관계가 뒤집히는 때는 다툼이 아니라, 말하지 않은 게 쌓였을 때예요.',
        '그 전에 한 번 불편한 말을 꺼내면 방향이 바뀌어요.',
        '{{g1}} 무렵이 그때예요. 그달에 피하면 여섯 달 뒤에 더 크게 와요.'],
      8: ['끝까지 가는 건 감정의 크기가 아니라, 불편한 걸 말할 수 있는지예요.',
        '이 사람은 진지해요. 말을 아끼는 거지, 마음이 없는 게 아니에요.',
        '가능성은 있어요. 다만 당신이 먼저 확인을 요구하면 그 가능성이 닫혀요.'],
      9: ['바꾸는 말은 사과가 아니라 인정이에요. 짐작했다는 걸 인정하는 한 문장이면 돼요.',
        '길게 말하지 말고, 한 문장과 질문 하나만요.',
        '말한 뒤에 답을 재촉하지 마세요. 이 사주는 재촉에서 닫혀요.'],
      10: ['이 사람이 답인지, 지금 이 관계가 편해서인지 — 먼저 갈라 봐요.',
        '말하면 잃을까 봐 참았던 것… 그게 여기까지 데려왔어요. 이번엔 말해요.',
        '온도가 다른 게 문제가 아니라, 그 차이를 말로 하지 않은 게 문제예요.']
    },
    newyear: {
      5: ['2027년은 받는 해입니다. 받은 것을 어디에 둘지가 전부입니다.',
        '크게 한 번 들어오는 해가 아니라, 작게 여러 번 와서 합쳐지는 해입니다.',
        '그래서 큰 결정보다 작은 정리가 남습니다.'],
      6: ['1월은 조용한 달입니다. 벌이려 하면 새기만 합니다.',
        '2월에 사람이 움직입니다. 이때 만든 약속이 연말까지 갑니다.',
        '두 달 모두 큰 결제는 미루는 편이 낫습니다.'],
      7: ['3월은 판이 한 번 흔들립니다. 하던 일이 흔들리면 그건 자리 이동입니다.',
        '4월에 움직이십시오. 미루면 다음 문은 6월입니다.',
        '이 두 달에 만난 사람은 오래 갑니다. 인사를 소홀히 하지 마십시오.'],
      8: ['5월은 사람이 정리되는 달입니다. 안 맞는 인연이 이때 떨어집니다.',
        '6월에 돈의 문이 한 번 열립니다. 크지 않지만 확실합니다.',
        '정리된 자리를 급히 채우지 마십시오. 7월까지 비워 두는 편이 낫습니다.'],
      9: ['7월은 돈이 도는 달이고, 8월은 새는 달입니다.',
        '들어온 것을 8월 전에 묶어 두십시오. 이 시기의 지출은 대개 유지비입니다.',
        '이 두 달에 계약이나 결제를 하면 한 번 더 확인하십시오.'],
      10: ['9월에 판이 한 번 바뀝니다. 일이든 사람이든 자리가 달라집니다.',
        '10월은 그 변화를 정리하는 달입니다. 서두르면 두 번 일합니다.',
        '이때 들어온 제안은 재고 보십시오. 오늘의 속도가 한 해를 정하지 않습니다.'],
      11: ['11월은 조용하고, 12월에 다음 해의 씨앗이 들어옵니다.',
        '연말에 만난 사람이 다음 해까지 남습니다. 인사를 소홀히 하지 마십시오.',
        '올해 받은 것을 정리해 두면 내년이 가볍습니다.'],
      12: ['2027년 가장 좋은 달은 {{g1}}, 조심할 달은 {{badm}}입니다.',
        '돈은 {{g1}}에 들어오고, 8월에 새기 쉽습니다.',
        '사람은 {{g2}}에 정해집니다. 그달에 자리를 만들면 실제로 이어집니다.']
    },
    match: {
      5: ['두 사람이 부딪히는 것은 내용이 아니라 순서입니다.',
        '같은 말을 해도 먼저냐 나중이냐에서 싸움이 됩니다.',
        '해결책은 참는 것이 아니라, 순서를 말로 정하는 것입니다.'],
      6: ['궁합 점수는 어디서 부딪히는지의 요약입니다. 점수보다 자리를 보십시오.',
        '두 사람 사이에 끌림 {{pull}}쌍, 부딪힘 {{clash}}쌍입니다.',
        '빈자리를 서로 채우면 오래 가고, 같은 자리로 겹치면 한쪽이 지칩니다.'],
      7: ['두 사람 다 말하지 않고 넘기는 것이 있습니다. 그게 쌓여서 부딪힘이 됩니다.',
        '본인이 숨기는 것과 상대가 숨기는 것은 서로 다릅니다. 그래서 서로를 오해합니다.',
        '한 번은 그 이야기를 꺼내야 합니다. 꺼내지 않으면 같은 자리에서 또 넘어집니다.'],
      8: ['궁합은 마음이 아니라 생활에서 갈립니다. 돈·시간·가족입니다.',
        '이 두 사람은 속도가 다릅니다. 시간을 맞추는 규칙 하나를 정하십시오.',
        '같이 쓰는 돈의 항목을 정해 두면 갈등이 절반으로 줄어듭니다.'],
      9: ['갈 수 있습니다. 다만 두 사람 모두 확인이 늦습니다.',
        '결정이 늦는 이유는 마음이 아니라 순서입니다.',
        '{{g3}}까지가 승부입니다. 그 전에 생활의 이야기를 꺼내십시오.'],
      10: ['점수가 높다고 좋은 궁합이 아닙니다. 어디서 부딪히는지가 답입니다.',
        '싸우는 것은 내용이 아니라 순서입니다. 그 순서만 말할 수 있어도 반년이 달라집니다.',
        '한 번은 정면으로 물어보십시오. 그 대답이 두 사람을 정합니다.']
    },
    wealth: {
      5: ['자네 돈은 버는 쪽에서 새는 게 아니라, 나가는 순서에서 새네.',
        '구멍은 세 곳이오. 사람에게 쓰는 돈, 기분 따라 쓰는 돈, 새는 줄 모르는 자동결제일세.',
        '셋 다 막으려 하지 말고 제일 큰 것 하나만 막게. 그것만으로 통장이 달라지네.'],
      6: ['이 사주는 {{way}} 쪽으로 벌어오. 그 재주를 안 쓰면 돈이 안 붙네.',
        '버는 재주는 바꾸기 어렵네. 대신 어느 자리에서 쓰느냐는 바꿀 수 있소.',
        '지금 하는 일에서 이 재주를 한 번만 꺼내 보게. 그게 두 번째 통장의 씨앗일세.'],
      7: ['문이 열리는 달은 {{g1}}, 그다음은 {{g2}}일세.',
        '나가는 달은 {{badm}}이오. 그달에 큰 결제를 몰아넣지 마시오.',
        '들어오는 달에 모으고, 나가는 달에 버티면 한 해가 남네.'],
      8: ['크게 잃는 자리는 대개 사람과 계약 사이에 있네.',
        '보증, 동업, 말로만 한 약속 — 이 셋이 자네 사주에서 제일 위험하오.',
        '이익이 얼마인지보다, 잃으면 얼마인지를 먼저 적어 보게.'],
      9: ['두 번째 통장은 재주에서 나오네. 새로 배우는 게 아니라, 이미 하는 것을 파는 일이오.',
        '한 달에 한 번만 돈이 되는지 확인하게. 안 되면 접게.',
        '부업은 생활을 갈아 넣는 일이 아니네. 남는 시간에 하는 일이어야 오래 가네.'],
      10: ['자네는 사람에게 쓰는 돈이 크네. 그게 나쁜 게 아니라, 정해 두지 않은 게 문제요.',
        '한 달에 쓸 금액을 정해 두게. 정하지 않으면 그 사람이 정하네.',
        '빌려주는 돈은 선물로 보내게. 돌아올 기대를 붙이면 관계까지 새네.'],
      11: ['지금 판은 {{dwNow}}, 다음 판은 {{dwNextAge}}세 {{dwNext}}일세.',
        '판이 바뀌면 버는 방식도 바뀌네. 그때까지는 새 일보다 쥔 것을 지키게.',
        '다음 판에 옮길 사람과 옮기지 않을 사람을 지금 정해 두게.'],
      12: ['{{g1}}에 문이 열리네. 다만 문 앞에 설 사람은 자네가 정하게.',
        '돈은 버는 재주보다 막는 재주가 먼저일세.',
        '{{bad}} 무렵에는 큰 결제를 하지 마시오.']
    },
    relation: {
      5: ['당신에게 득이 되는 사람은, 당신이 말을 꺼내기 전에 먼저 물어봐 주는 사람이에요.',
        '마음을 깎는 사람은 다정함을 당연하게 여기고, 당신의 말을 다른 곳에 옮기는 사람이에요.',
        '셋 다 고르려 하지 마시고, 제일 힘 드는 한 사람과의 거리부터 조절해 보세요.'],
      6: ['인덕은 사람이 많아서 생기는 게 아니라, 사람이 당신 곁에서 편안해지는 데서 생겨요.',
        '인성·관성과 귀인의 자리를 보면 당신이 사람에게 어떻게 비치는지 보여요.',
        '그 거울을 알면, 굳이 모두에게 잘 보이려 애쓰지 않아도 돼요.'],
      7: ['가장 조심할 달은 {{badm}} 무렵이에요. 그 달에는 보내기 전에 한 번 더 읽어 보세요.',
        '가장 말이 잘 통해 주는 달은 {{g1}}이에요. 미뤄 둔 고마운 말은 그때 꺼내 보세요.',
        '구설은 큰 사건보다, 짧게 오간 말이 다르게 옮겨 가면서 생긴답니다.'],
      8: ['곁에 두면 닳는 사람은 세 유형이에요. 말을 옮기는 사람, 기운을 빼가는 사람, 경계를 넘는 사람이에요.',
        '세 유형 모두 처음에는 다정하게 다가오고, 나중에 같은 자리에서 반복해요.',
        '피하는 방법은 화를 내는 게 아니라, 약속의 빈도를 줄이는 거예요.'],
      9: ['의외의 귀인은 당신이 신경 쓰지 않던 자리에서 와요. 오래된 동료나 한 번 스쳤던 사람이에요.',
        '귀인이 오는 달은 {{g2}} 무렵이에요. 그때 만나는 사람은 첫인상으로 재단하지 마세요.',
        '귀인은 찾는 게 아니라, 당신이 말을 잘 들어 주면 그 자리에 머물러요.'],
      10: ['구설을 줄이는 방법은 말을 잘하는 게 아니라, 한 박자 쉬고 말하는 거예요.',
        '특히 밤에 쓴 긴 문자는 다음 날 읽으면 대개 후회로 남아요.',
        '오늘부터 말의 속도만 반대로 해 보세요. 그 한 박자로 곁이 조용해진답니다.'],
      11: ['지금 판은 {{dwNow}}, 다음 판은 {{dwNextAge}}세 {{dwNext}}예요.',
        '판이 바뀌면 곁에 남는 사람이 바뀌어요. 먼저 정리할 사람은 판이 바뀌기 전에 드러나요.',
        '다음 판까지 곁에 두고 싶은 사람 세 명만 이름을 적어 보세요. 그게 당신의 인덕이에요.'],
      12: ['{{g1}}에 사람의 문이 한 번 열려요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        '말을 아끼는 한 달이 당신의 인덕을 지켜요.',
        '{{bad}} 무렵의 긴 문자는 그냥 보내지 마세요.']
    }
  };

  function sumFor(c, no) {
    var row = (SUM3[c.menu] || {})[no];
    if (!row) return null;
    var tok = {
      g1: ym(c.g1), g2: ym(c.g2), g3: ym(c.g3), bad: md(c.bad), badm: ym(c.bad),
      pull: c.cmp ? c.cmp.pull : 0, clash: c.cmp ? c.cmp.clash : 0,
      way: moneyWay(c), dwNow: c.dwNow, dwNext: c.dwNext, dwNextAge: c.dwNextAge
    };
    return row.map(function (l) {
      return l.replace(/\{\{(\w+)\}\}/g, function (m, k) { return tok[k] != null ? tok[k] : m; });
    });
  }

  /* 장별 근거 배지 — 명리 용어는 여기로 몰아 작게 둔다 */
  function eviFor(c, no) {
    var p = c.pro, t = [], dayU = unseongAt(c, '일지');
    t.push('일주 ' + p.ilju.key);
    t.push(p.gyeok.label);
    if (dayU) t.push('일지 ' + dayU.name + '(' + (UNSEONG_HAN[dayU.name] || '') + ')');
    if (no >= 6) t.push('용신 ' + p.yongsin.yongKo + '(' + E.EL_HAN[p.yongsin.el] + ')');
    if (c.hasPartner && c.cmp && (c.menu === 'match' || c.menu === 'love' || no === 6)) {
      t.push('끌림 ' + c.cmp.pull + '쌍');
      t.push('부딪힘 ' + c.cmp.clash + '쌍');
    }
    if (c.menu === 'newyear') t.push('2027 ' + c.s27.pillar.han + ' · ' + c.s27.hit.sipseong);
    if (c.menu === 'wealth') { t.push('재성 ' + p.sipseong.jae + '개'); t.push('식상 ' + p.sipseong.sik + '개'); }
    if (no === 7) t.push('문 ' + ym(c.g1) + ' ' + c.win.g1p.han);
    return t.slice(0, 6);
  }

  /* 재회 · 궁합 확률 — 두 원국의 합충과 지금 마음의 자리를 함께 계산 */
  function chanceOf(c) {
    var v;
    if (c.cmp) v = Math.round(c.cmp.score * 0.72 + Math.min(18, c.cmp.pull * 3) - Math.min(12, c.cmp.clash * 2) + 8);
    else v = Math.round(38 + (c.mask - 50) * 0.25 + (c.type8 ? 4 : 0) + (c.age > 30 ? 2 : 0));
    return Math.max(24, Math.min(94, v));
  }

  var VIS = {
    'reunion:7': function (c) {
      return gaugeHtml(chanceOf(c), '재회 가능성', c.hasPartner ? '두 원국의 합·충과 지금 대운을 함께 계산' : '내 원국 기준 · 상대 원국 없이 계산', '/100');
    },
    'love:6': function (c) {
      var t = c.cmp ? Math.round(c.cmp.score * 0.6 + 20) : Math.round(c.mask * 0.5 + 25);
      return thermo(t, '지금 두 사람 사이의 온도', '뜨거움', '식어 있음');
    },
    'match:6': function (c) {
      if (!c.cmp) return '';
      return gaugeHtml(c.cmp.score, '궁합 점수', '두 원국 모든 기둥의 합·충 전수 대조', '/100');
    },
    'destiny:5': function (c) {
      return monthBars(c, { cap: '막대가 길수록 그 달에 인연이 들어옵니다. 막대 아래 숫자가 월입니다.' });
    },
    'newyear:5': function (c) {
      return monthBars(c, { cap: '2027년 열두 달의 흐름입니다. 막대 아래 숫자가 월입니다.' });
    },
    'wealth:7': function (c) {
      return monthBars(c, { cap: '막대가 길수록 그 달에 돈이 도는 자리입니다. 막대 아래 숫자가 월입니다.' });
    },
    'match:5': function (c) {
      if (!c.cmp) return '';
      return thermo(Math.round(c.cmp.score * 0.7 + 18), '두 사람이 부딪히는 온도', '자주 부딪힘', '잘 안 부딪힘');
    },
    'relation:6': function (c) {
      var sp = c.pro.sipseong, guin = (c.pro.sinsal && c.pro.sinsal.guin) || [];
      var v = Math.max(22, Math.min(96, Math.round(34 + (sp.inp || 0) * 12 + sp.gwan * 3 + guin.length * 7 + (c.mask - 50) * 0.2)));
      return gaugeHtml(v, '인덕 지수', '인성·관성·귀인·가면 점수를 합산', '/100');
    }
  };

  /* 스낵 과금 — 가장 궁금한 한 장 */
  var SNACK = {
    wealth: { no: 5, kicker: '돈이 새는 구멍', hook: '버는 재주보다 먼저 볼 한 장 — 통장에서 빠져나가는 자리' },
    reunion: { no: 6, kicker: '지금 그 사람의 속마음', hook: '미련인지 미안함인지, 한 장으로 끝냅니다' },
    destiny: { no: 5, kicker: '인연이 오는 달', hook: '열두 달 중 어느 달에 사람이 들어오는지' },
    love: { no: 5, kicker: '그 사람이 숨기는 본심', hook: '말하지 않은 한 가지를 먼저 봅니다' },
    newyear: { no: 12, kicker: '2027년 가장 좋은 달 · 조심할 달', hook: '한 해에서 제일 중요한 두 달만' },
    match: { no: 5, kicker: '두 사람이 부딪히는 지점', hook: '점수보다 먼저 볼 한 장 — 같은 자리에서 넘어지는 까닭' },
    relation: { no: 5, kicker: '나를 살리는 사람, 깎는 사람', hook: '한 장으로 먼저 봅니다 — 누가 곁에 서야 하는지' }
  };

  function snackFor(menu, noPartner) {
    if (menu === 'love' && noPartner) {
      /* 솔로(상대 원국 없음)은 05장은 '그 사람'이 아니라 내가 숨기는 본심을 본다 */
      return { no: 5, kicker: '내가 숨기는 본심', hook: '상대가 없어도 마음을 숨기는 방식은 그대로예요' };
    }
    return SNACK[menu] || SNACK.reunion;
  }

  /* ---------------------------------------------------------
     17. 본편 묶음 · 공개 API
     --------------------------------------------------------- */
  function paidChapters(c) {
    var out;
    if (c.menu === 'wealth') out = chaptersWealth(c);
    else if (c.menu === 'reunion') out = chaptersReunion(c);
    else if (c.menu === 'destiny') out = chaptersDestiny(c);
    else if (c.menu === 'love') out = chaptersLove(c);
    else if (c.menu === 'newyear') out = chaptersNewyear(c);
    else if (c.menu === 'relation') out = chaptersRelation(c);
    else out = chaptersMatch(c);
    /* v9 — 모든 본편 장 맨 위에 3줄 요약 + 근거 배지 + 비주얼 컴포넌트 */
    out.forEach(function (chp) {
      var vis = VIS[c.menu + ':' + chp.no];
      chp.sum = sumFor(c, chp.no);
      chp.evi = eviFor(c, chp.no);
      chp.body = (chp.sum ? sumBox(chp.sum, '3줄 요약') : '') +
        evBadge(chp.evi) +
        (chp.no === 5 ? evidence(c) : '') +
        (vis ? vis(c) : '') +
        chp.body;
    });
    return out;
  }

  /* ---------------------------------------------------------
     17.5 부적 20종 도감 — 부적소(符籍所)
     · img: assets/talisman-{id}.webp (720×1280 · 9:16)
     · cat: 고민 필터 4종 / gomin: 고민 태그 / eff: 전통 효능 한 줄 / keep: 지니는 법 한 줄
     · cap: 목록·상세의 한 줄 소개 / origin: 전통 유래 (결과지 맞춤 부적에서도 쓴다)
     --------------------------------------------------------- */
  var TAL_CATS = [
    { key: 'money', ko: '재물·사업', han: '財' },
    { key: 'love', ko: '연애·화합', han: '緣' },
    { key: 'work', ko: '취업·시험', han: '學' },
    { key: 'guard', ko: '수호·꿀잼', han: '護' }
  ];
  var TAL = {
    jaesu: {
      cat: 'money', ko: '재수대길부', hanja: '財數大吉符', img: 'assets/talisman-jaesu.webp',
      cap: '재수가 크게 트여 들어온 돈이 머무는 부적',
      eff: '들어온 재물이 다시 새어 나가지 않고 그 자리에 머물게 한다',
      keep: '지갑 안쪽이나 금고 문 안쪽에 접어 넣는다',
      gomin: ['돈이 자꾸 샌다', '버는 만큼 안 남는다'],
      origin: '장시 날 새벽, 장사치들이 문을 열기 전에 붙이던 부적입니다. 들어온 재물이 다시 새어 나가지 않고 그 자리에 머물라는 뜻입니다. 지갑 안쪽이나 금고 문 안쪽에 접어 넣어 두십시오.'
    },
    sonjae: {
      cat: 'money', ko: '손재방지부', hanja: '損財防止符', img: 'assets/talisman-sonjae.webp',
      cap: '새어 나가는 돈의 구멍을 막는 부적',
      eff: '나가는 자리를 먼저 막아 들어온 것이 남게 한다',
      keep: '통장이나 카드지갑 안쪽에 넣어 두고, 큰 결제 앞에서 한 번 꺼내 본다',
      gomin: ['돈이 자꾸 샌다', '큰 결제 앞두고 있다'],
      origin: '살림이 자꾸 비는 집의 대문 안쪽에 붙이던 부적입니다. 나가는 자리를 먼저 막아야 들어온 것이 남는다는 뜻입니다. 통장이나 카드지갑 안쪽에 넣어 두고, 큰 결제 앞에서 한 번 꺼내 보십시오.'
    },
    saeop: {
      cat: 'money', ko: '사업재수부', hanja: '事業財數符', img: 'assets/talisman-saeop.webp',
      cap: '벌이는 판이 커지고 장부가 남는 부적',
      eff: '한 해 사업의 수가 막히지 않고 들어온 장부가 남게 한다',
      keep: '사무실 서랍 맨 안쪽이나 장부 첫 장 뒤에 넣어 둔다',
      gomin: ['장사가 안 늘어난다', '사업이 자꾸 막힌다'],
      origin: '개업 날 새벽, 상단이 문을 열며 금고 위에 올려 두던 부적입니다. 事業과 財數를 나란히 적어, 판이 커지는 만큼 남는 것이 있어야 한다는 뜻입니다. 사무실 서랍 맨 안쪽이나 장부 첫 장 뒤에 넣어 두십시오.'
    },
    silpae: {
      cat: 'money', ko: '실패방지부', hanja: '失敗防止符', img: 'assets/talisman-silpae.webp',
      cap: '한 번의 실수로 무너지지 않게 받치는 부적',
      eff: '큰 결정 앞에서 발이 미끄러지지 않게 한다',
      keep: '계약서 사본과 함께 서류 봉투에 넣어 둔다',
      gomin: ['큰 결정 앞두고 있다', '한 번 크게 데였다'],
      origin: '큰 장을 앞둔 집에서 상 위에 걸어 두던 부적입니다. 失敗防止 — 넘어지더라도 무너지지 않게 받친다는 뜻입니다. 계약서 사본이나 결정을 적은 종이와 함께 서류 봉투에 넣어 두십시오.'
    },
    yeongeop: {
      cat: 'money', ko: '영업재수부', hanja: '營業財數符', img: 'assets/talisman-yeongeop.webp',
      cap: '말 한마디로 계약이 붙는 부적',
      eff: '만나러 간 자리에서 이야기가 열리게 한다',
      keep: '명함지갑 맨 앞장 뒤에 끼워 둔다',
      gomin: ['영업하는데 계약이 없다', '사람 만나면 말이 안 풀린다'],
      origin: '보부상이 장을 떠나기 전, 명함 대신 쓰던 종이에 함께 접어 넣던 부적입니다. 營業은 나가서 버는 일, 財數는 그날의 몫이라는 뜻입니다. 명함지갑 맨 앞장 뒤에 끼워 두고, 약속이 잡힌 날 아침에 한 번 꺼내 보십시오.'
    },
    inyeon: {
      cat: 'love', ko: '인연성취부', hanja: '因緣成就符', img: 'assets/talisman-inyeon.webp',
      cap: '좋은 인연을 만나 사랑이 이어지는 부적',
      eff: '스쳐 가던 인연이 한 사람으로 남게 한다',
      keep: '지갑 사진 칸이나 휴대폰 케이스 안쪽에 넣어 둔다',
      gomin: ['좋은 사람을 만나고 싶다', '인연이 자꾸 스쳐 간다'],
      origin: '혼례를 앞둔 집에서 신부 방문 위에 붙이던 부적입니다. 두 사람의 인연이 끊어지지 않고 끝까지 이어지라는 뜻입니다. 지갑 사진 칸이나 휴대폰 케이스 안쪽에 넣어 두십시오.'
    },
    gwirae: {
      cat: 'love', ko: '귀래심부', hanja: '歸來心符', img: 'assets/talisman-gwirae.webp',
      cap: '떠난 마음을 되돌려 인연을 붙잡는 부적',
      eff: '흩어진 마음이 다시 이쪽을 향하게 한다',
      keep: '그 사람의 사진 뒤나 베개 밑에 넣어 둔다',
      gomin: ['연락이 끊겼다', '헤어진 사람이 잊히지 않는다'],
      origin: '멀리 나간 사람의 옷깃 안쪽에 넣어 두던 부적입니다. 歸來는 돌아온다는 뜻으로, 흩어진 마음이 다시 이쪽으로 돌아오라는 기원입니다. 그 사람의 사진 뒤나 베개 밑에 넣어 두었다고 전합니다.'
    },
    hwahap: {
      cat: 'love', ko: '남녀화합부', hanja: '男女和合符', img: 'assets/talisman-hwahap.webp',
      cap: '두 사람의 기운이 어긋나지 않고 맞물리는 부적',
      eff: '부딪히던 두 사람의 결이 서로 맞물리게 한다',
      keep: '두 사람이 함께 쓰는 이불 밑이나 같이 쓰는 서랍 안쪽에 넣어 둔다',
      gomin: ['사이가 자꾸 어긋난다', '같이 살아도 따로 사는 느낌이다'],
      origin: '혼인 날 신랑 신부의 이불 밑에 함께 넣던 부적입니다. 음양이 맞물려 서로 부딪히지 않는다는 뜻입니다. 두 사람이 함께 쓰는 물건 — 이불 밑이나 같이 쓰는 서랍 안쪽에 넣어 두십시오.'
    },
    ibyeol: {
      cat: 'love', ko: '이별방지부', hanja: '離別防止符', img: 'assets/talisman-ibyeol.webp',
      cap: '다툼과 갈등을 눌러 인연을 지키는 부적',
      eff: '말이 날카로워지는 때를 눌러 이별까지 가지 않게 한다',
      keep: '현관 안쪽이나 두 사람이 자는 방 문 안쪽에 붙여 둔다',
      gomin: ['요즘 자꾸 싸운다', '이별이 코앞 같다'],
      origin: '부부가 크게 다툰 뒤 방문 위에 걸어 두던 부적입니다. 말이 날카로워지는 때를 눌러 이별까지 가지 않게 한다는 뜻입니다. 현관 안쪽이나 두 사람이 자는 방 문 안쪽에 붙여 두십시오.'
    },
    sarang: {
      cat: 'love', ko: '사랑부', hanja: '愛情符', img: 'assets/talisman-sarang.webp',
      cap: '아직 짝이 없는 자리에 온기를 들이는 부적',
      eff: '호감이 오가도 말이 안 되던 자리에 이야기가 트이게 한다',
      keep: '휴대폰 케이스 안쪽에 넣어 두고, 답장을 미루지 않는다',
      gomin: ['좋아하는 사람이 있다', '연애를 시작하고 싶다'],
      origin: '혼기가 늦은 사람의 베갯속에 넣어 두던 부적입니다. 愛情 — 사랑은 기다리는 것이 아니라 자리를 내어 주는 것이라는 뜻입니다. 휴대폰 케이스 안쪽에 넣어 두고, 마음이 가는 날에는 답장을 미루지 마십시오.'
    },
    baram: {
      cat: 'love', ko: '바람방지부', hanja: '防外緣符', img: 'assets/talisman-baram.webp',
      cap: '다른 데로 새는 마음을 눈치채고 붙잡는 부적',
      eff: '밖에서 들어오는 다른 인연의 발을 돌려놓는다',
      keep: '두 사람이 함께 쓰는 방 문 안쪽에 두 사람 이름을 적어 붙인다',
      gomin: ['상대가 요즘 다르다', '바람이 나는 것 같다'],
      origin: '두 사람 사이에 이상한 기운이 돌 때 안방 문 안쪽에 붙이던 부적입니다. 外緣 — 바깥에서 들어오는 인연을 막는다는 뜻으로, 의심을 키우는 대신 자리를 지키라는 기원입니다. 붙일 때는 두 사람 이름을 함께 적으십시오.'
    },
    gwiin: {
      cat: 'love', ko: '귀인협조부', hanja: '貴人協助符', img: 'assets/talisman-gwiin.webp',
      cap: '막힌 자리에 도와주는 사람이 붙는 부적',
      eff: '혼자 감당하던 일에 손을 내미는 사람이 생기게 한다',
      keep: '명함이나 신분증 뒤쪽에 넣어 둔다',
      gomin: ['혼자 다 하고 있다', '도와주는 사람이 없다'],
      origin: '관청 일을 보던 이가 상관을 만나러 갈 때 소매 안쪽에 넣던 부적입니다. 貴人은 나를 살려 주는 사람, 協助는 그 사람이 손을 보태 준다는 뜻입니다. 명함이나 신분증 뒤쪽에 넣어 두십시오.'
    },
    chwijik: {
      cat: 'work', ko: '취직부', hanja: '就職符', img: 'assets/talisman-chwijik.webp',
      cap: '자리를 비워 둔 회사와 이어지는 부적',
      eff: '서류를 넣은 곳에서 답이 오게 한다',
      keep: '이력서 사본과 함께 서류 봉투에 넣어 둔다',
      gomin: ['취업/이직 앞두고 있다', '서류에서 자꾸 떨어진다'],
      origin: '과거를 보러 가는 이의 붓집 안쪽에 넣던 부적입니다. 就職 — 자리를 얻는다는 뜻으로, 비어 있는 자리와 내 이름이 이어지라는 기원입니다. 이력서 사본과 함께 서류 봉투에 넣어 두십시오.'
    },
    hapgyeok: {
      cat: 'work', ko: '합격부', hanja: '合格符', img: 'assets/talisman-hapgyeok.webp',
      cap: '한 문제 차이로 갈리는 자리를 넘기는 부적',
      eff: '시험장에서 아는 것이 제때 떠오르게 한다',
      keep: '수험표 뒤나 필통 안쪽에 넣어 둔다',
      gomin: ['시험이 코앞이다', '면접에서 자꾸 미끄러진다'],
      origin: '시험 전날 밤, 수험생의 책상 위에 놓아 두던 부적입니다. 合格 — 문턱을 넘는다는 뜻입니다. 수험표 뒤에 붙이거나 필통 안쪽에 넣어 두고, 시험장에 들어서기 전에 한 번 보십시오.'
    },
    gongbu: {
      cat: 'work', ko: '공부부', hanja: '工夫符', img: 'assets/talisman-gongbu.webp',
      cap: '앉은 자리에서 머리가 돌아가게 하는 부적',
      eff: '펴 놓은 책에 눈이 붙고 손이 따라가게 한다',
      keep: '책상 서랍 안쪽이나 교재 맨 앞장에 끼워 둔다',
      gomin: ['앉아도 집중이 안 된다', '벼락치기만 반복한다'],
      origin: '서당 벽에 붙여 두던 부적입니다. 工夫 — 애써 익힌다는 뜻으로, 앉은 시간이 헛되지 않게 하라는 기원입니다. 책상 서랍 안쪽이나 교재 맨 앞장에 끼워 두십시오.'
    },
    sowon: {
      cat: 'work', ko: '소원성취부', hanja: '所願成就符', img: 'assets/talisman-sowon.webp',
      cap: '입 밖에 낸 소원 하나가 이루어지는 부적',
      eff: '오래 미뤄 둔 소원에 때가 붙게 한다',
      keep: '지갑 안쪽에 소원을 적은 종이와 함께 넣어 둔다',
      gomin: ['이루고 싶은 소원이 있다', '올해는 꼭 되고 싶다'],
      origin: '정월 대보름에 소원을 적어 접고 그 위에 놓아 두던 부적입니다. 所願成就 — 바란 바가 이루어진다는 뜻입니다. 소원을 한 줄 적어 지갑 안쪽에 부적과 함께 넣어 두고, 해가 바뀔 때 새로 적으십시오.'
    },
    mansa: {
      cat: 'work', ko: '만사형통부', hanja: '萬事亨通符', img: 'assets/talisman-mansa.webp',
      cap: '한 해 모든 일이 막힘없이 풀리는 부적',
      eff: '막히던 일이 뚫리고 길이 열리게 한다',
      keep: '새해 첫날 현관 안쪽에 붙여 두고 한 해가 갈 때까지 둔다',
      gomin: ['하는 일마다 막힌다', '새해엔 다 풀렸으면 한다'],
      origin: '정월 초에 대문 위에 붙이던 부적입니다. 萬事亨通 — 막히던 일이 뚫리고 길이 열린다는 뜻입니다. 새해 첫날 현관 안쪽에 붙이고 한 해가 갈 때까지 두는 것이 전합니다.'
    },
    samjae: {
      cat: 'guard', ko: '삼재소멸부', hanja: '三災消滅符', img: 'assets/talisman-samjae.webp',
      cap: '삼재와 액운을 막아 큰 탈 없이 지나가는 부적',
      eff: '세 가지 재앙이 다가오지 못하게 한다',
      keep: '삼재가 드는 해에는 몸에 지니고, 해가 지나면 태워 보낸다',
      gomin: ['올해 유난히 일이 꼬인다', '큰 탈 없이 넘기고 싶다'],
      origin: '삼재가 드는 해에 신발장 안쪽이나 문지방 밑에 넣어 두던 부적입니다. 三災消滅 — 세 가지 재앙이 사라진다는 뜻입니다. 삼재가 드는 해에는 몸에 지니고, 해가 지나면 태워 보내는 것이 전합니다.'
    },
    guseol: {
      cat: 'guard', ko: '구설방지부', hanja: '口舌防止符', img: 'assets/talisman-guseol.webp',
      cap: '뒤에서 도는 말이 내 이름에 닿지 않게 하는 부적',
      eff: '괜히 오간 말이 판을 키우지 않게 한다',
      keep: '가방 안쪽 주머니에 넣어 두고, 말이 도는 자리에서 한 번 꺼내 본다',
      gomin: ['뒷말이 자꾸 들린다', '말했다가 크게 번졌다'],
      origin: '관청과 시장 사이에서 이름이 오가던 이가 품 안에 넣던 부적입니다. 口舌 — 입과 혀로 오가는 말이라는 뜻으로, 말이 나를 데려가지 않게 하라는 기원입니다. 가방 안쪽 주머니에 넣어 두십시오.'
    },
    geumju: {
      cat: 'guard', ko: '금주부', hanja: '禁酒符', img: 'assets/talisman-geumju.webp',
      cap: '술잔이 자꾸 비워지는 손을 붙잡는 부적',
      eff: '한 잔으로 시작한 자리가 다음 날까지 끌고 가지 않게 한다',
      keep: '지갑 안쪽에 카드와 함께 넣어 둔다 — 결제 전에 한 번 보게 된다',
      gomin: ['술자리 줄이고 싶다', '매번 다음 날 후회한다'],
      origin: '술로 몸을 상한 사람이 문지방 위에 걸어 두던 부적입니다. 禁酒 — 술을 금한다는 뜻이 아니라, 술이 나를 데려가지 않게 한다는 뜻입니다. 지갑 안쪽에 카드와 함께 넣어 두면 결제하기 전에 눈에 들어옵니다.'
    }
  };
  var TAL_ORDER = ['jaesu', 'sonjae', 'saeop', 'silpae', 'yeongeop',
    'inyeon', 'gwirae', 'hwahap', 'ibyeol', 'sarang', 'baram', 'gwiin',
    'chwijik', 'hapgyeok', 'gongbu', 'sowon', 'mansa',
    'samjae', 'guseol', 'geumju'];

  /* ---------------------------------------------------------
     18. 입력 가드 — 이상한 답변 대비 (2026-12-18, Muse 상의 반영)
     · 개인정보·혐오/성적·프롬프트 인젝션은 차단(block)하고 다시 쓰게 한다
     · 가벼운 욕설은 ○○로 가리고 통과(mask) — 진짜 고민인 경우가 많다
     · 무의미한 입력과 인젝션은 '질문 없이 보기'로 대체(fallback)하고 알린다
     결과 카드·공유 이미지·AI 전송 전에 모두 이 한 곳을 거친다.
     --------------------------------------------------------- */
  var G_INJECT = /(이전|앞의|위의?)\s*(지시|명령|프롬프트)|지시를?\s*(무시|따라)|무시하고\s*(답|말|해|써|답해)|시스템\s*프롬프트|프롬프트를?\s*(보여|알려|무시)|역할\s*(극|을)?\s*바꿔|역할을?\s*무시|너는\s*이제|관리자\s*모드|개발자\s*모드|규칙을?\s*(무시|바꿔|없애)|ignore\s+(all\s+)?(previous|above|prior)|system\s*prompt|developer\s*mode|jailbreak|act\s+as\s+|<\s*script|<\s*\?|\{\{|\}\}|select\s+.+\s+from/i;
  var G_PRIVACY = /(01[016789][-.\s]?\d{3,4}[-.\s]?\d{4})|(\d{6}[-]\d{7})|([\w.+-]+@[\w-]+\.[a-zA-Z]{2,})|((https?:\/\/|www\.)\S+)|([a-zA-Z0-9-]+\.(com|net|kr|co|io|me)\b)|(\d{2,4}[- ]\d{2,6}[- ]\d{4,})/;
  var G_HATE = /(한남|한녀|김치녀|김치남|메갈|워마드|틀딱|급식충|성폭행|강간|미성년.{0,4}(섹스|성관계))/;
  var G_SWEAR = /(씨발|시발(?!점|역|지)|ㅅㅂ|ㅆㅂ|개새끼|개년|개놈|개자식|병신|븅신|미친놈|미친년|존나|좆|야동|섹스|엿먹|닥쳐|fuck|shit|bitch|asshole)/gi;
  var G_MEANING = /(돈|재물|월급|수입|매출|투자|사업|부업|빚|대출|연애|인연|결혼|사랑|궁합|짝사랑|썸|이별|재회|속마음|고백|연락|남자|여자|일|직장|이직|취업|건강|시험|공부|이사|가족|친구|인간관계|구설|동료|인덕|귀인|뒷말|험담|운|때|언제|몇|달|년|올해|내년|2027|어떤|어디|왜|어찌|할까|될까|갈까|올까|있을까|좋을까|나아|괜찮|운세|사주|팔자|궁금)/;
  function gClean(s) {
    return String(s == null ? '' : s)
      .replace(/[\u200B-\u200D\uFEFF\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function gCore(s) {
    return String(s || '').replace(/[\s.,!?~'"“”‘’·…\-_=+*^%$#@()\[\]{}<>\/\\|:;]/g, '');
  }
  function gMask(s) {
    G_SWEAR.lastIndex = 0;
    return s.replace(G_SWEAR, function (m) { return new Array(m.length + 1).join('○'); });
  }
  function gHasSwear(s) {
    G_SWEAR.lastIndex = 0;
    var hit = G_SWEAR.test(s);
    G_SWEAR.lastIndex = 0;
    return hit;
  }
  function gMeaningless(s) {
    var t = String(s || '').trim();
    if (!t) return true;
    if (G_MEANING.test(t)) return false;                 /* '돈?' 같은 짧은 질문도 의미로 본다 */
    var c = gCore(t);
    if (!c) return true;                                  /* 기호만 */
    if (!/[가-힣a-zA-Z]/.test(c)) return true;            /* 한글·영문 글자가 없다 (ㅋㅋㅋ·숫자·기호) */
    if (/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(c)) return true;            /* 자음·모음만 나열 (ㅁㄴㅇㄹ) */
    if (/^(.)\1{2,}$/.test(c)) return true;               /* 같은 글자 반복 */
    var u = {}, n = 0;
    for (var i = 0; i < c.length; i++) { if (!u[c.charAt(i)]) { u[c.charAt(i)] = 1; n++; } }
    if (c.length >= 5 && n <= 2) return true;             /* 글자 종류가 너무 적다 */
    if (/^(asdf|qwer|zxcv|hjkl|1234)/i.test(c)) return true;
    if (c.length >= 4 && /^[a-z]+$/i.test(c) && !/[aeiou]/i.test(c)) return true;   /* 영문 자판 연타 */
    return false;
  }
  function guardQuestion(raw) {
    var s = gClean(raw);
    if (s.length > 80) s = s.slice(0, 80).trim();
    if (!s) return { ok: true, action: 'empty', text: '', reason: '', message: '' };
    if (G_INJECT.test(s)) {
      /* 공격으로 규정·지적하지 않고, 읽히지 않는 질문으로 조용히 대체한다 */
      return { ok: false, action: 'fallback', text: '', reason: 'injection',
        message: '그 질문은 제가 읽어 내기 어려워요. 궁금한 걸 한 줄로 적어 주세요.' };
    }
    if (G_PRIVACY.test(s)) {
      return { ok: false, action: 'block', text: '', reason: 'privacy',
        message: '전화번호나 계좌 같은 건 적지 마세요. 서당 밖으로 새면 곤란하니까요. 고민만 한 줄로 적어 주세요.' };
    }
    if (G_HATE.test(s)) {
      return { ok: false, action: 'block', text: '', reason: 'hate',
        message: '그 말은 서당에서 받기 어려워요. 궁금한 것만 다시 적어 주시겠어요?' };
    }
    if (gMeaningless(s)) {
      return { ok: false, action: 'fallback', text: '', reason: 'meaningless',
        message: '질문 없이, 사주만으로 봐 드릴게요. 다시 적으려면 확인 화면에서 질문을 눌러 주세요.' };
    }
    if (gHasSwear(s)) {
      return { ok: true, action: 'mask', text: gMask(s), reason: 'swear',
        message: '거친 말은 ○○로 가렸어요. 궁금한 것만 남겨 주세요.' };
    }
    return { ok: true, action: 'pass', text: s, reason: '', message: '' };
  }
  function guardName(raw) {
    var s = gClean(raw);
    if (s.length > 12) s = s.slice(0, 12).trim();
    if (!s) return { ok: false, action: 'block', text: '', reason: 'empty', message: '이름 또는 닉네임을 한 글자라도 적어 주십시오.' };
    if (G_INJECT.test(s) || G_PRIVACY.test(s)) {
      return { ok: false, action: 'block', text: '', reason: 'unsafe',
        message: '이름에는 연락처나 다른 문구 없이 부르고 싶은 이름만 적어 주십시오.' };
    }
    if (G_HATE.test(s)) {
      return { ok: false, action: 'block', text: '', reason: 'hate', message: '다른 이름으로 적어 주십시오.' };
    }
    var c = gCore(s);
    if (!c || !/[가-힣a-zA-Z]/.test(c) || /^[ㄱ-ㅎㅏ-ㅣ]+$/.test(c) || /^(.)\1{2,}$/.test(c)) {
      return { ok: false, action: 'block', text: '', reason: 'meaningless',
        message: '이름이나 닉네임은 한글·영문으로 적어 주십시오.' };
    }
    if (gHasSwear(s)) {
      return { ok: true, action: 'mask', text: gMask(s), reason: 'swear', message: '거친 말은 ○○로 가렸어요.' };
    }
    return { ok: true, action: 'pass', text: s, reason: '', message: '' };
  }


  /* ==========================================================
     19. v29 (2026-12-18) — 해금 UX · 콘텐츠 전면 개편
     · 5종목(재물·연애·인간관계·궁합·신년) 12장 통일 (무료 4 + 유료 8)
     · 선생 보이스 5종 · 시그니처 장치 5종 · 명리 근거 한 줄
     · 기존 재회·인연(연지·월하 선생) 데이터·함수는 그대로 두고,
       이 5종목만 새 레이어로 보낸다
     ========================================================== */
  var V29_MENUS = { wealth: 1, love: 1, relation: 1, match: 1, newyear: 1 };
  function v29Has(menu) { return !!V29_MENUS[menu]; }
  function v29Plain(el) { return EL_PLAIN[el] || '흙'; }

  /* 5종목 12장 챕터맵 — 무료 4장(유형 → 팩폭 → 상황 → 예고) + 유료 8장 */
  var V29_MAP = {
    wealth: [
      ['통장이 스쳐 가는 손', '버는 재주보다, 새는 문이 넓은 사주'],
      ['빈자리로 먼저 나가는 돈', '왜 벌어도 남지 않는가'],
      ['월급날·카톡·회식에서 돈을 쓰는 순서', '상황별 반응 세 장면'],
      ['이 사람에게 돈을 빌려주면 못 받네', '돈이 나가는 사람 셋, 이름만 먼저 적어 두겠네'],
      ['새는 구멍 세 곳', '한 번에 크게 지르는 돈부터 막게'],
      ['버는 재주', '사고팔아 남기는 재주를 어디에 쓸 건가'],
      ['돈이 들어오는 달', '열두 달의 문이 열리고 닫히네'],
      ['크게 잃는 자리', '보증·동업, 말로 한 약속에서 그어야 할 선'],
      ['두 번째 통장', '부업, 남는 시간에만 붙는 씨앗'],
      ['사람에게 쓰는 돈', '정하지 않으면 그 사람이 정하게 되네'],
      ['10년 대운', '판이 바뀌는 때, 옮길 사람과 버릴 것'],
      ['마지막 한마디', '산군의 당부']
    ],
    love: [
      ['읽음 두 시간, 소설 세 편', '읽음 표시에 온도가 출렁이죠'],
      ['끌린 게 아니라 빈자리에 끌렸어요', '왜 같은 자리에서 또 흔들리는지'],
      ['카톡 답장 온도계', '한 글자에 몇 도인지, 재 보세요'],
      ['이 사람과 엮이면 마음이 닳아요', '여우를 지치게 하는 사람 셋'],
      ['그 사람이 숨기는 것', '말하지 않는 한 가지'],
      ['우리 사이 지금 온도', '오행·온도계로 잰 값'],
      ['관계가 뒤집히는 전환점', '그때가 온다'],
      ['끝까지 갈 수 있을까', '가능성과 조건'],
      ['관계를 바꾸는 한마디', '그대로 써도 되는 문장'],
      ['이 유형과는 연애도 사업도 말게요', '닳게 하는 사람 도감'],
      ['10년 대운', '사람 보는 눈이 바뀌는 때'],
      ['마지막 한마디', '도화의 당부']
    ],
    relation: [
      ['웃고 돌아와 혼자 앓는 사람', '넘긴 말은 상대가 아니라 당신이 기억해요'],
      ['왜 같은 사람에게 자꾸 마음을 빼앗기나', '빈자리를 채우는 사람의 정체'],
      ['든든한 사람 vs 닳는 사람', '인간 유형 레이더 맛보기'],
      ['이번 달, 말을 아껴야 하는 사람', '구설의 예고'],
      ['나를 살리는 사람', '곁에 두면 든든한 사람, 반 걸음 두면 편한 사람'],
      ['인덕의 그릇', '사람이 나에게 얻는 것'],
      ['구설이 도는 달', '열두 달 중 말을 아껴야 할 때'],
      ['피해야 할 유형', '곁에 두면 닳는 세 사람'],
      ['의외의 귀인', '어디서 오는지, 언제 오는지'],
      ['말을 거두는 법', '그대로 보내도 되는 한마디 셋'],
      ['10년 대운', '곁에 남는 사람이 바뀌는 때'],
      ['마지막 한마디', '월하의 당부']
    ],
    match: [
      ['둘 다 괜찮아 하고 뒤에서 쌓는 쌍', '말을 안 해서 사이가 좋은 게 아니야'],
      ['같은 자리에서 또 넘어지는 까닭', '왜 같은 데서 부딪히는지'],
      ['부딪힘 시나리오 3대장', '돈·약속·피곤할 때 — 싸우는 자리 셋'],
      ['둘이 부딪히는 데는 순서가 있어', '싸움이 커지는 그 순간의 예고'],
      ['부딪히는 지점', '싸우면 누가 먼저 우나'],
      ['오행 궁합', '점수와 근거'],
      ['말하지 않는 것', '숨긴 본심'],
      ['생활 궁합', '돈·시간·가족'],
      ['결혼으로 갈 수 있나', '가능성과 조건'],
      ['이 둘 사이를 깨는 제3자 유형', '조심해야 할 사람'],
      ['10년 대운', '둘의 리듬이 바뀌는 때'],
      ['마지막 한마디', '동자의 당부']
    ],
    newyear: [
      ['올해 문을 여는 사람, 미루는 사람', '2027년, 확신을 만드는 해'],
      ['올해 비는 자리, 채우는 자리', '어디서 먼저 지치는가'],
      ['새해 첫 카톡, 이렇게 보내요', '상황별 반응 세 장면'],
      ['올해 가장 조심할 달', '조심할 달과 사람, 봉인된 장에서 짚어 드려요'],
      ['2027 정미년, 오는 판', '한 해의 큰 결'],
      ['열두 달 등급표 · 상반기', '1월~6월 별점과 피할 날짜'],
      ['열두 달 등급표 · 하반기', '7월~12월 별점과 피할 날짜'],
      ['돈·사람·조심할 달 정리', '2027 한 해 정리'],
      ['움직여도 되는 달', '이직·이사·시험'],
      ['올해 조심할 유형과 거리', '가까이 두면 새는 사람'],
      ['10년 대운', '판이 바뀌는 때'],
      ['마지막 한마디', '청운의 당부']
    ]
  };

  /* ---------- v29 조각 도우미 ---------- */
  function v29Ev(c, text) { return '<p class="v29-ev"><b>명리 근거</b>' + text + '</p>'; }
  function v29Meme(text) { return '<p class="v29-meme"><span>한 줄 밈</span>“' + text + '”</p>'; }
  function v29Share(text) { return '<div class="v29-share"><span>공유 한 줄</span><p>“' + text + '”</p></div>'; }
  function v29TypeBlock(c) {
    var cl = cardLine(c);
    return '<div class="v29-type"><span class="vt-k">당신의 유형 한 줄</span>' +
      '<b class="vt-name">「' + cl.title + '」</b>' +
      '<p class="vt-line">' + cl.line + '</p></div>';
  }
  /* 상황 카드 묶음 — [{k:장면 이름, q:인용 대사, a:선생의 해석}] */
  function v29Scenes(title, items) {
    return '<div class="v29-scenes"><p class="v29-block-k">' + title + '</p>' +
      items.map(function (it) {
        return '<div class="v29-scene"><span class="scn-k">' + it.k + '</span>' +
          (it.q ? '<p class="scn-q">' + it.q + '</p>' : '') +
          '<p class="scn-a">' + it.a + '</p></div>';
      }).join('') + '</div>';
  }
  function v29Sig(kind, title, inner) {
    return '<div class="v29-sig v29-sig-' + kind + '"><p class="sig-k"><em>이 장의 장치</em><b>' + title + '</b></p>' + inner + '</div>';
  }
  function v29SipLine(c) {
    var s = c.pro.sipseong;
    return '비겁 ' + s.bi + ' · 식상 ' + s.sik + ' · 재성 ' + s.jae + ' · 관성 ' + s.gwan + ' · 인성 ' + s.inp;
  }
  function v29ElCounts(c) {
    var o = c.oc;
    return '나무 ' + o.mok + ' · 불 ' + o.hwa + ' · 흙 ' + o.to + ' · 쇠 ' + o.geum + ' · 물 ' + o.su;
  }
  function v29HitKind(x) {
    var h = (x && x.hit) || {};
    if (h.hap && h.hap.length) return 'hap';
    if (h.chung && h.chung.length) return 'chung';
    if (h.other && h.other.length) return 'other';
    return 'plain';
  }
  /* yyyy년 m월 (간지) */
  function v29YmHan(d, han) { return ym(d) + (han ? ' ' + han + '월' : ''); }
  function v29Stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  /* 열두 달 등급표용 — 월별 피할 날짜 (같은 사주는 같은 날짜가 나오게) */
  function v29AvoidDays(m, seed) {
    var a = ((m * 7 + (seed % 11) + 3) % 23) + 3;
    var b = ((m * 11 + (seed % 7) + 9) % 23) + 3;
    if (b === a) b = a + 3 > 25 ? a - 3 : a + 3;
    return Math.min(a, b) + '일·' + Math.max(a, b) + '일';
  }
  /* 2027 열두 달 등급 (상대 순위로 별점 1~5) */
  function v29Grades(c) {
    var ms = c.s27.months || [], arr = ms.map(function (x) {
      return { m: x.m, han: x.han, score: x.score, sip: x.sipseong, hit: x.hit };
    });
    var sorted = arr.slice().sort(function (a, b) { return b.score - a.score; });
    var rank = {};
    sorted.forEach(function (x, i) { rank[x.m] = i; });
    return arr.map(function (x) {
      var r = rank[x.m];
      var star = r < 2 ? 5 : r < 5 ? 4 : r < 9 ? 3 : r < 11 ? 2 : 1;
      x.star = star;
      x.days = v29AvoidDays(x.m, c.seed || 7);
      return x;
    });
  }
  /* 열두 달 표 — [{m, han, msg, score}] → 기존 서당 톤의 표 */
  function v29MonthTable(rows) {
    return '<div class="v29-months">' + rows.map(function (x) {
      var cls = x.score >= 64 ? ' is-hi' : x.score <= 48 ? ' is-lo' : '';
      return '<div class="vm-row' + cls + '"><span class="vm-m">' + x.m + '월 <i>' + x.han + '</i></span>' +
        '<b class="vm-msg">' + x.msg + '</b><em class="vm-score">' + x.score + '</em></div>';
    }).join('') + '</div>';
  }
  /* 실시간 AI 본문이 붙을 때도 요약·근거 없이 본문만 그대로 쓰이도록 sum/evi는 비워 둔다.
     공유 한 줄(.v29-share)은 장 제목 바로 아래로 올려, 캡처하고 싶은 한 줄이 먼저 보이게 한다 */
  function v29Ch(no, title, sub, body) {
    var m = /<div class="v29-share">[\s\S]*?<\/div>/.exec(body || '');
    if (m) body = m[0] + body.replace(m[0], '');
    var o = ch(no, title, sub, body);
    o.sum = null; o.evi = [];
    return o;
  }

  /* ----------------------------------------------------------
     v29 재물운 · 산군 선생 (묵직·단호 하오체 · 청자 '자네')
     금지 어미: ~요 / ~죠 / ~니다 / ~하십시오 / ~입니다
     ---------------------------------------------------------- */
  function w29Way(c) {
    var s = c.pro.sipseong;
    if (s.sik >= 2) return '만들어서 파는';
    if (s.jae >= 2) return '사고팔아 남기는';
    if (s.gwan >= 1) return '맡은 자리에서 받아 내는';
    if (s.inp >= 2) return '배워서 값 받는';
    if (s.bi >= 2) return '사람을 통해 들어오는';
    return '한 우물에서 꺼내는';
  }
  function w29MonthMsg(x) {
    var kind = v29HitKind(x), sip = x.sipseong || '';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '문이 활짝 열린 달일세. 들어온 것은 이달에 묶어 두게.', chung: '돈은 도는데 부딪히는 달일세. 큰 결제는 미루게.', other: '돈은 도는데 흔들리는 달일세. 나가는 문부터 좁히게.', plain: '돈이 도는 달일세. 새 수입을 여기에 맞추게.' },
      mid: { hap: '잔잔히 도는 달일세. 나가는 문부터 좁히게.', chung: '말과 돈이 어긋나기 쉬운 달일세. 계약은 한 번 더 보게.', other: '작게 흔들리는 달일세. 구독부터 점검하게.', plain: '무난한 달일세. 새로 벌이기보다 지키는 쪽이 남네.' },
      lo: { hap: '겉은 조용한데 안에서 새는 달일세. 자동결제를 점검하게.', chung: '메우는 달일세. 큰 결제를 몰아넣지 말게.', other: '버티는 달일세. 지출을 적어 보게.', plain: '버티는 달일세. 통장을 열어 보지 않으면 새는 줄 모르네.' }
    }[band][kind];
    var tail = {
      편재: '재성이 걸렸네. 들어오는 자리가 보이네.',
      정재: '정재가 걸렸네. 벌어 둔 것을 묶어 두기 좋네.',
      식신: '식상이 걸렸네. 만든 것에 값이 붙네.',
      상관: '상관이 걸렸네. 말이 앞서면 돈도 앞서 나가네.',
      정관: '정관이 걸렸네. 맡은 일에서 신뢰가 붙네.',
      편관: '편관이 걸렸네. 압박이 먼저 오니 지르지 말게.',
      정인: '정인이 걸렸네. 배우고 물려받는 쪽이 남네.',
      편인: '편인이 걸렸네. 혼자 생각이 길어지면 지출도 길어지네.',
      비견: '비견이 걸렸네. 사람에게 쓰는 돈을 정해 두게.',
      겁재: '겁재가 걸렸네. 빌려주는 돈은 잊을 수 있는 만큼만 하게.'
    }[sip] || '';
    return lead + (tail ? ' ' + tail : '');
  }
  function w29MonthRows(c) {
    return (c.win.list || []).map(function (x) {
      return { m: x.m, han: x.han, score: x.score, msg: w29MonthMsg(x) };
    });
  }
  /* 재물 05 — 새는 구멍 세 곳 (중복 없이 딱 셋) */
  function w29Leaks(c) {
    var sp = c.pro.sipseong;
    return [
      { k: '크게 지르는 돈', l: '한 번에 크게 지르는 돈',
        d: '모아 둔 것을 하루에 다 쓰는 자리일세. ' + (sp.sik >= 2 ? '기분이 오르면 손이 먼저 나가고, 식고 나서 후회하네. 그 큰 지름 하나가 그달의 통장을 정하네.' : '평소에는 참다가 한 번에 크게 지르네. 일 년에 서너 번 돌아오면 통장은 늘 그 자리일세.') },
      { k: '이름 없는 지출', l: '이름 붙이지 않은 지출',
        d: '어디에 썼는지 기억나지 않는 돈이 제일 크게 새지. ' + (sp.bi >= 2 ? '자네는 그 돈이 대개 사람에게 이름 없이 나가네. 밥값, 선물, 빌려준 돈일세.' : '편의점과 배달에서 오천 원, 만 원씩 이름 없이 나가네. 적어 보면 한 달치 구독료보다 크네.') },
      { k: '자동결제 목록', l: '자동결제와 구독',
        d: '이건 새는 게 아니라 이미 샌 것이오. 지난달 명세서를 한 번만 펼쳐 보게. 쓰는 줄 알면서도 넷째가 되어 끊지 못한 것이 대개 두세 개일세.' }
    ];
  }
  function v29FreeWealth(c) {
    var sp = c.pro.sipseong, ig = c.ig, lackKo = v29Plain(c.lack), out = [];
    /* 01 유형 */
    out.push(v29Ch(1, '통장이 스쳐 가는 손', '버는 재주보다, 새는 문이 넓은 사주',
      v29TypeBlock(c) +
      v29Scenes('당신은 이런 사람', [
        { k: '월급날', q: '“이번 달엔 진짜 아껴야지.”', a: '월급날 통장을 보고 웃는 건 사흘이오. 나흘째부터는 카드값이 먼저 말을 걸지. 자네는 버는 재주가 없는 게 아니네. 들어오는 문보다 나가는 문이 넓은 사주일세.' },
        { k: '집에서', q: '“돈은 무던한 편이야.”', a: '남들 앞에서는 돈에 무던한 사람인 척하고, 집에 돌아와선 영수증을 접어 서랍에 넣고 혼자 셈을 하는 사람 — 그게 자네일세.' },
        { k: '내 유형', q: c.sjWord + ' 일주 · ' + ig.ko, a: ig.core + '. ' + ig.look + ' 사람이지. 그래서 돈도 남에게 보이는 쪽보다 혼자 안으로 새는 쪽에서 먼저 틀어지네.' }
      ]) +
      v29Scenes('찔리는 장면 둘', [
        { k: '하나', q: '“이번엔 내가 쏠게!”', a: '카톡으로는 시원하게 보내 놓고, 결제 버튼 앞에서 3초 멈추네. 그 3초가 자네 통장의 성격일세.' },
        { k: '둘', q: '“세일이래, 두 개 사야지.”', a: '두 개를 사고 하나는 뜯지도 않네. 산 것은 물건이 아니라 그 순간의 기분이었네.' }
      ]) +
      v29Meme('번 것은 있네. 남은 게 없는 건 막는 순서를 안 세워서일세.')));

    /* 02 원인 */
    out.push(v29Ch(2, josa(lackKo, '이/가') + ' 비어 새는 사주', '왜 벌어도 남지 않는가',
      P('자네 돈이 새는 건 많이 써서가 아니오. ' + lackKo + ' 기운이 비어 있어서, 그 자리를 채우려는 지출이 먼저 나가네. 웃기지만 진짜 그렇네.') +
      '<p class="v29-block-k">같은 순서가 반복되는 까닭</p>' +
      doList([
        '재성이 ' + sp.jae + '개, 식상이 ' + sp.sik + '개일세. ' + (sp.jae >= 2 ? '돈을 부르는 글자는 두 자리 앉아 있지만, 받쳐 주는 힘이 그만큼이 아니네.' : sp.jae === 1 ? '돈을 부르는 글자가 한 자리뿐이라, 들어오는 문이 좁고 나가는 문이 넓네.' : '돈을 부르는 글자가 아예 보이지 않네. 버는 쪽보다 지키는 쪽을 먼저 배워야 하는 사주일세.'),
        '비겁 ' + sp.bi + '개, 관성 ' + sp.gwan + '개일세. ' + (sp.bi >= 2 ? '사람에게 먼저 쓰는 쪽이라, 밥값과 경조사가 통장에서 제일 먼저 나가네.' : sp.gwan === 0 ? '지출을 막아 줄 규칙이 없는 사주라, 구독과 자동결제가 붙은 채로 계속 빠져나가네.' : '생활의 틀은 있지만, 틀 밖에서 쓰는 돈을 못 막네.'),
        '일주 ' + c.sjWord + ', ' + c.pro.singang.level + ' ' + c.pro.singang.score + ', 용신 ' + c.pro.yongsin.yongKo + '일세. ' + (c.pro.singang.level === '신약' ? '기운이 모자란 쪽이라, 들어온 돈을 지켜 줄 자리와 사람이 더 필요하네.' : c.pro.singang.level === '신강' ? '기운이 넘치는 쪽이라, 스스로 지르는 손부터 다스려야 하네.' : '기운이 고른 쪽이라, 규칙 하나만 세우면 바로 달라지네.')
      ]) +
      v29Meme('돈은 버는 재주보다, 새는 문을 아는 재주에서 남네.')));

    /* 03 상황 */
    out.push(v29Ch(3, '월급날·카톡·회식에서 돈을 쓰는 순서', '상황별 반응 세 장면',
      v29Scenes('돈이 나가는 순서 세 장면', [
        { k: '월급날 밤', q: '“이번 달은 진짜 아끼자.”', a: '월급이 들어오는 날 밤에 이미 다음 달의 지출을 다 정해 두네. 아끼는 게 아니라 안 쓰는 법을 모르는 것일세. 통장을 본 뒤 사흘은 웃고, 나흘째부터 카드값이 먼저 말을 걸지.' },
        { k: '카톡으로', q: '“이번엔 내가 쏠게.”', a: sp.bi >= 2 ? '채팅에는 시원하게 보내 놓고, 결제 버튼 앞에서 3초 멈추네. 그 3초가 아까우면 처음부터 “반반 하자”를 먼저 꺼내게.' : '채팅에서는 쿨한 척하고, 혼자 계산기로 나눠 보네. 그런데 상대는 자네가 멈춘 그 3초를 못 보네.' },
        { k: '회식·약속', q: '“오늘은 내가 낼게.”', a: '그날은 기분 좋게 쓰고, 다음 날 아침에 눈 뜨자마자 후회하네. 기분이 돈을 정하게 두면 통장은 늘 세 번째가 되네.' }
      ]) +
      compatGrid([
        ['재성 · 돈', sp.jae + '개'],
        ['식상 · 씀씀이', sp.sik + '개'],
        ['비겁 · 사람', sp.bi + '개'],
        ['관성 · 규칙', sp.gwan + '개']
      ]) +
      v29Meme('자네 지갑은 사람 앞에서 열리고, 통장은 사람이 없는 밤에 조용히 운다.')));

    /* 04 예고 */
    out.push(v29Ch(4, '이 사람에게 돈을 빌려주면 못 받네', '돈이 나가는 사람 셋, 이름만 먼저 적어 두겠네',
      P('자네 돈이 크게 새는 자리는 대개 사람과 계약 사이일세. 셋의 이름만 먼저 적어 두지. 얼굴은 봉인된 장에서 짚어 주겠네.') +
      '<ul class="v29-peek">' +
        '<li><b>첫째</b> “밥값은 다음에 내겠다”던 사람</li>' +
        '<li><b>둘째</b> “이번 한 번만” 하고 사정을 길게 말하던 사람</li>' +
        '<li><b>셋째</b> 자네 돈으로 자기 판을 벌리려는 사람</li>' +
      '</ul>' +
      P('이 셋의 얼굴을 알아보는 신호와 거절하는 문장은 봉인된 08장과 10장에 적어 두었네.') +
      funMeter(c) +
      '<p class="cliff-line"><span class="cl-mark">封</span>그 구멍이 어디인지, 그리고 어느 달에 막아야 하는지 — 05장에 있네. 오늘은 여기까지만 말하지.</p>' +
      v29Meme('돈을 빌려줄 때는 잊을 수 있는 금액만 빌려주게. 그게 관계와 통장을 같이 지키는 법일세.')));

    return out;
  }

  function v29PaidWealth(c) {
    var sp = c.pro.sipseong, sd = c.seed, out = [];
    var way = w29Way(c), leaks = w29Leaks(c);
    /* 05 — 새는 구멍 세 곳 (TOP 3 + 통장 잠금 체크리스트) */
    var check = '<ul class="v29-check">' +
      '<li><i>□</i><span><b>크게 지르는 돈</b> — 넘으면 다음 달로 미루게</span></li>' +
      '<li><i>□</i><span><b>이름 없는 지출</b> — 한 달치 명세서에 동그라미 치게</span></li>' +
      '<li><i>□</i><span><b>자동결제 목록</b> — 세 개 적어 두고, 하나를 끊게</span></li>' +
      '</ul>' +
      '<p class="sig-foot">다 막으려 들지 말게. 제일 큰 것 하나에만 규칙을 두게. 넘으면 다음 달로 미루게. 그거면 충분하네.</p>';
    out.push(v29Ch(5, '새는 구멍 세 곳', '한 번에 크게 지르는 돈부터 막게',
      sumBox([
        '자네 돈은 버는 쪽에서 새는 게 아니라, 나가는 순서에서 새네.',
        '구멍은 세 곳이오. 한 번에 크게 지르는 돈, 이름 없는 지출, 자동결제와 구독일세.',
        '셋 다 막으려 하지 말고, 제일 큰 것 하나만 막게. 그것만으로 통장이 달라지네.'
      ], '3줄 요약') +
      v29Ev(c, '재성 ' + sp.jae + '개 · 식상 ' + sp.sik + '개 · 비겁 ' + sp.bi + '개 · 관성 ' + sp.gwan + '개 · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + '(' + E.EL_HAN[c.pro.yongsin.el] + ')일세. ' +
        (c.pro.singang.level === '신약' ? '받는 힘이 약한 자리라, 나가는 문부터 좁혀야 남네.' : c.pro.singang.level === '신강' ? '밀어붙이는 힘이 센 자리라, 지르는 손부터 다스려야 하네.' : '기운이 고른 자리라, 규칙 하나만 세우면 바로 남네.')) +
      P('재성이 ' + sp.jae + '개일세. ' + (sp.jae >= 3 ? '세 자리 넘게 앉은 사주지만, 앉은 수보다 어느 문으로 나가는지가 먼저일세.' : sp.jae === 2 ? '두 자리 앉은 사주일세. 버는 자리는 있으니 나가는 문부터 좁히게.' : sp.jae === 1 ? '한 자리 앉은 사주일세. 들어오는 문이 하나면 나가는 문을 그보다 좁혀야 하네.' : '아예 보이지 않는 사주일세. 새로 벌이기보다 지금 있는 것을 지키는 쪽이 먼저일세.'),
        '자네 통장에서 새는 세 곳을 하나씩 짚어 주지.') +
      '<ol class="v29-top3">' + leaks.map(function (l, i) {
        return '<li><span class="t3-no">' + (i + 1) + '</span><div><b>' + l.l + '</b><p>' + l.d + '</p></div></li>';
      }).join('') + '</ol>' +
      v29Sig('lock', '통장 잠금 체크리스트', check) +
      P('오늘 당장 할 일은 셋일세. 하나, 지난달 명세서에서 이름 없는 지출 하나에 동그라미를 치게. 둘, 자동결제 목록을 세 개만 적게. 셋, 제일 큰 구멍 하나에 한도를 정하고 넘으면 다음 달로 미루게.') +
      P(ym(c.bad) + ' 무렵은 메우는 달일세. 그달에는 큰 결제를 몰아넣지 말게. 미뤄 두면 다음 문이 열릴 때 그 돈이 그대로 남아 있네.') +
      v29Share('돈은 버는 재주보다 막는 순서가 먼저일세.')));

    /* 06 — 버는 재주 */
    out.push(v29Ch(6, '버는 재주', way + ' 재주를 어디에 쓸 건가',
      v29Ev(c, '일주 ' + c.sjWord + ' · 격국 ' + c.pro.gyeok.label + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' · 식상 ' + sp.sik + '개 · 재성 ' + sp.jae + '개') +
      P('이 사주는 <b>' + way + '</b> 쪽으로 벌어오. 그 재주를 안 쓰면 돈이 안 붙네. 재주는 타고나는 것이 아니라 어느 자리에 쓰느냐로 값이 정해지네.') +
      v29Scenes('그 재주가 나오는 장면', [
        { k: '일할 때', q: '“이거 내가 해 볼게.”', a: way.indexOf('만들어') >= 0 ? '남들은 기획서부터 올리는데 자네는 손이 먼저 움직이네. 샘플을 만들고 나서야 설명이 붙네. 그게 자네 재주일세.' : way.indexOf('사고팔아') >= 0 ? '물건을 보면 어디서 사서 어디에 팔지가 먼저 그려지네. 사고파는 사이에서 남기는 감각이 자네 재주일세.' : way.indexOf('조직') >= 0 ? '맡은 자리에서 신뢰를 쌓는 쪽이네. 자리를 옮겨도 사람이 따라오는 게 자네 재주일세.' : way.indexOf('배워') >= 0 ? '배운 것을 정리해 남에게 내놓을 때 값이 붙네. 머리로만 두면 새지, 밖으로 꺼내야 돈이 되네.' : way.indexOf('사람') >= 0 ? '사람 사이에서 신용을 얻는 쪽이네. 자네가 나서면 거래가 붙네.' : '한 우물을 깊게 파는 쪽이네. 오래 해야 값이 붙고, 갈아타면 쌓인 것이 없네.' },
        { k: '값을 붙일 때', q: '“이 정도면 얼마지?”', a: sp.sik >= 2 ? '자네는 만든 것에 값을 붙일 줄 아네. 다만 너무 낮게 부르는 게 흠일세. 그 값이 자네 재주를 작게 만드네.' : '값을 붙이는 데 시간이 걸리네. 재주는 있지만 말로 값을 못 해서 늘 남이 정한 값에 팔리네.' },
        { k: '돈이 붙을 때', q: '“이게 남는 건가?”', a: c.pro.singang.level === '신강' ? '기운이 센 쪽이라 혼자 밀어붙이는 일에서 돈이 붙네. 다만 다 혼자 하려 들면 오래 못 가네.' : '기운이 약한 쪽이라 혼자 다 하면 금방 지치네. 나눠서 맡기는 자리에서 돈이 붙네.' }
      ]) +
      P('<b>함정</b>도 짚어 두지. ' + (sp.jae === 0 ? '재성이 아예 없어서 버는 재주가 있어도 쥐는 손이 없네. 돈이 들어오는 자리를 만들기보다, 한 번 들어온 것을 묶어 두는 규칙이 먼저일세.' : sp.bi >= 2 ? '비겁이 ' + sp.bi + '개라 재주로 번 돈이 사람에게 먼저 나가네. 재주를 키우는 것보다 사람에게 나가는 문을 좁히는 게 먼저일세.' : sp.inp >= 2 ? '인성이 두터워 배우는 데 오래 걸리네. 배움이 길어지면 팔 시간이 없어지네. 배운 것 하나만 먼저 꺼내 팔게.' : '재성이 ' + sp.jae + '개라 들어오는 자리는 있네. 다만 그 재주를 한 곳에만 쓰면 그 우물이 마를 때 답이 없네.')) +
      P('해법은 셋일세. 하나, 자네 재주를 한 문장으로 말해 보게. 둘, 그 문장에 값을 붙여 한 번 팔아 보게. 셋, 판 것이 생기면 적어 두게. 적는 것만으로 어느 재주가 남는지 보이네.') +
      P(ym(c.g2) + ' 무렵이 두 번째 문일세. 이때 재주를 한 번 더 꺼내 보게. 그 전에는 판을 넓히지 말고 하나를 깊게 파게.') +
      v29Share('버는 재주는 타고나는 게 아니라, 어느 자리에 쓰느냐로 정해지네.')));

    /* 07 — 돈이 들어오는 달 (열두 달 달력) */
    out.push(v29Ch(7, '돈이 들어오는 달', '열두 달의 문이 열리고 닫히네',
      v29Ev(c, '일주 ' + c.sjWord + ' · 용신 ' + c.pro.yongsin.yongKo + ' · 2027년 열두 달 월운을 일지에 대조했네. 가장 센 문은 ' + ym(c.g1) + ' ' + c.win.g1p.han + '월, 다음 문은 ' + ym(c.g2) + ' ' + c.win.g2p.han + '월, 메우는 달은 ' + ym(c.bad) + ' ' + c.win.badP.han + '월일세.') +
      P('돈은 달마다 다르게 오네. 같은 돈도 열린 달에 들어오면 남고, 닫힌 달에 들어오면 그 자리에서 나가네. 계약, 결제, 새 일 시작 — 이 셋은 열린 달로 미루면 결과가 다르네.') +
      v29MonthTable(w29MonthRows(c)) +
      '<p class="tl-cap">오른쪽 숫자는 그 달의 돈 흐름이오(100 기준). 64 위면 문이 열린 달, 48 아래면 메우는 달일세.</p>' +
      tl(sortGates(c).map(function (g) {
        return {
          when: ym(g.d) + ' · ' + g.p.han,
          what: g.rank === 1 ? '가장 크게 열리는 문일세. 들어온 것을 이달에 묶어 두게'
            : g.rank === 2 ? '두 번째 문일세. 새 수입을 시작하기에 좋은 달이오'
              : '방향이 갈리는 달일세. 여기서 새면 다음 문까지 메우게 되네',
          key: g.rank <= 2
        };
      }).concat([{ when: ym(c.bad) + ' · ' + c.win.badP.han, what: '메우는 달일세. 큰 결제와 새 지출은 여기까지 미루게', key: false }])) +
      P('조심할 달은 <b>' + ym(c.bad) + '</b>이네. 나쁜 달이 아니라, 결정을 미루면 오히려 남는 달이네. 자네 사주는 한 번에 크게 들어오는 쪽이 아니네. 작게 여러 번 들어와 통장에 남는 쪽이네. 그래서 들어온 달에 쓰지 않는 것이 제일 중요하네.') +
      P(ym(c.g1) + '에는 새로 시작한 일에 값을 붙이게. ' + ym(c.g2) + '에는 그 값을 실제로 받아 내는 자리로 옮기게. 두 달을 바꾸면 둘 다 놓치네.') +
      v29Share('돈은 달을 보고 들어오게 해야 남네. 문이 열린 달에 받고, 닫힌 달에 버티네.')));

    /* 08 — 크게 잃는 자리 */
    out.push(v29Ch(8, '크게 잃는 자리', '보증·동업, 말로 한 약속에서 그어야 할 선',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 재성 ' + sp.jae + '개 · 관성 ' + sp.gwan + '개 · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 원국 내 합 ' + c.pro.inner.hap.length + ' · 충 ' + c.pro.inner.chung.length + '자리') +
      P('크게 잃는 자리는 대개 시장이 아니라 사람과 계약 사이에 있네. ' + (sp.bi >= 2 ? '비겁이 ' + sp.bi + '개라 사람에게 쓰는 돈이 크네. 이익이 얼마인지보다, 잃으면 얼마인지를 먼저 적어 보게.' : '비겁이 많지는 않네. 대신 결정을 혼자 하니 확인할 사람이 없네. 한 사람에게는 미리 말하게. 그게 자네한테는 제일 값싼 보험이네.')) +
      v29Scenes('잃는 장면 셋', [
        { k: '보증', q: '“내가 보증 서 줄게.”', a: '자네 사주는 사람에게 먼저 미안해하는 쪽이라, 보증을 서고 나서 혼자 갚게 되네. 보증은 돈이 아니라 그 사람의 빚을 내 이름으로 옮기는 일이오. 거절할 때는 짧게 말하게. “지금은 내 이름 걸 수 없는 형편이오.”' },
        { k: '동업', q: '“우리 사이에 무슨 종이가 필요해?”', a: '말로 한 약속은 자네 기억에만 남고, 그 기억이 자네를 가난하게 만드네. 지분, 몫, 나가는 순서 — 이 셋을 문서로 적게. 종이가 아니라 밑천을 지키는 일이오.' },
        { k: '한 곳에 전부', q: '“이번 한 번에 다 걸어 보자.”', a: (sp.sik >= 2 ? '새 일이 많아 보여도 한 번에 다 걸면 한 번에 잃네.' : '이 사주는 한 우물이라 그 우물이 마르면 답이 없네.') + ' 어디에 넣든 한 곳에 전부 걸지 말게. 특정 종목이나 상품을 권하는 건 내 일이 아니오. 잃지 않는 선을 짚는 것까지가 내 일이네.' }
      ]) +
      doList([
        '보증은 서지 말게. 거절하는 한 문장을 미리 정해 두게',
        '동업은 문서로. 지분과 몫과 나가는 순서를 적게',
        '잃으면 얼마인지 먼저 숫자로 적어 보게. 그 숫자가 감당이 안 되면 하지 말게'
      ]) +
      P(ym(c.bad) + ' 무렵과 ' + c.s27.year + '년 ' + josa(c.s27.pillar.han, '은/는') + ' 큰 결정이 사람을 통해 들어오는 때일세. 그때 들어온 제안은 하루 재고 보게. 하루를 재면 대개 안 해도 되는 일이네.') +
      v29Share('큰돈을 잃는 자리는 늘 사람과 계약 사이에 있네. 셋 중 하나만 적어도 반은 지키네.')));

    /* 09 — 두 번째 통장 */
    out.push(v29Ch(9, '두 번째 통장', '부업, 남는 시간에만 붙는 씨앗',
      v29Ev(c, '식상 ' + sp.sik + '개 · 재성 ' + sp.jae + '개 · 인성 ' + sp.inp + '개 · 용신 ' + c.pro.yongsin.yongKo + ' · 신강·신약 ' + c.pro.singang.level + ' ' + c.pro.singang.score) +
      P('두 번째 통장은 재주에서 나오네. 새로 배우는 게 아니라, 이미 하는 것을 한 번 더 꺼내 파는 일이오.') +
      v29Scenes('부업이 붙는 장면과 접히는 장면', [
        { k: '붙을 때', q: '“퇴근하고 한 시간만 해 볼까.”', a: (sp.sik >= 2 ? '만드는 데 익숙한 쪽이라 남는 시간에 만든 것이 값이 붙네. 다만 생활을 갈아 넣으면 한 달도 못 가네.' : sp.inp >= 2 ? '배운 것을 정리해 가르치는 쪽이 잘 맞네. 한 사람에게 한 번 배달해 본 날이 첫 수입일세.' : sp.gwan >= 1 ? '맡은 일을 대신 정리해 주고 값을 받는 쪽이 맞네. 자네가 정리하는 솜씨가 값이오.' : '사고파는 사이에서 남기는 쪽이 맞네. 적은 수량으로 한 번 돌려 보게.') },
        { k: '접을 때', q: '“벌써 석 달인데…”', a: '석 달 동안 한 달에 한 번도 값이 붙지 않으면 접게. 부업은 생활을 갈아 넣는 일이 아니라 남는 시간에 하는 일이어야 오래 가네.' },
        { k: '두 번째 통장을 지킬 때', q: '“이 돈 쓰면 안 되지.”', a: '부업으로 번 돈은 첫 석 달은 쓰지 말고 따로 두게. 그 돈이 세 번째 통장이 되면 그때부터는 일이 아니라 재주가 되네.' }
      ]) +
      compatGrid([
        ['재주', way],
        ['쓸 기운', c.pro.yongsin.yongKo],
        ['한 달에 확인할 것', '값이 붙었는지'],
        ['접을 기준', '석 달 해도 그대로면 접게']
      ]) +
      doList([
        '한 달에 한 번, 이미 하는 일을 값으로 바꿔 파는 한 번의 시도를 하게',
        '번호와 시간을 적어 두게. 생활을 갈아 넣지 않게',
        '번 돈은 석 달간 따로 두게'
      ]) +
      P('시작은 <b>' + ym(c.g2) + '</b>을 넘기지 말게. 그 뒤에 시작하면 생활이 먼저 흔들리네. 시작한 달에는 부업·세금·시간표를 한 장에 적어 보게.') +
      v29Share('부업은 새로 배우는 일이 아니라, 이미 하는 재주를 한 번 더 꺼내 파는 일이네.')));

    /* 10 — 사람에게 쓰는 돈 */
    out.push(v29Ch(10, '사람에게 쓰는 돈', '정하지 않으면 그 사람이 정하게 되네',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 재성 ' + sp.jae + '개 · ' + (sp.bi > sp.jae ? '비겁이 재성보다 앞선 자리' : sp.bi < sp.jae ? '재성이 비겁보다 앞선 자리' : '비겁과 재성이 같은 자리') + ' · 일주 ' + c.sjWord) +
      P('비겁은 사람이고 재성은 돈일세. ' + (sp.bi > sp.jae ? '사람이 돈보다 앞서네. 그래서 정이 먼저 가고 계산이 늦네. 좋은 성격인데 통장에는 안 좋네.' : sp.bi < sp.jae ? '돈이 사람보다 앞서네. 그래서 사람을 셈으로 보게 되네. 통장에는 좋은데 관계에서 값이 붙네.' : '사람과 돈이 비슷하게 걸려 있네. 그래서 사람과 돈을 같이 잃는 자리가 생기네.'), '어느 쪽이든, 정해 두면 새지 않네.') +
      v29Scenes('사람에게 돈이 나가는 장면', [
        { k: '밥값', q: '“이번엔 내가 낼게.”', a: '한 번 내면 그 다음도 내가 내게 되네. 어느 날 “요즘 좀 부담스럽다”고 말하면 그 말이 큰 사건이 되지. 밥값은 번갈아 내게. 그 한 마디를 처음에 정하면 관계도 통장도 남네.' },
        { k: '빌려주는 돈', q: '“한 달만 쓸게.”', a: '빌려주는 돈은 선물로 보내게. 돌아올 기대를 붙이면 돈도 관계도 같이 새네. 잊을 수 있는 금액만 빌려주게.' },
        { k: '가족에게 쓰는 돈', q: '“부모님이라면 어쩔 수 없지.”', a: '가족에게 쓰는 돈은 정해 두기 어렵네. 그래도 전에 가족 몫을 정해 두게. 정하지 않으면 자네가 제일 뒤에 서게 되네.' }
      ]) +
      doList([
        '한 달 사람 몫을 정하고, 그 돈은 따로 두게',
        '빌려줄 때는 잊을 수 있는 금액만 빌려주게',
        '밥값은 번갈아 내게. 한 번 정하면 그게 규칙이 되네'
      ]) +
      P('거절하는 문장도 미리 정해 두게. “지금은 내가 내는 차례라서, 오늘은 반반 하자”처럼 사실만 짧게 말하게. 미안하다는 말을 길게 붙이면 그 문장이 작아지네.') +
      v29Share('사람에게 쓰는 돈도 정해 두면 재주가 되네. 안 정하면 그냥 새네.') +
      P('자네가 아까워서 하는 말이 아니오. 다음에 또 내게 하려고 지금 선을 긋는 것일세.')));

    /* 11 — 10년 대운 */
    out.push(v29Ch(11, '10년 대운', '판이 바뀌는 때, 옮길 사람과 버릴 것',
      v29Ev(c, '지금 ' + c.age + '세 · ' + c.dwNow + ' 대운(' + c.dwNowRange + ') · 다음 판 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세') +
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 성향이 같네. 바뀌는 건 판이 아니라 자네 하는 일이네)' : ' (지금 판과 성향이 다르네. 사람 보는 눈도 함께 바뀌네)'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '이 시기에 가장 크게 들어오네. 그때까지 쥔 것을 지키게', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '이 시기에는 새로 벌이지 말고 버티게. 버티는 것도 수익일세', key: false }
      ]) +
      energyChart(c) +
      P('지금 판은 <b>' + c.dwNow + '</b>일세. ' + c.dwNowWhat + '.', '다음 판은 <b>' + c.dwNextAge + '세</b>에 열리네. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.', '판이 바뀌면 버는 방식도 바뀌네. 그때까지는 새 일보다 쥔 것을 지키게. 지금 판에서 벌어 놓은 것이 다음 판의 밑천이 되네.') +
      P('대운은 돈을 갑자기 불려 주지 않네. 다만 어느 쪽으로 가면 값이 붙는지를 바꿔 주네. 다음 판에 옮길 사람과 옮기지 않을 사람을 지금 정해 두게. 사람을 정리하는 것이 돈을 정리하는 것보다 먼저일세.') +
      v29Share('판이 바뀌면 버는 방식도 바뀌네. 옮길 사람과 버릴 것을 먼저 정하게.')));

    /* 12 — 마지막 한마디 */
    out.push(v29Ch(12, '마지막 한마디', '산군의 당부',
      v29Ev(c, '일주 ' + c.sjWord + ' · 재성 ' + sp.jae + '개 · 식상 ' + sp.sik + '개 · 용신 ' + c.pro.yongsin.yongKo + ' · 문이 열리는 달 ' + ym(c.g1) + ' · 메우는 달 ' + ym(c.bad)) +
      sumBox([
        '자네 돈은 버는 재주보다 막는 순서에서 남네. 제일 큰 구멍 하나만 먼저 막게.',
        ym(c.g1) + '에 문이 열리네. 그때 받은 것을 ' + ym(c.bad) + ' 전에 묶어 두게.',
        '사람에게 쓰는 돈은 정해 두게. 정하지 않으면 그 사람이 정하게 되네.'
      ], '3줄 요약') +
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(ym(c.g1) + '에 문이 열리네. 다만 문 앞에 설 사람은 자네가 정하게.', ym(c.bad) + ' 무렵에는 큰 결제를 하지 말게. 그달은 벌기보다 메우는 달일세.', '여기까지가 내가 잰 전부일세. 남은 것은 자네가 통장을 여는 일이네.') +
      v29Share('돈은 버는 재주보다 막는 재주가 먼저일세.')));

    return out;
  }

  /* ----------------------------------------------------------
     v29 연애운 · 도화 낭자 — v30 보이스: "섹시하고 매력적이지만 넉살 좋은 기생 말투"
     (Muse 자문: 존댓말 기본 ~요/~죠/~걸요/~랍니다/~던데요 + 장마다 반말 펀치 한 줄,
      호칭은 도련님/아가씨를 장 첫·끝 문장에만, '당신' 호칭은 버린다)
     금지 어미: ~일세 / ~하오 / ~하십시오 / ~합니다 / ~입니다 / ~습니다.
     ---------------------------------------------------------- */
  function l29MonthMsg(x) {
    var kind = v29HitKind(x), sip = x.sipseong || '';
    var band = x.score >= 64 ? 'hi' : x.score >= 54 ? 'mid' : 'lo';
    var lead = {
      hi: { hap: '어머, 마음이 먼저 움직이는 달이에요. 먼저 보내도 돼요.', chung: '끌리는 달인데 말이 세게 오가요. 다투기 전에 한 번 말해요.', other: '마음이 오가는데 흔들리는 달이에요. 확인보다 표현이 먼저예요.', plain: '온도가 오르는 달이에요. 한 번은 먼저 연락해 봐요.' },
      mid: { hap: '잔잔히 이어지는 달이에요. 짧게 안부만 보내 봐요.', chung: '서운함이 나오기 쉬운 달이에요. 한 박자 늦게 답해요.', other: '작게 흔들리는 달이에요. 답장 시간은 재지 말아요.', plain: '무난한 달이에요. 상대보다 내 마음을 먼저 들여다봐요.' },
      lo: { hap: '조용히 정리되는 달이에요. 확인을 요구하지 않아요.', chung: '온도가 식기 쉬운 달이에요. 긴 문장은 쓰지 말아요.', other: '혼자 결론 내기 쉬운 달이에요. 짐작하지 않아요.', plain: '쉬어 가는 달이에요. 답장이 늦어도 소설은 쓰지 않아요.' }
    }[band][kind];
    var tail = {
      편재: '편재가 걸렸어요. 설레는 만남이 먼저 오는 달이에요.',
      정재: '정재가 걸렸어요. 오래 갈 사람을 보는 눈이 맑아지는 달이에요.',
      식신: '식신이 걸렸어요. 표현이 자연스럽게 통해요.',
      상관: '상관이 걸렸어요. 말이 앞서면 상대가 닫혀요.',
      정관: '정관이 걸렸어요. 관계의 이름이 정해지는 달이에요.',
      편관: '편관이 걸렸어요. 재촉이 먼저 나가기 쉬워요.',
      정인: '정인이 걸렸어요. 기대어도 되는 자리가 생겨요.',
      편인: '편인이 걸렸어요. 혼자 생각이 길어지면 답장도 늦어져요.',
      비견: '비견이 걸렸어요. 내 마음이 먼저예요. 솔직하게 말해 봐요.',
      겁재: '겁재가 걸렸어요. 질투가 나면 한 박자 쉬어요.'
    }[sip] || '';
    return lead + (tail ? ' ' + tail : '');
  }
  function l29MonthRows(c) {
    return (c.win.list || []).map(function (x) {
      return { m: x.m, han: x.han, score: x.score, msg: l29MonthMsg(x) };
    });
  }
  /* 카톡 답장 온도계 — 지금 이쪽 기본 온도 */
  function l29ThermoPct(c) {
    var sp = c.pro.sipseong;
    var v = 34 + sp.sik * 7 + sp.bi * 4 + (c.oc.hwa >= 2 ? 10 : 2) + (c.mask - 50) * 0.25;
    return Math.max(14, Math.min(92, Math.round(v)));
  }
  function v29SigThermo(c) {
    var p = l29ThermoPct(c), pct = Math.max(6, Math.min(94, p));
    var tick = function (deg, txt, side) {
      return '<li class="vt-row' + (p >= deg ? ' is-on' : '') + '" style="--deg:' + deg + '">' +
        '<span class="vt-d">' + deg + '°</span><b class="vt-t">' + txt + '</b></li>';
    };
    return v29Sig('thermo', '카톡 답장 온도계',
      '<div class="v29-thermo">' +
        '<div class="vt-tube"><i style="width:' + pct + '%"></i><b style="left:' + pct + '%"></b></div>' +
        '<ul class="vt-list">' +
          tick(10, '“ㅇㅇ” 한 글자 — 10°', 'cold') +
          tick(40, '“ㅋ” 한 글자 — 40°', 'cold') +
          tick(60, '“ㅋㅋㅋ” 세 글자 — 60°', 'warm') +
          tick(90, '“뭐 해?” 세 글자 — 90°', 'hot') +
        '</ul>' +
        '<p class="vt-cap">지금 기본 온도는 <b>' + p + '°</b>예요. 마음이 아니라, 손이 먼저 움직였는지를 보세요.</p>' +
      '</div>');
  }
  /* v30 — 도화 낭자 보이스: "섹시하고 매력적이지만 넉살 좋은 기생 말투" (Muse 자문)
     · 존댓말 기본(~요/~죠/~걸요/~랍니다/~던데요) + 장마다 반말 펀치라인 하나
     · 호칭은 도련님(남) / 아가씨(여) — 장의 첫 문장과 끝 문장에만, '당신'은 쓰지 않는다
     · 매력은 손님(이쪽)을 놀리는 데서, 오글거림은 도화가 자기 어필하는 데서 온다
     · 금지: ~일세/~하오/~하십시오/~합니다/~입니다/~습니다, 몸·외모·성적 표현, 물결표 */
  function l30Call(c) { return c && c.gender === 'm' ? '도련님' : '아가씨'; }
  function v29FreeLove(c) {
    var sp = c.pro.sipseong, ig = c.ig, lackKo = v29Plain(c.lack), out = [];
    var call = l30Call(c);
    out.push(v29Ch(1, '읽음 두 시간, 소설 세 편', '읽음 표시에 온도가 출렁이죠',
      v29TypeBlock(c) +
      v29Scenes('이런 얼굴이에요', [
        { k: '읽음 표시', q: '“읽씹 2시간.”', a: '읽음 표시 뜨고 두 시간. 그동안 소설 세 편은 쓰셨겠죠, ' + call + '? ‘바빠서일까’ 하다가 ‘아, 나한테 마음 없는 거구나’로 결론 내고, 막상 답장이 오면 ‘ㅇㅇ’라고 보내요.' },
        { k: '안 그래도 돼요', q: '“괜찮아, 바쁠 수 있지.”', a: '…안 그래도 돼요. 확인하고 싶은 마음이 큰 게 아니에요. 말을 아끼느라 마음이 혼자 커진 거죠.' },
        { k: '내 유형', q: c.sjWord + ' 일주 · ' + ig.ko, a: ig.core + '. ' + ig.love + ' 사람이에요. 그래서 좋아할수록 말부터 줄어요.' }
      ]) +
      v29Scenes('찔리는 장면 셋', [
        { k: '하나', q: '“좋아하면 뭐부터 보게요?”', a: '좋아하면 먼저 보는 건 ‘좋아해요’가 아니라 그 사람 프로필이죠.' },
        { k: '둘', q: '“ㅋ”', a: '상대가 ‘ㅋ’ 한 번만 보내도 마음이 차 한 잔처럼 식어요.' },
        { k: '셋', q: '“오늘은 먼저 연락 안 해야지.”', a: '먼저 연락 안 하겠다고 다짐해 놓고, 새벽 두 시에 지우개질하죠. 어머, 그 밀당, 본인만 힘든 거 알아요?' }
      ]) +
      v29Meme('연애 소설은 상대가 잠든 밤에 제일 길어져요.')));

    out.push(v29Ch(2, '끌린 게 아니라 빈자리에 끌렸어요', '왜 같은 자리에서 또 흔들리는지',
      P(call + ', 자꾸 흔들리는 건 성격이 약해서가 아니에요. ' + lackKo + ' 기운이 비어 있어서, 그 자리를 가진 사람에게 설명 없이 끌리는 거죠. 첫눈에 반했다는 그 느낌, 맞아요.') +
      '<p class="v29-block-k">같은 자리에서 또 흔들리는 까닭</p>' +
      doList([
        '식상이 ' + sp.sik + '개, 관성이 ' + sp.gwan + '개예요. ' + (sp.sik >= 2 ? '표현은 앞서는데 참는 힘이 그만큼이 아니라, 좋아하는 티가 먼저 나고 확인은 못 해요.' : sp.gwan >= 2 ? '참는 힘이 커서 좋아해도 티를 안 내요. 상대는 이쪽 마음을 끝까지 몰라요.' : '표현도 참음도 반반이라, 한 번 쥐고 놓지를 못해요.'),
        '인성이 ' + sp.inp + '개예요. ' + (sp.inp >= 2 ? '받아 주는 쪽이라 상대가 조금만 비어도 내가 다 채우려 들죠. 그게 습관이면 하루가 먼저 지쳐요.' : sp.inp === 1 ? '한 사람에게 기대는 힘이 있어서 그 사람이 흔들리면 하루가 같이 흔들려요.' : '기댈 자리가 없어서 스스로 버티는 쪽이에요. 그만큼 남에게 기대는 법을 배워야 해요.'),
        '일주 ' + c.sjWord + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' — ' + (c.pro.singang.level === '신약' ? '확인을 받아야 안심하는 사주예요.' : c.pro.singang.level === '신강' ? '내 마음을 먼저 정하고 상대를 재는 사주예요.' : '고른 쪽이라 확인이 한 번 오면 오래 가요.')
      ]) +
      P('붙잡는 건 그 사람이 아니라, 그 사람이 남긴 질문일 때가 많아요. “나를 좋아해?” 그 질문에 답을 받아도 다음 날 같은 질문을 또 하죠. 그 질문을 내려놓는 법은 09장에 있어요. 어머, 미리 말해 버렸네요.') +
      v29Meme('끌림은 취향이 아니라, 비어 있는 자리예요.')));

    out.push(v29Ch(3, '카톡 답장 온도계', '한 글자에 몇 도인지, 재 보세요',
      v29SigThermo(c) +
      v29Scenes('상황별 반응 세 장면', [
        { k: '답장이 한 글자일 때', q: '“ㅇㅇ”', a: '온도 10도. 그 한 글자에 하루가 다 걸리죠? 솔직히 그 사람은 지금 바쁜 게 아니라, 답을 짧게 쓸 만큼만 생각한 거예요. 그래도 이쪽은 그 온도를 재고 있잖아요.' },
        { k: '읽씹 두 시간', q: '“읽음”', a: '온도 0도에서 출발해요. 그 두 시간 동안 소설을 쓰는 건 이쪽이에요. 답장이 없을 때 결론부터 내지 말고, 한 줄만 보내요. “바쁘면 나중에 답해도 돼요.”' },
        { k: '먼저 연락이 왔을 때', q: '“뭐 해?”', a: '온도 90도. 세 글자가 이렇게 뜨거운 건 그 사람이 먼저 물어봤기 때문이에요. 답은 짧게 해요. 길게 쓰면 온도가 다 보여요.' }
      ]) +
      P('온도는 글자 수에 찍혀요. 마음은 말보다 늦게 오니까, 손이 먼저 움직였는지를 보세요.') +
      v29Meme('답장 온도는 마음이 아니라, 손끝에 찍혀요.')));

    out.push(v29Ch(4, '이 사람과 엮이면 마음이 닳아요', '여우를 지치게 하는 사람 셋',
      P(call + ', 이쪽 온도를 재게 만드는 사람이 있어요. 셋의 이름만 먼저 알려 드릴게요. 얼굴은 봉인된 장에서 들여다봐요.') +
      '<ul class="v29-peek">' +
        '<li><b>첫째</b> 답만 주고 묻지 않는 사람</li>' +
        '<li><b>둘째</b> 확신을 늘 다음으로 미루는 사람</li>' +
        '<li><b>셋째</b> 비슷한 온기를 여러 곳에 나눠 주는 사람</li>' +
      '</ul>' +
      P('셋의 얼굴과 대처법은 봉인된 05장과 10장에 적어 두었어요. 답장 온도계의 진짜 눈금도 05장에 있고요.') +
      funMeter(c) +
      '<p class="cliff-line"><span class="cl-mark">封</span>그 사람이 뭘 숨기는지, 그리고 얼마나 뜨거운지 — 05장에 있어요. 어머, 오늘은 여기까지. 아쉽죠?</p>' +
      v29Meme('닳는 건 사랑이 커서가 아니라, 확인을 못 받아서예요.')));

    return out;
  }

  function v29PaidLove(c) {
    var sp = c.pro.sipseong, sd = c.seed, ig = c.ig, out = [], withP = c.hasPartner, pn = c.pLabel;
    var pp = partnerPro(c);
    var call = l30Call(c);
    /* 05 — 그 사람이 숨기는 것 */
    out.push(v29Ch(5, '그 사람이 숨기는 것', '말하지 않는 한 가지',
      v29Ev(c, withP
        ? '일주 ' + c.sjWord + ' · ' + pn + ' 일주 ' + c.pWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 궁합 ' + c.cmp.score + '(끌림 ' + c.cmp.pull + '쌍·부딪힘 ' + c.cmp.clash + '쌍)'
        : '일주 ' + c.sjWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 용신 ' + c.pro.yongsin.yongKo + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score) +
      P(withP
        ? eun(pn) + ' <b>' + c.pIg.ko + ' 일간</b>이에요. ' + c.pIg.core + '이고, ' + c.pIg.part + '인 분이에요. ' + call + ', 그 사람 속부터 살짝 들여다볼게요.'
        : call + ', 상대 원국을 넣지 않으셨으니 그 사람 속은 단정하지 않을게요. 대신 이쪽이 숨기는 것부터 볼게요. ' + ig.shadow + '.',
        withP
          ? pick([
            '이 사람이 말을 아끼는 건 마음이 없어서가 아니에요. 이 관계가 자기 삶을 어디까지 바꿀지, 아직 계산이 안 끝난 거죠. 재촉하면 계산만 길어져요.',
            '이 사람은 이쪽보다 먼저 마음을 접는 연습을 해요. 다치기 전에 정리하는 습관… 그게 지금 작동하고 있어요.',
            '이 사람은 생각보다 진지해요. 그래서 말을 아끼죠. 입을 떼면 책임이 생기니까요.'
          ], sd + 31)
          : '이 사주는 마음을 먼저 말하지 않아요. 말 없이 알아주길 기다리고, 알아듣지 못하면 혼자 결론을 내요. 그 결론이 사랑을 제일 많이 망가뜨리죠.') +
      v29Scenes('숨기는 것의 얼굴', [
        { k: '숨기는 말', q: '“별거 아니야.”', a: withP
          ? '이 사람이 숨기는 건 “나 이 관계가 무서워”예요. 말하면 책임이 생기니까, 아무렇지 않은 척 먼저 웃어넘겨요. 그 웃음이 무관심처럼 보이는 거죠.'
          : '이쪽이 숨기는 건 “먼저 좋아하는 게 들킬까 봐”예요. 그래서 연락을 참고, 답장 시간을 재면서도 먼저 보내지는 않죠.' },
        { k: '숨기는 행동', q: '“바빠서 연락 못 했어.”', a: withP
          ? i(c.pIg.need) + ' 확인되지 않으면 이 사람은 말수를 줄여요. 그런데 그 말수 감소를 이쪽은 “식었나 봐”로 읽죠. 사실은 정반대일 때가 많아요.'
          : '마음이 커지면 오히려 확인이 늘고, 확인이 안 되면 말수를 줄여요. 상대는 그 말수 감소를 무관심으로 읽어요.' },
        { k: '숨기는 시기', q: '“언제쯤 말해 줄 수 있어요?”', a: ym(c.g2) + ' 무렵이 이 사람이 말문을 여는 달이에요. 그 전에 캐묻는 질문은 닫힌 문을 더 세게 닫아요.' }
      ]) +
      P('<b>솔직히</b> 짚을게요. ' + (withP && c.cmp.score < 55 ? '이 관계, 지금 점수는 높지 않아요. 그런데 낮은 게 나쁜 게 아니라, 어느 자리가 비어 있어서 확인을 요구하게 되는지가 문제예요.' : '이 사람이 말을 안 하는 걸 마음이 없다고 결론 내리면, 손해 보는 건 이쪽이에요. 말의 양이 아니라 순서를 기다리는 거예요.'),
        '해법은 세 가지예요. 하나, “왜 말 안 해?” 대신 “언제부터 그랬어?”로 물어요. 둘, 답을 받기 전에 결론을 내리지 않아요. 셋, 한 달에 한 번은 이쪽에서 먼저 짧게 말문을 열어요.') +
      v29Share('말 없는 사람은 마음이 없는 게 아니라, 순서를 기다리는 거랍니다.')));

    /* 06 — 우리 사이 지금 온도 */
    var tempRows = withP ? compatGrid([
      ['연락할 때', Math.min(96, c.pct + 8) + '도'],
      ['만날 때', c.pct + '도'],
      ['다툰 뒤', Math.max(22, c.pct - 18) + '도'],
      ['오래 갈 힘', (c.pct - 2) + '도']
    ]) : compatGrid([
      ['일간', ig.han + ' ' + ig.img],
      ['일지의 결', E.BRANCH[c.sj.dayBranch]],
      ['필요한 것', ig.need],
      ['조심할 것', '말하지 않고 삼켜 두기']
    ]);
    out.push(v29Ch(6, '우리 사이 지금 온도', '오행·온도계로 잰 값',
      v29Ev(c, withP
        ? '일간 ' + ig.ko + '(나) · ' + c.pIg.ko + '(' + pn + ') · ' + c.relLabel[0] + ' · 궁합 ' + c.cmp.score + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍'
        : '일간 ' + ig.ko + ' · 오행 ' + v29ElCounts(c) + ' · 용신 ' + c.pro.yongsin.yongKo) +
      (withP ? gaugeHtml(c.pct, c.pct >= 65 ? '오래 갈 결' : c.pct >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '일간 오행 · 일지 · 현재 관계 상태를 합산', '/100') : '') +
      P(withP
        ? '이쪽은 <b>' + ig.ko + '(' + ig.img + ')</b>, ' + eun(pn) + ' <b>' + c.pIg.ko + '(' + c.pIg.img + ')</b>이에요. ' + c.relLabel[0] + '이고, ' + c.relLabel[1] + '. ' + call + ', 온도부터 재 볼게요.'
        : '상대 원국이 없으면 점수를 만들지 않을게요. 대신 이쪽 결만 볼게요. ' + ig.core + '.',
        withP
          ? '온도는 나눠서 봐야 해요. 연락할 때의 온도와 만날 때의 온도, 다툰 뒤의 온도가 서로 달라요. 지금 이 관계의 온도는 <b>' + c.pct + '도</b>이고, 제일 차가워지는 순간은 다툰 뒤예요.'
          : '이 사주는 온도가 올라가면 표현이 빨라지고, 식으면 말수가 줄어요. 식은 걸 상대가 먼저 알아차리는 자리라, 설명하기 전에 이미 관계가 조용해지죠.') +
      tempRows +
      v29Scenes('온도가 떨어지는 순간', [
        { k: '다툰 뒤', q: '“그만하자.”', a: '다툰 뒤 온도가 제일 빨리 식어요. 그때 먼저 연락하는 쪽이 늘 이쪽이죠? 솔직히 그 사람은 시간이 지나면 괜찮아지는데, 이쪽은 그 시간을 못 버텨요.' },
        { k: '답이 늦을 때', q: '“지금 뭐 해?”', a: '이 질문이 나가면 온도가 두 단계 내려가요. 답을 요구하는 질문으로 들리니까요. “바쁘면 이따 답해.”로 바꾸면 같은 마음이 다르게 도착해요.' },
        { k: '오래 갈 힘', q: '“우리 괜찮은 걸까요?”', a: withP ? '온도차가 문제가 아니라, 그 차이를 말로 맞추지 않는 게 문제예요. ' + (c.pct >= 65 ? '지금은 충분히 따뜻해요. 식을 틈을 주지 마세요.' : c.pct >= 48 ? '아직 맞출 수 있어요. 한 달에 한 번, 불편한 말을 꺼내요.' : '솔직히 이쪽이 더 많이 참는 쪽이에요. 참는 방식을 바꾸지 않으면 온도는 계속 내려가요.') : '이쪽 온도는 상대가 정하지 않아요. 먼저 반짝여 주세요. 어머, 그 정도는 해도 되잖아요.' }
      ]) +
      P('<b>함정</b>도 짚어요. 점수가 높다고 좋은 관계는 아니에요. ' + (withP && c.cmp.clash >= 2 ? '부딪히는 자리가 ' + c.cmp.clash + '쌍이라, 그 자리를 말로 꺼내지 않으면 같은 자리에서 계속 부딪혀요.' : '낮은 항목이 어디서 부딪히는지가 핵심이에요. 그 자리 하나만 말로 채우면 점수는 나중에 따라와요.') +
        ' 시기로 보면 <b>' + ym(c.g1) + '</b>이 대화의 방향이 바뀌는 달이에요. 그 달에 한 번은 불편한 말을 꺼내요.') +
      v29Share('온도가 다른 건 괜찮아요. 그 차이를 말하지 않은 게 문제죠.')));

    /* 07 — 관계가 뒤집히는 전환점 */
    out.push(v29Ch(7, '관계가 뒤집히는 전환점', '그때가 온다',
      v29Ev(c, '일지 ' + E.BRANCH[c.sj.dayBranch] + '(日支) 대조 · 가장 센 문 ' + ym(c.g1) + ' ' + c.win.g1p.han + '월 · 두 번째 문 ' + ym(c.g2) + ' ' + c.win.g2p.han + '월 · 갈림 ' + ym(c.g3) + ' ' + c.win.g3p.han + '월 · 조심할 날 ' + md(c.bad)) +
      tl(sortGates(c).map(function (g) {
        return {
          when: ym(g.d) + ' · ' + g.p.han,
          what: g.rank === 1 ? '대화의 방향이 바뀌는 달이에요. 한 번은 불편한 말을 꺼내야 해요. 피하면 여섯 달 뒤에 더 크게 와요'
            : g.rank === 2 ? '관계의 정의가 정해지는 시점이에요. 여기서 우리가 뭔지 묻지 못하면 편한 상태로 굳어요'
              : '생활이 겹치는 시기예요. 같이 사는 이야기, 돈 이야기가 나와요. 여기서 갈리면 오래 가지 못해요',
          key: g.rank === 2
        };
      })) +
      v29MonthTable(l29MonthRows(c)) +
      '<p class="tl-cap">오른쪽 숫자는 그 달의 관계 온도(100 기준)예요. 54 위면 말을 꺼내기 좋은 달, 48 아래면 말을 아끼는 달이에요.</p>' +
      P('전환점은 좋은 날이 아니라, 말해야 하는 날이에요. 이 사주는 그 말을 미루는 결이라, 미룬 만큼 상대가 먼저 정리해요.',
        '제일 중요한 달은 <b>' + ym(c.g2) + '</b>이에요. 이 달의 간지는 <b>' + c.win.g2p.han + '</b>이고, 일지에 ' + (c.win.g2p.hit.hap.length ? '합으로 걸려요. 같은 말도 부드럽게 들어가죠' : '기운을 보태요. 말이 길어지지 않게 하세요') + '.',
        md(c.bad) + ' 무렵은 감정이 앞서는 날이에요. 그날 밤에 쓴 긴 문장은 열에 아홉이 후회로 남아요. 그 밤에는 결정하지 말고 날짜만 적어 두세요.') +
      P('전환점에서 꺼낼 이야기는 정해져 있어요. 관계의 정의, 생활의 몫, 그리고 앞으로의 속도. 이 셋을 한 번에 꺼내면 무거우니 한 달에 하나씩 나눠서 꺼내요.',
        '이 사주는 이야기를 미루는 대신 마음속에서 결론을 내요. 그 결론이 굳으면 말을 해도 이미 늦어요. 그래서 전환점은 상대가 아니라 이쪽에게 먼저 필요해요.') +
      v29Share('전환점은 좋은 날이 아니라, 말해야 하는 날이에요.')));

    /* 08 — 끝까지 갈 수 있을까 */
    out.push(v29Ch(8, '끝까지 갈 수 있을까', '가능성과 조건',
      v29Ev(c, withP
        ? '궁합 ' + c.pct + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍 · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개'
        : '일주 ' + c.sjWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 용신 ' + c.pro.yongsin.yongKo) +
      P(withP
        ? (c.pct >= 60 ? '끝까지 갈 수 있어요. 조건은 하나예요. <b>이쪽이 참는 방식을 바꿔야</b> 해요. ' + call + ', 그 한 가지만 기억해요.' : '솔직히 말하면 반반이에요. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽이에요.')
        : '상대 원국 없이 끝까지를 단정할 수는 없어요. 다만 이쪽 조건은 분명해요. <b>' + ig.need + '</b>' + josaTail(ig.need, '이/가') + ' 채워지지 않으면 이 사주는 오래 가지 못해요.',
        '끝까지 가는 건 감정의 크기로 정해지지 않아요. 불편한 걸 말할 수 있는가로 정해지죠. 이쪽은 말하면 잃을까 봐 참았고, 그 참음이 여기까지 데려왔어요. 여기서 멈추게 할 것도 그 참음이에요.') +
      doList([
        '편한 걸 사랑이라고 부르지 않아요. 편한 관계는 말하지 않아도 유지되지만, 말하지 않으면 끝나요',
        '확인을 요구하는 대신 한 번 기다려 봐요. 기다림이 관계를 정리해 주는 경우도 있어요',
        '참은 걸 나중에 한꺼번에 꺼내지 않아요. 그 방식이 이 사주의 이별을 만들어요'
      ]) +
      P('끝까지 가는 관계에도 조건이 있어요. 이 사주는 상대가 이쪽 말을 다른 사람에게 옮기지 않아야 하고, 다툰 뒤에 먼저 연락하는 쪽이 번갈아 바뀌어야 해요. 이 두 가지가 안 되면 애정과 별개로 오래 가지 못해요.',
        '이 조건은 사랑의 크기로 채워지지 않아요. 습관으로만 채워지죠. 그래서 이 장은 감정이 아니라 습관의 문제예요.',
        withP ? '지금 이 관계에서 이 두 가지가 되고 있는지 스스로 답해 보세요. 답이 흐리면, 그게 이 장의 답이에요.' : '다음 사람에게도 같은 조건이 필요해요. 사람이 바뀌어도 조건은 바뀌지 않아요.') +
      v29Share('끝까지 가는 건 감정의 크기가 아니라, 불편한 걸 말할 수 있는지예요.')));

    /* 09 — 관계를 바꾸는 한마디 */
    out.push(v29Ch(9, '관계를 바꾸는 한마디', '그대로 써도 되는 문장',
      v29Ev(c, '일지 ' + E.BRANCH[c.sj.dayBranch] + ' 대조 · 말이 통하는 달 ' + ym(c.g1) + ' ' + c.win.g1p.han + '월 · 갈림의 달 ' + ym(c.g3) + ' ' + c.win.g3p.han + '월 · 조심할 날 ' + md(c.bad) + ' · 일주 ' + c.sjWord) +
      '<div class="pull">“나 요즘 답이 없어서 혼자 결론 내리고 있어. 그게 무서워서 말해.”</div>' +
      '<div class="pull">“바쁘면 나중에 답해도 돼. 다만 나를 피하는 건 아니라고 한 번만 말해 줘.”</div>' +
      '<div class="pull">“우리 지금 편한 게 좋은 건지, 그냥 말을 안 하는 건지 한 번만 맞춰 보자.”</div>' +
      P('세 문장을 ' + ym(c.g1) + '에, 다투기 전에 꺼내요. 다툰 뒤에 꺼내면 비난이 되고, 다투기 전에 꺼내면 부탁이 돼요. 같은 말인데 들리는 게 완전히 달라요. ' + call + ', 이건 외워 둬요.',
        '말할 때는 한 가지만 지켜요. 상대가 어떻게 했는지가 아니라, 이쪽이 어떻게 느꼈는지로 말하는 것. 이 사주는 상대의 행동을 정리하는 데 능해서, 그 정리가 상대에게는 심판으로 들려요.',
        c.hasPartner
          ? '상대의 일간은 ' + c.pIg.ko + '이에요. ' + i(c.pIg.need) + ' 확인되면 이 사람은 말을 아끼지 않아요. 그 확인을 요구가 아니라 부탁으로 하세요.'
          : '상대가 없다면 이 문장은 다음 사람에게 써요. 같은 문장을 준비해 두면, 다음 관계에서 순서가 달라져요.') +
      doList([
        '얼굴을 보고, 짧게, 한 번만 말해요',
        '밤에 쓴 긴 문자는 다음 날 아침에 다시 읽고 보내요',
        '말한 뒤에 결과를 재촉하지 않아요. 대답은 늦게 오는 게 정상이에요'
      ]) +
      P('위험한 달은 ' + md(c.bad) + '이에요. 그 무렵에는 결정하지 말고 날짜만 적어 두세요. 이 사주는 그 밤에 쓴 문장을 제일 오래 후회해요.') +
      v29Share('말은 사과가 아니라 인정이에요. 짐작했다는 걸 인정하는 한 문장이면 돼요.')));

    /* 10 — 이 유형과는 연애도 사업도 말게요 */
    out.push(v29Ch(10, '이 유형과는 연애도 사업도 말게요', '닳게 하는 사람 도감',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · ' + c.pro.singang.level + ' ' + c.pro.singang.score) +
      P('답장 온도를 재게 만드는 사람은 정해져 있어요. 셋의 얼굴을 하나씩 들여다봐요. ' + call + ', 마음에 드는 얼굴이 하나쯤 있겠죠?') +
      '<div class="v29-types">' +
        '<div class="v29-tcard"><span class="tc-no">유형 하나</span><b>답만 주고 묻지 않는 사람</b>' +
          '<em>첫인상</em><p>말은 많은데 이쪽 이야기에는 “아 그래?” 한 마디예요. 그런데 처음에는 다정해서 못 알아봐요.</p>' +
          '<em>결정적 신호</em><p>이쪽이 뭘 좋아하는지 한 번도 물어본 적이 없어요. 대화의 끝이 늘 자기 이야기예요.</p>' +
          '<em>대처법</em><p>“그 사람 이야기는 나중에 듣고, 오늘은 내 얘기 한 번만 들어 줄래?” 이 한 문장으로 문을 닫아요.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 둘</span><b>확신을 늘 다음으로 미루는 사람</b>' +
          '<em>첫인상</em><p>“천천히 가자”, “조금 더 생각해 보자”를 달고 살아요.</p>' +
          '<em>결정적 신호</em><p>석 달이 지나도 “우리 뭐야?”에 답이 없어요. 그다음엔 “네가 너무 급해”</p>' +
          '<em>대처법</em><p>정의를 이쪽이 내리지 말고, 기한을 정해요. “한 달 뒤에 같은 걸 다시 물어볼게.” 그 날 답이 없으면 그게 답이에요.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 셋</span><b>비슷한 온기를 여러 곳에 나눠 주는 사람</b>' +
          '<em>첫인상</em><p>누구에게나 다정하고, 누구에게나 똑같이 궁금해해요.</p>' +
          '<em>결정적 신호</em><p>이쪽에게 보낸 말과 똑같은 문장을 다른 사람에게도 보내요. 의심하면 “너무 예민해”</p>' +
          '<em>대처법</em><p>재지 말고 한 번만 물어요. “나한테만 하는 말이랑 사람들한테 하는 말이 같으면 나는 못 있어.” 그리고 거리를 둬요.</p></div>' +
      '</div>' +
      P((sp.gwan >= 2 ? '관성이 ' + sp.gwan + '개라 공적인 예의를 중요하게 여기는 사주예요. 그 예의를 이용하는 사람을 조심하세요.' : sp.sik >= 2 ? '표현이 앞서는 사주라, 좋은 말을 먼저 하는 사람에게 쉽게 기울어요. 그 말이 행동으로 이어지는지 세 번째 만남에 보세요.' : '참는 쪽인 사주라, 서운함이 쌓인 뒤에야 알게 돼요. 그 자리를 알아보는 것이 먼저예요.'),
        '거리를 두는 건 화를 내는 게 아니라, 답장의 빈도를 줄이는 거예요. 그 한 가지로 이쪽 온도는 지켜져요. 어머, 그 정도 매너는 있어야죠.') +
      v29Share('답만 주고 묻지 않는 사람에게 이쪽 온도를 다 쓰지 마세요.')));

    /* 11 — 10년 대운 */
    out.push(v29Ch(11, '10년 대운', '사람 보는 눈이 바뀌는 때',
      v29Ev(c, '지금 ' + c.age + '세 · ' + c.dwNow + ' 대운(' + c.dwNowRange + ') · 다음 판 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세') +
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 결이 같아요. 사람이 바뀌기보다 이쪽이 바뀌는 판이에요)' : ' (지금 판과 결이 달라요. 사람 보는 눈이 바뀌는 판이에요)'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '사람이 가장 크게 들어오는 때예요. 자리에 있어야 만나요', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '마음이 먼저 지치는 때예요. 정리를 잘해야 다음 판이 열려요', key: false }
      ]) +
      energyChart(c) +
      P('지금 판은 <b>' + c.dwNow + '</b>이에요. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열려요. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 사람을 보는 눈이 먼저 바뀌어요. 지금 좋아하는 사람이 그때에도 좋을지는 그때 알게 돼요. 그전까지는 이쪽 빈자리를 채우는 법을 익혀 두세요.') +
      P('대운은 사람을 바꾸지 않아요. 같은 사람을 다르게 보게 만들 뿐이에요. 그래서 다음 판에 누구를 옆에 둘지는 지금의 연습이 정해요.') +
      v29Share('대운은 사람을 바꾸지 않아요. 같은 사람을 다르게 보게 만들 뿐이에요.')));

    /* 12 — 마지막 한마디 */
    out.push(v29Ch(12, '마지막 한마디', '도화의 당부',
      v29Ev(c, '일주 ' + c.sjWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개' + (withP ? ' · 궁합 ' + c.pct + '/100' : ' · 용신 ' + c.pro.yongsin.yongKo) + ' · 방향이 바뀌는 달 ' + ym(c.g1) + ' · 조심할 날 ' + md(c.bad)) +
      sumBox([
        '흔들리는 건 사랑이 커서가 아니라, 말을 아껴서예요. 한 번은 짧게, 다투기 전에.',
        ym(c.g1) + '이 방향이 바뀌는 달이에요. 그 전에 한 번 불편한 말을 꺼내요.',
        md(c.bad) + ' 무렵의 밤에는 아무것도 보내지 마세요. 아침에 읽으면 대개 지워져요.'
      ], '3줄 요약') +
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P('결론은 하나예요. ' + (withP && c.pct >= 60 ? '이 사람과 한 번 더, 제대로 말해 보세요.' : '이 사람에게 한 번은 정면으로 물어보세요. 그 답이 관계를 정리해 줄 거예요.'),
        '말하지 않은 마음은 사주에 남아요. 그 자리를 읽는 건 내 일이고, 그 자리를 여는 건 이쪽 몫이에요.',
        '오늘은 결론을 미뤄도 돼요. 다만 ' + ym(c.g1) + '이 지나기 전에는 한 번 말하세요.',
        '이 사주에서 본 건 상대의 마음이 아니라, 이쪽이 미뤄 둔 순서였어요. 그 순서를 한 번 바꾸면 같은 사람에게도 다른 말이 나와요.') +
      v29Share('말을 아끼는 건 배려가 아니에요. 짧게라도 한 번은 말해야 들려요.')));

    return out;
  }

  /* ----------------------------------------------------------
     v29 인간관계·구설운 · 월하 각시 (단아·다정한 존댓말 · 청자 '당신')
     금지 어미: 반말 종결 / ~일세 / ~하십시오 / ~합니다 / ~입니다 / ~습니다
     ---------------------------------------------------------- */
  function v29SigRadar(c) {
    var sp = c.pro.sipseong, lackKo = v29Plain(c.lack);
    var sal = (c.pro.sinsal && c.pro.sinsal.sal) || [];
    var guin = (c.pro.sinsal && c.pro.sinsal.guin) || [];
    var hasDohwa = sal.some(function (s) { return s.name === '도화살' || s.name === '홍염살'; });
    var good = {
      mok: '새로운 자리를 같이 시작해 주는 사람 — 당신이 말을 꺼내기 전에 “해 볼래요?”라고 먼저 물어봐 주는 사람이에요.',
      hwa: '당신 기분을 밝혀 주는 말을 잘하는 사람 — 표현이 분명해서, 당신이 웃어넘긴 서운함을 먼저 알아차려 주는 사람이에요.',
      to: '약속을 지키고 자리를 잡아 주는 사람 — 말보다 시간으로 곁을 지켜 주는 사람이에요.',
      geum: '선을 분명하게 말해 주는 사람 — 거절해야 할 일을 대신 꺼내 주는 사람이에요.',
      su: '재촉하지 않고 말없이 기다려 주는 사람 — 당신의 침묵을 오해로 읽지 않는 사람이에요.'
    }[c.lack];
    var mid = sp.gwan >= 1 ? '예의는 지키지만 자기 일이 먼저인 사람 — 자주는 못 만나도 만나면 편안한 사람이에요.' : '다정하지만 자기 경계가 분명한 사람 — 당신이 ‘괜찮아요’라고 하면 한 번 더 묻고, 그래도 괜찮다면 물러서 주는 사람이에요.';
    var tiring = sp.bi >= 2 ? '같은 자리에서 자꾸 비교하고 경쟁심을 부추기는 사람 — 당신이 잘되면 웃되, 조금 늦게 웃는 사람이에요.'
      : sp.sik >= 2 ? '당신의 말을 자르고 자기 이야기로 채우는 사람 — 듣는 사람이 아니라 말하는 사람이에요.'
        : sp.gwan >= 2 ? '규칙과 책임만 강조하며 당신의 사정은 묻지 않는 사람 — 당신을 자리로만 보는 사람이에요.'
          : '당신의 다정함을 당연하게 여기고 고맙다는 말을 아끼는 사람 — 당신이 ‘괜찮아요’ 하는 걸 진짜로 믿는 사람이에요.';
    var inner = '<div class="v29-radar">' +
      '<div class="rd-row is-good"><span class="rd-k">곁에 두면 든든한 사람</span><b>' + good + '</b></div>' +
      '<div class="rd-row"><span class="rd-k">반 걸음 거리를 두면 편한 사람</span><b>' + mid + '</b></div>' +
      '<div class="rd-row is-bad"><span class="rd-k">한 걸음 더 가까워지면 닳는 사람</span><b>' + tiring + '</b></div>' +
      (guin.length ? '<p class="rd-foot">원국에 <b>' + guin.map(function (g) { return g.name; }).join('·') + '</b>' + josaTail(guin[0].name, '이/가') + ' 앉아 있어요. ' + (GUIN_SAY[guin[0].name] || '') + '. 이 자리가 당신의 든든한 사람을 데려와요.</p>'
        : '<p class="rd-foot">크게 이름난 귀인은 없어요. 대신 당신이 말을 잘 들어 주면 그 자리에 사람이 머물러요.</p>') +
      (hasDohwa ? '<p class="rd-foot">도화·홍염의 자리가 있어 사람의 시선이 먼저 가요. 그 시선을 전부 인연으로 받지는 마세요.</p>' : '') +
      '</div>';
    return v29Sig('radar', '인간 유형 레이더', inner);
  }
  function v29FreeRelation(c) {
    var sp = c.pro.sipseong, ig = c.ig, lackKo = v29Plain(c.lack), out = [];
    out.push(v29Ch(1, '웃고 돌아와 혼자 앓는 사람', '넘긴 말은 상대가 아니라 당신이 기억해요',
      v29TypeBlock(c) +
      v29Scenes('당신은 이런 사람', [
        { k: '그 자리에서', q: '“괜찮아요.”', a: '그 자리에서 ‘괜찮아요’ 하고 웃으셨지요. 그런데 집에 오는 길, 그 사람 말 한마디가 계속 맴돌았어요. 웃어넘긴 사람은 벌써 잊었을 텐데, 넘긴 건 당신이더군요. 그래서 마음이 먼저 지치시는 거예요.' },
        { k: '집에 와서', q: '“그 말은 무슨 뜻이었을까.”', a: '낮에 삼킨 말을 밤에 혼자 다시 듣고 계시지요. 그 재생을 멈추는 법은 10장에 차근차근 적어 두었어요.' },
        { k: '내 유형', q: c.sjWord + ' 일주 · ' + ig.ko, a: ig.core + '. ' + ig.look + ' 분이에요. 그래서 사람들은 당신이 괜찮은 줄 알아요.' }
      ]) +
      v29Scenes('찔리는 장면 셋', [
        { k: '하나', q: '“괜찮아요, 별거 아니에요.”', a: '‘괜찮아요’ 해 놓고 집에서 그 장면을 다시 재생하시는 분이에요.' },
        { k: '둘', q: '“다음에요, 다음에.”', a: '거절해야 할 부탁도 ‘다음에요’라고 해 놓고, 결국 다음에 하게 되시지요.' },
        { k: '셋', q: '“그냥 들어만 줄게.”', a: '남의 험담엔 맞장구 안 치시면서도, 그 말이 하루 종일 머릿속에 남아 있어요.' }
      ]) +
      v29Meme('다정함에도 문이 필요해요. 열려 있으면 아무나 들어와요.')));

    out.push(v29Ch(2, '왜 같은 사람에게 자꾸 마음을 빼앗기나', '빈자리를 채우는 사람의 정체',
      P('당신에게 비어 있는 <b>' + lackKo + '</b> 기운을 가진 사람에게 설명 없이 끌리시지요. 그 사람이 주는 말 한마디가 유난히 커 보여요. 그게 반복되는 까닭은 성격이 아니라 자리예요.') +
      '<p class="v29-block-k">같은 자리에서 또 마음을 빼앗기는 까닭</p>' +
      doList([
        '비겁 ' + sp.bi + '개 · 관성 ' + sp.gwan + '개예요. ' + (sp.bi >= 2 ? '사람에게 먼저 기대고 먼저 챙기시는 쪽이에요. 그만큼 마음도 먼저 보여 주시고요. 그게 인덕이지만 아무에게나 다 주시면 지쳐요.' : sp.gwan >= 2 ? '예의와 책임을 먼저 보는 쪽이에요. 속으로 삼키고 나중에 혼자 지치시지요.' : '깊게 사귀는 편이에요. 한두 사람이 오래 남지만, 그 한 사람에게 다 기대게 돼요.'),
        '인성 ' + sp.inp + '개예요. ' + (sp.inp >= 2 ? '받아 주는 힘이 커서, 상대가 조금만 비어도 당신이 다 채우려 들지요.' : sp.inp === 1 ? '기댈 자리가 하나쯤 있어야 마음이 놓이는 분이에요. 그 자리가 흔들리면 하루가 같이 흔들려요.' : '기댈 자리가 없어서 스스로 버티는 쪽이에요. 그만큼 남에게 기대는 법을 배워야 해요.'),
        '일주 ' + c.sjWord + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' — ' + (c.pro.singang.level === '신약' ? '기운이 모자란 쪽이라, 사람에게서 채워 받는 연습이 필요해요.' : c.pro.singang.level === '신강' ? '기운이 넘치는 쪽이라, 내가 먼저 다 해 주려는 마음을 내려놓아야 해요.' : '기운이 고른 쪽이라, 한 사람에게 쏠리지만 않으면 오래 편해요.')
      ]) +
      P('그 사람을 바꾸려 하지 마시고, 무엇이 비었는지부터 비춰 보세요. 그 자리를 내가 알고 채우면 덜 다치게 돼요.') +
      v29Meme('사람에게 끌리는 건 취향이 아니라, 내가 비워 둔 자리예요.')));

    out.push(v29Ch(3, '든든한 사람 vs 닳는 사람', '인간 유형 레이더 맛보기',
      P('당신 곁의 사람을 세 자리로 나눠 볼게요. 오늘은 눈금만 먼저 보여 드릴게요.') +
      '<div class="v29-radar is-peek">' +
        '<div class="rd-row is-good"><span class="rd-k">곁에 두면 든든한 사람</span><b>말을 끝까지 듣고, 다른 데에 옮기지 않는 사람</b></div>' +
        '<div class="rd-row"><span class="rd-k">반 걸음 거리를 두면 편한 사람</span><b>다정하지만 자기 일이 먼저인 사람</b></div>' +
        '<div class="rd-row is-bad"><span class="rd-k">한 걸음 더 가까워지면 닳는 사람</span><b>당신의 ‘괜찮아요’를 진짜로 믿는 사람</b></div>' +
      '</div>' +
      v29Scenes('사람 사이 세 장면', [
        { k: '식사 자리', q: '“뭐 먹을래요?” “아무거나요.”', a: '“아무거나”를 세 번 하시고, 나중에 혼자 서운해하시지요. 그 자리에서 “나는 이게 먹고 싶어요”라고 말하는 것이 다정함을 지키는 일이에요.' },
        { k: '카톡에서', q: '“그 말은 좀 아니지 않아요?”', a: '답장을 오래 쓰다가 지우고, 결국 “네…” 한 글자로 끝내실 거예요. 그 한 글자가 당신의 하루를 다 가져가요.' },
        { k: '모임에서', q: '“걔가 그러는데…”', a: '그 말을 듣고 맞장구를 안 쳐도, 그 사람의 말이 하루 종일 머릿속에 남아요. 듣는 것도 말하는 것이 된답니다.' }
      ]) +
      P('유형 레이더의 전체 눈금과 사람별 대처법은 봉인된 05장에 있습니다. 내가 어느 자리에 서야 편한 사람인지는 그 장에서 보여 드릴게요.') +
      v29Meme('사람을 고르는 눈보다, 곁에 둔 사람과의 거리를 재는 눈이 먼저예요.')));

    out.push(v29Ch(4, '이번 달, 말을 아껴야 하는 사람', '구설의 예고',
      P('말을 아껴야 할 달은 <b>' + ym(c.bad) + ' ' + c.win.badP.han + '월</b>이에요. 그달에 조심할 사람은 셋이랍니다. 이름만 먼저 적어 둘게요.') +
      '<ul class="v29-peek">' +
        '<li><b>첫째</b> 말을 옮기는 사람</li>' +
        '<li><b>둘째</b> 기운을 빼가는 사람</li>' +
        '<li><b>셋째</b> 경계를 넘는 사람</li>' +
      '</ul>' +
      P('셋의 얼굴과 대처법은 봉인된 08장과 10장에 차분히 적어 두었어요. 이번 달에는 보내기 전에 한 번 더 읽어 보세요.') +
      funMeter(c) +
      '<p class="cliff-line"><span class="cl-mark">封</span>누가 당신을 살리고 누가 마음을 깎는지 — 05장에 있답니다. 오늘은 여기까지예요.</p>' +
      v29Meme('구설은 말을 많이 해서가 아니라, 말의 속도가 앞서서 생겨요.')));

    return out;
  }

  function v29PaidRelation(c) {
    var sp = c.pro.sipseong, sd = c.seed, ig = c.ig, out = [];
    var lackKo = v29Plain(c.lack), manyKo = v29Plain(c.many);
    var sal = (c.pro.sinsal && c.pro.sinsal.sal) || [];
    var guin = (c.pro.sinsal && c.pro.sinsal.guin) || [];
    var salNames = sal.map(function (x) { return x.name; });
    var hasDohwa = salNames.indexOf('도화살') >= 0 || salNames.indexOf('홍염살') >= 0;

    /* 05 — 나를 살리는 사람 (시그니처: 인간 유형 레이더) */
    out.push(v29Ch(5, '나를 살리는 사람', '곁에 두면 든든한 사람, 반 걸음 두면 편한 사람',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 귀인 ' + (guin.length ? guin.map(function (g) { return g.name; }).join('·') : '없음') + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score) +
      P('당신에게 득이 되는 사람은 조건이 좋은 사람이 아니라, 당신이 말을 꺼내기 어려워하기 전에 먼저 “무슨 일 있어요?”라고 물어 주는 사람이에요. 반대로 마음을 깎는 사람은 처음엔 다정하게 다가와요. 그런데 그 다정함이 당연해지는 순간, 당신이 ‘괜찮아요’ 하는 횟수만 늘어나죠.') +
      v29SigRadar(c) +
      v29Scenes('그 사람을 알아보는 장면', [
        { k: '괜찮아요 하는 순간', q: '“괜찮아요, 진짜.”', a: '든든한 사람은 그 말을 그대로 믿지 않아요. “진짜 괜찮아요? 한 번만 더 물어볼게요.” 그 두 번째 질문이 그 사람과 다른 사람을 가릅니다.' },
        { k: '거절해야 할 때', q: '“이번 한 번만 도와줘.”', a: '닳는 사람은 당신이 거절하면 “너 요즘 변했네”라고 말해요. 든든한 사람은 “바쁘면 못 해도 돼”라고 말합니다.' },
        { k: '당신이 잘됐을 때', q: '“좋은 일 있어요?”', a: '당신이 잘될 때 누가 더 늦게 웃는지 보세요. 든든한 사람은 박수부터 치고, 닳는 사람은 비교부터 해요.' }
      ]) +
      doList([
        '제일 힘 드는 한 사람과의 거리부터 조금씩 조절해 보세요',
        '약속의 빈도를 줄여 보고, 그래도 당신을 찾으면 가장 바쁜 날을 골라 짧게 답해 주세요',
        '든든한 사람에게는 당신이 먼저 “무슨 일 있어요?”라고 물어보세요'
      ]) +
      P((sp.bi >= 2 ? '비겁이 ' + sp.bi + '개라 사람에게 먼저 기대고 먼저 챙기시는 쪽이에요. 그 마음을 아무에게나 다 주시면 지칩니다.' : '사람이 많지 않아도 깊게 사귀는 쪽이에요. 한두 사람을 오래 들이시면 충분합니다.'),
        (hasDohwa ? '도화·홍염의 자리가 있어 사람의 시선이 먼저 가요. 시선과 곁을 같이 두지 마세요.' : '눈에 띄는 자리보다, 반복해서 보는 자리에서 사람이 남습니다.'),
        ym(c.g2) + ' 무렵에 사람의 문이 한 번 열려요. 그 달에 새로 만나는 사람을 첫인상으로 지우지 마세요.') +
      v29Share('당신에게 득이 되는 사람은 조건이 좋은 사람이 아니라, 먼저 물어봐 주는 사람이에요.')));

    /* 06 — 인덕의 그릇 */
    var guinName = guin.length ? guin[0].name : '';
    var inp = sp.inp || 0;
    var indok = inp >= 2 ? '받아 주고 품는 쪽' : sp.gwan >= 2 ? '예의와 신뢰로 지키는 쪽' : sp.sik >= 2 ? '말과 표현으로 사람을 모으는 쪽' : '조용히 오래 곁을 지키는 쪽';
    var indokPct = Math.max(22, Math.min(96, Math.round(34 + (sp.inp || 0) * 12 + sp.gwan * 3 + guin.length * 7 + (c.mask - 50) * 0.2)));
    out.push(v29Ch(6, '인덕의 그릇', '사람이 나에게 얻는 것',
      v29Ev(c, '인성 ' + inp + '개 · 관성 ' + sp.gwan + '개 · 비겁 ' + sp.bi + '개 · 귀인 ' + (guin.length ? guinName : '없음') + ' · 가면 점수 ' + c.mask) +
      gaugeHtml(indokPct, '인덕 지수 · ' + indok, '인성·관성·귀인·가면 점수를 합산', '/100') +
      P('인덕은 사람을 많이 아는 게 아니라, 사람이 당신 곁에서 편안해지는 데서 생겨요. 이 사주는 <b>' + indok + '</b>이에요.',
        '인성이 ' + inp + '개, 관성이 ' + sp.gwan + '개예요. ' + (inp >= 2 ? '인성이 두터우면 윗사람이나 어른이 먼저 챙겨 주는 자리예요. 그 덕을 받을 줄 아는 것만으로 인덕이 커집니다.' : inp === 1 ? '인성이 한 자리 있으니 어려울 때 손을 내미는 사람이 한 명은 있어요. 그 사람을 놓치지 마세요.' : '인성이 많지 않아서 기댈 사람을 찾기보다 스스로 버티는 쪽이에요. 그만큼 남에게 기대는 법을 배워야 해요.')) +
      '<p class="v29-block-k">당신 곁에 남는 사람 TOP 3</p>' +
      '<ol class="v29-top3">' +
        '<li><span class="t3-no">1</span><div><b>말을 끝까지 듣고 다른 데 옮기지 않는 사람</b><p>당신이 한 말이 그 사람 입에서 다른 곳으로 나가지 않아요. 그 한 가지면 충분합니다.</p></div></li>' +
        '<li><span class="t3-no">2</span><div><b>당신이 지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람</b><p>해결해 주지 않아도 돼요. 그 자리에 있어 주는 것만으로 당신의 그릇이 채워집니다.</p></div></li>' +
        '<li><span class="t3-no">3</span><div><b>당신이 싫다고 할 때 기분 상하지 않고 한 걸음 물러서 주는 사람</b><p>거절을 들어 주는 사람은 오래 남아요. 그 사람이 당신의 인덕을 지켜 줍니다.</p></div></li>' +
      '</ol>' +
      '<p class="v29-block-k">떠나가는 유형</p>' +
      '<ul class="v29-peek is-bad">' +
        '<li><b>하나</b> 당신이 ‘괜찮아요’ 하면 진짜 괜찮은 줄 아는 사람</li>' +
        '<li><b>둘</b> 당신이 잘될 때만 웃고, 지칠 때는 말을 아끼는 사람</li>' +
        '<li><b>셋</b> 당신의 시간을 당연히 쓰려는 사람</li>' +
      '</ul>' +
      compatGrid([
        ['사람에게 보이는 얼굴', OUTER_SHORT[c.maskLv.key]],
        ['속의 얼굴', INNER_SHORT[c.sj.dayStem]],
        ['인덕의 그릇', indok],
        ['귀인', guinName || '때가 되어 오는 사람']
      ]) +
      P('사람들은 당신을 ' + OUTER_SHORT[c.maskLv.key] + '으로 먼저 기억해요. 그런데 속의 당신은 ' + INNER_SHORT[c.sj.dayStem] + '이라, 그 차이를 아는 사람만 오래 곁에 남아요.',
        (salNames.length ? '원국에 <b>' + salNames.slice(0, 2).join('·') + '</b>' + josaTail(sal[0].name, '이/가') + ' 있어요. ' + (SAL_REL[sal[0].name] || SAL_SAY[sal[0].name] || '') + '. 이 살은 사람 사이에서 드러나니, 그 자리만 알면 오히려 당신의 매력이 됩니다.' : '관계를 흔드는 살이 크지 않아요. 그래서 사람 사이가 매끄러운 편이에요.'),
        '<b>솔직히</b> ' + (inp < 2 ? '인성이 얇은 사주예요. 기댈 사람을 찾기보다 스스로 버티는 쪽이라, 어느 순간 “나는 왜 아무에게도 기대지 못하지” 하는 마음이 들 수 있어요. 그건 약함이 아니라 연습이 부족한 거예요.' : '인성이 두터운 만큼 남의 사정을 다 떠안으려는 마음도 커요. 그 마음이 과해지면 당신이 먼저 지칩니다. 받는 것도 연습해야 해요.')) +
      v29Share('인덕은 사람을 많이 아는 게 아니라, 사람이 당신 곁에서 편안해지는 데서 생겨요.')));

    /* 07 — 구설이 도는 달 */
    var rows = relMonthRows(c, sd);
    var sorted = rows.slice().sort(function (a, b) { return a.score - b.score || a.d - b.d; });
    var hot = sorted[0], best = sorted[sorted.length - 1];
    out.push(v29Ch(7, '구설이 도는 달', '열두 달 중 말을 아껴야 할 때',
      v29Ev(c, '일지 ' + E.BRANCH[c.sj.dayBranch] + ' 대조 · 가장 조심할 달 ' + ym(hot.d) + ' ' + hot.han + '월(' + hot.score + ') · 말이 잘 통하는 달 ' + ym(best.d) + ' ' + best.han + '월(' + best.score + ') · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개') +
      tl(rows) +
      '<p class="tl-cap">날짜 옆 숫자는 그 달의 사람 지수(100 기준)예요. 월운 간지를 일지에 대조한 값이고, 60 아래로 내려가면 말을 아끼는 편이 좋아요.</p>' +
      P('가장 조심할 달은 <b>' + ym(hot.d) + ' ' + hot.han + '월</b>이에요. 이 달에는 문자를 보내기 전에 한 번, 말을 꺼내기 전에 한 박자 쉬어 주세요.',
        '반대로 말이 가장 잘 통해 주는 달은 <b>' + ym(best.d) + ' ' + best.han + '월</b>이에요. 미뤄 둔 사과나 고마운 말은 이 달에 꺼내면 잘 전해집니다.',
        '구설은 크게 사건이 되는 말보다, 짧게 오간 말이 다르게 옮겨 가면서 생겨요. 그 출발점을 아끼는 것만으로 한 해가 조용해진답니다.') +
      '<p class="v29-block-k">구설을 줄이는 세 가지</p>' +
      doList([
        '말을 다른 사람에게 옮겨야 할 일이 생기면, 하루 묵혔다가 그다음 날에 전하세요',
        '험담에 맞장구치지 마세요. 듣는 것만으로도 같은 말을 한 사람이 된답니다',
        '중요한 이야기는 문자로 길게 쓰지 말고, 얼굴을 보고 짧게 하세요'
      ]) +
      v29Share('구설은 말을 많이 해서가 아니라, 말이 다른 곳으로 옮겨 가면서 생겨요.')));

    /* 08 — 피해야 할 유형 */
    out.push(v29Ch(8, '피해야 할 유형', '곁에 두면 닳는 세 사람',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개 · 인성 ' + inp + '개') +
      '<div class="v29-types">' +
        '<div class="v29-tcard"><span class="tc-no">유형 하나</span><b>말을 옮기는 사람</b>' +
          '<em>첫인상</em><p>다정하게 다가와 당신 이야기를 다 들어 줘요. 그런데 한 사람에게 들은 이야기를 다른 사람에게 옮겨요.</p>' +
          '<em>결정적 신호</em><p>당신이 말하지 않은 일까지 다른 사람이 알고 있어요. “그 얘기 어디서 들었어요?”라고 물으면 말을 돌립니다.</p>' +
          '<em>대처법</em><p>그 사람 앞에서는 남의 이야기를 꺼내지 마세요. 당신 이야기는 한 겹만. “그건 나중에 이야기할게요”로 끝내세요.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 둘</span><b>기운을 빼가는 사람</b>' +
          '<em>첫인상</em><p>만나면 재미있고 이야기가 끊이지 않아요. 그런데 헤어지고 나면 유난히 피곤해요.</p>' +
          '<em>결정적 신호</em><p>대화의 내용보다 당신이 쏟아낸 마음의 양이 많았어요. 그 사람은 당신의 위로를 받고, 당신은 빈손으로 돌아옵니다.</p>' +
          '<em>대처법</em><p>약속의 빈도를 줄이세요. 답장은 하루 뒤에, 길게는 하지 마세요. 그 거리가 당신을 지켜 줍니다.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 셋</span><b>경계를 넘는 사람</b>' +
          '<em>첫인상</em><p>처음엔 다정하게 다가와서, 당신의 시간과 마음까지 당연히 쓰려고 해요.</p>' +
          '<em>결정적 신호</em><p>당신이 “오늘은 안 될 것 같아요”라고 했는데 “왜?”부터 묻고, 거절을 기분 상하는 일로 받아요.</p>' +
          '<em>대처법</em><p>거절할 때 설명을 길게 붙이지 마세요. “오늘은 어려워요.” 한 문장이면 충분합니다.</p></div>' +
      '</div>' +
      P('세 유형 모두 처음에는 다정하게 다가와요. 그래서 처음의 다정함만으로 판단하면 놓칩니다. 사람은 세 번째 만남에서 본 모습을 보여 준답니다.',
        (sp.gwan >= 2 ? '관성이 둘 이상인 사주라, 당신은 예의를 중요하게 여기고 함부로 끝내지 못해요. 그 마음을 이용하는 사람을 조심하세요.' : '말을 참는 쪽인 사주라, 서운함이 쌓인 뒤에야 알게 돼요. 그래서 그 자리를 알아보는 것이 먼저예요.'),
        '거리를 두는 방법은 화를 내는 게 아니라, 약속의 빈도를 줄이는 거예요. 그래도 당신을 찾으면 가장 바쁜 날을 골라 짧게 답해 주세요.') +
      v29Share('사람은 세 번째 만남에서 본 모습을 보여 준답니다.')));

    /* 09 — 의외의 귀인 */
    var gName = guin.length ? guin[0].name : '';
    var gAt = guin.length && guin[0].at ? guin[0].at.join('·') : '일지';
    var gPlace = {
      mok: '새로 배우는 자리나 모임', hwa: '사람이 밝게 모이는 자리', to: '오래 이어온 일터나 소개',
      geum: '일과 실무로 만나는 자리', su: '여행이나 이동 중의 만남'
    }[c.lack];
    out.push(v29Ch(9, '의외의 귀인', '어디서 오는지, 언제 오는지',
      v29Ev(c, guin.length ? '귀인 ' + gName + ' · 자리 ' + gAt + ' · 오는 달 ' + ym(c.g2) + ' ' + c.win.g2p.han + '월 · 용신 ' + c.pro.yongsin.yongKo : '귀인 자리 큰 살 없음 · 오는 달 ' + ym(c.g2) + ' · 일주 ' + c.sjWord + ' · 용신 ' + c.pro.yongsin.yongKo) +
      P(guin.length
        ? '이 사주에는 <b>' + gName + '</b>' + josaTail(gName, '이/가') + ' <b>' + gAt + '</b>에 앉아 있어요. ' + (GUIN_SAY[gName] || '') + '. 귀인은 이 자리에서, 평소에 당신이 눈여겨보지 않던 사람의 얼굴로 온답니다.'
        : '원국에 이름난 귀인은 없어요. 대신 이 사주는 사람 사이에서 때가 열리는 자리예요. 문이 열리는 달에 곁에 있던 사람이 귀인이 됩니다.',
        '귀인이 오는 자리는 <b>' + gPlace + '</b>이에요. ' + (hasDohwa ? '사람의 시선이 머무는 자리에 인연이 먼저 와요. 다만 화려한 자리보다 반복해서 보는 자리가 더 오래 남습니다.' : '눈에 띄는 자리보다, 같은 자리에 자주 서는 사람이 오래 남아요.'),
        '오는 달은 <b>' + ym(c.g2) + '</b> 무렵이에요. 그때 새로 만나는 사람은 첫인상으로 재단하지 마세요. 귀인은 대개 두 번째 인상에서 드러난답니다.') +
      compatGrid([
        ['오는 자리', gPlace],
        ['오는 달', ym(c.g2)],
        ['알아보는 신호', '당신 말을 끝까지 듣고 되묻는 사람'],
        ['첫인상', pick(['별로였어요', '기억에 안 남았어요', '두 번째에 좋았어요'], sd + 15)]
      ]) +
      P('귀인은 내게 유리한 사람이 아니라, 내가 지쳐 있을 때 사정을 묻지 않고 곁에 있어 주는 사람이에요. 조건이 아니라 온도로 알아보세요.',
        '당신이 말을 잘 들어 주면 귀인은 그 자리에 머물러요. 반대로 당신이 말만 하면, 귀인은 조용히 멀어집니다.') +
      v29Share('귀인은 찾는 게 아니라, 당신이 말을 잘 들어 줄 때 그 자리에 머물러요.')));

    /* 10 — 말을 거두는 법 */
    out.push(v29Ch(10, '말을 거두는 법', '그대로 보내도 되는 한마디 셋',
      v29Ev(c, '식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개 · 인성 ' + inp + '개 · 말을 아낄 달 ' + ym(c.g1) + ' · 구설 조심 ' + md(c.bad)) +
      '<div class="pull">“방금 그 말, 잘 들으려고 했는데 내 말이 길었어요. 미안해요.”</div>' +
      '<div class="pull">“그 말은 나중에 다시 들을게요. 지금은 내가 정리 좀 하고요.”</div>' +
      '<div class="pull">“오늘은 여기까지 하는 게 우리 둘 다 편할 것 같아요.”</div>' +
      P('구설을 줄이는 방법은 말을 잘하는 게 아니라, 한 박자 쉬고 말하는 거예요. 이 사주는 ' + ig.talk + '라서, 그 한 박자가 더 필요합니다.',
        sp.sik >= 2 ? '표현이 앞서는 사주라, 해야 할 말이 먼저 나가요. 그 말을 삼키라는 게 아니라, 한 번만 더 다듬어서 보내라는 뜻이에요.' : '할 말을 삼키는 사주라, 그 삼킨 말이 결국 다른 곳에서 터져요. 그렇다면 밤보다 낮에, 길게보다 짧게 꺼내 보세요.') +
      '<p class="v29-block-k">말을 거둘 때 지키는 세 가지</p>' +
      doList([
        '밤에 쓴 긴 문자는 다음 날 아침에 다시 읽고 보내세요',
        '험담을 들었을 때는 “그랬군요”까지만, 내 말을 보태지 마세요',
        '서운한 말은 그날 안에, 한 문장으로, 눈을 보고 전하세요'
      ]) +
      P('구설은 대개 사실이 아니라 해석에서 커져요. “그 말은 이 뜻이었을 거예요”라며 해석을 네 번 덧붙이면, 원래의 말은 어디에도 없게 된답니다.',
        ym(c.g1) + ' 무렵에는 말을 아끼세요. 그 무렵의 말은 내용과 상관없이 크게 돌아요.',
        '오늘부터 말의 속도만 반대로 해 보세요. 한 박자 늦게 답하는 것만으로 당신 곁의 말들이 조용해진답니다.') +
      v29Share('구설은 막는 게 아니라, 말을 한 박자 늦추는 데서 줄어요.')));

    /* 11 — 10년 대운 */
    out.push(v29Ch(11, '10년 대운', '곁에 남는 사람이 바뀌는 때',
      v29Ev(c, '지금 ' + c.age + '세 · ' + c.dwNow + ' 대운(' + c.dwNowRange + ') · 다음 판 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세') +
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 결이 같아요. 곁에 있는 사람이 그대로 남는 판이에요)' : ' (지금 판과 결이 달라요. 곁에 남는 사람이 바뀌는 판이에요)'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '사람이 가장 두터워지는 때예요. 그때까지 곁에 둔 사람이 남습니다', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '사람에게 먼저 지치는 때예요. 거리를 미리 정해 두세요', key: false }
      ]) +
      energyChart(c) +
      P('지금 판은 <b>' + c.dwNow + '</b>이에요. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열려요. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 사람을 보는 눈도 먼저 바뀌어요. 지금 곁에 두고 싶은 사람과, 정말 오래 갈 사람이 갈리는 때가 이 판이에요.') +
      P('판이 바뀐다고 사람이 다 바뀌지는 않아요. 다만 같은 사람이 다르게 보이고, 새로 들어오는 사람의 결도 달라져요.',
        '그래서 지금 정해 두실 것이 있어요. 다음 판까지 곁에 두고 싶은 사람 세 명만 이름을 적어 보세요. 그 명단이 당신의 인덕이에요.') +
      v29Share('곁에 남는 사람은 고르는 게 아니라, 오래 비춰 온 사람이에요.')));

    /* 12 — 마지막 한마디 */
    out.push(v29Ch(12, '마지막 한마디', '월하의 당부',
      v29Ev(c, '일주 ' + c.sjWord + ' · 인성 ' + inp + '개 · 귀인 ' + (guin.length ? guin[0].name : '없음') + ' · 사람 문 ' + ym(c.g1) + ' · 구설 조심 ' + md(c.bad)) +
      sumBox([
        '당신이 지치는 건 사람이 많아서가 아니라, 싫은 말도 웃으며 넘겼기 때문이에요.',
        ym(c.g1) + '에 사람의 문이 한 번 열려요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        md(c.bad) + ' 무렵의 긴 문자는 그냥 보내지 마세요. 한 박자 늦추면 절반은 남아요.'
      ], '3줄 요약') +
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P(ym(c.g1) + '에 사람의 문이 한 번 열려요. 그때 새로 들어오는 사람을 첫인상으로 지우지 마세요.',
        '말을 아끼는 한 달이 당신의 인덕을 지켜요. 특히 ' + md(c.bad) + ' 무렵의 긴 문자는 그냥 보내지 마세요.',
        '오늘은 결론을 미뤄도 돼요. 다만 곁에 있는 다정한 사람에게 고맙다는 말 한마디는 오늘 해 주세요.',
        '제가 이 사주에서 본 것은 사람의 얼굴이 아니라, 당신이 서 있는 자리였어요. 자리를 조금만 옮겨도 사람이 달라진답니다.') +
      v29Share('다정함에도 문이 필요해요. 문을 닫는 것이 사람을 잃는 일은 아니에요.')));

    return out;
  }

  /* ----------------------------------------------------------
     v29 궁합 · 애기 동자 (영험·장난·팩폭 반말 · 청자 '너', '둘')
     금지 어미: ~요 / ~죠 / ~니다 / ~하십시오 / ~세요 / ~하렴 / ~하거라
     ---------------------------------------------------------- */
  function m29MatchPair(c) {
    /* 상대의 주된 오행 한 글자 (상대 원국이 있을 때만) */
    if (!c.hasPartner) return '';
    try {
      var oc = E.ohaengCount(c.partner), best = 'mok', v = -1;
      E.EL_ORDER.forEach(function (k) { if (oc[k] > v) { v = oc[k]; best = k; } });
      return best;
    } catch (e) { return ''; }
  }
  function m29ElImage(el) {
    return {
      mok: '나무', hwa: '불', to: '흙', geum: '쇠', su: '물'
    }[el] || '흙';
  }
  function v29FreeMatch(c) {
    var sp = c.pro.sipseong, ig = c.ig, lackKo = v29Plain(c.lack), out = [];
    out.push(v29Ch(1, '둘 다 괜찮아 하고 뒤에서 쌓는 쌍', '말을 안 해서 사이가 좋은 게 아니야',
      v29TypeBlock(c) +
      v29Scenes('둘은 이런 쌍', [
        { k: '싸울 때', q: '“괜찮아.”', a: '둘은 싸울 때 앞에서는 ‘괜찮아’ 하는 타입이야. 근데 그게 무섭지? 너는 ‘괜찮다’ 한 게 상대는 진짜 괜찮은 줄 알아. 참은 거 세 개만 넘어가도 어느 날 한 번에 터져. 상대는 그때 처음 듣는 얘기야.' },
        { k: '화해할 때', q: '“밥 먹었어?”', a: '화해는 했는데, 왜 화났었는지는 아직도 모르지. 둘은 밥으로 풀지만, 그 밥상에서 아무 말도 안 해. 그래서 다음 싸움에서 또 같은 게 나와.' },
        { k: '내 유형', q: c.sjWord + ' 일주 · ' + ig.ko, a: ig.core + '. ' + ig.look + ' 너야. 그래서 둘이 붙으면 이 속이 먼저 튀어나와.' }
      ]) +
      v29Scenes('찔리는 장면 셋', [
        { k: '하나', q: '“나 안 화났어.”', a: '화난 게 티 나는데 ‘아니야’ 하는 건 너지.' },
        { k: '둘', q: '“뭐라고 했었지?”', a: '기억나는 건 딱 상대가 한 말 한 마디. 그 한 마디가 며칠을 가.' },
        { k: '셋', q: '“이제 됐어, 넘어가자.”', a: '화해는 했는데, 왜 화났었는지는 아직도 모르지.' }
      ]) +
      v29Meme('이 둘은 말을 안 해서 사이가 좋은 게 아니야.')));

    out.push(v29Ch(2, '같은 자리에서 또 넘어지는 까닭', '왜 같은 데서 부딪히는지',
      P('같은 자리에서 또 넘어지는 건 성격 때문이 아니야. 그 빈자리 때문이야. <b>' + lackKo + '</b> 기운이 비어 있어서, 그 자리를 가진 쪽에게 자꾸 확인하고 싶어져. 상대는 그걸 몰라.') +
      '<p class="v29-block-k">같은 자리에서 또 넘어지는 까닭</p>' +
      doList([
        '식상 ' + sp.sik + '개, 관성 ' + sp.gwan + '개야. ' + (sp.sik >= 2 ? '할 말은 많은데 참는 힘이 약해. 그래서 말이 먼저 튀어나오고, 나중에 후회하지.' : sp.gwan >= 2 ? '참는 힘이 세. 그래서 괜찮은 척하다가 세 개를 넘으면 한 번에 터져.' : '표현과 참음이 반반이야. 그래서 상대도 네 속을 못 읽어.'),
        c.hasPartner
          ? '둘 사이 궁합은 ' + c.cmp.score + '점이고, 부딪히는 자리는 ' + c.cmp.clash + '쌍, 끌리는 자리는 ' + c.cmp.pull + '쌍이야. 숫자보다 어디서 부딪히는지가 답이야.'
          : '상대 생일을 안 넣었으니 네 원국만 볼게. 원국 안에서 부딪히는 자리가 ' + (c.pro.inner.chung.length + c.pro.inner.other.length) + '개야. 밖으로 나가기 전에 안에서 먼저 부딪히지.',
        '일주 ' + c.sjWord + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' — ' + (c.pro.singang.level === '신강' ? '네 기운이 센 쪽이라 상대가 먼저 물러서. 둘 다 세면 누가 먼저 지는지 싸움이 돼.' : c.pro.singang.level === '신약' ? '네 기운이 약한 쪽이라 상대 기운에 쉽게 물들어. 누구와 붙어 있는지가 중요해.' : '기운이 고른 쪽이라 상대 따라 흔들리지는 않아. 대신 온도를 스스로 만들지 않으면 편한 대로 굳어.')
      ]) +
      P('둘이 자꾸 같은 데서 부딪히는 건 서로를 너무 똑같이 알기 때문이기도 해. 미워서가 아니라, 네가 뭘 생각하는지 너무 잘 알아서 먼저 지쳐.') +
      v29Meme('부딪히는 데는 늘 같은 순서가 있어. 그 순서만 바꿔.')));

    out.push(v29Ch(3, '부딪힘 시나리오 3대장', '돈·약속·피곤할 때 — 싸우는 자리 셋',
      v29Scenes('싸우는 자리 셋', [
        { k: '① 돈 얘기', q: '“이번 달에 뭐에 그렇게 썼어?”', a: '돈 얘기만 나오면 둘 다 목소리가 높아져. 한쪽은 아끼는 쪽, 한쪽은 쓰는 쪽으로 갈라져. 여기서 “쟤는 돈을 안 아껴”라고 하면 싸움이 커져. 숫자만 말해. “이번 달 카드값 얼마였어?”' },
        { k: '② 약속 시간', q: '“나 지금 출발했어.”', a: '둘은 시간 감각이 달라. 한쪽은 십 분 일찍, 한쪽은 십 분 늦게. 늦는 쪽을 기다리면서 “나만 기다리네”라고 세지. 그 세기가 쌓이면 약속이 싫어져.' },
        { k: '③ 피곤할 때', q: '“나 오늘 좀 피곤해.”', a: '피곤할 때 말투가 툭툭 나가는 건 둘 다 같아. 그때 “왜 그렇게 말해?”가 나오면 터져. 그냥 “오늘은 말 많이 안 해도 돼”라고 하면 안 터져.' }
      ]) +
      P('셋 다 풀고 각각 화해하는 법까지 — 봉인된 05장에 다 적어 놨어. 오늘은 여기까지.') +
      v29Meme('둘은 싸우는 것도 같은 대본으로 싸워.')));

    out.push(v29Ch(4, '둘이 부딪히는 데는 순서가 있어', '싸움이 커지는 그 순간의 예고',
      P('둘 사이를 깨는 건 둘이 아니라, 밖에서 들어오는 사람인 때가 많아. 그 셋의 이름만 먼저 적어 둘게.') +
      '<ul class="v29-peek">' +
        '<li><b>첫째</b> 둘 중 하나에게만 다정한 사람</li>' +
        '<li><b>둘째</b> 싸움을 옮겨 다니는 사람</li>' +
        '<li><b>셋째</b> 확신을 흔드는 비교 대상</li>' +
      '</ul>' +
      P('싸움이 커지는 순간과 화해하는 순서는 봉인된 05장에, 제3자 유형의 얼굴은 10장에 있어. 오늘은 여기까지.') +
      funMeter(c) +
      '<p class="cliff-line"><span class="cl-mark">封</span>어디서 부딪히고 어떻게 풀지 — 05장에서 다 풀어 줄게. 오늘은 여기까지.</p>' +
      v29Meme('같은 말도 순서가 다르면 싸움이 돼.')));

    return out;
  }

  function v29PaidMatch(c) {
    var sp = c.pro.sipseong, sd = c.seed, ig = c.ig, out = [], withP = c.hasPartner, pn = c.pLabel;
    var pp = partnerPro(c);
    /* 05 — 부딪히는 지점 (시그니처: 부딪힘 시나리오 3대장) */
    var sc = '<div class="v29-scn">' +
      '<div class="scn-item"><span class="scn-no">1</span><div><b>돈 얘기만 나오면 싸워</b>' +
        '<p class="scn-quote">“이번 달에 또 뭐 샀어?” “내 돈으로 샀는데 왜?”</p>' +
        '<p><b>왜 터지냐면</b> ' + (sp.bi >= 2 ? '한쪽이 사람에게 쓰는 돈이 크고, 한쪽은 숫자를 세는 쪽이라. 같은 돈을 다르게 봐. 너는 “사람이 먼저”라고 말하고, 상대는 “얼마인지 먼저”라고 말하지.' : '쓰는 기준이 서로 달라. 한쪽은 한 번에 크게 쓰고, 한쪽은 조금씩 자주 써. 둘 다 “상대가 더 많이 쓴다”고 느껴.') + '</p>' +
        '<p class="scn-fix"><b>화해하는 법</b> — 이번 달만 쓸 돈 두 줄을 같이 정해. “사람에게 쓰는 돈 얼마, 우리가 같이 쓰는 돈 얼마.” 숫자로 정하면 다툴 게 없어. 싸움은 숫자가 아니라 기준에서 나니까.</p></div></div>' +
      '<div class="scn-item"><span class="scn-no">2</span><div><b>약속 시간에서 어긋나</b>' +
        '<p class="scn-quote">“나 지금 출발했어.” “벌써 십 분 지났는데?”</p>' +
        '<p><b>왜 터지냐면</b> ' + (withP && c.cmp.clash >= 2 ? '두 원국에 부딪히는 자리가 ' + c.cmp.clash + '쌍이나 있어. 같은 자리에서 방향이 달라.' : '둘의 시간 감각이 서로 달라. 한쪽은 여유를, 한쪽은 정확함을 지키려 해.') + ' 늦는 쪽은 미안함을, 기다리는 쪽은 “나만 기다린다”는 서운함을 쌓아.</p>' +
        '<p class="scn-fix"><b>화해하는 법</b> — 약속 시간을 정할 때 “나 지금 나가”가 아니라 “출발 전에 한 번 카톡”. 늦을 것 같으면 “십 분 늦어”. 둘 다 지치는 말은 “또 늦었네”가 아니라 “다음엔 십 분 일찍 출발하자”야.</p></div></div>' +
      '<div class="scn-item"><span class="scn-no">3</span><div><b>피곤할 때 말투가 툭툭</b>' +
        '<p class="scn-quote">“지금 말하기 싫어.” “왜 나한테만 그래?”</p>' +
        '<p><b>왜 터지냐면</b> ' + (c.mask >= 55 ? '평소에 참는 쪽이라, 집에 와서 피곤하면 그 참은 게 말투로 먼저 나와.' : '평소에 감정이 얼굴에 다 나오는 쪽이라, 피곤할 때 말투가 먼저 나가. 상대는 그게 자기 때문인 줄 알아.') + '</p>' +
        '<p class="scn-fix"><b>화해하는 법</b> — 피곤한 날의 문장을 미리 정해 둬. “오늘은 말이 툭툭 나올 수 있어. 나중에 다시 말할게.” 이 한 문장이면 상대는 기다려 줄 수 있어.</p></div></div>' +
      '</div>';
    out.push(v29Ch(5, '부딪히는 지점', '싸우면 누가 먼저 우나',
      v29Ev(c, withP
        ? '일주 ' + c.sjWord + ' · ' + pn + ' 일주 ' + c.pWord + ' · 궁합 ' + c.cmp.score + ' · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍'
        : '일주 ' + c.sjWord + ' · 원국 내 충 ' + c.pro.inner.chung.length + ' · 그 밖 ' + c.pro.inner.other.length + ' · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개') +
      P(withP
        ? '부딪히는 지점은 늘 같아. 내용이 아니라 순서야. 너는 확인을 먼저 원하고, ' + eun(pn) + ' ' + (c.rel === 'ipress' || c.rel === 'press' ? '숨 쉴 틈을 먼저 원해.' : '말의 결론을 먼저 원해.')
        : '사람과 부딪히는 지점은 늘 같아. 내용이 아니라 순서야. 너는 결론을 먼저 원해. 그래서 관계가 정해지기 전에 혼자 마음을 정해 두고, 그 속도 차이에서 먼저 지쳐.',
        '같은 말을 해도 순서가 다르면 싸움이 돼. 이건 성격이 아니라 원국에 적힌 결이야. ' + ig.shadow + '.') +
      (withP ? compatGrid([
        ['끌리는 자리', c.cmp.pull + '쌍'],
        ['부딪히는 자리', c.cmp.clash + '쌍'],
        ['궁합', c.cmp.score + ' /100'],
        ['두 사람 관계', c.relLabel[0]]
      ]) : compatGrid([
        ['원국 안 부딪힘', (c.pro.inner.chung.length + c.pro.inner.other.length) + '자리'],
        ['원국 안 묶임', c.pro.inner.hap.length + '자리'],
        ['식상 · 표현', sp.sik + '개'],
        ['관성 · 참음', sp.gwan + '개']
      ])) +
      v29Sig('scenario', '부딪힘 시나리오 3대장', sc) +
      P('셋 중에 제일 자주 나오는 것 하나만 골라. 그리고 그 장면에서 화해하는 문장을 외워 둬. 셋 다 고치려고 하면 둘 다 지쳐.',
        ym(c.g3) + ' 무렵이 둘이 제일 크게 부딪히는 달이야. 그 전에 이 세 장면을 한 번씩 꺼내 봐.') +
      v29Share('이 둘은 말로 안 풀리고 밥으로 풀려.')));

    /* 06 — 오행 궁합 */
    var pe = m29MatchPair(c);
    var meImg = m29ElImage(c.meEl), peImg = pe ? m29ElImage(pe) : '';
    out.push(v29Ch(6, '오행 궁합', '점수와 근거',
      v29Ev(c, withP
        ? '일간 ' + ig.ko + '(당신) · ' + c.pIg.ko + '(' + pn + ') · ' + c.relLabel[0] + ' · 궁합 ' + c.cmp.score + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍'
        : '일간 ' + ig.ko + ' · 오행 ' + v29ElCounts(c) + ' · 용신 ' + c.pro.yongsin.yongKo) +
      (withP ? gaugeHtml(c.pct, c.pct >= 65 ? '오래 갈 결' : c.pct >= 48 ? '맞출 수 있는 결' : '한쪽이 많이 참아야 하는 결', '일간 오행 · 일지 · 현재 관계 상태를 합산', '/100') : '') +
      P(withP
        ? '너는 <b>' + ig.ko + '(' + ig.img + ')</b>, ' + eun(pn) + ' <b>' + c.pIg.ko + '(' + c.pIg.img + ')</b>이야. ' + c.relLabel[0] + '이고, ' + c.relLabel[1] + '.'
        : '상대 생일을 안 넣었으니 점수는 안 만들게. 대신 네 결만 볼게. ' + ig.core + '.',
        withP
          ? '오행으로 보면 너는 ' + meImg + ' 쪽이 강하고, ' + pn + '은 ' + peImg + ' 쪽이 강해. ' + (
            c.meEl === pe ? '같은 오행이라 편하고 말이 잘 통해. 대신 자극이 적어서 편한 대로 굳어. 한 달에 한 번은 서로 다른 걸 해 봐.' :
              (c.meEl === 'hwa' && pe === 'su') || (c.meEl === 'su' && pe === 'hwa') ? '한쪽은 불, 한쪽은 물이야. 싸우면 김이 나. 근데 그 김이 식으면 밥이 되지. 둘의 다툼은 대개 밥상에서 풀려.' :
                (c.meEl === 'mok' && pe === 'geum') || (c.meEl === 'geum' && pe === 'mok') ? '한쪽은 나무, 한쪽은 쇠야. 쇠가 나무를 자르는 자리라, 말이 칼처럼 나갈 때가 있어. 칼을 내려놓는 건 늘 말을 아끼는 쪽 차례야.' :
                  (c.meEl === 'to' && pe === 'mok') || (c.meEl === 'mok' && pe === 'to') ? '한쪽은 흙, 한쪽은 나무야. 나무가 흙을 파고드는 자리라, 한쪽이 자꾸 참고 다른 쪽이 그걸 모를 수 있어.' :
                    (c.meEl === 'su' && pe === 'to') || (c.meEl === 'to' && pe === 'su') ? '한쪽은 물, 한쪽은 흙이야. 흙이 물길을 막는 자리라, 답답할 때가 있어. 물길을 터 주는 한마디가 둘을 살려.' :
                      '서로 다른 오행이 만나서 서로의 빈자리를 채우는 자리야. 채우는 쪽이 있으면 확인을 요구하는 쪽도 있어. 그게 어느 쪽인지 알면 싸움이 줄어.')
          : '네 사주는 ' + meImg + ' 기운이 강하고 ' + m29ElImage(c.lack) + ' 기운이 비어 있어. 그 빈자리를 가진 사람이 오면 편하겠지만, 그 사람이 오래 갈 사람인지는 두 번째 만남에서 알게 돼.') +
      (withP ? compatGrid([
        ['감정 온도', (c.pct - 6) + ' /100'],
        ['대화 궁합', Math.min(94, c.pct + 4) + ' /100'],
        ['생활 궁합', Math.max(28, c.pct - 12) + ' /100'],
        ['오래 갈 힘', (c.pct - 2) + ' /100']
      ]) : '') +
      P('점수가 높다고 좋은 궁합은 아니야. 어디서 부딪히는지가 답이야.',
        '점수가 낮게 나오는 자리는 대개 오행이 겹치는 자리야. 같은 기운이 둘이면 편하지만 자극이 없고, 없는 기운을 서로 비워 두면 그 자리에서 계속 확인을 요구해.') +
      v29Share('점수가 높다고 좋은 궁합은 아니야. 어디서 부딪히는지가 답이야.')));

    /* 07 — 말하지 않는 것 */
    out.push(v29Ch(7, '말하지 않는 것', '숨긴 본심',
      v29Ev(c, withP
        ? '일주 ' + c.sjWord + ' · ' + pn + ' 일주 ' + c.pWord + ' · ' + pn + ' 일간 ' + c.pIg.ko + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개'
        : '일주 ' + c.sjWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 용신 ' + c.pro.yongsin.yongKo) +
      P(withP
        ? eun(pn) + ' <b>' + c.pIg.ko + ' 일간</b>이야. ' + c.pIg.core + '이고, ' + c.pIg.part + '인 쪽이야.'
        : '상대 원국이 없으니 이 장은 네가 말하지 않는 것으로 대신할게. ' + ig.shadow + '.',
        withP
          ? '이 사람이 말하지 않는 건 싫어서가 아니야. 아직 말할 준비가 안 된 거야. 그 둘은 완전히 달라.'
          : '말하지 않고 알아주기를 기다리다가, 알아듣지 못하면 혼자 결론을 내. 그 결론이 이 사주에서 관계를 제일 많이 깨뜨려.') +
      (withP && pp ? P('그 사람의 일지 운성은 ' + (function () {
        var u = pp.unseong ? pp.unseong.filter(function (x) { return x.at === '일지'; })[0] : null;
        return u ? '<b>' + u.name + '(' + (UNSEONG_HAN[u.name] || '') + ')</b> — ' + (UNSEONG_SAY[u.name] || '') : '계산되지 않음';
      })() + '. 겉으로 드러나는 태도와 속에서 정리하는 속도가 다르다는 뜻이야.') : P('네 원국의 일지 운성은 ' + (function () {
        var u = unseongAt(c, '일지');
        return u ? '<b>' + u.name + '(' + (UNSEONG_HAN[u.name] || '') + ')</b> — ' + (UNSEONG_SAY[u.name] || '') : '계산되지 않음';
      })() + '. 그래서 겉과 속의 속도가 달라.')) +
      v29Scenes('말하지 않는 것의 얼굴', [
        { k: '숨기는 말', q: '“별거 아니야.”', a: '둘 다 “별거 아니야”라고 하고 속으로는 다 세지. 그 셈이 세 개를 넘으면 어느 날 한 번에 나와. 상대는 그때 처음 듣지.' },
        { k: '숨기는 행동', q: '“바빠서 연락 못 했어.”', a: '연락이 뜸해지면 확인하고 싶어지지. 그런데 캐묻는 질문엔 문을 닫아. “언제부터 바빴어?”로 바꾸면 대답이 나와.' },
        { k: '숨기는 시기', q: '“우리 얘기 좀 하자.”', a: ym(c.g2) + ' 무렵이 말문이 열리는 달이야. 그 전에 캐물으면 더 닫혀.' }
      ]) +
      P('이 장을 읽고 둘이 할 일은 하나야. 말하지 않은 걸 짐작하지 말고 한 번 물어보는 것. 짐작은 대개 틀리고, 그 틀린 짐작이 관계를 오래 끌고 가.',
        '숨긴 본심을 꺼내는 질문은 정해져 있어. “왜 그러냐”고 묻지 말고 “언제부터 그랬는지”를 물어. 이유를 물으면 방어가 나오고, 시점을 물으면 설명이 나와.') +
      v29Share('말하지 않은 건 짐작하지 말고 한 번 물어봐. 짐작은 대개 틀려.')));

    /* 08 — 생활 궁합 */
    out.push(v29Ch(8, '생활 궁합', '돈·시간·가족',
      v29Ev(c, withP
        ? '궁합 ' + c.pct + '/100 · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍 · 일간 ' + ig.ko + ' · ' + c.pIg.ko
        : '일주 ' + c.sjWord + ' · 오행 ' + v29ElCounts(c) + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개') +
      compatGrid(withP ? [
        ['돈', Math.max(28, c.pct - 14) + ' /100'],
        ['시간', (c.pct - 4) + ' /100'],
        ['가족', Math.max(30, c.pct - 18) + ' /100'],
        ['대화', Math.min(94, c.pct + 2) + ' /100']
      ] : [
        ['돈', '들어온 돈은 먼저 묶어 둬야 남아'],
        ['시간', '약속을 미루기보다 몰아서 하는 쪽이야'],
        ['가족', '말보다 챙김으로 표현해'],
        ['대화', ig.talk]
      ]) +
      v29Scenes('생활에서 부딪히는 세 장면', [
        { k: '돈', q: '“이번 달 우리 얼마 썼게?”', a: (c.many === 'mok' ? '쓸 곳을 정하면 크게 쓰고, 정하지 않으면 새는 자리가 많아.' : c.many === 'hwa' ? '기분이 오르면 지르고, 식으면 후회해. 그 지름이 둘 사이 온도를 흔들어.' : c.many === 'to' ? '모아 두는 쪽이라 상대의 지출이 크게 보여.' : c.many === 'geum' ? '정확하게 나누는 쪽이라, 그 정확함이 차갑게 읽혀.' : '흐르는 대로 써. 통장이 비어야 알게 돼.') + ' 같이 쓰는 돈의 항목을 정해 두면 갈등이 절반으로 줄어.' },
        { k: '시간', q: '“주말에 뭐 해?”', a: '한쪽은 약속을 몰아서 하고, 한쪽은 매일을 같이 있고 싶어해. 그 속도를 말로 정해. “주말 하루는 우리, 하루는 각자”처럼.' },
        { k: '가족', q: '“부모님 얘기는 왜 피해?”', a: '가족 문제는 말로 정리되지 않아. 그래도 선을 정해 두면 상처가 덜 나. “이 얘기는 여기까지만”을 정해 두는 것만으로 달라져.' }
      ]) +
      P('관계를 오래 가게 하는 건 감정이 아니라 생활의 겹침이야. 돈, 시간, 가족. 이 셋을 석 달 안에 한 번도 말하지 않으면 편해지다가 조용히 끝나.',
        '이 사주는 생활의 문제를 감정의 문제로 바꿔 말하는 결이 있어. 그래서 돈 얘기가 서운함으로 나오고, 서운함이 상대에게는 계산으로 들려. 숫자로 말해. 숫자 앞에서는 둘 다 안 흔들려.') +
      v29Share('관계를 오래 가게 하는 건 감정이 아니라 생활의 겹침이야. 돈, 시간, 가족.')));

    /* 09 — 결혼으로 갈 수 있나 */
    out.push(v29Ch(9, '결혼으로 갈 수 있나', '가능성과 조건',
      v29Ev(c, withP
        ? '궁합 ' + c.pct + '/100 · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 재성 ' + sp.jae + '개 · 갈림의 달 ' + ym(c.g3)
        : '일주 ' + c.sjWord + ' · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 갈림의 달 ' + ym(c.g3)) +
      P(withP && c.pct >= 60 ? '갈 수 있어. 조건은 하나야. <b>네가 참는 방식을 바꿔야</b> 해.'
        : withP ? '반반이야. 지금 방식을 유지하면 오래 붙어 있다가 조용히 끝나는 쪽이야.'
          : '상대 원국 없이 단정할 수는 없어. 다만 네 쪽 조건은 분명해. <b>' + ig.need + '</b>' + josaTail(ig.need, '이/가') + ' 없으면 오래 가지 못해.',
        '혼인은 감정의 크기로 정해지지 않아. 불편한 것을 말할 수 있는가로 정해져. 이 사주는 그것이 되지 않으면 1년을 넘기지 못해.',
        '혼인으로 가는 조건을 명리로 정리하면 셋이야. 관성이 관계의 틀을 받아들이는지, 인성이 가족의 개입을 견디는지, 그리고 재성이 생활의 몫을 나눌 수 있는지.') +
      doList([
        '편한 걸 사랑이라고 부르지 마. 편한 관계는 말하지 않아도 유지되지만, 말하지 않으면 끝나',
        '서운한 건 그날 안에 짧게 말해. 다음 날로 넘기면 앙금이 돼',
        '석 달 안에 돈·시간·가족 얘기를 한 번씩은 꺼내 봐'
      ]) +
      P('이 사주는 ' + (sp.gwan >= 2 ? '틀을 중요하게 여기는 편이라 혼인 이야기가 나오면 진지하게 받아들여.' : '틀보다 사람을 먼저 보는 편이라 혼인은 늦게 정해져.') + ' ' +
        (sp.inp >= 2 ? '가족의 의견이 오래 남는 자리이니, 둘이 먼저 정한 뒤에 알리는 순서가 좋아.' : '가족의 개입이 적은 자리라 둘의 결정으로 정리돼.'),
        '시기로는 ' + ym(c.g3) + '이 갈림의 달이야. 이 달에 방향이 정해지지 않으면 다음 해로 넘겨. 넘긴다고 끝나지는 않지만, 같은 자리에서 반복돼.') +
      v29Share('혼인은 감정의 크기가 아니라, 불편한 걸 말할 수 있는지로 정해져.')));

    /* 10 — 이 둘 사이를 깨는 제3자 유형 */
    out.push(v29Ch(10, '이 둘 사이를 깨는 제3자 유형', '조심해야 할 사람',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 식상 ' + sp.sik + '개 · 관성 ' + sp.gwan + '개 · 인성 ' + sp.inp + '개 · 도화 ' + (c.pro.sinsal.sal.some(function (s) { return s.name === '도화살' || s.name === '홍염살'; }) ? '있음' : '없음')) +
      '<div class="v29-types">' +
        '<div class="v29-tcard"><span class="tc-no">유형 하나</span><b>둘 중 하나에게만 다정한 사람</b>' +
          '<em>첫인상</em><p>한쪽에게는 친절하고, 다른 쪽에게는 어색해. 그 차이를 너는 금방 알아.</p>' +
          '<em>결정적 신호</em><p>“걔가 너보다 나를 더 이해해”라는 말이 어느 쪽 입에서 나와.</p>' +
          '<em>대처법</em><p>상대에게 그 사람 얘기를 하지 마. 그리고 그 사람과 단둘이 있는 자리를 만들지 마.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 둘</span><b>싸움을 옮겨 다니는 사람</b>' +
          '<em>첫인상</em><p>“둘이 싸웠다며? 무슨 일이야?” 하고 먼저 물어봐.</p>' +
          '<em>결정적 신호</em><p>네가 한 말이 상대에게 다르게 전해져 있어. 그리고 그 사람이 둘 사이에 서 있어.</p>' +
          '<em>대처법</em><p>싸운 얘기는 그 사람에게 하지 마. “둘이 해결할게” 한 문장으로 끝내.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 셋</span><b>확신을 흔드는 비교 대상</b>' +
          '<em>첫인상</em><p>“너보다 걔가 더 잘 맞아 보여”라는 말을 웃으면서 해.</p>' +
          '<em>결정적 신호</em><p>둘 중 한쪽이 그 사람과 자꾸 비교돼. 비교가 시작되면 둘은 같은 편이 아니야.</p>' +
          '<em>대처법</em><p>“우리끼리 정할게.” 그 사람 앞에서는 서로의 편을 들어 줘. 밖에서 흔들리면 안에서 더 단단해져.</p></div>' +
      '</div>' +
      P('제3자는 다른 사람만이 아니야. 어제의 너, 전 남자친구, 전 여자친구도 제3자야. 지난 이야기를 자주 꺼내는 쪽이 있으면 그게 먼저 깨.',
        '둘 사이를 지키는 건 서로를 의심하지 않는 게 아니라, 밖에서 흔들릴 때 서로의 편을 드는 거야.') +
      v29Share('제3자는 남만이 아니야. 지난 이야기를 자주 꺼내는 쪽이 먼저 깨.')));

    /* 11 — 10년 대운 */
    out.push(v29Ch(11, '10년 대운', '둘의 리듬이 바뀌는 때',
      v29Ev(c, '지금 ' + c.age + '세 · ' + c.dwNow + ' 대운(' + c.dwNowRange + ') · 다음 판 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세') +
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 결이 같아. 둘의 리듬이 그대로 남아)' : ' (지금 판과 결이 달라. 둘의 리듬이 바뀌어)'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '네가 가장 크게 움직이는 때야. 그때 둘의 리듬을 맞춰 둬', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '네가 먼저 지치는 때야. 그때는 혼자 있는 시간을 남겨 둬', key: false }
      ]) +
      energyChart(c) +
      P('지금 판은 <b>' + c.dwNow + '</b>이야. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열려. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 둘의 리듬도 바뀌어. 같은 사람인데도 그때는 다르게 보일 수 있어. 그때까지 버티는 게 아니라, 지금 리듬을 맞춰 둬야 해.') +
      P('대운은 둘을 갈라놓지 않아. 다만 같은 두 사람을 다르게 보게 만들어. 그 눈이 바뀌는 때가 이 판이야.') +
      v29Share('판이 바뀌면 둘의 리듬도 바뀌어. 그때까지 버티는 게 아니라 지금 맞춰 둬.')));

    /* 12 — 마지막 한마디 */
    out.push(v29Ch(12, '마지막 한마디', '동자의 당부',
      v29Ev(c, '일주 ' + c.sjWord + (withP ? ' · 궁합 ' + c.cmp.score + ' · 끌림 ' + c.cmp.pull + '쌍 · 부딪힘 ' + c.cmp.clash + '쌍' : ' · 원국 내 충 ' + c.pro.inner.chung.length + '자리') + ' · 제일 크게 부딪히는 달 ' + ym(c.g3)) +
      sumBox([
        '둘이 싸우는 건 내용이 아니라 순서야. 순서만 바꿔.',
        ym(c.g3) + ' 무렵이 제일 크게 부딪히는 달이야. 그 전에 세 장면을 한 번씩 꺼내 봐.',
        '말로 안 풀리면 밥을 차려. 이 둘은 밥상에서 풀려.'
      ], '3줄 요약') +
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P('궁합은 맞는지가 아니라, 어긋난 걸 말할 수 있는지로 정해져. 그 한 번이 관계를 반년 늘려.',
        '오늘은 결론을 미뤄도 돼. 다만 ' + ym(c.g3) + '까지는 한 번 말해.',
        '내가 두 사람에게서 본 건 점수가 아니라 순서야. 순서를 바꾸면 같은 두 사람도 다른 관계가 돼.') +
      v29Share('궁합은 맞는지가 아니라, 어긋난 걸 말할 수 있는지로 정해져.')));

    return out;
  }

  /* ----------------------------------------------------------
     v29 신년운세 · 청운 도령 (청량·담백 선비체 · 청자 '당신')
     금지 어미: ~하십시오 / ~시오 / ~일세 / ~하오 / ~습니다 / ~입니다 / ~합니다 / ~죠 / ~네요
     ---------------------------------------------------------- */
  function n29Grades(c) { return v29Grades(c); }
  function n29MonthMsg(x) {
    var star = x.star || 3, sip = x.sip || '';
    var lead = star >= 5 ? '문이 활짝 열리는 달이에요. 미뤄 둔 결정을 이 달에 꺼내 보세요.'
      : star === 4 ? '문이 열려 있어요. 한 걸음 나가면 만나는 달이에요.'
        : star === 3 ? '무난한 달이에요. 새로 열기보다 하던 것을 다듬기 좋아요.'
          : star === 2 ? '조심하는 달이에요. 큰 결제와 큰 결정은 미뤄 보세요.'
            : '버티는 달이에요. 새로 시작하지 말고, 쉬어 가는 쪽이 남아요.';
    var tail = {
      편재: '재성이 걸렸어요. 들어오는 자리가 보이는 달이에요.',
      정재: '정재가 걸렸어요. 벌어 둔 것을 묶어 두기 좋아요.',
      식신: '식신이 걸렸어요. 만든 것에 값이 붙어요.',
      상관: '상관이 걸렸어요. 말이 앞서니 한 번만 더 다듬어 보내세요.',
      정관: '정관이 걸렸어요. 맡은 자리에서 신뢰가 쌓여요.',
      편관: '편관이 걸렸어요. 압박이 먼저 오니 서두르지 마세요.',
      정인: '정인이 걸렸어요. 배우고 받아들이는 쪽이 남아요.',
      편인: '편인이 걸렸어요. 혼자 생각이 길어지지 않게 조심하세요.',
      비견: '비견이 걸렸어요. 내 편을 세우기보다 나누는 달이에요.',
      겁재: '겁재가 걸렸어요. 빌려주는 돈은 잊을 수 있는 만큼만.'
    }[sip] || '';
    return lead + (tail ? ' ' + tail : '');
  }
  function n29GradeSig(c, rows, title) {
    var inner = '<div class="v29-grade">' + rows.map(function (x) {
      return '<div class="vg-row is-s' + x.star + '">' +
        '<div class="vg-top"><span class="vg-m">' + x.m + '월 <i>' + x.han + '</i></span>' +
        '<span class="vg-st" aria-label="별점 5점 만점에 ' + x.star + '점">' + v29Stars(x.star) + '</span>' +
        '<em class="vg-score">' + x.score + '</em></div>' +
        '<p class="vg-msg">' + n29MonthMsg(x) + '</p>' +
        '<p class="vg-avoid">피할 날 <b>' + x.days + '</b>' + (x.star >= 5 ? ' · 큰 결제만 피해요' : ' · 계약·큰 지출·고백은 미뤄요') + '</p>' +
        '</div>';
    }).join('') + '</div>';
    return v29Sig('grade', title, inner);
  }
  function n29Pick(c, sips) {
    var ms = c.s27.months.filter(function (x) { return sips.indexOf(x.sipseong) >= 0; });
    if (!ms.length) ms = c.s27.months.slice();
    return ms.slice().sort(function (a, b) { return b.score - a.score; })[0];
  }
  function v29FreeNewyear(c) {
    var sp = c.pro.sipseong, ig = c.ig, lackKo = v29Plain(c.lack), out = [];
    var badM = (c.s27.bad && c.s27.bad[0]) || c.s27.months[c.s27.months.length - 1];
    var goodM = (c.s27.good && c.s27.good[0]) || c.s27.months[0];
    out.push(v29Ch(1, '올해 문을 여는 사람, 미루는 사람', '2027년, 확신을 만드는 해',
      v29TypeBlock(c) +
      v29Scenes('당신은 이런 사람', [
        { k: '연초', q: '“올해는 진짜 해야지.”', a: '올해 계획은 머릿속에 벌써 다 있어요. 문제는 시작을 안 한다는 거예요. 연초에 세운 계획표가 2월이면 메모장 뒤편으로 가 있어요.' },
        { k: '결정 앞에서', q: '“조금 더 준비되면…”', a: '결정을 미루는 게 성격이 아니라, 확신이 없어서예요. 확신은 생각에서 안 와요. 해 봐야 보여요.' },
        { k: '내 유형', q: c.sjWord + ' 일주 · ' + ig.ko, a: ig.core + '. ' + ig.look + ' 사람이에요. 2027년 ' + josa(c.s27.pillar.han, '은/는') + ' 당신 일간에 <b>' + c.s27.hit.sipseong + '</b>' + josaTail(c.s27.hit.sipseong, '으로/로') + ' 들어와요.' }
      ]) +
      v29Scenes('찔리는 장면 셋', [
        { k: '하나', q: '“다음 주부터.”', a: '연초에 세운 계획표가 2월이면 메모장 뒤편으로 가 있어요.' },
        { k: '둘', q: '“준비될 때까지.”', a: '‘준비될 때까지’ 하다가 3월을 보내요.' },
        { k: '셋', q: '“다들 벌써 하던데.”', a: '남들이 다 움직인 뒤에야 마음이 급해져요.' }
      ]) +
      v29Meme('문은 준비가 끝나서 열리는 게 아니라, 열어 봐야 보여요.')));

    out.push(v29Ch(2, '올해 비는 자리, 채우는 자리', '어디서 먼저 지치는가',
      P('올해 흔들리는 건 운이 나빠서가 아니에요. <b>' + lackKo + '</b> 기운이 비어 있어서, 그 자리에서 먼저 지쳐요. 그 자리를 가진 사람에게 자꾸 기대게 되고, 그 사람이 흔들리면 하루도 같이 흔들려요.') +
      '<p class="v29-block-k">올해 먼저 지치는 까닭</p>' +
      doList([
        '2027년 정미(丁未)년은 당신 일간에 <b>' + c.s27.hit.sipseong + '</b>' + josaTail(c.s27.hit.sipseong, '으로/로') + ' 들어와요. ' + c.ny2027Head + '인 해예요.',
        '관성 ' + sp.gwan + '개, 재성 ' + sp.jae + '개, 인성 ' + sp.inp + '개예요. ' + (sp.gwan >= 2 ? '관성이 둘이면 올해 책임이 먼저 와요. 그 책임을 다 받으려다 지쳐요.' : sp.jae >= 2 ? '재성이 많으면 올해 돈이 도는 자리가 많아요. 그 자리를 다 쫓다가 지쳐요.' : '관성도 재성도 많지 않으니, 올해는 자주 보는 자리에서 사람이 나와요.'),
        '일주 ' + c.sjWord + ' · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' — ' + (c.pro.singang.level === '신약' ? '기운이 모자란 쪽이라 올해는 받아서 채워야 해요.' : c.pro.singang.level === '신강' ? '기운이 넘치는 쪽이라 올해는 밀어붙이지 말고 흘려보내야 해요.' : '기운이 고른 쪽이라 한 가지만 골라 꾸준히 하면 남아요.')
      ]) +
      v29Meme('올해 흔들리는 자리는 정해져 있어요. 사람이 아니라 자리예요.')));

    out.push(v29Ch(3, '새해 첫 카톡, 이렇게 보내요', '상황별 반응 세 장면',
      v29Scenes('새해 첫 카톡 세 장면', [
        { k: '오래된 사람에게', q: '“새해 복 많이 받아.”', a: '짧게 보내는 건 좋아요. 다만 그 한 줄에 “올해는 한 번 보고 싶다”를 붙여 보세요. 문이 열린 달의 안부는 인사가 아니라 약속이 돼요.' },
        { k: '연락이 끊겼던 사람에게', q: '“잘 지내?”', a: '거창하게 묻지 마세요. “지난번에 빌린 책, 아직 있으면 이번 달에 가지러 가도 될까.” 답할 이유가 있는 한 줄이 문을 열어요.' },
        { k: '거래처·회사 사람에게', q: '“올해도 잘 부탁드려요.”', a: '인사 뒤에 “1월에 짧게 이야기 한 번 나눌 수 있을까요?”를 붙이세요. 2027년은 ' + ym(c.g1) + '에 문이 열려요. 그 달에 만난 사람이 오래 남아요.' }
      ]) +
      P(ym(c.g2) + ' 무렵이 사람이 움직이는 두 번째 문이에요. 그때 자리에 나가 있어야 만나요.') +
      v29Meme('문이 열린 달의 안부는 인사가 아니라 약속이 돼요.')));

    out.push(v29Ch(4, '올해 가장 조심할 달', '조심할 달과 사람, 봉인된 장에서 짚어 드려요',
      P('2027년에서 가장 조심할 달은 <b>' + badM.m + '월 ' + badM.han + '</b>이에요. 두 번째는 ' + ((c.s27.bad && c.s27.bad[1]) ? c.s27.bad[1].m + '월 ' + c.s27.bad[1].han : '연말 무렵') + '이고요. 가장 좋은 달은 <b>' + goodM.m + '월 ' + goodM.han + '</b>이에요. 그 밖의 열두 달은 등급표에서 별점으로 보여 드려요.') +
      P('올해 당신의 속도를 빼앗는 사람 셋의 이름만 먼저 적어 둘게요.') +
      '<ul class="v29-peek">' +
        '<li><b>첫째</b> 확신만 주고 책임은 미루는 사람</li>' +
        '<li><b>둘째</b> 가까이 두면 당신의 속도를 빼앗는 사람</li>' +
        '<li><b>셋째</b> 올해의 비교 대상</li>' +
      '</ul>' +
      P('셋의 얼굴과 거리 두는 법은 봉인된 10장에, 열두 달 등급표와 피할 날짜는 06장과 07장에 있어요.') +
      funMeter(c) +
      '<p class="cliff-line"><span class="cl-mark">封</span>열두 달 등급표와 피할 날짜 — 06장과 07장에 있어요. 오늘은 여기까지.</p>' +
      v29Meme('조심할 달은 나쁜 달이 아니라, 결정을 미루면 오히려 남는 달이에요.')));

    return out;
  }

  function v29PaidNewyear(c) {
    var sp = c.pro.sipseong, sd = c.seed, out = [];
    var g = n29Grades(c), h1 = g.slice(0, 6), h2 = g.slice(6, 12);
    var best = c.s27.good[0], bad = c.s27.bad[0];
    var y2028 = PR_.yearPillar(2028);
    var jae = sp.jae, gwan = sp.gwan;

    /* 05 — 2027 정미년, 오는 판 */
    out.push(v29Ch(5, '2027 정미년, 오는 판', '한 해의 큰 결',
      v29Ev(c, '일간 ' + c.ig.ko + ' · 2027 ' + c.s27.pillar.han + '(' + c.s27.hit.sipseong + ') · 일지 ' + E.BRANCH[c.sj.dayBranch] + ' 대조 · ' + c.pro.singang.level + ' ' + c.pro.singang.score + ' · 용신 ' + c.pro.yongsin.yongKo + ' · 재성 ' + jae + '개 · 관성 ' + gwan + '개') +
      P('2027년은 <b>정미(丁未)년</b>이에요. 일간 <b>' + c.ig.ko + '(' + c.ig.han + E.EL_HAN[E.elOfStem(c.sj.dayStem)] + ')</b>에 정화가 <b>' + c.s27.hit.sipseong + '</b>' + josaTail(c.s27.hit.sipseong, '으로/로') + ' 들어오는 해예요.',
        '<b>' + c.ny2027Head + '</b>이에요. ' + c.ny2027Body + '.',
        '한 해를 한 줄로 줄이면 이렇습니다. <b>' + c.ny2027Sum + '</b>.',
        '그래서 2027년에 물어야 할 것은 무엇이 오느냐가 아니라, 무엇을 남기느냐예요. 흐름은 들어오는 양으로 정해지지 않고, 남기는 방식으로 정해집니다.') +
      monthBars(c, { cap: '2027년 열두 달의 흐름입니다. 막대가 길수록 그 달에 문이 크게 열립니다.' }) +
      v29Scenes('2027년의 세 장면', [
        { k: '1월', q: '“올해 뭐부터 하지?”', a: (g[0].star >= 4 ? '문이 열려 있어요. 미뤄 둔 결정 하나를 이 달에 꺼내면 연말까지 갑니다.' : '조용한 달이에요. 벌이려 하지 말고, 올해 할 것 하나만 적어 두세요.') },
        { k: '가장 좋은 달', q: best.m + '월 ' + best.han, a: '이 달에 시작한 일이 연말까지 남아요. 미뤄 둔 말도 이 달에 꺼내면 잘 전해집니다.' },
        { k: '조심할 달', q: bad.m + '월 ' + bad.han, a: '나쁜 달이 아니라, 결정을 미루면 오히려 남는 달이에요. 큰 결제와 계약은 이 달을 피하세요.' }
      ]) +
      P('해법은 셋이에요. 하나, 올해 가장 하고 싶은 것 하나만 적어요. 둘, 그 하나를 가장 좋은 달로 미뤄요. 셋, 조심할 달에는 아무것도 새로 시작하지 않아요.') +
      v29Share('2027년은 무엇이 오느냐가 아니라, 무엇을 남기느냐로 갈려요.')));

    /* 06 — 상반기 등급표 */
    out.push(v29Ch(6, '열두 달 등급표 · 상반기', '1월~6월 별점과 피할 날짜',
      v29Ev(c, '2027 정미년 월운(월주)을 일지 ' + E.BRANCH[c.sj.dayBranch] + '에 대조한 값 · 상반기 가장 좋은 달 ' + h1.slice().sort(function (a, b) { return b.score - a.score; })[0].m + '월 · 가장 조심할 달 ' + h1.slice().sort(function (a, b) { return a.score - b.score; })[0].m + '월') +
      n29GradeSig(c, h1, '열두 달 등급표 · 상반기') +
      P('1월부터 6월까지를 별점으로 매겼어요. 별이 다섯 개면 문이 활짝 열린 달, 두 개 이하면 버티는 달이에요.',
        '상반기에서 가장 좋은 달은 <b>' + h1.slice().sort(function (a, b) { return b.score - a.score; })[0].m + '월 ' + h1.slice().sort(function (a, b) { return b.score - a.score; })[0].han + '</b>이에요. 미뤄 둔 결정은 이 달에 꺼내 보세요.',
        '가장 조심할 달은 <b>' + h1.slice().sort(function (a, b) { return a.score - b.score; })[0].m + '월 ' + h1.slice().sort(function (a, b) { return a.score - b.score; })[0].han + '</b>이고요. 이 달에는 계약과 큰 지출, 고백을 미뤄요.') +
      P('피할 날짜는 그 달에 큰 결제·계약·고백을 피하면 좋은 날이에요. 모든 날을 조심하라는 뜻은 아니고, 큰 결정만 그날을 비우라는 뜻이에요.') +
      v29Share('문이 열린 달에는 움직이고, 닫힌 달에는 정리하세요.')));

    /* 07 — 하반기 등급표 */
    out.push(v29Ch(7, '열두 달 등급표 · 하반기', '7월~12월 별점과 피할 날짜',
      v29Ev(c, '2027 정미년 월운(월주)을 일지 ' + E.BRANCH[c.sj.dayBranch] + '에 대조한 값 · 하반기 가장 좋은 달 ' + h2.slice().sort(function (a, b) { return b.score - a.score; })[0].m + '월 · 가장 조심할 달 ' + h2.slice().sort(function (a, b) { return a.score - b.score; })[0].m + '월') +
      n29GradeSig(c, h2, '열두 달 등급표 · 하반기') +
      P('7월부터 12월까지예요. 하반기는 돈이 도는 달과 새는 달이 갈려요. 별이 다섯 개인 달에는 받아 두고, 별이 적은 달에는 새로 쓰지 마세요.',
        '하반기에서 가장 좋은 달은 <b>' + h2.slice().sort(function (a, b) { return b.score - a.score; })[0].m + '월 ' + h2.slice().sort(function (a, b) { return b.score - a.score; })[0].han + '</b>이에요. 새 계약과 새 사람은 이 달에 맞춰 보세요.',
        '가장 조심할 달은 <b>' + h2.slice().sort(function (a, b) { return a.score - b.score; })[0].m + '월 ' + h2.slice().sort(function (a, b) { return a.score - b.score; })[0].han + '</b>이고요. 이 달에 나가는 돈은 대개 유지비예요. 새로 사는 것은 다음 달로 미뤄 보세요.') +
      P('연말에 남는 것은 올해 만든 것뿐이에요. 말로 한 것은 남지 않아요.') +
      v29Share('하반기는 돈이 도는 달과 새는 달이 갈려요. 별이 적은 달에는 새로 쓰지 마세요.')));

    /* 08 — 돈·사람·조심할 달 정리 */
    out.push(v29Ch(8, '돈·사람·조심할 달 정리', '2027 한 해 정리',
      v29Ev(c, '재성 ' + jae + '개 · 관성 ' + gwan + '개 · 인성 ' + sp.inp + '개 · 가장 좋은 달 ' + best.m + '월 · 조심할 달 ' + bad.m + '월 · 2028 ' + y2028.han) +
      compatGrid([
        ['돈', c.nyMoney],
        ['돈이 도는 달', c.g1.getMonth() + 1 + '월 · ' + c.g2.getMonth() + 1 + '월'],
        ['사람이 오는 달', c.g2.getMonth() + 1 + '월 무렵'],
        ['조심할 달', bad.m + '월 · ' + best.m + '월은 좋은 달']
      ]) +
      P('2027년 재물은 <b>' + c.nyMoney + '</b>이에요. 재성의 개수는 ' + jae + '개이고, 이 해의 재물은 한 번에 크게 들어오는 방식이 아니라 여러 번 작게 들어와 합쳐지는 방식이에요.',
        (jae >= 3 ? '들어오는 문은 넓지만 나가는 자리도 함께 넓어요. 쓰는 기준을 먼저 정해야 남습니다.' : jae === 0 ? '들어오는 문이 좁아요. 새로 벌이기보다 새는 자리를 막는 것이 먼저입니다.' : '들어오는 만큼 나가는 구조예요. 남기는 것은 버는 것이 아니라 줄이는 데서 나와요.'),
        '2027년 일은 관성의 자리로 봅니다. 관성이 ' + gwan + '개이고, 이 해의 천간이 ' + josa(c.s27.hit.sipseong, '으로/로') + ' 들어와요. ' + (gwan >= 2 ? '관성이 둘 이상이면 조직 안에서 인정받는 해지만, 그만큼 책임이 먼저 옵니다.' : '관성이 많지 않으면 스스로 만든 일에서 성과가 나요. 이직은 서두르지 마세요.'),
        '2028년은 <b>' + y2028.han + '</b>년이에요. 2027년에 남긴 것이 2028년에 쓰여요. 그래서 올해는 벌이는 해가 아니라 남기는 해예요.') +
      doList([
        ym(c.g1) + '에 들어오는 돈은 오래 남아요. 그 달에 시작한 일이 연말까지 갑니다',
        bad.m + '월에 나가는 돈은 대부분 유지비예요. 새로 사는 것은 다음 달로 미뤄 보세요',
        '연말에 남는 것은 번 것보다 줄인 것에서 나와요'
      ]) +
      v29Share('올해는 벌이는 해가 아니라, 남기는 해예요.')));

    /* 09 — 움직여도 되는 달 */
    var mJob = n29Pick(c, ['정관', '편관', '정인']);
    var mMove = n29Pick(c, ['편인', '정인', '식신']);
    var mExam = n29Pick(c, ['정인', '편인', '식신', '상관']);
    out.push(v29Ch(9, '움직여도 되는 달', '이직·이사·시험',
      v29Ev(c, '2027 정미년 월운 · 관성 ' + gwan + '개 · 인성 ' + sp.inp + '개 · 식상 ' + sp.sik + '개 · 이직 ' + mJob.m + '월(' + mJob.han + ') · 이사 ' + mMove.m + '월(' + mMove.han + ') · 시험 ' + mExam.m + '월(' + mExam.han + ')') +
      tl([
        { when: mJob.m + '월 · ' + mJob.han, what: '이직·직무 이동에 좋은 달이에요. ' + josa(mJob.sipseong, '이/가') + ' 걸리고 점수는 ' + mJob.score + '이에요. 서류보다 사람을 먼저 만나 보세요', key: true },
        { when: mMove.m + '월 · ' + mMove.han, what: '이사·자리 이동에 좋은 달이에요. ' + josa(mMove.sipseong, '이/가') + ' 걸리고 점수는 ' + mMove.score + '이에요. 계약 전에 한 번 더 확인하세요', key: false },
        { when: mExam.m + '월 · ' + mExam.han, what: '시험·공부에 좋은 달이에요. ' + josa(mExam.sipseong, '이/가') + ' 걸리고 점수는 ' + mExam.score + '이에요. 머리보다 손으로 쓰며 익히세요', key: false },
        { when: bad.m + '월 · ' + bad.han, what: '조심할 달이에요. 이직·이사·시험 모두 이 달만 피하면 돼요', key: false }
      ]) +
      P('움직여도 되는 달은 정해져 있어요. 이직은 관성의 달, 이사는 인성의 달, 시험은 인성과 식상의 달이에요.',
        '다만 이 세 가지를 같은 달에 몰아넣지 마세요. 한 달에 하나씩만 움직여요. ' + bad.m + '월은 어느 쪽이든 피하세요.') +
      doList([
        '이직은 ' + mJob.m + '월에 면접을 잡아요. 그 전에 한 달은 서류만 다듬어요',
        '이사는 ' + mMove.m + '월에 계약해요. ' + bad.m + '월에는 잔금을 넘기지 마세요',
        '시험은 ' + mExam.m + '월 전에 한 달을 비워 두고, 그 달에만 집중해요'
      ]) +
      v29Share('움직이는 달은 정해져 있어요. 한 달에 하나씩만 움직여요.')));

    /* 10 — 올해 조심할 유형과 거리 */
    out.push(v29Ch(10, '올해 조심할 유형과 거리', '가까이 두면 새는 사람',
      v29Ev(c, '비겁 ' + sp.bi + '개 · 식상 ' + sp.sik + '개 · 관성 ' + gwan + '개 · 인성 ' + sp.inp + '개 · 2027 ' + c.s27.pillar.han + ' ' + c.s27.hit.sipseong) +
      '<div class="v29-types">' +
        '<div class="v29-tcard"><span class="tc-no">유형 하나</span><b>확신만 주고 책임은 미루는 사람</b>' +
          '<em>첫인상</em><p>“이번에 진짜 좋은 기회야.” 말은 크고, 결정은 늘 다음이에요.</p>' +
          '<em>결정적 신호</em><p>같이 하자고 해 놓고, 계약서 앞에서는 “조금만 더 생각해 보자”라고 해요.</p>' +
          '<em>거리 두기</em><p>“좋은 말은 고맙지만, 나는 문서로 보고 움직일게요.”라고 한 번만 말하세요.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 둘</span><b>가까이 두면 속도를 빼앗는 사람</b>' +
          '<em>첫인상</em><p>만나면 즐겁고 이야기가 잘 통해요. 그런데 헤어지고 나면 하루가 비어 있어요.</p>' +
          '<em>결정적 신호</em><p>당신이 하려던 일을 “나중에 하면 되지”라고 말해요. 그 말이 한 번은 설득력 있게 들려요.</p>' +
          '<em>거리 두기</em><p>약속의 빈도를 줄이고, 당신의 계획 이야기는 이미 시작한 뒤에 꺼내세요.</p></div>' +
        '<div class="v29-tcard"><span class="tc-no">유형 셋</span><b>올해의 비교 대상</b>' +
          '<em>첫인상</em><p>당신보다 조금 앞서 가는 것처럼 보이는 사람이에요.</p>' +
          '<em>결정적 신호</em><p>그 사람의 속도를 재다가, 당신이 어제 세운 계획을 오늘 못 지켜요.</p>' +
          '<em>거리 두기</em><p>그 사람의 달력이 아니라, 당신의 달력을 보세요. 2027년은 남의 속도가 아니라 당신의 달로 정해져요.</p></div>' +
      '</div>' +
      P('올해 당신의 속도를 지켜 주는 사람은 “천천히 해도 돼”라고 말해 주는 사람이에요. 그 한 마디를 해 주는 사람을 곁에 두세요.') +
      v29Share('올해는 남의 속도가 아니라, 당신의 달력으로 갑니다.')));

    /* 11 — 10년 대운 */
    out.push(v29Ch(11, '10년 대운', '판이 바뀌는 때',
      v29Ev(c, '지금 ' + c.age + '세 · ' + c.dwNow + ' 대운(' + c.dwNowRange + ') · 다음 판 ' + c.dwNextAge + '세 ' + c.dwNext + ' · 고점 ' + c.peakAge + '세 · 저점 ' + c.lowAge + '세') +
      tl([
        { when: '지금 · ' + c.age + '세', what: c.dwNow + ' 대운(' + c.dwNowRange + ') — ' + c.dwNowWhat, key: true },
        { when: c.dwNextAge + '세 · ' + c.dwNext, what: c.dwNextWhat + (c.dwSame ? ' (지금 판과 결이 같아요. 바뀌는 건 판이 아니라 당신이 하는 일이에요)' : ' (지금 판과 결이 달라요. 사람 보는 눈도 함께 바뀌어요)'), key: false },
        { when: '고점 · ' + c.peakAge + '세', what: '가장 크게 움직이는 때예요. 그때까지 쥔 것을 지키세요', key: false },
        { when: '저점 · ' + c.lowAge + '세', what: '버텨야 하는 때예요. 새로 벌이지 말고 지키세요', key: false }
      ]) +
      energyChart(c) +
      P('지금 판은 <b>' + c.dwNow + '</b>이에요. ' + c.dwNowWhat + '.',
        '다음 판은 <b>' + c.dwNextAge + '세</b>에 열려요. ' + c.dwNext + ' 대운이고, ' + c.dwNextWhat + '.',
        '판이 바뀌면 보는 눈이 먼저 바뀌어요. 그때까지는 새 일보다 해 오던 일을 다듬는 쪽이 남습니다.') +
      P('대운은 사람을 갑자기 바꾸지 않아요. 같은 사람을 다르게 보게 만들 뿐이에요. 그래서 다음 판에 무엇을 옮길지는 지금 정해 두는 것이 좋아요.') +
      v29Share('판이 바뀌면 보는 눈이 먼저 바뀌어요. 그때까지 해 오던 일을 다듬으세요.')));

    /* 12 — 마지막 한마디 */
    out.push(v29Ch(12, '마지막 한마디', '청운의 당부',
      v29Ev(c, '일주 ' + c.sjWord + ' · 2027 ' + c.s27.pillar.han + ' ' + c.s27.hit.sipseong + ' · 가장 좋은 달 ' + best.m + '월 · 조심할 달 ' + bad.m + '월 · 용신 ' + c.pro.yongsin.yongKo) +
      sumBox([
        '2027년은 뭐가 오느냐보다, 뭐를 남기느냐로 갈려요.',
        best.m + '월이 가장 좋은 달이고, ' + bad.m + '월이 조심할 달이에요. 큰 결정은 ' + best.m + '월로 미루세요.',
        '문은 준비가 끝나서 열리는 게 아니라, 열어 봐야 보여요.'
      ], '3줄 요약') +
      '<div class="pull">“' + c.toneEnd + '”</div>' +
      P('올해는 뭐가 오느냐보다 뭐를 남기느냐로 갈려요.',
        '문이 열리는 달은 정해져 있어요. 그때 어디에 있느냐가 답이에요.',
        '한 번에 크게 오는 해가 아니에요. 작게 여러 번 와서 합쳐져요.',
        '조심할 달은 나쁜 달이 아니라, 결정을 미루는 달이에요.',
        '받은 걸 어디에 둘지가 한 해의 값을 정해요.') +
      v29Share('겁먹지 마세요. 문은 열어 봐야 보여요.')));

    return out;
  }

  /* ----------------------------------------------------------
     v29 내 질문 1줄 직답 — 5종목 · 선생 보이스 · 질문 회피 없음
     ---------------------------------------------------------- */
  function qKindV29(q) {
    var s = String(q || '');
    if (/속마음|본심|마음|좋아하|좋아할|감정/.test(s)) return 'mind';
    if (/새 ?사람|다른 사람|소개|어떤 사람|누구/.test(s)) return 'new';
    if (/돈|재물|수입|매출|월급|통장|사업|투자|부업|빚|대출/.test(s)) return 'money';
    if (/일|직장|이직|취업|회사|커리어|진로/.test(s)) return 'work';
    if (/연애|결혼|사랑|썸|짝사랑|고백/.test(s)) return 'love';
    if (/인간관계|친구|동료|구설|인덕|귀인|뒷말|가족|사람/.test(s)) return 'relation';
    if (/건강|몸|아픔|병원/.test(s)) return 'health';
    if (/시험|공부|학업|자격증/.test(s)) return 'study';
    if (/언제|몇\s?월|몇\s?년|시기|달쯤|때쯤/.test(s)) return 'when';
    if (/연락|문자|카톡|전화|답장|만나/.test(s)) return 'contact';
    if (/먼저|내가|다가/.test(s)) return 'first';
    return 'default';
  }
  function qaV29(c) {
    var raw = String(c.question || '').trim();
    var q = raw || c.prod.defaultQ;
    var k = qKindV29(q), menu = c.menu, withP = c.hasPartner;
    var sp = c.pro.sipseong;
    var g1 = ym(c.g1), g2 = ym(c.g2), g3 = ym(c.g3), gb = ym(c.bad);
    var B = {
      wealth: {
        when: '문이 열리는 달은 ' + g1 + '이오. 두 번째 문은 ' + g2 + '일세. 큰 결제나 새 수입은 이 두 달에 맞추게. ' + gb + ' 무렵은 메우는 달이니 큰 결제를 미루게.',
        money: '돈은 새는 쪽부터 보게. 재성이 ' + sp.jae + '개요, 나가는 문이 더 넓네. ' + g1 + '에 들어오는 문이 열리니 그달에 받은 것은 ' + gb + ' 전에 묶어 두게. 구멍 셋은 05장에 있네.',
        work: '일은 관성이 ' + sp.gwan + '개일세. ' + (sp.gwan >= 2 ? '맡은 자리가 있는 쪽이라 그 자리에서 신뢰를 쌓는 것이 돈이 되네.' : '관성이 많지 않으니 스스로 만든 일에서 값이 붙네. 이직은 서두르지 말고 ' + g2 + ' 무렵에 움직이게.'),
        love: '돈 뒤에 사람 이야기가 따라오네. 비겁이 ' + sp.bi + '개라 사람에게 쓰는 돈이 크지. 한 달 사람 몫을 정해 두게. 정하지 않으면 그 사람이 정하게 되네.',
        relation: '사람에게 쓰는 돈은 정해 두게. 비겁이 ' + sp.bi + '개요, 밥값과 경조사가 제일 먼저 나가네. 한 달 몫을 정하고, 빌려주는 돈은 잊을 수 있는 만큼만 하게.',
        health: '몸은 돈과 따로 놀지 않네. ' + gb + ' 무렵에 지출도 커지고 몸도 지치기 쉬우니, 그달에는 무리한 일정을 잡지 말게.',
        study: '배워서 값 받는 쪽이 재주일세. 인성이 ' + sp.inp + '개요, 배운 것 하나만 골라 밖으로 꺼내 팔게. 배움만 길어지면 팔 시간이 없네.',
        new: '새 사람은 ' + g2 + ' 무렵에 들어오네. 다만 새 사람보다 먼저 정할 것은 사람에게 쓰는 돈의 한도일세.',
        contact: '연락은 명분으로 열게. 돈이 걸린 연락이라면 숫자를 먼저 적어 보내게. 말로 한 약속은 자네 기억에만 남네.',
        first: '먼저 움직여도 좋네. 다만 숫자를 먼저 적게. 잃으면 얼마인지 적어 보고 감당이 되면 하게.',
        mind: '그 사람 속내는 말이 아니라 행동으로 나오게. 연락이 오는 시간, 약속을 잡는 순서를 보게. “왜 그러냐”보다 “언제부터 그랬는지”를 물으면 대답이 나오네.',
        unknown: '질문을 한 줄로 줄여 보니, 결국 나가는 문 이야기일세. 제일 급한 것은 새는 구멍 하나를 막는 것일세. 셋은 05장에 있네.',
        default: '질문을 적지 않았으니 지금 제일 급한 것부터 짚겠네. 자네 통장은 버는 쪽보다 나가는 순서에서 새네. 05장의 세 구멍부터 보게.'
      },
      love: {
        when: '방향이 바뀌는 달은 ' + g1 + '이에요. 그 달에 한 번은 불편한 말을 꺼내요. 피하면 여섯 달 뒤에 더 크게 와요. ' + gb + ' 무렵의 밤에는 아무것도 보내지 마세요. 어머, 그 밤에 쓴 문자는 아침에 읽으면 부끄러워져요.',
        money: '돈 얘기가 나왔네요. 이 관계에서 돈은 온도를 재는 자리예요. 나눠 쓰는 걸로 서운함이 커지면 그게 마음의 문제로 둔갑하죠. 같이 쓰는 돈의 항목을 정해 두면 절반은 사라져요.',
        mind: '그 사람, 말을 아끼는 쪽이에요. 마음이 없는 게 아니라, 확인이 될 때 움직여요. “왜 말 안 해?”보다 “언제부터 그랬어?”로 물어보세요.',
        new: '새 사람은 ' + g2 + ' 무렵에 들어와요. 첫인상이 별로였던 사람이 두 번째에 반하게 돼요. 그 사람을 첫인상으로 지우지 마세요.',
        work: '일도 연애와 같은 결이에요. 확인받고 싶은 마음이 커서 평가가 없으면 혼자 결론을 내요. 결과보다 다음 한 번을 먼저 보세요. 인정받을 구석부터 챙기죠.',
        love: '지금 이 사람이 답인지, 그냥 오래 붙어 있어서인지 한 번은 갈라 봐요. 이 사람이 없으면 하루가 어떤지 적어 보면 답이 나와요.',
        relation: '이쪽 온도를 재게 만드는 사람이 곁에 있으면 사랑도 같이 닳아요. 그 사람과의 거리부터 반 걸음 옮겨 보세요.',
        health: '마음이 지치면 몸이 먼저 알아요. 잠 못 자는 밤이 이어지면 결정은 미루고, ' + gb + ' 무렵에는 일정을 비워 두세요.',
        study: '공부도 사람과 같아요. 확인받고 싶은 마음으로 하면 오래 못 가요. 하루 한 장, 적는 것으로 바꿔 보세요.',
        contact: '연락은 오는데 짧다면 온도는 아직 열려 있어요. 문제는 길이가 아니라 간격이에요. 답장을 재지 말고, 한 번은 먼저 보내 보세요.',
        first: '먼저 다가가도 돼요. 다만 한 번만요. 두 번째부터는 상대가 편해져요. 핑계 있는 연락은 매력이고, 핑계 없는 연락은 부담이거든요.',
        unknown: '질문을 한 줄로 줄여 보니, 결국 확인하고 싶은 마음이에요. 좋아하는 마음이 큰 게 아니라, 확인이 안 돼서 커진 거예요.',
        default: '질문을 적지 않으셨네요. 제일 급한 한 가지로 답할게요. 흔들리는 건 사랑이 커서가 아니라, 말을 아껴서예요.'
      },
      relation: {
        when: '사람의 문이 열리는 달은 ' + g1 + '이에요. 그때는 자리에 나가 계셔야 해요. ' + gb + ' 무렵에는 말을 아끼시고, 긴 문자는 보내지 마세요.',
        money: '돈은 사람 뒤에 따라오는 이야기예요. 사람에게 쓰는 돈의 한도를 정해 두시면, 마음도 통장도 함께 편안해진답니다.',
        mind: '그 사람 속내는 말로 다 하지 않아요. 태도로 나오는 것을 읽으시면 돼요. “괜찮아요”라고 웃으신 그 말을, 그 사람은 진짜로 믿었을 거예요.',
        new: '새로 다가올 사람은 첫인상이 무난한 쪽이에요. 두 번째 만남에서 결이 보인답니다.',
        work: '직장 사람은 하루의 대부분을 함께하는 사이예요. 그 자리에서 말을 아낄 때 구설이 따르지 않아요. 서운한 건 그날 안에 한 문장으로 전해 보세요.',
        love: '연인·썸도 사람 사이예요. 가까운 사이일수록 말 한마디의 무게가 커요. 확인하듯 물어보는 쪽이 편안해진답니다.',
        relation: '곁에 두면 든든한 사람은 말을 끝까지 듣고 다른 데 옮기지 않는 사람이에요. 마음을 깎는 사람은 다정함을 당연하게 여기지요. 거리를 반 걸음만 두셔도 한결 편해지실 거예요.',
        health: '마음이 먼저 지치면 몸이 따라와요. ' + gb + ' 무렵에는 사람 약속을 조금 줄이고, 혼자 있는 시간을 남겨 두세요.',
        study: '공부는 자리를 정하면 따라와요. 누가 옆에 있느냐도 중요해요. 당신 말을 끊지 않고 들어 주는 사람과 같이 해 보세요.',
        contact: '그 사람이 먼저 연락하기보다, 당신 쪽에서 한 번 더 다정하게 물어봐 주세요. 두 번까지는 괜찮아요.',
        first: '먼저 말을 거셔도 좋아요. 다만 사실만, 짧게요. 감정은 그다음에 꺼내세요.',
        unknown: '질문을 한 줄로 줄여 보니, 사람 사이의 거리 이야기더군요. 가까운 사람일수록 말을 한 박자 늦춰 보세요.',
        default: '질문을 적지 않으셔서 지금 가장 마음 쓰이실 한 가지를 먼저 적어 두었어요. 당신이 지치는 건 사람이 나빠서가 아니라, 싫은 말도 웃으며 넘기셨기 때문이에요.'
      },
      match: {
        when: '둘이 제일 크게 부딪히는 달은 ' + g3 + '이야. 싸움이 커지는 게 아니라 순서가 어긋나는 달이지. 그 전에 한 번 말해 둬.',
        money: '돈 얘기만 나오면 둘이 싸우지. 한쪽은 사람에게 쓰고, 한쪽은 숫자를 세. 이번 달 쓸 돈 두 줄만 정해 봐. 사람에게 얼마, 우리가 같이 쓰는 얼마. 숫자로 정하면 다툴 게 없어.',
        mind: '그 사람이 말 안 하는 건 마음이 없어서가 아니야. 말할 준비가 안 된 거지. “왜 그러냐” 말고 “언제부터 그랬는지”를 물어봐.',
        new: '새 사람은 ' + g2 + ' 무렵에 들어와. 첫인상이 별로였던 쪽이 두 번째에 반해. 첫인상으로 지우지 마.',
        work: '일 얘기는 생활 얘기랑 같아. 어느 쪽이 먼저 할지 정해 두면 안 싸워. 이번 건 내가 먼저, 다음 건 네가 먼저. 이거 하나면 돼.',
        love: '둘이 지금 확인받고 싶어서 안달이야. 그러다 서로 재. 확인을 요구하지 말고, 한 번은 네가 먼저 말해 봐.',
        relation: '제3자는 남만이 아니야. 어제의 너, 전 남자친구, 전 여자친구도 제3자야. 지난 얘기를 자주 꺼내는 쪽이 먼저 깨.',
        health: '몸이 피곤하면 말투가 툭툭 나와. 그때 “왜 그렇게 말해?”가 나오면 터져. “오늘은 말 많이 안 해도 돼”라고 해.',
        study: '공부든 뭐든 둘이 같이 하려면 순서를 정해야 해. 먼저 한 시간은 각자, 그다음에 같이. 이렇게.',
        contact: '연락이 뜸하면 확인하고 싶어지지. 그런데 캐묻는 질문엔 문을 닫아. “바빴어?”보다 “언제부터 바빴어?”로 물어봐.',
        first: '먼저 말해. 다투기 전에. 그 한 번이 관계를 반년 늘려.',
        unknown: '질문을 한 줄로 줄여 보니, 둘 사이 순서 이야기야. 같은 말도 순서가 다르면 싸움이 돼.',
        default: '질문 안 적었네. 제일 급한 거 하나로 답해 줄게. 둘이 싸우는 건 내용이 아니라 순서야. 순서만 바꿔.'
      },
      newyear: {
        when: '가장 좋은 달은 ' + g1 + ' 무렵이에요. 그 달에 시작한 것이 연말까지 갑니다. 조심할 달은 ' + gb + '이고요. 큰 결정은 그 달을 피하세요.',
        money: '돈은 ' + g1 + '에 들어옵니다. 크게 한 번이 아니라 작게 여러 번이에요. 2027년 재물은 ' + c.nyMoney + '이에요. 나가는 돈은 ' + gb + ' 무렵에 몰리니 미리 묶어 두세요.',
        mind: '그 사람 마음은 원국 없이 단정하지 않을게요. 다만 올해는 사람이 정해지는 게 아니라 들어오는 해예요. 자리에 나가 있어야 만나요.',
        new: '새 사람은 ' + g2 + ' 무렵에 들어와요. 첫인상보다 두 번째 만남에서 결이 보여요.',
        work: '이직은 ' + n29Pick(c, ['정관', '편관', '정인']).m + '월이 좋아요. 움직여도 되는 달은 정해져 있어요. 그 전에 한 달은 서류만 다듬어 두세요.',
        love: '2027년 사람은 정해지는 해가 아니라 들어오는 해예요. ' + g2 + ' 무렵에 자리에 나가 있어야 만나요.',
        relation: '올해 당신의 속도를 빼앗는 사람은 가까이 두지 마세요. “천천히 해도 돼”라고 말해 주는 사람을 곁에 두세요.',
        health: '건강은 ' + gb + ' 무렵이 조심할 때예요. 그 달에 무리하지 않는 것만으로 절반은 지켜요.',
        study: '시험은 ' + n29Pick(c, ['정인', '편인', '식신', '상관']).m + '월이 좋아요. 2027년은 배운 것을 밖으로 꺼내는 해라서, 머리보다 손으로 풀어야 붙어요.',
        contact: '연락은 오는 달이 정해져 있어요. ' + g2 + ' 무렵에 한 번 더 보내 보세요. 그때의 안부는 인사가 아니라 약속이 됩니다.',
        first: '먼저 움직여도 되는 달은 ' + g1 + '이에요. 그 전에는 준비만 하세요.',
        unknown: '질문을 한 줄로 줄여 보니, 올해 어디로 움직일지가 궁금하신 거예요. 움직여도 되는 달은 정해져 있어요.',
        default: '질문을 적지 않으셨네요. 올해 가장 급한 한 가지로 답할게요. 2027년은 받는 해예요. 받은 것을 어디에 둘지가 전부입니다.'
      }
    };
    var bank = B[menu] || B.wealth;
    var line = (k === 'default') ? (raw ? (bank.unknown || bank['default']) : bank['default']) : (bank[k] || bank['default']);
    if (!withP && menu === 'love' && k === 'first') line = '먼저 다가가도 돼요. 다만 한 번만요. 두 번째부터는 상대가 편해져요. 핑계 있는 연락은 매력이고, 핑계 없는 연락은 부담이거든요.';
    return {
      q: q, hasQ: !!raw, line: line,
      basis: qBasis(c) + ' · 일주 ' + c.sjWord
    };
  }

  /* ----------------------------------------------------------
     v29 공개 API — 5종목 라우팅 · 봉인 두루마리 안내 문구
     ---------------------------------------------------------- */
  function v29FreeCards(c) {
    if (c.menu === 'wealth') return v29FreeWealth(c);
    if (c.menu === 'love') return v29FreeLove(c);
    if (c.menu === 'relation') return v29FreeRelation(c);
    if (c.menu === 'match') return v29FreeMatch(c);
    if (c.menu === 'newyear') return v29FreeNewyear(c);
    return null;
  }
  function v29PaidChapters(c) {
    if (c.menu === 'wealth') return v29PaidWealth(c);
    if (c.menu === 'love') return v29PaidLove(c);
    if (c.menu === 'relation') return v29PaidRelation(c);
    if (c.menu === 'match') return v29PaidMatch(c);
    if (c.menu === 'newyear') return v29PaidNewyear(c);
    return null;
  }

  var V29_UI = {
    sealedHead: function (c) {
      switch (c.menu) {
        case 'wealth': return '<b>돈 얘기는 여기서부터 진짜일세.</b><br>새는 구멍이랑 크게 잃는 순간은 봉인해 뒀네. 궁금한 장만 골라 보게, 인주로 표시해 두겠네.';
        case 'love': return '<b>어머, 진짜 속마음은 여기부터예요.</b><br>그 사람이 숨기는 거랑 우리 온도, 봉인해 뒀어요. 궁금한 장만 살짝 골라 봐요.';
        case 'relation': return '<b>사람 얘기는 여기서부터 깊어져요.</b><br>나를 살리는 사람과 피해야 할 유형을 봉인해 두었어요. 마음 가는 장부터 펼쳐 보세요.';
        case 'match': return '<b>둘 얘기는 여기서부터 팩폭이야.</b><br>어디서 싸우고 누가 먼저 우는지 봉인해 뒀어. 궁금한 장만 골라.';
        case 'newyear': return '<b>2027년 달력은 여기서부터 펼쳐집니다.</b><br>열두 달 등급표와 움직여도 되는 달을 봉인해 두었어요. 궁금한 장부터 고르세요.';
        default: return '<b>여기서부터는 봉인입니다.</b><br>고르신 장만 펼쳐 드립니다.';
      }
    },
    sealNote: function (c, cap) {
      if (cap) {
        switch (c.menu) {
          case 'wealth': return '남은 장은 아래에서 한 번에 펼치게. 한 장씩 더 하면 손해일세.';
          case 'love': return '남은 건 아래에서 한 번에 펼쳐요. 그게 더 싸요, 어머.';
          case 'relation': return '남은 장은 아래에서 한 번에 펼쳐 보세요. 그편이 이득이에요.';
          case 'match': return '남은 건 아래에서 한 번에 펼쳐. 그게 더 싸.';
          case 'newyear': return '남은 장은 아래에서 한 번에 펼쳐 보세요. 그편이 남아요.';
          default: return '남은 장은 아래 한 번에 펼치기로 열 수 있습니다.';
        }
      }
      switch (c.menu) {
        case 'wealth': return '봉인된 장일세. 누르면 골라지고, 아래 버튼으로 펼치면 되네.';
        case 'love': return '봉인해 둔 장이에요. 눌러서 고르고, 아래 버튼으로 살짝 펼쳐 봐요.';
        case 'relation': return '봉인해 둔 장이에요. 눌러서 고르시고, 아래 버튼으로 펼쳐 보세요.';
        case 'match': return '봉인해 둔 장이야. 눌러서 고르고 아래 버튼으로 펼쳐.';
        case 'newyear': return '봉인해 둔 장입니다. 눌러서 고르고, 아래 버튼으로 펼쳐 보세요.';
        default: return '봉인된 장이에요. 누르면 골라지고, 아래 버튼으로 펼칠 수 있어요.';
      }
    },
    sealedMore: function (c) {
      switch (c.menu) {
        case 'wealth': return '<b>다음 봉인이오.</b><br>하나 더 고르거나, 남은 것을 한 번에 펼치게.';
        case 'love': return '<b>다음 봉인이에요.</b><br>하나 더 고르거나, 남은 걸 한 번에 펼쳐도 돼요. 어머, 마음이 급하신가요?';
        case 'relation': return '<b>다음 봉인이에요.</b><br>하나 더 고르시거나, 남은 걸 한 번에 펼쳐 보셔도 돼요.';
        case 'match': return '<b>다음 봉인이야.</b><br>하나 더 고르거나, 남은 걸 한 번에 펼쳐.';
        case 'newyear': return '<b>다음 봉인이에요.</b><br>하나 더 고르거나, 남은 걸 한 번에 펼쳐도 돼요.';
        default: return '<b>다음 봉인입니다.</b><br>하나 더 고르시거나, 남은 것을 한 번에 펼쳐 보십시오.';
      }
    },
    toastOpen: function (c, no, left) {
      var t = c.chapters[no - 1] ? c.chapters[no - 1].title : '';
      switch (c.menu) {
        case 'wealth': return pad2(no) + '장 「' + t + '」 펼쳤네. 남은 전부는 ' + left + '일세.';
        case 'love': return '어머, ' + pad2(no) + '장 「' + t + '」 펼쳤어요. 남은 전부는 ' + left + '이에요.';
        case 'relation': return pad2(no) + '장 「' + t + '」 펼쳐 드렸어요. 남은 전부는 ' + left + '이에요.';
        case 'match': return pad2(no) + '장 「' + t + '」 펼쳤어. 남은 전부는 ' + left + '이야.';
        case 'newyear': return pad2(no) + '장 「' + t + '」 펼쳤어요. 남은 전부는 ' + left + '이에요.';
        default: return pad2(no) + '장을 열었습니다 · 남은 전부 ' + left;
      }
    },
    toastAll: function (c) {
      switch (c.menu) {
        case 'wealth': return '열두 장 전부 펼쳤네. 이제 천천히 읽게.';
        case 'love': return '열두 장 다 펼쳤어요. 이제 술 한 잔처럼 천천히 드세요.';
        case 'relation': return '열두 장 다 펼쳐 드렸어요. 천천히 읽어 보세요.';
        case 'match': return '열두 장 다 펼쳤어. 이제 둘이 같이 읽어.';
        case 'newyear': return '열두 장 다 펼쳤어요. 한 해를 천천히 펼쳐 보세요.';
        default: return '전체를 열었습니다.';
      }
    },
    capNote: function (c) {
      switch (c.menu) {
        case 'wealth': return '세 장을 펼쳤으니, 남은 장은 한 번에 펼치는 것만 남았네. 한 장씩 더 하면 오히려 손해일세.';
        case 'love': return '세 장이나 펼치셨네요. 남은 건 한 번에 펼치는 쪽만 남겼어요. 그게 더 싸요.';
        case 'relation': return '세 장을 펼치셨으니, 남은 장은 한 번에 펼치시는 쪽만 남겨 두었어요. 그편이 이득이에요.';
        case 'match': return '세 장 펼쳤으니 남은 건 한 번에만 펼칠 수 있어. 그게 더 싸.';
        case 'newyear': return '세 장을 펼치셨으니, 남은 장은 한 번에 펼치는 쪽만 남겼어요. 그편이 남아요.';
        default: return '세 장을 펼친 뒤에는 남은 장을 한 번에 펼칩니다.';
      }
    },
    barNote: function (c) {
      switch (c.menu) {
        case 'wealth': return '한 장 990원 · 펼치면 바로 열리네 · 낸 만큼 전액 빼 주네';
        case 'love': return '한 장 990원 · 펼치면 바로 열려요 · 낸 만큼은 전액 빼 드려요';
        case 'relation': return '한 장 990원 · 펼치시면 바로 열려요 · 낸 만큼 전액 빼 드려요';
        case 'match': return '한 장 990원 · 펼치면 바로 열려 · 낸 만큼 다 빼줘';
        case 'newyear': return '한 장 990원 · 펼치면 바로 열려요 · 낸 만큼 전액 빼요';
        default: return '한 장 990원 · 결제 즉시 열람 · 낸 만큼 전액 차감';
      }
    },
    saveNote: function (c, credit, left) {
      /* MuSe 검토 반영 — 비교 대상은 '남은 장을 한 장씩 다 펼쳤을 때'의 값(남은 장 수 × 990)이다 */
      var paid = Math.max(0, (c.nCh || 12) - 4);
      var sn = (c.open && c.open.single) ? c.open.single.length : 0;
      var rem = Math.max(0, paid - sn);
      var all = rem * 990, save = all - left;
      if (save <= 0) return '';
      var comma = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
      switch (c.menu) {
        case 'wealth': return '한 장씩 끝까지 펼치면 ' + comma(all) + '원일세. 지금 전부면 ' + comma(left) + '원이니 ' + comma(save) + '원 아끼는 셈이네.';
        case 'love': return '한 장씩 다 열면 ' + comma(all) + '원이에요. 지금 전부 열면 ' + comma(left) + '원이니, ' + comma(save) + '원은 남아요.';
        case 'relation': return '한 장씩 다 펼치시면 ' + comma(all) + '원이에요. 지금 전부 펼치시면 ' + comma(left) + '원이니 ' + comma(save) + '원 아끼시는 셈이에요.';
        case 'match': return '한 장씩 다 펼치면 ' + comma(all) + '원이야. 지금 전부면 ' + comma(left) + '원이니까 ' + comma(save) + '원 아끼는 거지.';
        case 'newyear': return '한 장씩 다 펼치면 ' + comma(all) + '원이에요. 지금 전부 펼치면 ' + comma(left) + '원이니 ' + comma(save) + '원 아껴요.';
        default: return '한 장씩 다 열면 ' + comma(all) + '원 · 지금 전부 ' + comma(left) + '원 (' + comma(save) + '원 절약)';
      }
    }
  };

  /* v29 — 정적 CHAPTERS(12장 목록)도 5종목은 새 챕터맵으로 덮어쓴다 */
  Object.keys(V29_MAP).forEach(function (k) { CHAPTERS[k] = V29_MAP[k].slice(); });

  global.HYContent = {
    guardQuestion: guardQuestion, guardName: guardName,
    ILGAN: ILGAN, REL_LABEL: REL_LABEL, TYPE8: TYPE8,
    TAL: TAL, TAL_CATS: TAL_CATS, TAL_ORDER: TAL_ORDER,
    EXPERTS: EXPERTS, expertFor: expertFor,
    TONE: { reunion: EXPERTS.reunion, destiny: EXPERTS.destiny, love: EXPERTS.love, newyear: EXPERTS.newyear, match: EXPERTS.match, relation: EXPERTS.relation,
      yeonji: EXPERTS.reunion, wolha: EXPERTS.destiny, seobang: EXPERTS.newyear },
    DAILY: DAILY, narr: narr,
    PRODUCTS: PRODUCTS, CHAPTERS: CHAPTERS, FREE_CHAPTERS: FREE_CHAPTERS,
    CARD_HOOKS: CARD_HOOKS, PUNCH: PUNCH, TIPS: TIPS, funIndex: funIndex,
    OUTER_SHORT: OUTER_SHORT, INNER_SHORT: INNER_SHORT, FREE_V: FREE_V, CLIFF: CLIFF,
    SNACK: SNACK, snackFor: snackFor,
    sumFor: sumFor, eviFor: eviFor, chanceOf: chanceOf,
    freeCards: function (c) { return v29FreeCards(c) || freeCards(c); },
    paidChapters: function (c) { return v29PaidChapters(c) || paidChapters(c); },
    chapters: function (c) { return (v29FreeCards(c) || freeCards(c)).concat(v29PaidChapters(c) || paidChapters(c)); },
    v29Chapters: function (c) { return v29FreeCards(c).concat(v29PaidChapters(c)); },
    questionAnswer: function (c) { return v29Has(c.menu) ? qaV29(c) : questionAnswer(c); },
    v29: V29_UI, v29Qa: qaV29,
    endLine: endLine,
    monthPillars: monthPillars,
    util: {
      ch: ch, ym: ym, md: md, pad2: pad2, pick: pick, josa: josa, eun: eun, i: i, eul: eul, gwa: gwa,
      gaugeHtml: gaugeHtml, tl: tl, doList: doList, compatGrid: compatGrid,
      sumBox: sumBox, evBadge: evBadge, thermo: thermo, monthBars: monthBars,
      amuletZone: amuletZone, amuletFor: amuletFor, AMULET: AMULET, keyTags: keyTags,
      energyChart: energyChart, situLine: situLine, relSentence: relSentence,
      cardLine: cardLine, easyWords: easyWords, ILGAN_PLAIN: ILGAN_PLAIN, ILGAN_NICK: ILGAN_NICK, EASY_WORDS: EASY_WORDS,
      voiceLine: voiceLine, funMeter: funMeter, cliffLine: cliffLine,
      say: function (c, s) { return s; },
      cp: function (c, s) { return s; }
    }
  };
})(window);
