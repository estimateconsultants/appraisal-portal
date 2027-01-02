// The claim page's security headers (the audit of Jan 1 2027, M10): what the page loads is named in them, and nothing wider. tools/csp-check.py proves them in a real browser.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { readFileSync } = require('node:fs'), at = (f) => readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
const V = JSON.parse(at('vercel.json')), of = (path) => Object.fromEntries(V.headers.filter((r) => new RegExp(`^${r.source}$`).test(path)).flatMap((r) => r.headers.map((h) => [h.key, h.value])));
const rules = (v) => Object.fromEntries(v.split('; ').map((d) => { const [k, ...x] = d.split(' '); return [k, x]; }));
test('every page has them, and no script may be written into the page', () => {
  for (const p of ['/', '/index.html', '/app.js', '/es']) { const h = of(p); assert.equal(h['X-Frame-Options'], 'DENY'); assert.equal(h['X-Content-Type-Options'], 'nosniff'); assert.match(h['X-Robots-Tag'], /noindex/);
    const c = rules(h['Content-Security-Policy']); assert.deepEqual(c['frame-ancestors'], ["'none'"]); assert.deepEqual(c['base-uri'], ["'none'"]); assert.ok(!/unsafe|\*$|data:|blob:|https:$/.test(c['script-src'].join(' ')), c['script-src'].join(' ')); for (const d of ['connect-src', 'frame-src', 'script-src']) assert.ok(!c[d].includes('https:') && !c[d].includes('*')); }
  assert.ok(!/<script>|<script (?!src=)| on[a-z]+="/.test(at('index.html')), 'no script inside the page'); assert.ok(!/ on(click|error|load)="/.test(at('app.js')), 'nor in the screens it draws');
});
test('each outside address the page calls is allowed', () => {
  const c = rules(of('/')['Content-Security-Policy']), js = at('app.js') + at('uet.js');
  for (const [d, hosts] of Object.entries({ 'script-src': ['https://accounts.google.com/gsi/client', 'https://js.stripe.com', 'https://appleid.cdn-apple.com', 'https://bat.bing.net'], 'connect-src': ['https://script.google.com', 'https://vpic.nhtsa.dot.gov', 'https://api.zippopotam.us', 'https://commons.wikimedia.org'], 'frame-src': ['blob:', 'https://www.estimateconsultants.com'], 'img-src': ['data:', 'blob:', 'https:'] })) for (const h of hosts) assert.ok(c[d].includes(h), `${d} ${h}`);
  const known = ['accounts.google.com', 'js.stripe.com', 'appleid.cdn-apple.com', 'bat.bing.net', 'script.google.com', 'vpic.nhtsa.dot.gov', 'api.zippopotam.us', 'commons.wikimedia.org', 'creativecommons.org', 'www.estimateconsultants.com', 'fonts.googleapis.com'];
  for (const h of new Set([...js.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]))) assert.ok(known.includes(h), `${h}: new here? add it to vercel.json's headers, then to this list`);
});
test('the service worker fetches pictures and scripts for the page, so its own rule lets it', () => { const h = of('/sw.js'); assert.match(h['Content-Security-Policy'], /connect-src 'self' https:/); assert.ok(!/script-src/.test(h['Content-Security-Policy'])); });
