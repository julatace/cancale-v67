# 2 déc. 2026 — « Ajouter un compte » dans « Mes comptes » (lot ajout-compte)

Branche `claude/ajout-compte`, bâtie sur `claude/brancher-vrm` (PR #1639, « Brancher VRM », pas encore fusionnée au départ).
**PR ouverte, PAS fusionnée** : Julien valide d'abord les captures et la vidéo. L'extension n'est pas touchée (aucune version) :
l'app reconnaît un compte ajouté avec ce qu'elle lit déjà (table `vinted_accounts`, comptes lus des autres sites, compte de
l'onglet de SON extension).

## 1. La demande

Julien (capture de l'écran « Comptes » de Kops) : « Je veux que les comptes soient ajoutés à VRM même s'ils ne sont pas connectés
à Vinted, je veux que tout soit parfait, qu'on ait des animations pour qu'on comprenne tout. » Pas repris de Kops (non demandé,
ou contraire aux règles) : l'achat de comptes, l'achat automatique, la quarantaine, les groupes, le « score d'utilisation ».

## 2. Ce qui est construit

### La règle — `src/comptesAjoutes.js` (pure)
- **`lireSaisieCompte(site, texte)`** : `vinted.fr/member/123456-pseudo` (tous les pays de Vinted, avec ou sans `https://`,
  `/fr/member/…`, avec requête) ⇒ l'identifiant 123456 = `vinted_user_id` (§5 : c'est l'identité ; la forme est celle que l'app
  construit elle-même, `https://www.vinted.fr/member/{uid}`). Le pseudo du lien n'est qu'un NOM affiché.
  Un pseudo tapé seul, un NOMBRE tapé seul (un pseudo peut être fait de chiffres) et les liens Leboncoin, eBay, Vestiaire ⇒
  « à confirmer », sans identifiant. Un lien d'un autre site ⇒ « Lien d'un autre site » ; un domaine qui imite Vinted ⇒ refusé ;
  un texte qui ressemble à un mot de passe, à « pseudo:secret » ou à un e-mail ⇒ « Jamais de mot de passe », rien n'est gardé.
- **La ligne `vrm_comptes_ajoutes`** (`{ v, rev, comptes: [{ site, id, pseudo, lien, at }] }`, liste blanche, 200 au plus) :
  à SON nom (`withOwner`), comparer-et-échanger sur `data.rev` (`src/ligneCas.js` `modifierLigne`), lecture ratée ⇒ RIEN écrit.
  Jamais la ligne `main` ; l'extension ne l'écrit jamais.
- **`listeComptes({ vus, ajoutes, masques })`** : les comptes VUS par l'extension (leur étiquette de « Brancher VRM ») puis les
  ajoutés pas encore vus. Un ajout dont l'identifiant est vu = UNE rangée « Connecté » (jamais comptée deux fois). La liste d'un
  site pas lue ⇒ « À vérifier » (« pas su » ≠ « pas connecté »). Un compte retiré de ses totaux n'est ni montré ni compté.
- **Jamais relié par ressemblance** : un ajout « à confirmer » n'est relié à un compte vu que par SON toucher
  (`confirmerCompte`, « C'est lequel ? » → « C'est lui ») ; même un pseudo identique au caractère près ne relie rien seul.
  `propositions` met le pseudo égal en tête de la liste proposée, sans plus.
- **Hors offre** (`horsOffre`) : la règle existante d'`api/_lib/plan-regle.js` (`venteHorsPlan`, `venteAutreHorsPlan`) sur
  l'identifiant ; un compte d'achats ou personnel (`vrm_roles_comptes`) n'est jamais hors offre ; sans identifiant, Pro ou
  pas su ⇒ jamais. Une étiquette « Hors offre », rien n'est supprimé.

### L'écran — « Mes comptes » (`src/aDistance/EcranADistance.jsx`, forme dans `src/aDistance/AjoutCompte.jsx`)
- **« Ajouter un compte »** = LE bouton plein de l'écran (barre du bas). La feuille : les quatre plateformes (logos), puis
  l'animation « où copier le lien », le champ « Lien du profil ou pseudo », l'identifiant trouvé (« n° 41000009 · Trouvé ») ou
  « À confirmer » montré AVANT d'ajouter, « Ajouter ». Aucun champ de mot de passe.
- Le compte apparaît TOUT DE SUITE (montré avant la réponse de la base, retiré et dit si l'écriture échoue).
- **Onglets d'état avec compteurs** : Tous · Connectés · Pas encore · À vérifier. **État vide** : une illustration et
  « Ajoute ton premier compte ».
- Toucher un compte « Pas encore connecté » ⇒ la feuille « Le connecter » : l'animation en 3 temps, « Ouvrir Vinted » (plein),
  « C'est lequel ? » pour un pseudo seul, « Retirer de VRM » (un toucher, toast « Annuler ») ; la règle sous « Pourquoi ? ».
- **Connecté sans geste** : dès que la table `vinted_accounts` (l'extension l'écrit) ou l'onglet de SON extension (connectée à
  CE compte VRM) montre le même identifiant ⇒ « Connecté », la coche se dessine. La mémoire « il était en attente » est sur
  l'appareil (`vrm_aj_en_attente`, une commodité) : la coche joue aussi à la visite suivante.
- Textes : `aj.*` dans `src/i18n/langues/{fr,en,es,it,de}/brancher.js` ; « Quoi de neuf » : `ajout-compte`.

### Le mouvement (`src/aDistance/aDistance.css`, bloc « lot ajout-compte »)
- Transform et opacity seulement (l'audit lit chaque `@keyframes nAj*`).
- La coche : rond 200 ms, trait court 180 ms, trait long 240 ms (620 ms) ; « Connecté » se pose à 560–920 ms ; la rangée glisse
  vers sa nouvelle place (FLIP, 420 ms, `useGlisse`).
- Les explications : boucle douce de 6 s (téléphone : profil → Partager → Copier le lien → « Lien copié » ; navigateur : vinted.fr
  sur ce compte → l'extension VRM s'allume → la coche dans VRM), les trois mots-étapes s'allument en même temps.
- Mouvement réduit : aucune animation, les trois étapes en images fixes côte à côte, l'état final affiché, pas de glissement.

## 3. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-ajout-compte.cjs` (NEUF ; vraie règle, vraie `ligneCas.js`, vraie `plan-regle.js`) | **58 verts** : A identité du lien (5 formes, pseudo, nombre, 3 sites, autre site, imitation, 4 secrets) ; B 50 comptes au même pseudo ⇒ aucun relié, « C'est lui » seul relie ; C compté une fois, compteurs exacts ; D pas su ⇒ « À vérifier » ; E hors offre ; F lecture KO (500, réseau) ⇒ ni POST ni PATCH, création à SON nom, PATCH gardé par `data->>rev` ; G écran, aucun mot de passe, aucune requête à Vinted, transform/opacity, < 1,2 s, mouvement réduit, 5 langues. `--prouve` : **11/11 mutations rouges**. Sur l'arbre d'`origin/claude/brancher-vrm` : **14 rouges** |
| banc `scripts/bancs/ajout-compte.cjs` (NEUF ; vrai `dist/`, extension simulée, données inventées ; 390 tactile et 1512, clair et sombre, plus mouvement réduit et la vidéo) | **75 verts, 0 rouge** sur le build du dernier commit (état vide ; ajout en 28 ms, « Pas encore connecté », Tous 3 / Pas encore 1, ligne à SON nom rev 1, `main` intacte ; « Le connecter » joue 8 animations ; extension voit le compte ⇒ « Connecté » + coche, toujours UNE rangée ; pseudo seul `atelier_b` jamais relié au compte `atelier_b`, proposé dans « C'est lequel ? » ; « Retirer de VRM » ; onglets ; 44 px ; aucun mot de passe ; aucune requête vers Vinted ; mouvement réduit : trois images fixes, zéro animation) |
| audits voisins | traduction 45, quoi-de-neuf, icones, style-vintex, brancher-vrm 52, boutons, textes-courts : verts |

## 4. Captures et vidéo (données inventées)

`docs/design/avant-apres/ajout-compte-*.png` (13 captures, < 125 Ko) et `docs/design/video/ajout-compte-390.webm` (30 s, 390 px :
l'ajout, « où copier le lien », la rangée « Pas encore connecté », « Le connecter », puis « Connecté » et la coche).
Passe critique faite après la 1re série : la lueur verte sur la rangée retirée (elle cassait le filet de la rangée), « Pas encore
connecté » en gris neutre (l'encre grasse criait), toasts courts (2,5 s ; 6 s avec « Annuler »), doigt de l'image fixe déplacé
(il cachait « Copier le lien »), logos réduits dans les images fixes, onglets à 44 px pleins.

## 5. Ce qui est SUPPOSÉ (jamais vu chez lui)

- Que l'identifiant d'un lien Leboncoin / Vestiaire soit celui que l'extension relève : pas vérifié, donc pas utilisé (ces
  comptes sont « à confirmer » et se relient par son toucher). eBay se relie toujours par « Relier eBay » (OAuth).
- Quand un compte ajouté se connecte, l'accueil des comptes reliés (`src/CompteRelie.jsx`) s'ouvre aussi, comme pour tout compte
  neuf : la coche se dessine dessous. Le banc marque l'accueil comme vu pour isoler la coche.

## 6. ÉTAT À LA REPRISE

- Gestes de Julien : regarder les captures et la vidéo, dire « fusionne » (ou ce qui ne va pas). Fusionner APRÈS #1639.
