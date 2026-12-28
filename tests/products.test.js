const { Netopia } = require('..');

const PRODUCT = { name: 'Name', code: 'SKU', category: 'Category', price: 10, vat: 19 };

function productFrom(product) {
  const netopia = new Netopia();
  netopia.setProductsData([product]);
  return netopia.order.products[0];
}

describe('setProductsData', () => {
  beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  test.each([[undefined], [null], [[]], [{}], ['Name']])('rejects %j instead of a list', (data) => {
    expect(() => new Netopia().setProductsData(data)).toThrow('Invalid or empty products data');
  });

  test('sends prices from a form as numbers, and only the documented fields', () => {
    expect(productFrom({ ...PRODUCT, price: '10.50', vat: '19', stock: 3 })).toEqual({
      ...PRODUCT,
      price: 10.5,
    });
  });

  // JSON has no NaN or Infinity: they would reach NETOPIA as null.
  test.each([NaN, Infinity, 'abc', '', true, {}])('rejects price and vat %p', (value) => {
    expect(() => productFrom({ ...PRODUCT, price: value })).toThrow('Invalid Product price');
    expect(() => productFrom({ ...PRODUCT, vat: value })).toThrow('Invalid Product VAT');
  });

  test('keeps a free product and a discount line', () => {
    expect(productFrom({ ...PRODUCT, price: 0, vat: 0 })).toMatchObject({ price: 0, vat: 0 });
    expect(productFrom({ ...PRODUCT, price: -5 }).price).toBe(-5);
  });

  test('reads a class instance, whose fields are getters', () => {
    class Row {
      get name() {
        return 'Name';
      }
    }
    const row = Object.assign(new Row(), { code: 'SKU', category: 'Category', price: 10, vat: 19 });

    expect(productFrom(row)).toEqual(PRODUCT);
  });

  test('fills in missing details and warns', () => {
    expect(productFrom({ price: '7' })).toEqual({
      category: 'No Category',
      code: 'No Code',
      name: 'Unnamed Product',
      price: 7,
      vat: 0,
    });
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(() => productFrom({ price: 'abc' })).toThrow('Invalid Product price');
  });
});
