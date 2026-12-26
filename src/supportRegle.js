// ═══════════════════════════════════════════════════════════════════════════
// LE SUPPORT, SUITE (24 déc., propositions 55-59, 75, 100 validées par Julien)
// LA RÈGLE, UNE POUR L'APP ET LE SERVEUR (api/_lib/support-plus.js, api/_lib/boite-idees.js)
// ═══════════════════════════════════════════════════════════════════════════
// 55 · la réponse du support se lit dans VRM (« Mes demandes ») ;
// 56 · le délai de réponse est dit avant l'envoi et dans l'accusé ;
// 58 · les réponses types de Julien (leurs textes : clés `sup.rt.*`, src/i18n) ;
// 75 · l'accès du support en LECTURE SEULE : 30 min, sur l'accord du client, journalisé, révocable ;
// 100 · la boîte à idées où les clients votent.
// Aucun import Node ici : l'app importe ce fichier.
// ═══════════════════════════════════════════════════════════════════════════
import { masquer, masquerPseudos } from '../api/_lib/signalement.js';

// ── 56 · LE DÉLAI DE RÉPONSE ─────────────────────────────────────────────────
// Annoncé : 24 h en semaine, 48 h si la demande part un samedi ou un dimanche (heure de Paris).
export const DELAI_SEMAINE_H = 24;
export const DELAI_WEEKEND_H = 48;
const jourParis = (t) => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short' }).format(new Date(t)); } catch (_) { return new Date(t).toUTCString().slice(0, 3); } };
export function delaiReponse(at = Date.now()) {
  const t = typeof at === 'number' ? at : Date.parse(String(at || ''));
  if (!Number.isFinite(t)) return null;
  const heures = /^(Sat|Sun)/.test(jourParis(t)) ? DELAI_WEEKEND_H : DELAI_SEMAINE_H;
  return { heures, avant: new Date(t + heures * 3600e3).toISOString() };
}

// ── 55 · LA RÉPONSE ─────────────────────────────────────────────────────────
export const PREFIXE_REPONSE = 'aide_reponse_';
export const REPONSE_MAX = 3000;
export const REPONSES_PAR_FIL = 20;
// La réponse de Julien n'est PAS masquée (c'est lui qui écrit au client), seulement nettoyée et bornée.
export function normaliserReponse(t) {
  const s = String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, REPONSE_MAX);
  return s.length >= 2 ? s : null;
}

// ── 58 · LES RÉPONSES TYPES (les textes : `sup.rt.<id>.titre` / `sup.rt.<id>.texte`) ──
export const REPONSES_TYPES = ['extension', 'session', 'offre', 'remboursement', 'numero', 'merci'];

// ── 75 · L'ACCÈS DU SUPPORT EN LECTURE SEULE ────────────────────────────────
export const ID_ACCES = 'support_acces';
export const DUREE_ACCES_MS = 30 * 60 * 1000;
export const JOURNAL_MAX = 200;
// Ce que l'accès ne lit JAMAIS en entier : les lignes lourdes (§4.4 : PDF, captures, commandes, l'état `main`),
// et ses propres lignes de support.
export const LIGNE_LOURDE = /^(main$|label_|aide_capture_|bordereau|pdf|transactions?|commandes?|support_acces$)/i;
export const TAILLE_LIGNE_MAX = 512 * 1024;
// ⚠️ (24 déc., revue sécurité) Ce que l'accès ne lit NI ne liste JAMAIS : les lignes que la base cache au navigateur du
// client LUI-MÊME (migration 058 : `ebay_tokens*` — son refresh_token eBay, 18 mois de droit de vendre en son nom, et son
// jeton d'accès). « Ce que le client voit » ne va jamais au-delà de ce que SA session lirait. La clé de service, elle, les lit :
// le refus est donc ICI, avant toute lecture (insensible à la casse : jamais un contournement par l'orthographe).
export const LIGNE_SECRETE = /^ebay_tokens/i;
export const QUOI_JOURNAL = ['ouvert', 'ferme', 'liste', 'ligne'];
// L'accès est ouvert si : posé par le serveur (sceau vérifié ailleurs), commencé, pas fini, pas fermé.
export function accesOuvert(d, maintenant = Date.now()) {
  if (!d || typeof d !== 'object') return false;
  const debut = Date.parse(d.ouvertLe || ''), fin = Date.parse(d.finLe || '');
  if (!Number.isFinite(debut) || !Number.isFinite(fin)) return false;
  if (fin - debut > DUREE_ACCES_MS || fin <= debut) return false;
  if (d.fermeLe && Date.parse(d.fermeLe) <= maintenant) return false;
  return debut <= maintenant && maintenant < fin;
}
export const journalPropre = (j) => (Array.isArray(j) ? j : [])
  .filter((e) => e && QUOI_JOURNAL.includes(e.quoi) && Number.isFinite(Date.parse(e.at || '')))
  .map((e) => ({ at: new Date(Date.parse(e.at)).toISOString(), quoi: e.quoi, ...(e.id && /^[a-z0-9_.:-]{1,120}$/i.test(String(e.id)) ? { id: String(e.id) } : {}) }))
  .slice(-JOURNAL_MAX);

// ── 100 · LA BOÎTE À IDÉES ──────────────────────────────────────────────────
export const ID_IDEES = 'boite_idees';
export const IDEE_MIN = 4;
export const IDEE_MAX = 280;
export const IDEES_PAR_JOUR = 3;
export const IDEES_MAX = 300;
export const STATUTS_IDEE = ['', 'prevue', 'faite', 'non'];
// Le texte d'une idée est MASQUÉ comme une demande d'aide (montants, e-mails, pseudos, longs numéros).
export function normaliserIdee(t) {
  const s = masquerPseudos(masquer(String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' '))).replace(/\s+/g, ' ').trim().slice(0, IDEE_MAX);
  return s.length >= IDEE_MIN ? s : null;
}
// Ce qu'un client voit d'une idée : jamais qui l'a proposée ni qui a voté.
export function ideePublique(i, moi) {
  const votes = Array.isArray(i.votes) ? i.votes : [];
  return { id: i.id, texte: i.texte, at: i.at, statut: STATUTS_IDEE.includes(i.statut) ? i.statut : '', votes: votes.length, jaiVote: !!moi && votes.includes(moi), mienne: !!moi && i.de === moi };
}
export const trierIdees = (l) => [...l].sort((a, b) => (b.votes - a.votes) || String(b.at).localeCompare(String(a.at)));
