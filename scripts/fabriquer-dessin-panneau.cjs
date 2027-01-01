#!/usr/bin/env node
// ── LE DESSIN DU PANNEAU DE L'EXTENSION, POUR L'APP À L'ORDINATEUR (31 déc., v19-onglets) ──
// Julien : « Sur l'ordinateur, l'application doit avoir les mêmes designs d'onglets que sur l'extension, et pareil pour les boutons. »
// UNE source : le panneau (vinted-sync-extension/vrm-badge.js et vrm-badge-css.js). Ce script y LIT les icônes des onglets (`ICO6`, `ico6`,
// `LOUPE12`) et les mesures des rôles (onglet, titre de groupe, champ Chercher, titre de page, boutons…), et en fabrique la copie de l'app :
//   src/natif/panneau/icones.js   ·   src/natif/panneau/jetons.css
// Ces deux fichiers ne se modifient JAMAIS à la main : on change le panneau, puis `node scripts/fabriquer-dessin-panneau.cjs --ecrire`.
// `scripts/audit-v19-onglets.cjs` refuse une copie qui n'est plus celle du panneau. Une règle introuvable ⇒ le script s'arrête (jamais une valeur devinée).
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SORTIES = { icones: 'src/natif/panneau/icones.js', jetons: 'src/natif/panneau/jetons.css' };
const ICONES = ['accueil', 'activite', 'emails', 'annonces', 'ventes', 'achats', 'messages', 'favoris', 'automatisations', 'statistiques', 'comptabilite', 'stock', 'moncompte', 'abonnement', 'parrainage', 'parametres', 'aide', 'file', 'publier', 'bordereaux', 'offres', 'sante', 'republier'];

function fabriquer({ badge, css }) {
  const faute = (m) => { throw new Error('fabriquer-dessin-panneau : ' + m); };
  // ── les icônes
  const bloc = /\n  const ICO6 = \{\n([\s\S]*?)\n  \};/.exec(badge); if (!bloc) faute('ICO6 introuvable dans vrm-badge.js');
  const ico = {}; for (const m of bloc[1].matchAll(/^ {4}([a-z0-9]+): '([^'\n]*)',?/gm)) ico[m[1]] = m[2];
  const trait = /const ico6 = \(k\) => `<svg class="ico6"[^`]*stroke-width="([\d.]+)"/.exec(badge); if (!trait) faute('le trait de ico6 est introuvable');
  const loupe = /const LOUPE12 = '<svg[^>]*>(.*?)<\/svg>';/.exec(badge); if (!loupe) faute('LOUPE12 introuvable');
  for (const k of ICONES) if (!ico[k]) faute('icône « ' + k + ' » absente du panneau');
  const icones = `// ⚠️ FABRIQUÉ par scripts/fabriquer-dessin-panneau.cjs depuis vinted-sync-extension/vrm-badge.js (ICO6, LOUPE12). Ne pas modifier à la main.\n`
    + `export const TRAIT = ${trait[1]};\nexport const ICONES = Object.freeze({\n`
    + ICONES.map((k) => `  ${k}: '${ico[k]}',\n`).join('') + `  chercher: '${loupe[1]}',\n});\n`;
  // ── les mesures : la valeur d'une propriété dans LA règle du panneau (sélecteur exact, la dernière écrite gagne comme dans la page)
  const regle = (sel, prop) => {
    const s = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let v = null;
    for (const m of css.matchAll(new RegExp('(?:^|[}\\n{/;])\\s*' + s + '\\s*\\{([^}]*)\\}', 'g'))) { const p = new RegExp('(?:^|[;\\s])' + prop + ':\\s*([^;]+?)\\s*(?:!important)?\\s*(?:;|$)').exec(m[1]); if (p) v = p[1]; }
    if (v == null) faute(`« ${prop} » introuvable pour « ${sel} »`); return v;
  };
  const N = '.vx6:not([data-tel10]) ', NF = '.vx6.vx6:not([data-tel10]) ', B = '.vx6:not([data-tel10], [data-page="annonces"]) ';
  const ONGLETS = B + ':is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg)';
  const ro = (k) => { const m = new RegExp('\\.vx6 \\{[^}]*--ro-' + k + ': ([^;]+);').exec(css); if (!m) faute('jeton --ro-' + k); return m[1]; };
  const pol = (v) => v.replace(/var\(--n-police\)/g, 'var(--n-police)');
  const J = {
    'filet': ro('f'), 'filet-2': ro('f2'), 'voile-1': ro('1'), 'voile-2': ro('2'), 'voile-3': ro('3'),
    'onglet-h': regle(NF + '.nav6', 'height'), 'onglet-r': regle(NF + '.nav6', 'border-radius'), 'onglet-t': pol(regle(N + '.nav6', 'font')),
    'groupe-p': regle('.vx6 .side6 .grp6', 'padding'), 'groupe-t': pol(regle('.carte[data-grand] .sec6 h3, .carte[data-grand] .grp5 h3, .carte[data-grand] .grp6', 'font')),
    'actif-ombre': regle('.vx6 .nav6[aria-current="page"]', 'box-shadow').replace('var(--vif)', 'var(--vrm-vif)'),
    'titre-t': pol(regle(N + '.tete6 h1', 'font')), 'maj-t': pol(regle(N + '.tete6 .maj6', 'font')),
    'bouton-r': regle(B + '.vu-btn:not(.vu-plein)', 'border-radius'), 'bouton-t': pol(regle(B + '.vu-btn:not(.vu-plein)', 'font')),
    'plein-r': regle(B + '.vu-btn.vu-plein', 'border-radius'), 'plein-t': pol(regle(B + '.vu-btn.vu-plein', 'font')),
    'pages-t': pol(regle(ONGLETS + ' button', 'font')), 'pages-g': regle(ONGLETS, 'gap'),
    'carte-r': regle('.vx6:not([data-tel10]) .tuiles6 .tu6', 'border-radius'),
  };
  const jetons = `/* ⚠️ FABRIQUÉ par scripts/fabriquer-dessin-panneau.cjs depuis vinted-sync-extension/vrm-badge-css.js. Ne pas modifier à la main. */\n:root {\n`
    + Object.entries(J).map(([k, v]) => `  --px-${k}: ${v};\n`).join('') + '}\n';
  return { icones, jetons, valeurs: J, ico };
}
const lireSources = (racine = RACINE) => ({ badge: fs.readFileSync(path.join(racine, 'vinted-sync-extension/vrm-badge.js'), 'utf8'), css: fs.readFileSync(path.join(racine, 'vinted-sync-extension/vrm-badge-css.js'), 'utf8') });
module.exports = { fabriquer, lireSources, SORTIES, ICONES };
if (require.main === module) {
  const r = fabriquer(lireSources()); let ecart = 0;
  for (const [k, f] of Object.entries(SORTIES)) {
    const p = path.join(RACINE, f), avant = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    if (avant === r[k]) { console.log('  = ' + f); continue; }
    if (process.argv.includes('--ecrire')) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, r[k]); console.log('  ✍ ' + f); } else { ecart++; console.log('  ≠ ' + f + ' (relancer avec --ecrire)'); }
  }
  process.exit(ecart ? 1 : 0);
}
