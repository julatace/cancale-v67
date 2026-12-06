// (14 nov., Studio bleu clair) « compte_1 ▾ » est une TOUCHE du studio (`sb-touche`) ; chaque compte de la feuille, une rangée.
// ── src/ui/MenuCompte.jsx — le choix du compte, en UN bouton « compte_1 ▾ » ─────
// Julien (AJOUT 3) : plus de rangée de pilules géantes (« Tous · compte_1 · compte_2 · … »).
// Un bouton texte (15/600, 44 px au doigt) qui dit le compte choisi, ou « Tous les comptes »,
// et ouvre une feuille avec la liste (le compte de l'onglet Vinted marqué, le nombre de
// chaque compte à droite si l'écran le donne). Rien n'est décidé ici : `valeur` et
// `onChange` sont ceux de l'écran (son identité de compte, jamais un nom deviné).
//   <MenuCompte comptes={[{ id:'123', nom:'compte_1', n:12, connecte:true }]} valeur="" onChange={setSel}/>
//   `tous` (défaut vrai) : la première ligne « Tous les comptes » (valeur '').
// (4 déc., lot selecteur-comptes) Le bouton et la feuille sont désormais CEUX de src/natif/ChoixCompte.jsx (groupés par site,
// un compte une fois sous son pseudo, triés, recherche dès 8) : MenuCompte garde son API et ses `data-ui-*` pour ses écrans.
import React from 'react';
import { ChoixCompte } from '../natif/ChoixCompte.jsx';
import './ui.css';

export function MenuCompte({ comptes = [], valeur = '', onChange, tous = true, titre, className = '', court = false, ...attrs }) {
  return <ChoixCompte comptes={comptes} valeur={valeur} onChange={onChange} tous={tous} titre={titre} court={court} className={className}
    attrsChoix={(c) => ({ 'data-ui-compte-choix': c.id })} {...attrs}/>;
}
export default MenuCompte;
