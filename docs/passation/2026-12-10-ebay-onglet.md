# 10 déc. 2026 — l'onglet eBay dans la barre, l'espace eBay complet, VRM eBay seul (branche `claude/ebay-onglet-integration`)

Julien (10 déc.) : « tu n'as pas fait un onglet dédié pour eBay », « On doit carrément avoir un VRM eBay parfaitement autonome. Des
personnes qui prennent VRM juste pour eBay. », « Chaque application doit être parfaitement faite. », « ventes annulées, en cours,
litige, retour. Du coup, retour va avec litige. »

## La branche
Faite depuis `origin/main` (`7138fa7acd`, #1928) par de VRAIS merges, dans l'ordre : `claude/espace-ebay` (#1888),
`claude/onglets-au-choix` (#1894), `claude/ebay-seul` (#1898). `claude/onglet-ebay-barre` n'existe pas sur origin.
⚠️ Ces branches étaient empilées la nuit du 9 : la branche porte AUSSI #1895 (eBay instantané, ext. **5.593.0**), la partie pub
eBay de #1911, #1916 (mode vacances), #1913 (photos guidées), #1915 (modèles de description), #1908 (eBay pas à pas), #1910
(connexion eBay belle). L'extension 5.593.0 a le même contenu (même arbre git) dans les 21 PR ouvertes qui la portent.

## 1. L'onglet eBay dans la barre du bas
- `src/ongletsChoix.js` : `ONGLETS_DEFAUT_EBAY` = Aujourd'hui · Annonces · Ventes · Achats · eBay ; `poserContexteOnglets({ ebay })`,
  `defautDe()`. La barre par défaut porte eBay quand un compte eBay est RELIÉ (registre, hors le principal sous-entendu) ; « pas su »
  ne change rien ; un choix POSÉ gagne toujours. Argent passe en tête du Menu (groupe « Plus », App.jsx `groupesMenu`) ; à
  l'ordinateur, eBay et Argent sont tous deux dans la colonne.
- App.jsx `useEbayRelieBarre` : la dernière réponse LUE est gardée sur l'appareil (`vrm_barre_ebay:{owner}`) et posée avant le
  premier dessin : la barre ne bouge pas au chargement.
- « Barre d'origine » (feuille Modifier) = la barre par défaut de SON compte.
- Preuve : `node scripts/audit-onglets-choix.cjs --mutation` (G1–G7, 8 mutations rouges).

## 2. L'espace eBay
- Accueil : QUATRE cases (En ligne · À envoyer · Offres et messages · Versé ce mois), chacune ouvre SA partie ; puis QUATRE
  parties (capsule) : **Annonces** (En ligne · Brouillons · Terminées), **Ventes** (En cours · Terminées · Annulées · Retours et
  litiges), **Messages** (Offres · Messages), **Chiffres** (Le mois : relevé, frais, reçu · Par commande : reçu =
  totalDueSeller − totalMarketplaceFee, port de l'acheteur retiré, §2.8). Le reste (Acheteurs, Automatismes, Santé, Trafic,
  Promotion, Publier, mode) sous « Plus ». Chaque choix est gardé pour la session (sessionStorage), lu à la première image.
- `src/ebay/ventesEtats.js` : une commande dans UNE case. Annulées = la règle de `src/ventesAnnulees.js` (CANCELED ou remboursée
  EN ENTIER) ; remboursée en partie ⇒ Retours et litiges (avec les retours lus chez eBay et « Litiges eBay ») ; partie et une
  retenue eBay pas libérée ⇒ En cours (en route) ; partie, rien de retenu ⇒ Terminées (eBay ne dit pas la livraison dans
  `getOrders`) ; « à vérifier » reste visible dans En cours. `node scripts/audit-ebay-ventes-etats.cjs --mutation` (5 mutations).
- Les écrans eBay de l'app sont montés tels quels (`rendreEbay(sec, opts)`) : `EbayVentes` reçoit `parEtat`, `EbayAnnonces`
  `partie`, `ChiffresEbay` `releveDabord` (sans le bloc « Où cet article te rapporte le plus », qui parle des autres sites) ; un
  seul sélecteur de compte ; plus de « Ventes payées » redit sous les cases.
- Banc `scripts/bancs/espace-ebay.cjs` réécrit (90 contrôles, 390/1512, clair/sombre) : 25 rouges sur le code d'avant.

## 3. VRM eBay seul
- `src/fraicheur.js` : un vendeur qui n'a QUE des comptes eBay ne se fait plus dire « Extension jamais vue sur tes comptes ».
- Banc `scripts/bancs/ebay-seul-parcours.cjs` : inscription (« Où vends-tu ? » → eBay) → relier eBay → première annonce →
  vente → bordereau (l'étiquette PRÉPAYÉE d'eBay reçue par e-mail ⇒ « Imprimer 1 » sans extension) → argent ; 390/1512,
  clair/sombre ; 6 rouges sur le code d'avant (8ae0cb2c7b).
- `ebay-seul.cjs` E7 : Argent v4 écrit les euros ronds (« 378 € ») ; le contrôle l'accepte (un montant lu, jamais 0).

## 4. Après la revue du coordinateur et de Julien (« encore plus visuel », « avec tout pour bien réussir », « pareil pour eBay »)
- Fusions en plus : `claude/ebay-plus` (#1889, qui porte #1901 #1902 #1904 #1905 #1906 #1907 #1909 #1911 #1912 #1914),
  `claude/ebay-analyse` (#1891), `claude/ebay-retour-video` (#1892). Laissées : #1890 (Europe) et #1893 (fiche texte), vrais
  conflits de code (`api/ebay.js`, `src/ecrans/Ebay.jsx`, `VentesToutes.jsx`, i18n).
- **Pour bien réussir** (`src/ebay/reussir.js`, `audit-ebay-reussir.cjs`, 5 mutations) : anneau de progression, les trois
  prochains gestes, « Tout voir » (huit points : compte, livraison et retours lus chez eBay — route `parametres` —, annonces,
  annonces complètes — conformité eBay —, envois, offres, questions, niveau vendeur ; « — » et la raison quand eBay ne dit rien).
- Cases : une ligne de sens (observateurs, délai du 1er envoi lu chez eBay, « 2 offres · 3 messages », versements) ; « Versé »
  = « — » quand aucun versement n'est lu (jamais 0,00 €).
- Ventes : compteurs d'état (lisibles à 390), rangées v4 (vignette 64, N° · acheteur · date, montant reçu, étiquette, frise
  Vendue · Envoyée · Argent libéré), tableau à l'ordinateur, détail au toucher, 60 puis « Voir plus », états vides avec UN geste.
- Tête : « + » (Publier sur eBay) et « ⋯ » (Affichage simple/expert, Revoir l'aide, Menu) ; à l'ordinateur, grand titre + compte.
- Chiffres · Le mois : les ventes eBay des six derniers mois (pièce `BarresMois` de la v4). Le graphique « ventes par jour » d'Argent
  (`ArgentGraphe`, branche `claude/argent-benefice`) n'est PAS sur main : à brancher quand #1925 est fusionnée (pas de second style).
- **Intéressés** (Messages → Intéressés) : les annonces qu'eBay peut proposer (Negotiation API, scope `sell.inventory` déjà
  accordé : rien à réautoriser), chacune « jusqu'à N % » (plancher), feuille : choisir · remise et message · vérifier · envoyer.
  Le serveur (`api/ebay.js` `handleOffre`) refuse désormais une offre sous le plancher (prix mini, sinon achat + 10 %, majoration
  comprise) et quand la publication des planchers n'est pas relue ; aucun plancher posé ⇒ au % choisi. `audit-ebay-offre-prix`
  P1–P5 (rouge avant ; mutations `plancher`, `plancher-pas-su` ; les mutations de ce banc échouaient au chargement : réparé).
  Le bilan « ventes obtenues » des offres n'est pas fait (aucune identité qui relie une offre à la vente chez eBay lue ici).

## Ce qui n'est PAS fait / limites
- Un compte TOUT neuf qui n'a encore rien répondu (« Où vends-tu ? » vide, rien relié) voit le démarrage Vinted (« Installe
  l'extension ») : on ne sait pas encore qu'il vend sur eBay. Dès « eBay » choisi ou un compte eBay relié, plus rien.
- Les écrans eBay montés dans les parties (liste des annonces, commandes, offres, messages) gardent leur dessin d'avant la v4.
- Rien n'a été vérifié sur un vrai compte eBay (données inventées seulement).
