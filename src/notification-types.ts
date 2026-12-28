import type { Attributes } from './payment-types';

/**
 * Represents a payment binding for recurring payments.
 */
export type PaymentBinding = {
  token?: string;
  expireMonth?: number;
  expireYear?: number;
};

/**
 * Payment notification details.
 */
export type PaymentNotify = {
  method: string;
  ntpID: string;
  status: number;
  amount: number;
  currency: string;
  token?: string;
  binding?: PaymentBinding;
  code?: string;
  message?: string;
  data: Attributes;
};

/**
 * Order details from the notification.
 */
export type OrderNotify = {
  orderID: string;
  data: Attributes;
};

/**
 * Represents a notification request received from Netopia.
 */
export type NotifyRequest = {
  payment: PaymentNotify; // Payment notification details.
  order: OrderNotify; // Order details from the notification.
};
