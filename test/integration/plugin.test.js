'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const startPlugin = require('../../plugin.js');
const {diffFlows, diffResources} = require('../../lib/diff.js');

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
  const response = {
    type: (value) => {
      assert.equal(value, 'application/javascript');
      return response;
    },
    sendFile: (file, callback) => {
      assert.ok(fs.existsSync(file));
      callback();
    }
  };
  for (const route of ['/redkern/review/diff.js', '/redkern/review/diff.worker.js']) {
    routes.get(route)({}, response, (error) => assert.ifError(error));
  }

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
  const before = [
    {id: 'tab-old', type: 'tab', label: 'Old'},
    {id: 'n1', type: 'function', z: 'tab-old', func: 'return 1;', credentials: {password: 'secret'}},
    {id: 'deleted-tab', type: 'tab', label: 'Removed'}
  ];
  const after = [
    {id: 'tab-old', type: 'tab', label: 'Renamed'},
    {id: 'n1', type: 'function', z: 'tab-old', x: 100, y: 120, func: 'return 2;', credentials: {password: 'other'}},
    {id: 'new-node', type: 'inject', z: 'tab-old', x: 20, y: 30}
  ];
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.RedkernReviewDiff.diffFlows(before, after))),
    JSON.parse(JSON.stringify(diffFlows(before, after))));
  const atlasBefore = {resources: [{kind: 'topic', name: 'legacy'}]};
  const atlasAfter = {resources: [{kind: 'topic', name: 'orders'}]};
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.RedkernReviewDiff.diffResources(atlasBefore, atlasAfter))),
    diffResources(atlasBefore, atlasAfter));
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
