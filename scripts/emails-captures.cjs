#!/usr/bin/env node
// scripts/emails-captures.cjs
// ════════════════════════════════════════════════════════════════════════════
// (11 déc., lot emails-da-vrm) LES CAPTURES DE TOUS LES E-MAILS DE VRM.
// (18 déc., kit VRM.center) Forme du kit : noir, aucune image. Rendu à 390 et 600 px, client CLAIR et client SOMBRE
// (le fond noir est déclaré sombre : il doit rester le même dans les deux), contrôles sur chaque e-mail (rien
// d'injecté ne passe, aucun code dans le préentête, aucun PDF annoncé sans pièce jointe), puis les planches.
// Chaque e-mail du catalogue (scripts/emails-catalogue.cjs, fabriqué par SA vraie fonction sur des données INVENTÉES)
// et chaque modèle Supabase (scripts/modeles-email.cjs, variables remplacées par des valeurs d'exemple) est rendu dans
// Chromium SANS RÉSEAU (toute requête est refusée : une ressource distante laisserait un trou visible), à 390 px et
// 600 px, client clair et client sombre, échelle 2.
//   node scripts/emails-captures.cjs --sortie=<dossier> [--langue=fr] [--seul=id1,id2] [--planches]
// Les captures ne montent jamais dans le dépôt.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { catalogue } = require('./emails-catalogue.cjs');
const ME = require('./modeles-email.cjs');

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const RACINE = path.join(__dirname, '..');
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
  const vrm = (await catalogue(RACINE, langue)).map((x) => ({ id: x.id, nom: x.nom, sujet: x.sujet, html: x.html, pdf: !!x.marque }));
  const sb = ME.MODELES.map((m) => ({ id: `supabase-${m.id}`, nom: `Supabase · ${m.onglet}`, sujet: m.sujet[langue] || m.sujet.fr, html: supabaseRendu(m, langue) }));
  return [...vrm, ...sb];
}

// Les contrôles du kit sur un e-mail rendu (HTML). Rend la liste des défauts (vide = propre).
function controles(m) {
  const d = [];
  const pre = (/<div style="display:none;max-height:0[^>]*>([\s\S]*?)<\/div>/.exec(m.html) || [])[1];
  if (pre === undefined) d.push('préentête caché absent');
  else {
    const preTexte = pre.replace(/&nbsp;|&#8204;|\s/g, ' ').trim();
    if (/\d{4,}|\{\{\s*\.Token/.test(preTexte)) d.push(`un code dans le préentête : ${preTexte.slice(0, 60)}`);
  }
  if (/<script/i.test(m.html) || /javascript:/i.test(m.html)) d.push('du code injecté passe');
  if (/<img\b/i.test(m.html)) d.push('une image');
  if (/PDF|pièce jointe|attached|adjunt|allegat|Anhang/i.test(m.html.replace(/<[^>]+>/g, ' ')) && !m.pdf) d.push('un PDF annoncé sans pièce jointe');
  if (!/<meta name="color-scheme" content="dark">/.test(m.html)) d.push('fond noir non déclaré sombre');
  if (!/data-vv="carte"/.test(m.html)) d.push('pas dans la carte du kit');
  return d;
}

if (require.main === module) {
  (async () => {
    const { chromium } = require('playwright');
    const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
    const nav = await chromium.launch({ ...exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
    fs.mkdirSync(SORTIE, { recursive: true });
    const liste = (await tous()).filter((x) => !SEUL.length || SEUL.includes(x.id));
    let refusees = 0; let defauts = 0;
    for (const m of liste) {
      const d = controles(m);
      if (d.length) { defauts += d.length; console.log(`❌ ${m.id} : ${d.join(' · ')}`); }
      for (const largeur of [390, 600]) for (const sombre of [false, true]) {
        const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, colorScheme: sombre ? 'dark' : 'light', deviceScaleFactor: 2 });
        const page = await ctx.newPage();
        // Aucune image dans le kit : toute requête distante est refusée (et comptée).
        await page.route('**/*', (r) => { refusees++; return r.abort(); });
        await page.setContent(m.html, { waitUntil: 'load', timeout: 120000 });
        await page.screenshot({ path: path.join(SORTIE, `${m.id}-${largeur}-${sombre ? 'sombre' : 'clair'}.png`), fullPage: true });
        await ctx.close();
      }
    }
    if (process.argv.includes('--planches')) {
      // Une planche par groupe de 6 e-mails : 600 clair · 600 sombre · 390 sombre, le nom et le sujet au-dessus.
      const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const ctx = await nav.newContext({ viewport: { width: 1700, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      for (let i = 0; i < liste.length; i += 6) {
        const groupe = liste.slice(i, i + 6);
        const img = (f) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(SORTIE, f)).toString('base64')}">`;
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#3a3a40;font:14px -apple-system,Arial,sans-serif;color:#fff}
.l{display:flex;gap:18px;align-items:flex-start;padding:18px 24px;border-bottom:1px solid #555}.n{width:230px;flex:none}.n b{display:block;font-size:16px;margin-bottom:6px}
.c{flex:none}.c i{display:block;font-style:normal;color:#bbb;margin-bottom:4px}.c img{display:block;width:100%}.g{width:600px}.p{width:390px}</style></head><body>`
          + groupe.map((m) => `<div class="l"><div class="n"><b>${esc(m.nom)}</b>${esc(m.sujet)}</div>`
            + `<div class="c g"><i>600 px · client clair</i>${img(`${m.id}-600-clair.png`)}</div>`
            + `<div class="c g"><i>600 px · client sombre</i>${img(`${m.id}-600-sombre.png`)}</div>`
            + `<div class="c p"><i>390 px · téléphone</i>${img(`${m.id}-390-sombre.png`)}</div></div>`).join('') + '</body></html>';
        await page.setContent(html, { waitUntil: 'load' });
        await page.screenshot({ path: path.join(SORTIE, `planche-${String(i / 6 + 1).padStart(2, '0')}.png`), fullPage: true });
      }
      await ctx.close();
    }
    await nav.close();
    console.log(`${liste.length} e-mails × 4 captures dans ${SORTIE} · requêtes distantes refusées : ${refusees} · défauts : ${defauts}`);
    if (defauts) process.exit(1);
  })().catch((e) => { console.error(e && e.stack); process.exit(1); });
}

module.exports = { tous, supabaseRendu, controles };
