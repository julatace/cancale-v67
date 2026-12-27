// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » DANS L'EXTENSION — L'IA REMPLIT UN ARTICLE (26 déc. 2026). Les MÊMES règles que l'app, empaquetées par
//  scripts/recopier-vrac-extension.cjs dans vrm-vrac-ia.js (jamais réécrites) : lire la photo (src/atelier/iaFiche.js), choisir dans
//  les listes de Vinted (src/publier/iaPublier.js), le titre et la description (src/publier/annonceVinted.js) ; ou UNE requête à
//  l'IA en ligne (src/publier/annonceEnLigne.js). Ici aucun compteur ni porte : le fond a pris la place au SERVEUR avant.
//  Tout ce qui sort est une PROPOSITION : `sur` dit les champs sûrs, le reste est « à vérifier » ; le PRIX n'est jamais rempli.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { remplirFiche, lectureImage } from '../../atelier/iaFiche.js';
import { apiModele } from '../../iaNavigateur.js';
import { iaToutRemplir, fusionnerIA } from '../../publier/iaPublier.js';
import { annonceEnLigneIci } from '../../publier/annonceEnLigne.js';
import { proposerAnnonce, titreVinted } from '../../publier/annonceVinted.js';
import { propositions } from '../../enAttente/remplirFiche.js';
import { lireEtatIA } from '../../publier/etatChoisi.js';
import { arbreVinted, feuillesArbre } from '../../publier/arbres.js';

// moteur : 'chrome' | 'en-ligne' ; images : [Blob] (la couverture d'abord) ; catalogue : `{ catalogs: [...] }` capté ; marques :
// { id: nom } ; couleurs : { id: nom } ; champsDe(id) ⇒ { champs } ; enLigne : fetcher de la route (réponse JSON).
export async function remplirVrac({ moteur, images = [], brouillon = '', catalogue = null, marques = null, couleurs = null, champsDe = null, enLigne = null, api = null, etatIA: choix = null } = {}) {
  const etatIA = lireEtatIA(choix), etatMode = etatIA.mode;   // (27 déc.) SON choix sur l'état (src/publier/etatChoisi.js)
  const l = images.filter(Boolean); if (!l.length) return { ok: false, code: 'photos' };
  let arbre = null, feuilles = null;
  try { arbre = catalogue ? arbreVinted(catalogue) : null; feuilles = arbre ? feuillesArbre(arbre).map((f) => ({ id: String(f.id), chemin: f.noms ? f.noms.join(' > ') : f.chemin })) : null; } catch (_) { arbre = null; feuilles = null; }
  let ia = null, tout = null, desc = null, defauts = [];
  if (moteur === 'en-ligne') {
    const r = await annonceEnLigneIci({ images: l, brouillon, feuilles, marquesSiennes: [], fetcher: enLigne, entetes: () => ({}), etatMode });
    if (!r) return { ok: false, code: 'muette' };
    ia = r.ia; desc = r.descriptionIA; defauts = ia.defautsVus || [];
  } else {
    const A = api || apiModele(globalThis);   // `api` : celle du document hors écran, la place déjà prise au SERVEUR ; sinon la porte de l'offre
    if (!A || !(await lectureImage({ api: A }))) return { ok: false, code: 'image' };
    const r = await remplirFiche({ images: l.slice(0, 3), api: A, imageIci: true, etatMode });
    if (!r || !r.ok || !r.image) return { ok: false, code: 'muette' };
    ia = r.fiche; defauts = Array.isArray(ia.defautsVus) ? ia.defautsVus : [];
    tout = await iaToutRemplir({ api: A, images: [l[0]], image: true, fiche: ia, saisi: {}, arbre, marques, couleurs, champsDe, delaiMs: 45000 });
  }
  let props = propositions({ ia, feuilles }), choixVinted = null;
  if (tout) { const f = fusionnerIA(props, tout, {}, titreVinted); props = f.props; if (Object.keys(f.choixVinted).length) choixVinted = f.choixVinted; }
  const a = proposerAnnonce({ props, saisi: {}, ctx: feuilles ? { feuilles } : null, descriptionIA: desc, defautsVus: defauts, etatIA });
  const champs = {}, sur = {};
  const val = (k) => (a[k] && a[k].valeur ? String(a[k].valeur) : '');
  for (const k of ['titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'modele']) if (val(k)) { champs[k] = val(k); sur[k] = a[k].sur === true; }
  if (!champs.marque && a.marqueAConfirmer) { champs.marque = String(a.marqueAConfirmer.valeur); sur.marque = false; }   // proposée, « à vérifier »
  if (a.categorie && a.categorie.catalogId) champs.catalogId = String(a.categorie.catalogId);
  const coul = [val('couleur'), val('couleur2')].filter(Boolean); if (coul.length) { champs.couleurs = coul; sur.couleurs = !!a.couleur.sur; }
  if (val('matiere')) { champs.matieres = [val('matiere')]; sur.matieres = !!a.matiere.sur; }
  if (choixVinted) champs.choixVinted = choixVinted;
  // Ce que l'IA a VU, à part : proposé sur l'article (« Écrire » / « Ignorer »), jamais dans la description ; et l'état LU, s'il change d'avis.
  return { ok: true, champs, sur, defautsVus: defauts.map((d) => ({ id: d.id, type: d.type, phrase: d.phrase, photo: d.photo, statut: 'propose' })), etatLu: ia.etat ? String(ia.etat.valeur || '') : '' };
}
