// ── LE RÔLE « ABONNÉ » SUR LE SERVEUR DISCORD DE VRM (26 déc.) ───────────────
// Un client qui PAIE reçoit le rôle tout seul (il ouvre un salon réservé) et le perd quand son abonnement s'arrête.
// Un BOT, permission « Gérer les rôles » seulement ; aucun message, aucune lecture du serveur.
// Mode d'emploi : docs/passation/2026-12-26-discord-role-abonne.md. Contrôles : scripts/audit-discord-role.cjs.
//
// · Trois variables serveur (Vercel) : DISCORD_BOT_TOKEN, DISCORD_SERVEUR_ID, DISCORD_ROLE_ABONNE_ID. L'une manque ou n'a
//   pas la bonne forme ⇒ AUCUN appel, ni à Discord ni à la base, rien d'affiché.
// · « A droit » = `abonnementPaye` (plan-regle.js, la règle de l'IA en ligne) sur la ligne `abonnements` LUE par le serveur :
//   `active` et période en cours. Essai, gratuit, pause, impayé (`past_due`), résilié : non. Lecture ratée ⇒ pas su ⇒ on
//   ne donne ni ne retire RIEN.
// · Le compte Discord = l'identifiant SIGNÉ par le serveur (`idDiscordVerifie`), jamais un champ écrit par un navigateur.
// · Ce qui a été donné est rangé chez le propriétaire NEUTRE (aucun navigateur ne lit ni n'écrit ces lignes), une ligne par
//   vendeur, écrite AVANT l'appel qui donne : un rôle donné n'est jamais oublié. Rien de rangé = rien de donné.
//     role : 'encours' (appel parti, réponse pas rangée) · 'donne' · 'absent' (pas encore dans le serveur, réessayé)
// · Le jeton du bot ne sort que dans l'en-tête de l'appel : ni réponse, ni journal (seuls des codes y vont).
import crypto from 'node:crypto';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { abonnementPaye } from './plan-regle.js';
import { idDiscordVerifie } from './avatar-discord.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

const JETON = () => String(process.env.DISCORD_BOT_TOKEN || '').trim();
const SERVEUR = () => String(process.env.DISCORD_SERVEUR_ID || '').trim();
const ROLE = () => String(process.env.DISCORD_ROLE_ABONNE_ID || '').trim();
const SERVICE = () => String(process.env.SUPABASE_SERVICE_KEY || '');
const BASE = () => (process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co') + '/rest/v1/';
const NUM = /^\d{15,25}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const roleConfigure = () => /^[\w.-]{40,120}$/.test(JETON()) && NUM.test(SERVEUR()) && NUM.test(ROLE()) && !!SERVICE();

export const APPELS_PAR_PASSAGE = 20;
export const BUDGET_PASSAGE_MS = 20000;
export const DELAI_DISCORD_MS = 4000;
export const REESSAI_ABSENT_MS = 60 * 60e3;       // le passage : un absent du serveur, une fois par heure
export const REESSAI_ECRAN_MS = 60e3;             // la personne ouvre Réglages : elle vient peut-être de rejoindre
export const REVERIFIER_MS = 7 * 864e5;           // parti puis revenu, Discord enlève les rôles : reposé dans la semaine
const PREFIXE = 'discord_role_';
const PAUSE_ID = PREFIXE + 'pause';               // le « attends » de Discord (429), partagé par toutes les instances
export const idEtatRole = (owner) => PREFIXE + crypto.createHash('sha256').update(String(owner).toLowerCase()).digest('hex');
const CHAMPS_LIEN = 'owner,discord:data->>discord,did:data->>did,signatureId:data->>signatureId,avatar:data->>avatar,pid:data->>pid,signatureAvatar:data->>signatureAvatar';

// ── LES RÈGLES (pures) ───────────────────────────────────────────────────────
// `abonnement` : la ligne lue · null (aucune) · undefined (pas lue) ⇒ true · false · null (pas su).
export function aDroitRole(abonnement, maintenant = Date.now()) {
  if (abonnement === undefined) return null;
  return !!abonnement && abonnementPaye(abonnement.statut, abonnement.fin_periode, maintenant);
}
// Le compte Discord : identifiant · '' (rien de relié) · null (pas lu, ou lien que le serveur n'a pas signé).
export function didDuLien(owner, lien) {
  if (lien === undefined) return null;
  if (!lien) return '';
  return idDiscordVerifie(owner, lien) || null;
}
// ⇒ { quoi: 'donner' | 'retirer' | 'rien', did }
export function decisionRole({ droit, did, etat, role, maintenant = Date.now(), reessai = REESSAI_ABSENT_MS } = {}) {
  const rien = { quoi: 'rien', did: '' };
  if (etat === undefined || (droit !== true && droit !== false)) return rien;
  const porte = etat && NUM.test(String(etat.did || '')) ? String(etat.did) : '';
  if (!droit) return porte ? { quoi: 'retirer', did: porte } : rien;
  if (did === null || did === undefined) return rien;
  if (porte && porte !== did) return { quoi: 'retirer', did: porte };   // délié, ou un autre Discord relié
  if (!did) return rien;
  if (porte && String(etat.r || '') === String(role || '')) {
    const age = maintenant - Date.parse(etat.at || '');
    if (etat.role === 'donne' && age < REVERIFIER_MS) return rien;
    if (etat.role === 'absent' && age < reessai) return rien;
  }
  return { quoi: 'donner', did };
}
// Ce que l'écran dit : 'actif' · 'rejoindre' · null (rien à dire).
export const lignePourEcran = (droit, did, etat) => (droit === true && did && etat && etat.did === did && etat.r === ROLE()
  ? (etat.role === 'donne' ? 'actif' : etat.role === 'absent' ? 'rejoindre' : null) : null);

// ── DISCORD ──────────────────────────────────────────────────────────────────
// ⇒ { issue: 'ok' | 'absent' | 'attendre' | 'refus' | 'reglage' | 'panne', attendreMs? }
export async function appelRole(methode, did, f = fetchAvecDelai) {
  let r, j = null;
  try {
    r = await f(`https://discord.com/api/v10/guilds/${SERVEUR()}/members/${did}/roles/${ROLE()}`, {
      method: methode, redirect: 'error', signal: AbortSignal.timeout(DELAI_DISCORD_MS),
      headers: { Authorization: 'Bot ' + JETON(), 'User-Agent': 'DiscordBot (https://vrm.center, 1.0)', 'X-Audit-Log-Reason': 'VRM' },
    });
    if (r.ok) return { issue: 'ok' };
    j = await r.json().catch(() => null);
  } catch (_) {
    if (!r) { console.warn('[discord-role] Discord injoignable'); return { issue: 'panne' }; }
  }
  const code = Number(j && j.code) || 0;
  if (r.status === 429) {
    const s = Number(j && j.retry_after) || Number(r.headers && r.headers.get && r.headers.get('retry-after')) || 60;
    console.warn('[discord-role] Discord demande d’attendre', Math.ceil(s), 's');
    return { issue: 'attendre', attendreMs: Math.min(Math.max(s, 1), 86400) * 1000 };
  }
  // 10004 serveur inconnu, 10011 rôle inconnu : un réglage à corriger, pas une personne absente.
  if (r.status === 404 && code !== 10004 && code !== 10011) return { issue: 'absent' };
  console.warn('[discord-role] refus de Discord', r.status, code);
  if (r.status === 401 || r.status === 403 || r.status === 404) return { issue: 'reglage' };
  return { issue: r.status >= 500 ? 'panne' : 'refus' };
}

// ── LA BASE (clé de service, lignes projetées ; pas lu ⇒ undefined) ──────────
async function lire(chemin, f) {
  try {
    const r = await f(BASE() + chemin, { headers: sbCle(SERVICE()) });
    if (!r.ok) return undefined;
    const j = await r.json();
    return Array.isArray(j) ? j : undefined;
  } catch (_) { return undefined; }
}
async function ecrire(id, data, f) {
  try {
    const r = await f(BASE() + 'app_data?on_conflict=owner,id', { method: 'POST',
      headers: { ...sbCle(SERVICE()), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: PROPRIETAIRE_NEUTRE, id, data, updated_at: new Date().toISOString() }]) });
    return !!r.ok;
  } catch (_) { return false; }
}
async function oublier(id, f) {
  try {
    const r = await f(BASE() + `app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${id}`, { method: 'DELETE', headers: { ...sbCle(SERVICE()), Prefer: 'return=minimal' } });
    return !!r.ok;
  } catch (_) { return false; }
}
const enPause = (p, maintenant) => !!(p && Date.parse(p.jusqua || '') > maintenant);

// Une décision ⇒ l'appel, puis le rangement. Rend { etat, issue, arret } ; `arret` : ne plus rien demander pendant ce passage.
async function appliquer(d, { owner, etat, partage, f }) {
  const id = idEtatRole(owner), at = () => new Date().toISOString();
  const arreter = async (a) => {
    if (a.issue === 'attendre') await ecrire(PAUSE_ID, { v: 1, jusqua: new Date(Date.now() + a.attendreMs).toISOString() }, f);
    return { etat, issue: a.issue, arret: a.issue !== 'refus' };
  };
  if (d.quoi === 'retirer') {
    // Le même Discord relié à un autre compte VRM qui porte le rôle : il le garde, seul CE rangement s'efface.
    const p = await partage(d.did);
    if (p === undefined) return { etat, issue: 'pas-su', arret: true };
    if (!p) { const a = await appelRole('DELETE', d.did, f); if (a.issue !== 'ok' && a.issue !== 'absent') return arreter(a); }
    return (await oublier(id, f)) ? { etat: null, issue: 'retire' } : { etat, issue: 'pas-su', arret: true };
  }
  const neuf = { v: 1, owner, did: d.did, r: ROLE() };
  if (!etat || etat.did !== d.did || etat.r !== neuf.r) {
    const avant = { ...neuf, role: 'encours', at: at() };
    if (!(await ecrire(id, avant, f))) return { etat, issue: 'pas-su', arret: true };
    etat = avant;
  }
  const a = await appelRole('PUT', d.did, f);
  if (a.issue !== 'ok' && a.issue !== 'absent') return arreter(a);
  const apres = { ...neuf, role: a.issue === 'ok' ? 'donne' : 'absent', at: at() };
  await ecrire(id, apres, f);   // raté ⇒ l'ancienne ligne reste : l'appel est refait au passage suivant (sans effet double)
  return { etat: apres, issue: a.issue === 'ok' ? 'donne' : 'absent' };
}

// ── UN VENDEUR (webhook Stripe, Discord relié ou délié, ouverture de Réglages) ─
// Ne lève jamais. `reessai` : âge à partir duquel on retente quelqu'un qui n'était pas dans le serveur.
export async function synchroniserRole(owner, { f = fetchAvecDelai, reessai = 0, maintenant = Date.now() } = {}) {
  try {
    if (!roleConfigure() || !UUID.test(String(owner || ''))) return { fait: false, raison: 'non-configure', ecran: null };
    owner = String(owner).toLowerCase();
    const id = idEtatRole(owner);
    const [liens, abos, lignes] = await Promise.all([
      lire(`app_data?id=eq.vrm_discord&owner=eq.${owner}&select=${CHAMPS_LIEN}&limit=1`, f),
      lire(`abonnements?owner=eq.${owner}&select=owner,statut,fin_periode&limit=1`, f),
      lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=in.(${id},${PAUSE_ID})&select=id,data`, f),
    ]);
    if (!liens || !abos || !lignes) return { fait: false, raison: 'pas-su', ecran: null };
    const droit = aDroitRole(abos[0] || null, maintenant), did = didDuLien(owner, liens[0] || null);
    const donnee = (i) => { const l = lignes.find((x) => x && x.id === i); return (l && l.data) || null; };
    let etat = donnee(id);
    if (enPause(donnee(PAUSE_ID), maintenant)) return { fait: false, raison: 'attendre', ecran: lignePourEcran(droit, did, etat) };
    const partage = async (d) => {
      const l = await lire(`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.${PREFIXE}*&data->>did=eq.${d}&select=id,role:data->>role`, f);
      return l && l.some((x) => x && x.id !== id && (x.role === 'donne' || x.role === 'encours'));
    };
    const issues = [];
    for (let i = 0; i < 2; i++) {   // deux gestes au plus : retirer l'ancien Discord, donner au nouveau
      const d = decisionRole({ droit, did, etat, role: ROLE(), maintenant, reessai });
      if (d.quoi === 'rien') break;
      const r = await appliquer(d, { owner, etat, partage, f });
      issues.push(r.issue); etat = r.etat;
      if (r.arret || d.quoi === 'donner') break;
    }
    return { fait: true, issues, ecran: lignePourEcran(droit, did, etat) };
  } catch (_) { return { fait: false, raison: 'erreur', ecran: null }; }
}

// La ligne de Réglages, bornée : l'écran n'attend jamais Discord plus de 5 s.
export async function roleEcran(owner, { f = fetchAvecDelai } = {}) {
  if (!roleConfigure()) return null;
  let t;
  const borne = new Promise((ok) => { t = setTimeout(() => ok(null), 5000); });
  try { const r = await Promise.race([synchroniserRole(owner, { f, reessai: REESSAI_ECRAN_MS }), borne]); return (r && r.ecran) || null; }
  finally { clearTimeout(t); }
}

// APRÈS la réponse (à appeler une fois la réponse partie) : Stripe n'attend pas Discord. Chez Vercel, `waitUntil` garde la
// fonction en vie ; ailleurs on termine ici. Coupé en route ⇒ le passage planifié rattrape. Ne lève jamais.
export async function roleApresReponse(owner, options) {
  if (!roleConfigure()) return;
  const p = synchroniserRole(owner, options);
  try {
    const c = globalThis[Symbol.for('@vercel/request-context')];
    const ctx = c && typeof c.get === 'function' ? c.get() : null;
    if (ctx && typeof ctx.waitUntil === 'function') { ctx.waitUntil(p); return; }
  } catch (_) { /* on attend ci-dessous */ }
  await p;
}

// ── LE PASSAGE PLANIFIÉ (`?moment=groupe`, toutes les 15 min) ────────────────
// `lireTout(chemin)` : lecture PAGINÉE du cron (tableau, ou null = pas su). Rend des NOMBRES seulement.
export async function passageRoles({ lireTout, f = fetchAvecDelai, maintenant = Date.now(), jusqua = Infinity, max = APPELS_PAR_PASSAGE } = {}) {
  if (!roleConfigure()) return { fait: false, raison: 'non-configure' };
  const bilan = { fait: true, donnes: 0, retires: 0, absents: 0, echecs: 0, restants: 0 };
  const fin = Math.min(jusqua, Date.now() + BUDGET_PASSAGE_MS);
  // `owner=in.(…)` et non `eq` : la lecture partagée d'un tour de vendeur (fetchPaginated) ne doit pas servir une vieille copie.
  const [lignes, liens] = await Promise.all([
    lireTout(`app_data?owner=in.(${PROPRIETAIRE_NEUTRE})&id=like.${PREFIXE}*&select=id,owner:data->>owner,did:data->>did,r:data->>r,role:data->>role,at:data->>at,jusqua:data->>jusqua`),
    lireTout(`app_data?id=eq.vrm_discord&select=${CHAMPS_LIEN}`),
  ]);
  if (!Array.isArray(lignes) || !Array.isArray(liens)) return { fait: false, raison: 'pas-su' };
  if (enPause(lignes.find((l) => l && l.id === PAUSE_ID), maintenant)) return { fait: false, raison: 'attendre' };
  const etats = new Map(), lienDe = new Map();
  for (const l of lignes) if (l && UUID.test(String(l.owner || '')) && l.id === idEtatRole(l.owner)) etats.set(l.owner, { owner: l.owner, did: l.did, r: l.r, role: l.role, at: l.at });
  for (const l of liens) if (l && UUID.test(String(l.owner || ''))) lienDe.set(l.owner, l);
  const owners = [...new Set([...etats.keys(), ...lienDe.keys()])];
  const travail = [];
  for (let i = 0; i < owners.length; i += 100) {
    const lot = owners.slice(i, i + 100);
    const abos = await lireTout(`abonnements?owner=in.(${lot.join(',')})&select=owner,statut,fin_periode`);
    if (!Array.isArray(abos)) { bilan.echecs++; continue; }   // ce lot : pas su, personne n'y est touché
    const par = new Map(abos.map((a) => [a && a.owner, a]));
    for (const o of lot) {
      const x = { owner: o, droit: aDroitRole(par.get(o) || null, maintenant), did: didDuLien(o, lienDe.get(o) || null) };
      const d = decisionRole({ ...x, etat: etats.get(o) || null, role: ROLE(), maintenant });
      if (d.quoi !== 'rien') travail.push({ ...x, d });
    }
  }
  // D'abord les retraits, puis les nouveaux, puis ceux qu'on retente ou revérifie, le plus ancien d'abord.
  const rang = (x) => (x.d.quoi === 'retirer' ? 0 : etats.has(x.owner) ? 2 : 1);
  const age = (x) => Date.parse((etats.get(x.owner) || {}).at || '') || 0;
  travail.sort((a, b) => rang(a) - rang(b) || age(a) - age(b));
  const partageDe = (o) => async (did) => [...etats].some(([q, e]) => q !== o && e.did === did && (e.role === 'donne' || e.role === 'encours'));
  let n = 0;
  for (const x of travail) {
    if (n >= max || Date.now() >= fin) break;
    n++;
    const r = await appliquer(x.d, { owner: x.owner, etat: etats.get(x.owner) || null, partage: partageDe(x.owner), f });
    if (r.etat) etats.set(x.owner, r.etat); else etats.delete(x.owner);
    if (r.issue === 'donne') bilan.donnes++; else if (r.issue === 'retire') bilan.retires++; else if (r.issue === 'absent') bilan.absents++; else bilan.echecs++;
    if (r.arret) { bilan.arret = r.issue; break; }
  }
  bilan.restants = travail.length - n;
  return bilan;
}
