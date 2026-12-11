// src/ebay/santeAnnonce.js
// ─────────────────────────────────────────────────────────────────────────────
// (9 déc., lot ebay-photos-sante) LA SANTÉ D'UNE ANNONCE eBAY : un score sur 100 et ses raisons,
// calculés sur des FAITS LUS chez eBay — jamais devinés. PUR : aucune lecture, aucun appel.
// Les faits (chacun : `etat` 'ok' · 'faible' · null = pas lu, et la valeur lue) :
//   photos       nombre de photos de l'annonce (GetItem, `detail.photos`) ; moins de 6 = faible ;
//   titre        longueur du titre sur les 80 signes qu'eBay permet ; moins de 60 = faible ;
//   aspects      caractéristiques demandées par eBay et absentes (Compliance ASPECTS_ADOPTION, lue par
//                la route `diagnostic` avec `sansComparables`) ; une seule manquante = faible ;
//   description  l'annonce a-t-elle un texte (GetItem, `detail.description`) ;
//   prix         le prix comparé à SES PROPRES ventes eBay dans la MÊME catégorie (catégorie connue par
//                l'identité de l'annonce vendue, jamais par le titre) ; au moins 3 ventes, sinon pas lu ;
//                au-dessus de 125 % de la médiane = faible. Jamais un « prix conseillé » (refusé le
//                11 oct.) : seul SON historique est cité, aucun prix n'est proposé ;
//   interet      observateurs (WatchCount) et vues sur 30 jours (Analytics), s'ils sont lus ; au moins
//                un observateur ou 10 vues = ok ; moins de 10 vues sans observateur = faible.
// Un fait PAS LU vaut « — » : il ne compte NI pour ni contre (le score ne porte que sur les faits lus,
// la couverture « n faits lus sur 6 » est rendue à côté). Aucun fait lu ⇒ score null.
// Chaque fait faible porte son geste (`geste`) : 'photos' (l'ordre et l'ajout des photos), 'texte'
// (titre, description), 'aspects' (les caractéristiques proposées par eBay), 'prix' (modifier le prix).
// ─────────────────────────────────────────────────────────────────────────────

export const PHOTOS_BIEN = 6;
export const TITRE_MAX = 80;
export const TITRE_BIEN = 60;
export const VENTES_MIN = 3;
export const ECART_VENTES = 1.25;
export const VUES_BIEN = 10;
export const POIDS = Object.freeze({ photos: 20, titre: 15, aspects: 25, description: 15, prix: 15, interet: 10 });
export const FAITS = Object.freeze(['photos', 'titre', 'aspects', 'description', 'prix', 'interet']);
const GESTE = Object.freeze({ photos: 'photos', titre: 'texte', aspects: 'aspects', description: 'texte', prix: 'prix', interet: 'photos' });

const nombre = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const texteSeul = (h) => String(h || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&amp;/g, ' ').replace(/\s+/g, ' ').trim();
const mediane = (l) => { const s = l.slice().sort((a, b) => a - b); const m = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; return Math.round(m * 100) / 100; };

export { ventesParCategorie } from './ventesCategorie.js';

// `it` l'annonce lue · `diag` la lecture `diagnostic` (undefined en cours · null pas su · objet) ·
// `trafic` la ligne du rapport de trafic de CETTE annonce (undefined · null pas su · objet) ·
// `ventes` SES prix de vente dans la catégorie de l'annonce (tableau, ou null pas su).
export function santeAnnonce({ it, diag, trafic, ventes } = {}) {
  const d = it && it.detail && typeof it.detail === 'object' ? it.detail : null;
  const f = {};
  // photos
  const nPh = d && Array.isArray(d.photos) ? d.photos.length : (diag && Number.isInteger(diag.photos) ? diag.photos : null);
  f.photos = nPh == null ? { etat: null, valeur: null } : { etat: nPh >= PHOTOS_BIEN ? 'ok' : 'faible', valeur: nPh };
  // titre
  const t = it && typeof it.title === 'string' && it.title.trim() ? it.title.trim() : '';
  f.titre = !t ? { etat: null, valeur: null } : { etat: t.length >= TITRE_BIEN ? 'ok' : 'faible', valeur: t.length };
  // caractéristiques demandées par eBay
  const p = diag && diag.conformiteLue !== false ? diag.propositions : null;
  f.aspects = diag === undefined ? { etat: null, valeur: undefined }
    : !p || !Array.isArray(p.manque) ? { etat: null, valeur: null }
      : { etat: p.manque.length ? 'faible' : 'ok', valeur: p.manque.length, manque: p.manque.slice(0, 15) };
  // description
  f.description = !d || !('description' in d) ? { etat: null, valeur: null } : (() => { const n = texteSeul(d.description).length; return { etat: n > 0 ? 'ok' : 'faible', valeur: n }; })();
  // prix comparé à SES ventes de la même catégorie
  const prix = it && (!it.currency || it.currency === 'EUR') ? nombre(it.price) : null;
  const vs = Array.isArray(ventes) ? ventes.filter((x) => Number.isFinite(x) && x > 0) : null;
  f.prix = prix == null || prix <= 0 || !vs || vs.length < VENTES_MIN ? { etat: null, valeur: null, n: vs ? vs.length : null }
    : (() => { const m = mediane(vs); return { etat: prix > m * ECART_VENTES ? 'faible' : 'ok', valeur: prix, mediane: m, n: vs.length }; })();
  // intérêt : observateurs et vues, s'ils sont lus
  const obs = it && Number.isInteger(it.observateurs) ? it.observateurs : null;
  const vues = trafic && Number.isFinite(trafic.vues) ? trafic.vues : null;
  f.interet = obs == null && vues == null ? { etat: null, valeur: null }
    : (obs != null && obs >= 1) || (vues != null && vues >= VUES_BIEN) ? { etat: 'ok', observateurs: obs, vues }
      : vues != null ? { etat: 'faible', observateurs: obs, vues } : { etat: null, observateurs: obs, vues };
  for (const k of FAITS) if (f[k].etat === 'faible') f[k].geste = GESTE[k];
  const lus = FAITS.filter((k) => f[k].etat);
  const sur = lus.reduce((s, k) => s + POIDS[k], 0);
  const gagne = lus.filter((k) => f[k].etat === 'ok').reduce((s, k) => s + POIDS[k], 0);
  return { score: sur ? Math.round((100 * gagne) / sur) : null, lus: lus.length, total: FAITS.length, faits: f, faibles: FAITS.filter((k) => f[k].etat === 'faible') };
}
