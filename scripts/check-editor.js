'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'plugin.html'), 'utf8');
const match = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/);
const problems = [];
if (!match) problems.push('missing editor script');
else {
  if (!/^\s*\(function \(\) \{/.test(match[1])) {
    problems.push('editor code must use an IIFE');
  }
  const RED = {
    plugins: {registerPlugin: () => {}},
    settings: {theme: () => false},
    sidebar: {addTab: () => {}, show: () => {}},
    actions: {add: () => {}},
    nodes: {createCompleteNodeSet: () => [], eachNode: () => {}, eachWorkspace: () => {}},
    events: {on: () => {}},
    workspaces: {active: () => 'tab1'},
    view: {reveal: () => {}},
    _: (key) => key,
    notify: () => {}
  };
  const $ = () => {
    const chain = {
      length: 0,
      append: () => chain, appendTo: () => chain, text: () => chain, empty: () => chain,
      on: () => chain, find: () => chain, prop: () => false, val: () => '', attr: () => chain,
      addClass: () => chain, removeClass: () => chain, css: () => chain, hide: () => chain,
      show: () => chain, trigger: () => chain, select: () => chain, remove: () => chain,
      html: () => chain, closest: () => chain, focus: () => chain
    };
    return chain;
  };
  $.getJSON = () => ({done: () => ({fail: () => {}})});
  try {
    vm.runInNewContext(match[1], {RED, $, navigator: {}, window: {}, document: {head: {appendChild: () => {}}, createElement: () => ({})}, CSS: {}, setTimeout: () => 1, clearTimeout: () => {}});
  } catch (error) {
    problems.push(`editor IIFE fails: ${error.message}`);
  }
}
for (const locale of ['en-US', 'uk']) {
  const catalog = path.join(root, 'locales', locale, 'review.json');
  if (!fs.existsSync(catalog)) problems.push(`missing locale ${locale}`);
  else {
    try { JSON.parse(fs.readFileSync(catalog, 'utf8')); }
    catch (error) { problems.push(`invalid locale ${locale}: ${error.message}`); }
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('check-editor: plugin IIFE and locales ok');
