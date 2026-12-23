// ═══════════════════════════════════════════════════════════════════════════
// LA NOUVEAUTÉ TOUCHÉE, ENTOURÉE SUR SON ÉCRAN (8 déc.) — règles PURES et petite file
// ═══════════════════════════════════════════════════════════════════════════
// Julien, mot pour mot : « quand on arrive sur VRM, le pop-up qui informe ce qui a été ajouté depuis
// la dernière fois que VRM a été allumé : je veux que quand on clique sur le pop-up ça nous redirige,
// peu importe de quoi il parle, sur l'info qu'il dit ; je veux que ce qui a été ajouté soit entouré
// en surbrillance ».
// Le pop-up est la feuille « Nouveau » (FeuilleNouveauApp, App.jsx ; ses lignes = `feuilleNouveau`,
// src/nouveautes.js). Une ligne touchée :
//   · pose UNE demande ici (`demanderSurbrillance`) : l'identité de la nouveauté (`id`), son écran
//     (`tab`), sa cible (`cible`, un sélecteur d'ATTRIBUTS `data-*` seulement — jamais un texte ni un
//     titre : c'est l'élément AJOUTÉ lui-même qui porte la marque) ;
//   · l'écran s'ouvre ; ./SurbrillanceNouveaute.jsx cherche la cible, l'entoure (anneau ardoise +
//     halo), fait défiler jusqu'au premier élément ;
//   · pas de cible, ou cible introuvable sur l'écran (rien à montrer, filtre…) ⇒ une carte entourée en
//     haut de l'écran dit la nouveauté elle-même et, pour une cible absente, « Pas visible ici pour
//     l'instant. » — jamais un écran muet.
// La demande se consomme : le toucher sur l'élément entouré, « OK », ou quitter l'écran l'efface ;
// la nouveauté est déjà « vue » (`marquerVues`) : elle n'est plus jamais entourée.
// ═══════════════════════════════════════════════════════════════════════════

// Une cible sûre : un ou plusieurs sélecteurs d'attribut `[data-…]` ou `[data-…="valeur"]`, séparés
// par des virgules. Tout le reste (classe, balise, texte, :has…) est refusé ⇒ null.
const RE_UN = /^\[data-[a-z0-9-]{1,60}(?:="[A-Za-z0-9 _:.@/-]{0,80}")?\]$/;
export function cibleSure(c) {
  if (typeof c !== 'string') return null;
  const parts = c.split(',').map((x) => x.trim()).filter(Boolean);
  if (!parts.length || parts.length > 6 || !parts.every((p) => RE_UN.test(p))) return null;
  return parts.join(', ');
}

const RE_ID = /^[a-z0-9-]{1,80}$/;
let demande = null;
let ecranCourant = '';   // l'écran ouvert, posé par le composant à chaque rendu
export const poserEcranCourant = (t) => { ecranCourant = String(t || ''); };
let seq = 0;
const abonnes = new Set();
const emettre = () => abonnes.forEach((f) => { try { f(demande); } catch (_) {} });

// La demande d'une nouveauté touchée : { id, tab, cible|null, titre, phrase }.
export function demanderSurbrillance(n) {
  // (8 déc.) sans cible sûre, rien à entourer : aucune demande (plus de carte d'explication — refusée avec la feuille).
  if (!n || !RE_ID.test(String(n.id || '')) || typeof n.tab !== 'string' || !n.tab || !cibleSure(n.cible)) return null;
  demande = { id: n.id, tab: n.tab, cible: cibleSure(n.cible), titre: String(n.titre || ''), phrase: String(n.phrase || ''), depart: ecranCourant, seq: ++seq };
  emettre();
  return demande;
}
export const demandeSurbrillance = () => demande;
// L'écran de la demande : son `tab`, ou l'écran où la navigation a mené (un onglet renommé par la coque, ex. un alias).
export function surSonEcran(d, tab) {
  if (!d || !tab) return false;
  if (d.ecran) return tab === d.ecran;    // l'écran où elle s'est posée : un autre écran ensuite = il l'a quitté
  return tab === d.tab || (!!d.depart && tab !== d.depart && d.tab !== d.depart);
}
export function effacerSurbrillance(s) {
  if (!demande || (s != null && demande.seq !== s)) return;
  demande = null; emettre();
}
export function abonnerSurbrillance(f) { abonnes.add(f); return () => abonnes.delete(f); }
