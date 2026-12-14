# 12 déc. 2026 — Les dix premières minutes d'un inconnu (premier-contact)

Julien : « si on arrive sur le site, on puisse se comprendre sans avoir besoin de m'appeler ».
Branche `claude/premier-contact-12dec`. Rien n'a été écrit dans la vraie base : le chemin a été joué sur
des bases INVENTÉES (`scripts/bancs/_ux-harnais.cjs`, `_minipgrest`) et le mode exemple.

## Le chemin joué (390 et 1512, sombre)

Accueil → inscription → e-mail à confirmer → première ouverture (compte vide) → « Bien démarrer » →
installer l'extension → relier un site → premières données → premier geste. Captures « avant » :
`scratchpad/captures-12dec/premier-contact/avant/`, « après » : `…/apres/`.

## Où un inconnu restait coincé (et ce qui a changé)

| point | avant | après |
|---|---|---|
| Installer l'extension (zip) | quatre phrases, aucune image | une image par pas (`src/parcoursNouveau/ImagesInstallation.jsx`, SVG dessinés, aucune capture d'un vrai navigateur) : le zip qui donne UN dossier `VRM-extension`, le « Mode développeur », « Charger l'extension non empaquetée », le retour sur VRM qui dit « dans Chrome · répond » |
| Bien démarrer sur iPhone | « Laisse VRM ouvert sur l'ordinateur » au-dessus de « Installe Orion » | la ligne d'état se tait tant que les pas sont montrés (`pasMontres`) |
| « Compte capté » | mot technique | « Compte reconnu » / « Reconnu » |
| Aujourd'hui à 1512, compte neuf | « Tout va bien », « — vendu », « Lecture… » sans fin, aucun plein | « Aucun compte relié » ; l'état vide v4 avec LE plein « Relier un compte » (`data-v4-sans-compte`) |
| Achats, Messages (compte neuf) | « Aucun compte Vinted lié · Installe l'extension, puis ouvre vinted.fr connecté », bouton gris | « Relie ton premier site » + une phrase par écran + LE plein « Relier un site » (`data-vide-premier-site`) ; l'ancien texte reste pour qui a déjà des sites lus |
| Argent à 1512 | « Ce calcul part de tes ventes Vinted… », aucun plein | l'état vide v4 du téléphone vaut aussi à l'ordinateur (`videCompte`) |
| Boutons « Se connecter », « Créer mon compte », « Imprimer 4 cartes » | ardoise pâle #C9D6E3, éteint = opacité | le plein v4 (`--n-v3-actif` / `--n-v3-sur-actif`) ; éteint = la plaque grise et son texte gris |
| Offres de l'accueil | « +3 €/mois par compte de plus » (non vendu), « Gratuit pour l'instant » à côté de « 7 jours d'essai gratuit » | « · bientôt » après le supplément tant que `COMPTE_SUP_OUVERT` est faux ; « Ensuite, 7 jours d'essai gratuit » tant que `ACCES_OFFERT` |
| Bandeau « Exemple — données inventées » à 390 | trois lignes | le titre sur sa ligne, les gestes dessous |
| Inscription | « Prénom (facultatif) » en étiquette ET en indication ; « Pas encore de compte ? Regarde VRM rempli » SOUS le formulaire d'inscription ; apostrophes droites et courbes mêlées | indication « Comment on t'appelle ? » ; le lien d'exemple seulement à la connexion ; apostrophes courbes partout dans `auth.*` (fr) |
| Phrase de la porte d'entrée | « La clé publique de cette page lit encore les données… le verrou (RLS) » | « Les comptes ne sont pas encore (bien) séparés. Tu peux te connecter. Attends avant d'inviter quelqu'un. » ; base fermée : « C'est le serveur qui sépare les comptes, pas la page. » (banc `premierjour` suivi) |
| Porte sans abonnement quand le paiement est fermé | « Ton abonnement VRM · Paiement pas encore ouvert, rien prélevé » | « Les abonnements ouvrent bientôt. Ton compte est créé, rien n'est prélevé. Reviens un peu plus tard. » — ⚠️ cette porte n'apparaît que si la base refuse la LECTURE (`lecture` absent) : avec la 027 (appliquée le 10 nov.), c'est l'aperçu flouté qui s'ouvre |
| Exemple : « — » en attente / disponible | la ligne `harvest_111_billing` de l'exemple avait une forme que personne ne lit (`user_balance`) | la forme que l'extension range (`main`, `escrow`) ; même correction dans `scripts/films/_monde.cjs` |

## Pas changé, exprès

- L'écran « confirme ton e-mail » est lourd (deux fois le même message, un long texte « appui long »),
  mais il appartient au lot du cycle des mails (son audit veut le champ visible).
- L'étape « Ouvre tes sites » attend qu'un compte soit reconnu (par conception ; « Passer » existe).
- L'adresse de contact (`src/contact.js`) contient « vinted » : décision du propriétaire, signalée seulement.
- Les images de la page d'accueil (`public/accueil/*.webp`) ne sont pas refaites ici : le mode « catalogue »
  des captures n'a pas de photo (des lettres à la place) par conception ; à refaire par `scripts/accueil-captures.cjs`.

## Le banc

`scripts/bancs/premier-contact.cjs` (parties X, V, C ; 390 et 1512) :
- X : Bien démarrer ouvert sur l'extension — Chrome : mode zip, 4 images, le dossier `VRM-extension` ;
  iPhone : la ligne d'état ne contredit pas les pas.
- V : compte neuf, sans site lu — Aujourd'hui, Ventes, Achats, Messages, Argent : du texte, UN seul plein,
  aucun mot de la liste `JARGON`, et le plein mène à Mes comptes.
- C : la carte « Bien démarrer » 0/3 (extension, compte, lecture), partie quand tout est prouvé.

## Preuves (12 déc.)

- Après (build de la branche) : X, V et C verts à 390 et 1512 (joué écran par écran avec `ECRANS=` : la machine
  partagée faisait planter les pages par manque de mémoire, jamais une règle).
- Avant (un build de `main` du 12 déc. au matin, sans ce lot) : rouge sur V2 (aucun plein) à Aujourd'hui, Achats,
  Messages et Argent à 1512, et sur Achats à 390 ; rouge sur V4 (« Tout va bien », « vinted.fr ») ; rouge sur X1 (aucune
  image) et X2 (« Dans Safari » au-dessus des pas d'Orion).
- Pas fait : une mutation reconstruite (chaque build prenait 5 essais tués par la mémoire) ; l'exemple « Voir en exemple »
  n'a pas été rejoué dans un navigateur après la correction du porte-monnaie (la forme est celle que lit `fetchWalletEscrow`).
  « Aucun bordereau à imprimer » dans l'exemple reste à comprendre (le bordereau `email_bord_62000` est là).

## Revue du coordinateur (12 déc., après-midi)

- Aujourd'hui sans compte : la liste « Bien démarrer » + UN plein « Relier un compte » ; plus la ligne « Aucun compte relié »
  (`LigneAlertes` se tait sans compte, sur tous les écrans), plus le titre en double (`VideV4` sans titre quand la liste est là),
  plus « Mis à jour à l'instant » ni « Relire » (`TeteDroite sansCompte`).
- Le même verbe partout : « Relier un compte » (Aujourd'hui, Ventes, Achats, Messages, Argent).
- Achats : la liste vide ne dessine plus ses filets (`.vrm-buy-list:empty`) ; le scanner (en-tête du téléphone et latérale de
  l'ordinateur) est caché tant qu'aucun compte n'est relié.
- Image 3 : le nom du dossier à droite de l'icône, dans le cadre.
- Banc : V5 (même verbe), V6 (aucun filet sur toute la largeur), V7 (rien de dit deux fois, ni « Mis à jour », ni scanner).
  Après : 93 vérifications vertes (390 et 1512, joué écran par écran). Mutation sur le build (règle `:empty` retirée du CSS,
  scanner remis dans le JS) : V6 et V7 ROUGES sur Achats 390.

## Décision de Julien (12 déc., soir) : plus aucun tuto d'installation

« Ne fais pas ces tutos pour installer l'extension. Je vais bientôt la mettre dans Google Chrome. »
Remplace la ligne « une image par pas » du tableau ci-dessus (les images sont RETIRÉES).

- **Une constante** : `src/extensionLien.js` — `EXTENSION_STORE_URL = ''` (aucune adresse inventée) ;
  `lienAjouterExtension()` rend la fiche si elle est posée, sinon `/VRM-extension.zip`. `LIENS_BOUTIQUES.chrome`
  (`src/navigateursServis.js`) la lit, donc `installerExtensionIci()` et `installationIci()` passent seuls en
  mode boutique le jour où elle est remplie. Le centre d'aide la lit aussi (`[texte](@extension)` dans
  `scripts/aide-contenu.cjs`, remplacé par `scripts/aide-generer.cjs`) : **relancer `node scripts/aide-generer.cjs`
  après l'avoir remplie.**
- **Retiré** (un bouton « Ajouter l'extension » à la place, `tr('dm.ext.ajouter')`, `data-ajouter-extension`) :
  - Bien démarrer : les 4 images (`ImagesInstallation.jsx` supprimé, CSS `.dm-img*`), le groupe « Comment l'installer »
    et ses pas numérotés (zip et boutique) ; clés `pc.img.*`, `dm.ext.pas.*`, `dm.ext.groupePas`, `dm.ext.boutique`,
    `dm.ext.telecharger` retirées des 5 langues ;
  - la carte du parcours (Aujourd'hui) : « Télécharge-la, puis installe-la… » ⇒ « Ajoute l'extension {ou}. »
    (`nouveaux.parcours.ext.ligne`), bouton « Ajouter l'extension » ;
  - le guide (`src/ecrans/Guide.jsx`) : la liste « décompresser / Mode développeur / Charger… » ; boutons
    « Installer depuis la boutique » et « Télécharger l'extension » ⇒ « Ajouter l'extension » ;
  - l'accompagnement animé (`src/bienDemarrer/`) : Chrome/Edge n'a plus de marches (`MARCHES_EXTENSION.chromium = 0`),
    le geste dit « Ajouter l'extension » ;
  - l'aide : FAQ de Paramètres (`src/aideEcrans.js`), fiche « Installer l'extension » (`src/aideFiches.js`), article
    `/aide/extension` (un bouton, deux phrases ; `.bouton` dans `public/aide/aide.css`) ;
  - l'écran « Ordinateur serveur » : `srv.e.extensionSous` (5 langues) ⇒ « Touche « Ajouter l'extension » », la rangée
    est le lien ;
  - clés mortes `pn.extension.o1–o3, i1–i3, a1–a2, telecharger, aide, page` (5 langues).
- **Gardé, exprès** :
  - les consignes de MISE À JOUR du zip (`MajExtension.jsx` `majext.*`, Comptabilité, Paramètres, note « Mettre à jour »
    de l'aide, `api/_lib/garde-capture.js`, `src/fiabilite/regles.js`) : elles servent ceux qui ont déjà le dossier, et
    `audit-extension-zip` exige « Dézippe » + « remplace » (sans ⟳, Chrome garde l'ancien code). À retirer le jour où la
    fiche Chrome existe ;
  - Orion (iPhone, `#orion`, `#raccourci` de l'aide, marches `acc.ext.orion.*`) : pas de boutique Chrome sur iPhone,
    seul chemin qui existe ; à revoir avec la fiche ;
  - l'accueil : aucun tuto, seulement le lien « L'installer » vers `/aide/extension` (désormais un bouton).
- **Bancs** : `premier-contact` X1 juge désormais : aucun `[data-pc-image]`/image/pas numéroté, aucun mot du pas à pas
  (dézippe, mode développeur, non empaquetée, chrome://extensions, charger l'extension, VRM-extension), UN SEUL
  `[data-ajouter-extension]` visible, `<a>` « Ajouter l'extension » vers `/VRM-extension.zip` avec `download`, ≥ 44 px.
  `parcours-arrivee` D1 et `audit-parcours-arrivee` R7 : « Ajoute l'extension … » et le bouton « Ajouter l'extension ».
  `audit-demarrage-guide` G3g/G3h : Edge, aucune marche, le geste « Ajouter l'extension ». `ux-reglages` B6 : la feuille
  de l'extension ne contient aucun mot du pas à pas (banc hors CI, déjà rouge ailleurs, B6 pas rejoué ici).
- **Preuves** : build de la branche — `premier-contact` 95 OK, 0 KO (X 11, V 5 écrans × 16, C 4 ; 390 et 1512, écran par
  écran) ; `parcours-arrivee` tout vert. Le build d'avant (images) : X1 ROUGE sur 5 contrôles (images, mots, bouton
  unique, zip, 44 px). `audit-parcours-arrivee` copié dans l'arbre d'avant : R7 ROUGE (« Télécharge-la, puis installe-la »).
