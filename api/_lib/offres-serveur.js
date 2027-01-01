// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES DU 20 DÉC. CÔTÉ SERVEUR — le plan effectif, la porte des gestes (quotas du Gratuit),
//  l'essai sans carte, l'offre de lancement (−10 %), la coupure d'un ancien abonné.
// ════════════════════════════════════════════════════════════════════════════
//  LA RÈGLE vit dans api/_lib/plan-regle.js (importée telle quelle) ; ici, seulement les LECTURES et les
//  ÉCRITURES que le serveur fait avec la clé de service (migration 063 : `quotas_gratuits`, `essais_sans_carte`,
//  `offre_lancement`). Aucune décision ne vient du navigateur : le compte VRM vient de SA session, le plan de la
//  ligne `abonnements` rangée par le webhook signé de Stripe (et de la table de l'essai), jamais d'un champ envoyé.
//
//  ⚠️ « PAS SU » NE BLOQUE JAMAIS UN ABONNÉ : abonnement vivant au plan illisible ⇒ libre. Mais un compte SANS
//     abonnement (Gratuit) qui demande un geste sous quota alors que le compteur ne répond pas ⇒ refusé, avec la
//     raison (« réessaie dans un moment ») : sans compteur, le quota ne vaudrait rien.
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { entetesVendeur } from './session.js';
import {
  PLAN_GRATUIT, PLAN_SOLO, PLAN_PRO, PLAN_EXTENSION, PLAN_ILLIMITE, PLATEFORMES_EXTENSION, siteAuPaiement, illimiteOuvertAuxClients, PLANS_ESSAI, QUOTAS_GRATUIT, ACTIONS_QUOTA, SORTES_GESTE,
  planEffectif, statutVivant, planValide, regleVentes, decisionGeste, periodeQuota, plateformeValide, plateformeDe, essaiEnCours,
  droitsDuPlan, droitsOuverts, decisionCompte, uidValide, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES,
} from './plan-regle.js';
import { plateformePO, plateformeOuverte, estProprietaireInstallation, PHRASE_BIENTOT } from './plateformes-ouvertes.js';   // (22 déc., Julien) « Bientôt »
import { ESSAI_JOURS } from './essai-regle.js';
import { paiementsOuverts, REFUS_PAIEMENTS_FERMES } from './ouverture-paiements.js';   // (1er janv. 2027) l'interrupteur de la caisse
import { lireEssaiDessus, lireProlongation, planAvecEssaiDessus, finEssaiProlonge, PROLONGATION_JOURS } from './montee-offre.js';   // (24 déc.) l'essai du dessus, la prolongation
import { etatPlaces, COMPTE_VINTED, GEL_PLACE_JOURS } from './places-offre.js';   // (21 déc., premier lancement)
import { accesCreateurDe } from './partenaires.js';
import { VUES_VOIR_COMME, ligneSimulee, appliquerVoirComme } from './voir-comme.js';   // (23 déc.) « Voir comme »
import { meilleureRemise } from './partenaires-suivi.js';   // (23 déc.) la remise du 1er paiement : une, la meilleure
import { COUPON_FILLEUL } from './parrainage-regle.js';   // (22 déc.) l'accès gratuit d'un créateur partenaire
import { lireAccesBase } from './vitrine-acces.js';   // (26 déc.) l'abonnement est-il exigé ? (droitsOuverts)
import { createHash } from 'crypto';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR_MS = 86400000;
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const repondre = (res, code, corps) => { res.status(code).json(corps); };

// ── LECTURES (clé de service) ──────────────────────────────────────────────
// La ligne `abonnements` du compte, avec son plan (028) et sa plateforme (030). `undefined` = pas su ;
// `null` = aucune ligne. 028/030 absentes ⇒ relue sans ces colonnes (le plan reste « pas su »).
export async function ligneServeur(owner) {
  const S = service();
  if (!S || !UUID.test(String(owner || ''))) return undefined;
  const lire = async (cols) => {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/abonnements?owner=eq.${encodeURIComponent(owner)}&select=${cols}&limit=1`, { headers: sbCle(S) });
    if (!r.ok) return { ko: r.status };
    const j = await r.json();
    return Array.isArray(j) ? { l: j[0] || null } : { ko: 0 };
  };
  try {
    // (24 déc., D5) + `impaye_depuis` (006) : la borne des 14 jours d'un impayé, vérifiée par le serveur (`statutVivant`).
    let x = await lire('statut,plan,comptes_vendeurs,fin_periode,impaye_depuis');
    if (x.ko === 400) x = await lire('statut,plan,comptes_vendeurs,fin_periode');
    if (x.ko === 400) x = await lire('statut,fin_periode');
    return 'l' in x ? x.l : undefined;
  } catch (_) { return undefined; }
}
// SON essai sans carte : `{ plan, plateforme, debut, fin }`, `null` (aucun) ou `undefined` (pas su / 063 absente).
export async function lireEssaiSansCarte(owner) {
  const S = service();
  if (!S || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_sans_carte?owner=eq.${encodeURIComponent(owner)}&select=plan,plateforme,debut,fin&limit=1`, { headers: sbCle(S) });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? (j[0] || null) : undefined;
  } catch (_) { return undefined; }
}

// (26 déc.) L'abonnement est-il exigé ? 'offert' · 'exige' · null (pas su), lu dans la base, gardé 30 s. Un « pas su » n'est jamais
// gardé et n'ouvre rien (`droitsOuverts`).
let _accesBase = null;
export const oublierAccesBase = () => { _accesBase = null; };
async function accesBaseMemo() {
  const t = Date.now();
  if (_accesBase && t >= _accesBase.at && t - _accesBase.at < 30e3) return _accesBase.v;
  const v = await lireAccesBase({ url: SUPABASE_URL, cle: service(), strict: true }).catch(() => null);
  _accesBase = v ? { at: t, v } : null;
  return v;
}

// LE PLAN EFFECTIF d'un compte, tout lu côté serveur. `{ plan, regle, essai, finAncien }`.
// `plan` : 'gratuit' · 'extension' · 'solo' · 'pro' · `null` (pas su ⇒ libre).
export async function planServeur(owner, { proprietaire = false, obligatoire = false, planStripe, plateformeStripe, ligne: ligneLue, maintenant = Date.now(), simule = null } = {}) {
  // (23 déc., « Voir comme ») Le propriétaire regarde VRM comme un client de CE plan : le plan de la vue, rien lu en base.
  // 10 € et 20 € : la plateforme choisie d'un client ordinaire, Vinted.
  if (simule && VUES_VOIR_COMME[simule]) {
    const v = VUES_VOIR_COMME[simule];
    const ligne = ligneSimulee(simule, maintenant);
    const plateformeSolo = (v.plan === PLAN_SOLO || v.plan === PLAN_PRO || v.plan === PLAN_EXTENSION) ? 'vinted' : null;
    return { plan: v.plan, regle: regleVentes({ plan: v.plan, plateformeSolo }), essai: null, finAncien: v.ancien ? ligne.fin_periode : null, ligne, pasSu: false, simule };
  }
  if (proprietaire === true) return { plan: PLAN_ILLIMITE, regle: regleVentes({ proprietaire: true }), essai: null, finAncien: null };
  // `ligne` : la ligne `abonnements` déjà lue par l'appelant (mode=abonnement la lit avec la session) — pas relue.
  const [ligne, essai, createur] = await Promise.all([ligneLue && typeof ligneLue === 'object' ? ligneLue : ligneServeur(owner), lireEssaiSansCarte(owner), accesCreateurDe(owner, maintenant).catch(() => null)]);
  // Le plan d'un abonnement vivant : celui lu chez Stripe à l'instant si l'appelant l'a (mode=abonnement), sinon celui
  // que le webhook signé a rangé dans la ligne.
  const planAbonnement = planStripe !== undefined ? planStripe : (ligne && planValide(ligne.plan) ? ligne.plan : null);
  // Ligne pas lue ⇒ `null` (pas su) ; aucune ligne ⇒ statut vide (Gratuit, sauf essai en cours).
  const statut = ligne === undefined ? undefined : (ligne ? String(ligne.statut || '') : '');
  // L'essai pas lu (063 absente) : on ne l'invente pas — un compte sans abonnement reste Gratuit.
  // (22 déc.) L'ACCÈS GRATUIT D'UN CRÉATEUR PARTENAIRE : tout, comme « Toutes les plateformes » (PLAN_PRO), tant que la
  // règle du premier mois le garde ouvert (`accesCreateurDe` = `etatAcces`, la même condition que la base). Pas su ⇒
  // rien ne change (son abonnement, s'il en a un, décide).
  // (24 déc., propositions 62 et 84) LA PROLONGATION d'un essai sans carte (080) : lue seulement quand la fin d'origine est
  // passée depuis moins de 3 jours (sinon elle ne change rien) ; et L'ESSAI DE L'OFFRE DU DESSUS d'un abonné qui paie, lu
  // seulement pour un abonnement `active` sous la plus haute offre. Pas su ⇒ rien ne change (api/_lib/montee-regle.js).
  const finBrute = essai ? Date.parse(essai.fin || '') : NaN;
  const aProlonger = Number.isFinite(finBrute) && maintenant >= finBrute && maintenant < finBrute + PROLONGATION_JOURS * JOUR_MS;
  const essaiEff = aProlonger && (await lireProlongation(owner).catch(() => undefined)) === true ? { ...essai, fin: finEssaiProlonge(essai, true) } : essai;
  const impayeDepuis = ligne && ligne.impaye_depuis ? ligne.impaye_depuis : null;
  const planBase0 = planEffectif({ proprietaire, obligatoire, statut, planAbonnement, essai: essaiEff || null, impayeDepuis, maintenant });
  const essaiDessus = statut === 'active' && planBase0 && planBase0 !== PLAN_ILLIMITE ? await lireEssaiDessus(owner).catch(() => undefined) : null;
  const planBase = planAvecEssaiDessus(planBase0, statut, essaiDessus, maintenant);
  // (23 déc., Julien : « c'est 24 € ») L'offre complète (24,99 €, PLAN_ILLIMITE) dès qu'elle est ouverte aux clients ;
  // d'ici là, tout ce qui est ouvert (19,99 €, PLAN_PRO). Le passage se fait seul, le jour où elle s'ouvre.
  const planPaye = createur === true ? (illimiteOuvertAuxClients() ? PLAN_ILLIMITE : PLAN_PRO) : planBase;
  // (26 déc.) Abonnement pas exigé ⇒ les droits de tout le monde (`null`), jamais moins ; l'offre reste dite (`planPaye`).
  const toutOuvert = obligatoire !== true && planPaye != null && droitsOuverts(planPaye, await accesBaseMemo());
  const plan = toutOuvert ? null : planPaye;
  // (21 déc.) « Une porte qu'on ne sait pas lire n'ouvre jamais » : abonnement obligatoire et SA ligne pas lue ⇒ `pasSu`
  // (la route `permis` refuse, 503) — jamais « libre » sur un hoquet de la base.
  const pasSu = obligatoire === true && statut === undefined;
  const pfEssai = essaiEff && essaiEnCours(essaiEff, maintenant) && plateformeValide(essai.plateforme) ? essai.plateforme : null;
  const cv = ligne && ligne.comptes_vendeurs && typeof ligne.comptes_vendeurs === 'object' ? ligne.comptes_vendeurs : null;
  // (22 déc., grille) 10 € et 20 € portent aussi SA plateforme choisie (Vinted ou eBay), rangée par le webhook dans la
  // ligne (abonnement) ou dans l'essai sans carte (22 déc., 17 h 53 : l'essai à 10 € aussi).
  // (26 déc., acces-matrice) `plateformeStripe` : lue de SON abonnement chez Stripe à l'instant (comme `planStripe`), sinon la ligne.
  const vivant = !!statut && statutVivant(statut, impayeDepuis, maintenant);
  const regle = regleVentes({ plan, plateformeSolo: (plan === PLAN_SOLO || plan === PLAN_PRO || plan === PLAN_EXTENSION) ? (vivant ? (plateformeStripe !== undefined ? plateformeStripe : (cv && cv.plateforme)) : pfEssai) : null });
  return { plan, planPaye, toutOuvert, plateformePayee: toutOuvert ? (vivant ? (plateformeStripe !== undefined ? plateformeStripe : (cv && cv.plateforme)) : pfEssai) || null : null, regle, essai: essaiEff, essaiDessus: essaiDessus || null, finAncien: plan === PLAN_GRATUIT ? finAncienDe(ligne, essaiEff, maintenant) : null, ligne, pasSu };
}

// LA COUPURE D'UN ANCIEN ABONNÉ : la fin de sa dernière période payée (ligne `abonnements` qui n'est plus vivante)
// ou de son essai sans carte terminé — la plus tardive. Jamais abonné ⇒ `null` (la règle d'aperçu ordinaire).
export function finAncienDe(ligne, essai, maintenant = Date.now()) {
  const dates = [];
  // (23 déc., pause) En pause : la coupure est le DÉBUT de la pause (la fin du mois payé, `comptes_vendeurs.pause.debut`) —
  // pendant la pause, `fin_periode` avance avec les renouvellements annulés et dirait une date trop tardive.
  const pz = ligne && ligne.statut === 'en_pause' && ligne.comptes_vendeurs && ligne.comptes_vendeurs.pause ? Date.parse(ligne.comptes_vendeurs.pause.debut || '') : NaN;
  // (24 déc., D5) Un impayé au-delà des 14 jours : la coupure est le PREMIER échec (la dernière période payée finit là).
  const impayeFini = ligne && String(ligne.statut || '') === 'past_due' && !statutVivant('past_due', ligne.impaye_depuis, maintenant) ? Date.parse(ligne.impaye_depuis || '') : NaN;
  if (Number.isFinite(pz)) dates.push(pz);
  else if (Number.isFinite(impayeFini)) dates.push(impayeFini);
  else if (ligne && ligne.statut && !['active', 'trialing', 'past_due'].includes(String(ligne.statut)) && Number.isFinite(Date.parse(ligne.fin_periode || ''))) dates.push(Date.parse(ligne.fin_periode));
  if (essai && Number.isFinite(Date.parse(essai.fin || '')) && Date.parse(essai.fin) <= maintenant) dates.push(Date.parse(essai.fin));
  if (!dates.length) return null;
  return new Date(Math.min(Math.max(...dates), maintenant)).toISOString();
}

// LES QUOTAS DU GRATUIT, tels que l'app les montre (« 3/5 ce mois-ci »). `null` hors Gratuit ; une action dont le
// compteur n'a pas répondu porte `utilise: null` (« — »), jamais 0.
export async function quotasDe(owner, plan, maintenant = Date.now()) {
  if (plan !== PLAN_GRATUIT) return null;
  const S = service();
  const out = {};
  for (const a of ACTIONS_QUOTA) out[a] = { utilise: null, plafond: QUOTAS_GRATUIT[a].plafond, periode: QUOTAS_GRATUIT[a].periode, cle: periodeQuota(a, maintenant) };
  if (!S || !UUID.test(String(owner || ''))) return out;
  try {
    const cles = [...new Set(ACTIONS_QUOTA.map((a) => out[a].cle))];
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/quotas_gratuits?owner=eq.${encodeURIComponent(owner)}&periode=in.(${cles.join(',')})&select=action,periode,n`, { headers: sbCle(S) });
    if (!r.ok) return out;
    const j = await r.json();
    if (!Array.isArray(j)) return out;
    for (const a of ACTIONS_QUOTA) {
      const l = j.find((x) => x && x.action === a && x.periode === out[a].cle);
      out[a].utilise = l ? Math.max(0, Number(l.n) || 0) : 0;
    }
  } catch (_) { /* pas su : utilise reste null */ }
  return out;
}

// (23 déc., « Voir comme ») Les quotas d'un client de ce plan, montrés sans lire ni toucher les vrais compteurs.
export function quotasSimules(plan, maintenant = Date.now()) {
  if (plan !== PLAN_GRATUIT) return null;
  const out = {};
  for (const a of ACTIONS_QUOTA) out[a] = { utilise: 0, plafond: QUOTAS_GRATUIT[a].plafond, periode: QUOTAS_GRATUIT[a].periode, cle: periodeQuota(a, maintenant), simule: true };
  return out;
}

// Décompte UNE action, atomiquement (la base refuse au plafond). Rend le total, -1 (plafond) ou `null` (pas su).
async function prendreQuota(owner, action, maintenant, cle = null) {
  const S = service();
  const q = QUOTAS_GRATUIT[action];
  if (!S || !q) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_quota_prendre`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_action: action, p_periode: periodeQuota(action, maintenant), p_plafond: q.plafond, p_cle: cle }),
    });
    if (!r.ok) return null;
    const v = await r.json();
    return Number.isInteger(v) ? v : null;
  } catch (_) { return null; }
}

// (27 déc., audit serveur) RENDRE une place prise pour un geste qui n'a RIEN envoyé (annonce vendue, onglet absent, plafond…) : la place
// de CETTE clé, une seule fois, jamais sous zéro (`vrm_quota_rendre`, migration 082, clé de service). Rend true (rendue) · false (rien à
// rendre) · null (pas su, ou 082 pas appliquée ⇒ comme avant). Ne lève jamais ; fonction absente ⇒ plus demandée pendant 10 minutes.
let _sansRendre = 0;
export const oublierRendre = () => { _sansRendre = 0; };
export async function rendreQuota(owners, action, cle) {
  const S = service();
  if (!S || !QUOTAS_GRATUIT[action] || !CLE_GESTE.test(String(cle || '')) || Date.now() < _sansRendre) return null;
  let rendu = false;
  for (const o of (Array.isArray(owners) ? owners : [owners]).filter((x) => UUID.test(String(x || '')))) {
    try {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_quota_rendre`, { method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_owner: o, p_action: action, p_cle: String(cle) }) });
      if (r.status === 404) { _sansRendre = Date.now() + 10 * 60000; return null; }
      if (!r.ok) return null;
      if ((await r.json()) === true) rendu = true;
    } catch (_) { return null; }
  }
  return rendu;
}

// (21 déc., décision finale) LES COMPTES VINTED D'UNE OFFRE : Gratuit 1, Extension 5, Tout VRM sans limite
// (`droitsDuPlan(plan).comptesVinted`). Les PREMIERS comptes Vinted que le serveur voit agir (ou capter) pour ce compte
// VRM prennent les places, une fois pour toutes, dans l'ordre (table `comptes_offre`, migration 064, `vrm_compte_offre_prendre`,
// atomique : deux appareils au même instant ne font pas 2/1). Rend le RANG du compte (1 = le premier), -1 (plus de place)
// ou `null` (pas su : 064 absente, base muette ⇒ le geste est refusé, jamais permis).
export async function rangCompte(owner, plateforme, compte, plafond) {
  const S = service();
  if (!S || !UUID.test(String(owner || '')) || !uidValide(compte) || !(Number.isInteger(plafond) && plafond >= 1)) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_compte_offre_prendre`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_plateforme: plateforme, p_compte: String(compte), p_plafond: plafond }),
    });
    if (!r.ok) return null;
    const v = await r.json();
    return Number.isInteger(v) ? v : null;
  } catch (_) { return null; }
}
// (22 déc., QA D3) LA PLACE D'UN COMPTE, LUE SANS RIEN PRENDRE : une vérification (`verifier: true`, un moteur qui regarde
// s'il peut agir) ou une ligne captée ne doit JAMAIS prendre de place — sinon le 2e compte vérifié en premier verrouille
// pour toujours le compte principal d'un Gratuit. Seul un VRAI geste (`rangCompte`, à la porte des gestes) en prend une.
// Rend le rang (≥ 1) si le compte a une place ; 0 s'il n'en a pas mais qu'une place est libre (il la prendra à son premier
// geste) ; -1 s'il n'y en a plus ; `null` pas su. Lit la 064 (`comptes_offre`) et, si elle existe, la 065 (places
// libérées gelées 7 jours pour un AUTRE compte, `comptes_offre_liberations`) — la même règle que `vrm_compte_offre_prendre`.
export async function placeLue(owner, plateforme, compte, plafond, { maintenant = Date.now() } = {}) {
  const S = service();
  if (!S || !UUID.test(String(owner || '')) || !uidValide(compte) || !(Number.isInteger(plafond) && plafond >= 1)) return null;
  try {
    const o = encodeURIComponent(owner), pf = encodeURIComponent(plateforme);
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/comptes_offre?owner=eq.${o}&plateforme=eq.${pf}&select=compte,rang`, { headers: sbCle(S) });
    if (!r.ok) return null;
    const lignes = await r.json();
    if (!Array.isArray(lignes)) return null;
    const moi = lignes.find((x) => x && String(x.compte) === String(compte));
    if (moi) { const v = Number(moi.rang); return Number.isInteger(v) && v >= 1 ? (v <= plafond ? v : -1) : null; }
    const prises = new Set(lignes.map((x) => Number(x && x.rang)));
    let gelees = new Set();
    const g = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/comptes_offre_liberations?owner=eq.${o}&plateforme=eq.${pf}&jusqua=gt.${encodeURIComponent(new Date(maintenant).toISOString())}&select=rang,compte`, { headers: sbCle(S) });
    if (g.ok) { const j = await g.json(); if (!Array.isArray(j)) return null; gelees = new Set(j.filter((x) => x && String(x.compte) !== String(compte)).map((x) => Number(x.rang))); }
    else if (g.status !== 404) return null;   // 404 : la 065 n'est pas appliquée, aucune place gelée
    for (let k = 1; k <= plafond; k++) if (!prises.has(k) && !gelees.has(k)) return 0;
    return -1;
  } catch (_) { return null; }
}
// La décision d'une place LUE : 0 (une place libre l'attend) vaut « oui » pour une vérification.
export const decisionPlaceLue = (plan, v) => (v === 0 ? 'ok' : decisionCompte(plan, v));
// Les comptes Vinted qui ont une place (pour l'écran : « 1/1 compte Vinted »). `null` = pas su.
export async function comptesOffreDe(owner, plateforme = 'vinted') {
  const S = service();
  if (!S || !UUID.test(String(owner || ''))) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/comptes_offre?owner=eq.${encodeURIComponent(owner)}&plateforme=eq.${encodeURIComponent(plateforme)}&select=compte,rang&order=rang.asc`, { headers: sbCle(S) });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j.map((x) => String(x && x.compte)).filter(uidValide) : null;
  } catch (_) { return null; }
}

// (21 déc., premier lancement) LES PLACES, POUR L'ÉCRAN « Comptes qui ont une place » : les places tenues (064) et les
// places gelées après une libération (065). Une des deux lectures ratée (065 pas appliquée, base muette) ⇒ `null`
// (« pas su » : rien n'est montré comme libre, aucun bouton ne libère sur une lecture ratée).
export async function placesOffreDe(owner, plafond, plateforme = 'vinted', maintenant = Date.now()) {
  const S = service();
  if (!S || !UUID.test(String(owner || '')) || !(Number.isInteger(plafond) && plafond >= 1)) return null;
  const lire = async (url) => {
    try { const r = await fetchAvecDelai(url, { headers: sbCle(S) }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; }
  };
  const o = encodeURIComponent(owner), p = encodeURIComponent(plateforme);
  const [places, liberations] = await Promise.all([
    lire(`${SUPABASE_URL}/rest/v1/comptes_offre?owner=eq.${o}&plateforme=eq.${p}&select=compte,rang,cree&order=rang.asc`),
    lire(`${SUPABASE_URL}/rest/v1/comptes_offre_liberations?owner=eq.${o}&plateforme=eq.${p}&jusqua=gt.${encodeURIComponent(new Date(maintenant).toISOString())}&select=rang,compte,jusqua`),
  ]);
  return etatPlaces(places, liberations, plafond, maintenant);
}
// (21 déc., premier lancement) LIBÉRER la place d'UN compte Vinted de CE compte VRM (migration 065). Le propriétaire est
// celui de la SESSION (la route le passe) : un vendeur ne libère jamais la place d'un autre. Rend le rang libéré, 0 (ce
// compte n'avait pas de place) ou `null` (pas su : rien n'a changé — la base n'a pas confirmé).
export async function libererPlace(owner, compte, plateforme = 'vinted') {
  const S = service();
  if (!S || !UUID.test(String(owner || '')) || !COMPTE_VINTED.test(String(compte || ''))) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_compte_offre_liberer`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_plateforme: plateforme, p_compte: String(compte), p_jours: GEL_PLACE_JOURS }),
    });
    if (!r.ok) return null;
    const v = await r.json();
    return Number.isInteger(v) && v >= 0 ? v : null;
  } catch (_) { return null; }
}

// Les phrases (le texte de l'écran passe par tr() dans l'app et l'extension, par `raison` ; celles-ci sont le repli).
const MOTS_PERIODE = { jour: 'aujourd’hui', mois: 'ce mois-ci', semaine: 'cette semaine' };
const NOMS_ACTION = { republication: 'republications', offre: 'offres acceptées', favori: 'messages aux favoris' };
// (23 déc., parcours 9,99 €) Les PRIX viennent de la source (plan-offres.js) — plus jamais « 10 € » ou « 20 € » écrits ici
// (le refus du 6e compte disait « Extension (10 €) … Tout VRM (20 €) » au client qui paie 9,99 €). Les noms sont ceux de l'écran
// des offres (`offres.nom.*` : Essentiel, Tout VRM).
const eur = (c) => `${(Number(c) / 100).toFixed(2).replace('.', ',')} €`;
const ESSENTIEL = `l’offre Starter (${eur(PRIX_EXTENSION_CENTIMES)})`, TOUT_VRM = `Pro (${eur(PRIX_PRO_CENTIMES)})`;
const PHRASE_PLAN_ESSENTIEL = `Ce geste est dans l’offre ${TOUT_VRM} : rien n’est parti. Change d’offre dans VRM (Paramètres → Abonnement).`;
const PHRASES = {
  plateforme: 'Cette plateforme n’est pas dans ton offre : rien n’est parti. Change d’offre dans VRM (Paramètres → Abonnement).',
  plan: `Ce geste fait partie des offres payantes : rien n’est parti. ${ESSENTIEL[0].toUpperCase()}${ESSENTIEL.slice(1)} l’ouvre sans limite.`,
  quota: (a) => `Limite de l’offre Gratuit atteinte (${QUOTAS_GRATUIT[a].plafond} ${NOMS_ACTION[a]} ${MOTS_PERIODE[QUOTAS_GRATUIT[a].periode]}) : rien n’est parti. ${ESSENTIEL[0].toUpperCase()}${ESSENTIEL.slice(1)} les ouvre sans limite.`,
  pasSu: 'Je n’ai pas pu compter ce geste : rien n’est parti. Réessaie dans un moment.',
  // (21 déc.) Les comptes Vinted de l'offre, Kops, et l'extension qui ne dit pas quel compte agit.
  // (23 déc.) Le refus d'un compte au-delà des places dit l'offre SUIVANTE et son prix (Gratuit ⇒ Essentiel, 5 comptes ;
  // Essentiel ⇒ Tout VRM, comptes illimités), et que rien n'est supprimé.
  comptes: (max) => (max > 1
    ? `Ton offre sert ${max} comptes Vinted : rien n’est parti pour celui-ci, rien n’est supprimé. Passe à ${TOUT_VRM} pour des comptes illimités (Paramètres → Abonnement).`
    : `Ton offre sert ${max} compte Vinted : rien n’est parti pour celui-ci, rien n’est supprimé. Passe à ${ESSENTIEL} (5 comptes) ou à ${TOUT_VRM} (comptes illimités), dans Paramètres → Abonnement.`),
  kops: `Kops est dans l’offre ${TOUT_VRM} : rien n’est lu. Change d’offre dans VRM (Paramètres → Abonnement).`,
  filigrane: 'Avec l’offre Pro : l’ancienne annonce reconnue et ton N° suivi. Change d’offre dans VRM (Paramètres → Abonnement).',
  negocier: `La négociation par paliers est dans l’offre ${TOUT_VRM} : aucune contre-offre n’est partie seule. Tu peux toujours en faire une à la main.`,
  compteInconnu: 'L’extension n’a pas dit quel compte Vinted agit : rien n’est parti. Mets l’extension à jour.',
  // (23 déc., Julien : « un compte Vinted connecté sur VRM ne peut pas être utilisé par un autre compte VRM »)
  compteAutre: 'Ce compte Vinted est déjà relié à un autre compte VRM : rien n’est parti. Écris au support si c’est le tien.',
};

// ── UN COMPTE VINTED = UN COMPTE VRM, AUSSI À LA PORTE DES GESTES (23 déc. 2026, lot accueil-parcours) ─────────────
// Julien : « quelqu'un ne peut pas créer plein de comptes VRM à la suite pour utiliser tous les abonnements gratuits ».
// La liaison le tenait déjà (api/vinted-connect.js, index unique global de `vinted_accounts`) ; la porte des gestes, non :
//   1. un geste pour un compte Vinted RELIÉ À UN AUTRE compte VRM est refusé (`compte-autre`), quelle que soit l'offre ;
//   2. les quotas du Gratuit se comptent AUSSI sur le compte Vinted (un propriétaire de compteur dérivé de son identifiant,
//      `ownerCompteVinted`) : délier puis relier ailleurs ne remet pas le mois à zéro ;
//   3. un essai sans carte en cours ne vaut pas pour un compte Vinted dont l'essai a DÉJÀ été pris par un autre compte VRM
//      (`essais_gratuits`, clé `vinted:…`) : ses gestes suivent la règle hors essai (le Gratuit, ses quotas).
// « Pas su » : refusé quand l'abonnement est obligatoire ; avant l'ouverture des paiements, rien ne change (comme les places).
// scripts/audit-compte-vinted-unique.cjs l'exécute, rouge sur le code d'avant, et le mute.
export function ownerCompteVinted(compte) {
  const h = createHash('sha256').update('vrm-quota:vinted:' + String(compte)).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
// Le compte VRM qui a relié ce compte Vinted : son uuid, `null` (personne) ou `undefined` (pas su).
export async function proprietaireVinted(compte) {
  const S = service();
  if (!S || !uidValide(compte)) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?vinted_user_id=eq.${encodeURIComponent(String(compte))}&select=owner&limit=1`, { headers: sbCle(S) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return j[0] && j[0].owner ? String(j[0].owner) : null;
  } catch (_) { return undefined; }
}
// (24 déc., compte-unique-tiers) LA RÈGLE, UNE SEULE FOIS : `chez` (ce que rend `proprietaireVinted`) ⇒ 'autre' (relié à UN
// AUTRE compte VRM) · 'libre' (personne, ou ce compte VRM) · `undefined` (pas su). La porte des gestes (`decisionServeur`) et
// les captures de Kops / Souk (api/_lib/tiers-comptes.js, par `decisionServeur` elle aussi) n'en ont pas d'autre.
export const verdictCompteVinted = (owner, chez) => (chez === undefined ? undefined : (chez && chez !== String(owner) ? 'autre' : 'libre'));
// (24 déc.) Un compte que l'outil tiers ne nomme que par son PSEUDO : les identifiants Vinted du registre qui portent
// EXACTEMENT ce login (`eq.`, jamais `ilike` : un « _ » y serait un joker). [] = aucun ; `undefined` = pas su.
// Une identité Vinted (unique chez Vinted à un instant), jamais une ressemblance ; elle sert à REFUSER, jamais à attribuer.
export async function idsVintedDeLogin(login) {
  const S = service();
  const l = String(login || '');
  if (!S || !/^[\p{L}\p{N}._-]{2,40}$/u.test(l)) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?login=eq.${encodeURIComponent(l)}&select=vinted_user_id&limit=10`, { headers: sbCle(S) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return [...new Set(j.map((x) => String((x && x.vinted_user_id) || '')).filter((v) => uidValide(v)))];
  } catch (_) { return undefined; }
}
// L'essai de ce compte Vinted a-t-il déjà été pris par UN AUTRE compte VRM ? true · false · `undefined` (pas su).
export async function essaiVintedAilleurs(compte, owner) {
  const S = service();
  if (!S || !uidValide(compte)) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_gratuits?cle=eq.${encodeURIComponent('vinted:' + String(compte))}&select=owner&limit=1`, { headers: sbCle(S) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return !!(j[0] && String(j[0].owner || '') !== String(owner));
  } catch (_) { return undefined; }
}

// (26 déc., relecture des accès) Un compte Vinted relié APRÈS le début de l'essai n'était noté nulle part. Au premier vrai geste
// pendant l'essai, SON compte Vinted (la base dit qu'il est à lui, jamais sur la foi de la demande) est noté une fois. Raté ⇒ le
// geste part quand même : on renote au suivant.
const _essaisNotes = new Set();
export async function noterEssaiVinted(compte, owner) {
  const S = service(), k = owner + ':' + compte;
  if (!S || !uidValide(compte) || !owner || _essaisNotes.has(k)) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_gratuits?on_conflict=cle`, { method: 'POST',
      headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify([{ cle: 'vinted:' + String(compte), owner, cree: new Date().toISOString() }]) });
    if (r.ok) { if (_essaisNotes.size > 5000) _essaisNotes.clear(); _essaisNotes.add(k); }
    return r.ok;
  } catch (_) { return false; }
}

// ── LA PORTE DES GESTES : POST /api/compte?mode=permis { sorte, site, cle?, verifier? } ─────────────────────────
// L'extension la demande AVANT chaque geste chez un site (republier, message à un favori, relier un achat, offre,
// baisse, bordereau, clic) — et l'app avant un geste qu'elle commande. Le serveur décide (plan lu ici, quota décompté
// ici) ; un refus dit pourquoi. Rien d'autre : la route ne touche ni Vinted ni les données du vendeur.
// `cle` : l'identité du geste (l'annonce republiée, le message, l'achat) — un geste en plusieurs requêtes ne se compte
// qu'une fois. `verifier: true` : la même décision SANS rien décompter (les moteurs qui regardent s'ils peuvent agir).
// `deps` : { utilisateurDe, accesDe(req) } d'api/compte.js (le propriétaire de l'installation : tout, toujours).
const CLE_GESTE = /^[\w:.-]{1,120}$/;
// LA DÉCISION, utilisable par toute route serveur (permis, file des favoris…). `acc` : { proprietaire, obligatoire } lu
// de la base (`vrm_acces`, au nom du vendeur). Rend { ok, status, plan, raison, message, action, quota }.
export async function decisionServeur(owner, acc, sorte, site, { cle = null, verifier = false, compte = null, maintenant = Date.now(), rangCompteDe = null, placeLueDe = null } = {}) {
  // (22 déc., Julien : lancement VINTED SEUL) La plateforme est-elle OUVERTE à ce compte ? (api/_lib/plateformes-ouvertes.js)
  // Le propriétaire de l'installation : les quatre ; tout autre compte, et « pas su » : Vinted seul. Fermée ⇒ rien ne part,
  // quel que soit le geste (capter une page compris : la sorte 'plateforme' de l'extension).
  const proprio = estProprietaireInstallation({ uid: owner, acces: acc });
  if (plateformePO(site) && !plateformeOuverte({ proprietaire: proprio }, site)) return { ok: false, status: 403, plan: null, raison: 'bientot', message: PHRASE_BIENTOT };
  // Le propriétaire prouvé par VRM_OWNER_UID quand la base n'a pas répondu : il garde tout (jamais enfermé dehors).
  if ((!acc || typeof acc !== 'object') && proprio === true) acc = { proprietaire: true, obligatoire: false };
  // (21 déc.) L'accès pas lu (`acc` absent) : pas su ⇒ rien ne part (avant, il valait « libre »).
  if (!acc || typeof acc !== 'object') return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };
  if (acc.refusVoirComme) return { ok: false, status: 403, plan: null, raison: 'voir-comme', message: '« Voir comme » est réservé au propriétaire de VRM.' };
  const p = await planServeur(owner, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, maintenant, simule: acc.voirComme || null });
  if (p.pasSu) return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };
  // (23 déc.) Un compte Vinted, un compte VRM : le geste d'un compte relié ailleurs ne part pas ; un essai déjà pris par ce
  // compte Vinted ailleurs ne s'applique pas à lui (la règle hors essai) — voir `ownerCompteVinted` plus haut.
  const vintedDit = plateformeDe(site) === 'vinted' && uidValide(compte) && !acc.proprietaire;
  let regle = p.regle, planGeste = p.plan;
  if (vintedDit) {
    const chez = await proprietaireVinted(compte);
    // Un bordereau (obligation d'envoi, l'acheteur a payé) ne s'arrête jamais sur un « pas su ».
    if (chez === undefined && acc.obligatoire === true && sorte !== 'bordereau') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
    if (verdictCompteVinted(owner, chez) === 'autre') return { ok: false, status: 403, plan: p.plan, raison: 'compte-autre', message: PHRASES.compteAutre };
    if (!p.toutOuvert && p.essai && essaiEnCours(p.essai, maintenant)) {
      const horsEssai = planEffectif({ proprietaire: false, obligatoire: !!acc.obligatoire, statut: p.ligne === undefined ? undefined : (p.ligne ? String(p.ligne.statut || '') : ''), planAbonnement: p.ligne && planValide(p.ligne.plan) ? p.ligne.plan : null, essai: null, impayeDepuis: p.ligne ? p.ligne.impaye_depuis || null : null, maintenant });
      if (horsEssai !== p.plan) {
        const ailleurs = await essaiVintedAilleurs(compte, owner);
        if (ailleurs === undefined && acc.obligatoire === true && sorte !== 'bordereau') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
        if (ailleurs === true) { planGeste = horsEssai; regle = regleVentes({ plan: horsEssai }); }
        else if (ailleurs === false && !verifier && !acc.voirComme && String(chez || '') === String(owner)) await noterEssaiVinted(compte, owner);
      }
    }
  }
  const d = decisionGeste(regle, site, sorte, { cle, verifier });
  // (24 déc.) À 9,99 €, un geste « plan » (relier un achat) est dans Tout VRM : jamais « fait partie des offres payantes » à qui paie déjà.
  // ⚠️ (29 déc., revue api-sécurité) Au Gratuit, la phrase « Starter l'ouvre » ne vaut que si Starter l'ouvre VRAIMENT
  // (relier un achat est dans Pro : le vendeur payait 9,99 € pour un nouveau refus). On demande à la même règle.
  const starterOuvre = () => { try { return decisionGeste(regleVentes({ plan: PLAN_EXTENSION }), site, sorte, { cle, verifier }).ok === true; } catch (_) { return true; } };
  if (!d.ok) return { ok: false, status: 403, plan: planGeste, raison: d.raison, message: d.raison === 'plan' && (planGeste === 'extension' || !starterOuvre()) ? PHRASE_PLAN_ESSENTIEL : PHRASES[d.raison] };
  // (21 déc.) LE COMPTE VINTED du geste : dans les places de l'offre (Gratuit 1, Extension 5). Une offre qui limite et un
  // compte pas dit (extension d'avant) ou pas lu ⇒ refusé ; au-delà ⇒ refusé, avec la phrase et le bouton d'offre.
  const max = droitsDuPlan(planGeste).comptesVinted;
  // (22 déc., QA D4) Un BORDEREAU n'est jamais refusé pour un compte : c'est une obligation d'envoi (l'acheteur a payé).
  // (22 déc., QA D3) Une VÉRIFICATION lit la place sans la prendre ; seul le vrai geste en prend une.
  // (22 déc., avant la 063/064) Tant que l'abonnement n'est PAS obligatoire (la production aujourd'hui), aucune porte de
  // comptes : exactement comme avant (la table et la fonction de la 064 peuvent manquer — jamais un geste refusé pour ça).
  // Obligatoire : une place pas lue reste « pas su » ⇒ refusé.
  // (23 déc., « Voir comme ») La vue ne prend ni place de compte ni quota : le plan décide, rien n'est écrit.
  if (acc.voirComme) return { ok: true, status: 200, plan: p.plan, quota: d.quota ? { utilise: 0, plafond: QUOTAS_GRATUIT[d.quota].plafond, periode: QUOTAS_GRATUIT[d.quota].periode, simule: true } : null, action: d.quota || undefined, simule: true };
  if (acc.obligatoire === true && p.plan && max != null && plateformeDe(site) === 'vinted' && sorte !== 'bordereau') {
    if (!uidValide(compte)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-inconnu', message: PHRASES.compteInconnu };
    const dc = verifier ? decisionPlaceLue(planGeste, await (placeLueDe || placeLue)(owner, 'vinted', compte, max, { maintenant }))
      : decisionCompte(planGeste, await (rangCompteDe || rangCompte)(owner, 'vinted', compte, max));
    if (dc === 'pas-su') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
    if (dc !== 'ok') return { ok: false, status: 403, plan: p.plan, raison: 'comptes', comptes: { plafond: max }, message: PHRASES.comptes(max) };
  }
  if (!d.quota) return { ok: true, status: 200, plan: p.plan, ...(p.toutOuvert ? { planPaye: p.planPaye } : {}), quota: null };
  const q = QUOTAS_GRATUIT[d.quota];
  // (23 déc.) Le compteur du compte Vinted (s'il est dit) en plus de celui du compte VRM : le plus haut des deux compte.
  const ownerV = vintedDit ? ownerCompteVinted(compte) : null;
  if (verifier) {
    const qs = await quotasDe(owner, planGeste, maintenant);
    const qv = ownerV ? await quotasDe(ownerV, planGeste, maintenant) : null;
    const luO = qs && qs[d.quota] ? qs[d.quota].utilise : null;
    const luV = ownerV ? (qv && qv[d.quota] ? qv[d.quota].utilise : null) : 0;
    const lu = luO === null || luV === null ? null : Math.max(luO, luV);
    if (lu === null) return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
    if (lu >= q.plafond) return { ok: false, status: 429, plan: p.plan, raison: 'quota', action: d.quota, quota: { utilise: lu, plafond: q.plafond, periode: q.periode }, message: PHRASES.quota(d.quota) };
    return { ok: true, status: 200, plan: p.plan, action: d.quota, verifie: true, quota: { utilise: lu, plafond: q.plafond, periode: q.periode } };
  }
  const cleOk = cle && CLE_GESTE.test(String(cle)) ? String(cle) : null;
  // Le compteur du compte Vinted d'abord (refusé ⇒ celui du compte VRM n'est pas touché), puis celui du compte VRM.
  const nV = ownerV ? await prendreQuota(ownerV, d.quota, maintenant, cleOk) : 0;
  const nO = nV === null || nV < 0 ? nV : await prendreQuota(owner, d.quota, maintenant, cleOk);
  const n = nO === null || nO < 0 ? nO : Math.max(nO, nV);
  if (n === null) return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
  if (n < 0) return { ok: false, status: 429, plan: p.plan, raison: 'quota', action: d.quota, quota: { utilise: q.plafond, plafond: q.plafond, periode: q.periode }, message: PHRASES.quota(d.quota) };
  return { ok: true, status: 200, plan: p.plan, action: d.quota, quota: { utilise: n, plafond: q.plafond, periode: q.periode } };
}
// `vrm_acces` lu AU NOM du vendeur (son jeton) : { proprietaire, obligatoire } ; `undefined` = pas su.
export async function accesDeRequete(req) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_acces`, { method: 'POST', headers: { ...entetesVendeur(req), 'Content-Type': 'application/json' }, body: '{}' });
    if (!r.ok) return undefined;
    const j = await r.json();
    const acc = j && typeof j === 'object' ? { proprietaire: j.proprietaire === true, obligatoire: j.obligatoire === true } : undefined;
    // (23 déc., « Voir comme ») propriétaire ⇒ l'accès d'un client de la vue ; tout autre compte qui la pose ⇒ refusé.
    const v = appliquerVoirComme(req, acc);
    return v.refus ? (acc === undefined ? undefined : { ...acc, refusVoirComme: true }) : v.acc;
  } catch (_) { return undefined; }
}
// (22 déc., Julien : Leboncoin, Vestiaire et eBay « Bientôt ») La plateforme est-elle OUVERTE à ce compte ?
// (api/_lib/plateformes-ouvertes.js) Le propriétaire de l'installation : les quatre ; tout autre compte, et « pas su » :
// Vinted seul. Fermée ⇒ rien ne part, quel que soit le geste ou l'offre. Une porte À PART de la règle des offres
// (`decisionServeur` reste la règle des plans, jugée par ses audits) : la route des gestes la passe AVANT elle.
export function porteBientot(owner, acc, site) {
  if (!plateformePO(site)) return null;
  if (plateformeOuverte({ proprietaire: estProprietaireInstallation({ uid: owner, acces: acc }) }, site)) return null;
  return { ok: false, status: 403, plan: null, raison: 'bientot', message: PHRASE_BIENTOT };
}
export async function routePermis(req, res, corps, deps) {
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: PHRASES.pasSu });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  const sorte = String((corps && corps.sorte) || '');
  const site = String((corps && corps.site) || '');
  if (!SORTES_GESTE.includes(sorte) || !plateformeDe(site)) return repondre(res, 400, { ok: false, raison: 'demande' });
  const acc = await deps.accesDe(req);
  const porte = porteBientot(u.id, acc, site);   // (22 déc.) « Bientôt » d'abord : jamais « paie pour l'avoir » sur une plateforme fermée
  if (porte) { const { status: st, ...corpsP } = porte; return repondre(res, st, corpsP); }
  const d = await decisionServeur(u.id, acc, sorte, site, { cle: corps && corps.cle != null ? String(corps.cle) : null, verifier: !!(corps && corps.verifier === true), compte: corps && corps.compte != null ? String(corps.compte) : null });
  const { status, ...corpsR } = d;
  // (22 déc.) Un oui sur Leboncoin, Vestiaire ou eBay le DIT (`ouverte`) : seul un tel oui récent sert de repli à
  // l'extension quand le serveur se tait (un oui d'avant le lancement Vinted seul ne rouvre rien).
  if (d.ok && plateformePO(site) && plateformePO(site) !== 'vinted') corpsR.ouverte = true;
  return repondre(res, status, corpsR);
}

// ── L'ESSAI SANS CARTE : POST /api/compte?mode=essai-sans-carte { plan: 'extension' | 'pro' | 'illimite', plateforme? } ──────────
// Julien (20 déc.) : 3 jours sans engagement, sans carte ; un essai par compte. (22 déc., 17 h 53) TOUTES les offres
// payantes (10, 20, 25 €), UN essai par compte toutes offres confondues ; à la fin, retour au Gratuit, rien supprimé. « Une fois » est tenu par TROIS identités : le compte VRM (clé primaire de `essais_sans_carte`),
// l'e-mail VÉRIFIÉ et les comptes Vinted / sites déjà reliés (`essais_gratuits`, la même table que l'ancien essai par
// carte : qui a déjà eu un essai, par l'une ou l'autre voie, n'en a pas un second).
// `deps` : { utilisateurDe, accesDe, ligneDe, lireVintedIds(owner), essaiDejaUtilise(email, ids), enregistrerEssai(owner, email, ids, ref) }.
export async function routeEssaiSansCarte(req, res, corps, deps) {
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton compte. Réessaie dans un instant.' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  // (1er janv. 2027) Caisse fermée : VRM est gratuit — un essai ouvert maintenant brûlerait le seul du client. Rien n'est lu ni écrit.
  if (!paiementsOuverts()) return repondre(res, 503, REFUS_PAIEMENTS_FERMES);
  const plan = String((corps && corps.plan) || '');
  if (!PLANS_ESSAI.includes(plan)) return repondre(res, 400, { ok: false, raison: 'plan', message: 'L’essai gratuit existe pour les offres à 9,99 €, 19,99 € et 24,99 €.' });
  // (24 déc., Julien : « Toutes les offres ») 24,99 a son essai ; (23 déc., train 6) pas tant qu'eBay est « Bientôt » (la même liste, plan-regle).
  if (plan === PLAN_ILLIMITE && !illimiteOuvertAuxClients()) return repondre(res, 409, { ok: false, raison: 'bientot', message: 'L’offre à 24,99 € (Vinted et eBay) arrive avec eBay, bientôt.' });
  // (22 déc., grille) 10 € et 20 € : UNE plateforme choisie parmi celles ouvertes aux clients (`PLATEFORMES_EXTENSION`).
  const unePf = plan === PLAN_PRO || plan === PLAN_EXTENSION;
  // (24 déc., Julien : « une pour Vinted et une pour eBay ») Le site de l'essai : la même règle que le paiement (`siteAuPaiement`).
  // (24 déc., train app 7) depuis le panneau de l'extension (Origin chrome-extension://), sans site ⇒ la version Vinted (api/compte.js `checkout`).
  const depuisExtension = /^(chrome|moz)-extension:\/\//.test(String((req && req.headers && req.headers.origin) || ''));
  const site = siteAuPaiement(plan, unePf ? ((corps && corps.plateforme) || (depuisExtension ? 'vinted' : '')) : '');
  const plateforme = unePf && site.ok ? site.plateforme : '';
  if (unePf && !site.ok) return repondre(res, 400, { ok: false, raison: 'plateforme', message: site.raison === 'bientot' ? 'Ce site arrive bientôt : choisis la version Vinted.' : 'Choisis ton site (Vinted ou eBay) pour commencer l’essai.' });
  if (!u.emailConfirme) return repondre(res, 403, { ok: false, raison: 'email', message: 'Confirme ton adresse e-mail (le lien reçu à l’inscription) pour commencer l’essai.' });
  const S = service();
  if (!S) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'L’essai n’est pas encore ouvert. Réessaie plus tard.' });
  const [acc, ligne] = await Promise.all([deps.accesDe(req), deps.ligneDe(req)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton abonnement. Réessaie dans un instant.' });
  if (acc && acc.proprietaire) return repondre(res, 409, { ok: false, raison: 'proprietaire', message: 'Ton compte a déjà tout : rien à essayer.' });
  // (23 déc.) `en_pause` : toujours abonné (une pause de son abonnement), pas d'essai gratuit pour la combler.
  // (23 déc., accueil-parcours) L'abonné EXTENSION en règle (statut `active`) a droit à SON essai de Tout VRM (un par compte VRM et par
  // compte Vinted, comme tout le monde) ; tout autre abonnement vivant (pause comprise) : déjà abonné. Le plan lu de la ligne (`plan`).
  const abonneExtension = !!ligne && String(ligne.statut || '') === 'active' && ligne.plan === PLAN_EXTENSION;
  if (ligne && ['active', 'trialing', 'past_due', 'en_pause'].includes(String(ligne.statut || '')) && !abonneExtension) return repondre(res, 409, { ok: false, raison: 'deja', message: 'Tu es déjà abonné.' });
  const deja = await lireEssaiSansCarte(u.id);
  if (deja === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'L’essai n’est pas encore ouvert. Réessaie plus tard.' });
  if (deja) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });
  const ids = await deps.lireVintedIds(u.id);
  const utilise = await deps.essaiDejaUtilise(u.email, ids);
  if (utilise === null) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu vérifier ton essai. Réessaie dans un instant.' });
  if (utilise === true) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Un essai gratuit a déjà été utilisé avec cette adresse ou ce compte Vinted.' });
  const debut = new Date(), fin = new Date(debut.getTime() + ESSAI_JOURS * JOUR_MS);
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/essais_sans_carte`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([{ owner: u.id, plan, plateforme: plateforme || null, debut: debut.toISOString(), fin: fin.toISOString() }]),
    });
    if (r.status === 409) return repondre(res, 409, { ok: false, raison: 'essai-utilise', message: 'Tu as déjà eu ton essai gratuit.' });
    if (!r.ok) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'L’essai n’a pas pu commencer. Réessaie dans un instant.' });
  } catch (_) { return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'L’essai n’a pas pu commencer. Réessaie dans un instant.' }); }
  // L'e-mail et les comptes Vinted marqués « essai utilisé » ; raté ⇒ l'essai a commencé (le compte VRM le garde).
  await deps.enregistrerEssai(u.id, u.email, Array.isArray(ids) ? ids : [], 'sans-carte').catch(() => false);
  return repondre(res, 200, { ok: true, essaiServeur: { plan, plateforme: plateforme || null, debut: debut.toISOString(), fin: fin.toISOString() } });
}

// ── L'OFFRE DE LANCEMENT (Julien, 20 déc. ; 22 déc. : −30 % aux 20 premiers) : les 100 PREMIERS payants ont −10 % à vie ; les suivants −10 % sur le
//    premier mois. Deux coupons chez Stripe (geste de Julien, ids fixes) : `vrm_lancement_vie` (10 %, « forever ») et
//    `vrm_bienvenue_mois` (10 %, « once »). Un coupon absent ou différent (autre pourcentage, autre durée) ⇒ rien n'est
//    posé et l'offre n'est pas affichée : jamais une remise promise que Stripe n'appliquerait pas.
//    Le rang est pris au PREMIER PAIEMENT RÉUSSI (webhook `invoice.paid`, montant > 0), par la base, sous verrou :
//    un paiement abandonné ne prend pas de place, et deux paiements au même instant ne font pas 101.
export const PLACES_LANCEMENT = 100;
export const REMISE_LANCEMENT_POURCENT = 10;
export const COUPON_LANCEMENT_VIE = 'vrm_lancement_vie';
export const COUPON_BIENVENUE_MOIS = 'vrm_bienvenue_mois';
// (22 déc., 17 h 55, décision de Julien) Les 20 PREMIERS payants : −30 % À VIE sur l'offre choisie (10 € → 7 €, 20 € → 14 €,
// 25 € → 17,50 €) ; du 21e au 100e : −10 % à vie (ci-dessus). Les deux ne s'additionnent JAMAIS : un abonnement porte UN
// coupon (`discounts: [un seul]`, qui remplace tout coupon posé avant — bienvenue, filleul, partenaire). Le rang reste celui
// de la base (`offre_lancement`, 063, compteur sous verrou : jamais deux rangs 20) ; une personne qui résilie et revient
// garde sa ligne, donc son rang et sa remise.
export const PLACES_PREMIERS = 20;
export const REMISE_PREMIERS_POURCENT = 30;
export const COUPON_PREMIERS_VIE = 'vrm_premiers_vie';
// Le coupon d'un rang (un seul, jamais deux) : 1 à 20 ⇒ −30 % ; 21 à 100 ⇒ −10 % ; au-delà ou illisible ⇒ aucun.
export function couponDuRang(rang) {
  if (!Number.isInteger(rang) || rang < 1) return null;
  if (rang <= PLACES_PREMIERS) return Object.freeze({ id: COUPON_PREMIERS_VIE, pourcent: REMISE_PREMIERS_POURCENT });
  if (rang <= PLACES_LANCEMENT) return Object.freeze({ id: COUPON_LANCEMENT_VIE, pourcent: REMISE_LANCEMENT_POURCENT });
  return null;
}
async function couponConforme(stripeApi, id, duree, pourcent = REMISE_LANCEMENT_POURCENT) {
  try {
    const r = await stripeApi('GET', `coupons/${encodeURIComponent(id)}`);
    const c = r && r.ok ? r.data : null;
    return !!(c && c.id === id && c.valid !== false && Number(c.percent_off) === pourcent && c.duration === duree);
  } catch (_) { return false; }
}
// Les DEUX coupons « à vie » conformes, ou l'offre de lancement reste fermée (jamais une place prise sans SA remise).
async function couponsLancementPrets(stripeApi) {
  const [a, b] = await Promise.all([couponConforme(stripeApi, COUPON_PREMIERS_VIE, 'forever', REMISE_PREMIERS_POURCENT), couponConforme(stripeApi, COUPON_LANCEMENT_VIE, 'forever', REMISE_LANCEMENT_POURCENT)]);
  return a && b;
}
// Le coupon « premier mois » à poser au paiement (tout nouvel abonné mensuel), ou `null`.
export async function couponBienvenue(stripeApi) {
  return (await couponConforme(stripeApi, COUPON_BIENVENUE_MOIS, 'once')) ? COUPON_BIENVENUE_MOIS : null;
}
// (23 déc., piège légal n° 5 : « avant de payer, le prix qu'il paiera vraiment ») LA REMISE DU PREMIER PAIEMENT, une seule
// règle lue par le paiement (`mode=checkout`, qui pose le coupon) ET par l'écran (`mode=abonnement`, qui dit le prix
// réduit juste avant « S'abonner »). Un PREMIER abonnement mensuel seulement (déjà client Stripe ou à l'année ⇒ rien).
// (22 déc., décision de Julien) « pas de cumul » : UNE remise, la MEILLEURE (`meilleureRemise`), parmi, chacun vérifié :
// le coupon du partenaire (relu chez Stripe), la remise du filleul d'un parrain (−10 % le 1er mois), le −10 % de tout
// abonné venu par un code partenaire, l'offre de bienvenue `vrm_bienvenue_mois` (−10 % le 1er mois, s'il existe chez Stripe).
// `partenaire`, `filleul`, `codePartenaire` : des fonctions qui rendent l'id du coupon, '' (aucun) ou `undefined` (pas su).
// Rend `{ pasSu: 'partenaire' | 'filleul' | 'code' }` (le paiement refuse, l'écran ne dit aucune remise), `null` (aucune)
// ou `{ coupon, source, pourcent, premierMoisSeul }` (source : 'partenaire' · 'parrainage' · 'code' · 'lancement').
// (23 déc., affiliation) `places` : une fonction qui rend les places de lancement restantes (`placesLancement`) — s'il en
// reste, le coupon « à vie » ATTENDU est candidat dès le premier paiement (un des 20 premiers paie −30 % dès le 1er mois,
// pas −10 % puis −30 %) ; la meilleure remise gagne toujours (forever 30 % > 10 % le 1er mois). Le rang réel reste pris au
// premier paiement réussi (`remiseLancement`), qui corrige le coupon si la place est partie entre-temps.
export async function remisePremierPaiement({ clientStripe = false, annuel = false, partenaire, filleul, codePartenaire, stripeApi, places, meilleure = meilleureRemise } = {}) {
  if (clientStripe || annuel) return null;
  const lire = async (f) => (typeof f === 'function' ? f() : '');
  const coupon = await lire(partenaire);
  if (coupon === undefined) return { pasSu: 'partenaire' };
  const remise = coupon ? '' : await lire(filleul);
  if (remise === undefined) return { pasSu: 'filleul' };
  const candidats = [];
  if (coupon) {
    let c = null;
    try { c = await stripeApi('GET', `coupons/${encodeURIComponent(coupon)}`); } catch (_) { c = null; }
    if (c && c.ok && c.data && c.data.id === coupon && c.data.valid !== false && Number(c.data.percent_off) > 0) candidats.push({ coupon, pourcent: Number(c.data.percent_off), duree: c.data.duration, mois: c.data.duration_in_months, sorte: 'partenaire' });
  }
  const F = { pourcent: COUPON_FILLEUL.percent_off, duree: COUPON_FILLEUL.duration, mois: COUPON_FILLEUL.duration_in_months };
  if (remise) candidats.push({ coupon: remise, ...F, sorte: 'parrainage' });
  const remiseCode = await lire(codePartenaire);
  if (remiseCode === undefined) return { pasSu: 'code' };
  if (remiseCode) candidats.push({ coupon: remiseCode, ...F, sorte: 'code' });
  const bienvenue = await couponBienvenue(stripeApi);
  if (bienvenue) candidats.push({ coupon: bienvenue, pourcent: REMISE_LANCEMENT_POURCENT, duree: 'once', mois: 1, sorte: 'lancement' });
  const pl = typeof places === 'function' ? await Promise.resolve(places()).catch(() => null) : null;
  if (pl && Number(pl.restantesPremiers) > 0) candidats.push({ coupon: COUPON_PREMIERS_VIE, pourcent: REMISE_PREMIERS_POURCENT, duree: 'forever', mois: null, sorte: 'premiers' });
  else if (pl && Number(pl.restantes) > 0) candidats.push({ coupon: COUPON_LANCEMENT_VIE, pourcent: REMISE_LANCEMENT_POURCENT, duree: 'forever', mois: null, sorte: 'lancement-vie' });
  const choisi = meilleure(candidats);
  const g = candidats.find((x) => x.coupon === choisi);
  if (!g) return null;
  return { coupon: g.coupon, source: g.sorte, pourcent: g.pourcent > 0 && g.pourcent < 100 ? g.pourcent : null,
    premierMoisSeul: g.duree === 'once' || (g.duree === 'repeating' && Number(g.mois) === 1) };
}
// Les places restantes, ou `null` (pas su / coupons absents) : `{ restantes, restantesPremiers }` — la première sur 100
// (−10 %), la seconde sur 20 (−30 %), lues du même compte de la base.
export async function placesLancement(stripeApi) {
  const S = service();
  if (!S) return null;
  if (!(await couponsLancementPrets(stripeApi))) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/offre_lancement?select=rang`, { headers: { ...sbCle(S), Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) return null;
    const total = Number(String(r.headers.get('content-range') || '').split('/')[1]);
    if (!Number.isInteger(total) || total < 0) return null;
    return { restantes: Math.max(0, PLACES_LANCEMENT - total), restantesPremiers: Math.max(0, PLACES_PREMIERS - total) };
  } catch (_) { return null; }
}
// Au premier paiement réussi : prend une place (une fois par compte) et pose le coupon « à vie » sur SON abonnement.
// Rend `{ ok, rang }` ; `ok:false` = à rejouer (Stripe rejoue le webhook). Plus de place / coupon absent ⇒ ok, rien.
// (24 déc., D9 — CGV art. 3 « Offre de lancement » : 30 % à vie du 1er au 20e, 10 % à vie du 21e au 100e, « les abonnés
// suivants » 10 % sur le premier mois seulement) UNE REMISE À VIE SANS SA PLACE PROUVÉE NE RESTE JAMAIS : au-delà de la
// 100e place (la base rend `null`), rang illisible, 063 absente, coupons pas conformes, base injoignable — tout « pas su »
// ⇒ RIEN n'est accordé : un coupon « à vie » vu sur la facture est retiré. Un « pas su » passager rend aussi `ok:false`
// (Stripe rejoue : la place prouvée au rejeu repose SON coupon, la facture rejouée est la même).
export async function remiseLancement(owner, facture, stripeApi) {
  const S = service();
  const montant = Number(facture && facture.amount_paid);
  // L'abonnement de la facture, sous les DEUX formes de l'API Stripe : `parent.subscription_details.subscription` (versions
  // récentes) ou `subscription` (anciennes) — chaîne ou objet développé.
  const brutSub = (facture && facture.parent && facture.parent.subscription_details && facture.parent.subscription_details.subscription) || (facture && facture.subscription);
  const subId = typeof brutSub === 'string' ? brutSub : (brutSub && brutSub.id);
  if (!subId) return { ok: true, rang: null };
  // (24 déc.) La clé d'idempotence porte la FACTURE : un retrait puis une remise sur deux factures du même jour (prorata d'une
  // montée) ne se répondent pas l'un l'autre depuis le cache de Stripe ; le rejeu d'une MÊME facture garde la même clé.
  const fid = /^in_[A-Za-z0-9]+$/.test(String((facture && facture.id) || '')) ? `-${facture.id}` : '';
  // Un coupon « à vie » ATTENDU au paiement (posé par `remisePremierPaiement` quand il restait des places à l'écran).
  const posee = facture && Array.isArray(facture.discounts) ? facture.discounts : [];
  const remises = facture && Array.isArray(facture.total_discount_amounts) ? facture.total_discount_amounts : [];
  const vu = JSON.stringify([posee, remises, facture && facture.discount]);
  const aVie = vu.includes(COUPON_PREMIERS_VIE) || vu.includes(COUPON_LANCEMENT_VIE);
  // Retire le coupon « à vie » (le premier mois déjà payé reste tel quel). `rejouer` : le rang n'est pas su pour une raison
  // passagère ⇒ `ok:false` même après le retrait (Stripe rejoue et repose la remise si la place est prouvée).
  const retirer = async (rejouer = false) => {
    if (!aVie) return { ok: true, rang: null };
    let p = null;
    try { p = await stripeApi('POST', `subscriptions/${encodeURIComponent(subId)}`, { discounts: '' }, `vrm-lanc-retire-${owner}-${subId}${fid}`); } catch (_) { p = null; }
    if (!(p && p.ok)) return { ok: false };
    return rejouer ? { ok: false, retire: true } : { ok: true, rang: null, retire: true };
  };
  // Une facture à 0 € (crédit de parrain qui couvre tout) ne prend pas de place et ne touche à rien.
  if (!UUID.test(String(owner || '')) || !(montant > 0)) return { ok: true, rang: null };
  if (!S) return retirer(true);
  // Coupons pas conformes (ou pas relus) : aucune place prise ; le coupon vu sur la facture est retiré, et rejoué.
  if (!(await couponsLancementPrets(stripeApi))) return retirer(true);
  let rang;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_lancement_place`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_places: PLACES_LANCEMENT }),
    });
    if (r.status === 404) return retirer();   // 063 absente : l'offre reste fermée, aucune remise à vie
    if (!r.ok) return aVie ? retirer(true) : { ok: false };
    rang = await r.json();
  } catch (_) { return aVie ? retirer(true) : { ok: false }; }
  const coupon = couponDuRang(rang);
  // Plus de place (la 101e et au-delà : `null`) ou rang illisible : aucune remise à vie, celle de la facture est retirée.
  if (!coupon) return retirer();
  // UN seul coupon (il remplace tout autre) : jamais −30 % + −10 %, ni avec le premier mois, le filleul ou un code partenaire.
  const p = await stripeApi('POST', `subscriptions/${encodeURIComponent(subId)}`, { discounts: [{ coupon: coupon.id }], metadata: { vrm_lancement_rang: String(rang), vrm_lancement_remise: String(coupon.pourcent) } }, `vrm-lanc-${owner}-${subId}-${coupon.id}${fid}`);
  return p && p.ok ? { ok: true, rang, coupon: coupon.id } : { ok: false };
}
