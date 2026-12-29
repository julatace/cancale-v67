// ── CE QUE VRM A FAIT PENDANT TON ESSAI (14 nov., idée d'accueil 145) ────────
// Dans l'app (Ma journée, en bas, et Paramètres → Compte et abonnement → Abonnement) : colis suivis,
// bordereaux imprimés, temps gagné, jours d'essai restants.
//
// ⚠️ Des chiffres PROUVÉS seulement (§5) :
//   · l'essai : `statut === 'trialing'` et `finEssai` lus du serveur (api/compte.js,
//     `abonnements` écrit par le webhook Stripe signé). (15 déc., essai de 3 jours) Le début = `debutEssai`,
//     lu chez Stripe (`trial_start` de SON abonnement) : un essai de 7 jours souscrit avant le changement garde
//     ses 7 jours. Pas lu ⇒ `debutEssaiDeduit` (api/_lib/essai-regle.js) : exact s'il reste plus de 3 jours,
//     sinon la fenêtre la plus courte (3 jours) et le bilan dit « au moins » ; rien d'autre n'est deviné.
//     Pas en essai, ou pas su ⇒ la carte n'existe pas ;
//   · bordereaux imprimés : les dates de `vinted_bords_printed` (posées au geste
//     « imprimé », par n° de transaction) comprises dans l'essai — une entrée sans date
//     lisible ne compte pas ;
//   · colis suivis : les n° de suivi DISTINCTS (normalisés) lus dans un e-mail reçu
//     pendant l'essai (`email_track_*`, `meta->>receivedAt`) ; lecture ratée ⇒ `null` (« — ») ;
//   · temps gagné : une ESTIMATION, dite comme telle, avec SA règle : les durées de
//     référence de la page d'accueil (src/accueil/tempsGagne.js, `GESTES` « bordereaux » et
//     « suivi » : sans − avec VRM, par unité), arrondie (à la minute sous 5 min, sinon à
//     5 min). Un nombre pas su n'entre pas dans le total ; il est dit « au moins ».
// JS pur : scripts/audit-accueil-reste.cjs l'exécute.
import { GESTES } from '../accueil/tempsGagne.js';
import { ESSAI_JOURS, debutEssaiDeduit, dureeEssaiLue } from '../../api/_lib/essai-regle.js';

export const DUREE_ESSAI_JOURS = ESSAI_JOURS;
const JOUR_MS = 86400000;
const geste = (id) => GESTES.find((g) => g.id === id) || { sans: 0, avec: 0 };
export const SECONDES_PAR = Object.freeze({ bordereau: geste('bordereaux').sans - geste('bordereaux').avec, colis: geste('suivi').sans - geste('suivi').avec });

// La période d'essai lue, ou null (pas en essai, pas su).
export function periodeEssai(abo, maintenant = Date.now()) {
  if (!abo || typeof abo !== 'object') return null;
  // (29 déc., revue compte) L'ESSAI SANS CARTE (le seul depuis le 20 déc.) : le serveur le rend dans `essaiServeur`
  // ({ debut, fin }, les deux rangés par lui) sans statut Stripe. Début et fin lus ⇒ sûrs ; fini ou illisible ⇒ rien.
  const es = !abo.statut && abo.essaiServeur && typeof abo.essaiServeur === 'object' ? abo.essaiServeur : null;
  if (es) {
    const f = Date.parse(es.fin || ''), d = Date.parse(es.debut || '');
    if (!Number.isFinite(f) || !Number.isFinite(d) || d >= f || f <= maintenant) return null;
    return { debut: d, fin: f, restants: Math.max(0, Math.ceil((f - maintenant) / JOUR_MS)), duree: dureeEssaiLue(d, f), debutSur: true };
  }
  if (abo.statut !== 'trialing') return null;
  const fin = Date.parse(abo.finEssai || '');
  if (!Number.isFinite(fin)) return null;
  const lu = Date.parse(abo.debutEssai || '');
  const ded = Number.isFinite(lu) && lu < fin ? null : debutEssaiDeduit(fin, maintenant);
  const debut = ded ? ded.debut : lu;
  const restants = Math.max(0, Math.ceil((fin - maintenant) / JOUR_MS));
  // `duree` : la durée de CET essai (lue, ou sûre) — sinon null (la jauge ne se dessine pas sur une durée devinée).
  const duree = ded ? (ded.sur ? dureeEssaiLue(debut, fin) : null) : dureeEssaiLue(debut, fin);
  return { debut, fin, restants, duree, debutSur: !ded || ded.sur };
}

// Les bordereaux imprimés dans la période : { tx: iso } → nombre.
export function bordereauxImprimes(imprimes, { debut, fin }) {
  if (!imprimes || typeof imprimes !== 'object') return null;
  let n = 0;
  for (const v of Object.values(imprimes)) { const t = Date.parse(typeof v === 'string' ? v : ''); if (Number.isFinite(t) && t >= debut && t <= fin) n++; }
  return n;
}

// Les colis suivis : lignes projetées [{ suivi, at }] (`null` = lecture ratée).
const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function colisSuivis(lignes, { debut, fin }) {
  if (!Array.isArray(lignes)) return null;
  const vus = new Set();
  for (const l of lignes) { const t = Date.parse((l && l.at) || ''); const k = norm(l && l.suivi); if (k.length >= 6 && Number.isFinite(t) && t >= debut && t <= fin) vus.add(k); }
  return vus.size;
}

// L'arrondi d'une estimation (jamais une précision qu'elle n'a pas).
export const arrondiMinutes = (s) => { const m = s / 60; return m < 5 ? Math.round(m) : Math.round(m / 5) * 5; };

// Le bilan : { restants, bordereaux, colis, minutes, partiel } ou null (pas en essai).
export function bilanEssai({ abo, imprimes, suivis, maintenant = Date.now() } = {}) {
  const p = periodeEssai(abo, maintenant);
  if (!p) return null;
  const fenetre = { debut: p.debut, fin: Math.min(p.fin, maintenant) };
  const bordereaux = bordereauxImprimes(imprimes, fenetre);
  const colis = colisSuivis(suivis, fenetre);
  const s = (Number.isInteger(bordereaux) ? bordereaux * SECONDES_PAR.bordereau : 0) + (Number.isInteger(colis) ? colis * SECONDES_PAR.colis : 0);
  return { restants: p.restants, fin: p.fin, bordereaux, colis, minutes: arrondiMinutes(s), partiel: !Number.isInteger(bordereaux) || !Number.isInteger(colis) || !p.debutSur };
}
