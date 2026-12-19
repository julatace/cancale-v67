// ════════════════════════════════════════════════════════════════════════════
//  LE LIEN DE LA FACTURE POUR L'ACHETEUR (29 nov., lot factures-acheteur)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 nov.) : « à côté de la vente on puisse appuyer sur « Envoyer la facture à l'acheteur » ».
// Sur Vinted (sans e-mail prouvé), Leboncoin, eBay sans adresse, Vestiaire : VRM ne connaît pas l'e-mail de
// l'acheteur. Il reçoit la facture par un LIEN, posé dans la conversation de la vente (panneau de l'extension,
// SON toucher). Aucune fonction `api/` de plus (12 au plus) : `/f/<jeton>` (vercel.json) →
// `/api/compte?mode=facture-lien&j=<jeton>`.
//
// LE JETON — signé, expirant, révocable, non devinable :
//   `<aléa 24 octets>.<expiration base 36>.<signature>` ; HMAC-SHA256 (clé `FACTURE_LIEN_SECRET`, sinon la clé
//   de service) de l'aléa et de l'expiration (préfixe « facture: » : un jeton du lien comptable ne passe pas ici).
//   Il est rangé dans la ligne de SA pièce (`lien.jeton`) et indexé par son EMPREINTE chez le propriétaire
//   NEUTRE (`jeton_facture_<sha256>` → { owner, id }), toujours RE-COMPARÉ à durée constante : expiré, coupé
//   ou remplacé ⇒ 404. Créé ou coupé QUE par le serveur, sur la session du vendeur, pour une pièce ÉMISE.
// CE QUE L'ACHETEUR VOIT — le PDF de LA pièce (le même instantané que l'envoyé, `pdfFacture`), rien d'autre :
//   ni l'app, ni une autre facture, ni une donnée du vendeur hors de la pièce. `noindex`, `no-referrer`,
//   `no-store`, CSP fermée.
// LA PREUVE — chaque ouverture réussie est notée dans `vrm_facture_liens` (n, première, dernière ouverture ;
//   jamais une adresse IP) : l'app dit « Lien ouvert le … » (une ouverture n'est jamais inventée).
// Trois états : une lecture ratée ⇒ 503, jamais une facture servie à moitié ; rien d'écrit sur une lecture ratée.
// Tenu par scripts/audit-factures-acheteur.cjs (EXÉCUTE la création, le service, l'expiration, la révocation).
// ════════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { empreinteJeton, memeJeton } from './jeton-index.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { lireLigne, modifierSi, creer, condRev, nouveauRev } from './facture-pro.js';
import { pdfFacture } from '../../src/facturePro/pdf.js';
import { prendreDebitPublic, refuserTropVite } from './debit-vendeur.js';   // (17 déc., S3-10) le frein des liens publics
import { nomFichier } from '../../src/facturePro/regle.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const sbKey = () => process.env.SUPABASE_SERVICE_KEY || '';
const enTetes = (extra = {}) => ({ ...sbCle(sbKey()), ...extra });
const repondre = (res, code, corps) => res.status(code).json(corps);

export const LIEN_JOURS = 90;                 // ⚠️ décision attendue de Julien (durée de validité) — 90 j par défaut
export const LIEN_RENOUVELER_J = 7;           // un lien qui expire dans moins de 7 j est remplacé à la demande suivante
export const ID_VUES = 'vrm_facture_liens';
export const VUES_MAX = 500;
export const VUE_ESPACE_MS = 3600000;   // (17 déc., S3-10) une ouverture notée par heure au plus
export const RE_JETON_FACTURE = /^[A-Za-z0-9_-]{32}\.[0-9a-z]{6,10}\.[A-Za-z0-9_-]{22}$/;
// Une PIÈCE de VRM (facture ou avoir, toutes plateformes) — jamais un reçu d'achat (`type` vérifié à la lecture).
export const RE_ID_PIECE = /^email_invoice_(?:tx|av|lbc|ebay|vc|avlbc|avebay|avvc)[0-9A-Za-z-]{3,40}$/;
export const idIndexLien = (jeton) => `jeton_facture_${empreinteJeton(jeton)}`;
export const urlLienFacture = (jeton, origine = 'https://vrm.center') => (jeton ? `${origine}/f/${jeton}` : '');

const secret = (env) => String((env && (env.FACTURE_LIEN_SECRET || env.SUPABASE_SERVICE_KEY)) || '');
const signer = (cle, alea, exp36) => crypto.createHmac('sha256', cle).update(`facture:${alea}.${exp36}`).digest('base64url').slice(0, 22);
export function nouveauJetonFacture(cle, expMs) {
  const alea = crypto.randomBytes(24).toString('base64url');
  const exp36 = Math.floor(expMs).toString(36);
  return `${alea}.${exp36}.${signer(cle, alea, exp36)}`;
}
// { ok, exp } — la signature et l'expiration, sans aucune lecture de base.
export function verifierJetonFacture(jeton, cle, maintenant = Date.now()) {
  const j = String(jeton || '');
  if (!cle || !RE_JETON_FACTURE.test(j)) return { ok: false, raison: 'forme' };
  const [alea, exp36, sig] = j.split('.');
  const attendu = signer(cle, alea, exp36);
  if (sig.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(attendu), Buffer.from(sig))) return { ok: false, raison: 'signature' };
  const exp = parseInt(exp36, 36);
  if (!Number.isFinite(exp) || exp <= maintenant) return { ok: false, raison: 'expire', exp };
  return { ok: true, exp };
}

const estPiece = (d) => !!(d && d.contenu && d.emiseLe && (d.type === 'facture_pro' || d.type === 'avoir_pro'));
async function ecrireIndex(jeton, owner, id) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: enTetes({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify([{ owner: PROPRIETAIRE_NEUTRE, id: idIndexLien(jeton), data: { owner: String(owner), id: String(id), genre: 'facture', at: new Date().toISOString() }, updated_at: new Date().toISOString() }]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
async function retirerIndex(jeton) {
  try { const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${idIndexLien(jeton)}`, { method: 'DELETE', headers: enTetes({ Prefer: 'return=minimal' }) }); return !!(r && r.ok); } catch (_) { return false; }
}
// Ce que l'app apprend d'un lien (jamais le jeton d'un autre, jamais l'acheteur).
export const lienPublic = (l, maintenant = Date.now()) => (l && l.jeton && Number(l.exp) > maintenant ? { url: urlLienFacture(l.jeton), exp: new Date(Number(l.exp)).toISOString(), at: l.at || null } : null);

// ── CRÉER (session du vendeur) : UN lien par pièce, le même tant qu'il vit ─────────────────────────────────────
export async function creerLien(owner, corps, res, env = process.env, maintenant = Date.now()) {
  const id = String((corps && corps.id) || '');
  if (!RE_ID_PIECE.test(id) || !corps || corps.confirme !== true) return repondre(res, 400, { erreur: 'id' });
  const cle = secret(env);
  if (!cle) return repondre(res, 503, { erreur: 'cle', message: "Le lien n'est pas encore ouvert sur ce serveur." });
  for (let essai = 0; essai < 4; essai++) {
    const d = await lireLigne(id, owner);
    if (d === undefined) return repondre(res, 503, { erreur: 'pas-su', message: "La base n'a pas répondu : aucun lien n'a été créé. Réessaie." });
    if (!estPiece(d)) return repondre(res, 409, { erreur: 'pas-emise', message: "La facture n'est pas encore émise : il n'y a rien à envoyer." });
    if (d.annuleePar && d.type === 'facture_pro') return repondre(res, 409, { erreur: 'annulee', message: `Cette facture est annulée par l'avoir ${d.annuleePar} : envoie plutôt l'avoir.` });
    const vivant = d.lien && d.lien.jeton && Number(d.lien.exp) - maintenant > LIEN_RENOUVELER_J * 86400000;
    if (vivant) return repondre(res, 200, { ok: true, deja: true, lien: lienPublic(d.lien, maintenant), numero: d.number || '' });
    const exp = maintenant + LIEN_JOURS * 86400000;
    const jeton = nouveauJetonFacture(cle, exp);
    // L'index d'abord : s'il manque, le lien ne servirait rien (404) — on ne le donne pas.
    if (!(await ecrireIndex(jeton, owner, id))) return repondre(res, 503, { erreur: 'base', message: "La base n'a pas répondu : aucun lien n'a été créé. Réessaie." });
    const ancien = d.lien && d.lien.jeton ? d.lien.jeton : '';
    const w = await modifierSi(id, owner, condRev(d.rev), { ...d, lien: { jeton, exp, at: new Date(maintenant).toISOString() }, rev: nouveauRev() });
    if (w === 'ok') { if (ancien) await retirerIndex(ancien); return repondre(res, 200, { ok: true, lien: lienPublic({ jeton, exp, at: new Date(maintenant).toISOString() }, maintenant), numero: d.number || '' }); }
    await retirerIndex(jeton);
    if (w === 'ko') return repondre(res, 503, { erreur: 'base', message: "La base n'a pas pu enregistrer le lien. Réessaie." });
  }
  return repondre(res, 409, { erreur: 'course', message: 'La facture a changé à l’instant. Réessaie.' });
}
// ── COUPER (session du vendeur) : l'ancien lien rend 404, tout de suite ─────────────────────────────────────────
export async function couperLien(owner, corps, res) {
  const id = String((corps && corps.id) || '');
  if (!RE_ID_PIECE.test(id) || !corps || corps.confirme !== true) return repondre(res, 400, { erreur: 'id' });
  for (let essai = 0; essai < 4; essai++) {
    const d = await lireLigne(id, owner);
    if (d === undefined) return repondre(res, 503, { erreur: 'pas-su', message: "La base n'a pas répondu : le lien n'est pas coupé. Réessaie." });
    if (!d || !d.lien || !d.lien.jeton) return repondre(res, 200, { ok: true, deja: true });
    const ancien = d.lien.jeton;
    const { lien, ...reste } = d;   // eslint-disable-line no-unused-vars
    const w = await modifierSi(id, owner, condRev(d.rev), { ...reste, rev: nouveauRev() });
    if (w === 'ok') { await retirerIndex(ancien); return repondre(res, 200, { ok: true }); }
    if (w === 'ko') return repondre(res, 503, { erreur: 'base', message: "La base n'a pas répondu : le lien n'est pas coupé. Réessaie." });
  }
  return repondre(res, 409, { erreur: 'course', message: 'La facture a changé à l’instant. Réessaie.' });
}
// Les ouvertures notées (pour l'app) : { [id]: { n, premiere, derniere } } · undefined = pas su.
export async function lireVues(owner) {
  const d = await lireLigne(ID_VUES, owner);
  if (d === undefined) return undefined;
  return d && d.v && typeof d.v === 'object' ? d.v : {};
}
async function noterVue(owner, id, maintenant) {
  for (let essai = 0; essai < 3; essai++) {
    const d = await lireLigne(ID_VUES, owner);
    if (d === undefined) return false;
    const v = { ...((d && d.v) || {}) };
    const at = new Date(maintenant).toISOString();
    const x = v[id] || { n: 0, premiere: at };
    // (17 déc., S3-10) une vue par heure au plus : un lien rouvert en boucle n'écrit plus à chaque appel.
    if (x.derniere && maintenant - Date.parse(x.derniere) < VUE_ESPACE_MS) return true;
    v[id] = { n: (Number(x.n) || 0) + 1, premiere: x.premiere || at, derniere: at };
    const ids = Object.keys(v);
    if (ids.length > VUES_MAX) ids.sort((a, b) => String(v[a].derniere).localeCompare(String(v[b].derniere))).slice(0, ids.length - VUES_MAX).forEach((k) => { delete v[k]; });
    const data = { v, rev: nouveauRev() };
    const w = d ? await modifierSi(ID_VUES, owner, condRev(d.rev), data) : await creer(ID_VUES, owner, data);
    if (w === 'ok') return true;
    if (w === 'ko') return false;
  }
  return false;
}

// ── SERVIR (SANS session : le jeton seul) ───────────────────────────────────────────────────────────────────────
// deps : { env, maintenant } ; req.query.j = le jeton.
export async function servirLienFacture(req, res, { env = process.env, maintenant = Date.now() } = {}) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const introuvable = () => { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return res.status(404).send('Ce lien de facture n’existe plus (expiré ou remplacé). Demande-le de nouveau au vendeur.'); };
  if (req.method !== 'GET') return res.status(405).end();
  const jeton = String((req.query && req.query.j) || '');
  // (17 déc., S3-10) chaque appel fabrique un PDF : le même frein que l'agenda, le catalogue et le comptable (par adresse
  // et par jeton, jugé AVANT toute vérification ou lecture ; un refus ne consomme rien).
  { const d = prendreDebitPublic('facture', req, jeton); if (!d.ok) return refuserTropVite(res, d); }
  const v0 = verifierJetonFacture(jeton, secret(env), maintenant);
  if (!v0.ok) return introuvable();
  let ix;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${idIndexLien(jeton)}&select=o:data->>owner,i:data->>id&limit=1`, { headers: enTetes() });
    if (!r || !r.ok) return res.status(503).end();
    const j = await r.json(); if (!Array.isArray(j)) return res.status(503).end();
    ix = j[0] || null;
  } catch (_) { return res.status(503).end(); }
  if (!ix || !RE_ID_PIECE.test(String(ix.i || ''))) return introuvable();
  // La pièce, PROJETÉE (jamais le formulaire de retour en base64) : son instantané et son lien.
  const ligne = await lireLigne(String(ix.i), String(ix.o), 'contenu:data->contenu,jeton:data->lien->>jeton,type:data->>type,emiseLe:data->>emiseLe');
  if (ligne === undefined) return res.status(503).end();
  if (!ligne || !ligne.contenu || !ligne.emiseLe || !(ligne.type === 'facture_pro' || ligne.type === 'avoir_pro') || !memeJeton(jeton, ligne.jeton)) {
    if (ligne !== undefined) await retirerIndex(jeton);
    return introuvable();
  }
  let pdf;
  try { pdf = Buffer.from(await pdfFacture(ligne.contenu)); } catch (_) { return res.status(500).end(); }
  await noterVue(String(ix.o), String(ix.i), maintenant);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${nomFichier(ligne.contenu).replace(/[^\w.-]/g, '')}"`);
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  return res.status(200).send(pdf);
}
