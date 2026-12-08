'use strict';

const fs = require('node:fs');
const path = require('node:path');
const pkg = require('./package.json');

module.exports = function startPlugin(RED) {
  RED.plugins.registerPlugin('redkern-node-red-review', {
    type: 'redkern-node-red-review',
    version: pkg.version
  });

  if (RED.httpAdmin) {
    const diffBrowser = path.join(__dirname, 'lib', 'diff.browser.js');
    RED.httpAdmin.get('/redkern/review/diff.js', (req, res) => {
      res.type('application/javascript');
      fs.createReadStream(diffBrowser).pipe(res);
    });
    const diffWorker = path.join(__dirname, 'lib', 'diff.worker.js');
    RED.httpAdmin.get('/redkern/review/diff.worker.js', (req, res) => {
      res.type('application/javascript');
      fs.createReadStream(diffWorker).pipe(res);
    });
  }

  RED.log?.info?.('[redkern:review] plugin ready');
  return { version: pkg.version };
};
