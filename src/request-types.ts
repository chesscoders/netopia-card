import type { Order } from './order-types';
import type { Attributes, PaymentRequest } from './payment-types';

/**
 * Configuration options for a payment request.
 */
export type Config = {
  emailTemplate?: string; // Optional email template for the payment request.
  emailSubject?: string; // Optional subject line for the payment request email.
  cancelUrl?: string; // Optional URL to which the user should be redirected if the payment is cancelled.
  notifyUrl: string; // URL to which NETOPIA sends the payment notification.
  redirectUrl: string; // URL to which the user should be redirected after the payment is processed.
  language: string; // Language code for the payment interface.
};

/**
 * Represents a request to start a payment.
 */
export type StartRequest = {
  config: Config;
  payment: PaymentRequest;
  order: Order;
};

/**
 * Represents the data needed to authorize a 3-D Secure authenticated payment.
 */
export type VerifyAuthData = {
  authenticationToken: string; // The authenticationToken received in the start response.
  ntpID: string; // The NETOPIA ID received in the start response.
  formData: Attributes; // Every field received on the redirectUrl, unaltered.
};

/**
 * Represents the data needed to refund a payment.
 */
export type RefundData = {
  ntpID: string; // The NETOPIA ID of the paid payment.
  amount: number | string; // The amount to return, above 0, in the payment currency.
};
