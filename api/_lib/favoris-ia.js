// ════════════════════════════════════════════════════════════════════════════
//  LES MESSAGES AUX FAVORIS ÉCRITS PAR L'IA, AVEC LA CLÉ DU VENDEUR (1er déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « un endroit où on peut connecter une clé API (Gemini,
// Claude, ChatGPT), comme ça les messages aux favoris se créent automatiquement ».
// Cette demande REMPLACE, pour ce seul usage, le « aucune IA serveur » du 28 nov.
// (api/ai.js, audit-ia-sans-cle) — et reste dans §2.9 : c'est la clé DU VENDEUR,
// collée par lui, qui paie ; jamais celle de Julien pour un autre.
//
// Les règles, toutes tenues par scripts/audit-favoris-ia.cjs (exécuté) :
// · la clé passe UNE fois (`poser`), est essayée chez le fournisseur, CHIFFRÉE
//   (api/_lib/coffre.js, usage « favoris-ia-v1 ») dans `app_data.favoris_ia_cle` ;
//   le navigateur n'en apprend que : posée, le fournisseur, ses 4 derniers
//   caractères, la date, la réponse du dernier essai — jamais la clé ;
// · AUCUNE variable d'environnement n'est lue comme clé d'IA (ni AI_API_KEY, ni
//   ANTHROPIC_API_KEY, ni OPENAI_API_KEY, ni GEMINI_API_KEY) : sans clé du
//   vendeur ⇒ `pas-de-cle`, AUCUN appel sortant, l'extension prend ses modèles ;
// · plafond PAR VENDEUR ET PAR JOUR (le sien, borné par FAVORIS_IA_PLAFOND_JOUR),
//   compté AVANT l'appel ; le compteur ne garde que des NOMBRES ;
// · le fournisseur ne reçoit que l'article (titre, taille, prix, % d'offre, prix
//   de l'offre s'il est donné), le ton et la langue — jamais un pseudo, jamais
//   la conversation ;
// · la sortie est relue : ≤ 220 caractères, aucun lien, e-mail, téléphone, trou
//   {…}, aucun NOMBRE qui ne soit pas dans l'article (pas de prix ni de taille
//   inventés). Le message principal refusé ⇒ `sortie-refusee` ⇒ les modèles ;
// · une erreur du fournisseur est DITE (clé refusée, plus de crédit, limite,
//   modèle indisponible, injoignable) ; jamais un repli sur une autre clé.
import crypto from 'crypto';
import { sbCle } from './cle.js';
import { coffrePret, chiffrerCoffre, dechiffrerCoffre } from './coffre.js';
import { fetchAvecDelai } from './fetch-delai.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const sbKey = () => process.env.SUPABASE_SERVICE_KEY || '';
const enTetes = () => ({ ...sbCle(sbKey()) });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ID_CLE = 'favoris_ia_cle';
export const ID_REGLAGES = 'favoris_ia_reglages';
export const ID_USAGE = 'favoris_ia_usage';
export const USAGE = 'favoris-ia-v1';
export const LONGUEUR_MAX = 220;
export const TONS = Object.freeze(['poli', 'court', 'decontracte']);
const DELAI_MS = Number(process.env.FAVORIS_IA_DELAI_MS) || 20000;

// Le plafond du jour : celui du vendeur, jamais au-dessus de celui de l'installation.
export const plafondMax = () => { const n = Math.floor(Number(process.env.FAVORIS_IA_PLAFOND_JOUR)); return n >= 1 && n <= 5000 ? n : 200; };
export const PLAFOND_DEFAUT = 50;
const bornerPlafond = (v) => { const n = Math.floor(Number(v)); const max = plafondMax(); if (!(n >= 1)) return Math.min(PLAFOND_DEFAUT, max); return Math.min(n, max); };

// ── LES FOURNISSEURS ────────────────────────────────────────────────────────
// Le modèle par défaut : le milieu de gamme de chacun (réglable par variable, pas
// par le navigateur). Rien d'autre que leur API REST publique.
export const FOURNISSEURS = Object.freeze({
  claude: { nom: 'Claude', modele: () => process.env.FAVORIS_IA_MODELE_CLAUDE || 'claude-sonnet-5-5', forme: /^sk-ant-/ },
  chatgpt: { nom: 'ChatGPT', modele: () => process.env.FAVORIS_IA_MODELE_CHATGPT || 'gpt-5-mini', forme: /^sk-(?!ant-)/ },
  gemini: { nom: 'Gemini', modele: () => process.env.FAVORIS_IA_MODELE_GEMINI || 'gemini-2.5-flash', forme: /^AIza/ },
});
export const URLS = Object.freeze({
  claude: 'https://api.anthropic.com/v1/messages',
  chatgpt: 'https://api.openai.com/v1/chat/completions',
  gemini: (modele) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`,
});
export const CLE_RE = /^[\x21-\x7e]{20,300}$/;
const finDe = (cle) => String(cle || '').slice(-4);
// La clé collée ressemble-t-elle à celle d'un AUTRE fournisseur ? (Un « sk-ant- » choisi en ChatGPT.)
export function fournisseurDeLaForme(cle) {
  for (const [id, f] of Object.entries(FOURNISSEURS)) if (f.forme.test(cle)) return id;
  return null;
}

// ── LA BASE ─────────────────────────────────────────────────────────────────
const ligne = (id, owner) => `${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&owner=eq.${encodeURIComponent(owner)}`;
const nouveauRev = () => crypto.randomBytes(9).toString('base64url');
// Trois états : `undefined` pas su · `null` aucune ligne · l'objet `data`.
async function lire(id, owner) {
  if (!sbKey() || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${ligne(id, owner)}&select=data`, { headers: enTetes() });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    return rows[0] && rows[0].data && typeof rows[0].data === 'object' ? rows[0].data : null;
  } catch (_) { return undefined; }
}
async function ecrire(id, owner, data) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...enTetes(), 'content-type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id, data }]),
    });
    return r.ok;
  } catch (_) { return false; }
}
// Comparer-et-échanger : n'écrit que si les champs `cond` sont ceux lus. 'ok' · 'conflit' · 'ko'.
async function modifierSi(id, owner, cond, data) {
  const filtres = Object.entries(cond).map(([k, v]) => (v == null || v === '' ? `data->>${k}=is.null` : `data->>${k}=eq.${encodeURIComponent(String(v))}`)).join('&');
  try {
    const r = await fetchAvecDelai(`${ligne(id, owner)}&${filtres}&select=id`, {
      method: 'PATCH', headers: { ...enTetes(), 'content-type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ data }),
    });
    if (!r.ok) return 'ko';
    const out = await r.json().catch(() => null);
    if (!Array.isArray(out)) return 'ko';
    return out.length ? 'ok' : 'conflit';
  } catch (_) { return 'ko'; }
}
async function creer(id, owner, data) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data`, {
      method: 'POST', headers: { ...enTetes(), 'content-type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([{ owner, id, data }]),
    });
    if (r.ok) return 'ok';
    return r.status === 409 ? 'conflit' : 'ko';
  } catch (_) { return 'ko'; }
}
async function effacer(id, owner) {
  try { const r = await fetchAvecDelai(ligne(id, owner), { method: 'DELETE', headers: { ...enTetes(), Prefer: 'return=minimal' } }); return r.ok; } catch (_) { return false; }
}

// La clé, pour le serveur seul. `undefined` pas su · `null` aucune · `{cle, fournisseur, ligne}`.
async function lireCle(owner) {
  const c = await lire(ID_CLE, owner);
  if (c === undefined) return undefined;
  if (!c || !c.chiffre) return null;
  const d = dechiffrerCoffre(USAGE, owner, c.chiffre);
  if (!d || typeof d.cle !== 'string' || !FOURNISSEURS[c.fournisseur]) return { illisible: true, ligne: c };
  return { cle: d.cle, fournisseur: c.fournisseur, ligne: c };
}
const REGLAGES_DEFAUT = Object.freeze({ actif: false, ton: 'poli', plafond: PLAFOND_DEFAUT });
function reglagesDe(r) {
  const o = r && typeof r === 'object' ? r : {};
  return { actif: o.actif === true, ton: TONS.includes(o.ton) ? o.ton : 'poli', plafond: bornerPlafond(o.plafond == null ? PLAFOND_DEFAUT : o.plafond), ...(o.eteintParLui === true ? { eteintParLui: true } : {}) };
}
// Le jour, à l'heure de Paris (le compteur repart à minuit chez lui).
export const jourParis = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

// Compter UN appel AVANT de le faire. 'ok' · 'plafond' · 'ko' (pas su : RIEN n'est appelé).
// Le compteur ne porte que des nombres : jour, n (appels comptés), et par issue.
async function compter(owner, plafond) {
  const jour = jourParis();
  for (let essai = 0; essai < 4; essai++) {
    const u = await lire(ID_USAGE, owner);
    if (u === undefined) return { etat: 'ko' };
    const n = u && u.jour === jour ? Math.max(0, Math.floor(Number(u.n) || 0)) : 0;
    if (n >= plafond) return { etat: 'plafond', n };
    const data = { v: 1, jour, n: n + 1 };
    if (u === null) {
      const w = await creer(ID_USAGE, owner, data);
      if (w === 'ok') return { etat: 'ok', n: n + 1 };
      if (w === 'ko') return { etat: 'ko' };
      continue;
    }
    const w = await modifierSi(ID_USAGE, owner, { jour: u.jour == null ? null : u.jour, n: u.n == null ? null : String(u.n) }, data);
    if (w === 'ok') return { etat: 'ok', n: n + 1 };
    if (w === 'ko') return { etat: 'ko' };
  }
  return { etat: 'ko' };
}
async function utilisesAujourdhui(owner) {
  const u = await lire(ID_USAGE, owner);
  if (u === undefined) return null;
  return u && u.jour === jourParis() ? Math.max(0, Math.floor(Number(u.n) || 0)) : 0;
}

// ── L'APPEL AU FOURNISSEUR ──────────────────────────────────────────────────
const SCHEMA = { type: 'object', properties: { principal: { type: 'string' }, variante1: { type: 'string' }, variante2: { type: 'string' } }, required: ['principal', 'variante1', 'variante2'], additionalProperties: false };
function requete(fournisseur, cle, { systeme, utilisateur, essai = false }) {
  const modele = FOURNISSEURS[fournisseur].modele();
  if (fournisseur === 'claude') {
    // Messages API (anthropic-version 2026-10-21) : pas de température ; effort bas, sortie JSON contrainte ;
    // repli serveur de l'éditeur sur un refus (bêta « server-side-fallback »), facturé à SA clé.
    const corps = { model: modele, max_tokens: essai ? 64 : 2048, system: systeme, messages: [{ role: 'user', content: utilisateur }], output_config: essai ? { effort: 'low' } : { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } }, fallbacks: 'default' };
    return { url: URLS.claude, init: { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cle, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01' }, body: JSON.stringify(corps) } };
  }
  if (fournisseur === 'chatgpt') {
    const corps = { model: modele, messages: [{ role: 'system', content: systeme }, { role: 'user', content: utilisateur }], max_completion_tokens: essai ? 64 : 1500, reasoning_effort: 'minimal', ...(essai ? {} : { response_format: { type: 'json_schema', json_schema: { name: 'messages_favori', strict: true, schema: SCHEMA } } }) };
    return { url: URLS.chatgpt, init: { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cle}` }, body: JSON.stringify(corps) } };
  }
  const corps = { systemInstruction: { parts: [{ text: systeme }] }, contents: [{ role: 'user', parts: [{ text: utilisateur }] }],
    generationConfig: { maxOutputTokens: essai ? 16 : 800, thinkingConfig: { thinkingBudget: 0 }, ...(essai ? {} : { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { principal: { type: 'STRING' }, variante1: { type: 'STRING' }, variante2: { type: 'STRING' } }, required: ['principal', 'variante1', 'variante2'] } }) } };
  return { url: URLS.gemini(modele), init: { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': cle }, body: JSON.stringify(corps) } };
}
// Le texte rendu, selon la forme de chacun. `null` si la forme n'est pas la bonne.
function texteDe(fournisseur, j) {
  try {
    if (fournisseur === 'claude') {
      if (j.stop_reason === 'refusal') return { refus: true };
      const b = (j.content || []).filter((x) => x && x.type === 'text').map((x) => x.text).join('');
      return b ? { texte: b } : null;
    }
    if (fournisseur === 'chatgpt') { const m = j.choices && j.choices[0] && j.choices[0].message; if (m && m.refusal) return { refus: true }; return m && typeof m.content === 'string' && m.content ? { texte: m.content } : null; }
    const c = j.candidates && j.candidates[0];
    if (c && c.finishReason === 'SAFETY') return { refus: true };
    const t = c && c.content && Array.isArray(c.content.parts) ? c.content.parts.map((p) => p.text || '').join('') : '';
    return t ? { texte: t } : null;
  } catch (_) { return null; }
}
// L'issue d'une réponse en erreur, lue sur le CODE et quelques mots documentés (jamais devinée).
export function raisonErreur(fournisseur, status, corps) {
  const t = String(corps || '').slice(0, 4000);
  if (status === 401 || status === 403) return 'refusee';
  if (fournisseur === 'gemini' && status === 400 && /API_KEY_INVALID|API key not valid/i.test(t)) return 'refusee';
  if (status === 402 || /insufficient_quota|credit balance is too low|billing/i.test(t)) return 'credit';
  if (status === 429) return 'limite';
  if (status === 404 || /model_not_found|not_found_error/i.test(t)) return 'modele';
  if (status >= 500) return 'indisponible';
  return 'requete';
}
const MSG_FOURNISSEUR = {
  refusee: (n) => `${n} refuse cette clé (fausse, supprimée ou désactivée).`,
  credit: (n) => `Ton compte ${n} n'a plus de crédit : recharge-le chez ${n}.`,
  limite: (n) => `${n} limite ta clé pour le moment : réessaie dans un moment.`,
  modele: (n) => `Le modèle choisi n'est pas ouvert à ta clé chez ${n}.`,
  indisponible: (n) => `${n} ne répond pas correctement en ce moment : réessaie plus tard.`,
  injoignable: (n) => `Le serveur de VRM n'a pas pu joindre ${n}.`,
  requete: (n) => `${n} a refusé la demande.`,
  illisible: (n) => `${n} a répondu sous une forme que VRM ne sait pas lire.`,
  refus: (n) => `${n} a refusé d'écrire ce message.`,
};
export const messageFournisseur = (raison, fournisseur) => (MSG_FOURNISSEUR[raison] || MSG_FOURNISSEUR.requete)((FOURNISSEURS[fournisseur] || { nom: 'Le fournisseur' }).nom);

// Rend `{ok:true, texte}` ou `{ok:false, raison}`.
export async function appeler(fournisseur, cle, prompt) {
  const { url, init } = requete(fournisseur, cle, prompt);
  let r;
  try { r = await fetchAvecDelai(url, init, DELAI_MS); } catch (_) { return { ok: false, raison: 'injoignable' }; }
  const corps = await r.text().catch(() => '');
  if (!r.ok) return { ok: false, raison: raisonErreur(fournisseur, r.status, corps) };
  if (prompt.essai) return { ok: true, texte: '' };
  let j = null; try { j = JSON.parse(corps); } catch (_) { j = null; }
  const t = j && typeof j === 'object' ? texteDe(fournisseur, j) : null;
  if (!t) return { ok: false, raison: 'illisible' };
  if (t.refus) return { ok: false, raison: 'refus' };
  return { ok: true, texte: t.texte };
}

// ── LE MESSAGE ──────────────────────────────────────────────────────────────
const LANGUES = { fr: 'French', en: 'English', es: 'Spanish', it: 'Italian', de: 'German', nl: 'Dutch', pt: 'Portuguese', pl: 'Polish', cs: 'Czech', sk: 'Slovak', lt: 'Lithuanian', hu: 'Hungarian', ro: 'Romanian', sv: 'Swedish', da: 'Danish', fi: 'Finnish', el: 'Greek', hr: 'Croatian' };
const TON_CONSIGNE = { poli: 'polite and warm, using the formal "you" where the language has one', court: 'very short and direct, one sentence', decontracte: 'relaxed and friendly, informal "you"' };
// L'article envoyé : CE QUI EST SU, nettoyé, borné. `null` si rien d'utilisable.
const nombre = (v) => { const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v); return Number.isFinite(n) ? n : null; };
export function articleDe(corps) {
  const a = corps && typeof corps.article === 'object' && corps.article ? corps.article : {};
  const titre = typeof a.titre === 'string' ? a.titre.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
  if (!titre) return null;
  const taille = typeof a.taille === 'string' || typeof a.taille === 'number' ? String(a.taille).replace(/\s+/g, ' ').trim().slice(0, 20) : '';
  const prix = nombre(a.prix); const prixOk = prix != null && prix > 0 && prix < 100000 ? Math.round(prix * 100) / 100 : null;
  const pct = nombre(corps.offrePct); const pctOk = pct != null && pct >= 1 && pct <= 90 ? Math.round(pct) : null;
  const po = nombre(corps.prixOffre); const poOk = po != null && po > 0 && (prixOk == null || po < prixOk) ? Math.round(po * 100) / 100 : null;
  const devise = typeof corps.devise === 'string' && /^[A-Z]{3}$/.test(corps.devise) ? corps.devise : 'EUR';
  const lg = typeof corps.langue === 'string' ? corps.langue.toLowerCase().slice(0, 2) : '';
  return { titre, taille: taille || null, prix: prixOk, offrePct: pctOk, prixOffre: poOk, devise, langue: LANGUES[lg] ? lg : 'fr' };
}
export function consigne(art, ton) {
  const systeme = [
    'You write the short private message a second-hand seller sends to someone who added their item to favourites, on a resale marketplace.',
    `Write in ${LANGUES[art.langue]}. Tone: ${TON_CONSIGNE[ton] || TON_CONSIGNE.poli}.`,
    `Each message is at most ${LONGUEUR_MAX - 40} characters.`,
    'Use ONLY the facts given in the JSON. Never invent a price, size, condition, brand detail, shipping promise, deadline or discount.',
    'Do not write any number that is not in the JSON. If an offer is given, mention it (as the percentage or the offer price given); otherwise make no offer.',
    'No links, e-mail addresses, phone numbers, payment outside the platform, placeholders, hashtags or quotation marks around the message. Do not use a name for the buyer.',
    'Return three different messages: "principal", "variante1", "variante2".',
  ].join('\n');
  const faits = { article: art.titre, ...(art.taille ? { taille: art.taille } : {}), ...(art.prix != null ? { prix: `${art.prix} ${art.devise}` } : {}), ...(art.offrePct != null ? { offre_pourcentage: `${art.offrePct} %` } : {}), ...(art.prixOffre != null ? { prix_offre: `${art.prixOffre} ${art.devise}` } : {}) };
  return { systeme, utilisateur: JSON.stringify(faits) };
}
// Les nombres que le message a le DROIT d'écrire : ceux de l'article (titre compris : « Air Max 90 »).
function nombresPermis(art) {
  const s = new Set();
  const ajoute = (v) => { if (v == null) return; const n = Number(String(v).replace(',', '.')); if (Number.isFinite(n)) { s.add(String(n)); s.add(String(Math.round(n))); } };
  for (const m of `${art.titre} ${art.taille || ''}`.match(/\d+(?:[.,]\d+)?/g) || []) ajoute(m);
  ajoute(art.prix); ajoute(art.offrePct); ajoute(art.prixOffre);
  return s;
}
// Un message est-il sûr à proposer ? Rend le texte nettoyé, ou `null`.
export function messageSur(brut, art) {
  if (typeof brut !== 'string') return null;
  const t = brut.replace(/\s+/g, ' ').trim().replace(/^["«“]\s*|\s*["»”]$/g, '');
  if (!t || t.length > LONGUEUR_MAX) return null;
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|fr|net|org|io|co|me|ly)\b/i.test(t)) return null;
  if (/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t)) return null;
  if (/(\+?\d[\d .-]{7,}\d)/.test(t)) return null;
  if (/[{}<>[\]]|#\w/.test(t)) return null;
  const permis = nombresPermis(art);
  for (const m of t.match(/\d+(?:[.,]\d+)?/g) || []) { const n = String(Number(m.replace(',', '.'))); if (!permis.has(n)) return null; }
  return t;
}
export function lireSortie(texte, art) {
  let o = null; try { o = JSON.parse(String(texte || '').replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch (_) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const principal = messageSur(o.principal, art);
  if (!principal) return null;
  const variantes = [o.variante1, o.variante2].map((v) => messageSur(v, art)).filter((v) => v && v !== principal);
  return { message: principal, variantes: [...new Set(variantes)] };
}

// ── CE QUE LE NAVIGATEUR APPREND ────────────────────────────────────────────
// Jamais la clé, jamais le chiffré, jamais le `rev`.
const VERIFS = new Set(['ok', 'refusee', 'credit', 'limite', 'modele', 'indisponible', 'injoignable', 'requete', 'pas-su']);
function publique(c, reglages, n, extra = {}) {
  const k = c && c.chiffre ? c : null;
  return {
    ok: true, coffre: coffrePret(),
    etat: k ? (k.illisible ? 'illisible' : 'posee') : 'aucune',
    fournisseur: k && FOURNISSEURS[k.fournisseur] ? k.fournisseur : null,
    fin: k ? (k.fin || null) : null, at: k ? (k.at || null) : null,
    verif: k ? (VERIFS.has(k.verif) ? k.verif : 'pas-su') : null, verifAt: k ? (k.verifAt || null) : null,
    ...reglagesDe(reglages), plafondMax: plafondMax(), utilises: Number.isFinite(n) ? n : null,
    fournisseurs: Object.keys(FOURNISSEURS),
    ...extra,
  };
}
const repondre = (res, code, corps) => res.status(code).json(corps);
const MSG_PAS_SU = "Je n'ai pas pu lire ton réglage d'IA (la base n'a pas répondu). Réessaie dans un moment.";

export async function statut(owner, res, extra = {}) {
  const [c, r, n] = await Promise.all([lire(ID_CLE, owner), lire(ID_REGLAGES, owner), utilisesAujourdhui(owner)]);
  if (c === undefined || r === undefined) return repondre(res, 503, { erreur: 'pas-su', message: MSG_PAS_SU });
  let k = c;
  if (c && c.chiffre) { const d = dechiffrerCoffre(USAGE, owner, c.chiffre); if (!d || typeof d.cle !== 'string') k = { ...c, illisible: true }; }
  return repondre(res, 200, publique(k, r, n, extra));
}

export async function poser(owner, corps, res) {
  const fournisseur = String((corps && corps.fournisseur) || '');
  if (!FOURNISSEURS[fournisseur]) return repondre(res, 400, { erreur: 'fournisseur', message: 'Choisis Claude, ChatGPT ou Gemini.' });
  const cle = typeof (corps && corps.cle) === 'string' ? corps.cle.trim() : '';
  const nom = FOURNISSEURS[fournisseur].nom;
  if (!CLE_RE.test(cle)) return repondre(res, 400, { erreur: 'cle', message: `Ce n'est pas une clé ${nom} (une suite de lettres et de chiffres, sans espace). Rien n'a été rangé.` });
  const autre = fournisseurDeLaForme(cle);
  if (autre && autre !== fournisseur) return repondre(res, 400, { erreur: 'autre-fournisseur', autre, message: `Cette clé ressemble à une clé ${FOURNISSEURS[autre].nom}, pas ${nom}. Rien n'a été rangé.` });
  if (!coffrePret()) return repondre(res, 503, { erreur: 'coffre', message: "Le coffre du serveur n'est pas configuré : rien n'a été rangé." });
  const essai = await appeler(fournisseur, cle, { systeme: 'Reply with OK.', utilisateur: 'OK?', essai: true });
  if (!essai.ok && essai.raison === 'refusee') return repondre(res, 400, { erreur: 'refusee', message: messageFournisseur('refusee', fournisseur) + " Rien n'a été rangé." });
  const maintenant = new Date().toISOString();
  const chiffre = chiffrerCoffre(USAGE, owner, { cle });
  const verif = essai.ok ? 'ok' : (VERIFS.has(essai.raison) ? essai.raison : 'pas-su');
  const data = { v: 1, chiffre, fournisseur, fin: finDe(cle), at: maintenant, verif, verifAt: maintenant, rev: nouveauRev() };
  if (!chiffre || !(await ecrire(ID_CLE, owner, data))) return repondre(res, 503, { erreur: 'base', message: "La base n'a pas pu ranger ta clé : rien n'a changé. Réessaie." });
  // Une clé qui marche allume l'écriture (il vient de la coller pour ça) ; il l'éteint d'un toucher.
  const r0 = await lire(ID_REGLAGES, owner);
  let r = r0;
  if (essai.ok && r0 !== undefined && !(r0 && r0.actif === false && r0.eteintParLui === true)) { r = { ...reglagesDe(r0), actif: true }; await ecrire(ID_REGLAGES, owner, r); }
  return repondre(res, 200, publique(data, r, await utilisesAujourdhui(owner), essai.ok ? {} : { avertissement: messageFournisseur(essai.raison, fournisseur) }));
}

// « Tester » : un tout petit appel avec la clé RANGÉE ; la réponse est notée (si la clé n'a pas changé entre-temps).
export async function tester(owner, res) {
  const k = await lireCle(owner);
  if (k === undefined) return repondre(res, 503, { erreur: 'pas-su', message: MSG_PAS_SU });
  if (k === null) return repondre(res, 409, { erreur: 'pas-de-cle', message: "Aucune clé n'est rangée." });
  if (k.illisible) return repondre(res, 409, { erreur: 'illisible', message: 'Ta clé ne se lit plus côté serveur : colle-la de nouveau.' });
  const reglages = reglagesDe(await lire(ID_REGLAGES, owner));
  const c = await compter(owner, reglages.plafond);
  if (c.etat === 'plafond') return repondre(res, 429, { erreur: 'plafond', message: `Ton plafond du jour (${reglages.plafond}) est atteint : rien n'a été envoyé.` });
  if (c.etat !== 'ok') return repondre(res, 503, { erreur: 'pas-su', message: MSG_PAS_SU });
  const essai = await appeler(k.fournisseur, k.cle, { systeme: 'Reply with OK.', utilisateur: 'OK?', essai: true });
  const maintenant = new Date().toISOString();
  const verif = essai.ok ? 'ok' : (VERIFS.has(essai.raison) ? essai.raison : 'pas-su');
  const w = await modifierSi(ID_CLE, owner, { rev: k.ligne.rev }, { ...k.ligne, verif, verifAt: maintenant, rev: nouveauRev() });
  if (w === 'conflit') return repondre(res, 409, { erreur: 'changee', message: "Ta clé a été retirée ou remplacée pendant l'essai : rien n'a été noté." });
  console.log(`[favoris-ia] essai ${k.fournisseur} ${verif}`);
  return repondre(res, 200, { ...publique({ ...k.ligne, verif, verifAt: maintenant }, reglages, c.n), essai: essai.ok ? 'ok' : verif, ...(essai.ok ? {} : { message: messageFournisseur(essai.raison, k.fournisseur) }) });
}

export async function retirer(owner, corps, res) {
  if (!corps || corps.confirme !== true) return repondre(res, 400, { erreur: 'confirmation', message: 'Confirme le retrait de ta clé.' });
  if (!(await effacer(ID_CLE, owner))) return repondre(res, 503, { erreur: 'base', message: "La base n'a pas répondu : ta clé est peut-être toujours rangée. Réessaie." });
  return statut(owner, res, { retiree: true });
}

export async function regler(owner, corps, res) {
  const r0 = await lire(ID_REGLAGES, owner);
  if (r0 === undefined) return repondre(res, 503, { erreur: 'pas-su', message: MSG_PAS_SU });
  const r = reglagesDe(r0);
  if (typeof corps.actif === 'boolean') { r.actif = corps.actif; if (corps.actif === false) r.eteintParLui = true; else delete r.eteintParLui; }
  if (corps.ton != null) { if (!TONS.includes(corps.ton)) return repondre(res, 400, { erreur: 'ton', message: 'Ton inconnu.' }); r.ton = corps.ton; }
  if (corps.plafond != null) r.plafond = bornerPlafond(corps.plafond);
  if (!(await ecrire(ID_REGLAGES, owner, r))) return repondre(res, 503, { erreur: 'base', message: "La base n'a pas pu enregistrer : rien n'a changé." });
  return statut(owner, res);
}

// ── « ÉCRIS LE MESSAGE DE CE FAVORI » (l'extension, et « Essayer » de l'écran) ──
// 200 `{ok:true, source:'ia', fournisseur, message, variantes, utilises, plafond}`
// 200 `{ok:false, raison, repli:'modeles', message}` — raison : pas-de-cle · eteint · plafond · fournisseur
//      (avec `detail` : refusee · credit · limite · modele · indisponible · injoignable · requete · illisible · refus)
//      · sortie-refusee · illisible.
export async function generer(owner, corps, res) {
  const art = articleDe(corps);
  if (!art) return repondre(res, 400, { erreur: 'article', message: "Il manque le titre de l'article." });
  const k = await lireCle(owner);
  if (k === undefined) return repondre(res, 503, { erreur: 'pas-su', repli: 'modeles', message: MSG_PAS_SU });
  const repli = (code, raison, message, extra = {}) => { console.log(`[favoris-ia] ${raison}${extra.detail ? ' ' + extra.detail : ''}`); return repondre(res, code, { ok: false, raison, repli: 'modeles', message, ...extra }); };
  if (k === null) return repli(200, 'pas-de-cle', "Pas de clé d'IA rangée : tes messages habituels sont utilisés.");
  if (k.illisible) return repli(200, 'illisible', 'Ta clé ne se lit plus côté serveur : colle-la de nouveau. Tes messages habituels sont utilisés.');
  const r0 = await lire(ID_REGLAGES, owner);
  if (r0 === undefined) return repondre(res, 503, { erreur: 'pas-su', repli: 'modeles', message: MSG_PAS_SU });
  const reglages = reglagesDe(r0);
  if (!reglages.actif) return repli(200, 'eteint', "L'écriture par l'IA est éteinte : tes messages habituels sont utilisés.");
  const ton = TONS.includes(corps.ton) ? corps.ton : reglages.ton;
  const c = await compter(owner, reglages.plafond);
  if (c.etat === 'plafond') return repli(200, 'plafond', `Ton plafond du jour (${reglages.plafond} messages) est atteint : tes messages habituels sont utilisés.`, { utilises: c.n, plafond: reglages.plafond });
  if (c.etat !== 'ok') return repondre(res, 503, { erreur: 'pas-su', repli: 'modeles', message: MSG_PAS_SU });
  const a = await appeler(k.fournisseur, k.cle, consigne(art, ton));
  if (!a.ok) return repli(200, 'fournisseur', messageFournisseur(a.raison, k.fournisseur) + ' Tes messages habituels sont utilisés.', { detail: a.raison, fournisseur: k.fournisseur });
  const s = lireSortie(a.texte, art);
  if (!s) return repli(200, 'sortie-refusee', "Le message écrit n'a pas passé la relecture de VRM : tes messages habituels sont utilisés.", { fournisseur: k.fournisseur });
  console.log(`[favoris-ia] ok ${k.fournisseur} n=${c.n} variantes=${s.variantes.length}`);
  return repondre(res, 200, { ok: true, source: 'ia', fournisseur: k.fournisseur, langue: art.langue, ton, message: s.message, variantes: s.variantes, utilises: c.n, plafond: reglages.plafond });
}

// Le point d'entrée du mode `favoris-ia` de /api/compte. La session est déjà vérifiée par l'appelant (vendeurExige).
export async function routeFavorisIa(req, res, { vendeur, corps, acces, cloisonnee }) {
  if (cloisonnee === null || cloisonnee === undefined) return repondre(res, 503, { erreur: 'pas-su', message: MSG_PAS_SU });
  if (cloisonnee !== true) return repondre(res, 503, { erreur: 'base', message: "La base ne sépare pas encore les vendeurs : aucune clé n'est rangée tant que ce n'est pas le cas." });
  const owner = vendeur.id;
  if (req.method === 'GET') return statut(owner, res);
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'GET ou POST' });
  if (!corps || typeof corps !== 'object') return repondre(res, 400, { erreur: 'corps' });
  const action = String(corps.action || '');
  if (action === 'retirer') return retirer(owner, corps, res);   // retirer son secret : TOUJOURS possible
  if (action === 'reglages') return regler(owner, corps, res);
  if (acces === false) return repondre(res, 402, { erreur: 'abonnement', repli: 'modeles', message: "Ton abonnement VRM est coupé : la clé n'est pas utilisée." });
  if (action === 'poser') return poser(owner, corps, res);
  if (action === 'tester') return tester(owner, res);
  if (action === 'generer') return generer(owner, corps, res);
  return repondre(res, 400, { erreur: 'action inconnue' });
}
