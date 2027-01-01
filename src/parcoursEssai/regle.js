// ═══════════════════════════════════════════════════════════════════════════
// LE PARCOURS DE DÉMARRAGE, PENDANT L'ESSAI — LA RÈGLE (23 déc. 2026, lot accueil-parcours)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « un parcours dès le début, intégré aux 3 jours gratuits » ; « la personne crée le compte d'abord ».
// UN SEUL parcours : il prolonge « Premiers pas » (src/premiersPas/, la mise en route) par les PREMIERS GESTES — chacun un
// VRAI geste sur SES données, coché SEUL quand une donnée reçue le PROUVE (jamais sur un clic « c'est fait » ; « pas su »
// n'est jamais « fait », §5) :
//   compte    — le compte VRM existe (la session) : toujours la 1re étape ;
//   extension — l'extension branchée à CE compte VRM (l'étape `brancher` de Premiers pas) ;
//   dressing  — un compte Vinted lu (l'étape `vinted` de Premiers pas) ;
//   numeros   — des articles portent un N° de rangement (`vinted_annonce_numeros`) ;
//   benefice  — un bénéfice RÉEL : une vente finalisée dont l'achat est connu (`vrm_benefice_jours`, `nCout` > 0) ;
//   colis     — un bordereau imprimé (`vinted_bords_printed`) ;
//   republier — une republication FAITE (`vrm_repub_journal`) ;
//   favoris   — un message parti à un favori (`favoris_reponses_{uid}_{nav}`).
// L'état qui survit (1re date de chaque étape, fêtes vues, « masqué », récapitulatif vu) est rangé par le SERVEUR
// (api/_lib/parcours-essai.js, `mode=parcours`). Module PUR : scripts/audit-parcours-essai.cjs l'exécute et le mute.
// ═══════════════════════════════════════════════════════════════════════════
import { GESTES } from '../accueil/tempsGagne.js';

export const ETAPES_PARCOURS = Object.freeze(['compte', 'extension', 'dressing', 'numeros', 'benefice', 'colis', 'republier', 'favoris']);
// L'écran où se fait chaque geste (un toucher mène au geste ; jamais un geste fait à sa place).
export const GESTE_ETAPE = Object.freeze({
  compte: null, extension: 'premierspas', dressing: 'premierspas', numeros: 'annonces', benefice: 'ventes',
  colis: 'journee', republier: 'republier', favoris: 'favoris',   // (30 déc., revue onboarding) republier ⇒ l'atelier Republier, pas la liste
});
const AVEC_EXTENSION = new Set(['dressing', 'numeros', 'republier', 'favoris']);
const nb = (v) => (v === undefined ? undefined : v === null ? null : (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : null));
const depuisPP = (x) => (!x ? 'lecture' : x.etat === 'fait' ? 'fait' : x.etat === 'lecture' ? 'lecture' : x.etat === 'passu' ? 'passu' : 'afaire');

// p = { compte, extension: étape PP `brancher`, dressing: étape PP `vinted`, numeros, benefice, colis, republier, favoris
//       (nombres : undefined on lit · null pas su · n lu) }
export function etapesParcours(p = {}) {
  const ext = depuisPP(p.extension);
  const out = [{ cle: 'compte', etat: p.compte === false ? 'afaire' : 'fait' }, { cle: 'extension', etat: ext }];
  const dressing = depuisPP(p.dressing);
  out.push({ cle: 'dressing', etat: ext !== 'fait' && dressing !== 'fait' ? 'attend' : dressing });
  for (const cle of ['numeros', 'benefice', 'colis', 'republier', 'favoris']) {
    const n = nb(p[cle]);
    let etat = n === undefined ? 'lecture' : n === null ? 'passu' : n > 0 ? 'fait' : 'afaire';
    if (etat !== 'fait' && AVEC_EXTENSION.has(cle) && ext !== 'fait') etat = 'attend';
    out.push({ cle, etat, n });
  }
  return out.map((x) => ({ ...x, geste: GESTE_ETAPE[x.cle] }));
}

// Une étape rangée par le serveur (`faits`) reste faite, même si une lecture d'aujourd'hui rate (jamais de reproche).
export function avecFaits(etapes, faits) {
  const f = faits && typeof faits === 'object' ? faits : {};
  return (Array.isArray(etapes) ? etapes : []).map((x) => (f[x.cle] && x.etat !== 'fait' ? { ...x, etat: 'fait', depuis: f[x.cle] } : { ...x, depuis: f[x.cle] || null }));
}

export function etatParcours(etapes) {
  const L = Array.isArray(etapes) ? etapes : [];
  const faites = L.filter((x) => x.etat === 'fait').length;
  const courante = (L.find((x) => x.etat === 'afaire' || x.etat === 'passu') || L.find((x) => x.etat !== 'fait') || {}).cle || null;
  return { etapes: L, faites, total: L.length, courante, fini: L.length > 0 && faites === L.length, pct: L.length ? Math.round((faites / L.length) * 100) : 0 };
}

// Les étapes PROUVÉES aujourd'hui qui n'ont pas encore de date au serveur.
export function faitsARanger(etapes, faits, maintenant = Date.now()) {
  const f = faits && typeof faits === 'object' ? faits : {};
  const out = {};
  for (const x of Array.isArray(etapes) ? etapes : []) if (x.etat === 'fait' && !x.depuis && !f[x.cle]) out[x.cle] = new Date(maintenant).toISOString();
  return out;
}

// La petite fête : la 1re étape faite (dans l'ordre) dont la fête n'a jamais été montrée — une à la fois, une fois.
export function feteAMontrer(etapes, fetes) {
  const vues = new Set(Array.isArray(fetes) ? fetes : []);
  const x = (Array.isArray(etapes) ? etapes : []).find((e) => e.cle !== 'compte' && e.etat === 'fait' && !vues.has(e.cle));
  return x ? x.cle : null;
}

// Le compte à rebours DISCRET. `fin` : ISO lu du serveur.
export function resteEssai(fin, maintenant = Date.now()) {
  const t = Date.parse(fin || '');
  if (!Number.isFinite(t)) return null;
  const ms = t - maintenant;
  if (ms <= 0) return { fini: true, jours: 0, heures: 0, dernierJour: true };
  const heures = Math.ceil(ms / 3600000);
  return { fini: false, jours: Math.ceil(ms / 86400000), heures, dernierJour: heures <= 24 };
}

// « CE QUE VRM A DÉJÀ FAIT POUR TOI » — des nombres LUS (null ⇒ « — ») et une ESTIMATION du temps gagné sur les seules
// lignes sues ; une ligne pas sue n'entre pas dans le total, qui se dit alors « au moins ».
const secondes = (id, defaut) => { const g = GESTES.find((x) => x.id === id); return g ? Math.max(0, g.sans - g.avec) : defaut; };
export const SECONDES_GESTE = Object.freeze({ colis: secondes('bordereaux', 100), numeros: secondes('numeros', 50), republier: 240, favoris: 45 });
export const LIGNES_FAIT = Object.freeze(['numeros', 'colis', 'republier', 'favoris']);
export function ceQueVrmAFait(p = {}) {
  const lignes = LIGNES_FAIT.map((cle) => { const n = nb(p[cle]); return { cle, n: n === undefined ? null : n }; });
  const sues = lignes.filter((l) => l.n != null);
  const sec = sues.reduce((s, l) => s + l.n * (SECONDES_GESTE[l.cle] || 0), 0);
  return { lignes, minutes: sues.length ? Math.round(sec / 60) : null, auMoins: sues.length < lignes.length, gestes: sues.length ? sues.reduce((s, l) => s + l.n, 0) : null };
}

// L'ÉCRAN DE FIN D'ESSAI : une fois (`recapVu` au serveur), seulement quand le SERVEUR dit l'essai fini et que le plan
// servi n'est plus celui de l'essai. Jamais au propriétaire, jamais en exemple.
export function recapAMontrer({ essai, recapVu, plan, proprietaire = false, exemple = false } = {}) {
  if (exemple || proprietaire !== false) return false;
  if (!essai || essai.fini !== true || recapVu) return false;
  return plan === 'gratuit' || plan === 'extension';
}

// La carte du parcours sur Aujourd'hui : pendant l'essai ou tant que le parcours n'est pas fini ; jamais masquée.
export function carteParcoursAMontrer({ etat, masque = false, proprietaire = false, exemple = false, enCours = false } = {}) {
  if (exemple || proprietaire !== false || masque) return false;
  if (!etat || !etat.total) return false;
  return enCours || !etat.fini;
}
