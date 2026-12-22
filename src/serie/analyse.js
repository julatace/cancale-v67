// « PUBLIER EN SÉRIE » — L'ANALYSE D'UN ARTICLE (21 déc. 2026, publier-serie). La MÊME règle que « Nouvel article »
// (src/enAttente/EnAttente.jsx `lancerAnalyse`) : l'IA du navigateur (Chrome d'ordinateur avec le modèle, src/atelier/iaFiche.js)
// lit la couverture ; partout ailleurs (iPhone compris) les règles (la couleur lue, SES habitudes). Aucune clé, aucun serveur.
// La catégorie proposée n'est gardée que si elle est un VRAI nœud de l'arbre de Vinted lu (src/publier/categorieIA.js).
// Rend { mode: 'ia' | 'regles', champs: { … }, marques: { [champ]: 'sur' | 'verifier' }, dit }.
import { propositions, habitudes, ORDRE_ANALYSE, couleurDominante, titreRegle } from '../enAttente/remplirFiche.js';
import { chargerImage } from '../studioDetourage.js';

// (22 déc., revue) LA porte unique (src/publier/moteurIA.js) : 'ia' quand Chrome est PRÊT ou l'IA en ligne active (téléphone
// compris pour un abonné) ; sinon les règles. Rend aussi le moteur (pour la phrase « marche sur Chrome pour ordinateur »).
export async function modeAnalyse() {
  try { const { moteurIA } = await import('../publier/moteurIA.js'); const m = await moteurIA();
    return m.api ? 'ia' : 'regles'; } catch (_) { return 'regles'; }   // 'telecharger' : sous SON geste « Analyser »
}
export async function moteurAnalyse(article) {
  try { const { moteurIA } = await import('../publier/moteurIA.js'); return await moteurIA({ article }); } catch (_) { return { moteur: 'regles', api: null, image: false, abonne: false }; }
}

async function couleurDe(src) {
  try { const im = await chargerImage(src); const w = 64, h = Math.max(8, Math.round((64 * im.naturalHeight) / Math.max(1, im.naturalWidth)));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    return couleurDominante(x.getImageData(0, 0, w, h).data, w, h); } catch (_) { return null; }
}

// `couverture` : la data URL de la 1re photo (l'ORIGINALE : l'IA lit la vraie photo) ; `fiches` : SES fiches ; `feuilles` : l'arbre lu.
export async function analyserArticle({ couverture, mode, fiches = [], feuilles = null, surChamp = null, surEtape = null, M = null, article = '' }) {
  let ia = null, dit = '', tout = null;
  const exemples = fiches.map((f) => f && f.description).filter((x) => typeof x === 'string' && x.trim().length > 20).slice(-3);
  if (mode === 'ia' && couverture) {
    try { const m = await import('../atelier/iaFiche.js'); const blob = await (await fetch(couverture)).blob();
      const mo = await moteurAnalyse(article || couverture.slice(-40));
      const r = mo.api ? await m.remplirFiche({ images: [blob], exemples, api: mo.api, imageIci: mo.image }) : { ok: false }; if (r && r.ok && r.image) ia = r.fiche; else dit = 'pas-lu';
      // (22 déc.) L'IA de Chrome CHOISIT dans les listes de Vinted (catégorie jusqu'à la feuille, marque, attributs) — 30 s au plus
      // par article : la série n'attend jamais un article (src/publier/iaPublier.js).
      if (ia) { try { const L = await import('../publier/iaPublierLecture.js'); tout = await L.iaToutRemplirIci({ images: [blob], image: mo.image, api: mo.api, fiche: ia, delaiMs: 30000, surEtape: surEtape || null }); } catch (_) { tout = null; } }
    } catch (_) { dit = 'pas-lu'; }
  }
  const couleur = couverture ? await couleurDe(couverture) : null;
  let props = propositions({ ia, couleur, hab: habitudes(fiches), feuilles });
  let choixVinted = null;
  if (tout) { const { fusionnerIA } = await import('../publier/iaPublier.js'); const f = fusionnerIA(props, tout, {}, titreRegle); props = f.props; if (Object.keys(f.choixVinted).length) choixVinted = f.choixVinted; }
  // (22 déc., annonce-complete) L'ANNONCE COMPLÈTE : chaque valeur DANS le catalogue de Vinted (sinon retirée), le titre au format
  // Vinted, la description courte et fidèle (l'IA du navigateur la réécrit seulement si le contrôle n'y trouve rien d'inventé).
  try { const L = await import('../publier/annonceLecture.js'); const ann = await L.annonceComplete({ M, props, saisi: {}, feuilles, ia: !!ia, article });
    const garde = {}; for (const k of Object.keys(props)) if (!['marque', 'etat', 'couleur', 'couleur2', 'matiere', 'categorie', 'taille', 'titre', 'description', 'defauts', 'details', 'motsCles', 'marqueAConfirmer'].includes(k)) garde[k] = props[k];
    props = { ...garde, ...ann }; } catch (_) {}
  const champs = {}, marques = {};
  for (const k of ORDRE_ANALYSE) {
    if (!props[k]) continue;
    champs[k] = props[k].valeur; marques[k] = props[k].sur ? 'sur' : 'verifier';
    if (k === 'categorie' && props.categorie.catalogId) champs.catalogId = props.categorie.catalogId;
    if (surChamp) surChamp(k, props[k]);   // la VRAIE progression : un champ montré quand il est LU
  }
  // (22 déc., annonce-complete) Le PRIX reste le sien : jamais posé ici (au plus la fourchette « vu sur VRM » à l'écran du prix).
  if (props.defauts && !champs.defauts) { champs.defauts = props.defauts.valeur; marques.defauts = 'verifier'; }
  // (22 déc.) Les détails vus (pour les mots-clés) et la marque peu sûre (« Marque à confirmer ? », jamais posée).
  if (props.details) champs.details = props.details.valeur;
  const marqueAConfirmer = props.marqueAConfirmer ? props.marqueAConfirmer.valeur : '';
  if (choixVinted) champs.choixVinted = choixVinted;
  return { mode: ia ? 'ia' : 'regles', champs, marques, dit, descPar: props.description ? props.description.par : '', marqueAConfirmer };
}
