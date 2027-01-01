import { localeCourante, trOu } from '../i18n/index.js';
import { lectureSeuleDe } from './lectureSeule.js';   // (29 déc.) la même règle dans l'extension
// ═══════════════════════════════════════════════════════════════════════════
// L'ABONNEMENT, LU DU SERVEUR — UNE règle d'affichage (8 nov., « abonnement
// propre »). Julien : « des vendeurs vont payer — fais tout ».
// ═══════════════════════════════════════════════════════════════════════════
// Le SERVEUR décide (api/compte.js `mode=abonnement`, la base `vrm_acces`) ;
// ici on traduit sa réponse en UN état d'écran, partagé par la page Abonnement,
// la ligne de la coque (J-3, J-1) et la porte. Rien n'est recalculé de l'accès :
// `acces` et `lecture` viennent de la base.
//
//   chargement · pas-su · proprietaire · non-branche · sans · essai ·
//   essai-resilie · actif · resilie · impaye · expire · pause (23 déc.)
//
// À l'EXPIRATION (essai fini sans paiement, abonnement arrêté, impayé > 14 j,
// quand l'abonnement est obligatoire) — Julien, 8 nov. : « on lui montre un
// extrait de ses données, le reste sera flouté tant qu'il ne paie pas ». La
// base laisse LIRE (migration 027, `lecture: true`) et refuse d'écrire ; l'app
// montre un APERÇU (src/abonnement/apercu.js : extrait net, reste flouté et
// inerte, aucun geste) et une garde (ci-dessous) refuse les écritures sans
// réseau. `lectureSeule` est le nom de cet état côté code. Sans la 027
// (`lecture` absent), la base ferme aussi la lecture : la porte d'abonnement.
// ═══════════════════════════════════════════════════════════════════════════

export const JOUR_MS = 86400000;

// (29 déc., revue abonnement) Les jours restants avant `finIso` sur le CALENDRIER DE PARIS (la règle de `momentFinEssai`,
// src/abonnement/finEssaiIle.js) : le jour de la fin = 0 (« aujourd'hui », « Dernier jour d'essai »), la veille = 1. Avant :
// des tranches de 24 h arrondies au-dessus — le dernier jour se disait « demain » et « aujourd'hui » n'arrivait jamais.
// Une fin passée ⇒ 0 ; `null` = pas su.
const jourDeParis = (ts) => {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts));
    const g = (k) => (p.find((x) => x.type === k) || {}).value || '';
    return Date.parse(`${g('year')}-${g('month')}-${g('day')}T00:00:00Z`);
  } catch (_) { return NaN; }
};
export function joursAvant(finIso, maintenant = Date.now()) {
  const t = Date.parse(finIso || '');
  if (!Number.isFinite(t)) return null;
  if (t <= maintenant) return 0;
  const a = jourDeParis(maintenant), b = jourDeParis(t);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.round((b - a) / JOUR_MS));
}

const dateCourte = (iso) => {
  try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }); } catch (_) { return ''; }
};
// (30 déc.) Une date d'effacement porte son année (six mois : elle peut tomber l'année suivante).
const dateAvecAnnee = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
export const dansJours = (j) => j === 0 ? "aujourd'hui" : j === 1 ? 'demain' : `dans ${j} jours`;

const STATUTS_TERMINES = new Set(['canceled', 'incomplete_expired', 'incomplete', 'paused']);

// (23 déc., Julien : « Oui, 1 à 3 mois ») LA PAUSE telle que le serveur la rend (lue de SON abonnement chez Stripe) :
// { debut, reprise, prelevement, mois, enCours, montant: { centimes, devise, remise } | null }, ou null. Dates illisibles ⇒ null.
export function pauseLue(p) {
  if (!p || typeof p !== 'object') return null;
  const ok = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));
  if (!ok(p.debut) || !ok(p.reprise) || !ok(p.prelevement) || ![1, 2, 3].includes(p.mois)) return null;
  const m = p.montant && typeof p.montant === 'object' && Number.isInteger(p.montant.centimes) && typeof p.montant.devise === 'string' && /^[a-z]{3}$/i.test(p.montant.devise)
    ? { centimes: p.montant.centimes, devise: p.montant.devise.toUpperCase(), remise: Number.isFinite(p.montant.remise) ? p.montant.remise : null } : null;
  return { debut: p.debut, reprise: p.reprise, prelevement: p.prelevement, mois: p.mois, enCours: p.enCours === true, montant: m };
}

export function etatAbonnement(x, maintenant = Date.now()) {
  if (x === undefined) return { etat: 'chargement' };
  if (!x || typeof x !== 'object') return { etat: 'pas-su' };
  const lectureSeule = lectureSeuleDe(x);   // (29 déc.) la règle partagée avec l’extension (le propriétaire : jamais en lecture seule)
  const prixAbo = x.prixAbonnement && typeof x.prixAbonnement.texte === 'string' && x.prixAbonnement.texte.trim() ? x.prixAbonnement.texte.trim() : null;
  // (7 déc., revue n° 48) Le prix en CHAMPS (montant, devise, rythme), tels que le serveur les rend : la coque les dit dans
  // la langue choisie (`texte` est en français, écrit par le serveur) ; illisibles ⇒ null (jamais un prix deviné).
  const pa = x.prixAbonnement && typeof x.prixAbonnement === 'object' ? x.prixAbonnement : null;
  const prixDetail = pa && Number.isFinite(Number(pa.montant)) && pa.montant != null && typeof pa.devise === 'string' && /^[a-z]{3}$/i.test(pa.devise)
    ? { montant: Number(pa.montant), devise: pa.devise.toUpperCase(), intervalle: typeof pa.intervalle === 'string' ? pa.intervalle : '', nIntervalles: Number.isInteger(pa.nIntervalles) && pa.nIntervalles > 1 ? pa.nIntervalles : 1 } : null;
  const pause = pauseLue(x.pause);
  const pp = x.pausePossible && typeof x.pausePossible === 'object' ? x.pausePossible : null;
  const base = { lectureSeule, acces: x.acces, prixAbonnement: prixAbo, prixDetail, finPeriode: x.finPeriode || null, pause,
    pausePossible: pp ? { ok: pp.ok === true, raison: typeof pp.raison === 'string' ? pp.raison : null, prochaine: typeof pp.prochaine === 'string' ? pp.prochaine : null,
      propositions: Array.isArray(pp.propositions) ? pp.propositions.map((q) => pauseLue(q)).filter(Boolean) : [] } : null };
  // (29 déc., revue compte) L'ESSAI SANS CARTE en cours (`essaiServeur`, sans statut Stripe) : l'état d'écran ne change pas
  // (rien à résilier, rien ne sera prélevé), mais ses jours sont portés pour le rappel J-3 / J-1 promis par les CGV (art. 3).
  const es = !x.statut && x.essaiServeur && typeof x.essaiServeur === 'object' && Date.parse(x.essaiServeur.fin || '') > maintenant ? x.essaiServeur : null;
  // (30 déc., purge des inactifs) La date d'effacement (6 mois sans abonnement), rendue par le SERVEUR seulement quand elle
  // tiendra (accès payant, SMTP prêt, accès coupé, pas le propriétaire — api/_lib/clients-partis.js `effacementPourEcran`).
  // Absente ou illisible ⇒ rien (jamais une date devinée ici).
  const efT = x.effacement && typeof x.effacement === 'object' ? Date.parse(x.effacement.le || '') : NaN;
  base.effacement = Number.isFinite(efT) && efT > maintenant ? { le: new Date(efT).toISOString(), leTexte: dateAvecAnnee(efT) } : null;
  // (1er janv.) L'ESSAI SANS CARTE TERMINÉ, jamais abonné ensuite : on dit « ton essai est terminé », jamais « ton abonnement a pris fin ».
  base.essaiFini = !x.statut && !x.peutGerer && !!x.finAncien && !!x.essaiServeur && typeof x.essaiServeur === 'object' && Date.parse(x.essaiServeur.fin || '') <= maintenant;
  if (es) base.essaiSansCarte = { jours: joursAvant(es.fin, maintenant), finLe: dateCourte(es.fin), finIso: es.fin };
  if (x.proprietaire) return { ...base, etat: 'proprietaire', lectureSeule: false };
  const statut = String(x.statut || '');
  if (statut === 'trialing') {
    const jours = joursAvant(x.finPeriode, maintenant);
    return { ...base, etat: x.annuleFinPeriode ? 'essai-resilie' : 'essai', jours, finLe: x.finPeriode ? dateCourte(x.finPeriode) : '' };
  }
  // (23 déc.) EN PAUSE : abonné, rien n'est prélevé, VRM comme sans abonnement jusqu'à la reprise (la base refuse d'écrire).
  if (statut === 'en_pause') return { ...base, etat: 'pause', finLe: pause ? dateCourte(pause.reprise) : '' };
  if (statut === 'active') return { ...base, etat: x.annuleFinPeriode ? 'resilie' : 'actif', finLe: x.finPeriode ? dateCourte(x.finPeriode) : '' };
  if (statut === 'past_due' || statut === 'unpaid') return { ...base, etat: x.acces === false ? 'expire' : 'impaye', impaye: true };
  // (12 nov., ouverture aux clients) JAMAIS ABONNÉ (aucun statut, aucun client
  // Stripe) et la base ferme : c'est un NOUVEAU client, pas un abonnement « qui a
  // pris fin ». Il voit l'offre (l'essai gratuit s'il y a droit), et l'aperçu
  // garde sa carte, avec les mots d'un début (banc paiement-bout-en-bout).
  if (x.acces === false && !statut && !x.peutGerer) return { ...base, etat: 'sans', nouveau: true };
  // Plus d'abonnement vivant : expiré seulement si la BASE le dit (obligatoire).
  if (x.acces === false) return { ...base, etat: 'expire', ancien: STATUTS_TERMINES.has(statut) || !!x.peutGerer };
  // (23 déc., parcours-inconnu) Le GRATUIT jamais abonné (aucun statut, aucun client Stripe, aucune fin d'ancien) : la base
  // le laisse entrer (`acces` vrai) mais l'aperçu se pose (src/abonnement/offresApp.js) — c'est un NOUVEAU client, sa carte
  // dit « Bienvenue sur VRM », jamais « Ton abonnement a pris fin » (il n'en a jamais eu).
  if (x.plan === 'gratuit' && !statut && !x.peutGerer && !x.finAncien) return { ...base, etat: 'sans', nouveau: true };
  if (x.configure === false) return { ...base, etat: 'non-branche' };
  return { ...base, etat: 'sans' };
}

// La ligne discrète de la coque : à J-3 et J-1 de la fin de l'essai (et le
// dernier jour). `null` en dehors : rien à dire. `seuil` sert à la fermer
// pour la journée sans la cacher au seuil suivant.
export function rappelEssai(e) {
  // L'essai sans carte : rien ne sera prélevé, VRM repasse en Gratuit à la fin (`sansCarte`, la coque le dit dans SA langue).
  const sc = e && e.etat !== 'proprietaire' && e.essaiSansCarte;
  if (sc && Number.isInteger(sc.jours) && sc.jours <= 3) {
    const quand = dansJours(sc.jours);
    return { seuil: sc.jours <= 1 ? 'j1' : 'j3', jours: sc.jours, sansCarte: true, resilie: false, finLe: sc.finLe || '', prix: '', finIso: sc.finIso || '', prixDetail: null,
      texte: trOu('abo.rappel.sansCarte', 'Ton essai gratuit se termine {quand}{fin} : rien ne sera prélevé, VRM repasse ensuite en Gratuit.', { quand, fin: sc.finLe ? ` (le ${sc.finLe})` : '' }) };   // (la coque le redit dans SA langue : texteRappelEssai)
  }
  if (!e || (e.etat !== 'essai' && e.etat !== 'essai-resilie') || !Number.isInteger(e.jours) || e.jours > 3) return null;
  const seuil = e.jours <= 1 ? 'j1' : 'j3';
  const quand = dansJours(e.jours);
  const texte = e.etat === 'essai-resilie'
    ? `Ton essai gratuit se termine ${quand}. Rien ne sera prélevé : tu l'as résilié.`
    : `Ton essai gratuit se termine ${quand}${e.finLe ? ` (le ${e.finLe})` : ''} : ${e.prixAbonnement ? `ensuite ${e.prixAbonnement}` : "ensuite l'abonnement démarre"}, sauf si tu résilies avant.`;
  // (4 déc., A4) Les morceaux, pour que la coque dise la même phrase dans la langue choisie (`tr`, abo.rappel.*).
  // (7 déc., revue n° 48) + la date BRUTE (`finIso`) et le prix en champs (`prixDetail`) : la coque les formate dans SA langue.
  return { seuil, jours: e.jours, texte, resilie: e.etat === 'essai-resilie', finLe: e.finLe || '', prix: e.prixAbonnement || '', finIso: e.finPeriode || '', prixDetail: e.prixDetail || null };
}

// ── LA GARDE D'ÉCRITURE EN LECTURE SEULE ────────────────────────────────────
// La base refuse déjà (RLS, `with check`). La garde évite de lancer pour rien
// des écritures vouées au refus, et rend un refus LISIBLE (code
// `vrm-lecture-seule`) au lieu d'un 403 muet. Seules les écritures vers la base
// (REST et stockage) sont visées ; les lectures, les fonctions `rpc/` et nos
// routes `/api/` (dont le paiement) passent.
export const CODE_LECTURE_SEULE = 'vrm-lecture-seule';
// (29 déc., revue compte) `let` (lien vivant pour qui les importe) : redites à chaque publication dans la langue choisie, et EN PAUSE
// avec les mots d'une pause (l'abonnement vit, il reprend seul) — jamais « ton abonnement a pris fin » à un abonné en pause.
export let PHRASE_LECTURE_SEULE = "Ton abonnement a pris fin : rien n'est enregistré. Tes données sont là ; reprends l'abonnement pour agir à nouveau.";
export let EXPORT_FERME = "Export fermé : ton abonnement a pris fin. Tes données sont là, rien n'est supprimé ; reprends l'abonnement pour les exporter.";
function poserPhrasesLectureSeule(e) {
  try {
    const pause = e && e.etat === 'pause';
    const reprise = pause && e.finLe ? trOu('abo.ls.repriseLe', ' (le {date})', { date: e.finLe }) : '';
    PHRASE_LECTURE_SEULE = pause ? trOu('abo.ls.pause', 'Ta pause est en cours : rien n’est enregistré jusqu’à la reprise{reprise}. Tes données sont là.', { reprise })
      : trOu('abo.ls.fin', "Ton abonnement a pris fin : rien n'est enregistré. Tes données sont là ; reprends l'abonnement pour agir à nouveau.");
    EXPORT_FERME = pause ? trOu('abo.exportFerme.pause', 'Export fermé pendant ta pause : il revient à la reprise{reprise}. Tes données sont là, rien n’est supprimé.', { reprise })
      : trOu('abo.exportFerme.fin', "Export fermé : ton abonnement a pris fin. Tes données sont là, rien n'est supprimé ; reprends l'abonnement pour les exporter.");
    // (30 déc.) Une date d'effacement rendue par le serveur : « rien n'est supprimé » serait faux — la date, et ce qui garde tout.
    if (!pause && e && e.effacement && e.effacement.leTexte) EXPORT_FERME = trOu('purge.exportFerme', 'Export fermé : ton abonnement a pris fin. Tes données seront effacées le {date} ; « Tout télécharger » les garde.', { date: e.effacement.leTexte });
  } catch (_) {}
}
const ECRITURES = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);
export function estEcritureBase(url, methode, base) {
  const b = String(base || '').replace(/\/+$/, '');
  const u = String(url || '');
  if (!b || u.indexOf(b) !== 0 || !ECRITURES.has(String(methode || 'GET').toUpperCase())) return false;
  const reste = u.slice(b.length);
  if (/^\/rest\/v1\/rpc\//.test(reste)) return false;
  return /^\/rest\/v1\//.test(reste) || /^\/storage\/v1\/object\//.test(reste);
}
export function creerGardeEcriture(fetchOrig, base, estActive) {
  return function (input, init) {
    const url = typeof input === 'string' ? input : (input && typeof input.url === 'string' ? input.url : (typeof URL !== 'undefined' && input instanceof URL ? input.href : ''));
    const methode = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
    if (estActive() && estEcritureBase(url, methode, base)) {
      try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('vrm:lecture-seule')); } catch (_) {}
      return Promise.resolve(new Response(JSON.stringify({ code: CODE_LECTURE_SEULE, message: PHRASE_LECTURE_SEULE }), { status: 403, headers: { 'content-type': 'application/json' } }));
    }
    return fetchOrig(input, init);
  };
}
let _lectureSeule = false;
export const lectureSeuleActive = () => _lectureSeule;
export function poserLectureSeule(v) { _lectureSeule = v === true; }
export function installerGardeEcriture(base) {
  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__vrmGardeLectureSeule) return;
    window.fetch = creerGardeEcriture(window.fetch.bind(window), base, lectureSeuleActive);
    window.__vrmGardeLectureSeule = true;
  } catch (_) {}
}

// ── LA DERNIÈRE RÉPONSE DU SERVEUR, PARTAGÉE (porte → coque → page) ─────────
let _abo; const _ecoutes = new Set();
export function publierAbonnement(x) {
  _abo = x;
  const e = etatAbonnement(x);
  poserLectureSeule(e.lectureSeule === true);
  poserPhrasesLectureSeule(e);
  _ecoutes.forEach((f) => { try { f(x); } catch (_) {} });
}
export const abonnementPublie = () => _abo;
export function suivreAbonnement(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }

// ── PARRAINAGE : le code du lien (?parrain=XXXX), gardé jusqu'à l'inscription ─
export const CLE_PARRAIN = 'vrm_parrain_code';
export const CODE_PARRAIN_RE = /^[A-HJ-NP-Z2-9]{8}$/;
export function codeParrainDe(search) {
  try {
    const c = String(new URLSearchParams(search || '').get('parrain') || '').trim().toUpperCase();
    return CODE_PARRAIN_RE.test(c) ? c : '';
  } catch (_) { return ''; }
}
// (11 nov.) Le lien court `vrm.center/r/CODE` (redirigé vers `/?parrain=CODE` par vercel.json).
export const lienParrainage = (code) => (CODE_PARRAIN_RE.test(String(code || '')) ? `https://vrm.center/r/${code}` : '');
// Le code d'un chemin `/r/CODE` (si la redirection n'a pas eu lieu : aperçu local, autre hôte).
export function codeParrainDuChemin(chemin) {
  const m = /^\/r\/([A-Za-z0-9]{8})\/?$/.exec(String(chemin || ''));
  const c = m ? m[1].toUpperCase() : '';
  return CODE_PARRAIN_RE.test(c) ? c : '';
}
