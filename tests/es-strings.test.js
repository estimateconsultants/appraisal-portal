// The Spanish page shows no English: every text app.js can draw and every message the office server sends the portal
// goes through es.js and comes back Spanish (tests/es-strings.js). A new English text with no Spanish fails here; add
// it to es.js (X for a whole text, R for one with names or numbers), or to tests/es-allow.json with the reason.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { check, loadTr, literals, fromMarkup } = require('./es-strings.js');

test('every text the page can draw, and every office server message, has its Spanish', () => {
  const { bad, total } = check({ quiet: true });
  assert.ok(total > 500, `the check found the page's texts (${total})`);
  assert.deepEqual(bad.map((b) => `${b.where}: ${b.text}`), []);
});

test('the check itself: it finds texts in templates and markup, and catches English and half-translated text', () => {
  const tr = loadTr();
  const L = literals("const a = `<p class=\"x\">Hello ${n} there</p>`; const b = 'Plain text'; const r = /it's/;");
  assert.equal(L.length, 2, 'the regex is not read as a string');
  assert.deepEqual(fromMarkup('<b aria-label="Close it">Open</b> now'), ['Close it', 'Open', 'now']);
  assert.equal(tr('Remove'), 'Quitar');
  assert.equal(tr('North Carolina appraisal - 2021 Toyota Camry'), 'Avalúo de Carolina del Norte - 2021 Toyota Camry');
  const { stillEnglish } = require('./es-strings.js');
  assert.equal(stillEnglish('Carolina del Norte appraisal', 'Carolina del Norte appraisal'), true, 'half translated');
  assert.equal(stillEnglish('Remove', 'Quitar'), false);
  assert.equal(stillEnglish('estimate.pdf', 'estimate.pdf'), false, 'a file name');
});
