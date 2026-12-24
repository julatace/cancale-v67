// ════════════════════════════════════════════════════════════════════════
//  LE PRIX PAR L'IA, CÔTÉ APP (24 déc. 2026, lot ia-prix-propose) — la partie qui appelle (la règle est src/publier/prixIA.js).
//  UNE demande `sorte: 'prix'` à l'IA en ligne (la porte de l'offre est celle du serveur : 19,99 €, ou les 10 annonces offertes à
//  9,99 €), seulement quand l'IA en ligne est permise (`enLigne === 'credit'`) ; sinon rien (la règle de SES ventes reste).
//  Aucune requête vers Vinted ni eBay ; le cache (`vrm_prix_ia_cache`, local à l'appareil) évite de redemander la même chose.
// ════════════════════════════════════════════════════════════════════════
import { estimerPrixIA, annoncesPourPrix, CACHE_PRIX_IA } from './prixIA.js';
import { ventesPourPrix } from './annonceLecture.js';

const lireLocal = (k) => { try { const t = typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null; return t ? JSON.parse(t) : null; } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

// `M` : le contexte de l'app (load, cleNum) ; `article` : { marque, modele, taille, etat, categorie, defauts } ; `prixMini` ;
// `numero` / `brouillon` : l'identité (vérifiée par le serveur). Rend la sortie d'`estimerPrixIA`, ou null (pas d'IA en ligne ici).
export async function prixIAIci({ M, article, prixMini = null, numero = null, brouillon = null, fetcher } = {}) {
  let enLigne = null;
  try { const MI = await import('./moteurIA.js'); const mo = await MI.moteurIA({ sorte: 'annonce', numero }); enLigne = mo && mo.enLigne === 'credit' ? MI : null; } catch (_) { enLigne = null; }
  if (!enLigne) return null;
  const { apiEnLigne, identiteArticle } = await import('../iaEnLigne.js');
  const cleN = (M && M.cleNum) || ((x) => String(x == null ? '' : x).trim().toUpperCase());
  const ventes = M && typeof M.load === 'function' ? ventesPourPrix(M.load, cleN) : [];
  const vendus = new Set(ventes.map((v) => cleN(v.numero)));
  const annonces = M && typeof M.load === 'function' ? annoncesPourPrix(M.load, vendus, cleN) : [];
  const api = apiEnLigne({ sorte: 'prix', article: identiteArticle({ numero, brouillon }), fetcher, entetes: enLigne.entetesSession });
  const demander = async ({ texte, schema }) => { const s = await api.create(); return s.prompt(texte, { responseConstraint: schema }); };
  return estimerPrixIA({ article, ventes, annonces, prixMini, demander, cache: lireLocal(CACHE_PRIX_IA), ecrireCache: (c) => ecrireLocal(CACHE_PRIX_IA, c) });
}
