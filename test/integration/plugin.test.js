'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const startPlugin = require('../../plugin.js');

test('RVW-BASE-1/2/3: plugin registers, baseline route is readable, and credentials stay outside route/state', () => {
  const registered = [];
  const routes = new Map();
  const logs = [];
  const RED = {
    plugins: {registerPlugin: (id, options) => registered.push([id, options])},
    httpAdmin: {get: (route, handler) => routes.set(route, handler)},
    log: {info: (message) => logs.push(message), error: () => {}}
  };
  const result = startPlugin(RED);
  assert.equal(result.version, require('../../package.json').version);
  assert.deepEqual(registered[0][0], 'redkern-node-red-review');
  assert.equal(routes.has('/redkern/review/diff.js'), true);
  assert.equal(routes.has('/redkern/review/diff.worker.js'), true);
  assert.match(logs[0], /^\[redkern:review\]/);

  const bundle = fs.readFileSync(require.resolve('../../lib/diff.browser.js'), 'utf8');
  const context = vm.createContext({window: {}, globalThis: {}, console});
  context.globalThis = context.window;
  vm.runInContext(bundle, context);
  const output = context.window.RedkernReviewDiff.diffFlows(
    [{id: 'n1', type: 'function', z: 'tab1', func: 'return 1', credentials: {password: 'one'}}],
    [{id: 'n1', type: 'function', z: 'tab1', func: 'return 2', credentials: {password: 'two'}}]
  );
  assert.equal(output.changes.length, 1);
  assert.doesNotMatch(JSON.stringify(output), /password|one|two/);
});

test('RVW-DIFF-4/5: browser bundle line-diffs code and compares 20,000 nodes', {timeout: 2000}, () => {
  const bundle = fs.readFileSync(require.resolve('../../lib/diff.browser.js'), 'utf8');
  const context = vm.createContext({window: {}, globalThis: {}, console});
  context.globalThis = context.window;
  vm.runInContext(bundle, context);
  const diff = context.window.RedkernReviewDiff;
  const textDiff = diff.lineDiff('line one\nline two', 'line one\nline changed');
  assert.ok(textDiff.some((part) => part.type === 'removed'));
  assert.ok(textDiff.some((part) => part.type === 'added'));

  const before = Array.from({length: 20000}, (_, i) => ({
    id: `n${i}`, type: 'inject', z: 'tab1', name: `Node ${i}`, x: i, y: i
  }));
  const started = process.hrtime.bigint();
  const output = diff.diffFlows(before, before.map((node) => ({...node})));
  const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
  assert.equal(output.changes.length, 0);
  assert.ok(elapsedMs < 1000, `browser 20k diff took ${elapsedMs.toFixed(1)}ms`);
});
