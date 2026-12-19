// ═══════════════════════════════════════════════════════════════════════════
// LE BANDEAU D'INCIDENT POSÉ PAR JULIEN (18 déc., « fais tout bien », idée 3)
// ═══════════════════════════════════════════════════════════════════════════
// Les sondes automatiques ont déjà leur bandeau (src/statutBandeau.js : base,
// e-mails, notifications…). Ce qui manquait : UNE phrase que Julien écrit LUI-MÊME
// (« Vinted a changé quelque chose, on corrige »), vue par tous les vendeurs dans
// l'app, fermable, et qui s'éteint seule.
//
// ⚠️ Qui écrit : le PROPRIÉTAIRE de l'installation seul (`proprietaireInstallation`,
//    la même règle que les signalements) — toute autre session ⇒ 403, rien écrit.
// ⚠️ Où : une ligne `app_data` du propriétaire NEUTRE (`vrm_annonce_incident`),
//    clé de service seule. Jamais une donnée d'un vendeur : une phrase, deux dates.
// ⚠️ Ce qui est lu publiquement (`annoncePublique`) : { id, texte, at, fin } ou null.
//    Une lecture ratée ⇒ `undefined` (« pas su ») : l'app ne dit rien (ni bandeau,
//    ni « tout va bien »).
// ⚠️ Toujours une fin : 2 h, 6 h, 24 h ou 3 jours (défaut 24 h). Un bandeau oublié
//    ne reste pas affiché des semaines.
// La règle est ici, pure (scripts/audit-annonce-incident.cjs l'exécute).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_ANNONCE = 'vrm_annonce_incident';
export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const TEXTE_MIN = 3;
export const TEXTE_MAX = 200;
export const DUREES_H = Object.freeze([2, 6, 24, 72]);
export const DUREE_DEFAUT_H = 24;
export const MEMO_MS = 30 * 1000;
const DELAI_MS = 4000;

const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

// Le texte, propre : sans balise, sans caractère de contrôle, espaces ramassés.
export function texteAnnonce(brut) {
  if (typeof brut !== 'string') return '';
  return brut.replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
}

// Ce que Julien envoie ⇒ la ligne à écrire, ou la raison du refus.
//   { texte, heures } ⇒ { ok:true, data:{ id, texte, at, fin, retiree:false } }
//   { retirer:true }  ⇒ { ok:true, data:{ …la précédente, retiree:true } } (rien à retirer ⇒ data:null)
export function normaliserAnnonce(corps, { maintenant = Date.now(), precedente = null } = {}) {
  if (!corps || typeof corps !== 'object') return { ok: false, raison: 'corps' };
  if (corps.retirer === true) {
    if (!precedente || typeof precedente !== 'object' || !precedente.id) return { ok: true, data: null };
    return { ok: true, data: { ...precedente, retiree: true, retireeLe: new Date(maintenant).toISOString() } };
  }
  const texte = texteAnnonce(corps.texte);
  if (texte.length < TEXTE_MIN) return { ok: false, raison: 'texte-court' };
  if (texte.length > TEXTE_MAX) return { ok: false, raison: 'texte-long' };
  const h = corps.heures == null ? DUREE_DEFAUT_H : Number(corps.heures);
  if (!DUREES_H.includes(h)) return { ok: false, raison: 'duree' };
  return { ok: true, data: { id: 'a' + Math.floor(maintenant).toString(36), texte, at: new Date(maintenant).toISOString(), fin: new Date(maintenant + h * 3600e3).toISOString(), retiree: false } };
}

// La ligne rangée ⇒ ce que tout le monde voit. Retirée, finie, illisible ⇒ null.
export function annoncePublique(data, maintenant = Date.now()) {
  if (!data || typeof data !== 'object' || data.retiree === true) return null;
  const texte = texteAnnonce(data.texte);
  const at = Date.parse(data.at), fin = Date.parse(data.fin);
  if (!data.id || typeof data.id !== 'string' || texte.length < TEXTE_MIN || texte.length > TEXTE_MAX) return null;
  if (!Number.isFinite(at) || !Number.isFinite(fin) || fin <= maintenant || at > maintenant + 60e3) return null;
  return { id: String(data.id).slice(0, 40), texte, at: new Date(at).toISOString(), fin: new Date(fin).toISOString() };
}

// ── LECTURE (trois états) ET ÉCRITURE ─────────────────────────────────────────
// undefined = pas su · null = aucune ligne · objet = la ligne.
export async function lireAnnonce({ env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service) return undefined;
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_ANNONCE}&select=data&limit=1`, { headers: sbCle(service), signal: AbortSignal.timeout(DELAI_MS) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => undefined);
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
export async function ecrireAnnonce({ env = process.env, fetcher = fetchAvecDelai, data } = {}) {
  const { url, service } = cfg(env);
  if (!service || !data) return false;
  try {
    const at = new Date().toISOString();
    const r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: NEUTRE, id: ID_ANNONCE, data, updated_at: at }]),
      signal: AbortSignal.timeout(DELAI_MS),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}

// Ce que rend la lecture publique, gardée 30 s par instance (la base n'en voit qu'une par 30 s).
let memo = null;
export const oublierAnnonce = () => { memo = null; };
export async function annoncePourTous({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memo && maintenant - memo.t < MEMO_MS) return memo.v === undefined ? undefined : annoncePublique(memo.v, maintenant);
  const v = await lireAnnonce({ env, fetcher });
  memo = { t: maintenant, v };
  return v === undefined ? undefined : annoncePublique(v, maintenant);
}

// ── LA ROUTE (api/compte.js `mode=annonce`) ───────────────────────────────────
// GET  : public, { ok:true, annonce } (annonce = null s'il n'y en a pas) ; pas su ⇒ 503.
// POST : le propriétaire seul — { texte, heures } publie, { retirer:true } retire.
// `qui()` rend l'identifiant de la session (undefined = pas su, null = pas de session) ;
// `proprio()` celui du propriétaire (null = pas su).
export async function routeAnnonce({ methode, corps, qui, proprio, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  if (methode === 'GET') {
    const a = await annoncePourTous({ env, fetcher, maintenant });
    if (a === undefined) return { code: 503, corps: { ok: false, raison: 'pas-su' } };
    return { code: 200, corps: { ok: true, annonce: a } };
  }
  if (methode !== 'POST') return { code: 405, corps: { ok: false, raison: 'methode' } };
  const u = await qui();
  if (u === undefined) return { code: 503, corps: { ok: false, raison: 'session-pas-su' } };
  if (!u) return { code: 401, corps: { ok: false, raison: 'session' } };
  const p = await proprio();
  if (!p) return { code: 503, corps: { ok: false, raison: 'proprietaire-pas-su' } };
  if (String(u).toLowerCase() !== String(p).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const precedente = await lireAnnonce({ env, fetcher });
  if (precedente === undefined) return { code: 503, corps: { ok: false, raison: 'lecture' } };   // une lecture ratée n'écrit RIEN
  const n = normaliserAnnonce(corps, { maintenant, precedente });
  if (!n.ok) return { code: 400, corps: { ok: false, raison: n.raison } };
  if (n.data === null) return { code: 200, corps: { ok: true, annonce: null } };
  const ecrit = await ecrireAnnonce({ env, fetcher, data: n.data });
  if (!ecrit) return { code: 503, corps: { ok: false, raison: 'ecriture' } };
  oublierAnnonce();
  return { code: 200, corps: { ok: true, annonce: annoncePublique(n.data, maintenant) } };
}
