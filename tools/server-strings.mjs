// Refresh tests/server-strings.json: every client-facing text the office app's portal server can send this page
// (the office repo's lib/portal.js MSG and messages, lib/portal-needs.js item names and notes, lib/types.js PORTAL
// claim names and step names, the step notes, the invoice names, the checklists' default items), with sample values where a
// text has a variable.
//   node tools/server-strings.mjs ../office
// No dependencies; it reads the office repo's files and imports its pure modules.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const office = path.resolve(process.argv[2] || '../office');
const lib = (f) => path.join(office, 'lib', f);
const src = fs.readFileSync(lib('portal.js'), 'utf8');
const out = {};
const add = (where, list) => { out[where] = [...new Set([...(out[where] || []), ...list.map((s) => String(s).replace(/\s+/g, ' ').trim()).filter(Boolean)])]; };

const { MSG, QUESTIONS } = await import(pathToFileURL(lib('portal.js')).href);
add('portal.js MSG', Object.values(MSG).map((m) => (typeof m === 'function' ? m('estimate.pdf') : m)).concat([MSG.tooBig(''), MSG.fileType(''), QUESTIONS]));
// Continue with Apple's answers (lib/app-apple.js, the pages' half)
const apple = await import(pathToFileURL(lib('app-apple.js')).href);
if (apple.WEB_TEXTS) add('app-apple.js', apple.WEB_TEXTS);
// message: '...' and message: `...` in the portal's actions
const lit = [...src.matchAll(/message: '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
const tpl = [...src.matchAll(/message: `([^`]*)`/g)].map((m) => m[1].replace(/\$\{[^}]*TYPO[^}]*\}/g, 'gmail.com').replace(/\$\{e\.split\('@'\)\[0\]\}/g, 'pat').replace(/\$\{[^}]*\}/g, 'X'));
add('portal.js messages', [...lit, ...tpl]);
// the step notes and names (clientSteps), the invoice notes, the "other" item
const notes = [...src.matchAll(/cur\.(?:note|name) = '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
add('portal.js steps', [...notes, '1 item still needed', '3 items still needed', 'includes your $49 report credit', 'refunded', 'Other photos or documents you want us to have', 'Vehicle']);
const { NEED_CATALOG, defaultNeeds } = await import(pathToFileURL(lib('portal-needs.js')).href);
const { PORTAL, TYPES } = await import(pathToFileURL(lib('types.js')).href);
add('portal-needs.js', [...Object.values(NEED_CATALOG), ...Object.keys(PORTAL).flatMap((t) => defaultNeeds(t).flatMap((n) => [n.name, n.note]))]);
add('types.js PORTAL', Object.values(PORTAL).flatMap((p) => [p.text, ...p.steps.map((s) => s[0])]));
// the claim details typed on the claim page (portal-needs.js DETAIL_TYPED: label, hint, ask) and the fixed step names in
// clientSteps ('Your details', 'See your values' and the done names) (audit Dec 20 2026: these were shown in English)
const needsMod = await import(pathToFileURL(lib('portal-needs.js')).href);
if (needsMod.DETAIL_TYPED) add('portal-needs.js typed', Object.values(needsMod.DETAIL_TYPED).flatMap((w) => [w.label, w.hint, w.ask]));
add('portal.js step names', [...src.matchAll(/\{ name: '((?:[^'\\]|\\.)*)', stage:/g)].map((m) => m[1]).concat([...src.matchAll(/\? 'See your values'/g)].map(() => 'See your values'),
  ...[...(src.match(/const DONE = \{([^}]*)\}/) || ['', ''])[1].matchAll(/: '([^']*)'/g)].map((m) => m[1])));
// invoice names: the type's label, alone and with a vehicle (lib/pay.js payDesc)
const labels = Object.values(TYPES || {}).map((t) => t.label).filter(Boolean);
add('pay.js invoice names', labels.flatMap((l) => [l, `${l} - 2021 Toyota Camry`]));
// the checklists before signing (lib/checklist.js): every default item and the note under a list
if (fs.existsSync(lib('checklist.js'))) {
  const { defaults, LISTS } = await import(pathToFileURL(lib('checklist.js')).href);
  add('checklist.js defaults', [...Object.values(defaults()).flat().map((x) => x.text), ...Object.values(LISTS).map((l) => l.note || '')]);
}
// a diminished value claim's options (office public/dv-options.js): each option's words and button, the lines under them,
// what happens after each choice, and the claim page's own lines once an appraisal is chosen or paid (lib/portal.js)
const dvo = path.join(office, 'public', 'dv-options.js');
if (fs.existsSync(dvo)) {
  const { dvOptions, NEXT } = await import(pathToFileURL(dvo).href);
  const sets = [dvOptions({ state: 'SC', typeId: 'dv_self' }), dvOptions({ state: 'MA', typeId: 'dv_self' }), dvOptions({ state: 'NC', typeId: 'dv_self' }), dvOptions({ state: 'NE', typeId: 'dv_self' })];
  add('dv-options.js', sets.flatMap((o) => [...(o.options || []).flatMap((x) => [x.text, x.button, x.next]), ...(o.lines || []), o.line || '']).concat([NEXT.report(), NEXT.cert()]));
  const own = [...src.matchAll(/next: (?:went \? )?'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  const ownTpl = [...src.matchAll(/`(Thank you\. [^`]*)`/g)].map((m) => m[1].replace(/\$\{turnaroundFor\([^}]*\)\}/g, '2-3 business days').replace(/\$\{usdText\(paidCents\)\}/g, '$179.00').replace(/\$\{TURNAROUND\}/g, '2 business days (most the same day)').replace(/\$\{[^}]*\}/g, ''));
  add('portal.js chosen appraisal', [...own, ...ownTpl.filter((x) => !x.includes('${')), 'Thank you. We’re preparing your documents and will email them to you shortly.', 'That option isn’t available on this claim.', 'Thank you. The $179.00 you have paid counts toward the certified appraisal: $120.00 is still due.', 'Thank you. The $179.00 you have paid counts toward the certified appraisal: we will send a payment request for $120.00.', 'Thank you. The $299.00 you have paid counts toward the certified appraisal.']);
}
// the photo check's sentences asking for a photo again (office lib/photo-check.js), every shot and issue
const pc = lib('photo-check.js');
if (fs.existsSync(pc)) {
  const { allRetakes } = await import(pathToFileURL(pc).href);
  if (typeof allRetakes === 'function') add('photo-check.js retakes', allRetakes());
}
const file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'tests', 'server-strings.json');
fs.writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
console.log(`${Object.values(out).reduce((n, l) => n + l.length, 0)} texts written to tests/server-strings.json`);
