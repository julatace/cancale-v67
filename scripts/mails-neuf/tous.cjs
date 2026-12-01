#!/usr/bin/env node
// scripts/mails-neuf/tous.cjs — TOUS les e-mails de VRM posés sur le gabarit unique (direction C « App »), rendus
// par leurs VRAIES fonctions sur des données inventées (scripts/emails-catalogue.cjs) + les modèles Supabase
// (supabase/templates, variables remplacées par des valeurs de démonstration). Sans réseau : les images de
// vrm.center/mails/ sont servies depuis public/mails/. Captures 375 (clair, et sombre si --sombre) et 600, puis un
// PDF « tous-les-emails-VRM.pdf » (PIL). Les captures ne montent jamais dans le dépôt.
//   node scripts/mails-neuf/tous.cjs --sortie <dossier> [--sombre] [--seulement id,id]
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { catalogue } = require('../emails-catalogue.cjs');
const RACINE = path.join(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SORTIE = path.resolve(arg('--sortie', path.join(require('os').tmpdir(), 'mails-vrm-tous')));
const SEUL = (arg('--seulement', '') || '').split(',').filter(Boolean);

(async () => {
  const mails = (await catalogue(RACINE, 'fr')).map((x) => ({ id: x.id, nom: x.nom, sujet: x.sujet, html: x.html }));
  const { MODELES, blocsLangues } = require('../modeles-email.cjs');
  const demo = { '{{ .ConfirmationURL }}': 'https://exemple.supabase.co/auth/v1/verify?token=demonstration&amp;type=signup', '{{ .Token }}': '482913', '{{ .TokenHash }}': 'demonstration', '{{ .Email }}': 'demo.vendeur@exemple.test', '{{ .NewEmail }}': 'nouvelle.adresse@exemple.test', '{{ .OldEmail }}': 'ancienne.adresse@exemple.test', '{{ .Provider }}': 'Google', '{{ .FactorType }}': 'TOTP' };
  for (const m of MODELES) {
    const b = blocsLangues(fs.readFileSync(path.join(RACINE, 'supabase', 'templates', `${m.id}.html`), 'utf8'));
    let h = b.fr.replace(/\{\{ if ge \(len \.Token\) 6 \}\}([\s\S]*?)\{\{ else \}\}[\s\S]*?\{\{ end \}\}/g, '$1').split('{{ slice .Token 0 3 }}').join('482').split('{{ slice .Token 3 }}').join('913');
    for (const [x, y] of Object.entries(demo)) h = h.split(x).join(y);
    mails.push({ id: `supabase-${m.id}`, nom: `Supabase · ${m.onglet}`, sujet: m.sujet.fr, html: h.replace(/\{\{[^}]*\}\}/g, '') });
  }
  fs.mkdirSync(SORTIE, { recursive: true });
  const { chromium } = require('playwright');
  const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
  const nav = await chromium.launch({ ...exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const faits = [];
  for (const m of mails) {
    if (SEUL.length && !SEUL.includes(m.id)) continue;
    fs.writeFileSync(path.join(SORTIE, `${m.id}.html`), m.html);
    const vues = [[375, 'light'], [600, 'light'], ...(process.argv.includes('--sombre') ? [[375, 'dark']] : [])];
    for (const [l, theme] of vues) {
      const page = await nav.newPage({ viewport: { width: l, height: 800 }, deviceScaleFactor: 2, colorScheme: theme });
      await page.route('https://vrm.center/mails/**', (r) => { const f = path.join(RACINE, 'public', new URL(r.request().url()).pathname); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
      await page.route(/^https?:\/\/(?!vrm\.center\/mails\/)/, (r) => r.abort());
      await page.setContent(m.html, { waitUntil: 'load' });
      const f = path.join(SORTIE, `${m.id}-${l}${theme === 'dark' ? '-sombre' : ''}.png`);
      await page.screenshot({ path: f, fullPage: true });
      await page.close();
      if (l === 375 && theme === 'light') faits.push([m.nom, m.sujet, f]);
    }
  }
  await nav.close();
  if (!SEUL.length) {
    const liste = path.join(SORTIE, 'liste.json');
    fs.writeFileSync(liste, JSON.stringify(faits));
    execFileSync('python3', ['-I', path.join(__dirname, 'pdf.py'), liste, path.join(SORTIE, 'tous-les-emails-VRM.pdf')], { stdio: 'inherit' });
  }
  console.log(`${faits.length} e-mails rendus dans ${SORTIE}`);
})().catch((e) => { console.error(e); process.exit(1); });
