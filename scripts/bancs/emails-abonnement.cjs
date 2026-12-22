require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  LES E-MAILS D'ABONNEMENT, RENDUS (21 déc., lot emails-signaler) — chaque modèle du cycle (bienvenue d'essai, essai J-1,
//  essai fini, reçu, bienvenue payée, réglé, paiement échoué, résiliation, offre changée), dans les 5 langues, au
//  téléphone (390) et à l'ordinateur (1280). Les VRAIS textes (api/_lib/cycle-mails.js `mailCycle`, relances-essai.js
//  `mailBienvenue` s'il existe), aucune donnée réelle (montants et dates inventés).
//  Juge : aucune largeur qui déborde (pas de défilement de côté), le bouton visible et touchable (≥ 40 px de haut,
//  entier dans la fenêtre), le titre lisible (≥ 20 px), aucun trou « {…} ». `SHOTS=<dossier>` : les captures (fr).
//  Récit : docs/passation/2026-12-21-emails-signaler.md.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { pathToFileURL } = require('url');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const T0 = Date.parse('2026-12-21T09:00:00Z'), J = 86400e3;
let ko = 0, ok = 0;
const dire = (v, l) => { if (v) ok++; else ko++; console.log(`${v ? '✅' : '❌'} ${l}`); };

(async () => {
  const CY = await import(pathToFileURL(path.join(RACINE, 'api/_lib/cycle-mails.js')).href);
  const vars = { date: T0 + 3 * J, montant: 2000, offre: CY.nomOffre('pro'), ancienne: CY.nomOffre('extension'), intervalle: 'month', lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=banc' };
  const TYPES = { 'essai-j1': {}, 'essai-fini': {}, 'recu': {}, 'bienvenue-payee': { montant: 1000, offre: CY.nomOffre('extension') }, 'regle': {}, 'impaye-j0': { carte: { marque: 'Visa', fin: '4242' } }, 'resiliation': {}, 'offre-changee': {} };
  const mails = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) for (const [t, v] of Object.entries(TYPES)) mails.push({ L, t, m: CY.mailCycle(t, { ...vars, ...v, langue: L }) });
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of [390, 1280]) {
      const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: W === 390 ? 2 : 1, isMobile: W === 390, hasTouch: W === 390 });
      const pg = await ctx.newPage();
      await pg.route('**/*', (r) => (r.request().url().startsWith('data:') ? r.continue() : r.abort()));   // aucune ressource distante
      const fautes = [];
      for (const { L, t, m } of mails) {
        if (!m) { fautes.push(`${L}:${t} pas rendu`); continue; }
        await pg.setContent(m.html, { waitUntil: 'domcontentloaded' });
        const r = await pg.evaluate((lien) => {
          const de = document.documentElement; const a = [...document.querySelectorAll('a')].find((x) => x.getAttribute('href') === lien);
          const ra = a ? a.getBoundingClientRect() : null;
          const titres = [...document.querySelectorAll('h1, td, div, p')].map((e) => parseFloat(getComputedStyle(e).fontSize) || 0);
          return { deborde: de.scrollWidth > window.innerWidth + 1, bouton: ra ? { h: Math.round(ra.height), g: Math.round(ra.left), d: Math.round(ra.right) } : null, grand: Math.max(0, ...titres), trou: /\{\w+\}/.test(document.body.innerText) };
        }, vars.lien);
        const okB = r.bouton && r.bouton.h >= 40 && r.bouton.g >= 0 && r.bouton.d <= W;
        if (r.deborde || !okB || r.grand < 20 || r.trou) fautes.push(`${L}:${t} ${JSON.stringify(r)}`);
        if (process.env.SHOTS && L === 'fr') await pg.screenshot({ path: path.join(process.env.SHOTS, `email-${W}-${t}.png`), fullPage: true }).catch(() => {});
      }
      dire(!fautes.length, `${W} px · ${mails.length} e-mails (8 modèles × 5 langues) : rien ne déborde, bouton entier ≥ 40 px, titre ≥ 20 px, aucun trou${fautes.length ? ' — ' + fautes.slice(0, 4).join(' | ') : ''}`);
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
