'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const pkg = require('../package.json');
const root = path.resolve(__dirname, '..');
const pack = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {cwd: root, encoding: 'utf8'}));
const files = pack[0].files.map((file) => file.path);
const problems = [];
if (pkg.name !== '@redkern/node-red-review') problems.push('wrong package name');
if (pkg['node-red']?.nodes) problems.push('review must not register node types');
if (pkg['node-red']?.version !== '>=4.1.0 <6.0.0') problems.push('wrong Node-RED version range');
if (pkg.engines?.node !== '^22 || ^24 || >=26') problems.push('wrong Node.js range');
if (!pkg.repository?.url?.includes('redkern/node-red-review')) problems.push('missing repository metadata');
if (!pkg.publishConfig?.provenance) problems.push('missing npm provenance config');
if (pkg.publishConfig?.access !== 'public') problems.push('publishConfig.access must be public');
if (pkg.peerDependencies || pkg.optionalDependencies) problems.push('no peer or optional dependencies');
if (pkg.scripts && (pkg.scripts.install || pkg.scripts.postinstall || pkg.scripts.preinstall)) problems.push('no install hooks');
for (const forbidden of ['test/', 'scripts/', 'docs/', '.github/', '.env']) {
  if (files.some((file) => file.startsWith(forbidden))) problems.push(`forbidden archive path: ${forbidden}`);
}
for (const required of ['plugin.js', 'plugin.html', 'package.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'SECURITY.md', 'lib/diff.js', 'lib/diff.browser.js']) {
  if (!files.includes(required)) problems.push(`missing ${required}`);
}
if (!fs.existsSync(path.join(root, 'CHANGELOG.md'))) problems.push('missing CHANGELOG.md');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`pack check: ${files.length} files`);
