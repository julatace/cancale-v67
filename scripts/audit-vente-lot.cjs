#!/usr/bin/env node
// ── AUDIT : UNE VENTE EN LOT, DÉPLIÉE EN SES ARTICLES (29 déc., Julien : « décomposer le lot … relier à 2 numéros ») ──
// Exécute les VRAIES règles : src/venteLot.js `resumeVenteLot` + src/venteLotLignes.js `lignesLotAffichees`/`pileLot` (app)
// et `articlesLotCarte` de vinted-sync-extension/background.js (panneau, extrait entre <lot-carte-regle> et exécuté).
//   L1 un lot de 2 articles aux identifiants connus ⇒ 2 sous-lignes, les bons N° (par identifiant d'annonce)
//   L2 le CA reste le montant du lot (aucune vente ajoutée) ; les parts somment au montant au centime près
//   L3 un prix affiché inconnu ⇒ part « — » (null) pour chaque article, aucun chiffre inventé
//   L4 50 articles au même titre, aucun identifiant connu ⇒ aucun relié (jamais par le titre)
//   L5 deux articles sous le même N° ⇒ aucun des deux ; une fiche d'un autre compte ⇒ rien (panneau)
//   L6 la pile : 2 photos, « +N » au-delà ; une photo inconnue garde sa place
//   L7 branché : la ligne de Ventes (app) et le panneau rendent la pile et les sous-lignes
// Rouge sur le code d'avant (les règles n'existaient pas, la ligne ne se dépliait pas).
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
let rouges = 0, verts = 0;
const dit = (ok, msg, detail) => { if (ok) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (detail ? ' — ' + detail : '')); } };

(async () => {
  let VL = null, VLL = null;
  try { VL = await import(path.join(RACINE, 'src/venteLot.js')); } catch (e) { dit(false, 'src/venteLot.js se charge', String(e).slice(0, 120)); }
  try { VLL = await import(path.join(RACINE, 'src/venteLotLignes.js')); } catch (e) { dit(false, 'src/venteLotLignes.js existe et se charge', String(e).slice(0, 120)); }
  const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
  const m = /\/\/ <lot-carte-regle>[\s\S]*?\n(function articlesLotCarte[\s\S]*?\n})\n\/\/ <\/lot-carte-regle>/.exec(bg);
  let articlesLotCarte = null;
  if (m) { try { articlesLotCarte = new Function(m[1] + '\nreturn articlesLotCarte;')(); } catch (e) { dit(false, 'articlesLotCarte s’exécute', String(e).slice(0, 120)); } }
  dit(!!articlesLotCarte, 'L0 le panneau porte la règle <lot-carte-regle> (articlesLotCarte)');

  const item = (id, titre, prix, photo) => ({ id, title: titre, price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, photos: photo ? [{ url: photo }] : [], size_title: '36' });
  const tx = (items) => ({ transaction: { items_count: items.length, order: { items } } });
  const fiches = { '10775911758': { numero: '237', accountId: '1' }, '11362010287': { numero: '273', accountId: '1' } };
  const opts = (f) => ({ numeroDeItem: (id) => (f[id] ? f[id].numero : null), numeroDePhoto: () => null, liens: null, cle: (n) => String(n).trim().toUpperCase() });
  const deux = tx([item(10775911758, 'Adidas Samba blanc et argenté taille 36', '52.0', 'https://images1.vinted.net/a.jpg'), item(11362010287, 'Adidas Samba beige/Leopard Taille 35,5', '42.0', 'https://images1.vinted.net/b.jpg')]);
  const TOTAL = 6200;

  if (VL && VLL) {
    // L1
    const r = VL.resumeVenteLot(deux, TOTAL, opts(fiches));
    const L = VLL.lignesLotAffichees(r);
    dit(!!L && L.articles.length === 2, 'L1 app : 2 sous-lignes', JSON.stringify(L && L.articles.length));
    dit(!!L && L.articles.map((a) => a.num).join(',') === '237,273', 'L1 app : N°237 et N°273 par identifiant d’annonce', L && L.articles.map((a) => a.num).join(','));
    // L2
    dit(!!L && L.prorata && L.sommeParts === TOTAL, 'L2 app : parts au prorata, somme = 62,00 € au centime', L && JSON.stringify(L.articles.map((a) => a.part)));
    dit(!!L && L.articles[0].part === 3430 && L.articles[1].part === 2770, 'L2 app : 52/94 et 42/94 de 62 € = 34,30 € et 27,70 €', L && JSON.stringify(L.articles.map((a) => a.part)));
    const total3 = 10001, r3 = VLL.lignesLotAffichees(VL.resumeVenteLot(tx([item(1, 'a', '10'), item(2, 'b', '10'), item(3, 'c', '10')]), total3, opts({})));
    dit(!!r3 && r3.sommeParts === total3, 'L2 app : 100,01 € en 3 parts égales de prix ⇒ somme exacte au centime', r3 && JSON.stringify(r3.articles.map((a) => a.part)));
    dit(!!r && r.n === 2 && r.articles.length === 2, 'L2 le résumé ne fabrique aucune vente (une transaction, n=2)');
    // L3
    const inc = VLL.lignesLotAffichees(VL.resumeVenteLot(tx([item(10775911758, 'x', '52.0'), item(11362010287, 'y', null)]), TOTAL, opts(fiches)));
    dit(!!inc && inc.prorata === false && inc.articles.every((a) => a.part === null) && inc.sommeParts === null, 'L3 app : un prix inconnu ⇒ part « — » pour chaque article', inc && JSON.stringify(inc.articles.map((a) => a.part)));
    dit(!!inc && inc.benefice.centimes === null, 'L3 app : aucun bénéfice inventé sans part');
    // bénéfice « sur k/N »
    const avecAchat = VL.resumeVenteLot(deux, TOTAL, { ...opts(fiches), achatDe: (a) => (a.num === '237' ? 2000 : null) });
    const LB = VLL.lignesLotAffichees(avecAchat);
    dit(!!LB && LB.benefice.centimes === 1430 && LB.benefice.connus === 1 && LB.benefice.complet === false, 'L3 app : bénéfice dit « sur 1/2 » quand un prix d’achat manque', LB && JSON.stringify(LB.benefice));
    // L4
    const T = 'Nike Air Force 1 blanche taille 42';
    const cinquante = tx(Array.from({ length: 50 }, (_, i) => item(900000 + i, T, '30')));
    const fichesTitre = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [String(800000 + i), { numero: String(100 + i), title: T, accountId: '1' }]));
    const L4 = VLL.lignesLotAffichees(VL.resumeVenteLot(cinquante, 150000, opts(fichesTitre)));
    dit(!!L4 && L4.articles.length === 50 && L4.nonRelies === 50, 'L4 app : 50 titres identiques, aucun identifiant connu ⇒ 50 non reliés', L4 && String(L4.nonRelies));
    // L5
    const f5 = { '10775911758': { numero: '7' }, '11362010287': { numero: '007' } };
    const L5 = VLL.lignesLotAffichees(VL.resumeVenteLot(deux, TOTAL, { ...opts(f5), cle: (n) => String(Number(n)) }));
    dit(!!L5 && L5.nonRelies === 2, 'L5 app : deux articles sous le même N° ⇒ aucun des deux', L5 && JSON.stringify(L5.articles.map((a) => a.num)));
    // L6
    const p = VLL.pileLot(r);
    dit(!!p && p.photos.length === 2 && p.plus === 0, 'L6 pile : 2 photos, pas de « +N »');
    const p3 = VLL.pileLot({ articles: [{ photo: 'a' }, { photo: null }, { photo: 'c' }, { photo: 'd' }] });
    dit(!!p3 && p3.photos[1] === null && p3.plus === 2, 'L6 pile : photo inconnue gardée à sa place, « +2 » pour 4 articles', JSON.stringify(p3));
  }

  if (articlesLotCarte) {
    const items = deux.transaction.order.items;
    const P = articlesLotCarte(items, fiches, '1', 62);
    dit(!!P && P.articles.map((a) => a.num).join(',') === '237,273', 'L1 panneau : N°237 et N°273 par identifiant', P && P.articles.map((a) => a.num).join(','));
    dit(!!P && P.prorata && P.articles.reduce((s, a) => s + a.part, 0) === TOTAL && P.articles[0].part === 3430, 'L2 panneau : parts au prorata, somme = 62,00 €', P && JSON.stringify(P.articles.map((a) => a.part)));
    const Pi = articlesLotCarte([items[0], { ...items[1], price: null }], fiches, '1', 62);
    dit(!!Pi && !Pi.prorata && Pi.articles.every((a) => a.part === null), 'L3 panneau : un prix inconnu ⇒ part « — »');
    const T = 'Nike Air Force 1 blanche taille 42';
    const P4 = articlesLotCarte(Array.from({ length: 50 }, (_, i) => item(900000 + i, T, '30')), Object.fromEntries(Array.from({ length: 50 }, (_, i) => [String(800000 + i), { numero: String(100 + i), title: T, accountId: '1' }])), '1', 1500);
    dit(!!P4 && P4.articles.every((a) => !a.num), 'L4 panneau : 50 titres identiques ⇒ aucun relié');
    const P5 = articlesLotCarte(items, { '10775911758': { numero: 'B7' }, '11362010287': { numero: 'b007' } }, '1', 62);
    dit(!!P5 && P5.articles.every((a) => !a.num), 'L5 panneau : « B7 » et « b007 » = un même N° ⇒ aucun des deux', P5 && JSON.stringify(P5.articles.map((a) => a.num)));
    const P6 = articlesLotCarte(items, { '10775911758': { numero: '237', accountId: '2' } }, '1', 62);
    dit(!!P6 && P6.articles.every((a) => !a.num), 'L5 panneau : la fiche d’un AUTRE compte ne relie rien');
    dit(articlesLotCarte([items[0]], fiches, '1', 62) === null, 'L5 panneau : un seul article n’est pas un lot');
  }

  // L7 branché (code sans commentaires)
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
  const compta = sans(fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  dit(/<ArticlesLotLigne lot=\{lot\}[^>]*onRelier=\{relierArticleLot\}/.test(compta), 'L7 app : la ligne de Ventes déplie le lot (ArticlesLotLigne, Relier = SON clic)');
  dit(/lot && lot\.lu && lot\.articles\.length > 1 \? <PileLot lot=\{lot\}/.test(compta), 'L7 app : la vignette du lot est la pile de photos');
  const badge = sans(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/vrm-badge.js'), 'utf8'));
  dit(/\$\{x\.lot \? pileLot9\(x\.lot\) : vignette\(x\.photo\)\}/.test(badge) && /\$\{x\.lot \? lotSous9\(x\) : ''\}/.test(badge), 'L7 panneau : pile + sous-lignes dans Ventes');
  dit(/articlesLotCarte\(parL\.get\(x\.tx\), fiches, u, x\.prix\)/.test(bg), 'L7 panneau : le fond lit les articles de SA transaction');

  console.log(`\n${rouges ? '❌' : '✅'} audit-vente-lot : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
