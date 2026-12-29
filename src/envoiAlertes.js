// ════════════════════════════════════════════════════════════════════════════
//  DEUX ALERTES SUR LA LIGNE D'UN ENVOI (24 déc. 2026, propositions 102 et 103)
// ════════════════════════════════════════════════════════════════════════════
//  102 — UNE JUMELLE EST PRÉSENTE : la vente à envoyer porte le N°124, et le stock garde une autre annonce du MÊME modèle
//        et de la MÊME taille (N°87). « Même avec 50 articles identiques, tu ne dois pas pouvoir te tromper » (§2.4) : au
//        moment d'emballer, la ligne le dit (« Identique à N°87 : vérifie le N° du carton »).
//        C'est une RESSEMBLANCE (§5 : une proposition peut l'utiliser) — une INFORMATION, jamais une liaison : rien n'est
//        relié, rien n'est écrit, aucun N° ne change. Règle : `memeModele` (src/dejaEnStock.js : même marque, même modèle
//        reconnu ou un mot de modèle commun) ET la taille LUE des DEUX côtés et égale (inconnue d'un côté ⇒ rien : un doute
//        n'est pas une jumelle) ET deux N° CONNUS et différents (le N° de la vente inconnu ⇒ rien : on ne pourrait pas exclure
//        l'annonce vendue elle-même).
//  103 — MÊME ACHETEUR, DEUX VENTES SÉPARÉES : deux transactions = deux bordereaux. Mises dans UN carton, une seule est
//        flashée au dépôt et l'autre est annulée faute de dépôt. La ligne le dit (« Même acheteur : 1 colis par bordereau »).
//        L'acheteur est une IDENTITÉ : son pseudo sur CE site et CE compte vendeur (jamais un nom approché) ; un pseudo vide
//        ne regroupe rien. Une vente EN LOT (une transaction, plusieurs articles) est UNE vente : elle n'est pas concernée.
//  Module PUR : scripts/audit-propositions-101.cjs l'EXÉCUTE (avec la vraie règle `memeModele`).
// ════════════════════════════════════════════════════════════════════════════
import { memeModele } from './dejaEnStock.js';
import { tailleNorm, tailleDuTitre } from './suggestionsAchat.js';

const str = (v) => String(v == null ? '' : v).trim();
const tailleDe = (x) => (x && x.taille ? tailleNorm(x.taille) : '') || tailleDuTitre((x && x.titre) || '');
export const JUMELLES_MAX = 3;

// 102. `vente` : { num, titre, marque?, taille? } · `stock` : les annonces PRÉSENTES [{ id, num, titre, marque?, taille? }].
// `cleNum` : la clé d'un N° de l'app (« 007 » = « 7 »). Rend les N° des jumelles (triés, sans doublon), [] si aucune.
export function jumellesEnvoi(vente, stock, { marqueDe, modeleDe = null, couleursDe = null, cleNum = (x) => str(x).toUpperCase() } = {}) {
  if (!vente || typeof marqueDe !== 'function' || !Array.isArray(stock)) return [];
  return jumellesDansIndex(vente, indexStockJumelles(stock, cleNum), { marqueDe, modeleDe, couleursDe, cleNum });
}
// (28 déc., vitesse-ventes) LE STOCK RANGÉ PAR TAILLE, une fois pour toutes les rangées (avant : chaque rangée relisait tout le stock,
// N rangées × 600 annonces). Les mêmes annonces que la boucle d'avant, dans le MÊME ordre (celui du stock) : une annonce sans N°,
// sans clé ou sans taille lue n'entre dans aucun tiroir (elle était écartée de la même façon). Même règle, même résultat.
export function indexStockJumelles(stock, cleNum = (x) => str(x).toUpperCase()) {
  const parTaille = new Map();
  for (const s of Array.isArray(stock) ? stock : []) {
    if (!s || !str(s.num)) continue;
    const kS = cleNum(s.num); if (!kS) continue;
    const tS = tailleDe(s); if (!tS) continue;
    const L = parTaille.get(tS); const e = { s, kS };
    if (L) L.push(e); else parTaille.set(tS, [e]);
  }
  return parTaille;
}
function jumellesDansIndex(vente, parTaille, { marqueDe, modeleDe = null, couleursDe = null, cleNum = (x) => str(x).toUpperCase() } = {}) {
  if (!vente || typeof marqueDe !== 'function' || !(parTaille instanceof Map)) return [];
  const kV = str(vente.num) ? cleNum(vente.num) : '';
  const tV = tailleDe(vente);
  if (!kV || !tV) return [];
  const out = new Map();
  for (const { s, kS } of parTaille.get(tV) || []) {
    if (kS === kV || out.has(kS)) continue;
    if (!memeModele(vente, s, { marqueDe, modeleDe, couleursDe })) continue;
    out.set(kS, str(s.num));
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
}

// 103. `rangs` : les rangées « à envoyer » ({ cle, site, tx, compte, compteCle, acheteur, depose }). Rend une Map
// cle → nombre de ventes séparées du même acheteur (2 ou plus), seulement pour les rangées concernées.
export function memeAcheteurEnvois(rangs) {
  const groupes = new Map();
  for (const r of Array.isArray(rangs) ? rangs : []) {
    if (!r || r.depose || !str(r.cle)) continue;
    const qui = str(r.acheteur).toLowerCase();
    const compte = str(r.compteCle) || str(r.compte);
    if (!qui || !compte) continue;
    const k = [str(r.site) || 'vinted', compte, qui].join('|');
    const g = groupes.get(k) || new Map();
    // Une vente = SA transaction (sinon sa clé) : deux rangées de la même transaction ne font pas deux ventes.
    g.set(str(r.tx) || str(r.cle), (g.get(str(r.tx) || str(r.cle)) || []).concat(str(r.cle)));
    groupes.set(k, g);
  }
  const out = new Map();
  for (const g of groupes.values()) {
    if (g.size < 2) continue;
    for (const cles of g.values()) for (const c of cles) out.set(c, g.size);
  }
  return out;
}

// Les deux alertes posées sur les rangées (un NOUVEAU tableau ; une rangée sans alerte est rendue telle quelle).
// `textes` : { jumelle(nums, plus), memeAcheteur(n) } — les phrases de l'écran (tr), jamais ici.
export function avecAlertesEnvoi(rangs, { stock = null, marqueDe, modeleDe = null, couleursDe = null, cleNum, textes = {} } = {}) {
  const L = Array.isArray(rangs) ? rangs : [];
  const meme = memeAcheteurEnvois(L);
  const parTaille = Array.isArray(stock) && typeof marqueDe === 'function' ? indexStockJumelles(stock, cleNum || ((x) => str(x).toUpperCase())) : null;   // une fois pour toutes les rangées
  return L.map((r) => {
    if (!r) return r;
    const jum = parTaille && !r.depose ? jumellesDansIndex(r, parTaille, { marqueDe, modeleDe, couleursDe, cleNum: cleNum || undefined }) : [];
    const n = meme.get(str(r.cle)) || 0;
    if (!jum.length && !n) return r;
    const notes = (Array.isArray(r.notes) ? r.notes : []).slice();
    const vus = jum.slice(0, JUMELLES_MAX), plus = jum.length - vus.length;
    if (jum.length && typeof textes.jumelle === 'function') notes.push({ cle: 'jumelle', texte: textes.jumelle(vus, plus) });
    if (n && typeof textes.memeAcheteur === 'function') notes.push({ cle: 'meme-acheteur', texte: textes.memeAcheteur(n) });
    return { ...r, jumelles: jum, memeAcheteur: n || 0, notes };
  });
}
