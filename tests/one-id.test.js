// The claim setup's last screen asked for the phone in a box named like the car photo above it ("ph"): the page read the photo, sent no number, and nobody new could
// set up a claim (found Dec 31 2026; it had been so since Dec 19). A box the page reads never shares its name with another part of the page.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'app.js'), 'utf8');
test('the last setup screen reads the phone from its own box, not from the car photo above it', () => {
  const hero = [...src.slice(src.indexOf('function setupHero')).slice(0, 900).matchAll(/id="([\w-]+)"/g)].map((m) => m[1]); assert.ok(hero.includes('ph'));
  const at = src.indexOf('function renderSetup'), form = src.slice(at, src.indexOf('const EXOTIC_MAKE')), boxes = [...form.matchAll(/<(?:input|select|textarea)[^>]*\bid="([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(boxes.includes('phn')); assert.deepEqual(boxes.filter((b) => hero.includes(b)), []);
  assert.match(form, /phone: \$\('phn'\)\.value/);
});
