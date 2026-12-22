// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « TOUT POUR PUBLIER À LA MAIN » + L'ACCOMPAGNEMENT PAS À PAS (22 déc., annonce-complete — Julien : « un accompagnement à la
// publication », « on peut également publier à la main », « tout sera donné, même si la personne publie à la main »).
// Règle PURE (aucune lecture, aucun rendu) : scripts/audit-publier-main.cjs l'EXÉCUTE.
//   · L'ordre est celui du formulaire de Vinted : photos → titre → description → catégorie → marque → taille → état →
//     couleur → matière → prix → envoi. Chaque étape porte SA valeur telle qu'il faut la choisir dans Vinted (la catégorie
//     avec son chemin complet) ; titre, description et mots-clés se COPIENT.
//   · La description copiée = la description + la ligne des mots-clés (src/publier/annonceVinted.js `texteAPublier`).
//   · Les photos sortent dans l'ordre, la couverture en premier, marquées par SA fiche (src/enAttente/photos.js
//     `sortirPhotosMarquees`) : c'est la marque (le filigrane, une IDENTITÉ) qui relie ensuite l'annonce publiée à la main
//     quand le dressing est relu (src/enAttente/marquesLues.js) — jamais la ressemblance ; le N° est gardé.
//   · La première fois : une visite courte, une étape à la fois ; ensuite, la liste entière, discrète. Mémoire synchronisée
//     `vrm_accompagnement` ({ vu: iso }), SON compte, tous ses appareils.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { texteAPublier, motsDeLigne, ligneMotsCles } from './annonceVinted.js';

export const CLE_ACCOMPAGNEMENT = 'vrm_accompagnement';
export const ETAPES_VINTED = Object.freeze(['photos', 'titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleur', 'matiere', 'prix', 'envoi']);
export const COPIABLES = Object.freeze(['titre', 'description', 'motsCles']);
const s = (v) => String(v == null ? '' : v).trim();
const liste = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(s).filter(Boolean);

// `f` : la fiche ({ titre, description, motsCles, categorie, marque, taille, etat, couleurs|couleur, matieres|matiere, prix, colis }),
// `nPhotos` : le nombre de photos. Rend [{ cle, valeur, copie, mots? }] dans l'ordre de Vinted ; `valeur` '' = à remplir.
export function etapesVinted(f, nPhotos = 0) {
  const x = f || {};
  const mots = motsDeLigne(x.motsCles);
  const couleurs = liste(x.couleurs).length ? liste(x.couleurs) : liste([x.couleur, x.couleur2]);
  const matieres = liste(x.matieres).length ? liste(x.matieres) : liste(x.matiere);
  const prix = Number(String(x.prix == null ? '' : x.prix).replace(',', '.'));
  const v = {
    photos: nPhotos > 0 ? String(nPhotos) : '',
    titre: s(x.titre),
    description: texteAPublier(x.description, mots),
    categorie: s(x.categorie).split('>').map(s).filter(Boolean).join(' › '),
    marque: s(x.marque), taille: s(x.taille), etat: s(x.etat),
    couleur: couleurs.slice(0, 2).join(', '), matiere: matieres.join(', '),
    prix: Number.isFinite(prix) && prix > 0 ? String(prix).replace('.', ',') : '',
    envoi: ['petit', 'moyen', 'grand'].includes(x.colis) ? x.colis : '',
  };
  return ETAPES_VINTED.map((cle) => ({ cle, valeur: v[cle], copie: cle === 'titre' || cle === 'description', ...(cle === 'description' ? { mots: ligneMotsCles(mots) } : {}) }));
}
// « Copier tout » : une ligne par étape remplie (`libelle(cle)` : le nom de l'étape dans SA langue), photos et envoi exclus du texte.
export function texteToutCopier(etapes, libelle = (k) => k) {
  return (Array.isArray(etapes) ? etapes : []).filter((e) => e && e.valeur && e.cle !== 'photos')
    .map((e) => (e.cle === 'description' ? libelle(e.cle) + ' :\n' + e.valeur : libelle(e.cle) + ' : ' + e.valeur)).join('\n\n');
}
// Les noms des photos, dans l'ordre (la couverture d'abord) : « N12-01 », « N12-02 »…
export const nomPhotos = (numero) => 'N' + s(numero).replace(/[^A-Za-z0-9]/g, '');
// La visite guidée : la première fois seulement (« pas su » ⇒ la visite, courte).
export const lireAcc = (b) => { const o = b && typeof b === 'object' && !Array.isArray(b) ? b : {}; return { vu: typeof o.vu === 'string' && o.vu ? o.vu : null }; };
export const premiereFois = (memo) => !lireAcc(memo).vu;
export const noterAccVu = (memo, at = new Date().toISOString()) => { const m = lireAcc(memo); return m.vu ? m : { ...m, vu: at }; };
