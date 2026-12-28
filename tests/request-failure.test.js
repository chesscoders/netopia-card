const http = require('http');
const { inspect } = require('util');
const { Netopia } = require('..');

const SECRETS = ['4111111111111111', 'secretCode', 'test-api-key'];

// A real server and the real axios: a mocked error would not hold the request to begin with.
async function failWith(handler, timeout) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const netopia = new Netopia({ apiKey: 'test-api-key', timeout });
  const url = `http://127.0.0.1:${server.address().port}`;
  const card = { account: '4111111111111111', secretCode: '987' };

  const error = await netopia.sendRequest(url, 'POST', card).catch((failure) => failure);
  await new Promise((resolve) => server.close(resolve));
  return error;
}

const refuse = (_req, res) => res.writeHead(400).end('{"error":{"code":"56","message":"Closed"}}');
const hangUp = (req) => req.socket.destroy();
const stall = () => {};

describe('a failed request', () => {
  test.each([
    ['refused by the gateway', refuse, 'Closed', '56'],
    ['cut off', hangUp, 'No response received', 'ECONNRESET'],
    ['timed out', stall, 'Request timed out', 'ECONNABORTED'],
  ])('%s says why, without the card or the API key', async (_name, handler, message, code) => {
    const error = await failWith(handler, 200);

    expect(error).toMatchObject({ message, code });
    expect(error.cause).toBeInstanceOf(Error);
    const logged = inspect(error, { depth: Infinity, showHidden: true }) + JSON.stringify(error);
    SECRETS.forEach((secret) => expect(logged).not.toContain(secret));
  });

  test('keeps the answer of the gateway on the cause', async () => {
    const { cause, status } = await failWith(refuse);

    expect(status).toBe(400);
    expect(cause.response).toMatchObject({ status: 400, data: { error: { code: '56' } } });
  });
});
