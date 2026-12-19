// ═══════════════════════════════════════════════════════════════════════════
// LES AVIS DE VRAIS CLIENTS (1er déc. 2026, lot avis-clients)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (validé le 1er déc.) : après 30 jours d'abonnement, UNE question dans l'app — « Tu recommanderais VRM ?
// 0–10 » — et un champ libre facultatif, une seule fois (et « plus tard » une fois) ; une case « J'accepte que mon avis
// soit affiché avec mon prénom » ; un écran du propriétaire qui liste les avis et lui fait CHOISIR ceux de la page
// d'accueil. Jamais publié sans l'accord du client ET le choix de Julien. Isolement strict.
//
// OÙ ÇA VIT
//   · l'avis d'un vendeur : SA ligne `app_data` `avis_client` (owner = lui), écrite par le SERVEUR (clé de service) au nom
//     de SA session — jamais un owner venu du corps. « Supprimer mon compte » l'efface, l'export RGPD la rend ;
//   · le choix de Julien : la ligne `avis_publies` du PROPRIÉTAIRE ({ liste: [owner…] }) — jamais dans la ligne du client ;
//   · la LISTE de tous les avis : au propriétaire seul (403 à tout autre compte) ;
//   · la page d'accueil : `?mode=avis&vue=publics` SANS session — seulement les avis CHOISIS par Julien ET dont le client
//     a coché l'accord, avec un prénom ; rien d'autre (ni identifiant, ni e-mail, ni date précise).
// ⚠️ LE SCEAU : un vendeur peut écrire ses propres lignes `app_data` (RLS). Pour qu'une ligne posée à la main ne passe pas
//    pour un avis (ni pour un accord), chaque avis porte un `sceau` (HMAC dérivé de la clé de service). Sans sceau valable,
//    il n'est ni listé ni publié.
// QUAND LA QUESTION EST POSÉE : abonnement vivant et payé (`active`, `past_due` : jamais pendant l'essai), commencé il y a
// 30 jours ou plus (fin de l'essai, sinon début, LU chez Stripe) ; jamais au propriétaire ; jamais deux fois. « Plus tard »
// une fois ⇒ redemandée 7 jours après, sans « plus tard » (« Non merci » la range pour toujours).
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_AVIS = 'avis_client';
export const ID_PUBLIES = 'avis_publies';
export const JOURS_AVANT_QUESTION = 30;
export const JOURS_PLUS_TARD = 7;
export const TEXTE_AVIS_MAX = 600;
export const PUBLICS_MAX = 12;
const JOUR = 86400000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

// ── RÈGLES PURES ────────────────────────────────────────────────────────────
const propre = (t, max) => String(t == null ? '' : t).normalize('NFC').replace(/[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
// Un prénom affichable : 2 à 24 lettres (espace, tiret, apostrophe), aucun chiffre, aucun lien.
export function prenomAffichable(brut) {
  const p = propre(brut, 40).replace(/\s+/g, ' ');
  if (p.length < 2 || p.length > 24) return null;
  if (!/^[\p{L}\p{M}][\p{L}\p{M} '’-]*$/u.test(p)) return null;
  return p;
}
// La réponse du client, propre — ou null (note hors 0–10). L'accord sans prénom valable ne vaut pas accord.
export function normaliserAvis(c) {
  if (!c || typeof c !== 'object') return null;
  const note = c.note;
  if (!Number.isInteger(note) || note < 0 || note > 10) return null;
  const texte = propre(c.texte, TEXTE_AVIS_MAX);
  const prenom = c.accordPrenom === true ? prenomAffichable(c.prenom) : null;
  return { note, texte, accordPrenom: c.accordPrenom === true && !!prenom, prenom };
}
// Le début qui compte : la fin de l'essai s'il y en a eu un, sinon le début de l'abonnement (secondes Stripe ⇒ ms).
export function debutPaye(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const t = Number(sub.trial_end) || Number(sub.start_date) || 0;
  return t > 0 ? t * 1000 : null;
}
// Faut-il poser la question ? { demander, plusTardPossible, raison }.
export function aDemander({ proprietaire, statut, debutMs, avis, maintenant = Date.now() }) {
  const non = (raison) => ({ demander: false, plusTardPossible: false, raison });
  if (proprietaire !== false) return non('proprietaire');
  if (avis && (Number.isInteger(avis.note) || avis.refus)) return non(avis.refus ? 'refus' : 'repondu');
  if (statut !== 'active' && statut !== 'past_due') return non('abonnement');
  if (!Number.isFinite(debutMs)) return non('pas-su');
  if (maintenant - debutMs < JOURS_AVANT_QUESTION * JOUR) return non('trop-tot');
  const pt = avis && Date.parse(String(avis.plusTard || ''));
  if (Number.isFinite(pt)) return maintenant - pt >= JOURS_PLUS_TARD * JOUR ? { demander: true, plusTardPossible: false, raison: null } : non('plus-tard');
  return { demander: true, plusTardPossible: true, raison: null };
}

// ── LE SCEAU ────────────────────────────────────────────────────────────────
const b64url = (x) => x.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function sceauAvis(owner, d, service) {
  if (!service || !d) return null;
  const cle = crypto.createHmac('sha256', String(service)).update('vrm-avis-client-v1').digest();
  const corps = [String(owner).toLowerCase(), d.at || '', d.note == null ? '' : String(d.note), d.texte || '', d.accordPrenom ? '1' : '0', d.prenom || '', d.plusTard || '', d.refus || ''].join('\u0001');
  return b64url(crypto.createHmac('sha256', cle).update(corps).digest()).slice(0, 32);
}
export function sceauValable(owner, d, service) {
  const attendu = sceauAvis(owner, d, service);
  const lu = String((d && d.sceau) || '');
  if (!attendu || lu.length !== attendu.length) return false;
  return crypto.timingSafeEqual(Buffer.from(attendu), Buffer.from(lu));
}

// ── LECTURES / ÉCRITURES (clé de service, au nom d'un owner DONNÉ PAR LA ROUTE) ──
async function lireJson(fetcher, adresse, entetes) {
  try { const r = await fetcher(adresse, { headers: entetes }); if (!r.ok) return null; const j = await r.json().catch(() => null); return Array.isArray(j) ? j : null; }
  catch (_) { return null; }
}
// L'avis d'un owner (scellé seulement) : objet · null (aucun) · undefined (pas su).
export async function lireAvis(owner, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service || !UUID.test(String(owner || ''))) return undefined;
  const j = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_AVIS}&select=data&limit=1`, sbCle(service));
  if (!j) return undefined;
  const d = j[0] && j[0].data;
  return d && sceauValable(owner, d, service) ? d : null;
}
async function ecrire(owner, id, data, { env, fetcher }) {
  const { url, service } = cfg(env);
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id, data, updated_at: new Date().toISOString() }]),
    });
    return r.ok;
  } catch (_) { return false; }
}
export async function ecrireAvis(owner, d, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { service } = cfg(env);
  if (!service) return false;
  const data = { ...d };
  delete data.sceau;
  data.sceau = sceauAvis(owner, data, service);
  return ecrire(owner, ID_AVIS, data, { env, fetcher });
}
// La liste des owners choisis par Julien (sa ligne) : tableau · undefined (pas su).
export async function lirePublies(proprio, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service || !UUID.test(String(proprio || ''))) return undefined;
  const j = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(proprio)}&id=eq.${ID_PUBLIES}&select=data&limit=1`, sbCle(service));
  if (!j) return undefined;
  const l = j[0] && j[0].data && Array.isArray(j[0].data.liste) ? j[0].data.liste : [];
  return l.filter((x) => UUID.test(String(x || ''))).map((x) => String(x).toLowerCase());
}
export async function ecrirePublies(proprio, liste, { env = process.env, fetcher = fetchAvecDelai } = {}) {
  return ecrire(proprio, ID_PUBLIES, { liste: [...new Set(liste)], at: new Date().toISOString() }, { env, fetcher });
}
// Tous les avis scellés (propriétaire) : [{ owner, d }] · undefined (pas su). Projection : la seule colonne `data` d'une
// ligne minuscule (note, texte ≤ 600, prénom).
const AVIS_PAGES_MAX = 60;
export async function tousLesAvis({ env = process.env, fetcher = fetchAvecDelai } = {}) {
  const { url, service } = cfg(env);
  if (!service) return undefined;
  // (17 déc., securite-serveur, S3-4) §4.5 : PAGINÉ par `Range` (avant : `limit=1000`, la suite tombait sans le dire).
  // On avance du nombre de lignes REÇUES et on ne s'arrête que sur une page vide ou un 416 (une page courte ne prouve pas
  // la fin si la base plafonne plus bas) ; ordre stable (owner en départage) ; au garde-fou ⇒ « pas su ».
  const j = [];
  let fin = false;
  for (let de = 0, n = 0; n < AVIS_PAGES_MAX; n++) {
    let r;
    try { r = await fetcher(`${url}/rest/v1/app_data?id=eq.${ID_AVIS}&select=owner,data&order=updated_at.desc,owner.asc`, { headers: { ...sbCle(service), Range: `${de}-${de + 999}`, 'Range-Unit': 'items' } }); } catch (_) { return undefined; }
    if (r && r.status === 416) { fin = true; break; }
    if (!r || !r.ok) return undefined;
    const page = await r.json().catch(() => null);
    if (!Array.isArray(page)) return undefined;
    if (!page.length) { fin = true; break; }
    j.push(...page); de += page.length;
  }
  if (!fin) return undefined;
  return j.filter((x) => x && UUID.test(String(x.owner || '')) && x.data && sceauValable(x.owner, x.data, service) && Number.isInteger(x.data.note)).map((x) => ({ owner: String(x.owner).toLowerCase(), d: x.data }));
}
// Ce que la page d'accueil peut montrer : CHOISI par Julien ET accord du client ET prénom ⇒ { prenom, note, texte, mois }.
export function avisPublics(avis, choisis) {
  const ch = new Set((choisis || []).map((x) => String(x).toLowerCase()));
  return (avis || []).filter((a) => ch.has(a.owner) && a.d.accordPrenom === true && prenomAffichable(a.d.prenom) && Number.isInteger(a.d.note))
    .slice(0, PUBLICS_MAX)
    .map((a) => ({ prenom: prenomAffichable(a.d.prenom), note: a.d.note, texte: String(a.d.texte || ''), mois: String(a.d.at || '').slice(0, 7) }));
}
