const { spawnSync } = require('child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('fs');
const { tmpdir } = require('os');
const { join, resolve } = require('path');

// Runs check-release.js in a folder with this version and changelog
const check = (version, changelog) => {
  const cwd = mkdtempSync(join(tmpdir(), 'check-release-'));
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version }));
  writeFileSync(join(cwd, 'CHANGELOG.md'), `# Changelog\n\n${changelog}`);
  const script = resolve('check-release.js');
  const { status, stderr } = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  rmSync(cwd, { recursive: true });
  return { status, stderr };
};

const breaking = '### Breaking changes\n\n- Node 24 is required.\n\n';
const fixed = '### Fixed\n\n- A bug.\n\n';

test.each([
  ['a major with breaking changes', '2.0.0', `## 2.0.0 - 2026-01-02\n\n${breaking}`],
  [
    'a patch after a breaking release',
    '2.0.1',
    `## 2.0.1 - 2026-01-03\n\n${fixed}## 2.0.0 - 2026-01-02\n\n${breaking}`,
  ],
])('publishes %s', (_, version, changelog) => {
  expect(check(version, changelog).status).toBe(0);
});

test.each([
  ['a minor with breaking changes', `## 1.1.0 - 2026-01-02\n\n${breaking}`, 'release a major'],
  ['a changelog without the version', `## Unreleased\n\n${fixed}`, 'must start with 1.1.0'],
])('blocks %s', (_, changelog, message) => {
  const { status, stderr } = check('1.1.0', changelog);
  expect(status).toBe(1);
  expect(stderr).toContain(message);
});
