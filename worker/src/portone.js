/* ============================================================
   사주서당 실시간 API Worker — 포트원 V2 결제 단건 조회
   · 인증: Authorization: PortOne <V2 API Secret>   (Bearer 가 아니다)
   · 문서: https://developers.portone.io/api/rest-v2/payment
   · Worker 시크릿: PORTONE_API_SECRET
   ============================================================ */

export function portoneSecret(env) {
  return String((env && env.PORTONE_API_SECRET) || '').trim();
}

/**
 * verifyPortOnePayment(env, paymentId)
 * → { ok:true, paymentId, status, amount, currency, cancelled }
 * | { ok:false, code, status? }
 */
export async function verifyPortOnePayment(env, paymentId) {
  var secret = portoneSecret(env);
  if (!secret) return { ok: false, code: 'NO_PAYMENT_KEY' };

  var url = 'https://api.portone.io/payments/' + encodeURIComponent(paymentId);
  var res;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: 'PortOne ' + secret, Accept: 'application/json' }
    });
  } catch (e) {
    return { ok: false, code: 'PAYMENT_NETWORK' };
  }
  if (res.status === 404) return { ok: false, code: 'PAYMENT_NOT_FOUND' };
  if (res.status === 401 || res.status === 403) return { ok: false, code: 'PAYMENT_AUTH_FAILED' };
  if (!res.ok) return { ok: false, code: 'PAYMENT_UPSTREAM', status: res.status };

  var pay;
  try { pay = await res.json(); } catch (e) { return { ok: false, code: 'PAYMENT_BAD_RESPONSE' }; }
  if (!pay || typeof pay !== 'object') return { ok: false, code: 'PAYMENT_BAD_RESPONSE' };

  var status = String(pay.status || '');
  if (status !== 'PAID') {
    return { ok: false, code: 'PAYMENT_NOT_PAID', paymentStatus: status };
  }
  var amountObj = pay.amount && typeof pay.amount === 'object' ? pay.amount : {};
  var amount = Number(amountObj.total != null ? amountObj.total : (pay.totalAmount != null ? pay.totalAmount : NaN));
  if (!Number.isFinite(amount)) return { ok: false, code: 'PAYMENT_BAD_AMOUNT' };
  var cancelled = Number(amountObj.cancelled != null ? amountObj.cancelled : (pay.cancelledAmount != null ? pay.cancelledAmount : 0)) || 0;
  var currency = String(pay.currency || amountObj.currency || 'KRW').toUpperCase();

  return {
    ok: true,
    paymentId: String(pay.id || paymentId),
    status: status,
    amount: amount,
    currency: currency,
    cancelled: cancelled
  };
}
