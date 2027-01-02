# Client portal (appraisals.estimateconsultants.com)

Static site, plain JS, no build step. `index.html` loads `es.js` (Spanish layer) and `app.js` (the whole portal).

## Version rules
Bump together on every release: `APP_V` in app.js, `version.json` (the same number), the `app.js?v=` query in
index.html and in sw.js's precache list (open pages compare APP_V with version.json and reload when they differ).

## Which server (office-server, v55)
The page has two servers. Clients whose file lives in the office app are served by it; everyone else by the Apps Script
(`API` in app.js), exactly as before.
- `vercel.json` rewrites `/api/p2` (this site) to `https://office.estimateconsultants.com/api/portal`, so the browser
  never makes a cross-site request.
- The first question of a session (the email typed, a `?k=` claim link, a `?login=` link) asks the office app
  `p2_where`. `here`: the whole session uses the office app, remembered as `ec_srv=office` next to the token (same
  storage, removed with it). `not_here`, an error or no answer in 6 seconds: the Apps Script. A session never mixes the
  two; a signed-out client is asked again at the next sign-in.
- Claim links carry their server in their shape (office: 43 letters, digits, - and _; Apps Script: always a "."), so a
  claim link is never sent to the other server, not even to ask.
- The ping, the state rules and error reports go to the session's server; before sign-in, to the server of the link in
  the address (`?k=`, `?login=`), else (a new visitor, nothing personal) the Apps Script.
- Always the Apps Script, on purpose: the staff preview (`?view=`) and invites (`?inv=`) are made by the current app, and
  only its embedded checkout sends a client back here signed out (`?paid&s=`). None carries an office client's email,
  token or claim link.
- One case can still reach the Apps Script with an email: a new sign-in whose `p2_where` gets no answer (office app down
  or over 6 seconds) goes to the Apps Script as before (the milestone 5 rule).
- The signed agreement is one row; with the office app it opens the signed copy (`agreement.docId`, v56).
- Uploads over 3 MB go to the office app in parts and come back in parts (the office app's size per request); the rest
  of the page sees one request and one answer.
- No screen changed. Office-app files pay on the website's card page (the invoice's pay link) instead of the embedded
  sheet, until the website lets the office app open the embedded checkout.

## First deploy checks (office-server)
Deploy the office app's milestone 5 first (office PR), with `portal_new_claims` OFF.
1. Open the portal in a private window, sign in with an Apps Script test account: everything as before. DevTools >
   Network: one `/api/p2` (p2_where, `not_here`), then script.google.com only.
2. In the office app turn on Settings > Client portal > "New portal claims in this app". Sign in as
   kevin+portaltest2@estimateconsultants.com: `/api/p2` only; Application > Local Storage shows `ec_srv = office`.
3. Run the office README's milestone 5 checks 5 to 9 on that made-up client.
4. Sign out: `ec_tok` and `ec_srv` are gone. Turn the setting off again.

## Headless check
`/home/claude/work/rebuild/m5-check/check.mjs` (outside this repo): this page with a stand-in office app behind
`/api/p2` and a stand-in Apps Script; screenshots in `/home/claude/work/rebuild/shots-m5/`.

## Spanish check (v73)
`es.js` translates what `app.js` draws by exact text (`X`) and by pattern (`R`). `node --test` (or `node tests/es-strings.js`
for the list) runs every text `app.js` can draw, the stylesheet's `content:` words, and every client-facing message of the
office app's portal server (`tests/server-strings.json`) through `es.js`, and fails on anything still English. A new
English text needs its Spanish in `es.js`, or an entry in `tests/es-allow.json` with the reason (texts put together
from pieces at run time are written out whole there, under `sentences`). After changing the office app's portal
messages, refresh the server list: `node tools/server-strings.mjs ../office`. Not covered: the Apps Script server's own
messages (its source is not in this repo). `tests/` and `tools/` are not deployed (`.vercelignore`).

## Firm links (v110)
`?firm=CODE` (a partner firm's link or widget; letters, digits, - and _, up to 30, upper case) is kept on the device
(`ec_pfirm`) through sign-in and sent with the claim setup as `firm`; the office app links the new file to that firm.
Attribution only: it never changes a price, and it is separate from the old `?code=` (`firmCode`).

## Photo check (v111)
Each photo is measured on the page before it is sent (`photoMeasure`: size, brightness, sharpness) and the measures go with
the upload as `m: {w, h, mean, lap}`. The office app's photo check (office `lib/photo-check.js`) answers with `check: {k, issue,
retake}`: when `retake` is set, the photo guide shows that sentence on the shot (in place of the page's own warning) and the shot
counts as not done. A VIN or odometer photo is read by the office within a minute; while the photo sheet is open the page asks
`p2_photo_check {fileId, k}` every 6 seconds (8 times at most) and shows the sentence if the reader could not read it. On the claim
page a file asked for again carries `retake` (shown under it) and the next step asks for it first ("Please take this photo
again"). Uploads are never blocked. The sentences' Spanish is in `es.js` (`PH` and the photo patterns in `R`);
`tools/server-strings.mjs` lists every sentence from the office's `allRetakes()`.

## Continue with Apple (v128)
Under Google's button, from the same answer (`p2_signin`: `apple: {id, state, nonce}`, only when the office app has `APPLE_WEB_ID` and the key to tell Apple about a deleted account). Without it nothing shows and nothing is loaded from Apple.
Apple's own script draws the button (`appleid-signin`) and opens a pop-up; the signed answer goes to `p2_apple_web`. `reason: 'link'` (Hide My Email): "One more step" asks for the email the
claim is under, and the emailed code goes back with `appleTicket`, which connects the two for good. No page exists at `/signin-apple`: Apple wants the address registered, and a pop-up never goes there.
`sw.js` leaves Apple's script alone, as it does Google's.

## Security headers
`vercel.json` names every outside address the page may load, call or show in a frame (Stripe, Google, Apple, Microsoft's ad tag, the free lookups); no script can be written into the page and no other site can frame it. Something new from another address: add it there and to `tests/headers.test.js`, then run `python3 tools/csp-check.py` (a real browser, nothing leaves the machine). `sw.js` has its own line, because it fetches for the page.
