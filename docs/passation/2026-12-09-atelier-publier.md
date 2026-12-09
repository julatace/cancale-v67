# 9 déc. 2026 — Atelier : publier sur plusieurs sites d'un bouton (ext. 5.589.0)

Demande de Julien (9 déc.) : « Ok pour publier sur les 3 sites d'un seul bouton depuis
l'atelier, mais ça doit bien être fait. »

## Ce qui est livré

**Fin de l'atelier (le « + ») → écran « Où vendre »** (`src/atelier/Publier.jsx`, règle pure
`src/atelier/publier.js`) :
- tuiles N°, case du Stock (lue dans `vrm_slots` / `vrm_meubles`), prix, prix mini ;
- un interrupteur par compte (photo et pseudo par `CompteV4`, un compte par site) ; un compte
  que `peutAgir` refuse est éteint, avec sa raison courte (`cleCourte`) ;
- UN bouton plein « Publier sur N sites ». Le prix passe par `gardePrixRegle` (plancher = prix
  mini, sinon achat + 10 %) : sous le plancher ⇒ bloqué, écart fort ⇒ SA case de confirmation.

**Aucun chemin neuf** :
- **Vinted** : tâche `vinted` de la file `vrm_aussi_file`, exécutée par l'extension
  (`faVintedTache`, background.js) qui lance le dépôt EXISTANT `vrmDepotLot` en mode publier,
  par l'onglet vinted.fr. Rien ne part sans compte ouvert, avec un autre compte que celui
  demandé, ni pendant un autre dépôt ; la tâche passe « en cours » AVANT le dépôt (jamais
  deux) ; un champ manquant ⇒ `a-choisir` avec les options ; issue traduite par
  `faDepotIssue` : « fait » seulement avec `enLigne` ET un `itemId`. Plafonds, captcha,
  prudence : ceux du dépôt, intacts. Déclencheur : ouverture d'un onglet vinted.fr (au plus
  une fois par 60 s) en plus du tick existant. Aucune requête de VRM vers Vinted.
- **Leboncoin, Vestiaire** : la même file, comme « Autres sites » d'En attente. Les questions
  de la fiche (catégorie…) sont posées AVANT l'envoi (`feuilleAussi`) : « Catégorie à
  choisir · Choisir », la réponse part avec la tâche.
- **eBay** : `preparerEbayEnAttente` puis `publierBrouillonEbayMaintenant` (src/ecrans/Ebay.jsx),
  SKU `VRM-{N°}`, catégorie demandée d'abord ; jamais « livraison gratuite », jamais d'étiquette.

**Suivi site par site** (« Publication ») : En file (« Part dès que Vinted est ouvert ») →
En cours → Relecture → **En ligne seulement quand l'annonce est VUE** (`vusEnLigne`, par
identité : id d'annonce, référence, SKU) ; un échec donne SON geste. « Reconnue partout »
seulement si tous les sites sont vus. L'état vit dans `fiche.atelierPub` : on rouvre la
publication depuis En attente (« Suivre la publication ») après avoir fermé l'app.
`demandesFile` saute un site déjà actif ou fait : jamais deux publications du même N° sur un site.

Extension **5.589.0** (5.587 et 5.588 prises par d'autres PR ouvertes), capacité
`vintedfile` dans `EXT_CAPACITES`, zips régénérés. Textes `atvp.*` en 5 langues, ligne dans
Quoi de neuf (`atelier-publier`).

## Preuves

- `scripts/audit-atelier-publier.cjs` : 29 verts, 7/7 mutations ; règle pure, **50 paires
  identiques** (aucune désignée sans identité), le **vrai background.js** (`_fond-vm`) : sans
  compte / autre compte ⇒ rien, bon compte ⇒ un dépôt, « en cours » d'abord, sans `enLigne` ⇒
  « pas su », question ⇒ `a-choisir`. Rouge sur origin/main (règle absente).
- `scripts/bancs/atelier-publier.cjs` (outil `outils/atelier-publier/`) : 144 verts, 390 tactile
  et 1512, clair et sombre, fond Node relié à la page (vraie `faDemande`) ; `--prouve` : 4/4
  mutations vues (en ligne sans lecture, porte ignorée, garde ignorée, eBay sans catégorie).
  Extension absente ⇒ bouton éteint, raison dite, **rien dans la file**.
- `scripts/bancs/atelier-vente.cjs` : 161 verts (l'atelier finit sur « Où vendre »).
- Audits verts : file-aussi, coherence, extension-zip, traduction, quoi-de-neuf, icones,
  boutons, identite, agir-si-connecte, actions-app, fonctions-api.
- Captures regardées (A9 où vendre, A10 relecture, A11 un geste + choisir, A12 partout,
  P0 extension absente) : scratchpad de la session, `atelier/reel-publier/` (jamais dans le dépôt).

## Geste de Julien
Installer l'extension 5.589.0 et garder un onglet vinted.fr ouvert pendant une publication.
