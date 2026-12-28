// Only '00' means approved. '100' (3-D Secure required) and '101' (redirect to
// payment.paymentURL) are normal outcomes, but the payment is not settled yet:
// check error.code yourself rather than reading this as "payment succeeded".
function isPaymentError(errorCode) {
  return errorCode !== '00';
}

module.exports = isPaymentError;
