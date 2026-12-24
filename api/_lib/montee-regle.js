// api/_lib/montee-regle.js (les règles pures ; les lectures et les routes : api/_lib/montee-offre.js)
// ════════════════════════════════════════════════════════════════════════════
// MONTER, DESCENDRE, RESTER — L'ESSAI DE L'OFFRE DU DESSUS ET LA PROLONGATION D'UN ESSAI (24 déc. 2026, propositions 60,
// 61, 62, 81 et 84, validées par Julien le 24 déc. : « un essai de 3 jours sur l'offre du dessus, une seule fois par
// abonné, oui » ; « fais tout »). Récit : docs/passation/2026-12-24-abonnement-montee.md.
// ════════════════════════════════════════════════════════════════════════════
// LES RÈGLES (une par notion, l'app en importe les parties pures) :
//   · L'OFFRE DU DESSUS / DU DESSOUS : par le RANG d'api/_lib/changement-offre.js (`RANG_OFFRE`), jamais par le prix
//     affiché. Une offre fermée (prix pas posé, « Bientôt ») n'est jamais proposée : `ouvertes` vient du serveur.
//   · L'ESSAI DE L'OFFRE DU DESSUS (62) : un abonné qui PAIE (statut `active` — ni essai, ni impayé, ni pause), une
//     seule fois par compte VRM, 3 jours (ESSAI_JOURS, api/_lib/essai-regle.js). Rien n'est prélevé de plus, l'abonnement
//     Stripe ne bouge pas : pendant l'essai, `planServeur` rend l'offre essayée ; à la fin, retour SEUL à l'offre payée.
//     « Une fois » est tenu par la base : une clé `dessus:<owner>` dans `essais_gratuits` (022, clé de service seule,
//     clé primaire ⇒ jamais deux), posée AVANT d'ouvrir ; la base ne la confirme pas ⇒ rien n'est ouvert.
//     L'IA en ligne n'est pas donnée pendant cet essai (api/_lib/ia-en-ligne.js lit l'offre PAYÉE de la ligne).
//   · LA PROLONGATION D'UN ESSAI (84) : l'essai sans carte, UNE fois par compte, +3 jours, seulement si l'extension n'a
//     encore RIEN lu pour ce compte (aucune ligne `harvest_*` — lecture ratée ⇒ « pas su » ⇒ rien), et dans les
//     dernières 24 h de l'essai. La base borne l'essai à 3 jours (068/069) : la prolongation n'existe qu'avec la
//     migration 080 (table `essais_prolonges`, `vrm_acces_pour` qui l'ajoute). Table absente ⇒ `undefined` ⇒ jamais
//     proposée (« pas su » ne vaut pas « oui »).
//   · L'ANNUEL (81) : proposé à un abonné au mois après DEUX factures payées (montant > 0), une seule fois (l'app garde
//     « déjà proposé »), et seulement si l'annuel de SON offre est ouvert.
// ⚠️ Aucun prix Stripe n'est créé, aucun argent ne bouge : la descente passe par `changer-plan` (api/_lib/changement-offre.js).
// JS pur, sans lecture : l'app (Vite) et le serveur l'importent tels quels.
// ════════════════════════════════════════════════════════════════════════════
import { RANG_OFFRE } from './changement-offre.js';
import { ESSAI_JOURS } from './essai-regle.js';

const JOUR = 86400e3;
export const OFFRES_ECHELLE = Object.freeze(['extension', 'pro', 'illimite']);
export const CLE_DESSUS = (owner) => `dessus:${String(owner || '').toLowerCase()}`;
export const PROLONGATION_JOURS = 3;
export const FENETRE_PROLONGATION_MS = JOUR;   // les dernières 24 h de l'essai

// L'offre juste au-dessus (ou au-dessous) de `plan` parmi celles OUVERTES (`ouvertes` : liste d'ids) ; null sinon.
export function offreVoisine(plan, ouvertes, sens) {
  const r = RANG_OFFRE[plan];
  if (r == null || !Array.isArray(ouvertes)) return null;
  const candidates = OFFRES_ECHELLE.filter((k) => ouvertes.includes(k) && (sens === 'dessus' ? RANG_OFFRE[k] > r : RANG_OFFRE[k] < r));
  if (!candidates.length) return null;
  candidates.sort((a, b) => (sens === 'dessus' ? RANG_OFFRE[a] - RANG_OFFRE[b] : RANG_OFFRE[b] - RANG_OFFRE[a]));
  return candidates[0];
}
export const offreDessus = (plan, ouvertes) => offreVoisine(plan, ouvertes, 'dessus');
export const offreDessous = (plan, ouvertes) => offreVoisine(plan, ouvertes, 'dessous');

// L'essai du dessus lu : { plan, debut, fin } (ISO) — `fin` = début + ESSAI_JOURS, jamais lue d'ailleurs.
export function essaiDessusDeLigne(l) {
  if (!l || typeof l !== 'object') return null;
  const m = /^dessus:(pro|illimite)$/.exec(String(l.abonnement_stripe || ''));
  const d = Date.parse(l.cree || '');
  if (!m || !Number.isFinite(d)) return null;
  return { plan: m[1], debut: new Date(d).toISOString(), fin: new Date(d + ESSAI_JOURS * JOUR).toISOString() };
}
export function essaiDessusEnCours(ed, maintenant = Date.now()) {
  if (!ed || !OFFRES_ECHELLE.includes(ed.plan)) return false;
  const d = Date.parse(ed.debut || ''), f = Date.parse(ed.fin || '');
  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant && maintenant < f && f - d <= ESSAI_JOURS * JOUR;
}
// Le plan pendant l'essai du dessus : seulement un abonnement PAYÉ (`active`) et seulement VERS LE HAUT.
export function planAvecEssaiDessus(plan, statut, ed, maintenant = Date.now()) {
  if (String(statut || '') !== 'active' || !essaiDessusEnCours(ed, maintenant)) return plan;
  const ra = RANG_OFFRE[plan], re = RANG_OFFRE[ed.plan];
  return ra != null && re != null && re > ra ? ed.plan : plan;
}

// Peut-il commencer l'essai du dessus ? { ok, plan, raison }. `ed` : l'essai du dessus déjà lu (null = aucun,
// undefined = pas su). `ouvertes` : les offres ouvertes aux clients.
export function essaiDessusPossible({ proprietaire = false, statut, plan, ed, ouvertes } = {}) {
  if (proprietaire) return { ok: false, raison: 'proprietaire' };
  if (statut === undefined || ed === undefined) return { ok: false, raison: 'pas-su' };
  if (String(statut || '') !== 'active') return { ok: false, raison: 'pas-abonne' };
  if (ed) return { ok: false, raison: 'essai-utilise' };
  const cible = offreDessus(plan, ouvertes);
  if (!cible) return { ok: false, raison: 'aucune' };
  return { ok: true, plan: cible };
}

// La prolongation d'un essai sans carte : { ok, raison, fin }. `essai` : { debut, fin } lu (fin SANS prolongation) ;
// `prolonge` : true / false / undefined (pas su, 080 absente) ; `aLu` : true / false / undefined (pas su).
export function prolongationPossible({ essai, prolonge, aLu, abonne = false, maintenant = Date.now() } = {}) {
  if (abonne) return { ok: false, raison: 'abonne' };
  const d = Date.parse((essai && essai.debut) || ''), f = Date.parse((essai && essai.fin) || '');
  if (!Number.isFinite(d) || !Number.isFinite(f)) return { ok: false, raison: 'sans-essai' };
  if (prolonge === undefined) return { ok: false, raison: 'pas-ouvert' };
  if (prolonge === true) return { ok: false, raison: 'deja-prolonge' };
  if (!(maintenant < f)) return { ok: false, raison: 'fini' };
  if (f - maintenant > FENETRE_PROLONGATION_MS) return { ok: false, raison: 'trop-tot' };
  if (aLu === undefined) return { ok: false, raison: 'pas-su' };
  if (aLu === true) return { ok: false, raison: 'deja-lu' };
  return { ok: true, fin: new Date(f + PROLONGATION_JOURS * JOUR).toISOString() };
}
// La fin d'un essai sans carte prolongé (la même que la base : `least(fin, debut + 3 j) + 3 j`).
export function finEssaiProlonge(essai, prolonge) {
  const d = Date.parse((essai && essai.debut) || ''), f = Date.parse((essai && essai.fin) || '');
  if (!Number.isFinite(d) || !Number.isFinite(f)) return null;
  const borne = Math.min(f, d + ESSAI_JOURS * JOUR);
  return new Date(prolonge === true ? borne + PROLONGATION_JOURS * JOUR : borne).toISOString();
}

// L'annuel à proposer ? Abonné au mois, annuel de SON offre ouvert, au moins DEUX factures payées (montant > 0),
// jamais déjà proposé. `factures` : la liste lue (`null` = pas su ⇒ rien).
export function annuelAProposer({ statut, intervalle, annuelOuvert, factures, dejaPropose = false } = {}) {
  if (dejaPropose || String(statut || '') !== 'active' || intervalle !== 'month' || !annuelOuvert || !Array.isArray(factures)) return false;
  return factures.filter((f) => f && f.statut === 'paid' && Number(f.montant) > 0).length >= 2;
}

