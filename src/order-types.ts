import type { Address, CountryInput, ShippingAddress } from './address-types';
import type { Attributes } from './payment-types';

/**
 * Represents a product included in the order.
 */
export type Product = {
  name: string; // Name of the product.
  code: string; // Code of the product.
  category: string; // Category of the product.
  price: number; // Price of the product.
  vat: number; // VAT for the product.
};

/**
 * Represents the data for products included in an order.
 */
export type ProductData = Product;

/**
 * Represents installment options for the payment.
 */
export type Installments = {
  selected: number; // Selected number of installments.
  available: number[]; // Array of available installment options.
};

/**
 * Represents the order data needed to create a new order.
 */
export type OrderData = {
  amount: number | string;
  // The three picked fields are required: setOrderData validates them.
  billing: Pick<Address, 'email' | 'firstName' | 'lastName'> &
    Omit<Partial<Address>, 'country'> &
    CountryInput;
  currency?: string;
  dateTime?: string;
  description?: string;
  orderID: string;
  shipping?: Omit<ShippingAddress, 'country'> & CountryInput;
  data?: Attributes;
  clientID?: string | number;
};

/**
 * Order details for the payment.
 */
export type Order = {
  ntpID?: string; // Optional Netopia ID for the order.
  posSignature: string; // POS signature for the order.
  dateTime: string; // Date and time of the order.
  description: string; // Description of the order.
  orderID: string; // Order ID.
  amount: number; // Amount for the order.
  currency: string; // Currency for the order.
  billing: Address; // Billing address for the order.
  shipping?: ShippingAddress; // Optional shipping address for the order.
  products?: Product[]; // Optional list of products included in the order.
  installments?: Installments; // Optional installment options for the order.
  data?: Attributes; // Optional additional attributes/data for the order.
  clientID?: string | number; // Optional merchant-side client identifier.
};
