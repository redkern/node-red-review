'use strict';

importScripts('./diff.js');

self.onmessage = function onDiffMessage(event) {
  const before = Array.isArray(event.data?.before) ? event.data.before : [];
  const after = Array.isArray(event.data?.after) ? event.data.after : [];
  try {
    self.postMessage({ok: true, result: self.RedkernReviewDiff.diffFlows(before, after)});
  } catch (error) {
    self.postMessage({ok: false, error: error.message || 'Diff failed'});
  }
};
