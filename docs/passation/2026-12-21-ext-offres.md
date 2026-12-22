# 21 déc. 2026 — L'extension pour toutes les offres (5.746.0, `offresplan`)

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
  (`offrePanneau` absente, aucune porte, aucune ligne). Code d'après : 1 657 verts, 0 rouge ; `--prouve` : 9/9 rouges.
- `audit-coherence` (capacité `offresplan` ⇒ `offrePanneau`), `audit-extension-zip`, `audit-traduction`.

Captures (non versionnées) : `$BANC_CAPTURES/ext-offres-panneau/<offre>-<sombre|clair>-<1512|390>-<onglet>.png`.

## Geste de Julien

Installer 5.746.0 quand le train extension 8 passe. Rien d'autre (les migrations des offres sont celles de
`offres-finales`).
