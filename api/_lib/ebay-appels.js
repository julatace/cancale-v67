// api/_lib/ebay-appels.js
// ════════════════════════════════════════════════════════════════════════════
//  LES APPELS eBAY, COMPTÉS PAR VENDEUR (22 déc. 2026, lot ebay-poli)
// ════════════════════════════════════════════════════════════════════════════
// Le quota d'eBay est celui de L'APPLICATION VRM (Trading : appels par jour ; REST : par API et par jour), commun à
// tous les vendeurs. Un vendeur qui emballe (5 000 annonces, une boucle, un cron qui relit tout) le mangerait pour tous :
// eBay répond alors 429 / ErrorCode 518 à TOUT VRM.
//   · CHAQUE appel sortant vers eBay (api.ebay.com, apiz.ebay.com, sandbox) passe par `fetchAvecDelai`, qui demande ici
//     la permission (`brancherAppelsEbay`, même branchement que les lectures communes : fetch-delai.js reste chargeable
//     dans le navigateur, aucun `node:` n'y entre) ;
//   · le VENDEUR est celui de la requête (`avecAppelsEbay` posé par api/ebay.js après l'authentification, ou le
//     `contexteVendeur` d'un passage du cron) — jamais deviné : sans vendeur, rien n'est compté ni refusé ;
//   · trois plafonds PAR VENDEUR : par requête / passage de cron (`PAR_PASSAGE`), par heure et par jour (fenêtres de
//     l'instance) ; au-delà, l'appel N'EST PAS ENVOYÉ : une réponse 429 rédigée ici (« limite de VRM pour ton compte »),
//     que chaque appelant lit déjà comme un quota (`reason: 'quota'`, le geste : attendre) ;
//   · le jeton OAuth (identity/v1/oauth2/token) et la clé publique des notifications ne comptent pas (ce ne sont pas des
//     appels de vente, et refuser un renouvellement couperait la connexion).
// ⚠️ Fenêtres en mémoire de l'instance : c'est un FREIN par vendeur, pas un compteur exact de tout VRM (une instance
// Vercel sert beaucoup d'appels ; un compteur en base coûterait une écriture par appel). Le plafond par passage, lui, est
// exact (il vit dans la requête). Tenu par scripts/audit-ebay-appels.cjs (exécuté, mutations).
// ════════════════════════════════════════════════════════════════════════════
import { AsyncLocalStorage } from 'node:async_hooks';
import { brancherAppelsEbay, brancherReponsesEbay } from './fetch-delai.js';
import { noterAppel, noterReponse } from './ebay-quota.js';   // (24 déc., ebay-quota) le compteur de TOUT VRM, par jour et par API
import { contexteVendeur } from './owner.js';

export const PLAFONDS_APPELS_EBAY = Object.freeze({
  parPassage: 150,   // une requête de l'app ou le passage d'UN vendeur par le cron (veille, automatismes, retraits)
  parHeure: 900,     // ≈ 15 par minute en continu : bien au-dessus d'un vendeur qui travaille, sous une boucle
  parJour: 6000,
});
const HOTES_EBAY = /^(api|apiz)(\.sandbox)?\.ebay\.com$/i;
const HORS_COMPTE = [/\/identity\/v1\/oauth2\/token/i, /\/commerce\/notification\/v1\/public_key\//i];
export const MESSAGE_PLAFOND_VENDEUR = "VRM a déjà fait beaucoup d'appels à eBay pour ton compte (rate limit). Réessaie dans une heure ; ce qui est déjà fait chez eBay reste fait.";

const _appels = new AsyncLocalStorage();
const fenetres = new Map();   // owner → [horodatages des 24 dernières heures]
const MAX_VENDEURS = 5000;

export function estAppelEbayCompte(url) {
  let u; try { u = new URL(String((url && url.url) || url)); } catch (_) { return false; }
  if (!HOTES_EBAY.test(u.hostname)) return false;
  return !HORS_COMPTE.some((re) => re.test(u.pathname));
}

// Le passage d'un vendeur (requête de l'app, ou vendeur du cron) : un compteur À LUI, exact.
export function avecAppelsEbay(owner, fn, { parPassage = PLAFONDS_APPELS_EBAY.parPassage } = {}) {
  return _appels.run({ owner: owner ? String(owner) : null, n: 0, refus: 0, parPassage }, fn);
}
// api/ebay.js connaît le vendeur APRÈS l'authentification : il le pose dans le passage déjà ouvert.
export function poserVendeurAppels(owner) { const s = _appels.getStore(); if (s && owner) s.owner = String(owner); }
export function bilanAppels() { const s = _appels.getStore(); return s ? { appels: s.n, refus: s.refus } : null; }
const vendeurCourant = () => {
  const s = _appels.getStore();
  if (s && s.owner) return s.owner;
  const c = contexteVendeur.getStore && contexteVendeur.getStore();
  return c && c.owner ? String(c.owner) : '';
};

// La décision, pure (le banc la joue sans réseau). Rend { ok, raison?, reessayerS? } et COMPTE l'appel s'il passe.
// Bancs seulement (jamais posé en production) : un banc qui joue des centaines de scénarios pour UN vendeur fictif dans le même
// processus relève les fenêtres de l'heure et du jour (`VRM_EBAY_APPELS_BANC=1`) ; le plafond par passage, lui, reste.
const plafondsDuBanc = (p) => (process.env.VRM_EBAY_APPELS_BANC === '1' ? { ...p, parHeure: 1e9, parJour: 1e9 } : p);
export function prendreAppelEbay(url, { maintenant = Date.now(), plafonds: pl = PLAFONDS_APPELS_EBAY } = {}) {
  const plafonds = pl === PLAFONDS_APPELS_EBAY ? plafondsDuBanc(pl) : pl;
  if (!estAppelEbayCompte(url)) return { ok: true, compte: false };
  const owner = vendeurCourant();
  if (!owner) return { ok: true, compte: false };   // jamais deviné : sans vendeur, rien n'est compté ni refusé
  const s = _appels.getStore();
  const parPassage = s && s.owner === owner && Number(s.parPassage) > 0 ? Number(s.parPassage) : plafonds.parPassage;
  if (s && s.owner === owner && s.n >= parPassage) { s.refus++; return { ok: false, raison: 'passage', reessayerS: 3600 }; }
  const t = (fenetres.get(owner) || []).filter((x) => maintenant - x < 86400000);
  const heure = t.filter((x) => maintenant - x < 3600000);
  if (heure.length >= plafonds.parHeure) { if (s) s.refus++; return { ok: false, raison: 'heure', reessayerS: Math.max(1, Math.ceil((heure[0] + 3600000 - maintenant) / 1000)) }; }
  if (t.length >= plafonds.parJour) { if (s) s.refus++; return { ok: false, raison: 'jour', reessayerS: Math.max(1, Math.ceil((t[0] + 86400000 - maintenant) / 1000)) }; }
  t.push(maintenant);
  fenetres.delete(owner); fenetres.set(owner, t);
  if (fenetres.size > MAX_VENDEURS) fenetres.delete(fenetres.keys().next().value);
  if (s && s.owner === owner) s.n++;
  return { ok: true, compte: true };
}
export const appelsDuVendeur = (owner, maintenant = Date.now()) => (fenetres.get(String(owner)) || []).filter((x) => maintenant - x < 3600000).length;
export function oublierAppels() { fenetres.clear(); }   // bancs seulement

// La réponse d'un appel refusé : la forme d'un 429 d'eBay (REST `errors[]`, et un corps que les lecteurs Trading
// reconnaissent comme un quota : « rate limit »). Rien n'est parti chez eBay.
export function reponsePlafond(d) {
  const corps = JSON.stringify({ errors: [{ errorId: 0, domain: 'VRM', category: 'REQUEST', message: MESSAGE_PLAFOND_VENDEUR, longMessage: MESSAGE_PLAFOND_VENDEUR }], vrm: { plafond: d.raison } });
  return new Response(corps, { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(d.reessayerS || 3600), 'X-VRM-Plafond': d.raison } });
}

// Le branchement : fetchAvecDelai demande ici avant chaque appel ; `null` = l'appel part.
// (24 déc., ebay-quota) Un appel qui PART est ajouté au compteur de tout VRM (api/_lib/ebay-quota.js), vendeur connu ou non ;
// un appel refusé ici n'est jamais parti : il ne compte pas.
export function gardeAppelEbay(url) {
  const d = prendreAppelEbay(url);
  if (!d.ok) return reponsePlafond(d);
  try { noterAppel(url); } catch (_) {}
  return null;
}
brancherAppelsEbay(gardeAppelEbay);
// (24 déc., ebay-quota) Ce qu'eBay a répondu (succès, panne, 429) : l'état de chaque API, pour « Tout va bien ? ».
brancherReponsesEbay((url, statut) => { try { noterReponse(url, statut); } catch (_) {} });
