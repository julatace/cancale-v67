// ════════════════════════════════════════════════════════════════════════════
//  RELIRE L'ÉTAT DES VENTES COCHÉES JUSTE AVANT D'IMPRIMER (24 déc. 2026, proposition 104)
// ════════════════════════════════════════════════════════════════════════════
//  Imprimer et coller le bordereau d'une vente annulée entre-temps, c'est un colis perdu. L'invariant
//  `bordereau-annulee` (src/coherence/invariants.js) le signalait APRÈS coup ; ici, au toucher « Imprimer N
//  bordereaux », les ventes Vinted cochées sont RELUES dans la base (ce que l'extension et les e-mails ont rangé
//  depuis l'ouverture de l'écran) : une vente revenue SORT du PDF et c'est dit (« N°124 a été annulée depuis »).
//
//  LES SOURCES (lecture seule, des scalaires ou une projection — jamais `select=data`, §4.4) :
//   · la transaction `harvest_{uid}_txn_{tx}` : son état (`meta->>status`) ;
//   · la liste des ventes du compte `harvest_{uid}_orders_sold` (`my_orders`) : l'état de CETTE commande ;
//   · l'e-mail « l'acheteur a annulé » `vente_annulee_email_{tx}` (13 déc., api/_lib/annulation-email-regle.js) :
//     il ne vaut que si la liste du compte n'a pas été relue APRÈS lui (l'état le plus frais gagne, la même règle).
//  « Revenue » se juge par la règle de l'app (`revenue(o)` passé par l'appelant : `classifyOrderStatus` ⇔ `PAS_UNE_VENTE`,
//  ou `transaction_user_status: 'failed'`) — une notion, une règle (§11).
//  IDENTITÉ seulement (§5) : le n° de transaction et le compte de la ligne, jamais le titre.
//  « PAS SU » NE VAUT PAS « OUI » : une source pas lue est NOMMÉE (`pasSu`), jamais comptée « rien d'annulé » ; rien n'est
//  retiré sur un doute, et l'écran dit que l'état n'a pas pu être relu.
//
//  Module PUR (les lectures sont faites par l'appelant) : scripts/audit-relecture-impression.cjs l'EXÉCUTE.
// ════════════════════════════════════════════════════════════════════════════
import { PREFIXE_ANNULEE_EMAIL, SELECT_ANNULEES, indexAnnulees, annulationDe } from '../api/_lib/annulation-email-regle.js';

const str = (v) => String(v == null ? '' : v).trim();
const NUM = /^\d{1,20}$/;
// Au plus : une relecture ne doit jamais faire attendre l'impression (au-delà, l'état est dit « pas relu »).
export const RELECTURE_ATTENTE_MS = 4000;
export const RELECTURE_MAX = 80;

// Les ventes Vinted du lot qu'on peut relire : { cle, uid, tx, num }. Une ligne sans compte ou sans n° n'est pas relue
// (elle est dite par `sansIdentite`). `lignes` : celles du lot (`lignesLotTous`) ; `uidDe(l)` / `txDe(l)` lisent la ligne.
export function ciblesRelecture(lignes, { uidDe, txDe } = {}) {
  const cibles = [], sansIdentite = [];
  const vus = new Set();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || l.site !== 'vinted') continue;
    const uid = str(typeof uidDe === 'function' ? uidDe(l) : l.uid);
    const tx = str(typeof txDe === 'function' ? txDe(l) : l.tx);
    if (!NUM.test(uid) || !NUM.test(tx)) { sansIdentite.push(str(l.cle)); continue; }
    const k = uid + ':' + tx;
    if (vus.has(k)) continue;
    vus.add(k);
    cibles.push({ cle: str(l.cle), uid, tx, num: str(l.num) });
    if (cibles.length >= RELECTURE_MAX) break;
  }
  return { cibles, sansIdentite };
}

// Les trois requêtes (projections). `null` quand il n'y a rien à relire.
export function requetesRelecture(cibles) {
  const C = Array.isArray(cibles) ? cibles.filter((c) => c && NUM.test(str(c.uid)) && NUM.test(str(c.tx))) : [];
  if (!C.length) return null;
  const uids = [...new Set(C.map((c) => str(c.uid)))];
  const txs = [...new Set(C.map((c) => str(c.tx)))];
  return {
    transactions: `id=in.(${C.map((c) => `harvest_${str(c.uid)}_txn_${str(c.tx)}`).join(',')})&select=id,s:meta->>status`,
    listes: `id=in.(${uids.map((u) => `harvest_${u}_orders_sold`).join(',')})&select=id,cap:data->>capturedAt,v:data->payload->my_orders`,
    emails: `id=in.(${txs.map((t) => PREFIXE_ANNULEE_EMAIL + t).join(',')})&select=${SELECT_ANNULEES}`,
  };
}

// LA RÈGLE. `lu` : { transactions, listes, emails } — chacune un tableau de lignes (lu), ou null / undefined (pas su).
// `revenue(o)` : la règle de l'app (une commande ou { status } d'une transaction ⇒ true si la vente est revenue).
// Rend { annulees: [{ cle, num, tx, source }], pasSu: ['transactions'|'listes'|'emails'], relues: n }.
//  · une source LUE qui dit « revenue » suffit (transaction relue annulée ; commande de la liste revenue ; e-mail
//    d'annulation que la liste n'a pas contredit en étant relue après lui) ;
//  · une liste lue où la commande n'apparaît pas ne prouve RIEN (ni annulée, ni vivante) ;
//  · une source pas lue est nommée dans `pasSu` (l'écran le dit) ; elle ne retire rien.
export function verdictRelecture(cibles, lu = {}, { revenue } = {}) {
  const C = Array.isArray(cibles) ? cibles : [];
  const estRevenue = typeof revenue === 'function' ? revenue : () => false;
  const T = Array.isArray(lu && lu.transactions) ? lu.transactions : null;
  const L = Array.isArray(lu && lu.listes) ? lu.listes : null;
  const E = Array.isArray(lu && lu.emails) ? lu.emails : null;
  const pasSu = [];
  if (!T) pasSu.push('transactions');
  if (!L) pasSu.push('listes');
  if (!E) pasSu.push('emails');
  // La transaction relue, par sa clé `uid:tx`.
  const parTxn = new Map();
  for (const r of T || []) {
    const m = /^harvest_(\d+)_txn_(\d+)$/.exec(str(r && r.id));
    if (m) parTxn.set(m[1] + ':' + m[2], r);
  }
  // La commande de la liste relue, et la date de cette liste.
  const parCommande = new Map(), capListe = new Map();
  for (const r of L || []) {
    const m = /^harvest_(\d+)_orders_sold$/.exec(str(r && r.id));
    if (!m) continue;
    capListe.set(m[1], r.cap == null ? null : r.cap);
    for (const o of Array.isArray(r.v) ? r.v : []) if (o && o.transaction_id != null) parCommande.set(m[1] + ':' + str(o.transaction_id), o);
  }
  const index = E ? indexAnnulees(E) : null;
  const annulees = [];
  for (const c of C) {
    if (!c) continue;
    const k = str(c.uid) + ':' + str(c.tx);
    let source = '';
    const t = parTxn.get(k);
    if (t && str(t.s) && estRevenue({ status: str(t.s), transaction_id: str(c.tx) })) source = 'transaction';
    const o = parCommande.get(k);
    if (!source && o && estRevenue(o)) source = 'liste';
    if (!source && index && index.size) {
      // L'e-mail : la règle du 13 déc. (la liste relue APRÈS l'e-mail fait foi) ; liste pas lue ⇒ date inconnue ⇒ l'e-mail vaut.
      const cap = L ? (capListe.has(str(c.uid)) ? capListe.get(str(c.uid)) : null) : null;
      if (annulationDe({ transaction_id: str(c.tx) }, index, cap, str(c.uid))) source = 'email';
    }
    if (source) annulees.push({ cle: str(c.cle), num: str(c.num), tx: str(c.tx), source });
  }
  return { annulees, pasSu, relues: C.length };
}

// Les lignes du lot privées des ventes revenues (par leur clé). Rend un NOUVEAU tableau.
export function sansAnnulees(lignes, verdict) {
  const out = new Set(((verdict && verdict.annulees) || []).map((a) => str(a.cle)));
  return (Array.isArray(lignes) ? lignes : []).filter((l) => !(l && out.has(str(l.cle))));
}
