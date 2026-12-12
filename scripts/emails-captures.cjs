#!/usr/bin/env node
// scripts/emails-captures.cjs
// ════════════════════════════════════════════════════════════════════════════
// (11 déc., lot emails-da-vrm) LES CAPTURES DE TOUS LES E-MAILS DE VRM, dans la forme v4.
// Chaque e-mail du catalogue (scripts/emails-catalogue.cjs, fabriqué par SA vraie fonction sur des données INVENTÉES)
// et chaque modèle Supabase (scripts/modeles-email.cjs, variables remplacées par des valeurs d'exemple) est rendu dans
// Chromium SANS RÉSEAU (toute requête est refusée : une ressource distante laisserait un trou visible), à 390 px et
// 600 px, client clair seulement (11 déc., « Mail que en blanc »), échelle 2.
//   node scripts/emails-captures.cjs --sortie=<dossier> [--langue=fr] [--seul=id1,id2]
// Les captures ne montent jamais dans le dépôt.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { catalogue } = require('./emails-catalogue.cjs');
const ME = require('./modeles-email.cjs');

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const RACINE = path.join(__dirname, '..');
const { SIGNE } = require('../api/_lib/mail-verre.js');
const SORTIE = path.resolve(arg('sortie', path.join(require('os').tmpdir(), 'emails-captures')));
const LANGUE = arg('langue', 'fr');
const SEUL = (arg('seul', '') || '').split(',').filter(Boolean);

// Un modèle Supabase, dans une langue, ses variables remplacées par des valeurs d'EXEMPLE (visiblement fictives).
function supabaseRendu(m, l) {
  const blocs = ME.blocsLangues(ME.html(m));
  return blocs[l]
    .replace(/\{\{ \.Token \}\}/g, '123456')
    .replace(/\{\{ \.ConfirmationURL \}\}/g, 'https://vrm.center/exemple')
    .replace(/\{\{ \.TokenHash \}\}/g, 'exemple')
    .replace(/\{\{ \.Token \}\}/g, '123456')
    .replace(/\{\{ \.NewEmail \}\}/g, 'nouvelle@exemple.test')
    .replace(/\{\{ \.OldEmail \}\}/g, 'ancienne@exemple.test')
    .replace(/\{\{ \.Email \}\}/g, 'demo@exemple.test')
    .replace(/\{\{ \.Provider \}\}/g, 'Discord')
    .replace(/\{\{ \.FactorType \}\}/g, 'TOTP')
    .replace(/\{\{ \.SiteURL \}\}/g, 'https://vrm.center');
}

async function tous(langue = LANGUE) {
  const vrm = (await catalogue(RACINE, langue)).map((x) => ({ id: x.id, nom: x.nom, sujet: x.sujet, html: x.html }));
  const sb = ME.MODELES.map((m) => ({ id: `supabase-${m.id}`, nom: `Supabase · ${m.onglet}`, sujet: m.sujet[langue] || m.sujet.fr, html: supabaseRendu(m, langue) }));
  return [...vrm, ...sb];
}

if (require.main === module) {
  (async () => {
    const { chromium } = require('playwright');
    const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
    const nav = await chromium.launch({ ...exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
    fs.mkdirSync(SORTIE, { recursive: true });
    const liste = (await tous()).filter((x) => !SEUL.length || SEUL.includes(x.id));
    let refusees = 0;
    for (const m of liste) {
      for (const largeur of [390, 600]) for (const sombre of [false]) {
        const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: 2 });
        const page = await ctx.newPage();
        // Le SIGNE de VRM (la seule image, hébergée sur vrm.center) est servi depuis public/ ; tout le reste est refusé.
        await page.route('**/*', (r) => (r.request().url() === SIGNE.url ? r.fulfill({ path: path.join(__dirname, '..', 'public', 'vrm-icon-v5-96.png'), contentType: 'image/png' }) : (refusees++, r.abort())));
        await page.setContent(m.html, { waitUntil: 'load', timeout: 120000 });
        await page.screenshot({ path: path.join(SORTIE, `${m.id}-${largeur}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: true });
        await ctx.close();
      }
    }
    await nav.close();
    console.log(`${liste.length} e-mails × 2 captures dans ${SORTIE} · requêtes distantes refusées : ${refusees}`);
  })().catch((e) => { console.error(e && e.stack); process.exit(1); });
}

module.exports = { tous, supabaseRendu };
