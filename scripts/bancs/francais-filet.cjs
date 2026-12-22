// ════════════════════════════════════════════════════════════════════════════
//  LE FRANÇAIS D'UN ÉCRAN ARRIVE AVEC LUI — le filet ne se déclenche pas (11 déc. 2026, budget-stable)
//  Lancer : npm run build && node scripts/bancs/francais-filet.cjs   [ECRANS=journee,cat_ventes]
//
//  Au build, le français est coupé : la part du démarrage (dans App), la part de chaque écran à la
//  demande (posée avant lui, scripts/_francais-differe.cjs `parEntree`), la part de chaque section de
//  Comptabilite (scripts/_sections-differees.cjs). Une clé demandée qui n'est dans aucune part arme le
//  FILET (src/i18n/index.js) : la clé est notée (`window.__vrmClesEnAttente`) et TOUT le reste du
//  français (≈ 250 Ko compressés) est téléchargé. L'écran reste juste, mais lourd.
//
//  Ici : chaque écran de vitesse.cjs (même base au poids réel, 390 px, appareil neuf) s'ouvre jusqu'au
//  calme, puis on lit les clés notées par le filet (une seule ⇒ rouge, avec la clé et l'écran) et les fichiers
//  servis : fr-reste téléchargé ⇒ rouge (chaque écran n'emporte que SA part).
//  Mesuré avant ce lot (Ma journée) : rf.carte.vinted, rf.depuisPasLues, rf.ecrire… — la carte « Relancer
//  les favoris » (RelanceFavorisCarte.jsx) partait avec une section de Comptabilite SANS son français.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VITESSE_HONNETE = '1';   // la mesure stable (le service worker retenu) : tout ce que l'écran demande est vu
const V = require('./vitesse.cjs');
// Les écrans de budget-vitesse (mêmes attentes), plus les autres de vitesse.cjs.
const texte = (re) => new Function(`return ${re}.test(document.body.innerText) || /pas pu s'afficher/.test(document.body.innerText);`);
const ECRANS = [
  ['journee', V.ECRANS[0][1]],
  ['ventes', texte('/vente/i')],
  ['annonces', texte('/annonce|en ligne/i')],
  ['achats', texte('/achat/i')],
  ['garage', texte('/stock|étagère|meuble|rang/i')],
  ['messages', texte('/message|offre/i')],
  ['compta', texte('/argent|bénéfice|déclar|vendu/i')],
  ['emails', texte('/e-mail|adresse/i')],
  ...V.ECRANS.filter(([t]) => !['journee', 'cat_ventes', 'achats', 'garage', 'compta'].includes(t)).map(([t, f]) => [t, f]),
];

(async () => {
  const seuls = process.env.ECRANS ? process.env.ECRANS.split(',') : null;
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  let ko = 0, ok = 0, vus = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  try {
    for (const [tab, attendre] of ECRANS) {
      if (seuls && !seuls.includes(tab)) continue;
      // (21 déc.) `CAPTURES=dossier` : la capture de chaque écran, à regarder (§6.2)
      const r = await V.ouvrir(b, { width: 390, height: 844 }, tab, attendre, null, { cpu: 1, memoire: false, capture: process.env.CAPTURES ? require('path').join(process.env.CAPTURES, tab + '.png') : undefined });
      if (!r || r.utile == null || (r.lu && r.lu.tombe)) { dit(false, `${tab} : l'écran ne s'est pas affiché — rien de jugé`); continue; }
      vus++;
      const cles = r.clesEnAttente;
      dit(Array.isArray(cles) && cles.length === 0, `${tab} : aucune clé de français demandée au filet`, Array.isArray(cles) ? (cles.length ? cles.slice(0, 12).join(', ') + (cles.length > 12 ? ` … (${cles.length})` : '') : '') : 'pas lu');
      // … et l'écran ne télécharge pas le reste du français (≈ 250 Ko) : seulement sa part. Avant ce lot, chaque
      // écran à la demande importait fr-reste en entier (Ma journée, Ventes, Messages : +253 Ko chacun).
      const reste = (r.fichiers || []).filter((x) => /(^|\/)fr-reste-[\w-]+\.js$/.test(x.f)).map((x) => x.f);
      dit((r.fichiers || []).length > 0 && reste.length === 0, `${tab} : le reste du français n'est pas téléchargé`, reste.join(', ') || ((r.fichiers || []).length ? '' : 'aucun fichier relevé'));
    }
  } finally { await b.close(); await V.fermer(); }
  dit(vus > 0, `au moins un écran ouvert et jugé (${vus})`);
  console.log(ko ? `\n❌ francais-filet : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ francais-filet : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
