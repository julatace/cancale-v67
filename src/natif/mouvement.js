// ── LE MOUVEMENT DES ÉCRANS (5 déc. 2026, lot animations — Julien : « je veux une animation comme ça pour le site ») ──
// Une vidéo « Dashboard Animation UI » : l'app se révèle au lancement, les cartes d'un écran arrivent une par une, les
// chiffres comptent, les barres poussent. Ici, ce qui le fait, SANS bibliothèque (Web Animations du navigateur) et dans
// les règles écrites de Julien (src/CLAUDE.md, src/natif/mouvements.css) :
//   · transform seulement (une montée, jamais une échelle : une cible garde ses 44 px) — JAMAIS d'opacité de départ (26 nov. : le contenu est lisible et à son contraste dès la
//     première image) ; aucune taille, aucune mise en page ne bouge ;
//   · un contenu déjà connu n'attend pas : 15 ms de décalage par bloc, 8 blocs au plus (120 ms en tout), 220 ms d'entrée ;
//   · `prefers-reduced-motion` ⇒ rien ne bouge (aucune animation créée) ;
//   · un chiffre ne compte que d'une VRAIE valeur précédente vers la nouvelle ; « pas su » (`null`) ne compte jamais.
// Module PUR côté règles (`blocsDeLEcran`, `valeurIntermediaire`) : le banc `animations-ecrans` et l'écran les partagent.

export const DECALAGE_MS = 15;
export const BLOCS_MAX = 8;
export const ENTREE_MS = 220;
export const COMPTE_MS = 320;
export const REVELATION_MS = 500;
// Les écrans qui n'en ont PAS : Ma journée (décision de Julien) et Messages (sa propre entrée de liste, chantier R9).
export const ECRANS_SANS_ENTREE = Object.freeze(['journee', 'messages', 'cat_msg']);
// Une montée de 10 px, SANS échelle : une cible ne rétrécit jamais sous le doigt pendant l'entrée (44 px tenus ; banc
// navigation-tache « entrées ≥ 44 px », rouge en CI avec l'échelle 0,985 d'avant).
const ENTREE_IMAGES = [{ transform: 'translateY(10px)' }, { transform: 'none' }];
const COURBE = 'cubic-bezier(.2, .7, .3, 1)';

export const mouvementCoupe = (win = typeof window !== 'undefined' ? window : null) => {
  try { return !win || !win.matchMedia || win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return true; }
};

// Les BLOCS d'un écran, dans l'ordre : on descend depuis le contenu tant qu'il n'a qu'un enfant visible (enveloppes),
// puis ses enfants visibles sont les blocs (titre, segment, cartes, tableau…). Seuls ceux qui sont DANS la fenêtre
// (au moins en partie) bougent, `max` au plus. `visible(el)` et `dansFenetre(el)` sont donnés (le banc peut les servir).
export function blocsDeLEcran(racine, { visible, dansFenetre, max = BLOCS_MAX } = {}) {
  if (!racine) return [];
  const vis = visible || ((el) => !!el && el.getClientRects().length > 0);
  const fen = dansFenetre || (() => true);
  let hote = racine;
  for (let tour = 0; tour < 12; tour++) {
    const enfants = [...hote.children].filter(vis);
    if (enfants.length !== 1) break;
    hote = enfants[0];
  }
  // (12 déc., iphone) Le TITRE ne monte jamais : la tête collée en haut (`data-v3-bloc` : barre + grand titre, 11 déc.
  // « entete-fixe » — Julien : « à chaque fois où il y a le titre, ne bouge pas ») et la barre de titre (`data-n-tete`) restent
  // en place ; seul le contenu dessous entre (banc reperes-fixes R1 : « Stock » descendait de 10 px à l'arrivée du Stock).
  return [...hote.children].filter((el) => vis(el) && fen(el) && !estTeteFixe(el)).slice(0, max);
}
// (28 déc., v18-visuel2 — Julien : « les boutons ne sont pas fixes ») La tête d'un ESPACE (retour + « ⋯ », sa place tenue pendant la
// lecture des sites) et la barre du haut de l'ordinateur (Chercher, Notifications) sont des têtes aussi : elles montaient de 10 px
// à chaque écran ouvert (banc boutons-stables-partout S2 : « Notifications » 12 → 22 → 12 sur 30 écrans à 1512, le retour 8 → 18 → 8).
const TETE_FIXE = '[data-v3-bloc], [data-n-tete], [data-esp-bandeau], [data-esp-attente], [data-barre-haut]';
export const estTeteFixe = (el) => { try { return !!(el && el.matches && el.matches(TETE_FIXE)); } catch (_) { return false; } };

// L'entrée des blocs : un décalage de 15 ms par rang, transform seulement, et rien du tout si le mouvement est coupé.
// Rend le nombre de blocs animés (0 = rien n'a bougé). Chaque bloc porte `data-vrm-entree` = son rang (le banc le lit).
export function animerEntree(blocs, { coupe = mouvementCoupe() } = {}) {
  if (coupe || !Array.isArray(blocs)) return 0;
  let n = 0;
  blocs.forEach((el, i) => {
    if (!el || typeof el.animate !== 'function') return;
    try {
      el.setAttribute('data-vrm-entree', String(i));
      el.animate(ENTREE_IMAGES, { duration: ENTREE_MS, delay: Math.min(i, BLOCS_MAX - 1) * DECALAGE_MS, easing: COURBE, fill: 'backwards' });
      n++;
    } catch (_) {}
  });
  return n;
}

// (21 déc., niveau Revolut) LES RANGÉES QUI SE POSENT : sur Ventes et Annonces, à l'entrée de l'écran, les premières rangées de la
// liste (dans la fenêtre, 8 au plus) suivent leur bloc avec une montée de 6 px, 15 ms par rang (≤ 105 ms), 220 ms — mêmes règles
// que les blocs : transform seul, jamais d'opacité de départ, rien si le mouvement est coupé, une rangée ne rejoue pas.
export const ECRANS_RANGEES = Object.freeze(['ventes', 'annonces']);
export const SEL_RANGEES = '.n-v3-liste > .n-v3-ligne, .n-ar-liste .n-ar';
const RANGEE_IMAGES = [{ transform: 'translateY(6px)' }, { transform: 'none' }];
export function animerRangees(rangees, { coupe = mouvementCoupe() } = {}) {
  if (coupe || !Array.isArray(rangees)) return 0;
  let n = 0;
  rangees.slice(0, BLOCS_MAX).forEach((el, i) => {
    if (!el || typeof el.animate !== 'function') return;
    try { el.setAttribute('data-vrm-rangee', String(i)); el.animate(RANGEE_IMAGES, { duration: ENTREE_MS, delay: i * DECALAGE_MS, easing: COURBE, fill: 'backwards' }); n++; } catch (_) {}
  });
  return n;
}

// Le soulèvement au survol (ordinateur) : transform, 2 px — posé par la feuille de style, rien ici.

// Le chiffre qui compte : la valeur intermédiaire à l'instant `t` (0..1), arrondie au centime, courbe douce.
export function valeurIntermediaire(de, vers, t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  const doux = 1 - Math.pow(1 - x, 3);
  return Math.round((de + (vers - de) * doux) * 100) / 100;
}
// Doit-on compter ? Seulement d'une vraie valeur précédente (nombre fini) vers une autre vraie valeur, différente.
export const doitCompter = (avant, apres) => Number.isFinite(avant) && Number.isFinite(apres) && avant !== apres;
