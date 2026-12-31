#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  ANNONCES → STATUT « EN RETOUR » ET « VENTE ANNULÉE » (<revenues-annonces-regle>, 31 déc.) — sur le VRAI background.js
//
//  Julien, 31 déc. : « sur les retours, je vais pouvoir republier les articles : dans les annonces, dans les statuts, mettre
//  aussi les en retour et les ventes annulées ; comme ça je peux moi-même les publier ».
//   R1  la MÊME règle que les onglets Retours / Annulées des Ventes : chaque vente au filtre `retours` donne SON article
//       « En retour », chaque vente `annulees` le sien « Vente annulée » ; une vente ordinaire ne donne rien
//   R2  par IDENTITÉ : l'identifiant d'annonce de SA transaction — deux ventes au même titre, une seule revenue ⇒ un seul article
//   R3  une annonce vendue à nouveau APRÈS son annulation n'est plus « revenue » (la vente la plus récente décide)
//   R4  au dressing, l'article garde SON statut (vendu) et porte `revenue` ; absent du dressing, il est ajouté (titre, photo, N°)
//   R5  les compteurs du filtre sont ceux des onglets Retours / Annulées (rien compté deux fois)
//   R6  les articles d'un AUTRE compte n'apparaissent jamais
//   R7  une vente « Commande livrée ! » dans la liste mais 440 relu dans SA transaction est un retour (le cas des « Retours 3 »)
//  `--prouve` : chaque mutation rend l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || cheminSource();
const MUTATIONS = {
  'pas-de-revenues': ["    if (annonces) { try { annoncesRevenues(annonces, ventes.liste); } catch (_) {} }", ''],
  'titre-au-lieu-id': ["      const d = Number(x.date) || 0, p = der.get(a.item);", "      a.item = (liste.find((y) => y && y.titre === x.titre && y.item) || {}).item || a.item; const d = Number(x.date) || 0, p = der.get(a.item);"],
  'plus-ancienne-gagne': ["if (!p || d > p.date) der.set(", "if (!p || d < p.date) der.set("],
  'litiges-aussi': ["const REVENUE_DE_FILTRE = { retours: 'en_retour', annulees: 'vente_annulee' };", "const REVENUE_DE_FILTRE = { retours: 'en_retour', annulees: 'vente_annulee', litiges: 'en_retour', terminees: 'vente_annulee' };"],
  'sans-item-liste': ["...(/^\\d{4,15}$/.test(it) ? { item: it } : {}) };", '};'],
  'sans-item-transaction': ["/^\\d{1,20}$/.test(String(t0.item || ''))) x.item = String(t0.item); }", "false) x.item = String(t0.item); }"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ R\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-revenues-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const H = 3600000, J = 864e5, T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const PH = (n) => `https://images1.vinted.net/t/0${n}_banc/f800/${n}.jpeg`;
function monde() {
  const it = (id, x) => Object.assign({ id, title: 'Article ' + id, price: { amount: '50.0' }, created_at_ts: Math.floor((T0 - 9 * J) / 1000), is_closed: false, is_hidden: false, is_draft: false, is_reserved: false, photos: [{ url: PH(1) }] }, x || {});
  // La liste « Mes commandes » réelle ne porte souvent PAS `item_id` (mesuré, 30 déc.) : `item` null ⇒ seule SA transaction le donne.
  const vend = (tx, item, titre, status, tus, age) => ({ transaction_id: tx, conversation_id: 90000 + tx, title: titre, price: { amount: '60.0' }, ...(item ? { item_id: item } : {}), date: iso(T0 - age), status, transaction_user_status: tus, photo: { url: PH(2) } });
  const txn = (tx, item, s, ti, age) => ({ capturedAt: iso(T0 - age), payload: { transaction: { id: tx, item_id: item, status: s, status_title: ti, status_updated_at: iso(T0 - age) } } });
  const lignes = {
    main: { vinted_annonce_numeros: { 111005: { numero: '205', accountId: '111' }, 111006: { numero: '206', accountId: '111' }, 222001: { numero: '901', accountId: '222' } } },
    vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 3, payload: { items: [it(111000), it(111005, { title: 'Manteau inventé', is_closed: true, item_closing_action: 'sold' }), it(111009, { title: 'Manteau inventé', is_closed: true, item_closing_action: 'sold' })] } },
    harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 2 * H), nItems: 6, payload: { my_orders: [
      vend(7100, null, 'Manteau inventé', 'Commande livrée !', 'waiting', 3 * J),           // retour : 440 relu dans SA transaction
      vend(7101, 111006, 'Basket inventée', 'Commande annulée', 'failed', 4 * J),              // annulée, plus au dressing
      vend(7102, null, 'Manteau inventé', 'Commande finalisée', 'completed', J),             // même titre, vente ordinaire PLUS RÉCENTE
      vend(7103, 111008, 'Sac inventé', 'Commande annulée', 'failed', 8 * J),                  // annulée…
      vend(7104, 111008, 'Sac inventé', 'Commande finalisée', 'completed', 2 * J),             // … puis revendue
      vend(7105, 111010, 'Pull inventé', 'Commande non réclamée - Retournée à l’expéditeur.rice', 'waiting', 6 * J) ] } },
    harvest_111_txn_7100: txn(7100, 111005, 440, 'Retour initié', H),
    harvest_111_txn_7102: txn(7102, 111009, 450, 'Commande finalisée', H),
    harvest_222_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 1, payload: { items: [it(222001, { is_closed: true, item_closing_action: 'sold' })] } },
    harvest_222_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - H), nItems: 1, payload: { my_orders: [vend(8100, 222001, 'Autre compte', 'Commande annulée', 'failed', J)] } },
  };
  const f = faireFond({ src: BG, connecte: '111', lignes, comptes: [{ vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr' }], vinted: () => ({ status: 200, body: {} }) });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.relireDepuisPanneau = async () => false;
  return f;
}
(async () => {
  let r = null;
  try { const f = monde(); r = await f.ctx.carteListes({ action: 'carteListes' }, ONGLET); } catch (e) { r = { erreur: String(e && e.stack || e) }; }
  const a = (r && r.annonces) || {}, toutes = a.toutes || [], ventes = (r && r.ventes && r.ventes.liste) || [];
  const art = (id) => toutes.find((x) => String(x.id) === String(id)) || null;
  const filtreDe = (tx) => (ventes.find((x) => x.tx === String(tx)) || {}).filtre;
  console.log('R1 · la règle des onglets Retours / Annulées');
  dit(filtreDe(7100) === 'retours' && filtreDe(7105) === 'retours' && filtreDe(7101) === 'annulees', 'R1 (contexte) Ventes : 7100 et 7105 dans Retours, 7101 dans Annulées', JSON.stringify(ventes.map((x) => x.tx + ':' + x.filtre)));
  dit(art(111005) && art(111005).revenue === 'en_retour' && art(111010) && art(111010).revenue === 'en_retour', 'R1 les articles des ventes en Retours sont « En retour »', JSON.stringify([art(111005), art(111010)]));
  dit(art(111006) && art(111006).revenue === 'vente_annulee', 'R1 l’article de la vente annulée est « Vente annulée »', JSON.stringify(art(111006)));
  dit(art(111000) && !art(111000).revenue, 'R1 une annonce en vente sans vente revenue : rien', JSON.stringify(art(111000)));
  console.log('R2 · par identité, jamais par titre');
  dit(art(111009) && !art(111009).revenue, 'R2 « Manteau inventé » vendu normalement (même titre que le retour) n’est pas « En retour »', JSON.stringify(art(111009)));
  console.log('R3 · la vente la plus récente décide');
  dit(!(art(111008) && art(111008).revenue), 'R3 annulée puis revendue : plus « Vente annulée »', JSON.stringify(art(111008)));
  console.log('R4 · statut gardé, ajout hors dressing');
  dit(art(111005) && art(111005).statut === 'vendu' && art(111005).venteTx === '7100', 'R4 au dressing : son statut (vendu) reste, `revenue` en plus, la vente nommée', JSON.stringify(art(111005)));
  dit(art(111006) && art(111006).statut === 'vente_annulee' && art(111006).horsDressing === true && art(111006).titre === 'Basket inventée' && art(111006).num === '206', 'R4 hors dressing : ajouté avec le titre et le N° de SA vente (par identité)', JSON.stringify(art(111006)));
  console.log('R5 · les compteurs');
  const nR = ventes.filter((x) => x.filtre === 'retours').length, nA = ventes.filter((x) => x.filtre === 'annulees').length;
  dit(a.statuts && a.statuts.en_retour === 2 && a.statuts.vente_annulee === 1 && a.statuts.vendu === 2, 'R5 En retour 2 · Vente annulée 1 (vendu reste 2)', JSON.stringify(a.statuts));
  dit(nR === 2 && nA === 2 && a.statuts && a.statuts.vente_annulee === nA - 1, 'R5 Annulées compte 2 ventes, dont une revendue depuis ⇒ 1 article à republier', `${nR} ${nA} ${JSON.stringify(a.statuts)}`);
  console.log('R6 · un autre compte');
  dit(!art(222001) && !toutes.some((x) => /Autre compte/.test(String(x.titre))), 'R6 l’annonce annulée du compte 222 n’apparaît jamais', JSON.stringify(toutes.map((x) => x.id)));
  console.log('R7 · « Commande livrée ! » mais 440 relu');
  const v7100 = ventes.find((x) => x.tx === '7100') || {};
  dit(v7100.cmd === 'retour' && v7100.statutVinted === 'Commande livrée !', 'R7 la liste dit « Commande livrée ! », SA transaction 440 : c’est un retour (la carte doit dire « Retour demandé »)', JSON.stringify(v7100));
  if (r && r.erreur) console.log(r.erreur);
  console.log(ko ? `\n❌ annonces revenues : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ annonces revenues : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
