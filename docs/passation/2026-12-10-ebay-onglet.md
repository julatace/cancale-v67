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

## 5. Fin d'après-midi du 10 déc. (Julien : « trop d'écriture, ça marche pas » ; coordinateur : « plus visuel, plus pratique »)
Repris par un second agent (l'arbre du premier n'existait plus : rien de non commité à récupérer).
- **Aucun paragraphe** dans l'onglet. Annonces : l'avertissement « Je n'ai pas pu lire tes annonces Vinted… » devient UNE ligne
  grise (`ebe.passu.vinted` « Vinted pas lu · réessaie plus tard ») ; ce qui parle de Vinted n'y paraît PAS quand le vendeur n'a
  aucun compte Vinted (VRM eBay seul). La phrase entière reste sur l'écran Annonces · eBay hors de l'onglet (`partie` vide).
- **Intéressés** : « N annonces suivies » (l'explication derrière le ⓘ), les rangées, UN bouton plein `BoutonBlanc` « Faire une
  offre à N » (éteint à sa place quand aucune n'est prête).
- **Chiffres · Le mois** : `BlocMoisV4` (src/ebay/ChiffresEbay.jsx) = LE graphique d'Argent (`src/natif/ecrans/ArgentGraphe.jsx`,
  `src/argentGraphes.js`, repris TELS QUELS de `claude/argent-benefice` #1925 — mêmes octets : la fusion de #1925 ne fera pas de
  conflit sur ces deux fichiers ; ses règles CSS sont dans `src/natif/v4-graphe.css`, copie des lignes de `v4-argent.css` de #1925,
  à retirer quand #1925 est en ligne ; ses 8 libellés `v4g.*` sont aussi dans `espaceEbay.js`, mêmes valeurs) puis TROIS nombres :
  Ventes · Frais · Reçu. La règle est celle du relevé (`releveMoisEbay`, daté au versement) ; chaque barre = le reçu des commandes
  du jour (Paris), somme = Reçu écrit. Une vente mise à part : « 1 vente à part », jamais « au moins ». Mois : des pilules. Le
  six-mois, « ce qui part vite » et la liste détaillée ne sont plus dans l'onglet (ils restent sur l'écran Chiffres eBay hors onglet).
- **Annonces · En ligne en rangées v4** (`EbayAnnonceCard v4`) : vignette 64 (`VignetteV4`), « Modèle · taille », N° · jours ·
  observateurs, prix ÉCRIT avec sa monnaie (`formaterMontantEbay`), « Relier » en pilule ronde ; toute la rangée ouvre la fiche
  (modifier le prix, règle d'offre, photos, supprimer : inchangés). Plus de micro, de roue ni de « + » carrés dans la barre (le « + »
  de la tête publie ; « Réglages eBay » reste sous la liste) ; filtres en pilules ; plus de bouton « Offre aux observateurs » ni de
  note (c'est Intéressés).
- **« Plus »** (Acheteurs, Automatismes, Analyse, Santé, Trafic, Promotion) : dans la feuille du ⋯, une fois — plus sous chaque partie.
- **Tendances** : `DuoCases` accepte `trace` (petit tracé SVG en haut à droite, position absolue : la case ne bouge pas).
  À expédier = ventes des 14 derniers jours (`traceVentes`, règle `RECU_EBAY.garder` : payées, pas annulées) ; Versé = versé cumulé
  du mois (`traceVerse`, la règle de `verseMois`). `node scripts/audit-ebay-onglet-traces.cjs --mutation` (T1–T4, 5 mutations).
- **Ordinateur (≥ 1200)** : cases 2 × 2 et « Pour bien réussir » côte à côte ; ⋯ du titre en rond ; tableau des ventes inchangé.
- **Survol** des rangées seulement à la souris (`@media (hover: hover)`) : au doigt, la rangée sous le dernier toucher restait éclairée.
- **Banc** `espace-ebay.cjs` : T1–T5 (aucun texte visible de plus de 12 mots hors ⓘ/feuille), K1–K2 (tendance ; au 390 × 844, 4 cases
  + anneau + 3 étapes au-dessus de la barre), L1–L2 (pas de pile « Plus » sous les parties, elle est dans la feuille), N3, I3, C1 ;
  R1 juge le filtre eBay de Retours et litiges (au téléphone v4 il n'y a pas de « Tout voir ») ; photos d'articles DESSINÉES par le
  banc (SVG inventés, servis pour `i.ebayimg.com`). `BANC_SEUL=390` : seulement 390 sombre.
- PR #1890 (Europe) et #1893 (fiche texte) : toujours en vrais conflits de code (api/ebay.js, Ebay.jsx, VentesToutes.jsx, i18n) — pas
  fusionnées ici.
- Pas fait : un geste en UN toucher sur la rangée de vente (« Imprimer » l'étiquette eBay) — aujourd'hui deux (la rangée, puis le
  bouton du détail) ; captures 1512 « noir » attendent #1933.
- **Feuille du ⋯** : toucher une rubrique ne faisait rien (le `history.back()` de la fermeture défaisait l'ouverture) ⇒
  `apresFeuille` ouvre APRÈS le retour (banc L3, rouge avant, vert après).
- **« Ta première vente eBay ! »** : plus une carte de 350 px dans la page (elle poussait les colonnes du bureau 1280 sous la
  ligne de flottaison, `bureau-chargement` rouge en CI) mais un bandeau d'une ligne flottant en bas, par portail
  (`CarteFeteEbay`, `.sj-alertes[data-ebay-fete-place]`).
- **VRM eBay seul** : le groupe « Vinted · dans les totaux » d'À distance ne s'affiche plus sans compte Vinted (`ebay-seul` E1).
- **Plus d'extension pour eBay** (10 déc. soir, Julien : « eBay est directement connecté dans l'application, donc ne mets pas d'extension pour eBay ») : la 5.595.0 (l'extension lisait `ebay_tokens_vendu_direct` pour masquer/retirer ailleurs) est RETIRÉE, l'extension est celle de main (5.594.0) ; la route `api/ebay?mode=direct` écrit toujours la ligne, sans lecteur.
- Bancs des lots portés rouges AUSSI sur main (refonte Annonces/Paramètres #1918) : ebay-complet(-route), ebay-comptes,
  ebay-regle-offre ; rouges ici seulement (mêmes clics v4 qui n'aboutissent plus) : ebay-heure-delai, ebay-import-reussite
  « l'import » 390, ebay-photos-sante, ebay-retour-video-ecran, ebay-variations, vacances-partout, onglets-choix (K4–K7).

## 6. Nuit du 10 au 11 déc. (train `claude/train-10dec-b` fusionné ; Julien : « une connexion absolument parfaite », « minimaliste »)
- **Train fusionné** (vrai `git merge`, commit 89c994c9) : Ventes v4 du train (tableau de bureau dans `VentesBureau.jsx`, où
  le délai eBay a été reporté), onglets par état, Argent par site ; les deux comportements gardés.
- **Connexion eBay** (`EbayConnexion`, `src/ebay/ConnexionEbayBelle.jsx`) : rien de relié ⇒ logo, titre, une ligne, UN bouton
  « Connecter eBay » (ce qu'il pourra / ne fera jamais : derrière « ? ») ; retour OAuth réussi / refusé / expiré / réseau /
  refus de la route : une ligne et le geste chacun (`raisonConnexion` : `reseau` ajouté) ; relié ⇒ compte, « depuis le … »
  (`jeton.enregistreLe`, sinon `ajouteLe` : ce que `status` rend), « Déconnecter » discret et confirmé ; jeton expiré ⇒
  « Reconnecter » d'un toucher (authurl `ajout:true`) ; plusieurs comptes. La liste tient dans 390 (grille `minmax(0,1fr)`).
  Banc `ebay-connexion-belle` (134 verts), réponses d'`api/ebay` dans leur forme réelle.
- **« Récupérer le bordereau » eBay retiré** (il fallait l'extension ; aucune API eBay ne rend le PDF d'une étiquette gérée
  par eBay) : `recupererEbay: null`. À la place, sur la fiche d'une vente eBay sans bordereau (téléphone), le bouton blanc
  mène d'un toucher à la page d'envoi eBay (`data-vn-geste="lien"`).
- Bancs suivant la v4 du train : `ebay-seul` E4 (titre « Modèle · taille »), `espace-ebay` S4 (la grille du Menu est le
  3ᵉ rond), `ebay-bordereau-extension` (le lot d'« Imprimer N » se lit sur `data-vn-coche-on` sans case au téléphone).

## 7. 11 déc. (train B fusionné ; coordinateur : « absolument tout le reste parfait »)
- **Écran relié en v4** (`src/ecrans/Ebay.jsx`, `DonneesArgentEbay`) : groupes « Lectures eBay » (une rangée par compte, « Actualiser »,
  « Lire plus de commandes »), « Argent eBay » (solde, reçu, « Mes versements chez eBay » vers ebay.fr/sh/fin), « Dernières ventes »
  (5 au plus) ; tout par `tr()` (`ecx.don.*`, `ecx.arg.*`, 5 langues) ; plus aucun français en dur. `commandesSuite` porte un état
  (`lecture`/`ok`/`erreur`), plus une phrase.
- **Comptes** : la sous-ligne ne dit que ce qui est su (site lu, type lu, « depuis ») — plus de « — · — ». L'en-tête « N comptes eBay
  reliés » reste collé sous la barre au défilement (66 px au téléphone, `--n-h-barre` à l'ordinateur) ; le nombre écrit une fois.
- **En direct** : pas servi (`indispo`, clé absente sur le serveur) ⇒ AUCUN groupe ni interrupteur (`ebay-direct-hote` caché).
- **`ebay_tokens_vendu_direct` a son lecteur** : `src/ebay/venduDirect.js` (`fusionnerVenduDirect`) ajoute aux listes « vendue
  ailleurs » (`vinted_masquer_ailleurs`, `vrm_retirer_partout`) une vente eBay apprise à l'instant (< 48 h) dont la commande n'est
  pas encore lue par l'app ; sans doublon. Audit `audit-ebay-vendu-direct` (13 verts, 3 mutations).
- **Bancs suivis** : « Tout l'écran eBay » au téléphone est une rangée du « ⋯ » de la barre v4 (ebay-heure-delai, -import-reussite,
  -photos-sante, -retour-video-ecran, -variations, -complet, -comptes) — le geste existe, seul le chemin a bougé ;
  `ebay-retour-video-ecran` attend la confirmation (un dialogue de PLUS), `chiffres-coherents` attend « exact » (CI sous charge).
- **Bancs rouges sur main aussi, portés** : `ebay-complet-route` (une enchère exige SON plancher depuis le 9 déc. : P0 juge le
  refus, les autres essais portent un plancher ; le réglage d'usine porte le colis depuis le 28 nov.) ; `ebay-comptes` (le pseudo
  seul dans la liste, « Déconnecter » ; la confirmation dit maintenant « Tes autres comptes eBay ne sont pas touchés » quand il y en
  a plusieurs) ; `ebay-complet` (retour « sous 30 min » ; au téléphone le prix de vente est sur la fiche v4, « Pour toi » derrière
  « ⋯ ») ; `vacances-partout` (Réglages › Extension › Prudence › Mode vacances) ; `ventes-compte` §3 (lien des comptes eBay).
- **`ebay-regle-offre`** : `?tab=plat_ebay` mène aux Ventes et « Fiche de l'annonce » ouvre la fiche de l'article UNE à la fois
  (plein écran / volet) : le bloc 0 juge la règle dans la fiche (connue · aucune · pas su) à 390 et 1512 ; les blocs 1-16 (toutes
  les fiches ouvertes dans la liste, dessin d'avant la v4) ne tournent qu'avec `BANC_REGLE_ANCIEN=1` — **à porter fiche par fiche**.
- Comptes : la fiche d'un compte et le retour réussi ne disent que le site et le statut LUS (squelette pendant la lecture).

## Ce qui n'est PAS fait / limites
- Un compte TOUT neuf qui n'a encore rien répondu (« Où vends-tu ? » vide, rien relié) voit le démarrage Vinted (« Installe
  l'extension ») : on ne sait pas encore qu'il vend sur eBay. Dès « eBay » choisi ou un compte eBay relié, plus rien.
- Les écrans eBay montés dans les parties (liste des annonces, commandes, offres, messages) gardent leur dessin d'avant la v4.
- Rien n'a été vérifié sur un vrai compte eBay (données inventées seulement).
