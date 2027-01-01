// Les mondes INVENTÉS de la vérification « argent » (1er janv. 2027) : vide, un article, la démo v4, 1 000 ventes, sans abonnement, panne.
'use strict';
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const UID = '3150000000', J = 86400000;
const iso = (t) => new Date(t).toISOString();
// `ventes` : [{ prix, vendu (ms), verse (ms|null), achat, frais, titre }] ⇒ la base, aux formes de la démo (transaction + liste des ventes).
function deVentes(ventes, { main = {} } = {}) {
  const b = fabriquerDemo(); const nums = {}, sold = [], rows = b.rows.filter((r) => !/_txn_|_orders_|email_|_suivi_/.test(r.id));
  ventes.forEach((v, i) => {
    const t = 24000000000 + i, it = 7300000000 + i, fini = v.verse != null, titre = v.titre || `Nike Dunk Low taille ${38 + i % 8}`;
    const st = v.annulee ? 'Commande annulée' : fini ? 'Commande finalisée' : "Colis en cours d'acheminement";
    sold.push({ transaction_id: t, item_id: it, title: titre, price: { amount: v.prix.toFixed(2), currency_code: 'EUR' }, status: st, date: iso(v.vendu), transaction_user_status: fini ? 'completed' : 'waiting', photo: { url: `https://images1.vinted.net/t/${it}/f800/v.jpeg?s=demo` } });
    rows.push({ id: `harvest_${UID}_txn_${t}`, data: { capturedAt: iso(v.verse || v.vendu), payload: { transaction: { id: t, item_id: it, status: fini ? 450 : 300, status_title: st, status_updated_at: iso(v.verse || v.vendu), shipment: { status_title: fini ? 'Livré' : "En cours d'acheminement" }, item: { id: it, title: titre } } } } });
    nums[it] = { numero: String(i + 1), num: String(i + 1), accountId: UID, numberedAt: iso(v.vendu - 20 * J), title: titre, ...(v.achat != null ? { buyPrice: String(v.achat) } : {}), ...(v.frais != null ? { frais: v.frais } : {}) };
  });
  const frais = iso(Date.now() - 120000);
  rows.push({ id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais, nItems: sold.length, payload: { my_orders: sold } } }, { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: frais, nItems: 0, payload: { my_orders: [] } } });
  b.rows = rows; Object.assign(b.main[0].data, { vinted_annonce_numeros: nums, vinted_used_numeros: Object.values(nums).map((x) => Number(x.numero)) }, main);
  b.ventes = ventes; return b;
}
const milleVentes = () => Array.from({ length: 1000 }, (_, i) => { const vendu = Date.now() - (3 + i * 0.55) * J; return { prix: 20 + (i * 7) % 90 + (i % 4) * 0.25, vendu, verse: i < 12 ? null : vendu + 6 * J, achat: i % 9 === 0 ? null : 10 + (i * 5) % 40, frais: 0 }; });
function mondeArgent(m) {
  if (m === 'vide') return deVentes([]);
  if (m === 'un') return deVentes([{ prix: 45, vendu: Date.now() - 20 * J, verse: Date.now() - 10 * J, achat: 20, frais: 0 }]);
  if (m === 'mille') return deVentes(milleVentes());
  const b = fabriquerDemo();
  if (m === 'ferme') b.abonnement = { ok: true, proprietaire: false, acces: false, plan: 'gratuit', statut: 'aucun' };
  return b;
}
module.exports = { mondeArgent, deVentes, milleVentes, UID };
