# 1er déc. 2026 — « Brancher VRM » : un parcours, un état juste (lot brancher-vrm)

Branche `claude/brancher-vrm` (depuis `origin/main` 270e642d3, puis deux vrais merges d'`origin/main`). **PR #1639 ouverte,
PAS fusionnée** : consigne de Julien du 1er déc. au soir (« ne fusionne rien tant que l'autre session n'a pas fini »). Aucune règle métier ni de sécurité ne change ; l'extension n'est pas touchée (aucune version).

## 1. La demande

Julien veut une app qu'un DÉBUTANT comprend en 3 secondes. Une revue a trouvé quatre groupes d'écrans, sur le même sujet
(brancher VRM à ses comptes et à son navigateur), qui se contredisaient :
1. « Ordinateur serveur » : 226 mots, 7 phrases longues, jargon (« veille rapide », « profil de navigateur »).
2. « Tout va bien ? » : « Dernière capture », « File pas lue », points gris sans signification, quatre « Pourquoi ? » empilés.
3. « Mes comptes » et « Comptes liés » : deux écrans aux noms proches ; « Pro ou particulier : — · profil pas encore lu »
   répété sur chaque carte ; « Aucun ordinateur n'a donné signe de vie… 5.436 ».
4. « Extension » et le panneau « État des actions » : « Lié » à côté de quatre étapes « pas encore » ; « Tout est à jour »
   à côté de « Pour agir, ouvre VRM sur ton ordinateur ».

## 2. Ce qui est construit

### La règle — `src/brancher/etatBrancher.js` (pure, sans React ni réseau)
Elle ne recalcule rien : elle LIT `pageExtension` (src/extension/peutFaire.js : `etatNavigateur`, l'ouverture et la
dernière lecture de chaque compte, la vérification, « Tout arrêter »), la fraîcheur des lectures (la règle « En ligne » du
§5 : plus de 24 h ⇒ à confirmer) et `lignesServeur` (src/ordinateurServeur.js). Elle rend quatre étapes et UN verdict :
- **1 Installer l'extension** — ordinateur : la règle du navigateur ; téléphone : le relais de son ordinateur, sinon ses
  lignes `ext_appareil_*` (écrites sous SA session : une ligne = une extension de CE compte VRM).
- **2 La connecter à ton compte VRM** — `ok`/`maj`/`retard` (la session est vérifiée avant la version) ⇒ fait ;
  `vrm`/`autre-vrm` ⇒ à faire (« Connecter ») ; téléphone : une extension vivante (24 h) ⇒ fait, sinon « rallume ton
  ordinateur ».
- **3 Ouvrir chaque compte vendeur** (Vinted, Leboncoin, Vestiaire, eBay) — branché = ouvert, ou lu il y a moins de 24 h ;
  vérification (captcha) ⇒ « reprends » ; eBay délié ⇒ « relie » ; dates de lecture pas lues ⇒ **pas su** (jamais « à ouvrir »
  sur un pas su) ; une liste pas lue ⇒ pas su ; un compte retiré de ses totaux n'est ni montré ni compté.
- **4 (facultatif) Mode ordinateur allumé** — un profil prêt ⇒ fait ; sinon « Facultatif ». Ne bloque jamais, ne rend jamais
  « prêt » à lui seul.
- **Le verdict** : la PREMIÈRE étape requise pas faite le dit (« À faire : installe l'extension », « À faire : ouvre le
  compte atelier_b », « Pas su : la connexion », « Je vérifie… ») ; toutes faites et rien d'arrêté ⇒ « Prêt : 3 comptes
  branchés ». **Jamais « prêt » si une étape requise est à faire, pas sue ou en cours.** « Tout arrêter » allumé ⇒ « À faire :
  reprends les actions ».

### Les lectures — `src/brancher/useBrancher.js`
Celles de l'ancienne page Extension (projections, jamais `select=data`), déplacées telles quelles et partagées par
« Brancher VRM » et « Mes comptes » ; `usePresencesServeur` déplacé d'`EcranServeur.jsx` (inchangé).

### Les écrans
- **« Brancher VRM »** (`?tab=extension`, l'ancienne page « Extension », renommée partout : `nav.extension`) : en tête UN état
  (une icône, quelques mots, UN bouton plein verbe) ; la checklist cochée sur les vrais états, chaque étape avec son bouton
  (jamais celui du verdict une 2ᵉ fois) et, sous « Pourquoi ? », le détail technique (versions, autres navigateurs, la phrase
  de l'extension, chaque compte et sa lecture). Partis : la carte « Comptes détectés et liés » (le « Lié » de la contradiction)
  et l'ancien pas-à-pas. Restent dessous : avertissements, « En direct », la file, la santé des comptes, ce que VRM peut faire
  compte par compte, les autres navigateurs, « Observer Vinted ».
- **Le panneau d'état de la pastille** : « Tout est à jour (3 comptes) » devient « 3 comptes lus · agir depuis l'ordinateur »
  (`br.panneau.lus`) — plus de contradiction avec « Pour agir, ouvre VRM sur ton ordinateur ».
- **« Mes comptes »** = l'ancien « Mes comptes » + « Comptes liés » (`?tab=adistance` ET `?tab=vintedaccounts` rendent le MÊME
  écran ; Paramètres → « Mes comptes » ; le Menu garde sa tuile) : la phrase commune une fois (« VRM lit ces comptes pour toi »),
  une rangée par compte (logo du site, nom, UNE étiquette : Branché · À ouvrir · À reprendre · Délié · Pas su), eBay compris ;
  la légende sous « Pourquoi ? ». La fiche d'un compte porte **« Réglages du compte »** : la carte de Comptes liés telle quelle
  (`VintedAccounts mode="fiche"` : nom, rôle, e-mail, téléphone, Pro ou particulier, dans les totaux, supprimer des données,
  bloquer ; eBay/Leboncoin/Vestiaire : `ComptesAutresSites seul` : relire, relier, délier, ouvrir). Ce qui vaut pour tous
  (comptes masqués « Tout réafficher », déjà relié ailleurs, « Revoir l'accueil des comptes reliés ») : `mode="global"` sous la
  liste. « Ton ordinateur » : « Aucun ordinateur branché », le détail 5.436 et le guide sous « Pourquoi ? ». Les textes qui
  disaient « Paramètres → Comptes liés » disent « Mes comptes » (5 langues).
- **« Ordinateur serveur »** : un chiffre clé (« 0 compte branché », « — » si pas su) et « Brancher un compte » (le plein) ⇒
  une feuille pas à pas (6 étapes, une à la fois, « Suivant », la règle « jamais deux comptes » à la fin) ; les profils dessous
  (sans « veille rapide » sur la rangée) ; la vitesse et les règles sous « Pourquoi ? ».
- **« Tout va bien ? »** : une ligne par souci (à faire d'abord, puis pas su « — » avec sa raison, puis en cours) ; ce qui va bien
  est replié dans UNE ligne (« 4 points vont bien ») ; plus de point gris : vert = ça va, encre = à faire. « Dernière capture »
  ⇒ « Lectures reçues », « File des favoris / File pas lue » ⇒ « Messages aux favoris / Pas lus ».
- Couleurs : aucune teinte d'accent (étiquette verte pour fait/branché, encre et gras pour à faire, gris pour le reste) ;
  jetons `--n-*` seulement (src/extension/extension.css, bloc « lot brancher-vrm »).
- Textes : `src/i18n/langues/*/brancher.js` (fr, en, es, it, de). Quoi de neuf : `brancher-vrm`.

## 3. Preuves

| contrôle | résultat |
|---|---|
| `audit-brancher-vrm` (NEUF, la VRAIE `peutFaire.js`) | **52 verts** : A1–A28 (cinq états, téléphone, vérification, tout arrêté, eBay, facultatif, compte retiré) ; **B1 invariant sur 4 000 combinaisons au hasard** (graine fixe) : jamais « prêt » si une étape requise n'est pas faite ; B2 le verdict nomme la première étape pas faite ; C les phrases dans 5 langues ; D les écrans (plus de « Lié », plus de « Tout est à jour » dans le panneau…) ; N la navigation (routes montées, appels de navigation, tuiles du Menu, Paramètres, l'ancienne route, 43 écrans montés comme sur main). `--prouve` : **9/9 mutations rouges**. Sur l'arbre d'`origin/main` : **11 rouges** (la règle absente, D1–D9 dont la contradiction D2/D3, N5) |
| banc `brancher-vrm` (NEUF ; vrai `dist/`, extension simulée, données inventées ; 5 états × 390 tactile / 1512 × clair / sombre, plus Mes comptes, l'ancienne route Comptes liés, la fiche, Ordinateur serveur et sa feuille, Tout va bien) | **156 verts, 0 rouge** sur le build du dernier merge ; sur le `dist/` d'`origin/main` : **46 rouges** |
| bancs portés sur la RÈGLE (data-br-*) | `extension-claire`, `extension-attente`, `ordinateur-serveur` (vitesse sous « Pourquoi ? », étapes dans la feuille), `tout-va-bien-sondes` (le repli se déplie) |
| audits voisins | traduction, quoi-de-neuf, extension-claire 75, icones, boutons-natifs, textes-courts, parametres 19/19, deja-relie, comptes-emails-ligne, ordinateur-serveur 63, a-distance 73, ext-5438 65, pastilles-menu, coherence, style-vintex : verts |

## 4. Captures (à regarder par Julien avant la fusion)

`docs/design/avant-apres/brancher-*-avant.png` / `-apres.png` (données inventées, < 70 Ko chacune) : Brancher VRM (prêt, rien
installé), Mes comptes, Comptes liés → fiche, Ordinateur serveur, Tout va bien ; plus des « après » seuls (1512 clair, sombre,
pas su, feuille pas à pas). Passe de finition faite après la 1re série (marges, un seul plein, pas de doublon de bouton,
« Pourquoi ? » seulement où il sert, étapes en attente « Ensuite » sans bouton, Ordinateur serveur sans rangée qui répète le chiffre).

## 5. ÉTAT À LA REPRISE

- Bancs hors CI qui lisent encore les CARTES de l'ancien écran « Comptes liés » sur `?tab=vintedaccounts`
  (`comptes-lies`, `comptes-annonces`, `type-compte`, `vague2-comptes`, `vinted-pro`, `revue-21oct`, `a-trancher`) : les cartes
  sont désormais dans la fiche du compte (toucher la rangée). À porter (ouvrir la fiche avant de lire) — aucun n'est en CI.
- `VintedAccounts mode="complet"` (l'écran d'avant) n'est plus rendu nulle part : gardé une session, à retirer ensuite.
- Gestes de Julien : regarder les captures, dire « fusionne » (ou ce qui ne va pas).

## 6. 2 déc. — « Trop de texte, pas assez de graphisme », « je ne veux plus de texte » (Julien, via la coordination)

- **Le verdict** : une grande icône d'état (64 px), une étiquette (Prêt · À faire · Pas su), un titre de 1 à 3 mots
  (« 2 comptes branchés », « Installe l'extension », « Ouvre boutique_a »), UN bouton verbe.
- **La progression** remplace la liste : quatre ronds illustrés (paquet · lien · personnes · ordinateur) reliés par un trait
  qui se remplit, une GROSSE coche verte sur ce qui est fait, l'anneau d'encre sur l'étape en cours, gris « Ensuite » pour la
  suite, pointillé pour la facultative ; sous « Comptes », le logo de chaque compte et sa coche. Les phrases (versions,
  navigateurs, lectures) sont sous UN « Pourquoi ? » ; tout le reste de la page (en direct, santé, ce que VRM peut faire
  compte par compte, autres navigateurs, « Observer Vinted ») est replié sous « Détails ». Les rangées portent toujours
  `data-br-etape` / `data-br-etat` (les bancs jugent la règle, pas le dessin) ; le verdict porte `data-br-verdict-etape`.
- **Mes comptes** : plus de phrase au premier niveau (la phrase commune et la légende sous « Pourquoi ? » ; la règle des 24 h
  des gestes à distance aussi). **Ordinateur serveur** : le chiffre en grand (40 px), son libellé dessous.
- Preuves après ce passage, sur le build du dernier merge d'`origin/main` : `audit-brancher-vrm` 52 verts (D4 porté : aucune
  phrase au premier niveau) ; banc `brancher-vrm` **156 verts, 0 rouge** ; `tout-va-bien-sondes` 128 verts ; `extension-attente`
  3 verts ; `extension-claire` 51 verts, 1 rouge **déjà rouge sur origin/main** (« toucher la pastille ouvre la page ») ;
  `ordinateur-serveur` 68 verts, 4 rouges (1512-clair, texte des rangées vide) — **origin/main en a 10** sur le même banc ;
  `a-distance` : les contrôles de Leboncoin passent seuls (`UN=miroir`) mais rougissent après les parcours qui précèdent (état
  du banc), « Aujourd'hui : Ton ordinateur… » rouge aussi sur origin/main. `libelles.js` remis tel quel (`audit-composants`).
