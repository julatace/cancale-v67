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
  PLAN_GRATUIT, PLAN_SOLO, PLAN_PRO, PLAN_EXTENSION, PLANS_ESSAI, QUOTAS_GRATUIT, ACTIONS_QUOTA, SORTES_GESTE,
  planEffectif, planValide, regleVentes, decisionGeste, periodeQuota, plateformeValide, plateformeDe, essaiEnCours,
  droitsDuPlan, decisionCompte, uidValide,
} from './plan-regle.js';
import { plateformePO, plateformeOuverte, estProprietaireInstallation, PHRASE_BIENTOT } from './plateformes-ouvertes.js';   // (22 déc., Julien) « Bientôt »
import { ESSAI_JOURS } from './essai-regle.js';
import { etatPlaces, COMPTE_VINTED, GEL_PLACE_JOURS } from './places-offre.js';   // (21 déc., premier lancement)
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
    let x = await lire('statut,fin_periode,plan,comptes_vendeurs');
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

// LE PLAN EFFECTIF d'un compte, tout lu côté serveur. `{ plan, regle, essai, finAncien }`.
// `plan` : 'gratuit' · 'extension' · 'solo' · 'pro' · `null` (pas su ⇒ libre).
export async function planServeur(owner, { proprietaire = false, obligatoire = false, planStripe, ligne: ligneLue, maintenant = Date.now() } = {}) {
  if (proprietaire === true) return { plan: PLAN_PRO, regle: regleVentes({ proprietaire: true }), essai: null, finAncien: null };
  // `ligne` : la ligne `abonnements` déjà lue par l'appelant (mode=abonnement la lit avec la session) — pas relue.
  const [ligne, essai] = await Promise.all([ligneLue && typeof ligneLue === 'object' ? ligneLue : ligneServeur(owner), lireEssaiSansCarte(owner)]);
  // Le plan d'un abonnement vivant : celui lu chez Stripe à l'instant si l'appelant l'a (mode=abonnement), sinon celui
  // que le webhook signé a rangé dans la ligne.
  const planAbonnement = planStripe !== undefined ? planStripe : (ligne && planValide(ligne.plan) ? ligne.plan : null);
  // Ligne pas lue ⇒ `null` (pas su) ; aucune ligne ⇒ statut vide (Gratuit, sauf essai en cours).
  const statut = ligne === undefined ? undefined : (ligne ? String(ligne.statut || '') : '');
  // L'essai pas lu (063 absente) : on ne l'invente pas — un compte sans abonnement reste Gratuit.
  const plan = planEffectif({ proprietaire, obligatoire, statut, planAbonnement, essai: essai || null, maintenant });
  // (21 déc.) « Une porte qu'on ne sait pas lire n'ouvre jamais » : abonnement obligatoire et SA ligne pas lue ⇒ `pasSu`
  // (la route `permis` refuse, 503) — jamais « libre » sur un hoquet de la base.
  const pasSu = obligatoire === true && statut === undefined;
  const pfEssai = essai && essaiEnCours(essai, maintenant) && plateformeValide(essai.plateforme) ? essai.plateforme : null;
  const cv = ligne && ligne.comptes_vendeurs && typeof ligne.comptes_vendeurs === 'object' ? ligne.comptes_vendeurs : null;
  const regle = regleVentes({ plan, plateformeSolo: plan === PLAN_SOLO ? (statut && ['active', 'trialing', 'past_due'].includes(statut) ? (cv && cv.plateforme) : pfEssai) : null });
  return { plan, regle, essai, finAncien: plan === PLAN_GRATUIT ? finAncienDe(ligne, essai, maintenant) : null, ligne, pasSu };
}

// LA COUPURE D'UN ANCIEN ABONNÉ : la fin de sa dernière période payée (ligne `abonnements` qui n'est plus vivante)
// ou de son essai sans carte terminé — la plus tardive. Jamais abonné ⇒ `null` (la règle d'aperçu ordinaire).
export function finAncienDe(ligne, essai, maintenant = Date.now()) {
  const dates = [];
  if (ligne && ligne.statut && !['active', 'trialing', 'past_due'].includes(String(ligne.statut)) && Number.isFinite(Date.parse(ligne.fin_periode || ''))) dates.push(Date.parse(ligne.fin_periode));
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
const PHRASES = {
  plateforme: 'Cette plateforme n’est pas dans ton offre : rien n’est parti. Change d’offre dans VRM (Paramètres → Abonnement).',
  plan: 'Ce geste fait partie des offres payantes : rien n’est parti. L’offre Extension (10 €) l’ouvre sans limite.',
  quota: (a) => `Limite de l’offre Gratuit atteinte (${QUOTAS_GRATUIT[a].plafond} ${NOMS_ACTION[a]} ${MOTS_PERIODE[QUOTAS_GRATUIT[a].periode]}) : rien n’est parti. L’offre Extension (10 €) les ouvre sans limite.`,
  pasSu: 'Je n’ai pas pu compter ce geste : rien n’est parti. Réessaie dans un moment.',
  // (21 déc.) Les comptes Vinted de l'offre, Kops, et l'extension qui ne dit pas quel compte agit.
  comptes: (max) => `Ton offre sert ${max} compte${max > 1 ? 's' : ''} Vinted : rien n’est parti pour celui-ci. Extension (10 €) : 5 comptes ; Tout VRM (20 €) : sans limite.`,
  kops: 'Kops est dans l’offre Tout VRM (20 €) : rien n’est lu. Change d’offre dans VRM (Paramètres → Abonnement).',
  filigrane: 'Avec Tout VRM : l’ancienne annonce reconnue et ton N° suivi. Change d’offre dans VRM (Paramètres → Abonnement).',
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
  // (21 déc.) L'accès pas lu (`acc` absent) : pas su ⇒ rien ne part (avant, il valait « libre »).
  if (!acc || typeof acc !== 'object') return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };
  const p = await planServeur(owner, { proprietaire: !!acc.proprietaire, obligatoire: !!acc.obligatoire, maintenant });
  if (p.pasSu) return { ok: false, status: 503, plan: null, raison: 'pas-su', message: PHRASES.pasSu };
  // (23 déc.) Un compte Vinted, un compte VRM : le geste d'un compte relié ailleurs ne part pas ; un essai déjà pris par ce
  // compte Vinted ailleurs ne s'applique pas à lui (la règle hors essai) — voir `ownerCompteVinted` plus haut.
  const vintedDit = plateformeDe(site) === 'vinted' && uidValide(compte) && !acc.proprietaire;
  let regle = p.regle, planGeste = p.plan;
  if (vintedDit) {
    const chez = await proprietaireVinted(compte);
    // Un bordereau (obligation d'envoi, l'acheteur a payé) ne s'arrête jamais sur un « pas su ».
    if (chez === undefined && acc.obligatoire === true && sorte !== 'bordereau') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
    if (chez && chez !== String(owner)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-autre', message: PHRASES.compteAutre };
    if (p.essai && essaiEnCours(p.essai, maintenant)) {
      const horsEssai = planEffectif({ proprietaire: false, obligatoire: !!acc.obligatoire, statut: p.ligne === undefined ? undefined : (p.ligne ? String(p.ligne.statut || '') : ''), planAbonnement: p.ligne && planValide(p.ligne.plan) ? p.ligne.plan : null, essai: null, maintenant });
      if (horsEssai !== p.plan) {
        const ailleurs = await essaiVintedAilleurs(compte, owner);
        if (ailleurs === undefined && acc.obligatoire === true && sorte !== 'bordereau') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
        if (ailleurs === true) { planGeste = horsEssai; regle = regleVentes({ plan: horsEssai }); }
      }
    }
  }
  const d = decisionGeste(regle, site, sorte, { cle, verifier });
  if (!d.ok) return { ok: false, status: 403, plan: planGeste, raison: d.raison, message: PHRASES[d.raison] };
  // (21 déc.) LE COMPTE VINTED du geste : dans les places de l'offre (Gratuit 1, Extension 5). Une offre qui limite et un
  // compte pas dit (extension d'avant) ou pas lu ⇒ refusé ; au-delà ⇒ refusé, avec la phrase et le bouton d'offre.
  const max = droitsDuPlan(planGeste).comptesVinted;
  // (22 déc., QA D4) Un BORDEREAU n'est jamais refusé pour un compte : c'est une obligation d'envoi (l'acheteur a payé).
  // (22 déc., QA D3) Une VÉRIFICATION lit la place sans la prendre ; seul le vrai geste en prend une.
  // (22 déc., avant la 063/064) Tant que l'abonnement n'est PAS obligatoire (la production aujourd'hui), aucune porte de
  // comptes : exactement comme avant (la table et la fonction de la 064 peuvent manquer — jamais un geste refusé pour ça).
  // Obligatoire : une place pas lue reste « pas su » ⇒ refusé.
  if (acc.obligatoire === true && p.plan && max != null && plateformeDe(site) === 'vinted' && sorte !== 'bordereau') {
    if (!uidValide(compte)) return { ok: false, status: 403, plan: p.plan, raison: 'compte-inconnu', message: PHRASES.compteInconnu };
    const dc = verifier ? decisionPlaceLue(planGeste, await (placeLueDe || placeLue)(owner, 'vinted', compte, max, { maintenant }))
      : decisionCompte(planGeste, await (rangCompteDe || rangCompte)(owner, 'vinted', compte, max));
    if (dc === 'pas-su') return { ok: false, status: 503, plan: p.plan, raison: 'pas-su', message: PHRASES.pasSu };
    if (dc !== 'ok') return { ok: false, status: 403, plan: p.plan, raison: 'comptes', comptes: { plafond: max }, message: PHRASES.comptes(max) };
  }
  if (!d.quota) return { ok: true, status: 200, plan: p.plan, quota: null };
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
    return j && typeof j === 'object' ? { proprietaire: j.proprietaire === true, obligatoire: j.obligatoire === true } : undefined;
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
  return repondre(res, status, corpsR);
}

// ── L'ESSAI SANS CARTE : POST /api/compte?mode=essai-sans-carte { plan: 'solo' | 'pro', plateforme? } ──────────
// Julien (20 déc.) : 3 jours sur 15 € et 20 €, sans engagement, sans carte ; un essai par compte ; ni sur l'Extension
// ni sur le Gratuit. « Une fois » est tenu par TROIS identités : le compte VRM (clé primaire de `essais_sans_carte`),
// l'e-mail VÉRIFIÉ et les comptes Vinted / sites déjà reliés (`essais_gratuits`, la même table que l'ancien essai par
// carte : qui a déjà eu un essai, par l'une ou l'autre voie, n'en a pas un second).
// `deps` : { utilisateurDe, accesDe, ligneDe, lireVintedIds(owner), essaiDejaUtilise(email, ids), enregistrerEssai(owner, email, ids, ref) }.
export async function routeEssaiSansCarte(req, res, corps, deps) {
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton compte. Réessaie dans un instant.' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  const plan = String((corps && corps.plan) || '');
  if (!PLANS_ESSAI.includes(plan)) return repondre(res, 400, { ok: false, raison: 'plan', message: 'L’essai gratuit existe pour l’offre « Tout VRM » (20 €).' });
  const plateforme = plan === PLAN_SOLO ? String((corps && corps.plateforme) || '') : '';
  if (plan === PLAN_SOLO && !plateformeValide(plateforme)) return repondre(res, 400, { ok: false, raison: 'plateforme', message: 'Choisis ta plateforme (Vinted, Leboncoin, eBay ou Vestiaire Collective).' });
  if (!u.emailConfirme) return repondre(res, 403, { ok: false, raison: 'email', message: 'Confirme ton adresse e-mail (le lien reçu à l’inscription) pour commencer l’essai.' });
  const S = service();
  if (!S) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'L’essai n’est pas encore ouvert. Réessaie plus tard.' });
  const [acc, ligne] = await Promise.all([deps.accesDe(req), deps.ligneDe(req)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu lire ton abonnement. Réessaie dans un instant.' });
  if (acc && acc.proprietaire) return repondre(res, 409, { ok: false, raison: 'proprietaire', message: 'Ton compte a déjà tout : rien à essayer.' });
  // (23 déc.) L'abonné EXTENSION en règle (statut `active`) a droit à SON essai de Tout VRM (un par compte VRM et par compte
  // Vinted, comme tout le monde) ; tout autre abonnement vivant : déjà abonné. Le plan lu de la ligne (`plan`, rangé par le webhook).
  const abonneExtension = !!ligne && String(ligne.statut || '') === 'active' && ligne.plan === PLAN_EXTENSION;
  if (ligne && ['active', 'trialing', 'past_due'].includes(String(ligne.statut || '')) && !abonneExtension) return repondre(res, 409, { ok: false, raison: 'deja', message: 'Tu es déjà abonné.' });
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

// ── L'OFFRE DE LANCEMENT (Julien, 20 déc.) : les 100 PREMIERS payants ont −10 % à vie ; les suivants −10 % sur le
//    premier mois. Deux coupons chez Stripe (geste de Julien, ids fixes) : `vrm_lancement_vie` (10 %, « forever ») et
//    `vrm_bienvenue_mois` (10 %, « once »). Un coupon absent ou différent (autre pourcentage, autre durée) ⇒ rien n'est
//    posé et l'offre n'est pas affichée : jamais une remise promise que Stripe n'appliquerait pas.
//    Le rang est pris au PREMIER PAIEMENT RÉUSSI (webhook `invoice.paid`, montant > 0), par la base, sous verrou :
//    un paiement abandonné ne prend pas de place, et deux paiements au même instant ne font pas 101.
export const PLACES_LANCEMENT = 100;
export const REMISE_LANCEMENT_POURCENT = 10;
export const COUPON_LANCEMENT_VIE = 'vrm_lancement_vie';
export const COUPON_BIENVENUE_MOIS = 'vrm_bienvenue_mois';
async function couponConforme(stripeApi, id, duree) {
  try {
    const r = await stripeApi('GET', `coupons/${encodeURIComponent(id)}`);
    const c = r && r.ok ? r.data : null;
    return !!(c && c.id === id && c.valid !== false && Number(c.percent_off) === REMISE_LANCEMENT_POURCENT && c.duration === duree);
  } catch (_) { return false; }
}
// Le coupon « premier mois » à poser au paiement (tout nouvel abonné mensuel), ou `null`.
export async function couponBienvenue(stripeApi) {
  return (await couponConforme(stripeApi, COUPON_BIENVENUE_MOIS, 'once')) ? COUPON_BIENVENUE_MOIS : null;
}
// Les places restantes (affichées « Plus que N places à −10 % à vie »), ou `null` (pas su / coupon absent).
export async function placesLancement(stripeApi) {
  const S = service();
  if (!S) return null;
  if (!(await couponConforme(stripeApi, COUPON_LANCEMENT_VIE, 'forever'))) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/offre_lancement?select=rang`, { headers: { ...sbCle(S), Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) return null;
    const total = Number(String(r.headers.get('content-range') || '').split('/')[1]);
    return Number.isFinite(total) ? Math.max(0, PLACES_LANCEMENT - total) : null;
  } catch (_) { return null; }
}
// Au premier paiement réussi : prend une place (une fois par compte) et pose le coupon « à vie » sur SON abonnement.
// Rend `{ ok, rang }` ; `ok:false` = à rejouer (Stripe rejoue le webhook). Plus de place / coupon absent ⇒ ok, rien.
export async function remiseLancement(owner, facture, stripeApi) {
  const S = service();
  const montant = Number(facture && facture.amount_paid);
  const subId = facture && (typeof facture.subscription === 'string' ? facture.subscription : (facture.subscription && facture.subscription.id));
  if (!S || !UUID.test(String(owner || '')) || !(montant > 0) || !subId) return { ok: true, rang: null };
  if (!(await couponConforme(stripeApi, COUPON_LANCEMENT_VIE, 'forever'))) return { ok: true, rang: null };
  let rang;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/rpc/vrm_lancement_place`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_places: PLACES_LANCEMENT }),
    });
    if (r.status === 404) return { ok: true, rang: null };   // 063 absente : l'offre reste fermée
    if (!r.ok) return { ok: false };
    rang = await r.json();
  } catch (_) { return { ok: false }; }
  if (!Number.isInteger(rang)) return { ok: true, rang: null };
  const p = await stripeApi('POST', `subscriptions/${encodeURIComponent(subId)}`, { discounts: [{ coupon: COUPON_LANCEMENT_VIE }], metadata: { vrm_lancement_rang: String(rang) } }, `vrm-lanc-${owner}-${subId}`);
  return p && p.ok ? { ok: true, rang } : { ok: false };
}
