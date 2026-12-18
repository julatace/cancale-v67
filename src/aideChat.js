// ═══════════════════════════════════════════════════════════════════════════
// LE CHAT D'AIDE — LA RÈGLE, UNE POUR L'APP ET LE SERVEUR (18 déc. 2026, lot chat-aide)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « avec 1000 utilisateurs qui se plaignent sans cesse, ce n'est
// pas gérable. Fais un chat dans lequel je pourrai répondre. » Puis : pas d'IA, il
// répond lui-même depuis son compte VRM ; un filtre contre les insultes
// (src/aideChatPolitesse.js).
//
// Un fil par vendeur : ses messages (texte, une capture d'écran facultative, le
// contexte joint et VISIBLE avant l'envoi) et les réponses de VRM. Le serveur
// (api/_lib/aide-chat.js) range, scelle, limite et prévient ; ce fichier dit la
// FORME d'un message — la même avant l'envoi (ce qu'il voit) et au rangement.
//
// ⚠️ Le contexte joint : version de l'app, version de l'extension, écran,
//    navigateur, appareil, système — des mots FERMÉS (une chaîne libre ne passe
//    pas). Jamais un mot de passe, un jeton, un e-mail d'acheteur. Dans le texte
//    tapé, ce qui ressemble à un secret (jeton, « password=… », IBAN, identifiant
//    technique) est masqué ; le reste est SON message à VRM, tel qu'il l'écrit.
// ⚠️ Aucun HTML n'est interprété : le texte est rendu en texte par React, et les
//    caractères de contrôle et d'inversion de sens sont retirés.
// Aucun import Node ici : l'app importe ce fichier.
// ═══════════════════════════════════════════════════════════════════════════
import { ECRANS, versionApp } from '../api/_lib/signalement.js';

export const PREFIXE_MSG = 'aide_msg_';
// Un message du vendeur : une place par heure et par rang, réservée « si absente » par la base (20 par heure).
export const ID_MSG_VENDEUR = /^aide_msg_v_\d{10}_(?:[1-9]|1\d|20)$/;
// Une réponse de VRM : l'heure à la milliseconde et six chiffres hexadécimaux.
export const ID_MSG_VRM = /^aide_msg_j_\d{17}_[0-9a-f]{6}$/;
export const ID_MSG = /^aide_msg_(?:v_\d{10}_(?:[1-9]|1\d|20)|j_\d{17}_[0-9a-f]{6})$/;
export const ID_VU = 'aide_chat_vu';            // chez le vendeur : jusqu'où il a lu
export const ID_SUIVI_CHAT = 'aide_chat_suivi'; // chez le propriétaire : lu, résolu, bloqués, délais, réponses rapides
export const MESSAGES_PAR_HEURE = 20;
export const TEXTE_CHAT_MAX = 2000;
export const EXTRAIT_MAX = 120;
// La capture : une image JPEG, PNG ou WebP en `data:` ; 400 000 caractères au plus (≈ 290 Ko d'image). L'app la réduit avant.
export const IMAGE_MAX = 400000;
export const IMAGE_COTE_MAX = 1280;
export const RAPIDES_MAX = 30;
export const RAPIDE_TEXTE_MAX = 500;
export const NAVIGATEURS_CHAT = ['Safari', 'Chrome', 'Brave', 'Edge', 'Opera', 'Vivaldi', 'Firefox', 'Orion', 'Samsung Internet', 'DuckDuckGo', 'inconnu'];
export const APPAREILS_CHAT = ['telephone', 'tablette', 'ordinateur', 'inconnu'];
export const SYSTEMES_CHAT = ['iOS', 'iPadOS', 'Android', 'macOS', 'Windows', 'Linux', 'ChromeOS', 'autre'];
// Les champs d'un message, dans l'ORDRE du sceau (le serveur le vérifie sur ce qui est RANGÉ).
export const CHAMPS_MSG = ['de', 'at', 'texte', 'extrait', 'version', 'extension', 'ecran', 'navigateur', 'appareil', 'systeme', 'imageOctets', 'imageEmpreinte'];
export const CHAMPS_TETE = ['de', 'at', 'extrait'];

// Le texte : sans caractère de contrôle ni d'inversion de sens, borné, secrets masqués.
const propre = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
export function masquerSecrets(texte) {
  return String(texte == null ? '' : texte)
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g, '{jeton}')
    .replace(/(^|[^A-Za-z])((?:\w*_)?(?:token|apikey|api_key|key|csrf|secret|password|passwd|mot de passe|mdp)|Bearer)([=: ]+)[^\s'"&,;)]{4,}/gi, '$1$2$3{masqué}')
    .replace(/\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}\b/g, '{jeton}')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '{uuid}')
    .replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g, '{iban}')
    .replace(/\b\d{4}([ -]?)\d{4}\1\d{4}\1\d{4}\b/g, '{carte}');
}
export function texteChat(v) {
  return masquerSecrets(propre(v)).replace(/\n{4,}/g, '\n\n\n').slice(0, TEXTE_CHAT_MAX).trim();
}
export const extraitDe = (texte, avecImage) => {
  const t = String(texte || '').replace(/\s+/g, ' ').trim();
  const e = t.length > EXTRAIT_MAX ? t.slice(0, EXTRAIT_MAX - 1) + '…' : t;
  return e || (avecImage ? '[capture]' : '');
};
const versionExt = (v) => (/^\d{1,3}\.\d{1,4}\.\d{1,4}$/.test(String(v || '')) ? String(v) : null);
const dans = (liste, v, defaut) => (liste.includes(v) ? v : defaut);

// Le contexte joint, en mots fermés. `c` vient de l'app (contexteChat) ou du corps reçu.
export function contexteNormalise(c) {
  const x = c && typeof c === 'object' ? c : {};
  return {
    version: versionApp(x.version) || '',
    extension: versionExt(x.extension),
    ecran: ECRANS.includes(String(x.ecran || '')) ? String(x.ecran) : '',
    navigateur: dans(NAVIGATEURS_CHAT, x.navigateur, 'inconnu'),
    appareil: dans(APPAREILS_CHAT, x.appareil, 'inconnu'),
    systeme: dans(SYSTEMES_CHAT, x.systeme, 'autre'),
  };
}

// L'appareil depuis l'agent utilisateur (l'app ; jamais l'agent lui-même n'est envoyé).
export function appareilDe(ua, { tactile = false, largeur = 0 } = {}) {
  const u = String(ua || '');
  const ipad = /iPad/.test(u) || (/Macintosh/.test(u) && tactile);
  const systeme = /iPhone|iPod/.test(u) ? 'iOS' : ipad ? 'iPadOS' : /Android/.test(u) ? 'Android' : /CrOS/.test(u) ? 'ChromeOS' : /Mac OS X|Macintosh/.test(u) ? 'macOS' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'autre';
  const appareil = ipad || (/Android/.test(u) && !/Mobile/.test(u)) ? 'tablette' : /iPhone|iPod|Mobile/.test(u) ? 'telephone' : (systeme === 'autre' ? (largeur && largeur < 600 ? 'telephone' : 'inconnu') : 'ordinateur');
  const navigateur = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /DuckDuckGo|Ddg\//.test(u) ? 'DuckDuckGo' : /EdgA?\/|EdgiOS/.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera'
    : /Vivaldi/.test(u) ? 'Vivaldi' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Orion\//.test(u) ? 'Orion' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'inconnu';
  return { appareil, systeme, navigateur };
}

// La capture : `data:image/(jpeg|png|webp);base64,…`, bornée, et dont les premiers octets SONT une image de ce type.
const MAGIE = { jpeg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46] };
const b64Debut = (b64, n) => { try { const s = (typeof atob === 'function' ? atob : (x) => Buffer.from(x, 'base64').toString('binary'))(b64.slice(0, 16)); return [...s.slice(0, n)].map((c) => c.charCodeAt(0)); } catch (_) { return []; } };
export function imageValide(v) {
  const s = String(v == null ? '' : v);
  if (!s || s.length > IMAGE_MAX) return null;
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(s);
  if (!m || m[2].length < 64 || m[2].length % 4 !== 0) return null;
  const att = MAGIE[m[1]];
  const lu = b64Debut(m[2], att.length);
  if (lu.length < att.length || att.some((o, i) => lu[i] !== o)) return null;
  return s;
}
export const octetsImage = (s) => { const b = String(s || '').split(',')[1] || ''; return Math.floor(b.length * 3 / 4) - (b.endsWith('==') ? 2 : b.endsWith('=') ? 1 : 0); };

// LE message, tel qu'il part ET tel qu'il est rangé (sans l'heure, sans l'image) ; `null` = rien à envoyer.
export function normaliserMessage(c, { image = false } = {}) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const texte = texteChat(c.texte);
  if (!texte && !image) return null;
  return { texte, extrait: extraitDe(texte, image), ...contexteNormalise(c) };
}

// Ce qu'il voit, joint à son message (une ligne, des mots ; « — » quand on ne sait pas).
export function lignesContexte(ctx, nomEcran = (e) => e) {
  const c = contexteNormalise(ctx);
  return [
    ['app', c.version || '—'],
    ['extension', c.extension || '—'],
    ['ecran', c.ecran ? nomEcran(c.ecran) : '—'],
    ['appareil', [c.appareil !== 'inconnu' ? c.appareil : null, c.systeme !== 'autre' ? c.systeme : null, c.navigateur !== 'inconnu' ? c.navigateur : null].filter(Boolean).join(' · ') || '—'],
  ];
}

// « Réponse en général sous X h » : la MÉDIANE des délais de réponse MESURÉS (minutes), dès 3 mesures ; sinon rien.
export function delaiHabituel(delais) {
  const l = (Array.isArray(delais) ? delais : []).map(Number).filter((x) => Number.isFinite(x) && x >= 0 && x < 60 * 24 * 60).sort((a, b) => a - b);
  if (l.length < 3) return null;
  const med = l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2;
  return Math.max(1, Math.ceil(med / 60));
}

// Le statut d'un fil côté propriétaire : résolu SEULEMENT si marqué résolu après le dernier message du vendeur.
export function statutFil({ resoluLe, dernierVendeur }) {
  const r = Date.parse(resoluLe || ''), d = Date.parse(dernierVendeur || '');
  if (!Number.isFinite(r)) return 'ouvert';
  return !Number.isFinite(d) || r >= d ? 'resolu' : 'ouvert';
}
export const nonLuPar = ({ lu, dernier }) => { const d = Date.parse(dernier || ''); if (!Number.isFinite(d)) return false; const l = Date.parse(lu || ''); return !Number.isFinite(l) || d > l; };

// Les réponses rapides du propriétaire : des textes propres, bornés, sans doublon.
export function rapidesPropres(v) {
  const out = [];
  for (const x of Array.isArray(v) ? v : []) {
    const t = propre(x).trim().slice(0, RAPIDE_TEXTE_MAX);
    if (t.length >= 2 && !out.includes(t)) out.push(t);
    if (out.length >= RAPIDES_MAX) break;
  }
  return out;
}

// ── CÔTÉ APP : les appels (la route : /api/compte?mode=aide-chat) ───────────
const ROUTE = '/api/compte?mode=aide-chat';
async function appel(fetcher, url, init) {
  try {
    const r = await fetcher(url, { cache: 'no-store', ...init });
    const j = await r.json().catch(() => null);
    if (r.ok && j && j.ok === true) return j;
    return { ok: false, statut: r.status, raison: (j && j.raison) || (r.status === 401 ? 'session' : r.status === 403 ? 'proprietaire' : 'serveur'), jusqua: j && j.jusqua, max: j && j.max, reessayerDans: j && j.reessayerDans };
  } catch (_) { return { ok: false, raison: 'reseau' }; }
}
const f0 = () => (typeof fetch === 'function' ? fetch : null);
export const lireFilChat = ({ entetes = {}, fetcher = f0(), de = '' } = {}) => appel(fetcher, `${ROUTE}&vue=fil${de ? `&de=${encodeURIComponent(de)}` : ''}`, { headers: entetes });
export const lireEtatChat = ({ entetes = {}, fetcher = f0() } = {}) => appel(fetcher, `${ROUTE}&vue=etat`, { headers: entetes });
export const lireImageChat = ({ entetes = {}, fetcher = f0(), id, de = '' }) => appel(fetcher, `${ROUTE}&vue=image&id=${encodeURIComponent(id)}${de ? `&de=${encodeURIComponent(de)}` : ''}`, { headers: entetes });
export const lireBoiteChat = ({ entetes = {}, fetcher = f0(), q = '' } = {}) => appel(fetcher, `${ROUTE}&vue=boite${q ? `&q=${encodeURIComponent(q)}` : ''}`, { headers: entetes });
export const posterChat = (corps, { entetes = {}, fetcher = f0() } = {}) => appel(fetcher, ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes }, body: JSON.stringify(corps) });

// Les refus, en clés de traduction (src/i18n/langues/*/aideChat.js) : le texte reste dans le champ.
export const CLES_REFUS_CHAT = {
  courtois: 'aidechat.refus.courtois', pause: 'aidechat.refus.pause', trop: 'aidechat.refus.trop', session: 'aidechat.refus.session',
  texte: 'aidechat.refus.texte', image: 'aidechat.refus.image', reseau: 'aidechat.refus.reseau', base: 'aidechat.refus.serveur',
  'non-configure': 'aidechat.refus.serveur', serveur: 'aidechat.refus.serveur', proprietaire: 'aidechat.refus.proprietaire',
};
export const cleRefusChat = (r) => CLES_REFUS_CHAT[r && r.raison] || CLES_REFUS_CHAT.serveur;
