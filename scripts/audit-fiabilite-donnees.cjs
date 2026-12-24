#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — FIABILITÉ DES DONNÉES (17 déc., constats D5, D6, code mort, revue F1)
//   node scripts/audit-fiabilite-donnees.cjs [--racine <arbre>]
// D5  Comptabilité : les ventes « à dater » comptées par mois de vente au mois de PARIS (`ymDeTs`), jamais à l'heure
//     de l'appareil — joué avec l'appareil réglé sur Los Angeles (une vente du 1er décembre à 0 h 30, heure de Paris).
// D6  Le prix d'achat posé PAR N° se retrouve par l'identité du N° (`cleNum`) : « b125 » = « B125 », « 007 » = « 7 » ;
//     deux prix pour la même identité ⇒ aucun (un blanc, jamais un faux prix).
// D0  `caUrssafParMois` (sans appelant) a quitté l'app.
// F1  Remboursement plus grand que le prix TAPÉ (20 € tapés, 24,60 € remboursés) : appliqué, il se relit (« Défaire »
//     reste, le calcul est montré) — la trace retient ce qui a été retiré (avant − net).
// Tout est inventé (dépôt public).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'America/Los_Angeles';   // l'appareil hors de France (D5) — posé AVANT toute date
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const R = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

(async () => {
  console.log('D5. Les ventes « à dater » par mois de vente : au mois de Paris');
  try {
    const compta = lire('src/ecrans/Comptabilite.jsx'), app = lire('src/App.jsx');
    const i = compta.indexOf('{ const pm = {}; for (const l of aDater)');
    const j = compta.indexOf('ad.parMois = pm; }', i);
    const ym = /^const ymDeTs = [^\n]*$/m.exec(app);
    if (i < 0 || j < 0 || !ym) throw new Error('bloc `ad.parMois` ou `ymDeTs` introuvable');
    const ctx = { aDater: [{ id: 'a', ts: Date.parse('2026-11-30T23:30:00Z') }, { id: 'b', ts: Date.parse('2026-11-15T12:00:00Z') }, { id: 'c', ts: null }], tsVenteADater: (l) => l.ts, ad: {}, Intl, Date, String };
    vm.createContext(ctx);
    vm.runInContext(ym[0] + '\n' + compta.slice(i, j + 'ad.parMois = pm; }'.length), ctx);
    const pm = ctx.ad.parMois || {};
    dit(pm['2026-12'] === 1 && pm['2026-11'] === 1 && Object.keys(pm).length === 2, 'une vente du 1er déc. à 0 h 30 (Paris) compte en décembre, même sur un appareil à Los Angeles', JSON.stringify(pm));
  } catch (e) { dit(false, 'D5 s’exécute', e.message); }

  console.log('\nD6. Le prix d’achat par N° : par l’identité du N°');
  try {
    const F = await import(pathToFileURL(path.join(R, 'src', 'fichePaire.js')).href);
    const bbn = { B125: '40', 7: '12', X1: '5', 'x 1': '6' };
    const p = (num) => (F.fusionEntreeVente({ numero: num }, null, bbn) || {}).buyPrice;
    dit(p('b125') === '40', '« b125 » retrouve le prix posé sous « B125 »', p('b125'));
    dit(p('007') === '12', '« 007 » retrouve le prix posé sous « 7 »', p('007'));
    dit(p('X1') == null, 'deux prix différents pour la même identité (« X1 », « x 1 ») ⇒ aucun prix (jamais un faux)', p('X1'));
    dit(p('B125') === '40' && (F.fusionEntreeVente({ numero: 'B125', buyPrice: '30' }, null, bbn) || {}).buyPrice === '30', 'témoins : la clé exacte marche ; un prix déjà sur la fiche n’est jamais remplacé');
    const c = lire('src/ecrans/Comptabilite.jsx');
    const k = c.indexOf('const withBuyByNum = (e) =>');
    const corps = k >= 0 ? c.slice(k, c.indexOf('};', k)) : '';
    dit(/prixAchatParNum\(buyByNum, e\.numero\)/.test(corps) && !/buyByNum\[String\(e\.numero\)/.test(corps), 'l’écran Ventes (`withBuyByNum`) lit la même règle');
  } catch (e) { dit(false, 'D6 s’exécute', e.message); }

  console.log('\nD0. Code mort');
  dit(!/\bcaUrssafParMois\b/.test(lire('src/App.jsx').replace(/\/\/[^\n]*/g, '')), '`caUrssafParMois` (aucun appelant) a quitté src/App.jsx');

  console.log('\nF1. Remboursement plus grand que le prix tapé');
  try {
    const C = await import(pathToFileURL(path.join(R, 'src', 'coutAchatNet.js')).href);
    const pub = new Map([['123456', { etat: 'rembourse', montant: 24.6 }]]);
    const prop = C.rembFiche({ buyPrice: '20,00', buyFromId: '123456' }, 20, pub);
    dit(prop && prop.etat === 'propose' && prop.net === 0, 'proposé : 20 € − 24,60 € ⇒ 0 €', JSON.stringify(prop));
    const trace = prop ? C.texteRembPose(prop.tx, prop.montant, prop.avant) : '';
    const relu = C.rembFiche({ buyPrice: '0,00', buyFromId: '123456', buyPriceRemb: trace }, 0, pub);
    dit(relu && relu.etat === 'applique' && relu.net === 0 && relu.avant === 20, 'appliqué, il se RELIT (« Défaire » reste, le calcul est montré)', `trace=${trace} · ${JSON.stringify(relu)}`);
    const ancien = C.rembFiche({ buyPrice: '0,00', buyFromId: '123456', buyPriceRemb: '123456:2460:2000' }, 0, pub);
    dit(ancien && ancien.etat === 'applique' && ancien.net === 0, 'une trace posée avant ce correctif (« 2460:2000 ») se relit aussi', JSON.stringify(ancien));
    const retape = C.rembFiche({ buyPrice: '18,00', buyFromId: '123456', buyPriceRemb: trace }, 18, pub);
    dit(retape === null, 'témoin : un prix retapé depuis (18 €) n’est plus « appliqué »', JSON.stringify(retape));
  } catch (e) { dit(false, 'F1 s’exécute', e.message); }

  console.log(`\n${ko ? '❌' : '✅'} audit-fiabilite-donnees : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
