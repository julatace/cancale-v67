// api/_lib/statuts-regle.js — ⚠️ NE PAS MODIFIER À LA MAIN.
// Copie EXACTE, déclaration par déclaration, des règles de src/App.jsx : « pas une vente »
// (`PAS_UNE_VENTE`, `venteVivante`, bloc <preuve-vente-regle>), « à expédier » (`aExpedier` et le
// détail de transaction plus frais) et « au point relais » (`isAtRelayStatus`). Refabriquée par
// `node scripts/_recopie-statuts-serveur.cjs --recopie` ; ce script, sans argument, exige qu'elle
// soit identique (lancé par scripts/audit-statuts-serveur.cjs, qui l'EXÉCUTE aussi).
/* eslint-disable */
import { statutFr } from '../../src/statutVinted.js';   // la règle des statuts en toute langue, importée telle quelle
// <copie>
const PAS_UNE_VENTE = /annul|cancel|refus|rembours|retour|suspend|[ée]chou|[ée]chec\s+du\s+paiement/i;
function venteVivante(o) {
  if (!o || o.transaction_id == null) return false;
  if (PAS_UNE_VENTE.test(String(o.status || ''))) return false;
  return String(o.transaction_user_status || '') !== 'failed';
}
const isAtRelayStatus = (s) => !!(s) && !/livr[ée]\s+(?:chez|à\s+(?:ton|votre|son)\s+domicile|à\s+domicile)/i.test(s) && !/finalis|termin|annul|rembours|retour|cancel|refund/i.test(s) && ((/d[ée]pos[ée]|arriv[ée]/i.test(s) && /point\s+relais|bureau\s+de\s+poste|casier|consigne|locker|vinted\s*go|point\s+de\s+retrait/i.test(s)) || /pr[êe]t\s+à\s+[êe]tre\s+retir/i.test(s) || (/disponible|à\s+retirer|au\s+point\s+de\s+retrait/i.test(s) && /relais|bureau\s+de\s+poste|casier|consigne|point|retrait|locker|vinted\s*go/i.test(s)));
const isAwaitingShipStatus = (s) => /bordereau\s+envoy[ée]\s+au\s+vendeur|bordereau\s+d.envoi\s+command|commande\s+du\s+bordereau/i.test(s || '') || /paiement.*valid/i.test(s || '');
const needsBordereau = (status) => {
  const s = String(typeof statutFr === 'function' ? statutFr(status || '') : (status || '')).toLowerCase();   // (11 déc.) toute langue
  if (!s) return true;
  if (/annul|refus|rembours|cancel|retour|suspend/.test(s)) return false;
  // « Le paiement a échoué » : aucune paire ne part (mesuré : statut 220 en base).
  if (/paiement\s+a\s+[ée]chou|[ée]chec\s+du\s+paiement/.test(s)) return false;
  if (/finalis|termin|complet|cl[oô]tur/.test(s)) return false;            // vente finie
  // ⚠️ « BORDEREAU ENVOYÉ AU VENDEUR » N'EST PAS UN COLIS PARTI. Le test
  // « déjà expédié » ci-dessous attrape le mot « envoyé » — donc au moment
  // EXACT où Vinted te donne l'étiquette, l'app répondait « plus besoin de
  // bordereau ». Deux conséquences mesurées : le numéro de cette paire
  // retombait dans le pool alors que le carton est encore sur l'étagère
  // (deux paires dans la même boîte, §19), et le même statut valait
  // « à expédier » ailleurs dans l'app. La vente qui attend TON envoi passe
  // donc en premier.
  if (isAwaitingShipStatus(s)) return true;
  if (/exp[eé]di|envoy|transit|achemin|en route|livr|remis|r[ée]ception/.test(s)) return false; // déjà parti/arrivé
  return true;                                                              // à expédier
};
const PAS_UN_ENVOI = /annul|cancel|refus|rembours|retour|suspend|finalis|paiement\s+a\s+[ée]chou|[ée]chec\s+du\s+paiement/i;
const tusDe = (o) => String((o && o.transaction_user_status) || '').toLowerCase();
const COLIS_DEJA_BOUGE = /d[ée]pos[ée]|exp[ée]di[ée]|achemin|transit|livr[ée]e?\b|non\s+r[ée]clam|r[ée]ceptionn/i;
const SS_EXPEDIE = /d[ée]pos[ée]e?s?(?![a-zà-ÿ])|exp[ée]di[ée]e?s?(?![a-zà-ÿ])|achemin|transit|livr[ée]e?s?(?![a-zà-ÿ])|r[ée]ceptionn|(?:^|[^a-zà-ÿ])remis(?![a-zà-ÿ])/i;
// </copie>
// Les règles qui lisent l'état des transactions : fabriquées PAR APPEL (jamais partagées entre vendeurs).
// `etats` : lignes { tx, s, ss, su, cap } (projection `meta->>` des `harvest_*_txn_*`) ; absent ou `null`
// (« pas su ») ⇒ table vide : rien n'est caché de plus qu'avant. `listesLues` : { '<uid>_orders_sold': ms }.
export function reglesColis({ etats = null, listesLues = null } = {}) {
  const TXN_ETATS = new Map();
  const _harvestSeen = listesLues && typeof listesLues === 'object' ? listesLues : {};
  const toucherMemoire = () => {};
// <copie-etat>
const noterEtatsTxn = (rows) => { let change = false; for (const r of (rows || [])) if (r && r.tx && r.s != null && isFinite(Number(r.s))) { const k = String(r.tx), n = { s: Number(r.s), ss: String(r.ss || ''), su: r.su || null, cap: r.cap || null, ...(r.litige === 'conversation' ? { litige: 'conversation', litigeAt: Number.isFinite(Number(r.litigeAt)) ? Number(r.litigeAt) : null } : {}) }; const a = TXN_ETATS.get(k); if (!a || a.s !== n.s || a.ss !== n.ss || a.su !== n.su || a.cap !== n.cap || a.litigeAt !== n.litigeAt) { TXN_ETATS.set(k, n); change = true; } } if (change) toucherMemoire(); };
const etatTxn = (tx) => (tx == null ? null : TXN_ETATS.get(String(tx)) || null);
const txnBloqueEnvoi = (tx) => { const e = etatTxn(tx); return !!(e && (e.s === 220 || e.s >= 430)); };
const txnPartiPlusFrais = (tx, o = null) => {
  const e = etatTxn(tx);
  if (!e || !e.ss || !SS_EXPEDIE.test(e.ss)) return false;
  const lu = Date.parse(String(e.cap || ''));
  if (!Number.isFinite(lu)) return false;                          // une lecture non datée ne tranche rien
  // (28 déc., matrice des états — la vente en litige de Julien) UN COLIS PARTI NE REVIENT PAS « À ENVOYER ». Mesuré : la liste
  // des ventes garde une copie FIGÉE « Bordereau envoyé au vendeur » même relue après (elle « gagnait » par son heure) ; le
  // panneau de l'extension (<commande-etat-regle> `cmdFusion` : un état ne recule jamais) la mettait déjà en route. Une
  // expédition relue et DATÉE qui dit le colis déposé, expédié ou livré le sort d'« À expédier », quelle que soit l'heure de la
  // liste — la même réponse dans l'app, le widget, les rappels et le panneau. `o` reste lu par les appelants (inchangés).
  return true;
};
const aExpedier = (o) => {
  if (!o) return false;
  const s = String(typeof statutFr === 'function' ? statutFr(o.status || '') : (o.status || ''));   // (11 déc.) toute langue
  if (PAS_UN_ENVOI.test(s)) return false;
  // Le détail de la transaction, plus frais que la liste (litige, retour,
  // suspension, annulation, finalisée) : jamais un colis à poster.
  if (o.transaction_id != null && txnBloqueEnvoi(o.transaction_id)) return false;
  // (7 déc., capture de Julien : une paire expédiée depuis longtemps encore « à envoyer · 4 j de retard ») Le DÉTAIL relu
  // dit le colis PARTI et il est PLUS FRAIS que la liste (`txnPartiPlusFrais`) : l'état le plus frais gagne (§5).
  if (o.transaction_id != null && txnPartiPlusFrais(o.transaction_id, o)) return false;
  const t = tusDe(o);
  if (t === 'needs_action') return !COLIS_DEJA_BOUGE.test(s);
  if (t === 'waiting' || t === 'completed' || t === 'failed') return false;
  return needsBordereau(s);
};
// </copie-etat>
  if (Array.isArray(etats)) noterEtatsTxn(etats);
  return { aExpedier, txnBloqueEnvoi, txnPartiPlusFrais, etatTxn };
}
export { PAS_UNE_VENTE, venteVivante, isAtRelayStatus, isAwaitingShipStatus, needsBordereau, PAS_UN_ENVOI, COLIS_DEJA_BOUGE };
