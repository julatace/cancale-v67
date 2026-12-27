// ── src/achats/caseAchats.js — LA CASE D'ACHATS (10 déc. 2026, trois états) ─────────────────────────────────────────────
// Les trois cases et SON dernier choix, à part de src/achats/troisEtats.js : la coque (src/App.jsx) et la peinture d'avant React
// (src/OuvertureInstantanee.jsx) les lisent au démarrage — rien de plus n'y est chargé (budget-vitesse).
// (10 déc. après-midi — Julien : « des achats annulés, en attente, en retour, des litiges aussi ; des onglets pour chaque cas ;
// retour va avec litige ») QUATRE cases : « retours » (Retours et litiges) sort des annulés.
import { caseDOnglet, lireCaseVentes } from '../ventes/caseVentes.js';
export const CASES_ACHATS = Object.freeze(['cours', 'finalises', 'annules', 'retours']);
export const CASE_DEFAUT = 'cours';
const CLE_CASE = 'vrm_achats_case';

// SON dernier choix (une commodité de CE navigateur : jamais une donnée) ; rien de lisible ⇒ « En cours ».
export function lireCaseAchats() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE_CASE) : null; return CASES_ACHATS.includes(v) ? v : CASE_DEFAUT; } catch (_) { return CASE_DEFAUT; }
}
export function ecrireCaseAchats(v) {
  try { if (CASES_ACHATS.includes(v) && typeof localStorage !== 'undefined') localStorage.setItem(CLE_CASE, v); } catch (_) { /* rien : le choix vaut pour cette visite */ }
}

// (10 déc.) Une COPIE d'Achats (src/copieEcran.js) prise sur une AUTRE case que SON dernier choix (choisi, puis page quittée
// avant la reprise de la copie) : jamais peinte — la case sauterait de la copie à l'écran vrai. Lue sur l'attribut que la
// section porte (`data-av3-page`) ; une copie sans lui (autre écran) n'est jamais refusée pour ça.
// (17 déc., annonces-filtres — revue 3 : « le premier toucher sur × après un rechargement est ignoré ») Annonces : la copie
// (inerte) tenait la place de l'écran vrai pendant sa relecture ; avec des filtres posés (Marque, Taille, Couleur), elle
// montrait une AUTRE liste, et ses « × » copiés ne répondaient pas : le premier toucher tombait dans le vide. Une copie
// n'est donc jamais peinte quand des filtres sont posés, ni quand elle en portait (`data-af-actifs` > 0) : l'écran vrai,
// seul, montre les puces, et la première fois qu'un « × » paraît, il répond. Clé lue telle quelle (src/articles/facettes.js
// `CLE_FACETTES`), sans charger le module au démarrage (budget-vitesse) ; illisible ⇒ « pas de filtre ».
export function filtresAnnoncesPoses() {
  try {
    const t = typeof localStorage !== 'undefined' ? localStorage.getItem('vrm_annonces_facettes') : null;
    const c = t ? JSON.parse(t) : null;
    return !!c && typeof c === 'object' && ['marque', 'taille', 'couleur'].some((k) => Array.isArray(c[k]) && c[k].length > 0);
  } catch (_) { return false; }
}
// L'onglet sur lequel Achats s'ouvrira (la règle de src/natif/ecrans/AchatsV3.jsx `ongletVu`).
export const ongletAchatsAttendu = () => { try { return localStorage.getItem('vrm_achats_onglet_vu') === 'route' ? 'route' : 'retirer'; } catch (_) { return 'retirer'; } };
export function copieDAutreCase(copie, ecran) {
  if (ecran === 'annonces' && copie) return filtresAnnoncesPoses() || /data-af-actifs="[1-9]/.test(String(copie.html || ''));
  // (10 déc. après-midi) Ventes aussi : la case de la copie (`data-vn-onglet`) contre SON dernier choix (src/ventes/caseVentes.js).
  if (ecran === 'ventes' && copie) { const v = /data-vn-onglet="(\w+)"/.exec(String(copie.html || '')); return !!v && caseDOnglet(v[1]) !== lireCaseVentes(); }
  if (ecran !== 'achats' || !copie) return false;
  const m = /data-av3-page="(\w+)"/.exec(String(copie.html || ''));
  // ⚠️ (27 déc., vitesse — Julien : « 20-30 secondes pour charger la moindre page ») Depuis le 19 déc., la section porte ses ONGLETS (« retirer »,
  // « route »…, src/natif/ecrans/AchatsV3.jsx) et non plus les cases : comparés aux anciens noms, AUCUNE copie d'Achats n'était jamais montrée,
  // chaque ouverture attendait toute la relecture. Un onglet se compare à celui que l'écran ouvrira (`vrm_achats_onglet_vu`).
  if (m && !CASES_ACHATS.includes(m[1])) return m[1] !== ongletAchatsAttendu();
  return !!m && m[1] !== lireCaseAchats();
}
