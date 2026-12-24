# 24 déc. 2026 — Retours et litiges dans l'espace de chaque site, ventes ET achats

Branche `claude/litiges-sites-24dec` (part de `claude/barre-sites-24dec`, 2b111da654 ; merge de `claude/ebay-litiges-24dec`).
Pas de PR (consigne du coordinateur).

## Les demandes de Julien (24 déc.)
1. « Pour les ventes ET les achats, il faut un côté litiges, à chaque fois, dans chaque plateforme. »
2. « Pour les achats, par exemple sur Kops, qu'on puisse avoir les bordereaux des retours. »
3. (précision) « Pour les achats, je crois qu'il y en avait déjà à l'époque, avec les bordereaux — mais il faut que ce soit vraiment
   bien fait. »
4. (précision) « Pour un achat, il n'y a pas forcément besoin d'un dossier de preuves ; il faut que tout soit adapté au cas. »

## Ce qui existait déjà (rien n'est refait)
| quoi | où | depuis |
|---|---|---|
| Bordereaux de retour d'ACHAT reçus par e-mail (`email_bordretour_{tx}`), « Imprimer le bordereau » tamponné RETOUR, limite, suivi, remboursement prouvé | `src/retoursAchat.js`, `RetoursAchatBloc` (src/RetoursLitiges.jsx), `imprimerRetourAchat` (Comptabilite) | 11 nov. (`retours-litiges`), 15 nov. (`retour-parfait`) |
| Bordereaux de retour lus sur **Kops / V-Tools** : l'extension range `harvest_*_retours_tiers_{t2,t3}` et le PDF `harvest_*_bordretour_tiers_{tx}` | ext. `kopsretours` 5.761, `src/kopsRetours.js` `bordsDeKops` (fondus dans `retoursAchat`, par SON n°) | 21 déc. |
| « Retour à faire avant le … » + bouton du bordereau sur la FICHE de l'achat | `src/natif/RetourAFaire.jsx` | 21 déc. |
| Case « Retours et litiges » de Ventes, groupe des colis retour (`RetoursVentes`) | src/natif/ecrans/Ventes.jsx, RetoursVentes.jsx | 10 déc., 20 nov. |
| Case « Retours » d'Achats (achats en retour / litige, argent à revenir) | src/natif/ecrans/AchatsV3.jsx, AnnulesRetours.jsx | 10 déc. |
| Écran Litiges (cartes de vente, dossier PDF, pas à pas) — joignable seulement par le Menu / Ma journée | src/LitigesEnCours.jsx, src/dossierLitige.js | 10 nov. |
| eBay · Retours (onglet de l'espace) : retours, annulations, réclamations, gestes dans VRM | src/ebayGestion.jsx `EbayRetours`, branche ebay-litiges | 9–24 déc. |

**Ce qui manquait** : (a) dans l'espace d'un site, la case Retours de Ventes ne montrait que les COLIS retour, jamais les
réclamations / annulations / suspensions avec leur date limite et leur dossier (il fallait l'écran Litiges, hors espace) ; (b) la case
Retours d'Achats ne montrait pas les bordereaux de retour (Kops ou e-mail) : il fallait ouvrir la fiche de l'achat ; (c) les litiges
d'ACHAT que la commande dit elle-même (`litigesEnCours`, sens « achat » : retour, suspendue, litige d'e-mail) n'étaient montrés
NULLE PART (`litigesDesVentes` les écarte) ; (d) aucun litige ni retour n'allumait « Nouveau » sur l'onglet de son site (le genre
`litiges` ne brillait que sur l'écran Litiges) ; (e) **Souk** (t4, ext. 5.753) : ses retours, rangés par la même règle de
l'extension, étaient écartés par l'app sans un mot (`viaDe` ne connaissait que t1/t2/t3).

## Ce qui est fait
- **`src/litiges/litigesSite.js`** (pur) : `litigesDuSiteSens({ tous, achats, litigesOutil, montantDe, dejaMontres, site, sens })` —
  prend `litigesEtRetours` (src/litigesTousSites.js : ventes de `litigesDesVentes`, retours d'achat de `retoursAchat` dont Kops /
  V-Tools / Souk) et les lignes d'achat de `litigesEnCours` ; range par SITE et SENS ; une fiche par identité (n° de transaction,
  retour eBay, conversation, e-mail) ; un litige d'achat et la carte de retour du MÊME n° ne font qu'une fiche ; jamais par titre.
  **`CHAMPS_DU_CAS`** — chaque cas a SES champs, rien d'inutile :
  | sens | cas | champs | gestes |
  |---|---|---|---|
  | vente | retour | réclamation, répondre avant, retour à recevoir, preuves rangées, dossier | Dossier PDF · Suivre sur {site} (eBay : Répondre dans VRM) |
  | vente | réclamation (litige) | réclamation, répondre avant, preuves, dossier | Dossier PDF · Répondre sur {site} |
  | vente | annulation | réclamation, trancher avant | Trancher sur {site} |
  | vente | suspendue | état | Voir sur {site} |
  | achat | retour | où en est le retour, bordereau de retour, renvoyer avant, où déposer, suivi du colis retour, à récupérer | **Bordereau de retour** (PDF tamponné RETOUR) ou « Ouvrir dans Kops/V-Tools/Souk » · Ouvrir sur Vinted |
  | achat | remboursé | où en est le retour, argent revenu | Voir sur Vinted |
  | achat | litige (il conteste) | état, répondre avant, **tes photos de l'article reçu** (pas de dossier PDF : il est fait pour un vendeur) | Répondre sur Vinted |
  | achat | annulation / suspendue | état (montant : « — » tant qu'il n'est pas lu) | Voir sur Vinted |
  Date limite : LUE seulement, sinon `null` ⇒ « — » + « Pas écrite par le site ». Montant à récupérer : remboursement prouvé, sinon
  ce qu'il a payé lu sur SA commande (`montantCommandeLu`), sinon « — ». Trois états : `encours` · `passu` (les fiches connues
  restent, « au moins ») · `jamais-vu` (eBay achats, Leboncoin, Vestiaire : aucune règle ne les lit encore — jamais « aucun »).
  `dejaMontres` : ce que le groupe des colis retour de Ventes montre déjà (par SON n°) est écarté et compté — une place par retour
  (Julien, 20 nov. : « 4 litiges avec 2 écritures différentes »).
- **`src/litiges/LitigesSite.jsx`** : « Retours et litiges · {site} » (groupe repliable, une rangée par fiche : photo, titre, cas ·
  étape · date limite) ; la rangée ouvre SA feuille (champs du cas, gestes du cas). « Nouveau » par le registre unique.
- **Branchement** (Comptabilite.jsx, `blocLitigesSites`) : Ventes → case « Retours et litiges » : le côté vente du site montré (sous
  « Tous les sites » : chaque site qui a quelque chose), AU-DESSUS du groupe des colis retour ; Achats → case « Retours » : le côté
  achat de Vinted (Vinted, Kops, V-Tools, Souk), au-dessus de l'argent à revenir. « Bordereau de retour » = `imprimerRetourAchat`
  (le chemin des bordereaux : PDF préparé, tamponné « RETOUR · N° », partage iPhone / visionneuse ordinateur) ; « Dossier PDF » =
  `fabriquerDossierLitige`.
- **Nouveautés** (src/vu/nouveaute.js) : genres `litiges_{site}_{sens}` (`genreLitige`) ⇒ `GENRES_ESPACE` : Vinted · Ventes, Vinted ·
  Achats, eBay · Retours (`EbayRetours` pose `litiges_ebay_vente` sur ses retours et annulations, par SON n° chez eBay), Leboncoin /
  Vestiaire · Ventes et Achats (prêts pour quand ils seront lus).
- **Souk** : `src/kopsRetours.js` `viaDe` t4 ⇒ `souk` ; « Ouvrir dans Souk ».
- Textes : `src/i18n/langues/{fr,en,es,it,de}/litigesSites.js` (`lsi.*`, 74 clés) ; « Quoi de neuf » : `litiges-par-site`.

## 2e partie — « Pour les achats c'est atroce » (Julien, production, 24 déc. 20 h 33, iPhone)
Sa capture : « À renvoyer 1 », « compte shop_cancale · nom lu dans l'e-mail Vinted », « À déposer d'ici le jeu. 31 déc. », une frise de
5 ronds sans légende, UN gros bouton blanc « ↗ Vinted », et « Retours 4 » plus bas sans lien. **La carte « À renvoyer » est refaite**
(src/RetoursLitiges.jsx `CarteRenvoyer`, la carte d'avant reprise — pas une nouvelle) :
- sous l'état, **LE prochain geste** en une phrase (≤ 8 mots, `rt.p.*`) : « Imprime le bordereau, puis dépose le colis » · « Ouvre le
  bordereau dans Kops » · « Télécharge le bordereau sur Vinted » · « Attends le suivi du transporteur » · « Rien à faire : le colis
  roule » · « Remboursement attendu sous 2 jours » · « Délai passé : regarde sur Vinted » ; le détail (et d'où vient le compte) sous
  « Pourquoi ? » — plus de « nom lu dans l'e-mail Vinted » sur la carte ;
- **trois faits** : À récupérer (remboursé prouvé, sinon ce qu'il a payé lu sur SA commande — `c.montantPaye`, `montantCommandeLu` —,
  sinon « — ») · Où déposer (transporteur et point LUS, sinon « — ») · Suivi (le n° copiable, sinon « — ») ;
- **la frise NOMMÉE** : Bordereau · Déposé · En route · Reçu · Remboursé (avant : 5 ronds muets) ;
- les gestes : le bouton plein seulement pour un VRAI geste (Imprimer, Ouvrir dans Kops/V-Tools/Souk, **Télécharger sur Vinted** quand
  le bordereau n'est pas arrivé) ; « Voir sur Vinted » n'est plus qu'un lien ;
- **« Retours et litiges › »** dans l'en-tête « À renvoyer » ouvre la case Retours d'Achats (événement `vrm:achats-case`, AchatsV3) ;
  la case Retours montre le côté litiges du site SANS redire les cartes « À renvoyer » (par SON n°), et son nombre = ce qui y est montré.
- **Ventes** : le bloc de la case « Retours et litiges » (côté litiges + colis retour `RetoursVentes`) était monté mais JAMAIS VU au
  téléphone : sous une case de liste, `.vrm-colis-section[data-vv-toutes="1"]` cache tout ce qui n'est pas dans `.vv-tete`
  (src/design/ventes-verre.css). Il est posé dans `vv-tete` (src/natif/ecrans/Ventes.jsx).
- La feuille d'un litige : le cas en titre, LE prochain geste dessous (`lsi.p.{sens}.{cas}`), jamais un champ « État » qui redit le titre.

## Les retours d'achat : ce que l'extension lit, ce qui reste
- **Kops (t1/t3) et V-Tools (t2)** : lus depuis 5.761 (`kopsretours`) — la page de la conversation de l'achat, en passant, sans
  requête de plus : `retour = { tx, conv, limite (AAAA-MM-JJ lue), lien (https du bordereau), transporteur, point, statut, litige,
  page }` ; le PDF téléchargé à l'adresse EXACTE ⇒ `harvest_{owner}_bordretour_tiers_{tx}` (`pdfB64`, scalaires en `meta`). Rien à
  ajouter côté extension pour Kops : le côté app l'affiche maintenant dans Achats → Retours.
- **Souk (t4)** : l'extension range déjà ses détails par la même fonction (`tiersRangerDetails(outil.code, …)`), mais Souk n'a pas
  d'`etapes` apprises (`TIERS_OUTILS` : `etapes: null`) : **spécification pour le train extension** — sur la page de la commande Souk
  que Julien ouvre (souk.to, sa messagerie d'achat), apprendre la forme comme pour Kops (`tiers-forme.js`) : le n° de transaction
  Vinted de la commande (identité), la date limite du retour (jour lu), le lien https du bordereau de retour, le transporteur, le
  point de dépôt ; ranger dans `harvest_{owner}_retours_tiers_t4` (même forme) et le PDF dans `harvest_{owner}_bordretour_tiers_{tx}`.
  L'app l'affiche dès que la ligne existe (audit A3 Souk).
- **Vinted (étiquette de retour envoyée par Vinted à l'acheteur)** : captée par e-mail (`email_bordretour_{tx}`, PDF entier, limite
  heure de Paris) depuis le 11 nov. — même carte, même bouton. Rien de neuf à lire.
- **eBay achats** : eBay n'entre pas dans Achats (décision du 19 déc., `SITES_HORS_ACHATS`) et l'espace eBay n'a pas d'onglet
  Achats : le côté achat d'eBay est « jamais vu » (aucune liste). Côté vente, l'onglet **Retours** de l'espace eBay est le côté
  litiges (retours, annulations, réclamations, gestes dans VRM) — il gagne « Nouveau ».

## Contrôles
- `scripts/audit-litiges-sites.cjs` : EXÉCUTE la vraie chaîne (lignes Kops/Souk ⇒ `bordsDeKops` ⇒ `retoursAchat` ⇒
  `litigesEtRetours` ⇒ `litigesDuSiteSens`) ; A1–A8 + B (branchement, 5 langues, « article ») ; `--prouve` 9/9 mutations (dossier sur
  un achat, fusion par TITRE, bordereau toujours prêt, date non lue montrée, site ignoré, genre hors de l'onglet Achats, redite,
  « jamais vu » ⇒ « aucun », eBay compté par clé) ; Souk rouge sans le correctif ; rouge sur l'arbre d'avant.
- Banc `scripts/bancs/litiges-sites.cjs` (390 / 1512, clair / sombre) : Ventes → Retours et litiges (Vinted), Achats → Retours
  (Kops : bordereau prêt / pas récupéré), feuilles adaptées au cas.
- Rejugés verts : audit-litiges-tous-sites, audit-kops-retours, audit-barre-racine, audit-espaces, audit-achats-nouveaux,
  audit-rouge-doublon, audit-achats-sans-ebay, audit-ebay-tout-dans-vrm, audit-ebay-litiges-24dec, audit-traduction(-appels,
  -formats, -glossaire), audit-quoi-de-neuf, audit-article-pas-paire, audit-icones. Déjà rouges AVANT ce lot (barre-sites) :
  audit-nouveautes-captees H23, audit-espace-ebay V4.

## Pas fait / à décider
- Leboncoin et Vestiaire : aucun litige ne se lit encore (« jamais vu », mesuré le 23 nov.) ; leurs espaces sont prêts (genres,
  sites), il manque la donnée.
- Le côté achat dans les espaces Leboncoin / Vestiaire (AchatsSite) n'est pas branché (aucune donnée de retour d'achat lue).
