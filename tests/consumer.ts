// Compiled by types.test.js, never run: what a TypeScript project can write against the package.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { captureRawBody, Netopia, PaymentStatus, rawTextBodyParser } from '..';
import type * as Types from '..';
import { collectBrowserInfo } from 'netopia-card/browser';
import type { BrowserInfo } from 'netopia-card/browser';

// What @types/express declares, as far as this package is concerned.
type ExpressRequest = IncomingMessage & { body: unknown; query: object; params: object };
type Handler = (req: ExpressRequest, res: ServerResponse, next: (error?: unknown) => void) => void;
type Verify = (req: IncomingMessage, res: ServerResponse, body: Buffer, encoding: string) => void;

export const middleware: Handler = rawTextBodyParser;
export const verify: Verify = captureRawBody;
export const paid: 3 = PaymentStatus.PAID;

export const browser = (): BrowserInfo => collectBrowserInfo(navigator, window);

export async function pay(netopia: Netopia, order: Types.OrderData): Promise<string | undefined> {
  netopia.setOrderData({ ...order, billing: { ...order.billing, country: '642' } });
  const { customerAction, error, payment } = await netopia.startPayment();
  return error.code === '100' ? customerAction?.url : payment.paymentURL;
}

export function notified(netopia: Netopia, req: ExpressRequest): number {
  return netopia.verifyNotification(req, { maxAgeSeconds: 60 }).payment.status;
}

// @ts-expect-error a call with neither installments nor bonus throws
export const noOptions: Types.PaymentOptionsData = {};

export type Exported = [
  Types.Address,
  Types.Attributes,
  Types.BrowserData,
  Types.BrowserInfo,
  Types.BrowserValue,
  Types.Config,
  Types.Installments,
  Types.NextFunction,
  Types.NotifyRequest,
  Types.Order,
  Types.OrderNotify,
  Types.PaymentAction,
  Types.PaymentBinding,
  Types.PaymentData,
  Types.PaymentInstrument,
  Types.PaymentNotify,
  Types.PaymentOptions,
  Types.PaymentRequest,
  Types.PaymentSplitDestination,
  Types.Product,
  Types.ProductData,
  Types.Request,
  Types.Response,
  Types.ShippingAddress,
  Types.StartRequest,
  Types.VerifyAuthData,
];
