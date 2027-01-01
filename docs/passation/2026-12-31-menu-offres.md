# 31 déc. 2026 — Aperçu des offres, menu, favoris, branchement, classement, e-mails (branche `claude/v19-menu`)

Demandes de Julien (31 déc. au soir).

## 1. « Voir comme Gratuit : je vois mon chiffre d'affaires, mes bénéfices, absolument tout »

**Cause.** Le sélecteur, l'en-tête et le serveur étaient justes (`droits.calculs = false`). C'est l'écran « Aujourd'hui », refait le
9 déc. (`src/natif/ecrans/Aujourdhui.jsx`, `AujourdhuiV4Plus.jsx`, `AchatsJournee.jsx`), qui ne lisait plus l'offre : l'ancienne carte des
chiffres la lisait (`CarteStats calculsFermes`). « Aujourd'hui » étant un écran « de détail » au Gratuit (`ECRANS_DETAIL_GRATUIT`), rien ne
le floutait. **Un vrai client gratuit aurait vu la même chose** dès que l'abonnement sera exigé (aujourd'hui tout est ouvert à tous).
Le banc `voir-comme` cherchait l'ancienne carte et n'était lancé par aucun workflow.

**Trois autres fuites, corrigées** : la copie de l'écran gardée sur l'appareil (celle du propriétaire se peignait à l'ouverture de la vue) ;
l'offre rangée pour le hors ligne (celle du propriétaire) ; les réponses du robot (« combien j'ai vendu ? ») et son bilan du lundi.

**Règle** : `src/abonnement/calculsVite.js` (`useCalculsVite`) — vrai / faux / en attente / pas su. Hors offre, `src/aujourdhui/Branche.jsx` ne
CALCULE ni ne passe aucune somme : cadenas à leur place, même mise en page, chaque vente reste visible une par une.
Une offre qui se ferme efface une fois les copies d'écran prises avant (`effacerCopiesSiFerme`).
Hors ligne, l'offre rangée porte maintenant le plan et les droits : un abonné Pro garde ses chiffres.

## 2. Menu
Téléphone : quatre groupes — Vendre (Photos, Publications, Favoris, Scanner) · Gérer (Stock, E-mails) · VRM travaille pour toi
(Automatisations, L'IA) · Aide et comptes (Mes sites, Questions, À distance, Communauté). En tête : le compte, puis une carte
(chercher, notifications), puis l'état de l'extension. « Scanner » propose colis ou photo.
« Brancher VRM » n'est plus dans aucun menu ; son écran reste joint par Mes sites, Premiers pas, le voyant de l'extension et `?tab=extension`.

## 3. Favoris
Vinted ET eBay ⇒ une feuille de choix, avec le nombre lu par Annonces (`vrm_vues_favoris`) ; pas lu ⇒ « — ». Un seul site ⇒ droit chez lui.

## 4. Premier branchement
`src/brancher/TutoBrancher.jsx` : trois images dessinées, UN bouton (celui de l'étape en cours), seulement avant le premier compte. Le texte et le
bouton passent seuls à la boutique le jour où `EXTENSION_STORE_URL` est posée.

## 5. Classement
`src/communaute/TableauClassement.jsx` : deux propositions, `podium` (par défaut) et `course` (`?classement=course`). **À trancher par Julien**, la
non choisie sera retirée. Aucune donnée de plus que ce que la base rend déjà aux inscrits.

## 6. E-mails (téléphone)
La photo de l'article quand elle est connue, l'heure en face du titre, dessous l'expéditeur et le compte ; la carte du code en pleine largeur.

## 7. Confirmations de la communauté (revue du 31 déc.)
Quitter, fermer un groupe, retirer un membre, changer le code, se retirer de la carte, entrer au classement, partager ses montants, noter un
versement : la feuille de VRM (`src/confirmer.js`), plus jamais la boîte du navigateur. Même prudence : seul « oui » agit.

## 8. Vu dans l'app entière, corrigé
Classement : l'habit général des boutons effaçait l'état choisi (règles en première couche) ; l'inscription et le partage, une fois faits,
passent en une ligne tout en bas : le podium est sur le premier écran. Banc `voir-comme` : jeu posé au 15 décembre (le 1er janvier, le mois
n'a plus aucune vente : il n'y avait plus de somme à chercher).
