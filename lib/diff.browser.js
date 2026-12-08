(function (root) {
  'use strict';

  const credential = /^(?:_?credential|credentials?|credentialSecret)/i;
  const editorFields = new Set(['changed','dirty','_def','_alias','_config','_inputs','_outputs','x','y','w','h']);

  function normalize(node) {
    const result = {};
    if (!node) return result;
    Object.keys(node).sort().forEach((key) => {
      if (!editorFields.has(key) && !credential.test(key) && key !== 'credentials') result[key] = node[key];
    });
    return result;
  }

  function equal(a, b) {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      return a.every((value, index) => equal(value, b[index]));
    }
    const ak = Object.keys(a).sort();
    const bk = Object.keys(b).sort();
    return ak.length === bk.length && ak.every((key, index) => key === bk[index] && equal(a[key], b[key]));
  }

  function lineDiff(before, after) {
    if (before === after) return [{type: 'unchanged', value: before || ''}];
    const a = String(before || '').split('\n');
    const b = String(after || '').split('\n');
    const max = a.length + b.length;
    const trace = [];
    let x = 0;
    let y = 0;
    const v = new Map([[1, 0]]);
    let found = false;
    outer: for (let d = 0; d <= max; d++) {
      const snapshot = new Map(v);
      trace.push(snapshot);
      for (let k = -d; k <= d; k += 2) {
        if (k === -d || (k !== d && (v.get(k - 1) || 0) < (v.get(k + 1) || 0))) {
          x = v.get(k + 1) || 0;
        } else {
          x = (v.get(k - 1) || 0) + 1;
        }
        y = x - k;
        while (x < a.length && y < b.length && a[x] === b[y]) { x++; y++; }
        v.set(k, x);
        if (x >= a.length && y >= b.length) { found = true; break outer; }
      }
    }
    if (!found) return [{type: 'removed', value: String(before || '')},
      {type: 'added', value: String(after || '')}];
    x = a.length;
    y = b.length;
    const edit = [];
    for (let d = trace.length - 1; d >= 0; d--) {
      const k = x - y;
      const prev = trace[d];
      let prevK;
      if (k === -d || (k !== d && (prev.get(k - 1) || 0) < (prev.get(k + 1) || 0))) {
        prevK = k + 1;
      } else {
        prevK = k - 1;
      }
      const prevX = prev.get(prevK) || 0;
      const prevY = prevX - prevK;
      while (x > prevX && y > prevY) {
        edit.push({type: 'unchanged', value: a[x - 1] + '\n'});
        x--; y--;
      }
      if (d === 0) break;
      if (x === prevX) {
        edit.push({type: 'added', value: b[y - 1] + '\n'});
        y--;
      } else {
        edit.push({type: 'removed', value: a[x - 1] + '\n'});
        x--;
      }
    }
    edit.reverse();
    return edit;
  }

  function diffFlows(before, after) {
    const bm = new Map((before || []).filter(Boolean).map((node) => [node.id, node]));
    const am = new Map((after || []).filter(Boolean).map((node) => [node.id, node]));
    const changes = [];
    for (const [id, node] of am) {
      if (node.type === 'tab' || node.type === 'subflow') continue;
      const oldNode = bm.get(id);
      if (!oldNode) {
        changes.push({id, type: 'added', nodeType: node.type, tab: node.z || node.id,
          name: node.name || node.label || node.id, position: {x: node.x || 0, y: node.y || 0},
          properties: [], textDiff: {}});
        continue;
      }
      const types = [];
      const properties = [];
      const propertyDiff = {};
      const textDiff = {};
      const bn = normalize(oldNode);
      const an = normalize(node);
      const keys = [...new Set([...Object.keys(bn), ...Object.keys(an)])].sort();
      keys.forEach((key) => {
        if (!equal(bn[key], an[key])) {
          properties.push(key);
          propertyDiff[key] = {before: bn[key], after: an[key]};
          if ((typeof bn[key] === 'string' || typeof an[key] === 'string') &&
              (/^(?:func|initialize|finalize|template|info)$/.test(key) ||
               (typeof bn[key] === 'string' && bn[key].length > 200) ||
               (typeof an[key] === 'string' && an[key].length > 200))) {
            textDiff[key] = lineDiff(bn[key], an[key]);
          }
        }
      });
      if (properties.length) types.push('changed');
      if (oldNode.x !== node.x || oldNode.y !== node.y) types.push('moved');
      if (!equal(oldNode.wires, node.wires) || !equal(oldNode.links, node.links)) types.push('rewired');
      if (types.length) changes.push({id, type: types, nodeType: node.type, tab: node.z || node.id,
        name: node.name || node.label || node.id, position: {x: node.x || 0, y: node.y || 0},
        properties, propertyDiff, textDiff});
    }
    for (const [id, node] of bm) {
      if (am.has(id)) continue;
      if (node.type === 'tab' || node.type === 'subflow') {
        tabs.push({id, kind: node.type, name: node.label || node.name || node.id, properties: ['removed']});
        continue;
      }
      changes.push({id, type: 'removed', nodeType: node.type, tab: node.z || node.id,
        name: node.name || node.label || node.id, position: {x: node.x || 0, y: node.y || 0},
        properties: [], textDiff: {}});
    }
    const tabs = [];
    for (const [id, node] of am) {
      if (node.type !== 'tab' && node.type !== 'subflow') continue;
      const oldNode = bm.get(id);
      if (!oldNode) continue;
      const properties = ['label','name','disabled','info','env'].filter((key) => !equal(oldNode[key], node[key]));
      if (properties.length) tabs.push({id, kind: node.type, name: node.label || node.name || node.id, properties});
    }
    changes.sort((a, b) => String(a.tab).localeCompare(String(b.tab)) ||
      Number(a.position.y) - Number(b.position.y) ||
      Number(a.position.x) - Number(b.position.x) ||
      String(a.id).localeCompare(String(b.id)));
    const counts = {added: 0, removed: 0, changed: 0, moved: 0, rewired: 0};
    changes.forEach((change) => {
      (Array.isArray(change.type) ? change.type : [change.type]).forEach((type) => {
        if (type in counts) counts[type]++;
      });
    });
    return {changes, tabs, summary: counts};
  }

  function copySummary(result) {
    const lines = ['## Review summary', '',
      `- Added: ${result.summary.added}`, `- Removed: ${result.summary.removed}`,
      `- Changed: ${result.summary.changed}`, `- Moved: ${result.summary.moved}`,
      `- Rewired: ${result.summary.rewired}`];
    if (result.tabs.length) {
      lines.push('', '### Tabs / subflows');
      result.tabs.forEach((tab) => lines.push(`- ${tab.name} (${tab.kind}: ${tab.properties.join(', ')})`));
    }
    if (result.changes.length) {
      lines.push('', '### Nodes');
      result.changes.forEach((change) => {
        const types = Array.isArray(change.type) ? change.type.join(', ') : change.type;
        lines.push(`- ${change.name} [${types}] (${change.nodeType || 'unknown'}, ${change.id})`);
      });
    }
    if (result.resources?.length) {
      lines.push('', '### Atlas resources');
      result.resources.forEach((resource) => lines.push(`- ${resource.type} ${resource.kind}: ${resource.name}`));
    }
    return lines.join('\n');
  }

  root.RedkernReviewDiff = {diffFlows, copySummary, lineDiff};
})(typeof window !== 'undefined' ? window : globalThis);
