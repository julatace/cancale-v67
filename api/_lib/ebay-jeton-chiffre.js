// ── api/_lib/ebay-jeton-chiffre.js — LE JETON eBAY CHIFFRÉ DANS LA BASE (24 déc. 2026, lot ebay-europe-24dec, n° 71) ──
// Julien a validé le 24 déc. : « chiffrer le jeton eBay dans la base ». Le jeton de renouvellement (`refresh_token`)
// donne pendant 18 mois le droit de vendre au nom du vendeur. La migration 058 le cache déjà au navigateur, mais il
// restait EN CLAIR dans la ligne `ebay_tokens{suffixe}` (et dans chaque sauvegarde de la base).
//
// LA RÈGLE :
//   · AES-256-GCM, une clé de 32 octets que SEUL le serveur connaît : la variable d'environnement `EBAY_JETON_CLE`
//     (64 caractères hexadécimaux, ou 32 octets en base64). Son NOM est dans `.env.example`, jamais sa valeur.
//   · Le texte rangé : `vrmc1:` + base64url(iv 12 octets | étiquette 16 octets | chiffré). Un IV neuf à chaque écriture.
//   · LIRE : une valeur SANS le préfixe est un ancien jeton en clair ⇒ rendue telle quelle (aucun compte relié n'est
//     coupé). Une valeur chiffrée ⇒ déchiffrée par la clé, puis par `EBAY_JETON_CLE_ANCIENNE` (le temps d'une
//     rotation). Aucune clé ne l'ouvre ⇒ `undefined` (« pas su », jamais « pas relié » : rien n'est effacé).
//   · ÉCRIRE : clé présente et bien formée ⇒ chiffré ; clé absente ⇒ EN CLAIR, comme avant (tout continue) ;
//     clé mal formée ⇒ en clair aussi (jamais un jeton illisible rangé) — « Tout va bien ? » le dit.
//   · Le rechiffrement d'un ancien jeton se fait au prochain rafraîchissement RÉUSSI (api/_lib/ebay.js `accessToken`),
//     par une écriture CONDITIONNELLE à la date de rangement lue (une reconnexion entre-temps n'est jamais écrasée).
// Aucune valeur n'est jamais écrite dans un journal ni rendue au navigateur.
import crypto from 'crypto';

export const PREFIXE = 'vrmc1:';
export const NOM_CLE = 'EBAY_JETON_CLE';
export const NOM_CLE_ANCIENNE = 'EBAY_JETON_CLE_ANCIENNE';

// Une clé de 32 octets, ou null (absente) ou false (présente mais mal formée).
export function cleDe(brut) {
  const s = String(brut == null ? '' : brut).trim();
  if (!s) return null;
  if (/^[0-9a-fA-F]{64}$/.test(s)) return Buffer.from(s, 'hex');
  if (/^[A-Za-z0-9+/_-]{43}={0,1}$/.test(s)) {
    const b = Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    if (b.length === 32) return b;
  }
  return false;
}
// L'état de la clé, pour « Tout va bien ? » : 'actif' · 'absente' · 'mal-formee'.
export function etatChiffrement(env = process.env) {
  const k = cleDe(env[NOM_CLE]);
  return k ? 'actif' : k === null ? 'absente' : 'mal-formee';
}
export const estChiffre = (v) => typeof v === 'string' && v.startsWith(PREFIXE);

const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64url = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

// Chiffre `clair` avec la clé de l'environnement ; sans clé utilisable ⇒ rend `clair` tel quel (comme avant).
export function chiffrerJeton(clair, env = process.env) {
  const v = String(clair == null ? '' : clair);
  if (!v || estChiffre(v)) return v;
  const k = cleDe(env[NOM_CLE]);
  if (!k) return v;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const corps = Buffer.concat([c.update(v, 'utf8'), c.final()]);
  return PREFIXE + b64url(Buffer.concat([iv, c.getAuthTag(), corps]));
}
// Déchiffre : en clair ⇒ tel quel ; chiffré et ouvert ⇒ le jeton ; chiffré et aucune clé ne l'ouvre ⇒ undefined.
export function dechiffrerJeton(v, env = process.env) {
  if (typeof v !== 'string') return v;
  if (!estChiffre(v)) return v;
  const brut = deB64url(v.slice(PREFIXE.length));
  if (brut.length < 12 + 16 + 1) return undefined;
  for (const nom of [NOM_CLE, NOM_CLE_ANCIENNE]) {
    const k = cleDe(env[nom]);
    if (!k) continue;
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', k, brut.subarray(0, 12));
      d.setAuthTag(brut.subarray(12, 28));
      return Buffer.concat([d.update(brut.subarray(28)), d.final()]).toString('utf8');
    } catch (_) { /* clé suivante */ }
  }
  return undefined;
}
// Faut-il rechiffrer la valeur rangée ? Oui si elle est en clair (non vide) et que la clé est utilisable,
// ou si elle a été ouverte par l'ANCIENNE clé seulement (rotation).
export function aRechiffrer(v, env = process.env) {
  if (typeof v !== 'string' || !v) return false;
  const k = cleDe(env[NOM_CLE]);
  if (!k) return false;
  if (!estChiffre(v)) return true;
  return dechiffrerJeton(v, { [NOM_CLE]: env[NOM_CLE] }) === undefined && dechiffrerJeton(v, env) !== undefined;
}
