const { spawnSync } = require('child_process');
const path = require('path');

const OPTIONS = ['--noEmit', '--strict', '--module', 'nodenext', '--target', 'es2022'];

test('a TypeScript consumer compiles against the published types', () => {
  const tsc = require.resolve('typescript/bin/tsc');
  const consumer = path.join(__dirname, 'consumer.ts');
  const args = [tsc, ...OPTIONS, '--types', 'node', '--skipLibCheck', '--ignoreConfig', consumer];

  const { status, stdout } = spawnSync(process.execPath, args, { encoding: 'utf8' });

  expect({ status, stdout }).toEqual({ status: 0, stdout: '' });
}, 30000);
