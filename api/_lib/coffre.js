// ── LE COFFRE DU SERVEUR (chiffrement des secrets d'un vendeur) ──────────────
// Une seule règle pour tout secret qu'un vendeur colle dans VRM (identifiants
// Super PDP, boîte d'envoi…) : AES-256-GCM, avec une clé qui n'existe QUE sur
// le serveur — dérivée (HKDF) de VRM_COFFRE_CLE — et l'identifiant du vendeur
// comme donnée associée. Un navigateur qui lit SA ligne (RLS le lui permet)
// n'y voit qu'un chiffré ; un chiffré recopié chez un autre vendeur ne se
// déchiffre pas. Chaque usage a SA clé dérivée (`usage` est l'« info » de
// HKDF) : un chiffré Super PDP ne se déchiffre pas comme
// celui d'un autre usage.
//
// (12 déc., durcissement) UNE CLÉ DÉDIÉE, SANS REPLI :
//   • ÉCRIRE (`v2.…`) n'utilise que VRM_COFFRE_CLE. Absente ⇒ `coffrePret()`
//     faux, `chiffrerCoffre` rend null : l'appelant ne range RIEN (jamais en
//     clair, jamais sous une autre clé) et le dit (503).
//   • LIRE un chiffré d'avant (`v1.…`, dérivé de VRM_COFFRE_CLE sinon de la clé
//     de service) reste possible : on essaie les deux dérivations d'origine.
//     `estChiffreAncien` le dit, et l'appelant le RÉÉCRIT en `v2` dès qu'il peut
//     (`rechiffrerCoffre`).
import crypto from 'crypto';

const cleDediee = () => String(process.env.VRM_COFFRE_CLE || '');
// Les bases possibles d'un chiffré `v1` (l'ancienne règle : VRM_COFFRE_CLE, sinon
// la clé de service). Lecture seule : jamais utilisées pour écrire.
const basesAnciennes = () => [...new Set([process.env.VRM_COFFRE_CLE, process.env.SUPABASE_SERVICE_KEY].map((v) => String(v || '')).filter(Boolean))];

const deriver = (b, usage) => Buffer.from(crypto.hkdfSync('sha256', Buffer.from(b, 'utf8'), Buffer.from('vrm-coffre'), Buffer.from(String(usage)), 32));

// La clé d'ÉCRITURE de cet usage, ou null (coffre non configuré).
export function cleCoffre(usage) {
  const b = cleDediee();
  return b ? deriver(b, usage) : null;
}
export const coffrePret = () => !!cleDediee();

const ouvrir = (k, owner, p) => {
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(p[1], 'base64'));
    d.setAAD(Buffer.from(String(owner)));
    d.setAuthTag(Buffer.from(p[2], 'base64'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(p[3], 'base64')), d.final()]).toString('utf8'));
  } catch (_) { return null; }
};

export function chiffrerCoffre(usage, owner, obj) {
  const k = cleCoffre(usage); if (!k) return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  c.setAAD(Buffer.from(String(owner)));
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return ['v2', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join('.');
}
export function dechiffrerCoffre(usage, owner, s) {
  const p = String(s || '').split('.');
  if (p.length !== 4) return null;
  if (p[0] === 'v2') { const k = cleCoffre(usage); return k ? ouvrir(k, owner, p) : null; }
  if (p[0] === 'v1') {
    for (const b of basesAnciennes()) { const v = ouvrir(deriver(b, usage), owner, p); if (v !== null) return v; }
    return null;
  }
  return null;
}
// Un chiffré écrit avec l'ancienne règle (à réécrire en `v2`).
export const estChiffreAncien = (s) => String(s || '').startsWith('v1.');
// Le même secret, réécrit sous la clé dédiée — ou null (pas un ancien chiffré,
// illisible, ou coffre non configuré : rien à réécrire).
export function rechiffrerCoffre(usage, owner, s) {
  if (!estChiffreAncien(s) || !coffrePret()) return null;
  const v = dechiffrerCoffre(usage, owner, s);
  return v === null ? null : chiffrerCoffre(usage, owner, v);
}
