// ═══════════════════════════════════════════════════════════════════════════
// LE PROGRAMME PARTENAIRE — LECTURES, ÉCRITURES, ROUTES (15 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (pure) : api/_lib/partenaires-regle.js. Les tables :
// supabase/migrations/043-partenaires.sql (clé de service seule).
//
// TROIS PORTES, toutes dans api/compte.js (aucune fonction `api/` de plus) :
//   · le webhook Stripe : `invoice.paid` ⇒ une commission ; `charge.refunded`,
//     `refund.created`, `charge.dispute.created`, `credit_note.created` ⇒ annulée
//     (litige, ou toute la facture rendue) ou RÉDUITE au prorata (rendu partiel, 16 nov.) ;
//   · `mode=partenaire` : POST { action:'rattacher', code } (SESSION : le compte
//     connecté, jamais un identifiant du corps) ; GET `?j=<jeton>` (SANS session :
//     la page du partenaire, des nombres seulement) ;
//   · `mode=partenaires` : Julien SEUL (le propriétaire de l'installation,
//     `proprietaireInstallation`) — créer, mettre en pause, l'avantage, le lien
//     privé, « Versé », l'export CSV.
// Le rattachement suit les règles du parrainage (api/_lib/parrainage.js, mêmes
// fonctions) : compte VRM de moins de 30 jours, jamais client Stripe, aucun essai
// déjà consommé, pas soi-même (même compte, même e-mail à un point ou un « + »
// près, un compte Vinted en commun ou déjà vu ailleurs), une fois. Un compte
// déjà parrainé n'est pas rattaché à un partenaire (et l'inverse) : une seule
// récompense par nouveau client.
// « Pas su » ne vaut jamais « oui » : une lecture ratée ⇒ 503 (Stripe rejoue le
// webhook), jamais une commission devinée ni une liste vide servie pour « rien ».
// Tables absentes (043 pas passée) ⇒ le programme se dit « pas installé », le
// webhook acquitte sans rien écrire, le reste de VRM ne change pas.
// ═══════════════════════════════════════════════════════════════════════════
import { commenceParFormule } from './cellule-csv.js';
import crypto from 'crypto';
import { sbCle } from './cle.js';
import { stripeApi, stripePret } from './stripe.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { emailCanon, verdictVinted, FILLEUL_MAX_JOURS, clientDe, memeCarte } from './parrainage.js';
import { COUPON_FILLEUL } from './parrainage-regle.js';
import { tauxCreateur, moisPrecedent } from './affiliation-reglages.js';
import { codesEtChiffresDe } from './affiliation.js';   // (24 déc., prop. 96) ses codes de campagne, chacun ses chiffres   // (23 déc.) taux par lien et paliers
import {
  codePartenaire, decisionCommission, factureReelle, paiementsDeFacture, annulationDeLEvenement, remboursementDe,
  chiffresPartenaire, csvPartenaire, RE_MOIS, DELAI_DUE_JOURS, recompenseDe, CLE_RECOMPENSE,
  pourcentageDe, CLE_POURCENTAGE, POURCENTAGE_DECIDE, POURCENTAGE_MAX, typePartenaire, moisParis, datePaiement,
} from './partenaires-regle.js';
import {
  suiviPartenaire, rentabilitePartenaire, statsSources, csvSuivi, etatAcces, ajouterMois, moisAccesDe, seuilDe, versementAutoAllume,
  CLE_ACCES_MOIS, CLE_SEUIL, CLE_VERSEMENT_AUTO, CONDITIONS_VERSION, ACCES_MOIS_MAX, verdictSoiMeme,
} from './partenaires-suivi.js';

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NIL = '00000000-0000-0000-0000-000000000000';
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const h = () => ({ ...sbCle(service()), 'Content-Type': 'application/json' });
export const ORIGINE = 'https://vrm.center';
export const RE_JETON_PARTENAIRE = /^[A-Za-z0-9_-]{43}$/;
export const lienCode = (code) => `${ORIGINE}/p/${code}`;
export const lienPrive = (jeton) => `${ORIGINE}/pa/${jeton}`;
export const jetonNeuf = () => crypto.randomBytes(32).toString('base64url');
export const empreinteJeton = (j) => crypto.createHash('sha256').update('partenaire:' + String(j)).digest('hex');
const enc = encodeURIComponent;

// ── Lire : { ok:true, lignes } · { ok:false, absent } (absent = table inconnue : 043 pas passée)
async function lireT(chemin) {
  if (!service()) return { ok: false, absent: false };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(service()) });
    if (!r.ok) {
      const t = await r.text().catch(() => '');
      // PostgREST ne répond 404 que pour une table inconnue (PGRST205) : la 043 pas passée.
      return { ok: false, absent: r.status === 404 || (r.status === 400 && /PGRST205|42P01|does not exist|schema cache/i.test(t)) };
    }
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? { ok: true, lignes: j } : { ok: false, absent: false };
  } catch (_) { return { ok: false, absent: false }; }
}
// Tout, par pages de 1 000 (Supabase coupe à 1 000 lignes sans le dire, §4.5).
async function lireTout(chemin, ordre) {
  const tout = [];
  for (let page = 0; page < 200; page++) {
    const r = await lireT(`${chemin}&order=${ordre}&limit=1000&offset=${page * 1000}`);
    if (!r.ok) return r;
    tout.push(...r.lignes);
    if (r.lignes.length < 1000) return { ok: true, lignes: tout };
  }
  return { ok: false, absent: false };
}
// (22 déc.) LES RÉGLAGES DU PROPRIÉTAIRE, lus d'un coup : le POURCENTAGE (absent ⇒ 20, décision écrite de Julien ;
// posé vide ou illisible ⇒ FERMÉ), le délai du premier mois, le seuil, l'interrupteur du versement automatique, et
// l'ancien montant fixe (dit à Julien : il n'ouvre plus rien). { ok:false } = pas su (jamais « fermé » à la place).
export async function lireReglages() {
  const cles = [CLE_POURCENTAGE, CLE_ACCES_MOIS, CLE_SEUIL, CLE_VERSEMENT_AUTO, CLE_RECOMPENSE];
  const r = await lireT(`vrm_reglages?cle=in.(${cles.join(',')})&select=cle,valeur`);
  if (!r.ok) return { ok: false };
  const v = new Map(r.lignes.map((x) => [String(x.cle), x.valeur]));
  return {
    ok: true,
    pourcentage: pourcentageDe(v.has(CLE_POURCENTAGE) ? v.get(CLE_POURCENTAGE) : undefined),
    pourcentagePose: v.has(CLE_POURCENTAGE),
    accesMois: moisAccesDe(v.get(CLE_ACCES_MOIS)),
    seuilCentimes: seuilDe(v.get(CLE_SEUIL)),
    versementAuto: versementAutoAllume(v.get(CLE_VERSEMENT_AUTO)),
    ancienFixeCentimes: v.has(CLE_RECOMPENSE) ? recompenseDe(v.get(CLE_RECOMPENSE)) : null,
  };
}
// Compatibilité : « le programme est-il ouvert ? » = le pourcentage. { ok, centimes } garde l'ancienne forme pour le clic.
async function lireRecompense() {
  const r = await lireReglages();
  if (!r.ok) return { ok: false };
  return { ok: true, centimes: r.pourcentage == null ? null : r.pourcentage, pourcentage: r.pourcentage };
}
// (22 déc.) Une lecture qui sait se passer des colonnes de la 069 (pas encore appliquée) : relue sans elles.
const COLONNE_ABSENTE = /PGRST204|42703|column .* does not exist|could not find .* column/i;
async function lireT2(chemin, cheminSans) {
  if (!service()) return { ok: false, absent: false };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(service()) });
    if (r.ok) { const j = await r.json().catch(() => null); return Array.isArray(j) ? { ok: true, lignes: j, v069: true } : { ok: false, absent: false }; }
    const t = await r.text().catch(() => '');
    if (r.status === 400 && COLONNE_ABSENTE.test(t)) { if (!cheminSans) return { ok: false, absent: true }; const x = await lireT(cheminSans); return x.ok ? { ...x, v069: false } : x; }
    return { ok: false, absent: r.status === 404 || (r.status === 400 && /PGRST205|42P01|does not exist|schema cache/i.test(t)) };
  } catch (_) { return { ok: false, absent: false }; }
}
async function lireTout2(chemin, cheminSans, ordre) {
  const tout = []; let v069 = true;
  for (let page = 0; page < 200; page++) {
    const suff = `&order=${ordre}&limit=1000&offset=${page * 1000}`;
    const r = await lireT2(chemin + suff, cheminSans ? cheminSans + suff : null);
    if (!r.ok) return r;
    if (r.v069 === false) v069 = false;
    tout.push(...r.lignes);
    if (r.lignes.length < 1000) return { ok: true, lignes: tout, v069 };
  }
  return { ok: false, absent: false };
}
async function ecrire(methode, chemin, corps, prefer) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { method: methode, headers: { ...h(), Prefer: prefer || 'return=minimal' }, body: JSON.stringify(corps) });
    const t = await r.text().catch(() => '');
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    return { ok: r.ok, status: r.status, texte: t, json: j };
  } catch (_) { return { ok: false, status: 0, texte: '', json: null }; }
}

// ── Les lectures du programme ───────────────────────────────────────────────
const CHAMPS_PARTENAIRE = 'id,code,nom,contact,compte,pause_le,coupon,cree';
// (22 déc.) Les colonnes de la 069 : le type, l'accès gratuit, les conditions acceptées, le compte Connect.
export const CHAMPS_069 = 'type,acces_compte,acces_echeance,acces_ferme_le,acces_raison,prevenu_j7_le,prevenu_j0_le,conditions_version,conditions_le,connect_compte,connect_pret';
async function partenaireDeCode(code) {
  const r = await lireT2(`partenaires?code=eq.${enc(code)}&select=${CHAMPS_PARTENAIRE},${CHAMPS_069}&limit=1`, `partenaires?code=eq.${enc(code)}&select=${CHAMPS_PARTENAIRE}&limit=1`);
  return r.ok ? { ok: true, p: r.lignes[0] || null, v069: r.v069 } : r;
}
export async function partenaireDId(id) {
  if (!UUID.test(String(id || ''))) return { ok: true, p: null };
  const r = await lireT2(`partenaires?id=eq.${enc(id)}&select=${CHAMPS_PARTENAIRE},${CHAMPS_069}&limit=1`, `partenaires?id=eq.${enc(id)}&select=${CHAMPS_PARTENAIRE}&limit=1`);
  return r.ok ? { ok: true, p: r.lignes[0] || null, v069: r.v069 } : r;
}
// Les commissions qui décident de l'accès d'UN partenaire (des nombres seulement).
const CHAMPS_ACCES = 'partenaire,paye_le,annulee_le,facture_centimes,rembourse_centimes,montant_centimes';
async function commissionsAcces(pid) {
  return lireT(`partenaire_commissions?partenaire=eq.${enc(pid)}&select=${CHAMPS_ACCES}&limit=5000`);
}
// Le compte est-il rattaché à un partenaire ? true · false · null (pas su). Table absente ⇒ false.
export async function rattacheAUnPartenaire(owner) {
  if (!UUID.test(String(owner || ''))) return false;
  const r = await lireT(`partenaire_filleuls?filleul=eq.${enc(owner)}&select=partenaire&limit=1`);
  if (!r.ok) return r.absent ? false : null;
  return r.lignes.length > 0;
}
// L'adresse d'un compte VRM (pas soi-même par l'e-mail) · '' aucune · undefined pas su.
async function emailDe(owner) {
  if (!UUID.test(String(owner || ''))) return '';
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/auth/v1/admin/users/${enc(owner)}`, { headers: sbCle(service()) });
    if (r.status === 404) return '';
    if (!r.ok) return undefined;
    const j = await r.json();
    return j && typeof j.email === 'string' ? j.email : '';
  } catch (_) { return undefined; }
}
const RE_EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i;
// Le compte VRM qui porte cette adresse (à un point ou un « + » près) · null aucun · undefined pas su.
// Lu par pages (admin GoTrue), une fois, à la création du partenaire : sert « pas soi-même ».
async function compteDeLEmail(email) {
  const cible = emailCanon(email);
  for (let page = 1; page <= 50; page++) {
    let r;
    try { r = await fetchAvecDelai(`${SUPABASE_URL()}/auth/v1/admin/users?page=${page}&per_page=1000`, { headers: sbCle(service()) }); } catch (_) { return undefined; }
    if (!r.ok) return undefined;
    const j = await r.json().catch(() => null);
    const users = j && Array.isArray(j.users) ? j.users : null;
    if (!users) return undefined;
    const u = users.find((x) => x && typeof x.email === 'string' && emailCanon(x.email) === cible && UUID.test(String(x.id || '')));
    if (u) return String(u.id);
    if (users.length < 1000) return null;
  }
  return undefined;
}

// ── RATTACHER UN NOUVEAU COMPTE À UN CODE ───────────────────────────────────
// `ctx` = ce que la route sait du compte CONNECTÉ (jamais du corps) :
//   { u: {id,email,created_at}, ligne (sa ligne d'abonnement), idsVinted, essaiDeja, proprio }.
const pasSu = { ok: false, http: 503, raison: 'pas-su', message: 'Pas vérifié. Réessaie dans un instant.' };
const soiMeme = { ok: false, http: 400, raison: 'soi-meme', message: 'Ce code est le tien : il sert à tes abonnés, pas à ton compte.' };
// (22 déc.) La durée d'attribution d'un lien (la même que src/partenaires/lien.js `ATTRIBUTION_JOURS`, audit).
export const ATTRIBUTION_JOURS = 60;
export function arriveeValide(arriveLe, maintenant = Date.now()) {
  if (arriveLe === undefined || arriveLe === null || arriveLe === '') return true;
  const t = Date.parse(String(arriveLe));
  return Number.isFinite(t) && t <= maintenant + 86400000 && maintenant - t <= ATTRIBUTION_JOURS * 86400000;
}
export async function rattacherPartenaire(brut, ctx, maintenant = Date.now()) {
  const code = codePartenaire(brut);
  if (!code) return { ok: false, http: 400, raison: 'code', message: 'Ce code partenaire est incomplet.' };
  const u = ctx && ctx.u;
  if (!u || !UUID.test(String(u.id || ''))) return { ok: false, http: 401, raison: 'session' };
  // (22 déc.) Un code GARDÉ par l'appareil (bandeau accepté) arrive avec sa date : plus de 60 jours ⇒ oublié.
  // Un code tapé à la main n'a pas de date (la voie sans traceur) : il vaut toujours.
  if (!arriveeValide(ctx.arriveLe, maintenant)) return { ok: false, http: 409, raison: 'expire', message: 'Ce lien partenaire date de plus de 60 jours.' };
  if (!service()) return pasSu;
  const lu = await partenaireDeCode(code);
  if (!lu.ok) return lu.absent ? { ok: false, http: 409, raison: 'ferme', message: "Le programme partenaire n'est pas encore ouvert." } : pasSu;
  const p = lu.p;
  if (!p) return { ok: false, http: 404, raison: 'inconnu', message: "Ce code partenaire n'existe pas." };
  if (p.pause_le) return { ok: false, http: 409, raison: 'pause', message: "Ce code partenaire n'est plus actif." };
  const interne = typePartenaire(p) === 'interne';
  const rec = await lireRecompense();
  if (!rec.ok) return pasSu;
  // (22 déc.) Un code INTERNE (ceux de Julien) suit ses abonnés même quand le programme des créateurs est fermé.
  if (!interne && rec.centimes == null) return { ok: false, http: 409, raison: 'ferme', message: "Le programme partenaire n'est pas encore ouvert." };
  // (22 déc.) La règle du premier mois : échéance passée sans abonné payant ⇒ le code n'attache plus (le passage du
  // matin le met en pause ; entre-temps, la même règle le refuse ici).
  if (!interne && p.acces_echeance && !p.acces_ferme_le && Date.parse(p.acces_echeance) <= maintenant) {
    const ca = await commissionsAcces(p.id);
    if (!ca.ok) return pasSu;
    if (etatAcces(p, ca.lignes, maintenant).etat === 'a-fermer') return { ok: false, http: 409, raison: 'pause', message: "Ce code partenaire n'est plus actif." };
  }
  // (Le propriétaire est de toute façon un compte ancien : « pas su » ici ne bloque rien, la règle des 30 jours tient.)
  if (ctx.proprio && String(ctx.proprio) === String(u.id)) return { ok: false, http: 400, raison: 'proprietaire', message: 'Le compte propriétaire de VRM ne se rattache à aucun code.' };
  if (p.compte && String(p.compte) === String(u.id)) return soiMeme;
  // (22 déc.) Le compte VRM qui a ouvert l'accès du créateur n'est jamais SON propre client (même uid).
  if (p.acces_compte && String(p.acces_compte) === String(u.id)) return soiMeme;
  const cree = Date.parse(u.created_at || '');
  if (!Number.isFinite(cree) || maintenant - cree > FILLEUL_MAX_JOURS * 86400000) return { ok: false, http: 409, raison: 'ancien', message: 'Un code partenaire est réservé aux comptes VRM créés depuis moins de 30 jours.' };
  if (ctx.ligne === undefined || ctx.essaiDeja === null || ctx.essaiDeja === undefined) return pasSu;
  if (ctx.ligne && ctx.ligne.client_stripe) return { ok: false, http: 409, raison: 'deja-client', message: 'Un code partenaire est réservé à un premier abonnement.' };
  if (ctx.essaiDeja === true) return { ok: false, http: 409, raison: 'deja-essaye', message: 'Un code partenaire est réservé à un premier abonnement.' };
  // Pas soi-même par l'e-mail : le contact du partenaire, et l'adresse de son compte VRM.
  const moi = emailCanon(u.email);
  if (p.contact && RE_EMAIL.test(String(p.contact).trim()) && emailCanon(p.contact) === moi) return soiMeme;
  for (const compte of [...new Set([p.compte, p.acces_compte].filter((x) => UUID.test(String(x || ''))))]) {
    const e = await emailDe(compte);
    if (e === undefined) return pasSu;
    if (e && emailCanon(e) === moi) return soiMeme;   // (22 déc.) même e-mail (à un point ou un « + » près) ⇒ soi-même
  }
  // Pas soi-même par Vinted : un compte en commun avec le partenaire, ou déjà vu ailleurs dans VRM.
  if ((ctx.idsVinted || []).length) {
    const lui = [p.compte, p.acces_compte].find((x) => UUID.test(String(x || ''))) || NIL;
    const v = await verdictVinted(u.id, lui, ctx.idsVinted);
    if (v === null) return pasSu;
    if (v === 'soi-meme') return soiMeme;
    if (v === 'vinted-deja-vu') return { ok: false, http: 409, raison: 'vinted-deja-vu', message: 'Ce compte Vinted est déjà connu de VRM : un code partenaire est réservé à un nouveau vendeur.' };
  }
  // Une seule récompense par nouveau client : déjà parrainé ⇒ pas de partenaire.
  const parr = await lireT(`parrainages?filleul=eq.${enc(u.id)}&select=filleul&limit=1`);
  if (!parr.ok && !parr.absent) return pasSu;
  if (parr.ok && parr.lignes.length) return { ok: false, http: 409, raison: 'deja-parraine', message: 'Ton compte a déjà un parrain.' };
  const w = await ecrire('POST', 'partenaire_filleuls?on_conflict=filleul', [{ filleul: u.id, partenaire: p.id, code, inscrit: new Date(maintenant).toISOString() }], 'resolution=ignore-duplicates,return=representation');
  if (!w.ok) return { ok: false, http: 503, raison: 'ecriture', message: 'Pas enregistré. Réessaie dans un instant.' };
  if (!Array.isArray(w.json) || !w.json.length) return { ok: false, http: 409, raison: 'deja-rattache', message: 'Ton compte est déjà rattaché à un code.' };
  return { ok: true, http: 200, code };
}

// ── LE WEBHOOK : UNE FACTURE PAYÉE ──────────────────────────────────────────
// `owner` = le compte VRM du client Stripe (lu dans NOTRE table, jamais dans la facture).
// Rend { ok } (ok:false ⇒ 503, Stripe rejoue) et, pour les bancs, `cree` / `rien`.
export async function commissionFacturePayee(owner, facture, maintenant = Date.now()) {
  if (!service() || !UUID.test(String(owner || ''))) return { ok: true, rien: 'sans-config' };
  const reelle = factureReelle(facture);
  if (!reelle.ok) return { ok: true, rien: reelle.raison };
  const ratt = await lireT(`partenaire_filleuls?filleul=eq.${enc(owner)}&select=filleul,partenaire,inscrit&limit=1`);
  if (!ratt.ok) return ratt.absent ? { ok: true, rien: 'non-installe' } : { ok: false };
  const rattachement = ratt.lignes[0] || null;
  if (!rattachement) return { ok: true, rien: 'pas-rattache' };
  const [lp, ex, rec] = await Promise.all([
    partenaireDId(rattachement.partenaire),
    lireT(`partenaire_commissions?filleul=eq.${enc(owner)}&select=facture,mois,annulee_le`),
    lireRecompense(),
  ]);
  if (!lp.ok || !ex.ok || !rec.ok) return { ok: false };
  if (rec.pourcentage == null && typePartenaire(lp.p) !== 'interne') return { ok: true, rien: 'ferme' };
  // Les identifiants du paiement : dans la facture (anciennes formes), sinon chez Stripe.
  let fac = facture;
  const p0 = paiementsDeFacture(facture);
  if (!p0.charge && !p0.payment_intent && stripePret()) {
    const r = await stripeApi('GET', 'invoice_payments', { invoice: facture.id, limit: 10 });
    if (!r.ok || !r.data || !Array.isArray(r.data.data)) return { ok: false };
    fac = { ...facture, payments: { data: r.data.data } };
  }
  const p = paiementsDeFacture(fac);
  const cles = [facture.id, p.charge, p.payment_intent].filter(Boolean);
  const an = await lireSignaux(cles);
  if (!an.ok && !an.absent) return { ok: false };
  // (16 nov.) TOUS les signaux reçus avant (remboursements partiels compris) : la commission
  // naît annulée (toute la facture rendue, litige) ou réduite au prorata.
  // (23 déc.) Le taux : celui du LIEN (Administration) ou le taux commun, relevé par le PALIER atteint le mois précédent
  // (filleuls distincts payants ce mois-là, lus dans le registre). Pas su ⇒ rien, Stripe rejoue.
  let taux = rec.pourcentage;
  if (typePartenaire(lp.p) !== 'interne' && rec.pourcentage != null) {
    const prec = moisPrecedent(moisParis(datePaiement(facture)));
    const act = await lireT(`partenaire_commissions?partenaire=eq.${enc(rattachement.partenaire)}&mois=eq.${enc(prec)}&annulee_le=is.null&select=filleul&limit=10000`);
    if (!act.ok) return { ok: false };
    // Le taux du lien (072) : colonne absente ⇒ le taux commun ; lecture ratée ⇒ rien, Stripe rejoue.
    const tl = await lireT(`partenaires?id=eq.${enc(rattachement.partenaire)}&select=pourcentage&limit=1`);
    if (!tl.ok && !tl.absent) return { ok: false };
    const lien = tl.ok && tl.lignes[0] ? tl.lignes[0].pourcentage : null;
    taux = tauxCreateur({ lien, commun: rec.pourcentage, actifs: new Set(act.lignes.map((x) => String(x.filleul))).size });
    if (taux == null) return { ok: false };
  }
  const d = decisionCommission({ facture: fac, rattachement, partenaire: lp.p, existantes: ex.lignes, signaux: an.ok ? an.lignes : [], pourcentage: taux });
  if (!d.creer) return { ok: true, rien: d.rien };
  // (22 déc.) PAS SOI-MÊME, revérifié au paiement (même compte, même e-mail, même carte) : la commission est rangée
  // ANNULÉE avec la raison « soi-même » (le partenaire et Julien la voient), jamais due. Pas su ⇒ rien, Stripe rejoue.
  if (typePartenaire(lp.p) !== 'interne') {
    const sm = await soiMemeAuPaiement(owner, lp.p);
    if (sm === 'pas-su') return { ok: false };
    if (sm) { d.creer = { ...d.creer, annulee_le: new Date(maintenant).toISOString(), annulee_raison: 'soi-meme' }; }
  }
  // (22 déc.) Les frais Stripe de CE paiement, lus sur la balance transaction (la rentabilité) : pas lus ⇒ null, la
  // commission n'attend jamais cette lecture.
  const ligne = { ...d.creer, frais_centimes: await fraisStripe(p) };
  let w = await ecrire('POST', 'partenaire_commissions?on_conflict=facture', [ligne], 'resolution=ignore-duplicates,return=minimal');
  // 069 pas appliquée : les colonnes neuves n'existent pas ⇒ rangée sans elles (la commission compte quand même).
  if (!w.ok && w.status === 400 && COLONNE_ABSENTE.test(w.texte)) {
    const { taux_pourcent, intervalle, frais_centimes, ...ancienne } = ligne;
    w = await ecrire('POST', 'partenaire_commissions?on_conflict=facture', [ancienne], 'resolution=ignore-duplicates,return=minimal');
  }
  if (w.ok) return { ok: true, cree: ligne };
  // 069 pas appliquée : la raison « soi-même » n'existe pas encore en base ⇒ rien de rangé, rien de dû (dit ici).
  if (ligne.annulee_raison === 'soi-meme' && w.status === 400 && /23514/.test(w.texte)) return { ok: true, rien: 'soi-meme' };
  // Deux webhooks du même mois en même temps : l'index unique a tranché (le second ne compte pas).
  if (w.status === 409 && /23505/.test(w.texte)) return { ok: true, rien: 'mois-deja' };
  return { ok: false };
}

// (22 déc.) Le verdict « soi-même » au paiement (règle pure : `verdictSoiMeme`). 'compte' · 'email' · 'carte' · null · 'pas-su'.
async function soiMemeAuPaiement(owner, p) {
  const comptes = [...new Set([p.compte, p.acces_compte].filter((x) => UUID.test(String(x || ''))))];
  if (comptes.includes(String(owner))) return verdictSoiMeme({ filleul: owner, comptesPartenaire: comptes });
  const [ef, ...eps] = await Promise.all([emailDe(owner), ...comptes.map((c) => emailDe(c))]);
  const canon = (e) => (e === undefined ? undefined : e ? emailCanon(e) : '');
  const emails = [...eps.map(canon), ...(p.contact && RE_EMAIL.test(String(p.contact).trim()) ? [emailCanon(p.contact)] : [])];
  let carte = false;
  if (comptes.length) {
    const cf = await clientDe(owner);
    if (cf === undefined) carte = null;
    else if (cf) {
      for (const c of comptes) {
        const cp = await clientDe(c);
        if (cp === undefined) { carte = null; break; }
        const m = cp ? await memeCarte(cf, cp) : false;
        if (m === null) { carte = null; break; }
        if (m) { carte = true; break; }
      }
    }
  }
  return verdictSoiMeme({ filleul: owner, comptesPartenaire: comptes, emailFilleul: canon(ef), emailsPartenaire: emails, memeCarte: carte });
}

// (22 déc.) Les frais Stripe d'un paiement (centimes, en euros) · null (pas lus, autre devise, pas de clé).
export async function fraisStripe(p) {
  if (!stripePret() || !p) return null;
  let r = null;
  try {
    if (p.charge && /^ch_/.test(p.charge)) r = await stripeApi('GET', `charges/${enc(p.charge)}`, { expand: ['balance_transaction'] });
    else if (p.payment_intent) r = await stripeApi('GET', `payment_intents/${enc(p.payment_intent)}`, { expand: ['latest_charge.balance_transaction'] });
  } catch (_) { return null; }
  if (!r || !r.ok || !r.data) return null;
  const bt = r.data.balance_transaction || (r.data.latest_charge && r.data.latest_charge.balance_transaction);
  if (!bt || typeof bt !== 'object' || String(bt.currency || '').toLowerCase() !== 'eur') return null;
  const f = Number(bt.fee);
  return Number.isInteger(f) && f >= 0 ? f : null;
}

// Les signaux (remboursement, litige, avoir) rangés pour ces clés Stripe.
const lireSignaux = (cles) => lireT(`partenaire_annulations?cle=in.(${cles.filter(Boolean).map((c) => '%22' + enc(c) + '%22').join(',')})&select=cle,signal,raison,centimes,le`);

// ── LE WEBHOOK : REMBOURSEMENT, LITIGE, AVOIR ───────────────────────────────
// Le SIGNAL est rangé d'abord (une ligne par clé et par geste de Stripe, jamais deux fois
// le même — si la facture payée arrive APRÈS, elle en tient compte), puis chaque
// commission de cette facture / de ce paiement est REJUGÉE sur tous ses signaux
// (`remboursementDe`, la règle) : litige ou toute la facture rendue ⇒ annulée (gardée,
// dite) ; rendu partiel ⇒ `rembourse_centimes` posé (il ne fait que monter : deux
// webhooks en même temps ne le font jamais redescendre) et la commission vaut
// `commissionNette` (3 € au prorata de ce qui reste payé).
export async function annulerCommissions(type, obj, maintenant = Date.now()) {
  const a = annulationDeLEvenement(type, obj);
  if (!a || !service()) return { ok: true, rien: 'sans-objet' };
  const le = new Date(maintenant).toISOString();
  const cles = Object.values(a.cles).filter(Boolean);
  const m = await ecrire('POST', 'partenaire_annulations?on_conflict=cle,signal', cles.map((cle) => ({ cle, signal: a.signal, raison: a.raison, centimes: a.centimes, le })), 'resolution=ignore-duplicates,return=minimal');
  if (!m.ok) {
    if (m.status === 404 || /PGRST205|42P01|does not exist|schema cache/i.test(m.texte)) return { ok: true, rien: 'non-installe' };
    return { ok: false };
  }
  // Les commissions touchées (encore vivantes), relues par chacune de leurs clés.
  const touchees = new Map();
  for (const [col, val] of Object.entries(a.cles)) {
    if (!val) continue;
    const r = await lireT(`partenaire_commissions?${col}=eq.${enc(val)}&annulee_le=is.null&select=facture,facture_centimes,rembourse_centimes,charge,payment_intent`);
    if (!r.ok) return { ok: false };
    for (const c of r.lignes) if (c && c.facture) touchees.set(c.facture, c);
  }
  let n = 0, reduites = 0;
  for (const c of touchees.values()) {
    const sg = await lireSignaux([c.facture, c.charge, c.payment_intent]);
    if (!sg.ok) return { ok: false };                      // pas su ⇒ 503, Stripe rejoue (rien deviné)
    const rb = remboursementDe(sg.lignes, c.facture_centimes);
    if (rb.total) {
      const w = await ecrire('PATCH', `partenaire_commissions?facture=eq.${enc(c.facture)}&annulee_le=is.null`, { annulee_le: le, annulee_raison: rb.raison }, 'return=representation');
      if (!w.ok) return { ok: false };
      n += Array.isArray(w.json) ? w.json.length : 0;
    } else if (rb.centimes > (Number(c.rembourse_centimes) || 0)) {
      const w = await ecrire('PATCH', `partenaire_commissions?facture=eq.${enc(c.facture)}&annulee_le=is.null&rembourse_centimes=lt.${rb.centimes}`, { rembourse_centimes: rb.centimes }, 'return=representation');
      if (!w.ok) return { ok: false };
      reduites += Array.isArray(w.json) ? w.json.length : 0;
    }
  }
  return { ok: true, annulees: n, reduites, raison: a.raison };
}

// ── LES CHIFFRES D'UN OU DE PLUSIEURS PARTENAIRES ───────────────────────────
// Les lignes d'abonnement et d'essai de ces comptes (Map owner → ligne) · null pas su. Jamais un nom ni un e-mail.
async function lignesDe(table, cols, owners) {
  const m = new Map();
  for (let i = 0; i < owners.length; i += 100) {
    const lot = owners.slice(i, i + 100);
    const r = await lireT(`${table}?owner=in.(${lot.map(enc).join(',')})&select=owner,${cols}`);
    if (!r.ok) return null;
    for (const x of r.lignes) if (x && x.owner) m.set(String(x.owner), x);
  }
  return m;
}
const CHAMPS_COM = 'facture,partenaire,filleul,mois,montant_centimes,facture_centimes,rembourse_centimes,paye_le,due_le,annulee_le,annulee_raison';
// Pour UN partenaire (sa page) ou TOUS (`id` absent, Julien). Rend { ok, chiffres: Map } · { ok:false, absent }.
// (22 déc.) Chaque entrée porte aussi le SUIVI détaillé (`suiviPartenaire`) et la RENTABILITÉ, calculés sur les
// MÊMES commissions que les chiffres (une règle, un propriétaire).
async function lireChiffres(id, maintenant, partenaires = null, seuilCentimes = undefined) {
  const f = id ? `partenaire=eq.${enc(id)}` : 'partenaire=not.is.null';
  const [fil, com, ver, cl] = await Promise.all([
    lireTout(`partenaire_filleuls?${f}&select=partenaire,filleul,inscrit`, 'filleul.asc'),
    lireTout2(`partenaire_commissions?${f}&select=${CHAMPS_COM},taux_pourcent,intervalle,frais_centimes`, `partenaire_commissions?${f}&select=${CHAMPS_COM}`, 'facture.asc'),
    lireTout(`partenaire_versements?${f}&select=id,partenaire,mois,montant_centimes,verse_le`, 'id.asc'),
    // (1er déc.) Les clics : lus à part — pas lus ⇒ « — » sur l'écran, le reste des chiffres tient.
    lireTout(`partenaire_clics?${f}&select=partenaire,jour,n`, 'jour.asc'),
  ]);
  if (!fil.ok || !com.ok || !ver.ok) return { ok: false, absent: fil.absent || com.absent || ver.absent };
  const owners = [...new Set([...fil.lignes.map((x) => x.filleul), ...com.lignes.map((c) => c.filleul)].filter((x) => UUID.test(String(x || ''))))];
  const [abos, essais] = owners.length
    ? await Promise.all([lignesDe('abonnements', 'statut,plan,fin_periode,annule_fin_periode', owners), lignesDe('essais_sans_carte', 'debut,fin', owners)])
    : [new Map(), new Map()];
  const actifs = abos ? new Set([...abos].filter(([, l]) => ['active', 'past_due'].includes(String(l.statut))).map(([o]) => o)) : null;
  const par = new Map();
  const de = (pid) => { if (!par.has(pid)) par.set(pid, { inscrits: 0, filleuls: [], commissions: [], versements: [], clics: cl.ok ? [] : null }); return par.get(pid); };
  if (cl.ok) for (const x of cl.lignes) de(String(x.partenaire)).clics.push(x);
  for (const x of fil.lignes) { const d = de(String(x.partenaire)); d.inscrits++; d.filleuls.push(x); }
  for (const x of com.lignes) de(String(x.partenaire)).commissions.push(x);
  for (const x of ver.lignes) de(String(x.partenaire)).versements.push(x);
  const parId = new Map((partenaires || []).map((p) => [String(p.id), p]));
  const chiffres = new Map();
  for (const [pid, d] of par) {
    const pa = parId.get(pid) || { id: pid };
    const sousMap = (m) => (m ? new Map(d.filleuls.map((x) => String(x.filleul)).concat(d.commissions.map((c) => String(c.filleul))).filter((o) => m.has(o)).map((o) => [o, m.get(o)])) : null);
    chiffres.set(pid, {
      ...d,
      chiffres: chiffresPartenaire({ ...d, actifs, maintenant }),
      suivi: suiviPartenaire({ partenaire: pa, filleuls: d.filleuls, commissions: d.commissions, versements: d.versements, abonnements: sousMap(abos), essais: sousMap(essais), clics: d.clics, seuilCentimes, maintenant }),
      // AUCUNE IA ne passe par le serveur (CLAUDE.md §2.9, api/ai.js, audit-ia-sans-cle) : le coût IA d'un compte est 0, connu.
      rentabilite: rentabilitePartenaire({ partenaire: pa, commissions: d.commissions, versements: d.versements, coutIaCentimes: COUT_IA_SERVEUR_CENTIMES, maintenant }),
    });
  }
  return { ok: true, chiffres, v069: com.v069 !== false, abos, filleulsTous: fil.lignes, commissionsTous: com.lignes };
}
// AUCUNE IA côté serveur depuis le 28 nov. : 0 € par compte, CONNU (pas une estimation). Le jour où une IA serveur
// revient, ce nombre devient `null` (pas mesuré) et la rentabilité passe en « au plus ».
export const COUT_IA_SERVEUR_CENTIMES = 0;
const vide = (maintenant, clicsLus = true, pa = null, seuilCentimes = undefined) => ({ inscrits: 0, filleuls: [], commissions: [], versements: [],
  chiffres: chiffresPartenaire({ maintenant, actifs: new Set(), clics: clicsLus ? [] : null }),
  suivi: suiviPartenaire({ partenaire: pa, maintenant, abonnements: new Map(), essais: new Map(), clics: clicsLus ? [] : null, seuilCentimes }),
  rentabilite: rentabilitePartenaire({ partenaire: pa, coutIaCentimes: COUT_IA_SERVEUR_CENTIMES, maintenant }) });

// ── (1er déc.) UN CLIC SUR LE LIEN D'UN PARTENAIRE (sans session) ────────────
// Le navigateur l'envoie UNE fois par appareil et par jour (src/partenaires/lien.js) ; le serveur
// ne garde QUE le nombre du jour (aucune adresse, aucun appareil, aucun identifiant). Code inconnu,
// en pause, programme fermé ⇒ rien compté. Les clics ne rapportent rien (seul un client payant
// rapporte) : les gonfler ne paie personne.
export async function enregistrerClic(brut, maintenant = Date.now()) {
  const code = codePartenaire(brut);
  if (!code) return { http: 400, corps: { ok: false, raison: 'code' } };
  if (!service()) return { http: 503, corps: { ok: false } };
  const lu = await partenaireDeCode(code);
  if (!lu.ok) return lu.absent ? { http: 200, corps: { ok: true, compte: false } } : { http: 503, corps: { ok: false } };
  if (!lu.p || lu.p.pause_le) return { http: 200, corps: { ok: true, compte: false } };
  const rec = await lireRecompense();
  if (!rec.ok) return { http: 503, corps: { ok: false } };
  if (rec.centimes == null) return { http: 200, corps: { ok: true, compte: false } };
  const jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(maintenant));
  const w = await ecrire('POST', 'rpc/partenaire_clic', { p_partenaire: lu.p.id, p_jour: jour }, 'return=minimal');
  return w.ok ? { http: 200, corps: { ok: true, compte: true } } : { http: 503, corps: { ok: false } };
}

// ── LA PAGE DU PARTENAIRE (lecture seule, sans session) ─────────────────────
// Rend { http, corps }. Jamais : un nom de client, un e-mail, un pseudo, un
// identifiant, le contact du partenaire, son coupon.
// Le partenaire d'un lien privé (jeton) · { ok:true, p:null } inconnu · { ok:false } pas su.
export async function partenaireDuJeton(jeton) {
  const j = String(jeton || '');
  if (!RE_JETON_PARTENAIRE.test(j)) return { ok: true, p: null };
  const e = empreinteJeton(j);
  const r = await lireT2(`partenaires?jeton_empreinte=eq.${e}&select=${CHAMPS_PARTENAIRE},${CHAMPS_069},jeton_empreinte&limit=1`, `partenaires?jeton_empreinte=eq.${e}&select=${CHAMPS_PARTENAIRE},jeton_empreinte&limit=1`);
  if (!r.ok) return r.absent ? { ok: true, p: null } : { ok: false };
  const p = r.lignes[0];
  // Re-comparé à durée constante (la base a filtré, on ne se fie pas qu'à elle).
  if (!p || typeof p.jeton_empreinte !== 'string' || p.jeton_empreinte.length !== e.length
    || !crypto.timingSafeEqual(Buffer.from(p.jeton_empreinte), Buffer.from(e))) return { ok: true, p: null };
  return { ok: true, p, v069: r.v069 };
}
export async function vuePartenaire(jeton, maintenant = Date.now()) {
  const j = String(jeton || '');
  if (!RE_JETON_PARTENAIRE.test(j)) return { http: 404, corps: { ok: false, raison: 'lien' } };
  if (!service()) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const lu = await partenaireDuJeton(j);
  if (!lu.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const p = lu.p;
  if (!p) return { http: 404, corps: { ok: false, raison: 'lien' } };
  const reg = await lireReglages();
  if (!reg.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const c = await lireChiffres(p.id, maintenant, [p], reg.seuilCentimes);
  if (!c.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const d = c.chiffres.get(String(p.id)) || vide(maintenant, true, p, reg.seuilCentimes);
  const interne = typePartenaire(p) === 'interne';
  // (24 déc., prop. 96) Ses codes (principal, sous-codes de campagne) et les chiffres de chacun ; une lecture ratée ⇒ null
  // (l'écran dit « — »), le reste de la page tient.
  const codes = await codesEtChiffresDe({ sorte: 'partenaire', id: p.id }).catch(() => null);
  return { http: 200, corps: {
    codes,
    ok: true, nom: p.nom, code: p.code, lien: lienCode(p.code), pause: !!p.pause_le, type: typePartenaire(p),
    // Le taux en vigueur (les commissions rangées gardent le leur) ; null = programme fermé.
    tauxPourcent: interne ? 0 : reg.pourcentage, ferme: !interne && reg.pourcentage == null,
    commissionCentimes: null, delaiJours: DELAI_DUE_JOURS, au: new Date(maintenant).toISOString(),
    chiffres: d.chiffres, suivi: d.suivi,
    // (22 déc.) L'accès gratuit, les conditions, le compte de versement : des états, jamais un identifiant Stripe.
    acces: interne ? null : { ...d.suivi.tete.acces, ouvertParLui: !!p.acces_compte, conditions: p.conditions_version || null },
    conditionsVersion: CONDITIONS_VERSION,
    versement: interne ? null : { auto: reg.versementAuto, seuilCentimes: reg.seuilCentimes, compte: p.connect_compte ? (p.connect_pret ? 'pret' : 'a-finir') : 'aucun' },
  } };
}

// ── L'ADMINISTRATION (Julien seul) ──────────────────────────────────────────
const nomValide = (n) => { const t = String(n == null ? '' : n).normalize('NFC').replace(/\s+/g, ' ').trim(); return t.length >= 2 && t.length <= 40 && !/[<>{}\\]/.test(t) && !commenceParFormule(t) ? t : ''; };   // (29 déc.) jamais un nom-formule
const contactValide = (c) => { const t = String(c == null ? '' : c).replace(/\s+/g, ' ').trim(); if (!t) return null; return t.length <= 120 && !/[<>{}\\]/.test(t) ? t : undefined; };
const jourValide = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && Number.isFinite(Date.parse(d + 'T12:00:00Z')) ? String(d) : '');
const ligneAdmin = (p, d, transferts) => ({
  id: p.id, nom: p.nom, code: p.code, contact: p.contact || null, pause: !!p.pause_le, pauseLe: p.pause_le || null,
  coupon: p.coupon || null, lienPrivePose: !!p.jeton_pose, cree: p.cree || null, lien: lienCode(p.code), chiffres: d.chiffres,
  // (22 déc.) Le type, l'accès gratuit, les conditions, le compte de versement, le suivi détaillé et la rentabilité.
  type: typePartenaire(p), accesOuvertParLui: !!p.acces_compte, conditions: p.conditions_version || null,
  connect: typePartenaire(p) === 'interne' ? null : (p.connect_compte ? (p.connect_pret ? 'pret' : 'a-finir') : 'aucun'),
  transferts: Array.isArray(transferts) ? transferts.map((t) => ({ cle: t.cle, etat: t.etat, centimes: t.centimes, erreur: t.erreur || null, le: t.maj || t.cree || null })) : null,
  suivi: d.suivi, rentabilite: d.rentabilite,
});
const CHAMPS_LISTE = 'id,code,nom,contact,pause_le,coupon,cree,jeton_empreinte';
export async function listeAdmin(maintenant = Date.now()) {
  const r = await lireTout2(`partenaires?id=not.is.null&select=${CHAMPS_LISTE},${CHAMPS_069}`, `partenaires?id=not.is.null&select=${CHAMPS_LISTE}`, 'cree.asc');
  if (!r.ok) return r.absent ? { http: 200, corps: { ok: true, installe: false } } : { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const reg = await lireReglages();
  if (!reg.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const c = await lireChiffres(null, maintenant, r.lignes, reg.seuilCentimes);
  if (!c.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  // Les versements automatiques (069) : pas lus ⇒ null (« — »), jamais « aucun ».
  const tr = await lireTout('partenaire_transferts?cle=not.is.null&select=cle,partenaire,etat,centimes,erreur,cree,maj', 'cree.asc');
  const trPar = new Map();
  if (tr.ok) for (const t of tr.lignes) { const k = String(t.partenaire); if (!trPar.has(k)) trPar.set(k, []); trPar.get(k).push(t); }
  const liste = r.lignes.map((p) => ligneAdmin({ ...p, jeton_pose: !!p.jeton_empreinte }, c.chiffres.get(String(p.id)) || vide(maintenant, true, p, reg.seuilCentimes), tr.ok ? (trPar.get(String(p.id)) || []) : null));
  const sources = await sourcesAbonnes(r.lignes, c);
  return { http: 200, corps: {
    ok: true, installe: true, au: new Date(maintenant).toISOString(), v069: r.v069 !== false && c.v069,
    tauxPourcent: reg.pourcentage, tauxDecide: POURCENTAGE_DECIDE, tauxPose: reg.pourcentagePose, tauxMax: POURCENTAGE_MAX, ancienFixeCentimes: reg.ancienFixeCentimes,
    commissionCentimes: null, ferme: reg.pourcentage == null, delaiJours: DELAI_DUE_JOURS,
    accesMois: reg.accesMois, accesMoisMax: ACCES_MOIS_MAX, seuilCentimes: reg.seuilCentimes, versementAuto: reg.versementAuto,
    stripe: stripePret(), partenaires: liste, sources, conditionsVersion: CONDITIONS_VERSION,
  } };
}
// (22 déc.) D'OÙ VIENNENT LES ABONNÉS : codes internes, créateurs, parrainage, sans code. Pas lu ⇒ des « — ».
async function sourcesAbonnes(partenaires, c) {
  const [pay, parr, gains] = await Promise.all([
    lireTout('abonnements?statut=in.(active,past_due)&select=owner', 'owner.asc'),
    lireTout('parrainages?filleul=not.is.null&select=filleul,refus', 'filleul.asc'),
    lireTout('parrainage_gains?facture=not.is.null&select=facture,montant_centimes,facture_centimes,rembourse_centimes,annulee_le', 'facture.asc'),
  ]);
  const parraines = parr.ok ? new Set(parr.lignes.filter((x) => !x.refus).map((x) => String(x.filleul))) : new Set();
  const rattaches = new Map((c.filleulsTous || []).map((x) => [String(x.filleul), String(x.partenaire)]));
  const st = statsSources({
    payants: pay.ok && (parr.ok || parr.absent) ? new Set(pay.lignes.map((x) => String(x.owner))) : null,
    partenaires: new Map(partenaires.map((p) => [String(p.id), p])), rattaches, parraines,
    commissions: c.commissionsTous || [], gains: gains.ok ? gains.lignes : [],
  });
  // Les gains de parrainage pas lus (049 absente : aucun ; panne : pas su) : le revenu du parrainage dit « — ».
  if (!gains.ok && !gains.absent) { st.parrainage.revenuCentimes = null; st.parrainage.coutCentimes = null; st.parrainage.netCentimes = null; }
  return st;
}
export async function csvAdmin(id, maintenant = Date.now(), sorte = 'compta') {
  const lp = await partenaireDId(id);
  if (!lp.ok) return { http: 503, texte: null };
  if (!lp.p) return { http: 404, texte: null };
  const reg = await lireReglages();
  if (!reg.ok) return { http: 503, texte: null };
  const c = await lireChiffres(lp.p.id, maintenant, [lp.p], reg.seuilCentimes);
  if (!c.ok) return { http: 503, texte: null };
  const d = c.chiffres.get(String(lp.p.id)) || vide(maintenant, true, lp.p, reg.seuilCentimes);
  if (sorte === 'abonnes') return { http: 200, texte: csvSuivi(d.suivi), nom: `partenaire-${lp.p.code}-abonnes.csv` };
  return { http: 200, texte: csvPartenaire({ partenaire: lp.p, commissions: d.commissions, versements: d.versements, maintenant }), nom: `partenaire-${lp.p.code}.csv` };
}
// (22 déc.) L'export CSV du partenaire lui-même (sa page, son jeton) : ses lignes anonymes, rien d'autre.
export async function csvDuJeton(jeton, maintenant = Date.now()) {
  const lu = await partenaireDuJeton(jeton);
  if (!lu.ok) return { http: 503, texte: null };
  if (!lu.p) return { http: 404, texte: null };
  const reg = await lireReglages();
  if (!reg.ok) return { http: 503, texte: null };
  const c = await lireChiffres(lu.p.id, maintenant, [lu.p], reg.seuilCentimes);
  if (!c.ok) return { http: 503, texte: null };
  const d = c.chiffres.get(String(lu.p.id)) || vide(maintenant, true, lu.p, reg.seuilCentimes);
  return { http: 200, texte: csvSuivi(d.suivi), nom: `vrm-${lu.p.code}-abonnes.csv` };
}
// Une action de Julien. Rend { http, corps }.
export async function actionAdmin(corps, maintenant = Date.now()) {
  const a = corps && corps.action;
  const poserReglage = async (cle, valeur) => (await ecrire('POST', 'vrm_reglages?on_conflict=cle', [{ cle, valeur }], 'resolution=merge-duplicates,return=minimal')).ok;
  if (a === 'pourcentage') {
    // (22 déc.) LE TAUX, posé par Julien : un entier de 1 à 50 ; vide ⇒ programme FERMÉ. Les commissions rangées
    // gardent leur taux (rien n'est réécrit).
    const t = String(corps.pourcentage == null ? '' : corps.pourcentage).replace(/[%\s]/g, '');
    if (t !== '' && pourcentageDe(t) == null) return { http: 400, corps: { ok: false, raison: 'pourcentage' } };
    return (await poserReglage(CLE_POURCENTAGE, t)) ? { http: 200, corps: { ok: true, tauxPourcent: t === '' ? null : Number(t), ferme: t === '' } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'reglage') {
    // (22 déc.) Le délai du premier mois (mois), le seuil du versement (centimes), l'interrupteur (« 1 » / « 0 »).
    const cle = String(corps.cle || ''), v = String(corps.valeur == null ? '' : corps.valeur).trim();
    if (cle === 'acces_mois') { if (!/^\d{1,2}$/.test(v) || moisAccesDe(v) !== Number(v)) return { http: 400, corps: { ok: false, raison: 'valeur' } }; return (await poserReglage(CLE_ACCES_MOIS, v)) ? { http: 200, corps: { ok: true } } : { http: 503, corps: { ok: false, raison: 'ecriture' } }; }
    if (cle === 'seuil') { if (!/^\d{1,7}$/.test(v) || seuilDe(v) !== Number(v)) return { http: 400, corps: { ok: false, raison: 'valeur' } }; return (await poserReglage(CLE_SEUIL, v)) ? { http: 200, corps: { ok: true } } : { http: 503, corps: { ok: false, raison: 'ecriture' } }; }
    if (cle === 'versement_auto') { if (v !== '1' && v !== '0') return { http: 400, corps: { ok: false, raison: 'valeur' } }; return (await poserReglage(CLE_VERSEMENT_AUTO, v)) ? { http: 200, corps: { ok: true, versementAuto: v === '1' } } : { http: 503, corps: { ok: false, raison: 'ecriture' } }; }
    return { http: 400, corps: { ok: false, raison: 'cle' } };
  }
  if (a === 'creer') {
    // (22 déc.) EN UN GESTE : un nom suffit (le code se tire du nom s'il est vide), le type (créateur par défaut, ou
    // interne : un code de Julien), et pour un créateur l'accès gratuit dont l'échéance est rangée tout de suite
    // (création + le délai réglé). Rend le lien, le code et le lien privé, prêts à copier.
    const type = corps.type === 'interne' ? 'interne' : 'createur';
    const nom = nomValide(corps.nom), contact = contactValide(corps.contact);
    const code = codePartenaire(corps.code) || (String(corps.code || '').trim() === '' ? codePartenaire(String(nom).normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').slice(0, 16)) : '');
    if (!nom) return { http: 400, corps: { ok: false, raison: 'nom' } };
    if (!code) return { http: 400, corps: { ok: false, raison: 'code' } };
    if (contact === undefined) return { http: 400, corps: { ok: false, raison: 'contact' } };
    // Son compte VRM, s'il en a un à l'adresse du contact : « pas soi-même » (même compte, même compte Vinted).
    const compte = contact && RE_EMAIL.test(contact) ? await compteDeLEmail(contact) : null;
    if (compte === undefined) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
    const reg = await lireReglages();
    if (!reg.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
    const jeton = jetonNeuf();
    const base = { nom, code, contact, compte, jeton_empreinte: empreinteJeton(jeton), cree: new Date(maintenant).toISOString() };
    const echeance = type === 'createur' ? new Date(ajouterMois(maintenant, reg.accesMois)).toISOString() : null;
    let w = await ecrire('POST', 'partenaires', [{ ...base, type, acces_echeance: echeance }], 'return=representation');
    let accesPose = type === 'createur';
    // 069 pas appliquée : un créateur est créé sans accès gratuit (dit à Julien) ; un interne n'existe pas sans elle.
    if (!w.ok && w.status === 400 && COLONNE_ABSENTE.test(w.texte)) {
      if (type === 'interne') return { http: 409, corps: { ok: false, raison: 'sans-069' } };
      w = await ecrire('POST', 'partenaires', [base], 'return=representation'); accesPose = false;
    }
    if (w.status === 409 && /23505/.test(w.texte)) return { http: 409, corps: { ok: false, raison: 'code-pris' } };
    if (!w.ok || !Array.isArray(w.json) || !w.json[0]) return { http: 503, corps: { ok: false, raison: /PGRST205|42P01/.test(w.texte) ? 'non-installe' : 'ecriture' } };
    // Le lien privé n'est rendu qu'ICI (et par « Nouveau lien ») : la base n'en garde que l'empreinte.
    return { http: 200, corps: { ok: true, id: w.json[0].id, code, type, nom, lien: lienCode(code), lienPrive: lienPrive(jeton), accesPose, echeance: accesPose ? echeance : null, tauxPourcent: type === 'interne' ? 0 : reg.pourcentage } };
  }
  const lp = await partenaireDId(corps && corps.id);
  if (!lp.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (!lp.p) return { http: 404, corps: { ok: false, raison: 'inconnu' } };
  const id = lp.p.id;
  const patch = async (champs) => {
    const w = await ecrire('PATCH', `partenaires?id=eq.${enc(id)}`, champs, 'return=representation');
    return w.ok && Array.isArray(w.json) && w.json.length === 1;
  };
  if (a === 'taux-lien') {
    // (23 déc.) LE TAUX D'UN LIEN créateur (1 à 50) ; vide ⇒ le taux commun. Les commissions déjà rangées gardent le leur.
    if (typePartenaire(lp.p) === 'interne') return { http: 400, corps: { ok: false, raison: 'interne' } };
    const t = String(corps.pourcentage == null ? '' : corps.pourcentage).replace(/[%\s]/g, '');
    if (t !== '' && pourcentageDe(t) == null) return { http: 400, corps: { ok: false, raison: 'pourcentage' } };
    const w = await ecrire('PATCH', `partenaires?id=eq.${enc(id)}`, { pourcentage: t === '' ? null : Number(t) }, 'return=representation');
    if (!w.ok && w.status === 400 && COLONNE_ABSENTE.test(w.texte)) return { http: 409, corps: { ok: false, raison: 'sans-072' } };
    return w.ok && Array.isArray(w.json) && w.json.length === 1 ? { http: 200, corps: { ok: true, tauxLien: t === '' ? null : Number(t) } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'pause') {
    const ok = await patch({ pause_le: corps.pause === true ? new Date(maintenant).toISOString() : null });
    return ok ? { http: 200, corps: { ok: true, pause: corps.pause === true } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'acces') {
    // (22 déc.) Rouvrir l'accès gratuit (une nouvelle échéance : maintenant + le délai, le code repris) ou le fermer.
    if (typePartenaire(lp.p) === 'interne') return { http: 400, corps: { ok: false, raison: 'interne' } };
    const reg = await lireReglages();
    if (!reg.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
    const at = new Date(maintenant).toISOString();
    const champs = corps.ouvrir === true
      ? { acces_echeance: new Date(ajouterMois(maintenant, reg.accesMois)).toISOString(), acces_ferme_le: null, acces_raison: null, pause_le: null, prevenu_j7_le: null, prevenu_j0_le: null }
      : { acces_ferme_le: at, acces_raison: 'proprietaire' };
    const ok = await patch(champs);
    return ok ? { http: 200, corps: { ok: true, ouvert: corps.ouvrir === true, echeance: champs.acces_echeance || null } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'lien') {
    const jeton = jetonNeuf();
    const ok = await patch({ jeton_empreinte: empreinteJeton(jeton) });
    return ok ? { http: 200, corps: { ok: true, lienPrive: lienPrive(jeton) } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'coupon') {
    // L'AVANTAGE DU FILLEUL (éteint par défaut) : un coupon que Julien a créé chez Stripe,
    // vérifié chez Stripe avant d'être posé. `null` l'éteint.
    const brut = corps.coupon == null ? '' : String(corps.coupon).trim();
    if (!brut) { const ok = await patch({ coupon: null }); return ok ? { http: 200, corps: { ok: true, coupon: null } } : { http: 503, corps: { ok: false, raison: 'ecriture' } }; }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(brut)) return { http: 400, corps: { ok: false, raison: 'coupon' } };
    if (!stripePret()) return { http: 409, corps: { ok: false, raison: 'stripe' } };
    const r = await stripeApi('GET', `coupons/${enc(brut)}`);
    if (!r.ok || !r.data || r.data.id !== brut || r.data.valid === false) return { http: 409, corps: { ok: false, raison: 'coupon-inconnu' } };
    const ok = await patch({ coupon: brut });
    return ok ? { http: 200, corps: { ok: true, coupon: brut } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  if (a === 'verse') {
    // « Versé » : NOTÉ sur son clic. VRM ne verse rien.
    const mois = String(corps.mois || ''), le = jourValide(corps.le), cts = Number(corps.centimes);
    if (!RE_MOIS.test(mois)) return { http: 400, corps: { ok: false, raison: 'mois' } };
    if (!le || Date.parse(le + 'T00:00:00Z') > maintenant + 86400000) return { http: 400, corps: { ok: false, raison: 'date' } };
    if (!Number.isInteger(cts) || cts <= 0 || cts > 10000000) return { http: 400, corps: { ok: false, raison: 'montant' } };
    // (31 déc.) L'`id` (clé primaire de la 043) est DÉTERMINÉ par (créateur, mois, déjà versé pour ce mois) : rejoué, ou fait deux
    // fois au même instant, le même versement porte le même id et la base refuse le second. Un vrai versement de plus part d'un
    // « déjà versé » plus grand. `dejaVerse` : lu par l'appelant avec son reste dû ; absent ⇒ lu ici. Pas su ⇒ rien n'est écrit.
    let deja = corps.dejaVerse;
    if (!Number.isInteger(deja) || deja < 0) {
      const lv = await lireTout(`partenaire_versements?partenaire=eq.${enc(id)}&mois=eq.${enc(mois)}&select=id,montant_centimes`, 'id.asc');
      if (!lv.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
      deja = lv.lignes.reduce((s, v) => s + (Number(v.montant_centimes) || 0), 0);
    }
    const w = await ecrire('POST', 'partenaire_versements', [{ id: idVersementCreateur(id, mois, deja), partenaire: id, mois, montant_centimes: cts, verse_le: le, cree: new Date(maintenant).toISOString() }], 'return=minimal');
    if (!w.ok && (w.status === 409 || /23505/.test(w.texte))) return { http: 409, corps: { ok: false, raison: 'deja-verse' } };
    return w.ok ? { http: 200, corps: { ok: true } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  }
  return { http: 400, corps: { ok: false, raison: 'action' } };
}
// L'identifiant (uuid) d'un versement créateur : le même pour deux requêtes qui partent du même « déjà versé ».
export function idVersementCreateur(partenaire, mois, dejaVerse) {
  const h = crypto.createHash('sha256').update(`vrm-partenaire-versement:${String(partenaire).toLowerCase()}:${mois}:${Number(dejaVerse)}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// ── (22 déc.) LE CRÉATEUR OUVRE SON ACCÈS GRATUIT ───────────────────────────
// Depuis sa page privée (le jeton) ET connecté à VRM (sa session : le compte qui reçoit l'accès vient de la session,
// jamais du corps). Il accepte les conditions partenaires : leur version est rangée avec la date. Un compte VRM =
// l'accès d'UN créateur ; un créateur = UN compte (le second compte est refusé, dit). Un interne n'a pas d'accès.
export async function ouvrirAccesCreateur(jeton, u, version, maintenant = Date.now()) {
  if (!u || !UUID.test(String(u.id || ''))) return { http: 401, corps: { ok: false, raison: 'session' } };
  if (version !== CONDITIONS_VERSION) return { http: 400, corps: { ok: false, raison: 'conditions' } };
  const lu = await partenaireDuJeton(jeton);
  if (!lu.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const p = lu.p;
  if (!p) return { http: 404, corps: { ok: false, raison: 'lien' } };
  if (lu.v069 === false) return { http: 409, corps: { ok: false, raison: 'sans-069' } };
  if (typePartenaire(p) === 'interne') return { http: 400, corps: { ok: false, raison: 'interne' } };
  if (!p.acces_echeance) return { http: 409, corps: { ok: false, raison: 'sans-acces' } };
  if (p.acces_compte && String(p.acces_compte) !== String(u.id)) return { http: 409, corps: { ok: false, raison: 'autre-compte' } };
  // Le compte est-il le client rattaché d'un partenaire (le sien compris) ? Alors ce n'est pas le compte du créateur.
  const f = await lireT(`partenaire_filleuls?filleul=eq.${enc(u.id)}&select=partenaire&limit=1`);
  if (!f.ok) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (f.lignes.length && String(f.lignes[0].partenaire) === String(p.id)) return { http: 409, corps: { ok: false, raison: 'soi-meme' } };
  const at = new Date(maintenant).toISOString();
  const w = await ecrire('PATCH', `partenaires?id=eq.${enc(p.id)}&or=(acces_compte.is.null,acces_compte.eq.${enc(u.id)})`, { acces_compte: u.id, conditions_version: version, conditions_le: at }, 'return=representation');
  if (w.status === 409 && /23505/.test(w.texte)) return { http: 409, corps: { ok: false, raison: 'compte-deja-createur' } };
  if (!w.ok) return { http: 503, corps: { ok: false, raison: 'ecriture' } };
  if (!Array.isArray(w.json) || w.json.length !== 1) return { http: 409, corps: { ok: false, raison: 'autre-compte' } };
  return { http: 200, corps: { ok: true, echeance: p.acces_echeance } };
}
// (22 déc.) Le compte connecté a-t-il l'accès gratuit d'un créateur EN COURS ? true · false · null (pas su).
// LA règle est `etatAcces` (la même que la base, `vrm_partenaire_acces`).
export async function accesCreateurDe(owner, maintenant = Date.now()) {
  if (!service() || !UUID.test(String(owner || ''))) return false;
  const r = await lireT2(`partenaires?acces_compte=eq.${enc(owner)}&select=id,type,acces_compte,acces_echeance,acces_ferme_le,acces_raison&limit=1`, null);
  if (!r.ok) return r.absent ? false : null;
  if (!r.lignes[0]) return false;
  const p = r.lignes[0];
  if (typePartenaire(p) === 'interne' || p.acces_ferme_le || !p.acces_echeance) return false;
  if (Date.parse(p.acces_echeance) > maintenant) return true;
  const ca = await commissionsAcces(p.id);
  if (!ca.ok) return null;
  return etatAcces(p, ca.lignes, maintenant).etat === 'confirme';
}

// ── LE PAIEMENT : L'AVANTAGE DU FILLEUL (éteint par défaut) ─────────────────
// Le coupon du partenaire de ce compte, s'il en a un et n'est pas en pause.
// '' aucun · undefined pas su. Table absente ⇒ ''.
// (22 déc., décision de Julien) « Tout abonné venu par un code (interne, créateur, parrain) a −10 % le premier mois. »
// Pour un compte rattaché à un code partenaire : le coupon −10 % sur 1 mois (`COUPON_FILLEUL`, le même que les
// filleuls d'un parrain), vérifié chez Stripe (créé s'il manque, refusé s'il diffère). '' = pas rattaché · undefined = pas su.
export async function remiseCodePartenaire(owner) {
  if (!service() || !UUID.test(String(owner || '')) || !stripePret()) return '';
  const r = await lireT(`partenaire_filleuls?filleul=eq.${enc(owner)}&select=partenaire&limit=1`);
  if (!r.ok) return r.absent ? '' : undefined;
  if (!r.lignes[0]) return '';
  const lu = await stripeApi('GET', `coupons/${enc(COUPON_FILLEUL.id)}`);
  if (lu.ok && lu.data && lu.data.id === COUPON_FILLEUL.id) {
    const d = lu.data;
    return Number(d.percent_off) === COUPON_FILLEUL.percent_off && d.duration === COUPON_FILLEUL.duration && Number(d.duration_in_months) === COUPON_FILLEUL.duration_in_months && d.valid !== false ? COUPON_FILLEUL.id : undefined;
  }
  if (lu.status !== 404) return undefined;
  const cree = await stripeApi('POST', 'coupons', { ...COUPON_FILLEUL }, `vrm-coupon-${COUPON_FILLEUL.id}`);
  return cree.ok && cree.data && cree.data.id === COUPON_FILLEUL.id ? COUPON_FILLEUL.id : undefined;
}
export async function couponDuFilleul(owner) {
  if (!service() || !UUID.test(String(owner || ''))) return '';
  const r = await lireT(`partenaire_filleuls?filleul=eq.${enc(owner)}&select=partenaire&limit=1`);
  if (!r.ok) return r.absent ? '' : undefined;
  if (!r.lignes[0]) return '';
  const lp = await partenaireDId(r.lignes[0].partenaire);
  if (!lp.ok) return undefined;
  return lp.p && lp.p.coupon && !lp.p.pause_le ? String(lp.p.coupon) : '';
}
