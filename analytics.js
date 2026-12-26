/* ============================================================
   사주서당 — 분석 이벤트 래퍼 (Meta Pixel 자리 표시, v54)
   ------------------------------------------------------------
   · 픽셀 ID 는 index.html 의 `window.SAJU_META_PIXEL_ID` 한 곳에서 정한다.
     빈 문자열이면 index.html 이 fbevents.js 를 아예 로드하지 않고 connect.facebook.net 요청도 0건이다.
   · 여기는 fbq 호출만 감싼다. 픽셀이 꺼져 있으면(typeof fbq !== 'function') 조용히 no-op — 콘솔 에러 없음.
   · 개인정보 금지: 이름·생년월일·성별·생시·질문·전화번호·이메일을 어떤 파라미터에도 넣지 않는다.
     넣을 수 있는 것: menu 코드(wealth 등), 가격 숫자(value), content_name(상품명), 통화.
   · 이벤트
       1) 무료 시작  : fbq('trackCustom', 'FreeStart', { content_name: menu })
          — 무료 01~04장 결과가 실제로 만들어진 경로(castSaju 성공)에서 한 번만.
             같은 세션에서 새로고침·뒤로가기·재호출로 두 번 발화하지 않는다(sessionStorage + 메모리 가드).
       2) 결제 완료  : fbq('track', 'Purchase', { value, currency:'KRW', content_name })
          — PG(포트원/나이스페이) **서버 검증 성공 콜백 자리에서만** 부른다.
             현재 브랜치는 모의 결제·TEST_MODE 라 호출부가 없다(호출 금지).
             test_ 결제번호·모의 플래그·TEST_TOKEN 이 보이면 함수 안에서도 거부한다.
   ------------------------------------------------------------ */
(function (global) {
  'use strict';
  var freeStartFired = false;
  var purchaseFired = {};
  var FREE_KEY = 'sajuseodang_free_start_sent';

  function pixelId() {
    try { return String(global.SAJU_META_PIXEL_ID || '').trim(); } catch (e) { return ''; }
  }
  function fbqReady() {
    return !!pixelId() && typeof global.fbq === 'function';
  }
  function ssGet(k) { try { return global.sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function ssSet(k, v) { try { global.sessionStorage.setItem(k, v); } catch (e) { /* 무시 */ } }
  function clean(v, max) {
    return String(v == null ? '' : v).replace(/[\u200B-\u200D\uFEFF\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 60);
  }

  /* 무료 01~04장 결과 시작 — 실제 성공 경로에서 1회 */
  function freeStart(info) {
    if (freeStartFired) return false;
    if (ssGet(FREE_KEY) === '1') { freeStartFired = true; return false; }
    freeStartFired = true; ssSet(FREE_KEY, '1');
    if (!fbqReady()) return false;
    var menu = clean((info && info.menu) || '', 20);
    try { global.fbq('trackCustom', 'FreeStart', { content_name: menu || 'saju' }); } catch (e) { return false; }
    return true;
  }

  /* 결제 완료 — PG 서버 검증 성공 후에만. value 는 원(KRW) 숫자. 모의·테스트 결제는 거부 */
  function purchase(info) {
    info = info || {};
    var value = Number(info.value);
    var currency = String(info.currency || 'KRW').toUpperCase();
    var contentName = clean(info.content_name || '', 40);
    if (!isFinite(value) || value <= 0) return false;
    if (currency !== 'KRW') return false;
    /* 모의 결제·테스트 모드 차단 */
    if (info.mock || info.simulated || info.testMode) return false;
    if (info.paymentId && String(info.paymentId).indexOf('test_') === 0) return false;
    if (global.__SAJU_TEST_MODE__) return false;
    try { if (global.localStorage && global.localStorage.getItem('sajuseodang.workerTestToken')) return false; } catch (e) { }
    var key = String(info.paymentId || (contentName + ':' + value));
    if (purchaseFired[key]) return false;
    purchaseFired[key] = true;
    if (!fbqReady()) return false;
    var params = { value: value, currency: currency, content_name: contentName || 'saju' };
    if (info.content_type) params.content_type = clean(info.content_type, 20);
    if (info.order_id) params.order_id = clean(info.order_id, 40);
    try { global.fbq('track', 'Purchase', params); } catch (e) { return false; }
    return true;
  }

  /* 테스트·검수용 — 세션 가드 초기화 */
  function resetForTest() {
    freeStartFired = false; purchaseFired = {};
    try { global.sessionStorage.removeItem(FREE_KEY); } catch (e) { }
  }

  global.SAJU_ANALYTICS = {
    get pixelId() { return pixelId(); },
    enabled: fbqReady,
    freeStart: freeStart,
    purchase: purchase,
    resetForTest: resetForTest
  };
  /* 호출부에서 짧게 쓰는 별칭 */
  global.sajuTrackFreeStart = freeStart;
  global.sajuTrackPurchase = purchase;
})(window);
