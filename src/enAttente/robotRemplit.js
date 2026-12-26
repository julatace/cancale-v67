// ════════════════════════════════════════════════════════════════════════════
//  LE ROBOT QUI REMPLIT, CHAMP PAR CHAMP (23 déc. 2026, lot nouvel-article-anime)
//  Julien (23 déc.) : « une animation avec le robot qui remplit tout, en continuité », « qu'on puisse interrompre et qu'après il
//  puisse reprendre automatiquement : un titre ne nous convient pas, on interrompt et ça reprend normalement ». RÈGLE PURE :
//   · la FILE : ce que l'analyse a VRAIMENT rendu (jamais une valeur absente ou inventée), dans l'ordre où il la lit — titre,
//     description, catégorie, marque, modèle, taille, état, couleurs, matière, mots-clés, colis ;
//   · le PROCHAIN champ : le premier de la file qu'IL n'a pas touché, pas encore écrit, et resté vide (sa saisie gagne toujours) ;
//   · le RYTHME : un texte s'écrit lettre à lettre (≈ 14 ms, 900 ms au plus par champ), un choix se pose d'un coup ; mouvement
//     réduit : tout se pose sans écriture.
//  L'écran (src/enAttente/EnAttente.jsx `Creer`) joue la file ; scripts/audit-robot-remplit.cjs l'EXÉCUTE.
// ════════════════════════════════════════════════════════════════════════════

export const ORDRE_ROBOT = Object.freeze(['titre', 'description', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'motsCles', 'colis']);
// Les champs qui S'ÉCRIVENT (une saisie de texte) ; les autres se POSENT (une case choisie, une rangée).
export const CHAMPS_ECRITS = Object.freeze(['titre', 'description', 'marque', 'modele', 'motsCles', 'categorie']);
const s = (v) => String(v == null ? '' : v).trim();

// `trouves` : [{ cle, valeur, sur, extra? }] (l'analyse) ⇒ la file rangée, sans doublon ni valeur vide, hors champs inconnus.
export function fileRobot(trouves) {
  const vus = new Set(); const out = [];
  for (const k of ORDRE_ROBOT) {
    const x = (Array.isArray(trouves) ? trouves : []).find((t) => t && t.cle === k && s(t.valeur));
    if (x && !vus.has(k)) { vus.add(k); out.push({ cle: k, valeur: s(x.valeur), sur: !!x.sur, ...(x.extra ? { extra: x.extra } : {}) }); }
  }
  return out;
}

// Le prochain champ à écrire, ou null. `touches` : Set des champs qu'IL a touchés ; `faits` : Set des champs déjà écrits ;
// `v` : la fiche (un champ déjà rempli n'est jamais réécrit, sauf `refaire` : Set des champs qu'il a demandé de refaire).
export function prochainChamp(file, { touches = new Set(), faits = new Set(), v = {}, refaire = new Set() } = {}) {
  for (const x of Array.isArray(file) ? file : []) {
    if (touches.has(x.cle) || faits.has(x.cle)) continue;
    if (s(v[x.cle]) && !refaire.has(x.cle)) continue;
    return x;
  }
  return null;
}

// Le rythme d'un champ : { pas (lettres par battement), battements } ; un choix ou le mouvement réduit : 0 battement.
export function rythme(cle, valeur, reduit = false) {
  const t = s(valeur);
  if (reduit || !CHAMPS_ECRITS.includes(cle) || !t) return { pas: t.length || 1, battements: 0 };
  const battements = Math.max(1, Math.min(Math.round(900 / 16), t.length));
  return { pas: Math.max(1, Math.ceil(t.length / battements)), battements };
}

// La phrase du robot : 'regarde' (l'analyse court) · 'ecrit' (un champ) · 'pause' · 'fini' — la clé de traduction.
export function phraseRobot({ etat, mode = 'regles' }) {
  if (etat === 'regarde') return mode === 'ia' ? 'na.rb.regardeIa' : 'na.rb.regarde';
  if (etat === 'pause') return 'na.rb.pause';
  if (etat === 'fini') return 'na.rb.fini';
  return 'na.rb.ecrit';
}
