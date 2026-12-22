// ── LE TEXTE DU CENTRE D'AIDE (8 nov.) — produit par scripts/aide-generer.cjs ──
// Une phrase = une règle de VRM (CLAUDE.md §2, §3, §5) ou un geste qui existe
// dans l'app. Court : Julien n'aime pas les murs de texte. Tutoiement, comme l'app.
// Les slugs sont ceux de src/aideEcrans.js (`ARTICLES_AIDE`) ; audit-aide-ecrans
// vérifie qu'ils correspondent.
'use strict';

const ARTICLES = [
  {
    slug: 'extension', titre: 'Installer l’extension (Chrome, Orion)',
    resume: 'La petite extension qui lit tes pages Vinted et les range dans VRM.',
    mots: 'chrome edge brave opera orion iphone ipad extension installer ajouter mise à jour recharger',
    chapo: 'VRM ne va rien chercher tout seul sur Vinted. Une petite extension, installée dans ton navigateur, lit tes pages quand tu y passes et range tout dans VRM. Elle ne touche jamais à ton mot de passe Vinted.',
    blocs: [
      { titre: 'Sur ordinateur : Chrome, Edge, Brave ou Opera', id: 'chrome' },
      // (12 déc., Julien : « ne fais pas ces tutos pour installer l'extension ») : UN bouton, aucun pas à pas.
      '[Ajouter l’extension](@extension)',
      'Puis touche son icône, connecte-toi avec ton compte **VRM** (jamais celui de Vinted) et ouvre vinted.fr dans ce navigateur.',
      { note: 'Une mise à jour se fait en remplaçant le dossier par le nouveau (même nom, même endroit), puis en touchant ⟳ sur la carte VRM de `chrome://extensions`. Sans ⟳, le navigateur garde l’ancien code.', titreNote: 'Mettre à jour.' },
      { note: 'L’extension agit seulement au nom du compte connecté dans l’onglet, une requête à la fois, et jamais plus de 50 gestes par heure et par compte.', titreNote: 'Ce qu’elle s’interdit.' },
      { titre: 'Sur iPhone et iPad : Orion', id: 'orion' },
      'Safari n’accepte pas l’extension. Orion (gratuit) installe les extensions faites pour Firefox, dont VRM.',
      { etapes: [
        'Dans Orion : menu **•••** → **Réglages** → **Extensions** : autorise l’installation des extensions Firefox.',
        'Avec Orion, télécharge [VRM-Orion.xpi](/VRM-Orion.xpi) et enregistre-le dans Fichiers.',
        'Menu **•••** → **Extensions** → **+** → installation depuis un fichier : choisis VRM-Orion.xpi et accepte les permissions.',
        'Si Orion refuse le fichier : télécharge [VRM-Orion-dossier.zip](/VRM-Orion-dossier.zip), touche-le dans Fichiers (iOS en fait un dossier « VRM-Orion »), puis choisis ce dossier à l’étape précédente.',
        'Dans la fenêtre de l’extension : **avec mon mot de passe VRM**, puis ouvre Vinted dans ce même Orion, connecté.',
      ] },
      { note: 'Installer VRM dans Orion ne l’installe ni dans Safari, ni dans l’application Vinted. **Un site ajouté à l’écran d’accueil n’a AUCUNE extension** (ni Orion, ni Safari) : utilise plutôt le raccourci ci-dessous.', titreNote: 'À savoir.' },
      { titre: 'Garder Vinted dans Orion : le raccourci', id: 'raccourci' },
      { etapes: [
        'Réglages de l’iPhone → **Orion** → **App de navigation par défaut** → Orion.',
        'App **Raccourcis** → **+** → **Ajouter une action** → **Ouvrir les URL** → `https://www.vinted.fr`.',
        'Nomme-le « Vinted », puis **Partager → Sur l’écran d’accueil**.',
        'Touche ce raccourci : vinted.fr s’ouvre dans Orion, avec l’extension VRM.',
      ] },
      { titre: 'La version de l’extension', id: 'version' },
      'La version servie aujourd’hui : {{version-extension}}. VRM te dit dans **Paramètres → Mes plateformes → Vérifier mon installation** si la tienne est en retard ; une mise à jour se fait comme une installation, en remplaçant le dossier.',
      'Firefox : la version de l’extension n’est pas encore publiée dans sa boutique. En attendant, utilise Chrome, Edge, Brave ou Opera.',
    ],
    voir: ['boite-email', 'tout-va-bien'],
  },
  {
    slug: 'boite-email', titre: 'Relier ta boîte e-mail (Gmail, iCloud, Yahoo)',
    resume: 'Fais suivre les e-mails de tes plateformes vers VRM : codes de retrait, bordereaux, ventes.',
    mots: 'gmail icloud yahoo outlook orange sfr free relais apple masquer mon adresse filtre règle transfert adresse vrm',
    chapo: 'Les e-mails de Vinted, Leboncoin, Mondial Relay ou Chronopost portent les codes de retrait, les bordereaux et les dates limites. Ta messagerie en fait suivre une **copie** vers ton adresse VRM. Ton courrier personnel, lui, ne part pas.',
    blocs: [
      'Ton adresse VRM et la règle à copier sont dans VRM : **Paramètres → Mes plateformes → Mon adresse VRM**. VRM t’envoie aussi un lien à ta boîte : clique-le depuis VRM connecté, il prouve que l’adresse est à toi.',
      { titre: 'Gmail', id: 'gmail' },
      { etapes: [
        'Sur ordinateur, dans Gmail : la roue en haut à droite → **Voir tous les paramètres**.',
        'Onglet **Transfert et POP/IMAP** → **Ajouter une adresse de transfert** → colle l’adresse de VRM.',
        'Gmail envoie un code de validation à VRM : il apparaît dans l’écran **E-mails** (Paramètres → Mes plateformes → E-mails) une fois ton adresse confirmée. Tape-le dans Gmail.',
        'Dans la barre de recherche : l’icône des options → champ **De** : colle la règle donnée par VRM → **Créer un filtre** → coche **Transférer à** l’adresse de VRM.',
      ] },
      { titre: 'iCloud Mail', id: 'icloud' },
      { etapes: [
        'Sur icloud.com/mail (ordinateur) : la roue → **Réglages** → **Règles**.',
        '**Ajouter une règle** → **Si un message est de** → l’expéditeur (un par règle).',
        '**Alors** → **Transférer à** → colle l’adresse de VRM. Recommence pour chaque expéditeur de la liste.',
      ] },
      { titre: 'Le relais d’Apple (« Masquer mon adresse »)', id: 'relais-apple' },
      'Si ton compte Vinted a été créé avec « Se connecter avec Apple », ses e-mails passent par une adresse relais d’Apple. Ce n’est pas une boîte : Apple fait suivre vers UNE de tes boîtes. Il suffit que ce soit une boîte déjà reliée à VRM.',
      { etapes: [
        'Sur l’iPhone : **Réglages** → ton nom → **iCloud** → **Masquer mon adresse e-mail**.',
        '**Transférer à** → choisis une boîte qui arrive déjà à VRM.',
        '**Réglages** → ton nom → **Connexion et sécurité** → **Se connecter avec Apple** → Vinted : le transfert des e-mails doit être activé.',
      ] },
      { titre: 'Yahoo', id: 'yahoo' },
      'Yahoo ne fait suivre les e-mails qu’avec **Yahoo Mail Plus** (payant), et il envoie alors toute la boîte. Le plus simple, gratuit : dans les paramètres de ton compte Vinted, remplace l’adresse par celle d’une boîte déjà reliée à VRM (Gmail ou iCloud).',
      { note: 'Aucun e-mail n’est jeté : celui qu’aucune règle ne reconnaît est gardé tel quel. C’est l’adresse de réception qui décide à quel compte VRM il appartient, jamais l’expéditeur.', titreNote: 'Rien ne se perd.' },
      { note: 'Certains comptes Outlook refusent le transfert automatique. Si, après le prochain e-mail de Vinted, rien n’arrive dans VRM, c’est qu’Outlook l’a bloqué.', titreNote: 'Outlook.' },
    ],
    voir: ['retirer-colis', 'bordereau'],
  },
  {
    slug: 'numeros', titre: 'Les numéros de rangement',
    resume: 'Un numéro par article : il dit où il est rangé (carton, étagère, bac…), jamais redonné.',
    mots: 'numéro rangement carton étagère stock meuble case doublon rouge réattribué archive B je numérote moi-même sku',
    chapo: 'Chaque paire en ligne reçoit un numéro. Tu l’écris là où tu la ranges (carton, étagère, bac…) : quand elle se vend, VRM te dit laquelle prendre. **Même avec 50 paires identiques, tu ne dois pas pouvoir te tromper.**',
    blocs: [
      { liste: [
        'Le numéro suit l’ordre de mise en ligne : la paire suivante prend le suivant.',
        '**Un numéro n’est jamais redonné** à une autre paire, même quand l’ancienne est vendue : il est peut-être encore écrit sur un rangement.',
        'Un numéro qui monte haut est normal : il compte aussi les paires déjà parties.',
        'Un numéro qui commence par **B** est un ancien numéro d’archive. Il n’est jamais redonné non plus.',
      ] },
      { capture: 'annonces.jpg', alt: 'L’écran Annonces de VRM sur iPhone, avec le numéro de chaque paire', legende: 'Annonces : le numéro de chaque paire, à côté de sa photo.', h: 844 },
      { titre: 'Ce qui peut changer un numéro', id: 'changer' },
      { liste: [
        'Une annonce **sans** numéro en reçoit un.',
        'Deux paires sous le même numéro (un doublon) : VRM le règle seul ; le **N° changé** se lit dans la fiche de l’article.',
        'Une paire republiée garde le numéro de l’ancienne annonce.',
      ] },
      { note: 'Deux paires présentes sous le même numéro, c’est le seul risque d’envoyer le mauvais article. C’est le seul endroit où VRM met du rouge : vérifie les deux, là où elles sont rangées.', titreNote: 'Le rouge.' },
      { titre: 'Retrouver une paire', id: 'stock' },
      'Dans **Stock**, cherche un numéro : VRM te dit le meuble et la case.',
      { titre: '« Je numérote moi-même »', id: 'moi-meme' },
      'Tu as déjà ta numérotation ? Choisis **Paramètres → Ventes, colis et stock → Numéros de rangement**, puis **Moi** à « Qui numérote ? ». VRM ne donne plus aucun numéro : il lit le tien (fin de description, titre, SKU eBay, référence Leboncoin). Deux numéros dans une annonce, ou un numéro qui contredit l’autre site : la paire est « à vérifier », et c’est toi qui tranches.',
    ],
    voir: ['bordereau', 'tout-va-bien'],
  },
  {
    slug: 'bordereau', titre: 'Imprimer un bordereau',
    resume: 'Les colis prêts, le bordereau tamponné du numéro, la date limite d’envoi.',
    mots: 'bordereau étiquette imprimer pdf colis expédier envoyer date limite imprimante thermique a4 ebay leboncoin vinted',
    chapo: 'Quand une paire se vend, le bordereau arrive avec la vente. VRM le range dans **Ventes → À envoyer**, tamponné du numéro de rangement : tu imprimes, tu prends la bonne paire là où elle est rangée, tu déposes.',
    blocs: [
      { etapes: [
        'Ouvre **Ventes → À envoyer**. En haut : les colis **prêts à imprimer**.',
        'Touche un colis pour ouvrir son bordereau, puis imprime-le. Le numéro de rangement y est tamponné.',
        'Prends la paire rangée sous ce numéro (carton, étagère, bac…), emballe-la, colle le bordereau, dépose le colis.',
      ] },
      { capture: 'colis.jpg', alt: 'L’écran Colis de VRM sur iPhone, avec les colis prêts à imprimer', legende: 'Colis : ce qui est prêt d’abord, puis ce qui attend, puis ce qui est parti.', h: 844 },
      { liste: [
        'Sur ordinateur, avec l’extension, VRM peut aussi **générer** le bordereau Vinted depuis l’app.',
        'Leboncoin : **Imprimer le bordereau**, tamponné du titre et du numéro.',
        'eBay : c’est l’acheteur qui paie le port. eBay fournit l’étiquette prépayée ; VRM n’achète jamais d’étiquette avec ton argent.',
        'Imprimante : normale (A4) ou thermique, à choisir dans **Paramètres → Ventes, colis et stock → Imprimante et bordereaux**.',
      ] },
      { titre: 'La date limite', id: 'limite' },
      'La date limite d’envoi est celle de l’e-mail de la plateforme (heure de Paris). Sans cet e-mail, VRM montre une **estimation** (la vente plus 7 jours) — jamais « en retard » sur une estimation.',
      { note: 'Un colis vendu dont le transporteur a pris en charge le numéro passe tout seul dans **Envoyés**, avec la raison.', titreNote: 'Après le dépôt.' },
    ],
    voir: ['numeros', 'retirer-colis'],
  },
  {
    slug: 'retirer-colis', titre: 'Retirer un colis au point relais',
    resume: 'Le code et le QR de chaque point relais, même sans réseau.',
    mots: 'retirer retrait code qr point relais mondial relay chronopost vinted go colissimo date limite hors connexion en grand',
    chapo: 'Tes achats arrivés au point relais sont dans **Achats → À retirer** : une carte par point relais, avec le code de retrait et son QR.',
    blocs: [
      { etapes: [
        'Ouvre **Achats → À retirer**.',
        'Au comptoir, touche **En grand** : le code et le QR s’affichent en grand, faciles à scanner.',
        'Une fois le colis en main, touche **J’ai retiré**. Pendant 5 secondes, **Annuler** le remet.',
      ] },
      { capture: 'a-retirer.jpg', alt: 'L’écran À retirer de VRM sur iPhone, avec le code de retrait d’un point relais', legende: 'À retirer : une carte par point relais, le code à côté.', h: 844 },
      { liste: [
        '**Sans réseau** (au fond d’un magasin), Achats s’ouvre avec le dernier état connu : codes et QR compris.',
        'La date limite et le lieu viennent de l’e-mail du transporteur ; sinon VRM compte la durée de garde du transporteur. Au-delà, le colis sort de la liste.',
        'Quand le transporteur dit que le colis est retiré, il sort de la liste tout seul, avec la raison (« Mondial Relay : retiré le 5 nov. »).',
      ] },
      { note: 'Seuls les colis qui ont un numéro (suivi, ou code de retrait de SA commande) sont listés. Un numéro porté par plusieurs achats se montre une fois, avec « Relier l’article ».', titreNote: 'Que des numéros.' },
    ],
    voir: ['boite-email', 'bordereau'],
  },
  {
    slug: 'compta-urssaf', titre: 'Compta et URSSAF',
    resume: 'Vendu, reçu, ce qu’il faut déclarer, et quand.',
    mots: 'urssaf déclarer déclaration chiffre affaires ca versement micro entreprise taux 12,4 seuil tva dac7 bénéfice au moins régime',
    chapo: 'VRM te dit ce que tu as vendu, ce que tu as reçu, et ce qu’il faut déclarer à l’URSSAF. Il additionne ce qu’il sait, et dit ce qui manque.',
    blocs: [
      { titre: 'Vendu et reçu, ce n’est pas pareil', id: 'vendu-recu' },
      { liste: [
        '**Vendu** : les ventes, à leur date de vente, toutes plateformes.',
        '**Reçu** : l’argent versé, à la **date du versement**. C’est ce chiffre qui compte pour l’URSSAF.',
        'Une vente sans date de versement n’est dans aucun mois : elle est « à dater », et VRM le dit.',
      ] },
      { capture: 'compta.jpg', alt: 'L’écran Comptabilité de VRM sur iPhone', legende: 'Compta commence par ton statut : VRM ne devine jamais ton régime.', h: 844 },
      { titre: 'Déclarer', id: 'declarer' },
      { etapes: [
        'Ouvre **Argent → Déclarer** : le montant du mois est en haut.',
        'Touche **Déclarer** et suis les trois étapes.',
        'Une fois déclaré sur le site de l’URSSAF, touche **J’ai déclaré ce mois** : VRM ne le coche jamais à ta place.',
      ] },
      { liste: [
        'Le taux par défaut est **12,4 %** (micro-entreprise, achat-revente). Ton régime n’est jamais deviné : choisis-le dans **Argent → Déclarer**.',
        'Seuls les **comptes sélectionnés** entrent dans les totaux ; un compte exclu n’entre dans aucun.',
        '« **Au moins** » devant un total : il manque une donnée (un prix d’achat, une date de versement). VRM la nomme à côté.',
        'Le bénéfice a besoin de tes prix d’achat : tu les saisis toi-même, VRM ne les devine pas.',
      ] },
      { note: 'Plafond micro-entreprise 2026 : 203 100 € de chiffre d’affaires en achat-revente. TVA : seuils de 85 000 € et 93 500 €. Les plateformes transmettent tes ventes au fisc dès 30 ventes ou plus de 2 000 € dans l’année (DAC7).', titreNote: 'Les seuils.' },
      'VRM aide à préparer ta déclaration ; il ne remplace pas un comptable.',
    ],
    voir: ['tout-va-bien', 'abonnement'],
  },
  {
    slug: 'abonnement', titre: 'L’abonnement',
    resume: 'Gratuit ; 9,99 € une plateforme sans IA ; 19,99 € une plateforme, tout VRM ; 24,99 € Vinted et eBay ; 3 jours d’essai sans carte.',
    mots: 'abonnement prix payer carte stripe essai gratuit résilier facture sans engagement remboursement extension plateforme solo pro flou extrait quota lancement remise',
    chapo: '**Gratuit** : l’extension sur 1 compte Vinted (5 republications et 10 messages aux favoris par mois, 2 offres acceptées seules par jour), tes annonces actuelles lues quand tu ouvres VRM, l’écran Automatismes et un aperçu de VRM. **9,99 € par mois** (99,99 € par an) : une plateforme au choix (Vinted, ou eBay quand il ouvre), jusqu’à 5 comptes, l’extension sans limite, tes ventes, annonces et bordereaux, sans IA. **19,99 € par mois** (199,99 € par an) : une plateforme au choix, tout VRM, IA, CRM, Kops et compta compris. **24,99 € par mois** (249,99 € par an) : Vinted et eBay ensemble, tout VRM. **3 jours d’essai gratuit, sans carte**, sur chaque offre payante, un seul essai par compte. **Lancement** : −30 % à vie pour les 20 premiers abonnés payants, −10 % à vie du 21e au 100e. Sans engagement.',
    blocs: [
      'Tant que VRM est offert sur ton installation, l’écran **Paramètres → Mon compte → Mon abonnement** le dit : rien à payer.',
      { liste: [
        'Le paiement passe par Stripe : VRM ne voit jamais ton numéro de carte.',
        'Tes factures sont dans **Paramètres → Mon compte → Mon abonnement**.',
        'Pendant l’essai, VRM t’écrit au plus trois fois pour te rappeler où tu en es ; tu peux couper ces e-mails dans **Paramètres → Notifications**. À la fin de l’essai, retour au Gratuit : rien n’est prélevé.',
      ] },
      { titre: 'Résilier', id: 'resilier' },
      { etapes: [
        'Ouvre **Paramètres → Mon compte → Mon abonnement**.',
        'Touche **Résilier** et confirme.',
      ] },
      'Tu gardes VRM jusqu’à la fin du mois payé, et aucun autre prélèvement ne part. Tes données restent intactes, et tu peux changer d’avis jusqu’à cette date.',
      { titre: 'Sans abonnement', id: 'sans' },
      'Sans abonnement, VRM montre **un extrait net** (les titres, les trois premières lignes de chaque liste) et **floute le reste**. Aucun geste, aucun export — et **rien n’est supprimé** : tout revient dès que tu t’abonnes.',
      'Après une résiliation, **tes données d’avant la fin de ta période payée restent lisibles** ; celles arrivées après, ou sans date connue, sont floutées jusqu’à ton retour.',
      { note: 'Les fonctions qui coûtent à l’usage (un détourage de photo, par exemple) passent par **ta** clé, rangée côté serveur — jamais par celle d’un autre. Sans clé, la fonction se tait et dit pourquoi.', titreNote: 'Rien de caché.' },
    ],
    voir: ['compta-urssaf'],
  },
  {
    slug: 'tout-va-bien', titre: '« Tout va bien ? » : quand un chiffre manque',
    resume: 'Pourquoi « — », « au moins », « à confirmer », et où vérifier que VRM fonctionne.',
    mots: 'tout va bien panne chiffre manque tiret au moins à confirmer hors connexion état vrm à jour fraîcheur pas enregistré',
    chapo: 'VRM préfère un blanc à un faux. Quand il ne sait pas, il le dit — et il dit pourquoi.',
    blocs: [
      { liste: [
        '**« — »** : VRM n’a pas pu lire ce chiffre (une lecture ratée, un compte pas mis à jour). Ce n’est pas zéro. La raison est écrite à côté.',
        '**« au moins »** : le total ne compte que ce que VRM connaît ; ce qui manque est nommé.',
        '**« à confirmer »** : la dernière lecture complète d’un compte a plus de 24 heures. Rien n’est supprimé ; repasse sur Vinted connecté sur ce compte.',
        '**« Hors connexion — dernier état du … »** : pas de réseau. Tu vois le dernier état connu ; tes gestes partiront au retour du réseau.',
        '**« Pas enregistré — Réessayer »** : le serveur n’a pas confirmé. Rien n’est perdu, l’écran est revenu comme avant.',
      ] },
      { titre: 'Vérifier que VRM fonctionne', id: 'etat' },
      'La page [vrm.center/statut](/statut) dit « Tout fonctionne » ou la panne en mots simples (base, connexion, réception et envoi des e-mails, notifications, extension), vérifiée toutes les 10 minutes, avec l’historique des derniers jours. Aucune donnée d’un vendeur n’y apparaît. Aussi : Paramètres → Aide et « Tout va bien ? » → État de VRM.',
      { titre: 'Mes ventes sont-elles à jour ?', id: 'a-jour' },
      'Les ventes Vinted se mettent à jour quand tu passes sur Vinted avec l’extension. Si un compte n’a pas été lu depuis plus d’un jour, VRM le nomme et te dit d’y repasser.',
    ],
    voir: ['signaler', 'extension'],
  },
  {
    slug: 'premiers-pas', titre: 'Tes premières minutes sur VRM',
    resume: 'Trois ou quatre étapes courtes, seulement celles qui servent à tes sites.',
    mots: 'commencer démarrer nouveau compte inscription premier parcours étapes extension relier comptes ebay numéros étiquetage historique import plus tard reprendre',
    chapo: 'VRM réunit tes ventes, tes colis et ta compta au même endroit. À ta première ouverture, **Bien démarrer** te guide en **quatre étapes au plus** (trois si tu vends seulement sur eBay), environ cinq minutes. Chaque étape se coche seule quand VRM en a la preuve ; tu peux en passer une.',
    blocs: [
      { etapes: [
        '**Tes sites** : Vinted, Leboncoin, eBay, Vestiaire Collective — coche ceux où tu vends. VRM ne montre que tes sites.',
        '**L’extension** (seulement pour Vinted, Leboncoin et Vestiaire) : sur ordinateur (Chrome, Edge, Brave, Opera) ou sur iPhone dans Orion — voir [Installer l’extension](/aide/extension). Vendeur eBay seul : cette étape n’existe pas.',
        '**Tes comptes** : ouvre chaque site une fois, connecté ; VRM le reconnaît tout seul. eBay se relie par **sa propre page de connexion** : aucun mot de passe donné à VRM.',
        '**L’étiquetage** : qui numérote tes articles (VRM ou toi) et comment tu l’écris (à la main, étiquette).',
      ] },
      'Ensuite, VRM travaille seul : une fois Vinted ouvert, il lit tes 12 derniers mois de ventes et d’achats, petit à petit ; l’écran **Tout est prêt** dit où il en est.',
      { titre: 'Reprendre plus tard', id: 'reprendre' },
      'Touche **Plus tard** : le parcours revient dans trois jours, et la carte **Démarrer avec VRM** d’**Aujourd’hui** le rouvre à l’étape où tu t’es arrêté, sur n’importe quel appareil. Tu le retrouves aussi dans **Paramètres → Aide et « Tout va bien ? » → Bien démarrer**.',
      { note: 'Tu veux d’abord voir ? **Essayer avec des exemples** ouvre la vraie app sur des données inventées, marquées « Exemple ». Rien n’est écrit dans ton compte.', titreNote: 'À savoir.' },
    ],
    voir: ['extension', 'compte-vinted', 'abonnement'],
  },
  {
    slug: 'compte-vinted', titre: 'Est-ce risqué pour mon compte Vinted ?',
    resume: 'Ce que VRM fait, ce qu’il ne fait jamais, et ce qui reste un risque — honnêtement.',
    mots: 'risque compte vinted bloqué suspendu banni sécurité extension automatique robot captcha limite actions conditions',
    chapo: 'Réponse honnête : **lire** tes pages ne fait rien de différent de toi qui les regardes. **Agir** à ta place (envoyer un message, changer un prix, republier) reste un risque que personne ne peut réduire à zéro : Vinted décide seul de ses règles et ne valide aucun outil extérieur, VRM compris.',
    blocs: [
      { titre: 'Ce que VRM fait', id: 'fait' },
      { liste: [
        'Il **lit** ce que ton navigateur affiche déjà (tes annonces, tes ventes, tes messages), avec ta session, depuis ton ordinateur ou ton iPhone.',
        'Il **agit seulement au nom du compte ouvert dans l’onglet**, une requête à la fois, jamais deux comptes en même temps.',
        'Il **s’arrête de lui-même** dès que Vinted ralentit ou demande une vérification (captcha), et te le dit.',
        'Il **plafonne** ses gestes : 50 actions par heure et par compte par défaut, avec des pauses au hasard ; tu règles ta cadence dans le panneau de l’extension.',
      ] },
      { titre: 'Ce que VRM ne fait jamais', id: 'jamais' },
      { liste: [
        'Supprimer une annonce sans ton toucher, ni rien d’irréversible tout seul.',
        'Maquiller ses clics, changer ton adresse IP ou ton empreinte, ou modifier tes photos pour tromper Vinted.',
        'Demander ou garder ton mot de passe Vinted.',
      ] },
      { titre: 'Ce qui reste un risque', id: 'risque' },
      'Les automatismes (messages aux favoris, offres acceptées seules, baisses de prix, republication) sont **éteints par défaut**. Si tu les allumes, ce sont des gestes faits en ton nom : garde des cadences calmes, n’allume que ce qui te sert, et arrête au moindre avertissement de Vinted. VRM ne peut **rien garantir** sur la décision de Vinted.',
      { note: 'Tu vends seulement sur eBay ? VRM passe par l’**API officielle d’eBay**, sur la page de connexion d’eBay : rien de tout ceci ne te concerne.', titreNote: 'eBay.' },
    ],
    voir: ['extension', 'premiers-pas'],
  },
  {
    slug: 'parametres', titre: 'Paramètres : où trouver quoi',
    resume: 'Dix catégories, une recherche en haut, un lien vers chaque réglage.',
    mots: 'paramètres réglages catégories chercher recherche compte plateformes ventes colis stock numéros argent notifications apparence langue sécurité aide données',
    chapo: 'Les **Paramètres** (la roue en haut) sont rangés en **dix catégories**. Tape un mot dans la recherche en haut (« papier », « URSSAF », « Orion ») : le bon réglage s’ouvre.',
    blocs: [
      { liste: [
        '**Mon compte** : profil, **Mon abonnement**, connexion, double vérification, équipe.',
        '**Mes plateformes** : tes comptes Vinted, Leboncoin, Vestiaire, **Comptes eBay**, **Vérifier mon installation**, plateformes affichées, **Mon adresse VRM** et tes e-mails.',
        '**Ventes et colis** : **Imprimante et bordereaux**, colis, modèles d’annonce.',
        '**Stock et numéros** : **Numéros de rangement** (qui numérote), ce que tu vends, Organisation.',
        '**Argent** : statut, URSSAF, prix d’achat, objectif du mois.',
        '**Notifications** : **Notifications du téléphone**, rappels, agenda.',
        '**Apparence et langue** : langue, mode sombre, taille du texte, **Ma configuration**.',
        '**Sécurité des comptes** : rythme humain, mode vacances, discrétion.',
        '**Aide et « Tout va bien ? »** : **Tout va bien ?**, **Résoudre un problème**, Centre d’aide, **Écrire au support**, **Signaler un problème**, **Mes signalements**.',
        '**Sécurité des données** : sauvegarde, retour en arrière, corbeille, confidentialité.',
      ] },
    ],
    voir: ['tout-va-bien', 'signaler'],
  },
  {
    slug: 'stock', titre: 'Le Stock en étagères',
    resume: 'Tes meubles, tes cases, tes couleurs ; une pile qui descend toute seule.',
    mots: 'stock étagère meuble case couleur pile gravité ranger place carton numéro où chercher',
    chapo: 'Dans **Stock** (en haut d’**Annonces**), dessine tes meubles comme ils sont chez toi : autant de cases que tu veux, une couleur par étagère.',
    blocs: [
      { liste: [
        'Chaque case porte le **N°** de la paire rangée, ses sites et son compte.',
        'Tape un N° dans la recherche : VRM dit le meuble et la case.',
        '**Une pile** : si tu sors la boîte du bas, celles du dessus descendent toutes seules — et VRM te le dit.',
        'Une paire vendue et partie libère sa case ; une case qui porte un N° pas vu n’est jamais vidée en silence.',
      ] },
      { note: 'Un N° en rouge : deux paires sous le même numéro. Vérifie les deux là où elles sont rangées.', titreNote: 'Le rouge.' },
    ],
    voir: ['numeros'],
  },
  {
    slug: 'retirer-ailleurs', titre: 'Vendue ? La retirer des autres sites',
    resume: 'Une paire vendue sur un site, encore en ligne sur un autre : un geste par site.',
    mots: 'retirer ailleurs vendue double vente leboncoin ebay vestiaire supprimer annonce autre site',
    chapo: 'Quand une paire se vend sur un site et reste en ligne ailleurs, **À retirer ailleurs** s’affiche **en tête de Ma journée** (et de Ventes), avec **un geste par site**.',
    blocs: [
      { liste: [
        '**Leboncoin** : « Retirer de Leboncoin » (une confirmation, l’extension le fait au nom du compte de l’onglet). Sans onglet connecté : « Ouvrir leboncoin.fr », VRM reprend seul à ton retour.',
        '**eBay** : « Retirer d’eBay », puis VRM relit l’annonce chez eBay.',
        '**Vestiaire** et **Vinted** : l’annonce s’ouvre, tu la retires, puis « C’est retiré ». VRM ne supprime jamais une annonce Vinted tout seul.',
        '« Tout retirer » enchaîne les sites un par un ; un site qui refuse n’arrête pas les autres.',
      ] },
      'La paire garde son N° ; rien ne bouge là où elle est vendue. Chaque geste est noté dans « Ce que VRM a fait ».',
    ],
    voir: ['meme-photo', 'numeros'],
  },
  {
    slug: 'meme-photo', titre: 'Même photo qu’une paire Vinted : relier',
    resume: 'La même photo sur Leboncoin, eBay ou Vestiaire : VRM le voit, tu relies.',
    mots: 'même photo relier lier leboncoin ebay vestiaire empreinte identique doublon annonce',
    chapo: 'Tu as mis la même paire sur Leboncoin, eBay ou Vestiaire sans dire que c’était elle ? VRM compare les **photos exactes** (jamais le titre) et te propose de relier.',
    blocs: [
      { liste: [
        'Où : **Aujourd’hui** (la carte « Même photo · à relier »), **Annonces** sur Leboncoin, eBay ou Vestiaire (le menu du site en haut), et la fiche de la paire.',
        '**Relier à N°124** : c’est TON toucher qui relie. « Ce n’est pas la même » : la proposition ne revient plus.',
        'Deux paires possibles : VRM te montre les deux, tu choisis. Une photo trop commune est ignorée.',
      ] },
      { note: 'L’extension 5.384 ou plus calcule les empreintes (une image à la fois, sur ton budget de lecture).', titreNote: 'À savoir.' },
    ],
    voir: ['retirer-ailleurs', 'extension'],
  },
  {
    slug: 'republier', titre: 'Republier, pas à pas',
    resume: 'L’atelier Republier : tu choisis les paires, l’ordre, le rythme, et tu lances.',
    mots: 'republier republication remettre en vente atelier à la main photos galerie brouillon vinted coffre',
    chapo: '**Annonces → Republier** : tu choisis les paires, l’ordre et l’espacement, puis tu lances. Rien ne part sans toi.',
    blocs: [
      { liste: [
        'Depuis l’onglet **vinted.fr** ouvert : l’annonce est gardée dans le coffre, supprimée, recréée en brouillon, puis mise en ligne.',
        '**À la main** (iPhone) : VRM envoie les photos dans ta galerie d’un toucher, puis te guide sur Vinted étape par étape.',
        'La paire republiée **garde son N°**.',
      ] },
      { note: 'Un plafond de 50 gestes par heure et par compte tient tout (republication, offres, messages).', titreNote: 'Le rythme.' },
    ],
    voir: ['numeros', 'extension'],
  },
  {
    slug: 'retours', titre: 'Retours : « À renvoyer »',
    resume: 'Un achat à renvoyer : la carte, le bordereau, la date et l’heure.',
    mots: 'retour renvoyer litige bordereau retour remboursement déposé date limite achat',
    chapo: 'Un achat à renvoyer apparaît dans **Achats** et **en tête de Ma journée** : **À renvoyer**, une carte par retour, le plus pressé d’abord.',
    blocs: [
      { etapes: [
        'Touche **Imprimer le bordereau** (tamponné « RETOUR »).',
        'Emballe, dépose le colis, puis touche **Déposé**.',
        'VRM suit le colis jusqu’au remboursement, et le dit.',
      ] },
      'La date limite est celle de Vinted, avec l’heure (« avant demain 10 h »). Sans bordereau, la carte dit où le retrouver.',
    ],
    voir: ['bordereau', 'retirer-colis'],
  },
  {
    slug: 'argent-a-venir', titre: 'L’argent à venir',
    resume: 'Ce que tes sites te doivent encore, par site et par compte.',
    mots: 'argent à venir en attente versement porte-monnaie vinted ebay vestiaire leboncoin date prévue',
    chapo: 'Dans **Argent**, **À venir** : les ventes conclues dont l’argent n’est pas encore versé, par site et par compte.',
    blocs: [
      { liste: [
        'La date prévue n’est montrée que quand le site l’écrit — jamais devinée.',
        'Une vente annulée, en retour ou suspendue n’y est pas.',
        'Une fois versée, la vente compte dans **Reçu**, à la date du versement.',
      ] },
    ],
    voir: ['compta-urssaf'],
  },
  {
    slug: 'signaler', titre: 'Signaler un problème',
    resume: 'Ce qui part, ce qui ne part jamais, et où le trouver.',
    mots: 'signaler problème bug erreur plantage aide contact support capture écran',
    chapo: 'Un écran qui reste vide, un chiffre qui ne colle pas ? Dans VRM, touche **?** à côté de la phrase de l’écran, puis **Signaler un problème**. Tu peux aussi passer par **Paramètres → Aide et « Tout va bien ? » → Signaler un problème**.',
    blocs: [
      { titre: 'Ce qui part avec ton message', id: 'part' },
      { liste: [
        'L’écran ouvert et celui d’avant, la version de l’app et de l’extension, ton navigateur, ton type d’appareil.',
        'Un **schéma** de l’écran : chaque bloc à sa place, sans un mot ni une image.',
        'Les 50 dernières erreurs de ton appareil et l’état des 30 dernières requêtes (leur code de réponse, jamais leur contenu).',
        'L’identifiant de ton compte VRM, pour savoir à qui répondre, et l’heure.',
      ] },
      { titre: 'Ce qui ne part jamais', id: 'jamais' },
      'Ni ventes, ni pseudos, ni adresses, ni e-mails, ni montants, ni le contenu de l’écran. Une adresse e-mail, un montant, un pseudo connu ou un long numéro tapé dans ton message est masqué avant l’envoi. **Tu vois exactement ce qui part avant d’envoyer.**',
      { titre: 'La réponse', id: 'reponse' },
      'Après l’envoi : **« Reçu · on te répond ici »**. La réponse arrive dans **Paramètres → Aide et « Tout va bien ? » → Mes signalements**, avec une notification sur ton téléphone.',
      { titre: 'Joindre quelqu’un', id: 'joindre' },
      'Une question qui n’est pas un problème, une facture, tes données (accès, export, suppression) : écris à l’adresse de contact des [mentions légales](/legal/mentions-legales.html). Tu peux aussi voir si VRM fonctionne sur [vrm.center/statut](/statut).',
      { note: 'Cinq signalements par heure au plus. « Envoyé » ne s’affiche que quand le serveur a confirmé ; sinon ton texte reste dans le champ.', titreNote: 'À savoir.' },
    ],
    voir: ['tout-va-bien'],
  },
];

// ── LES ÉTAPES DU « ? » DE CHAQUE ÉCRAN (10 nov., lot J — sans vidéo) ─────────
// 3 à 5 gestes courts par écran (12 mots au plus), affichés EN TÊTE de la feuille
// du « ? » (src/composants/AideEcran.jsx). Les clés sont celles de `PHRASES_ECRAN`.
// Chaque étape nomme un geste qui existe dans l'app. Écrites ICI, une fois :
// `node scripts/aide-generer.cjs` en fait src/aideEtapes.js (ne pas l'écrire à la main).
const ETAPES_ECRANS = {
  journee: [
    'Commence par le haut : c’est le plus pressé.',
    'Touche une tâche pour faire son geste.',
    'Une tâche part seule quand sa preuve arrive.',
    '« — » veut dire pas lu : la raison est à côté.',
  ],
  annonces: [
    'Passe sur Vinted avec l’extension : tes annonces arrivent ici.',
    'Chaque article reçoit son N° tout seul.',
    'Saisis le prix d’achat sur la carte de l’annonce.',
    'Touche une photo pour la voir en grand.',
  ],
  ventes: [
    'Tes ventes de tous tes sites arrivent seules.',
    'Touche une vente pour voir ses étapes prouvées.',
    'Ajoute le prix d’achat qui manque : le bénéfice se complète.',
  ],
  colis: [
    '« À envoyer » : imprime le bordereau, le N° est tamponné.',
    'Emballe la paire du N° tamponné.',
    'Au relais, « Je dépose » : scanne chaque bordereau.',
    '« À retirer » : montre le code ou son QR.',
  ],
  messages: [
    'Ouvre une conversation pour lire et répondre.',
    'Une offre se tranche dans sa conversation.',
    'Chaque message part sur ton clic, depuis ton navigateur.',
  ],
  achats: [
    'Tes achats Vinted arrivent seuls avec l’extension.',
    '« + Ajouter » : un achat de brocante ou de magasin.',
    '« Importer un tableur » : tout ton historique d’un coup.',
    'Donne le N° de la paire : son prix devient son coût.',
  ],
  emails: [
    'Paramètres → Connexions → Mon adresse VRM : prends-la.',
    'Dans ta messagerie, fais suivre les e-mails de tes plateformes.',
    'Ils arrivent ici rangés : codes, bordereaux, ventes.',
  ],
  compta: [
    'Résumé : vendu, reçu, bénéfice et à déclarer.',
    'Choisis ton régime une fois : rien n’est deviné.',
    'Déclarer : le montant du mois, daté à l’argent reçu.',
    'Après ta déclaration, touche « J’ai déclaré ce mois ».',
  ],
  dashboard: [
    'Choisis la période en haut.',
    'Touche un chiffre pour voir son détail.',
    'Un chiffre ambre attend un geste de toi.',
  ],
  garage: [
    'Tape un N° : VRM dit le meuble et la case.',
    'Range chaque paire là où VRM l’indique.',
    'Un N° en rouge : deux paires dessous, vérifie les deux.',
  ],
  settings: [
    'Tape un mot en haut : le bon réglage s’ouvre.',
    'Mes plateformes : tes comptes, ton adresse VRM.',
    'Aide : vérifier l’installation, signaler un problème.',
  ],
  communaute: [
    'Rejoins la carte si tu veux : position arrondie seulement.',
    'Entre le code d’un groupe pour le rejoindre.',
    'Quitte la carte ou un groupe quand tu veux.',
  ],
};
const ETAPES_MIN = 3, ETAPES_MAX = 5, MOTS_MAX_ETAPE = 12;

module.exports = { ARTICLES, ETAPES_ECRANS, ETAPES_MIN, ETAPES_MAX, MOTS_MAX_ETAPE };
