#!/usr/bin/env node
// Pre-deploy check. Run from the site folder: node scripts/preflight.mjs
// Fails (exit 1) on anything that would break the CSP, leak referrers,
// link to a missing local file, or put an unproven claim on the page.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const errors = [], warnings = [];

// 1 · CSP: no inline script, no inline style, no event-handler attributes
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) errors.push('inline <script> found (blocked by CSP)');
if (/<style[\s>]/i.test(html)) errors.push('inline <style> block found (blocked by CSP)');
if (/\sstyle\s*=/i.test(html)) errors.push('style="" attribute found (blocked by CSP)');
if (/\son[a-z]+\s*=/i.test(html)) errors.push('inline event handler (on...="") found');
if (/javascript:/i.test(html)) errors.push('javascript: URL found');

// 2 · links: https only; new tabs never get window.opener or a referrer
const tags = html.match(/<a\b[^>]*>/gi) || [];
for (const t of tags) {
  const href = (t.match(/href="([^"]*)"/) || [])[1] || '';
  if (/^http:\/\//i.test(href)) errors.push('insecure http link: ' + href);
  if (/target="_blank"/.test(t)) {
    const rel = (t.match(/rel="([^"]*)"/) || [])[1] || '';
    if (!/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) errors.push('target=_blank without rel="noopener noreferrer": ' + href);
  }
}

// 3 · every local file the page points at exists
const refs = [...html.matchAll(/\s(?:src|href|srcset)="([^"]+)"/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+/)[0]));
for (const r of new Set(refs)) {
  if (!r || /^(https?:|mailto:|#|data:)/.test(r)) continue;
  if (!existsSync(join(root, r.split(/[?#]/)[0]))) errors.push('missing local file: ' + r);
}
for (const f of ['css/site.css', 'js/site.js', 'js/intro.js', 'js/boot.js']) {
  const src = readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  if (/\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write|\beval\(|new Function\(/.test(src)) errors.push(f + ': unsafe DOM/HTML sink');
  if (/https?:\/\/(?!www\.w3\.org)/.test(src)) errors.push(f + ': third-party URL in code');
}

// 4 · claims that must never appear on the page (from the link pack's "Do not add")
const text = html.replace(/<[^>]+>/g, ' ');
const banned = [/startuply/i, /IN-SPACe/i, /planet labs/i, /\bEU partner\b/i, /horizon[- ]eligible/i, /GenEI member/i, /\bcourt-ready\b(?![^.]{0,40}(not|claimed))/i, /\b\d{1,3}\s?% accura/i, /\b72[- ]hour/i, /\bCRPF\b/];
// a banned phrase is fine only inside a sentence that negates it ("not", "no", "does not")
const sentences = text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s|\s{2,}/);
for (const b of banned) for (const s of sentences) {
  if (b.test(s) && !/\b(not|no|never|without|struck)\b/i.test(s)) warnings.push('check wording, matches ' + b + ': "' + s.trim().slice(0, 90) + '"');
}

// 5 · statuses must not run ahead of the evidence
if (/European Research Day[^.]{0,80}\battended\b/i.test(text)) errors.push('ERD attendance claimed');
if (/Generation EU-India[^.]{0,60}\b(member since|membership confirmed)\b/i.test(text)) errors.push('GenEI membership claimed');

for (const w of warnings) console.log('warn  ' + w);
for (const e of errors) console.log('FAIL  ' + e);
console.log(errors.length ? `\n${errors.length} problem(s). Fix before deploying.` : '\nPreflight passed.');
process.exit(errors.length ? 1 : 0);
