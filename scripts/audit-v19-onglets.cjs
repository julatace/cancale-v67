#!/usr/bin/env node
// ── AUDIT v19-onglets (31 déc.) — À L'ORDINATEUR, L'APP PORTE LE DESSIN DU PANNEAU DE L'EXTENSION ──
// Julien : « l'application doit avoir sur l'ordinateur les mêmes designs d'onglets que sur l'extension […] et pareil pour les boutons. »
//   S1  icônes et mesures de l'app = celles du panneau, refabriquées à l'instant (jamais une copie à la main) ;
//   S2  chaque onglet commun aux deux porte l'icône du panneau ;
//   S3  les rôles (onglet, titre de groupe, titre, boutons, onglets de page, carte) lisent les mesures fabriquées (`--px-*`), pas une valeur écrite ;
//   T1  le téléphone ne reçoit rien : la feuille n'est chargée que par refonte-large.css, et chaque règle est sous la règle de coque ;
//   T2  la couche `vrm-panneau` est la première nommée (sinon ses règles perdent contre les anciennes) ;
//   C1  rien de perdu : la loupe du haut n'est cachée que parce que « Chercher » est dans la colonne, dépliée ET réduite ; la cloche reste ;
//   C2  une seule heure à l'écran : le tableau qui dit la sienne fait taire celle de la barre ; sans aucune lecture, aucune heure.
// `--mutation` : chaque règle affaiblie doit rendre l'audit ROUGE. Lecture seule, aucun réseau. Rendu : scripts/bancs/v19-onglets.cjs.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const { fabriquer, lireSources, SORTIES } = require('./fabriquer-dessin-panneau.cjs');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
// La vraie règle, exécutée (src/coque.js est sans import) : jamais une copie relue à l'œil.
const MQ_ORDINATEUR = (() => { try { const c = lire('src/coque.js'); return new Function(c.slice(0, c.indexOf('export const MQ_TELEPHONE')).replace(/^export /gm, '') + '; return MQ_ORDINATEUR;')(); } catch (_) { return null; } })();
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const src = lireSources();
const F = { badge: src.badge, extCss: src.css, icones: lire(SORTIES.icones), jetons: lire(SORTIES.jetons), panneau: lire('src/natif/panneau/panneau.css'), piece: lire('src/natif/panneau/index.jsx'), app: lire('src/App.jsx'), large: lire('src/natif/refonte-large.css'), html: lire('index.html'), tableau: lire('src/natif/TableauTravail.jsx') };
F.importeurs = (() => { const l = []; const go = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) go(p); else if (/\.(jsx?|css)$/.test(e.name) && /import[^;\n]*(panneau|jetons)\.css/.test(sansCom(fs.readFileSync(p, 'utf8')).replace(/\/\/.*$/gm, '')) && (/panneau\/(panneau|jetons)\.css/.test(sansCom(fs.readFileSync(p, 'utf8'))) || p.includes('/panneau/'))) l.push(path.relative(R, p)); } }; go(path.join(R, 'src')); return l; })();

function juger(f) {
  const ko = []; const dit = (c, m) => { if (!c) ko.push(m); };
  let x = null; try { x = fabriquer({ badge: f.badge, css: f.extCss }); } catch (e) { return ['S1 ' + e.message]; }
  dit(x.icones === f.icones, 'S1 src/natif/panneau/icones.js ≠ le panneau (node scripts/fabriquer-dessin-panneau.cjs --ecrire)');
  dit(x.jetons === f.jetons, 'S1 src/natif/panneau/jetons.css ≠ le panneau (node scripts/fabriquer-dessin-panneau.cjs --ecrire)');
  const carte = /ONGLET_DU_PANNEAU = Object\.freeze\(\{([\s\S]*?)\}\)/.exec(f.piece); const paires = carte ? Object.fromEntries([...carte[1].matchAll(/'?([a-z-]+)'?: '([a-z]+)'/g)].map((m) => [m[1], m[2]])) : {};
  for (const [app, pan] of [['journee', 'accueil'], ['garage', 'stock'], ['compta', 'comptabilite'], ['emails', 'emails'], ['annonces', 'annonces'], ['ventes', 'ventes'], ['achats', 'achats'], ['messages', 'messages'], ['favoris', 'favoris'], ['automatisations', 'automatisations'], ['ia', 'activite'], ['vintedaccounts', 'moncompte']]) dit(paires[app] === pan && !!x.ico[pan], `S2 « ${app} » ne porte pas l'icône « ${pan} » du panneau`);
  dit(/if \(groupesRefonte\) for \(const g of groupesRefonte\) g\.entrees = g\.entrees\.map\([^\n]*Panneau\.iconePanneau\(/.test(f.app), 'S2 la colonne ne pose plus les icônes du panneau');
  const css = sansCom(f.panneau);
  const regles = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1], m[2]]);
  const role = (sel, prop, jeton) => dit(regles.some(([s, b]) => s.includes(sel) && new RegExp('(^|[;\\s])' + prop + ':\\s*[^;]*var\\(--px-' + jeton + '\\)').test(b)), `S3 ${sel} : « ${prop} » ne lit plus --px-${jeton}`);
  role('.n-laterale-entree', 'height', 'onglet-h'); role('.n-laterale-entree', 'border-radius', 'onglet-r'); role('.n-laterale-entree', 'font', 'onglet-t'); role('.n-laterale-entree[aria-current="page"]', 'box-shadow', 'actif-ombre');
  role('p.n-laterale-titre', 'font', 'groupe-t'); role('h1.n-grand-titre', 'font', 'titre-t'); role('.px-maj-t', 'font', 'maj-t'); role('.n-segmente-choix', 'font', 'pages-t'); role('.n-segmente', 'gap', 'pages-g');
  role('.sb-touche', 'border-radius', 'bouton-r'); role('.sb-touche', 'font', 'bouton-t'); /* le rayon du plein reste 12 : règle de toute l'app (audit-bouton-plein P1), le reste vient du panneau */ role('.n-bouton[data-n-variante="plein"]', 'font', 'plein-t'); role('.n-groupe-carte', 'border-radius', 'carte-r');
  dit(f.importeurs.every((p) => p === 'src/natif/refonte-large.css' || p === 'src/natif/panneau/panneau.css') && /@import '\.\/panneau\/panneau\.css'/.test(sansCom(f.large)), 'T1 la feuille doit être chargée par refonte-large.css seule (le téléphone ne la télécharge pas) : ' + f.importeurs.join(', '));
  const i = MQ_ORDINATEUR ? css.indexOf('@media ' + MQ_ORDINATEUR + ' {') : -1; dit(i > 0, 'T1 la règle de coque (src/coque.js MQ_ORDINATEUR) n’est pas recopiée mot pour mot');
  if (i > 0) { let n = 0, k = css.indexOf('{', i); for (; k < css.length; k++) { if (css[k] === '{') n++; else if (css[k] === '}' && --n === 0) break; } dit(!/\.(n-|vrm-|sb-|av3-|vg-|px-chercher)/.test(css.slice(0, i) + css.slice(k + 1)), 'T1 une règle est posée hors de la règle de coque : le téléphone la recevrait'); }
  dit(/@layer vrm-panneau, vrm-ordi,/.test(f.html), 'T2 index.html : `vrm-panneau` n’est plus la première couche');
  dit(/<Panneau\.ChercherColonne\/><\/div><\/>\}/.test(f.app) && /new Event\('vrm:recherche-ouvrir'\)/.test(f.piece), 'C1 « Chercher » n’est plus en tête de la colonne (la loupe du haut est cachée : plus aucune porte à la souris)');
  dit(!regles.some(([s, b]) => /\.px-chercher(?! > )/.test(s) && /display:\s*none/.test(b)), 'C1 « Chercher » se cache (colonne réduite ?) alors que la loupe est cachée');
  dit(/data-tete-cloche/.test(f.app) && !regles.some(([s, b]) => /tete-cloche/.test(s) && /display:\s*none/.test(b)), 'C1 la cloche a disparu de la barre du haut');
  dit(/data-px-maj-tableau/.test(f.piece) && regles.some(([s, b]) => /\[data-px-maj-tableau\] \.px-maj/.test(s) && /visibility:\s*hidden/.test(b)) && /data-tt-maj-bloc/.test(f.tableau), 'C2 deux heures à l’écran : celle du tableau ne fait plus taire celle de la barre');
  dit(/if \(rienLu === true\) return null;/.test(f.piece) && /visibility: 'hidden'/.test(f.piece), 'C2 une heure s’écrit sans aucune lecture');
  return ko;
}
const ko = juger(F);
if (!process.argv.includes('--mutation')) { ko.forEach((m) => console.log('  ❌ ' + m)); console.log(ko.length ? `audit-v19-onglets : ${ko.length} écart(s)` : '✅ audit-v19-onglets : le dessin du panneau, une seule source, l’ordinateur seul'); process.exit(ko.length ? 1 : 0); }
if (ko.length) { console.log('déjà rouge : ' + ko.join(' | ')); process.exit(1); }
const M = [
  ['une icône changée dans le panneau', 'badge', (s) => s.replace("ventes: '<path d=\"M3 4h2", "ventes: '<path d=\"M3 5h2")],
  ['la hauteur d’onglet changée dans le panneau', 'extCss', (s) => s.replace('.vx6.vx6:not([data-tel10]) .nav6 { min-height: 32px !important; height: 32px', '.vx6.vx6:not([data-tel10]) .nav6 { min-height: 32px !important; height: 36px')],
  ['jetons retouchés à la main', 'jetons', (s) => s.replace('--px-onglet-r: 8px', '--px-onglet-r: 12px')],
  ['icône retouchée à la main', 'icones', (s) => s.replace('export const TRAIT = 1.7', 'export const TRAIT = 1.5')],
  ['Achats avec une autre icône', 'piece', (s) => s.replace("achats: 'achats'", "achats: 'ventes'")],
  ['la colonne sans les icônes du panneau', 'app', (s) => s.replace('if (groupesRefonte) for (const g of groupesRefonte)', 'if (false) for (const g of groupesRefonte)')],
  ['rayon d’un bouton écrit en dur', 'panneau', (s) => s.split('border-radius: var(--px-bouton-r)').join('border-radius: 14px')],
  ['hauteur d’onglet écrite en dur', 'panneau', (s) => s.split('height: var(--px-onglet-h)').join('height: 44px')],
  ['une règle hors de la règle de coque', 'panneau', (s) => s + '\n.vrm-main .n-bouton { border-radius: 0 !important; }'],
  ['la règle de coque élargie', 'panneau', (s) => s.replace('@media (min-width: 1024px), ', '@media (min-width: 300px), ')],
  ['la feuille chargée par le téléphone', 'importeurs', (l) => [...l, 'src/natif/index.js']],
  ['la couche passée derrière', 'html', (s) => s.replace('@layer vrm-panneau, vrm-ordi,', '@layer vrm-ordi, vrm-panneau,')],
  ['« Chercher » retiré de la colonne', 'app', (s) => s.replace('<Panneau.ChercherColonne/>', '')],
  ['« Chercher » caché en colonne réduite', 'panneau', (s) => s.replace('[data-n-reduite] .px-chercher {', '[data-n-reduite] .px-chercher { display: none !important;')],
  ['la cloche cachée', 'panneau', (s) => s.replace('.px-maj { display: flex', '.vrm-main [data-tete-cloche] { display: none !important; } .px-maj { display: flex')],
  ['deux heures à l’écran', 'panneau', (s) => s.replace('.px-maj { visibility: hidden', '.px-maj { visibility: visible')],
  ['une heure sans lecture', 'piece', (s) => s.replace('if (rienLu === true) return null;', '')],
];
let rate = 0;
for (const [nom, k, mut] of M) { const v = mut(F[k]); const change = JSON.stringify(v) !== JSON.stringify(F[k]); const rouge = change && juger({ ...F, [k]: v }).length > 0; if (!rouge) rate++; console.log(`  ${rouge ? '✅ rouge' : '❌ PAS VU' + (change ? '' : ' (mutation sans effet)')} · ${nom}`); }
console.log(rate ? `${rate} mutation(s) pas vue(s)` : `✅ ${M.length} mutations vues`); process.exit(rate ? 1 : 0);
