// ── src/natif/index.js — « VRM natif » : tout ce qu'un écran importe ─────────────────────
// Le contrat : docs/design/NATIF.md. Le mode d'emploi (un exemple par composant, les erreurs à ne pas
// faire) : docs/design/NATIF-composants.md. La galerie : `node scripts/bancs/natif-galerie.cjs`.
//
//   import { Page, Groupe, Rangee, Vignette, Plaque, Bouton } from '../natif/index.js';
//
// Les deux feuilles de style partent avec ce fichier (jetons d'abord) : un écran n'importe aucun CSS natif.
// ⚠️ Après le commit « FONDATION PRÊTE », une API ne se casse plus : on AJOUTE une prop, on ne renomme rien.
import './jetons.css';
import './natif.css';
import './frappe.css';   // (29 déc.) le N° frappé quand VRM le donne tout seul (src/natif/frappeNumero.js)
import './mouvements.css';   // (21 nov., ux-reglages) toucher 0,97 · feuille 250 ms · fondu de segment 150 ms
import './finitions.css';   // (23 nov., « mieux travailler les bords ») filets nets, rayons cohérents, relief doux, état appuyé
import './premium-ecrans.css';   // (4 déc., audit premium v2) Ventes, Achats, Argent, Messages, fiche N° : page noire, cartes cerclées, pilules
import './styles-choix-jetons.css';   // (24 nov., style-graphite) les jetons des dix styles à essayer (fabriqués : scripts/styles-generer.cjs)
import './styles-choix.css';   // (24 nov.) la famille de boutons de ces styles (rien sans `data-style`)
import './styleChoix.js';   // (24 nov.) pose `data-style` sur la racine (le choix de cet appareil)
import './v3.css';   // (8 déc., v3 validée par Julien) le dessin des onglets — couche `vrm-v3`, devant toutes (index.html)
import './v4.css';   // (9 déc., v4 validée par Julien) les jetons et pièces de la v4 — même couche, un cran plus précise
import './ordi-sobre.css';   // (14 déc., ordi-sobre) le segmenté en rail partout, la largeur de lecture à l'ordinateur — EN DERNIER
import './boutons-parfaits.css';   // (15 déc., « version finale ») chaque bouton : retour au toucher, aucune cible sous une autre (scripts/bancs/boutons-parfaits.cjs)
import './revolut.css';   // (21 déc., niveau Revolut) Aujourd'hui, Ventes, Annonces : relief, rayons, chiffre qui roule — EN DERNIER
import './touches-couleur.css';   // (23 déc., décision de Julien) les petites touches sauge · glacier · sable — jamais un aplat
import './couleur-active.css';   // (26 déc., Julien) l'onglet choisi, le point d'un choix et tout bouton touché prennent la couleur de la petite barre
import './mouvement-v5.css';   // (23 déc.) les 5 règles du mouvement (vidéo de Julien) : 200–300 ms, sortie à 70 %, depuis le toucher
import './listes-cartes.css';   // (23 déc.) Ventes et Achats au téléphone en petites cartes
import './origineToucher.js';   // (23 déc.) le point touché, pour la règle 3

export { poserIcone, iconePosee, Glyphe, GLYPHES } from './icones.jsx';
export { Bouton, BoutonIcone, useGesteUnique } from './Bouton.jsx';
export { Actions, Pourquoi } from './Actions.jsx';   // (23 nov., « pas assez de beaux boutons ») LES boutons d'action communs, « Pourquoi ? » replié
export { Pastille, comptePastille } from './Pastille.jsx';
export { Plaque } from './Plaque.jsx';
export { Affiche } from './Affiche.jsx';
export { Vide } from './Vide.jsx';
export { Attente } from './Attente.jsx';
export { Faits, Fait } from './Faits.jsx';
export { EnteteArticle, Photos, Herite } from './Article.jsx';
export { Segmente, TuileRadio } from './Segmente.jsx';
export { Groupe } from './Groupe.jsx';
export { Rangee, Vignette, Interrupteur, poserPhoto, photoParApp } from './Rangee.jsx';
export { Feuille } from './Feuille.jsx';
export { Toast } from './Toast.jsx';
export { Page, TetePage, PagePoussee, ChampRecherche, ContexteCoque } from './Page.jsx';
export { BarreOnglets } from './BarreOnglets.jsx';
export { BarreLaterale } from './BarreLaterale.jsx';
export { Coque, CoqueRacine, CoqueEcran, ActionsCoque, FeuillePlus, Avatar, useOrdinateur, useContenuLarge } from './Coque.jsx';
export { TIRET, estVide, cx } from './outils.js';
export { Barres } from './Barres.jsx';
export { Vignettes, CodeRetrait } from './Vignettes.jsx';   // (19 nov.) ajoutés pour « Aujourd'hui » : src/natif/complements.css
export { Colonnes, Colonne } from './Colonnes.jsx';   // (19 nov.) deux colonnes à l'ordinateur, une au téléphone
export { TableauTravail, depuisMaj } from './TableauTravail.jsx';   // (19 nov. soir) le tableau de travail des listes (NATIF.md §2 bis)
export { Carte, Tuiles, Tuile, TuileUne } from './Carte.jsx';   // (19 nov.) carte-tableau à filet et tuiles de chiffres (« entre Vintex et celui-là »)
export { GrapheJours, Etincelle, Repartition } from './Graphe.jsx';
export { Heros, ActionsRondes, CasesChiffres } from './Heros.jsx';   // (22 nov., « en noir ») la carte héros d'Aujourd'hui et ses actions rondes   // (22 nov., style-clarte) les graphiques d'Aujourd'hui
export { Courbe, Progression, Champ } from './Courbe.jsx';   // (19 nov.) la courbe des 30 jours, la progression de l'objectif, un champ court
export { ListeOrdonnee, Editable } from './ListeOrdonnee.jsx';   // (19 nov.) « Personnaliser » : la liste qu'on réordonne, la grille qu'on modifie
export { LogoSite } from './LogoSite.jsx';
export { TuilePaire, EtiquetteN, Confettis, Anneau, CarteQuete, QuetesFaites, Trophee, EtagereTrophees, PALIERS_VENTES, numeroPropre, mouvementReduit, revele, Revele, useArrive, REVELE_PAS, REVELE_MAX, SqueletteTuile, SqueletteInventaire, CaseInventaire } from './Jeu.jsx';   // (24 nov., visuel-jeu) le langage « jeu vidéo » : src/natif/visuel/README.md   // (20 nov. soir) le logo du site d'une rangée (tout est mélangé)
export { Puce } from './Puce.jsx';   // (24 nov., visuel-annonces) la puce d'une rangée de filtres
// (8 déc., v3 validée par Julien) LES PIÈCES DES ONGLETS v3 — la pilule, la capsule, la liste groupée, la tuile, le héros, la ligne
// d'alerte (src/natif/v3.jsx, dessin src/natif/v3.css, importé ici en DERNIER).
export { Pilule, RangeePilules, Capsule, Compteurs, EnteteListe, LienEntete, ListeGroupee, LigneListe, Tuiles as TuilesV3, Tuile as TuileV3, HerosV3, LigneAlerte, PiluleMenu, IconeV3, AlerteFeuille } from './v3.jsx';
export { GrandChiffre, CourbeSept, BoutonBlanc, DuoCases, Lab, PhotosQuatre, BarresMois, ListeChiffres, VignetteV4, titreTaille, SilhouetteV4, useGlisseAction, SEUIL_GLISSE } from './v4.jsx';   // (9 déc.) les pièces de la v4
export { CompteV4, AvatarCompte, poserLecteurAvatars, poserLecteurTypesPro, compteLuPro, poserPhotoAvatars, avatarsDepuisProfils, avatarsDepuisSites, cleAvatar, initialeDe } from './CompteV4.jsx';   // (9 déc.) le compte : photo + pseudo
