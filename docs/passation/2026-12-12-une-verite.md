# 12 déc. 2026 · Une vérité (lot `une-verite-12dec`)

Un regard extérieur (captures du 12 déc., démo v4, 390 et 1512) a relevé dix contradictions : trois écrans « Mes comptes »,
un « Prêt » vert à côté de « mets à jour », trois nombres « à régler » différents, « Rien pour l'instant » sous une alerte,
Automatismes = une feuille sur une page vide, la loupe qui propose « Baisser » sur un article vendu, la fiche ouverte derrière
la loupe, les commandes du studio en haut, l'île « Mis à jour » sur le titre, les vues d'un site sans le site, du jargon.

## Ce qui change

1. **Un seul « Mes comptes »** = `?tab=vintedaccounts` (la liste, UN bouton « Ajouter un compte »). `?tab=adistance` s'appelle
   « À distance » (`nav.adistance`, `adist.titre`) et ne répète plus la liste : une rangée « Mes comptes · N » y mène
   (`data-adist-vers-comptes`). Le Menu (groupe Aide) ouvre `vintedaccounts`. Un verbe : « Ajouter un compte »
   (`v4.comptes.relier`, `srv.b.brancher`, `srv.feuille.titre`) ; le geste du serveur dit « Régler l'ordinateur ».
   `data-ecran-comptes` = `liste` | `distance`.
2. **Brancher VRM** (`src/brancher/etatBrancher.js`) : au téléphone, une extension « ailleurs » ne vaut « Fait » que si elle est
   À JOUR (sinon « Mets-la à jour sur l'ordinateur », geste `maj-ordinateur`) — la même conclusion que Connexions (« lecture
   seule, mets à jour »). L'étape « Connexion » ailleurs exige aussi une extension à jour. L'étape 3 n'est jamais « Fait »
   tant que l'étape 2 ne l'est pas (elle attend, sans bouton). `audit-brancher-vrm` : 52 verts.
3. **« N choses à régler » : un propriétaire** = « Tout va bien ? ». `src/aRegler.js` : `PublierARegler` (dans le rendu de
   ToutVaBien, le nombre AFFICHÉ `nTout`), `useARegler` (lu par la rangée d'Aide, `AlerteParametresVue publie=`). Pas encore
   publié (ou > 24 h, ou un autre compte VRM) ⇒ « À vérifier » sans nombre (pas su ≠ 0). Aujourd'hui compte autre chose — ses
   cartes d'alerte — et le dit avec un autre mot : « 1 alerte » (`alertesG.n`, `alertesG.titre` « Alertes »), comme la pastille
   de Messages (`v4.aRegler` n'y sert plus). `data-a-regler` sur la rangée d'Aide.
4. **La cloche** (`src/CentreNotifs.jsx`) : sous un en-tête d'alerte réelle (fraîcheur), plus de « Rien pour l'instant » ; la
   panne dit « Pas chargées, réessaie. » (plus « la base n'a pas répondu ») ; trois textes en dur passés par `tr()`.
5. **Automatismes** : `?tab=automatisations` est un vrai écran (`src/automatisations/EcranAutomatismes.jsx`) : les trois
   automatismes comptés (offres seules, baisse par règle, contre-offre par paliers) et leur état LU (`etatAutomatisations`,
   la règle de la tuile du Menu, `automatisationsActives` en est le compte), un vide clair, UN geste « Régler dans l'extension »
   (`BoutonExtension`, porte `peutAgir`). Un nom dans l'app : « Automatismes » (`auto.titre`, `actionsExt.autoRangee`,
   `v2.ps.auto.titre`) ; l'extension garde « Automatisations ».
6. **La loupe** (`src/ecrans/PanneauRecherche.jsx`) : un N° VENDU (vente Vinted engagée `etapeVente().step > 0`, Leboncoin non
   annulée, eBay engagée, Vestiaire — par identité, la même recherche que « Tout sur le N° », `rechercheParNumero`) propose
   « Imprimer » (s'il a un bordereau pas encore posté) et « Voir la vente », jamais Baisser / Republier / Publier partout / Au
   Stock (`data-recherche-vendu`). Ouvrir la fiche depuis « Tout sur le N° » FERME la loupe (son « Retour » la rouvre, inchangé).
7. **Studio photo** (`src/atelier/atelier-vente.css`) : chaque bloc a SA rangée de grille (`.stu-haut` 1, `.stu-vue` 2, `.stu-bas`
   3) — sans la pastille de vue (appareil absent, refus), les commandes tombaient en haut sur les coins du cadre ; le cadre tient
   entre le haut et le bas et disparaît quand il n'y a rien à cadrer ; « Terminer » à 0 photo est un contour, plus l'aplat blanc.
8. **L'île « Mis à jour »** (`src/VeilleTempsReel.jsx`, `src/natif/ile.css`) : muette au téléphone (≤ 743 px : elle couvrait le
   titre de Ventes / Annonces) ; la petite île d'information ne prend AUCUN toucher (`pointer-events: none` : Scanner et Messages
   restent touchables dessous) ; elle s'efface EN se refermant — l'animation de naissance (`both`) tenait l'opacité à 1, un
   fondu de sortie `n-ile-efface` la remplace (plus de capsule grise vide).
11. **Le robot** (`src/conseils/LigneConseil.jsx`) ne dit « Tout est à jour » que sur Aujourd'hui ; ailleurs (Ventes, Achats,
   Messages) la liste dit l'état de SA lecture. Non fait : la ligne flottante « Favoris / Messages en cours de lecture »
   (`EtatLecture`) au-dessus de Messages reste telle quelle (voulue ainsi) — à trancher.
9. **Vues d'un site** : `plat_leboncoin` / `plat_vestiaire` / `plat_ebay` posent `vueSite` (App.jsx, `setTab` et le lien
   d'ouverture) ⇒ `rendreTache` montre CE site (comme « Tout l'écran Leboncoin », `libre`) et le DIT (logo + nom,
   `data-tache-vue-site`, « Tous les sites » le retire). Tout autre chemin l'oublie. `?tab=ebay` sans compte : un vide (« Aucun
   compte eBay relié », ce qui arrivera) et UN bouton « Relier mon compte eBay » (`data-ebe-relier` gardé). `plat_vestiaire` mène
   à Annonces : l'écran Vestiaire (`annoncesAncien`) s'y ouvre (deux titres « Annonces » s'y lisent encore, comme avant par ⋯).
10. **Mots simples** : `mail.passu`, `sg.suivi.pasSu`, `adist.ordi.aucun`, `br.s.connecter.eteint`, `srv.g.eteint`, `edc.*.passu`,
    `kops.petite.installer` (sans « copieur »), `nav.serveur` / `srv.titre` « Mode ordinateur allumé », `v4.pm.l.capte` « Ce que
    l'extension lit », `capte.reglage.lib`, `ss.cx.passu.phrase`, `ebay.cx.passu` — dans les cinq langues. « Écran : settings »
    du formulaire d'aide ⇒ le NOM de l'écran (`nomEcranLisible`, = son titre ; l'identifiant reste envoyé et dans
    `data-apercu-ecran`). Le panneau « Sécurité des données » garde son vocabulaire (§5). Il reste ~60 « la base n'a pas
    répondu / signe de vie / pas su » ailleurs (écrans moins vus) : un lot à part.

## Preuve

- Banc `scripts/bancs/une-verite.cjs` (390 et 1512, sombre, démo v4) : data-* et nombres seulement. **42 verts / 0 rouge** sur ce
  code ; **9 verts / 33 rouges** sur le dist d'avant (`BANC_DIST=<dist de 073bcac172>`, chaque point 1 à 11 rouge au moins une
  fois). Mutation : `pointer-events: none` de la petite île retiré du CSS bâti ⇒ « ne prend aucun toucher » rouge.
- Bancs hors CI mis à jour : `temps-reel` (P : au téléphone, aucune île), `refonte-coque` (H3 jugé à 1512), `signaler-etat`
  (l'écran se lit dans `data-apercu-ecran`). À revoir s'ils tournent : `ajout-compte`, `a-distance`, `brancher-vrm` (la liste
  de comptes n'est plus sous `?tab=adistance`).
- Audits : traduction, quoi-de-neuf, icones, boutons, brancher-vrm verts.

## Geste de Julien

Aucun (pas de migration, pas d'extension).
