// ═══════════════════════════════════════════════════════════════════════════
//  LA COHÉRENCE DES DONNÉES, SUR LA BASE (11 déc. 2026, lot coherence-donnees)
// ═══════════════════════════════════════════════════════════════════════════
//  Julien (11 déc.) : « un audit vraiment parfait, qui examine CHAQUE donnée ».
//  En LECTURE SEULE, projeté (jamais `select=data` sur une ligne lourde, §4.4),
//  paginé (`lireTout`, §4.5), chaque famille de lignes de `app_data` est confrontée
//  aux invariants de la garde (src/coherence/invariants.js, le même module que
//  l'app). Rend des NOMBRES seulement : jamais un pseudo, un titre, un montant.
//
//  Qui l'exécute :
//    · le cron du matin (api/ship-reminders.js → api/_lib/controle-nuit.js) pour
//      CHAQUE vendeur, contrôle `coherence-donnees` — pas une 13ᵉ fonction ;
//    · `node scripts/audit-donnees-reelles.cjs` (clé de service, tous les vendeurs) ;
//    · `scripts/audit-coherence-donnees.cjs` (jeux inventés + mutations).
//  `lireCoherence({ lireTout })` lit ; `calculerCoherence(lignes)` est PUR.
//  Une lecture ratée ⇒ la famille est « pas su » (`null`), jamais 0.
// ═══════════════════════════════════════════════════════════════════════════
import { classifyOrderStatus } from './ventes-regle.js';
import {
  cleNumero, montantEuros, venduesEtPresentes, numerosEnDoublePresents, fichesHorsComptes, lignesMauvaisCompte,
  achatsCommeVentes, montantsIllisibles, datesImpossibles, doublons, bordereauVenteAnnulee, etatContreditParMachine,
  ventesAEnvoyerParEtat, UN_JOUR,
} from '../../src/coherence/invariants.js';

// Les lectures, projetées. Les mots de Vinted restent dans la mémoire du calcul.
export const LECTURES = {
  txn: 'app_data?id=like.harvest_%25_txn_%25&meta->>supprime=is.null&select=owner,id,side:data->payload->transaction->>user_side,sid:data->payload->transaction->>seller_id,bid:data->payload->transaction->>buyer_id,st:data->payload->transaction->>status,su:data->payload->transaction->>status_updated_at,item:data->payload->transaction->>item_id,dev:data->payload->transaction->offer->price->>currency_code',
  profils: 'app_data?id=like.harvest_%25_profile&select=owner,id,pid:data->payload->user->>id,login:data->payload->user->>login',
  ventes: 'app_data?id=like.harvest_%25_orders_sold&select=owner,id,cap:data->>capturedAt,o:data->payload->my_orders',
  achats: 'app_data?id=like.harvest_%25_orders_purchased&select=owner,id,o:data->payload->my_orders',
  achatsAnciens: 'app_data?id=like.harvest_%25_orders_bought&select=owner,id',
  annonces: 'app_data?id=like.harvest_%25_listings&select=owner,id,cap:data->>capturedAt,items:data->payload->items',
  main: 'app_data?id=eq.main&select=owner,fiches:data->vinted_annonce_numeros,comptes:data->vinted_accounts',
  coffres: 'app_data?id=like.coffre_%25&meta->>supprime=is.null&select=owner,id,sup:data->>supprime',
  bordereaux: 'app_data?id=like.harvest_%25_label_%25&select=owner,id,tx:data->>tx,ann:data->>annulee',
  conversations: 'app_data?id=like.harvest_%25_conv_%25&meta->>supprime=is.null&select=owner,id,sup:data->>supprime',
  emailsVente: 'app_data?id=like.email_sale_%25&select=owner,id,tx:data->>transaction,acc:data->>account',
  widget: 'app_data?id=eq.widget_stats&select=owner,ym:data->>ym,at:data->>updatedAt,aExp:data->aExpedier',
};

const RE_ID = /^harvest_(\d+)_/;
const acctDe = (id) => { const m = RE_ID.exec(String(id || '')); return m ? m[1] : ''; };
const arr = (v) => { if (Array.isArray(v)) return v; if (typeof v === 'string') { try { const x = JSON.parse(v); return Array.isArray(x) ? x : null; } catch (_) { return null; } } return null; };
const obj = (v) => { if (v && typeof v === 'object' && !Array.isArray(v)) return v; if (typeof v === 'string') { try { const x = JSON.parse(v); return x && typeof x === 'object' && !Array.isArray(x) ? x : null; } catch (_) { return null; } } return null; };
const STATUTS_VENDUS = new Set(['230', '430', '440', '450']);
const STATUTS_ANNULES = new Set(['220', '500', '510', '520']);

// Ce qui est COMPTÉ pour chaque invariant (la clé du tableau de la passation).
export const MESURES = [
  'ventes-mauvais-compte', 'ventes-doublon', 'ventes-deux-comptes', 'ventes-achat-meme-compte', 'achats-anciens-lignes',
  'ventes-etat-contredit', 'ventes-etat-anglais', 'ventes-montant-illisible', 'ventes-date-future', 'ventes-a-envoyer-par-etat',
  'a-envoyer-moins-que-prouvees', 'annonces-vendue-ouverte', 'annonces-montant-illisible', 'annonces-deux-comptes',
  'fiches-hors-comptes', 'fiches-sans-numero', 'numeros-double-presents', 'coffres-mauvais-compte', 'bordereaux-vente-annulee',
  'bordereaux-mauvais-compte', 'conversations-deux-comptes', 'emails-vente-mauvais-compte', 'widget-sans-mois',
];

// Le calcul, pour UN vendeur (les lignes d'un seul `owner`). Rend { mesure: n | null }.
export function calculerVendeur(L, maintenant = Date.now()) {
  const out = Object.fromEntries(MESURES.map((k) => [k, null]));
  const nb = (r) => (Array.isArray(r) ? r.length : null);
  // ── comptes : ceux qu'il a LUS (harvest) et reliés (main) ─────────────────
  const profils = Array.isArray(L.profils) ? L.profils : null;
  const pidDe = new Map(), loginDe = new Map();
  for (const p of profils || []) { const a = acctDe(p.id); if (a && p.pid) pidDe.set(a, String(p.pid)); if (a && p.login) loginDe.set(a, String(p.login).toLowerCase()); }
  const m0 = Array.isArray(L.main) ? (L.main[0] || null) : null;
  const relies = new Set();
  for (const c of arr(m0 && m0.comptes) || []) if (c && c.vinted_user_id != null) relies.add(String(c.vinted_user_id));
  for (const a of pidDe.keys()) relies.add(a);
  // ── ventes : le détail de chaque transaction ─────────────────────────────
  const txn = Array.isArray(L.txn) ? L.txn : null;
  const vendues = new Map(), annulees = new Set(), coteDe = {};
  if (txn) {
    const lignes = [];
    for (const t of txn) {
      const a = acctDe(t.id), tx = String(t.id || '').split('_txn_')[1] || '';
      const moi = t.side === 'seller' ? t.sid : t.side === 'buyer' ? t.bid : null;
      lignes.push({ id: tx, compte: moi, compteProuve: pidDe.get(a) || null });
      coteDe[tx] = t.side;
      if (t.side === 'seller' && STATUTS_VENDUS.has(String(t.st))) vendues.set(String(t.item), { a, su: Date.parse(t.su || '') || 0 });
      if (STATUTS_ANNULES.has(String(t.st))) annulees.add(tx);
    }
    out['ventes-mauvais-compte'] = nb(lignesMauvaisCompte({ lignes }));
    out['ventes-montant-illisible'] = txn.filter((t) => t.dev != null && String(t.dev).toUpperCase() !== 'EUR').length;
  }
  // ── ventes : les listes « Mes commandes » ────────────────────────────────
  const listes = Array.isArray(L.ventes) ? L.ventes : null;
  if (listes) {
    const toutes = [], parCompte = [];
    for (const r of listes) {
      const a = acctDe(r.id);
      for (const o of arr(r.o) || []) { if (!o) continue; toutes.push({ ...o, _a: a }); parCompte.push({ tx: o.transaction_id, compte: a }); }
    }
    const ids = toutes.map((o) => `${o._a}:${o.transaction_id}`);
    out['ventes-doublon'] = nb(doublons({ ids }));
    out['ventes-deux-comptes'] = nb(doublons({ ids: [...new Set(ids)].map((k) => k.split(':')[1]) }));
    out['ventes-etat-contredit'] = nb(etatContreditParMachine({ ventes: toutes, classer: classifyOrderStatus }));
    out['ventes-etat-anglais'] = toutes.filter((o) => /\bcompleted\b/i.test(String(o.status || '')) && !/refund/i.test(String(o.status || '')) && classifyOrderStatus(o.status) !== 'completed').length;
    out['ventes-montant-illisible'] = (out['ventes-montant-illisible'] || 0) + nb(montantsIllisibles({ montants: toutes.map((o) => ({ id: o.transaction_id, prix: o.price })) }));
    out['ventes-date-future'] = nb(datesImpossibles({ lignes: toutes.map((o) => ({ id: o.transaction_id, tsVente: Date.parse(o.date || '') || null })), maintenant }));
    const cand = ventesAEnvoyerParEtat(toutes) || [];
    out['ventes-a-envoyer-par-etat'] = cand.length;
    const achats = Array.isArray(L.achats) ? L.achats : null;
    if (achats) {
      const lesAchats = [];
      for (const r of achats) { const a = acctDe(r.id); for (const o of arr(r.o) || []) if (o) lesAchats.push({ tx: o.transaction_id, compte: a }); }
      out['ventes-achat-meme-compte'] = nb(achatsCommeVentes({ ventes: parCompte, achats: lesAchats }));
    }
    // Le widget dit moins de colis à envoyer que les ventes que Vinted dit « à envoyer » par ses mots.
    const w = Array.isArray(L.widget) ? (L.widget[0] || null) : null;
    const ax = w && obj(w.aExp);
    out['a-envoyer-moins-que-prouvees'] = ax && Number.isInteger(ax.n) ? (cand.length > ax.n ? cand.length - ax.n : 0) : null;
  }
  out['achats-anciens-lignes'] = Array.isArray(L.achatsAnciens) ? L.achatsAnciens.length : null;
  // ── annonces ──────────────────────────────────────────────────────────────
  const annonces = Array.isArray(L.annonces) ? L.annonces : null;
  const ouvertes = new Map();
  if (annonces) {
    const presentes = [], prix = [], parItem = new Map();
    for (const r of annonces) {
      const a = acctDe(r.id), cap = Date.parse(r.cap || '') || 0;
      for (const it of arr(r.items) || []) {
        if (!it || it.id == null) continue;
        const id = String(it.id);
        if (!parItem.has(id)) parItem.set(id, new Set()); parItem.get(id).add(a);
        prix.push({ id, prix: it.price });
        const v = vendues.get(id);
        if (it.is_closed !== true) {
          ouvertes.set(id, a);
          // Vendue PROUVÉE avant cette lecture, et encore ouverte dans cette lecture.
          if (!v || v.su < cap) presentes.push(id);
        }
      }
    }
    const vendDavant = [...vendues].filter(([, v]) => v.su).map(([id]) => id);
    out['annonces-vendue-ouverte'] = txn ? nb(venduesEtPresentes({ vendues: vendDavant, presentes })) : null;
    out['annonces-montant-illisible'] = nb(montantsIllisibles({ montants: prix }));
    out['annonces-deux-comptes'] = [...parItem.values()].filter((s) => s.size > 1).length;
  }
  // ── fiches N° ─────────────────────────────────────────────────────────────
  const fiches = m0 ? obj(m0.fiches) : null;
  if (fiches) {
    out['fiches-hors-comptes'] = relies.size ? nb(fichesHorsComptes({ fiches, comptes: relies })) : null;
    out['fiches-sans-numero'] = Object.values(fiches).filter((f) => f && typeof f === 'object' && !cleNumero(f.numero)).length;
    if (annonces) {
      const pres = Object.entries(fiches).filter(([id]) => ouvertes.has(String(id)) && !vendues.has(String(id))).map(([id, f]) => ({ id, numero: f && f.numero }));
      out['numeros-double-presents'] = nb(numerosEnDoublePresents({ presentes: pres }));
    }
  }
  // ── coffres (sauvegardes pour republier) : sous le compte de leur annonce ─
  if (Array.isArray(L.coffres) && annonces) {
    const lignes = [];
    for (const r of L.coffres) {
      const m = /^coffre_(\d+)_(\d+)$/.exec(String(r.id || ''));
      if (!m || r.sup) continue;
      lignes.push({ id: m[2], compte: m[1], compteProuve: ouvertes.has(m[2]) ? ouvertes.get(m[2]) : null });
    }
    out['coffres-mauvais-compte'] = nb(lignesMauvaisCompte({ lignes }));
  }
  // ── bordereaux ────────────────────────────────────────────────────────────
  if (Array.isArray(L.bordereaux) && txn) {
    const B = L.bordereaux.map((r) => ({ tx: r.tx || String(r.id || '').split('_label_')[1], pret: r.ann !== 'true' && r.ann !== true }));
    out['bordereaux-vente-annulee'] = nb(bordereauVenteAnnulee({ bordereaux: B, annulees }));
    const txA = new Map(txn.map((t) => [String(t.id || '').split('_txn_')[1], acctDe(t.id)]));
    out['bordereaux-mauvais-compte'] = nb(lignesMauvaisCompte({ lignes: L.bordereaux.map((r) => { const tx = r.tx || String(r.id || '').split('_label_')[1]; return { id: tx, compte: acctDe(r.id), compteProuve: txA.get(String(tx)) || null }; }) }));
  }
  // ── conversations : une conversation sous deux comptes ───────────────────
  if (Array.isArray(L.conversations)) {
    const ids = L.conversations.filter((r) => !r.sup).map((r) => { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(String(r.id || '')); return m ? m[1] + ':' + m[2] : ''; }).filter(Boolean);
    out['conversations-deux-comptes'] = nb(doublons({ ids: [...new Set(ids)].map((k) => k.split(':')[1]) }));
  }
  // ── e-mails de vente : le compte de l'e-mail contre le compte de la liste ─
  if (Array.isArray(L.emailsVente) && listes) {
    const compteDeTx = new Map();
    for (const r of listes) { const a = acctDe(r.id); for (const o of arr(r.o) || []) if (o && o.transaction_id != null) compteDeTx.set(String(o.transaction_id), a); }
    const lignes = [];
    for (const e of L.emailsVente) {
      if (!e || !/^\d+$/.test(String(e.tx || '')) || !e.acc) continue;
      const a = compteDeTx.get(String(e.tx));
      if (!a || !loginDe.has(a)) continue;
      const acc = String(e.acc).toLowerCase();
      lignes.push({ id: e.tx, compte: acc === loginDe.get(a) || acc === pidDe.get(a) || acc === a ? a : acc, compteProuve: a });
    }
    out['emails-vente-mauvais-compte'] = nb(lignesMauvaisCompte({ lignes }));
  }
  // ── widget : une photo sans mois ne peut pas dire « ce mois » ────────────
  if (Array.isArray(L.widget)) out['widget-sans-mois'] = L.widget.filter((w) => w && !w.ym).length;
  void UN_JOUR; void montantEuros;
  return out;
}

// Toutes les lignes (clé de service : plusieurs vendeurs) ⇒ le calcul par vendeur, puis la somme.
export function calculerCoherence(L, maintenant = Date.now()) {
  const owners = new Set();
  for (const v of Object.values(L || {})) if (Array.isArray(v)) for (const r of v) if (r && r.owner) owners.add(String(r.owner));
  if (owners.size <= 1) return { vendeurs: owners.size, mesures: calculerVendeur(L, maintenant) };
  const somme = Object.fromEntries(MESURES.map((k) => [k, null]));
  for (const o of owners) {
    const part = {};
    for (const [k, v] of Object.entries(L)) part[k] = Array.isArray(v) ? v.filter((r) => r && String(r.owner) === o) : v;
    const m = calculerVendeur(part, maintenant);
    for (const k of MESURES) if (m[k] != null) somme[k] = (somme[k] || 0) + m[k];
  }
  return { vendeurs: owners.size, mesures: somme };
}

// Les lectures. `lireTout(chemin)` rend un tableau, ou null (pas su).
// `leger` (le contrôle de nuit, dans le budget du cron du matin) : sans les trois listes lourdes (ventes,
// achats, annonces entières) — leurs mesures restent « pas su » la nuit ; `scripts/mesure-coherence-reelle.cjs` les lit
// à la demande. Le cron ne lit les achats que par `select=id,orders:…` (audit-rappels-paire) et tient ~21 Mo par gros vendeur.
export const LOURDES = Object.freeze(['ventes', 'achats', 'annonces']);
export async function lireCoherence({ lireTout, leger = false }) {
  const cles = Object.keys(LECTURES).filter((k) => !leger || !LOURDES.includes(k));
  const res = await Promise.all(cles.map((k) => Promise.resolve().then(() => lireTout(LECTURES[k])).catch(() => null)));
  return { ...Object.fromEntries(Object.keys(LECTURES).map((k) => [k, null])), ...Object.fromEntries(cles.map((k, i) => [k, Array.isArray(res[i]) ? res[i] : null])) };
}

// Pour le contrôle de nuit : les mesures en défaut, « clé·n » (des nombres seulement).
// `null` si AUCUNE famille n'a pu être lue.
export function defautsCoherence(mesures) {
  if (!mesures || typeof mesures !== 'object') return null;
  const sues = Object.entries(mesures).filter(([k, v]) => Number.isInteger(v) && k !== 'achats-anciens-lignes' && k !== 'ventes-a-envoyer-par-etat');
  if (!sues.length) return null;
  return sues.filter(([, v]) => v > 0).map(([k, v]) => `${k}·${v}`);
}
