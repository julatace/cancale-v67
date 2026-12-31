// ═══════════════════════════════════════════════════════════════════════════
// LE RÉSUMÉ « À EXPÉDIER » DE L'EXTENSION, RELU — UNE règle, deux lecteurs (29 déc., revue api-sécurité n° 2 et 4)
// ═══════════════════════════════════════════════════════════════════════════
// Le résumé (`resume.txns`) est posé à la lecture de la LISTE des ventes : une transaction relue APRÈS (colis parti, annulée,
// retour, litige ouvert) n'y est pas encore sortie. Le widget la sortait (28 déc.) ; le rappel du matin, le résumé du soir,
// le bilan du lundi et l'outil Claude « colis » (api/ship-reminders.js) la comptaient encore : deux nombres, une notion.
// Ce module est la SEULE pose, importée par api/widget.js et api/ship-reminders.js :
//   · `txnsAJour(txs, etats, litiges)` : les règles de l'app (`reglesColis`, api/_lib/statuts-regle.js) sur les états relus
//     (scalaires `meta->>`) et les litiges lus (api/_lib/litige-fil.js). Une lecture ratée (`null`) ⇒ le résumé tel quel
//     (« pas su » ne cache rien de plus) ;
//   · `ventesDouteuses(...)` : la règle `douteEnvoi` (api/_lib/depart-vente.js) — limite d'envoi passée et Vinted pas relu
//     depuis ⇒ « à vérifier », comptée à part, plus « à envoyer ».
import { reglesColis } from './statuts-regle.js';
import { litigesParTransaction, txnAvecLitige, litigeFilEtat } from './litige-fil.js';
import { douteEnvoi, luVintedDe } from './depart-vente.js';
import { limiteExpedition } from './limite-envoi.js';

export function txnsAJour(txs, etats, litiges) {
  if (!Array.isArray(txs) || !txs.length) return txs;
  if (!Array.isArray(etats) || !Array.isArray(litiges)) return txs;
  const m = litigesParTransaction(litiges);
  const relues = new Set(etats.map((r) => String((r && r.tx) || '')));
  const rc = reglesColis({ etats: m.size ? etats.map((r) => txnAvecLitige(r, m)) : etats });
  const garde = (t) => !rc.txnBloqueEnvoi(t) && !rc.txnPartiPlusFrais(t, null) && !(!relues.has(t) && litigeFilEtat(m.get(t), null));
  return txs.filter((t) => garde(String(t)));
}

// `ventesTx` : n° → vente (sa date) ; `bordsTx` : n° → bordereau (sa limite) ; `capListe` : n° → heure de lecture de la liste de
// SON compte (absente pour une vente connue par e-mail) ; `capsTxn` : Map n° → heure de lecture de SA transaction.
export function ventesDouteuses({ txs, ventesTx = {}, bordsTx = {}, capListe = {}, capsTxn = new Map(), maintenant = Date.now() }) {
  const out = new Set();
  for (const t of (Array.isArray(txs) ? txs : [...(txs || [])]).map(String)) {
    if (!/^\d{6,20}$/.test(t)) continue;
    if (douteEnvoi({ limite: limiteExpedition(ventesTx[t] || null, bordsTx[t] || null, maintenant), vintedLuAt: luVintedDe(capListe[t], capsTxn.get(t)), maintenant })) out.add(t);
  }
  return out;
}
// Les heures de lecture de chaque transaction (la plus fraîche), depuis les lignes `harvest_*_txn_*` projetées (`tx`, `cap`).
export function capsDesTxn(etats) {
  const caps = new Map();
  for (const r of (Array.isArray(etats) ? etats : [])) { const t = String((r && r.tx) || ''); const c = Date.parse((r && r.cap) || ''); if (t && Number.isFinite(c) && !(caps.get(t) >= c)) caps.set(t, c); }
  return caps;
}
