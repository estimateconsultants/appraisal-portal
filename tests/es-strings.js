// The Spanish check: every text app.js can draw, and every client-facing message the office server sends the portal
// (tests/server-strings.json, refreshed with tools/server-strings.mjs), run through es.js's tr. A text that comes back
// unchanged, or still carries common English words, is listed. No dependencies; node only.
//   node tests/es-strings.js          list what is still English (exit 1 when anything is)
//   node --test tests/                the same, as a test (tests/es-strings.test.js)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

// ---------------------------------------------------------------- es.js's tr with a stubbed page

function loadTr() {
  const noop = () => {};
  const el = () => ({ lang: '', setAttribute: noop, getAttribute: () => null, appendChild: noop, insertBefore: noop, querySelectorAll: () => [], classList: { contains: () => false } });
  const document = {
    readyState: 'loading', documentElement: el(), title: '', addEventListener: noop, body: el(),
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: el, createTreeWalker: () => ({ nextNode: () => null }),
  };
  const window = {};
  const ctx = {
    window, document, navigator: { language: 'es' }, location: { search: '?lang=es', reload: noop }, URLSearchParams,
    localStorage: { getItem: () => 'es', setItem: noop }, NodeFilter: { SHOW_TEXT: 4 }, MutationObserver: function () { this.observe = noop; }, console,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'es.js'), 'utf8'), ctx, { filename: 'es.js' });
  if (typeof window.EC_T !== 'function') throw new Error('es.js did not expose EC_T');
  return window.EC_T;
}

// ---------------------------------------------------------------- app.js: its literals

/** Every string and template literal in a JS source: [{kind: 'str'|'tpl', raw, parts?: [text | {expr}], line}]. */
function literals(src) {
  const out = [];
  let i = 0;
  let line = 1;
  let prev = ''; // the last significant character (for telling a regex from a division)
  const n = src.length;
  const regexOk = () => !prev || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(return|typeof|case|in|of|void|else)$/.test(src.slice(Math.max(0, i - 8), i).trimEnd());
  function readString(q) {
    let s = '';
    i++;
    while (i < n && src[i] !== q) {
      if (src[i] === '\\') { s += uni(); continue; }
      if (src[i] === '\n') line++;
      s += src[i++];
    }
    i++;
    return s;
  }
  function esc(c) { return c === 'n' ? '\n' : c === 't' ? '\t' : c; }
  const uni = () => { if (src[i + 1] === 'u') { const h = src.slice(i + 2, i + 6); i += 6; return String.fromCharCode(parseInt(h, 16)); } const c = esc(src[i + 1]); i += 2; return c; };
  function readTemplate() {
    const parts = [];
    let s = '';
    i++;
    while (i < n && src[i] !== '`') {
      if (src[i] === '\\') { s += uni(); continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        if (s) parts.push(s);
        s = '';
        i += 2;
        const start = i;
        let depth = 1;
        while (i < n && depth) {
          const c = src[i];
          if (c === '{') depth++;
          else if (c === '}') { depth--; if (!depth) break; }
          else if (c === '\'' || c === '"') { const l0 = line; const t = readString(c); out.push({ kind: 'str', raw: t, line: l0, inner: true }); continue; }
          else if (c === '`') { const l0 = line; const t = readTemplate(); out.push({ kind: 'tpl', parts: t, line: l0, inner: true }); continue; }
          else if (c === '\n') line++;
          i++;
        }
        parts.push({ expr: src.slice(start, i) });
        i++;
        continue;
      }
      if (src[i] === '\n') line++;
      s += src[i++];
    }
    if (s) parts.push(s);
    i++;
    return parts;
  }
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); line += (src.slice(i, e).match(/\n/g) || []).length; i = e + 2; continue; }
    if (c === '\'' || c === '"') { const l0 = line; const a = i; const raw = readString(c); out.push({ kind: 'str', raw, line: l0, start: a, end: i }); prev = 'a'; continue; }
    if (c === '`') { const l0 = line; const a = i; const parts = readTemplate(); out.push({ kind: 'tpl', parts, line: l0, start: a, end: i }); prev = 'a'; continue; }
    if (c === '/' && regexOk()) { // a regex literal: skip it
      i++;
      let cls = false;
      while (i < n && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
      i++;
      while (/[a-z]/.test(src[i] || '')) i++;
      prev = 'a';
      continue;
    }
    if (/[A-Za-z0-9_$]/.test(c)) { let j = i; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++; prev = src.slice(i, j); i = j; prev = /^(return|typeof|case|in|of|void|else)$/.test(prev) ? '(' : 'a'; continue; }
    prev = c;
    i++;
  }
  return out;
}

// A sample for an interpolated value, by its name; null: it may be markup, so the text splits there.
function sample(expr) {
  const e = expr.trim();
  if (/Html|SVG|Svg|ICON|ARROW|CHECK|svg|html|btn|row\(|block|\.map\(|\.join\(/.test(e)) return null;
  if (/^\d+$/.test(e)) return e;
  const k = e.replace(/^esc\(|\)$/g, '').toLowerCase();
  if (/state|accname|stname|\bst\b|\.n\b/.test(k)) return 'North Carolina';
  if (/money|usd|dollar|price|amount|fee|cents|offer|\bdv\b|low|high|total/.test(k)) return '$1,200';
  if (/email|mail/.test(k)) return 'pat@example.com';
  if (/vehicle|veh|car\b/.test(k)) return '2021 Toyota Camry';
  if (/date|\bat\b|day|when|\.at\b/.test(k)) return 'Dec 5';
  if (/name/.test(k)) return 'Pat Example';
  if (/fileid|\.id\b/.test(k)) return 'EC-2026-0100';
  if (/\b(n|count|len|length|left|done|i|k|num|years|dl)\b|\.length|\.dl\b/.test(k)) return '3';
  return null;
}

const ENT = { '&amp;': '&', '&nbsp;': ' ', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”', '&mdash;': '—', '&ndash;': '–', '&middot;': '·', '&times;': '×', '&rarr;': '→', '&larr;': '←', '&hellip;': '…', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const decode = (s) => s.replace(/&[a-z#0-9]+;/g, (m) => ENT[m] ?? m);
const SPLIT = '\u0000';

/** The texts a piece of markup shows: its text runs, and its placeholder / aria-label / title / alt values. */
function fromMarkup(s) {
  const out = [];
  for (const m of s.matchAll(/\b(placeholder|aria-label|title|alt)="([^"]*)"/g)) out.push(...m[2].split(SPLIT));
  const noTags = s.replace(/<(script|style)[\s\S]*?<\/\1>/g, SPLIT).replace(/<[^>]*>/g, SPLIT);
  for (const t of noTags.split(SPLIT)) out.push(t);
  return out.map((x) => decode(x)).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

// Code, not text: class lists, ids, keys, CSS, URLs, actions, selectors, events.
function isCode(s) {
  const t = s.trim();
  if (!/[A-Za-z]{2}/.test(t)) return true;
  if (/^[a-z0-9_$-]+$/.test(t)) return true; // one key or class
  if (/^([a-z][a-z0-9-]*)( [a-z][a-z0-9-]*)+$/.test(t) && !/\b(the|and|your|you|we|to|of|is|a|for|with|or|in|on|it)\b/.test(t)) return true; // class list
  if (/^[#.[]|^(https?:|mailto:|tel:|sms:|data:|\/)/.test(t)) return true;
  if (/[{}]|;\S|;$|=>|\d(px|rem|em|vh|vw)\b|^[a-z-]+:\s|^p2_|^ec_/.test(t)) return true;
  if (/^[A-Z][A-Z0-9_]+$/.test(t)) return true; // a constant name
  if (/^(GET|POST|DIV|SPAN|BUTTON|INPUT|SELECT|IMG|A|P|LI)$/.test(t)) return true;
  if (/^[a-z]+\/[a-z0-9.+-]+$/.test(t)) return true; // a mime type
  if (/^\w+\(.*\)$/.test(t)) return true;
  if (/\w="|^\(|^url\(|\[[\w-]+[=\]]|^SHA-|^[\w,]+$/.test(t) && !/ /.test(t.replace(/\w="[^"]*"/g, ''))) return true; // attributes, selectors, media queries
  if (/^\(display-mode|^rotate\(|^deg\)$|^intitle:|filetype:/.test(t)) return true; // media queries, CSS, a search query
  if (/^[?&]|^[a-z]+[A-Z]\w*$|^[A-Z][a-z]+[A-Z]\w*$|^Content-Type$|^Backspace$|^Enter$|^Escape$/.test(t)) return true; // query parts, ids, APIs, keys
  return false;
}

/** Proper nouns, file names, VINs, amounts and the like: never translated. */
const KEEP = [
  /^Estimate Consultants$/, /^MarketTrue/, /^[\w.+-]+@[\w.-]+\.\w+$/, /\.(pdf|jpe?g|png|webp|heic)$/i, /^[A-HJ-NPR-Z0-9]{17}$/, /^\$?[\d,.]+%?$/, /^EC-[\w-]+$/,
  /^(VIN|PDF|JPG|PNG|OK|Stripe|Google|Wikipedia|Wikimedia Commons|CCC|Mitchell|Audatex|English|Español|Carfax)$/, /^\d{3}-\d{3}-\d{4}$/, /^×$/, /^[A-Z]{2}$/,
  /^North Carolina$|^South Carolina$/, /^N\.C\. Gen\. Stat\./, /^O\.C\.G\.A\./,
  /^(Pat Example|2021 Toyota Camry|Dec 5|North Carolina)$/, // the samples this check puts in place of names
  /^F-\d{3} Super Duty$/, /^USAA Claims Service, PO Box/, // vehicle model names; a mailing address
];
const ENGLISH = /\b(the|and|your|you|we|we’ll|we're|we’re|you’ll|our|is|are|to|of|for|with|this|that|will|can|not|please|from|have|has|it|on|in|or|be|was|what|when|if|send|sent|photo|photos|file|files|claim|appraisal|insurer|offer|payment|paid|due|sign|signed|agreement|estimate|step|steps|done|next|back|add|open|save|saved|upload|uploaded|check|checked|choose|enter|try|again|here|there|more|help|need|needs|about|all|any|each|only|up|out|new|yes)\b/i;

/** Is this text still English after tr? */
function stillEnglish(before, after) {
  const t = after.replace(/\s+/g, ' ').replace(/[\w.()-]+\.(pdf|jpe?g|png|webp|heic)\b/gi, ' ').trim();
  if (!t || KEEP.some((re) => re.test(t))) return false;
  if (before.trim() === t && /[A-Za-z]{3}/.test(t)) return true;
  // what is left after removing the Spanish words: a common English word
  const words = t.replace(/[\w.+-]+@[\w.-]+\.\w+/g, ' ').replace(/https?:\S+/g, ' ');
  return ENGLISH.test(words) && !/[áéíóúñ¿¡]/i.test(t) ? true : ENGLISH_STRONG.test(words);
}
// Words that never appear in the Spanish text, so even a half-translated sentence is caught.
const ENGLISH_STRONG = /\b(the|your|you|we|we’ll|our|please|with|this|that|will|from|have|what|when|send|sent|upload|appraisal|insurer|payment|agreement|estimate|step|choose|enter|again|here|there|about|each|only)\b/i;

// ---------------------------------------------------------------- what an expression can show

/** Split an expression at a top-level character (outside quotes, templates and brackets). */
function topSplit(e, ch) {
  const out = [];
  let depth = 0;
  let q = '';
  let last = 0;
  for (let i = 0; i < e.length; i++) {
    const c = e[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (!depth && c === ch) { out.push(e.slice(last, i)); last = i + 1; }
  }
  out.push(e.slice(last));
  return out;
}
/** The ternary's parts at top level: [cond, a, b] or null. */
function ternary(e) {
  const qs = topSplit(e, '?');
  if (qs.length < 2) return null;
  const cond = qs[0];
  const rest = qs.slice(1).join('?');
  // the first top-level ':' that is not part of a nested ternary
  let depth = 0;
  let q = '';
  let nest = 0;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === '\'' || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (!depth && c === '?') nest++;
    else if (!depth && c === ':') { if (nest) nest--; else return [cond, rest.slice(0, i), rest.slice(i + 1)]; }
  }
  return null;
}
/** Pieces in a row, each with its possible values: every value of each piece is shown once, the others at their first
 *  value (one change at a time, so a long template does not multiply out). */
function vary(lists) {
  const base = lists.map((l) => l[0] ?? '');
  const out = [base.join('')];
  lists.forEach((l, i) => { for (let j = 1; j < l.length; j++) { const b = base.slice(); b[i] = l[j]; out.push(b.join('')); } });
  return [...new Set(out)];
}
const cross = (a, b) => vary([a, b]);

/** What an expression can show: a list of strings (SPLIT where it may be markup or is unknown). */
function options(expr) {
  let e = expr.trim();
  while (/^\(.*\)$/s.test(e) && topSplit(e.slice(1, -1), ')').length === 1 && !/^\(\s*\)/.test(e)) {
    const inner = e.slice(1, -1);
    if (topSplit(inner, ',').length > 1) break;
    e = inner.trim();
  }
  const t = ternary(e);
  if (t) return [...options(t[1]), ...options(t[2])];
  const plus = topSplit(e, '+');
  if (plus.length > 1) return vary(plus.map((p) => options(p)));
  const m = e.match(/^(['"])((?:\\.|(?!\1).)*)\1$/s);
  if (m) return [unescape(m[2])];
  if (/^`[\s\S]*`$/.test(e)) { const L = literals(e).find((x) => !x.inner && x.kind === "tpl"); return L ? expand(L.parts) : [SPLIT]; }
  if (/^esc\(/.test(e) && e.endsWith(')') && topSplit(e.slice(4, -1), ',').length === 1) return options(e.slice(4, -1)).map((x) => (x === SPLIT ? x : x));
  const v = sample(e);
  return [v == null ? SPLIT : v];
}
function unescape(s) { return s.replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'); }
/** A template's possible texts. */
function expand(parts) {
  return vary(parts.map((p) => (typeof p === 'string' ? [p] : options(p.expr))));
}

/** The texts app.js can draw: [{text, line, joined?}] (sample values in place of names; both sides of a choice).
 *  Literals joined with + are put together; a piece joined with something no sample stands for is marked joined: it is
 *  one text with its neighbours on the page, checked through tests/es-allow.json's sentences. */
function appTexts(src) {
  const out = [];
  const add = (text, line, joined) => { for (const t of text) if (t && !isCode(t)) out.push({ text: t, line, joined }); };
  const all = literals(src);
  const emit = (list, line, joined) => { for (const s of list) { if (/<[a-zA-Z/!]/.test(s)) add(fromMarkup(s), line, joined); else add(s.split(SPLIT).map((x) => decode(x).replace(/\s+/g, ' ').trim()), line, joined); } };
  // templates inside expressions (a list's rows): on their own; plain strings inside them only when they are markup
  for (const L of all.filter((x) => x.inner)) {
    if (L.kind === 'tpl') emit(expand(L.parts), L.line, false);
    else if (/<[a-zA-Z/]/.test(L.raw)) emit([L.raw], L.line, false);
  }
  const top = all.filter((L) => !L.inner).sort((a, b) => a.start - b.start);
  const flat = (L) => (L.kind === 'str' ? [L.raw] : expand(L.parts));
  for (let k = 0; k < top.length; k++) {
    const lists = [flat(top[k])];
    const line = top[k].line;
    let joined = /\+\s*$/.test(src.slice(Math.max(0, top[k].start - 40), top[k].start)) ? 'before' : '';
    while (k + 1 < top.length) {
      const gap = src.slice(top[k].end, top[k + 1].start).trim();
      if (gap === '+') { lists.push(flat(top[++k])); continue; }
      const m = gap.match(/^\+\s*([\s\S]+?)\s*\+$/);
      if (m && !/[;\n]/.test(m[1]) && topSplit(m[1], ',').length === 1) { lists.push(options(m[1]), flat(top[++k])); continue; }
      if (/^\+/.test(gap)) joined = 'after';
      break;
    }
    emit(vary(lists), line, joined);
  }
  return out;
}

/** The strings of app.js that are data or for staff only, by line ranges or exact text (with the reason). */
function skipped(src) {
  const lines = src.split('\n');
  const skip = new Set();
  // Ranges: [from a line matching start, to the line before one matching end] (the reason is in the README note below).
  const range = (start, end, why) => {
    for (let k = 0; k < lines.length; k++) {
      if (!start.test(lines[k])) continue;
      let j = k;
      while (j < lines.length && !(j > k && end.test(lines[j]))) skip.add(++j);
      k = j;
    }
    return why;
  };
  // The sample documents in "See an example" (a registration, an estimate...): drawn like the real US documents, in English.
  range(/^const EXS = \{/, /^function showExample/);
  // The letters', the claim guide's and the small claims sheet's own words (printed, edited in a box): the letters go to
  // the insurer in English, and the page says so; the guide and the sheet are the documents the website sends with the
  // appraisal, in English.
  range(/^\s+body: \(v, f\) => /, /^ {2}\},?$/);
  range(/^function guideHtml\(/, /^function openLetter\(/);
  lines.forEach((l, k) => {
    if (/^const (STATES|ZIPR|API|SITE)\b/.test(l)) skip.add(k + 1); // tables of state data, addresses
    if (/console\.(log|error|warn)|reportErr\(|p2_err/.test(l) && !/toast|view\(|textContent|innerHTML/.test(l)) skip.add(k + 1); // error reports to us, not shown
  });
  return skip;
}

function check({ quiet = false } = {}) {
  const tr = loadTr();
  const src = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const skip = skipped(src);
  const allow = JSON.parse(fs.readFileSync(path.join(__dirname, 'es-allow.json'), 'utf8'));
  const allowed = new Set(Object.keys(allow.texts || {}));
  const seen = new Set();
  const bad = [];
  const joined = [];
  for (const { text, line, joined: j } of appTexts(src)) {
    if (skip.has(line) || seen.has(text) || allowed.has(text)) continue;
    seen.add(text);
    if (j) { joined.push({ where: `app.js:${line}`, text }); continue; }
    const out = tr(text);
    if (stillEnglish(text, out)) bad.push({ where: `app.js:${line}`, text, out });
  }
  // Texts put together from pieces at run time, written out whole with sample values.
  for (const text of allow.sentences || []) {
    if (seen.has(text)) continue;
    seen.add(text);
    const out = tr(text);
    if (stillEnglish(text, out)) bad.push({ where: 'es-allow.json sentences', text, out });
  }
  // Words the stylesheet draws (content:"..."): each needs a Spanish rule under html[lang=es].
  const css = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  for (const m of css.matchAll(/^([^{}]*)\{[^}]*content:"([A-Za-z][^"]*)"/gm)) {
    if (/html\[lang=es\]/.test(m[1])) continue;
    const sel = m[1].trim();
    if (!css.includes(`html[lang=es] ${sel}{`)) bad.push({ where: `app.css ${sel}`, text: m[2], out: m[2] });
  }
  const server = JSON.parse(fs.readFileSync(path.join(__dirname, 'server-strings.json'), 'utf8'));
  for (const [where, list] of Object.entries(server)) {
    for (const text of list) {
      if (seen.has(text) || allowed.has(text)) continue;
      seen.add(text);
      const out = tr(text);
      if (stillEnglish(text, out)) bad.push({ where: `office ${where}`, text, out });
    }
  }
  if (!quiet) {
    for (const b of bad) console.log(`${b.where}\n  ${b.text}${b.out !== b.text ? `\n  -> ${b.out}` : ''}`);
    if (process.argv.includes('--joined')) for (const j of joined) console.log(`joined ${j.where}: ${j.text}`);
    console.log(`${bad.length} still English of ${seen.size} texts (${joined.length} pieces joined at run time, checked through the sentences)`);
  }
  return { bad, joined, total: seen.size, tr };
}

module.exports = { check, loadTr, appTexts, literals, fromMarkup, stillEnglish };
if (require.main === module) process.exitCode = check().bad.length ? 1 : 0;
