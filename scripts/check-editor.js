'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'plugin.html'), 'utf8');
const match = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/);
const problems = [];
const catalogs = {};
if (!match) problems.push('missing editor script');
else {
  if (!/^\s*\(function \(\) \{/.test(match[1])) {
    problems.push('editor code must use an IIFE');
  }
  const RED = {
    plugins: {
      registerPlugin: (id, definition) => { definition._ = (key) => key; RED.plugin = definition; },
      getPlugin: () => RED.plugin
    },
    settings: {theme: () => projectsEnabled},
    projects: {getActiveProject: () => activeProject},
    sidebar: {addTab: () => {}, show: () => {}},
    actions: {add: () => {}},
    nodes: {createCompleteNodeSet: () => [], eachNode: () => {}, eachWorkspace: () => {}},
    events: {on: (name, handler) => { eventHandlers[name] = handler; }},
    workspaces: {active: () => 'tab1'},
    view: {reveal: () => {}, annotations: {register: () => {}}, redraw: () => {}},
    _: (key) => key,
    notify: () => {}
  };
  let projectsEnabled = false;
  let activeProject = null;
  const eventHandlers = {};
  const requests = [];
  const $ = () => {
    const chain = {
      length: 0,
      append: () => chain, appendTo: () => chain, text: () => chain, empty: () => chain,
      on: () => chain, find: () => chain, prop: () => false, val: (value) => value === undefined ? '' : chain, attr: () => chain,
      addClass: () => chain, removeClass: () => chain, removeAttr: () => chain, css: () => chain, hide: () => chain,
      show: () => chain, trigger: () => chain, select: () => chain, remove: () => chain,
      html: () => chain, closest: () => chain, focus: () => chain, toggleClass: () => chain,
      toggle: () => chain, scrollIntoView: () => chain
    };
    return chain;
  };
  $.getJSON = (url) => {
    requests.push(url);
    return {done: () => ({fail: () => {}})};
  };
  try {
    vm.runInNewContext(match[1], {RED, $, navigator: {}, window: {}, document: {head: {appendChild: () => {}}, createElement: () => ({})}, CSS: {}, setTimeout: () => 1, clearTimeout: () => {}});
    projectsEnabled = true;
    activeProject = {name: 'editor-check'};
    eventHandlers['projects:load']();
    if (!requests.includes('projects/editor-check/commits')) {
      problems.push('project baselines are not refreshed when a project loads');
    }
  } catch (error) {
    problems.push(`editor IIFE fails: ${error.message}`);
  }
  if (/\.redkern-review-code-added\{background:#174a2a/.test(match[1]) ||
      /\.redkern-review-code-removed\{background:#702f2f/.test(match[1])) {
    problems.push('code diff backgrounds must not use opaque theme-ignoring colors');
  }
  if (!html.includes('html.nr-theme-dark .redkern-review') ||
      !html.includes('--redkern-review-added-bg') ||
      !html.includes('--redkern-review-removed-bg')) {
    problems.push('code diff colors must define separate light and dark theme variables');
  }
  if (!html.includes("iconClass: 'fa fa-list-alt'") || html.includes("iconClass: 'fa fa-code-fork'")) {
    problems.push('Review sidebar must use its distinct list-alt icon');
  }
  if (!html.includes(".attr('title', `${label}: ${count}`)") ||
      !html.includes(".attr('aria-label', `${label}: ${count}`)")) {
    problems.push('Review summary counts must include hover and accessibility labels');
  }
  if (!html.includes("text.textContent = typeSign(type)") ||
      !html.includes('tooltip: (node)')) {
    problems.push('canvas review badges must use type symbols and tooltips');
  }
}
for (const locale of ['en-US', 'uk']) {
  const catalog = path.join(root, 'locales', locale, 'plugin.json');
  if (!fs.existsSync(catalog)) problems.push(`missing locale ${locale}`);
  else {
    try {
      const messages = JSON.parse(fs.readFileSync(catalog, 'utf8'));
      catalogs[locale] = messages;
      const used = [...html.matchAll(/\bt\('([^']+)'/g)].map((match) => match[1]);
      for (const key of used) {
        if (!(key in messages.review)) problems.push(`missing ${locale} translation key review.${key}`);
      }
    }
    catch (error) { problems.push(`invalid locale ${locale}: ${error.message}`); }
  }
}
if (catalogs['en-US'] && catalogs.uk &&
    JSON.stringify(catalogs.uk.review) !== JSON.stringify(catalogs['en-US'].review)) {
  problems.push('uk editor catalog must match en-US so the editor UI stays in English');
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('check-editor: plugin IIFE and locales ok');
