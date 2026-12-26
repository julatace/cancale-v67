// ═══════════════════════════════════════════════════════════════════════════
// LE CANAL TEST — CÔTÉ SERVEUR (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « il faudrait deux versions : une version test et une version pour tout le monde. » Mode d'emploi :
// docs/passation/2026-12-22-canal-test.md. Le registre et la porte : src/canal/enTest.js.
//
// ⚠️ OÙ : UNE ligne `app_data` du propriétaire NEUTRE (`vrm_canal_test`), lue et écrite avec la CLÉ DE SERVICE seule.
//    Aucun navigateur ne peut l'écrire : la base n'accepte une écriture que sur les lignes de SON compte (RLS), et le
//    propriétaire neutre n'est le compte de personne. Aucune migration.
//    { v: 1, rev, versionCanal, testeurs: [uid], nouveautes: { id: { etat: 'tous'|'retire', le } }, journal: [...] }
// ⚠️ QUI ÉCRIT : le PROPRIÉTAIRE de l'installation seul (`proprietaireInstallation`), sur SON toucher dans
//    Administration → « En test » ; toute autre session ⇒ 403, rien écrit.
// ⚠️ Lire-fusionner-réécrire (§5) : une lecture ratée n'écrit RIEN ; l'écriture compare `data.rev` (deux onglets ouverts
//    ne s'écrasent pas : le second reçoit 409 et relit).
// ⚠️ QUI LIT : chaque session (son propre statut de testeur et l'état des nouveautés — jamais la liste des autres) ;
//    la liste des testeurs avec leurs e-mails : le propriétaire seul.
// ⚠️ « Pas su » (base muette) ⇒ 503 : l'app garde le comportement PUBLIC (src/canal/enTest.js).
// L'extension : `etatsExtension` (les nouveautés marquées `extension`) voyage dans la configuration distante SIGNÉE
// (api/_lib/config-extension.js, `&canal=1`), avec une version qui monte à chaque « Valider » ou « Retirer ».
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { EN_TEST, etatNouveaute, RE_ID_CANAL } from '../../src/canal/enTest.js';

export const ID_CANAL = 'vrm_canal_test';
export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const TESTEURS_MAX = 50;
export const JOURNAL_MAX = 30;
export const MEMO_MS = 30 * 1000;
export const ACTIONS = Object.freeze(['valider', 'retirer', 'remettre', 'ajouter-testeur', 'retirer-testeur']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DELAI_MS = 4000;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

export const etatVide = () => ({ v: 1, rev: 0, versionCanal: 0, testeurs: [], nouveautes: {}, journal: [] });
// La ligne lue ⇒ une forme sûre (rien d'inattendu ne passe).
export function propreCanal(d) {
  const o = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const testeurs = Array.isArray(o.testeurs) ? [...new Set(o.testeurs.map((x) => String(x || '').toLowerCase()).filter((x) => UUID.test(x) && x !== NEUTRE))].slice(0, TESTEURS_MAX) : [];
  const nouveautes = {};
  if (o.nouveautes && typeof o.nouveautes === 'object') for (const [k, v] of Object.entries(o.nouveautes)) {
    if (RE_ID_CANAL.test(k) && v && (v.etat === 'tous' || v.etat === 'retire')) nouveautes[k] = { etat: v.etat, le: typeof v.le === 'string' ? v.le.slice(0, 40) : null };
  }
  const journal = Array.isArray(o.journal) ? o.journal.filter((x) => x && typeof x === 'object').slice(-JOURNAL_MAX) : [];
  return { v: 1, rev: Number.isSafeInteger(o.rev) ? o.rev : 0, versionCanal: Number.isSafeInteger(o.versionCanal) && o.versionCanal >= 0 ? o.versionCanal : 0, testeurs, nouveautes, journal };
}

export const estTesteur = (data, uid, proprio) => {
  const u = String(uid || '').toLowerCase();
  if (!UUID.test(u)) return false;
  if (proprio && u === String(proprio).toLowerCase()) return true;   // le propriétaire est toujours testeur
  return propreCanal(data).testeurs.includes(u);
};
// L'état de chaque nouveauté du registre (celles qui ne sont plus au registre ne sont pas dites).
export const etatsPublics = (data, registre = EN_TEST) => Object.fromEntries(registre.map((n) => [n.id, etatNouveaute(data, n.id)]));
export const etatsExtension = (data, registre = EN_TEST) => Object.fromEntries(registre.filter((n) => n.extension === true).map((n) => [n.id, etatNouveaute(data, n.id)]));

// L'action du propriétaire ⇒ la nouvelle ligne, ou la raison du refus. PURE.
//   valider { id } · retirer { id } · remettre { id } (de nouveau « en test ») · ajouter-testeur { uid } · retirer-testeur { uid }
export function appliquerAction(avant, corps, { proprio, registre = EN_TEST, maintenant = Date.now() } = {}) {
  const d = propreCanal(avant);
  if (!corps || typeof corps !== 'object' || !ACTIONS.includes(corps.action)) return { ok: false, raison: 'action' };
  const le = new Date(maintenant).toISOString();
  const a = corps.action;
  const n = { ...d, nouveautes: { ...d.nouveautes }, testeurs: d.testeurs.slice() };
  if (a === 'valider' || a === 'retirer' || a === 'remettre') {
    const id = String(corps.id || '');
    if (!registre.some((x) => x.id === id)) return { ok: false, raison: 'nouveaute-inconnue' };
    if (a === 'remettre') delete n.nouveautes[id];
    else n.nouveautes[id] = { etat: a === 'valider' ? 'tous' : 'retire', le };
    n.versionCanal = d.versionCanal + 1;   // l'extension relit une configuration plus récente
    n.journal = [...d.journal, { at: le, quoi: a, id }].slice(-JOURNAL_MAX);
  } else {
    const uid = String(corps.uid || '').toLowerCase();
    if (!UUID.test(uid) || uid === NEUTRE) return { ok: false, raison: 'compte' };
    if (proprio && uid === String(proprio).toLowerCase()) return { ok: false, raison: 'proprietaire-toujours' };
    if (a === 'ajouter-testeur') {
      if (!n.testeurs.includes(uid)) { if (n.testeurs.length >= TESTEURS_MAX) return { ok: false, raison: 'trop' }; n.testeurs.push(uid); }
    } else n.testeurs = n.testeurs.filter((x) => x !== uid);
    n.journal = [...d.journal, { at: le, quoi: a }].slice(-JOURNAL_MAX);   // jamais un identifiant de vendeur au journal
  }
  n.rev = d.rev + 1;
  return { ok: true, data: n };
}

// ── LECTURE (trois états) ET ÉCRITURE (comparer-et-échanger sur `rev`) ────────
// undefined = pas su · null = aucune ligne · objet = la ligne.
export async function lireCanalBase({ env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service) return undefined;
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_CANAL}&select=data&limit=1`, { headers: sbCle(service), signal: AbortSignal.timeout(DELAI_MS) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => undefined);
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
// true = écrit · 'conflit' = quelqu'un a écrit entre-temps · false = pas écrit.
export async function ecrireCanalBase({ env = process.env, fetcher = fetchAvecDelai, avant, data }) {
  const { url, service } = cfg(env);
  if (!service || !data) return false;
  const at = new Date().toISOString();
  try {
    const r = avant == null
      ? await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ owner: NEUTRE, id: ID_CANAL, data, updated_at: at }]), signal: AbortSignal.timeout(DELAI_MS) })
      : await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_CANAL}&data->>rev=${Number.isSafeInteger(avant.rev) ? 'eq.' + avant.rev : 'is.null'}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: at }), signal: AbortSignal.timeout(DELAI_MS) });
    if (!r || !r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1 ? true : 'conflit';
  } catch (_) { return false; }
}

// Lecture partagée par toutes les sessions, gardée 30 s par instance.
let memo = null;
export const oublierCanal = () => { memo = null; };
export async function canalMemo({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memo && maintenant - memo.t < MEMO_MS) return memo.v;
  const v = await lireCanalBase({ env, fetcher });
  if (v !== undefined) memo = { t: maintenant, v };
  return v;
}

// L'e-mail ⇒ l'identifiant du compte (clé de service, admin). undefined = pas su · null = aucun compte.
export async function compteParEmail(email, { env = process.env, fetcher = fetchAvecDelai, lireUtilisateurs } = {}) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 200) return null;
  const lus = await lireUtilisateurs(env, fetcher);
  if (!Array.isArray(lus)) return undefined;
  const u = lus.find((x) => String(x.email || '').toLowerCase() === e);
  return u ? String(u.id).toLowerCase() : null;
}

// ── LA ROUTE (api/compte.js `mode=canal`) ─────────────────────────────────────
// GET              : la session ⇒ { ok, testeur, etats } (jamais la liste des autres).
// GET &quoi=admin  : le propriétaire seul ⇒ { ok, nouveautes: [{ id, date, etat, extension, le }], testeurs: [{ id, email }], journal }.
// POST             : le propriétaire seul ⇒ une action (ACTIONS) ; ajouter-testeur prend { email }.
// `qui()` : identifiant de la session (undefined = pas su, null = pas de session) ; `proprio()` : celui du propriétaire.
export async function routeCanal({ methode, quoi, corps, qui, proprio, env = process.env, fetcher = fetchAvecDelai, lireUtilisateurs = null, registre = EN_TEST, maintenant = Date.now() }) {
  if (methode !== 'GET' && methode !== 'POST') return { code: 405, corps: { ok: false, raison: 'methode' } };
  const u = await qui();
  if (u === undefined) return { code: 503, corps: { ok: false, raison: 'session-pas-su' } };
  if (!u) return { code: 401, corps: { ok: false, raison: 'session' } };
  const p = await proprio();
  if (methode === 'GET' && quoi !== 'admin') {
    const d = await canalMemo({ env, fetcher, maintenant });
    if (d === undefined) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
    // Propriétaire pas su : on ne le compte pas testeur (prudent) ; les testeurs listés le restent.
    return { code: 200, corps: { ok: true, testeur: estTesteur(d, u, p), etats: etatsPublics(d, registre) } };
  }
  if (!p) return { code: 503, corps: { ok: false, raison: 'proprietaire-pas-su' } };
  if (String(u).toLowerCase() !== String(p).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const brut = await lireCanalBase({ env, fetcher });
  if (brut === undefined) return { code: 503, corps: { ok: false, raison: 'lecture' } };   // une lecture ratée n'écrit RIEN
  if (methode === 'GET') return { code: 200, corps: await vueAdmin(brut, { proprio: p, env, fetcher, lireUtilisateurs, registre }) };
  let c = corps;
  if (c && c.action === 'ajouter-testeur' && !c.uid) {
    if (typeof lireUtilisateurs !== 'function') return { code: 503, corps: { ok: false, raison: 'comptes-pas-lus' } };
    const uid = await compteParEmail(c.email, { env, fetcher, lireUtilisateurs });
    if (uid === undefined) return { code: 503, corps: { ok: false, raison: 'comptes-pas-lus' } };
    if (uid === null) return { code: 404, corps: { ok: false, raison: 'compte-inconnu' } };
    c = { action: c.action, uid };
  }
  const r = appliquerAction(brut, c, { proprio: p, registre, maintenant });
  if (!r.ok) return { code: 400, corps: { ok: false, raison: r.raison } };
  const ecrit = await ecrireCanalBase({ env, fetcher, avant: brut, data: r.data });
  if (ecrit === 'conflit') return { code: 409, corps: { ok: false, raison: 'conflit' } };
  if (ecrit !== true) return { code: 503, corps: { ok: false, raison: 'ecriture' } };
  oublierCanal();
  return { code: 200, corps: await vueAdmin(r.data, { proprio: p, env, fetcher, lireUtilisateurs, registre }) };
}

async function vueAdmin(brut, { proprio, env, fetcher, lireUtilisateurs, registre }) {
  const d = propreCanal(brut);
  let emails = null;
  if (typeof lireUtilisateurs === 'function') {
    const lus = await lireUtilisateurs(env, fetcher).catch(() => null);
    if (Array.isArray(lus)) emails = new Map(lus.map((x) => [String(x.id).toLowerCase(), String(x.email || '')]));
  }
  const ids = [String(proprio).toLowerCase(), ...d.testeurs.filter((x) => x !== String(proprio).toLowerCase())];
  return {
    ok: true,
    nouveautes: registre.map((n) => ({ id: n.id, date: n.date, extension: n.extension === true, etat: etatNouveaute(d, n.id), le: (d.nouveautes[n.id] && d.nouveautes[n.id].le) || null })),
    testeurs: ids.map((id, k) => ({ id, email: emails ? (emails.get(id) || null) : null, proprietaire: k === 0 })),
    emailsLus: !!emails,
    journal: d.journal.slice(-10).reverse(),
    versionCanal: d.versionCanal,
  };
}
