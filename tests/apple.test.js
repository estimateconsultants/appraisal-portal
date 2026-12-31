// Continue with Apple (Dec 31 2026): nothing of it on the page or loaded from Apple until the office app gives an id, the page's cache leaves it alone, and the
// precache list carries the page's own numbers.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), at = (f) => readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
const js = at('app.js'), fn = (n) => { const i = js.indexOf(`async function ${n}(`); return js.slice(i, js.indexOf('\n}\n', i)); };
test('Apple\'s script is loaded only after the office app offered an id', () => {
  assert.equal(at('index.html').includes('appleid'), false, 'not in the page itself');
  const f = fn('appleOffer'); assert.ok(f.indexOf('if (!old.apple) return;') > 0 && f.indexOf('if (!old.apple) return;') < f.indexOf('appleScript()'));
  assert.equal(js.split('appleScript()').length, 3, 'one place calls it'); assert.match(js, /id="apb" class="apb" hidden/);
});
test('the answer must carry the state this page sent; a hidden email goes on to the emailed code with no one-tap link', () => {
  assert.match(fn('appleGo'), /x\.state !== o\.state\) return signIn/); assert.match(js, /p2_code_request', \{ email: em, lang: window\.EC_LANG \|\| 'en', linkOk: false \}/);
});
test('the service worker leaves Apple\'s script alone, and precaches the numbers the page asks for', () => {
  const sw = at('sw.js'), html = at('index.html'); assert.match(sw, /includes\('appleid\.cdn-apple\.com'\)/);
  for (const f of ['app.js', 'app.css', 'es.js']) assert.equal(new RegExp(`/${f.replace('.', '\\.')}\\?v=(\\d+)`).exec(sw)[1], new RegExp(`"${f.replace('.', '\\.')}\\?v=(\\d+)"`).exec(html)[1], f);
});
