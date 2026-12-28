import axios from 'axios';
import type { AxiosError } from 'axios';
import dotenv from 'dotenv';
import type { ShippingAddress } from './address-types';
import type { BrowserData } from './collect-browser-info';
import type { Request } from './http-types';
import type { NotifyRequest } from './notification-types';
import type { Order, OrderData, ProductData } from './order-types';
import type { PaymentData, PaymentOptionsData, PaymentRequest } from './payment-types';
import { pick } from './pick';
import type { ErrorBody } from './request-failure';
import { RequestFailure } from './request-failure';
import type { RefundData, StartRequest, VerifyAuthData } from './request-types';
import type { OperationResponse, StartResponse } from './response-types';
import { validateField } from './validate-field';
import { verifyNotification } from './verify-notification';

// Frontends load this file along with collectBrowserInfo, and Vite gives them no `process`.
if (typeof process !== 'undefined') {
  dotenv.config();
}

/**
 * Configuration options for the Netopia instance.
 */
export type NetopiaOptions = {
  apiKey?: string;
  cancelUrl?: string;
  notifyUrl?: string;
  posSignature?: string;
  publicKey?: string;
  redirectUrl?: string;
  timeout?: number;
  language?: string;
  sandbox?: boolean;
};

function toNumber(value: unknown, name: string): number {
  const isEmpty = typeof value === 'boolean' || String(value ?? '').trim() === '';
  const number = isEmpty ? NaN : Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`Invalid ${name}`);
  }

  return number;
}

// The spec declares ids as strings, and a database often hands them over as numbers.
function toText<T>(value: T): Exclude<T, number> | string {
  return typeof value === 'number' ? String(value) : (value as Exclude<T, number>);
}

function toUrl(value: string, name: string): string {
  try {
    const url = new URL(value);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('unsupported protocol');
    }

    return url.href;
  } catch {
    throw new Error(`Invalid ${name}`);
  }
}

function toCountryCode(value: unknown, name: string): number {
  const code = toNumber(value, name);

  // ISO 3166-1 numeric runs from 004 (Afghanistan) to 894 (Zambia).
  if (!Number.isInteger(code) || code < 4 || code > 894) {
    throw new Error(`Invalid ${name}`);
  }

  return code;
}

/**
 * Represents the Netopia payment integration class.
 */
export class Netopia {
  private apiKey?: string;
  private baseUrl: string;
  private cancelUrl?: string;
  private notifyUrl?: string;
  private posSignature?: string;
  private publicKey?: string;
  private redirectUrl?: string;
  private timeout: number;
  private config: { language: string };
  private order: Partial<Order>;
  private payment: PaymentRequest;

  constructor({
    apiKey = process.env.NETOPIA_API_KEY,
    cancelUrl = process.env.NETOPIA_CANCEL_URL,
    notifyUrl = process.env.NETOPIA_CONFIRM_URL,
    posSignature = process.env.NETOPIA_SIGNATURE,
    publicKey = process.env.NETOPIA_PUBLIC_KEY,
    timeout = 30000,
    redirectUrl = process.env.NETOPIA_RETURN_URL,
    language = 'ro',
    sandbox = process.env.NODE_ENV !== 'production',
  }: NetopiaOptions = {}) {
    this.apiKey = apiKey;
    this.baseUrl = sandbox
      ? 'https://secure.sandbox.netopia-payments.com'
      : 'https://secure.mobilpay.ro/pay';
    this.cancelUrl = cancelUrl;
    this.notifyUrl = notifyUrl;
    this.posSignature = posSignature;
    this.publicKey = publicKey;
    this.redirectUrl = redirectUrl;
    // axios reads NaN and null as no timeout at all.
    this.timeout = toNumber(timeout, 'Timeout');
    this.config = { language };
    this.order = {};
    this.payment = {};
  }

  /**
   * Clears the order and the payment - instrument, options and browser data - so the same
   * instance can build the next order. The constructor options are kept.
   */
  reset(): void {
    this.order = {};
    this.payment = {};
  }

  /**
   * Sets the payment data required for initiating a payment.
   *
   * @param paymentData The payment data including account details and security information.
   */
  setPaymentData(paymentData: PaymentData): void {
    if (!paymentData) {
      throw new Error('Payment data is required');
    }

    const requiredFields = [
      { field: paymentData.account, name: 'Account number' },
      { field: paymentData.expMonth, name: 'Expiration month' },
      { field: paymentData.expYear, name: 'Expiration year' },
      { field: paymentData.secretCode, name: 'Secret code' },
    ];

    requiredFields.forEach(({ field, name }) => validateField(field, name));

    // validateField only sees the raw input; these are the values actually sent.
    const account = String(paymentData.account).trim();
    const secretCode = String(paymentData.secretCode).trim();
    const expMonth = toNumber(paymentData.expMonth, 'Expiration month');
    const expYear = toNumber(paymentData.expYear, 'Expiration year');

    // A card number is a string of digits: as a number it silently loses digits.
    if (typeof paymentData.account !== 'string' || !/^\d+$/.test(account)) {
      throw new Error('Invalid Account number');
    }
    if (!/^\d{3,4}$/.test(secretCode)) {
      throw new Error('Invalid Secret code');
    }
    if (!Number.isInteger(expMonth) || expMonth < 1 || expMonth > 12) {
      throw new Error('Invalid Expiration month');
    }
    if (!Number.isInteger(expYear) || expYear < 1000 || expYear > 9999) {
      throw new Error('Invalid Expiration year');
    }

    this.payment.instrument = {
      ...this.payment.instrument,
      type: 'card',
      account: account,
      expMonth: expMonth,
      expYear: expYear,
      secretCode: secretCode,
    };
  }

  /**
   * Sets the payment options for the order: installments and bonus points.
   *
   * @param paymentOptions The payment options to send with the order.
   */
  setPaymentOptions(paymentOptions: PaymentOptionsData): void {
    if (!paymentOptions) {
      throw new Error('Payment options are required');
    }

    const options: PaymentRequest['options'] = {};

    for (const name of ['installments', 'bonus'] as const) {
      if (paymentOptions[name] == null) {
        continue;
      }
      const value = toNumber(paymentOptions[name], name);
      if (!Number.isInteger(value) || value < 0) {
        throw new Error(`Invalid ${name}`);
      }
      options[name] = value;
    }

    if (Object.keys(options).length === 0) {
      throw new Error('Payment options must include installments or bonus');
    }

    this.payment.options = { ...this.payment.options, ...options };
  }

  /**
   * Sets browser-related data collected from the user, enhancing security and fraud prevention.
   *
   * @param reqBody The body of the HTTP request containing browser information.
   * @param reqIp The IP address of the user making the request.
   */
  setBrowserData(reqBody: BrowserData, reqIp: string): void {
    if (!reqBody) {
      throw new Error('Request body is required');
    }
    if (!reqIp) {
      throw new Error('Request IP is required');
    }

    const requiredFields = [
      { field: reqBody.BROWSER_COLOR_DEPTH, name: 'Color depth' },
      { field: reqBody.BROWSER_LANGUAGE, name: 'Language' },
      { field: reqBody.BROWSER_SCREEN_HEIGHT, name: 'Screen height' },
      { field: reqBody.BROWSER_SCREEN_WIDTH, name: 'Screen width' },
      { field: reqBody.BROWSER_TZ, name: 'Timezone' },
      { field: reqBody.BROWSER_USER_AGENT, name: 'User agent' },
      { field: reqBody.MOBILE, name: 'Mobile' },
    ];

    requiredFields.forEach(({ field, name }) => validateField(field, name));

    const browserFields = [
      'BROWSER_COLOR_DEPTH',
      'BROWSER_JAVA_ENABLED',
      'BROWSER_LANGUAGE',
      'BROWSER_PLUGINS',
      'BROWSER_SCREEN_HEIGHT',
      'BROWSER_SCREEN_WIDTH',
      'BROWSER_TZ_OFFSET',
      'BROWSER_TZ',
      'BROWSER_USER_AGENT',
      'MOBILE',
      'OS_VERSION',
      'OS',
      'SCREEN_POINT',
      'SCREEN_PRINT',
    ] as const;

    this.payment.data = browserFields.reduce<Record<string, string>>((data, field) => {
      if (reqBody[field] != null) {
        data[field] = String(reqBody[field]);
      }
      return data;
    }, {});

    this.payment.data.IP_ADDRESS = String(reqIp);
  }

  /**
   * Sets the order data including details about the transaction and billing information.
   *
   * @param orderData The data necessary to create and describe an order.
   */
  setOrderData(orderData: OrderData): void {
    if (!orderData) {
      throw new Error('Order data is required');
    }

    const requiredFields = [
      { field: orderData.amount, name: 'Amount' },
      { field: orderData.billing, name: 'Billing details' },
      { field: orderData.billing?.email, name: 'Email' },
      { field: orderData.billing?.firstName, name: 'First name' },
      { field: orderData.billing?.lastName, name: 'Last name' },
      { field: orderData.orderID, name: 'Order ID' },
    ];

    requiredFields.forEach(({ field, name }) => validateField(field, name));

    // Netopia asks for the phone on its own payment page, so an empty value is
    // omitted instead of sent: placeholders like "-" are rejected there.
    const phone = orderData.billing?.phone;
    const isPhoneValue =
      typeof phone === 'string' || (typeof phone === 'number' && Number.isFinite(phone));
    const hasPhone = isPhoneValue && String(phone).trim().length > 0;

    const amount = toNumber(orderData.amount, 'Amount');

    // 0 is legal (account verification), negative is not: spec sets minimum 0.
    if (amount < 0) {
      throw new Error('Invalid Amount');
    }

    // Default only when absent: 0, '' and false are a broken form, not Romania.
    const country =
      orderData.billing?.country == null
        ? 642
        : toCountryCode(orderData.billing.country, 'Billing country');

    const objectFields: [unknown, string][] = [
      [orderData.shipping, 'Shipping details'],
      [orderData.data, 'Order data'],
    ];

    for (const [value, name] of objectFields) {
      if (value != null && (typeof value !== 'object' || Array.isArray(value))) {
        throw new Error(`Invalid ${name}`);
      }
    }

    if (orderData.clientID != null && typeof orderData.clientID === 'object') {
      throw new Error('Invalid Client ID');
    }

    // shipping is forwarded as given, except for the country the schema declares integer.
    const shipping = (
      orderData.shipping?.country == null
        ? orderData.shipping
        : {
            ...orderData.shipping,
            country: toCountryCode(orderData.shipping.country, 'Shipping country'),
          }
    ) as ShippingAddress | undefined;

    this.order = {
      amount: amount,
      billing: {
        city: orderData.billing?.city || '',
        country: country,
        countryName: orderData.billing?.countryName || (country === 642 ? 'Romania' : ''),
        details: orderData.billing?.details || '',
        email: orderData.billing?.email,
        firstName: orderData.billing?.firstName,
        lastName: orderData.billing?.lastName,
        ...(hasPhone && { phone: String(phone) }),
        postalCode: orderData.billing?.postalCode || '',
        state: orderData.billing?.state || '',
      },
      currency: orderData.currency || 'RON',
      dateTime: orderData.dateTime || new Date().toISOString(),
      description: orderData.description || '',
      orderID: toText(orderData.orderID),
      // Appended, not sorted in: moving the keys above would change the payload
      // of every caller that does not use these fields.
      ...(shipping != null && { shipping }),
      ...pick(orderData, ['data']),
      clientID: toText(orderData.clientID),
    };
  }

  /**
   * Sets the product data for the items included in the order.
   *
   * @param productsData Array of product data, detailing each product involved in the transaction.
   */
  setProductsData(productsData: ProductData[]): void {
    if (!Array.isArray(productsData) || productsData.length === 0) {
      throw new Error('Invalid or empty products data');
    }

    this.order.products = productsData.map((product) => {
      if (
        !product.category ||
        !product.code ||
        !product.name ||
        product.price == null ||
        product.vat == null
      ) {
        console.warn('Missing product details', product);
        return {
          category: product.category || 'No Category',
          code: product.code || 'No Code',
          name: product.name || 'Unnamed Product',
          price: toNumber(product.price || 0, 'Product price'),
          vat: toNumber(product.vat || 0, 'Product VAT'),
        };
      }

      return {
        name: product.name,
        code: product.code,
        category: product.category,
        price: toNumber(product.price, 'Product price'),
        vat: toNumber(product.vat, 'Product VAT'),
      };
    });
  }

  private async sendRequest(url: string, method: 'POST', data: object): Promise<StartResponse> {
    if (!this.apiKey) {
      throw new Error('API key is required');
    }

    try {
      const response = await axios({
        url: url,
        method: method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.apiKey,
        },
        data: data,
        timeout: this.timeout,
      });

      // A maintenance page or a cut off answer: axios hands over as text what is not JSON.
      if (response.data === null || typeof response.data !== 'object') {
        throw new Error('Invalid response from NETOPIA');
      }

      return response.data;
    } catch (failure) {
      const error = failure as AxiosError<ErrorBody>;
      const cause = new RequestFailure(error);

      if (error.response) {
        const { data, status, statusText } = error.response;
        throw Object.assign(
          new Error(
            data?.message ||
              data?.error?.message ||
              statusText ||
              `Request failed with status ${status}`
          ),
          { status: status, code: data?.error?.code, cause: cause }
        );
      } else if (error.request) {
        // A timeout may mean the payment was created and needs reconciling; a
        // connection error means the request never arrived. Keep them apart.
        const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
        throw Object.assign(new Error(timedOut ? 'Request timed out' : 'No response received'), {
          code: error.code,
          cause: cause,
        });
      } else {
        throw Object.assign(new Error(error.message), { cause: cause });
      }
    }
  }

  /**
   * Initiates a payment using the internal configuration, order, and payment information.
   * This method prepares the request data, sets the notification URL and POS signature,
   * and sends the payment request to the configured API endpoint.
   *
   * @returns A promise that resolves with the details of the initiated payment.
   */
  async startPayment(): Promise<StartResponse> {
    validateField(this.notifyUrl, 'Notify URL');
    validateField(this.posSignature, 'POS signature');
    validateField(this.redirectUrl, 'Redirect URL');

    // A deep snapshot, so a setter called after this cannot rewrite what was sent,
    // and exactly the bytes that go on the wire.
    const requestData: StartRequest = JSON.parse(
      JSON.stringify({
        config: {
          ...this.config,
          notifyUrl: toUrl(this.notifyUrl, 'Notify URL'),
          redirectUrl: toUrl(this.redirectUrl, 'Redirect URL'),
          ...(this.cancelUrl && { cancelUrl: toUrl(this.cancelUrl, 'Cancel URL') }),
        },
        order: { ...this.order, posSignature: this.posSignature },
        payment: this.payment,
      })
    );

    const requiredFields = [
      { field: requestData.config.language, name: 'Language' },
      { field: requestData.order.amount, name: 'Amount' },
      { field: requestData.order.billing, name: 'Billing details' },
      { field: requestData.order.billing?.email, name: 'Email' },
      { field: requestData.order.billing?.firstName, name: 'First name' },
      { field: requestData.order.billing?.lastName, name: 'Last name' },
      { field: requestData.order.currency, name: 'Currency' },
      { field: requestData.order.dateTime, name: 'Date & time' },
      { field: requestData.order.orderID, name: 'Order ID' },
    ];

    requiredFields.forEach(({ field, name }) => validateField(field, name));

    const url = `${this.baseUrl}/payment/card/start`;

    try {
      const response = await this.sendRequest(url, 'POST', requestData);
      return response;
    } catch (error) {
      console.error('Error initiating payment:', (error as Error).message);
      throw error;
    }
  }

  /**
   * Verifies a payment notification against this account and returns what it carries.
   * Needs the body as received: mount `rawTextBodyParser` on the notification route, or
   * keep a copy with `captureRawBody`.
   *
   * @param req The Express request carrying the notification.
   * @param options.maxAgeSeconds Reject a token issued longer ago than this.
   * @returns The verified notification.
   * @throws If anything about the notification cannot be trusted.
   */
  verifyNotification(
    req: Pick<Request, 'headers' | 'body' | 'rawBody'>,
    { maxAgeSeconds }: { maxAgeSeconds?: number } = {}
  ): NotifyRequest {
    if (!req) {
      throw new Error('Request is required');
    }

    const headers = req.headers ?? {};
    // Node.js lowercases header names, serverless platforms and proxies may not.
    const name = Object.keys(headers).find((key) => key.toLowerCase() === 'verification-token');
    const body = typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : undefined;

    // Cast, not checked: verifyNotification throws an error that names what is missing.
    return verifyNotification({
      token: headers[name ?? ''] as string,
      rawBody: (req.rawBody ?? body) as Buffer | string,
      posSignature: this.posSignature as string,
      publicKey: this.publicKey as string,
      maxAgeSeconds: maxAgeSeconds,
    });
  }

  /**
   * Authorizes a payment after the customer completed the 3-D Secure authentication.
   * Call this when the start response returned error code '100' with a customerAction,
   * after the customer was sent through customerAction.url.
   *
   * @param authData The authenticationToken and ntpID from the start response, plus the form data.
   * @returns A promise that resolves with the details of the authorized payment.
   */
  async verifyAuth(authData: VerifyAuthData): Promise<OperationResponse> {
    if (!authData) {
      throw new Error('Authentication data is required');
    }

    const requiredFields = [
      { field: authData.authenticationToken, name: 'Authentication token' },
      { field: authData.ntpID, name: 'NETOPIA ID' },
      { field: authData.formData, name: 'Form data' },
    ];

    requiredFields.forEach(({ field, name }) => validateField(field, name));

    // Spec: every field received on the redirectUrl is mandatory and must not be altered.
    if (typeof authData.formData !== 'object' || Array.isArray(authData.formData)) {
      throw new Error('Invalid Form data');
    }
    if (Object.keys(authData.formData).length === 0) {
      throw new Error('Form data cannot be empty');
    }

    const requestData = {
      authenticationToken: authData.authenticationToken,
      ntpID: authData.ntpID,
      formData: authData.formData,
    };

    const url = `${this.baseUrl}/payment/card/verify-auth`;

    try {
      const response = await this.sendRequest(url, 'POST', requestData);
      return response;
    } catch (error) {
      console.error('Error verifying 3-D Secure authentication:', (error as Error).message);
      throw error;
    }
  }

  /**
   * Returns money from a paid card payment, in full or in part: `/operation/credit`.
   * Approved is `error.code` '00' with `payment.status` 8 (CREDIT) and `payment.amount` the
   * amount this call returned. Observed on sandbox: an unpaid payment answers '99', and an
   * amount above what is left to refund is an HTTP 400 with no reason, which throws.
   *
   * @param refundData The NETOPIA ID of the payment and the amount to return, in the payment
   *   currency.
   * @returns The NETOPIA response.
   */
  async refund(refundData: RefundData): Promise<OperationResponse> {
    if (!refundData) {
      throw new Error('Refund data is required');
    }

    validateField(refundData.ntpID, 'NETOPIA ID');
    validateField(refundData.amount, 'Amount');

    const { ntpID } = refundData;
    // Spec: a string of 5 to 64 characters.
    if (typeof ntpID !== 'string' || ntpID.length < 5 || ntpID.length > 64) {
      throw new Error('Invalid NETOPIA ID');
    }

    // Required and above zero: the spec does not say what an omitted amount refunds.
    const amount = toNumber(refundData.amount, 'Amount');
    if (amount <= 0) {
      throw new Error('Invalid Amount');
    }

    try {
      return await this.sendRequest(`${this.baseUrl}/operation/credit`, 'POST', { ntpID, amount });
    } catch (error) {
      console.error('Error refunding payment:', (error as Error).message);
      throw error;
    }
  }
}
