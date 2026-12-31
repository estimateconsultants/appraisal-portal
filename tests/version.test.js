// Open pages reload themselves when version.json differs from the page's own number. On Dec 30 2026 the two were left different: every page reloaded
// each time a client came back to it (from the camera or their email), so an upload could be lost. They must always be the same.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), at = (f) => readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
test('the page and version.json carry the same number, and so does the address of the script', () => {
  const v = JSON.parse(at('version.json')).v;
  assert.equal(/const APP_V = '(\d+)'/.exec(at('app.js'))[1], v); assert.equal(/app\.js\?v=(\d+)/.exec(at('index.html'))[1], v);
});
