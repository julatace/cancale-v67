// ════════════════════════════════════════════════════════════════════════
//  LE PRIX CHOISI PAR L'IA, CONFIRMÉ AVANT DE PUBLIER (24 déc. 2026, lot ia-prix-propose — décisions de Julien, écrites)
//   · « [l'IA] choisit le prix et après, juste, ça demande confirmation. Juste avant de publier. »
//   · « Marché + l'IA tranche » ; « c'est l'IA, elle doit faire une estimation intelligente » ;
//   · « l'extension, faut pas qu'elle cherche, ça va faire trop de requêtes » ; « c'est que sur l'estimation de l'IA » ;
//   · « il faut pas que ça coûte trop de tokens ».
//  REMPLACE : le refus du 11 oct. « prix conseillé à la mise en ligne » et la règle du 23 déc. « l'IA ne choisit jamais le prix ;
//  elle demande seulement : Tu es d'accord avec ce prix ? » (docs/passation/2026-12-24-ia-prix.md).
//
//  LE CONTRAT : PROPOSÉ, FONDÉ, CONFIRMÉ AVANT PUBLICATION.
//   1. AUCUNE requête de plus : ni recherche Vinted (ni par l'extension ni autrement), ni Browse eBay. L'IA estime à partir de ce
//      que VRM a DÉJÀ : l'article (marque, modèle, taille, état, défauts), et en contexte COMPACT — au plus `PRIX_IA_LIGNES` (8)
//      lignes, une par comparable — SES ventes et SES annonces en ligne déjà lues par VRM, choisies par RESSEMBLANCE (même modèle
//      sûr, sinon même marque : une PROPOSITION peut ressembler, §5 ; c'est SON toucher qui publie), plus la médiane et la
//      fourchette déjà CALCULÉES EN CODE. Plus ses connaissances du marché de l'occasion.
//   2. Elle rend `{ prix, min, max, confiance, raison }` (raison ≤ 15 mots), sortie plafonnée au serveur (`IA_BORNES.sortiePrix`),
//      aucune photo envoyée, le même modèle léger que le reste, et le CACHE si l'entrée est identique (aucun nouvel appel).
//   3. Rien ne l'étaye (aucun comparable) ⇒ confiance « faible », forcée et DITE. Une lecture ratée ⇒ `null` (« pas su ») :
//      jamais 0, jamais un prix inventé ; le champ reste vide.
//   4. JAMAIS sous le plancher (SON prix minimum, `plancherPrix`) : remonté au plancher, jamais en dessous.
//   5. LA CONFIRMATION juste avant de publier (`confirmationPrix`) : « Prix : 68 € — Publier à ce prix ? », « Publier » /
//      « Changer le prix ». Rien ne part sans ce toucher ; un prix qu'IL a tapé est le sien (aucune 2e confirmation, §2.10).
//   Le prix d'ACHAT n'est jamais touché ici (§2.5) : ce module ne parle que du prix de VENTE.
//  La porte de l'IA (19,99 €, ou les 10 annonces offertes à 9,99 €) est celle du SERVEUR (api/_lib/ia-en-ligne.js : la sorte
//  « prix » compte comme une annonce, dans la même génération) — rien n'est dupliqué ici.
//  Pur, sauf `estimerPrixIA` (l'appel passé en paramètre). Exécuté par scripts/audit-ia-prix.cjs.
// ════════════════════════════════════════════════════════════════════════
import { modeleSur, cleMarque } from '../ceQuiRapporte.js';
import { arrondiVinted, plancherPrix } from './prixDepart.js';

export const PRIX_IA_LIGNES = 8;            // au plus 8 comparables envoyés, une ligne chacun
export const PRIX_IA_CARACTERES = 1400;     // la demande entière (article + contexte), bornée ici ET au serveur
export const PRIX_IA_MOTS = 15;             // la raison : 15 mots au plus
export const CONFIANCES = Object.freeze(['faible', 'moyenne', 'forte']);
export const CACHE_PRIX_IA = 'vrm_prix_ia_cache';
export const CACHE_MAX = 40, CACHE_JOURS = 7;

const num = (x) => { if (x == null || x === '' || typeof x === 'boolean') return null; const n = Number(String(typeof x === 'object' && x && 'amount' in x ? x.amount : x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const court = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const quantile = (a, q) => { const s = a.slice().sort((x, y) => x - y); if (!s.length) return null; const p = (s.length - 1) * q; const b = Math.floor(p); return s[b] + (s[Math.min(s.length - 1, b + 1)] - s[b]) * (p - b); };
const arrondiHaut = (x) => { const n = Number(x); const pas = n < 20 ? 1 : n < 100 ? 5 : 10; return Math.ceil(n / pas) * pas; };

// LES COMPARABLES, déjà lus par VRM (aucune requête) : `ventes` (ventesPourPrix : { prix, ts, marque, titre, etat, taille, jours })
// et `annonces` (SES annonces en ligne : { prix, marque, titre, etat, taille, publieAt }). Par ressemblance : même modèle sûr,
// sinon même marque lue. Les plus récents d'abord, au plus PRIX_IA_LIGNES. Rend { niveau, l: [{ quoi, prix, etat, taille, ageJ, jours }] }.
export function comparablesPrixIA(article, ventes = [], annonces = [], maintenant = Date.now()) {
  const a = article || {};
  const ma = modeleSur(a.marque || '', [a.titre, a.marque, a.modele].filter(Boolean).join(' '));
  const bk = cleMarque(a.marque || '');
  const brut = [
    ...(Array.isArray(ventes) ? ventes : []).map((v) => ({ v, quoi: 'vente', t: Number(v && v.ts) || 0 })),
    ...(Array.isArray(annonces) ? annonces : []).map((v) => ({ v, quoi: 'annonce', t: Date.parse((v && (v.publieAt || v.at)) || '') || 0 })),
  ].filter((x) => x.v && num(x.v.prix) > 0 && num(x.v.prix) <= 5000);
  const memeModele = ma ? brut.filter((x) => { const m = modeleSur(x.v.marque || '', x.v.titre || ''); return m && m.cle === ma.cle; }) : [];
  const memeMarque = bk ? brut.filter((x) => cleMarque(x.v.marque || '') === bk) : [];
  const choisis = memeModele.length ? memeModele : memeMarque;
  const niveau = memeModele.length ? 'modele' : memeMarque.length ? 'marque' : null;
  const l = choisis.slice().sort((x, y) => y.t - x.t).slice(0, PRIX_IA_LIGNES).map((x) => ({
    quoi: x.quoi, prix: Math.round(num(x.v.prix)), etat: court(x.v.etat, 24), taille: court(x.v.taille, 10),
    ageJ: x.t > 0 && maintenant >= x.t ? Math.round((maintenant - x.t) / 86400000) : null,
    jours: Number.isInteger(x.v.jours) && x.v.jours >= 0 ? x.v.jours : null,
  }));
  return { niveau, l };
}

// LE CALCUL EN CODE (zéro jeton) : médiane, 25e–75e centile, délai de vente moyen des VENTES. null si aucun comparable.
export function statsComparables(l) {
  const p = (Array.isArray(l) ? l : []).map((x) => x.prix).filter((x) => x > 0);
  if (!p.length) return null;
  const j = l.filter((x) => x.quoi === 'vente' && Number.isInteger(x.jours)).map((x) => x.jours);
  return { n: p.length, nVentes: l.filter((x) => x.quoi === 'vente').length, mediane: Math.round(quantile(p, 0.5)), min: Math.round(quantile(p, 0.25)), max: Math.round(quantile(p, 0.75)),
    joursMoyen: j.length ? Math.round(j.reduce((s, x) => s + x, 0) / j.length) : null };
}

// LA DEMANDE, COMPACTE : l'article sur une ligne, puis une ligne par comparable, puis le calcul. Bornée à PRIX_IA_CARACTERES.
export function textePrixIA(article, comp, stats) {
  const a = article || {};
  const lignes = ['Article : ' + [court(a.marque, 40), court(a.modele, 60), a.taille ? 'taille ' + court(a.taille, 12) : '', court(a.etat, 30), a.categorie ? court(a.categorie, 60) : '',
    a.defauts ? 'défauts : ' + court(a.defauts, 120) : ''].filter(Boolean).join(' · ')];
  const l = comp && Array.isArray(comp.l) ? comp.l : [];
  if (l.length) {
    lignes.push('Comparables du vendeur (' + (comp.niveau === 'modele' ? 'même modèle' : 'même marque') + ') :');
    for (const x of l) lignes.push('- ' + [x.quoi === 'vente' ? 'vendu' : 'en ligne', x.prix + ' €', x.etat, x.taille ? 't. ' + x.taille : '', x.ageJ != null ? 'il y a ' + x.ageJ + ' j' : '', x.jours != null ? 'parti en ' + x.jours + ' j' : ''].filter(Boolean).join(' · '));
  } else lignes.push('Comparables du vendeur : aucun.');
  if (stats) lignes.push('Calcul : médiane ' + stats.mediane + ' €, fourchette ' + stats.min + '–' + stats.max + ' € sur ' + stats.n + (stats.joursMoyen != null ? ', vendus en ' + stats.joursMoyen + ' j en moyenne' : '') + '.');
  return lignes.join('\n').slice(0, PRIX_IA_CARACTERES);
}

// Le schéma de sortie (vérifié par le serveur, `schemaAccepte`).
export const SCHEMA_PRIX_IA = Object.freeze({
  type: 'object',
  properties: {
    prix: { type: 'integer', minimum: 0, maximum: 5000 },
    min: { type: 'integer', minimum: 0, maximum: 5000 },
    max: { type: 'integer', minimum: 0, maximum: 5000 },
    confiance: { type: 'string', enum: [...CONFIANCES] },
    raison: { type: 'string', maxLength: 120 },
  },
  required: ['prix', 'min', 'max', 'confiance', 'raison'],
});

// La raison : 15 mots au plus, une ligne, sans lien.
export function raisonCourte(t) {
  const s = court(t, 200).replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
  return s.split(' ').filter(Boolean).slice(0, PRIX_IA_MOTS).join(' ');
}

// LA SORTIE VÉRIFIÉE. `o` : l'objet rendu par l'IA ; `plancher` : SON prix minimum (euros) ou null ; `nComparables`.
// Rend null (« pas su » : rien n'est proposé) ou { prix, min, max, confiance, raison, source: 'ia', aVerifier, autonome, plancher, n }.
export function validerPrixIA(o, { plancher = null, nComparables = 0 } = {}) {
  if (!o || typeof o !== 'object') return null;
  const p0 = num(o.prix);
  if (p0 == null || !(p0 >= 1) || p0 > 5000) return null;      // 0 = « pas sûr » : aucun prix, jamais 0 €
  let prix = arrondiVinted(p0);
  let min = num(o.min), max = num(o.max);
  min = min != null && min >= 1 && min <= prix ? Math.round(min) : prix;
  max = max != null && max >= prix && max <= 5000 ? Math.round(max) : prix;
  const pl = plancherPrix({ prixMini: plancher });
  if (pl != null && prix < pl) prix = arrondiHaut(pl);         // JAMAIS sous SON plancher
  if (pl != null && min < pl) min = Math.min(prix, arrondiHaut(pl));
  if (max < prix) max = prix;
  const n = Number.isInteger(nComparables) && nComparables > 0 ? nComparables : 0;
  let confiance = CONFIANCES.includes(o.confiance) ? o.confiance : 'faible';
  if (n === 0) confiance = 'faible';                            // rien ne l'étaye ⇒ faible, toujours
  else if (n < 3 && confiance === 'forte') confiance = 'moyenne';
  return { prix, min, max, confiance, raison: raisonCourte(o.raison), source: 'ia', aVerifier: true, autonome: false, plancher: pl, n };
}

// LE CACHE : la même entrée ⇒ la même réponse, aucun nouvel appel. Clé = empreinte de la demande (FNV-1a 32 bits).
export function cleCachePrix(texte) {
  let h = 0x811c9dc5; const s = String(texte || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'p' + h.toString(36) + s.length.toString(36);
}
export function lireCachePrix(cache, cle, maintenant = Date.now()) {
  const e = cache && typeof cache === 'object' && cache.v === 1 && cache.e && typeof cache.e === 'object' ? cache.e[cle] : null;
  return e && e.o && typeof e.o === 'object' && Number(e.at) > 0 && maintenant - Number(e.at) < CACHE_JOURS * 86400000 ? e.o : null;
}
export function noterCachePrix(cache, cle, o, maintenant = Date.now()) {
  const e0 = cache && typeof cache === 'object' && cache.v === 1 && cache.e && typeof cache.e === 'object' ? cache.e : {};
  const l = Object.entries(e0).filter(([k, x]) => k !== cle && x && maintenant - Number(x.at) < CACHE_JOURS * 86400000).sort((a, b) => Number(b[1].at) - Number(a[1].at)).slice(0, CACHE_MAX - 1);
  return { v: 1, e: Object.fromEntries([[cle, { at: maintenant, o }], ...l]) };
}

// L'ESTIMATION. `demander({ texte, schema })` ⇒ le texte JSON rendu par l'IA (rejette sur un refus) ; `cache` / `ecrireCache`
// facultatifs. Rend { estimation, stats, comparables, depuisCache } — `estimation` null = pas su (le champ reste vide).
export async function estimerPrixIA({ article, ventes = [], annonces = [], prixMini = null, demander, cache = null, ecrireCache = null, maintenant = Date.now() } = {}) {
  const comp = comparablesPrixIA(article, ventes, annonces, maintenant);
  const stats = statsComparables(comp.l);
  const texte = textePrixIA(article, comp, stats);
  const cle = cleCachePrix(texte);
  const base = { stats, comparables: comp.l.length, niveau: comp.niveau };
  const enCache = lireCachePrix(cache, cle, maintenant);
  if (enCache) return { ...base, estimation: validerPrixIA(enCache, { plancher: prixMini, nComparables: comp.l.length }), depuisCache: true };
  if (typeof demander !== 'function') return { ...base, estimation: null, depuisCache: false };
  let o = null;
  try { const t = await demander({ texte, schema: SCHEMA_PRIX_IA }); o = typeof t === 'string' ? JSON.parse(t) : t; } catch (_) { o = null; }
  const estimation = validerPrixIA(o, { plancher: prixMini, nComparables: comp.l.length });
  if (estimation && typeof ecrireCache === 'function') { try { ecrireCache(noterCachePrix(cache, cle, o, maintenant)); } catch (_) {} }
  return { ...base, estimation, depuisCache: false };
}

// SES annonces en ligne déjà lues par VRM (ses fiches publiées, pas vendues) — aucune requête.
export function annoncesPourPrix(load, vendus = new Set(), cle = (x) => String(x == null ? '' : x).trim().toUpperCase()) {
  let fiches = {}; try { fiches = load('vrm_fiches_neuves', {}) || {}; } catch (_) { fiches = {}; }
  const out = [];
  for (const f of Object.values(fiches)) {
    if (!f || !(num(f.prix) > 0) || !f.publieAt || (f.numero != null && vendus.has(cle(f.numero)))) continue;
    out.push({ prix: num(f.prix), marque: f.marque || '', titre: String(f.titre || ''), etat: f.etat || '', taille: f.taille || '', publieAt: f.publieAt });
  }
  return out;
}

// ── LA CONFIRMATION JUSTE AVANT DE PUBLIER ──────────────────────────────────────────────────────────────────────────
// `prixActuel` : le prix du champ ; `touche` : c'est LUI qui l'a tapé ; `oui` : le prix sur lequel il a touché « Publier » ;
// `poseSeul` : `prixPoseSeulPermis(...)` (SON « Ne plus te demander » du 23 déc., ventes ou marge SEULEMENT — jamais une
// estimation de l'IA, src/publier/prixAccord.js). Rend { etat: 'sansPrix' | 'sien' | 'accorde' | 'poseSeul' | 'demander' }.
const memePrix = (a, b) => { const x = num(a), y = num(b); return x != null && y != null && Math.abs(x - y) < 0.005; };
export function confirmationPrix({ prixActuel = null, touche = false, oui = null, poseSeul = false, source = null } = {}) {
  const p = num(prixActuel);
  if (p == null || !(p > 0)) return { etat: 'sansPrix' };
  if (touche === true) return { etat: 'sien', prix: p };
  if (oui != null && memePrix(oui, p)) return { etat: 'accorde', prix: p };
  if (poseSeul === true && source !== 'ia') return { etat: 'poseSeul', prix: p };
  return { etat: 'demander', prix: p };
}
// Publier n'est permis que si le prix est le sien, confirmé sur CE prix, ou posé seul par SON réglage (jamais une estimation).
export const publicationPermise = (c) => !!(c && (c.etat === 'sien' || c.etat === 'accorde' || c.etat === 'poseSeul'));
