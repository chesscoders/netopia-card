import type { PaymentBinding } from './notification-types';
import type { Attributes } from './payment-types';

/**
 * How the request went. Only code '00' means approved: see `ErrorCode`.
 */
export type ResponseError = {
  code: string;
  message: string;
  details?: { code?: string; message?: string; field?: string; attributes?: Attributes }[];
};

/**
 * Where the money is. `status` is one of `PaymentStatus`.
 */
export type ResponsePayment = {
  ntpID: string;
  status: number;
  amount: number;
  currency: string;
  method?: string;
  paymentURL?: string; // Where to redirect the customer when error.code is '101'.
  token?: string;
  operationDate?: string;
  binding?: PaymentBinding;
  data?: Attributes;
};

/**
 * The 3-D Secure step: post a form with `formData` to `url`.
 */
export type CustomerAction = {
  type: string;
  url: string;
  authenticationToken: string; // Keep it for verifyAuth.
  formData: Attributes;
};

/**
 * What `verifyAuth` and `refund` resolve with.
 */
export type OperationResponse = {
  error: ResponseError;
  payment: ResponsePayment;
};

/**
 * What `startPayment` resolves with. `customerAction` comes with error.code '100'.
 */
export type StartResponse = OperationResponse & { customerAction?: CustomerAction };
