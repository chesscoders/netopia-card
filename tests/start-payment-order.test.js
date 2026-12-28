const { Netopia } = require('..');

const ORDER = {
  amount: 1,
  billing: { email: 'user@example.com', firstName: 'First', lastName: 'Last' },
  orderID: 'order-1',
};
const PRODUCT = { name: 'Name', code: 'SKU', category: 'Category', price: 10, vat: 19 };

function stub() {
  const netopia = new Netopia({
    apiKey: 'test-api-key',
    notifyUrl: 'https://example.com/notify',
    posSignature: 'XXXX',
    redirectUrl: 'https://example.com/return',
  });
  jest.spyOn(netopia, 'sendRequest').mockResolvedValue({});
  return netopia;
}

describe('startPayment', () => {
  test('sends nothing before an order is set, or after a reset', async () => {
    const netopia = stub();

    await expect(netopia.startPayment()).rejects.toThrow('Amount is required');
    netopia.setOrderData(ORDER);
    netopia.reset();
    await expect(netopia.startPayment()).rejects.toThrow('Amount is required');
    expect(netopia.sendRequest).not.toHaveBeenCalled();
  });

  test('sends a Date as ISO 8601 and refuses an invalid one', async () => {
    const netopia = stub();

    netopia.setOrderData({ ...ORDER, dateTime: new Date(0) });
    await netopia.startPayment();
    expect(netopia.sendRequest.mock.calls[0][2].order.dateTime).toBe('1970-01-01T00:00:00.000Z');

    netopia.setOrderData({ ...ORDER, dateTime: new Date('garbage') });
    await expect(netopia.startPayment()).rejects.toThrow('Date & time is required');
  });

  // Documented in the README: setProductsData goes after setOrderData.
  test('drops products that were set before the order', async () => {
    const netopia = stub();

    netopia.setProductsData([PRODUCT]);
    netopia.setOrderData(ORDER);
    await netopia.startPayment();

    expect(netopia.sendRequest.mock.calls[0][2].order).not.toHaveProperty('products');
  });

  test('sends numeric ids and phones as the strings the spec declares', async () => {
    const netopia = stub();
    const billing = { ...ORDER.billing, phone: 712345678 };

    netopia.setOrderData({ ...ORDER, billing, orderID: 42, clientID: 7 });
    await netopia.startPayment();

    const { order } = netopia.sendRequest.mock.calls[0][2];
    expect(order).toMatchObject({ orderID: '42', clientID: '7', billing: { phone: '712345678' } });
  });

  test('sends two orders from two instances without mixing them', async () => {
    const [first, second] = [stub(), stub()];

    first.setOrderData({ ...ORDER, orderID: 'first' });
    second.setOrderData({ ...ORDER, orderID: 'second' });
    await Promise.all([first.startPayment(), second.startPayment()]);

    expect(first.sendRequest.mock.calls[0][2].order.orderID).toBe('first');
    expect(second.sendRequest.mock.calls[0][2].order.orderID).toBe('second');
  });
});
