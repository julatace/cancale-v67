#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE N° D'UNE VENTE D'UN SEUL ARTICLE, DANS LES VENTES DU PANNEAU (30 déc.)
//  Julien : « il n'y a pas dans Ventes les numéros des articles quand ils sont individuels. Ils le sont quand ils sont en lot. »
//  Cause mesurée (lecture seule, 30 déc.) : la liste des ventes de Vinted (`my_orders`) ne porte AUCUN identifiant d'annonce
//  (0 sur 5 533 commandes) ; le panneau lisait `x.item_id` sur elle ⇒ jamais de N°. Les lots, eux, lisaient SA transaction.
//  Cet audit EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs, projections `select=` et `meta->>` appliquées) sur la VRAIE
//  forme (commandes sans `item_id`, transactions `harvest_{uid}_txn_{n°}` qui le portent) et la règle pure `<num-vente-carte-regle>` :
//   N1 une vente d'un article : le N° de la fiche de L'annonce de SA transaction ;
//   N2 le N° posé par lui sur CETTE transaction (`vinted_sale_overrides`) gagne ;
//   N3 50 ventes au MÊME titre : chacune son N° (identité), jamais celui d'une autre ;
//   N4 fiche d'un autre compte, annonce encore en ligne, transaction pas lue ⇒ aucun N° (« — »), jamais deviné ;
//   N5 la vente en lot garde les N° de ses articles.
//  Rouge sur le code d'avant : `node scripts/audit-num-vente-panneau.cjs --src <ancien background.js>`. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
const { faireFond, cheminSource } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SRC = cheminSource();
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const H = 3600000, T0 = Date.now(), iso = (ms) => new Date(ms).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const TITRE = 'Nike Air Max 90 blanc 42';

function monde() {
  const N = 50, fiches = {}, ventes = [], lignes = {};
  for (let i = 0; i < N; i++) {
    const tx = 11100000 + i, item = 111000 + i;
    if (i !== 47) fiches[item] = { numero: String(300 + i), accountId: i === 48 ? '999' : '111' };
    // La VRAIE forme de `my_orders` : aucun identifiant d'annonce.
    ventes.push({ transaction_id: tx, conversation_id: 5000000000 + tx, title: TITRE, price: { amount: '60.0' }, date: iso(T0 - (i + 1) * H), status: 'Colis en route', transaction_user_status: 'waiting' });
    if (i !== 46) lignes[`harvest_111_txn_${tx}`] = { capturedAt: iso(T0 - 60000), payload: { transaction: { id: tx, item_id: item, status: 300, status_title: 'Colis en route', status_updated_at: iso(T0 - H), user_side: 'seller' } } };
  }
  // Un lot : deux articles, chacun sa fiche.
  ventes.push({ transaction_id: 11199999, conversation_id: 5011199999, title: 'Lot 2 articles', price: { amount: '90.0' }, date: iso(T0 - 70 * H), status: 'Colis en route', transaction_user_status: 'waiting' });
  lignes['harvest_111_txn_11199999'] = { capturedAt: iso(T0 - 60000), payload: { transaction: { id: 11199999, item_id: 222001, items_count: 2, status: 300, status_title: 'Colis en route', user_side: 'seller', order: { items: [{ id: 222001, title: 'A', price: { amount: '40.0' } }, { id: 222002, title: 'B', price: { amount: '50.0' } }] } } } };
  fiches[222001] = { numero: '701', accountId: '111' }; fiches[222002] = { numero: '702', accountId: '111' };
  // L'annonce 111045 est ENCORE en ligne (relue) : sa fiche n'est pas celle de la vente 45.
  const enLigne = [{ id: 111045, title: TITRE, price: { amount: '60.0' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor((T0 - 86400000) / 1000), photo: { url: 'https://images1.vinted.net/t/x.webp' } }];
  Object.assign(lignes, {
    main: { vinted_annonce_numeros: fiches, vinted_sale_overrides: { 11100003: { numero: '888' } } },
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 5 * 60000), nItems: 1, payload: { items: enLigne } },
    harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 600000), nItems: ventes.length, payload: { my_orders: ventes } },
  });
  const f = faireFond({ src: SRC, connecte: '111', lignes, comptes: [{ vinted_user_id: '111', login: 'shop_sophie', domain: 'www.vinted.fr' }] });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.relireDepuisPanneau = async () => false;
  return f;
}

(async () => {
  console.log('Règle pure <num-vente-carte-regle>');
  const bg = fs.readFileSync(SRC, 'utf8');
  const m = /\/\/ <num-vente-carte-regle>[\s\S]*?\n(function numVenteCarte[\s\S]*?\n})\n\/\/ <\/num-vente-carte-regle>/.exec(bg);
  let R = null; if (m) { try { R = new Function(m[1] + '\nreturn numVenteCarte;')(); } catch (_) { R = null; } }
  dit(!!R, 'N0 le panneau porte la règle <num-vente-carte-regle> (numVenteCarte)');
  if (R) {
    const F = { 1: { numero: '12', accountId: 'u' }, 2: { numero: '13', accountId: 'autre' }, 3: { numero: '14' } };
    dit(R({ tx: 't', item: '1', fiches: F, u: 'u' }) === '12', 'N1 la fiche de SON annonce');
    dit(R({ tx: 't', item: '1', fiches: F, ov: { t: { numero: '99' } }, u: 'u' }) === '99', 'N2 le N° posé sur CETTE transaction gagne');
    dit(R({ tx: 't', item: '2', fiches: F, u: 'u' }) === '' && R({ tx: 't', item: '', fiches: F, u: 'u' }) === '' && R({ tx: 't', item: '1', fiches: F, u: 'u', enLigne: new Set(['1']) }) === '', 'N4 autre compte / sans identité / encore en ligne ⇒ rien');
    dit(R({ tx: 't', item: '3', fiches: F, u: 'u' }) === '14', 'N1 une fiche sans compte noté reste lue (comme les lots)');
  }
  console.log('Le vrai panneau (carteListes), forme réelle');
  try {
    const f = monde();
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
    const v = (r && r.ventes && r.ventes.liste) || [];
    const parTx = Object.fromEntries(v.map((x) => [x.tx, x]));
    const justes = []; for (let i = 0; i < 50; i++) { if ([3, 45, 46, 47, 48].includes(i)) continue; const x = parTx[String(11100000 + i)]; justes.push(!!x && x.num === String(300 + i)); }
    dit(v.length === 51, 'les 51 ventes du compte sont là', String(v.length));
    dit(justes.length === 45 && justes.every(Boolean), 'N1/N3 50 ventes au même titre : chacune le N° de SA transaction', JSON.stringify(v.slice(0, 8).map((x) => [x.tx, x.num])));
    dit(parTx['11100003'] && parTx['11100003'].num === '888', 'N2 le N° posé par lui sur la transaction gagne', JSON.stringify(parTx['11100003']));
    dit(['11100045', '11100046', '11100047', '11100048'].every((t) => parTx[t] && !parTx[t].num), 'N4 encore en ligne · transaction pas lue · pas de fiche · autre compte ⇒ aucun N°', JSON.stringify(['11100045', '11100046', '11100047', '11100048'].map((t) => parTx[t] && parTx[t].num)));
    const nums = v.filter((x) => x.num && !x.lot).map((x) => x.num); dit(new Set(nums).size === nums.length, 'N3 aucun N° donné à deux ventes');
    const lot = parTx['11199999'];
    dit(lot && lot.lot && lot.lot.articles.map((a) => a.num).join(',') === '701,702', 'N5 le lot garde les N° de ses articles', JSON.stringify(lot && lot.lot));
  } catch (e) { dit(false, 'carteListes a levé', e && (e.stack || e.message)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-num-vente-panneau : ${ok} ✓, ${ko} ✗`);
  process.exit(ko ? 1 : 0);
})();
