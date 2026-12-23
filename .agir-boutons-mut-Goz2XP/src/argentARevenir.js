// ════════════════════════════════════════════════════════════════════════════
//  UN ACHAT PAS RETIRÉ : LE RETOUR, PUIS L'ARGENT QUI REVIENT (1er déc. 2026, lot achats-suivi-complet)
//  Julien : « Il y a une paire que je ne suis pas allé chercher : fais vraiment le suivi du retour, ainsi que de l'argent dont
//  je vais me faire rembourser. »
//
//  MESURÉ (lecture seule, nombres seulement) : SON cas réel est une commande que « Mes commandes » dit encore « Transaction
//  finalisée » alors que SA transaction (lue) dit « suspendue » et son expédition « Commande non réclamée - Retournée à
//  l'expéditeur.rice » ; aucun e-mail de remboursement encore. Les remboursements d'achat se PROUVENT par l'e-mail « La commande
//  … a été remboursée » rangé sous SON n° de transaction (`email_rembachat_{tx}` : montant, date ESTIMÉE d'arrivée de l'argent,
//  date de l'e-mail — 13 lignes) ; le porte-monnaie Vinted (`harvest_{uid}_billing`) n'est presque pas relevé (1 ligne en
//  août) : il ne prouve rien ici et n'est pas lu.
//
//  LA RÈGLE (une seule par notion) :
//    · « reparti chez l'expéditeur » : LA règle `etatColisNonRetire` (api/_lib/colis-non-retire.js) — statut Vinted, état de
//      SA transaction, ligne du transporteur de SON n°, e-mail « retourné » du même n° ;
//    · « remboursé » : LA règle du coût (src/coutAchatNet.js) déjà posée sur l'achat (`_rembourse`, `_rembPartiel`) ;
//    · ce qui doit revenir : ce qu'il a PAYÉ (lu, `montantCommandeLu`), moins un remboursement partiel LU ; prix pas lu ⇒ null,
//      jamais 0 — le total dit « au moins » et combien ne sont pas sus.
//  Les dates : le départ du point (la ligne du transporteur de SON n°, sinon la mise à jour de SA transaction), le
//  remboursement (l'e-mail), l'arrivée prévue de l'argent (écrite dans l'e-mail) — jamais estimées ici.
//  Module PUR, exécuté par scripts/audit-achats-suivi-complet.cjs (avec mutations).
// ════════════════════════════════════════════════════════════════════════════
import { etatColisNonRetire } from '../api/_lib/colis-non-retire.js';
import { achatAnnule } from './registres.js';

const str = (v) => (v == null ? '' : String(v));
const ms = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null; const t = Date.parse(String(v)); return Number.isFinite(t) && t > 0 ? t : null; };
const cents = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 100));
const jour = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : null);

// o : l'achat de `buysBase` (porte `_rembourse`, `_rembPartiel`, `_statutLu`) ;
// txn : l'état lu de SA transaction { s, ss, su } ou null ; transporteur : la ligne `transp_` de SON n° ou null ;
// emailRetour : un e-mail « retourné » du MÊME n° ; remb : l'e-mail de remboursement { montant, estime, at } ou null ;
// paye : ce qu'il a payé (€) ou null.
// Rend null (pas reparti) ou { tx, etat: 'retourne' | 'partiel' | 'rembourse', preuve, payeC, rembourse: { c, at, estime },
// retourAt, attenduC } — montants en CENTIMES (null = pas su).
// prouve : la preuve d'un départ déjà trouvée par identité par la règle des retraits de l'app ('transporteur' | 'email' | 'vinted' | '').
// (14 déc., Julien : « si c'est marqué remboursé tu les classes dans achat annulé ») UN ACHAT REMBOURSÉ, UNE RÈGLE : prouvé par la
// règle du coût (`_rembourse` : l'e-mail « … a été remboursée » au même n°, la transaction annulée lue) ou par LA règle d'un achat
// annulé (`achatAnnule` : « Remboursement validé », « Canceled. Refund processed. », le champ machine `failed`). Lue par
// `suiviRetourAchat` ET par « Argent à vérifier » (src/ecrans/Comptabilite.jsx) : un remboursé n'est plus « à vérifier », il est
// dans les Annulés. Jamais deviné : rien de lu ⇒ false (il reste « à vérifier »).
export const achatRembourse = (o) => !!(o && (o._rembourse || achatAnnule(o)));

export function suiviRetourAchat(o, { txn = null, transporteur = null, emailRetour = false, remb = null, paye = null, prouve = '' } = {}) {
  if (!o || o.transaction_id == null) return null;
  // Remboursé : prouvé par la règle du coût (`_rembourse`) OU par le statut Vinted lui-même (« Remboursement validé », annulée).
  // (10 déc.) LA règle d'un achat annulé (src/registres.js `achatAnnule`) : Vinted en anglais (« Canceled. Refund processed. ») et le
  // champ machine `failed` (mesurés : 774 sur 774 annulés ou remboursés) — un achat annulé est remboursé, jamais « à revenir ».
  const remboursement = achatRembourse(o) ? 'rembourse' : null;
  const e = etatColisNonRetire({ statut: str(o._statutLu || o.status), etat: txn, transporteur, emailRetour: emailRetour === true, remboursement, prouve });
  if (!e || (e.etat !== 'retourne' && e.etat !== 'rembourse')) return null;
  const payeC = cents(paye);
  const r = remb && typeof remb === 'object' ? remb : null;
  const montantLuC = r ? cents(r.montant) : null;
  const partiel = !!(o._rembPartiel && cents(o._rembPartiel.montant) != null);
  const etat = e.etat === 'rembourse' ? 'rembourse' : partiel ? 'partiel' : 'retourne';
  const rembC = etat === 'rembourse' ? (montantLuC ?? cents(o._rembourse && o._rembourse.montant) ?? payeC) : partiel ? cents(o._rembPartiel.montant) : null;
  const t = transporteur && typeof transporteur === 'object' ? transporteur : null;
  const retourAt = (t && t.etat === 'retour_expediteur' ? ms(t.etatAt) : null) ?? (txn ? ms(txn.su) : null);
  const attenduC = etat === 'rembourse' ? 0 : etat === 'partiel' ? (payeC != null && rembC != null ? Math.max(0, payeC - rembC) : null) : payeC;
  return { tx: str(o.transaction_id), etat, preuve: e.raison, payeC, rembourse: { c: rembC, at: r ? ms(r.at) : null, estime: r ? jour(r.estime) : null },
    retourAt, attenduC };
}

// Le total « Argent à revenir » d'une liste de `suiviRetourAchat` : ce qui est encore attendu (retourné, ou remboursé en
// partie), sommé sur ce qui est SU, la couverture dite ; et ce qui est revenu (remboursé) depuis `depuis` (ms).
// eurC null quand aucun montant n'est su (jamais « 0 € » pour « on ne sait pas ») ; n = 0 ⇒ rien à revenir (0 exact).
export function argentARevenir(suivis, { depuis = null } = {}) {
  const L = (Array.isArray(suivis) ? suivis : []).filter(Boolean);
  const attente = L.filter((x) => x.etat === 'retourne' || x.etat === 'partiel');
  const connus = attente.filter((x) => x.attenduC != null);
  const revenus = L.filter((x) => x.etat === 'rembourse' && (depuis == null || (x.rembourse.at != null ? x.rembourse.at >= depuis : x.retourAt != null && x.retourAt >= depuis)));
  const revConnus = revenus.filter((x) => x.rembourse.c != null);
  return {
    n: attente.length,
    eurC: attente.length === 0 ? 0 : connus.length ? connus.reduce((t, x) => t + x.attenduC, 0) : null,
    connus: connus.length,
    pasSu: attente.length - connus.length,
    revenus: { n: revenus.length, eurC: revenus.length === 0 ? 0 : revConnus.length ? revConnus.reduce((t, x) => t + x.rembourse.c, 0) : null, pasSu: revenus.length - revConnus.length },
  };
}

// Ce que l'écran Achats publie pour Argent (sur cet appareil, de CE compte VRM) : le total seul, aucun titre ni n°.
export const CLE_PUB_A_REVENIR = 'vrm_argent_a_revenir';
export const EVT_A_REVENIR = 'vrm:argent-a-revenir';
