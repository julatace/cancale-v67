# 7 déc. 2026 — Kops : tout capter, par identité (extension 5.572.0)

Julien (7 déc.) : « est-ce que l'extension capte absolument tout sur Kops … Il faut absolument que tout soit parfait,
irréprochable … intégrer les comptes qui sont connectés à Kops et qui ne le sont pas avec l'extension … dans VRM, leurs
achats, absolument tout » ; « sans être sur Vinted avec l'extension » ; « ça doit tout lire, même visuellement … pas
forcément obligé d'exporter » ; « Tout lire » qui clique partout, sauf ce qui écrit.

Branche `claude/kops-tout-capter`. Capacités `kopscapte` et `kopsparcours` (5.572.0). Preuves :
`scripts/audit-kops-capte.cjs` (fond réel + fausse kops.gg, `--mutations`), `scripts/audit-achats-outil-tiers.cjs`
(phase 1, mise à jour : 6 motifs, 3 scripts, phase 2 par identité).

## Ce que Julien doit faire

1. Installer l'extension **5.572.0** (remplacer le dossier, ⟳ dans CHAQUE Chrome).
2. Panneau VRM → Paramètres → **Achats d'un autre outil** → **Allumer** → **Autoriser** (Chrome demande le droit sur
   kops.gg : c'est SON clic, le droit reste facultatif ; « Éteindre » le rend).
3. Sur **kops.gg** : ouvrir **Comptes**, **chaque onglet d'Achats**, **une commande** (sa fenêtre : « Suivi du colis »,
   « Détails du produit »), puis **Messages**. Ou, plus simple : le bouton **« VRM · Tout lire »** en bas à droite de
   kops.gg (ou « Tout lire » dans le panneau) — VRM ouvre un onglet et lit tout seul, avec Pause et Arrêter.
4. Dans VRM : Réglages → « À distance / comptes » montre le tableau **Kops : N comptes, N achats lus, N à relier**, et
   chaque compte Kops pas connecté à l'extension apparaît comme compte d'ACHAT « via Kops ». Les achats sont dans
   Achats, Colis et Compta (étiquette « via Kops »).
5. En secours (ou en plus) : l'export Kops en **CSV** se lit par Achats → menu → Importer (sans extension).

Aucun onglet vinted.fr n'est nécessaire, aucun compte Vinted connecté à l'extension non plus : le compte de rangement
est son compte VRM, le compte d'achat est celui que Kops nomme.

## Ce qui est capté pour sûr

Deux sources, la même règle (identité Vinted exigée, sinon rien) :

**(1) Les réponses que la page kops.gg reçoit** (fetch, XHR, WebSocket ; n'importe quel hôte appelé par la page — l'API
peut vivre sur un autre domaine) — `tiers-forme.js` §PHASE 2 :
- **Achat** : n° de transaction et/ou id d'article Vinted (obligatoire), titre, prix (centimes ; un nombre entier ou sans
  devise ⇒ `montantIncertain` : montré, jamais posé comme prix d'achat), devise (autre que EUR ⇒ écarté, compté),
  statut et formulation Vinted, dates (commandée, expédiée, disponible, livrée, limite), transporteur, n° de suivi,
  point relais (nom, adresse du POINT seulement), code de retrait, photo, tailles, nombre d'articles, n° de conversation,
  compte d'achat (pseudo + identifiant Vinted). Une VENTE (rôle vendeur) est écartée.
- **Compte** : pseudo, identifiant Vinted (sous un nom Vinted explicite, jamais l'`id` interne de Kops), état (Actif,
  Quarantaine, Inactif). **Jamais** l'e-mail, un jeton, un mot de passe, la carte : les branches `email`, `token(s)`,
  `credentials`, `session`, `auth`, `card(s)`, `payment` ne sont jamais parcourues, un texte avec « @ » n'est jamais lu,
  et le relais puis le fond refont la liste blanche.
- **Conversation** : seulement le lien n° de transaction ⇒ n° de conversation (aucun message).
- Une réponse qui parle d'achats sans rien donner de sûr ⇒ son chemin réduit dans `inconnues` (pour la mesure) ; les hôtes
  d'API d'autres domaines ⇒ leur nom dans `ailleurs`.

**(2) La page affichée** (lecture seule, MutationObserver) — même fichier, §(2) :
- rangée d'achat **avec son identité** (lien `vinted.xx/items/{id}`, lien `…/transactions/{n°}`, ou attribut
  `data-transaction-id` / `data-item-id`…) : photo (img https), titre, prix « 25,63 € » (incertain), transporteur +
  n° de suivi (lien du transporteur), statut (mots connus), « Dépassé », date JJ/MM/AAAA, code « code : … », compte
  (pseudo exact d'un compte déjà lu) ;
- rangée **sans** identité : complète un achat déjà identifié par un n° EXACT (transaction ou suivi) écrit dedans,
  sinon rien et comptée **« à relier »** (« ouvre la commande pour la relier ») ;
- **fenêtre d'une commande** (`[role=dialog]`, `[aria-modal=true]`) : son identité à ELLE ⇒ code de retrait, suivi,
  « Dépassé » ;
- **page Comptes** : lien `vinted.xx/member/{id}-{pseudo}` + l'état écrit dans la rangée (jamais l'e-mail).

Sélecteurs appris : rangées `tr, [role="row"], li, article, [data-row]` ; onglets `[role="tab"]`, `[role="tablist"] a|button` ;
fenêtre `[role="dialog"], [aria-modal="true"]` ; liens Vinted (items, transactions, member) ; liens transporteur
(Mondial Relay, Chronopost, Relais Colis, Vinted Go, Colissimo/La Poste, DPD, InPost, UPS, GLS, BRT, Poste Italiane, Evri).

**Rangement** (`background.js` §PHASE 2) : ligne `harvest_{compte VRM}_achats_tiers_t3`
(`{ achats: { 'tx:N'|'item:N': rec }, comptes: { 'id:N'|'p:pseudo': … }, ecartes, inconnues, ailleurs }`), lire-fusionner-
réécrire : la ligne relue d'abord ; **lecture ratée ⇒ rien écrit** (gardé sur l'appareil, réessayé au paquet suivant).
Un achat = une identité (fusion par n° de transaction puis id d'article ; un statut ne recule pas ; un prix sûr n'est
jamais remplacé par un prix de la page). Un compte = un identifiant (le pseudo seul rejoint l'identifiant). Un complément
ne crée jamais d'achat. Seul l'onglet kops.gg (cadre principal, cette extension, outil allumé) est écouté.

**Côté app** : `src/kopsCapte.js` (pur) revérifie tout, marque « via Kops », réunit fichier importé et page par identité
(`fusionImportesEtCaptes`) ; `lireAchatsImportes` (App.jsx) rend les deux réunis à Achats, Colis, Compta ;
`listeComptes` (src/comptesAjoutes.js) : un compte Kops au même identifiant qu'un compte connecté = la même rangée ;
sinon compte d'ACHAT « via Kops » (jamais relié par le pseudo). Tableau : `src/kops/KopsResume.jsx` (écran À distance).

## « Tout lire » (`tiers-parcours.js`, `tiersParcours` du fond)

SON bouton ⇒ onglet dédié kops.gg ; étapes Comptes (`/accounts`), Achats (`/purchases`), Messages (`/inbox`) ; chaque
onglet, tout défilé, chaque page suivante ; aux Achats chaque commande ouverte (« Suivi du colis », « Détails du
produit »), puis « Fermer »/Échap/retour ; aux Messages aucune conversation ouverte (elle serait marquée lue).
Clics : **liste blanche** (onglet, rangée, ouvrir, page suivante, fermer) ; refusés : acheter, ajouter, supprimer,
actualiser, exporter, envoyer, accepter, refuser, gérer/groupes, paramètres, enregistrer, valider…, toute icône sans nom,
tout lien hors de kops.gg, tout lien de rangée vers une action (`buy`, `auto`, `settings`, `add`, `export`, `delete`…).
1 à 4 s au hasard ; Pause / Reprendre / Arrêter (voile VRM plein écran) ; reprise à l'étape, l'onglet, la page et la
rangée notés (un arrêt ne déplace pas le point) ; une commande Terminée/Annulée déjà complète n'est pas rouverte.

## Import CSV de l'export Kops (secours)

Reconnu : `;`, virgule décimale, signe moins, BOM, dates JJ/MM/AAAA HH:MM **heure de Paris**, fichier
`kops-purchases-<onglet>-AAAA-MM-JJ` ⇒ « via Kops ». Un « Excel » qui est un CSV avec BOM passe ; un vrai `.xlsx` est
refusé avec « Exporte-le en « CSV brut » ». Identité = **ID de transaction** (sinon ligne écartée, raison dite) ; un
lot n'est jamais divisé. **Colonnes à cocher** : ID de transaction, ID des articles, Compte, ID du compte, Rôle,
Article / Titres des articles, Tailles, Prix, Devise, Frais de protection acheteur, Statut, Statut (code),
Statut Vinted (code), Transporteur, Numéro de suivi, Point relais, Adresse du point relais, Commandée le, ID de
conversation. Inutiles (ignorées) : Adressé à, Total hors taxes.

## Ce qui attend la mesure (chez lui, une fois installé)

- L'**hôte et les noms de champs réels** de l'API Kops : la ligne `harvest_…_forme_tiers_t3` (forme seule) et
  `ailleurs` / `inconnues` de `harvest_…_achats_tiers_t3` les diront. Si `inconnues` se remplit, un nom est à ajouter
  (liste K_* de tiers-forme.js) — jamais deviné.
- La **structure de la page** (rangées, attributs, adresse d'une commande) : si « à relier » reste haut, ouvrir une
  commande suffit, ou un attribut à apprendre.
- Si l'export « Excel » de Kops est un CSV ou un vrai `.xlsx`.
- Les montants : tant qu'ils arrivent en nombre entier ou sans devise, ils restent « incertains » (montrés, pas prix
  d'achat) ; le CSV ou une réponse avec `EUR` les rend sûrs.
