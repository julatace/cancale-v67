#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-ext-offres-vitrine — L'EXCEPTION DE PALETTE DES OFFRES, DANS L'EXTENSION (21 déc. soir)
//  Julien a choisi le style de la vitrine (fond sombre, liseré vert d'eau, dégradé cyan→vert) pour l'écran des offres SEUL ; l'app le
//  range sous [data-offres-vitrine] (src/abonnement/choixForfait.css, audit-offres-finales V2). Le panneau l'emploie pour ses
//  propositions d'offre au-dessus — et SEULEMENT là :
//   X1. toute règle CSS de l'extension qui porte une couleur de la vitrine (#22D3EE, #34D399, #2DD4BF, #5EEAD4, leurs rgba, `--vf-*`)
//       a CHAQUE sélecteur sous [data-offres-vitrine] ;
//   X2. chaque surface de proposition (carte, rangée) porte l'attribut `data-offres-vitrine` dans le code qui la dessine ;
//   X3. les prix du panneau (PRIX_OFFRES6) = ceux de api/_lib/plan-offres.js (une copie, jamais une autre valeur).
//  `--mutation` : une règle hors portée, une surface sans l'attribut, un prix faux ⇒ rouge.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const VT = /#22D3EE|#34D399|#2DD4BF|#5EEAD4|rgba?\(\s*45\s*,\s*212\s*,\s*191|rgba?\(\s*34\s*,\s*211\s*,\s*238|rgba?\(\s*52\s*,\s*211\s*,\s*153|var\(--vf-|--vf-[a-z-]+\s*:/i;

function sansCommentaires(t) { return t.replace(/\/\*[\s\S]*?\*\//g, ''); }
function decouper(sel) { const parts = []; let p = 0, cur = ''; for (const ch of sel) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && p === 0) { parts.push(cur); cur = ''; } else cur += ch; } parts.push(cur); return parts.map((x) => x.trim()).filter(Boolean); }

function juger(fichiers, planOffres) {
  const res = [];
  const horsPortee = [];
  for (const [nom, src] of Object.entries(fichiers)) {
    const t = sansCommentaires(src);
    for (const m of t.matchAll(/([^{}`;]+)\{([^{}]*)\}/g)) {
      if (!VT.test(m[2])) continue;
      const sel = m[1].trim();
      if (/^@|keyframes|^(from|to|\d+%)$/.test(sel)) continue;
      if (decouper(sel).some((x) => !x.includes('[data-offres-vitrine]'))) horsPortee.push(`${nom}: ${sel.slice(0, 120)}`);
    }
  }
  res.push([horsPortee.length === 0, 'X1 chaque règle aux couleurs de la vitrine est sous [data-offres-vitrine]', horsPortee]);
  const b = fichiers['vrm-badge.js'] || '';
  const carte = /class="vt6" data-offres-vitrine data-upsell=/.test(b), rangee = /class="vt6-l" data-offres-vitrine data-upsell=/.test(b);
  res.push([carte && rangee, 'X2 la carte et la rangée de proposition portent data-offres-vitrine', { carte, rangee }]);
  // (23 déc., Julien : « tout doit pouvoir se faire depuis l'extension ») : les prix ne sont plus RECOPIÉS dans le panneau —
  //    ils sont lus du serveur (`offre.prix`, textes de Stripe, `offreDeReponse` du fond), et aucun nombre d'euros n'est écrit.
  const bgx = fichiers['background.js'] || fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  const sansCopie = !/PRIX_OFFRES6|up_mois/.test(b) && /const prixUp6 = \(cible\) => \{ const o = offreE\(\); const t = o && o\.prix && typeof o\.prix\[cible\] === 'string'/.test(b);
  const lu = /const prix = Object\.fromEntries\(\['extension', 'pro', 'illimite'\]\.map\(\(k\) => \[k, of\[k\] && of\[k\]\.ouvert === true && typeof of\[k\]\.texte === 'string'/.test(bgx);
  res.push([sansCopie && lu, 'X3 les prix du panneau sont LUS du serveur (offre.prix), aucune copie', { sansCopie, lu }]);
  return res;
}

function lire() {
  const f = {};
  for (const n of fs.readdirSync(EXT)) if (/\.(js|css|html)$/.test(n)) f[n] = fs.readFileSync(path.join(EXT, n), 'utf8');
  return f;
}
const PLAN = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'plan-offres.js'), 'utf8');

let ko = 0;
for (const [ok, msg, d] of juger(lire(), PLAN)) { console.log(`${ok ? '✅' : '❌'} ${msg}${ok ? '' : '  → ' + JSON.stringify(d).slice(0, 300)}`); if (!ok) ko++; }
if (process.argv.includes('--mutation')) {
  const base = lire();
  const MUT = [
    ['un dégradé hors portée', (f) => Object.assign({}, f, { 'vrm-badge.js': f['vrm-badge.js'].replace('[data-offres-vitrine] .vt6-cta {', '.vt6-cta {') })],
    ['une rangée sans l’attribut', (f) => Object.assign({}, f, { 'vrm-badge.js': f['vrm-badge.js'].replace('class="vt6-l" data-offres-vitrine data-upsell=', 'class="vt6-l" data-upsell=') })],
    ['un prix faux', (f) => Object.assign({}, f, { 'vrm-badge.js': f['vrm-badge.js'].replace('const PRIX_OFFRES6 = { extension: 10,', 'const PRIX_OFFRES6 = { extension: 9,') })],
    ['le vert ailleurs dans le panneau', (f) => Object.assign({}, f, { 'vrm-ui.js': f['vrm-ui.js'] + '\n.carte .vu-plein { background: #2DD4BF; }\n' })],
  ];
  for (const [nom, fn] of MUT) {
    const rouge = juger(fn(base), PLAN).some(([ok]) => !ok);
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge`); if (!rouge) ko++;
  }
}
console.log(ko ? `\n❌ audit-ext-offres-vitrine : ${ko} rouge(s)` : '\n✅ audit-ext-offres-vitrine : vert');
process.exit(ko ? 1 : 0);
