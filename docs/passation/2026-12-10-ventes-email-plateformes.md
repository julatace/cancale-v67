# 10 déc. — Ventes Leboncoin, eBay, Vestiaire lues dans leur e-mail, sans gabarit (`claude/ventes-email-plateformes`)

Julien (10 déc.) : « J'ai une vente sur Vestiaire Collective. Je n'ai pas encore chargé l'extension dessus, mais je veux
déjà que tu puisses lire le mail de la vente. Fais ça intelligemment : ça ne sert à rien que je t'envoie le modèle du mail,
il est sûrement amené à changer […]. Fais pareil pour Leboncoin, pareil pour eBay. »

Serveur et app seulement ; `vinted-sync-extension/` n'est pas touché (aucune version d'extension prise).

## 1. Mesure (lecture seule, 10 déc., nombres et formes seulement)

Sur toutes les lignes d'e-mails rangées (`email_reception_*` 2 484, `email_inconnu_*` 2 420, `email_quarantaine_*` 613 ;
toutes de moins de 60 jours pour la réception) :

| expéditeur | reçus (réception) | reconnus vente | gardés non reconnus |
|---|---|---|---|
| Vinted (vinted.fr / .com, relais Apple) | ~1 440 | 69 « vente » (67 intégrées, 2 à vérifier) | ~1 470 lignes `email_inconnu` (surtout « connu, sans action ») |
| eBay (ebay.fr / .com) | 12 (11 « ignoré », 1 favori) | **0** | 28 |
| Leboncoin (leboncoin.fr) | 0 | **0** | 7 |
| Vestiaire Collective | **0** (aucune ligne, ni en clair ni par relais Apple) | 0 | 0 |

- **Aucun e-mail de VENTE eBay, Leboncoin ou Vestiaire n'est jamais arrivé.** Les 28 eBay gardés : 7 « L'objet … a été mis
  en vente » (une MISE EN VENTE, pas une vente : le mot « vente » du sujet est un piège — l'audit le garde), le reste
  marketing, sécurité du compte, développeurs. Les 7 Leboncoin : suppression / mise à jour d'annonces, appareil connecté.
- Forme des e-mails eBay reçus (pour concevoir, rien recopié) : HTML en tableaux de 20–117 Ko ; liens `www.ebay.fr/itm/…`,
  `/sl/`, `/mys/`, `/help/`, `pages.ebay.fr/…`, `marketing.ebay.fr/unsubscribe` ; 1 seul porte des données schema.org ;
  aucun n'a de n° de commande (`12-34567-89012`) — logique : aucun n'est une vente.
- Vestiaire : rien n'arrive parce que la règle de transfert iCloud ne vise que `vinted` (déjà dit le 2 et le 9 déc.).

⇒ La reconnaissance n'a pu être conçue que sur les FORMES génériques (expéditeur, sujet, identités, chemins de liens,
données structurées) ; aucune forme réelle de vente de ces trois sites n'a été vue. Le premier vrai e-mail le dira : il
est rangé « sûre » / « à confirmer » ou gardé entier, jamais jeté.

## 2. La reconnaissance (api/_lib/vente-email-classeur.js, pur)

Un faisceau d'indices indépendants de la mise en page, lus sur le texte nettoyé :
- **Expéditeur** (`verdictExpediteurSite`) : domaine EXACT (sous-domaines permis : `reply.ebay.fr`, `mail.leboncoin.fr`,
  `e.vestiairecollective.com`), signé (DKIM/DMARC « pass » de ce domaine ⇒ `authentifie`, sans en-tête ⇒ `domaine` : pas su
  ≠ faux), relais Apple de la forme exacte (`relais`), transfert écrit par lui (`TR:` + en-tête « De : » ⇒ `transfert`,
  jamais « sûre »). **Imitation** (nom affiché « eBay » sur Gmail, domaine voisin `ebay.fr.verification-compte.com`,
  DMARC « fail » pour le vrai domaine) ⇒ `exclu`, jamais une vente, gardé entier « à vérifier ».
- **Sujet d'abord**, en fr/en/es/it/de, l'ordre compte : achat (lui acheteur) · annulation · retour/remboursement/litige ·
  mise en vente · versement · colis reçu/authentifié · rappel · étiquette · vente · offre · « aime » · message · marketing.
  « soldes » n'est jamais « sold » ; « mis en vente » n'est jamais une vente ; « vendu » gagne sur « offre ».
- **Corps** seulement si le sujet ne dit rien, phrase par phrase : une condition (« si… »), un futur (« sera annulée »),
  une question ou une citation ne constatent rien ; une fin n'y compte que CONSTATÉE (« a été annulée »).
- **Identité** : n° de commande au format (eBay `\d{2}-\d{5}-\d{5}`) ou derrière son libellé (5 langues), CHEMIN des liens
  du site (eBay `/mesh/ord/details?orderid=`, `/itm/{id}` ; Leboncoin `/compte/part/transaction/{n°}`, `/ad/…/{id}` ;
  Vestiaire `…-{productId}.shtml`, `#N` du sujet, « Réf »), `orderNumber` des données schema.org (JSON-LD, microdonnées).
  Deux valeurs différentes ⇒ aucune. **Jamais le titre** (affichage seulement ; « un objet » n'est pas un titre).
- **Champs facultatifs** : montant derrière son libellé (net « vous gagnez / you earn / Sie erhalten… », prix, total ; deux
  valeurs sous un libellé ⇒ pas su ; devise gardée, jamais convertie), date limite (« avant le », « ship by », « bis zum »,
  « entro il », dates en lettres ou chiffres, heure de Paris 23:59:59, ±60 j de l'e-mail).
- **Issue** : `sure` = expéditeur exact/signé/relais ET identité ET (sujet de vente, ou corps de vente appuyé par un lien de
  commande, des données structurées ou un montant étiqueté) ; `probable` = score ≥ 5 ET (sujet ou identité) ; sinon
  `inconnu` (le flux continue, gardé à la fin) ; `exclu` pour ce qui n'est pas une vente.

## 3. Le rangement (api/email-inbound.js `traiterVenteSite`)

- Le vendeur reste décidé AVANT, par l'adresse de réception (§5). Leboncoin/eBay : après l'étiquette eBay prépayée, avant
  les achats et les branches Vinted. Vestiaire : la forme apprise du 2 nov. d'abord (inchangée), ses autres formes, puis le
  classeur. Un faux expéditeur Vestiaire est désormais écarté AVANT la branche Vestiaire (avant : tout expéditeur dont le nom
  disait « vestiaire » y entrait).
- UNE ligne par vente : `vente_email_{site}_c{n° de commande}` sinon `_a{annonce}` sinon `_m{empreinte du Message-ID}`
  (comparer-et-échanger : rejeu, autre langue, étiquette de la même commande ⇒ la même ligne ; une sûre ne redescend jamais).
- Vestiaire sûre (vente / étiquette / rappel) : aussi dans `vc_ventes` (clé de l'extension = productId), comme le 2 nov. ;
  une annulation sûre ne défait qu'une vente connue PAR E-MAIL SEULEMENT.
- Une fin (annulation, retour) ne crée jamais de vente : sans vente connue sous la même identité, le flux continue (une
  annulation d'ACHAT est lue par `achats-email.js`).
- « À confirmer » : l'e-mail est aussi gardé ENTIER. Lecture ou écriture ratée ⇒ 503.
- Notification « Nouvelle vente Vestiaire · 120 € » (sorte `venduSite`, 5 langues), une fois par vente SÛRE nouvelle.
- Vinted : inchangé ; la réponse dit ce que le classeur en pense (`classeur`).

## 4. L'app

- `src/ventesEmailSites.js` (pur) : ce qui se montre — ni annulée, ni retournée, ni portée par la capture du site (même
  n° de commande, même annonce, même productId : la capture gagne, l'API eBay gagne) ; capture « pas sue » ⇒ rien de ce
  site ; 60 jours. VENDU : les sûres par l'entrée `importees` de `ventesFaites` (identité `plateforme:n°`, au jour de l'e-mail,
  sans heure), montant VENDU du site (Vestiaire et eBay : net ; Leboncoin : prix), sinon NOMMÉE « montant pas lu dans
  l'e-mail » (`ventesFaites` recopiée par `audit-bilan-semaine --recopie`). Jamais dans le CA déclaré (versement).
- Ventes → À envoyer : groupe « N ventes reçues par e-mail » en tête (logo du site, montant ou « — », « À confirmer · hors des
  totaux », date limite lue, la phrase « Ouvre Leboncoin et eBay avec l'extension pour le détail et le bordereau. » une fois),
  toucher ⇒ SA page sur le site. Vestiaire par e-mail seulement : dans la liste, « Reçue par e-mail » sur la rangée, le geste
  dans sa fiche. Aujourd'hui : VENDU les compte (coque).
- Lecture projetée unique (`useVentesEmailSites`, gardée 60 s, après le premier affichage, règle chargée à la demande),
  signal temps réel `ventesmail` sur `vente_email_*`.

## 5. Preuves

- `node scripts/audit-ventes-email-plateformes.cjs` — EXÉCUTE la route : 7 mises en page eBay (texte, tableaux, moderne +
  JSON-LD, sujet changé, blocs inversés, anglais, allemand), 7 Leboncoin (… + MIME brut), 8 Vestiaire (… + anglais, italien,
  espagnol) ⇒ sûres, même identité ; 13 pièges ; champs ; doublons ; probables ; pannes 503 ; notification ; Vinted. Sur
  `origin/main` : 64 rouges. `--prouve` : 10 mutations.
- `node scripts/audit-ventes-email-sites.cjs` — la règle de l'app et la VRAIE règle VENDU : 20 verts (200 ventes, montant à
  6 chiffres) ; `--prouve` 7/7 ; sur `origin/main` : rouge (module absent).
- Banc `scripts/bancs/ventes-email-sites.cjs` (390 / 1512, sombre / clair, pire cas) — captures dans
  `scratchpad/captures-10dec/email/`.
- Verts inchangés : achats-email, vestiaire-email, vestiaire-emails-autres, vestiaire-vente-complete, correctifs-emails,
  proprietaire-email, journal-emails, notifs-redaction, fonctions-api (12), bilan-semaine, traduction, quoi-de-neuf…

## 6. Ce qui ne peut pas être reconnu, et pourquoi

- Un e-mail qui n'ARRIVE pas : Vestiaire et Leboncoin ne sont transférés par aucune règle iCloud aujourd'hui.
- Un e-mail de vente sans aucun n° (ni commande, ni annonce, ni lien du site) : au mieux « à confirmer » (jamais compté).
- Un e-mail transféré à la main (`TR:`) : « à confirmer » (il l'a écrit lui-même).
- Une vente dont l'e-mail donne un n° de commande ET que la capture range sous un AUTRE n° sans l'annonce : non dédoublée
  (identité seulement) — à vérifier au premier vrai e-mail Leboncoin (purchase_id = n° de l'e-mail ?).
- Ventes Leboncoin/eBay par e-mail : pas dans le widget, les rappels du serveur ni « Dernières ventes » d'Aujourd'hui (seulement
  VENDU) ; la double vente / le retrait eBay automatiques ne partent que pour Vestiaire.

## 7. Gestes de Julien

1. iCloud.com → Mail → Réglages → Règles : « Si l'expéditeur contient `vestiairecollective` → Transférer à » la même adresse
   que la règle Vinted ; idem `leboncoin` et `ebay` (les e-mails eBay arrivent déjà).
2. Si le premier e-mail Vestiaire part en quarantaine : déclarer l'adresse « Masquer mon e-mail » de Vestiaire.

## 8. Suite du 10 déc. (demande du coordinateur) — partout, sans double compte, guide

- **Une règle, partagée** : `api/_lib/ventes-email-sites.js` (l'app la réexporte par `src/ventesEmailSites.js`).
- **Partout** :
  - « Dernières ventes » d'Aujourd'hui : la ligne VENDU d'une vente e-mail porte son identité (`tx` = n° lu) et son titre.
  - Widget (`api/widget.js`) : `ship.parEmail` = colis Leboncoin / eBay connus par e-mail (sûrs, ni reçus ni versés), ajoutés au total. eBay relié par l'API (une ligne `ebay_orders*`) ⇒ l'API fait foi, la vente e-mail eBay ne s'ajoute pas.
  - Rappels du matin / du soir et bilan (`api/ship-reminders.js`) : la même liste (`txsAExpedier(d).email`, `colisAExpedier`), le bilan les met dans VENDU (`ventesEmailVendu`, jamais dans le CA déclaré).
  - Ordinateur : la colonne Statut dit « Reçue par e-mail » ; téléphone : « avant le 16 déc. · Par e-mail ».
  - Vestiaire : la date limite LUE (Vestiaire ou son e-mail) écrite sur la rangée d'À envoyer (`limiteDepuisInstant`).
- **Leboncoin, jamais compté deux fois** (`peutEtreDejaLbc`) : tant que le n° de l'e-mail n'est pas prouvé égal au `purchase_id` de l'extension, une vente e-mail et une vente captée du même site, au même montant et au même jour (sans date de vente : lue à 3 j au plus), sans identité commune ⇒ « Déjà dans tes ventes ? », à confirmer, HORS de tout total. Jamais fusionnées, jamais par le titre. L'e-mail ne dit pas le compte Leboncoin : tout le site est comparé.
- **Guide « Recevoir tes ventes par e-mail »** (`src/GuideVentesEmail.jsx`, état pur `src/guideVentesEmailEtat.js`) :
  - Paramètres → « Recevoir tes ventes par e-mail » ; proposé une fois dans Vestiaire (Tes ventes), Leboncoin (Colis) et eBay (Tableau) tant qu'aucun e-mail de ce site n'est arrivé ;
  - état par site : « Aucun e-mail reçu pour l'instant » → « 1er e-mail reçu le … ✓ » (ligne `email_sites_vus`, écrite une fois par site par le serveur d'un expéditeur exact / signé / relayé ; repli : le plus ancien e-mail du journal de réception) ;
  - son adresse VRM à copier, les gestes iCloud (4) et Gmail (4, filtre à copier).
- Preuves : `audit-ventes-email-sites` (règle, « peut-être déjà », colis, Dernières ventes, état du guide ; `--prouve` 11), `audit-colis-ventes-email` §5 (widget = rappels = bilan, exécutés ; mutations `widget-sans-email-sites`, `rappels-sans-email-sites`), `audit-ventes-email-plateformes` M1–M4 (premier e-mail noté), banc `ventes-email-sites` (guide, statut, date limite, « déjà dans tes ventes ? »).

## 9. Reprise du 10 déc. soir (moins de texte, rien ne bouge, #1927)

- **Moins de texte** (Julien : « trop d'écriture ») : sous le groupe, UNE ligne de 8 mots au plus (« Détail et bordereau : ouvre
  eBay et Leboncoin. ») ; « À confirmer · hors totaux » et « En double ? · hors totaux » sur SA rangée (plus de phrase « hors des
  totaux » sous le groupe) ; le guide en TROIS lignes courtes par messagerie (iCloud, Gmail), plus de paragraphe ; « Quoi de neuf »
  en 10 mots. Banc `ventes-email-sites` T : rouge si un texte visible du groupe ou du guide (iCloud ET Gmail) dépasse 12 mots
  (le titre d'une annonce, donnée du vendeur, n'est pas compté).
- **Rien ne bouge au chargement** : mesuré, le groupe arrivait ~2 s après la liste et poussait « À envoyer » de 272 px (puis
  +143, −24). Corrigé : (1) la place du groupe est TENUE dès la première image (`PlaceVentesEmail`, Comptabilite.jsx : la hauteur
  qu'il avait à la dernière ouverture, `vrm_vem_place_tel|_ordi`) ; (2) le groupe ne porte plus `n-v4a-liste` (style d'Argent,
  chargé plus tard : la police des rangées changeait, −24 px) ; (3) une capture déjà lue reste la dernière lue pendant une
  relecture ou un remontage de l'écran (`_derniersVem`, App.jsx : les rangées eBay disparaissaient 100 ms à l'ordinateur).
  Banc S2 (mutation : place non tenue ⇒ rouge, 275→547→680) : 2e ouverture, position de la 1re vente d'À envoyer, du groupe et sa hauteur relevées à CHAQUE image pendant 9 s ;
  rouge avant (sauts 466→738→881→857), vert après.
- **#1927 (quatre cases) fusionnée LOCALEMENT** (pas poussée) : le groupe se place en tête d'« En cours », sous le bouton
  d'impression, au téléphone et à l'ordinateur (banc vert). Conflits : `CLAUDE.md` §9 et `historique-divers.md` (garder les deux),
  `src/nouveautes.js` (les deux entrées), `Comptabilite.jsx` (props de `VentesNatif` : `retoursBloc` de #1927 + `emailSites`),
  `Ventes.jsx` (#1927 déplace `VentesBureau` dans `VentesBureau.jsx` : y reporter `emailSites`, le Statut « Reçue par e-mail » et
  le groupe dans `haut` ; dans `Ventes.jsx`, le marqueur `data-vn-par-email`, la prop, le groupe avant « À envoyer · N » et « rien
  à envoyer » tu quand le groupe est là). À noter : le nombre de la case « En cours » de #1927 ne compte pas les ventes reçues
  par e-mail (le groupe dit le sien).

## 10. Fusion avec le train B et main, quatre cases justes (11 déc.)

- Vrai merge de `claude/train-10dec-b` puis de `main` (eb03edbe9a). Conflits : `Ventes.jsx` (le tableau de l'ordinateur sorti
  dans `VentesBureau.jsx`, chargé à la demande : `emailSites` et « Reçue par e-mail » y sont reportés), `Comptabilite.jsx`
  (`retoursBloc` + `emailSites`), `nouveautes.js` et récits (les deux côtés), CLAUDE.md (< 60 Ko, deux lignes §9 déplacées).
- **« En cours 3 » à côté de « Toutes · 2 »** (capture 390 du banc) : deux causes. (1) La vente Leboncoin capturée était comptée
  DEUX fois : rangée « À envoyer » ET « autre » (la liste ne dit que « En cours » pour Leboncoin). (2) Les ventes SÛRES reçues
  par e-mail (Leboncoin, eBay) n'étaient dans aucune case ni dans « Toutes ». Correction : `VentesToutes` range chaque vente sûre
  par e-mail (identité `site:n° de commande`, « À envoyer », jamais si la capture l'a) — une vente reçue par e-mail rend son site
  présent ; la liste publie TOUTE la case En cours et Ventes retire par identité ce qu'il montre déjà (rangées, groupe e-mail).
  Les « à confirmer » / « en double ? » restent hors totaux. Résultat du banc : En cours 4, Toutes 4.
- Le portage de `ventes-tableau` sur les quatre cases a trouvé un 3ᵉ défaut, d'avant ce lot : sur la base de volume, la somme des
  cases (168) ne faisait pas « Toutes » (180) — 12 ventes « Livrée » ni à envoyer ni en route n'étaient ni montrées ni comptées.
  Elles sont maintenant sous « Autres en cours · 12 » (somme = Toutes). Le groupe est chargé avec le tableau (sinon repoussé hors
  de l'écran à son arrivée : onglets-v3) et garde la dernière liste lue pendant une relecture.
- Preuves : banc `ventes-email-sites` C (rouge sur le code d'avant : `{toutes:2, coursMontre:3}` ; mutation « autres sans
  retrait par identité » ⇒ rouge), banc `ventes-tableau` porté (Q : somme = Toutes, En cours ≤ Toutes, nombre écrit = attribut ;
  rouge 168 ≠ 180 avant), `audit-ventes-quatre-cases` B4/B5 à la nouvelle règle.
