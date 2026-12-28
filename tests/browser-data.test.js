const { Netopia } = require('..');

const BROWSER = {
  BROWSER_COLOR_DEPTH: 24,
  BROWSER_LANGUAGE: 'ro',
  BROWSER_SCREEN_HEIGHT: 1080,
  BROWSER_SCREEN_WIDTH: 1920,
  BROWSER_TZ: 'Europe/Bucharest',
  BROWSER_USER_AGENT: 'UA',
  MOBILE: false,
};

function dataFrom(body, ip = '127.0.0.1') {
  const netopia = new Netopia();
  netopia.setBrowserData(body, ip);
  return netopia.payment.data;
}

describe('setBrowserData', () => {
  test('sends every value as a string, false and 0 included', () => {
    expect(dataFrom({ ...BROWSER, BROWSER_TZ_OFFSET: 0, BROWSER_JAVA_ENABLED: false })).toEqual({
      BROWSER_COLOR_DEPTH: '24',
      BROWSER_JAVA_ENABLED: 'false',
      BROWSER_LANGUAGE: 'ro',
      BROWSER_SCREEN_HEIGHT: '1080',
      BROWSER_SCREEN_WIDTH: '1920',
      BROWSER_TZ: 'Europe/Bucharest',
      BROWSER_TZ_OFFSET: '0',
      BROWSER_USER_AGENT: 'UA',
      IP_ADDRESS: '127.0.0.1',
      MOBILE: 'false',
    });
  });

  test('takes the IP from its argument and drops unknown fields', () => {
    const data = dataFrom({ ...BROWSER, IP_ADDRESS: '6.6.6.6', card: '4111', OS: null }, '::1');

    expect(data.IP_ADDRESS).toBe('::1');
    expect(data).not.toHaveProperty('card');
    expect(data).not.toHaveProperty('OS');
  });

  test.each(Object.keys(BROWSER))('requires %s', (field) => {
    expect(() => dataFrom({ ...BROWSER, [field]: undefined })).toThrow('is required');
  });

  test('requires the body and the IP', () => {
    expect(() => dataFrom(undefined)).toThrow('Request body is required');
    expect(() => dataFrom(BROWSER, '')).toThrow('Request IP is required');
  });
});
