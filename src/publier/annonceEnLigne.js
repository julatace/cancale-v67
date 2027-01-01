// ════════════════════════════════════════════════════════════════════════════
//  L'ANNONCE PAR L'IA EN LIGNE, EN UNE REQUÊTE (22 déc. 2026, coût — demande de Julien)
//  Avant : la lecture de la photo, la descente de catégorie cran par cran, la marque, les attributs, la description = jusqu'à 8
//  requêtes (photo renvoyée à chacune). Maintenant : `genererAnnonce` (src/iaEnLigne.js) — UNE requête, ≤ 4 photos de 768 px, la
//  consigne courte du serveur, tout en JSON strict. Les règles de VRM font ENSUITE toutes les vérifications, sans IA : catalogue,
//  défaut inventé (filtre + carte « Garder »), marque (double lecture), prix (SES ventes). L'IA de Chrome garde son
//  fonctionnement (gratuit, plusieurs questions). Rend { ia, descriptionIA, motsIA } au format de src/atelier/iaFiche.js, ou null.
// ════════════════════════════════════════════════════════════════════════════
import { identiteArticle } from '../iaEnLigne.js';
import { genererAnnonce } from '../iaEnLigneAnnonce.js';
import { ETATS_VINTED, COULEURS_VINTED } from './annonceVinted.js';
import { MARQUES_CONNUES } from './listes.js';
import { categorieVersArbre, feuillesPossibles } from './categorieIA.js';

export function catalogueEnLigne({ feuilles = null, marquesSiennes = [], tailles = null } = {}) {
  const categories = Array.isArray(feuilles) ? feuilles.map((f) => (f && (f.chemin || f.noms && f.noms.join(' > '))) || '').filter(Boolean) : [];
  const marques = [...new Set([...marquesSiennes, ...MARQUES_CONNUES].map((m) => String(m || '').trim()).filter(Boolean))];
  return { categories, marques, tailles: Array.isArray(tailles) && tailles.length ? tailles : null, etats: [...ETATS_VINTED], couleurs: [...COULEURS_VINTED], matieres: null };
}

// La sortie validée ⇒ la forme de `remplirFiche` (src/atelier/iaFiche.js `validerFiche`) : { champ: { valeur, sur } }.
export function ficheDeAnnonce(a) {
  if (!a) return null;
  const v = (x) => ({ valeur: String(x || ''), sur: !!x });
  return { marque: v(a.marque), categorie: v(a.categorie), taille: v(a.taille), etat: v(a.etat), couleur: v(a.couleurs && a.couleurs[0]), couleur2: v(a.couleurs && a.couleurs[1]),
    matiere: v(a.matiere), modele: { valeur: '', sur: false }, description: v(a.description), defauts: { valeur: '', sur: false }, defautsVus: Array.isArray(a.defautsVus) ? a.defautsVus : [] };
}

export async function annonceEnLigneIci({ images = [], texte = '', numero = null, brouillon = null, feuilles = null, marquesSiennes = [], fetcher, entetes, etatMode = 'normal' } = {}) {
  const catalogue = catalogueEnLigne({ feuilles, marquesSiennes });
  // (1er janv. 2027, capture de Julien) Les listes de marques et de catégories sont trop longues pour partir : l'IA les DIT, et VRM les
  // rapporte à un vrai rayon de Vinted (une seule feuille possible, sinon rien) ; une marque hors liste se CONFIRME d'un toucher.
  const vraie = (x) => { const c = x && feuilles ? categorieVersArbre(feuilles, x) : null; return c ? { categorie: c.chemin, catalogId: c.id } : null; };
  const r = await genererAnnonce({ categoriesPossibles: (x) => (feuilles && x ? feuillesPossibles(feuilles, x) : []), article: identiteArticle({ numero, brouillon }), images, texte, catalogue, fetcher, entetes, etatMode });
  if (!r || !r.ok) return null;
  const a = r.annonce, ia = ficheDeAnnonce(a), lus = a.lus || {};
  if (!ia.categorie.valeur) { const c = vraie(lus.categorie); if (c) ia.categorie = { valeur: c.categorie, sur: false }; }
  if (!ia.marque.valeur && lus.marque) ia.marque = { valeur: lus.marque, sur: false };
  const completer = typeof r.completer === 'function' ? async (o) => {
    const x = await r.completer(o); if (!x) return x;
    const { lus: l2 = {}, ...out } = x, c = vraie(out.categorie || l2.categorie); delete out.categorie; if (c) Object.assign(out, c);
    return { ...out, ...(!out.marque && l2.marque ? { marqueAConfirmer: l2.marque } : {}) };
  } : null;
  // `manquants` : les champs obligatoires restés vides ; `completer({ dejaLa })` : LA 2e requête, sur SON toucher seulement.
  return { ia, descriptionIA: a.description ? { texte: a.description, par: 'ia', motsCles: a.motsCles || null } : null, motsIA: a.motsCles || null, annonce: a,
    manquants: (r.manquants || []).filter((k) => !(ia[k] && ia[k].valeur)), completer };
}
