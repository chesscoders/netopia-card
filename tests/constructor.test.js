const { Netopia } = require('..');

const LIVE = 'https://secure.mobilpay.ro/pay';
const SANDBOX = 'https://secure.sandbox.netopia-payments.com';
const ENV = {
  NETOPIA_API_KEY: 'env-key',
  NETOPIA_CANCEL_URL: 'https://example.com/cancel',
  NETOPIA_CONFIRM_URL: 'https://example.com/notify',
  NETOPIA_PUBLIC_KEY: 'env-public-key',
  NETOPIA_RETURN_URL: 'https://example.com/return',
  NETOPIA_SIGNATURE: 'env-signature',
};

describe('new Netopia', () => {
  const original = process.env;

  beforeEach(() => {
    process.env = { ...original, ...ENV };
  });
  afterEach(() => {
    process.env = original;
  });

  test('reads the environment when it is created, not when the package loads', () => {
    expect(new Netopia()).toMatchObject({
      apiKey: 'env-key',
      cancelUrl: 'https://example.com/cancel',
      notifyUrl: 'https://example.com/notify',
      posSignature: 'env-signature',
      publicKey: 'env-public-key',
      redirectUrl: 'https://example.com/return',
    });
  });

  test('prefers an option over the environment', () => {
    expect(new Netopia({ apiKey: 'option-key' }).apiKey).toBe('option-key');
  });

  // Number(process.env.MISSING) is NaN, and axios would then wait for the gateway forever.
  test.each([[NaN], [null], ['soon'], ['']])('rejects timeout %p', (timeout) => {
    expect(() => new Netopia({ timeout })).toThrow('Invalid Timeout');
  });

  test('takes a timeout from the environment, and 0 as none', () => {
    expect(new Netopia({ timeout: '5000' }).timeout).toBe(5000);
    expect(new Netopia({ timeout: 0 }).timeout).toBe(0);
  });

  // Only the exact word charges real cards.
  test.each([
    ['production', LIVE],
    ['prod', SANDBOX],
    ['PRODUCTION', SANDBOX],
    ['', SANDBOX],
  ])('NODE_ENV %j goes to %s', (nodeEnv, url) => {
    process.env.NODE_ENV = nodeEnv;

    expect(new Netopia().baseUrl).toBe(url);
  });

  test('prefers sandbox over NODE_ENV', () => {
    process.env.NODE_ENV = 'production';

    expect(new Netopia({ sandbox: true }).baseUrl).toBe(SANDBOX);
    expect(new Netopia({ sandbox: false }).baseUrl).toBe(LIVE);
  });
});
