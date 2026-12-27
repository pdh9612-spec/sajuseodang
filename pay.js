/* ============================================================
   사주서당(四柱書堂) — pay.js · 포트원(PortOne) V2 결제창 연동
   ------------------------------------------------------------
   · 지금은 PG 입점심사용 **테스트 채널**만 쓴다. 실제 돈이 나가지 않는다.
     storeId  : 유엑트 상점 (admin.portone.io > 결제 연동 > 연동 정보)
     channelKey: 테스트 채널 「사주서당 테스트 나이스페이」
                 (신)나이스정보통신 nice_v2 · 공용 테스트 MID iamport00m
   · 실결제 전환 시: 이 파일의 STORE_ID / CHANNEL_KEY를 실연동 채널 키로 바꾸고,
     결제 성공 뒤 서버에서 결제 조회(금액·상태 검증)를 거치도록 바꾼다.
   · SDK: https://cdn.portone.io/v2/browser-sdk.js (index.html에서 로드)
   ============================================================ */
(function () {
  'use strict';

  var STORE_ID = 'store-0df236fa-0abd-43b6-97bd-416a3cf75a51';
  var CHANNEL_KEY = 'channel-key-8fbaf204-ef3a-4d8d-8457-189b2841c598';
  var TEST_MODE = true;
  var PENDING_KEY = 'sajuseodang.pending_pay.v1';

  function sdk() { return window.PortOne; }
  function available() {
    var P = sdk();
    return !!(P && typeof P.requestPayment === 'function');
  }

  /* 나이스페이 주문명 제한: 40바이트 이하, % & | $ - + = [ ] 불가 (괄호·가운뎃점도 쓰지 않는다) */
  function utf8Len(s) {
    try { return unescape(encodeURIComponent(s)).length; } catch (e) { return String(s).length; }
  }
  function safeOrderName(s) {
    var t = String(s == null ? '' : s)
      .replace(/[%&|$+\-=\[\]{}<>「」『』·•]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    while (t.length > 1 && utf8Len(t) > 40) t = t.slice(0, -1).trim();
    return t || '사주서당 결제';
  }

  function newPaymentId() {
    var rnd = '';
    try {
      var a = new Uint32Array(1);
      (window.crypto || window.msCrypto).getRandomValues(a);
      rnd = a[0].toString(36);
    } catch (e) {
      rnd = Math.random().toString(36).slice(2, 10);
    }
    return 'sajuseodang-' + Date.now().toString(36) + '-' + rnd;
  }

  function redirectUrl() {
    return location.origin + location.pathname + '?pay_return=1';
  }

  function savePending(obj) {
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(obj)); } catch (e) { }
  }
  function clearPending() {
    try { sessionStorage.removeItem(PENDING_KEY); } catch (e) { }
  }
  function isCancel(res) {
    var code = String((res && res.code) || '');
    var msg = String((res && res.message) || '') + ' ' + String((res && res.pgMessage) || '');
    return /CANCEL/i.test(code) || /취소/.test(msg);
  }

  /* 결제창 호출
     opts: { orderName, totalAmount, pending }
     cb({ ok, paymentId, code, message, cancelled }) */
  function request(opts, cb) {
    opts = opts || {};
    cb = cb || function () { };
    if (!available()) {
      cb({ ok: false, code: 'SDK_NOT_LOADED', message: '결제 모듈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요' });
      return;
    }
    var paymentId = newPaymentId();
    var pending = {};
    for (var k in (opts.pending || {})) if (Object.prototype.hasOwnProperty.call(opts.pending, k)) pending[k] = opts.pending[k];
    pending.paymentId = paymentId;
    savePending(pending);

    var req = {
      storeId: STORE_ID,
      channelKey: CHANNEL_KEY,
      paymentId: paymentId,
      orderName: safeOrderName(opts.orderName),
      totalAmount: Math.round(Number(opts.totalAmount) || 0),
      currency: 'KRW',
      payMethod: 'CARD',
      redirectUrl: redirectUrl()
    };
    if (TEST_MODE) {
      try { console.info('[사주서당] PortOne 테스트 결제 요청', req.orderName, req.totalAmount + '원', req.paymentId); } catch (e) { }
    }

    var done = false;
    function finish(res) {
      if (done) return;
      done = true;
      cb(res);
    }
    try {
      var p = sdk().requestPayment(req);
      if (p && typeof p.then === 'function') {
        p.then(function (res) {
          clearPending();
          if (!res || res.code) {
            finish({ ok: false, code: (res && res.code) || 'FAILED', message: (res && (res.message || res.pgMessage)) || '', cancelled: isCancel(res) });
            return;
          }
          finish({ ok: true, paymentId: (res && res.paymentId) || paymentId });
        }).catch(function (err) {
          clearPending();
          finish({ ok: false, code: 'REQUEST_FAILED', message: (err && err.message) || '', cancelled: false });
        });
      }
    } catch (err) {
      clearPending();
      finish({ ok: false, code: 'REQUEST_FAILED', message: (err && err.message) || '', cancelled: false });
    }
  }

  /* 모바일 REDIRECTION 복귀 — redirectUrl(?pay_return=1)로 돌아온 쿼리에서 결과를 읽는다.
     이 브라우저에서 방금 요청한 paymentId와 대기 주문(sessionStorage)이 맞을 때만 결제 결과로 본다. */
  function takeRedirectResult() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return null; }
    var pid = q.get('paymentId');
    if (!pid) return null;
    var code = q.get('code') || '';
    var message = q.get('message') || '';
    var pgMessage = q.get('pgMessage') || '';
    var pending = null;
    try {
      var raw = sessionStorage.getItem(PENDING_KEY);
      if (raw) pending = JSON.parse(raw);
    } catch (e) { pending = null; }
    /* 우리 결제 복귀가 아니면(대기 주문 없음·paymentId 불일치) 손대지 않는다 */
    if (!pending || pending.paymentId !== pid) return null;
    clearPending();
    try { history.replaceState(null, '', location.pathname + (location.hash || '')); } catch (e) { }
    var res = { ok: !code, code: code, message: message || pgMessage, paymentId: pid, pending: pending };
    res.cancelled = !code ? false : isCancel({ code: code, message: message, pgMessage: pgMessage });
    return res;
  }

  window.HYPay = {
    storeId: STORE_ID,
    channelKey: CHANNEL_KEY,
    test: TEST_MODE,
    available: available,
    request: request,
    takeRedirectResult: takeRedirectResult,
    safeOrderName: safeOrderName
  };
})();
