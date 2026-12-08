'use strict';

const EDITOR_FIELDS = new Set([
  'changed', 'dirty', '_def', '_alias', '_config', '_inputs', '_outputs',
  'x', 'y', 'w', 'h'
]);
const CREDENTIAL_FIELDS = new Set(['credentials', 'credential', 'credentialsSecret']);
const LONG_TEXT_FIELDS = new Set(['func', 'initialize', 'finalize', 'template', 'info']);

function isCredentialKey(key) {
  return CREDENTIAL_FIELDS.has(key) || /^(_?credential|credentials?)/i.test(key);
}

function normalizeNode(node) {
  if (!node || typeof node !== 'object') return null;
  const result = {};
  for (const key of Object.keys(node).sort()) {
    if (EDITOR_FIELDS.has(key) || isCredentialKey(key)) continue;
    result[key] = node[key];
  }
  return result;
}

function stableEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!stableEqual(a[i], b[i])) return false;
    return true;
  }
  const ak = Object.keys(a).sort();
  const bk = Object.keys(b).sort();
  if (ak.length !== bk.length) return false;
  for (let i = 0; i < ak.length; i++) {
    const key = ak[i];
    if (key !== bk[i] || !stableEqual(a[key], b[key])) return false;
  }
  return true;
}

function tabName(node) {
  return node?.label || node?.name || node?.id || '';
}

function nodePosition(node) {
  return { x: Number(node?.x ?? 0), y: Number(node?.y ?? 0) };
}

function textKeys(before, after) {
  const keys = new Set();
  for (const key of Object.keys(before || {})) {
    if (typeof before[key] === 'string' && (LONG_TEXT_FIELDS.has(key) || before[key].length > 200)) keys.add(key);
  }
  for (const key of Object.keys(after || {})) {
    if (typeof after[key] === 'string' && (LONG_TEXT_FIELDS.has(key) || after[key].length > 200)) keys.add(key);
  }
  return [...keys].sort();
}

function lineDiff(before, after) {
  const {diffLines} = require('diff');
  return diffLines(String(before ?? ''), String(after ?? '')).map((part) => ({
    type: part.added ? 'added' : part.removed ? 'removed' : 'unchanged',
    value: part.value
  }));
}

function diffFlows(before = [], after = []) {
  const beforeNodes = new Map(before.filter(Boolean).map((node) => [node.id, node]));
  const afterNodes = new Map(after.filter(Boolean).map((node) => [node.id, node]));
  const changes = [];
  const tabChanges = new Map();
  const workspaces = new Map();

  for (const node of afterNodes.values()) {
    if (node.type === 'tab' || node.type === 'subflow') {
      workspaces.set(node.id, {id: node.id, name: tabName(node), kind: node.type, order: workspaces.size});
    }
  }
  for (const node of beforeNodes.values()) {
    if ((node.type === 'tab' || node.type === 'subflow') && !workspaces.has(node.id)) {
      workspaces.set(node.id, {id: node.id, name: tabName(node), kind: node.type, order: workspaces.size});
    }
  }
  const workspaceOrder = new Map([...workspaces.values()].map((workspace, index) => [workspace.id, index]));

  for (const [id, afterNode] of afterNodes) {
    const beforeNode = beforeNodes.get(id);
    if (afterNode.type === 'tab' || afterNode.type === 'subflow') {
      if (!beforeNode) {
        tabChanges.set(id, {
          id,
          kind: afterNode.type,
          name: tabName(afterNode),
          properties: ['added']
        });
      }
      continue;
    }
    if (!beforeNode) {
      const entry = {
        id,
        type: 'added',
        nodeType: afterNode.type,
        tab: afterNode.z || afterNode.id,
        tabName: workspaces.get(afterNode.z || afterNode.id)?.name || afterNode.z || afterNode.id,
        name: afterNode.name || afterNode.label || afterNode.type || afterNode.id,
        position: nodePosition(afterNode),
        properties: [],
        textDiff: {}
      };
      changes.push(entry);
      continue;
    }

    const beforeNormalized = normalizeNode(beforeNode);
    const afterNormalized = normalizeNode(afterNode);
    const propertyChanges = [];
    const propertyDiff = {};
    const textDiff = {};
    const allKeys = new Set([...Object.keys(beforeNormalized), ...Object.keys(afterNormalized)]);
    for (const key of [...allKeys].sort()) {
      if (!stableEqual(beforeNormalized[key], afterNormalized[key])) {
        propertyChanges.push(key);
        propertyDiff[key] = {before: beforeNormalized[key], after: afterNormalized[key]};
        if (textKeys(beforeNormalized, afterNormalized).includes(key)) {
          textDiff[key] = lineDiff(beforeNormalized[key], afterNormalized[key]);
        }
      }
    }

    const types = new Set();
    if (propertyChanges.length) types.add('changed');
    if (beforeNode.x !== afterNode.x || beforeNode.y !== afterNode.y) types.add('moved');
    if (!stableEqual(beforeNode.wires, afterNode.wires) || !stableEqual(beforeNode.links, afterNode.links)) types.add('rewired');

    if (types.size) {
      changes.push({
        id,
        type: [...types],
        nodeType: afterNode.type,
        tab: afterNode.z || afterNode.id,
        tabName: workspaces.get(afterNode.z || afterNode.id)?.name || afterNode.z || afterNode.id,
        name: afterNode.name || afterNode.label || afterNode.type || afterNode.id,
        position: nodePosition(afterNode),
        properties: propertyChanges,
        propertyDiff,
        textDiff
      });
    }
  }

  for (const [id, beforeNode] of beforeNodes) {
    if (!afterNodes.has(id)) {
      if (beforeNode.type === 'tab' || beforeNode.type === 'subflow') {
        tabChanges.set(id, {
          id,
          kind: beforeNode.type,
          name: tabName(beforeNode),
          properties: ['removed']
        });
        continue;
      }
      changes.push({
        id,
        type: 'removed',
        nodeType: beforeNode.type,
        tab: beforeNode.z || beforeNode.id,
        tabName: workspaces.get(beforeNode.z || beforeNode.id)?.name || beforeNode.z || beforeNode.id,
        name: beforeNode.name || beforeNode.label || beforeNode.type || beforeNode.id,
        position: nodePosition(beforeNode),
        properties: [],
        textDiff: {}
      });
    }
  }

  for (const [id, afterNode] of afterNodes) {
    if (afterNode.type !== 'tab' && afterNode.type !== 'subflow') continue;
    const beforeNode = beforeNodes.get(id);
    if (!beforeNode) continue;
    const keys = ['label', 'name', 'disabled', 'info', 'env'];
    const properties = keys.filter((key) => !stableEqual(beforeNode[key], afterNode[key]));
    if (properties.length) tabChanges.set(id, { id, kind: afterNode.type, name: tabName(afterNode), properties });
  }

  changes.sort((a, b) => (workspaceOrder.get(a.tab) ?? Number.MAX_SAFE_INTEGER) -
    (workspaceOrder.get(b.tab) ?? Number.MAX_SAFE_INTEGER) ||
    a.position.y - b.position.y ||
    a.position.x - b.position.x ||
    String(a.id).localeCompare(String(b.id)));

  return {
    changes,
    tabs: [...tabChanges.values()],
    workspaces: [...workspaces.values()],
    summary: summarize(changes)
  };
}

function summarize(changes) {
  const counts = { added: 0, removed: 0, changed: 0, moved: 0, rewired: 0 };
  for (const change of changes) {
    const types = Array.isArray(change.type) ? change.type : [change.type];
    for (const type of types) if (type in counts) counts[type]++;
  }
  return counts;
}

function diffResources(baseline, current) {
  const toMap = (atlas) => {
    if (!atlas || !Array.isArray(atlas.resources)) {
      throw new TypeError('Atlas data must contain a resources array');
    }
    const resources = new Map();
    for (const resource of atlas.resources) {
      if (!resource || typeof resource.kind !== 'string' || typeof resource.name !== 'string') {
        throw new TypeError('Atlas resources must have string kind and name fields');
      }
      const key = `${resource.kind}\u0000${resource.name}`;
      if (resources.has(key)) throw new TypeError(`Duplicate Atlas resource: ${resource.kind} ${resource.name}`);
      resources.set(key, resource);
    }
    return resources;
  };
  const baselineResources = toMap(baseline);
  const currentResources = toMap(current);
  const changes = [];
  currentResources.forEach((resource, key) => {
    const previous = baselineResources.get(key);
    if (!previous) changes.push({type: 'added', kind: resource.kind, name: resource.name});
    else if (!stableEqual(previous, resource)) changes.push({type: 'changed', kind: resource.kind, name: resource.name});
  });
  baselineResources.forEach((resource, key) => {
    if (!currentResources.has(key)) changes.push({type: 'removed', kind: resource.kind, name: resource.name});
  });
  return changes;
}

function copySummary(result) {
  const lines = ['## Review summary', '',
    `- Added: ${result.summary.added}`,
    `- Removed: ${result.summary.removed}`,
    `- Changed: ${result.summary.changed}`,
    `- Moved: ${result.summary.moved}`,
    `- Rewired: ${result.summary.rewired}`];
  if (result.tabs.length) {
    lines.push('', '### Tabs / subflows');
    for (const tab of result.tabs) lines.push(`- ${tab.name} (${tab.kind}: ${tab.properties.join(', ')})`);
  }
  if (result.workspaces?.length) {
    lines.push('', '### Change counts by tab');
    for (const workspace of result.workspaces) {
      const count = result.changes.filter((change) => change.tab === workspace.id).length;
      if (count) lines.push(`- ${workspace.name}: ${count}`);
    }
  }
  if (result.changes.length) {
    lines.push('', '### Nodes');
    for (const change of result.changes) {
      const types = Array.isArray(change.type) ? change.type.join(', ') : change.type;
      lines.push(`- ${change.name} [${types}] (${change.nodeType || 'unknown'}, ${change.id})`);
    }
  }
  if (result.resources?.length) {
    lines.push('', '### Atlas resources');
    for (const resource of result.resources) {
      lines.push(`- ${resource.type}: ${resource.kind} ${resource.name}`);
    }
  }
  return lines.join('\n');
}

module.exports = { diffFlows, diffResources, normalizeNode, summarize, copySummary, lineDiff };
