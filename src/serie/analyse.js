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
export async function moteurAnalyse(article, brouillon = null) {   // (24 déc.) `brouillon` : l'article en création (annonces offertes)
  try { const { moteurIA } = await import('../publier/moteurIA.js'); return await moteurIA({ numero: article || null, brouillon: brouillon || null }); } catch (_) { return { moteur: 'regles', api: null, image: false, abonne: false }; }
}

async function couleurDe(src) {
  try { const im = await chargerImage(src); const w = 64, h = Math.max(8, Math.round((64 * im.naturalHeight) / Math.max(1, im.naturalWidth)));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    return couleurDominante(x.getImageData(0, 0, w, h).data, w, h); } catch (_) { return null; }
}

// `couverture` : la data URL de la 1re photo (l'ORIGINALE : l'IA lit la vraie photo) ; `fiches` : SES fiches ; `feuilles` : l'arbre lu.
export async function analyserArticle({ couverture, photos = null, mode, fiches = [], feuilles = null, surChamp = null, surEtape = null, M = null, article = '', etatIA = null }) {
  const etatMode = (etatIA && etatIA.mode) || 'normal';   // (27 déc.) SON choix sur l'état (src/publier/etatChoisi.js)
  let ia = null, dit = '', tout = null;
  const exemples = fiches.map((f) => f && f.description).filter((x) => typeof x === 'string' && x.trim().length > 20).slice(-3);
  let descEnLigne = null;
  const mo0 = mode === 'ia' && couverture ? await moteurAnalyse(article || null) : null;
  if (mo0 && mo0.moteur === 'en-ligne') {
    // (22 déc., coût) L'IA EN LIGNE : UNE requête par article (src/publier/annonceEnLigne.js) ; les règles vérifient ensuite.
    try { const AE = await import('../publier/annonceEnLigne.js'); const MI = await import('../publier/moteurIA.js');
      const blobs = []; for (const src of (Array.isArray(photos) && photos.length ? photos : [couverture])) { try { blobs.push(await (await fetch(src)).blob()); } catch (_) {} }
      const r = await AE.annonceEnLigneIci({ images: blobs, numero: article || null, feuilles, marquesSiennes: fiches.map((f) => f && f.marque).filter(Boolean), entetes: MI.entetesSession, etatMode });
      if (r) { ia = r.ia; descEnLigne = r.descriptionIA; } else dit = 'pas-lu';
    } catch (_) { dit = 'pas-lu'; }
  } else if (mode === 'ia' && couverture) {
    try { const m = await import('../atelier/iaFiche.js'); const blob = await (await fetch(couverture)).blob();
      const mo = mo0 || await moteurAnalyse(article || null);
      const r = mo.api ? await m.remplirFiche({ images: [blob], exemples, api: mo.api, imageIci: mo.image, etatMode }) : { ok: false }; if (r && r.ok && r.image) ia = r.fiche; else dit = 'pas-lu';
      // (22 déc.) L'IA de Chrome CHOISIT dans les listes de Vinted (catégorie jusqu'à la feuille, marque, attributs) — 30 s au plus
      // par article : la série n'attend jamais un article (src/publier/iaPublier.js).
      if (ia) { try { const L = await import('../publier/iaPublierLecture.js'); tout = await L.iaToutRemplirIci({ images: [blob], image: mo.image, api: mo.api, fiche: ia, delaiMs: 30000, surEtape: surEtape || null }); } catch (_) { tout = null; } }
    } catch (_) { dit = 'pas-lu'; }
  }
  const couleur = couverture ? await couleurDe(couverture) : null;
  const etatLu = ia && ia.etat ? String(ia.etat.valeur || '') : '';   // ce que l'IA a LU : gardé, pour suivre SON choix s'il change d'avis
  let props = propositions({ ia, couleur, hab: habitudes(fiches), feuilles });
  let choixVinted = null;
  if (tout) { const { fusionnerIA } = await import('../publier/iaPublier.js'); const f = fusionnerIA(props, tout, {}, titreRegle); props = f.props; if (Object.keys(f.choixVinted).length) choixVinted = f.choixVinted; }
  // (22 déc., annonce-complete) L'ANNONCE COMPLÈTE : chaque valeur DANS le catalogue de Vinted (sinon retirée), le titre au format
  // Vinted, la description courte et fidèle (l'IA du navigateur la réécrit seulement si le contrôle n'y trouve rien d'inventé).
  try { const L = await import('../publier/annonceLecture.js'); const ann = await L.annonceComplete({ M, props, saisi: {}, feuilles, ia: !!ia, article, moteur: mo0, descriptionDonnee: descEnLigne, etatIA, defautsVus: ia && Array.isArray(ia.defautsVus) ? ia.defautsVus : null });
    const garde = {}; for (const k of Object.keys(props)) if (!['marque', 'etat', 'couleur', 'couleur2', 'matiere', 'categorie', 'taille', 'titre', 'description', 'defauts', 'details', 'motsCles', 'marqueAConfirmer'].includes(k)) garde[k] = props[k];
    props = { ...garde, ...ann }; } catch (_) {}
  // (22 déc.) LA DOUBLE LECTURE (src/publier/autonomie.js) : l'IA d'un côté, les règles de l'autre (texte de l'étiquette lu SUR
  // l'appareil, ses habitudes) ; un doute n'est JAMAIS posé, il devient la question de cet article (la série n'en fait remonter que lui).
  let plan = null, defautsVus = [], catProposees = [];
  try {
    const AU = await import('../publier/autonomie.js'); const LR = await import('../publier/lecturesRegles.js'); const LI = await import('../publier/listes.js');
    let texteEt = ''; if (couverture) { try { texteEt = await LR.lireTexteLocal([await (await fetch(couverture)).blob()]); } catch (_) { texteEt = ''; } }
    const rr = LR.lecturesRegles({ texte: texteEt, marques: [...LI.MARQUES_CONNUES] });
    const pr = propositions({ ia: null, couleur, hab: habitudes(fiches), feuilles });
    const val = (x) => (x && typeof x === 'object' ? String(x.valeur || '') : String(x || ''));
    const iaDe = (k) => (k === 'categorie' && tout && tout.categorie && Array.isArray(tout.categorie.noms) ? tout.categorie.noms.join(' > ') : k === 'marque' && tout && tout.marque ? val(tout.marque) : ia ? val(ia[k]) : '');
    defautsVus = ia && Array.isArray(ia.defautsVus) ? ia.defautsVus : [];
    // (1er janv.) SA catégorie habituelle n'est PAS une lecture de cette photo : elle confirme l'IA, elle ne la contredit pas (un
    // vendeur de baskets qui pose une robe se voyait demander « robe ou baskets ? »). L'étiquette lue passe d'abord.
    const catIa = iaDe('categorie'), hab = val(pr.categorie);
    const catRegles = rr.categorie.length ? [rr.categorie[0]] : hab && (!catIa || AU.concordent('categorie', catIa, hab)) ? [hab] : [];
    const dc = AU.doubleLecture('categorie', { ia: catIa, regles: catRegles }); catProposees = dc.doute ? dc.propositions : [];
    const pl0 = AU.planAnnonce({ lectures: { categorie: { ia: catIa, regles: catRegles }, marque: { ia: iaDe('marque'), regles: rr.marque }, taille: { ia: iaDe('taille'), regles: rr.taille } }, defauts: etatMode === 'toujours' ? [] : defautsVus });   // « Toujours » : un repère, jamais une question
    plan = pl0;
    // (2 janv. 2027, Julien : « ce n'est pas à moi de faire ça ») La catégorie n'est jamais une question : la feuille la plus proche, « à vérifier ».
    const K = await import('../publier/categorieSeuleApp.js'); const S = await import('../publier/categorieSeule.js'); const vq = (k) => (props[k] ? String(props[k].valeur || '') : '');
    const c1 = K.categorieSansQuestion({ plan: pl0, pose: props.categorie, dites: [catIa, ...catRegles, ...(rr.categorie || [])], feuilles: await K.feuillesPourChoisir(feuilles), passe: S.passeDesFiches(fiches),
      article: { titre: vq('titre'), marque: vq('marque'), modele: vq('modele'), taille: vq('taille'), description: vq('description') } });
    plan = c1.plan; if (c1.categorie) { props = { ...props, categorie: c1.categorie }; catProposees = []; }
  } catch (_) { plan = null; }
  const champs = {}, marques = {};
  for (const k of ORDRE_ANALYSE) {
    if (!props[k]) continue;
    if (plan && plan.doutes.includes(k)) continue;   // jamais une valeur devinée
    champs[k] = props[k].valeur; marques[k] = props[k].sur || (plan && plan.champs[k] && plan.champs[k].sur) ? 'sur' : 'verifier';
    if (k === 'categorie' && props.categorie.catalogId) champs.catalogId = props.categorie.catalogId;
    if (surChamp) surChamp(k, props[k]);   // la VRAIE progression : un champ montré quand il est LU
  }
  // (22 déc., décision de Julien) LE PRIX DE DÉPART : la RÈGLE sur SES ventes comparables (src/publier/prixDepart.js), « proposé » ;
  // (22 déc. soir) l'ordre : SES ventes (5 datées), sinon achat × SA marge ; jamais sous le plancher. Un défaut d'une IA n'est JAMAIS posé (il devient la question « Défaut repéré »).
  let prix = null;
  try { if (M && typeof M.load === 'function') { const L = await import('../publier/annonceLecture.js'); const PD = await import('../publier/prixDepart.js');
    const cleN = M.cleNum || ((x) => String(x == null ? '' : x).trim().toUpperCase()); prix = PD.prixDepart(champs, L.ventesPourPrix(M.load, cleN));
    if (prix && prix.prix != null) { champs.prix = String(prix.prix); marques.prix = prix.aVerifier ? 'verifier' : 'sur'; } } } catch (_) { prix = null; }
  // (22 déc.) Les détails vus (pour les mots-clés) et la marque peu sûre (« Marque à confirmer ? », jamais posée).
  if (props.details) champs.details = props.details.valeur;
  const marqueAConfirmer = props.marqueAConfirmer ? props.marqueAConfirmer.valeur : '';
  if (choixVinted) champs.choixVinted = choixVinted;
  return { mode: ia ? 'ia' : 'regles', champs, marques, dit, descPar: props.description ? props.description.par : '', marqueAConfirmer, plan, catProposees, defautsVus, etatLu, prix };
}
