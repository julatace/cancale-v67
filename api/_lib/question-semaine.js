// ═══════════════════════════════════════════════════════════════════════════
// LA QUESTION À UNE SEMAINE (22 déc. 2026, lot finitions-22dec — idée lancée par Julien : « lance tout »)
// ═══════════════════════════════════════════════════════════════════════════
// Sept jours après l'inscription, UNE fois : « Qu'est-ce qui t'aide ? Qu'est-ce qui te gêne ? » — deux champs courts,
// facultatifs. « Plus tard » = une seule relance (7 jours après) ; « Non merci » = jamais. Les réponses sont lues dans
// l'Administration SEULEMENT (une liste et un compteur).
//
// OÙ ÇA VIT (même modèle que les avis clients, api/_lib/avis-clients.js)
//   · la réponse d'un vendeur : SA ligne `app_data` `question_semaine` (owner = lui), écrite par le SERVEUR (clé de
//     service) au nom de SA session — jamais un owner venu du corps (la route le prend de la session : l'équivalent
//     serveur de `withOwner`). « Supprimer mon compte » l'efface, l'export RGPD la rend (toutes ses lignes) ;
//   · la LISTE de toutes les réponses : au propriétaire seul (403 à tout autre compte) ;
//   · aucune donnée personnelle dans la liste : ni e-mail, ni identifiant — un rang, la date, les deux textes.
// ⚠️ LE SCEAU : un vendeur peut écrire ses propres lignes `app_data` (RLS). Une ligne posée à la main ne passe pas pour
//    une réponse : chaque réponse porte un `sceau` (HMAC dérivé de la clé de service). Sans sceau valable, elle n'est ni
//    listée, ni comptée — et elle ne bloque pas la question (« pas répondu »).
// QUAND : compte créé il y a 7 jours ou plus (date LUE chez le service de connexion, `created_at`) ; jamais au
// propriétaire ; jamais deux fois. Date illisible ⇒ « pas su » ⇒ rien n'est demandé.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_QUESTION = 'question_semaine';
export const JOURS_AVANT_QUESTION = 7;
export const JOURS_PLUS_TARD = 7;
export const TEXTE_MAX = 280;
const JOUR = 86400000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

// ── RÈGLES PURES ────────────────────────────────────────────────────────────
const propre = (t, max) => String(t == null ? '' : t).normalize('NFC').replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

// La réponse, propre. Les deux champs sont facultatifs, mais une réponse VIDE n'en est pas une (null).
export function normaliserReponse(c) {
  if (!c || typeof c !== 'object') return null;
  const aide = propre(c.aide, TEXTE_MAX), gene = propre(c.gene, TEXTE_MAX);
  if (!aide && !gene) return null;
  return { aide, gene };
}

// Une réponse est-elle DÉFINITIVE (répondu ou « non merci ») ?
export const estClose = (d) => !!(d && (d.repondu || d.refus));

// Faut-il poser la question ? { demander, plusTardPossible, raison }.
//   inscritMs : la date de création du compte (ms) · d : SA ligne scellée (null = aucune) · proprietaire : false seulement si SU.
export function aDemander({ proprietaire, inscritMs, d, maintenant = Date.now() }) {
  const non = (raison) => ({ demander: false, plusTardPossible: false, raison });
  if (proprietaire !== false) return non('proprietaire');
  if (estClose(d)) return non(d.refus ? 'refus' : 'repondu');
  if (!Number.isFinite(inscritMs) || inscritMs <= 0 || inscritMs > maintenant + JOUR) return non('pas-su');
  if (maintenant - inscritMs < JOURS_AVANT_QUESTION * JOUR) return non('trop-tot');
  const pt = d && Date.parse(String(d.plusTard || ''));
  if (Number.isFinite(pt)) return maintenant - pt >= JOURS_PLUS_TARD * JOUR ? { demander: true, plusTardPossible: false, raison: null } : non('plus-tard');
  return { demander: true, plusTardPossible: true, raison: null };
}

// Ce qu'un geste écrit, à partir de la ligne lue et de la décision. Rend { d } ou { erreur: code HTTP, raison }.
// Le serveur n'écrit JAMAIS par-dessus une réponse close (une seule fois) ni un « plus tard » déjà utilisé.
export function apresGeste(action, corps, d, etat, at) {
  if (!etat || !etat.demander) return { erreur: 409, raison: (etat && etat.raison) || 'pas-maintenant' };
  if (action === 'repondre') {
    const r = normaliserReponse(corps);
    if (!r) return { erreur: 400, raison: 'vide' };
    return { d: { ...r, repondu: at, at, ...(d && d.plusTard ? { plusTard: d.plusTard } : {}) } };
  }
  if (action === 'plus-tard') {
    if (!etat.plusTardPossible) return { erreur: 409, raison: 'plus-tard-deja' };
    return { d: { plusTard: at, at } };
  }
  if (action === 'non-merci') return { d: { ...(d && d.plusTard ? { plusTard: d.plusTard } : {}), refus: at, at } };
  return { erreur: 400, raison: 'action' };
}

// Le compteur de l'Administration : réponses, refus, « plus tard » en attente, et combien ont rempli chaque champ.
export function compteur(lignes) {
  const l = Array.isArray(lignes) ? lignes : [];
  const rep = l.filter((x) => x && x.d && x.d.repondu);
  return {
    reponses: rep.length,
    aide: rep.filter((x) => x.d.aide).length,
    gene: rep.filter((x) => x.d.gene).length,
    refus: l.filter((x) => x && x.d && x.d.refus).length,
    plusTard: l.filter((x) => x && x.d && x.d.plusTard && !estClose(x.d)).length,
  };
}

// ── LE SCEAU ────────────────────────────────────────────────────────────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function sceauQuestion(owner, d, service) {
  if (!service || !d) return null;
  const cle = crypto.createHmac('sha256', String(service)).update('vrm-question-semaine-v1').digest();
  const corps = [String(owner).toLowerCase(), d.at || '', d.aide || '', d.gene || '', d.repondu || '', d.plusTard || '', d.refus || ''].join('\u0001');
  return b64url(crypto.createHmac('sha256', cle).update(corps).digest()).slice(0, 32);
}
export function sceauValable(owner, d, service) {
  const attendu = sceauQuestion(owner, d, service);
  const lu = String((d && d.sceau) || '');
  if (!attendu || lu.length !== attendu.length) return false;
  return crypto.timingSafeEqual(Buffer.from(attendu), Buffer.from(lu));
}

// ── LECTURES / ÉCRITURES (clé de service, au nom d'un owner DONNÉ PAR LA ROUTE) ──
// SA ligne (scellée seulement) : objet · null (aucune ou non scellée) · undefined (pas su).
export async function lireQuestion(owner, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_QUESTION}&select=data&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return undefined;
    const d = j[0] && j[0].data;
    return d && sceauValable(owner, d, service) ? d : null;
  } catch (_) { return undefined; }
}
export async function ecrireQuestion(owner, d, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service || !UUID.test(String(owner || ''))) return false;
  const data = { ...d };
  delete data.sceau;
  data.sceau = sceauQuestion(owner, data, service);
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: String(owner).toLowerCase(), id: ID_QUESTION, data, updated_at: new Date().toISOString() }]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
// Toutes les lignes scellées (propriétaire) : [{ owner, d }] · undefined (pas su). Paginé par `Range` (CLAUDE.md §4.5) :
// on avance du nombre REÇU, on ne s'arrête que sur une page vide ou un 416 ; au garde-fou ⇒ « pas su ».
const PAGES_MAX = 60;
export async function toutesLesReponses({ env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service) return undefined;
  const j = [];
  let fin = false;
  for (let de = 0, n = 0; n < PAGES_MAX; n++) {
    let r;
    try { r = await fetcher(`${url}/rest/v1/app_data?id=eq.${ID_QUESTION}&select=owner,data&order=updated_at.desc,owner.asc`, { headers: { ...sbCle(service), Range: `${de}-${de + 999}`, 'Range-Unit': 'items' } }); } catch (_) { return undefined; }
    if (r && r.status === 416) { fin = true; break; }
    if (!r || !r.ok) return undefined;
    const page = await r.json().catch(() => null);
    if (!Array.isArray(page)) return undefined;
    if (!page.length) { fin = true; break; }
    j.push(...page); de += page.length;
  }
  if (!fin) return undefined;
  return j.filter((x) => x && UUID.test(String(x.owner || '')) && x.data && sceauValable(x.owner, x.data, service)).map((x) => ({ owner: String(x.owner).toLowerCase(), d: x.data }));
}
// La liste montrée au propriétaire : jamais l'identifiant ni l'e-mail — la date et les deux textes, la plus récente d'abord.
export function listeProprio(lignes) {
  return (Array.isArray(lignes) ? lignes : []).filter((x) => x && x.d && x.d.repondu)
    .sort((a, b) => String(b.d.repondu).localeCompare(String(a.d.repondu)))
    .map((x) => ({ aide: String(x.d.aide || ''), gene: String(x.d.gene || ''), at: String(x.d.repondu || '') }));
}
