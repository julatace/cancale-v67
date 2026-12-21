// « PUBLIER EN SÉRIE » — L'ANALYSE D'UN ARTICLE (21 déc. 2026, publier-serie). La MÊME règle que « Nouvel article »
// (src/enAttente/EnAttente.jsx `lancerAnalyse`) : l'IA du navigateur (Chrome d'ordinateur avec le modèle, src/atelier/iaFiche.js)
// lit la couverture ; partout ailleurs (iPhone compris) les règles (la couleur lue, SES habitudes). Aucune clé, aucun serveur.
// La catégorie proposée n'est gardée que si elle est un VRAI nœud de l'arbre de Vinted lu (src/publier/categorieIA.js).
// Rend { mode: 'ia' | 'regles', champs: { … }, marques: { [champ]: 'sur' | 'verifier' }, dit }.
import { propositions, habitudes, ORDRE_ANALYSE, couleurDominante, titreRegle, descriptionRegle } from '../enAttente/remplirFiche.js';
import { chargerImage } from '../studioDetourage.js';
import { prixPropose } from '../enAttente/prixPropose.js';

export async function modeAnalyse() {
  try { const m = await import('../atelier/iaFiche.js'); if (m.appareilMobile()) return 'regles'; return (await m.etatIA()) !== 'absente' ? 'ia' : 'regles'; } catch (_) { return 'regles'; }
}

async function couleurDe(src) {
  try { const im = await chargerImage(src); const w = 64, h = Math.max(8, Math.round((64 * im.naturalHeight) / Math.max(1, im.naturalWidth)));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    return couleurDominante(x.getImageData(0, 0, w, h).data, w, h); } catch (_) { return null; }
}

// `couverture` : la data URL de la 1re photo (l'ORIGINALE : l'IA lit la vraie photo) ; `fiches` : SES fiches ; `feuilles` : l'arbre lu.
export async function analyserArticle({ couverture, mode, fiches = [], feuilles = null, surChamp = null }) {
  let ia = null, dit = '';
  const exemples = fiches.map((f) => f && f.description).filter((x) => typeof x === 'string' && x.trim().length > 20).slice(-3);
  if (mode === 'ia' && couverture) {
    try { const m = await import('../atelier/iaFiche.js'); const blob = await (await fetch(couverture)).blob();
      const r = await m.remplirFiche({ images: [blob], exemples }); if (r && r.ok && r.image) ia = r.fiche; else dit = 'pas-lu'; } catch (_) { dit = 'pas-lu'; }
  }
  const couleur = couverture ? await couleurDe(couverture) : null;
  const props = propositions({ ia, couleur, hab: habitudes(fiches), feuilles });
  const champs = {}, marques = {};
  for (const k of ORDRE_ANALYSE) {
    if (!props[k]) continue;
    champs[k] = props[k].valeur; marques[k] = props[k].sur ? 'sur' : 'verifier';
    if (k === 'categorie' && props.categorie.catalogId) champs.catalogId = props.categorie.catalogId;
    if (surChamp) surChamp(k, props[k]);   // la VRAIE progression : un champ montré quand il est LU
  }
  // Le prix : la médiane de SES articles du même modèle (au moins deux), toujours « à vérifier » — jamais deviné autrement.
  { const pp = prixPropose(fiches, { marque: champs.marque, modele: champs.modele }); if (pp && pp.prix > 0) { champs.prix = String(pp.prix); marques.prix = 'verifier'; } }
  if (!champs.titre) { const t = titreRegle(champs); if (t) { champs.titre = t; marques.titre = 'verifier'; } }
  if (!champs.description) { const d = descriptionRegle(champs); if (d) { champs.description = d; marques.description = 'verifier'; } }
  return { mode: ia ? 'ia' : 'regles', champs, marques, dit };
}
