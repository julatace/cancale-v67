#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN N° ROUGE DANS STOCK = DEUX PAIRES PRÉSENTES, RIEN D'AUTRE (5 déc.)
//  Question posée à Julien : « vois-tu encore des N° en rouge dans Stock ? » —
//  « en théorie c'est impossible, vérifie ». §5 : deux paires PRÉSENTES sous un
//  même numéro est le seul rouge ; les doublons se règlent seuls
//  (`doublonsAReattribuer`, 20 oct.).
//
//  La chaîne ENTIÈRE est exécutée, telle qu'elle est écrite (vm, aucune copie) :
//    1. `porteursNum` (Comptabilite.jsx, le corps du useMemo + `venteExpediee`)
//    2. `conflitsDeNumeros` (App.jsx) ⇒ `conflitsNum`
//    3. la liste publiée `vrm_num_doublons` (l'effet de Comptabilite.jsx)
//    4. la lecture du Stock (`doublonsStock`, Stock.jsx) : une case est rouge
//       quand `doublonsStock.has(cleDeFiche(occ))`
//    5. `doublonsAReattribuer` + un second tour : un vrai doublon s'éteint seul.
//  Fixtures INVENTÉES (dépôt public) : ids, titres, numéros sans rapport avec la base.
//
//  Cas qui ne doivent JAMAIS être rouges : paire vendue et partie (annonce encore
//  dans une lecture d'avant la vente), vente à poster + SA propre annonce (identité
//  par la transaction, par la photo, ou — 5 déc. — par le BORDEREAU capté, qui porte
//  l'annonce lue dans la transaction et donne déjà son N° à la vente), annonce en
//  pause / masquée, paire republiée (ancienne supprimée ; ou les deux en ligne,
//  réunies par la carte ambre), la même paire sur Vinted + eBay (SKU) + Leboncoin
//  (référence) — `porteursNum` ne lit que Vinted et le garage —, « B124 » ≠ « 124 »,
//  « 007 » = « 7 » sur la même paire, une annonce « à confirmer », une vente annulée.
//  Cas qui DOIVENT être rouges : deux annonces différentes sous un N°, une vente à
//  poster + une AUTRE annonce, « 007 » et « 7 » sur deux paires, deux cartons.
//
//  `--prouve` : chaque réaffaiblissement doit rendre l'audit ROUGE.
//    node scripts/audit-rouge-stock-vrai.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const vm = require('vm');
const { sourceApp } = require('./_source-app.cjs');
const fs = require('fs'), path = require('path');

const MUTATIONS = {
  // Le bordereau ne prouve plus l'annonce de la vente (le code d'avant le 5 déc.).
  bordereau_ignore: (s) => s.replace(/item: identiteAnnonce\(o\) \|\| itemDuBordereau\(o\) \|\| null/, 'item: identiteAnnonce(o) || null'),
  // Une vente partie compte encore comme présente.
  partie_presente: (s) => s.replace('if (!revenue && !needsBordereau(o.status)) continue;', ''),
  // Les numéros ne sont plus rangés par clé (« 007 » ≠ « 7 », « b12 » ≠ « B12 »).
  sans_cle: (s) => s.replace('const add = (num, quoi) => { const n = cleNum(num);', 'const add = (num, quoi) => { const n = String(num);'),
  // Une vente annulée redevient un porteur en conflit (avant le 25 oct.).
  annulee_porteur: (s) => s.replace("const paires = p.filter(x => x.type !== 'garage' && x.type !== 'annulee');", "const paires = p.filter(x => x.type !== 'garage');"),
  // Le règlement automatique ne bouge plus rien.
  reglement_muet: (s) => s.replace('for (const x of bouger) out.push(', 'for (const x of []) out.push('),
};

function bloc(src, debut, fin) {
  const a = src.indexOf(debut); if (a < 0) return null;
  const b = src.indexOf(fin, a + debut.length); if (b < 0) return null;
  return src.slice(a, b + fin.length);
}
// Une fonction `const nom = (…) => {` jusqu'à sa ligne `};` de fin (colonne 0 ou indentée).
function fonction(src, tete, indent) {
  const a = src.indexOf(tete); if (a < 0) return null;
  const b = src.indexOf('\n' + indent + '};', a); if (b < 0) return null;
  return src.slice(a, b + indent.length + 3);
}

function charger(src, stock) {
  const morceaux = [];
  morceaux.push(fonction(src, 'const cleNum = (v) => {', ''));
  morceaux.push(fonction(src, 'const classifyOrderStatus = (status) => {', ''));
  morceaux.push((src.match(/^const isAwaitingShipStatus = [^\n]+/m) || [null])[0]);
  morceaux.push(fonction(src, 'const needsBordereau = (status) => {', ''));
  morceaux.push('const triNum = (a, b) => String(a).localeCompare(String(b), "fr", { numeric: true });');
  morceaux.push(bloc(src, '// <conflits-numeros-regle>', '// </conflits-numeros-regle>'));
  morceaux.push(bloc(src, '// <doublons-reattribuer-regle>', '// </doublons-reattribuer-regle>'));
  if (morceaux.some((m) => !m)) throw new Error('règle introuvable (cleNum / classifyOrderStatus / isAwaitingShipStatus / needsBordereau / conflits / doublons)');
  // `porteursNum` : le corps du useMemo, avec `venteExpediee` et l'aide du bordereau qui le précèdent.
  const ip = src.indexOf('  const porteursNum = useMemo(() => {');
  const fp = src.indexOf('\n  }, [listings.items, listings.aConfirmer', ip);
  const iv = src.indexOf('  const venteExpediee = (o) => {');
  if (ip < 0 || fp < 0 || iv < 0 || iv > ip) throw new Error('porteursNum / venteExpediee introuvable');
  const avant = src.slice(iv, ip);                       // venteExpediee (+ ce qui est posé juste avant porteursNum)
  const corps = src.slice(ip + '  const porteursNum = useMemo(() => {'.length, fp);
  // Stock : la lecture de la liste publiée, telle qu'écrite.
  const ls = stock.match(/const dblSigStock = load\('vrm_num_doublons', null\);\n\s*const doublonsStock = [^\n]+/);
  if (!ls) throw new Error('lecture du Stock (doublonsStock) introuvable');
  // Comptabilite : la liste publiée, telle qu'écrite.
  const lp = src.match(/const liste = \[\.\.\.new Set\(conflitsNum\.map\(\(c\) => cleNum\(c\.numero\)\)\.filter\(Boolean\)\)\]\.sort\(\);/);
  if (!lp) throw new Error('publication de vrm_num_doublons introuvable');
  const code = morceaux.join('\n') + `
this.cleNum = cleNum; this.conflits = conflitsDeNumeros; this.reattribuer = doublonsAReattribuer;
this.porteurs = function (E) {
  var listings = E.listings, numeros = E.numeros, masqueesSurEtagere = E.masqueesSurEtagere, sales = E.sales,
      garageGrid = E.garageGrid, labelsCaptes = E.labelsCaptes, emailBords = [], txnItem = E.txnItem;
  var isHidden = function () { return false; };
  var txnAnnuleeAvantEnvoi = function () { return false; };
  var identiteAnnonce = function (o) { var t = txnItem[String(o.transaction_id)]; return t ? String(t) : (o._photoDe || null); };
  var effEntry = function (o) { return o._num == null ? null : { numero: o._num }; };
  ${avant}
  return (function () {${corps}
  })();
};
this.publier = function (conflitsNum) { ${lp[0]} return liste; };
this.rougeStock = function (publie, numero) {
  var load = function () { return { nums: publie }; };
  ${ls[0]}
  return doublonsStock.has(cleNum(numero));
};`;
  const ctx = {}; vm.createContext(ctx); vm.runInContext(code, ctx);
  return ctx;
}

let ko = 0;
function controles(src, stock, bavard) {
  let k0 = ko;
  const dit = (c, m, d) => { if (c) { if (bavard) console.log('  ✅ ' + m); } else { ko++; if (bavard) console.log('  ❌ ' + m + (d ? ' — ' + d : '')); } };
  let R;
  try { R = charger(src, stock); } catch (e) { ko++; if (bavard) console.log('  ❌ chargement : ' + e.message); return; }
  const base = () => ({ listings: { items: [], aConfirmer: [], lues: {} }, numeros: {}, masqueesSurEtagere: [], sales: { items: [] }, garageGrid: {}, labelsCaptes: {}, txnItem: {}, groupes: [] });
  const ann = (id, titre) => ({ id, title: titre });
  // Toute la chaîne : porteurs → conflits → publié → rouge dans le Stock.
  const tourner = (E) => {
    const p = R.porteurs(E);
    const c = R.conflits(p, E.groupes);
    const pub = R.publier(c);
    return { p, c, pub, rouge: (n) => R.rougeStock(pub, n) };
  };
  const jamais = (nom, E, nums) => {
    let t; try { t = tourner(E); } catch (e) { dit(false, nom, 'erreur ' + e.message); return; }
    dit(t.pub.length === 0 && nums.every((n) => !t.rouge(n)), nom + ' : aucun rouge', 'publié ' + JSON.stringify(t.pub));
  };
  const rouge = (nom, E, n) => {
    let t; try { t = tourner(E); } catch (e) { dit(false, nom, 'erreur ' + e.message); return null; }
    dit(t.rouge(n), nom + ' : ROUGE', 'publié ' + JSON.stringify(t.pub));
    return t;
  };

  if (bavard) console.log('Jamais rouge (une seule paire)');
  { // F1 vendue et PARTIE : l'annonce est encore dans une lecture d'avant la vente.
    const E = base(); E.listings.items = [ann('5001', 'Runner gris 42')]; E.numeros['5001'] = { numero: '10' };
    E.sales.items = [{ transaction_id: '9001', status: 'Commande finalisée', title: 'Runner gris 42', _num: '10' }];   // identité pas captée : seule la sortie la dispense
    jamais('F1 paire vendue et partie, annonce encore lue en ligne', E, ['10']);
  }
  { // F2 vente à poster + SA propre annonce, identité par la transaction.
    const E = base(); E.listings.items = [ann('5002', 'Runner gris 42')]; E.numeros['5002'] = { numero: '11' };
    E.sales.items = [{ transaction_id: '9002', status: 'Bordereau envoyé au vendeur', title: 'Runner gris 42', _num: '11' }]; E.txnItem['9002'] = '5002';
    jamais('F2 vente à poster + son annonce (identité par la transaction)', E, ['11']);
  }
  { // F2b la même, identité par la photo exacte.
    const E = base(); E.listings.items = [ann('5012', 'Runner gris 42')]; E.numeros['5012'] = { numero: '12' };
    E.sales.items = [{ transaction_id: '9012', status: '', title: 'Runner gris 42', _num: '12', _photoDe: '5012' }];
    jamais('F2b vente à poster + son annonce (identité par la photo)', E, ['12']);
  }
  { // F3 la même, identité par le BORDEREAU capté seulement (transaction pas captée, photo absente) :
    // c'est ce bordereau qui donne à la vente vue par e-mail le N° de l'annonce (`numeroVenteEmail`, source « annonce »).
    const E = base(); E.listings.items = [ann('5003', 'Runner gris 42')]; E.numeros['5003'] = { numero: '13' };
    E.labelsCaptes['9003'] = { item: '5003' };
    E.sales.items = [{ transaction_id: '9003', status: 'Bordereau envoyé au vendeur', title: 'Runner gris 42', _num: '13', _venteEmail: true }];
    jamais('F3 vente à poster + son annonce (identité par le bordereau capté)', E, ['13']);
  }
  { // F4 en pause / masquée, et la même lue aussi en ligne (une fois).
    const E = base(); E.masqueesSurEtagere = [ann('5004', 'Court blanc 40')]; E.numeros['5004'] = { numero: '14' };
    jamais('F4 annonce masquée seule', E, ['14']);
    const E2 = base(); E2.listings.items = [ann('5014', 'Court blanc 40')]; E2.masqueesSurEtagere = [ann('5014', 'Court blanc 40')]; E2.numeros['5014'] = { numero: '15' };
    jamais('F4b la même annonce lue en ligne ET masquée', E2, ['15']);
  }
  { // F5 republiée : l'ancienne supprimée (absente), la nouvelle reprend le N°.
    const E = base(); E.listings.items = [ann('5105', 'Trail noir 43')]; E.numeros['5005'] = { numero: '16' }; E.numeros['5105'] = { numero: '16', recreeDe: '5005' };
    jamais('F5 paire republiée (ancienne annonce supprimée)', E, ['16']);
    const E2 = base(); E2.listings.items = [ann('5006', 'Trail noir 43'), ann('5106', 'Trail noir 43')];
    E2.numeros['5006'] = { numero: '17' }; E2.numeros['5106'] = { numero: '17', recreeDe: '5006' }; E2.groupes = [['5006', '5106']];
    jamais('F5b republiée, les deux encore en ligne (carte ambre « en ligne deux fois »)', E2, ['17']);
  }
  { // F6 la même paire sur Vinted + eBay (SKU VRM-18) + Leboncoin (référence) : seul Vinted porte.
    const E = base(); E.listings.items = [ann('5007', 'Basket rouge 41')]; E.numeros['5007'] = { numero: '18' };
    E.ebayAnnonces = [{ sku: 'VRM-18' }]; E.lbcAnnonces = [{ ref: 'VRM-18' }];
    jamais('F6 même paire sur Vinted + eBay + Leboncoin', E, ['18']);
  }
  { // F7 « B124 » (archive) et « 124 » (nouvelle série) : deux numéros différents.
    const E = base(); E.listings.items = [ann('5008', 'Mocassin 39'), ann('5108', 'Sabot 38')];
    E.numeros['5008'] = { numero: 'B124' }; E.numeros['5108'] = { numero: '124' };
    jamais('F7 « B124 » et « 124 »', E, ['B124', '124', 'b124']);
    // « 007 » sur l'annonce, « 7 » sur SA vente à poster : la même paire, le même N°.
    const E2 = base(); E2.listings.items = [ann('5009', 'Derby 44')]; E2.numeros['5009'] = { numero: '007' };
    E2.sales.items = [{ transaction_id: '9009', status: '', title: 'Derby 44', _num: '7' }]; E2.txnItem['9009'] = '5009';
    jamais('F7b « 007 » (annonce) et « 7 » (sa vente)', E2, ['7', '007']);
  }
  { // F8 « à confirmer » seule, et la même lue en ligne + à confirmer.
    const E = base(); E.listings.aConfirmer = [{ id: '5010', title: 'Slip-on 37', _acc: { vinted_user_id: '1' } }]; E.numeros['5010'] = { numero: '20' };
    jamais('F8 annonce « à confirmer » seule', E, ['20']);
    const E2 = base(); E2.listings.items = [ann('5011', 'Slip-on 37')]; E2.listings.aConfirmer = [{ id: '5011', title: 'Slip-on 37', _acc: { vinted_user_id: '1' } }]; E2.numeros['5011'] = { numero: '21' };
    jamais('F8b la même annonce en ligne + à confirmer', E2, ['21']);
  }
  { // F9 vente ANNULÉE + une annonce (25 oct.).
    const E = base(); E.listings.items = [ann('5013', 'Montante 45')]; E.numeros['5013'] = { numero: '22' };
    E.sales.items = [{ transaction_id: '9013', status: 'Commande annulée', title: 'Lot', _num: '22' }];
    jamais('F9 annonce + vente annulée', E, ['22']);
  }
  { // F10 rangée dans sa case du garage.
    const E = base(); E.listings.items = [ann('5015', 'Mule 36')]; E.numeros['5015'] = { numero: '23' }; E.garageGrid = { 'A-1': ['23'] };
    jamais('F10 annonce + sa case du garage', E, ['23']);
  }

  if (bavard) console.log('Toujours rouge (deux paires), puis réglé seul');
  const regle = (nom, E, n) => {
    const t = rouge(nom, E, n); if (!t) return;
    const bouge = R.reattribuer(t.c, E.numeros, null);
    dit(bouge.length >= 1, nom + ' : le règlement automatique donne un N° neuf', JSON.stringify(bouge));
    let libre = 900; for (const b of bouge) E.numeros[b.id] = { ...E.numeros[b.id], numero: String(libre++) };
    const t2 = tourner(E);
    dit(!t2.rouge(n) && t2.pub.length === 0, nom + ' : après le règlement, plus de rouge', 'publié ' + JSON.stringify(t2.pub));
  };
  { const E = base(); E.listings.items = [ann('6001', 'Runner gris 42'), ann('6002', 'Runner gris 42')];
    E.numeros['6001'] = { numero: '30', numberedAt: '2026-10-01' }; E.numeros['6002'] = { numero: '30', numberedAt: '2026-10-05' };
    regle('T1 deux annonces différentes (même titre) sous le N°30', E, '30'); }
  { const E = base(); E.listings.items = [ann('6004', 'Court blanc 40')]; E.numeros['6003'] = { numero: '31' }; E.numeros['6004'] = { numero: '31' };
    E.sales.items = [{ transaction_id: '9101', status: '', title: 'Court blanc 40', _num: '31' }]; E.txnItem['9101'] = '6003';
    regle('T2 vente à poster + une AUTRE annonce sous le N°31', E, '31'); }
  { const E = base(); E.listings.items = [ann('6005', 'Derby 44'), ann('6006', 'Sabot 38')];
    E.numeros['6005'] = { numero: '007', numberedAt: '2026-10-01' }; E.numeros['6006'] = { numero: '7', numberedAt: '2026-10-02' };
    regle('T3 « 007 » et « 7 » sur deux paires', E, '7'); }
  { const E = base(); E.listings.items = [ann('6007', 'Mule 36')]; E.numeros['6007'] = { numero: '32' };
    E.masqueesSurEtagere = [ann('6008', 'Trail noir 43')]; E.numeros['6008'] = { numero: '32', numberedAt: '2026-10-09' }; E.numeros['6007'].numberedAt = '2026-10-01';
    regle('T4 une annonce en ligne + une AUTRE masquée sous le N°32', E, '32'); }
  { const E = base(); E.garageGrid = { 'A-1': ['33'], 'B-2': ['33'] };
    rouge('T5 le même N° dans deux cases (deux cartons)', E, '33'); }
  // Le texte : `porteursNum` ne lit ni eBay, ni Leboncoin, ni Vestiaire (une paire sur deux sites = un porteur).
  const ip = src.indexOf('  const porteursNum = useMemo(() => {'); const fp = src.indexOf('\n  }, [listings.items, listings.aConfirmer', ip);
  const corps = src.slice(ip, fp).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  dit(!/ebay|lbc|leboncoin|vestiaire|\bvc[A-Z_]/i.test(corps), 'porteursNum ne lit que Vinted et le garage (eBay, Leboncoin, Vestiaire n\'ajoutent aucun porteur)');
  return ko - k0;
}

const racine = path.join(__dirname, '..');
const lire = () => [sourceApp(racine), fs.readFileSync(path.join(racine, 'src', 'ecrans', 'Stock.jsx'), 'utf8')];
if (process.argv.includes('--prouve')) {
  const [src, stock] = lire();
  controles(src, stock, false);
  if (ko) { console.log('❌ le code tel quel est rouge — lancer sans --prouve'); process.exit(1); }
  let rate = 0;
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const m = f(src);
    if (m === src) { console.log('  ❌ mutation « ' + nom + ' » : ancre introuvable'); rate++; continue; }
    ko = 0; controles(m, stock, false);
    console.log((ko ? '  ✅' : '  ❌') + ' mutation « ' + nom + ' » : ' + (ko ? ko + ' rouge(s)' : 'AUCUN rouge'));
    if (!ko) rate++;
  }
  console.log(rate ? `\n${rate} mutation(s) non attrapée(s)` : '\n✅ toutes les mutations rougissent l\'audit');
  process.exit(rate ? 1 : 0);
} else {
  const [src, stock] = lire();
  controles(src, stock, true);
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ audit-rouge-stock-vrai : un N° rouge dans le Stock = deux paires présentes, et il se règle seul');
  process.exit(ko ? 1 : 0);
}
