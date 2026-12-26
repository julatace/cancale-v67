// ═══════════════════════════════════════════════════════════════════════════
// LES GRATUITS LÉGERS, L'OFFRE À 10 € RÉDUITE, LES PLAFONDS PAR PLAN (22 déc. 2026) — LA RÈGLE, pure
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.), pour couper le coût des comptes gratuits (le plus gros poste du serveur) :
//   1) GRATUIT : ses annonces ACTUELLES seulement ; AUCUN historique (ni ventes passées, ni achats, ni transactions) ;
//      AUCUNE capture en continu : une lecture ponctuelle quand il OUVRE l'app (ou le panneau de l'extension), rien en
//      tâche de fond ; aucune IA ; données EFFACÉES après 3 mois sans utilisation (e-mail 14 jours avant), jamais pour un
//      compte qui a payé un jour — tâche ÉCRITE, ÉTEINTE (réglage serveur `effacement_gratuits`, mode « simulation »).
//   2) EXTENSION 10 € : l'extension (Vinted) + la base de l'app (bordereaux, ventes SANS totaux, annonces, colis et
//      codes de retrait) ; ni stock, ni fiche acheteurs, ni compta, ni totaux, ni Leboncoin / Vestiaire / eBay, ni IA.
//      Sa capture est réduite à ce que ces écrans affichent.
//   3) Des PLAFONDS serveur par plan (écritures par heure, taille d'une ligne) ; au-delà, refus PROPRE et DIT, jamais de
//      perte de données (la ligne d'avant reste, l'extension garde la sienne et la relit chez Vinted).
//
// QUI LA LIT : la route `lignes-geste` (api/_lib/lignes-geste.js : ce qu'un Gratuit ou un 10 € range, par le serveur),
// la route `lecture-ponctuelle` (api/_lib/lecture-ponctuelle.js : la fenêtre ouverte à l'ouverture), le cron du matin
// (api/ship-reminders.js → api/_lib/effacement-gratuits.js), la migration 068 (mêmes nombres, recopiés et vérifiés par
// scripts/audit-gratuits-legers.cjs). Pure : aucune lecture, aucune écriture.
// ⚠️ « PAS SU » NE PERD RIEN ET N'EFFACE RIEN : une fenêtre pas lue (table absente) ⇒ la ligne passe comme avant ;
//    un compte dont une seule lecture manque ⇒ jamais prévenu, jamais effacé.
// ═══════════════════════════════════════════════════════════════════════════
import { PLAN_GRATUIT, PLAN_EXTENSION } from './plan-regle.js';

const MO = 1024 * 1024;
const JOUR_MS = 86400000;

// ── 1. CE QUE CHAQUE PLAN RANGE PAR LE SERVEUR (familles de api/_lib/lignes-geste.js `FAMILLES_GESTE`) ──────────────
// Gratuit : le TRAVAIL de ses gestes sous quota (coffre et brouillon d'une republication, ce que relit la file des
// messages aux favoris pour ne jamais écrire deux fois à la même personne), ses annonces ACTUELLES (`listings`, dans la
// famille « favoris »), sa présence, le bordereau d'une vente à envoyer (obligation d'envoi). JAMAIS : la liste des ventes, les achats.
// Extension : la même chose + ce que ses écrans montrent : ventes (liste et détail vendeur), bordereaux, colis achetés
// (codes de retrait). Jamais Leboncoin, Vestiaire, eBay, `main`, la compta, la fiche acheteurs (aucune famille ne les porte).
// ⚠️ (passation du 22 déc. matin : « Gratuit… ventes gardées » ; Julien le soir : « aucun historique, ni ventes passées »)
// Les deux tiennent ainsi : un Gratuit garde ses NOUVELLES ventes — le détail d'une vente (`vente`, Vinted dit qu'il est
// le VENDEUR) dont la date (paiement ou dernier état) a moins de `JOURS_VENTE_RECENTE` jours — mais jamais la LISTE de ses
// ventes (`ventes`, tout son historique), ni un achat. Date absente ⇒ refusée (pas su ⇒ pas d'historique).
export const JOURS_VENTE_RECENTE = 30;
export function venteRecente(data, maintenant = Date.now()) {
  const t = data && data.payload && typeof data.payload === 'object' ? data.payload.transaction : null;
  if (!t || typeof t !== 'object') return false;
  const d = Math.max(...[t.debit_processed_at, t.status_updated_at].map((x) => Date.parse(x || '')).filter(Number.isFinite), -Infinity);
  return Number.isFinite(d) && maintenant - d <= JOURS_VENTE_RECENTE * JOUR_MS && d <= maintenant + JOUR_MS;
}
export const FAMILLES_PLAN = Object.freeze({
  // (22 déc., QA D2/D4 de main) Le BORDEREAU est une obligation d'envoi : rangé pour toutes les offres, Gratuit compris.
  [PLAN_GRATUIT]: Object.freeze(['coffre', 'brouillon', 'repub-trace', 'categorie', 'favoris', 'conversation', 'favoris-reglages', 'presence', 'vente', 'bordereau']),
  // (23 déc., « À distance est inclus à 9,99 €, pas au Gratuit ») + 'commande' (`cmd_dist_*`, api/_lib/lignes-geste.js).
  [PLAN_EXTENSION]: Object.freeze(['coffre', 'brouillon', 'repub-trace', 'categorie', 'favoris', 'conversation', 'favoris-reglages', 'presence', 'ventes', 'vente', 'bordereau', 'achats', 'achat', 'commande']),
});
// Les familles d'HISTORIQUE (jamais pour un Gratuit) : `audit-gratuits-legers` vérifie qu'aucune n'est dans sa liste.
export const FAMILLES_HISTORIQUE = Object.freeze(['ventes', 'achats', 'achat']);
// `data`, `maintenant` : pour la vente du Gratuit (récente seulement).
export function famillePermise(plan, famille, data, maintenant = Date.now()) {
  if (!(FAMILLES_PLAN[plan] && FAMILLES_PLAN[plan].includes(famille))) return false;
  if (plan === PLAN_GRATUIT && famille === 'vente') return venteRecente(data, maintenant);
  return true;
}

// ── 2. LA LECTURE PONCTUELLE DU GRATUIT ───────────────────────────────────────────────────────────────────────────
// Ouvrir l'app (ou le panneau de l'extension) ouvre une FENÊTRE de 10 min, rangée par le serveur
// (`vrm_ouverture_noter`, migration 068). Une famille de LECTURE (annonces, favoris, conversations) n'est rangée que
// pendant la fenêtre : la même lecture faite en tâche de fond est refusée, dite (`hors-fenetre`), rien n'est perdu (les
// lignes d'avant restent ; Vinted garde l'original). Les lignes d'un GESTE en cours (coffre, brouillon, trace, catégorie,
// réglages, présence) passent toujours : une republication lancée ne reste jamais à moitié faite.
export const FENETRE_LECTURE_MS = 10 * 60000;
// Une ouverture ne rouvre pas une fenêtre plus d'une fois par 5 min (deux onglets, un rechargement : une seule).
export const OUVERTURE_ESPACEMENT_MS = 5 * 60000;
export const FAMILLES_FENETRE = Object.freeze(['favoris', 'conversation']);
// `fenetreJusqua` : ms, `null` (jamais ouverte / fermée), `undefined` (PAS SU : table absente, base muette ⇒ comme avant).
export function decisionFenetre({ plan, famille, fenetreJusqua, maintenant = Date.now() }) {
  if (plan !== PLAN_GRATUIT || !FAMILLES_FENETRE.includes(famille)) return { ok: true, raison: null };
  if (fenetreJusqua === undefined) return { ok: true, raison: 'pas-su' };
  const f = Number(fenetreJusqua);
  return Number.isFinite(f) && f > maintenant ? { ok: true, raison: null } : { ok: false, raison: 'hors-fenetre' };
}

// ── 3. LES PLAFONDS PAR PLAN ─────────────────────────────────────────────────────────────────────────────────────
// `ecrituresHeure` : lignes rangées par heure glissante (compteur en base, `vrm_ecritures_prendre`, migration 068 ;
// sans elle, le débit en mémoire de la route reste). `octetsLigne` : taille d'UNE ligne (JSON). `lignesEnvoi`,
// `octetsEnvoi` : un envoi. Mesuré le 22 déc. (lecture seule) : la plus grosse ligne d'annonces fait 354 Ko pour 425
// annonces (~830 o par annonce) ⇒ 2 Mo ≈ 2 400 annonces au Gratuit, 4 Mo ≈ 4 800 à 10 €, 16 Mo ≈ 19 000 aux payants :
// la ligne d'annonces n'a PAS besoin d'être découpée pour tenir ces plafonds (docs/passation/2026-12-22-gratuits-legers.md).
// Le propriétaire de l'installation n'a aucun plafond. Écritures mesurées chez Julien : ~4 100 par jour depuis son
// navigateur (≈ 170/h en moyenne, pointes sous 1 000/h) ⇒ 3 000/h ne gêne aucun vrai vendeur.
export const PLAFONDS_PLAN = Object.freeze({
  [PLAN_GRATUIT]: Object.freeze({ ecrituresHeure: 120, octetsLigne: 2 * MO, lignesEnvoi: 40, octetsEnvoi: 4 * MO }),
  [PLAN_EXTENSION]: Object.freeze({ ecrituresHeure: 600, octetsLigne: 4 * MO, lignesEnvoi: 40, octetsEnvoi: 4 * MO }),
  payant: Object.freeze({ ecrituresHeure: 3000, octetsLigne: 16 * MO, lignesEnvoi: 200, octetsEnvoi: 32 * MO }),
});
export const plafondsDuPlan = (plan) => PLAFONDS_PLAN[plan] || PLAFONDS_PLAN.payant;
export const tailleLigne = (data) => { try { return Buffer.byteLength(JSON.stringify(data === undefined ? null : data)); } catch (_) { return Infinity; } };
// Une ligne trop grosse : refusée, DITE (`trop-gros`), jamais tronquée (une liste coupée écraserait une liste complète,
// CLAUDE.md §4.2).
export const ligneTropGrosse = (plan, data) => !(tailleLigne(data) <= plafondsDuPlan(plan).octetsLigne);
// Le compteur d'écritures : `n` = ce que rend `vrm_ecritures_prendre` (le nouveau total, -1 au plafond, `undefined` pas su).
export function decisionEcritures(n) {
  if (n === undefined || n === null) return { ok: true, raison: 'pas-su' };
  return Number(n) < 0 ? { ok: false, raison: 'plafond-heure' } : { ok: true, raison: null };
}

// ── 4. L'EFFACEMENT DES GRATUITS INACTIFS (ÉCRIT, ÉTEINT) ────────────────────────────────────────────────────────────
export const JOURS_INACTIVITE = 90;          // « 3 mois sans utilisation »
export const JOURS_PREVENANCE = 14;          // l'e-mail part 14 jours avant
export const MAX_PREVENUS_PASSAGE = 20;
export const MAX_EFFACES_PASSAGE = 5;
// Le réglage serveur (`vrm_reglages.effacement_gratuits`, migration 068 : '0' à la pose) : '1' ⇒ réel, 'simulation' ⇒
// compte seulement, tout le reste (absent, illisible) ⇒ éteint. La fonction SQL `vrm_effacer_gratuit` relit elle-même
// le réglage : un appel en mode éteint ou simulation n'efface RIEN, même si ce code se trompait.
export function modeEffacement(valeur) {
  const v = String(valeur == null ? '' : valeur).trim();
  return v === '1' ? 'reel' : v === 'simulation' ? 'simulation' : 'eteint';
}
// JAMAIS PAYÉ : chaque lecture doit être SÛRE. `ligneAbonnement` : `null` = lue, aucune ligne (un compte qui a eu un
// jour un abonnement Stripe a une ligne, quel que soit son statut) ; `essai` et `lancement` : `null` = aucun ;
// `equipe` : `false` = membre de personne ; `proprietaire` : `false`. Tout `undefined` (pas lu) ⇒ false (on n'efface pas).
// Un essai sans carte n'est pas un paiement, mais on l'écarte aussi : la règle préfère garder.
export function jamaisPaye({ ligneAbonnement, essai, lancement, equipe, proprietaire }) {
  return ligneAbonnement === null && essai === null && lancement === null && equipe === false && proprietaire === false;
}
// La dernière utilisation : la plus récente de ses ouvertures (rangées par la route) et de sa dernière connexion
// (Supabase). Aucune des deux lue ⇒ `null` (pas su ⇒ jamais effacé).
export function derniereActivite(...dates) {
  const ts = dates.map((d) => (typeof d === 'number' ? d : Date.parse(d || ''))).filter((t) => Number.isFinite(t) && t > 0);
  return ts.length ? Math.max(...ts) : null;
}
// L'étape d'un compte : 'prevenir' · 'effacer' · null. `prevenuLe` : la date de l'e-mail (ms) ; un e-mail d'AVANT sa
// dernière activité ne compte plus (il est revenu : tout repart de zéro).
export function etapeEffacement({ jamaisPaye: jp, derniere, prevenuLe = null, maintenant = Date.now() }) {
  if (jp !== true || !Number.isFinite(derniere)) return null;
  const inactifJ = (maintenant - derniere) / JOUR_MS;
  const prev = Number.isFinite(prevenuLe) && prevenuLe > derniere ? prevenuLe : null;
  if (prev === null) return inactifJ >= JOURS_INACTIVITE - JOURS_PREVENANCE ? 'prevenir' : null;
  if (inactifJ >= JOURS_INACTIVITE && (maintenant - prev) / JOUR_MS >= JOURS_PREVENANCE) return 'effacer';
  return null;
}
// Les clés de `main` qui portent ses NUMÉROS DE RANGEMENT (écrits sur des cartons réels, jamais réattribués, CLAUDE.md
// §5) : gardées à part avant l'effacement (table `numeros_gardes`), rendues à son retour (`vrm_ouverture_noter`).
export const CLES_NUMEROS = Object.freeze(['vinted_used_numeros', 'vinted_annonce_numeros', 'vrm_numerotation']);
