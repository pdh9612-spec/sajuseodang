/* ============================================================
   사주서당(四柱書堂) — ai.js  (v8.1 + v53 스테이징 Worker 클라이언트)
   · 본편(05장~)을 열 때 만세력·정밀 분석 결과를 실시간 AI 프록시로 보내 문장을 받아온다.
     - 기본: CONFIG.url(Supabase Edge Function 호환). 비어 있으면 아무 것도 하지 않는다.
     - v53 스테이징: localStorage 'sajuseodang.workerUrl' 또는 ?worker=https://… 로
       Cloudflare Worker 주소를 지정했을 때만 Worker(/api/interpret)를 호출한다.
       지정하지 않으면 예전과 똑같이 동작한다(무료 01~04장 조립형 흐름은 건드리지 않음).
   · 주소가 없거나 응답이 없으면 아무 것도 하지 않는다.
     화면은 saju/pro.js 로 계산한 정밀 로컬 엔진 문장을 그대로 쓴다(에러 표시 없음).
   ------------------------------------------------------------
   설정 방법은 같은 폴더의 AI_SETUP.md · worker/README.md 참고.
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
    /* v53 — Cloudflare Worker(스테이징) 실시간 API 타임아웃. 전체 8장 생성은 24초를 넘을 수 있다 */
    workerTimeout: 60000,
    maxChapterChars: 2600
  };

  /* ------------------------------------------------------------
     v53 — 스테이징 Worker URL (기본값은 꺼짐 · 기존 동작 유지)
       · localStorage 'sajuseodang.workerUrl' = 'https://…' (로컬은 http://localhost:8787)
       · 또는 쿼리 파라미터 ?worker=https://…
       · 테스트 토큰: localStorage 'sajuseodang.workerTestToken' → x-test-token 헤더
         (운영·배포 코드에는 절대 넣지 않는다. 테스터가 자기 브라우저 콘솔에만 넣는다)
     ------------------------------------------------------------ */
  var WORKER_MENUS = ['wealth', 'love', 'relation', 'match', 'newyear'];
  var WORKER_URL_KEY = 'sajuseodang.workerUrl';
  var WORKER_TOKEN_KEY = 'sajuseodang.workerTestToken';
  var WORKER_PAYMENT_KEY = 'sajuseodang.paymentId';

  function safeGet(key) {
    try { return localStorage.getItem(key) || ''; } catch (e) { return ''; }
  }
  function allowedWorkerUrl(u) {
    u = String(u || '').trim().replace(/\/+$/, '');
    if (/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[^\s]*)?$/.test(u)) return u;
    if (/^http:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(u)) return u;
    return '';
  }
  function workerUrl() {
    var u = allowedWorkerUrl(safeGet(WORKER_URL_KEY));
    if (u) return u;
    try {
      var m = /[?&]worker=([^&#]+)/.exec(location.search || '');
      if (m) u = allowedWorkerUrl(decodeURIComponent(m[1]));
    } catch (e) { }
    return u || '';
  }
  function workerTestToken() { return safeGet(WORKER_TOKEN_KEY); }

  /* 요청 범위 — 전체 해금이면 full(05~12장), 한 장만 열려 있으면 single(그 장) */
  function scopeOf(c) {
    if (c && c.open && c.open.full) return { scope: 'full', chapter: null };
    var sn = (c && c.open && c.open.single) || [];
    if (sn.length) {
      var ch = sn.indexOf(c.__v38Last) >= 0 ? c.__v38Last : sn[0];
      return { scope: 'single', chapter: Number(ch) };
    }
    return { scope: 'full', chapter: null };
  }

  /* 결제 번호 — 결제 연동 전에는 localStorage 값, 테스트 모드에서는 test_… 를 만든다 */
  function workerPaymentId(c) {
    if (c && c.paymentId) return String(c.paymentId);
    var p = safeGet(WORKER_PAYMENT_KEY);
    if (p) return String(p).trim();
    if (workerTestToken()) {
      var sc = scopeOf(c);
      return 'test_' + c.menu + '_' + sc.scope + (sc.chapter ? '_' + sc.chapter : '');
    }
    return '';
  }

  function available() { return !!(workerUrl() || CONFIG.url); }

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
        var no = Number(x.no != null ? x.no : x.num);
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

  /* Worker 로 보낼 본문 — 종목 5개만. { paymentId, menu, scope, chapter, saju, question } */
  function canUseWorker(c) {
    return !!workerUrl() && !!c && WORKER_MENUS.indexOf(c.menu) >= 0;
  }
  function workerPayload(c) {
    if (!canUseWorker(c)) return null;
    var legacy = payload(c);
    var sc = scopeOf(c);
    return {
      paymentId: workerPaymentId(c),
      menu: c.menu,
      scope: sc.scope,
      chapter: sc.scope === 'single' ? sc.chapter : null,
      saju: { chart: legacy.chart, compat: legacy.compat },
      question: legacy.question || '',
      name: legacy.name || '',
      situ: legacy.situ || {}
    };
  }

  var inflight = false;

  /* v56.5 — 결제 시트가 열릴 때 05장 1장만 미리 만든다(POST /api/interpret/prefetch).
     · 결제 확정 전이라 paymentId 를 싣지 않는다.
     · 응답에는 유료 본문이 없다(ok·warmed 만) — 결제 뒤 /api/interpret/stream 이
       Worker KV 에 데워 둔 같은 내용(prefetch:…)을 캐시처럼 읽어 바로 내보낸다.
     · 실패해도 throw 하지 않고 { ok:false, code } 로 돌려준다 — 결제 흐름을 막지 않는다. */
  function prefetchPayload(c, chapterNo) {
    if (!canUseWorker(c)) return null;
    var legacy = payload(c);
    var no = Number(chapterNo) || 5;
    return {
      menu: c.menu,
      chapter: no,
      saju: { chart: legacy.chart, compat: legacy.compat },
      question: legacy.question || '',
      name: legacy.name || '',
      situ: legacy.situ || {}
    };
  }
  function prefetchChapter(c, chapterNo, opts) {
    opts = opts || {};
    var body = prefetchPayload(c, chapterNo);
    if (!body) return Promise.resolve({ ok: false, code: 'NO_WORKER' });
    var headers = { 'Content-Type': 'application/json' };
    var tt = workerTestToken();
    if (tt) headers['x-test-token'] = tt;
    var ctrl = null, timer = null;
    try {
      ctrl = new AbortController();
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, opts.timeout || 40000);
    } catch (e) { }
    return fetch(workerUrl() + '/api/interpret/prefetch', {
      method: 'POST', headers: headers, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      clearTimeout(timer);
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (!res.ok) return { ok: false, code: (j && j.code) || ('HTTP_' + res.status), status: res.status };
        return {
          ok: !!(j && j.ok), warmed: !!(j && j.warmed), cached: !!(j && j.cached),
          chapterNo: (j && j.chapterNo) || body.chapter, ms: (j && j.ms) || 0
        };
      });
    }).catch(function (err) {
      clearTimeout(timer);
      return { ok: false, code: 'FAIL', message: String(err && err.message || err) };
    });
  }
  function prefetchChapter5(c, opts) { return prefetchChapter(c, 5, opts); }

  /* v54 — NDJSON 스트림(/api/interpret/stream). 결제 검증·바인딩은 서버에서 1회.
     opts: { priority?, retry?, idleTimeout?, totalTimeout?, onChapter(no, chapter, meta), onProgress(ev), onError(ev), onDone(ev) }
     → Promise<{ ok, bodies, chapters, failed, done, aborted, fallbackJson? , code? }>
     구버전 Worker(404 또는 ndjson 이 아닌 응답)면 { fallbackJson:true, ok, bodies } 를 돌려준다 — 호출부가 fetchPaid 로 넘긴다. */
  function fetchPaidStream(c, opts) {
    opts = opts || {};
    var onChapter = typeof opts.onChapter === 'function' ? opts.onChapter : function () { };
    var onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : function () { };
    var onError = typeof opts.onError === 'function' ? opts.onError : function () { };
    var onDone = typeof opts.onDone === 'function' ? opts.onDone : function () { };
    if (!canUseWorker(c)) return Promise.resolve({ ok: false, code: 'NO_WORKER' });
    var payload = workerPayload(c);
    if (payload.priority == null) payload.priority = opts.priority || 5;
    if (opts.retry) payload.retry = true;
    var headers = { 'Content-Type': 'application/json' };
    var tt = workerTestToken();
    if (tt) headers['x-test-token'] = tt;

    var ctrl = null, idleTimer = null, totalTimer = null, aborted = false;
    try {
      ctrl = new AbortController();
      var idleMs = opts.idleTimeout || 20000;
      var totalMs = opts.totalTimeout || 65000;
      var armIdle = function () {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { aborted = true; try { ctrl.abort(); } catch (e) { } }, idleMs);
      };
      armIdle();
      totalTimer = setTimeout(function () { aborted = true; try { ctrl.abort(); } catch (e) { } }, totalMs);
    } catch (e) { }

    var out = { ok: false, bodies: {}, chapters: [], failed: [], done: 0, total: 0, pct: 0, aborted: false };
    function cleanup() { clearTimeout(idleTimer); clearTimeout(totalTimer); }

    return fetch(workerUrl() + '/api/interpret/stream', {
      method: 'POST', headers: headers, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          cleanup();
          return { ok: false, code: (j && j.code) || ('HTTP_' + res.status), status: res.status, fallbackJson: res.status === 404 };
        });
      }
      var ct = String(res.headers.get('content-type') || '');
      if (ct.indexOf('ndjson') < 0 || !res.body || typeof res.body.getReader !== 'function') {
        /* 구버전 Worker 의 JSON 응답을 그대로 받아 기존 경로로 넘긴다 */
        return res.json().then(function (j) { cleanup(); var nm = normalize(j); nm.fallbackJson = true; return nm; });
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buf = '';
      function handle(ev) {
        if (!ev || typeof ev !== 'object') return;
        if (ev.type === 'chapter') {
          var no = Number(ev.no != null ? ev.no : (ev.chapter && (ev.chapter.no != null ? ev.chapter.no : ev.chapter.num)));
          var ch = ev.chapter || {};
          var body = sanitize(String(ch.body || '').slice(0, CONFIG.maxChapterChars));
          if (!no || !body) return;
          out.bodies[no] = body;
          out.chapters.push({ no: no, body: body, highlight: ch.highlight || '', action: ch.action || '', evidence: ch.evidence || '' });
          out.done = ev.done != null ? ev.done : out.done + 1;
          out.total = ev.total != null ? ev.total : out.total;
          out.pct = ev.pct != null ? ev.pct : out.pct;
          try { onChapter(no, out.chapters[out.chapters.length - 1], { cached: !!ev.cached, source: ev.source || 'gemini', softened: !!ev.softened, done: out.done, total: out.total, pct: out.pct }); } catch (e) { }
          return;
        }
        if (ev.type === 'progress') {
          out.done = ev.done != null ? ev.done : out.done;
          out.total = ev.total != null ? ev.total : out.total;
          out.pct = ev.pct != null ? ev.pct : out.pct;
          try { onProgress(ev); } catch (e) { }
          return;
        }
        if (ev.type === 'error') {
          var eno = Number(ev.no);
          if (eno && out.failed.indexOf(eno) < 0) out.failed.push(eno);
          try { onError(ev); } catch (e) { }
          return;
        }
        if (ev.type === 'done') {
          out.doneEvent = ev;
          try { onDone(ev); } catch (e) { }
          return;
        }
      }
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) return out;
          armIdle();
          buf += decoder.decode(r.value, { stream: true });
          var i;
          while ((i = buf.indexOf('\n')) >= 0) {
            var line = buf.slice(0, i).trim();
            buf = buf.slice(i + 1);
            if (!line) continue;
            var ev = null;
            try { ev = JSON.parse(line); } catch (e) { ev = null; }
            if (ev) handle(ev);
          }
          return pump();
        });
      }
      return pump().then(function (r) {
        cleanup();
        out.aborted = aborted;
        out.ok = Object.keys(out.bodies).length > 0;
        return out;
      });
    }).catch(function (err) {
      cleanup();
      out.aborted = aborted;
      out.code = aborted ? 'TIMEOUT' : 'FAIL';
      out.message = String(err && err.message || err);
      out.ok = Object.keys(out.bodies).length > 0;
      return out;
    });
  }

  function fetchPaid(c, cb) {
    cb = cb || function () { };
    if (!available()) { cb({ ok: false, code: 'NO_URL' }); return; }
    if (inflight) { cb({ ok: false, code: 'BUSY' }); return; }

    var useWorker = canUseWorker(c);
    if (!useWorker && !CONFIG.url) { cb({ ok: false, code: 'UNSUPPORTED' }); return; }

    inflight = true;
    var done = false;
    function finish(res) { if (done) return; done = true; inflight = false; cb(res); }

    var ctrl = null, timer = null;
    var target = useWorker ? workerUrl() + '/api/interpret' : CONFIG.url;
    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(useWorker ? workerPayload(c) : payload(c))
    };
    if (useWorker) {
      var tt = workerTestToken();
      if (tt) opts.headers['x-test-token'] = tt;
    } else if (CONFIG.anonKey) {
      opts.headers['Authorization'] = 'Bearer ' + CONFIG.anonKey;
      opts.headers['apikey'] = CONFIG.anonKey;
    }
    var to = useWorker ? CONFIG.workerTimeout : CONFIG.timeout;
    try {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } finish({ ok: false, code: 'TIMEOUT' }); }, to);
    } catch (e) { }

    fetch(target, opts).then(function (r) {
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

  global.HYAI = {
    CONFIG: CONFIG,
    available: available,
    fetchPaid: fetchPaid,
    fetchPaidStream: fetchPaidStream,
    prefetchChapter: prefetchChapter,
    prefetchChapter5: prefetchChapter5,
    prefetchPayload: prefetchPayload,
    payload: payload,
    scopeOf: scopeOf,
    workerUrl: workerUrl,
    workerPayload: workerPayload
  };
})(window);
