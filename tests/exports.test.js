const { execFileSync } = require('child_process');
const path = require('path');
const { pathToFileURL } = require('url');
const netopiaCard = require('..');

const EXPORTS = [
  'CHARGEBACK_STATUSES',
  'captureRawBody',
  'collectBrowserInfo',
  'ErrorCode',
  'FINAL_FAILURE_STATUSES',
  'isPaymentError',
  'Netopia',
  'PaymentStatus',
  'rawTextBodyParser',
  'resolvePaymentAction',
  'SETTLED_PAYMENT_STATUSES',
  'verifyNotification',
];

describe('package exports', () => {
  test('exports exactly the documented surface', () => {
    expect(Object.keys(netopiaCard).sort()).toEqual([...EXPORTS].sort());
  });

  // The point of this entry: a frontend must not bundle axios and the payment class.
  test('netopia-card/browser loads one function and no other file', () => {
    // One string: in a color terminal, console.log would color a number passed on its own.
    const script = `const entry = require('netopia-card/browser');
      console.log(Object.keys(entry).join() + ' ' + Object.keys(require.cache).length);`;
    const cwd = path.join(__dirname, '..');

    const output = execFileSync(process.execPath, ['-e', script], { cwd, encoding: 'utf8' });

    expect(output.trim()).toBe('collectBrowserInfo 1');
  });

  // Vite: the bundle of a frontend that imports collectBrowserInfo has no `process`.
  test('loads without a process global', () => {
    const script = `require('axios'); delete globalThis.process;
      require(${JSON.stringify(path.join(__dirname, '..'))});`;
    const cwd = path.join(__dirname, '..');

    expect(() =>
      execFileSync(process.execPath, ['-e', script], { cwd, stdio: 'pipe' })
    ).not.toThrow();
  });

  // An export cjs-module-lexer cannot see in the compiled file fails at load with a
  // SyntaxError for an ESM consumer importing it by name.
  test('every export is reachable as a named ESM import', () => {
    const entry = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.js')).href;
    const script = `import { ${EXPORTS.join(', ')} } from '${entry}';
      const missing = Object.entries({ ${EXPORTS.join(', ')} })
        .filter(([, value]) => value === undefined)
        .map(([name]) => name);
      if (missing.length) {
        throw new Error('undefined named imports: ' + missing.join(', '));
      }`;

    expect(() =>
      execFileSync(process.execPath, ['--input-type=module', '-e', script], { stdio: 'pipe' })
    ).not.toThrow();
  });
});
