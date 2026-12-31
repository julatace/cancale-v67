#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « <TITRE> EST REVENU CHEZ TOI · REPUBLIER » (<revenu-chez-toi-regle>, 31 déc.) — sur le VRAI background.js
//
//  Julien, 31 déc. : « quand VRM voit que le colis retourné par l'acheteur a été retiré par le vendeur, que VRM propose au
//  vendeur de republier l'article ». La preuve : un RETOUR lu sur CETTE vente (transaction 440 / « retour » / « non réclamée »)
//  ET son REMBOURSEMENT lu (Vinted ne rembourse un retour qu'une fois le colis reçu par le vendeur — src/retoursStock.js).
//   P1  un retour PROUVÉ revenu ⇒ UNE proposition, l'article par identité (SA transaction), son N°
//   P2  un retour pas encore revenu (« Commande livrée ! » selon la liste, 440 relu, rien de remboursé) ⇒ aucune
//   P3  une vente ordinaire, une annulation SANS retour, le même titre sur un autre article ⇒ aucune
//   P4  l'article d'un AUTRE compte ⇒ aucune
//   P5  écartée (« Plus tard » ou « Republier » touché : `vrm_revenus_vus`) ⇒ plus jamais ; un autre compte écarté n'écarte rien ici
//  `--prouve` : chaque mutation rend l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || cheminSource();
const MUTATIONS = {
  'sans-remboursement': ['  return retour && rembourse;\n}', '  return retour;\n}'],
  'sans-retour': ['  return retour && rembourse;\n}', '  return rembourse;\n}'],
  'vus-ignores': ['    if (!v.revenu || V[`${uid}:${item}`]) continue;', '    if (!v.revenu) continue;'],
  'vus-sans-compte': ['    if (!v.revenu || V[`${uid}:${item}`]) continue;', '    if (!v.revenu || Object.keys(V).some((k) => k.endsWith(":" + item))) continue;'],
  'titre-au-lieu-id': ['    out.push({ item, tx: v.tx,', '    for (const y of liste) if (y && y.titre === v.a.titre && y.item && y.item !== item) out.push({ item: y.item, tx: y.tx, titre: y.titre, photo: "", num: "", date: 0 });\n    out.push({ item, tx: v.tx,'],
  'pas-de-proposition': ['ventes.revenus = revenusAProposer(ventes.liste, vus, u);', 'ventes.revenus = [];'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ P\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-revenu-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const H = 3600000, J = 864e5, T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const PH = (n) => `https://images1.vinted.net/t/0${n}_banc/f800/${n}.jpeg`;
function monde(store) {
  const it = (id, x) => Object.assign({ id, title: 'Article ' + id, price: { amount: '50.0' }, created_at_ts: Math.floor((T0 - 9 * J) / 1000), is_closed: false, is_hidden: false, is_draft: false, is_reserved: false, photos: [{ url: PH(1) }] }, x || {});
  const vend = (tx, item, titre, status, tus, age) => ({ transaction_id: tx, conversation_id: 90000 + tx, title: titre, price: { amount: '60.0' }, ...(item ? { item_id: item } : {}), date: iso(T0 - age), status, transaction_user_status: tus, photo: { url: PH(2) } });
  const txn = (tx, item, s, ti, age) => ({ capturedAt: iso(T0 - age), payload: { transaction: { id: tx, item_id: item, status: s, status_title: ti, status_updated_at: iso(T0 - age) } } });
  const vendu = { is_closed: true, item_closing_action: 'sold' };
  const lignes = {
    main: { vinted_annonce_numeros: { 111020: { numero: '320', accountId: '111' }, 222020: { numero: '920', accountId: '222' } } },
    vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 4, payload: { items: [it(111020, { title: 'Manteau inventé', ...vendu }), it(111021, { title: 'Pull inventé', ...vendu }), it(111022, { title: 'Jean inventé', ...vendu }), it(111024, { title: 'Manteau inventé', ...vendu })] } },
    harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 2 * H), nItems: 5, payload: { my_orders: [
      vend(7200, null, 'Manteau inventé', 'Remboursement effectué', 'failed', 9 * J),          // retour 440 + remboursé ⇒ REVENU
      vend(7201, null, 'Pull inventé', 'Commande livrée !', 'waiting', 5 * J),                // retour 440, pas remboursé ⇒ pas encore
      vend(7202, 111022, 'Jean inventé', 'Commande finalisée', 'completed', 4 * J),            // vente ordinaire
      vend(7203, 111023, 'Sac inventé', 'Commande annulée', 'failed', 3 * J),                  // annulée sans retour
      vend(7204, null, 'Manteau inventé', 'Commande finalisée', 'completed', 12 * J) ] } },   // même titre, autre article, plus ancienne
    harvest_111_txn_7200: txn(7200, 111020, 440, 'Retour initié', H),
    harvest_111_txn_7201: txn(7201, 111021, 440, 'Retour initié', H),
    harvest_111_txn_7204: txn(7204, 111024, 450, 'Commande finalisée', H),
    harvest_222_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 1, payload: { items: [it(222020, vendu)] } },
    harvest_222_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - H), nItems: 1, payload: { my_orders: [vend(8200, 222020, 'Autre compte', 'Remboursement effectué', 'failed', J)] } },
    harvest_222_txn_8200: txn(8200, 222020, 440, 'Retour initié', H),
  };
  const f = faireFond({ src: BG, connecte: '111', lignes, store: store || {}, comptes: [{ vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr' }], vinted: () => ({ status: 200, body: {} }) });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.relireDepuisPanneau = async () => false;
  return f;
}
const lancer = async (store) => { try { const f = monde(store); return await f.ctx.carteListes({ action: 'carteListes' }, ONGLET); } catch (e) { return { erreur: String(e && e.stack || e) }; } };
(async () => {
  const r = await lancer();
  const rev = (r && r.ventes && r.ventes.revenus) || null, ids = (rev || []).map((x) => x.item);
  const ventes = (r && r.ventes && r.ventes.liste) || [];
  console.log('P1 · un retour prouvé revenu');
  const p = (rev || []).find((x) => x.item === '111020');
  dit(Array.isArray(rev) && p && ids.filter((x) => x === '111020').length === 1, 'P1 « Manteau inventé » (440 + remboursé) : UNE proposition, par SA transaction', JSON.stringify(rev));
  dit(p && p.tx === '7200' && p.num === '320' && p.titre === 'Manteau inventé', 'P1 la proposition nomme SA vente et SON N°', JSON.stringify(p));
  console.log('P2 · pas encore revenu');
  dit(Array.isArray(rev) && !ids.includes('111021') && (ventes.find((x) => x.tx === '7201') || {}).cmd === 'retour', 'P2 « Commande livrée ! » selon la liste, 440 relu, rien de remboursé : retour en cours, aucune proposition', JSON.stringify({ ids, v: ventes.find((x) => x.tx === '7201') }));
  console.log('P3 · ventes ordinaires, annulation sans retour, même titre');
  dit(Array.isArray(rev) && !ids.includes('111022') && !ids.includes('111023') && !ids.includes('111024') && ids.length === 1, 'P3 rien d’autre : vente finalisée, annulée sans retour, le même titre sur un autre article', JSON.stringify(ids));
  console.log('P4 · un autre compte');
  dit(Array.isArray(rev) && !ids.includes('222020'), 'P4 le retour revenu du compte 222 n’apparaît jamais sur l’onglet du compte 111', JSON.stringify(ids));
  console.log('P5 · écartée ⇒ plus jamais');
  const r2 = await lancer({ vrm_revenus_vus: { '111:111020': T0 - J } });
  const rev2 = (r2 && r2.ventes && r2.ventes.revenus) || null;
  dit(Array.isArray(rev2) && rev2.length === 0, 'P5 « Plus tard » posé sur 111:111020 : plus de proposition', JSON.stringify(rev2));
  const r3 = await lancer({ vrm_revenus_vus: { '222:111020': T0 - J } });
  const rev3 = (r3 && r3.ventes && r3.ventes.revenus) || null;
  dit(Array.isArray(rev3) && rev3.length === 1 && rev3[0].item === '111020', 'P5 écartée sous un AUTRE compte : n’écarte rien ici', JSON.stringify(rev3));
  for (const x of [r, r2, r3]) if (x && x.erreur) console.log(x.erreur);
  console.log(ko ? `\n❌ revenu chez toi : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ revenu chez toi : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
