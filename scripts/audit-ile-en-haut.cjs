#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  TOUTES LES POP-UPS SONT L'ÎLE, EN HAUT (24 déc. 2026) — EXÉCUTÉ + STATIQUE
//
//  Julien, en production : « c'est bizarre, les pop-ups ne sont plus en Dynamic Island. Ce sont des blocs en haut. Corrige ça. »
//  Mesuré (banc scripts/bancs/ile-en-haut.cjs) : au TÉLÉPHONE, l'île descendait sous le grand titre (règle « l'île ne couvre
//  jamais le titre » du 14 déc., faite pour l'ordinateur), au milieu des cartes, de la couleur des cartes : un bloc. Et le retour
//  d'une action (src/retourAction/RetoursAction.jsx) était resté une carte pleine largeur en haut (12 déc.), hors de l'île.
//
//  H  EXÉCUTÉ : la vraie `libre()` de src/natif/Ile.jsx (extraite telle quelle, jouée dans un DOM imité) :
//     · téléphone (390 et 360) : un grand titre dans la bande de l'île ne la fait JAMAIS descendre (`bas` = 0) ni rétrécir ;
//     · ordinateur : la règle du 14 déc. reste (un titre qui ne laisse pas la place ⇒ l'île passe dessous, sinon elle s'arrête avant) ;
//     · « ordinateur » se lit sur MQ_ORDINATEUR de src/coque.js (la même règle que la coque), jamais une largeur recopiée.
//  Z  la zone de l'île au téléphone est EN HAUT : top = encoche + 10 px (+ la hauteur d'un retour), aucune autre marge ;
//     l'île ouverte est une pilule (rayon = la moitié de sa hauteur jusqu'à 80 px) ;
//  S  chaque source de pop-up passe par la file de l'île (`montrerIle`) et ne dessine aucune carte à soi (aucun createPortal,
//     aucun élément rendu) : événements poussés, toasts de l'app, « Nouveau », ce que l'extension capte, Communauté, retours
//     d'action ;
//  R  le retour d'une action (RetoursAction) : l'île garde le comportement — échec gardé (`garder`), geste tenu par la porte
//     (`usePeutAgir`, éteint ⇒ `eteint` + raison), plusieurs ⇒ un groupe ; plus de `.n-retour-bulle`.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE. Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');

// Une fonction de premier niveau (`function nom(` ou `const nom = `) jusqu'à sa fin (accolade fermante en colonne 0 ou `;` final).
function extraire(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return '';
  if (debut.startsWith('const ')) { const j = src.indexOf('\n', i); return src.slice(i, j + 1); }
  const j = src.indexOf('\n}\n', i); return j < 0 ? '' : src.slice(i, j + 3);
}

async function verifier(racine, { muet = false } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300) : ''}`); };
  const lire = (p) => { try { return fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) { return ''; } };
  const ILE = lire('src/natif/Ile.jsx');

  // ── H : la vraie libre(), jouée ──
  let MQ = '';
  try { MQ = (await import(pathToFileURL(path.join(racine, 'src/coque.js')).href + '?v=' + Math.random())).MQ_ORDINATEUR; } catch (e) { dit(false, 'src/coque.js se charge', e.message); }
  dit(/import\s*\{[^}]*\bMQ_ORDINATEUR\b[^}]*\}\s*from\s*'\.\.\/coque\.js'/.test(ILE), 'H Ile.jsx lit MQ_ORDINATEUR de src/coque.js (la règle de la coque, pas une largeur recopiée)');
  const morceaux = ['const HAUT_BOUTONS', 'function lettres(', 'const coqueOrdinateur', 'function libre('].map((d) => extraire(ILE, d));
  dit(!!morceaux[3], 'H libre() est trouvée dans Ile.jsx');
  const jouer = (mode, W, titre) => {
    const ordi = mode === 'ordi';
    const zone = { getBoundingClientRect: () => (ordi ? { left: 240, right: W, top: 12, bottom: 12 } : { left: 0, right: W, top: 10, bottom: 10 }), hasAttribute: () => false };
    const el = { closest: (s) => (s === '.n-ile-zone' ? zone : null) };
    const h1 = { closest: () => null };
    const ctx = {
      MQ_ORDINATEUR: MQ, Math, Infinity,
      window: { matchMedia: (q) => ({ matches: ordi && q === MQ }) },
      document: {
        querySelectorAll: (s) => (s === '.vrm-main h1' ? [h1] : []),
        createRange: () => ({ selectNodeContents() {}, getBoundingClientRect: () => titre }),
      },
    };
    const code = morceaux.filter(Boolean).join('\n') + '\n;__r = libre(__el, 68, 232);';
    try { ctx.__el = el; vm.runInNewContext(code, ctx, { timeout: 1000 }); return ctx.__r; } catch (e) { return { erreur: e.message }; }
  };
  for (const W of [390, 360]) {
    const titreLong = { left: 16, right: 200, top: 17, bottom: 66, width: 184 };   // « Aujourd'hui » 34/700 : sous le centre
    const titreCourt = { left: 16, right: 110, top: 17, bottom: 66, width: 94 };   // « Ventes »
    const a = jouer('tel', W, titreLong), b = jouer('tel', W, titreCourt);
    dit(a && !a.erreur && a.bas === 0, `H téléphone ${W} : un grand titre sous le centre ne fait PAS descendre l'île (elle reste en haut)`, a);
    dit(b && !b.erreur && b.bas === 0 && b.l === 380, `H téléphone ${W} : un titre court ne la rétrécit pas non plus`, b);
  }
  const o1 = jouer('ordi', 1512, { left: 328, right: 1000, top: 30, bottom: 80, width: 672 });   // titre qui passe sous le centre de la zone
  const o2 = jouer('ordi', 1512, { left: 328, right: 520, top: 30, bottom: 80, width: 192 });
  dit(o1 && !o1.erreur && o1.bas > 0, 'H ordinateur : un titre sous le centre fait passer l\'île dessous (règle du 14 déc. gardée)', o1);
  dit(o2 && !o2.erreur && o2.bas === 0, 'H ordinateur : un titre à gauche la laisse en haut', o2);

  // ── Z : la zone en haut, l'île en pilule ──
  const CSS = sansCom(lire('src/natif/ile.css'));
  const zone = /\n\s*\.n-ile-zone\s*\{([^}]*)\}/.exec('\n' + CSS);
  const top = zone ? (/(?:^|;)\s*top:\s*([^;]+);/.exec(zone[1]) || [])[1] || '' : '';
  dit(/^calc\(env\(safe-area-inset-top,\s*0px\)\s*\+\s*([0-9.]+)px\s*\+\s*var\(--n-retour-h,\s*0px\)\)$/.test(top.trim()) && Number(/\+\s*([0-9.]+)px/.exec(top)[1]) <= 16,
    'Z au téléphone la zone de l\'île est EN HAUT (encoche + ≤ 16 px)', top);
  dit(/--n-ile-r'\s*:\s*\(dims\.h\s*<=\s*80\s*\?\s*dims\.h\s*\/\s*2/.test(ILE), 'Z l\'île ouverte est une pilule (rayon = h/2 jusqu\'à 80 px)');
  dit(/\.n-ile\[data-n-ile-phase="ouvert"\]\s*\{[^}]*border-radius:\s*var\(--n-ile-r\)/.test(CSS), 'Z ile.css pose ce rayon sur l\'île ouverte');

  // ── S : chaque source passe par l'île, aucune carte à soi ──
  const SOURCES = [
    ['src/natif/PopEvenements.jsx', 'événements poussés (vente, message, offre…)'],
    ['src/capteNotif/CapteNotif.jsx', 'ce que l\'extension a capté'],
    ['src/communaute/Communaute.jsx', 'messages de Communauté'],
    ['src/retourAction/RetoursAction.jsx', 'retour d\'une action (réussi, échec)'],
  ];
  for (const [f, quoi] of SOURCES) {
    const s = sansCom(lire(f));
    dit(/\bmontrerIle\s*\(/.test(s), `S ${quoi} (${f}) passe par montrerIle`);
  }
  const POP = sansCom(lire('src/natif/PopEvenements.jsx'));
  dit(!/createPortal|<div|<section|<aside/.test(POP), 'S PopEvenements ne dessine aucune carte (aucun élément, aucun portail)');
  const RA = sansCom(lire('src/retourAction/RetoursAction.jsx'));
  const raDefaut = RA.slice(RA.indexOf('export default function RetoursAction'));
  dit(!/createPortal/.test(RA) && !/n-retour-bulle/.test(RA) && !/<div/.test(raDefaut), 'S RetoursAction ne dessine plus sa carte du haut (aucun portail, aucune .n-retour-bulle)');
  const APP = (() => { try { return require(path.join(racine, 'scripts', '_source-app.cjs')).sourceApp(racine); } catch (_) { return lire('src/App.jsx'); } })();
  const toast = /const toast = \(msg, type\) => \{[\s\S]*?\n\};/.exec(APP);
  dit(!!toast && /montrerIle\(/.test(toast[0]), 'S le toast de l\'app passe par montrerIle');
  dit(/montrerIle\(\{\s*cle:\s*'nouveau:'/.test(APP), 'S « Nouveau » passe par montrerIle');
  dit(/<Ile\/>/.test(APP), 'S l\'île est montée par la coque (<Ile/>)');

  // ── R : le comportement du retour d'action, dans l'île ──
  dit(/garder:\s*echec/.test(RA), 'R un échec reste (garder) jusqu\'à son geste, un toucher ou un balayage');
  dit(/usePeutAgir\(/.test(RA) && /eteint:\s*!libre/.test(RA) && /raison:\s*libre\s*\?\s*''/.test(RA), 'R le geste passe par la porte : éteint ⇒ raison courte, rien ne part');
  dit(/detail:\s*items\.map/.test(RA), 'R plusieurs retours ⇒ une île-groupe (une ligne par retour)');
  return ko;
}

const MUTATIONS = [
  ['Ile.jsx : la garde « ordinateur » retirée (l\'île redescend sous le titre au téléphone)', 'src/natif/Ile.jsx', "&& coqueOrdinateur()) {", ') {'],
  ['Ile.jsx : coqueOrdinateur toujours vrai', 'src/natif/Ile.jsx', 'return !!(window.matchMedia && window.matchMedia(MQ_ORDINATEUR).matches);', 'return true;'],
  ['Ile.jsx : la règle de l\'ordinateur coupée', 'src/natif/Ile.jsx', 'else dessous = Math.max(dessous, Math.ceil(r.bottom - q.top + 8));', 'else {}'],
  ['ile.css : la zone 60 px plus bas', 'src/natif/ile.css', 'top: calc(env(safe-area-inset-top, 0px) + 10px + var(--n-retour-h, 0px)); left: 0; right: 0; height: 0;', 'top: calc(env(safe-area-inset-top, 0px) + 70px + var(--n-retour-h, 0px)); left: 0; right: 0; height: 0;'],
  ['Ile.jsx : rayon fixe (plus une pilule)', 'src/natif/Ile.jsx', "'--n-ile-r': (dims.h <= 80 ? dims.h / 2 : 30) + 'px'", "'--n-ile-r': '14px'"],
  ['PopEvenements dessine sa carte', 'src/natif/PopEvenements.jsx', '  return null;\n}\nexport default PopEvenements;', '  return <div className="pop-carte"/>;\n}\nexport default PopEvenements;'],
  ['RetoursAction redessine sa carte en portail', 'src/retourAction/RetoursAction.jsx', "import React from 'react';", "import React from 'react';\nimport { createPortal } from 'react-dom';"],
  ['RetoursAction : l\'échec part seul', 'src/retourAction/RetoursAction.jsx', 'garder: echec', 'garder: false'],
  ['CapteNotif n\'utilise plus l\'île', 'src/capteNotif/CapteNotif.jsx', '    montrerIle({', '    void ({'],
];

(async () => {
  const prouve = process.argv.includes('--prouve');
  const ko = await verifier(RACINE);
  console.log(ko ? `\n❌ audit-ile-en-haut : ${ko} KO` : '\n✅ audit-ile-en-haut : tout est vert');
  if (!prouve) process.exit(ko ? 1 : 0);
  let rates = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ile-haut-'));
    for (const g of ['src/natif/Ile.jsx', 'src/natif/ile.css', 'src/natif/PopEvenements.jsx', 'src/retourAction/RetoursAction.jsx', 'src/capteNotif/CapteNotif.jsx', 'src/communaute/Communaute.jsx', 'src/coque.js', 'package.json']) {
      fs.mkdirSync(path.dirname(path.join(tmp, g)), { recursive: true }); fs.copyFileSync(path.join(RACINE, g), path.join(tmp, g));
    }
    fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
    for (const g of ['scripts/_source-app.cjs']) fs.copyFileSync(path.join(RACINE, g), path.join(tmp, g));
    // App.jsx et ses écrans : un lien (jamais modifiés par une mutation).
    fs.symlinkSync(path.join(RACINE, 'src', 'App.jsx'), path.join(tmp, 'src', 'App.jsx'));
    fs.symlinkSync(path.join(RACINE, 'src', 'ecrans'), path.join(tmp, 'src', 'ecrans'));
    const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`⚠️  mutation « ${nom} » : texte introuvable`); rates++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const k = await verifier(tmp, { muet: true });
    console.log(k ? `🔴 mutation « ${nom} » ⇒ ROUGE (${k} KO)` : `⚪ mutation « ${nom} » ⇒ reste vert`);
    if (!k) rates++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non vue(s)` : `\n✅ les ${MUTATIONS.length} mutations rendent l'audit rouge`);
  process.exit(ko || rates ? 1 : 0);
})();
