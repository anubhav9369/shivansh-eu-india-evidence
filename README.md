# Shivansh Shukla — EU–India evidence trail

A single static page (no build step, no framework, no third-party requests) that makes the EU–India Young Leaders application claims checkable. The design follows a technical-drawing sheet: a title block, six frames, sheets with tabs, status stamps and a claim register. Clicking any visual opens a layer with the detail and the proof links.

## Before you deploy

1. **Add the CV.** Put a public copy at `assets/Shivansh_Shukla_CV.pdf`. Remove the phone number and home address from that copy; the page links to it from three places. `/assets/` is marked `noindex` so search engines do not list it.
2. **Approve the essays.** The four v2 essays are on the page in full. Deploying the site publishes them.
3. **Confirm the advisers.** Ananya Srivastava and Aahil Sheikh are named (as advice, not endorsement). Check they are fine with that.
4. Run the check: `node scripts/preflight.mjs` (must print “Preflight passed”).

## Preview locally

```
cd site
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765. The drawing intro plays once per browser tab; “Replay the drawing” in the footer plays it again.

## Deploy

Any static host works. Upload the contents of `site/`.

- **Netlify / Cloudflare Pages:** `_headers` applies the security headers.
- **Vercel:** `vercel.json` applies the same headers.
- **GitHub Pages:** cannot set headers. The page still carries its CSP in a `<meta>` tag, but clickjacking protection (`frame-ancestors`, `X-Frame-Options`) and HSTS need a host that sends headers.

After deploying, change `og:image` in `index.html` to the absolute URL (for example `https://your-domain/img/og.png`) so link previews show the image.

## Updating a status

Statuses appear in three places, all in `index.html`:

- the learning-steps board (Frame 03) and its layer (`<dialog id="step-…">`),
- the claim register table (Frame 06),
- the “Statuses as of” date in the title block, board footer and register footer.

Change all three together. Status classes: `st--done` (completed), `st--sent` (submitted/registered), `st--prog` (in progress), `st--prep` (prepared/drafting).

Examples:
- ESA MOOC finished and reflection written → move the card to the Completed column, change `st--prog` to `st--done`, and use the wording from `small-course-task-pack.md`.
- After 11 Dec, if you attended European Research Day → change it to completed; otherwise leave “Registered”.

## Security and privacy

- Strict Content-Security-Policy: scripts, styles, fonts and images only from this site. No inline scripts, no inline styles, no `innerHTML`.
- No cookies, analytics, trackers, CDNs or third-party fonts. Fonts are self-hosted (SIL Open Font License, see `fonts/`).
- Every external link opens with `rel="noopener noreferrer"`; the page sends no referrer.
- Headers files add HSTS, `nosniff`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, a locked-down Permissions-Policy, and COOP/CORP.
- No email address, phone number or local file paths are published. Nothing from the “Do not add” list in `website-link-pack.md` appears.

## Images

`img/ujjain-*.webp|png` are crops of the two Sentinel-2 L2A products named in the method note (tile 43QEF, relative orbit 105), read from the public Sentinel-2 L2A archive (Element 84 Earth Search, AWS open data). The same contrast stretch is applied to both dates. Attribution shown on the page: “Contains modified Copernicus Sentinel data 2025–2026.”

## Files

```
index.html            the page
css/site.css          all styles
css/noscript.css      without JavaScript, every layer is shown inline
js/boot.js            decides whether the intro plays (runs before paint)
js/intro.js           the blueprint intro
js/site.js            layers, sheets, before/after instrument, scroll motion
img/                  Sentinel-2 crops, icons, social preview
fonts/                Figtree and Architects Daughter (OFL)
_headers, vercel.json security headers
scripts/preflight.mjs pre-deploy check
```
