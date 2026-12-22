# 21 déc. 2026 — L'extension pour toutes les offres (5.754.0, `offresplan` ; codée en 5.746, jamais servie)

Julien : « fais tout, vite et bien, et je veux que tu améliores l'extension pour toutes les offres » ; « pareil l'extension
marche pour Leboncoin, Vestiaire sur l'offre à 20 euros ».

Branche `claude/ext-offres-21dec` (partie de `claude/vente-achat-kops-21dec`, avec `claude/offres-finales-21dec` fusionnée
par de vrais `git merge`, dernière tête `d267dec328` : `plateformeDansOffre`). Pour le train extension 8.

## Ce que le panneau dit maintenant

Les trois offres (Gratuit · Extension 10 € · Tout VRM 20 €) et « pas su ».

| où | Gratuit | Extension | Tout VRM | pas su |
|---|---|---|---|---|
| Accueil, bloc « Ton offre » | nom, « 3 republications restantes ce mois », « 7 messages aux favoris restants ce mois », « 1 offre auto restante aujourd’hui », « 1 compte Vinted sur 1 », « Passer à Extension » (non plein), rangée verrouillée « Avec Tout VRM » | nom + « Changer », « 4 comptes Vinted sur 5 », rangée verrouillée | nom seul | « — » partout, « Offre pas lue » UNE fois |
| Favoris, Annonces, Automatisations | la ligne du quota du geste (favori / republication / offre selon le groupe) | — | — | — |
| Quota à zéro | « Plus de messages aux favoris ce mois · Repart le 1 janv. » + « Passer à Extension » | | | |
| Annonces | rangée verrouillée « N° VRM sur les annonces » (filigrane) | idem | rien | idem |
| Achats, Kops | rangée verrouillée « Kops » au lieu de l'ancienne phrase | idem | Kops | idem |
| Page Leboncoin / Vestiaire / eBay | UNE carte calme « Leboncoin et Vestiaire : avec Tout VRM » + « Passer à Tout VRM » (le seul plein), ni listes, ni choix de compte, ni « Mis à jour » | idem | le panneau comme avant | même carte, « Offre pas lue » |

Chaque nombre vient du serveur (`/api/compte?mode=abonnement`, `quotas[].utilise` et `plafond`) : `reste` n'existe que si
les DEUX sont des entiers, sinon `null` ⇒ « — ». Jamais le plafond à la place d'un compteur pas lu.

## Le fond (background.js)

- `offrePanneau()` (`<offre-panneau-regle>`) : l'offre lue, gardée 2 min par compte VRM dans `chrome.storage.local`
  (`vrmOffrePanneau`), une seule demande en vol ; serveur muet ⇒ le dernier lu ≤ 24 h avec les compteurs remis à `null`
  (`ancien: true`), sinon `{ etat: 'pas-su' }`. `libre` quand l'abonnement n'est pas exigé. Oubliée après chaque geste
  compté (`permisGeste` ⇒ `oublierOffrePanneau`).
- `refusSerieOffre(action, n)` : une SÉRIE (lot de messages aux favoris `favorisCarte('lancer')`, atelier Republier
  `atelierPreparer`) qui dépasse ce qui reste est refusée ENTIÈRE, avant tout onglet de travail ou appel serveur, avec ce
  qui reste et le jour où ça repart. Gratuit seul ; compteur pas lu ⇒ `quota-pas-su`, rien ne part. Les autres offres :
  le serveur décide chaque geste comme avant (`permisGeste`).
- Le panneau reçoit `offre` dans sa réponse `etat`.
- Les sites : UNE porte, celle de l'agent des offres (`plateformeDansOffre`, enveloppe `avecRetours`, tranchée par le
  serveur). J'avais posé une seconde porte (par `msg.from`) : retirée à la fusion pour garder une seule règle. Ajout :
  l'état du PANNEAU (`vrm-badge` / `etat`, une lecture de l'extension) passe la porte, sinon le panneau ouvert sur
  Leboncoin hors offre restait vide. La petite ligne de la page (`vrm-offre-site.js`) se retire quand le panneau ouvert
  dit la même chose (attribut `data-vrm-offre-panneau`) : une seule ligne calme.

## Ce qui a été corrigé en passant (audit des onglets, 3 offres + pas su, 390 et 1512, clair et sombre)

1. Accueil : « Imprimer le bordereau » apparaissait deux fois pour la même vente (rangée « Capté » ET liste des prêts) —
   le bouton de la rangée n'est plus posé quand la vente est déjà parmi les prêts affichés.
2. Achats : « 0 achats » à côté de « Aucun achat lu » (le même fait deux fois) — le compteur n'est posé que s'il y en a.
3. Achats : la phrase « Kops avec l'offre … » devient la rangée verrouillée commune (même forme partout).
4. Automatisations : la ligne de quota suit le groupe ouvert (favoris ⇒ messages, offres ⇒ offres auto, baisse ⇒ rien
   de faux) au lieu d'afficher « offre auto » sur le groupe des favoris.
5. Lignes de quota collées au bord : marge 12/16.
6. Page Leboncoin hors offre : la carte touchait les bords, le choix de compte Vinted et « Mis à jour » restaient au-dessus
   (sans objet) — retirés quand le site est hors offre.

Vus, pas touchés (avant ce chantier, hors sujet) : les filtres de Favoris restent en capsules avec un « Tous 8 » plein
blanc (la règle du 21 déc. veut tuile + diode), de même Ventes et Messages ; à 390, le champ de recherche coupe son texte
d'aide ; Messages montre « Offres en attente · 1 » au-dessus d'un filtre « Offres 0 » (deux sources, deux nombres) ;
Ventes à 390 : « Ton prix » de la carte d'offre se lit comme un bouton éteint.

## Preuves

- `node scripts/bancs/ext-offres-panneau.cjs` : partie 1 le VRAI `background.js` (`_fond-vm`) pour gratuit, gratuit à
  zéro, gratuit pas lu, extension, Tout VRM, pas su (réseau), libre : valeurs d'`offrePanneau`, dates de reprise,
  mémoire serveur muet (compteurs `null`), porte du lot de favoris (8 choisis pour 7 restants ⇒ rien, ni onglet ni
  appel), porte de l'atelier, porte des sites par plan (par l'enveloppe réelle, `sender.id` = l'extension), état du
  panneau qui passe sur Leboncoin. Partie 2 le VRAI panneau (`vrm-badge.js` + `vrm-ui.js`) pour chaque offre, 1512 et
  390, clair et sombre, chaque onglet + la page Leboncoin : aucune erreur, rien ne déborde, ≤ 1 plein, rien de coupé,
  aucune phrase d'offre en double, nombres = ceux du fond, « pas su » une fois, rangées verrouillées, carte des sites.
  `--fond` : partie 1 seule ; `BANC_RAPIDE=1` : 1512 sombre, 4 offres.
- `--prouve` : 9 mutations dans des copies (compteur deviné, lot de favoris lancé malgré le quota, série de
  republications lancée malgré le quota, Leboncoin écouté hors offre, « pas su » vaut oui pour les sites, état du
  panneau refusé sur Leboncoin, Kops sans rangée verrouillée, site hors offre montré ouvert, quota à zéro sans bouton)
  ⇒ chacune rouge.
- Sur le code d'avant (`origin/claude/vente-achat-kops-21dec`, `BANC_EXT=<archive>/vinted-sync-extension`) : 27 rouges
  (`offrePanneau` absente, aucune porte, aucune ligne). Code d'après : 1 657 verts, 0 rouge ; `--prouve` : 9/9 rouges. Après la suite du 21 déc. : 3 154 verts, 0 rouge ; `--prouve` : 17/17 rouges (ajouts : capsule, diode, jauge, source du filtre « Offres », « Ton prix », texte d'aide à 390, deux propositions, dégradé hors de son écrin).
- `audit-coherence` (capacité `offresplan` ⇒ `offrePanneau`), `audit-extension-zip`, `audit-traduction`.

Captures (non versionnées) : `$BANC_CAPTURES/ext-offres-panneau/<offre>-<sombre|clair>-<1512|390>-<onglet>.png`.

## Suite du 21 déc. (même branche)

### Le style des offres et des formes
- Plus de capsule dans le panneau : plein et touches rayon 12, filtres rayon 10, choisi = tuile éclaircie + diode 6 px ;
  carte « Ton offre » compacte (jauges) ; « Ton prix » dessiné comme un champ ; le filtre « Offres » de Messages compte
  la même source que les cartes d'offre (`offresConvs6`).
- Les propositions d'offre au style VTools (`[data-offres-vtools]` seulement) : `upsellCarteHtml`, `upsellRangeeHtml`
  (une rangée verrouillée ouvre la feuille), UNE proposition par écran au plus (`upsell6Vu`) ; quota à zéro ⇒ la carte
  compacte avec la date de reprise. Audit `audit-ext-offres-vtools.cjs`.

### « Cet article n'est plus en ligne » (`<repub-afinir-preuve>`)
- Montrée SEULEMENT si c'est prouvé : ancienne annonce supprimée et cachée (`cachee`, `derniere === 'supprimee'`), pas en
  vol, et aucune annonce de l'article lue EN VENTE ; « pas su » ⇒ rien. Fond : `repubAFinirProuve` filtre la liste ; le
  panneau refait la même preuve.
- L'article est nommé : photo (https seulement), N° + titre, compte ; « Reprendre » et « Non, laisser ». « Non, laisser »
  écarte CET article pour de bon (`vrmRepubLaisse`, par compte, par identifiant, 300 au plus), sans confirmation.
- Une action en cours (« Tout arrêter », plein) garde le seul plein de l'écran : « Reprendre » passe alors en touche.
- `audit-repub-afinir-preuve.cjs` (14 verts ; `--mutation` 5/5 rouges ; sur `origin/main` : 9 rouges) ;
  banc `republier-a-finir.cjs` (parties B et C).

### Messages refaits
- Rangées : avatar, pseudo + heure sur une ligne, dernière phrase, diode des non lus (`aria-label` « non lu »), vignette.
- Le fil : en-tête (avatar, pseudo, heure), la carte de l'ARTICLE en tête (par SON identifiant, jamais par le titre), les
  messages en bulles (les miens à droite), les offres en cartes (montant, état lu, « Ton offre » / « Offre reçue ») ;
  Accepter / Ton prix / Contre-offre / Refuser DANS le fil, mêmes gardes qu'avant (plancher, confirmations, compte de
  l'onglet, plafonds). Le fil vient de la conversation CAPTÉE (`filVintedCarte`, aucune requête à Vinted).
- La branche `claude/messages-favoris-21dec` n'avait encore aucun travail : rien à copier, le langage suit le v4.
- Banc `scripts/bancs/ext-messages-panneau.cjs` (52 verts, clair/sombre, 390/1512).

### Le robot dit chaque bordereau capté, UNE fois (`<robot-bordereau-capte-regle>`)
- Un seul chemin, `robotBordereauCapte(p, compte, liste)`, appelé APRÈS l'écriture acceptée : Vinted (`storeLabel`,
  `recupererLabel`), Vestiaire (`rangerVcTimeline`), eBay (après `ok`), Leboncoin (`direTxLbc`, plus de « txlbc »
  bordereau en double).
- Dédoublonné par identité `p:compte:id` dans `chrome.storage.local` (`vrmRobotBordsAnnonces`), marqué AVANT d'être dit :
  une recapture, une relecture ou un service worker relancé ne le redit jamais.
- Plusieurs avant que le robot parle ⇒ UNE entrée regroupée ; la page dit « Bordereau capté · N° 214 · titre · compte »
  (N° seulement par identité) ou « 3 bordereaux captés » + leurs fiches. Le lot ne dit plus « Bordereau envoyé à VRM ».
- Les échecs : inchangés (« garde » / « ko », une fois par incident).
- `audit-robot-bordereau-capte.cjs` : 11 verts ; `--prouve` 7/7 rouges ; sur `origin/main` 8 rouges (dont C1 Vinted et la
  recapture). `audit-robot-relie.cjs` ajusté (le dit « ok » n'est plus un « pas envoyé »). Sa mutation
  `pas-su-devient-non` est introuvable AUSSI sur `origin/main` (antérieur, pas de cette branche).

### Conseils de design (relevé @matteocourquin), dans le panneau
- Appui : un bouton et une rangée s'enfoncent (`scale(.97)`, 160 ms, ease-out).
- Entrées en ease-out 220 ms : la liste des messages décalée de 30 ms à la PREMIÈRE ouverture seulement, un fil quand il
  CHANGE ; « Non, laisser » sort en 160 ms. Mouvement réduit ⇒ rien ne bouge.
- Vitesse perçue : rien sous 300 ms, puis un squelette à la forme du fil (jamais un tourniquet seul).
- Typographie : titres d'article sur 2 lignes au plus, `text-wrap: pretty/balance`, `tabular-nums` sur les nombres seuls.
- Pas fait, la règle de VRM gagne : le texte blanc pur du sombre (#FFFFFF) reste celui de l'app (« le panneau = l'app »,
  train #2226) ; à changer d'abord dans l'app (`v3.css`), puis `APP_SOMBRE` et `audit-extension-v4`.

### À savoir
- `origin/claude/publier-refonte-21dec` a fusionné une ANCIENNE version de cette branche : elle porte un autre contenu
  sous 5.746.0. Si les deux trains passent, il faut deux numéros (ne pas publier deux contenus sous 5.746.0).

## Geste de Julien

**22 déc. : 5.747.0 est passée en production (train 8) ; 5.746 ne sera jamais servie. Cette branche part en 5.754.0 (train ext 9, 5.748–5.753 réservées).** Installer 5.754.0. Rien d'autre (les migrations des offres sont celles de
`offres-finales`).
