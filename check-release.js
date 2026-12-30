// Runs before npm publish: stops a breaking change from going out as a minor or a patch
const { readFileSync } = require('node:fs');

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const [, latest] = readFileSync('CHANGELOG.md', 'utf8').split(/^## /m);

if (!latest.startsWith(`${version} - `)) {
  throw new Error(`CHANGELOG.md must start with ${version} and its date`);
}
if (latest.includes('### Breaking changes') && !version.endsWith('.0.0')) {
  throw new Error(`${version} has breaking changes: release a major version`);
}
