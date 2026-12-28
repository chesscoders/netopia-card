/**
 * A flexible object with dynamic keys.
 */
export type Attributes = {
  [key: string]: unknown;
};

/**
 * Represents the payment data required to process a payment.
 */
export type PaymentData = {
  account: string; // Digits only, as a string: a number loses digits.
  expMonth: number | string;
  expYear: number | string; // Four digits.
  secretCode: string | number; // Three or four digits.
};

/**
 * Represents the payment options for an order.
 */
// One of the two is required: a call with neither throws.
export type PaymentOptionsData =
  | { installments: number | string; bonus?: number | string }
  | { installments?: number | string; bonus: number | string };

/**
 * Represents a destination for split payments.
 */
export type PaymentSplitDestination = {
  posID: number; // POS ID of the split payment destination.
  amount: number; // Amount to be split to the destination.
};

/**
 * Options for the payment.
 */
export type PaymentOptions = {
  installments: number; // Number of installments for the payment.
  bonus: number; // Bonus points for the payment.
  split?: PaymentSplitDestination[]; // Optional split payment destinations.
};

/**
 * Payment instrument details.
 */
export type PaymentInstrument = {
  type?: string; // Type of payment instrument (e.g., card).
  account?: string; // Account number for the payment instrument.
  expMonth?: number; // Expiry month for the payment instrument.
  expYear?: number; // Expiry year for the payment instrument.
  secretCode?: string; // Secret code for the payment instrument.
  token?: string; // Token for the payment instrument.
  clientID?: string; // Client ID associated with the payment instrument.
};

/**
 * Detailed payment information. Each part is there once its setter was called.
 */
export type PaymentRequest = {
  options?: Partial<PaymentOptions>; // Payment options such as installments and bonus points.
  instrument?: PaymentInstrument; // Payment instrument details.
  data?: Attributes; // Browser data of the customer.
};
