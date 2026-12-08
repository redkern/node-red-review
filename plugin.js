'use strict';

const path = require('node:path');
const pkg = require('./package.json');

module.exports = function startPlugin(RED) {
  RED.plugins.registerPlugin('redkern-node-red-review', {
    type: 'redkern-node-red-review',
    version: pkg.version
  });

  if (RED.httpAdmin) {
    const diffBrowser = path.join(__dirname, 'lib', 'diff.browser.js');
    RED.httpAdmin.get('/redkern/review/diff.js', (req, res, next) => {
      res.type('application/javascript').sendFile(diffBrowser, (error) => {
        if (error) next(error);
      });
    });
    const diffWorker = path.join(__dirname, 'lib', 'diff.worker.js');
    RED.httpAdmin.get('/redkern/review/diff.worker.js', (req, res, next) => {
      res.type('application/javascript').sendFile(diffWorker, (error) => {
        if (error) next(error);
      });
    });
  }

  RED.log?.info?.('[redkern:review] plugin ready');
  return { version: pkg.version };
};
