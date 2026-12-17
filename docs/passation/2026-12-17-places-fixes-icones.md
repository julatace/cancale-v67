# 17 déc. 2026 — Places fixes, icônes des sites, chiffre d'affaires à expédier

Branche `claude/places-fixes-17dec`. Julien, vidéo iPhone de la production (15 s, 07:49 ; données réelles : jamais dans le dépôt) :

> « Je veux que tu améliores parce que, par exemple, pour les icônes, pour les comptes, ça regarde, je t'envoie la capture de
> chargement, c'est pas beau. Et pareil, ça bouge encore dans le chargement. Je veux des places fixes pour chaque bouton. Je veux
> que, par exemple, quand j'ai des colis expédiés, je me mette le montant du chiffre d'affaires que j'ai à expédier. »

## 1. Les icônes des sites (FAIT)

**Vu** : Ventes « Tous [▮ 17] [▮ 1] », Annonces « Tous [▮ 12] … » : chaque pilule de site CHOISIE était une pilule blanche avec
un rectangle noir à la place du logo. Menu : la tuile eBay, un « ebay » gris à peine lisible.

**Cause mesurée** (banc, deux sites choisis dans `vrm_filtre_plateformes`) : la marque unique (`MarqueSite`, SVG en ligne depuis
le 15 déc.) recevait `background: currentColor !important` d'une règle de l'ancien masque CSS
(`src/natif/visuel/inventaire.css`, couche `vrm-v3`). `vrm-v3` est la PREMIÈRE couche déclarée (`index.html`) : ses `!important`
gagnent sur ceux de `vrm-natif`, donc sur la protection « LA BOÎTE NE SE RETOUCHE PAS » de `src/plateformes/marque-site.css`.
Fond noir (l'encre de la pilule blanche) sous un dessin noir ⇒ un rectangle. Dans le Menu, `.n-tuile-menu-icone svg
{ width:22px; height:22px }` écrasait le dessin d'eBay (24 × 9,6) en carré : 8 px de haut, et la marque gardait le gris secondaire.

**Corrigé** :
- `inventaire.css` : la pilule choisie donne `color: currentColor` (jamais un fond) ; retirés : les largeurs et `mask-size` d'eBay
  (34 / 40 px, réglage du masque d'avant) et l'opacité 0,9.
- `fiche.css` : `.gp-puce` (Vestiaire) par `color`, plus par un fond blanc.
- `v4-menu.css` : la règle des 22 px épargne `.vrm-ms-dessin` ; la marque prend l'encre des icônes voisines.
- `MarqueSite` : `ton="herite"` (l'encre du parent) ; `BrandIcon` (icônes de navigation : Menu, barre, profil) l'utilise.
- Garde : banc `chargement-stable` **S7** (une marque visible ne peint jamais de fond, son dessin garde ses proportions ±6 %),
  avec les cas `ventes:sites` et `annonces:sites` (deux sites choisis).

Les avatars de compte (`AvatarCompte`, badge du site) n'avaient pas de défaut propre : leur badge passe par la même marque.

## 2. Le chiffre d'affaires à expédier (FAIT)

- **Ventes** : « À envoyer · 18 · **612 €** » ; au bord droit, ce qui manque (« 2 montants inconnus », puis « 27 dates limites
  à vérifier »), une seule ligne, coupée d'un « … » plutôt que de passer à la ligne (rien ne pousse la liste).
  La somme est celle des RANGÉES montrées (`eRangsP`, filtre compris) : on peut la vérifier en lisant la liste.
- **Aujourd'hui** : « À envoyer · 18 · 612 € » dans la place du geste (les 28 px entre la courbe et « Imprimer N bordereaux »,
  toujours posée : rien ne bouge quand elle arrive). Rien à envoyer, ou pas su ⇒ la place reste vide.
  Source : la publication `vrm_colis_aposter` (nouveau champ `montant: { centimes, connus, inconnus }`), fraîche de moins de 12 h.
- **Règle** : `src/ventes/montantAExpedier.js`. Elle ne juge AUCUNE vente : elle somme les listes déjà rangées « à envoyer »
  (`toShip` bâtie sur `aExpedier`, `colisEbay`, `colisLbcAPoster`, `colisVcAPoster`). Montant = celui de la rangée (Vinted : prix ;
  Leboncoin : `price`/100 ; eBay : sous-total ; Vestiaire : `montantRecuVc`). Autre devise, absent, nul ⇒ inconnu (jamais 0).
  Compte écarté ou personnel (`horsTotauxOf`) ⇒ hors de la somme, non dit. Un site pas lu ⇒ pas de montant publié.
  Jamais « ≥ » ni « au moins » ; rien de connu ⇒ « — ». Montant arrondi à l'euro (`montant(…, {centimes:'jamais'})`).
- Textes : `vq.montantsInconnus`, `vq.montantEnvoyer` (5 langues, `filtreSitesComptes.js`) ; nouveauté `montant-a-envoyer`.
- Preuve : `scripts/audit-montant-a-expedier.cjs` — règle exécutée (A1–A8), câblage (B1–B8, C1–C4), **14/14 mutations rouges**
  (inconnu compté 0, compte exclu compté, autre devise acceptée, toutes les ventes au lieu de `toShip`, seconde règle dans le
  fichier du montant, filtre ignoré, manque non nommé, ligne hors de la place fixe, site pas lu sommé…). Le fichier n'existe pas
  sur origin/main (l'audit y est rouge).

## 3. Places fixes au chargement

Banc `scripts/bancs/chargement-stable.cjs`, étendu :
- **S6** : chaque bouton de la tête (`.n-barre-titre` boutons et liens), chaque rangée de pilules et chaque pilule (`.n-fsc`,
  `.n-ad-puces`, `.n-segmente`, `[data-vq-case]`…), chaque bouton plein (`.n-v4-plein`) garde sa boîte exacte (±1 px) de sa
  première image à la fin, sans geste, copie d'écran comprise. Clé : groupe + attributs `data-*` hors nombres + classes + rang.
- **S7** : voir §1.
- Écrans par défaut : + `menu`, `ventes:sites`, `annonces:sites`.

Mesures avant/après : voir §5 (machine partagée saturée le 17 déc. : charge 40+, Chromium tué par manque de mémoire ; les bancs
lourds passent par le verrou `lourd.sh` du coordinateur).

## 4. Ce qui reste

Voir §5 pour l'état final des mesures et la liste à jour.

## 5. Mesures et état final

(rempli en fin de session)
