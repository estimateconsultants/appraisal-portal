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
- Always the Apps Script: the staff preview (`?view=`), invites (`?inv=`), back from paying signed out (`?paid&s=`).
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
