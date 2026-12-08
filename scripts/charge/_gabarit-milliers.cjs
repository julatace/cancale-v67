// ════════════════════════════════════════════════════════════════════════════
//  LE GABARIT D'UN VENDEUR « GROS VOLUME » (7 déc. 2026, banc des milliers)
//
//  Le poids mesuré de la base de Julien (`scripts/bancs/_base-volume.cjs`,
//  `volumeReel`) PLUS l'historique d'un vendeur qui tourne depuis deux ans :
//  des milliers de ventes, d'achats et d'annonces, et les lignes que chaque
//  vente laisse derrière elle (e-mail de vente, bordereau au PDF purgé, suivi
//  du transporteur, transaction finalisée, e-mail de finalisation). Les états
//  des suivis suivent la répartition lue en base le 7 déc. (lecture seule,
//  agrégats : available 48 %, transit 35 %, info 9 %, delivered 8 % — un suivi
//  ancien ne change plus d'état, l'historique s'accumule).
//  Tout est INVENTÉ (le dépôt est public) et déterministe.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { fabriquer } = require(path.join(__dirname, '..', 'bancs', '_base-volume.cjs'));
const J = 864e5;

function gabaritMilliers({ ventes = 3000, achats = 2000, annonces = 3000, maintenant = Date.now() } = {}) {
  const g = fabriquer({ volumeReel: true, qr: true, ventes, achats, annonces });
  const uids = g.accounts.map((a) => String(a.vinted_user_id));
  const iso = (msAgo) => new Date(maintenant - msAgo).toISOString();
  const ETATS = ['available', 'available', 'available', 'available', 'available', 'transit', 'transit', 'transit', 'info', 'delivered'];
  const plus = [];
  // L'historique : une vente tous les ~5 h sur deux ans, réparties entre les comptes.
  for (let i = 0; i < ventes; i++) {
    const uid = uids[i % uids.length];
    const tx = 23000000000 + i;
    const quand = iso((i * 0.2 + 3) * J);
    plus.push({ id: `email_sale_${(0x9e3779b1 * (i + 1) >>> 0).toString(16).padStart(8, '0')}${i}`, data: { type: 'vente', designation: `Paire ${i}`, prix: 30 + (i % 70), account: 'vendeur_' + (1 + (i % uids.length)), uid, transaction: String(tx), receivedAt: quand } });
    plus.push({ id: `email_bord_${tx}`, data: { filename: `bordereau-${tx}.pdf`, transaction: String(tx), receivedAt: quand, suivi: 'XV' + tx, numero: String(i), dateLimite: iso((i * 0.2 - 2) * J), account: 'vendeur_1', pdfB64: '' } });
    plus.push({ id: `harvest_${uid}_txn_${tx}`, data: { capturedAt: quand, payload: { transaction: { id: tx, item_id: 9000000000 + i, status: 450, status_title: 'Commande finalisée', status_updated_at: quand, offer: { price: { amount: String(30 + (i % 70)) + '.0', currency_code: 'EUR' } } } } } });
    plus.push({ id: `email_final_${tx}`, data: { type: 'finalisee', transaction: String(tx), receivedAt: iso((i * 0.2) * J) } });
  }
  // Les colis : un suivi par vente et par achat (le transporteur écrit à chaque étape ; la dernière reste).
  for (let i = 0; i < ventes + achats; i++) {
    plus.push({ id: `email_track_mondialrelay_${5000000 + i}`, data: { type: 'suivi', carrier: 'mondialrelay', tracking: String(5000000 + i), suivi: String(5000000 + i), status: ETATS[i % ETATS.length], receivedAt: iso((i * 0.15 + 4) * J), lieu: 'Relais inventé', code: String(100000 + i) } });
  }
  return { main: g.main, rows: [...g.rows, ...plus], accounts: g.accounts };
}

module.exports = { gabaritMilliers };
