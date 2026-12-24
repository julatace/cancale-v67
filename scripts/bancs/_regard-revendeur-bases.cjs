// ════════════════════════════════════════════════════════════════════════════
//  Les trois revendeurs INVENTÉS du banc `regard-revendeur.cjs` (22 déc.) : Léa, Karim, Sophie. Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const P = require('./design-passe.cjs');
const D2 = require('./design-passe-2.cjs');
// ── Les bases. ──────────────────────────────────────────────────────────────
const ilYa = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const dans = (j) => new Date(Date.now() + j * 864e5).toISOString().slice(0, 10);
const UNE_OFFRE = 18999000001;
function ajouterOffreEtColis(b) {
  const a = b.accounts[0]; if (!a) return b;
  const uid = a.vinted_user_id, maintenant = Date.now();
  const conv = { id: UNE_OFFRE, unread: true, updated_at: new Date(maintenant - 20 * 60e3).toISOString(), description: 'Vous feriez 55 € ?', opposite_user: { id: 95001, login: 'offreur_jour' }, item_count: 1 };
  const boite = b.rows.find((r) => r.id === `harvest_${uid}_inbox`);
  if (boite) boite.data.payload.conversations.unshift(conv);
  const lst = (b.rows.find((r) => r.id === `harvest_${uid}_listings`) || { data: { payload: { items: [{ id: 7000000000 }] } } }).data;
  const itemId = (((lst.payload || {}).items || [])[0] || {}).id || 7000000000;
  b.rows.push({ id: `harvest_${uid}_conv_${conv.id}`, data: { capturedAt: new Date(maintenant - 60e3).toISOString(), payload: { conversation: {
    id: conv.id, opposite_user: conv.opposite_user, transaction: { id: 22999000001, item_id: itemId, current_user_side: 'seller' }, description: 'Article', allow_reply: true,
    messages: [
      { id: 990001, created_at_ts: new Date(maintenant - 25 * 60e3).toISOString(), entity_type: 'message', entity: { user_id: 95001, body: 'Vous feriez 55 € ?' } },
      { id: 990002, created_at_ts: new Date(maintenant - 20 * 60e3).toISOString(), entity_type: 'offer_request_message', entity: { user_id: 95001, current: true, status: 10, status_title: '', price: { amount: '55.0' }, transaction_id: 22999000001, offer_request_id: 77001 } },
    ] } } } });
  const track = (carrier, suivi, lieu, code) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${suivi} est disponible`, receivedAt: ilYa(0.3), emailAt: ilYa(0.3), arriveLe: ilYa(1), code, lieu, limite: dans(5), consigne: false, account: '' } });
  b.rows.push(track('mondialrelay', '81000001', 'MAISON DU QUAI, 40 RUE DU QUAI, 35990 CANCALE', '418205'));
  return b;
}
// L'extension À JOUR (la version que l'app attend, lue dans src/App.jsx) : un revendeur installé n'a pas la ligne « Extension
// 5.375 · Voir » en tête de chaque écran (la base de design-passe date du 19 nov.).
const EXT_ATTENDUE = (() => { try { return /const EXT_ATTENDUE = '([0-9.]+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8'))[1]; } catch (_) { return null; } })();
function extAJour(b) { if (EXT_ATTENDUE) for (const r of b.rows) if (/^ext_appareil_/.test(r.id)) { r.data.ver = EXT_ATTENDUE; r.data.code = EXT_ATTENDUE; r.data.atMs = Date.now() - 60000; } return b; }
function regime(b) { Object.assign(b.main[0].data, { vinted_regime: 'micro', vinted_urssaf_taux: 12.4, vinted_urssaf_freq: 'mensuel' }); return b; }

const BASES = {
  lea() {
    const b = extAJour(regime(ajouterOffreEtColis(P.base({ comptes: 1 }))));
    b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted'], at: '2026-11-01T10:00:00.000Z' };
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'extension', configure: true };
    return b;
  },
  karim() {
    const b = extAJour(regime(ajouterOffreEtColis(D2.sites(P.base({ comptes: 3, annonces: 600 })))));
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'pro', configure: true };
    return b;
  },
  sophie() {
    const S = require('./ebay-seul.cjs');
    const b = P.base({ comptes: 1 });
    b.accounts = [];
    b.rows = b.rows.filter((r) => !/^harvest_|^ext_appareil_|^email_bord/.test(r.id));
    const m = b.main[0].data;
    m.vrm_plateformes_affichees = { sites: ['ebay'], at: '2026-11-01T10:00:00.000Z' };
    regime(b);
    const now = Date.now();
    b.rows.push(
      { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'boutique-sophie', pseudo: 'boutique_sophie', type: 'particulier', site: 'FR' }] } },
      { id: 'ebay_listings', data: { items: S.ANNONCES, ack: 'Success', status: 200, complet: true, capturedAt: now - 10 * 60e3 } },
      { id: 'ebay_orders', data: { orders: S.COMMANDES, capturedAt: now - 10 * 60e3, complet: true, lues: S.COMMANDES.length, total: S.COMMANDES.length } },
      { id: 'ebay_messages', data: { nonLus: 2, ids: S.MESSAGES.map((x) => x.id), complet: true, capturedAt: now - 10 * 60e3 } },
      { id: 'ebay_finances', data: { ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: now - 10 * 60e3 } });
    // L'étiquette PRÉPAYÉE d'eBay, reçue par e-mail, pour chaque commande à expédier (forme d'ebay-seul-parcours, P4) :
    // c'est elle que Sophie imprime (§2.8 : VRM n'achète jamais d'étiquette).
    S.COMMANDES.filter((c) => c.orderFulfillmentStatus === 'NOT_STARTED').forEach((c, i) => b.rows.push({ id: 'email_bordebay_' + c.orderId, data: { _pdf: true, pdf: 'JVBERi0xLjQK', suiviPdf: '6A1234567890' + i, transporteurPdf: 'Colissimo' } }));
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'pro', configure: true };
    b.__ebaySeul = S;
    return b;
  },
};
function apiPour(b) {
  const S = b.__ebaySeul;
  return (u, req) => {
    if (S && /\/api\/ebay/.test(u)) {
      if (req.method() !== 'POST') return { ok: true, ready: true, canConsent: true };
      let x = {}; try { x = JSON.parse(req.postData() || '{}'); } catch (_) {}
      const a = x.action;
      if (a === 'status') return { ok: true, connected: true, comptes: [{ cle: 'boutique-sophie', pseudo: 'boutique_sophie', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true }] };
      if (a === 'messages') return { ok: true, messages: S.MESSAGES, page: 1, totalPages: 1 };
      if (a === 'offresrecues') return { ok: true, offres: [], page: 1, totalPages: 1 };
      if (a === 'finances') return { ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: Date.now() };
      if (a === 'offreinfo') return { ok: true, eligibles: [], complet: true };
      if (a === 'authurl') return { ok: false, error: 'banc : aucun départ vers eBay' };
      return { ok: true };
    }
    return D2.api(u, req);
  };
}

module.exports = { BASES, apiPour, UNE_OFFRE, extAJour };
