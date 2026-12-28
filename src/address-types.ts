/**
 * Represents an address.
 */
export type Address = {
  email: string;
  phone?: string | number; // Optional: NETOPIA asks for it on its own payment page when omitted.
  firstName: string;
  lastName: string;
  city: string;
  country: number;
  countryName: string;
  state: string;
  postalCode: string;
  details: string;
};

/**
 * Represents a shipping address. It is forwarded as given, so any field can be missing.
 */
export type ShippingAddress = Partial<Address>;

// Coerced to an ISO 3166-1 numeric code, so a form value is accepted.
export type CountryInput = { country?: number | string };
