/* ============================================================
   사주서당(四柱書堂) — ai.js  (v8.1 실시간 AI 풀이 클라이언트)
   · 본편(05장~)을 열 때 만세력·정밀 분석 결과를 Supabase Edge Function
     프록시(supabase/functions/saju-ai-reading)로 보내 문장을 받아온다.
   · CONFIG.url 이 비어 있거나 응답이 없으면 아무 것도 하지 않는다.
     화면은 saju/pro.js 로 계산한 정밀 로컬 엔진 문장을 그대로 쓴다(에러 표시 없음).
   ------------------------------------------------------------
   설정 방법은 같은 폴더의 AI_SETUP.md 참고.
   ============================================================ */
(function (global) {
  'use strict';

  var CONFIG = {
    /* 배포한 Edge Function 주소. 예: https://abcdefgh.supabase.co/functions/v1/saju-ai-reading
       비워 두면 AI 없이 로컬 정밀 엔진으로만 동작한다. */
    url: '',
    /* Supabase anon key — 공개되어도 되는 키. 함수에서 JWT 검증을 켠 경우에만 필요 */
    anonKey: '',
    timeout: 24000,
    maxChapterChars: 2600
  };

  function available() { return !!CONFIG.url; }

  function pillarRows(sj) {
    return sj.pillars.map(function (p, i) {
      return {
        pos: ['년주', '월주', '일주', '시주'][i],
        stem: p.s === null ? null : global.HYEngine.STEM[p.s],
        branch: p.b === null ? null : global.HYEngine.BRANCH[p.b],
        stemKo: p.s === null ? null : global.HYEngine.STEM_KO[p.s],
        branchKo: p.b === null ? null : global.HYEngine.BRANCH_KO[p.b]
      };
    });
  }

  function payload(c) {
    var p = c.pro, ys = p.yongsin;
    var free = 4;
    /* 2026-12-18 — AI로 넘기는 질문·이름은 같은 가드를 한 번 더 거친다
       차단(개인정보·혐오)이나 대체(인젝션·무의미)된 입력은 AI로 보내지 않는다 */
    var HC = global.HYContent || {};
    var qg = HC.guardQuestion ? HC.guardQuestion(c.question) : { action: c.question ? 'pass' : 'empty', text: c.question || '' };
    var ng = HC.guardName ? HC.guardName(c.name) : { action: 'pass', text: c.name || '' };
    var safeQ = (qg.action === 'pass' || qg.action === 'mask') ? qg.text : '';
    var safeName = (ng.action === 'pass' || ng.action === 'mask') ? ng.text : '';
    return {
      v: '8.1',
      product: c.menu,
      expert: (c.expert || c.tone || {}).key || c.menu,
      expertName: (c.expert || c.tone || {}).name || '',
      productName: c.prod && c.prod.name,
      tone: (c.expert || c.tone || {}).key || c.menu,
      name: safeName,
      question: safeQ,
      situ: c.situ || {},
      chart: {
        pillars: pillarRows(c.sj),
        ilju: { key: p.ilju.key, ko: p.ilju.ko, core: p.ilju.core, love: p.ilju.love, part: p.ilju.part, look: p.ilju.look },
        sipseong: { bi: p.sipseong.bi, sik: p.sipseong.sik, jae: p.sipseong.jae, gwan: p.sipseong.gwan, inp: p.sipseong.inp },
        ohaeng: p.ohaeng.pct,
        singang: { level: p.singang.level, score: p.singang.score },
        gyeok: p.gyeok.label,
        yongsin: ys.yongKo, gisin: ys.giKo, huisin: ys.huiKo,
        structures: p.structures.map(function (s) { return s.label; }),
        inner: {
          hap: p.inner.hap.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; }),
          chung: p.inner.chung.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; }),
          other: p.inner.other.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; })
        },
        unseong: (p.unseong || []).map(function (u) { return u.at + ' ' + u.branch + ' ' + u.name; }),
        mulsang: p.mulsang ? (p.mulsang.img + ' / ' + p.mulsang.season + ' / ' + p.mulsang.tail) : '',
        johu: p.johu ? { need: p.johu.needKo, kind: p.johu.kind, aligned: p.johu.aligned } : null,
        sinsal: (p.sinsal && p.sinsal.sal ? p.sinsal.sal.map(function (x) { return x.name + ' ' + x.at.join('·'); }) : []),
        guin: (p.sinsal && p.sinsal.guin ? p.sinsal.guin.map(function (x) { return x.name + ' ' + x.at.join('·'); }) : []),
        gongmang: p.gongmang || [],
        daewoon: { now: c.dwNow, range: c.dwNowRange, nextAge: c.dwNextAge, next: c.dwNext },
        seun: [
          { year: c.s26.year, pillar: c.s26.pillar.han, score: c.s26.score },
          { year: c.s27.year, pillar: c.s27.pillar.han, score: c.s27.score }
        ],
        months: c.win.list.map(function (m) {
          return { y: m.y, m: m.m, pillar: m.han, sipseong: m.sipseong, score: m.score };
        })
      },
      compat: c.cmp ? {
        score: c.cmp.score, pull: c.cmp.pull, clash: c.cmp.clash,
        hap: c.cmp.hap.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; }),
        chung: c.cmp.chung.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; }),
        other: c.cmp.other.map(function (x) { return x.kind + ' ' + x.a + '/' + x.b + ' ' + x.at; })
      } : null,
      chapters: c.chapters.slice(free).map(function (ch) { return { no: ch.no, title: ch.title, sub: ch.sub }; })
    };
  }

  /* AI가 보낸 HTML은 정해진 태그만 남긴다 */
  function sanitize(html) {
    var s = String(html || '');
    s = s.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    s = s.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)[^>]*>/g, function (m, close, tag) {
      var t = tag.toLowerCase();
      if (['p', 'b', 'strong', 'em', 'ul', 'li', 'br', 'h4', 'i'].indexOf(t) < 0) return '';
      return '<' + close + t + '>';
    });
    s = s.replace(/&(?!(amp|lt|gt|quot|#39);)/g, '&amp;');
    s = s.replace(/<(?!\/?(p|b|strong|em|ul|li|br|h4|i)>)/g, '&lt;');
    return s;
  }

  function normalize(res) {
    var bodies = {};
    var src = (res && (res.chapters || res.bodies)) || null;
    if (Array.isArray(src)) {
      src.forEach(function (x) {
        if (!x || typeof x !== 'object') return;
        var no = Number(x.no);
        if (!no) return;
        var body = sanitize(String(x.body || '').slice(0, CONFIG.maxChapterChars));
        if (body) bodies[no] = body;
      });
    } else if (src && typeof src === 'object') {
      Object.keys(src).forEach(function (k) {
        var no = Number(k);
        if (!no) return;
        var body = sanitize(String(src[k] || '').slice(0, CONFIG.maxChapterChars));
        if (body) bodies[no] = body;
      });
    }
    return { ok: !!(res && res.ok !== false) && Object.keys(bodies).length > 0, bodies: bodies };
  }

  var inflight = false;

  function fetchPaid(c, cb) {
    cb = cb || function () { };
    if (!available()) { cb({ ok: false, code: 'NO_URL' }); return; }
    if (inflight) { cb({ ok: false, code: 'BUSY' }); return; }
    inflight = true;
    var done = false;
    function finish(res) { if (done) return; done = true; inflight = false; cb(res); }

    var ctrl = null, timer = null;
    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload(c))
    };
    if (CONFIG.anonKey) { opts.headers['Authorization'] = 'Bearer ' + CONFIG.anonKey; opts.headers['apikey'] = CONFIG.anonKey; }
    try {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } finish({ ok: false, code: 'TIMEOUT' }); }, CONFIG.timeout);
    } catch (e) { }

    fetch(CONFIG.url, opts).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (json) {
      clearTimeout(timer);
      finish(normalize(json));
    }).catch(function (err) {
      clearTimeout(timer);
      finish({ ok: false, code: 'FAIL', message: String(err && err.message || err) });
    });
  }

  global.HYAI = { CONFIG: CONFIG, available: available, fetchPaid: fetchPaid, payload: payload };
})(window);
