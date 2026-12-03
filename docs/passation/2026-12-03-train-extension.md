# 3 déc. 2026 — Train d'extension 5.502.0 (branche `claude/train-extension`)

Les PR d'extension ouvertes, réunies dans UNE branche et servies sous UN numéro neuf : **5.502.0**
(main servait 5.501.0 ; aucune PR ouverte ne portait plus haut au moment de fusionner).
Chaque branche d'origine est entrée par un **vrai merge** (son historique compris : GitHub marque la PR
fusionnée quand l'intégration arrive sur main). Les versions de chaque branche (5.479, 5.480, 5.484, 5.486,
5.493) n'ont **jamais été servies** : leurs capacités portent toutes le seuil **5.502.0** dans `EXT_CAPACITES`.

## Pour chaque PR

| PR | branche | état | ce qui est servi |
|---|---|---|---|
| #1596 | `claude/favoris-onglet-travail` | **intégrée** | l'onglet de travail des favoris tenu : non déchargé pendant la série, rechargé / attendu / ramené sur Vinted, renuméroté suivi, rouvert UNE fois s'il disparaît pendant un geste de VRM ; fermé hors des gestes ⇒ arrêt calme, « Reprendre » (`travailtenu`) |
| #1622 | `claude/favoris-pause-429` | **intégrée** | un 429/403 reçu par la PAGE (cloche, notifications, conversation, annonce, document) arrête l'étape AVANT le geste et pose la même pause (`refusPageVu`, étapes de `vrm-formulaire.js` en **7.8**) ; liste des notifications rangée par taille de page (`{per_page}x{page}`) |
| #1599 | `claude/importer-photos-vinted` | **intégrée** | « VRM · Importer » sur la page Vendre (Vinted, Leboncoin, Vestiaire) : photos du dossier, annonce reconnue par identité (photos rendues par Vinted, compte de l'onglet), jamais « Publier », question « Publier aussi ailleurs ? » (`importerphotos`) |
| #1601 | `claude/ext-versement-vc-ia` | **intégrée en partie** | la date de versement Vestiaire (`verseLe`) ; **l'IA des favoris (`favorisia`) est RETIRÉE** ; le compteur `lecture_orders_*` est **remis** |
| #1635 | `claude/achats-outil-tiers` | **intégrée** | « Achats d'un autre outil », phase 1 : éteint par défaut, droits **facultatifs** sur 4 motifs exacts, la forme seule des réponses (aucune valeur), aucune requête vers l'outil (`formetiers`) |
| #1600 | `claude/marque-cle-extension` | déjà sur main (par #1619) | fermée avec un commentaire |

## Les décisions prises dans le train

1. **Favoris par la page, intact.** #1596 et #1622 touchent le chemin corrigé par #1671 (5.501.0, `trouverConv`).
   Conflits réels : `resultatInterface` (la ligne « refus 429/403 avant le geste ⇒ pause » de #1622 posée AVANT la
   ligne `avant` de main, qui garde la piste `RE_UUID_CONV` de 5.501) et la version des étapes (`7.7` des deux
   côtés : **7.8**, les deux commentaires gardés). Aucune requête directe remise (décision du 1er déc.). Les audits
   de 5.501 (`audit-favoris-piste`, 15 verts) et de `lirecloche` passent sur la tête intégrée.
2. **#1601 et CLAUDE.md §2.9.** `favorisia` envoyait l'article à `vrm.center/api/compte?mode=favoris-ia`, qui écrit
   avec la clé d'IA du vendeur (PR #1570). Depuis le 28 nov. (« je ne veux pas avoir à mettre de clé, ni pour moi ni
   pour les utilisateurs ») : ni clé ni IA serveur. La partie est retirée (fonctions et raccord) ; le message part de
   SES modèles comme avant. Ce n'est pas l'IA du navigateur : la remettre ainsi demanderait un autre lot.
3. **#1601, le conflit `dernierStatut` / compteur.** La branche avait retiré son compteur en fusionnant main (5.485
   compte déjà `lecture_commandes_absentes_*` et met le type en pause). Consigne du train : garder les deux. Le compteur
   `lecture_orders_{sold|purchased}_{404|410}` est remis par les trois chemins (lecture par la page, `vintedGet`,
   `vintedGetCookie`), à côté de `dernierStatut` qui n'est pas touché. Il sert la garde de fraîcheur (#1577).
4. **Orion.** Les 4 fichiers de #1635 (`tiers.html`, `tiers.js`, `tiers-forme.js`, `tiers-relais.js`) entrent dans le
   paquet Orion comme fichiers seulement (le droit facultatif est retiré par `manifesteOrion`) : approuvés nommément
   dans `scripts/tests/orion-base-validee.py`, comme chaque ajout avant eux.

## Preuves (sur la tête intégrée)

- `audit-onglet-travail-tenu` 16 verts, `--prouve` 9 mutations rouges.
- `audit-favoris-refus-page` 30 verts, `--prouve` 7 mutations rouges.
- `audit-favoris-piste` 15 verts (5.501 intacte), `audit-lire-cloche` vert, `audit-comme-bleam` 42 verts.
- `audit-importer-photos` 38 verts ; mutations `compte`, `photos`, `onglet` : 3, 12 et 1 rouges.
- `audit-numeros-nouvelles` 51 verts.
- `audit-train-1601` (neuf, remplace `audit-ext-5493`) : A aucune IA, B `verseLe`, C compteur + `dernierStatut`
  — 14 verts ; `--prouve` 9 mutations rouges ; rouge sur main d'avant (`--racine`).
- `audit-achats-outil-tiers` vert ; `audit-coherence`, `audit-extension-zip`, `audit-extension-navigateurs`,
  `audit-traduction`, `audit-quoi-de-neuf` verts ; `orion-base-validee.py` OK.

## Ce que Julien verra

- Installer **5.502.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
- Favoris : un envoi ne s'arrête plus « onglet fermé » ; un 429/403 de Vinted pose la pause tout de suite.
- Sur la page Vendre : le bouton « VRM · Importer » (ses dossiers en attente).
- Panneau → Paramètres → « Achats d'un autre outil » : éteint. S'il l'allume (« Autoriser »), puis ouvre dans le même
  Chrome les pages Achats, une commande, « Suivi du colis » et « Détails du produit » de l'outil pour un compte d'achat,
  puis un 2ᵉ compte : la forme est relevée et la phase 2 (l'import) pourra s'écrire. Rappel : lire les pages d'un autre
  service peut aller contre ses conditions ; c'est son choix (`2026-12-01-achats-outil-tiers.md`).
- Rien de neuf sur l'IA des favoris (retirée, §2.9).
