'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');
const lock = require('../package-lock.json');
const errors = [];
const prerelease = /^\d+\.\d+\.\d+-(alpha|beta|rc)\.\d+$/.test(pkg.version);

if (!/^\d+\.\d+\.\d+$/.test(pkg.version) &&
    !(prerelease && process.env.ALLOW_PRERELEASE === '1')) {
  errors.push(`release version must be stable semver (set ALLOW_PRERELEASE=1 for a pre-release), got ${pkg.version}`);
}
if (lock.version !== pkg.version || lock.packages?.['']?.version !== pkg.version) {
  errors.push('package-lock.json version differs from package.json');
}
if (!fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes(`## ${pkg.version}`)) {
  errors.push(`CHANGELOG.md has no entry for ${pkg.version}`);
}
if (pkg.publishConfig?.access !== 'public' || pkg.publishConfig?.provenance !== true) {
  errors.push('publishConfig must enable public access and provenance');
}
if (pkg.repository?.url !== 'git+https://github.com/redkern/node-red-review.git') {
  errors.push('repository.url does not match redkern/node-red-review');
}
if (pkg.engines?.node !== '^22 || ^24 || >=26') errors.push('Node.js engine must be ^22 || ^24 || >=26');
if (pkg.peerDependencies || pkg.optionalDependencies) errors.push('peer or optional dependencies are not allowed');
if (pkg['node-red']?.nodes) errors.push('plugin must not register node types');
if (pkg['node-red']?.version !== '>=4.1.0 <6.0.0') errors.push('Node-RED version metadata is invalid');

for (const script of ['build-browser.js', 'check-req-ids.js', 'check-editor.js', 'check-pack.js']) {
  try {
    execFileSync(process.execPath, [path.join(__dirname, script)], {stdio: 'pipe'});
  } catch (error) {
    errors.push(`${script}: ${String(error.stderr || error.message).trim()}`);
  }
}

if (errors.length) {
  process.stderr.write(errors.map((error) => `- ${error}`).join('\n') + '\n');
  process.exitCode = 1;
} else {
  process.stdout.write(`release ${pkg.version} ok\n`);
}
