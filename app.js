// Estimate Consultants client portal (v2). Plain JS, no build step.
// Talks to its server with actions p2_*: the office app for clients whose file is there, else the Appraisals app
// (Apps Script); see "which server" below. Every rule checked here is checked again there.
'use strict';
const API = 'https://script.google.com/macros/s/AKfycbw9irQ5WbSoTcrPq8d4EU7L0U0pF3XJ-akfX7SS1LvdYOohEtF6-d_967_T-UEhsgrK/exec';
const STATES = {"AL":{"n":"Alabama","dl":6,"um":"none"},"AK":{"n":"Alaska","dl":2,"um":"both"},"AZ":{"n":"Arizona","dl":2,"um":"none"},"AR":{"n":"Arkansas","dl":3,"um":"both"},"CA":{"n":"California","dl":3,"um":"both"},"CO":{"n":"Colorado","dl":3,"um":"both"},"CT":{"n":"Connecticut","dl":2,"um":"none"},"DE":{"n":"Delaware","dl":2,"um":"both"},"DC":{"n":"District of Columbia","dl":3,"um":"both"},"FL":{"n":"Florida","dl":2,"um":"none"},"GA":{"n":"Georgia","dl":4,"um":"both"},"HI":{"n":"Hawaii","dl":2,"um":"none"},"ID":{"n":"Idaho","dl":3,"um":"none"},"IL":{"n":"Illinois","dl":5,"um":"both"},"IN":{"n":"Indiana","dl":2,"um":"both"},"IA":{"n":"Iowa","dl":5,"um":"none"},"KS":{"n":"Kansas","dl":2,"um":"none"},"KY":{"n":"Kentucky","dl":2,"um":"none"},"LA":{"n":"Louisiana","dl":2,"um":"both"},"ME":{"n":"Maine","dl":6,"um":"none"},"MD":{"n":"Maryland","dl":3,"um":"both"},"MA":{"n":"Massachusetts","dl":3,"um":"none","noCert":true},"MI":{"n":"Michigan","dl":3,"um":"none","noDV":true},"MN":{"n":"Minnesota","dl":6,"um":"none"},"MS":{"n":"Mississippi","dl":3,"um":"both"},"MO":{"n":"Missouri","dl":5,"um":"none"},"MT":{"n":"Montana","dl":2,"um":"none"},"NE":{"n":"Nebraska","dl":4,"um":"none","noDV":true},"NV":{"n":"Nevada","dl":3,"um":"none"},"NH":{"n":"New Hampshire","dl":3,"um":"none"},"NJ":{"n":"New Jersey","dl":6,"um":"both"},"NM":{"n":"New Mexico","dl":4,"um":"both"},"NY":{"n":"New York","dl":3,"um":"none"},"NC":{"n":"North Carolina","dl":3,"um":"uninsured","ncAppraisal":true},"ND":{"n":"North Dakota","dl":6,"um":"none"},"OH":{"n":"Ohio","dl":2,"um":"none"},"OK":{"n":"Oklahoma","dl":2,"um":"none"},"OR":{"n":"Oregon","dl":6,"um":"both"},"PA":{"n":"Pennsylvania","dl":2,"um":"none"},"RI":{"n":"Rhode Island","dl":10,"um":"both"},"SC":{"n":"South Carolina","dl":3,"um":"both"},"SD":{"n":"South Dakota","dl":6,"um":"none"},"TN":{"n":"Tennessee","dl":3,"um":"both"},"TX":{"n":"Texas","dl":2,"um":"both"},"UT":{"n":"Utah","dl":3,"um":"both"},"VT":{"n":"Vermont","dl":3,"um":"both"},"VA":{"n":"Virginia","dl":5,"um":"both"},"WA":{"n":"Washington","dl":3,"um":"both"},"WV":{"n":"West Virginia","dl":2,"um":"both"},"WI":{"n":"Wisconsin","dl":3,"um":"none"},"WY":{"n":"Wyoming","dl":4,"um":"none"}};
const ZIPR = [[5,5,'NY'],[10,27,'MA'],[28,29,'RI'],[30,38,'NH'],[39,49,'ME'],[50,54,'VT'],[55,55,'MA'],[56,59,'VT'],[60,69,'CT'],[70,89,'NJ'],[100,149,'NY'],[150,196,'PA'],[197,199,'DE'],[200,200,'DC'],[201,201,'VA'],[202,205,'DC'],[206,219,'MD'],[220,246,'VA'],[247,268,'WV'],[270,289,'NC'],[290,299,'SC'],[300,319,'GA'],[320,349,'FL'],[350,369,'AL'],[370,385,'TN'],[386,397,'MS'],[398,399,'GA'],[400,427,'KY'],[430,459,'OH'],[460,479,'IN'],[480,499,'MI'],[500,528,'IA'],[530,549,'WI'],[550,567,'MN'],[569,569,'DC'],[570,577,'SD'],[580,588,'ND'],[590,599,'MT'],[600,629,'IL'],[630,658,'MO'],[660,679,'KS'],[680,693,'NE'],[700,714,'LA'],[716,729,'AR'],[730,732,'OK'],[733,733,'TX'],[734,749,'OK'],[750,799,'TX'],[800,816,'CO'],[820,831,'WY'],[832,838,'ID'],[840,847,'UT'],[850,865,'AZ'],[870,884,'NM'],[885,885,'TX'],[889,898,'NV'],[900,961,'CA'],[967,968,'HI'],[970,979,'OR'],[980,994,'WA'],[995,999,'AK']];
// [code, name, one-line description, after an accident?]
const TYPES = [['dv','Diminished value','The value your car lost after an accident someone else caused',1],['ncdv','North Carolina diminished value','For a North Carolina accident another driver caused, when their insurer’s offer is far below our value',1],['tl','Total loss','The insurer’s total loss offer looks too low',1],
  ['estate','Estate or probate','A vehicle’s value for an estate'],['divorce','Divorce','A vehicle’s value for a settlement'],['bank','Bank or lender','Value for a loan or collateral'],['irs','IRS donation','Value for a donated vehicle'],['classic','Classic','Classic and collector vehicles'],['custom','Custom build','Restomods and custom-built vehicles'],['exotic','Exotic','Exotic and high-end sports cars'],['equip','Heavy equipment','Construction and farm equipment'],['rv','RV or camper','Motorhomes, campers and trailers']];
const DVT = { dv: 1, dvself: 1, ncdv: 1 };
// A diminished value pick with the accident in North Carolina is the North Carolina appraisal ($299 at signing from Dec 20 2026): the server
// creates the file that way, so the portal shows it with the same name, price and notes as the "North Carolina appraisal"
// tile. The type sent stays as picked (dv), so changing the accident state later still works (Kevin, Dec 5 2026).
// Full-service diminished value ($299 + $199) is no longer offered (Kevin, Dec 6 2026): a diminished value pick outside
// North Carolina is always shown as self-service. Existing full-service files still show from their own file data.
function shownType(s) { const a = accState(); return s.type === 'ncdv' || (DVT[s.type] && a && a.code === 'NC') ? 'ncdv' : s.type === 'dv' ? 'dvself' : s.type; }
// Only appraisal clause files (total loss) and North Carolina files have an agreement to sign (Kevin, Dec 5 2026).
const SIGNS = { tl: 1, ncdv: 1 };
// Classics built before 1981, heavy equipment and trailers may give a serial number (5 to 17 letters and digits)
// instead of a 17-character VIN (Kevin, Dec 5 2026). Every other type needs the 17-character VIN.
const SERIAL_OK = { classic: 1, custom: 1, equip: 1, rv: 1 };
// When the state rules were last checked (set once the server's table loads). Declared up here: a saved claim setup can
// reopen on its last screen before the rest of this file has run.
let RULES_CHECKED = '';
// The checklists asked of the office since this page opened (a saved setup's list is asked again after a reload).
const CK_HERE = new WeakSet();
// Contributory negligence: any fault by the driver bars a claim against the other driver (accident state decides).
const CONTRIB = { AL: 1, MD: 1, NC: 1, VA: 1, DC: 1 };
// Underinsured coverage that pays for vehicle damage, checked against each state's statute (Nov 2026).
// Not here on purpose: NC, DE, IN, MS, OR, CO (underinsured covers injuries only); CA, IL, UT, LA, DC, AR (uninsured only or unclear).
const UNDER_OK = { AK: 1, GA: 1, MD: 1, NJ: 1, NM: 1, RI: 1, SC: 1, TN: 1, TX: 1, VA: 1, VT: 1, WA: 1, WV: 1 };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('app');
const Q = new URLSearchParams(location.search);
// Where this visitor first came from (kept 30 days on this device): the site that sent them, an ad click, a campaign tag.
// Sent with the claim setup so the office can see which channels bring clients. Nothing personal is kept.
// The Microsoft ad click id (kept 90 days on this device, Microsoft's own window; not personal data): sent with the claim
// setup so a fee paid later on the file is reported for the ad that brought the client (Dec 20 2026).
const CLK = (() => {
  try {
    const k = 'ec_msclkid', m = /^[\w-]{8,64}$/.test(Q.get('msclkid') || '') ? Q.get('msclkid') : '';
    if (m) { localStorage.setItem(k, JSON.stringify({ id: m, t: Date.now() })); return m; }
    const o = JSON.parse(localStorage.getItem(k) || 'null');
    return o && o.id && Date.now() - o.t < 90 * 864e5 ? o.id : '';
  } catch (e) { return ''; }
})();
const FIRST = (() => {
  try {
    const k = 'ec_first', old = JSON.parse(localStorage.getItem(k) || 'null');
    if (old && Date.now() - old.t < 30 * 864e5) return old;
    let h = ''; try { h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    const f = { t: Date.now(), ref: /estimateconsultants\.com$/i.test(h) ? '' : h.slice(0, 60), ad: Q.get('msclkid') ? 'bing' : Q.get('gclid') ? 'google' : Q.get('fbclid') ? 'facebook' : '',
      utm: [Q.get('utm_source'), Q.get('utm_medium'), Q.get('utm_campaign')].filter(Boolean).join('/').slice(0, 80), from: (Q.get('from') || '').slice(0, 40) };
    localStorage.setItem(k, JSON.stringify(f)); return f;
  } catch (e) { return {}; }
})();
// The value they just ran on our site (the free MarketTrue value links here with run, vin, miles and zip): kept 30 days
// and saved on their account, so the office sees the value under their name and on their file.
const RUN = (() => {
  try {
    const k = 'ec_run', vin = String(Q.get('vin') || '').toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, ''), run = String(Q.get('run') || '').replace(/[^\w-]/g, '').slice(0, 40);
    if (run || vin.length === 17) { const r = { t: Date.now(), run, vin: vin.length === 17 ? vin : '', miles: String(Q.get('miles') || '').replace(/\D/g, '').slice(0, 7), zip: String(Q.get('zip') || '').replace(/\D/g, '').slice(0, 5), car: String(Q.get('vehicle') || '').slice(0, 80) }; localStorage.setItem(k, JSON.stringify(r)); return r; }
    const old = JSON.parse(localStorage.getItem(k) || 'null'); return old && Date.now() - old.t < 30 * 864e5 ? old : {};
  } catch (e) { return {}; }
})();
const FOUND = [['', 'Choose one (optional)'], ['google', 'Google search'], ['bing', 'Bing or Microsoft search'], ['ai', 'ChatGPT or another AI assistant'], ['ad', 'An online ad'], ['shop', 'A body shop or tow yard'], ['pro', 'A lawyer or insurance agent'], ['friend', 'A friend or family member'], ['social', 'Social media'], ['other', 'Something else']];
const ARROW = '<span class="ar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
const CHEV = '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const BACK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const TICK = '<svg class="tk" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1f7a4d" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const PLUS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const CAM = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const CHECK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3.5" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

// ---------- storage (works even when the browser blocks it) ----------
const store = { get(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k); } catch (e) { return null; } },
  // The server a session belongs to (ec_srv) is kept next to its token, in the same storage, and goes with it.
  set(k, v, keep) { try { (keep ? localStorage : sessionStorage).setItem(k, v); if (k === 'ec_tok') (keep ? localStorage : sessionStorage).setItem('ec_srv', SRV); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); if (k === 'ec_tok') { localStorage.removeItem('ec_srv'); sessionStorage.removeItem('ec_srv'); } } catch (e) {} } };
let S = { token: store.get('ec_tok'), account: null, files: [], email: '', setup: null };
// Last known account and claims, so a returning client sees their claim instantly while the fresh copy loads.
const snap = { save() { if (S.token && !VIEW) store.set('ec_snap', JSON.stringify({ a: S.account, f: S.files }), (() => { try { return !!localStorage.getItem('ec_tok'); } catch (e) { return false; } })()); },
  load() { try { const o = JSON.parse(store.get('ec_snap') || 'null'); if (o && o.a) { S.account = o.a; S.files = o.f || []; return true; } } catch (e) {} return false; } };
// Full-screen loader (the MarketTrue gauge) for the few steps that wait on the server.
function loading(msg) { app.innerHTML = '<div class="loadr"><svg width="88" height="88" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 44a22 22 0 0 1 44 0" fill="none" stroke="#dde4dc" stroke-width="6" stroke-linecap="round"/><path class="arc" d="M10 44a22 22 0 0 1 44 0" fill="none" stroke="#2fa865" stroke-width="6" stroke-linecap="round"/><path class="ndl" d="M32 40 32 20" stroke="#18201b" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="40" r="5" fill="#18201b"/></svg><p>' + esc(msg || 'Loading') + '</p></div>'; }

// ---------- server ----------
const VIEW = (Q.get('view') || '').replace(/[^a-f0-9]/g, '');
// A client sent by a firm (the link on the firm's page carries ?code=FIRMCODE): the code is kept on this device and goes
// with every request, so the office app can put the firm's 15% on this client's file.
let FIRM = (Q.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
try { if (FIRM.length >= 3) localStorage.setItem('ec_firm', FIRM); else FIRM = localStorage.getItem('ec_firm') || ''; } catch (e) { if (FIRM.length < 3) FIRM = ''; }
// A client sent by a partner firm's link or widget (?firm=CODE; Kevin, Dec 20 2026): kept on this device through sign-in and
// sent with the claim setup only, so the office app links the new file to that firm. Attribution only: never a discount.
let PFIRM = (Q.get('firm') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
try { if (PFIRM) localStorage.setItem('ec_pfirm', PFIRM); else PFIRM = (localStorage.getItem('ec_pfirm') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30); } catch (e) {}
// ---------- which server: the office app or the Apps Script ----------
// Clients whose file lives in the office app are served by it, through this site's own /api/p2 (vercel.json rewrites it
// to the office app, so there is no cross-site request). Everyone else is served by the Apps Script exactly as before.
// The first question of a session (an email, a claim link, a sign-in link) asks the office app "p2_where"; "here" puts
// the whole session there (remembered next to the token); "not_here": the Apps Script; no answer: asked again, never guessed. A session never mixes the two. The staff preview, invites and back-from-paying links stay on the Apps Script.
const OFFICE = '/api/p2';
const PART = 4194304; // a big upload or download goes in parts of 3 MB (4 MB of base64), the office app's size per request
let SRV = (() => { try { return S.token && store.get('ec_srv') === 'office' ? 'office' : 'gas'; } catch (e) { return 'gas'; } })();
const PICKED = {};
async function post(srv, payload) {
  if (srv !== 'office') return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) }).then((r) => r.json());
  const r = await fetch(OFFICE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'omit' });
  if (!r.ok && r.status !== 413) throw new Error('office ' + r.status);
  return r.json();
}
// Ask the office app once per email / link which server a new session goes to.
async function pick(q) {
  const key = JSON.stringify(q);
  if (PICKED[key]) return (SRV = PICKED[key]);
  // (Dec 31 2026: a slow answer used to send a new client to the old app, where nobody would have seen them. Asked up to three times, then they are told to try again.)
  for (let n = 0; n < 3; n++) try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000 + n * 4000);
    const r = await fetch(OFFICE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: 'p2_where' }, q)), credentials: 'omit', signal: ctl.signal });
    clearTimeout(t);
    const j = r.ok ? await r.json() : null;
    if (j && j.ok && j.where) return (SRV = PICKED[key] = j.where === 'here' ? 'office' : 'gas');
  } catch (e) {}
  throw new Error('office not answering');
}
// Big files to and from the office app, in parts (the page sees one request and one answer, as before).
async function officeSend(payload) {
  if (payload.action === 'p2_upload' && typeof payload.data === 'string' && payload.data.length > PART) {
    const d = payload.data, n = Math.ceil(d.length / PART), size = Math.floor(d.length * 3 / 4) - (d.endsWith('==') ? 2 : d.endsWith('=') ? 1 : 0);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
    let j = null;
    for (let i = 0; i < n; i++) { j = await post('office', Object.assign({}, payload, { data: d.slice(i * PART, (i + 1) * PART), part: { id, i, n, size } })); if (!j || !j.ok) return j; }
    return j;
  }
  let j = await post('office', payload);
  if (j && j.ok && j.parts > 1 && typeof j.data === 'string') {
    const all = [j.data];
    for (let i = 1; i < j.parts; i++) { const x = await post('office', Object.assign({}, payload, { part: i })); if (!x || !x.ok) return x; all.push(x.data); }
    j = Object.assign({}, j, { data: all.join('') }); delete j.part; delete j.parts;
  }
  return j;
}
// The session's server for this request. Signed out, the first question decides (and is asked again for a new email).
// Claim links carry their server in their shape: the office app's are 43 letters, digits, - and _; the Apps Script's
// always have a "." in them. So a claim link is never sent to the other server, not even to ask.
const OFFICE_KEY = /^[A-Za-z0-9_-]{43}$/;
const keyServer = (k) => (OFFICE_KEY.test(String(k || '')) ? 'office' : 'gas');
// Requests with nothing personal that a page sends before anyone signs in (the wake-up ping, the state rules, error
// reports): they go to the server of the session this page is opening, so an office-app client's page never talks to
// the Apps Script. A personal link in the address decides it; with none, a new visitor: the Apps Script, as before.
let BOOT = null;
function bootServer() {
  if (!BOOT) {
    const k = Q.get('k'), lk = Q.get('login');
    BOOT = S.token ? Promise.resolve(SRV) : k && /^[A-Za-z0-9_.-]{20,600}$/.test(k) ? Promise.resolve(keyServer(k)) : lk && /^[a-f0-9]{32,64}$/.test(lk) ? pick({ link: lk }).catch(() => 'office') : Promise.resolve('gas');
  }
  return BOOT;
}
async function route(payload) {
  const a = payload.action;
  // Left on the Apps Script on purpose: the staff preview and invites are made by the current app, and only its
  // embedded checkout sends a client back here signed out (?paid&s=); none carries an office client's email or token.
  if (VIEW || /^(p2_view|p2_invite|p2_paydone)$/.test(a)) return 'gas';
  if (a === 'p2_code_verify' && payload.claimKey) return keyServer(payload.claimKey);
  if (/^(p2_ping|p2_rules_all|p2_err)$/.test(a)) return S.token ? SRV : bootServer();
  if (!S.token && a === 'p2_code_request') return pick({ email: String(payload.email || '').trim().toLowerCase() });
  if (!S.token && a === 'p2_code_verify') return payload.link ? pick({ link: payload.link }) : pick({ email: String(payload.email || '').trim().toLowerCase() });
  return SRV;
}
async function send(payload) {
  const srv = await route(payload);
  if (srv !== 'office') return post('gas', payload);
  if (payload.action === 'p2_code_verify' && payload.claimKey) SRV = 'office';
  const j = await officeSend(payload);
  // A client the office app does not serve (yet) when the session starts: the Apps Script, as before (never with an
  // office-app claim link, and never with an office-app session's token).
  if (j && j.reason === 'not_here' && !S.token && !payload.claimKey && /^(p2_code_request|p2_code_verify)$/.test(payload.action)) { SRV = 'gas'; return post('gas', payload); }
  return j;
}
// The requests that went straight to the server before (no token, no firm code): the same body, routed.
function raw(payload) {
  if (SRV === 'office' && S.token && payload.action === 'p2_code_verify' && payload.claimKey) payload = Object.assign({ token: S.token }, payload);
  return send(payload);
}
async function call(action, body) {
  if (VIEW && !/^(p2_view|p2_doc|p2_upload_get|p2_rules_all|p2_err)$/.test(action)) { toast('Preview only. Nothing is saved or sent from here.'); throw new Error('preview'); }
  if (VIEW) body = Object.assign({ view: VIEW }, body || {});
  const j = await send(Object.assign({ action, token: S.token }, FIRM ? { firmCode: FIRM } : {}, body || {}));
  if (j && j.reason === 'session') { store.del('ec_tok'); S.token = null; SRV = 'gas'; signIn(); throw new Error('Please sign in again.'); }
  return j;
}
// Wake the server as the page opens, so the first real request doesn't wait on a cold start.
try { raw({ action: 'p2_ping' }).catch(() => {}); } catch (e) {}
function busy(btn, on) { if (!btn) return; if (on) { btn.dataset.t = btn.innerHTML; btn.innerHTML = '<span class="sp"></span>'; btn.classList.add('busy'); } else { btn.innerHTML = btn.dataset.t || btn.innerHTML; btn.classList.remove('busy'); } }
function toast(t, ms) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms || 4000); }
function prog(p) { const i = document.querySelector('#prog i'); if (i) i.style.width = (p || 0) + '%'; }
function view(html, wide, p) { CHAT = null; tabs(''); const gb = $('gobar'); if (gb) gb.remove(); app.className = wide ? 'wide' : ''; prog(p); app.innerHTML = html; document.body.classList.toggle('onstage', /^\s*<section class="stg\b/.test(html)); document.body.classList.toggle('dark', /^\s*<section class="stg full/.test(html)); window.scrollTo(0, 0); const f = app.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 60); }
// State of the accident (DV claims ask for it; otherwise the insured state).
function accState() { const s = S.setup || {}, c = s.acc; return c && STATES[c] ? Object.assign({ code: c }, STATES[c]) : zipState(s.zip); }
// ZIP to state: the exact 5-digit lookup when we have it (a few 3-digit areas cross state lines), else the 3-digit table.
const ZIPX = {};
function zipState(z) { z = String(z || ''); if (!/^\d{5}$/.test(z)) return null; const x = ZIPX[z]; if (x && STATES[x]) return Object.assign({ code: x }, STATES[x]);
  const n = parseInt(z.slice(0, 3), 10), h = ZIPR.find((r) => n >= r[0] && n <= r[1]); return h && STATES[h[2]] ? Object.assign({ code: h[2] }, STATES[h[2]]) : null; }
async function zipExact(z) { if (!/^\d{5}$/.test(z) || ZIPX[z]) return; try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 2500);
  const j = await fetch('https://api.zippopotam.us/us/' + z, { signal: ctl.signal }).then((r) => r.ok ? r.json() : null); clearTimeout(t);
  const st = j && j.places && j.places[0] && j.places[0]['state abbreviation']; if (st && STATES[st]) ZIPX[z] = st; } catch (e) {} }

// ---------- sign in ----------
// Google's and Apple's own marks, on two buttons of ours that match (Kevin, Jan 1 2027, 12:36 PM: "the apple and google logos could look better").
const GMARK = '<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#4285F4" d="M46 24.500c0-1.600-.1-3.200-.4-4.700H24v9h12.400a10.600 10.600 0 0 1-4.600 7v5.800h7.500C43.600 37.600 46 31.600 46 24.500z"/><path fill="#34A853" d="M24 47c6.200 0 11.400-2 15.200-5.500l-7.400-5.800c-2 1.400-4.700 2.200-7.800 2.200-6 0-11-4-12.900-9.500H3.500v6A23 23 0 0 0 24 47z"/><path fill="#FBBC05" d="M11.100 28.400a13.800 13.800 0 0 1 0-8.800v-6H3.500a23 23 0 0 0 0 20.700z"/><path fill="#EA4335" d="M24 10.100c3.400 0 6.400 1.200 8.800 3.400l6.600-6.600A23 23 0 0 0 3.500 13.700l7.600 5.900C13 14.100 18 10.100 24 10.100z"/></svg>';
const AMARK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#000" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
function signIn(msg) {
  $('meBtn').hidden = true; APT = '';
  const form = !!msg || !!S.email || !!(S.inv && S.inv.email) || !!Q.get('email'), claimLink = /^#EC-/.test(location.hash), head = claimLink ? 'Your claim account' : Q.get('vin') || Q.get('start') || Q.get('vehicle') ? 'Create your free account' : 'See your car’s appraised value';
  view(`<section class="stg full"><div class="signin"><h1 class="big1">${head}</h1><div class="car" aria-hidden="true"><i class="sh"></i><img class="cutimg" src="/images/demo-car.webp" width="1100" height="589" alt=""></div>
  <div class="ways"><div id="gg" class="gg" hidden><div id="ggw" class="sso" hidden><span class="ssf" aria-hidden="true">${GMARK}Continue with Google</span><div id="ggb" class="ggb"></div></div><button id="apb" class="sso" type="button" hidden><span class="ssf">${AMARK}Continue with Apple</span></button></div>
  <button class="sso em" id="ue" type="button"${form ? ' hidden' : ''}>Use my email</button>
  <form id="f" novalidate${form ? '' : ' hidden'}><p class="lead">We’ll send you a 6-digit code to sign in, so there’s no password. New here? This creates your free account.</p><label class="f" for="em">Email</label>
  <input class="in" id="em" type="email" autocomplete="email" inputmode="email" value="${esc(S.email || (S.inv && S.inv.email) || Q.get('email') || '')}">
  <p class="err" id="er">${esc(msg || '')}</p>
  <button class="btn red" id="go" type="submit">Continue</button></form>
  <p class="small q">Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p></div></div></section>`);
  $('ue').onclick = () => { $('ue').hidden = true; $('f').hidden = false; $('em').focus(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const b = $('go'), em = $('em').value.trim(); $('er').textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('er').textContent = 'Please check the email address.'; return; }
    // Go straight to the code screen; the request finishes in the background (back to this screen if the address isn't accepted).
    S.email = em.toLowerCase(); codeStep();
    try {
      const j = await call('p2_code_request', { email: em, lang: window.EC_LANG || 'en', linkOk: true });
      if (!j.ok) { signIn(); $('er').innerHTML = esc(j.message) + (j.suggest ? ` <a href="#" id="sg">Use ${esc(j.suggest)}</a>` : ''); if (j.suggest) $('sg').onclick = (ev) => { ev.preventDefault(); $('em').value = j.suggest; }; return; }
      S.email = j.email;
    } catch (err) { signIn('Couldn’t send the code. Check your connection and try again.'); }
  };
  googleOffer(); appleOffer();
}
// Continue with Google (Kevin, Dec 15 2026), beside the emailed code. The office app says whether it is on (its public
// client id, or none: then nothing shows and nothing is loaded from Google). Google's own script draws the button and
// hands back a signed token; the office app checks it and answers exactly as it does for a code. A client it does not
// serve gets the emailed code instead, to the address Google gave.
let GID = null, GSI = null;
async function googleId() { const j = await offers(); return /^[\w.-]+\.apps\.googleusercontent\.com$/.test(j.google || '') ? j.google : ''; }
// What the sign-in screen may offer (the office app's answer): asked once for the page, and again when Apple's part has been used or is getting old.
function offers(fresh) {
  if (!GID || fresh) GID = (async () => { try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(OFFICE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'p2_signin' }), credentials: 'omit', signal: ctl.signal }); clearTimeout(t);
    const j = r.ok ? await r.json() : null; return j && j.ok ? Object.assign(j, { at: Date.now() }) : {}; } catch (e) { GID = null; return {}; } })();
  return GID;
}
function googleScript() {
  if (!GSI) GSI = new Promise((res, rej) => { const el = document.createElement('script'); el.src = 'https://accounts.google.com/gsi/client'; el.async = true; el.onload = res; el.onerror = () => { GSI = null; rej(new Error('gsi')); }; document.head.appendChild(el); });
  return GSI;
}
async function googleOffer() {
  if (VIEW || S.token) return;
  try {
    const id = await googleId(); if (!id || !$('ggw')) return;
    $('gg').hidden = false; $('ggw').hidden = false;   // (pale until Google's own button lies over it: it takes the press, unseen)
    try { await googleScript(); } catch (e) { if ($('ggw')) { $('ggw').hidden = true; if ($('apb').hidden) $('gg').hidden = true; } reportErr('google button: blocked', 'sign-in'); return; }
    const box = $('gg'), slot = $('ggb'), g = window.google && window.google.accounts && window.google.accounts.id; if (!box || !slot || !g) return;
    g.initialize({ client_id: id, callback: googleDone, ux_mode: 'popup', auto_select: false });
    // Google draws its button 40 pixels tall and at most 400 wide: drawn larger, so it covers ours from edge to edge.
    const w = Math.max(200, Math.min(400, Math.ceil(box.clientWidth / 1.35))); slot.style.width = w + 'px';
    g.renderButton(slot, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: w, locale: window.EC_LANG === 'es' ? 'es' : 'en' });
  } catch (e) {}
}
async function googleDone(resp) {
  const cred = String((resp && resp.credential) || ''); if (!cred || S.token) return;
  let email = ''; try { email = String(JSON.parse(atob(cred.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || '').toLowerCase(); } catch (e) {}
  if ($('er')) $('er').textContent = '';
  try {
    const j = await post('office', { action: 'p2_google', credential: cred, remember: true, run: RUN });
    if (j && j.ok && j.token) {
      SRV = 'office'; S.email = j.email || email; S.gname = j.googleName || ''; S.token = j.token; store.set('ec_tok', j.token, true); S.account = j.account; S.files = j.files || []; snap.save();
      return openFromHash();
    }
    if (j && j.reason === 'not_here' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(j.email || email)) {
      S.email = j.email || email; codeStep();
      const c = await call('p2_code_request', { email: S.email, lang: window.EC_LANG || 'en', linkOk: true });
      if (!c.ok) signIn(c.message); else S.email = c.email || S.email;
      return;
    }
    signIn((j && j.message) || 'Couldn’t sign in with Google. Try again, or enter your email.');
  } catch (e) { signIn('Couldn’t sign in with Google. Try again, or enter your email.'); }
}
// Continue with Apple (Dec 31 2026), under Google's button. Nothing shows and nothing is loaded from Apple until the office app gives an id for it.
// The button is ours, with Apple's mark; Apple's own script opens a pop-up; the office app checks the signed answer. A person who
// hides their email at Apple goes straight in under Apple's address; only with no address at all is one asked for and proven with the emailed code (APT: Apple's answer, waiting for it).
let APT = '', APJ = null;
const APPLE_JS = () => 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/' + (window.EC_LANG === 'es' ? 'es_MX' : 'en_US') + '/appleid.auth.js';
function appleScript() {
  if (!APJ) APJ = new Promise((res, rej) => { const el = document.createElement('script'); el.src = APPLE_JS(); el.async = true; el.onload = res; el.onerror = () => { APJ = null; rej(new Error('apple')); }; document.head.appendChild(el); });
  return APJ;
}
async function appleOffer(fresh) {
  if (VIEW || S.token) return;
  try {
    const old = await offers(); if (!old.apple) return;
    const j = fresh || old.apple.used || Date.now() - old.at > 2400000 ? await offers(true) : old, o = j.apple; if (!o || !o.id) return;
    await appleScript();
    const box = $('gg'), slot = $('apb'), a = window.AppleID && window.AppleID.auth; if (!box || !slot || !a) return;
    a.init({ clientId: o.id, scope: 'name email', redirectURI: location.origin + '/signin-apple', state: o.state, nonce: o.nonce, usePopup: true });
    if (!fresh) { slot.hidden = false; box.hidden = false; slot.onclick = appleGo;
    }
    slot.ec = o;
    clearTimeout(appleOffer.t); appleOffer.t = setTimeout(() => { if (document.body.contains(slot) && !slot.busy) appleOffer(true); }, 2400000);   // (an offer is good for an hour)
  } catch (e) { reportErr('apple button: ' + ((e && e.message) || e), 'sign-in'); }   // (kept in our log: a phone that blocks Apple's script looks just like the button being off)
}
// A sign-in page left open from before the button was turned on asks again when it is looked at.
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || S.token || !$('apb') || !$('apb').hidden) return;
  const o = await offers(); if (!o.apple && Date.now() - (o.at || 0) > 60000) { GID = null; appleOffer(); }
});
async function appleGo() {
  const slot = $('apb'), o = slot && slot.ec; if (!o || slot.busy || S.token) return;
  slot.busy = true; if ($('er')) $('er').textContent = '';
  let r;
  try { r = await window.AppleID.auth.signIn(); } catch (e) {   // closed or cancelled: nothing to say, the button is still there
    slot.busy = false; const c = String((e && e.error) || ''); if (c && !/popup_closed_by_user|user_cancelled_authorize|user_trigger_new_signin_flow/.test(c) && $('er')) $('er').textContent = APPLE_BAD; return;
  }
  const x = (r && r.authorization) || {}; o.used = true;
  if (!x.id_token || x.state !== o.state) return signIn(APPLE_BAD);
  const n = (r.user && r.user.name) || {}, name = [n.firstName, n.lastName].filter(Boolean).join(' ').slice(0, 80); if (name) S.gname = name;   // (Apple gives the name the first time only)
  try {
    const j = await post('office', { action: 'p2_apple_web', state: x.state, identityToken: x.id_token, code: x.code, name, remember: true, run: RUN });
    if (j && j.ok && j.token) {
      SRV = 'office'; S.email = j.email; S.token = j.token; store.set('ec_tok', j.token, true); S.account = j.account; S.files = j.files || []; snap.save();
      return openFromHash();
    }
    if (j && j.reason === 'link' && j.ticket) return appleLink(j.ticket);
    if (j && j.reason === 'not_here' && j.email) {
      S.email = j.email; codeStep();
      const c = await call('p2_code_request', { email: S.email, lang: window.EC_LANG || 'en', linkOk: true });
      if (!c.ok) signIn(c.message); else S.email = c.email || S.email;
      return;
    }
    signIn((j && j.message) || APPLE_BAD);
  } catch (e) { signIn(APPLE_BAD); }
}
const APPLE_BAD = 'Couldn’t sign in with Apple. Try again, or enter your email.';
// The appraisal code (Kevin, Jan 1 2027, 12:14 PM): someone who hides their email at Apple goes straight in; what they ran under another email comes in with the code from
// our email. Offered only on an account under Apple's own address with no claim yet.
const hidden = () => !VIEW && SRV === 'office' && !!S.token && !S.files.length && /@privaterelay\.appleid\.com$/i.test((S.account || {}).email || '');
const codeRow = () => (hidden() ? `<div class="list mt"><button class="li" type="button" data-acode="1"><span class="icb">${ic('gauge')}</span><span class="bd"><span class="nm" style="font-weight:600">Enter your appraisal code</span><span class="d">If you already ran a value with a different email</span></span>${CHEV}</button></div>` : '');
const wireCode = () => app.querySelectorAll('[data-acode]').forEach((b) => { b.onclick = () => codeEnter(); });
function codeEnter() {
  tabs(''); view(`<div class="swipe top-gap"><div class="backrow"><button class="back" type="button" id="bk">${BACK}Back</button></div><h1 class="h">Enter your appraisal code</h1>
  <p class="lead">It’s in the email we sent with your value.</p>
  <form id="f" class="mt" novalidate><label class="f" for="ac">Appraisal code</label>
  <input class="in" id="ac" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="ABCD-2345" autofocus>
  <p class="err" id="er"></p>
  <button class="btn red mt-s" id="go" type="submit">Continue ${ARROW}</button></form>
  <div class="mt"><button class="link" type="button" id="no">I don’t have a code</button></div></div>`);
  $('bk').onclick = () => afterSignIn();
  const ask = async (body, b) => { busy(b, true); $('er').textContent = '';
    try { const j = await call('p2_apple_connect', body); if (j.ok) return j; $('er').textContent = j.message || 'That didn’t go through. Please try again.'; } catch (e) { if ($('er')) $('er').textContent = 'That didn’t go through. Please try again.'; } finally { busy(b, false); } return null; };
  $('no').onclick = async () => { const j = await ask({}, $('no')); if (j && j.ticket) appleLink(j.ticket, '', true); };
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const c = $('ac').value.replace(/[^a-z0-9]/gi, ''); if (c.length !== 8) { $('er').textContent = 'The code has 8 letters and numbers.'; return; }
    const j = await ask({ code: c, remember: true, run: RUN }, $('go')); if (!j) return;
    if (j.token) { S.email = j.email; S.token = j.token; store.set('ec_tok', j.token, true); S.account = j.account; S.files = j.files || []; RUNS = null; S.setup = null; snap.save(); toast('Your appraisal is here.'); return home(); }
    // that email already has a claim with us: the emailed code opens it
    APT = j.ticket; APL = true; S.email = j.email;
    const r = await call('p2_code_request', { email: j.email, lang: window.EC_LANG || 'en', linkOk: false }).catch(() => null);
    if (r && r.ok) codeStep(); else { APT = ''; $('er').textContent = (r && r.message) || 'Couldn’t send the code. Check your connection and try again.'; }
  };
}
let APL = false;   // (the emailed-code proof asked for from inside the account, not at sign-in)
function appleLink(ticket, msg, later) {
  APT = ticket; APL = !!later;
  view(`<div class="swipe top-gap" style="padding-top:56px"><h1 class="h">${later ? 'Enter the email you used' : 'One more step'}</h1>
  <p class="lead">${later ? 'We’ll send a 6-digit code there to connect it.' : 'Apple didn’t give us an email for you. Enter your email and we’ll send a 6-digit code to connect it. You only do this once.'}</p>
  <form id="f" class="mt" novalidate><label class="f" for="em">Email</label>
  <input class="in" id="em" type="email" autocomplete="email" inputmode="email" autofocus>
  <p class="err" id="er">${esc(msg || '')}</p>
  <button class="btn red mt-s" id="go" type="submit">Send my code ${ARROW}</button></form>
  <div class="mt"><button class="link" type="button" id="bk">${later ? 'Back' : 'Back to sign in'}</button></div></div>`);
  $('bk').onclick = () => { APT = ''; if (later && S.token) codeEnter(); else signIn(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const b = $('go'), em = $('em').value.trim().toLowerCase(); $('er').textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('er').textContent = 'Please check the email address.'; return; }
    busy(b, true);
    try {
      const j = await call('p2_code_request', { email: em, lang: window.EC_LANG || 'en', linkOk: false });
      if (!j.ok) { busy(b, false); $('er').textContent = j.message; if (j.suggest) $('em').value = j.suggest; return; }
      S.email = j.email || em; codeStep();
    } catch (err) { busy(b, false); $('er').textContent = 'Couldn’t send the code. Check your connection and try again.'; }
  };
}
function codeStep() {
  view(`<div class="swipe top-gap" style="padding-top:56px"><h1 class="h">Check your email</h1>
  <p class="lead">Enter the 6-digit code we sent to <b style="color:var(--text);font-weight:600">${esc(S.email)}</b>${APT ? '. It can take a minute to arrive.' : ', or tap the sign-in button in that email. It can take a minute to arrive.'}</p>
  <form id="f" class="mt" novalidate><div class="code" id="cd">${[0,1,2,3,4,5].map((i) => `<input inputmode="numeric" autocomplete="${i ? 'off' : 'one-time-code'}" maxlength="${i ? 1 : 6}" aria-label="Digit ${i + 1}"${i ? '' : ' autofocus'}>`).join('')}</div>
  <label class="check mt-s"><input type="checkbox" id="rm" checked>Keep me signed in on this device for 30 days</label>
  <p class="err" id="er"></p>
  <button class="btn red mt-s" id="go" type="submit">Open my claim ${ARROW}</button></form>
  <div class="mt" style="display:flex;flex-wrap:wrap;gap:10px 24px"><button class="link" type="button" id="again">Send a new code</button><button class="link" type="button" id="chg">Use a different email</button></div></div>`);
  const ins = [...$('cd').querySelectorAll('input')];
  const val = () => ins.map((x) => x.value).join('');
  ins.forEach((x, i) => {
    x.addEventListener('input', () => {
      const d = x.value.replace(/\D/g, '');
      if (d.length > 1) { d.slice(0, 6).split('').forEach((c, k) => { if (ins[k]) ins[k].value = c; }); ins[Math.min(5, d.length - 1)].focus(); }
      else { x.value = d; if (d && ins[i + 1]) ins[i + 1].focus(); }
      if (val().length === 6) $('f').requestSubmit();
    });
    x.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !x.value && ins[i - 1]) ins[i - 1].focus(); });
  });
  // "Send a new code" waits 30 seconds between sends, with the time left showing.
  const again = $('again'); let left = 30, tm = 0;
  const cd = () => { if (!document.body.contains(again)) return clearInterval(tm); left--; again.disabled = left > 0; again.textContent = left > 0 ? 'Send a new code (' + left + 's)' : 'Send a new code'; if (left <= 0) clearInterval(tm); };
  again.disabled = true; again.textContent = 'Send a new code (30s)'; tm = setInterval(cd, 1000);
  again.onclick = async (e) => { e.preventDefault(); if (left > 0) return; left = 31; tm = setInterval(cd, 1000); cd(); const j = await call('p2_code_request', { email: S.email, lang: window.EC_LANG || 'en', linkOk: !APT }).catch(() => null); toast(j && j.ok ? 'New code sent. Check your email.' : (j && j.message) || 'Couldn’t send it. Try again.'); };
  $('chg').onclick = (e) => { e.preventDefault(); if (APT) appleLink(APT, '', APL); else signIn(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault(); if (val().length !== 6) { $('er').textContent = 'Enter all 6 digits.'; return; }
    const b = $('go'); busy(b, true); $('er').textContent = '';
    try {
      const j = await call('p2_code_verify', Object.assign({ email: S.email, code: val(), remember: $('rm').checked, run: RUN }, APT ? { appleTicket: APT } : {}));
      if (!j.ok) { $('er').textContent = j.message; ins.forEach((x) => { x.value = ''; }); ins[0].focus(); return; }
      APT = ''; S.token = j.token; store.set('ec_tok', j.token, $('rm').checked); S.account = j.account; S.files = j.files || []; snap.save();
      if (Q.get('paid') && Q.get('pinv') && S.files.some((f) => f.fileId === Q.get('paid'))) return paidBack(Q.get('paid'), Q.get('pinv'), Q.get('s') || '');
      // A client who opened a link to their claim (e.g. #EC-2026-0082 from "Your appraisal is complete") lands on that claim
      // after signing in, with its invoice and documents, not on the account home (Kevin, Dec 4 2026).
      openFromHash();
    } catch (err) { $('er').textContent = 'Couldn’t check the code. Try again.'; } finally { busy(b, false); }
  };
}
// Straight from the website's total loss value to sign and pay (Kevin, Dec 26 2026): our value and the insurer's were just seen there, so
// one screen asks the name, email and phone, then the agreement opens, then the card page; the documents are asked for after. A brand-new
// email only (office lib/quick-start.js): anyone with an account goes on with the emailed code, their typed name and phone kept.
const QS = (() => { const n = (k) => Number(String(Q.get(k) || '').replace(/[^\d.]/g, '')) || 0;
  const x = { offer: n('offer'), value: n('value'), run: String(Q.get('run') || '').replace(/[^\w-]/g, '').slice(0, 40), vin: String(Q.get('vin') || '').toUpperCase(), miles: n('miles'), zip: Q.get('zip') || '', car: String(Q.get('vehicle') || '').slice(0, 80) };
  return Q.get('quick') === '1' && x.offer > 0 && x.value - x.offer >= 1200 && /^[A-HJ-NPR-Z0-9]{17}$/.test(x.vin) && x.miles > 0 && /^\d{5}$/.test(x.zip) ? x : null; })();
function quickOpen() {
  if (!QS || VIEW || S.token || S.quickOff) return false;
  const st = zipState(QS.zip); if (!st || st.noCert) return false;
  const veh = { vin: QS.vin, mileage: String(QS.miles), desc: QS.car }; decodeVin(veh);
  view(`<div class="top-gap">${setupHero({ type: 'tl', vehicle: { desc: QS.car } })}
  <h1 class="h">Your certified appraisal</h1>
  <p class="lead">Your details first, then you continue to the agreement and payment. Most everyday vehicles are certified within 24 hours on business days, always within 2 business days.</p>
  <ol class="qst"><li class="on">Your details</li><li>Sign</li><li>Pay $299</li></ol>
  ${settleCard(QS.offer, QS.value)}
  <form id="f" class="mt stack" novalidate>
  <div><label class="f" for="nm">Full name</label><input class="in" id="nm" autocomplete="name"></div>
  <div><label class="f" for="em">Email</label><input class="in" id="em" type="email" autocomplete="email" inputmode="email"></div>
  <div><label class="f" for="qph">Phone</label><input class="in" id="qph" type="tel" autocomplete="tel" inputmode="tel"></div>
  <p class="err" id="er"></p><button class="btn red" id="go" type="submit">Continue to sign ${ARROW}</button></form>
  <p class="meta mt">After you pay, your claim page opens. If you uploaded the insurer’s valuation report to our tool, we already have it.</p>
  <p class="meta mt-s">Already have an account? <button class="link" type="button" id="si">Sign in</button></p></div>`, false, 33);
  try { carPhoto({ vehicle: QS.car }, true); } catch (e) {}
  const code = async (email) => { S.quickOff = 1; S.email = email; codeStep();
    try { const j = await call('p2_code_request', { email, lang: window.EC_LANG || 'en', linkOk: true }); if (!j.ok) { signIn(j.message); return; } S.email = j.email || email; } catch (e) { signIn('Couldn’t send the code. Check your connection and try again.'); } };
  $('si').onclick = () => { S.quickOff = 1; signIn(); };
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const b = $('go'), er = $('er'), email = $('em').value.trim().toLowerCase(), nm = $('nm').value.trim(), ph = $('qph').value; er.textContent = '';
    if (nm.split(/\s+/).length < 2) { er.textContent = 'Please enter your first and last name.'; $('nm').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { er.textContent = 'Please check the email address.'; $('em').focus(); return; }
    if (ph.replace(/\D/g, '').length < 10) { er.textContent = 'Please check the phone number.'; $('qph').focus(); return; }
    busy(b, true); S.gname = nm; S.gphone = ph;
    try {
      const j = await post('office', { action: 'p2_quick', name: nm, email, phone: ph, lang: window.EC_LANG || 'en', first: FIRST, run: RUN, msclkid: CLK, ...(FIRM ? { firmCode: FIRM } : {}), ...(PFIRM ? { firm: PFIRM } : {}),
        setup: { type: 'tl', zip: QS.zip, vehicle: veh, expect: { offer: QS.offer, value: QS.value, id: QS.run }, vr: Q.get('vr') || '', found: '', answers: {} } });
      if (j && j.ok && /^https:\/\/[\w.-]+\/api\/portal\?go=sign&t=/.test(j.sign || '')) { store.set('ec_qe', email, true); location.assign(j.sign); return; }
      if (j && j.message && !j.reason) { er.innerHTML = esc(j.message) + (j.suggest ? ` <a href="#" id="sg">Use ${esc(j.suggest)}</a>` : ''); if (j.suggest) $('sg').onclick = (ev) => { ev.preventDefault(); $('em').value = j.suggest; er.textContent = ''; }; busy(b, false); return; }
      return code(email);
    } catch (err) { er.textContent = 'Couldn’t save. Try again.'; busy(b, false); }
  };
  return true;
}
function afterSignIn() {
  const a = S.account || {}; $('meBtn').hidden = false; $('meBtn').textContent = (a.name || a.email || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  // Name and phone are asked on the last setup screen, after the value is shown (Kevin, Dec 19 2026: "we should ask for name and
  // phone after showing the number. we need email though to verify"); only someone with claims already and no name is asked here.
  if (!a.name && S.files.length) return profile();
  // Invited from the app: start the setup with what we already have, once.
  if (S.inv && !S.invUsed) { S.invUsed = 1; history.replaceState(null, '', location.pathname); return startSetup(S.inv.type || '', S.inv); }
  if (Q.get('vin') || Q.get('vehicle') || Q.get('start')) { const t = Q.get('start') || (Q.get('vr') ? 'tl' : ''); history.replaceState(null, '', location.pathname); return startSetup(t || ''); }
  const saved = setupSave.get(); if (saved && saved.i > 0) { S.setup = Object.assign(saved, { dir: '', zipShown: 1, accShown: 1, vehShown: 1 }); toast('Picking up where you left off.'); return renderSetup(); }
  if (!S.files.length) return startSetup('');
  home();
}
function profile() {
  stepNote('profile');
  view(`<div class="swipe top-gap"><h1 class="h">Your name and phone</h1><p class="lead">These go on your claim file.</p>
  <form id="f" class="mt stack" novalidate>
  <div><label class="f" for="nm">Full name</label><input class="in" id="nm" autocomplete="name" autofocus value="${esc((S.inv && S.inv.name) || S.gname || '')}"></div>
  <div><label class="f" for="ph">Phone</label><input class="in" id="ph" type="tel" autocomplete="tel" inputmode="tel" value="${esc((S.inv && S.inv.phone) || '')}"></div>
  <p class="err" id="er"></p><button class="btn red" id="go" type="submit">Continue ${ARROW}</button></form></div>`);
  $('f').onsubmit = async (e) => {
    e.preventDefault(); const b = $('go'); busy(b, true); $('er').textContent = '';
    try { const j = await call('p2_profile', { name: $('nm').value, phone: $('ph').value, first: FIRST, run: RUN }); if (!j.ok) { $('er').textContent = j.message; return; } S.account = j.account; snap.save(); afterSignIn(); }
    catch (err) { $('er').textContent = 'Couldn’t save. Try again.'; } finally { busy(b, false); }
  };
}

// ---------- claim setup ----------
// Where an appraisal clause claim usually ends up: about 35% to 58% of the way from the insurer's value to ours
// (the same rule the website's tools use). Rounded to $100. null when our value isn't above theirs.
function settleRange(offer, value) {
  offer = Number(offer) || 0; value = Number(value) || 0; const gap = value - offer;
  if (!(offer > 0) || !(gap >= 1200)) return null;   // (the website's floor, MIN_GAP: under it we don't typically recommend the appraisal clause; Kevin, Dec 27 2026, 11:06 AM)
  const r = (x) => Math.round(x / 100) * 100;
  return { low: r(offer + 0.35 * gap), high: r(offer + 0.58 * gap) };
}
const MT_EMBED = 'https://www.estimateconsultants.com/embed/markettrue.html';
// the gauge alone, beside our value in a graph (its own gradient id: the page can hold both)
const MT_GAUGE = '<svg class="prmk" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="mtgy" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff4f2e"/><stop offset=".5" stop-color="#d9b56a"/><stop offset="1" stop-color="#2fa865"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#fff" stroke="#d6ddd5" stroke-width="1.5"/><path d="M13 42a21 21 0 1 1 38 0" fill="none" stroke="url(#mtgy)" stroke-width="6" stroke-linecap="round"/><path d="M32 38L45 22" stroke="#18201b" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="38" r="4.5" fill="#18201b"/></svg>';
const MT_MARK = '<span class="mtm"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="mtgx" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff4f2e"/><stop offset=".5" stop-color="#d9b56a"/><stop offset="1" stop-color="#2fa865"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="#fff" stroke="#d6ddd5" stroke-width="1.5"/><path d="M13 42a21 21 0 1 1 38 0" fill="none" stroke="url(#mtgx)" stroke-width="6" stroke-linecap="round"/><path d="M32 38L45 22" stroke="#18201b" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="38" r="4.5" fill="#18201b"/></svg><span class="mtw" role="img" aria-label="MarketTrue Market Value"><span><b>Market</b><i>True</i></span><small>Market Value</small></span></span>';
// What the estimate rests on, said wherever it shows (Kevin, Dec 25 2026, 11:31 PM)
const SETTLE_BASIS = 'This estimate is based on our past appraisal clause cases and the insurer’s offer. If that offer changes, the estimate will too. The final settlement may be higher or lower.';
// where the range sits between the insurer's figure and ours, as a bar
function settleBar(lo, hi, from, to) { if (!(to > from) || !(lo >= from) || !(hi <= to)) return ''; const p = (v) => Math.round((v - from) / (to - from) * 1000) / 10; return `<div class="exp-bar" aria-hidden="true"><i style="left:${p(lo)}%;width:${Math.max(2, Math.round((p(hi) - p(lo)) * 10) / 10)}%"></i></div><div class="exp-ends" aria-hidden="true"><span>${money(from)}</span><span>${money(to)}</span></div>`; }
// (Kevin's words, Jan 1 2027, 8:16 and 8:20 PM; the same on the website's result and emails)
const WHY_NOT = ['Why this usually isn’t the amount you receive', 'With the appraisal clause, you choose an appraiser and your insurer chooses one. The insurer’s appraiser usually values the vehicle close to the insurer’s own value. The two work toward a value they agree on, and if they can’t, an umpire helps decide. The result usually lands between the insurer’s value and ours.'];
// "Here’s why" goes down to the explanation under the bars (Kevin, Jan 1 2027, 8:36 PM)
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-why]'), y = b && b.closest('.t1').querySelector('.whyb'); if (y) { y.scrollIntoView({ behavior: 'smooth', block: 'center' }); y.focus({ preventScroll: true }); } });
const NOT_PAID = 'Our value is what we appraise your car to be worth. It is not likely to be the amount you receive.';   // (Kevin, Dec 31 2026, 6:56 PM)
// The settlement card in the look of the website's result and its phone (Kevin, Dec 30 2026, 11:33 and 11:35 PM: "The customer portal and partner portal should draw inspiration from that too", "I don't want to lose the
// estimated settlement chart"): the estimated settlement big, then three bars on one scale: the insurer's value, the settlement in gold, ours.
// after: what the value comes to with tax, tag and title, less the deductible, from the office (Kevin, Dec 31 2026, 6:56 PM: "so people understand the full number")
function barRow(k, label, amount, share, after) { return `<div class="t1-r ${k}"><p><span>${label}</span><b>${amount}</b></p><i aria-hidden="true"><u style="width:${Math.max(2, Math.min(100, Math.round(share * 1000) / 10))}%"></u></i>${after ? `<small class="t1-af">${esc(after)}</small>` : ''}</div>`; }
function settleBars(offer, value, lo, hi, note, after) {
  const af = after || {};
  const top = Math.max(offer, value, hi), rng = `${money(lo)} to ${money(hi)}`;
  return `<div class="t1">${DIAL('Your actual appraised value', money(value), 1)}<p class="t1-m">With the appraisal clause, this is not likely to be the number you will receive. (<button type="button" class="whyl" data-why>Here’s why</button>)</p><div class="t1-bars">${barRow('i', 'The insurer’s value', money(offer), offer / top, af.theirs)}${barRow('g', 'Estimated appraisal clause settlement', rng, (lo + hi) / 2 / top, af.settle)}${barRow('o', 'Our MarketTrue Market Value', money(value), value / top, af.ours)}</div>
  <p class="t1-x">${note || (after ? 'The amounts in bold are before sales tax, title and tag fees and your deductible.' : 'Before sales tax, title and tag fees, and before your deductible')}</p><p class="t1-x whyb" tabindex="-1"><b>${WHY_NOT[0]}</b></p><p class="t1-x">${WHY_NOT[1]}</p><p class="t1-x">${SETTLE_BASIS}</p></div>`;
}
function settleCard(offer, value) { const rg = settleRange(offer, value); return rg ? settleBars(offer, value, rg.low, rg.high) : ''; }
function expectHtml(x) {
  const rg = settleRange(x.offer, x.value), gap = x.value - x.offer;
  return `${rg ? settleBars(x.offer, x.value, rg.low, rg.high) : `<div class="t1">${DIAL('Your actual appraised value', money(x.value), 1)}<div class="t1-bars">${barRow('i', 'The insurer’s value', money(x.offer), x.offer / Math.max(x.offer, x.value))}${barRow('o', 'Our MarketTrue Market Value', money(x.value), x.value / Math.max(x.offer, x.value))}</div><p class="t1-x">Before sales tax, title and tag fees, and before your deductible</p>${gap > 0 ? `<p class="t1-x"><b>${NOT_PAID}</b></p>` : ''}</div>`}
  ${rg ? `<p class="upd" style="margin-top:16px">This is our value for a car with a clean title, no earlier accidents or damage, and normal wear. The certified appraisal can come out higher or lower once we check the title, the vehicle history, the options and the condition.</p><div class="exp-note"><p class="exp-nt">If our review lowers the value</p><p class="upd">If our review lowers the value shown here, we’ll tell you the new value and why before we finalize the appraisal. If you choose not to go ahead then, we refund what you paid.</p></div>`
    : gap > 0 ? '<p class="upd" style="margin-top:16px">With a difference this small, we wouldn’t typically recommend the appraisal clause. You can still continue if you want a certified appraisal.</p>'
      : '<p class="upd" style="margin-top:16px">This looks like a good offer, so we wouldn’t typically recommend the appraisal clause here. You can still continue if you want a certified appraisal.</p>'}`;
}
function startSetup(type, pre) {
  pre = pre || {};
  S.setup = { type: type || '', i: 0, a: {}, zip: zipState(pre.zip) ? pre.zip : '', preZip: !!zipState(pre.zip), acc: STATES[pre.acc] ? pre.acc : undefined, preAcc: !!STATES[pre.acc], inv: pre.id || '',
    vr: Q.get('vr') || '', vehicle: { vin: pre.vin || Q.get('vin') || '', mileage: String(pre.miles || Q.get('miles') || '').replace(/[^\d]/g, ''), desc: pre.vehicle || Q.get('vehicle') || '' }, dir: '' };
  if (type === 'tl' && QS && !pre.id) S.setup.expect = { offer: QS.offer, value: QS.value, id: QS.run };   // the values they just saw on the website
  if (type) S.setup.i = 1; if (S.setup.vehicle.vin) decodeVin(S.setup.vehicle); if (S.setup.zip) zipExact(S.setup.zip); renderSetup();
}
const ASOF = {
  estate: ['What was the date of death?', 'We value the vehicle as of this date.', 'Date of death'],
  divorce: ['What date should the value be as of?', 'Usually the date of separation, or the date set by your agreement or the court.', 'Value as of'],
  irs: ['When was the vehicle donated?', 'We value the vehicle as of the date you donated it.', 'Date of donation'],
  bank: ['What date should the value be as of?', 'Usually today, or the date of the loan.', 'Value as of']
};
// The everyday appraisals whose value our tool can show before they go on (as the office's lib/portal.js acvLiveOk: a value as of
// today or within the last 120 days; classics, equipment and RVs are always by hand).
const ACV_T = { estate: 1, divorce: 1, bank: 1, irs: 1 };
function acvLive(s) { if (!ACV_T[s.type]) return false; const d = s.a && s.a.asof; return !d || !(Date.now() - Date.parse(d) > 120 * 864e5); }
const CLAIM_T = (t) => !!DVT[t] || t === 'tl' || t === 'ncdv';
function acvHtml(x) {
  return `<div class="exp"><div class="exp-row" style="grid-template-columns:minmax(0,1fr)"><div class="t1">${DIAL('Your actual appraised value', money(x.value), 1)}<p class="t1-x">Our MarketTrue Market Value, before sales tax, title and tag fees</p></div></div></div>
  <p class="upd" style="margin-top:16px">Built the same way as our certified appraisals, from matching cars sold and for sale near you. Your certified appraisal adds our appraiser’s review of the car’s condition and history, and a signature.</p>`;
}
function questions() {
  const s = S.setup, st = zipState(s.zip), dv = !!DVT[s.type], acc = accState();
  const fault = [['The other driver', 'other']].concat(st && st.um !== 'none' ? [['The other driver, and they had no insurance', 'unins']] : []).concat(st && st.um !== 'none' && UNDER_OK[st.code] ? [['The other driver, without enough insurance', 'under']] : []).concat(acc && CONTRIB[acc.code] ? [['Partly me, partly the other driver', 'partly']] : []).concat([['Me', 'me'], ['Not decided yet', 'open']]);
  const qs = [{ id: 'type' }, { id: 'zip', title: 'What ZIP code is the car insured at?', sub: 'Your policy’s state decides what your own coverage includes.' }];
  if (dv) qs.push({ id: 'acc', title: 'Which state was the accident in?', sub: 'That state’s law sets the deadline and the rules for a claim against the other driver.' });
  // The date the value is as of (Kevin, Dec 18 2026: "clients should set the date in the portal").
  if (ASOF[s.type]) qs.push({ id: 'asof', title: ASOF[s.type][0], sub: ASOF[s.type][1], label: ASOF[s.type][2] });
  qs.push({ id: 'vehicle' });
  // The value comes before the details screen (Kevin, Dec 19 2026: "make sure that proceed screen is after they've seen the valuation"):
  // a total loss sees it against the insurer's value; an estate, divorce, bank or donation appraisal sees our MarketTrue Market Value.
  if (s.type === 'tl' || acvLive(s)) qs.push({ id: 'expect' });
  if (dv) qs.push({ id: 'fault', title: 'Who was at fault?', sub: 'Diminished value is claimed from the at-fault driver’s insurer' + (st && st.um !== 'none' ? ', or your own ' + (UNDER_OK[st.code] ? 'uninsured or underinsured' : 'uninsured') + ' motorist coverage in ' + st.n + '.' : '.'), opts: fault },
    { id: 'date', title: 'When was the accident?', sub: acc ? 'In ' + acc.n + ', you generally have ' + acc.dl + ' years from the accident to file suit if the claim isn’t resolved. The insurer may close the claim sooner, so it’s best to start early.' : '' },
    { id: 'prior', title: 'Any earlier accident with structural damage?', sub: 'Before this one: damage to the frame, unibody or other structure. We’ll verify the vehicle’s accident history.', opts: [['No earlier accidents', 'n'], ['An earlier minor accident, no structural damage', 'minor'], ['Yes, an earlier accident with structural damage', 'y'], ['Not sure', 'u']] },
    { id: 'lease', title: 'Is the car leased?', sub: '', opts: [['No', 'n'], ['Yes, it’s leased', 'y']] },
    { id: 'repair', title: 'Has it been repaired?', sub: 'Diminished value is measured after the repairs are finished.', opts: [['Yes, repairs are done', 'done'], ['Being repaired now', 'now'], ['Not yet', 'not']] });
  const ncAcc = !!(acc && acc.code === 'NC');
  // North Carolina accidents: the pick stays dv and the server makes it the North Carolina appraisal (see shownType); self-service
  // is offered there only after we confirm it doesn't qualify (done from the office, not here). Every other state is
  // self-service. Full service is no longer offered to anyone new (Kevin, Dec 6 2026).
  if (ncAcc && s.type === 'dvself') { s.type = 'dv'; if (s.labels) delete s.labels.service; }
  if (acc && !ncAcc && s.type === 'dv') { s.type = 'dvself'; s.labels = s.labels || {}; s.labels.service = 'You handle the insurer: $299, with our appraisal, a demand letter and a claim guide'; }
  qs.push({ id: 'summary' });
  return qs;
}
const STOP = {
  noCert: (st) => [st.n + ': certified appraisals unavailable', 'We can’t provide certified appraisals in ' + st.n + '.', true],
  noDV: (st) => ['Diminished value unavailable in ' + st.n, 'We don’t offer diminished value claims in ' + st.n + '.', true],
  ncOnly: () => ['North Carolina only', 'This appraisal option is for accidents in North Carolina. Choose “Diminished value” instead.', false],
  partly: (st) => ['Partly at fault', st.n + ' doesn’t allow a claim against the other driver when you were even partly at fault for the accident.', false],
  me: () => ['You were at fault', 'Diminished value is paid by the at-fault driver’s insurer, so there’s no claim when you were at fault.', false],
  open: () => ['Fault isn’t decided yet', 'Diminished value is claimed once the other driver is found at fault. Come back as soon as their insurer accepts fault.', false],
  late: (st) => ['Past the deadline', 'In ' + st.n + ', the general deadline to file suit for property damage is ' + st.dl + ' years from the accident, and that time has passed.', false],
  age: () => ['The car is over 10 years old', 'Our diminished value appraisals are for vehicles 10 model years old or newer.', false],
  miles: () => ['Over 100,000 miles', 'Our diminished value appraisals are for vehicles under 100,000 miles.', false],
  // (Kevin, Dec 17 2026: "For diminished value the repairs need to be finished"; "they cannot start with it unfinished")
  repair: () => ['The repairs need to be finished first', 'Diminished value is measured after the repairs are finished. Come back when the repair is complete and you have the final repair bill.', false],
  prior: () => ['An earlier structural accident', 'Our diminished value appraisals are for vehicles with no earlier structural damage. We verify the accident history on every claim.', false],
  exotic: () => ['An exotic or collector vehicle', 'Exotic and collector vehicles sell in a market of their own, so our diminished value appraisal isn’t the right fit. Our classic and exotic car appraisals value these vehicles.', false]
};
// What they can do instead, for each reason a claim doesn't qualify: [label, action].
const ALT = {
  noCert: [], noDV: [], ncOnly: [['Choose diminished value instead', () => { S.setup.type = 'dv'; S.setup.labels = { type: 'Diminished value' }; S.setup.i = 1; S.setup.dir = ''; renderSetup(); }]],
  exotic: [['Start an exotic car appraisal', () => startSetup('exotic', { vin: S.setup.vehicle.vin, miles: S.setup.vehicle.mileage, vehicle: S.setup.vehicle.desc, zip: S.setup.zip })]],
  partly: [['See our other appraisals', () => startSetup('')]], me: [['See our other appraisals', () => startSetup('')]], open: [['See our other appraisals', () => startSetup('')]],
  late: [['See our other appraisals', () => startSetup('')]], age: [['See our other appraisals', () => startSetup('')]], miles: [['See our other appraisals', () => startSetup('')]], prior: [['See our other appraisals', () => startSetup('')]], repair: []
};
// Where the person is in the claim setup, told to the office app (its lib/setup-steps.js), so an account that never becomes
// a claim says where it stopped. Never waited for; a failure changes nothing here.
let STEP_LAST = '';
function stepNote(step, stop) {
  try { if (!S.token || SRV !== 'office' || VIEW) return; const k = step + '|' + (stop || ''); if (k === STEP_LAST) return; STEP_LAST = k;
    send({ action: 'p2_step', token: S.token, step, type: (S.setup && S.setup.type) || '', stop: stop || '' }).catch(() => {}); } catch (e) {}
}
function stopScreen(code) {
  try { stepNote((questions()[S.setup.i] || {}).id || 'type', code); } catch (e) {}
  const st = (code === 'late' || code === 'partly' || (code === 'noDV' && accState() && accState().noDV) ? accState() : zipState(S.setup.zip)) || { n: '' }, x = (STOP[code] || (() => ['Not available', 'This claim doesn’t qualify. Call us and we’ll talk it through.', false]))(st);
  view(`<div class="swipe top-gap"><h1 class="h">${esc(x[0])}</h1><p class="lead">${esc(x[1])}${x[2] ? ' Our MarketTrue non-certified appraisals are still available there: an instant report you can use with the insurer.' : ''}</p>
  <h2 class="h2 mt">What you can do instead</h2>
  <div class="stack">${x[2] ? `<a class="btn red" href="https://www.estimateconsultants.com/total-loss-valuation-report.html">Get a MarketTrue non-certified appraisal ${ARROW}</a>` : ''}
  ${(ALT[code] || []).map((a, i) => `<button class="btn ${x[2] || i ? 'ghost' : 'red'}" type="button" data-alt="${i}">${esc(a[0])}${x[2] || i ? '' : ' ' + ARROW}</button>`).join('')}
  <button class="btn ghost" type="button" id="bk">Change an answer</button></div>
  <p class="small muted mt">Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p></div>`);
  app.querySelectorAll('[data-alt]').forEach((b) => { b.onclick = () => ALT[code][+b.dataset.alt][1](); });
  $('bk').onclick = () => { S.setup.dir = 'rev'; renderSetup(); };
}
// Leased cars: the leasing company may own the diminished value claim. Not a stop, just a heads-up.
function leaseNote() {
  view(`<div class="swipe top-gap"><h1 class="h">Check your lease first</h1>
  <p class="lead">On a leased car, the leasing company may own the diminished value claim, since they own the car. Your lease or the leasing company can tell you who can file it. We can still do your appraisal either way.</p>
  <div class="stack mt"><button class="btn red" type="button" id="go">Continue ${ARROW}</button><button class="btn ghost" type="button" id="bk">Change my answer</button></div></div>`, false, Math.round((S.setup.i + 1) / questions().length * 100));
  $('go').onclick = () => { S.setup.i++; S.setup.dir = ''; renderSetup(); };
  $('bk').onclick = () => { S.setup.dir = 'rev'; renderSetup(); };
}
function stopFor(id, v) {
  const s = S.setup, st = zipState(s.zip);
  if (id === 'zip') { if (st.noCert) return 'noCert'; if (DVT[s.type] && st.noDV) return 'noDV'; }
  if (id === 'acc') { const a = accState(); if (a.noDV) return 'noDV'; if (s.type === 'ncdv' && a.code !== 'NC') return 'ncOnly'; }
  if (id === 'fault' && (v === 'me' || (v === 'open' && (accState() || {}).code === 'NC') || v === 'partly')) return v;   // (not decided yet: they go on, as on the website; North Carolina needs the other insurer's offer first)
  if (id === 'date') { const y = (Date.now() - Date.parse(v + 'T12:00:00')) / 31557600000; if (y > accState().dl) return 'late'; }
  if (id === 'age' && v === 'n') return 'age';
  if (id === 'miles' && v === 'n') return 'miles';
  if (id === 'prior' && v === 'y') return 'prior';
  if (id === 'repair' && (v === 'now' || v === 'not')) return 'repair';
  return '';
}
function answer(id, v, label) {
  const s = S.setup;
  s.a[id] = v; s.labels = s.labels || {}; s.labels[id] = label || v;
  const stop = stopFor(id, v); if (stop) return stopScreen(stop);
  if (id === 'lease' && v === 'y') return leaseNote();
  s.i++; s.dir = ''; renderSetup();
}
// Setup answers are saved on this device as they go, so a closed tab or lost signal doesn't restart the questions (7 days).
const setupSave = { put() { try { if (S.setup && S.account) localStorage.setItem('ec_setup', JSON.stringify({ e: S.account.email, t: Date.now(), s: S.setup })); } catch (e) {} },
  get() { try { const o = JSON.parse(localStorage.getItem('ec_setup') || 'null'); return o && S.account && o.e === S.account.email && Date.now() - o.t < 7 * 864e5 ? o.s : null; } catch (e) { return null; } },
  del() { try { localStorage.removeItem('ec_setup'); } catch (e) {} } };
function renderSetup() {
  const s = S.setup, qs = questions(); if (s.i >= qs.length) s.i = qs.length - 1;
  if (s.i > 0) setupSave.put();
  const q = qs[s.i], n = qs.length, pos = s.i + 1;
  stepNote(q.id);
  const bar = `<div class="backrow"><button class="back" type="button" id="bk">${BACK}Back</button><span class="cnt">${pos} of ${n}</span></div>`;
  // Once the vehicle is known, the screens after it carry its photo header (Kevin, Dec 19 2026: "it should also have the photo of the
  // vehicle on all those pages too so it looks more presentable"): the same model from Wikimedia Commons, or our cover photo.
  const carTop = s.vehicle && s.vehicle.desc && qs.findIndex((x) => x.id === 'vehicle') >= 0 && s.i > qs.findIndex((x) => x.id === 'vehicle');
  const wrap = (inner) => { view(bar + `<div class="swipe ${s.dir}" style="padding-top:14px">${carTop ? setupHero(s) : ''}${inner}</div>`, false, Math.round(pos / n * 100)); if (carTop) carPhoto({ vehicle: s.vehicle.desc }, true); };
  if (q.id === 'type') {
    const big = { dv: ['It was repaired', 'demo-car'], tl: ['The offer looks low', 'demo-truck'] };
    const card = (t) => `<button class="tcard" type="button" data-t="${t[0]}"><span class="car" aria-hidden="true"><i class="sh"></i><img class="cutimg" src="/images/${big[t[0]][1]}.webp" alt=""></span><span class="tt"><b class="nm">${esc(t[1])}</b><small>${big[t[0]][0]}</small></span><i class="go">${CHEV}</i></button>`;
    const tile = (t) => `<button class="tile" type="button" data-t="${t[0]}">${ic(IC[t[0]] ? t[0] : 'car', 27)}<span class="nm">${esc(t[1])}</span></button>`;
    wrap(`<h1 class="h">What’s the appraisal for?</h1>
    <div class="tcards">${TYPES.filter((t) => big[t[0]]).map(card).join('')}</div><div class="tiles">${TYPES.filter((t) => !big[t[0]]).map(tile).join('')}</div>
    ${codeRow()}<div class="list mt"><button class="li" type="button" id="vl"><span class="icb">${ic('gauge')}</span><span class="bd"><span class="nm" style="font-weight:600">See your appraised value</span></span>${CHEV}</button></div><p class="small muted" style="margin-top:16px;text-align:center">Ford F-150 photo: MercurySable99, Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></p>`); wireCode(); $('vl').onclick = values;
    if (S.token && !VIEW) tabs('new');
    app.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { s.type = b.dataset.t; s.labels = { type: b.querySelector('.nm').textContent }; s.i = 1; s.dir = ''; renderSetup(); }; });
  } else if (q.id === 'zip' && s.preZip && !s.zipShown && s.dir !== 'rev') {
    s.zipShown = 1; const st0 = zipState(s.zip); return answer('zip', s.zip, s.zip + ', ' + st0.n);
  } else if (q.id === 'acc' && s.preAcc && !s.accShown && s.dir !== 'rev') {
    s.accShown = 1; return answer('acc', s.acc, STATES[s.acc].n);
  } else if (q.id === 'zip') {
    wrap(`<h1 class="h">${esc(q.title)}</h1><p class="lead">${esc(q.sub)}</p>
    <form id="f" class="mt" novalidate><label class="f" for="z">ZIP code</label><input class="in zip" id="z" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${esc(s.zip)}" autofocus>
    <p class="hint" id="zp"></p><button class="btn red mt" type="submit">Continue ${ARROW}</button></form>`);
    const show = () => { const st = zipState($('z').value); $('zp').textContent = st ? st.n : 'Enter the 5-digit ZIP code'; $('zp').className = 'hint' + (st ? ' ok' : ''); };
    $('z').oninput = () => { $('z').value = $('z').value.replace(/\D/g, '').slice(0, 5); show(); if ($('z').value.length === 5) zipExact($('z').value).then(() => { if ($('zp')) show(); }); }; show();
    $('f').onsubmit = async (e) => { e.preventDefault(); await zipExact($('z').value); const st = zipState($('z').value); if (!st) return toast('Enter a valid 5-digit ZIP code.'); if (s.zip !== $('z').value) delete s.acc; s.zip = $('z').value; answer('zip', s.zip, s.zip + ', ' + st.n); };
  } else if (q.id === 'acc') {
    const cur = s.acc || (zipState(s.zip) || {}).code || '';
    wrap(`<h1 class="h">${esc(q.title)}</h1><p class="lead">${esc(q.sub)}</p>
    <form id="f" class="mt" novalidate><label class="f" for="as">State</label><select class="in" id="as" autofocus>${Object.keys(STATES).sort((a, b) => STATES[a].n.localeCompare(STATES[b].n)).map((c) => `<option value="${c}"${c === cur ? ' selected' : ''}>${esc(STATES[c].n)}</option>`).join('')}</select>
    <button class="btn red mt" type="submit">Continue ${ARROW}</button></form>`);
    $('f').onsubmit = (e) => { e.preventDefault(); s.acc = $('as').value; answer('acc', s.acc, STATES[s.acc].n); };
  } else if (q.id === 'date' || q.id === 'asof') {
    const today = new Date().toISOString().slice(0, 10), acc = q.id === 'date';
    wrap(`<h1 class="h">${esc(q.title)}</h1><p class="lead">${esc(q.sub)}</p>
    <form id="f" class="mt" novalidate><label class="f" for="dt">${esc(acc ? 'Date of the accident' : q.label)}</label><input class="in" id="dt" type="date" max="${today}" value="${esc(s.a[q.id] || '')}" autofocus>
    <button class="btn red mt" type="submit">Continue ${ARROW}</button></form>`);
    $('f').onsubmit = (e) => { e.preventDefault(); const v = $('dt').value; if (!v || v > today) return toast(acc ? 'Pick the date of the accident.' : 'Pick the date.'); answer(q.id, v, v.slice(5, 7) + '/' + v.slice(8) + '/' + v.slice(0, 4)); };
  } else if (q.opts) {
    wrap(`<h1 class="h">${esc(q.title)}</h1>${q.sub ? `<p class="lead">${esc(q.sub)}</p>` : ''}
    <div class="list mt">${q.opts.map((o) => `<button class="li opt" type="button" data-v="${o[1]}"><span class="rad" aria-hidden="true"></span><span class="bd">${esc(o[0])}</span></button>`).join('')}</div>`);
    app.querySelectorAll('.opt').forEach((b) => { b.onclick = () => answer(q.id, b.dataset.v, b.querySelector('.bd').textContent); });
  } else if (q.id === 'vehicle') {
    const v = s.vehicle, ser = !!SERIAL_OK[s.type];
    const serHint = s.type === 'classic' || s.type === 'custom' ? '(17 characters, or the serial number on vehicles built before 1981)' : s.type === 'equip' ? '(on the frame or the serial number plate)' : '(on the registration, title or frame plate)';
    if (v.year && v.mileage && s.dir !== 'rev' && !s.vehShown) { s.vehShown = 1; const why = vehicleStop(); if (why) return stopScreen(why); s.i++; return renderSetup(); }
    wrap(`<h1 class="h">Your vehicle</h1><p class="lead">${ser ? 'A 17-character VIN tells us the year, make and model. With a serial number, enter them below.' : 'The VIN tells us the year, make and model.'}</p>
    <form id="f" class="mt stack" novalidate>
    <div><label class="f" for="vin">${ser ? 'VIN or serial number' : 'VIN'} <span class="muted">${ser ? serHint : '(17 characters, on the registration, the driver’s door or the insurance company’s paperwork)'}</span></label><input class="in" id="vin" maxlength="17" autocapitalize="characters" value="${esc(v.vin)}" autofocus style="text-transform:uppercase;letter-spacing:.06em"></div>
    <p class="hint" id="vd" style="margin:-4px 0 0">${esc(v.desc ? v.desc : '')}</p>
    ${'BarcodeDetector' in window ? '<div><label class="upbtn" for="vscan">Scan the VIN barcode</label><input type="file" id="vscan" accept="image/*" capture="environment" hidden><p class="hint" style="margin-top:6px">On the driver’s door frame or the registration.</p></div>' : ''}
    <div id="vman" class="stack"${v.manual ? '' : ' hidden'}><p class="meta" style="margin:0">${ser ? 'Enter the year, make and model. We’ll check them by hand.' : 'We couldn’t read that VIN. Enter the year, make and model, and we’ll check the VIN by hand.'}</p>
      <div class="grid3"><div><label class="f" for="vy">Year</label><input class="in" id="vy" inputmode="numeric" maxlength="4" value="${esc(v.manual ? v.year : '')}"></div><div><label class="f" for="vmk">Make</label><input class="in" id="vmk" value="${esc(v.manual ? v.make : '')}"></div><div><label class="f" for="vmd">Model</label><input class="in" id="vmd" value="${esc(v.manual ? v.model : '')}"></div></div></div>
    <div><label class="f" for="mi">Exact mileage</label><input class="in" id="mi" inputmode="numeric" value="${esc(v.mileage)}"><p class="hint" style="margin-top:6px">${DVT[s.type] ? 'The exact number, not rounded. It’s on your repair estimate.' : s.type === 'tl' ? 'The exact number, not rounded. It’s on the insurer’s valuation report.' : 'The exact number on the odometer, not rounded.'}</p></div>
    <button class="btn red" type="submit">Continue ${ARROW}</button></form>`);
    const decode = async () => {
      const vin = $('vin').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('vin').value = vin;
      if (vin.length !== 17) { $('vd').textContent = ''; if (ser && vin.length >= 5) { if (!v.manual) v.year = ''; $('vman').hidden = false; } return; }   // a serial number: no VIN lookup
      $('vd').innerHTML = '<span class="sp" style="width:14px;height:14px;border-width:2px;vertical-align:-2px"></span> Looking it up…';
      try {
        const j = await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/' + vin + '?format=json').then((r) => r.json()), x = (j.Results || [])[0] || {};
        if (x.ModelYear && x.Make) { Object.assign(v, { vin, year: x.ModelYear, make: titleCase(x.Make), model: x.Model || '', trim: x.Trim || '', manual: false }); v.desc = [v.year, v.make, v.model, v.trim].filter(Boolean).join(' '); $('vd').textContent = v.desc; $('vd').className = 'hint ok'; }
        else { $('vd').textContent = 'We couldn’t look up that VIN. Check it, or enter the year, make and model below.'; $('vd').className = 'hint'; $('vman').hidden = false; v.year = ''; }
      } catch (e) { $('vd').textContent = 'The VIN lookup isn’t answering. Enter the year, make and model below.'; $('vman').hidden = false; }
    };
    if ($('vscan')) $('vscan').onchange = async () => { const fl = $('vscan').files[0]; $('vscan').value = ''; if (!fl) return;
      try { const bmp = await createImageBitmap(fl), codes = await new window.BarcodeDetector({ formats: ['code_39', 'code_128', 'data_matrix', 'qr_code', 'pdf417'] }).detect(bmp);
        const hit = codes.map((c) => String(c.rawValue || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^I(?=[A-HJ-NPR-Z0-9]{17}$)/, '')).find((x) => /^[A-HJ-NPR-Z0-9]{17}$/.test(x));
        if (hit) { $('vin').value = hit; decode(); } else toast('We couldn’t read a VIN barcode in that photo. Type the VIN instead.'); } catch (e) { toast('We couldn’t read that photo. Type the VIN instead.'); } };
    $('vin').oninput = () => { if ($('vin').value.replace(/[^A-Za-z0-9]/g, '').length === 17) decode(); };
    if (ser) $('vin').onchange = () => { if ($('vin').value.replace(/[^A-Za-z0-9]/g, '').length !== 17) decode(); };   // a serial number: ask for the year, make and model once they leave the box
    if (v.vin && !v.year) decode();
    $('f').onsubmit = (e) => { e.preventDefault(); v.vin = $('vin').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); v.mileage = $('mi').value.replace(/[^\d]/g, '');
      const serial = v.vin.length !== 17;
      if (serial && !ser) return toast('Enter the 17-character VIN.');
      if (serial && (v.vin.length < 5)) return toast('Enter the 17-character VIN or the serial number.');
      if (serial) { v.year = ''; if ($('vman').hidden) { $('vman').hidden = false; return toast('Enter the year, make and model.'); } }
      if (!v.year && !$('vman').hidden) { const y = $('vy').value.replace(/\D/g, ''), mk = $('vmk').value.trim(), md = $('vmd').value.trim();
        if (!/^(19|20)\d\d$/.test(y) || !mk || !md) return toast('Enter the year, make and model.');
        Object.assign(v, { year: y, make: titleCase(mk), model: md, trim: '', manual: true }); v.desc = [y, v.make, md].join(' '); }
      if (!v.year) return toast('Check the VIN, or enter the year, make and model.'); if (!v.mileage) return toast('Enter the exact mileage.');
      if (serial && s.type === 'classic' && Number(v.year) >= 1981) return toast('Vehicles built in 1981 or later have a 17-character VIN. Enter the VIN.');
      const why = vehicleStop(); if (why) return stopScreen(why);
      s.i++; s.dir = ''; renderSetup(); };
  } else if (q.id === 'expect') {
    const v = s.vehicle, x = s.expect || {};
    const next = () => { s.i++; s.dir = ''; renderSetup(); };
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(String(v.vin || '').toUpperCase()) || !v.mileage || !zipState(s.zip)) return s.dir === 'rev' ? (s.i--, renderSetup()) : next();   // nothing to look up with
    const acv = s.type !== 'tl';
    if (x.none) {   // the tool couldn't value it: our appraiser can, in the certified appraisal (Kevin, Dec 19 2026)
      wrap(`<h1 class="h">We couldn’t pull an automatic value</h1><p class="lead">${esc(v.desc || 'Your vehicle')}</p><p class="upd">That happens with some vehicles, for example when there aren’t enough matching cars for sale near you. Our appraiser can value it by hand in your certified appraisal.</p>
      <button class="btn red mt" type="button" id="go">Continue with a certified appraisal ${ARROW}</button><p class="mt" style="margin-bottom:0"><button class="link" type="button" id="again">Check the VIN, mileage or ZIP</button></p>`);
      $('go').onclick = next; $('again').onclick = () => { s.expect = acv ? null : { offer: x.offer }; s.i = questions().findIndex((y) => y.id === 'vehicle'); s.dir = 'rev'; renderSetup(); };
    } else if (x.value && acv) {
      wrap(`<h1 class="h">Our MarketTrue Market Value</h1><p class="lead">${esc(v.desc || 'Your vehicle')}</p>${acvHtml(x)}
      <button class="btn red mt" type="button" id="go">Continue ${ARROW}</button>`);
      $('go').onclick = next;
    } else if (x.value) {
      wrap(`<h1 class="h">${settleRange(x.offer, x.value) ? 'Your values' : 'Our MarketTrue Market Value'}</h1><p class="lead">${esc(v.desc || 'Your vehicle')}</p>${expectHtml(x)}
      <button class="btn red mt" type="button" id="go">Continue ${ARROW}</button><p class="mt" style="margin-bottom:0"><button class="link" type="button" id="again">Change the insurer’s value</button></p>`);
      $('go').onclick = next; $('again').onclick = () => { s.expect = { offer: x.offer }; renderSetup(); };
    } else if (x.run || acv) {
      const src = MT_EMBED + '?portal=1&vin=' + encodeURIComponent(String(v.vin).toUpperCase()) + '&miles=' + encodeURIComponent(v.mileage) + '&zip=' + encodeURIComponent(s.zip) + '&offer=' + encodeURIComponent(acv ? '' : x.offer);
      wrap(`<h1 class="h">Our MarketTrue Market Value for your car</h1><p class="lead">From matching cars sold and for sale near you. It usually takes about a minute.</p>
      <iframe id="mtf" title="MarketTrue Market Value" src="${esc(src)}" style="width:100%;height:520px;border:0;border-radius:12px;margin-top:14px;background:transparent" loading="eager"></iframe>
      <p class="mt" style="margin-bottom:0"><button class="link" type="button" id="skip">Continue without it</button></p>`);
      const onMsg = (e) => {
        if (e.origin !== 'https://www.estimateconsultants.com' || !e.data) return;
        const f = $('mtf'); if (!f) return window.removeEventListener('message', onMsg);
        if (e.data.type === 'ec-mt-height' && e.data.height > 200) f.style.height = Math.min(1400, e.data.height + 8) + 'px';
        if (e.data.type === 'ec-mt-certified') { window.removeEventListener('message', onMsg); return next(); }   // we already wrote a certified appraisal for this vehicle: no new value is run
        if (e.data.type === 'ec-mt-none') { window.removeEventListener('message', onMsg); s.expect = { offer: x.offer, none: 1 }; setupSave.put(); return renderSetup(); }
        if (e.data.type === 'ec-mt-value' && e.data.value > 0) { window.removeEventListener('message', onMsg); s.expect = { offer: x.offer, value: Math.round(e.data.value), id: String(e.data.id || ''), key: String(e.data.key || '') }; setupSave.put(); renderSetup(); }
      };
      window.addEventListener('message', onMsg);
      $('skip').onclick = () => { window.removeEventListener('message', onMsg); s.expect = { offer: x.offer }; next(); };
    } else {
      wrap(`<h1 class="h">See where we’d expect it to settle</h1><p class="lead">With no commitment, see our MarketTrue Market Value for your car and where an appraisal clause claim like yours usually ends up.</p>
      <form id="f" class="mt" novalidate><label class="f" for="ov">The insurer’s value for your car</label><input class="in" id="ov" inputmode="numeric" autocomplete="off" placeholder="Before tax and fees" value="${x.offer ? esc(x.offer) : ''}" autofocus>
      <p class="hint">The vehicle value on their report or offer, before sales tax, fees and your deductible.</p><button class="btn red mt" type="submit">Show me ${ARROW}</button></form>
      <p class="mt" style="margin-bottom:0"><button class="link" type="button" id="skip">Skip this</button></p>`);
      $('f').onsubmit = (e) => { e.preventDefault(); const o = Math.round(Number(String($('ov').value).replace(/[^0-9.]/g, '')) || 0); if (o < 500 || o > 1000000) return toast('Enter the insurer’s value for the car.'); s.expect = { offer: o, run: 1 }; s.dir = ''; renderSetup(); };
      $('skip').onclick = next;
    }
  } else if (q.id === 'summary') {
    const st = zipState(s.zip), L = s.labels || {}, a = S.account || {};
    const askMe = !a.name || !a.phone;
    const rows = [['Name', askMe ? '' : a.name], ['Email', a.email], ['Phone', askMe ? '' : fmtPhone(a.phone)], ['Vehicle', s.vehicle.desc], [String(s.vehicle.vin || '').length === 17 ? 'VIN' : 'Serial number', s.vehicle.vin], ['Mileage', Number(s.vehicle.mileage).toLocaleString('en-US')]]
      .concat([['service', 'Service'], ['zip', 'Insured at'], ['acc', 'Accident in'], ['fault', 'At fault'], ['asof', 'Value as of'], ['date', 'Accident date'], ['prior', 'Earlier accident'], ['lease', 'Leased'], ['repair', 'Repairs']].filter((x) => L[x[0]]).map((x) => [x[1], L[x[0]]])).filter((r) => r[1]);
    // "an estate…", "an IRS donation…", "an RV…", "a total loss…": lower-case the first word unless it's an abbreviation (IRS, RV) or North Carolina.
    const aName = (n) => { const ab = /^[A-Z]{2}/.test(n), w = ab || /^North Carolina/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); return ((ab ? /^[AEFHILMNORSX]/ : /^[aeiou]/i).test(w) ? 'an ' : 'a ') + w; };
    const t = shownType(s);
    // The checklist before signing (office lib/checklist.js): the service's list, every item ticked before "Set up my
    // claim". Asked of the office for this service; the current app (Apps Script) has none.
    const ckKey = s.type + '|' + (DVT[s.type] && accState() ? accState().code : '');
    if (SRV === 'office' && (!s.ck || s.ck.key !== ckKey || !CK_HERE.has(s.ck))) {   // asked again after a reload: the list may have changed
      s.ck = { key: ckKey, loading: true, list: null, ticked: [] }; CK_HERE.add(s.ck);
      call('p2_checklist', { setup: { type: s.type, accState: DVT[s.type] && accState() ? accState().code : '' } })
        .then((j) => { s.ck = { key: ckKey, list: j && j.ok ? j.checklist || null : null, failed: !(j && j.ok), ticked: [] }; CK_HERE.add(s.ck); })
        .catch(() => { s.ck = { key: ckKey, list: null, failed: true, ticked: [] }; CK_HERE.add(s.ck); })
        .then(() => { if (S.setup === s && questions()[s.i] && questions()[s.i].id === 'summary') renderSetup(); });
    }
    const ck = SRV === 'office' ? s.ck : null, ckList = ck && ck.list, ckAll = () => !ck || (!ck.loading && !ck.failed && (!ckList || ckList.items.every((x) => ck.ticked.indexOf(x.id) >= 0)));
    const ckHtml = !ck ? '' : ck.loading ? '<div class="ckl mt"><span class="sp" style="width:18px;height:18px;border-width:2px"></span></div>'
      : ck.failed ? '<div class="ckl mt"><p class="meta">Couldn’t load the checklist. Check your connection and try again.</p><button class="btn ghost sm" type="button" id="ckr">Try again</button></div>'
      : !ckList ? '' : `<section class="ckl mt"><h2 class="h2">Quick check</h2><p class="meta">Tick each one that’s true for you.</p>
      <div class="ckl-list">${ckList.items.map((x) => `<label class="ckl-i"><input type="checkbox" data-ck="${esc(x.id)}"${ck.ticked.indexOf(x.id) >= 0 ? ' checked' : ''}><span>${esc(x.text)}</span></label>`).join('')}</div>
      ${ckList.note ? `<p class="meta mt-s">${esc(ckList.note)}</p>` : ''}<p class="meta mt-s">Not sure about one of these? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a></p></section>`;
    const name = t === 'ncdv' ? 'North Carolina diminished value appraisal' : t === 'dvself' ? 'Diminished value appraisal' : (L.type || '') + ' appraisal';
    wrap(`<h1 class="h">Check your details</h1><p class="lead">${CLAIM_T(s.type) ? '<span class="ok">Your claim qualifies</span> for ' + esc(aName(name)) + '.' : 'You’re set for ' + esc(aName(name)) + '.'}</p>
    <dl class="list sum mt">${rows.map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
    ${ACV_T[s.type] && s.expect && s.expect.value ? '<h2 class="h2 mt">Our MarketTrue Market Value</h2>' + acvHtml(s.expect) : ''}
    ${s.type === 'tl' && s.expect && s.expect.value ? '<h2 class="h2 mt">' + (settleRange(s.expect.offer, s.expect.value) ? 'Your values' : 'Our MarketTrue Market Value') + '</h2>' + expectHtml(s.expect) : ''}
    ${t === 'dvself' ? '<details class="fold exp mt"><summary>What to expect</summary><div class="foldin">' + selfExpectHtml(accState() && accState().code, false) + '</div></details>' : ''}
    ${priceHtml(t, !!s.vr)}
    <div class="mt"><label class="f" for="fnd">How did you find us?</label><select class="in" id="fnd">${FOUND.map((o) => `<option value="${o[0]}"${o[0] === (s.found || '') ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>
    ${DVT[s.type] ? '<p class="note mt-s">Insurers often offer much less than the full diminished value at first. We’ll give you our honest estimate of where it may settle once we’ve done the appraisal.</p>' : ''}
    ${DVT[s.type] && s.a.fault === 'open' ? '<p class="note mt-s">Diminished value is claimed from the other driver’s insurer once they are found at fault.</p>' : ''}
    ${DVT[s.type] && st && st.code === 'MD' && /unins|under/.test(s.a.fault || '') ? '<p class="note mt-s">Maryland: the state insurance department says uninsured and underinsured motorist coverage must pay diminished value, and insurers can’t exclude it (Bulletin 24-8, April 2024).</p>' : ''}
    ${accState() && accState().ncAppraisal && DVT[s.type] ? '<details class="more1"><summary>North Carolina appraisal: how it works</summary><p class="note mt-s">North Carolina: if the other driver’s fault isn’t in dispute and their insurer’s number is more than $2,000 from ours (or 25% of the car’s value, if that’s less), state law lets either side demand an appraisal. Each side names a licensed appraiser; if they can’t agree, an umpire decides between the two numbers, and either side can reject that decision within 15 days. We’ll show you this option if the offer comes in that far apart.</p></details>' : ''}
    ${DVT[s.type] && RULES_CHECKED ? `<p class="meta mt-s">State rules last checked ${esc(new Date(RULES_CHECKED + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }))}. General information, not legal advice.</p>` : ''}
    ${askMe ? `<section class="mt"><h2 class="h2">Your name and phone</h2><p class="meta">These go on your claim file.</p>
    <div class="stack mt-s"><div><label class="f" for="nm">Full name</label><input class="in" id="nm" autocomplete="name" value="${esc(a.name || (S.inv && S.inv.name) || S.gname || '')}"></div>
    <div><label class="f" for="phn">Phone</label><input class="in" id="phn" type="tel" autocomplete="tel" inputmode="tel" value="${esc(a.phone || (S.inv && S.inv.phone) || S.gphone || '')}"></div></div></section>` : ''}
    ${ckHtml}
    <div class="stack mt"><button class="btn red" type="button" id="ok"${ckAll() ? '' : ' disabled'}>${CLAIM_T(s.type) ? 'Set up my claim' : 'Set up my appraisal'} ${ARROW}</button><button class="btn ghost" type="button" id="ch">Change something</button></div><p class="err" id="er"></p>`);
    $('fnd').onchange = () => { s.found = $('fnd').value; setupSave.put(); };
    app.querySelectorAll('[data-ck]').forEach((b) => { b.onchange = () => { const id = b.dataset.ck; ck.ticked = ck.ticked.filter((x) => x !== id).concat(b.checked ? [id] : []); $('ok').disabled = !ckAll(); }; });
    if ($('ckr')) $('ckr').onclick = () => { s.ck = null; renderSetup(); };
    $('ch').onclick = () => { s.i = 1; s.dir = 'rev'; renderSetup(); };
    $('ok').onclick = async () => {
      const b = $('ok');
      if (askMe) {   // the name and phone first (the claim is filed under them), saved before the progress screen
        if (!ckAll()) return;
        busy(b, true); $('er').textContent = '';
        let pj = null; try { pj = await call('p2_profile', { name: $('nm').value, phone: $('phn').value, first: FIRST, run: RUN }); } catch (e) {}
        busy(b, false);
        if (!pj || !pj.ok) { $('er').textContent = (pj && pj.message) || 'Couldn’t save your name and phone. Try again.'; $('nm').focus(); return; }
        S.account = pj.account; snap.save();
      }
      busy(b, true); const keep = app.innerHTML; const pg = setupProgress();
      try {
        if (!ckAll()) { busy(b, false); pg.stop(); return; }
        const j = await call('p2_setup', Object.assign({ setup: { type: s.type, zip: s.zip, answers: s.a, vehicle: s.vehicle, vr: s.vr || '', expect: s.expect && s.expect.value ? { offer: s.expect.offer, value: s.expect.value, id: s.expect.id || '' } : s.expect && s.expect.none ? { none: true } : null, accState: DVT[s.type] ? accState().code : '', inv: s.inv || '', found: $('fnd') ? $('fnd').value : (s.found || ''), first: FIRST }, msclkid: CLK },
          ck ? { checks: { version: ckList ? ckList.version : '', ids: ck.ticked.slice() } } : {}, PFIRM ? { firm: PFIRM } : {}));
        if (!j.ok) { pg.stop(); if (j.reason === 'qualify') return stopScreen(j.why); if (j.reason === 'checklist' && ck) { s.ck = { key: ckKey, list: j.checklist || null, ticked: [] }; CK_HERE.add(s.ck); } renderSetup(); toast(j.message || 'Couldn’t save your claim. Try again.'); return; }
        await pg.done(); S.files = j.files || S.files; S.setup = null; setupSave.del(); S.justSetUp = true; snap.save(); if (!j.existing && window.ecAdLead) window.ecAdLead('portal ' + (s.type || '')); toast(j.existing ? 'This vehicle already has a file. Here it is.' : CLAIM_T(s.type) ? 'Your claim is set up.' : 'Your appraisal is set up.'); claim(j.fileId);
      } catch (e) { pg.stop(); renderSetup(); toast('Couldn’t save your claim. Check your connection and try again.'); }
    };
  }
  $('bk').onclick = () => { if (s.i <= 0 || (s.i === 1 && !S.files.length && false)) return home(); s.i--; s.dir = 'rev'; if (s.i === 0) s.type = ''; renderSetup(); };
}
// Exotic, collector and hand-built vehicles: same list the server checks.
const EXOTIC_MAKE = /^(ferrari|lamborghini|mclaren|rolls[- ]?royce|bentley|aston martin|bugatti|pagani|koenigsegg|lotus|maybach|rimac|spyker|noble|saleen|hennessey|ssc|morgan|de tomaso)$/i;
const EXOTIC_WMI = /^(ZFF|ZHW|SBM|SCA|SCB|SCF|VF9|SCC|ZA9|WMX|SDE)/;
const EXOTIC_MODEL = /\b(ford gt|viper|nsx|r8|lfa|carrera gt|918|911 (gt2|gt3)|gt3 rs|gt2 rs|sls|amg gt black|slr|corvette zr1|z06 \(?c8)/i;
function isExotic(v) { return EXOTIC_MAKE.test(String(v.make || '').trim()) || EXOTIC_WMI.test(String(v.vin || '').toUpperCase()) || EXOTIC_MODEL.test([v.make, v.model, v.trim].join(' ')); }
function vehicleStop() { const s = S.setup, v = s.vehicle; if (!DVT[s.type]) return ''; if (isExotic(v)) return 'exotic'; if (parseInt(v.year, 10) < new Date().getFullYear() - 10) return 'age'; if (Number(v.mileage) >= 100000) return 'miles'; return ''; }
// The price of the chosen service, shown in full before the claim is set up (no surprises at the payment step).
function priceHtml(type, credit) {
  // Only total loss and North Carolina sign an agreement and pay first (SIGNS); every other service is paid when the
  // appraisal is ready (office lib/types.js: "before delivery" / "before the report is delivered").
  // (Kevin, Dec 15 2026, 8:59 PM: upload first, see the values, and "we won't mention the signing until it's time": the price
  //  is shown in full, as what it costs if they go ahead after seeing their values)
  const due = SIGNS[type] ? 'If you go ahead after seeing your values' : 'Due when your appraisal is ready';
  // A classic is $299; a custom build or an exotic $499, like an RV; heavy equipment $399 (Kevin, Dec 20 2026).
  const P = { ncdv: [['If you go ahead after seeing your values', '$299']], rv: [[due, '$499']], equip: [[due, '$399']], custom: [[due, '$499']], exotic: [[due, '$499']] }[type] || [[due, '$299']];
  const note = type === 'ncdv' ? 'Nothing more is due at the award, whatever the amount.' : '';
  return `<h2 class="h2 mt">Your price</h2><dl class="list sum price">${P.map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>${note ? `<p class="meta" style="margin-top:8px">${esc(note)}</p>` : ''}${credit ? '<p class="meta ok" style="margin-top:6px">Your MarketTrue non-certified appraisal price is credited toward this.</p>' : ''}<p class="meta" style="margin-top:6px">${SIGNS[type] ? 'Nothing is due now. You’ll see your values on your claim page first.' : 'You’ll pay securely on your claim page.'}</p>`;
}
// What a self-service diminished value claim is, what we need, when it's ready and when it's paid (Kevin, Dec 7 2026).
// Shown on "Check your details" and on the claim page until the documents are there. The payment line is what the
// office does for this type (office lib/types.js dv_self: the $299 invoice is made when the appraisal is ready, and
// paying it releases the emailed appraisal), the same as the price line above and the office's emails.
// Kevin, Dec 30 2026, 4:40 PM: one appraisal at $299, not certified, delivered as soon as it is paid. one = false: a claim made before that keeps its certified appraisal.
function selfExpectHtml(stateCode, onPage, one = true) {
  const st = STATES[String(stateCode || '').toUpperCase()];
  const P = one ? [st ? `This is a self-service claim. We prepare your diminished value appraisal, a demand letter and a claim guide for ${st.n}. You send them to the insurer and handle the claim with them yourself.`
    : 'This is a self-service claim. We prepare your diminished value appraisal, a demand letter and a claim guide for your state. You send them to the insurer and handle the claim with them yourself.',
    onPage ? 'What we need from you: only what this page lists.' : 'What we need from you: the final repair estimate, and photos of any damage the vehicle had before this accident. You add them on your claim page.',
    'You see your value first. The appraisal is $299. When you order it, your appraisal, demand letter and claim guide are emailed to you as soon as the payment clears.'] : [st ? `This is a self-service claim. We prepare your certified diminished value appraisal, a demand letter and a claim guide for ${st.n}. You send them to the insurer and handle the claim with them yourself.`
    : 'This is a self-service claim. We prepare your certified diminished value appraisal, a demand letter and a claim guide for your state. You send them to the insurer and handle the claim with them yourself.',
    onPage ? 'What we need from you: only what this page lists.' : 'What we need from you: the final repair estimate, and photos of any damage the vehicle had before this accident. You add them on your claim page.',
    'Timing: most everyday vehicles are ready within 24 hours on business days, and always within 2 business days of when we have everything we need.',
    'Payment: $299. We send you the invoice when your appraisal is ready. You pay on your claim page, and your appraisal, demand letter and claim guide are emailed to you as soon as the payment clears.'];
  return P.map((x, i) => `<p class="upd"${i ? ' style="margin-top:10px"' : ''}>${esc(x)}</p>`).join('');
}
// Reads the VIN as soon as we have one (from a link or typed), so the vehicle screen can be skipped or filled in.
async function decodeVin(v) {
  const vin = String(v.vin || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (vin.length !== 17) return false;
  try { const j = await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvalues/' + vin + '?format=json').then((r) => r.json()), x = (j.Results || [])[0] || {};
    if (x.ModelYear && x.Make) { Object.assign(v, { vin, year: x.ModelYear, make: titleCase(x.Make), model: x.Model || '', trim: x.Trim || '', manual: false }); v.desc = [v.year, v.make, v.model, v.trim].filter(Boolean).join(' '); return true; } } catch (e) {}
  return false;
}
function fmtPhone(p) { const d = String(p || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(p || ''); }
function titleCase(t) { return String(t || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bBmw\b/, 'BMW').replace(/\bGmc\b/, 'GMC'); }

// ---------- home and claim ----------
// ---------- the phone app's shape (Kevin, Dec 31 2026, 10:53 AM: "The portal should look and operate much more like the app") ----------
const IC = { home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', car: 'M4 15v3M20 15v3M3 15h18v-3l-2-1-2-5H7l-2 5-2 1zM7 13h1M16 13h1', gauge: 'M4 17a9 9 0 1 1 16 0M12 14l4-5M12 14h.01', msg: 'M4 5h16v11H9l-5 4z', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', plus: 'M12 5v14M5 12h14', send: 'M12 19V6M6 11l6-6 6 6', doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6' };
const ic = (n, z) => `<svg class="ic" width="${z || 22}" height="${z || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const CARLINE = '<svg viewBox="0 0 64 40" fill="none" stroke="#b9c9be" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M5 27v-6l7-2 7-8h20l8 8 11 2 2 6h-6M5 27h7m10 0h25"/><circle cx="17" cy="28" r="5"/><circle cx="52" cy="28" r="5"/></svg>';
Object.assign(IC, { car: 'M4 16v-3l2-5a2 2 0 0 1 2-1.500h8A2 2 0 0 1 18 8l2 5v3M4 13h16M4 16h16v2.500h-3V16M4 16v2.500h3V16', me: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4.500 20a7.500 7.500 0 0 1 15 0', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 9.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7',
  estate: 'M4 11l8-6 8 6v9H4zM10 20v-5h4v5', divorce: 'M12 4v16M7 20h10M5 8h14M5 8l-2.500 6h5zM19 8l-2.500 6h5z', bank: 'M4 10l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16', irs: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0', classic: 'M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z', custom: 'M15 5a5 5 0 0 0-5.500 6.500L4 17l3 3 5.500-5.500A5 5 0 0 0 19 9l-3 2-2.500-2.500z',
  exotic: 'M7 5h10l4 5-9 10L3 10zM3 10h18M9 10l3 10 3-10', equip: 'M3 18h10v-6H5zM13 12l4-7 4 5-2 2M5 21h6', rv: 'M3 7h15l3 5v5H3zM7 17v2M17 17v2M6 10h5v3H6zM14 10v7', ncdv: 'M4 17a9 9 0 1 1 16 0M12 14l4-5' });
/* ---------- the stage (Kevin, Jan 1 2027, 1:21 PM): the car cut out of its photo on deep green. A cut-out never lies on white (1:22 PM). No clean
   cut: the plain photo, faded into the green. No photo: a drawn outline. The office does the cutting, once per photo (p2_cut). ---------- */
const CAROUT = '<svg class="out" viewBox="0 0 320 130" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M22 96c-7 0-10-4-10-11V72c0-8 5-12 13-13l38-6 36-27c6-5 13-7 21-7h62c9 0 16 3 22 9l25 25 52 8c11 2 17 8 17 19v9c0 5-3 7-8 7h-17M90 96h132M58 96H22"/><path d="M78 53l29-20c4-3 8-4 13-4h27v24zM157 29h24c6 0 11 2 15 6l18 18h-57z"/><circle cx="74" cy="96" r="17"/><circle cx="74" cy="96" r="8"/><circle cx="240" cy="96" r="17"/><circle cx="240" cy="96" r="8"/></svg>';
const BIKEOUT = '<svg class="out" viewBox="0 0 320 150" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="74" cy="106" r="33"/><circle cx="74" cy="106" r="9"/><circle cx="246" cy="106" r="33"/><circle cx="246" cy="106" r="9"/><path d="M246 106L212 34M200 30l22 2M206 24l-16-6M216 42l12-2c6 0 9 4 9 9s-4 8-9 8h-7M204 48c-14-10-40-10-52 4l-10 12h58zM142 64c-16 8-34 2-48-2-10-3-22-2-28 4 14 2 24 10 30 20h46zM112 86l-38 20M200 64l-16 46h-62l-12-24M134 74h38v28h-38zM122 110l-10 8H56M214 72l-22 38"/></svg>';
const isPic = (x) => /^(data:image\/|https:\/\/|\/images\/)/.test(x || '');
const carIn = (f) => (f.cut && isPic(f.cut.src) ? `<i class="sh" aria-hidden="true"></i><img class="cutimg" src="${esc(f.cut.src)}" width="${+f.cut.w || 800}" height="${+f.cut.h || 400}" alt="">` : isPic(f.photo) ? `<span class="plain"><img src="${esc(f.photo)}" alt=""></span>` : isBike(f) ? BIKEOUT : CAROUT);
const nameOf = (f) => { const v = f.vehicleTop ? { top: f.vehicleTop, rest: f.vehicleTrim || '' } : vehParts(f.vehicle); return { top: String(v.top || '').replace(/-/g, '-\u2060'), rest: v.rest }; };   // ("F-150" never breaks at its hyphen)
/** Whose turn it is, in two words. */
const pill = (f) => { const st = claimState(f), k = st === 'need' || st === 'pay' ? 'turn' : 'ok'; return `<span class="pill ${k}">${k === 'turn' ? 'Your turn' : st === 'done' ? 'Delivered' : 'On track'}</span>`; };
/** How far along, as a ring: "4/7". */
function ring(f) {
  const st = f.steps || [], cur = st.findIndex((x) => !x.done), n = st.length, done = cur < 0 ? n : cur; if (!n) return '';
  const C = 194.800; return `<svg class="ring" width="76" height="76" viewBox="0 0 76 76" role="img" aria-label="${esc(stepOf(f))}"><circle cx="38" cy="38" r="31" fill="none" stroke="#dfe7e1" stroke-width="8"/>${done ? `<circle class="rg" cx="38" cy="38" r="31" fill="none" stroke="#1f7a4d" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - done / n)).toFixed(1)}" transform="rotate(-90 38 38)"/>` : ''}<text x="38" y="45" text-anchor="middle">${cur < 0 ? n : cur + 1}/${n}</text></svg>`;
}
const DIAL = (label, amount, ours) => `<div class="dial"><svg viewBox="0 0 300 168" aria-hidden="true"><path d="M18 158a132 132 0 0 1 264 0" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="13" stroke-linecap="round"/><path class="da" d="M18 158a132 132 0 0 1 264 0" fill="none" stroke="${ours ? '#8ff0b8' : '#e8c069'}" stroke-width="13" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="14"/></svg><p class="dl">${label}</p><p class="dn" data-up="1">${amount}</p></div>`;
/** Figures count up once, when they come into view, and always end on the exact text. */
function countUp() {
  const els = app.querySelectorAll('[data-up]'); if (!els.length || matchMedia('(prefers-reduced-motion:reduce)').matches || !window.IntersectionObserver) return;
  const io = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); const el = x.target, end = el.textContent, n = Number(end.replace(/[^\d.]/g, '')), t0 = performance.now(), key = HERE + end; if (!(n > 0) || UPPED.has(key)) return; UPPED.add(key); el.style.minWidth = el.offsetWidth + 'px';
    const go = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1200)); el.textContent = k < 1 ? '$' + Math.round(n * (1 - Math.pow(1 - k, 4))).toLocaleString('en-US') : end; if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); setTimeout(() => { el.textContent = end; }, 1600); }), { threshold: .4 });
  els.forEach((e) => io.observe(e));
}
const UPPED = new Set();
// Cars not cut yet: asked of the office one at a time after the page shows; the car drives in when it is ready.
const CUTS = new Set();
async function cutAll() {
  if (VIEW || SRV !== 'office') return;
  for (const f of S.files.slice()) {
    if (!f.cutWait || CUTS.has(f.fileId) || !S.token) continue; CUTS.add(f.fileId);
    try { const j = await call('p2_cut', { fileId: f.fileId }); if (!j || !j.ok) continue;
      const g = S.files.find((x) => x.fileId === f.fileId); if (!g) continue; delete g.cutWait; if (j.photo) g.photo = j.photo; if (j.cut) g.cut = j.cut; snap.save();
      document.querySelectorAll('[data-car="' + f.fileId + '"]').forEach((el) => { el.innerHTML = carIn(g); el.classList.remove('hasph'); el.classList.add('came'); }); } catch (e) {}
  }
}
const SITE = 'https://www.estimateconsultants.com';
let HERE = '';   // which of the tabs is open
/** The tabs, as in the app. Only for someone signed in; never over the set-up screens. */
function tabs(on) {
  HERE = on || ''; let b = $('tabs');
  if (!on || !S.token || VIEW) { if (b) b.remove(); document.body.classList.remove('hastabs'); return; }
  if (!b) { b = document.createElement('nav'); b.id = 'tabs'; b.setAttribute('aria-label', 'Main'); document.body.appendChild(b); }
  document.body.classList.add('hastabs'); const dot = S.files.some((f) => f.unread > 0), chatty = S.files.some((f) => f.chat), L = [['home', 'home', 'Home'], ['claims', 'car', 'Vehicles'], ['new', 'plus', 'Add a vehicle'], chatty ? ['msgs', 'msg', 'Messages'] : ['values', 'gauge', 'Values'], ['me', 'me', 'Account']];
  b.innerHTML = L.map(([k, i, t]) => { const x = window.EC_T ? window.EC_T(t) : t; return k === 'new' ? `<button type="button" data-tab="new" class="add" aria-label="${esc(x)}">${ic(i, 27)}</button>` : `<button type="button" data-tab="${k}"${k === on ? ' aria-current="page"' : ''}><span>${ic(i, 24)}${k === 'msgs' && dot ? '<i class="dot"></i>' : ''}</span>${esc(x)}</button>`; }).join('');
  b.querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => ({ home, claims, values, msgs, me: account, new: () => startSetup('') })[x.dataset.tab](); });
}
const at = (h) => history.replaceState(null, '', h ? '#' + h : location.pathname);
/** One mark per step: filled when the office says it is done, light for the one the claim is on. */
function marks(f) {
  const st = f.steps || [], cur = st.findIndex((x) => !x.done); if (!st.length) return '';
  return `<span class="marks" aria-hidden="true">${st.map((x, i) => `<i class="${x.done ? 'on' : i === cur ? 'now' : ''}"></i>`).join('')}</span>`;
}
const stepOf = (f) => { const st = f.steps || [], cur = st.findIndex((x) => !x.done); return !st.length ? '' : 'Step ' + (cur < 0 ? st.length : cur + 1) + ' of ' + st.length; };
const pic = (f, cls) => `<span class="${cls}">${/^(data:image\/|https:\/\/)/.test(f.photo || '') ? `<img src="${esc(f.photo)}" alt="">` : CARLINE}</span>`;
const DAY = (d) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(d || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const LOC = () => ((window.EC_LANG || 'en') === 'es' ? 'es-US' : 'en-US');
function dayBox(d) { const x = DAY(d.day); return x ? `<span class="dayb"><small>${esc(x.toLocaleDateString(LOC(), { month: 'short' }))}</small>${x.getDate()}</span>` : ''; }
const dayTx = (d) => { const x = DAY(d.day); return x ? x.toLocaleDateString(LOC(), { weekday: 'short', month: 'short', day: 'numeric' }) : ''; };
const coming = (f) => { const now = new Date(); now.setHours(0, 0, 0, 0); return (f.dates || []).filter((d) => DAY(d.day) && DAY(d.day) >= now).sort((a, b) => (a.day < b.day ? -1 : 1)); };
const turnTx = (f) => { const st = claimState(f); return st === 'need' || st === 'pay' ? nextAction(f).t : STATE_TX[st].split('. ')[0].replace(/\.$/, ''); };
const miniCar = (f) => `<a class="mini" href="#${esc(f.fileId)}" data-f="${esc(f.fileId)}"><span class="car" data-car="${esc(f.fileId)}">${carIn(f)}</span>${f.unread ? `<b class="cntb">${f.unread}</b>` : ''}<span class="mtx"><b>${esc(nameOf(f).top || 'Vehicle')}</b><small class="${/need|pay/.test(claimState(f)) ? 'turn' : ''}">${esc(turnTx(f))}</small></span></a>`;
/** What a vehicle's card says about money: our value, or the diminished value. Only what the claim page itself shows. */
function figOf(f) { const d = f.dvOptions && f.dvOptions.figures, v = d && d.dv ? d.dv : f.kind !== 'dv' && f.value ? f.value : 0; return v ? `<span class="fig"><b>${money(v)}</b><small>${d && d.dv ? 'Value lost' : 'Market value'}</small></span>` : ''; }
const bigCar = (f) => `<a class="vcard" href="#${esc(f.fileId)}" data-f="${esc(f.fileId)}"><span class="car" data-car="${esc(f.fileId)}">${carIn(f)}</span><span class="vtx"><b>${esc(nameOf(f).top || 'Vehicle')}</b><small>${esc(shortType(f.type))}</small></span>${pill(f)}${figOf(f) || `<span class="fig say"><small>${esc(turnTx(f))}</small></span>`}</a>`;
const ORDER = { pay: 0, need: 1, insurer: 2, working: 3, done: 4 };
function wireRows() {
  app.querySelectorAll('[data-f]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); claim(a.dataset.f); }; });
  app.querySelectorAll('[data-new]').forEach((b) => { b.onclick = () => startSetup(''); }); app.querySelectorAll('[data-values]').forEach((b) => { b.onclick = values; }); app.querySelectorAll('[data-all]').forEach((b) => { b.onclick = claims; });
  cutAll(); countUp();
}
function home() {
  if (!S.files.length) { claims(); return; }
  const list = S.files.slice().sort((a, b) => ORDER[claimState(a)] - ORDER[claimState(b)]), f = list[0], rest = list.slice(1), st = claimState(f), act = st === 'need' || st === 'pay', na = nextAction(f), v = nameOf(f);
  const days = S.files.flatMap((x) => coming(x).map((d) => ({ d, x }))).sort((a, b) => (a.d.day < b.d.day ? -1 : 1)).slice(0, 6);
  at('');
  view(`<section class="stg" id="hero"><div class="stg-in"><div class="stg-tx"><p class="k">${esc(shortType(f.type))}</p><h1 class="plate">${esc(v.top || 'Vehicle')}</h1>${v.rest ? `<p class="trim">${esc(v.rest)}</p>` : ''}</div><a class="car" href="#${esc(f.fileId)}" data-f="${esc(f.fileId)}" data-car="${esc(f.fileId)}" aria-label="${esc(f.vehicle || 'Vehicle')}">${carIn(f)}</a></div></section>
  <div class="over"><div class="c1"><section class="nextcard big" aria-labelledby="naH"><div class="nr">${ring(f)}<div><p class="k2">${act ? 'Your next step' : 'Nothing needed from you'}</p><h2 id="naH">${esc(na.t)}</h2></div></div><button class="btn red" type="button" data-f="${esc(f.fileId)}">${st === 'pay' ? 'See and pay' : act ? 'Go to this step' : 'See my claim'} ${CHEV}</button></section></div>
  <div class="c2">${rest.length ? `<div class="hrow"><h2 class="h2">My vehicles</h2><button class="link" type="button" data-all="1">See all</button></div><div class="minis">${rest.slice(0, 8).map(miniCar).join('')}</div>` : ''}
  ${days.length ? `<h2 class="h2 gap">Coming up</h2><div class="list">${days.map(({ d, x }) => `<a class="li" href="#${esc(x.fileId)}" data-f="${esc(x.fileId)}">${dayBox(d)}<span class="bd"><span class="nm" style="font-weight:600">${esc(d.label)}</span><span class="d">${esc(x.vehicle || '')}</span></span>${CHEV}</a>`).join('')}</div>` : ''}
  <div id="runs"></div>
  <div class="list mt"><button class="li" type="button" data-values="1"><span class="icb">${ic('gauge')}</span><span class="bd"><span class="nm" style="font-weight:600">Check another vehicle’s value</span></span>${CHEV}</button><button class="li" type="button" data-new="1"><span class="icb">${ic('plus')}</span><span class="bd"><span class="nm" style="font-weight:600">Start a new claim</span></span>${CHEV}</button></div></div></div>`);
  tabs('home'); wireRows(); runsBox(3);
}
function claims() {
  at('claims');
  view(`<div class="top-gap"><h1 class="h">My vehicles</h1>
  ${S.files.length ? `<div class="vcards">${S.files.map(bigCar).join('')}</div>` : '<p class="lead">You don’t have a claim with us yet.</p>'}
  <button class="addv" type="button" data-new="1">${ic('plus', 24)}Add a vehicle</button>${S.files.some((f) => f.kind !== 'dv' && figOf(f)) ? '<p class="meta mt-s">Values are before sales tax, title and tag fees and deductible.</p>' : ''}
  <div id="runs"></div>${codeRow()}</div>`);
  tabs('claims'); wireRows(); wireCode(); runsBox(30);
}
/** Every conversation with us, one row a vehicle. One vehicle: straight to it. */
function msgs() {
  const l = S.files.filter((f) => f.chat); if (l.length === 1) return chat(l[0].fileId);
  at('messages');
  view(`<div class="top-gap"><h1 class="h">Messages</h1><div class="list mt">${l.map((f) => `<button class="li" type="button" data-chat="${esc(f.fileId)}"><span class="th2"><span class="car" data-car="${esc(f.fileId)}">${carIn(f)}</span></span><span class="bd"><span class="nm" style="font-weight:600">${esc(f.vehicle || 'Vehicle')}</span><span class="d">${esc(shortType(f.type))}</span></span>${f.unread ? `<b class="cntb">${f.unread}</b>` : ''}${CHEV}</button>`).join('')}</div></div>`);
  tabs('msgs'); app.querySelectorAll('[data-chat]').forEach((b) => { b.onclick = () => chat(b.dataset.chat); }); cutAll();
}
// Their values, wherever they were run: the website, the app or here (office p2_runs, the email they signed in with).
let RUNS = null;
const runLink = (x) => { let l = String(x.link || ''); if (!l.startsWith(SITE + '/')) return ''; if ((window.EC_LANG || 'en') === 'es' && x.kind === 'tl') l = l.replace('/total-loss-valuation-report.html', '/es/informe-valoracion-perdida-total.html'); return l; };
function runRow(x) {
  const v = money(x.value), d = new Date(x.at), when = isNaN(d) ? '' : d.toLocaleDateString(LOC(), { month: 'short', day: 'numeric', year: 'numeric' }), go = x.fileId && S.files.some((f) => f.fileId === x.fileId) ? '#' + x.fileId : runLink(x);
  const inn = `<span class="icb">${ic('gauge')}</span><span class="bd"><span class="nm" style="font-weight:600">${esc(x.car)}</span><span class="d amt">${v}</span><span class="d">${x.kind === 'dv' ? 'Diminished value' : 'MarketTrue Market Value'}</span><span class="d">${esc(when)}</span></span>`;
  return go ? `<a class="li" href="${esc(go)}"${go[0] === '#' ? ` data-f="${esc(x.fileId)}"` : ''}>${inn}${CHEV}</a>` : `<div class="li" style="cursor:default">${inn}</div>`;
}
async function runsBox(max) {
  const put = () => { const b = $('runs'); if (!b || !RUNS || !RUNS.length) return; b.innerHTML = `<h2 class="h2 gap">My values</h2><div class="list">${RUNS.slice(0, max).map(runRow).join('')}</div><p class="meta mt-s">Values are before sales tax, title and tag fees and deductible.</p>`; b.querySelectorAll('[data-f]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); claim(a.dataset.f); }; }); };
  put(); if (SRV !== 'office' || VIEW || !S.token) return;
  try { const j = await call('p2_runs'); if (j && j.ok) { RUNS = j.runs || []; put(); } } catch (e) {}
}
function values() {
  at('values');
  const es = (window.EC_LANG || 'en') === 'es', row = (h, i, t, d) => `<a class="li" href="${SITE}${h}"><span class="icb">${ic(i)}</span><span class="bd"><span class="nm" style="font-weight:600">${t}</span><span class="d">${d}</span></span>${CHEV}</a>`;
  view(`<div class="top-gap"><h1 class="h">See your appraised value</h1><p class="lead">Your value shows here as soon as it is ready.</p>
  <div class="list mt">${row(es ? '/es/valor-disminuido.html' : '/diminished-value-calculator.html', 'car', 'It was repaired', 'Diminished value')}${row(es ? '/es/informe-valoracion-perdida-total.html' : '/total-loss-valuation-report.html', 'gauge', 'It was totaled', 'Total loss')}${row('/motorcycle-appraisal.html', 'gauge', 'Motorcycle', 'Total loss or diminished value')}</div>
  <div id="runs"></div>${codeRow()}</div>`);
  tabs('values'); wireCode(); runsBox(30); countUp();
}
// ---------- messages: the same conversation as the app and our office ----------
const clock = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString(LOC(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
let CHAT = null;
function chat(id) {
  const f = S.files.find((x) => x.fileId === id); if (!f || !f.chat || VIEW) return claim(id);
  history.replaceState(null, '', '#' + id + ':chat');
  const c = { id, list: null, out: [] };
  view(`<div class="chatp"><div class="backrow"><a href="#${esc(id)}" id="cb" class="back">${BACK}${esc(f.vehicle || 'Vehicle')}</a></div><div class="thread" id="th" role="log"><p class="meta">Loading</p></div><p class="meta ctr">Our answer shows here and in your email.</p>
  <form class="compose" id="cf"><label class="cadd" for="cfile" title="Add photos or files">${ic('plus', 24)}<span class="sr">Add photos or files</span></label><input type="file" id="cfile" accept="image/*,application/pdf" multiple hidden><label class="sr" for="ct">Write a message</label><textarea id="ct" rows="1" maxlength="2000" placeholder="Write a message"></textarea><button type="submit" aria-label="Send">${ic('send')}</button></form></div>`);
  CHAT = c; $('cb').onclick = (e) => { e.preventDefault(); claim(id); };
  const draw = () => {
    const th = $('th'); if (!th || CHAT !== c || !c.list) return;
    const all = c.list.map((m) => ({ m, me: m.side === 'you' })).concat(c.out.map((m) => ({ m, me: true })));
    const html = all.map(({ m, me }) => `<div class="msg${me ? ' mine' : ''}">${m.text ? `<p${m.kind === 'message' || me ? ' data-no-tr="1" translate="no"' : ''}>${esc(m.text).replace(/\n/g, '<br>')}</p>` : ''}${m.file && m.file.k ? `<button type="button" class="mf" data-k="${esc(m.file.k)}">${ic('doc', 18)}${esc(m.file.name)}</button>` : ''}${m.state === 'failed' ? `<button type="button" class="link" data-re="${esc(m.id)}">Not sent. Tap to try again.</button>` : `<small>${m.state ? 'Sending' : (me ? '' : 'Estimate Consultants, ') + esc(clock(m.at))}</small>`}</div>`).join('') || '<p class="meta">No messages yet. Write to us any time.</p>';
    if (c.html === html) return; c.html = html; const low = !c.once || innerHeight + scrollY > document.body.scrollHeight - 160; th.innerHTML = html; if (low) window.scrollTo(0, document.body.scrollHeight); c.once = 1;
    th.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => viewFile(b, 'p2_upload_get', { fileId: id, k: b.dataset.k }); });
    th.querySelectorAll('[data-re]').forEach((b) => { b.onclick = () => go(c.out.find((x) => x.id === b.dataset.re)); });
  };
  const read = async () => {
    try { const j = await call('p2_messages', { fileId: id }); if (CHAT !== c || !j) return; if (!j.ok) { if (!c.list) $('th').innerHTML = '<p class="meta">Your messages could not be loaded. Please try again.</p>'; return; }
      c.list = j.messages || []; draw(); if (j.unread) { f.unread = 0; snap.save(); call('p2_message_read', { fileId: id }).catch(() => {}); } }
    catch (e) { if (!c.list && CHAT === c && $('th')) $('th').innerHTML = '<p class="meta">Your messages could not be loaded. Please try again.</p>'; }
  };
  const go = async (o) => {
    o.state = 'sending'; if (!c.out.includes(o)) c.out.push(o); draw();
    try { const j = await call('p2_message_send', { fileId: id, text: o.text, changeId: o.id }); if (!j || !j.ok) throw new Error((j && j.message) || ''); c.out = c.out.filter((x) => x !== o); if (!c.list.some((x) => x.id === j.message.id)) c.list = c.list.concat(j.message); draw(); }
    catch (e) { o.state = 'failed'; draw(); if (e.message && e.message !== 'preview') toast(e.message); }
  };
  const ct = $('ct'), size = () => { ct.style.height = 'auto'; ct.style.height = Math.min(130, ct.scrollHeight) + 'px'; }; ct.oninput = size;
  $('cf').onsubmit = (e) => { e.preventDefault(); const text = ct.value.trim(); if (!text) return ct.focus(); if (!c.list) return; ct.value = ''; size(); go({ id: newId(), side: 'you', text, at: new Date().toISOString() }); };
  ct.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('cf').requestSubmit(); } };
  $('cfile').onchange = () => { const l = [...$('cfile').files]; $('cfile').value = ''; if (l.length) uploadAll(f, 'other', l); };
  c.read = read; read();
}
// What the office changes shows by itself: the messages every 8 seconds, a claim or the lists every 20, only while the page is in view and
// nobody is typing, choosing a file or reading a pop-up.
async function live() {
  if (document.hidden || !S.token || VIEW || SRV !== 'office') return;
  if (CHAT && $('th')) return CHAT.read();
  if (Date.now() - (live.t || 0) < 19000 || !(HERE || $('hero') && $('naT'))) return; live.t = Date.now();
  const idle = () => { const a = document.activeElement; return !document.querySelector('.sheet,.busy') && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && ![...app.querySelectorAll('input:not([type=file]):not([type=checkbox]),textarea')].some((x) => x.value !== x.defaultValue); };
  if (!idle()) return;
  const tab = HERE, open = tab ? '' : (location.hash || '').slice(1).split(':')[0], was = JSON.stringify(S.files);
  let j; try { j = await call('p2_me'); } catch (e) { return; }
  if (!j || !j.ok || !Array.isArray(j.files) || JSON.stringify(j.files) === was || HERE !== tab || !idle() || CHAT) return;
  S.files = j.files; S.account = j.account || S.account; snap.save();
  const y = scrollY, folds = [...app.querySelectorAll('details[id][open]')].map((d) => d.id);
  if (open) { if (!S.files.some((f) => f.fileId === open)) return; at(open); claim(open); } else if (({ home, claims, values, msgs })[tab]) ({ home, claims, values, msgs })[tab]();
  folds.forEach((k) => { const d = $(k); if (d) d.open = true; }); window.scrollTo(0, y);
}
setInterval(live, 8000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { live.t = 0; live(); } });
function shortType(t) { t = String(t || ''); return /diminished/i.test(t) ? 'Diminished value' : /total loss/i.test(t) ? 'Total loss' : /estate|probate/i.test(t) ? 'Appraisal' : /bank/i.test(t) ? 'Bank & collateral' : /irs/i.test(t) ? 'IRS donation' : 'Appraisal'; }
function nowStep(f) { const s = (f.steps || []).find((x) => !x.done); return s ? (s.note || s.name) : 'In progress'; }
// Newest-first client updates; anything newer than the last visit is marked New.
function seenKey(f) { return 'ec_seen_' + f.fileId; }
function lastSeen(f) { try { return localStorage.getItem(seenKey(f)) || ''; } catch (e) { return ''; } }
function markSeen(f) { const ups = f.updates || [], top = ups.map((u) => u.at || u.date || '').sort().pop() || String(ups.length); try { localStorage.setItem(seenKey(f), top); } catch (e) {} }
// What the office asks the client to type (f.typed: 'vin', 'mileage'), only while the file lacks it.
const TYPED = { vin: 'VIN', mileage: 'Exact mileage', zip: 'ZIP code', insurer: 'Insurance company', claim_number: 'Claim number' };
// The words for this vehicle and claim type, from the office (f.typedWords: lib/portal.js, public/vehicle-asks.js): a
// diminished value claim asks for the mileage at the time of the repair, every other claim the current mileage; a
// vehicle before 1981 may give its serial number. Older answers without them keep the plain words.
const tyWords = (f, k) => { const w = f.typedWords && f.typedWords[k]; return w && w.label ? w : k === 'vin' ? { label: 'VIN', hint: '17 characters. It’s on the registration, the driver’s door or the insurance company’s paperwork.' } : k === 'mileage' ? { label: 'Exact mileage', hint: 'The exact number, not rounded.' } : { label: TYPED[k] || 'Detail', hint: '' }; };
const tyAsk = (f, k) => (k !== 'vin' && k !== 'mileage' ? (tyWords(f, k).ask || ('Enter the ' + tyWords(f, k).label.toLowerCase())) : k === 'vin' ? (tyWords(f, k).label === 'VIN' ? 'Enter your VIN' : 'Enter the VIN or serial number') : tyWords(f, k).label === 'Mileage at the time of the repair' ? 'Enter the mileage at the time of the repair' : tyWords(f, k).label === 'Current mileage' ? 'Enter your current mileage' : 'Enter your exact mileage');
const SUG_FROM = { 'your repair estimate': 'your repair estimate', 'your final repair invoice': 'your final repair invoice', 'the insurer’s valuation report': 'the insurer’s valuation report', "the insurer's valuation report": 'the insurer’s valuation report', 'your registration': 'your registration', 'your title': 'your title', 'your documents': 'your documents' };
const typedOf = (f) => (f.typed || []).filter((k) => TYPED[k]);
// Where a claim stands, in one line at the top of the claim page and on the claims list (the office's stages in the
// client's words): need (we need something from you), working (nothing needed), insurer (waiting on the insurer), pay
// (the appraisal is ready: pay to receive it), done (delivered). Worked out from what the claim page already receives.
const STATE_TX = { need: 'We need something from you', working: 'We’re working on it. Nothing needed from you.', insurer: 'Waiting on the insurer. Nothing needed from you.', pay: 'Your appraisal is ready. Pay to receive it.', done: 'Delivered' };
// The vehicle photos stay open until the guide's set is in or the client pressed Done (x.photosDone, from the office).
const openNeeds = (f) => (f.needs || []).filter((x) => x.id !== 'other' && !x.done && !x.optional && (!(x.files || []).length || x.back || x.photosDone === false));
// A diminished value claim whose figure is ready and whose appraisal has not been chosen yet (office lib/dvoptions.js).
// Chosen and still to be paid on the card page; and the other appraisals a client can still move to (the certified one
// after the Valuation Report is paid; either one while nothing is paid).
const dvoPayable = (f) => !!(f.dvOptions && f.dvOptions.chosen && f.dvOptions.chosen.payable);
const dvoMore = (f) => { const o = f.dvOptions, ch = o && o.chosen; if (!ch || o.kind !== 'options') return [];
  const mine = (o.options || []).find((x) => x.key === ch.key);
  const paid = Number(o.paidCents) || 0;   // (never an appraisal already paid for)
  return (o.options || []).filter((x) => x.key !== ch.key && !(paid > 0 && paid >= Number(x.cents)) && (ch.paid ? x.certified && !(mine && mine.certified) : true)); };
// An everyday appraisal whose value is ready (office lib/portal.js acvLive; Kevin, Dec 18 2026): the Valuation Report or the
// certified appraisal, until the certified one is ordered.
const acvOpen = (f) => !!(f.acvLive && f.value && !(f.acvLive.cert && f.acvLive.cert.ordered));
const dvoOpen = (f) => !!(f.dvOptions && f.dvOptions.kind === 'options' && (f.dvOptions.options || []).length && !f.dvOptions.chosen);
function claimState(f) {
  const due = (f.invoices || []).some((x) => x.status === 'due'), cur = (f.steps || []).find((x) => !x.done);
  if (due && f.locked && (f.docs || []).length) return 'pay';
  if ((f.agreement && !f.agreement.signed) || due || openNeeds(f).length || typedOf(f).length || (f.final && !f.decision && (f.kind === 'dv' || f.kind === 'tl')) || (f.proceed && f.proceed.ask) || dvoOpen(f) || dvoPayable(f) || acvOpen(f)) return 'need';
  if (!cur || (/self[- ]service|no insurer/i.test(f.type || '') && (f.docs || []).length && !f.locked)) return 'done';
  if (/insurer|offer|appraisal clause|award|settled/i.test(cur.name + ' ' + (cur.note || ''))) return 'insurer';
  return 'working';
}
const low1 = (t) => String(t || '').charAt(0).toLowerCase() + String(t || '').slice(1);
// Uploads sent from this page since it opened (per claim): the claim page says "We have it" once they are in.
const SENT = {}, EXPV = {};
// The one step the client should do now, in plain words, with one button. Order matters: sign, pay, send what we need,
// decide on the offer. {state, t, d, btn, need (an item to upload here), typed (a box to fill here), shots (photo guide)}
function nextAction(f) {
  const state = claimState(f), needSign = !!(f.agreement && !f.agreement.signed), due = (f.invoices || []).filter((x) => x.status === 'due');
  const open = openNeeds(f), ty = typedOf(f), cur = (f.steps || []).find((x) => !x.done), left = (n) => (n > 0 ? ' <span>' + (n === 1 ? 'Then 1 more item.' : 'Then ' + n + ' more items.') + '</span>' : '');
  // Values first (office lib/types.js valuesFirst): the appraisal is built and its values are on this page; signing and
  // paying is their choice to go ahead (Kevin, Dec 15 2026).
  // A total loss claim whose values were run by themselves (office lib/portal.js tlOptions; Kevin, Dec 15 2026): the client can
  // buy the Valuation Report, or sign and pay for the certified appraisal. Each with its own words and button.
  if (acvOpen(f)) { const o = f.acvLive;
    return { state, t: 'Your value is ready', d: 'Our MarketTrue Market Value is below. Choose how you want to go on.',
      btn: `<div class="dvo mt-s"><p>${esc(o.cert.text)}</p><button class="btn red" type="button" id="acvOrd">${esc(o.cert.button)} ${ARROW}</button></div><div class="dvo mt-s"><p>${esc(o.report.text)}</p><button class="upbtn" type="button" id="tlRep">${esc(o.report.button)}</button></div>` }; }
  if (f.tlOptions && f.value && f.estimate) { const o = f.tlOptions, c = needSign ? o.cert : null;
    return { state, t: 'Your values are ready', d: 'Our valuation and the estimated appraisal clause settlement are below. Choose how you want to go on.',
      btn: `${c ? `<div class="dvo mt-s"><p>${esc(c.text)}</p><a class="btn red" href="${esc(f.agreement.url)}">${esc(c.button)} ${ARROW}</a></div>` : ''}<div class="dvo mt-s"><p>${esc(o.report.text)}</p><button class="upbtn" type="button" id="tlRep">${esc(o.report.button)}</button></div>` }; }
  if (needSign && f.value && f.estimate) return { state, t: 'Look over your values, then continue', d: 'Our valuation and the estimated appraisal clause settlement are below. Sign your agreement and pay only if you decide to go ahead.', btn: `<a class="btn red" href="${esc(f.agreement.url)}">Continue ${ARROW}</a>` };
  if (needSign) return { state, t: 'Sign your agreement', d: FULLSVC(f) ? 'It lets us work on your claim and speak to the insurer for you. It takes about a minute.' : 'It lets us start your appraisal. It takes about a minute.', btn: `<a class="btn red" href="${esc(f.agreement.url)}">Sign the agreement ${ARROW}</a>` };
  if (due.length) { const x = due[0], c = money(x.cents / 100);
    return state === 'pay' ? { state, t: 'Pay ' + c + ' to receive your appraisal', d: 'It opens here and comes to your email as soon as the payment clears.', btn: `<button class="btn red" type="button" data-pay="${esc(x.id)}">Pay ${c} ${ARROW}</button>` }
      : { state, t: 'Pay ' + c + ' to start', d: esc(x.desc) + ': ' + c + '. Paid securely through Stripe.', btn: `<button class="btn red" type="button" data-pay="${esc(x.id)}">Pay ${c} ${ARROW}</button>` }; }
  const b = open.find((x) => x.back);
  if (b) return { state, t: 'Please send this again: ' + b.name, d: esc(b.back), need: b.id };
  // A photo the office's check asks for again (one at a time, in its own words).
  const rt = (f.needs || []).filter((x) => !x.done).map((x) => ({ x, y: (x.files || []).find((y) => y.retake) })).find((o) => o.y);
  if (rt) return { state, t: 'Please take this photo again', d: esc(rt.y.retake), ...(isShotNeed(rt.x) ? { shots: rt.x.id } : { need: rt.x.id }) };
  if (ty.length) return { state, t: tyAsk(f, ty[0]), d: '<span>' + esc(tyWords(f, ty[0]).hint) + '</span>' + left(ty.length - 1 + open.length), typed: ty[0] };
  if (open.length) { const x = open[0];
    if (isShotNeed(x)) { const keys = shotsFor(f, x), sd = keys.filter((k) => shotDone(x, k)).length;
      return { state, t: sd ? 'Finish your vehicle photos' : 'Take your vehicle photos', d: (sd ? '<span>' + sd + ' of ' + keys.length + ' done.</span> ' : '') + '<span>We’ll show you each photo to take, one at a time.</span>' + left(open.length - 1), shots: x.id }; }
    return { state, t: x.id === 'report' ? 'Upload the insurer’s valuation report' : 'Upload your ' + low1(x.name), d: (x.note ? '<span>' + esc(x.note) + '</span> ' : '') + '<span>A photo or a PDF is fine.</span>' + left(open.length - 1), need: x.id }; }
  // Approve and proceed (office lib/proceed.js): the certified appraisal reached the client on an appraisal clause claim;
  // their go-ahead before we send it and the notice to the insurer. An approval can't be undone here (they email us).
  const pr = f.proceed;
  if (pr && pr.ask && pr.choice === 'notnow') return { state, t: 'You chose Not now', d: `<span>You chose Not now on ${esc(pr.at)}.</span> <span>You can still approve when you’re ready.</span>${pr.reason ? ` <span class="prwhy">${esc(pr.reason)}</span>` : ''}`, proceed: pr };
  if (pr && pr.ask) return { state, t: 'Approve and proceed', d: pr.nc ? 'When you approve, we send your appraisal and a demand for payment to the insurer first. If they do not pay, we send the notice that starts the North Carolina appraisal process.' : 'When you approve, we send your appraisal and the notice to the insurer and start the appraisal clause.', proceed: pr };
  if (pr && pr.choice === 'approve') return { state, t: 'You approved going ahead', d: `<span>Approved ${esc(pr.at)}.</span> <span>${pr.nc ? 'We send your appraisal and a demand for payment to the insurer first, then the notice if they do not pay.' : 'We’re sending your appraisal and the notice to the insurer.'}</span> <span>To change this, email customerservice@estimateconsultants.com.</span>` };
  // The diminished value figure and the appraisals to choose from; once chosen, what happens next.
  if (dvoOpen(f)) return { state, t: 'Choose your appraisal', d: f.dvOptions.acv ? 'Your appraisal is ready. Choose the one you want.' : 'Your diminished value is measured. Choose the appraisal you want.', dvo: f.dvOptions };
  // (a paid choice whose documents went by email shows that, with the way to move up, instead of a bare "All done")
  const ch = f.dvOptions && f.dvOptions.chosen;
  if (ch && state !== 'pay' && (state !== 'done' || (ch.paid && (!(f.docs || []).length || dvoMore(f).length)))) return { state, t: ch.paid ? 'Payment received' : 'You chose your appraisal', d: `<span>${esc(ch.next || '')}</span>`, dvoPay: ch.payable ? ch.key : '', dvoMore: dvoMore(f), dvoPaid: Number(f.dvOptions.paidCents) || 0, dvoDocs: !!(ch.paid && (f.docs || []).length) };
  if (f.final && !f.decision && (f.kind === 'dv' || f.kind === 'tl')) return { state, t: 'Decide on the insurer’s offer', d: 'Their final offer is ' + money(f.offer) + '. The numbers are side by side below.', btn: `<a class="btn red" href="#value" data-jump="value">See the offer ${ARROW}</a>` };
  if (state === 'done') return { state, t: (f.docs || []).length ? 'Your documents are ready' : 'All done', d: (f.docs || []).length ? 'They are below and in your email.' : 'Every step is finished.', btn: (f.docs || []).length ? `<a class="btn red" href="#docs" data-jump="docs">See my documents ${ARROW}</a>` : '' };
  if (state === 'insurer') return { state, t: (cur ? String(cur.note || cur.name) : 'With the insurer').replace(/\s*Nothing needed from you\.?\s*$/, '').replace(/\.$/, '') || 'With the insurer', d: 'Nothing needed from you right now. We’ll email you as soon as there’s news.' };
  if (SENT[f.fileId] && f.kind !== 'tl') return { state, t: 'We have it', d: 'We’ll email you when your appraisal is ready: most within 24 hours on business days, always within 2 business days of when we have everything.' };
  // (the first sentence is the heading, the rest sits under it, each on its own so both languages read whole)
  const say = (cur ? String(cur.note || cur.name) : 'We’re working on it').split(/(?<=\.) (?=\p{Lu})/u).filter((x) => !/^Nothing needed from you/.test(x));
  return { state, t: (say[0] || 'We’re working on it').replace(/\.$/, ''), d: say.slice(1).map((x) => '<span>' + esc(x) + '</span> ').join('') + '<span>Nothing needed from you right now. We’ll email you when there’s something new.</span>' };
}
const money = (n) => { const x = Number(n); return '$' + x.toLocaleString('en-US', Math.round(x * 100) % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }); };   // $44,459.70, never $44,459.7
// The estimated appraisal clause settlement, drawn simply (the same figures and order as the delivery email: the settlement
// first, then the values it sits between). Diminished value amounts have their own labels and note.
function proceedFigs(g) {
  if (!g || !g.settle) return '';
  const top = Math.max(g.settle.high, g.ours, g.insurer || 0) || 1, pc = (v) => Math.max(0, Math.min(100, Math.round(v / top * 1000) / 10));
  const bar = (from, to, cls) => `<span class="prbar" aria-hidden="true"><i class="${cls}" style="margin-left:${from}%;width:${Math.max(2, Math.round((to - from) * 10) / 10)}%"></i></span>`;
  const sub = (t) => (t ? `<small class="t1-af">${esc(t)}</small>` : '');
  const settle = `${money(g.settle.low)} to ${money(g.settle.high)}`;
  return `<div class="prfig"><div class="prrow"><span class="prl">Estimated appraisal clause settlement</span><b class="pra">${settle}</b>${bar(pc(g.settle.low), pc(g.settle.high), 'set')}${sub(g.after && g.after.settle)}</div>`
    + (g.insurer ? `<div class="prrow"><span class="prl">${g.dv ? 'Insurer’s diminished value offer' : 'Insurer’s value'}</span><b class="pra">${money(g.insurer)}</b>${bar(0, pc(g.insurer), 'ins')}${sub(g.after && g.after.theirs)}</div>` : '')
    + `<div class="prrow"><span class="prl">${g.dv ? 'Our diminished value' : MT_GAUGE + 'Our MarketTrue Market Value'}</span><b class="pra">${money(g.ours)}</b>${bar(0, pc(g.ours), 'our')}${sub(g.after && g.after.ours)}</div>`
    + `<p class="meta">${g.dv ? 'Diminished value is the value your vehicle lost because of the accident.' : 'Values are before sales tax, title/tag fees and deductible.'}</p><p class="meta">${SETTLE_BASIS}</p></div>`;
}
// The card's body for Approve and proceed: the figures, any fee still to come (from the claim's own payment points), and
// the two choices ("Not now" opens a short optional note).
function proceedBlock(pr) {
  const fees = (pr.fees || []).map((x) => `<p class="meta">Still to pay later: ${money(x.cents / 100)} ${esc(x.when)}.</p>`).join('');
  const not = pr.choice === 'notnow' ? '' : `<button class="btn ghost" type="button" id="prNo">Not now</button>`;
  return `${proceedFigs(pr.figures)}${fees}<div class="${not ? 'grid2' : 'stack'} mt-s"><button class="btn red" type="button" id="prOk">Approve and proceed</button>${not}</div>
    <div class="prnote mt-s" id="prNoBox" hidden><label class="meta" for="prWhy">Anything you’d like us to know? (optional)</label><textarea class="in" id="prWhy" rows="3" maxlength="300" style="height:auto;padding:12px 14px;line-height:1.5;resize:vertical"></textarea><button class="btn ghost mt-s" type="button" id="prNoGo">Save my choice</button></div>`;
}
// The card's body for a diminished value claim: the three figures as bars, each appraisal with what it is for and its
// button, and the guide for the client's state. The choice is saved online (p2_dv_option); nobody has to call.
function dvoBlock(o) {
  const g = o.figures || {}, top = Number(g.before) || Number(g.value) || 1, pc = (v) => Math.max(2, Math.min(100, Math.round(Number(v) / top * 1000) / 10));
  const cents = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rowf = (label, v, cls) => `<div class="prrow"><span class="prl">${label}</span><b class="pra">${cents(v)}</b><span class="prbar" aria-hidden="true"><i class="${cls}" style="width:${pc(v)}%"></i></span></div>`;
  // (a hand-built appraisal, office lib/acvoptions.js: its one value, then the Valuation Report and the certified appraisal)
  const figs = o.acv && g.value ? `<div class="prfig">${rowf(MT_GAUGE + 'Our MarketTrue Market Value', g.value, 'our')}<p class="meta">Values are before sales tax, title/tag fees and deductible.</p></div>` : g.before && g.dv ? `${DIAL('Value lost from the accident', cents(g.dv))}<div class="prfig">${rowf('Value before the accident', g.before, 'ins')}${rowf('Value after repairs', g.after, 'set')}${rowf('Diminished value', g.dv, 'our')}<p class="meta">Values are before sales tax and title/tag fees.</p></div>` : '';
  const opts = (o.options || []).map((x) => `<div class="dvo"><p>${esc(x.text || '')}</p><button class="btn red" type="button" data-dvo="${esc(x.key)}">${esc(x.button || 'Choose this')}</button></div>`).join('');
  const lines = (o.lines || []).map((x) => `<p class="meta">${esc(x)}</p>`).join('');
  const guide = /^https:\/\/www\.estimateconsultants\.com\//.test(o.guideUrl || '') ? `<p class="meta"><a href="${esc(o.guideUrl)}" target="_blank" rel="noopener">See the guide for your state</a></p>` : '';
  return `${figs}<div class="dvos mt-s">${opts}</div>${lines}${guide}`;
}
// ---------- Progress: a car on a night road. Steps done are behind it; its headlights light up the step it's on now. ----------
const CAR_PATH = 'M2 15.5c0-2.2 1.2-3.6 3.6-4.2l7.6-1.9 6.4-5.6c1-.9 2.3-1.3 3.6-1.3h12.6c1.5 0 2.9.6 3.9 1.7l4.6 5.1 6.3 1.2c2.2.4 3.4 1.9 3.4 4.1v3.2c0 .8-.6 1.4-1.4 1.4H3.4c-.8 0-1.4-.6-1.4-1.4z';
/** The next step stays in reach: a dark bar with one button, only once the card's own button has been scrolled past (Kevin, Jan 1 2027, 1:23 PM: "Continue"). */
function goBar(f, na) {
  const btn = app.querySelector('.nextcard .btn.red, .nextcard .upbig'); if (!btn || VIEW || !(na.state === 'need' || na.state === 'pay') || !window.IntersectionObserver) return;
  const b = document.createElement('div'); b.id = 'gobar'; const L = (t) => esc(window.EC_T ? window.EC_T(t) : t); b.innerHTML = `<p><small>${L('Your next step')}</small><b>${L(na.t)}</b></p><button type="button">${L('Continue')}</button>`; document.body.appendChild(b);
  const one = app.querySelectorAll('.nextcard .btn.red').length === 1 && /^(A|BUTTON)$/.test(btn.tagName);
  b.querySelector('button').onclick = () => { if (one) btn.click(); else btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const io = new IntersectionObserver((l) => { if (!document.body.contains(b)) return io.disconnect(); const x = l[l.length - 1]; b.classList.toggle('on', !x.isIntersecting && x.boundingClientRect.top < 0); }, { rootMargin: '0px 0px -20px 0px' }); io.observe(btn);
}
/** Under the next step: the days to expect, and every step one tap away (as in the app). */
function stepsFoot(f) {
  const steps = f.steps || [], cur = steps.findIndex((x) => !x.done), days = coming(f);
  return `${days.length || f.dateNote ? `<div class="days" id="days">${days.map((d) => `<p><span>${esc(d.label)}</span><b>${esc(dayTx(d))}</b></p>`).join('')}${f.dateNote ? `<p class="meta">${esc(f.dateNote)}</p>` : ''}</div>` : ''}${steps.length > 1 ? `<details class="fold roadall"><summary>All steps</summary><ol class="tl mt-s">${steps.map((x, i) => `<li class="${x.done ? 'done' : i === cur ? 'now' : 'next'}"><span class="dot">${x.done ? CHECK : ''}</span><div><div class="nm">${esc(x.name)}</div>${x.date || x.note ? `<div class="sub">${esc([x.note, x.date].filter(Boolean).join(', '))}</div>` : ''}</div></li>`).join('')}</ol></details>` : ''}`;
}

// ---------- Example pictures for what we ask for: drawn here, marked EXAMPLE, with the parts we read outlined ----------
const EXS = {
  reg: { k: 'card', t: 'Vehicle registration', rows: [['Owner', 'JORDAN SAMPLE'], ['VIN', '1ABCD23E45F678901', 1], ['Plate', 'ABC-1234'], ['Year / make', '2021 SAMPLE SEDAN', 1], ['Expires', '06/30/2027']], tip: 'The front of the card is enough. Make sure the VIN and the year and make are sharp.' },
  title: { k: 'doc', t: 'Certificate of title', rows: [['VIN', '1ABCD23E45F678901', 1], ['Year / make / model', '2021 SAMPLE SEDAN', 1], ['Owner', 'JORDAN SAMPLE', 1], ['Lienholder', 'SAMPLE BANK'], ['Odometer', '42,118'], ['Issued', '07/14/2021']], tip: 'Send the front and the back. All four corners in the picture.' },
  odo: { k: 'img', img: 'odo', t: 'Odometer', tip: 'Car on, so the mileage shows. Get close enough that every digit is clear.' },
  photos: { k: 'img', img: 'lf', t: 'Vehicle photos', tip: 'Step back so the whole car fits, one photo from each corner. Daylight is best.' },
  before: { k: 'img', img: 'rf', t: 'Photos before the accident', tip: 'Any photos you have of the car before it was damaged: old phone photos, a listing, a trade-in appraisal.' },
  damage: { k: 'photo', t: 'Damage photos', tip: 'One wide photo of the whole side, then close-ups of each damaged area. In good light, not at night.' },
  repairedarea: { k: 'photo', t: 'Repaired area photos', tip: 'The areas that were repaired, after the work. Close enough to see paint and panel gaps, in good light.' },
  repair: { k: 'doc', t: 'Repair invoice', n: 'Repair estimate or invoice', shop: 1, rows: [['Shop', 'SAMPLE COLLISION CENTER', 1], ['RO date', '03/02/2026'], ['Labor: body', '$2,140.00'], ['Labor: paint', '$1,380.00'], ['Parts', '$3,612.40'], ['Paint supplies', '$588.00'], ['Total', '$7,720.40', 1]], tip: 'The repair estimate, or the final invoice from the shop if the repairs are done. Every page, with the total and the parts list.' },
  estimate: { k: 'doc', t: 'Repair estimate', shop: 1, rows: [['Written by', 'SAMPLE INSURANCE CO.', 1], ['Front bumper cover', 'Replace'], ['Hood', 'Repair 2.5 hr'], ['Headlamp assy, RT', 'Replace'], ['Frame setup', '1.0 hr'], ['Grand total', '$6,904.18', 1]], tip: 'Every page, including the supplements if there are any.' },
  report: { k: 'stack', t: 'Total loss valuation', rows: [['Base vehicle value', '$24,310.00', 1], ['Condition adjustment', '-$410.00', 1], ['Adjusted vehicle value', '$23,900.00', 1], ['Comparable vehicles', '1 of 6'], ['Tax', '$1,434.00'], ['Deductible', '-$500.00']], tip: 'The full report from the insurer, every page, including the list of comparable cars. A screenshot of one page is not enough.' },
  offer: { k: 'letter', t: 'Settlement offer', amt: '$23,900.00', tip: 'The letter or email where the insurer gives you the amount. A screenshot of the email is fine.' },
  claimltr: { k: 'letter', t: 'Claim acknowledgment', claim: 1, tip: 'Any letter or email from the insurer that shows your claim number.' },
  sticker: { k: 'doc', t: 'Window sticker', rows: [['Base price', '$31,200'], ['Premium package', '$2,450', 1], ['Navigation', '$895', 1], ['20" wheels', '$1,100', 1], ['Destination', '$1,095'], ['Total MSRP', '$36,740']], tip: 'The original sticker or a build sheet shows the options your car came with.' },
  service: { k: 'doc', t: 'Service record', shop: 1, rows: [['Date', '01/18/2026', 1], ['Mileage in', '38,904', 1], ['Oil and filter', 'Done'], ['Tire rotation', 'Done'], ['Brake pads, front', 'Replaced']], tip: 'Receipts or a printout from the dealer. The date and mileage on each one matter most.' },
  upgrades: { k: 'doc', t: 'Parts receipt', shop: 1, rows: [['Date', '09/02/2025'], ['Wheels (4)', '$1,960.00', 1], ['Tires (4)', '$1,120.00', 1], ['Installation', '$180.00'], ['Total paid', '$3,260.00', 1]], tip: 'A receipt for each part you added, with what it was and what you paid.' },
  dec: { k: 'doc', t: 'Declarations page', rows: [['Policy period', '01/01/2026 - 07/01/2026'], ['Vehicle', '2021 SAMPLE SEDAN'], ['Collision', '$500 deductible', 1], ['Comprehensive', '$250 deductible'], ['Uninsured motorist PD', '$25,000', 1], ['Custom equipment', '$1,000', 1]], tip: 'The page of your policy that lists your coverages and deductibles. Your insurer’s app usually has it.' },
  police: { k: 'doc', t: 'Crash report', rows: [['Report #', '2026-000123', 1], ['Date / time', '02/27/2026 5:40 PM'], ['Location', 'SAMPLE ST & MAIN ST'], ['Unit 1', '2021 SAMPLE SEDAN'], ['Unit 2', '2019 SAMPLE TRUCK'], ['Contributing factor', 'Unit 2: failed to yield', 1]], tip: 'The full report, every page. The report number and the officer’s notes matter most.' },
  payoff: { k: 'letter', t: 'Loan payoff', amt: '$14,882.16', good: 1, tip: 'A payoff letter or a screenshot from your lender showing the payoff amount and the date it is good through.' },
  license: { k: 'card', t: 'Driver license', id: 1, rows: [['Name', 'JORDAN SAMPLE', 1], ['Address', '100 SAMPLE ST'], ['Expires', '08/09/2029']], tip: 'The front only. You can cover the license number if you’d like; we only need your name.' },
  estate: { k: 'doc', t: 'Letters of administration', rows: [['Estate of', 'ALEX SAMPLE', 1], ['File no.', '26 E 000123'], ['Personal representative', 'JORDAN SAMPLE', 1], ['Issued by', 'Clerk of Superior Court'], ['Date', '02/03/2026']], tip: 'The court paper that names who can act for the estate, every page.' },
  donation: { k: 'doc', t: 'Donation receipt', rows: [['Charity', 'SAMPLE CHARITY'], ['Date of gift', '03/01/2026', 1], ['Vehicle', '2021 SAMPLE SEDAN, VIN 1ABCD23E45F678901', 1], ['Gross proceeds', '$4,100.00']], tip: 'The receipt or acknowledgment the charity gave you for the car.' }
};
function exSvg(e) {
  const wide = e.k === 'card' || e.k === 'photo', W = wide ? '<text x="150" y="112" text-anchor="middle" class="exwm" transform="rotate(-18 150 100)">EXAMPLE</text>' : '<text x="120" y="160" text-anchor="middle" class="exwm" transform="rotate(-30 120 150)">EXAMPLE</text>';
  const gap = e.k === 'card' ? 26 : 30;
  const rowsSvg = (rows, y0, w, x0) => rows.map((r, i) => { const y = y0 + i * gap; return `<g${r[2] ? ' class="exhi"' : ''}>${r[2] ? `<rect x="${x0 - 6}" y="${y - 12}" width="${w + 12}" height="27" rx="5"/>` : ''}<text x="${x0}" y="${y}" class="exl">${esc(r[0])}</text><text x="${x0}" y="${y + 11}" class="exv">${esc(r[1])}</text></g>`; }).join('');
  if (e.k === 'card') return `<svg viewBox="0 0 300 200" class="exsvg"><rect x="6" y="6" width="288" height="188" rx="14" class="expaper"/><rect x="6" y="6" width="288" height="30" rx="14" class="exhead"/><rect x="6" y="24" width="288" height="12" class="exhead"/><text x="20" y="26" class="ext">${esc(e.t.toUpperCase())}</text>${e.id ? '<rect x="20" y="52" width="62" height="78" rx="6" class="exph"/><circle cx="51" cy="80" r="13" class="exphc"/><path d="M30 126c3-16 12-22 21-22s18 6 21 22z" class="exphc"/>' : ''}${rowsSvg(e.rows, 56, e.id ? 180 : 250, e.id ? 98 : 22)}${W}</svg>`;
  if (e.k === 'doc' || e.k === 'stack') { const back = e.k === 'stack' ? '<rect x="34" y="4" width="196" height="276" rx="6" class="expaper back"/><rect x="24" y="12" width="196" height="276" rx="6" class="expaper back"/>' : '';
    return `<svg viewBox="0 0 240 300" class="exsvg">${back}<rect x="12" y="20" width="200" height="276" rx="6" class="expaper"/><text x="26" y="46" class="ext">${esc(e.t.toUpperCase())}</text>${e.shop ? '<rect x="150" y="32" width="48" height="16" rx="3" class="exlogo"/>' : ''}<line x1="26" y1="56" x2="198" y2="56" class="exrule"/>${rowsSvg(e.rows, 78, 170, 28)}${W}</svg>`; }
  if (e.k === 'letter') return `<svg viewBox="0 0 240 300" class="exsvg"><rect x="20" y="10" width="200" height="280" rx="6" class="expaper"/><rect x="34" y="26" width="56" height="16" rx="3" class="exlogo"/><text x="34" y="66" class="ext">${esc(e.t.toUpperCase())}</text>
    ${[80, 92, 104].map((y) => `<rect x="34" y="${y}" width="${y === 104 ? 110 : 168}" height="5" rx="2" class="exln"/>`).join('')}
    ${e.claim ? '<g class="exhi"><rect x="28" y="120" width="180" height="30" rx="5"/><text x="34" y="132" class="exl">Claim number</text><text x="34" y="144" class="exv">0123456789-01</text></g>' : `<g class="exhi"><rect x="28" y="120" width="180" height="30" rx="5"/><text x="34" y="132" class="exl">${e.good ? 'Payoff amount' : 'Amount offered'}</text><text x="34" y="144" class="exv">${esc(e.amt)}</text></g>`}
    ${e.good ? '<g class="exhi"><rect x="28" y="158" width="180" height="30" rx="5"/><text x="34" y="170" class="exl">Good through</text><text x="34" y="182" class="exv">04/15/2026</text></g>' : ''}
    ${[e.good ? 202 : 166, e.good ? 214 : 178, e.good ? 226 : 190, e.good ? 238 : 202].map((y, i) => `<rect x="34" y="${y}" width="${i === 3 ? 90 : 168}" height="5" rx="2" class="exln"/>`).join('')}${W}</svg>`;
  if (e.k === 'photo') return `<svg viewBox="0 0 300 200" class="exsvg"><rect x="6" y="6" width="288" height="188" rx="14" class="exsky"/><rect x="6" y="140" width="288" height="54" rx="0" class="exground"/>
    <g transform="translate(58 70) scale(3.2)"><path d="${CAR_PATH}" class="excar"/><circle cx="14" cy="20" r="4.6" class="extire"/><circle cx="45" cy="20" r="4.6" class="extire"/></g>
    <g class="exfocus"><path d="M196 74h-12v12M236 74h12v12M196 124h-12v-12M236 124h12v-12"/></g><circle cx="216" cy="98" r="9" class="exdent"/>${W}</svg>`;
  return '';
}
function showExample(id) {
  const e = EXS[id]; if (!e) return;
  const m = document.createElement('div'); m.className = 'sheet';
  const pic = e.k === 'img' ? `<img class="eximg" src="/guide/${e.img}.webp" alt="">` : exSvg(e);
  m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-labelledby="ext"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px"><h2 class="h2" id="ext" style="margin:0">${esc(e.n || e.t)}: what to send</h2><button class="link" type="button" data-x>Close</button></div>
    <div class="exbox">${pic}</div><p class="upd" style="margin:12px 0 0">${esc(e.tip)}</p>${e.k === 'img' ? '' : '<p class="meta" style="margin:8px 0 0">The outlined parts are what we read. This is a made-up sample; yours will look different.</p>'}</div>`;
  document.body.appendChild(m);
  const close = () => m.remove(); m.querySelector('[data-x]').onclick = close; m.addEventListener('click', (ev) => { if (ev.target === m) close(); });
  m.querySelector('[data-x]').focus();
}
function claim(id) {
  const hashItem = String(location.hash || '').split(':')[1] || '';
  const f = S.files.find((x) => x.fileId === id); if (!f) return home();
  history.replaceState(null, '', '#' + id);
  const steps = f.steps || [], cur = steps.findIndex((x) => !x.done), ups = (f.updates || []).slice().reverse(), seen = lastSeen(f);
  const needs = (f.needs || []).filter((x) => x.id !== 'other'), other = (f.needs || []).find((x) => x.id === 'other');
  // Self-service: the upload list shows only when we've added something to it (Kevin, Dec 4 2026).
  const typed = typedOf(f);
  const open = needs.filter((x) => !x.done && !x.optional && (!(x.files || []).length || x.back)).length + typed.length, done = steps.filter((x) => x.done).length;
  // The VIN and exact mileage, typed and saved on the spot (never a photo).
  // What we already read on a document of theirs (office app: typedSuggest), offered in the box for them to confirm.
  const sug = (k) => { const t = f.typedSuggest; const v = t && t[k]; return v == null || v === '' ? '' : String(v); };
  // "No odometer / not known" (with a reason) only where the office offers it: a classic, a trailer, an RV or camper.
  const noOdo = (k) => (k === 'mileage' && f.typedWords && f.typedWords.noOdometer ? `<span class="d"><button class="link" type="button" data-noodo="1">No odometer / not known</button></span><span class="tyin noodo" hidden><input class="in" id="ty_noodo" maxlength="200" autocomplete="off" placeholder="Why there’s no mileage"><button class="upbtn" type="button" data-noodosave="1">Save</button></span>` : '');
  // In the action card the hint is already the card's own line, so the row there shows just the label (no repeat).
  const typedRow = (k, inCard) => `<div class="li tyrow" id="t_${k}"><span class="bd"><label class="nm" for="ty_${k}" style="font-weight:600">${esc(tyWords(f, k).label)}${!inCard && tyWords(f, k).hint ? ` <span class="d">${esc(tyWords(f, k).hint)}</span>` : ''}</label>`
    + `<span class="tyin"><input class="in" id="ty_${k}" ${k === 'vin' ? 'maxlength="17" autocapitalize="characters" autocomplete="off" spellcheck="false" style="text-transform:uppercase;letter-spacing:.06em"' : k === 'mileage' ? 'inputmode="numeric" autocomplete="off"' : k === 'zip' ? 'inputmode="numeric" maxlength="5" autocomplete="postal-code"' : 'maxlength="80" autocomplete="off" autocapitalize="words"'}${sug(k) ? ` value="${esc(sug(k))}"` : ''}><button class="upbtn" type="button" data-typed="${k}">Save</button></span>${noOdo(k)}${sug(k) ? `<span class="d">From ${esc(SUG_FROM[f.typedSuggest.from] || 'your documents')}. Check it, then press Save.</span>` : ''}<span class="d tyer" hidden></span></span></div>`;
  const fileRow = (x, y) => `<span class="upf${y.back ? ' back' : ''}">${y.back || x.back ? '' : TICK}<button class="link" type="button" data-view="${esc(y.k)}" ${y.k ? '' : 'disabled'}>${esc(y.name)}</button>${y.back ? '<span class="d">Sent back: ' + esc(y.back) + '</span>' : ''}${y.retake && !y.back ? '<span class="d">' + esc(y.retake) + '</span>' : ''}${!x.done && y.k ? `<button class="link rm" type="button" data-rm="${esc(y.k)}" aria-label="Remove ${esc(y.name)}">Remove</button>` : ''}</span>`;
  // One big "Add photos or files" per item (camera or files on a phone; drop or paste on a computer).
  const addBtn = (x, label) => `<label class="upbig" for="u_${esc(x.id)}">${PLUS}${esc(label || 'Add photos or files')}</label><input type="file" id="u_${esc(x.id)}" data-need="${esc(x.id)}" accept="image/*,application/pdf" multiple hidden>`;
  const row = (x) => {
    const got = (x.files || []).length;
    const shots = isShotNeed(x), sd = shots ? shotsFor(f, x).filter((k) => shotDone(x, k)).length : 0, sn = shots ? shotsFor(f, x).length : 0;
    const act = x.done ? '' : shots ? `<button class="upbig" type="button" data-shots="${esc(x.id)}">${CAM}${sd ? 'Continue the photos' : 'Take the photos'}</button>` : addBtn(x, got && !x.back ? 'Add more' : '');
    const sub = shots ? `<span class="d${sd === sn ? ' ok' : ''}">${sd === sn ? 'All ' + sn + ' photos received' : sd + ' of ' + sn + ' photos'}</span>`
      : got ? `<span class="d${x.back ? '' : ' ok'}">${x.back ? 'Please send this again' : x.done ? 'Received and checked' : 'Received. We’ll check it.'}</span>` : (x.note ? `<span class="d">${esc(x.note)}</span>` : '');
    const list = !shots && got ? `<span class="upfl">${x.files.map((y) => fileRow(x, y)).join('')}</span>` : '';
    const ex = EXS[x.id] && !x.done && !shots ? `<button class="link exlink" type="button" data-ex="${esc(x.id)}">See an example</button>` : '';
    // What we read on the repair estimate or final invoice (the office's plain client lines; English only, so a Spanish
    // page never mixes languages).
    const esPage = (window.EC_LANG || 'en') === 'es';
    const rrLines = f.repairRead ? (esPage ? f.repairRead.linesEs : f.repairRead.lines) || [] : [];
    const rr = (x.id === 'repair' || (x.id === 'estimate' && !needs.some((n) => n.id === 'repair' && (n.files || []).length))) && got && rrLines.length
      ? `<details class="esread"><summary>${f.repairRead.final ? (esPage ? 'Lo que muestra la factura' : 'What the invoice shows') : (esPage ? 'Lo que muestra el estimado' : 'What the estimate shows')}</summary><ul>${rrLines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>` : '';
    return `<div class="li nrow${x.back ? ' sentback' : ''}" id="n_${esc(x.id)}" data-drop="${esc(x.id)}"><span class="bd"><span class="nm" style="font-weight:600">${esc(x.name)}</span>${sub}${list}${ex}${rr}<span class="upst">${upLog(f.fileId, x.id)}</span></span>${x.done ? '<span class="tag ok">Checked</span>' : ''}${act}</div>`;
  };
  const showOffer = f.kind === 'dv' || f.kind === 'tl', invs = f.invoices || [], dueInv = invs.filter((x) => x.status === 'due'); const needSign = !!(f.agreement && !f.agreement.signed);
  const na = nextAction(f), naNeed = na.need ? needs.find((x) => x.id === na.need) : null;
  const estLabel = f.kind === 'tl' || f.nc ? 'Estimated appraisal clause settlement' : 'Estimated settlement';
  const offerNote = f.kind === 'tl' ? 'Before sales tax, title and tag fees, and before your deductible' : 'The insurer’s offer for your diminished value';
  const estTxt = f.estimate ? money(f.estimate.low) + (f.estimate.high ? ' to ' + money(f.estimate.high) : '') : '';
  // One row for the signed agreement; it opens the signed copy when the server gives its document id (office app).
  const docRows = (f.agreement && f.agreement.signed ? `<div class="li"><span class="bd"><span class="nm" style="font-weight:600">Appraisal agreement</span><span class="d ok">Signed</span></span>${f.agreement.docId ? `<button class="upbtn" type="button" data-doc="${esc(f.agreement.docId)}">Open</button>` : '<span class="tag ok">Signed</span>'}</div>` : '')
    + (f.docs || []).map((x) => `<div class="li" id="d_${esc(x.id)}"><span class="bd"><span class="nm" style="font-weight:600">${esc(x.name.replace(/\.pdf$/i, ''))}</span>${f.locked ? '<span class="d">Opens once your balance is paid</span>' : '<span class="d">Ready</span>'}</span>${f.locked ? '<span class="tag">Locked</span>' : `<button class="upbtn" type="button" data-doc="${esc(x.id)}">Open</button>`}</div>`).join('');
  const letters = lettersBlock(f);
  // The card at the top: where the claim stands, the one thing to do now, and its button (an upload, a box to fill, the
  // photo guide, signing or paying) right in the card.
  const naBtn = naNeed ? `<div class="list need mt-s">${row(naNeed)}</div>` : na.typed ? `<div class="list need mt-s">${typedRow(na.typed, true)}</div>`
    : na.proceed ? `<div class="mt-s">${proceedBlock(na.proceed)}</div>`
    : na.dvo ? `<div class="mt-s">${dvoBlock(na.dvo)}</div>`
    : (na.dvoPay || na.dvoDocs || (na.dvoMore || []).length) ? `<div class="mt-s">${na.dvoDocs ? `<a class="btn red" href="#docs" data-jump="docs">See my documents ${ARROW}</a>` : ''}${na.dvoPay ? `<button class="btn red" type="button" id="dvoPay" data-key="${esc(na.dvoPay)}">Pay now ${ARROW}</button>` : ''}${(na.dvoMore || []).length && !(na.dvoPaid > 0) ? '<p class="meta mt-s">Or choose this instead:</p>' : ''}${(na.dvoMore || []).map((x) => { const more = x.certified && na.dvoPaid > 0 ? Math.max(0, Number(x.cents) - na.dvoPaid) : 0;
        return `<div class="dvo mt-s"><p>${esc(x.text || '')}</p><button class="upbtn" type="button" data-dvo="${esc(x.key)}">${more ? 'Move up to the Certified Appraisal: ' + money(more / 100) + ' more' : esc(x.button || 'Choose this')}</button></div>`; }).join('')}</div>`
    : na.shots ? `<div class="mt-s"><button class="btn red" type="button" data-shots="${esc(na.shots)}">${(needs.find((x) => x.id === na.shots) || {}).files && needs.find((x) => x.id === na.shots).files.length ? 'Continue the photos' : 'Start the photos'} ${ARROW}</button></div>` : na.btn ? '<div class="mt-s">' + na.btn + '</div>' : '';
  const card = `<section class="nextcard st-${na.state}" aria-labelledby="naT"><div class="nr">${ring(f)}<div><p class="k2">${na.state === 'need' || na.state === 'pay' ? 'Your next step' : 'Nothing needed from you'}</p><h2 id="naT">${esc(na.t)}</h2></div></div>${SENT[f.fileId] && na.state === 'need' ? `<p class="gotit">${TICK}Received: ${esc(SENT[f.fileId])}</p>` : ''}<p class="upd">${na.d}</p>${naBtn}${stepsFoot(f)}</section>`;
  // Everything else still needed (the first one is in the card), then the rest of the page folded away.
  // (the vehicle photos count as sent once one is in, but the guide stays here until every photo is)
  const shotsLeft = (x) => isShotNeed(x) && !x.done && x.photosDone !== true && shotsFor(f, x).some((k) => !shotDone(x, k));
  const rest = [].concat(typed.filter((k) => k !== na.typed).map((k) => typedRow(k)), needs.filter((x) => ((!x.done && (!(x.files || []).length || x.back)) || shotsLeft(x)) && !x.optional && x !== naNeed && x.id !== na.shots).map(row));
  // Ones they can add and nothing waits for (diminished value: the final estimate, photos of prior damage; Kevin, Dec 26 2026).
  const soft = needs.filter((x) => x.optional && !x.done && !(x.files || []).length && x !== naNeed).map(row).concat((f.typedLater || []).filter((k) => TYPED[k]).map((k) => typedRow(k)));
  const softHtml = !soft.length ? '' : `<section class="sec" id="soft"><h2 class="h2">Please add these if you have them</h2><div class="list">${soft.join('')}</div></section>`;
  // While the card asks to sign or pay, the items to send wait folded (they can still be sent now).
  const restHtml = !rest.length ? '' : na.btn ? `<section class="sec" id="todo"><details class="fold msec"><summary>Also needed <b class="cntb">${rest.length}</b></summary><div class="foldin"><div class="list need">${rest.join('')}</div></div></details></section>`
    : `<section class="sec" id="todo"><h2 class="h2">Also needed <span class="muted cnt2">${rest.length}</span></h2><div class="list need">${rest.join('')}</div></section>`;
  const received = needs.filter((x) => (x.done || ((x.files || []).length && !x.back)) && !shotsLeft(x));
  // "Anything else" is always there: a client can send as many photos and documents as they want (Kevin, Dec 8 2026).
  const filesHtml = `<div class="list">${received.map(row).join('')}${row(other || { id: 'other', name: 'Anything else', note: 'Other photos or documents you want us to have' })}</div><p class="meta" style="margin-top:10px">Photos or PDFs. Tap a file’s name to open it. We’ll check each one and mark it when it’s good.</p>`;
  const newUps = seen && ups.some((u) => (u.at || u.date) > seen);
  const upsHtml = ups.length ? `<ol class="ups">${ups.map((u) => `<li id="u_${esc(u.id)}"${seen && (u.at || u.date) > seen ? ' class="new"' : ''}>${seen && (u.at || u.date) > seen ? '<span class="newtag">New</span>' : ''}<p class="upd">${esc(u.text)}</p><p class="meta">${esc(u.date || '')}</p></li>`).join('')}</ol>` : '<p class="meta" style="margin:0">No updates yet. We’ll post them here and email you each time.</p>';
  const payHtml = invs.length ? `<div class="list${dueInv.length ? ' need' : ''}">${invs.map((x) => `<div class="li"><span class="bd"><span class="nm" style="font-weight:600">${esc(x.desc)}</span><span class="d${x.status === 'paid' ? ' ok' : ''}">${x.status === 'paid' ? 'Paid ' + esc(x.paidAt) + ', ' + money(x.cents / 100) : x.status === 'later' ? money(x.cents / 100) + ', not yet due' : x.status === 'waived' ? 'Waived' : money(x.cents / 100) + ' due'}${x.note ? ', ' + esc(x.note) : ''}</span></span>${x.status === 'due' && needSign ? `<button class="btn sm dim" type="button" disabled>Pay ${money(x.cents / 100)}</button>` : x.status === 'due' ? `<button class="btn red sm" type="button" data-pay="${esc(x.id)}">Pay ${money(x.cents / 100)}</button>` : x.status === 'later' ? '<span class="tag">Later</span>' : x.status === 'waived' ? '<span class="tag ok">Waived</span>' : '<span class="tag ok">Paid</span>'}</div>`).join('')}</div>
  ${dueInv.length ? `<p class="meta" style="margin-top:10px">${needSign ? 'Sign your agreement first, then you can pay here.' : 'Paid securely through Stripe. Your card details never reach us.'}</p>` : ''}` : '';
  // What to expect: open on the first visit to the claim, then folded to its headline.
  if (!(f.fileId in EXPV)) EXPV[f.fileId] = (() => { try { const k = 'ec_exp_' + f.fileId, v = localStorage.getItem(k); localStorage.setItem(k, '1'); return !!v; } catch (e) { return false; } })();
  const expSeen = EXPV[f.fileId];   // decided once per page load, so a redraw after an upload doesn't fold it
  const valueHtml = (showOffer && (f.estimate || f.offer != null || f.kind === 'dv')) || (f.acvLive && f.value) ? `<section class="sec" id="value">
  ${f.estimate || f.offer != null || f.value ? f.kind === 'tl' && f.estimate && f.estimate.high && f.offer != null && f.value > f.offer ? settleBars(f.offer, f.value, f.estimate.low, f.estimate.high, '', f.after) : `<h2 class="h2">The numbers</h2><div class="nums">${f.offer != null ? `<div><p class="meta">${f.kind === 'dv' ? 'The insurer’s diminished value offer' : 'The insurer’s offer'}</p><p class="num">${money(f.offer)}</p><p class="meta">${offerNote}</p></div>` : ''}${f.value ? `<div><p class="meta">Our valuation</p><p class="num">${money(f.value)}</p><p class="meta">Before tax and fees</p>${f.kind === 'tl' ? `<p class="meta">${NOT_PAID}</p>` : ''}</div>` : ''}${f.estimate ? `<div class="wide"><p class="meta">${estLabel}</p><p class="num">${estTxt}</p>${(f.kind === 'tl' || f.nc) && f.estimate.high && f.offer != null && f.value ? settleBar(f.estimate.low, f.estimate.high, f.offer, f.value) : ''}${f.kind === 'tl' ? '<p class="meta">Before tax and fees.</p>' : ''}${f.kind === 'tl' || f.nc ? `<p class="meta">${SETTLE_BASIS}</p>` : '<p class="meta">Our estimate, not a promise.</p>'}</div>` : ''}</div>` : ''}
  ${SELF(f) && f.offer == null && !(f.docs || []).length && !dvoOpen(f) ? `<details class="fold exp"${expSeen ? '' : ' open'}><summary>What to expect</summary><div class="foldin">${selfExpectHtml(f.acc, true, !!f.one)}</div></details>` : ''}
  ${f.kind === 'dv' ? `<details class="more1"><summary>Why the insurer’s first offer is often low</summary><p class="upd">Insurers often start well below the full diminished value, and some offer very little unless there’s real pressure behind the claim. Our appraisal is built to support the full amount.${f.nc ? ' In North Carolina, if you and the insurer are far enough apart, either side can demand an appraisal.' : ''}</p></details>` : ''}
  ${f.acvLive && f.value ? `<p class="meta" style="margin-top:12px">${esc(f.acvLive.note)}</p>${f.acvLive.cert && f.acvLive.cert.ordered ? '<p class="meta ok" style="margin-top:8px">You ordered the certified appraisal. We’ll email you when it’s ready.</p>' : ''}` : ''}
  ${f.kind === 'tl' && f.estimate ? '<details class="more1"><summary>How the appraisal clause works</summary><p class="upd">Under the appraisal clause, each side names an appraiser and the two agree on the value, with an umpire if they can’t. This range is our estimate of where that may land for your car.</p></details>' : ''}
  ${showOffer && f.offer != null && (f.final || (f.value && f.agreement && f.agreement.signed)) ? (!f.final ? '<p class="meta" style="margin-top:12px">We’re still working with the insurer to get as close to our valuation as we can.</p>'
    : f.decision ? `<p class="meta ${f.decision.choice === 'accept' ? 'ok' : ''}" style="margin-top:12px">${f.decision.choice === 'accept' ? 'You accepted this offer on ' + esc(f.decision.at) + '.' : 'You chose not to accept this offer on ' + esc(f.decision.at) + '.'} We’ll be in touch about next steps.</p>`
    : `<p class="lead" style="margin-top:12px">This is the insurer’s final offer. We presented our appraisal and pushed for as close to our valuation as we could, and this is the most they’re willing to pay. Would you like to accept it?</p>
       <div class="stack mt-s"><div class="grid2"><button class="btn ghost" type="button" id="acc">Accept the offer</button><button class="btn ghost" type="button" id="dec">Don’t accept</button></div></div>`) : ''}
  ${f.final ? optionsBlock(f) : ''}
  ${f.waived ? '<p class="meta ok" style="margin-top:12px">We waived the $199 second payment.</p>' : ''}
  ${f.final || !showOffer ? '' : '<p class="meta" style="margin-top:12px">General information, not legal advice.</p>'}</section>` : '';
  // Nothing but background reading in the numbers section (no offer, no estimate, no What to expect): it goes under More.
  const valueMore = !!valueHtml && f.offer == null && !f.estimate && !f.value && !(SELF(f) && !(f.docs || []).length);
  const showDocs = !!docRows, showPay = false;   // payments: the card has the one to pay now; the list is under Payments
  const fold = (id, title, inner, badge, open) => `<details class="fold msec" id="${id}"${open ? ' open' : ''}><summary>${esc(title)}${badge ? ' <b class="cntb">' + esc(badge) + '</b>' : ''}</summary><div class="foldin">${inner}</div></details>`;
  const chatOn = !!f.chat && !VIEW;
  view(`${heroHtml(f, chatOn)}<div class="cpage over"><div class="c1">
  ${f.firm ? `<p class="upd firmline">${esc(f.firm)}’s 15% discount is on this file.</p>` : ''}
  ${card}
  ${restHtml}
  ${softHtml}
  ${showDocs ? `<section class="sec" id="docs"><h2 class="h2">Documents</h2><div class="list">${docRows}</div></section>` : ''}
  ${showPay ? `<section class="sec" id="pay"><h2 class="h2">Payments</h2>${payHtml}</section>` : ''}
  </div><div class="c2">${valueMore ? '' : valueHtml}
  ${newUps ? `<section class="sec" id="ups"><h2 class="h2">Updates</h2>${upsHtml}</section>` : ''}
  <section class="sec more" aria-label="More"><h2 class="h2">This claim</h2><div class="rows">
  ${chatOn ? `<button type="button" class="mrow" data-chat="1">Messages${f.unread ? ` <b class="cntb">${f.unread}</b>` : ''}</button>` : ''}
  ${newUps ? '' : fold('ups', 'Updates', upsHtml, ups.length ? String(ups.length) : '')}
  ${fold('files', 'Your files', filesHtml)}
  ${showDocs ? '' : fold('docs', 'Documents', '<p class="meta" style="margin:0">Your finished appraisal and other documents will be here. We’ll email you when one is ready.</p>')}
  ${letters ? fold('letters', 'Letters and forms', letters, '', na.state === 'done') : ''}
  ${valueMore ? fold('value', 'About diminished value', valueHtml) : ''}
  ${invs.length && !showPay ? fold('pay', 'Payments', payHtml) : ''}
  ${chatOn ? '' : fold('help', 'Need a hand?', `${(f.issues || []).map((x) => `<p class="meta ok" style="margin:0 0 8px">We got your note from ${esc(x.at)}. We’ll email you as soon as it’s sorted out.</p>`).join('')}<p class="meta" style="margin:0 0 10px">A question, or something on this page that doesn’t look right? Send us a note and we’ll email you as soon as it’s sorted out.</p><button class="btn ghost sm" type="button" id="iss">Send us a note</button>`)}
  </div></section></div>
  <p class="small muted mt foot">Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p></div>`);
  markSeen(f); homePrompt(f);
  // A link to a part of the page opens it first when it is folded away.
  const jump = (k) => { const el = $(k) || document.getElementById(k); if (!el) return; if (el.tagName === 'DETAILS') el.open = true; let p = el.parentElement; while (p) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentElement; }
    el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); };
  app.querySelectorAll('[data-jump]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); jump(a.dataset.jump); }; });
  if (hashItem) setTimeout(() => jump(hashItem.replace(/^(?!u_|n_|d_)(u\w+)$/, 'u_$1')), 300);
  if ($('iss')) $('iss').onclick = () => reportIssue(f, id);
  app.querySelectorAll('[data-chat]').forEach((b) => { b.onclick = () => chat(id); });
  // Drop files on an item (a computer): sent under that item, with the same checks as choosing them.
  app.querySelectorAll('[data-drop]').forEach((r) => {
    r.addEventListener('dragover', (e) => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); r.classList.add('drop'); });
    r.addEventListener('dragleave', () => r.classList.remove('drop'));
    r.addEventListener('drop', (e) => { e.preventDefault(); r.classList.remove('drop'); const l = [...(e.dataTransfer.files || [])]; if (l.length) uploadAll(f, r.dataset.drop, l); });
  });
  carPhoto(f); cutAll(); countUp(); goBar(f, na);
  app.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => jump(b.dataset.go); });
  app.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => showExample(b.dataset.ex); });
  app.querySelectorAll('[data-shots]').forEach((b) => { b.onclick = () => photoTool(f, id, b.dataset.shots); });
  app.querySelectorAll('[data-letter]').forEach((b) => { b.onclick = () => (b.dataset.letter === 'guide' ? openGuide(f, id, b) : openLetter(f, id, b.dataset.letter)); });
  app.querySelectorAll('[data-saved]').forEach((b) => { b.onclick = () => getLetter(f, b, b.dataset.saved); });
  $('hm').onclick = (e) => { e.preventDefault(); claims(); };
  PASTE.f = f; PASTE.need = '';
  app.querySelectorAll('input[type=file][data-need]').forEach((inp) => { inp.onchange = () => { const list = [...inp.files]; inp.value = ''; if (list.length) uploadAll(f, inp.dataset.need, list); }; });
  app.querySelectorAll('.upbtn').forEach((l) => { if (l.tagName !== 'LABEL') return; l.tabIndex = 0; l.setAttribute('role', 'button'); l.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $(l.htmlFor).click(); } }; });
  app.querySelectorAll('[data-pay]').forEach((b) => { b.onclick = async () => {
    busy(b, true);
    try { const j = await call('p2_pay', { fileId: f.fileId, invId: b.dataset.pay, lang: window.EC_LANG || 'en', embedded: true }); if (j.paid) { S.files = j.files || S.files; snap.save(); return claim(id); }
      if (j.ok && j.clientSecret && j.pk) { busy(b, false); return payHere(j.pk, j.clientSecret, f.fileId, b.dataset.pay); }
      if (!j.ok || !j.url) { busy(b, false); return toast(j.message || 'Payments aren’t available right now.'); } location.href = j.url; }
    catch (e) { busy(b, false); toast('Couldn’t open the payment page. Check your connection and try again.'); }
  }; });
  app.querySelectorAll('[data-typed]').forEach((b) => { const k = b.dataset.typed, inp = $('ty_' + k), er = b.closest('.bd').querySelector('.tyer');
    const save = async () => { const v = inp.value.trim(); if (!v) return inp.focus(); er.hidden = true; busy(b, true);
      try { const j = await call('p2_vehicle', { fileId: f.fileId, [k]: v }); busy(b, false); if (!j.ok) { er.textContent = j.message || 'Couldn’t save it. Try again.'; er.hidden = false; return; }
        S.files = j.files || S.files; snap.save(); toast('Saved.'); claim(id); }
      catch (e) { busy(b, false); er.textContent = 'Couldn’t save it. Check your connection and try again.'; er.hidden = false; } };
    b.onclick = save; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } }; });
  app.querySelectorAll('[data-noodo]').forEach((b) => { b.onclick = () => { const w = b.closest('.bd').querySelector('.noodo'); w.hidden = false; $('ty_noodo').focus(); }; });
  app.querySelectorAll('[data-noodosave]').forEach((b) => { const er = b.closest('.bd').querySelector('.tyer');
    b.onclick = async () => { const why = $('ty_noodo').value.trim(); if (why.length < 3) { er.textContent = 'Tell us why there’s no mileage.'; er.hidden = false; return $('ty_noodo').focus(); }
      busy(b, true); try { const j = await call('p2_vehicle', { fileId: f.fileId, noOdometer: why }); busy(b, false); if (!j.ok) { er.textContent = j.message || 'Couldn’t save it. Try again.'; er.hidden = false; return; }
        S.files = j.files || S.files; snap.save(); toast('Saved.'); claim(id); }
      catch (e) { busy(b, false); er.textContent = 'Couldn’t save it. Check your connection and try again.'; er.hidden = false; } }; });
  app.querySelectorAll('[data-doc]').forEach((b) => { b.onclick = () => viewFile(b, 'p2_doc', { fileId: f.fileId, docId: b.dataset.doc }); });
  app.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => viewFile(b, 'p2_upload_get', { fileId: f.fileId, k: b.dataset.view }); });
  app.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = async () => {
    if (!(await askChoice('Remove this file?', 'It will be taken off your claim. You can send a new one any time.', 'Yes, remove it'))) return;
    try { const j = await call('p2_upload_del', { fileId: f.fileId, k: b.dataset.rm }); if (!j.ok) return toast(j.message || 'Couldn’t remove it.'); S.files = j.files || S.files; snap.save(); toast('Removed.'); claim(id); }
    catch (e) { toast('Couldn’t remove it. Check your connection and try again.'); }
  }; });
  const decide = async (choice) => {
    const ok = await askChoice(choice === 'accept' ? 'Accept ' + money(f.offer) + '?' : 'Don’t accept ' + money(f.offer) + '?', choice === 'accept' ? 'We’ll note your choice and follow up with the next steps.' : 'We’ll get in touch about what you can do next.', choice === 'accept' ? 'Yes, accept it' : 'Yes, don’t accept');
    if (!ok) return;
    try { const r = await call('p2_decide', { fileId: f.fileId, choice }); if (!r.ok) return toast(r.message || 'Couldn’t save your choice.'); S.files = r.files || S.files; snap.save(); toast('Thanks. We got your choice.'); claim(id); }
    catch (err) { toast('Couldn’t save your choice. Check your connection and try again.'); }
  };
  // Approve and proceed: the choice is saved, then the page shows it (and a copy goes to the client's email).
  const proceed = async (choice, btn) => {
    busy(btn, true);
    try { const r = await call('p2_proceed', { fileId: f.fileId, choice, reason: choice === 'notnow' && $('prWhy') ? $('prWhy').value.trim() : '' }); busy(btn, false);
      if (!r.ok) return toast(r.message || 'Couldn’t save your choice.'); S.files = r.files || S.files; snap.save(); toast(choice === 'approve' ? 'Thanks. We’ll go ahead and email you a copy.' : 'Saved. We’ll email you a copy.'); claim(id); }
    catch (err) { busy(btn, false); toast('Couldn’t save your choice. Check your connection and try again.'); }
  };
  if ($('prOk')) $('prOk').onclick = async () => { if (await askChoice('Approve and proceed?', 'We’ll send your appraisal and the notice to the insurer. To change this later, you’ll need to email us.', 'Yes, go ahead')) proceed('approve', $('prOk')); };
  if ($('prNo')) $('prNo').onclick = () => { $('prNoBox').hidden = false; $('prNo').hidden = true; $('prWhy').focus(); };
  if ($('prNoGo')) $('prNoGo').onclick = () => proceed('notnow', $('prNoGo'));
  // "Order the certified appraisal" on an everyday appraisal: nothing is charged now; the fee is due when it is ready.
  if ($('acvOrd')) $('acvOrd').onclick = async () => { const b = $('acvOrd');
    if (!await askChoice('Order the certified appraisal?', 'Nothing is charged now. You pay when it’s ready.', 'Yes, order it')) return;
    busy(b, true);
    try { const r = await call('p2_acv_order', { fileId: f.fileId }); if (!r || !r.ok) { busy(b, false); return toast((r && r.message) || 'Couldn’t place the order.'); }
      S.files = r.files || S.files; snap.save(); toast('Ordered. We’ll email you when it’s ready.'); claim(f.fileId); }
    catch (e) { busy(b, false); toast('Couldn’t place the order. Check your connection and try again.'); } };
  // "Get the Valuation Report" on a total loss claim: the office app makes the pay page for this claim's report, then we go there.
  if ($('tlRep')) $('tlRep').onclick = async () => { const b = $('tlRep'); busy(b, true);
    try { const r = await call('p2_tl_report', { fileId: f.fileId }); if (r && r.ok && r.url) { location.href = r.url; return; } toast((r && r.message) || 'Couldn’t open it. Try again.'); }
    catch (e) { toast('Couldn’t open it. Check your connection and try again.'); } finally { busy(b, false); } };
  // The appraisal chosen on a diminished value claim: saved, then the card shows what happens next.
  document.querySelectorAll('[data-dvo]').forEach((b) => { b.onclick = async () => {
    if (!await askChoice('Choose this appraisal?', f.dvOptions && f.dvOptions.payOnPage ? 'Next is our secure card page, where you can pay. Nothing is charged until you pay there.' : 'We’ll email your payment request. Nothing is charged now.', 'Yes, choose it')) return;
    busy(b, true);
    try { const r = await call('p2_dv_option', { fileId: f.fileId, choice: b.dataset.dvo });
      if (!r.ok) { busy(b, false); return toast(r.message || 'Couldn’t save your choice.'); }
      S.files = r.files || S.files; snap.save();
      if (r.payUrl) { location.href = r.payUrl; return; }   // the website's card page; the button stays busy until it opens
      busy(b, false); toast('Thanks. We got your choice.'); claim(id); }
    catch (err) { busy(b, false); toast('Couldn’t save your choice. Check your connection and try again.'); }
  }; });
  // Chosen and not paid yet: the card page again.
  if ($('dvoPay')) $('dvoPay').onclick = async () => { const b = $('dvoPay'); busy(b, true);
    try { const r = await call('p2_dv_option', { fileId: f.fileId, choice: b.dataset.key });
      if (r.ok && r.payUrl) { location.href = r.payUrl; return; }
      busy(b, false); S.files = (r && r.files) || S.files; toast(r.ok ? 'Payments aren’t available right now.' : (r.message || 'Payments aren’t available right now.')); claim(id); }
    catch (err) { busy(b, false); toast('Check your connection and try again.'); } };
  if ($('acc')) $('acc').onclick = () => decide('accept');
  if ($('dec')) $('dec').onclick = () => decide('decline');
}
// Opens a finished document or an upload inside the page, with Download and Close.
async function viewFile(btn, action, body) {
  const t = btn.textContent; btn.disabled = true; btn.textContent = 'Opening…';
  try {
    const j = await call(action, body); if (!j.ok) return toast(j.message || 'Couldn’t open that file.');
    const bin = atob(j.data), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    const url = URL.createObjectURL(new Blob([u], { type: j.mime })), img = /^image\//.test(j.mime), pdf = j.mime === 'application/pdf';
    const m = document.createElement('div'); m.className = 'sheet viewer';
    m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-label="${esc(j.name)}"><div class="vhead"><b>${esc(j.name)}</b><button class="link" type="button" data-x>Close</button></div>
      <div class="vbody">${img ? `<img src="${url}" alt="${esc(j.name)}">` : pdf ? `<iframe src="${url}#view=FitH" title="${esc(j.name)}"></iframe>` : '<p class="meta">This file can’t be shown here. Use Download.</p>'}</div>
      <a class="btn red mt-s" href="${url}" download="${esc(j.name)}">Download</a></div>`;
    document.body.appendChild(m);
    const close = () => { m.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); document.removeEventListener('keydown', esc1); };
    const esc1 = (e) => { if (e.key === 'Escape') close(); };
    m.querySelector('[data-x]').onclick = close; m.onclick = (e) => { if (e.target === m) close(); }; document.addEventListener('keydown', esc1); m.querySelector('[data-x]').focus();
  } catch (e) { toast('Couldn’t open that file. Check your connection and try again.'); } finally { btn.disabled = false; btn.textContent = t; }
}
// "Add to home screen", offered once after a claim is set up (Android shows the install prompt; iPhone gets the steps).
let installEvt = null; window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
function homePrompt(f) {
  let shown = ''; try { shown = localStorage.getItem('ec_a2hs') || ''; } catch (e) {}
  if (shown || !S.justSetUp || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  S.justSetUp = false; try { localStorage.setItem('ec_a2hs', '1'); } catch (e) {}
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (!installEvt && !ios) return;
  const el = document.createElement('div'); el.className = 'a2hs';
  el.innerHTML = `<p><b>Keep your claim one tap away.</b> ${installEvt ? 'Add it to your home screen.' : 'Tap Share, then “Add to Home Screen”.'}</p><div class="a2b">${installEvt ? '<button class="btn red sm" type="button" data-i>Add</button>' : ''}<button class="link" type="button" data-n>Not now</button></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-n]').onclick = () => el.remove();
  const i = el.querySelector('[data-i]'); if (i) i.onclick = async () => { el.remove(); try { installEvt.prompt(); await installEvt.userChoice; } catch (e) {} installEvt = null; };
}

// ---------- claim header: a photo of the same model (not their car), with the vehicle name over it ----------
function vehParts(v) { const w = String(v || '').split(/\s+/); const k = /^(model|series|grand|range)$/i.test(w[2] || '') ? 4 : 3; return { top: w.slice(0, k).join(' '), rest: w.slice(k).join(' ').replace(/^[-\s]+/, '') }; }
function heroHtml(f, chatOn) {
  const v = nameOf(f), dates = coming(f).length, q = (k, i, t, n) => `<button type="button" data-${k}><span>${ic(i, 24)}${n ? `<b>${n}</b>` : ''}</span>${t}</button>`;
  return `<section class="stg claimstg" id="hero"><div class="stg-in"><div class="stg-bar"><button type="button" class="gb" id="hm" aria-label="Back to my vehicles">${BACK}</button>${pill(f)}</div>
    <div class="stg-tx"><p class="k"><span>${esc(shortType(f.type))}</span> <span class="fid">${esc(f.fileId)}</span></p><h1 class="plate">${esc(v.top || 'Vehicle')}</h1>${v.rest ? `<p class="trim">${esc(v.rest)}</p>` : ''}</div>
    <div class="car" data-car="${esc(f.fileId)}">${carIn(f)}<div class="ph" id="ph"></div></div><span class="credit" id="phc" hidden></span>
    <div class="qa">${chatOn ? q('chat="1"', 'msg', 'Messages', f.unread || '') : ''}${q('go="docs"', 'doc', 'Documents')}${q('go="files"', 'cam', 'Add photos')}${dates ? q('go="days"', 'bell', 'Dates') : ''}</div></div></section>`;
}
// The header photo must show the same year, make and model. Wikimedia Commons files are named by year, make and model
// ("2023 Dodge Charger SXT, front.jpg"), so a file named for this exact model year is used, or the year next to it.
// If nothing matches, the header has no photo (never a different generation).
const TWO_WORD_MAKES = /^(land rover|alfa romeo|aston martin|rolls royce|mercedes benz)$/i;
const GENERIC_MODEL = /^(model|grand|range|santa|town|land|new|e|f|g|c|s|x)$/i;
const MODEL_ALIAS = { 'f-250': 'F-250 Super Duty', 'f-350': 'F-350 Super Duty' };
async function commonsCar(year, make, model) {
  const words = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  const mk = words(make), md = words(model);
  const j = await fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=' + encodeURIComponent('intitle:"' + year + ' ' + make + ' ' + model + '" filetype:bitmap') + '&prop=imageinfo&iiprop=url|size&iiurlwidth=1200').then((r) => r.json());
  const ok = Object.values((j.query || {}).pages || {}).sort((a, b) => a.index - b.index).filter((p) => {
    const t = p.title.replace(/^File:/, ''), tw = words(t), ii = (p.imageinfo || [])[0] || {};
    const rg = /^(\d{4})\s*[-–]\s*(\d{4})\b/.exec(t);   // "2020-2022 Ford F-250 ..." covers 2022
    return (new RegExp('^' + year + '\\b').test(t) || (rg && +rg[1] <= year && year <= +rg[2])) && mk.every((w) => tw.includes(w)) && md.every((w) => tw.includes(w)) &&
      !/interior|engine|dash|badge|wheel|logo|seat|trunk|cargo|crash|wreck|damage|cutaway|chassis|concept/i.test(t) && ii.width > ii.height * 1.2 && ii.thumburl;
  });
  // a front or side view first; a rear view only if that's all there is
  const p = ok.find((x) => !/\b(rear|back|tail)\b/i.test(x.title)) || ok[0]; if (!p) return null;
  const ii = p.imageinfo[0];
  return { src: ii.thumburl, page: ii.descriptionurl || ('https://commons.wikimedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_'))) };
}
async function carPhoto(f, fallback) {
  if (f.cut || isPic(f.photo)) return;
  const w = String(f.vehicle || '').split(/\s+/), year = parseInt(w[0], 10); if (!(year > 1900)) return;
  const two = TWO_WORD_MAKES.test((w[1] + ' ' + (w[2] || '')).replace(/-/g, ' ')), make = two ? w[1] + ' ' + w[2] : w[1], rest = w.slice(two ? 3 : 2);
  if (!make || !rest.length) return;
  const key = 'ec_ph4_' + [year, make, rest.slice(0, 2).join(' ')].join(' ').toLowerCase();
  let hit = null; try { hit = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  if (!hit) {
    try {
      const m1 = rest[0], m2 = rest.slice(0, 2).join(' '), tries = [];
      if (MODEL_ALIAS[m1.toLowerCase()]) tries.push(MODEL_ALIAS[m1.toLowerCase()]);
      if (rest.length > 2 && GENERIC_MODEL.test(m1)) tries.push(rest.slice(0, 3).join(' '));   // Range Rover Sport, Grand Cherokee L
      // two words only when that's the whole model name (Model X, Model 3), not a family name (Range Rover could be a Velar)
      if (rest.length > 1 && (!GENERIC_MODEL.test(m1) || rest.length === 2 || rest[1].length <= 2)) tries.push(m2);
      if (!GENERIC_MODEL.test(m1) || rest.length === 1) tries.push(m1);
      // the exact model year only: the year next to it can be a different generation (a 2023 Super Duty isn't a 2022)
      for (const m of tries) { hit = await commonsCar(year, make, m); if (hit) break; }
      try { localStorage.setItem(key, JSON.stringify(hit || { none: 1 })); } catch (e) {}
    } catch (e) { hit = null; }
  }
  if ((!hit || !hit.src) && fallback) hit = { src: 'https://www.estimateconsultants.com/images/vehicle-default.webp', ours: 1 };
  if (!hit || !hit.src) return;
  const img = new Image(); img.onload = () => { const ph = $('ph'); if (!ph) return; ph.style.backgroundImage = 'url("' + hit.src + '")'; ph.classList.add('on'); $('hero').classList.add('hasph');
    const c = $('phc'); if (c && !hit.ours) { c.hidden = false; c.textContent = 'Photo of the same model: Wikimedia Commons'; } };
  img.src = hit.src;
}
function setupHero(s) {
  const sv = s.vehicle || {}, v = sv.make && sv.model ? { top: [sv.year, titleCase(sv.make), sv.model].filter(Boolean).join(' '), rest: sv.trim || '' } : vehParts(sv.desc), t = (TYPES.find((x) => x[0] === s.type) || [])[1] || '';
  return `<div class="stg cardstg" id="hero"><div class="stg-in"><div class="stg-tx"><p class="k">${esc(t)}</p><p class="plate">${esc(v.top)}</p>${v.rest ? `<p class="trim">${esc(v.rest)}</p>` : ''}</div><div class="car">${CAROUT}<div class="ph" id="ph"></div></div></div>
    <span class="credit" id="phc" hidden></span></div>`;
}
// ---------- "Setting up your claim": the gauge fills as a progress meter ----------
function setupProgress() {
  const steps = [[0, 'Checking your details'], [10, 'Creating your claim file'], [30, 'Preparing your agreement'], [55, 'Setting up your payment'], [75, 'Getting your checklist ready'], [90, 'Almost done']];
  app.innerHTML = `<div class="loadr setupg" id="sg" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Setting up your claim">
    <svg width="200" height="130" viewBox="0 0 64 42" aria-hidden="true"><path d="M8 38a24 24 0 0 1 48 0" fill="none" stroke="#dde4dc" stroke-width="5" stroke-linecap="round"/>
    <path id="sgA" d="M8 38a24 24 0 0 1 48 0" fill="none" stroke="#2fa865" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
    <g id="sgN" style="transform-origin:32px 38px;transform:rotate(-90deg)"><path d="M32 38 32 19" stroke="#18201b" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="32" cy="38" r="3.6" fill="#18201b"/></svg>
    <div class="pct"><b id="sgP">0</b><span>%</span></div><p id="sgT">${esc(steps[0][1])}</p></div>`;
  let p = 0, fin = false, raf = 0, last = '', t0 = performance.now(), tf = 0, pf = 0, resolveDone = null;
  const draw = (v) => { const a = $('sgA'), n = $('sgN'), b = $('sgP'), t = $('sgT'), g = $('sg'); if (!a) return;
    a.setAttribute('stroke-dashoffset', String(100 - v)); n.style.transform = 'rotate(' + (-90 + 1.8 * v) + 'deg)'; b.textContent = Math.round(v); g.setAttribute('aria-valuenow', String(Math.round(v)));
    const s = (steps.filter((x) => v >= x[0]).pop() || steps[0])[1]; if (s !== last) { last = s; t.textContent = v >= 100 ? 'Done' : s; } };
  const tick = (now) => {
    // (the first frame's time can be a hair before t0: without the floor the meter went below 0, its label lookup threw, the
    // meter stopped and done() never answered, leaving the client on this screen with the claim already made. Dec 18 2026.)
    if (!fin) p = Math.max(0, 93 * (1 - Math.exp(-Math.max(0, now - t0) / 15000)));                // eases toward 93% while the server works
    else { const k = Math.min(1, (now - tf) / 650); p = pf + (100 - pf) * (1 - Math.pow(1 - k, 3)); if (k >= 1) { draw(100); setTimeout(resolveDone, 250); return; } }
    draw(p); raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  // done() always answers: the meter's finish normally, and a timer as the backstop if the meter is not running (a hidden tab
  // gets no frames)
  return { done: () => new Promise((res) => { fin = true; tf = performance.now(); pf = p; resolveDone = res; setTimeout(res, 2500); }), stop: () => cancelAnimationFrame(raf) };
}
// ---------- vehicle photos: one guided shot at a time ----------
const SHOT_ICON = { corner: '<path d="M6 30h52M12 30l5-11h26l9 11M17 30a4 4 0 1 0 8 0M41 30a4 4 0 1 0 8 0"/><path d="M44 12l8-6M52 6v6h-6"/>', side: '<path d="M4 32h56M8 32l6-12h30l10 12M14 32a4 4 0 1 0 8 0M42 32a4 4 0 1 0 8 0"/>',
  odo: '<circle cx="32" cy="24" r="16"/><path d="M32 24l9-7"/><path d="M24 34h16"/>', vin: '<rect x="10" y="12" width="44" height="24" rx="3"/><path d="M16 20h32M16 28h20"/>', seat: '<path d="M22 8h14l-2 22H24zM18 30h28v8H18z"/>', close: '<circle cx="28" cy="22" r="12"/><path d="M37 31l12 12"/>', tire: '<circle cx="32" cy="24" r="16"/><circle cx="32" cy="24" r="6"/>' };
// Same shots, names and order as the Vehicle Photo Guide; each tile shows the guide's example photo.
const SHOTS = {
  rf: ['Right front corner', 'rf', 'Passenger side, front. Stand back so the whole vehicle is in the photo.'], lf: ['Left front corner', 'lf', 'Driver side, front. Whole vehicle in the photo.'],
  rr: ['Right rear corner', 'rr', 'Passenger side, back. Whole vehicle in the photo.'], lr: ['Left rear corner', 'lr', 'Driver side, back. Whole vehicle in the photo.'],
  vin: ['VIN', 'vind', 'The sticker in the driver door jamb, or the plate through the windshield.'], odo: ['Odometer with mileage', 'odo', 'Turn the car on so the mileage shows. No need to start the engine.'],
  eng: ['Engine bay', 'eng', 'Hood open, the whole engine bay.'], ia: ['Interior from the driver door', 'ia', 'All four doors open.'], ib: ['Interior from the passenger door', 'ib', 'Front seats and dash.'],
  ic: ['Interior from the left rear door', 'ic', 'Back seats.'], id: ['Interior from the right rear door', 'id', 'Back seats.'],
  dmg: ['Damage or wear close-up', '', 'Scratches, dents, chips, stains, tears. Up close, in good light. Add as many as you need.'],
  mr: ['Right side', '', 'The whole bike from the right, on its stand. Stand back so both wheels are in the photo.'], ml: ['Left side', '', 'The whole bike from the left.'],
  mf: ['Front', '', 'Straight on from the front, with the headlight and forks.'], mb: ['Rear', '', 'Straight on from the back, with the plate.'],
  mvin: ['VIN', '', 'Stamped on the frame by the steering head (turn the bars to see it), or on the frame sticker.'], modo: ['Gauges with mileage', '', 'Key on so the mileage shows. No need to start it.'],
  meng: ['Engine', '', 'The engine from the side with the most detail.'], mfork: ['Forks and front wheel', '', 'Close enough to see the fork tubes and the wheel.'],
  mods: ['Added parts', '', 'Exhaust, seat, bags, audio, wheels, lights. One photo each, plus any receipts. Add as many as you need.']
};
// Motorcycles get their own photo list: from the make or model, or the switch in the photo sheet (remembered on this device).
const BIKE_MAKES = /\b(harley|indian|ducati|triumph|ktm|aprilia|mv agusta|moto guzzi|royal enfield|zero|husqvarna|vespa|piaggio|victory|buell|can-am|ural|benelli|cfmoto|kymco|sym|bimota|norton)\b/i;
const BIKE_MODELS = /\b(glide|softail|sportster|road king|gold ?wing|ninja|vulcan|shadow|rebel|cbr\d*[a-z]*|cb\d+[a-z]*|crf\d*[a-z]*|gsx[-\w]*|v-strom|hayabusa|boulevard|yzf[-\w]*|mt-\d+|xsr\d*|tenere|v star|r \d{3,4}|k 1600|s 1000|g 310|africa twin|grom|z\d{3}|versys|klr\d*|scout|chief|chieftain|tri glide|freewheeler|ryker)\b/i;
function isBike(f) { let o = null; try { o = localStorage.getItem('ec_bike_' + f.fileId); } catch (e) {} if (o === '1') return true; if (o === '0') return false; const d = String(f.vehicle || ''); return BIKE_MAKES.test(d) || BIKE_MODELS.test(d); }
function isShotNeed(x) { return x.id === 'photos' || /^vehicle photos$/i.test(x.name || ''); }
function shotsFor(f, x) { const hasOdo = (f.needs || []).some((n) => n.id === 'odo');
  if (isBike(f)) return ['mr', 'ml', 'mf', 'mb', 'mvin'].concat(hasOdo ? [] : ['modo'], ['meng', 'mfork', 'mods', 'dmg']);
  return ['rf', 'lf', 'rr', 'lr', 'vin'].concat(hasOdo ? [] : ['odo'], ['eng', 'ia', 'ib', 'ic', 'id', 'dmg']); }
function shotDone(x, k) { const nm = SHOTS[k][0].toLowerCase(); return (x.files || []).some((y) => String(y.name || '').toLowerCase().indexOf(nm) === 0); }
// The office's photo check asks for this shot again (files[].retake on its newest photo): the sentence, else ''.
function shotRetake(x, k) { const nm = SHOTS[k][0].toLowerCase(); const l = (x.files || []).filter((y) => String(y.name || '').toLowerCase().indexOf(nm) === 0); const y = l[l.length - 1]; return (y && y.retake) || ''; }
const READ_SHOTS = new Set(['vin', 'odo', 'mvin', 'modo']);
// One photo per screen: the example, what to take, "Take the photo" (the camera on a phone), "Choose from your photos",
// Back and Skip, and "3 of 12" at the top. Each photo sends in the background while the next one shows. "See all" shows
// every photo at once (and the motorcycle switch, and choosing many photos at once).
function photoTool(f, id, needId) {
  const x = (f.needs || []).find((n) => n.id === needId); if (!x) return; const keys = shotsFor(f, x), local = {};
  const m = document.createElement('div'); m.className = 'shotsheet'; document.body.appendChild(m); document.body.style.overflow = 'hidden';
  const close = () => { m.remove(); document.body.style.overflow = ''; claim(id); };
  for (const k of keys) { const rt = shotRetake(x, k); if (rt && !local[k]) { local[k] = 'warn'; local['w_' + k] = rt; local['s_' + k] = 1; } }
  const isDone = (k) => (shotDone(x, k) && local[k] !== 'warn') || local[k] === 'ok' || local[k] === 'up';
  // A VIN or odometer photo is read by the office in the next minute: if it can't be read, it is asked for again here.
  const watchShot = async (ff, k, up) => {
    for (let t = 0; t < 8 && document.body.contains(m); t++) {
      await new Promise((r) => setTimeout(r, 6000));
      if (!document.body.contains(m) || local[k] !== 'ok') return;
      let c = null; try { c = await call('p2_photo_check', { fileId: ff.fileId, k: up }); } catch (e) { c = null; }
      if (c && c.ok && c.retake) { local[k] = 'warn'; local['w_' + k] = c.retake; local['s_' + k] = 1; draw(); return; }
      if (c && c.ok && c.read) return;
    }
  };
  let at = Math.max(0, keys.findIndex((k) => !isDone(k))), mode = keys.every(isDone) ? 'all' : 'one';
  const next = () => { const i = keys.findIndex((k, j) => j > at && !isDone(k)); if (i < 0) mode = 'all'; else at = i; draw(); };
  const bar = (done) => `<div class="shotbar"><button class="link" type="button" id="shx">${mode === 'all' ? 'Done' : 'Close'}</button><b>Vehicle photos</b><span class="muted">${done} of ${keys.length}</span></div>
      <div class="shotprog"><i style="width:${Math.round(done / keys.length * 100)}%"></i></div>`;
  const draw = () => {
    const done = keys.filter((k) => shotDone(x, k) || local[k] === 'ok').length;
    if (mode === 'one') {
      const k = keys[at], s = SHOTS[k], st = local[k] || (shotDone(x, k) ? 'ok' : ''), many = k === 'dmg' || k === 'mods';
      const pic = local['t_' + k] ? `<img src="${local['t_' + k]}" alt="">` : s[1] ? `<img src="/guide/${s[1]}.webp?v=2" alt=""><em>Example</em>` : `<span class="nopic"><svg viewBox="0 0 64 44" width="84" height="60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${SHOT_ICON.close}</svg></span>`;
      m.innerHTML = bar(done) + `<div class="shotone"><p class="meta">Photo ${at + 1} of ${keys.length}</p><h2 class="h">${esc(s[0])}</h2><p class="lead">${esc(s[2])}</p>
        <div class="shotpic">${pic}</div>
        ${st === 'ok' ? `<p class="gotit">${TICK}Received</p>` : st === 'warn' ? `<p class="err">${esc(local['w_' + k])}${local['s_' + k] ? '' : ' Take it again, or skip it.'}</p>` : ''}
        <div class="stack mt-s"><label class="btn red" for="sh_c">${CAM}${st === 'ok' || st === 'warn' ? 'Take it again' : 'Take the photo'}</label><input type="file" id="sh_c" data-k="${k}" accept="image/*" capture="environment" ${many ? 'multiple' : ''} hidden>
        <label class="btn ghost" for="sh_l">Choose from your photos</label><input type="file" id="sh_l" data-k="${k}" accept="image/*" ${many ? 'multiple' : ''} hidden></div>
        <div class="shotnav"><button class="link" type="button" id="shp"${at ? '' : ' disabled'}>Back</button><button class="link" type="button" id="shs">${st === 'ok' ? 'Next' : 'Skip'}</button></div>
        <p class="mt-s" style="text-align:center"><button class="link" type="button" id="sha">See all ${keys.length} photos</button></p></div>`;
      $('shp').onclick = () => { if (at > 0) { at--; draw(); } };
      $('shs').onclick = () => { if (at >= keys.length - 1) { mode = 'all'; return draw(); } at++; draw(); };
      $('sha').onclick = () => { mode = 'all'; draw(); };
      m.querySelectorAll('input[data-k]').forEach((inp) => { inp.onchange = () => { const l = [...inp.files]; inp.value = ''; if (!l.length) return; l.forEach((file, i) => sendShot(inp.dataset.k, file, i)); next(); }; });
    } else {
      m.innerHTML = bar(done) + `<p class="meta shothint">${done === keys.length ? 'All photos received. Thank you.' : 'Tap a photo to take it. Daylight, level ground, the whole vehicle in frame, and no people in the photos.'}</p>
      <div class="shots">${keys.map((k) => { const s = SHOTS[k], st = local[k] || (shotDone(x, k) ? 'ok' : '');
        const pic = local['t_' + k] ? `<img src="${local['t_' + k]}" alt="">` : s[1] ? `<img class="ex" src="/guide/${s[1]}.webp?v=2" alt="" loading="lazy"><em>Example</em>` : `<span class="nopic"><svg viewBox="0 0 64 44" width="56" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${SHOT_ICON.close}</svg></span>`;
        return `<button class="shot ${st}" type="button" data-go="${k}"><span class="pic">${pic}${st === 'ok' ? '<span class="si"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#ffffff" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg></span>' : st === 'up' ? '<span class="si up"><span class="sp"></span></span>' : ''}</span>
          <span class="sn">${esc(s[0])}</span><span class="sd">${st === 'warn' ? esc(local['w_' + k]) + ' Tap to retake.' : esc(s[2])}</span></button>`; }).join('')}</div>
      <div class="shotfoot stack"><button class="btn red" type="button" id="shd">Done</button><label class="btn ghost" for="shlib">Choose several photos at once</label><input type="file" id="shlib" accept="image/*" multiple hidden>
      <button class="link mt-s" type="button" id="shkind">${isBike(f) ? 'Not a motorcycle? Show the car photo list' : 'Is it a motorcycle? Show the motorcycle photo list'}</button></div>`;
      m.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { at = keys.indexOf(b.dataset.go); mode = 'one'; draw(); }; });
      // Done with some photos skipped: the client says so, and the office counts the photos as received (p2_photos_done).
      if ($('shd')) $('shd').onclick = async () => {
        const sending = keys.filter((k) => local[k] === 'up').length, miss = keys.filter((k) => k !== 'dmg' && k !== 'mods' && !isDone(k));
        if (sending) { toast(sending === 1 ? 'Still sending 1 photo. Keep this open a moment.' : 'Still sending ' + sending + ' photos. Keep this open a moment.', 5000); return; }
        if (!miss.length) return close();
        if (!keys.some(isDone)) return toast('Take at least one photo first.');
        if (!(await askChoice(miss.length === 1 ? 'Send without 1 photo?' : 'Send without ' + miss.length + ' photos?', 'Skipped: ' + miss.map((k) => SHOTS[k][0]).join(', ') + '. We’ll ask if we need them.', 'Yes, I’m done'))) return;
        try { const j = await call('p2_photos_done', { fileId: f.fileId, need: needId }); if (!j.ok) return toast(j.message || 'Couldn’t save it. Try again.'); S.files = j.files || S.files; snap.save(); close(); }
        catch (e) { toast('Couldn’t save it. Check your connection and try again.'); }
      };
      $('shkind').onclick = () => { try { localStorage.setItem('ec_bike_' + f.fileId, isBike(f) ? '0' : '1'); } catch (e) {} m.remove(); document.body.style.overflow = ''; photoTool(f, id, needId); };
      $('shlib').onchange = () => { const l = [...$('shlib').files]; $('shlib').value = ''; const open = keys.filter((k) => !isDone(k)); l.forEach((file, i) => sendShot(open[i] || 'dmg', file, i)); };
    }
    // Close: say what's still sending and which shots are still missing before leaving.
    $('shx').onclick = async () => {
      const sending = keys.filter((k) => local[k] === 'up').length, miss = keys.filter((k) => k !== 'dmg' && k !== 'mods' && !isDone(k));
      if (sending) { toast(sending === 1 ? 'Still sending 1 photo. Keep this open a moment.' : 'Still sending ' + sending + ' photos. Keep this open a moment.', 5000); return; }
      if (miss.length && !(await askChoice(miss.length === 1 ? '1 photo still to take' : miss.length + ' photos still to take', 'Still needed: ' + miss.map((k) => SHOTS[k][0]).join(', ') + '. You can come back and finish later.', 'Finish later'))) return;
      close();
    };
  };
  const sendShot = async (k, file, n) => {
    local[k] = 'up'; try { local['t_' + k] = URL.createObjectURL(file); } catch (e) {} draw();
    try {
      const url = URL.createObjectURL(file), img = await loadImg(url); const pm = photoMeasure(img), why = pm.why;
      const data = shrink(img), hash = await sha256(Uint8Array.from(atob(data.slice(0, 4000)), (c) => c.charCodeAt(0)).buffer);
      const name = SHOTS[k][0] + (n ? ' ' + (n + 1) : '') + '.jpg';
      // Weak signal: try again in the background (after 3, 8 and 20 seconds, and when the phone is back online).
      let j = null;
      for (let t = 0; t < 4 && !j; t++) {
        try { j = await call('p2_upload', { fileId: f.fileId, need: needId, name, mime: 'image/jpeg', data, hash: hash + k + n, m: pm.m }); }
        catch (e) { if (t === 3) throw e; if (!navigator.onLine) await new Promise((r) => window.addEventListener('online', r, { once: true })); else await new Promise((r) => setTimeout(r, [3000, 8000, 20000][t])); }
      }
      if (!j.ok && !j.dup) throw new Error(j.message || 'Couldn’t send it.');
      if (j.files) { S.files = j.files; snap.save(); const nf = S.files.find((y) => y.fileId === f.fileId); const nx = nf && (nf.needs || []).find((y) => y.id === needId); if (nx) x.files = nx.files; }
      // The office's photo check: its own sentence when the photo should be taken again (one photo at a time).
      const ck = j.check || null;
      if (ck && ck.retake) { local[k] = 'warn'; local['w_' + k] = ck.retake; local['s_' + k] = 1; }
      else if (why && !ck) { local[k] = 'warn'; local['w_' + k] = why; } else local[k] = 'ok';
      SENT[f.fileId] = x.name;
      if (ck && ck.k && !ck.retake && READ_SHOTS.has(k)) watchShot(f, k, ck.k);
    } catch (e) { local[k] = 'warn'; local['w_' + k] = 'Didn’t send. Check your signal.'; }
    if (document.body.contains(m)) draw();
  };
  draw();
}

// ---------- uploads: photo check, shrink, duplicate catch ----------
function readAs(file, how) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r[how](file); }); }
async function sha256(buf) {
  try { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
  catch (e) { const u = new Uint8Array(buf); let h1 = 0x811c9dc5, h2 = 0x01000193; for (let i = 0; i < u.length; i++) { h1 = Math.imul(h1 ^ u[i], 16777619) >>> 0; h2 = Math.imul(h2 ^ u[i], 2246822519) >>> 0; } return 'f' + h1.toString(16) + h2.toString(16) + u.length.toString(16); }
}
function loadImg(url) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
// Dark, blurry or tiny photos get a second look before they're sent. photoMeasure also gives the measures, sent with a
// photo so the office records them and asks for a retake in its own words (office lib/photo-check.js).
function photoCheck(img) { return photoMeasure(img).why; }
function photoMeasure(img) {
  const w = 360, h = Math.max(1, Math.round(img.naturalHeight * w / img.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data, gray = new Float32Array(w * h);
  let sum = 0; for (let i = 0; i < w * h; i++) { const v = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; gray[i] = v; sum += v; }
  let n = 0, m = 0, m2 = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w] - 4 * gray[i]; n++; m += l; m2 += l * l; }
  const varL = n ? m2 / n - (m / n) * (m / n) : 999, mean = sum / (w * h);
  const mm = { w: img.naturalWidth, h: img.naturalHeight, mean: Math.round(mean * 100) / 100, lap: Math.round(varL * 100) / 100 };
  if (Math.min(img.naturalWidth, img.naturalHeight) < 600) return { why: 'This photo is very small, so details may not show.', m: mm };
  if (mean < 40) return { why: 'This photo looks too dark to read.', m: mm };
  if (varL < 20) return { why: 'This photo looks blurry.', m: mm };
  return { why: '', m: mm };
}
function shrink(img) { const max = 2000, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; }
// What a client can usually do if they don't accept (by the accident state), and a nudge to talk with an attorney.
const OPTS = {
  NC: ['An appraisal may be available if fault isn’t in dispute and you’re more than $2,000 apart (or 25% of the car’s value, if that’s less). N.C. Gen. Stat. § 20-279.21(d1).', 'Small claims court handles claims up to $10,000.'],
  SC: ['Magistrate court handles claims up to $7,500.', 'South Carolina’s property damage arbitration may also be available.'],
  GA: ['Under O.C.G.A. § 33-4-7, if the insurer doesn’t pay within 60 days of a written settlement demand sent by certified mail, and you later recover at least that amount, it can owe a penalty and attorney’s fees.', 'Magistrate court handles claims up to $15,000.'],
  VA: ['The small claims division of general district court handles claims up to $5,000.'],
  TN: ['General sessions court handles civil cases up to $25,000.'],
  FL: ['Small claims court handles claims up to $8,000.'],
  TX: ['Justice court handles claims up to $20,000.']
};
function optionsBlock(f) {
  const c = String(f.acc || '').toUpperCase(), stt = STATES[c], list = (OPTS[c] || ['Small claims court is available in every state. Your state court’s website lists the limit.']).slice();
  if (stt) list.push('You generally have ' + stt.dl + ' years from the accident to file suit.');
  return `<div class="note mt"><p style="margin:0 0 8px;color:#fff;font-weight:600">If you don’t accept${stt ? ', your usual options in ' + esc(stt.n) + ' are' : ', your usual options are'}:</p><ul style="margin:0;padding-left:18px">${list.map((x) => `<li style="margin:4px 0">${esc(x)}</li>`).join('')}</ul>
  <p style="margin:10px 0 0">An attorney can help you weigh these before you decide, and many offer a free first consultation. Our appraisal can be used in any of these.</p><p class="meta" style="margin:8px 0 0">General information, not legal advice.</p></div>`;
}
// Who we speak to the insurer for (full service, NC appraisal, total loss); self-service clients handle the insurer themselves.
function FULLSVC(f) { return !/self[- ]service/i.test(f.type || '') && (f.kind === 'dv' || f.kind === 'tl'); }
// Stripe's payment form right on the page.
function loadStripe() { return window.Stripe ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://js.stripe.com/v3/'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function payHere(pk, secret, fileId, invId) {
  const m = document.createElement('div'); m.className = 'sheet paysheet';
  m.innerHTML = '<div class="sheetbox" role="dialog" aria-modal="true" aria-label="Payment"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 class="h2" style="margin:0">Payment</h2><button class="link" type="button" id="pclose">Close</button></div><div id="pform"><div class="boot" style="padding:40px 0"><span class="sp"></span></div></div><p class="meta" style="margin-top:10px">Paid securely through Stripe. Your card details never reach us.</p></div>';
  document.body.appendChild(m);
  let co = null; $('pclose').onclick = () => { try { co && co.destroy(); } catch (e) {} m.remove(); };
  try { await loadStripe(); const stripe = window.Stripe(pk); co = await stripe.initEmbeddedCheckout({ fetchClientSecret: async () => secret, onComplete: async () => { try { co && co.destroy(); } catch (e) {} m.remove(); if (fileId) paidBack(fileId, invId, ''); } }); $('pform').innerHTML = ''; co.mount('#pform'); }
  catch (e) { m.remove(); toast('Couldn’t load the payment form. Check your connection and try again.'); }
}
function askChoice(title, text, yes) {
  return new Promise((res) => {
    const m = document.createElement('div'); m.className = 'sheet';
    m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true"><h2 class="h2">${esc(title)}</h2><p class="meta" style="margin:0 0 16px">${esc(text)}</p><div class="stack"><button class="btn ghost" type="button" data-a="1">${esc(yes)}</button><button class="btn ghost" type="button" data-a="0">Go back</button></div></div>`;
    document.body.appendChild(m); m.querySelectorAll('button').forEach((b) => { b.onclick = () => { m.remove(); res(b.dataset.a === '1'); }; }); m.querySelector('button').focus();
  });
}
// ---------- letters the client can fill in, print, email to themselves or save on the claim ----------
const LT = (f) => f.letter || {};
const fmt$ = (n) => { const v = Number(String(n || '').replace(/[^\d.]/g, '')); return v ? '$' + v.toLocaleString('en-US', Math.round(v * 100) % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }) : ''; };
const todayStr = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const SELF = (f) => /self[- ]service/i.test(f.type || '');
// The demand and follow-up letters and the small claims sheet need the appraisal's amount: offered once it is there.
const APPR = (f) => !!(LT(f).dv || (f.docs || []).some((d) => /apprais/i.test(String(d.name || ''))));
// Mailing addresses an insurer itself publishes for claims mail (checked Dec 4, 2026); same as the guide sent with the
// appraisal. Only USAA publishes one; everyone else uses the claim office address on the insurer's letter.
const CARRIERS = [];   // (no insurer's mailing address is printed: Kevin, Dec 13 2026)
const GUIDE_NONE = ['NE', 'MI', 'MA'];
const LETTERS = {
  guide: {
    title: 'Your claim guide', sub: 'What to expect, the steps to follow, insurers’ claims contacts, and our money-back guarantee.', sheet: true, look: 'ec',
    // The website's claim guide for the accident's state (openGuide). Not for Nebraska or Michigan (no diminished value),
    // nor Massachusetts (no certified appraisals). A North Carolina file is self-service only when the two values were too
    // close for the state's appraisal (the office app changes it), so it gets the guide too.
    when: (f) => f.kind === 'dv' && SELF(f) && !GUIDE_NONE.includes(String(f.acc || '').toUpperCase()),
    // Same as the guide sent with the appraisal (main site lib/dvself-render.js). Kevin, Dec 4 2026: nothing to write in about
    // the vehicle; major insurers' contacts; check the insurer's appraisal; send, wait 20 days, follow up every 2-3 days for 2
    // weeks and keep a log; then the insurance department complaint with all the correspondence, before small claims.
    // Kevin, Dec 23 2026: the complaint is the owner's choice; the guarantee needs only the insurer's written denial or final written offer.
    fields: () => [],
    body: (v, f) => {
      const c = String(f.acc || '').toUpperCase(), st = STATES[c], where = st ? st.n : 'your state', dept = 'the ' + where + ' insurance department';
      const opts = (OPTS[c] || ['Small claims court is available in every state. Your state court’s website lists the limit and the filing fee.']).slice();
      return [
        ['What to expect', 'Insurers often deny diminished value at first or make a low offer. That is common, and it is not the end of your claim. You have a report backed by real trade-in offers for your actual vehicle, not a formula.',
          'If the insurer sends its own appraisal or valuation, check:',
          '• Its comparable vehicles. Comps that have accidents on their own history make your loss look smaller. Ask for the vehicle history on each one.',
          '• The rate per mile it used. A high mileage deduction lowers the value it starts from. Compare it with the rate in your appraisal.',
          '• How it calculated the loss. Formulas such as “17c” cap the loss and cut it further for damage and mileage. Ask for the calculation in writing and compare it with the market data in your appraisal.'].join('\n'),
        ['The steps', '1. Send your demand. Mail the demand letter, our appraisal and the final repair invoice by certified mail, return receipt requested, to the claim office address on the insurer’s letter to you. Email the same documents to the adjuster the same day, with the claim number in the subject line.',
          '2. Wait 20 days. Give the insurer 20 days to answer in writing.',
          '3. After the 20 days, follow up every 2–3 days for 2 weeks. If you have no answer, or no fair answer, by the end of the 20 days, email and call the adjuster. If the adjuster doesn’t answer, ask for the supervisor. Ask for every answer, offer and denial in writing.',
          '4. Keep a log of everything. Write down every call, email and letter: the date, the time, who you spoke with and what was said. Keep the certified mail receipts, the return cards and every email.',
          '5. You can file a complaint with ' + dept + '. This step is your choice, and our guarantee does not require it. If you file, do it before any court filing. Filing is free and online. Send the department all of your correspondence: the demand letter, the appraisal, the repair invoice, every letter, offer and denial from the insurer, your follow-up emails, your log and the certified mail receipts. The insurer has to answer the department in writing. Find the department at content.naic.org/state-insurance-departments.',
          '6. If there is still no fair answer. Some owners consider small claims court against the at-fault driver. ' + opts.join(' ') + (st ? ' A suit in ' + st.n + ' generally has to be filed within ' + st.dl + ' years of the accident, so keep that date in mind while you wait.' : '') + ' ' + (function () { const m = /(?:claims|cases) up to (\$[\d,]+)/.exec(opts.join(' ')); return 'If the diminished value in your appraisal is more than ' + (m ? 'the ' + m[1] + ' limit' : 'your state’s small claims limit') + ', that court can’t award all of it: consult an attorney licensed in your state about your options before you file anything.'; })() + ' Under the limit too, talk with an attorney licensed in your state before deciding. The small claims prep sheet in your portal lists what to bring.'].join('\n'),
        ['Where to mail it', 'Mail your demand to the claim office address printed on the insurer’s letters to you. It goes straight to the office handling your claim. If you can’t find it, call the insurer’s claims number and ask the adjuster for the mailing address and email for your claim number.']
          .concat(CARRIERS.map((x) => x.n + ' publishes this claims address: ' + x.mail + '.')).join('\n'),
        ['What they say, and your answer', '“We don’t pay diminished value.” Ask for that in writing, with the law or policy language they rely on.',
          '“It was repaired properly.” A proper repair doesn’t remove the accident from the vehicle’s history, and buyers pay less for it.',
          '“Our formula says less.” Ask for the calculation. Your appraisal uses real trade-in offers and comparable vehicles.',
          '“You haven’t sold it.” The value dropped on the day of the accident. You don’t have to sell to claim it.',
          '“This is our final offer.” Ask for it in writing with the reason, and keep it. Steps 5 and 6 are your next options.'].join('\n'),
        ['Your contact log'].concat(Array(8).fill('Date and time ________   Who ______________   Call, email or letter ______   What was said ______________________________')).join('\n'),
        // Kevin, Dec 4 2026: follow the guide's steps, then send the insurer's written denial or final written offer to
        // receive the refund (Dec 23 2026: no insurance department complaint needed); it does not apply when the client recovers at least twice our fee.
        ['Our money-back guarantee', 'Follow the steps in this guide. If the insurer denies your claim, or pays less than $598, send us the insurer’s written denial or its final written offer, and we refund what you paid for the self-service appraisal.',
          'It does not apply if you recover $598 or more. Email it to customerservice@estimateconsultants.com. A complaint to the insurance department and going to court are not required. It is not a promise the insurer will pay.'].join('\n'),
        'Not legal advice\nThis is general information and we are not a law firm. Rules differ by state. Talk with an attorney licensed in your state before a deadline, a complaint or a court filing.'];
    }
  },
  demand: {
    title: 'Diminished value demand letter', sub: 'To the at-fault driver’s insurer, asking them to pay your diminished value.',
    when: (f) => f.kind === 'dv' && SELF(f) && APPR(f),
    fields: (f) => [['carrier', 'Insurance company', LT(f).carrier], ['adj', 'Adjuster’s name', LT(f).adj], ['claim', 'Claim number', LT(f).claim], ['atFault', 'Their insured (the at-fault driver)', LT(f).atFault],
      ['dol', 'Date of the accident', LT(f).dol], ['vin', 'VIN', LT(f).vin], ['amount', 'Diminished value from your appraisal', fmt$(LT(f).dv)], ['days', 'Days to respond', '30'],
      ['name', 'Your name', LT(f).name || (S.account || {}).name], ['address', 'Your mailing address', String(LT(f).address || '').replace(/\s*\n\s*/g, ', ')], ['phone', 'Your phone', fmtPhone((S.account || {}).phone || '')], ['email', 'Your email', (S.account || {}).email]],
    body: (v, f) => [todayStr(), [v.carrier, v.adj ? 'Attn: ' + v.adj : ''].filter(Boolean).join('\n'),
      ['Re: Diminished value claim', v.claim ? 'Claim number: ' + v.claim : '', v.atFault ? 'Your insured: ' + v.atFault : '', v.dol ? 'Date of loss: ' + v.dol : '', 'Vehicle: ' + [f.vehicle, v.vin ? 'VIN ' + v.vin : ''].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
      'Dear ' + (v.adj || 'Claims Adjuster') + ',',
      'I am making a claim for the diminished value of my vehicle, which was damaged in the accident on ' + (v.dol || '[date]') + ' caused by your insured. Even after proper repairs, a vehicle with an accident on its history sells for less than the same vehicle without one.',
      'An independent appraisal from Estimate Consultants puts the diminished value of my vehicle at ' + (v.amount || '[amount]') + '. A copy of the appraisal is enclosed.',
      'Please pay ' + (v.amount || '[amount]') + ' for the diminished value of my vehicle. I ask for a written response within ' + (v.days || '30') + ' days of the date of this letter. If you disagree with the amount, please explain in writing how you reached your figure and send me any appraisal or valuation you relied on.',
      'You can reach me at ' + [v.phone, v.email].filter(Boolean).join(' or ') + '.',
      'Sincerely,\n\n\n' + (v.name || '') + (v.address ? '\n' + v.address : '')]
  },
  followup: {
    title: 'Follow-up letter', sub: 'If the insurer hasn’t answered your demand.',
    when: (f) => f.kind === 'dv' && SELF(f) && APPR(f),
    fields: (f) => [['carrier', 'Insurance company', LT(f).carrier], ['adj', 'Adjuster’s name', LT(f).adj], ['claim', 'Claim number', LT(f).claim], ['sent', 'Date you sent your demand', ''],
      ['amount', 'Amount you asked for', fmt$(LT(f).dv)], ['days', 'Days to respond', '14'], ['name', 'Your name', LT(f).name || (S.account || {}).name], ['phone', 'Your phone', fmtPhone((S.account || {}).phone || '')], ['email', 'Your email', (S.account || {}).email]],
    body: (v, f) => [todayStr(), [v.carrier, v.adj ? 'Attn: ' + v.adj : ''].filter(Boolean).join('\n'),
      ['Re: Diminished value claim, follow-up', v.claim ? 'Claim number: ' + v.claim : '', 'Vehicle: ' + f.vehicle].filter(Boolean).join('\n'),
      'Dear ' + (v.adj || 'Claims Adjuster') + ',',
      'On ' + (v.sent || '[date]') + ', I sent you a demand for ' + (v.amount || '[amount]') + ' for the diminished value of my vehicle, along with an independent appraisal. I have not received a response.',
      'Please respond in writing within ' + (v.days || '14') + ' days of the date of this letter, either with payment or with an explanation of your position and any valuation you relied on.',
      'You can reach me at ' + [v.phone, v.email].filter(Boolean).join(' or ') + '.',
      'Sincerely,\n\n\n' + (v.name || '')]
  },
  smallclaims: {
    title: 'Small claims prep sheet', sub: 'What to gather and know before filing. Print it and fill in the blanks.', sheet: true,
    when: (f) => f.kind === 'dv' && ((SELF(f) && APPR(f)) || (f.decision && f.decision.choice === 'decline')),
    fields: (f) => [['atFault', 'The at-fault driver (who you’d file against)', LT(f).atFault], ['carrier', 'Their insurance company', LT(f).carrier], ['claim', 'Claim number', LT(f).claim],
      ['dol', 'Date of the accident', LT(f).dol], ['amount', 'Diminished value from your appraisal', fmt$(LT(f).dv)], ['offer', 'The insurer’s last offer', f.offer != null ? fmt$(f.offer) : '']],
    body: (v, f) => {
      const c = String(f.acc || '').toUpperCase(), st = STATES[c], opts = (OPTS[c] || []).filter((x) => /court/i.test(x));
      return [
        ['Your claim', 'Vehicle: ' + f.vehicle, 'Date of the accident: ' + (v.dol || '________'), 'Claim number: ' + (v.claim || '________'), 'Their insurer: ' + (v.carrier || '________'),
          'Your appraisal: ' + (v.amount || '________') + '     Their last offer: ' + (v.offer || '________')].join('\n'),
        ['Who you file against', 'In most states you file against the at-fault driver, not their insurance company: ' + (v.atFault || '________') + '. Their insurer usually handles the defense.'].join('\n'),
        ['Where and how much', (opts.length ? opts.join(' ') : 'File in small claims court in the county where the accident happened or where the driver lives. Your state court’s website lists the limit and filing fee.'),
          st ? 'You generally have ' + st.dl + ' years from the accident to file in ' + st.n + '.' : '', 'Filing fee: ________     Court: ________________'].filter(Boolean).join('\n'),
        ['What to bring (three copies of each: the judge, the other side, you)', '☐ Your diminished value appraisal', '☐ The final repair invoice', '☐ Photos of the damage and the repaired car',
          '☐ The police or accident report', '☐ Your demand letter and anything the insurer sent back', '☐ Proof of the insurer’s offers (letters or emails)', '☐ Proof the other driver was at fault (report, photos, witness names)'].join('\n'),
        ['Timeline', 'Accident: ____________', 'Repairs done: ____________', 'Demand sent: ____________', 'Insurer’s answer: ____________', 'Filed: ____________', 'Hearing: ____________'].join('\n'),
        'Notes\n\n\n\n'];
    }
  }
};
// The client bought the Valuation Report, not the certified appraisal: the money-back guarantee is not theirs to be told of.
const reportOnly = (f) => !!(f.dvOptions && f.dvOptions.chosen && (f.dvOptions.options || []).some((x) => x.key === f.dvOptions.chosen.key && !x.certified && !x.guarantee));
function lettersBlock(f) {
  const avail = Object.keys(LETTERS).filter((k) => LETTERS[k].when(f)), saved = f.letters || [];
  if (!avail.length && !saved.length) return '';
  const nc = '';
  return `${nc}<p class="meta" style="margin:0 0 10px">Fill these in with your details. Then print them, email them to yourself, or save them here.</p>
  <div class="list">${avail.map((k) => `<div class="li"><span class="bd"><span class="nm" style="font-weight:600">${esc(LETTERS[k].title)}</span><span class="d">${esc(k === 'guide' && reportOnly(f) ? 'What to expect, the steps to follow and insurers’ claims contacts.' : LETTERS[k].sub)}</span></span><button class="btn ghost sm" type="button" data-letter="${k}">${k === 'guide' ? 'Open' : 'Fill in'}</button></div>`).join('')}
  ${saved.map((x) => `<div class="li"><span class="bd"><span class="nm" style="font-weight:600">${esc(x.name)}</span><span class="d">Saved ${esc(x.at)}</span></span><button class="btn ghost sm" type="button" data-saved="${esc(x.id)}">Download</button></div>`).join('')}</div>
  <p class="meta" style="margin-top:8px">General information, not legal advice.</p>`;
}
// The claim guide for the accident's state, made by the website (main site lib/dvself-render.js, the same guide sent
// with the appraisal). The portal's server asks the website for it (p2_guide: the website's key never reaches the
// browser) and answers {ok, url, pdf, name} or {ok:false, error: guide_needs_state | dv_not_offered |
// certified_not_offered}. A server without p2_guide yet: the guide drawn here (LETTERS.guide), as before.
const GUIDE_ERR = {
  dv_not_offered: 'We don’t offer diminished value claims for accidents in that state, so there is no claim guide for it.',
  certified_not_offered: 'Certified appraisals aren’t offered for that state, so there is no claim guide for it.',
};
async function openGuide(f, id, btn, state) {
  busy(btn, true);
  let r = null;
  try { r = await call('p2_guide', Object.assign({ fileId: f.fileId }, state ? { state } : {})); } catch (e) { r = null; }
  busy(btn, false);
  if (r && r.ok && (r.pdf || r.url)) return guideSheet(r);
  if (r && r.error === 'guide_needs_state') return guideState(f, id);
  if (r && GUIDE_ERR[r.error]) return toast(GUIDE_ERR[r.error], 7000);
  // Anything else (a server without p2_guide yet, an error, no answer): the guide drawn here, never an error message.
  return openLetter(f, id, 'guide');
}
// The accident's state, when the claim doesn't have it yet (the guide is written for that state's rules).
function guideState(f, id) {
  const m = document.createElement('div'); m.className = 'sheet paysheet';
  const opts = Object.keys(STATES).filter((c) => !GUIDE_NONE.includes(c)).map((c) => `<option value="${c}">${esc(STATES[c].n)}</option>`).join('');
  m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-labelledby="gst"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:12px"><h2 class="h2" id="gst" style="margin:0">Your claim guide</h2><button class="link" type="button" id="gsx">Close</button></div>
    <label class="f" for="gss">State where the accident happened</label><select class="in" id="gss"><option value=""></option>${opts}</select>
    <p class="err" id="gse"></p><button class="btn red mt-s" type="button" id="gsg">Open your claim guide</button></div>`;
  document.body.appendChild(m);
  $('gsx').onclick = () => m.remove();
  $('gsg').onclick = async () => { const c = $('gss').value; if (!c) { $('gse').textContent = 'Pick the state.'; return; } m.remove(); await openGuide(f, id, null, c); };
}
function guideSheet(r) {
  const m = document.createElement('div'); m.className = 'sheet paysheet';
  m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-labelledby="gdt"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:12px"><h2 class="h2" id="gdt" style="margin:0">Your claim guide</h2><button class="link" type="button" id="gdx">Close</button></div>
    <p class="meta" style="margin:0 0 12px">${esc(r.name || 'Your claim guide.pdf')}</p>
    <a class="btn red" id="gdo" href="${esc(r.pdf || r.url)}" target="_blank" rel="noopener">Open your claim guide</a></div>`;
  document.body.appendChild(m);
  $('gdx').onclick = () => m.remove();
  $('gdo').onclick = () => setTimeout(() => m.remove(), 300);
}

// A sheet in the look of our reports (dark title band, numbered steps, boxed guarantee): used for the claim guide.
function guideHtml(title, parts) {
  const line = (t) => { const n = /^(\d)\.\s+(.*)$/.exec(t), q = /^(“[^”]+”)\s*(.*)$/.exec(t);
    return n ? `<div class="st"><i>${n[1]}</i><span>${esc(n[2])}</span></div>` : q ? `<p><b>${esc(q[1])}</b> ${esc(q[2])}</p>` : `<p>${esc(t)}</p>`; };
  const body = parts.map((t, k) => { const [h, ...r] = t.split('\n'), cls = /guarantee/i.test(h) ? 'sec box' : /legal advice/i.test(h) ? 'sec fine' : k === 0 ? 'sec top' : 'sec';
    return `<div class="${cls}"><h2>${esc(h)}</h2>${r.map(line).join('')}</div>`; }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{margin:.42in}*{box-sizing:border-box}body{font:9.1pt/1.36 'Inter Tight',Inter,Arial,Helvetica,sans-serif;color:#141113;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd{background:#141113;color:#fff;border-radius:14px;padding:14px 20px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px}.hd b{font-size:9pt;letter-spacing:.2em;font-weight:800}.hd h1{font-size:22pt;line-height:1.05;margin:8px 0 0;font-weight:800;letter-spacing:-.01em}.hd span{font-size:8.5pt;color:#c9c4c5;text-align:right}
.sec{margin-top:8px;break-inside:avoid}.sec h2{font-size:8pt;letter-spacing:.16em;text-transform:uppercase;color:#6b6466;margin:0 0 5px;padding-bottom:4px;border-bottom:1px solid #e3dfdf;font-weight:800}.sec p{margin:0 0 2px}
.top p:first-of-type{font-size:12.5pt;font-weight:800}.st{display:flex;gap:10px;align-items:flex-start;margin:0 0 3px}.st i{flex:none;width:19px;height:19px;border-radius:50%;background:#141113;color:#fff;font:800 9pt/19px Arial,sans-serif;text-align:center;font-style:normal}
.box{background:#f6f3f2;border-radius:12px;padding:9px 14px;border-left:4px solid #141113}.box h2{border:0;color:#141113;padding:0}.fine{color:#6b6466;font-size:8.5pt}.fine h2{border:0;padding:0;margin-bottom:2px}
.ft{margin-top:8px;padding-top:6px;border-top:1px solid #e3dfdf;font-size:8pt;color:#6b6466;display:flex;justify-content:space-between}</style></head><body>
<div class="hd"><div><b>ESTIMATE CONSULTANTS</b><h1>${esc(title)}</h1></div><span>Self-service diminished value<br>${esc(todayStr())}</span></div>${body}
<div class="ft"><span>Estimate Consultants · estimateconsultants.com</span><span>Questions? customerservice@estimateconsultants.com</span></div></body></html>`;
}
function letterHtml(title, parts, sheet, look) {
  if (look === 'ec') return guideHtml(title, parts);
  const p = (t) => esc(t).replace(/\n/g, '<br>');
  const body = sheet ? parts.map((t) => { const [h, ...r] = t.split('\n'); return `<h2>${esc(h)}</h2><p>${p(r.join('\n'))}</p>`; }).join('') : parts.map((t) => `<p>${p(t)}</p>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{margin:.9in}body{font:11.5pt/1.55 Georgia,'Times New Roman',serif;color:#111;margin:0}h1{font:700 16pt Arial,Helvetica,sans-serif;margin:0 0 4px}h2{font:700 11pt Arial,Helvetica,sans-serif;margin:18px 0 4px}p{margin:0 0 12px}.ft{margin-top:28px;padding-top:8px;border-top:1px solid #ccc;font:8.5pt Arial,Helvetica,sans-serif;color:#666}</style></head><body>${sheet ? `<h1>${esc(title)}</h1>` : ''}${body}<div class="ft">Prepared with Estimate Consultants, estimateconsultants.com${sheet ? '. General information, not legal advice.' : ''}</div></body></html>`;
}
function openLetter(f, id, key) {
  const L = LETTERS[key], flds = L.fields(f), m = document.createElement('div'); m.className = 'sheet paysheet';
  m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-labelledby="ltt"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:12px"><h2 class="h2" id="ltt" style="margin:0">${esc(L.title)}</h2><button class="link" type="button" id="ltx">Close</button></div>
    <div id="ltf" class="stack">${flds.map(([k, lab, val]) => `<div><label class="f" for="lf_${k}">${esc(lab)}</label><input class="in" id="lf_${k}" value="${esc(val || '')}"></div>`).join('')}
    <button class="btn red" type="button" id="ltp">See the ${L.sheet ? 'sheet' : 'letter'}</button></div>
    <div id="ltv" hidden><p class="meta" style="margin:0 0 8px">You can change any of the wording below before you print or save.</p><textarea class="in" id="ltt2" rows="16" style="height:auto;padding:14px 16px;line-height:1.5;resize:vertical;font-size:15px"></textarea>
    <div class="stack mt-s"><button class="btn red" type="button" id="ltpr">Print</button><div class="grid2"><button class="btn ghost" type="button" id="ltem">Email it to me</button><button class="btn ghost" type="button" id="ltsv">Save to my claim</button></div><button class="link" type="button" id="ltbk" style="justify-self:start">Back to the details</button></div></div></div>`;
  document.body.appendChild(m);
  const close = () => m.remove(); $('ltx').onclick = close;
  const vals = () => Object.fromEntries(flds.map(([k]) => [k, $('lf_' + k).value.trim()]));
  const parts = () => $('ltt2').value.split(/\n{2,}(?=\S)/).map((x) => x.replace(/\s+$/, ''));
  const step = (two) => { $('ltf').style.display = two ? 'none' : ''; $('ltv').hidden = !two; m.querySelector('.sheetbox').scrollTop = 0; };
  $('ltp').onclick = () => { $('ltt2').value = L.body(vals(), f).join('\n\n'); step(true); };
  $('ltbk').onclick = () => step(false);
  $('ltpr').onclick = () => {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(fr);
    fr.contentDocument.open(); fr.contentDocument.write(letterHtml(L.title, parts(), L.sheet, L.look)); fr.contentDocument.close();
    setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Couldn’t open printing on this device. Try Email it to me.'); } setTimeout(() => fr.remove(), 60000); }, 300);
  };
  const save = async (b, send) => {
    busy(b, true);
    try { const r = await call('p2_letter', { fileId: f.fileId, kind: key, title: L.title, parts: parts(), sheet: !!L.sheet, send });
      busy(b, false); if (!r.ok) return toast(r.message || 'Couldn’t save it.');
      S.files = r.files || S.files; snap.save(); close(); toast(send ? 'Sent to ' + ((S.account || {}).email || 'your email') + '. It’s saved on your claim too.' : 'Saved to your claim.'); claim(id); }
    catch (e) { busy(b, false); toast('Couldn’t save it. Check your connection and try again.'); }
  };
  $('ltem').onclick = () => save($('ltem'), true); $('ltsv').onclick = () => save($('ltsv'), false);
}
async function getLetter(f, b, lid) {
  const t = b.textContent; b.disabled = true; b.textContent = 'Opening…';
  try { const j = await call('p2_letter_get', { fileId: f.fileId, id: lid }); if (!j.ok) return toast(j.message || 'Couldn’t open it.');
    const bin = atob(j.data), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    const url = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })), a = document.createElement('a'); a.href = url; a.download = j.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (e) { toast('Couldn’t open it. Check your connection and try again.'); } finally { b.disabled = false; b.textContent = t; }
}
// "Something not right?": the client's note goes on the file and flags it for Kevin until he marks it handled.
function reportIssue(f, id) {
  const m = document.createElement('div'); m.className = 'sheet';
  m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true" aria-labelledby="isst"><h2 class="h2" id="isst">Send us a note</h2><p class="meta" style="margin:0 0 12px">A sentence or two is fine. We’ll email you as soon as it’s sorted out.</p>
    <label class="f" for="istx" style="position:absolute;left:-9999px">Your message</label><textarea class="in" id="istx" rows="5" maxlength="2000" style="height:auto;padding:14px 16px;line-height:1.5;resize:vertical"></textarea>
    <div class="stack mt-s"><button class="btn red" type="button" id="issgo">Send</button><button class="btn ghost" type="button" id="issno">Cancel</button></div></div>`;
  document.body.appendChild(m); $('istx').focus();
  $('issno').onclick = () => m.remove();
  $('issgo').onclick = async () => {
    const text = $('istx').value.trim(); if (text.length < 3) { $('istx').focus(); return toast('Add a sentence or two first.'); }
    const b = $('issgo'); busy(b, true);
    try { const r = await call('p2_issue', { fileId: f.fileId, text }); if (!r.ok) { busy(b, false); return toast(r.message || 'Couldn’t send your message.'); }
      S.files = r.files || S.files; snap.save(); m.remove(); toast('Sent. We’ll email you as soon as it’s sorted out.'); claim(id); }
    catch (e) { busy(b, false); toast('Couldn’t send your message. Check your connection and try again.'); }
  };
}
function askPhoto(name, why) {
  return new Promise((res) => {
    const m = document.createElement('div'); m.className = 'sheet';
    m.innerHTML = `<div class="sheetbox" role="dialog" aria-modal="true"><h2 class="h2">${esc(why)}</h2><p class="meta" style="margin:0 0 16px">${esc(name)}. A clear photo helps us get your appraisal right the first time.</p><div class="stack"><button class="btn red" type="button" data-a="0">Choose another photo</button><button class="btn ghost" type="button" data-a="1">Send it anyway</button></div></div>`;
    document.body.appendChild(m); m.querySelectorAll('button').forEach((b) => { b.onclick = () => { m.remove(); res(b.dataset.a === '1'); }; }); m.querySelector('button').focus();
  });
}
// Paste a picture or a PDF on the claim page (Ctrl+V / long-press Paste), not only choose a file (Kevin, Dec 2026): it is
// sent under the item last tapped, or under "Anything else" when none was. The same checks and messages as choosing it.
const PASTE = { f: null, need: '' };
const pastePick = (e) => { const r = e.target && e.target.closest && e.target.closest('[id^="n_"]'); if (r) PASTE.need = r.id.slice(2); };
document.addEventListener('focusin', pastePick); document.addEventListener('pointerdown', pastePick);
document.addEventListener('paste', (e) => {
  if (!PASTE.f || !document.querySelector('[data-drop]') || (e.target && e.target.matches && e.target.matches('input,textarea'))) return;
  const list = [...((e.clipboardData && e.clipboardData.files) || [])].filter((x) => /^image\//.test(x.type) || x.type === 'application/pdf');
  if (!list.length) return;
  e.preventDefault();
  const need = (PASTE.f.needs || []).some((n) => n.id === PASTE.need) ? PASTE.need : 'other';
  const named = list.map((x, i) => (x.name && !/^image\.\w+$/i.test(x.name) ? x : new File([x], 'pasted-' + Date.now() + '-' + (i + 1) + (x.type === 'application/pdf' ? '.pdf' : '.png'), { type: x.type })));
  uploadAll(PASTE.f, need, named);
});
// Each file of the last batch sent under an item, with how it went: sending, a tick when received, or what went wrong
// and how to fix it. Kept while the page is open, so the claim page still shows them after it redraws.
const UPLOG = {};
function upLog(fileId, needId) {
  const l = UPLOG[fileId + ':' + needId] || [];
  return l.map((x) => `<span class="upl ${x.st}">${x.st === 'ok' ? TICK : x.st === 'err' ? '<b aria-hidden="true">!</b>' : '<span class="sp"></span>'}<span><span class="nmf">${esc(x.name)}</span> <span class="why">${esc(x.st === 'ok' ? 'Received' : x.st === 'up' ? 'Sending…' : x.st === 'wait' ? 'Waiting…' : x.msg)}</span></span></span>`).join('');
}
async function uploadAll(f, needId, list) {
  const known = new Set([].concat(...(f.needs || []).map((n) => (n.files || []).map((x) => x.h))).filter(Boolean));
  const key = f.fileId + ':' + needId, log = UPLOG[key] = list.map((file) => ({ name: file.name, st: 'wait', msg: '' }));
  const draw = () => { const s = document.querySelector('#n_' + CSS.escape(needId) + ' .upst'); if (s) s.innerHTML = upLog(f.fileId, needId); };
  const fail = (k, msg) => { log[k].st = 'err'; log[k].msg = msg; draw(); };
  let sent = 0;
  for (let k = 0; k < list.length; k++) {
    const file = list[k]; log[k].st = 'up'; draw();
    try {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!isPdf && !/^image\//.test(file.type)) { fail(k, 'That isn’t a photo or a PDF. Send a photo (JPG or PNG) or a PDF.'); continue; }
      const capMb = SRV === 'office' ? 25 : 20; // the office app takes 25 MB a file; the old server 20
      if (file.size > capMb * 1048576) { fail(k, 'That file is over ' + capMb + ' MB. Try a photo of each page instead.'); continue; }
      const buf = await readAs(file, 'readAsArrayBuffer'), hash = await sha256(buf);
      if (hash && known.has(hash)) { log[k].st = 'ok'; log[k].msg = ''; draw(); continue; }   // already sent: nothing to do
      let data, mime, meas = null;
      if (isPdf) { data = (await readAs(file, 'readAsDataURL')).split(',')[1]; mime = 'application/pdf'; }
      else {
        const url = URL.createObjectURL(file); let img; try { img = await loadImg(url); } catch (e) { fail(k, 'We couldn’t open that photo. Try a JPG or PNG.'); continue; } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
        const pm = photoMeasure(img), why = pm.why; if (why && !(await askPhoto(file.name, why))) { fail(k, 'Not sent. Choose a clearer photo.'); continue; }
        data = shrink(img); mime = 'image/jpeg'; meas = pm.m;
      }
      const j = await call('p2_upload', { fileId: f.fileId, need: needId, name: file.name, mime, data, hash, ...(meas ? { m: meas } : {}) });
      if (!j.ok) { fail(k, j.message || 'That didn’t send. Try again.'); continue; }
      if (hash) known.add(hash); S.files = j.files || S.files; sent++; log[k].st = 'ok'; draw();
    } catch (e) { fail(k, 'That didn’t send. Check your connection and try again.'); }
  }
  if (sent) SENT[f.fileId] = ((f.needs || []).find((x) => x.id === needId) || {}).name || 'your file';
  snap.save(); claim(f.fileId); if (sent) toast(sent === 1 ? 'Sent. We’ll check it and mark it when it’s good.' : sent + ' files sent. We’ll check them and mark them when they’re good.', 5000);
}

// ---------- account menu ----------
$('meBtn').onclick = () => account();
function account() {
  const a = S.account || {};
  view(`<div class="top-gap"><h1 class="h">${esc(a.name || 'Your account')}</h1>
  <dl class="list sum mt"><div><dt>Email</dt><dd>${esc(a.email)}</dd></div>${a.phone ? `<div><dt>Phone</dt><dd>${esc(fmtPhone(a.phone))}</dd></div>` : ''}</dl>
  <div class="stack mt"><div class="list"><button class="li" id="cl" type="button"><span class="icb">${ic('car')}</span><span class="bd"><span class="nm" style="font-weight:600">My vehicles</span></span>${CHEV}</button><button class="li" id="vl" type="button"><span class="icb">${ic('gauge')}</span><span class="bd"><span class="nm" style="font-weight:600">See your appraised value</span></span>${CHEV}</button><a class="li" href="${SITE}/car-claim-rules-by-state-map.html"><span class="icb">${ic('map')}</span><span class="bd"><span class="nm" style="font-weight:600">Guides</span></span>${CHEV}</a></div><button class="btn ghost" id="so" type="button">Sign out</button></div>
  <p class="small muted mt">Questions? Email <a href="mailto:customerservice@estimateconsultants.com">customerservice@estimateconsultants.com</a>.</p></div>`);
  tabs('me'); $('cl').onclick = claims; $('vl').onclick = values; $('so').onclick = () => { store.del('ec_tok'); store.del('ec_snap'); S = { token: null, files: [], email: a.email }; signIn(); };
}

// Back from paying: confirm it, then show the claim with the receipt and the next step, documents unlocked.
async function paidBack(fileId, invId, sid) {
  loading('Confirming your payment and getting your documents ready');
  try { const j = await call('p2_pay_check', { fileId, invId, s: sid }); history.replaceState(null, '', location.pathname + '#' + fileId);
    if (j.files) { S.files = j.files; snap.save(); } else { const m = await call('p2_me'); if (m.ok) { S.account = m.account; S.files = m.files || []; snap.save(); } }
    // A confirmed payment is counted once for the ad report (the address is cleaned above, so a refresh doesn't count it again).
    if (j.paid && window.ecAdPurchase) { try { const f0 = (S.files || []).find((f) => f.fileId === fileId), iv = f0 && (f0.invoices || []).find((x) => String(x.id) === String(invId)); const amt = Math.round(Number(iv && iv.cents) || 0) / 100; if (amt > 0) window.ecAdPurchase('P_' + fileId + '_' + invId, amt, 'portal'); } catch (e) {} }
    $('meBtn').hidden = false; claim(fileId); const f1 = (S.files || []).find((f) => f.fileId === fileId), hasDocs = !!(f1 && (f1.docs || f1.shared || []).length);
    toast(j.paid ? (hasDocs ? 'Payment received. Thank you. Your documents are below and in your email.' : 'Payment received. Thank you. Your receipt is under Payments.') : 'We’re still confirming your payment. It will show here shortly.', 6000);
  } catch (e) { history.replaceState(null, '', location.pathname + '#' + fileId); afterSignIn(); toast('We’re still confirming your payment. It will show here shortly.', 6000); }
}
// Opens the claim (and item) named in the address, e.g. #EC-2026-0123:u3 from an update email.
function openFromHash() {
  const h = (location.hash || '').slice(1).split(':')[0];
  if (h && S.files.some((f) => f.fileId === h)) {   // a link to a claim opens it, even before the profile is filled in (a client back from paying sees the documents first)
     $('meBtn').hidden = false; const a = S.account || {}; $('meBtn').textContent = (a.name || a.email || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase(); return (location.hash || '').endsWith(':chat') ? chat(h) : claim(h); }
  const go = { claims, values, messages: msgs }[h]; if (go && S.files.length && (S.account || {}).name) { afterSignIn(); if (HERE) go(); return; }
  afterSignIn();
}
// ---------- start ----------
(async function boot() {
  if (VIEW) {   // staff preview of a client's claim page, read-only
    loading('Opening the preview');
    try { const j = await raw({ action: 'p2_view', view: VIEW });
      if (!j.ok) { app.innerHTML = '<p class="err" style="margin-top:80px">' + esc(j.message || 'This preview link expired.') + '</p>'; return; }
      S.account = j.account; S.files = j.files || []; S.token = null;
      const bar = document.createElement('div'); bar.className = 'viewbar'; bar.textContent = 'Preview of what ' + ((j.account && j.account.name) || 'the client') + ' sees. Nothing you click here is saved or sent.'; document.body.prepend(bar);
      return claim(j.fileId);
    } catch (e) { app.innerHTML = '<p class="err" style="margin-top:80px">Couldn’t open the preview. Check your connection and try again.</p>'; return; }
  }
  const invId = Q.get('paid') ? '' : Q.get('inv');
  if (invId && /^[a-f0-9]{32}$/.test(invId)) {
    loading('Opening your claim');
    try { const j = await raw({ action: 'p2_invite', inv: invId });
      if (j.ok) { S.inv = Object.assign({ id: invId }, j.invite); S.email = S.inv.email; snap.load(); if (S.account && S.account.email && S.account.email !== S.inv.email) { store.del('ec_tok'); store.del('ec_snap'); S.token = null; S.account = null; S.files = []; } }
      else toast(j.message || 'This link has expired.', 7000);
    } catch (e) {}
  }
  // A personal link from a client email ("Your appraisal is complete", a new document or payment): ?k=<key>#<claim> opens
  // that claim with no sign-in, with its payment and documents (Kevin, Dec 4 2026: "the link is just to him, he shouldn't
  // have to log in or anything"). A key that has expired falls back to the email sign-in.
  const ck = Q.get('k');
  if (ck && /^[A-Za-z0-9_.-]{20,600}$/.test(ck)) {
    loading('Opening your claim');
    history.replaceState(null, '', location.pathname + location.hash);
    try { const j = await raw({ action: 'p2_code_verify', claimKey: ck, remember: true, run: RUN });
      if (j.ok) { S.email = j.email; S.token = j.token; store.set('ec_tok', j.token, true); S.account = j.account; S.files = j.files || []; snap.save(); return openFromHash(); }
      if (!S.token) return signIn(j.message || 'This link has expired. Enter your email and we\u2019ll send you a sign-in code.');
    } catch (e) { if (!S.token) return signIn('Couldn\u2019t open your claim. Check your connection and try again.'); }
  }
  // One-tap sign-in link from the code email.
  const lk = Q.get('login');
  if (lk && /^[a-f0-9]{32,64}$/.test(lk)) {
    loading('Signing you in');
    history.replaceState(null, '', location.pathname + location.hash);
    try { const j = await raw({ action: 'p2_code_verify', link: lk, remember: true, run: RUN });
      if (j.ok) { S.email = j.email; S.token = j.token; store.set('ec_tok', j.token, true); S.account = j.account; S.files = j.files || []; snap.save(); return openFromHash(); }
      S.email = ''; return signIn(j.message || 'That sign-in link expired. Please send a new code.');
    } catch (e) { return signIn('Couldn’t sign you in. Check your connection and try again.'); }
  }
  // Back from paying while signed out (another device, or an emailed card link): the paid Stripe session opens the claim page
  // once, with the documents that waited on the payment (Kevin, Dec 4 2026: "receive them on the screen right after they pay").
  const pf0 = Q.get('paid'), ps0 = Q.get('s') || '';
  // Paid after the one-screen start (quickOpen), with no sign-in yet: the emailed code opens the claim page, and confirms the email.
  const qe = store.get('ec_qe');
  if (!S.token && pf0 && qe) {
    store.del('ec_qe'); S.email = qe; codeStep(); toast('Payment received. Thank you. We emailed you a code to open your claim page.', 8000);
    raw({ action: 'p2_code_request', email: qe, lang: window.EC_LANG || 'en', linkOk: true }).then((j) => { if (!j.ok) signIn(j.message); }).catch(() => signIn('Couldn’t send the code. Check your connection and try again.'));
    return;
  }
  if (!S.token && pf0 && /^cs_(test|live)_[A-Za-z0-9]+$/.test(ps0)) {
    loading('Confirming your payment and getting your documents ready');
    try {
      const j = await raw({ action: 'p2_paydone', session: ps0 });
      const lk0 = j && j.link ? (/[?&]login=([a-f0-9]+)/.exec(j.link) || [])[1] : '';
      if (lk0) {
        const v = await raw({ action: 'p2_code_verify', link: lk0, remember: true, run: RUN });
        if (v.ok) { S.email = v.email; S.token = v.token; store.set('ec_tok', v.token, true); S.account = v.account; S.files = v.files || []; snap.save(); history.replaceState(null, '', location.pathname + '#' + pf0); $('meBtn').hidden = false; claim(pf0); toast('Payment received. Thank you. Your documents are below and in your email.', 7000); return; }
      }
    } catch (e) {}
    history.replaceState(null, '', location.pathname + '#' + pf0);
    return signIn('Payment received. Thank you. Sign in with your email to see your documents.');
  }
  if (!S.token) { if (quickOpen()) return; return signIn(); }
  const paidF = Q.get('paid'), paidI = Q.get('pinv') || Q.get('inv');
  if (paidF && paidI) return paidBack(paidF, paidI, Q.get('s') || '');
  const had = snap.load();
  if (had) openFromHash(); else loading('Opening your claim');
  try {
    const j = await call('p2_me'); if (!j.ok) return signIn();
    const changed = JSON.stringify([j.account, j.files]) !== JSON.stringify([S.account, S.files]);
    S.account = j.account; S.files = j.files || []; snap.save();
    if (!had) openFromHash(); else if (changed && !S.setup) openFromHash();
  } catch (e) { if (!had && S.token) app.innerHTML = '<p class="err" style="margin-top:80px">Couldn’t load your account. Check your connection and refresh.</p>'; }
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// The state rules come from one table on the server (the copy above is only a fallback while it loads).
(async () => { try { const j = await raw({ action: 'p2_rules_all' });
  if (j && j.ok && j.states && Object.keys(j.states).length > 40) { Object.keys(STATES).forEach((k) => { if (!j.states[k]) delete STATES[k]; }); Object.assign(STATES, j.states); Object.keys(UNDER_OK).forEach((k) => delete UNDER_OK[k]); Object.assign(UNDER_OK, j.underOk || {}); RULES_CHECKED = j.checked || ''; } } catch (e) {} })();
// Errors on the client's screen are reported (no personal details: the message, the screen and the version).
let errN = 0;
const reportErr = (msg, where) => { if (errN++ > 5) return; try { raw({ action: 'p2_err', msg: String(msg || '').slice(0, 300), where: String(where || '').replace(/[?#].*$/, '').slice(0, 120), v: APP_V, ua: navigator.userAgent.slice(0, 120) }).catch(() => {}); } catch (e) {} };
window.addEventListener('error', (e) => reportErr(e.message, (e.filename || '') + ':' + (e.lineno || '')));
window.addEventListener('unhandledrejection', (e) => reportErr('promise: ' + ((e.reason && e.reason.message) || e.reason), location.pathname));
// New version check: when we release, an open page offers a reload (and reloads itself on the claims list or a claim page).
const APP_V = '133';   // keep equal to version.json (a mismatch reloads open pages every few minutes)
async function verCheck() {
  try { const j = await fetch('/version.json', { cache: 'no-store' }).then((r) => r.json()); if (!j || !j.v || j.v === APP_V || $('newv')) return;
    if (!S.setup && !document.querySelector('.sheet,.shotsheet') && !document.activeElement.matches('input,textarea,select')) return location.reload();
    const el = document.createElement('div'); el.className = 'a2hs'; el.id = 'newv'; el.innerHTML = '<p><b>A new version of this page is ready.</b></p><div class="a2b"><button class="btn red sm" type="button">Reload</button></div>';
    document.body.appendChild(el); el.querySelector('button').onclick = () => location.reload();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verCheck(); }); setInterval(verCheck, 5 * 60e3);
