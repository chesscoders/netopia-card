/**
 * Determines if a given error code represents a payment error: only '00' means approved.
 * '100' (3-D Secure authentication required) and '101' (redirect to payment.paymentURL) are
 * normal outcomes, but the payment is not settled yet, so both count as errors here. Check
 * error.code yourself instead of reading a false return value as "payment succeeded".
 *
 * @param errorCode The error code to check.
 * @returns true if the error code represents a payment error; otherwise, false.
 */
export function isPaymentError(errorCode: string): boolean {
  return errorCode !== '00';
}
