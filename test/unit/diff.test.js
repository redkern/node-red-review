'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { diffFlows, diffResources, normalizeNode, copySummary } = require('../../lib/diff.js');

test('RVW-DIFF-1: changed function produces exactly one changed node and text diff', () => {
  const before = [{id: 'tab1', type: 'tab', label: 'Main'}, {id: 'n1', type: 'function', z: 'tab1', name: 'One', func: 'return "a";'}];
  const after = [{id: 'tab1', type: 'tab', label: 'Main'}, {id: 'n1', type: 'function', z: 'tab1', name: 'One', func: 'return "b";'}];
  const result = diffFlows(before, after);
  assert.equal(result.changes.length, 1);
  assert.deepEqual(result.changes[0].type, ['changed']);
  assert.ok(result.changes[0].textDiff.func);
});

test('RVW-DIFF-1/2: moved nodes are moved-only and editor fields are ignored', () => {
  const before = [{id: 'n1', type: 'inject', z: 'tab1', x: 100, y: 100, dirty: true, _def: {x: 1}}];
  const after = [{id: 'n1', type: 'inject', z: 'tab1', x: 130, y: 140, dirty: false, _def: {x: 2}}];
  const result = diffFlows(before, after);
  assert.equal(result.changes.length, 1);
  assert.deepEqual(result.changes[0].type, ['moved']);
  assert.equal(result.summary.moved, 1);
});

test('RVW-DIFF-1: rewiring and property changes coexist', () => {
  const before = [{id: 'n1', type: 'function', z: 'tab1', name: 'A', wires: [['n2']]}];
  const after = [{id: 'n1', type: 'function', z: 'tab1', name: 'B', wires: [['n3']]}];
  const result = diffFlows(before, after);
  assert.deepEqual(result.changes[0].type, ['changed', 'rewired']);
});

test('RVW-DIFF-2: key order is ignored and credentials are never retained', () => {
  const before = {id: 'n1', type: 'inject', a: 1, b: 2, credentials: {password: 'secret'}, user: 'x'};
  const after = {id: 'n1', type: 'inject', b: 2, a: 1, credentials: {password: 'other'}, user: 'x'};
  assert.deepEqual(normalizeNode(before), normalizeNode(after));
  assert.doesNotMatch(JSON.stringify(normalizeNode(before)), /secret|password|credentials/);
});

test('RVW-DIFF-3: tab properties and subflow templates are compared separately', () => {
  const before = [{id: 'tab1', type: 'tab', label: 'Old', env: []},
    {id: 'sf1', type: 'subflow', name: 'Old subflow', env: [{name: 'A'}]}];
  const after = [{id: 'tab1', type: 'tab', label: 'New', env: []},
    {id: 'sf1', type: 'subflow', name: 'New subflow', env: [{name: 'A'}]}];
  const result = diffFlows(before, after);
  assert.equal(result.tabs.length, 2);
  assert.equal(result.changes.length, 0);
});

test('RVW-EXP-1: summary has counts and names without property values', () => {
  const result = diffFlows([{id: 'n1', type: 'function', name: 'Old', func: 'a'}],
    [{id: 'n1', type: 'function', name: 'New', func: 'b'}]);
  const summary = copySummary(result);
  assert.match(summary, /Changed: 1/);
  assert.match(summary, /New/);
  assert.doesNotMatch(summary, /\ba\nb\b|return/);
});

test('RVW-DIFF-5: 20,000 nodes compare within the reference threshold', {timeout: 1000}, () => {
  const before = Array.from({length: 20000}, (_, i) => ({
    id: `n${i}`, type: 'inject', z: 'tab1', name: `Node ${i}`, x: i, y: i
  }));
  const after = before.map((node) => ({...node}));
  const started = process.hrtime.bigint();
  const result = diffFlows(before, after);
  const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
  assert.equal(result.changes.length, 0);
  assert.ok(elapsedMs < 1000, `20k diff took ${elapsedMs.toFixed(1)}ms`);
});

test('RVW-UI-3: changed properties include safe before and after values', () => {
  const result = diffFlows(
    [{id: 'n1', type: 'change', z: 'tab1', name: 'Old', credentials: {token: 'hidden'}}],
    [{id: 'n1', type: 'change', z: 'tab1', name: 'New', credentials: {token: 'also-hidden'}}]
  );
  assert.deepEqual(result.changes[0].propertyDiff.name, {before: 'Old', after: 'New'});
  assert.doesNotMatch(JSON.stringify(result), /hidden|token/);
});

test('RVW-DIFF-3: removed tab is reported in tab summary', () => {
  const result = diffFlows([{id: 'tab1', type: 'tab', label: 'Deleted'}], []);
  assert.equal(result.tabs.length, 1);
  assert.deepEqual(result.tabs[0].properties, ['removed']);
});

test('RVW-DIFF-3: new tabs are reported and node changes follow tab and canvas order', () => {
  const before = [
    {id: 'second', type: 'tab', label: 'Second'},
    {id: 'first', type: 'tab', label: 'First'}
  ];
  const after = [
    {id: 'second', type: 'tab', label: 'Second'},
    {id: 'first', type: 'tab', label: 'First'},
    {id: 'z-node', type: 'inject', z: 'second', x: 20, y: 40},
    {id: 'b-node', type: 'inject', z: 'first', x: 20, y: 20},
    {id: 'a-node', type: 'inject', z: 'first', x: 10, y: 20},
    {id: 'new-tab', type: 'tab', label: 'New tab'}
  ];
  const result = diffFlows(before, after);
  assert.deepEqual(result.tabs.find((tab) => tab.id === 'new-tab').properties, ['added']);
  assert.deepEqual(result.changes.map((change) => change.id), ['z-node', 'a-node', 'b-node']);
  assert.deepEqual(result.workspaces.map((workspace) => workspace.id), ['second', 'first', 'new-tab']);
});

test('RVW-UI-2: deleted nodes retain their former tab and position without credentials', () => {
  const result = diffFlows(
    [{id: 'tab1', type: 'tab', label: 'Main'},
      {id: 'n1', type: 'inject', z: 'tab1', x: 80, y: 120, credentials: {password: 'secret'}}],
    [{id: 'tab1', type: 'tab', label: 'Main'}]
  );
  assert.equal(result.changes[0].type, 'removed');
  assert.equal(result.changes[0].tabName, 'Main');
  assert.deepEqual(result.changes[0].position, {x: 80, y: 120});
  assert.doesNotMatch(JSON.stringify(result), /secret|password/);
});

test('RVW-UI-5: Atlas resource changes are safe summaries relative to baseline', () => {
  const changes = diffResources(
    {resources: [
      {kind: 'topic', name: 'orders', description: 'old'},
      {kind: 'topic', name: 'legacy', password: 'never expose'}
    ]},
    {resources: [
      {kind: 'topic', name: 'orders', description: 'new'},
      {kind: 'topic', name: 'customers'}
    ]}
  );
  assert.deepEqual(changes, [
    {type: 'changed', kind: 'topic', name: 'orders'},
    {type: 'added', kind: 'topic', name: 'customers'},
    {type: 'removed', kind: 'topic', name: 'legacy'}
  ]);
  assert.doesNotMatch(JSON.stringify(changes), /description|password|never expose/);
  assert.throws(() => diffResources({}, {resources: []}), /resources array/);
});
