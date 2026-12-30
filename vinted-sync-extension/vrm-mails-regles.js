// vrm-mails-regles.js — COPIE REFABRIQUÉE de src/boiteEmails.js, src/journalEmail.js, src/relierMaBoite.js, src/adresseReception.js,
// src/cadreEmail.js et api/_lib/boite-email.js (et de leurs mots, src/i18n) par scripts/recopier-mails-extension.cjs --recopie.
// NE PAS MODIFIER ICI (§5 : une règle, un propriétaire).
var __vrmMailsRegles = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // mails-regles-entree.js
  var mails_regles_entree_exports = {};
  __export(mails_regles_entree_exports, {
    AUTRES: () => AUTRES,
    FILTRE_VENTE: () => FILTRE_VENTE,
    NOM_FOURNISSEUR: () => NOM_FOURNISSEUR,
    NOM_MESSAGERIE: () => NOM_MESSAGERIE,
    RANGS_TRI: () => RANGS_TRI,
    REGLES_A_POSER: () => REGLES_A_POSER,
    TUILES: () => TUILES,
    adresseLisible: () => adresseLisible,
    basculerRegle: () => basculerRegle,
    carteHeros: () => carteHeros,
    ceQueVrmAFait: () => ceQueVrmAFait,
    codeAMontrer: () => codeAMontrer,
    codeSurLigne: () => codeSurLigne,
    compteEtapes: () => compteEtapes,
    dateEmail: () => dateEmail,
    documentCadre: () => documentCadre,
    ecranCourant: () => ecranCourant,
    enClair: () => enClair,
    etatEssai: () => etatEssai,
    etatFiltre: () => etatFiltre,
    expediteurLisible: () => expediteurLisible,
    filDuParcours: () => filDuParcours,
    gesteAmbre: () => gesteAmbre,
    gestesEmail: () => gestesEmail,
    groupesParJour: () => groupesParJour,
    jourCourt: () => jourCourt,
    lienConfirmationSur: () => lienConfirmationSur,
    lienEssai: () => lienEssai,
    lieuLisible: () => lieuLisible,
    ligneEmail: () => ligneEmail,
    lireCorps: () => lireCorps,
    marque: () => marque,
    monogramme: () => monogramme,
    nouveauCodeEssai: () => nouveauCodeEssai,
    parFiltre: () => parFiltre,
    rangEmail: () => rangEmail,
    reglesLues: () => reglesLues,
    repriseLue: () => repriseLue,
    siteExpediteur: () => siteExpediteur,
    sujetEssai: () => sujetEssai,
    titreSimple: () => titreSimple,
    tr: () => tr,
    varianteDe: () => varianteDe,
    videoTuto: () => videoTuto
  });

  // vrm:mots
  var motsVendeur = () => ({ "nom": "article", "noms": "articles", "un": "un article", "Un": "Un article", "le": "l’article", "Le": "L’article", "ce": "cet article", "tes": "tes articles", "e": "", "es": "s", "chaque": "Chaque article", "elle": "il", "Elle": "Il", "une": "un", "Nom": "Article", "Noms": "Articles", "sa": "son article", "la": "le", "La": "Le", "de": "de l’article", "a": "à l’article", "Ce": "Cet article", "aucune": "aucun article", "Aucune": "Aucun article", "celle": "celui", "celles": "ceux", "toutes": "tous", "Toutes": "Tous", "laquelle": "lequel", "autre": "un autre article", "meme": "le même article", "Meme": "Le même article", "lui": "lui", "eux": "eux", "deNom": "d’article", "deNoms": "d’articles", "Tes": "Tes articles", "quelle": "quel article", "bonne": "le bon article", "AucuneDe": "Aucun de ces articles", "mes": "mes articles", "deMeme": "du même article", "quelles": "quels articles", "ancienne": "ANCIEN article", "nouvelle": "le nouvel article", "ta": "ton article", "deCe": "de cet article", "deLa": "du" });

  // vrm:langue
  var D = { "fr": { "mail.compris": "Ce que VRM a compris", "mail.codeRetrait": "Code de retrait", "mail.codeAbsent": "Code pas encore lu : il est dans le message ci-dessous ou dans l’app du transporteur.", "mail.copierCode": "Copier le code", "mail.montant": "Montant", "mail.point": "Point de retrait", "mail.retirerAvant": "À retirer avant le", "mail.dateNonLue": "date non lue", "mail.cadreTitre": "Message d’origine : {sujet}", "mail.origine.pasLue": "Mise en page d’origine pas lue cette fois : voici le texte.", "mail.origine.trop": "Mise en page trop lourde ({poids}) : VRM n’en garde que le texte.", "mail.origine.vieux": "La mise en page d’origine n’est gardée que 30 jours : voici le texte.", "mail.toutLu": "Tout est marqué lu", "mail.rienPerdu": "Rien n’est perdu : tes e-mails restent rangés.", "mail.panne.horsLigne": "Cet appareil n’est pas connecté à internet.", "mail.panne.delai": "VRM n’a pas répondu à temps.", "mail.panne.session": "Ta session n’a pas été reconnue : reconnecte-toi.", "mail.panne.connexion": "La connexion à VRM a échoué.", "mail.panne.lecture": "VRM n’a pas pu lire ta boîte.", "mail.vide.rechercheDetail": "Essaie le nom de l’article, un code de retrait, un n° de suivi ou l’expéditeur.", "mail.vide.effacer": "Effacer la recherche", "mail.vide.relierDetail": "Relie ta boîte : chaque e-mail de Vinted, des transporteurs et des autres sites arrivera ici, déjà rangé.", "relier.etape": "Étape {n} sur {total}", "relier.retour": "Retour", "relier.suivant": "Suivant", "relier.cestFait": "C’est fait", "relier.lecture": "Lecture de ton adresse VRM…", "relier.passu": "Ton adresse VRM n’a pas pu être lue. Rien n’a changé.", "relier.ferme.titre": "Bientôt disponible", "relier.ferme.phrase": "Ton adresse VRM n’est pas encore ouverte.", "relier.messagerie.titre": "Quelle messagerie utilises-tu ?", "relier.messagerie.phrase": "Celle où arrivent tes e-mails Vinted.", "relier.autres.titre": "Une autre messagerie", "relier.autres.phrase": "Choisis la tienne.", "relier.autre": "Autre messagerie", "relier.inconnue": "Une autre", "relier.detectee": "Détectée", "relier.taMessagerie": "ta messagerie", "relier.relaisApple": "Cette adresse est un relais « Masquer mon adresse » d’Apple : choisis la messagerie de la boîte vers laquelle Apple fait suivre.", "relier.adresse.titre": "Ton adresse VRM", "relier.adresse.phrase": "{nom} fera suivre tes e-mails ici. Copie-la : tu la colleras à l’étape suivante.", "relier.adresse.off": "Ton adresse est désactivée : rien n’est rangé. Réactive-la dans « Réglages de l’adresse », plus bas.", "relier.copierAdresse": "Copier mon adresse VRM", "relier.copierVinted": "Copier « vinted »", "relier.copie": "Copié", "relier.copieKo": "Sélectionne-la et copie-la", "relier.ouvrir": "Ouvrir {nom}", "relier.verifieA": "vérifié à {heure}", "relier.code.attente": "Le code arrive ici, tout seul", "relier.code.de": "Code de {nom} · {quand}", "relier.code.pour": "Pour {source}. Pas ta boîte ? Ne confirme pas.", "relier.code.copier": "Copier le code", "relier.code.confirmer": "Confirmer dans {nom}", "relier.gmail.1.titre": "Ouvre le transfert de Gmail", "relier.gmail.1.phrase": "Sur un ordinateur : ⚙︎ → Voir tous les paramètres → « Transfert et POP/IMAP ».", "relier.gmail.2.titre": "Ajoute ton adresse VRM", "relier.gmail.2.phrase": "« Ajouter une adresse de transfert » → colle ton adresse VRM → Suivant → Continuer → OK.", "relier.gmail.3.titre": "Confirme avec le code", "relier.gmail.3.phrase": "Gmail envoie un code à ton adresse VRM. Il s’affiche ici tout seul : colle-le dans Gmail.", "relier.gmail.4.titre": "Garde une copie dans Gmail", "relier.gmail.4.phrase": "Coche « Transférer une copie des messages entrants », garde la copie dans Gmail, puis Enregistrer.", "relier.gmail.f4.titre": "Ne transfère pas toute ta boîte", "relier.gmail.f4.phrase": "Laisse « Désactiver le transfert » coché : seuls tes e-mails de vente et de colis partiront.", "relier.gmail.f5.titre": "Crée un filtre", "relier.gmail.f5.phrase": "Onglet « Filtres et adresses bloquées » → « Créer un filtre ».", "relier.gmail.f6.titre": "Colle le filtre de VRM", "relier.gmail.f6.phrase": "Dans le champ « De », colle le filtre, puis « Créer un filtre ».", "relier.gmail.f7.titre": "Envoie-les à VRM", "relier.gmail.f7.phrase": "Coche « Transférer à », choisis ton adresse VRM, puis « Créer un filtre ». Tes e-mails restent aussi dans Gmail.", "relier.copierFiltre": "Copier le filtre", "relier.variante.tout": "Plutôt toute ma boîte", "relier.variante.filtre": "Plutôt un filtre : seulement mes ventes", "relier.sc.filtresBloquees": "Filtres et adresses bloquées", "relier.sc.importerFiltres": "Importer des filtres", "relier.sc.creerFiltre": "Créer un filtre", "relier.sc.de": "De", "relier.sc.boiteEviter": "Ne pas afficher dans la boîte de réception", "relier.filtre.attente": "Filtre : en attente du premier e-mail", "relier.filtre.verifie": "Filtre vérifié", "relier.transfert.attente": "Transfert : en attente du premier e-mail", "relier.transfert.verifie": "Transfert vérifié", "relier.copier": "Copier", "relier.regles.faites": "{n} règles faites sur {total}", "relier.regles.delai": "Une règle peut mettre 15 minutes à démarrer.", "relier.outlook.1.titre": "Ouvre le transfert d’Outlook", "relier.outlook.1.phrase": "Sur outlook.com : ⚙︎ Paramètres → Courrier → Transfert.", "relier.outlook.2.titre": "Colle ton adresse VRM", "relier.outlook.2.phrase": "Active le transfert et colle ton adresse VRM.", "relier.outlook.3.titre": "Garde une copie", "relier.outlook.3.phrase": "Coche « Conserver une copie des messages transférés », puis Enregistrer.", "relier.icloud.1.titre": "Ouvre les règles d’iCloud", "relier.icloud.1.phrase": "Sur icloud.com/mail : ⚙︎ → Réglages → Règles → Ajouter une règle.", "relier.icloud.2.titre": "Seulement Vinted", "relier.icloud.2.phrase": "Si « De » contient « vinted ».", "relier.icloud.3.titre": "Fais suivre à VRM", "relier.icloud.3.phrase": "Alors « Transférer à » : colle ton adresse VRM, puis Enregistrer.", "relier.orange.1.titre": "Ouvre les préférences d’Orange", "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Préférences → « Transférer mes mails ».", "relier.orange.2.titre": "Colle ton adresse VRM", "relier.orange.2.phrase": "« Envoyer une copie » : colle ton adresse VRM, puis Valider. Tes e-mails restent aussi chez Orange.", "relier.free.1.titre": "Ouvre les préférences de Free", "relier.free.1.phrase": "Webmail Free → Préférences → Mail.", "relier.free.2.titre": "Colle ton adresse VRM", "relier.free.2.phrase": "« Faire suivre » : colle ton adresse VRM, garde une copie chez Free, puis Enregistrer.", "relier.yahoo.1.titre": "Ouvre le transfert de Yahoo", "relier.yahoo.1.phrase": "Paramètres → Boîtes aux lettres → Transfert (Yahoo Mail Plus).", "relier.yahoo.2.titre": "Colle ton adresse VRM", "relier.yahoo.2.phrase": "Colle ton adresse VRM, puis « Vérifier ».", "relier.yahoo.3.titre": "Ouvre le lien reçu", "relier.yahoo.3.phrase": "Yahoo envoie un lien à ton adresse VRM : il s’affiche ici. Ouvre-le, puis Enregistrer.", "relier.inconnue.1.titre": "Trouve le transfert", "relier.inconnue.1.phrase": "Dans les réglages de ta messagerie, cherche « Transfert » ou « Faire suivre ».", "relier.inconnue.2.titre": "Colle ton adresse VRM", "relier.inconnue.2.phrase": "Colle ton adresse VRM et garde une copie chez toi.", "relier.inconnue.3.titre": "Un code demandé ?", "relier.inconnue.3.phrase": "Si ta messagerie envoie un code à ton adresse VRM, il s’affiche ici tout seul.", "relier.sc.exemple": "{nom} · exemple dessiné", "relier.sc.general": "Général", "relier.sc.libelles": "Libellés", "relier.sc.transfertGmail": "Transfert et POP/IMAP", "relier.sc.filtres": "Filtres", "relier.sc.ajouterTransfert": "Ajouter une adresse de transfert", "relier.sc.suivant": "Suivant", "relier.sc.codeConfirmation": "Code de confirmation", "relier.sc.valider": "Valider", "relier.sc.desactiver": "Désactiver le transfert", "relier.sc.transfererCopie": "Transférer une copie des messages entrants", "relier.sc.enregistrer": "Enregistrer", "relier.sc.disposition": "Disposition", "relier.sc.regles": "Règles", "relier.sc.transfert": "Transfert", "relier.sc.comptes": "Comptes", "relier.sc.activerTransfert": "Activer le transfert", "relier.sc.conserverCopie": "Conserver une copie des messages transférés", "relier.sc.siDe": "Si « De »", "relier.sc.contient": "contient", "relier.sc.transfererA": "Transférer à", "relier.sc.transfererMails": "Transférer mes mails", "relier.sc.envoyerCopie": "Envoyer une copie à", "relier.sc.mail": "Mail", "relier.sc.faireSuivre": "Faire suivre à", "relier.sc.boites": "Boîtes aux lettres", "relier.sc.adresseTransfert": "Adresse de transfert", "relier.sc.verifier": "Vérifier", "relier.sc.lienRecu": "Lien de vérification reçu", "relier.sc.tonAdresse": "ton adresse VRM", "relier.essai.titre": "Vérifie que ça marche", "relier.essai.phrase": "Envoie-toi un e-mail d’essai depuis ta boîte : VRM le guette en direct.", "relier.essai.objet": "Objet de l’e-mail", "relier.essai.copierObjet": "Copier l’objet", "relier.essai.envoyer": "Envoyer l’e-mail d’essai", "relier.essai.renvoyer": "Le renvoyer", "relier.essai.attente": "En attente de ton e-mail…", "relier.essai.long": "Pas encore reçu", "relier.essai.longPhrase": "Vérifie l’adresse collée dans ta messagerie, puis renvoie-le.", "relier.essai.passu": "Pas su pour l’instant", "relier.essai.verifier": "Vérifier", "relier.essai.nouveau": "Nouveau code", "relier.recu.titre": "Reçu ✓", "relier.recu.phrase": "Ton adresse VRM reçoit bien tes e-mails", "relier.recu.compte": "Les e-mails de {login} arrivent", "relier.recu.voir": "Voir mes e-mails", "relier.recu.refaire": "Refaire un essai", "relier.recu.autre": "Relier une autre boîte", "bm.colis": "Colis", "bm.venduBordereau": "Vendu · bordereau", "bm.achatRecu": "Achat · reçu de commande", "bm.vendu": "Vendu", "bm.venduVestiaire": "Vendu sur Vestiaire", "bm.argentRecu": "Argent reçu", "bm.offreRecue": "Offre reçue", "bm.message": "Message", "bm.favori": "Mis en favori", "bm.demandeVinted": "Demande de Vinted", "bm.information": "Information", "bm.pasReconnu": "Pas reconnu par VRM", "bm.enCours": "En cours de rangement", "bm.email": "E-mail", "bm.colisRetirer": "Colis à retirer", "bm.acheteurRetire": "Ton acheteur a retiré son colis", "bm.colisLivre": "Colis livré", "bm.colisRoute": "Colis en route", "bm.colisRenvoye": "Colis renvoyé à l’expéditeur", "bm.nouvellesColis": "Nouvelles d’un colis", "bm.bordereau": "Bordereau", "bm.achat": "Achat", "bm.colisRetireAcheteur": "Colis retiré par l’acheteur", "bm.remboursement": "Remboursement", "bm.virement": "Virement vers ta banque", "bm.achatLivreVerifier": "Achat livré à vérifier", "bm.nouvelArticle": "Nouvel article suivi", "bm.detailNonGarde": "détail non gardé", "bm.ventePasReconnue": "vente pas reconnue", "bm.bordereauVinted": "bordereau à prendre sur Vinted", "bm.bordereauPret": "bordereau prêt", "bm.recuCommande": "reçu de commande", "bm.delie": "délié par toi", "bm.detailPasLu": "détail pas lu", "bm.aFaireVinted": "à faire sur Vinted", "bm.aLire": "à lire", "bm.codePasLu": "code pas encore lu", "bm.aRetirer": "à retirer", "bm.aVerifier": "à vérifier", "bm.enAttente": "en attente", "bm.rienAFaire": "rien à faire", "bm.aujourdhui": "Aujourd’hui", "bm.hier": "Hier", "bm.dateNonLue": "Date non lue", "bm.voirColisRetirer": "Voir le colis à retirer", "bm.voirColis": "Voir le colis", "bm.voirColisEnvoyer": "Voir le colis à envoyer", "bm.voirAchat": "Voir l’achat", "bm.voirVente": "Voir la vente", "bm.voirVenteVestiaire": "Voir la vente Vestiaire", "bm.ouvrirOffres": "Ouvrir les offres dans Messages", "bm.code": "code {x}", "bm.envoyerAvantAuj": "à envoyer avant le {x} (aujourd’hui)", "bm.envoyerAvantDemain": "à envoyer avant le {x} (demain)", "bm.envoyerAvant": "à envoyer avant le {x}", "bm.avantAuj": "avant le {x} (aujourd’hui)", "bm.avantDemain": "avant le {x} (demain)", "bm.avant": "avant le {x}", "bm.delaiPasse": "délai passé ({x})", "bm.tuRecois": "tu reçois {x}", "bm.sur": "sur {x}", "bm.de": "de {x}", "bm.par": "par {x}", "bm.voirNum": "Voir le N°{x}", "bm.identColis": "colis n° {x}", "bm.identVente": "vente n° {x}", "bm.kops.paye": "Achat via Kops · payé", "bm.kops.encours": "Achat via Kops · en cours", "bm.kops.route": "Achat via Kops · en route", "bm.kops.retirer": "Achat via Kops · à retirer", "bm.kops.arrive": "Achat via Kops · arrivé", "bm.kops.valide": "Achat via Kops · validé", "bm.kops.annule": "Achat via Kops · annulé", "bm.kops.rembourse": "Achat via Kops · remboursé", "bm.kops.retour": "Achat via Kops · à renvoyer", "bm.kops.litige": "Achat via Kops · litige", "bm.kops.suspendue": "Achat via Kops · suspendu", "bm.kops.averifier": "Achat via Kops · à vérifier", "bm.identAchatKops": "achat Kops n° {x}", "bm.identAchat": "achat n° {x}", "bm.identVestiaire": "annonce Vestiaire n° {x}", "relier.icloud.4.titre": "Une règle par expéditeur", "relier.icloud.4.phrase": "Refais la même règle pour chaque mot dont tu te sers, puis coche-la.", "relier.mots.copier": "Copier « {mot} »", "emails.copie": "Copié", "emails.envoyerAvant": "à envoyer avant le", "emails.extraitVrmGarde": "Extrait : VRM garde le début du message. La suite est dans ta messagerie.", "emails.mentionsExpediteur": "Mentions de l’expéditeur", "emails.texteGardeDans": "Texte pas gardé dans VRM (rangé avant le 31 oct.) : il est dans ta messagerie.", "emails.marquerNonLu": "Marquer non lu", "emails.eMailSans": "E-mail sans objet", "emails.chercherEMail": "Chercher un e-mail", "emails.articleCodeSuivi": "Article, code, n° de suivi…", "emails.toutMarquerLu": "Tout marquer lu", "emails.imagesBloquees": "{images} images bloquées", "emails.1ImageBloquee": "1 image bloquée", "emails.afficherImages": "Afficher les images", "je.rangeColis": "Rangé avec le colis n° {s}", "je.rangeAchatConv": "Rangé avec ton achat, par la conversation de sa commande", "je.rangeRetirer": "Rangé avec tes colis à retirer (l’e-mail de Vinted de ton achat)", "je.gardeSansColis": "Gardé, relié à aucun colis", "je.gardeSansVente": "Gardé entier, relié à aucune vente", "je.ajouteExpedier": "Ajouté aux colis à expédier · vente n° {tx}", "je.dejaTamponne": "déjà tamponné", "je.gardeArgent": "Gardé avec ton argent reçu Vinted", "je.delie": "Délié par toi de l’achat n° {tx}", "je.recuRange": "Reçu rangé avec ton achat n° {tx}", "je.gardeSansAchat": "Gardé, relié à aucun achat", "je.ajouteAchats": "Ajouté à tes achats", "je.dejaConnu": "Déjà connu : complété", "je.commandeN": "commande n° {tx}", "je.gardeSansAchatCree": "Gardé entier, aucun achat créé", "je.gardeRienNote": "Gardé entier, rien noté", "je.notee": "Notée, notification envoyée", "je.facture": "facture {fac}", "je.ajouteeVentes": "Ajoutée à tes ventes et à tes colis à envoyer", "je.dejaConnue": "Déjà connue : complétée", "je.annonceN": "annonce {p}", "je.envoyerAvant": "à envoyer avant le {jour}", "je.notif": "Notification envoyée", "je.notifVinted": "Notification envoyée — la réponse se fait sur Vinted", "je.rienAFaire": "Rien à faire — gardé", "je.gardeJamaisJete": "Gardé entier, jamais jeté", "je.garde": "Gardé", "je.reessai": "Pas encore rangé : le service de réception va le renvoyer tout seul." }, "en": { "mail.compris": "What VRM understood", "mail.codeRetrait": "Collection code", "mail.codeAbsent": "Code not read yet: it is in the message below or in the carrier’s app.", "mail.copierCode": "Copy the code", "mail.montant": "Amount", "mail.point": "Pickup point", "mail.retirerAvant": "Collect before", "mail.dateNonLue": "date not read", "mail.cadreTitre": "Original message: {sujet}", "mail.origine.pasLue": "Original layout not read this time: here is the text.", "mail.origine.trop": "Layout too heavy ({poids}): VRM only keeps the text.", "mail.origine.vieux": "The original layout is only kept for 30 days: here is the text.", "mail.toutLu": "Everything is marked as read", "mail.rienPerdu": "Nothing is lost: your e-mails stay filed.", "mail.panne.horsLigne": "This device is not connected to the internet.", "mail.panne.delai": "VRM did not answer in time.", "mail.panne.session": "Your session was not recognised: sign in again.", "mail.panne.connexion": "The connection to VRM failed.", "mail.panne.lecture": "VRM could not read your inbox.", "mail.vide.rechercheDetail": "Try the item name, a collection code, a tracking number or the sender.", "mail.vide.effacer": "Clear the search", "mail.vide.relierDetail": "Link your inbox: every e-mail from Vinted, carriers and other sites will arrive here, already filed.", "relier.etape": "Step {n} of {total}", "relier.retour": "Back", "relier.suivant": "Next", "relier.cestFait": "Done", "relier.lecture": "Reading your VRM address…", "relier.passu": "Your VRM address could not be read. Nothing has changed.", "relier.ferme.titre": "Coming soon", "relier.ferme.phrase": "Your VRM address is not open yet.", "relier.messagerie.titre": "Which e-mail service do you use?", "relier.messagerie.phrase": "The one where your Vinted e-mails arrive.", "relier.autres.titre": "Another e-mail service", "relier.autres.phrase": "Choose yours.", "relier.autre": "Other service", "relier.inconnue": "Another one", "relier.detectee": "Detected", "relier.taMessagerie": "your e-mail service", "relier.relaisApple": "This address is an Apple “Hide My Email” relay: choose the service of the inbox Apple forwards to.", "relier.adresse.titre": "Your VRM address", "relier.adresse.phrase": "{nom} will forward your e-mails here. Copy it: you will paste it in the next step.", "relier.adresse.off": "Your address is turned off: nothing is filed. Turn it back on in “Address settings” below.", "relier.copierAdresse": "Copy my VRM address", "relier.copierVinted": "Copy “vinted”", "relier.copie": "Copied", "relier.copieKo": "Select it and copy it", "relier.ouvrir": "Open {nom}", "relier.verifieA": "checked at {heure}", "relier.code.attente": "The code will show up here by itself", "relier.code.de": "Code from {nom} · {quand}", "relier.code.pour": "For {source}. Not your inbox? Do not confirm.", "relier.code.copier": "Copy the code", "relier.code.confirmer": "Confirm in {nom}", "relier.gmail.1.titre": "Open Gmail forwarding", "relier.gmail.1.phrase": "On a computer: ⚙︎ → See all settings → “Forwarding and POP/IMAP”.", "relier.gmail.2.titre": "Add your VRM address", "relier.gmail.2.phrase": "“Add a forwarding address” → paste your VRM address → Next → Proceed → OK.", "relier.gmail.3.titre": "Confirm with the code", "relier.gmail.3.phrase": "Gmail sends a code to your VRM address. It shows up here by itself: paste it in Gmail.", "relier.gmail.4.titre": "Keep a copy in Gmail", "relier.gmail.4.phrase": "Tick “Forward a copy of incoming mail”, keep Gmail’s copy, then Save.", "relier.gmail.f4.titre": "Don’t forward your whole mailbox", "relier.gmail.f4.phrase": "Leave “Disable forwarding” selected: only your sales and parcel emails will be sent.", "relier.gmail.f5.titre": "Create a filter", "relier.gmail.f5.phrase": "“Filters and Blocked Addresses” tab → “Create a new filter”.", "relier.gmail.f6.titre": "Paste the VRM filter", "relier.gmail.f6.phrase": "In the “From” field, paste the filter, then “Create filter”.", "relier.gmail.f7.titre": "Send them to VRM", "relier.gmail.f7.phrase": "Tick “Forward it to”, choose your VRM address, then “Create filter”. Your emails also stay in Gmail.", "relier.copierFiltre": "Copy the filter", "relier.variante.tout": "Forward my whole mailbox instead", "relier.variante.filtre": "Use a filter instead: only my sales", "relier.sc.filtresBloquees": "Filters and Blocked Addresses", "relier.sc.importerFiltres": "Import filters", "relier.sc.creerFiltre": "Create filter", "relier.sc.de": "From", "relier.sc.boiteEviter": "Skip the Inbox", "relier.filtre.attente": "Filter: waiting for the first email", "relier.filtre.verifie": "Filter verified", "relier.transfert.attente": "Forwarding: waiting for the first email", "relier.transfert.verifie": "Forwarding verified", "relier.copier": "Copy", "relier.regles.faites": "{n} of {total} rules done", "relier.regles.delai": "A rule can take 15 minutes to start.", "relier.outlook.1.titre": "Open Outlook forwarding", "relier.outlook.1.phrase": "On outlook.com: ⚙︎ Settings → Mail → Forwarding.", "relier.outlook.2.titre": "Paste your VRM address", "relier.outlook.2.phrase": "Turn on forwarding and paste your VRM address.", "relier.outlook.3.titre": "Keep a copy", "relier.outlook.3.phrase": "Tick “Keep a copy of forwarded messages”, then Save.", "relier.icloud.1.titre": "Open iCloud rules", "relier.icloud.1.phrase": "On icloud.com/mail: ⚙︎ → Settings → Rules → Add a rule.", "relier.icloud.2.titre": "Only Vinted", "relier.icloud.2.phrase": "If “From” contains “vinted”.", "relier.icloud.3.titre": "Forward to VRM", "relier.icloud.3.phrase": "Then “Forward to”: paste your VRM address, then Save.", "relier.orange.1.titre": "Open Orange preferences", "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Preferences → “Forward my mail”.", "relier.orange.2.titre": "Paste your VRM address", "relier.orange.2.phrase": "“Send a copy”: paste your VRM address, then Confirm. Your e-mails also stay at Orange.", "relier.free.1.titre": "Open Free preferences", "relier.free.1.phrase": "Free webmail → Preferences → Mail.", "relier.free.2.titre": "Paste your VRM address", "relier.free.2.phrase": "“Forward”: paste your VRM address, keep a copy at Free, then Save.", "relier.yahoo.1.titre": "Open Yahoo forwarding", "relier.yahoo.1.phrase": "Settings → Mailboxes → Forwarding (Yahoo Mail Plus).", "relier.yahoo.2.titre": "Paste your VRM address", "relier.yahoo.2.phrase": "Paste your VRM address, then “Verify”.", "relier.yahoo.3.titre": "Open the link received", "relier.yahoo.3.phrase": "Yahoo sends a link to your VRM address: it shows up here. Open it, then Save.", "relier.inconnue.1.titre": "Find forwarding", "relier.inconnue.1.phrase": "In your e-mail settings, look for “Forwarding” or “Redirect”.", "relier.inconnue.2.titre": "Paste your VRM address", "relier.inconnue.2.phrase": "Paste your VRM address and keep a copy on your side.", "relier.inconnue.3.titre": "A code requested?", "relier.inconnue.3.phrase": "If your service sends a code to your VRM address, it shows up here by itself.", "relier.sc.exemple": "{nom} · drawn example", "relier.sc.general": "General", "relier.sc.libelles": "Labels", "relier.sc.transfertGmail": "Forwarding and POP/IMAP", "relier.sc.filtres": "Filters", "relier.sc.ajouterTransfert": "Add a forwarding address", "relier.sc.suivant": "Next", "relier.sc.codeConfirmation": "Confirmation code", "relier.sc.valider": "Confirm", "relier.sc.desactiver": "Disable forwarding", "relier.sc.transfererCopie": "Forward a copy of incoming mail", "relier.sc.enregistrer": "Save", "relier.sc.disposition": "Layout", "relier.sc.regles": "Rules", "relier.sc.transfert": "Forwarding", "relier.sc.comptes": "Accounts", "relier.sc.activerTransfert": "Enable forwarding", "relier.sc.conserverCopie": "Keep a copy of forwarded messages", "relier.sc.siDe": "If “From”", "relier.sc.contient": "contains", "relier.sc.transfererA": "Forward to", "relier.sc.transfererMails": "Forward my mail", "relier.sc.envoyerCopie": "Send a copy to", "relier.sc.faireSuivre": "Forward to", "relier.sc.boites": "Mailboxes", "relier.sc.adresseTransfert": "Forwarding address", "relier.sc.verifier": "Verify", "relier.sc.lienRecu": "Verification link received", "relier.sc.tonAdresse": "your VRM address", "relier.essai.titre": "Check that it works", "relier.essai.phrase": "Send yourself a test e-mail from your inbox: VRM watches for it live.", "relier.essai.objet": "E-mail subject", "relier.essai.copierObjet": "Copy the subject", "relier.essai.envoyer": "Send the test e-mail", "relier.essai.renvoyer": "Send it again", "relier.essai.attente": "Waiting for your e-mail…", "relier.essai.long": "Not received yet", "relier.essai.longPhrase": "Check the address pasted in your e-mail service, then send it again.", "relier.essai.passu": "Not known for now", "relier.essai.verifier": "Check", "relier.essai.nouveau": "New code", "relier.recu.titre": "Received ✓", "relier.recu.phrase": "Your VRM address receives your emails", "relier.recu.compte": "E-mails from {login} are arriving", "relier.recu.voir": "See my e-mails", "relier.recu.refaire": "Run another test", "relier.recu.autre": "Link another inbox", "bm.colis": "Parcel", "bm.venduBordereau": "Sold · label", "bm.achatRecu": "Purchase · order receipt", "bm.vendu": "Sold", "bm.venduVestiaire": "Sold on Vestiaire", "bm.argentRecu": "Money received", "bm.offreRecue": "Offer received", "bm.favori": "Added to favourites", "bm.demandeVinted": "Request from Vinted", "bm.pasReconnu": "Not recognised by VRM", "bm.enCours": "Being filed", "bm.colisRetirer": "Parcel to collect", "bm.acheteurRetire": "Your buyer collected the parcel", "bm.colisLivre": "Parcel delivered", "bm.colisRoute": "Parcel on its way", "bm.colisRenvoye": "Parcel returned to sender", "bm.nouvellesColis": "Parcel update", "bm.bordereau": "Shipping label", "bm.achat": "Purchase", "bm.colisRetireAcheteur": "Collected by the buyer", "bm.remboursement": "Refund", "bm.virement": "Transfer to your bank", "bm.achatLivreVerifier": "Purchase delivered, to check", "bm.nouvelArticle": "New item followed", "bm.detailNonGarde": "detail not kept", "bm.ventePasReconnue": "sale not recognised", "bm.bordereauVinted": "label to get on Vinted", "bm.bordereauPret": "label ready", "bm.recuCommande": "order receipt", "bm.delie": "unlinked by you", "bm.detailPasLu": "detail not read", "bm.aFaireVinted": "to do on Vinted", "bm.aLire": "to read", "bm.codePasLu": "code not read yet", "bm.aRetirer": "to collect", "bm.aVerifier": "to check", "bm.enAttente": "pending", "bm.rienAFaire": "nothing to do", "bm.aujourdhui": "Today", "bm.hier": "Yesterday", "bm.dateNonLue": "Date not read", "bm.voirColisRetirer": "See the parcel to collect", "bm.voirColis": "See the parcel", "bm.voirColisEnvoyer": "See the parcel to send", "bm.voirAchat": "See the purchase", "bm.voirVente": "See the sale", "bm.voirVenteVestiaire": "See the Vestiaire sale", "bm.ouvrirOffres": "Open offers in Messages", "bm.envoyerAvantAuj": "send before {x} (today)", "bm.envoyerAvantDemain": "send before {x} (tomorrow)", "bm.envoyerAvant": "send before {x}", "bm.avantAuj": "before {x} (today)", "bm.avantDemain": "before {x} (tomorrow)", "bm.avant": "before {x}", "bm.delaiPasse": "deadline passed ({x})", "bm.tuRecois": "you receive {x}", "bm.sur": "on {x}", "bm.de": "from {x}", "bm.par": "by {x}", "bm.voirNum": "See N°{x}", "bm.identColis": "parcel no. {x}", "bm.identVente": "sale no. {x}", "bm.kops.paye": "Purchase via Kops · paid", "bm.kops.encours": "Purchase via Kops · in progress", "bm.kops.route": "Purchase via Kops · on the way", "bm.kops.retirer": "Purchase via Kops · to pick up", "bm.kops.arrive": "Purchase via Kops · arrived", "bm.kops.valide": "Purchase via Kops · confirmed", "bm.kops.annule": "Purchase via Kops · cancelled", "bm.kops.rembourse": "Purchase via Kops · refunded", "bm.kops.retour": "Purchase via Kops · to send back", "bm.kops.litige": "Purchase via Kops · dispute", "bm.kops.suspendue": "Purchase via Kops · suspended", "bm.kops.averifier": "Purchase via Kops · to check", "bm.identAchatKops": "Kops purchase no. {x}", "bm.identAchat": "purchase no. {x}", "bm.identVestiaire": "Vestiaire listing no. {x}", "relier.icloud.4.titre": "One rule per sender", "relier.icloud.4.phrase": "Repeat the same rule for each word you need, then tick it.", "relier.mots.copier": "Copy “{mot}”", "emails.copie": "Copied", "emails.envoyerAvant": "to send before", "emails.extraitVrmGarde": "Excerpt: VRM keeps the start of the message. The rest is in your inbox.", "emails.mentionsExpediteur": "Sender’s notices", "emails.texteGardeDans": "Text not kept in VRM (sorted before 31 Oct.): it’s in your inbox.", "emails.marquerNonLu": "Mark unread", "emails.eMailSans": "Email without subject", "emails.chercherEMail": "Search an email", "emails.articleCodeSuivi": "Item, code, tracking number…", "emails.toutMarquerLu": "Mark all read", "emails.imagesBloquees": "{images} images blocked", "emails.1ImageBloquee": "1 image blocked", "emails.afficherImages": "Show images", "je.rangeColis": "Filed with parcel no. {s}", "je.rangeAchatConv": "Filed with your purchase, through its order's conversation", "je.rangeRetirer": "Filed with your parcels to collect (Vinted's e-mail for your purchase)", "je.gardeSansColis": "Kept, linked to no parcel", "je.gardeSansVente": "Kept whole, linked to no sale", "je.ajouteExpedier": "Added to parcels to send · sale no. {tx}", "je.dejaTamponne": "already stamped", "je.gardeArgent": "Kept with your money received from Vinted", "je.delie": "Unlinked by you from purchase no. {tx}", "je.recuRange": "Receipt filed with your purchase no. {tx}", "je.gardeSansAchat": "Kept, linked to no purchase", "je.ajouteAchats": "Added to your purchases", "je.dejaConnu": "Already known: completed", "je.commandeN": "order no. {tx}", "je.gardeSansAchatCree": "Kept whole, no purchase created", "je.gardeRienNote": "Kept whole, nothing recorded", "je.notee": "Recorded, notification sent", "je.facture": "invoice {fac}", "je.ajouteeVentes": "Added to your sales and your parcels to send", "je.dejaConnue": "Already known: completed", "je.annonceN": "listing {p}", "je.envoyerAvant": "to send before {jour}", "je.notif": "Notification sent", "je.notifVinted": "Notification sent — you reply on Vinted", "je.rienAFaire": "Nothing to do — kept", "je.gardeJamaisJete": "Kept whole, never thrown away", "je.garde": "Kept", "je.reessai": "Not filed yet: the receiving service will resend it on its own." }, "es": { "mail.compris": "Lo que VRM ha entendido", "mail.codeRetrait": "Código de recogida", "mail.codeAbsent": "Código aún no leído: está en el mensaje de abajo o en la app del transportista.", "mail.copierCode": "Copiar el código", "mail.montant": "Importe", "mail.point": "Punto de recogida", "mail.retirerAvant": "Recoger antes del", "mail.dateNonLue": "fecha no leída", "mail.cadreTitre": "Mensaje original: {sujet}", "mail.origine.pasLue": "Diseño original no leído esta vez: aquí está el texto.", "mail.origine.trop": "Diseño demasiado pesado ({poids}): VRM solo guarda el texto.", "mail.origine.vieux": "El diseño original solo se guarda 30 días: aquí está el texto.", "mail.toutLu": "Todo está marcado como leído", "mail.rienPerdu": "No se pierde nada: tus correos siguen archivados.", "mail.panne.horsLigne": "Este dispositivo no está conectado a internet.", "mail.panne.delai": "VRM no ha respondido a tiempo.", "mail.panne.session": "No se ha reconocido tu sesión: vuelve a conectarte.", "mail.panne.connexion": "La conexión con VRM ha fallado.", "mail.panne.lecture": "VRM no ha podido leer tu bandeja.", "mail.vide.rechercheDetail": "Prueba el nombre del artículo, un código de recogida, un n.º de seguimiento o el remitente.", "mail.vide.effacer": "Borrar la búsqueda", "mail.vide.relierDetail": "Vincula tu bandeja: cada correo de Vinted, de los transportistas y de otros sitios llegará aquí, ya archivado.", "relier.etape": "Paso {n} de {total}", "relier.retour": "Atrás", "relier.suivant": "Siguiente", "relier.cestFait": "Hecho", "relier.lecture": "Leyendo tu dirección VRM…", "relier.passu": "No se ha podido leer tu dirección VRM. Nada ha cambiado.", "relier.ferme.titre": "Próximamente", "relier.ferme.phrase": "Tu dirección VRM aún no está abierta.", "relier.messagerie.titre": "¿Qué correo usas?", "relier.messagerie.phrase": "Aquel donde llegan tus correos de Vinted.", "relier.autres.titre": "Otro servicio de correo", "relier.autres.phrase": "Elige el tuyo.", "relier.autre": "Otro servicio", "relier.inconnue": "Otro", "relier.detectee": "Detectado", "relier.taMessagerie": "tu servicio de correo", "relier.relaisApple": "Esta dirección es un relé «Ocultar mi correo» de Apple: elige el servicio de la bandeja a la que Apple reenvía.", "relier.adresse.titre": "Tu dirección VRM", "relier.adresse.phrase": "{nom} reenviará tus correos aquí. Cópiala: la pegarás en el siguiente paso.", "relier.adresse.off": "Tu dirección está desactivada: no se archiva nada. Reactívala en «Ajustes de la dirección», más abajo.", "relier.copierAdresse": "Copiar mi dirección VRM", "relier.copierVinted": "Copiar «vinted»", "relier.copie": "Copiado", "relier.copieKo": "Selecciónala y cópiala", "relier.ouvrir": "Abrir {nom}", "relier.verifieA": "comprobado a las {heure}", "relier.code.attente": "El código aparecerá aquí solo", "relier.code.de": "Código de {nom} · {quand}", "relier.code.pour": "Para {source}. ¿No es tu bandeja? No confirmes.", "relier.code.copier": "Copiar el código", "relier.code.confirmer": "Confirmar en {nom}", "relier.gmail.1.titre": "Abre el reenvío de Gmail", "relier.gmail.1.phrase": "En un ordenador: ⚙︎ → Ver todos los ajustes → «Reenvío y correo POP/IMAP».", "relier.gmail.2.titre": "Añade tu dirección VRM", "relier.gmail.2.phrase": "«Añadir una dirección de reenvío» → pega tu dirección VRM → Siguiente → Continuar → Aceptar.", "relier.gmail.3.titre": "Confirma con el código", "relier.gmail.3.phrase": "Gmail envía un código a tu dirección VRM. Aparece aquí solo: pégalo en Gmail.", "relier.gmail.4.titre": "Guarda una copia en Gmail", "relier.gmail.4.phrase": "Marca «Reenviar una copia del correo entrante», conserva la copia en Gmail y Guardar.", "relier.gmail.f4.titre": "No reenvíes todo tu buzón", "relier.gmail.f4.phrase": "Deja marcado «Inhabilitar el reenvío»: solo saldrán tus correos de ventas y envíos.", "relier.gmail.f5.titre": "Crea un filtro", "relier.gmail.f5.phrase": "Pestaña «Filtros y direcciones bloqueadas» → «Crear un filtro».", "relier.gmail.f6.titre": "Pega el filtro de VRM", "relier.gmail.f6.phrase": "En el campo «De», pega el filtro y luego «Crear filtro».", "relier.gmail.f7.titre": "Envíalos a VRM", "relier.gmail.f7.phrase": "Marca «Reenviar a», elige tu dirección VRM y luego «Crear filtro». Tus correos también se quedan en Gmail.", "relier.copierFiltre": "Copiar el filtro", "relier.variante.tout": "Prefiero todo mi buzón", "relier.variante.filtre": "Mejor un filtro: solo mis ventas", "relier.sc.filtresBloquees": "Filtros y direcciones bloqueadas", "relier.sc.importerFiltres": "Importar filtros", "relier.sc.creerFiltre": "Crear filtro", "relier.sc.boiteEviter": "Omitir Recibidos", "relier.filtre.attente": "Filtro: esperando el primer correo", "relier.filtre.verifie": "Filtro verificado", "relier.transfert.attente": "Reenvío: esperando el primer correo", "relier.transfert.verifie": "Reenvío verificado", "relier.copier": "Copiar", "relier.regles.faites": "{n} de {total} reglas hechas", "relier.regles.delai": "Una regla puede tardar 15 minutos en activarse.", "relier.outlook.1.titre": "Abre el reenvío de Outlook", "relier.outlook.1.phrase": "En outlook.com: ⚙︎ Configuración → Correo → Reenvío.", "relier.outlook.2.titre": "Pega tu dirección VRM", "relier.outlook.2.phrase": "Activa el reenvío y pega tu dirección VRM.", "relier.outlook.3.titre": "Guarda una copia", "relier.outlook.3.phrase": "Marca «Conservar una copia de los mensajes reenviados» y Guardar.", "relier.icloud.1.titre": "Abre las reglas de iCloud", "relier.icloud.1.phrase": "En icloud.com/mail: ⚙︎ → Ajustes → Reglas → Añadir una regla.", "relier.icloud.2.titre": "Solo Vinted", "relier.icloud.2.phrase": "Si «De» contiene «vinted».", "relier.icloud.3.titre": "Reenvía a VRM", "relier.icloud.3.phrase": "Entonces «Reenviar a»: pega tu dirección VRM y Guardar.", "relier.orange.1.titre": "Abre las preferencias de Orange", "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Preferencias → «Reenviar mis correos».", "relier.orange.2.titre": "Pega tu dirección VRM", "relier.orange.2.phrase": "«Enviar una copia»: pega tu dirección VRM y Validar. Tus correos se quedan también en Orange.", "relier.free.1.titre": "Abre las preferencias de Free", "relier.free.1.phrase": "Webmail Free → Preferencias → Correo.", "relier.free.2.titre": "Pega tu dirección VRM", "relier.free.2.phrase": "«Reenviar»: pega tu dirección VRM, guarda una copia en Free y Guardar.", "relier.yahoo.1.titre": "Abre el reenvío de Yahoo", "relier.yahoo.1.phrase": "Ajustes → Buzones → Reenvío (Yahoo Mail Plus).", "relier.yahoo.2.titre": "Pega tu dirección VRM", "relier.yahoo.2.phrase": "Pega tu dirección VRM y luego «Verificar».", "relier.yahoo.3.titre": "Abre el enlace recibido", "relier.yahoo.3.phrase": "Yahoo envía un enlace a tu dirección VRM: aparece aquí. Ábrelo y Guardar.", "relier.inconnue.1.titre": "Busca el reenvío", "relier.inconnue.1.phrase": "En los ajustes de tu correo, busca «Reenvío» o «Redirigir».", "relier.inconnue.2.titre": "Pega tu dirección VRM", "relier.inconnue.2.phrase": "Pega tu dirección VRM y guarda una copia en tu correo.", "relier.inconnue.3.titre": "¿Te piden un código?", "relier.inconnue.3.phrase": "Si tu correo envía un código a tu dirección VRM, aparece aquí solo.", "relier.sc.exemple": "{nom} · ejemplo dibujado", "relier.sc.general": "General", "relier.sc.libelles": "Etiquetas", "relier.sc.transfertGmail": "Reenvío y correo POP/IMAP", "relier.sc.filtres": "Filtros", "relier.sc.ajouterTransfert": "Añadir una dirección de reenvío", "relier.sc.suivant": "Siguiente", "relier.sc.codeConfirmation": "Código de confirmación", "relier.sc.valider": "Validar", "relier.sc.desactiver": "Desactivar el reenvío", "relier.sc.transfererCopie": "Reenviar una copia del correo entrante", "relier.sc.enregistrer": "Guardar", "relier.sc.disposition": "Diseño", "relier.sc.regles": "Reglas", "relier.sc.transfert": "Reenvío", "relier.sc.comptes": "Cuentas", "relier.sc.activerTransfert": "Activar el reenvío", "relier.sc.conserverCopie": "Conservar una copia de los mensajes reenviados", "relier.sc.siDe": "Si «De»", "relier.sc.contient": "contiene", "relier.sc.transfererA": "Reenviar a", "relier.sc.transfererMails": "Reenviar mis correos", "relier.sc.envoyerCopie": "Enviar una copia a", "relier.sc.mail": "Correo", "relier.sc.faireSuivre": "Reenviar a", "relier.sc.boites": "Buzones", "relier.sc.adresseTransfert": "Dirección de reenvío", "relier.sc.verifier": "Verificar", "relier.sc.lienRecu": "Enlace de verificación recibido", "relier.sc.tonAdresse": "tu dirección VRM", "relier.essai.titre": "Comprueba que funciona", "relier.essai.phrase": "Envíate un correo de prueba desde tu bandeja: VRM lo espera en directo.", "relier.essai.objet": "Asunto del correo", "relier.essai.copierObjet": "Copiar el asunto", "relier.essai.envoyer": "Enviar el correo de prueba", "relier.essai.renvoyer": "Reenviarlo", "relier.essai.attente": "Esperando tu correo…", "relier.essai.long": "Aún no recibido", "relier.essai.longPhrase": "Comprueba la dirección pegada en tu correo y vuelve a enviarlo.", "relier.essai.passu": "Por ahora no se sabe", "relier.essai.verifier": "Comprobar", "relier.essai.nouveau": "Código nuevo", "relier.recu.titre": "Recibido ✓", "relier.recu.phrase": "Tu dirección VRM recibe tus correos", "relier.recu.compte": "Llegan los correos de {login}", "relier.recu.voir": "Ver mis correos", "relier.recu.refaire": "Hacer otra prueba", "relier.recu.autre": "Vincular otra bandeja", "bm.colis": "Paquete", "bm.venduBordereau": "Vendido · etiqueta", "bm.achatRecu": "Compra · recibo", "bm.vendu": "Vendido", "bm.venduVestiaire": "Vendido en Vestiaire", "bm.argentRecu": "Dinero recibido", "bm.offreRecue": "Oferta recibida", "bm.message": "Mensaje", "bm.favori": "Añadido a favoritos", "bm.demandeVinted": "Solicitud de Vinted", "bm.information": "Información", "bm.pasReconnu": "No reconocido por VRM", "bm.enCours": "Archivándose", "bm.email": "Correo", "bm.colisRetirer": "Paquete por recoger", "bm.acheteurRetire": "Tu comprador recogió el paquete", "bm.colisLivre": "Paquete entregado", "bm.colisRoute": "Paquete en camino", "bm.colisRenvoye": "Paquete devuelto al remitente", "bm.nouvellesColis": "Novedades de un paquete", "bm.bordereau": "Etiqueta", "bm.achat": "Compra", "bm.colisRetireAcheteur": "Recogido por el comprador", "bm.remboursement": "Reembolso", "bm.virement": "Transferencia a tu banco", "bm.achatLivreVerifier": "Compra entregada, por comprobar", "bm.nouvelArticle": "Nuevo artículo seguido", "bm.detailNonGarde": "detalle no guardado", "bm.ventePasReconnue": "venta no reconocida", "bm.bordereauVinted": "etiqueta por obtener en Vinted", "bm.bordereauPret": "etiqueta lista", "bm.recuCommande": "recibo del pedido", "bm.delie": "desvinculado por ti", "bm.detailPasLu": "detalle no leído", "bm.aFaireVinted": "por hacer en Vinted", "bm.aLire": "por leer", "bm.codePasLu": "código aún no leído", "bm.aRetirer": "por recoger", "bm.aVerifier": "por comprobar", "bm.enAttente": "en espera", "bm.rienAFaire": "nada que hacer", "bm.aujourdhui": "Hoy", "bm.hier": "Ayer", "bm.dateNonLue": "Fecha no leída", "bm.voirColisRetirer": "Ver el paquete por recoger", "bm.voirColis": "Ver el paquete", "bm.voirColisEnvoyer": "Ver el paquete por enviar", "bm.voirAchat": "Ver la compra", "bm.voirVente": "Ver la venta", "bm.voirVenteVestiaire": "Ver la venta de Vestiaire", "bm.ouvrirOffres": "Abrir las ofertas en Mensajes", "bm.code": "código {x}", "bm.envoyerAvantAuj": "enviar antes del {x} (hoy)", "bm.envoyerAvantDemain": "enviar antes del {x} (mañana)", "bm.envoyerAvant": "enviar antes del {x}", "bm.avantAuj": "antes del {x} (hoy)", "bm.avantDemain": "antes del {x} (mañana)", "bm.avant": "antes del {x}", "bm.delaiPasse": "plazo vencido ({x})", "bm.tuRecois": "recibes {x}", "bm.sur": "en {x}", "bm.par": "por {x}", "bm.voirNum": "Ver el N.º{x}", "bm.identColis": "paquete n.º {x}", "bm.identVente": "venta n.º {x}", "bm.kops.paye": "Compra vía Kops · pagado", "bm.kops.encours": "Compra vía Kops · en curso", "bm.kops.route": "Compra vía Kops · en camino", "bm.kops.retirer": "Compra vía Kops · por recoger", "bm.kops.arrive": "Compra vía Kops · llegado", "bm.kops.valide": "Compra vía Kops · validado", "bm.kops.annule": "Compra vía Kops · cancelado", "bm.kops.rembourse": "Compra vía Kops · reembolsado", "bm.kops.retour": "Compra vía Kops · por devolver", "bm.kops.litige": "Compra vía Kops · disputa", "bm.kops.suspendue": "Compra vía Kops · suspendido", "bm.kops.averifier": "Compra vía Kops · por verificar", "bm.identAchatKops": "compra Kops n.º {x}", "bm.identAchat": "compra n.º {x}", "bm.identVestiaire": "anuncio Vestiaire n.º {x}", "relier.icloud.4.titre": "Una regla por remitente", "relier.icloud.4.phrase": "Repite la misma regla para cada palabra que uses y márcala.", "relier.mots.copier": "Copiar «{mot}»", "emails.copie": "Copiado", "emails.envoyerAvant": "por enviar antes del", "emails.extraitVrmGarde": "Extracto: VRM guarda el principio del mensaje. El resto está en tu buzón.", "emails.mentionsExpediteur": "Menciones del remitente", "emails.texteGardeDans": "Texto no guardado en VRM (clasificado antes del 31 oct.): está en tu buzón.", "emails.marquerNonLu": "Marcar como no leído", "emails.eMailSans": "Email sin asunto", "emails.chercherEMail": "Buscar un email", "emails.articleCodeSuivi": "Artículo, código, n° de seguimiento…", "emails.toutMarquerLu": "Marcar todo como leído", "emails.imagesBloquees": "{images} imágenes bloqueadas", "emails.1ImageBloquee": "1 imagen bloqueada", "emails.afficherImages": "Mostrar imágenes", "je.rangeColis": "Guardado con el paquete n.º {s}", "je.rangeAchatConv": "Guardado con tu compra, por la conversación de su pedido", "je.rangeRetirer": "Guardado con tus paquetes por recoger (el e-mail de Vinted de tu compra)", "je.gardeSansColis": "Guardado, sin vincular a ningún paquete", "je.gardeSansVente": "Guardado entero, sin vincular a ninguna venta", "je.ajouteExpedier": "Añadido a los paquetes por enviar · venta n.º {tx}", "je.dejaTamponne": "ya sellado", "je.gardeArgent": "Guardado con tu dinero recibido de Vinted", "je.delie": "Desvinculado por ti de la compra n.º {tx}", "je.recuRange": "Recibo guardado con tu compra n.º {tx}", "je.gardeSansAchat": "Guardado, sin vincular a ninguna compra", "je.ajouteAchats": "Añadido a tus compras", "je.dejaConnu": "Ya conocido: completado", "je.commandeN": "pedido n.º {tx}", "je.gardeSansAchatCree": "Guardado entero, no se ha creado ninguna compra", "je.gardeRienNote": "Guardado entero, nada anotado", "je.notee": "Anotada, notificación enviada", "je.facture": "factura {fac}", "je.ajouteeVentes": "Añadida a tus ventas y a tus paquetes por enviar", "je.dejaConnue": "Ya conocida: completada", "je.annonceN": "anuncio {p}", "je.envoyerAvant": "por enviar antes del {jour}", "je.notif": "Notificación enviada", "je.notifVinted": "Notificación enviada: la respuesta se hace en Vinted", "je.rienAFaire": "Nada que hacer: guardado", "je.gardeJamaisJete": "Guardado entero, nunca se tira", "je.garde": "Guardado", "je.reessai": "Aún no guardado: el servicio de recepción lo reenviará solo." }, "it": { "mail.compris": "Cosa ha capito VRM", "mail.codeRetrait": "Codice di ritiro", "mail.codeAbsent": "Codice non ancora letto: è nel messaggio qui sotto o nell’app del corriere.", "mail.copierCode": "Copia il codice", "mail.montant": "Importo", "mail.point": "Punto di ritiro", "mail.retirerAvant": "Ritirare entro il", "mail.dateNonLue": "data non letta", "mail.cadreTitre": "Messaggio originale: {sujet}", "mail.origine.pasLue": "Impaginazione originale non letta stavolta: ecco il testo.", "mail.origine.trop": "Impaginazione troppo pesante ({poids}): VRM conserva solo il testo.", "mail.origine.vieux": "L’impaginazione originale si conserva solo 30 giorni: ecco il testo.", "mail.toutLu": "Tutto è segnato come letto", "mail.rienPerdu": "Non si perde nulla: le tue e-mail restano archiviate.", "mail.panne.horsLigne": "Questo dispositivo non è connesso a internet.", "mail.panne.delai": "VRM non ha risposto in tempo.", "mail.panne.session": "La tua sessione non è stata riconosciuta: accedi di nuovo.", "mail.panne.connexion": "La connessione a VRM non è riuscita.", "mail.panne.lecture": "VRM non è riuscito a leggere la tua casella.", "mail.vide.rechercheDetail": "Prova il nome dell’articolo, un codice di ritiro, un n° di tracciamento o il mittente.", "mail.vide.effacer": "Cancella la ricerca", "mail.vide.relierDetail": "Collega la tua casella: ogni e-mail di Vinted, dei corrieri e degli altri siti arriverà qui, già archiviata.", "relier.etape": "Passo {n} di {total}", "relier.retour": "Indietro", "relier.suivant": "Avanti", "relier.cestFait": "Fatto", "relier.lecture": "Lettura del tuo indirizzo VRM…", "relier.passu": "Impossibile leggere il tuo indirizzo VRM. Non è cambiato nulla.", "relier.ferme.titre": "Presto disponibile", "relier.ferme.phrase": "Il tuo indirizzo VRM non è ancora aperto.", "relier.messagerie.titre": "Quale servizio e-mail usi?", "relier.messagerie.phrase": "Quello dove arrivano le tue e-mail di Vinted.", "relier.autres.titre": "Un altro servizio e-mail", "relier.autres.phrase": "Scegli il tuo.", "relier.autre": "Altro servizio", "relier.inconnue": "Un altro", "relier.detectee": "Rilevato", "relier.taMessagerie": "il tuo servizio e-mail", "relier.relaisApple": "Questo indirizzo è un relay «Nascondi la mia email» di Apple: scegli il servizio della casella a cui Apple inoltra.", "relier.adresse.titre": "Il tuo indirizzo VRM", "relier.adresse.phrase": "{nom} inoltrerà qui le tue e-mail. Copialo: lo incollerai al passo successivo.", "relier.adresse.off": "Il tuo indirizzo è disattivato: non si archivia nulla. Riattivalo in «Impostazioni dell’indirizzo», più sotto.", "relier.copierAdresse": "Copia il mio indirizzo VRM", "relier.copierVinted": "Copia «vinted»", "relier.copie": "Copiato", "relier.copieKo": "Selezionalo e copialo", "relier.ouvrir": "Apri {nom}", "relier.verifieA": "verificato alle {heure}", "relier.code.attente": "Il codice apparirà qui da solo", "relier.code.de": "Codice di {nom} · {quand}", "relier.code.pour": "Per {source}. Non è la tua casella? Non confermare.", "relier.code.copier": "Copia il codice", "relier.code.confirmer": "Conferma in {nom}", "relier.gmail.1.titre": "Apri l’inoltro di Gmail", "relier.gmail.1.phrase": "Da un computer: ⚙︎ → Visualizza tutte le impostazioni → «Inoltro e POP/IMAP».", "relier.gmail.2.titre": "Aggiungi il tuo indirizzo VRM", "relier.gmail.2.phrase": "«Aggiungi un indirizzo di inoltro» → incolla il tuo indirizzo VRM → Avanti → Procedi → OK.", "relier.gmail.3.titre": "Conferma con il codice", "relier.gmail.3.phrase": "Gmail invia un codice al tuo indirizzo VRM. Appare qui da solo: incollalo in Gmail.", "relier.gmail.4.titre": "Conserva una copia in Gmail", "relier.gmail.4.phrase": "Spunta «Inoltra una copia della posta in arrivo», conserva la copia in Gmail, poi Salva.", "relier.gmail.f4.titre": "Non inoltrare tutta la casella", "relier.gmail.f4.phrase": "Lascia selezionato «Disattiva inoltro»: partiranno solo le e-mail di vendite e pacchi.", "relier.gmail.f5.titre": "Crea un filtro", "relier.gmail.f5.phrase": "Scheda «Filtri e indirizzi bloccati» → «Crea un nuovo filtro».", "relier.gmail.f6.titre": "Incolla il filtro di VRM", "relier.gmail.f6.phrase": "Nel campo «Da», incolla il filtro, poi «Crea filtro».", "relier.gmail.f7.titre": "Inviale a VRM", "relier.gmail.f7.phrase": "Seleziona «Inoltra a», scegli il tuo indirizzo VRM, poi «Crea filtro». Le e-mail restano anche in Gmail.", "relier.copierFiltre": "Copia il filtro", "relier.variante.tout": "Preferisco tutta la casella", "relier.variante.filtre": "Meglio un filtro: solo le mie vendite", "relier.sc.filtresBloquees": "Filtri e indirizzi bloccati", "relier.sc.importerFiltres": "Importa filtri", "relier.sc.creerFiltre": "Crea filtro", "relier.sc.de": "Da", "relier.sc.boiteEviter": "Salta Posta in arrivo", "relier.filtre.attente": "Filtro: in attesa della prima e-mail", "relier.filtre.verifie": "Filtro verificato", "relier.transfert.attente": "Inoltro: in attesa della prima e-mail", "relier.transfert.verifie": "Inoltro verificato", "relier.copier": "Copia", "relier.regles.faites": "{n} regole fatte su {total}", "relier.regles.delai": "Una regola può richiedere 15 minuti per attivarsi.", "relier.outlook.1.titre": "Apri l’inoltro di Outlook", "relier.outlook.1.phrase": "Su outlook.com: ⚙︎ Impostazioni → Posta → Inoltro.", "relier.outlook.2.titre": "Incolla il tuo indirizzo VRM", "relier.outlook.2.phrase": "Attiva l’inoltro e incolla il tuo indirizzo VRM.", "relier.outlook.3.titre": "Conserva una copia", "relier.outlook.3.phrase": "Spunta «Conserva una copia dei messaggi inoltrati», poi Salva.", "relier.icloud.1.titre": "Apri le regole di iCloud", "relier.icloud.1.phrase": "Su icloud.com/mail: ⚙︎ → Impostazioni → Regole → Aggiungi una regola.", "relier.icloud.2.titre": "Solo Vinted", "relier.icloud.2.phrase": "Se «Da» contiene «vinted».", "relier.icloud.3.titre": "Inoltra a VRM", "relier.icloud.3.phrase": "Allora «Inoltra a»: incolla il tuo indirizzo VRM, poi Salva.", "relier.orange.1.titre": "Apri le preferenze di Orange", "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Preferenze → «Inoltra le mie e-mail».", "relier.orange.2.titre": "Incolla il tuo indirizzo VRM", "relier.orange.2.phrase": "«Invia una copia»: incolla il tuo indirizzo VRM, poi Conferma. Le e-mail restano anche su Orange.", "relier.free.1.titre": "Apri le preferenze di Free", "relier.free.1.phrase": "Webmail Free → Preferenze → Posta.", "relier.free.2.titre": "Incolla il tuo indirizzo VRM", "relier.free.2.phrase": "«Inoltra»: incolla il tuo indirizzo VRM, conserva una copia su Free, poi Salva.", "relier.yahoo.1.titre": "Apri l’inoltro di Yahoo", "relier.yahoo.1.phrase": "Impostazioni → Caselle → Inoltro (Yahoo Mail Plus).", "relier.yahoo.2.titre": "Incolla il tuo indirizzo VRM", "relier.yahoo.2.phrase": "Incolla il tuo indirizzo VRM, poi «Verifica».", "relier.yahoo.3.titre": "Apri il link ricevuto", "relier.yahoo.3.phrase": "Yahoo invia un link al tuo indirizzo VRM: appare qui. Aprilo, poi Salva.", "relier.inconnue.1.titre": "Trova l’inoltro", "relier.inconnue.1.phrase": "Nelle impostazioni della tua e-mail, cerca «Inoltro» o «Reindirizza».", "relier.inconnue.2.titre": "Incolla il tuo indirizzo VRM", "relier.inconnue.2.phrase": "Incolla il tuo indirizzo VRM e conserva una copia nella tua casella.", "relier.inconnue.3.titre": "Ti chiedono un codice?", "relier.inconnue.3.phrase": "Se il tuo servizio invia un codice al tuo indirizzo VRM, appare qui da solo.", "relier.sc.exemple": "{nom} · esempio disegnato", "relier.sc.general": "Generali", "relier.sc.libelles": "Etichette", "relier.sc.transfertGmail": "Inoltro e POP/IMAP", "relier.sc.filtres": "Filtri", "relier.sc.ajouterTransfert": "Aggiungi un indirizzo di inoltro", "relier.sc.suivant": "Avanti", "relier.sc.codeConfirmation": "Codice di conferma", "relier.sc.valider": "Conferma", "relier.sc.desactiver": "Disattiva l’inoltro", "relier.sc.transfererCopie": "Inoltra una copia della posta in arrivo", "relier.sc.enregistrer": "Salva", "relier.sc.disposition": "Layout", "relier.sc.regles": "Regole", "relier.sc.transfert": "Inoltro", "relier.sc.comptes": "Account", "relier.sc.activerTransfert": "Attiva l’inoltro", "relier.sc.conserverCopie": "Conserva una copia dei messaggi inoltrati", "relier.sc.siDe": "Se «Da»", "relier.sc.contient": "contiene", "relier.sc.transfererA": "Inoltra a", "relier.sc.transfererMails": "Inoltra le mie e-mail", "relier.sc.envoyerCopie": "Invia una copia a", "relier.sc.mail": "Posta", "relier.sc.faireSuivre": "Inoltra a", "relier.sc.boites": "Caselle", "relier.sc.adresseTransfert": "Indirizzo di inoltro", "relier.sc.verifier": "Verifica", "relier.sc.lienRecu": "Link di verifica ricevuto", "relier.sc.tonAdresse": "il tuo indirizzo VRM", "relier.essai.titre": "Verifica che funzioni", "relier.essai.phrase": "Inviati un’e-mail di prova dalla tua casella: VRM la attende in diretta.", "relier.essai.objet": "Oggetto dell’e-mail", "relier.essai.copierObjet": "Copia l’oggetto", "relier.essai.envoyer": "Invia l’e-mail di prova", "relier.essai.renvoyer": "Inviala di nuovo", "relier.essai.attente": "In attesa della tua e-mail…", "relier.essai.long": "Non ancora ricevuta", "relier.essai.longPhrase": "Controlla l’indirizzo incollato nella tua e-mail, poi inviala di nuovo.", "relier.essai.passu": "Per ora non si sa", "relier.essai.verifier": "Verifica", "relier.essai.nouveau": "Nuovo codice", "relier.recu.titre": "Ricevuta ✓", "relier.recu.phrase": "Il tuo indirizzo VRM riceve le tue e-mail", "relier.recu.compte": "Le e-mail di {login} arrivano", "relier.recu.voir": "Vedi le mie e-mail", "relier.recu.refaire": "Rifai una prova", "relier.recu.autre": "Collega un’altra casella", "bm.colis": "Pacco", "bm.venduBordereau": "Venduto · etichetta", "bm.achatRecu": "Acquisto · ricevuta", "bm.vendu": "Venduto", "bm.venduVestiaire": "Venduto su Vestiaire", "bm.argentRecu": "Denaro ricevuto", "bm.offreRecue": "Offerta ricevuta", "bm.message": "Messaggio", "bm.favori": "Aggiunto ai preferiti", "bm.demandeVinted": "Richiesta di Vinted", "bm.information": "Informazione", "bm.pasReconnu": "Non riconosciuto da VRM", "bm.enCours": "In archiviazione", "bm.colisRetirer": "Pacco da ritirare", "bm.acheteurRetire": "Il tuo acquirente ha ritirato il pacco", "bm.colisLivre": "Pacco consegnato", "bm.colisRoute": "Pacco in viaggio", "bm.colisRenvoye": "Pacco rispedito al mittente", "bm.nouvellesColis": "Novità su un pacco", "bm.bordereau": "Etichetta", "bm.achat": "Acquisto", "bm.colisRetireAcheteur": "Ritirato dall’acquirente", "bm.remboursement": "Rimborso", "bm.virement": "Bonifico sul tuo conto", "bm.achatLivreVerifier": "Acquisto consegnato, da verificare", "bm.nouvelArticle": "Nuovo articolo seguito", "bm.detailNonGarde": "dettaglio non conservato", "bm.ventePasReconnue": "vendita non riconosciuta", "bm.bordereauVinted": "etichetta da prendere su Vinted", "bm.bordereauPret": "etichetta pronta", "bm.recuCommande": "ricevuta dell’ordine", "bm.delie": "scollegato da te", "bm.detailPasLu": "dettaglio non letto", "bm.aFaireVinted": "da fare su Vinted", "bm.aLire": "da leggere", "bm.codePasLu": "codice non ancora letto", "bm.aRetirer": "da ritirare", "bm.aVerifier": "da verificare", "bm.enAttente": "in attesa", "bm.rienAFaire": "niente da fare", "bm.aujourdhui": "Oggi", "bm.hier": "Ieri", "bm.dateNonLue": "Data non letta", "bm.voirColisRetirer": "Vedi il pacco da ritirare", "bm.voirColis": "Vedi il pacco", "bm.voirColisEnvoyer": "Vedi il pacco da spedire", "bm.voirAchat": "Vedi l’acquisto", "bm.voirVente": "Vedi la vendita", "bm.voirVenteVestiaire": "Vedi la vendita Vestiaire", "bm.ouvrirOffres": "Apri le offerte in Messaggi", "bm.code": "codice {x}", "bm.envoyerAvantAuj": "da spedire entro il {x} (oggi)", "bm.envoyerAvantDemain": "da spedire entro il {x} (domani)", "bm.envoyerAvant": "da spedire entro il {x}", "bm.avantAuj": "entro il {x} (oggi)", "bm.avantDemain": "entro il {x} (domani)", "bm.avant": "entro il {x}", "bm.delaiPasse": "scadenza passata ({x})", "bm.tuRecois": "ricevi {x}", "bm.sur": "su {x}", "bm.de": "da {x}", "bm.par": "da {x}", "bm.voirNum": "Vedi il N°{x}", "bm.identColis": "pacco n° {x}", "bm.identVente": "vendita n° {x}", "bm.kops.paye": "Acquisto via Kops · pagato", "bm.kops.encours": "Acquisto via Kops · in corso", "bm.kops.route": "Acquisto via Kops · in viaggio", "bm.kops.retirer": "Acquisto via Kops · da ritirare", "bm.kops.arrive": "Acquisto via Kops · arrivato", "bm.kops.valide": "Acquisto via Kops · convalidato", "bm.kops.annule": "Acquisto via Kops · annullato", "bm.kops.rembourse": "Acquisto via Kops · rimborsato", "bm.kops.retour": "Acquisto via Kops · da rispedire", "bm.kops.litige": "Acquisto via Kops · contestazione", "bm.kops.suspendue": "Acquisto via Kops · sospeso", "bm.kops.averifier": "Acquisto via Kops · da verificare", "bm.identAchatKops": "acquisto Kops n° {x}", "bm.identAchat": "acquisto n° {x}", "bm.identVestiaire": "annuncio Vestiaire n° {x}", "relier.icloud.4.titre": "Una regola per mittente", "relier.icloud.4.phrase": "Ripeti la stessa regola per ogni parola che ti serve, poi spuntala.", "relier.mots.copier": "Copia «{mot}»", "emails.copie": "Copiato", "emails.envoyerAvant": "da spedire entro il", "emails.extraitVrmGarde": "Estratto: VRM tiene l’inizio del messaggio. Il resto è nella tua casella.", "emails.mentionsExpediteur": "Note del mittente", "emails.texteGardeDans": "Testo non tenuto in VRM (classificato prima del 31 ott.): è nella tua casella.", "emails.marquerNonLu": "Segna come non letta", "emails.eMailSans": "E-mail senza oggetto", "emails.chercherEMail": "Cerca un’e-mail", "emails.articleCodeSuivi": "Articolo, codice, n° di tracciamento…", "emails.toutMarquerLu": "Segna tutto come letto", "emails.imagesBloquees": "{images} immagini bloccate", "emails.1ImageBloquee": "1 immagine bloccata", "emails.afficherImages": "Mostra immagini", "je.rangeColis": "Archiviato con il pacco n. {s}", "je.rangeAchatConv": "Archiviato con il tuo acquisto, tramite la conversazione dell'ordine", "je.rangeRetirer": "Archiviato con i pacchi da ritirare (l'e-mail di Vinted del tuo acquisto)", "je.gardeSansColis": "Conservato, collegato a nessun pacco", "je.gardeSansVente": "Conservato intero, collegato a nessuna vendita", "je.ajouteExpedier": "Aggiunto ai pacchi da spedire · vendita n. {tx}", "je.dejaTamponne": "già timbrato", "je.gardeArgent": "Conservato con il denaro ricevuto da Vinted", "je.delie": "Scollegato da te dall'acquisto n. {tx}", "je.recuRange": "Ricevuta archiviata con il tuo acquisto n. {tx}", "je.gardeSansAchat": "Conservato, collegato a nessun acquisto", "je.ajouteAchats": "Aggiunto ai tuoi acquisti", "je.dejaConnu": "Già noto: completato", "je.commandeN": "ordine n. {tx}", "je.gardeSansAchatCree": "Conservato intero, nessun acquisto creato", "je.gardeRienNote": "Conservato intero, nulla annotato", "je.notee": "Annotata, notifica inviata", "je.facture": "fattura {fac}", "je.ajouteeVentes": "Aggiunta alle tue vendite e ai pacchi da spedire", "je.dejaConnue": "Già nota: completata", "je.annonceN": "annuncio {p}", "je.envoyerAvant": "da spedire entro il {jour}", "je.notif": "Notifica inviata", "je.notifVinted": "Notifica inviata: la risposta si fa su Vinted", "je.rienAFaire": "Niente da fare: conservato", "je.gardeJamaisJete": "Conservato intero, mai buttato", "je.garde": "Conservato", "je.reessai": "Non ancora archiviato: il servizio di ricezione lo rinvierà da solo." }, "de": { "mail.compris": "Was VRM verstanden hat", "mail.codeRetrait": "Abholcode", "mail.codeAbsent": "Code noch nicht gelesen: Er steht in der Nachricht unten oder in der App des Versanddienstes.", "mail.copierCode": "Code kopieren", "mail.montant": "Betrag", "mail.point": "Abholstelle", "mail.retirerAvant": "Abholen bis", "mail.dateNonLue": "Datum nicht gelesen", "mail.cadreTitre": "Originalnachricht: {sujet}", "mail.origine.pasLue": "Originallayout diesmal nicht gelesen: Hier ist der Text.", "mail.origine.trop": "Layout zu groß ({poids}): VRM behält nur den Text.", "mail.origine.vieux": "Das Originallayout wird nur 30 Tage behalten: Hier ist der Text.", "mail.toutLu": "Alles ist als gelesen markiert", "mail.rienPerdu": "Nichts geht verloren: Deine E-Mails bleiben abgelegt.", "mail.panne.horsLigne": "Dieses Gerät ist nicht mit dem Internet verbunden.", "mail.panne.delai": "VRM hat nicht rechtzeitig geantwortet.", "mail.panne.session": "Deine Sitzung wurde nicht erkannt: Melde dich neu an.", "mail.panne.connexion": "Die Verbindung zu VRM ist fehlgeschlagen.", "mail.panne.lecture": "VRM konnte dein Postfach nicht lesen.", "mail.vide.rechercheDetail": "Versuche den Artikelnamen, einen Abholcode, eine Sendungsnummer oder den Absender.", "mail.vide.effacer": "Suche löschen", "mail.vide.relierDetail": "Verknüpfe dein Postfach: Jede E-Mail von Vinted, Versanddiensten und anderen Seiten kommt hier an, bereits abgelegt.", "relier.etape": "Schritt {n} von {total}", "relier.retour": "Zurück", "relier.suivant": "Weiter", "relier.cestFait": "Erledigt", "relier.lecture": "Deine VRM-Adresse wird gelesen…", "relier.passu": "Deine VRM-Adresse konnte nicht gelesen werden. Nichts hat sich geändert.", "relier.ferme.titre": "Bald verfügbar", "relier.ferme.phrase": "Deine VRM-Adresse ist noch nicht offen.", "relier.messagerie.titre": "Welchen E-Mail-Dienst nutzt du?", "relier.messagerie.phrase": "Den, bei dem deine Vinted-E-Mails ankommen.", "relier.autres.titre": "Ein anderer E-Mail-Dienst", "relier.autres.phrase": "Wähle deinen.", "relier.autre": "Anderer Dienst", "relier.inconnue": "Ein anderer", "relier.detectee": "Erkannt", "relier.taMessagerie": "dein E-Mail-Dienst", "relier.relaisApple": "Diese Adresse ist ein Apple-Relay „E-Mail-Adresse verbergen“: Wähle den Dienst des Postfachs, an das Apple weiterleitet.", "relier.adresse.titre": "Deine VRM-Adresse", "relier.adresse.phrase": "{nom} leitet deine E-Mails hierher weiter. Kopiere sie: Du fügst sie im nächsten Schritt ein.", "relier.adresse.off": "Deine Adresse ist deaktiviert: Nichts wird abgelegt. Aktiviere sie unten unter „Adresseinstellungen“.", "relier.copierAdresse": "Meine VRM-Adresse kopieren", "relier.copierVinted": "„vinted“ kopieren", "relier.copie": "Kopiert", "relier.copieKo": "Markiere und kopiere sie", "relier.ouvrir": "{nom} öffnen", "relier.verifieA": "geprüft um {heure}", "relier.code.attente": "Der Code erscheint hier von selbst", "relier.code.de": "Code von {nom} · {quand}", "relier.code.pour": "Für {source}. Nicht dein Postfach? Nicht bestätigen.", "relier.code.copier": "Code kopieren", "relier.code.confirmer": "In {nom} bestätigen", "relier.gmail.1.titre": "Gmail-Weiterleitung öffnen", "relier.gmail.1.phrase": "Am Computer: ⚙︎ → Alle Einstellungen → „Weiterleitung und POP/IMAP“.", "relier.gmail.2.titre": "Deine VRM-Adresse hinzufügen", "relier.gmail.2.phrase": "„Weiterleitungsadresse hinzufügen“ → VRM-Adresse einfügen → Weiter → Fortfahren → OK.", "relier.gmail.3.titre": "Mit dem Code bestätigen", "relier.gmail.3.phrase": "Gmail sendet einen Code an deine VRM-Adresse. Er erscheint hier: Füge ihn in Gmail ein.", "relier.gmail.4.titre": "Eine Kopie in Gmail behalten", "relier.gmail.4.phrase": "„Kopie eingehender Nachrichten weiterleiten“ ankreuzen, Kopie in Gmail behalten, Speichern.", "relier.gmail.f4.titre": "Leite nicht dein ganzes Postfach weiter", "relier.gmail.f4.phrase": "Lass „Weiterleitung deaktivieren“ ausgewählt: Nur Verkaufs- und Paket-E-Mails werden gesendet.", "relier.gmail.f5.titre": "Erstelle einen Filter", "relier.gmail.f5.phrase": "Tab „Filter & blockierte Adressen“ → „Neuen Filter erstellen“.", "relier.gmail.f6.titre": "Füge den VRM-Filter ein", "relier.gmail.f6.phrase": "Ins Feld „Von“ den Filter einfügen, dann „Filter erstellen“.", "relier.gmail.f7.titre": "Sende sie an VRM", "relier.gmail.f7.phrase": "Wähle „Weiterleiten an“ und deine VRM-Adresse, dann „Filter erstellen“. Deine E-Mails bleiben auch in Gmail.", "relier.copierFiltre": "Filter kopieren", "relier.variante.tout": "Lieber mein ganzes Postfach", "relier.variante.filtre": "Lieber ein Filter: nur meine Verkäufe", "relier.sc.filtresBloquees": "Filter & blockierte Adressen", "relier.sc.importerFiltres": "Filter importieren", "relier.sc.creerFiltre": "Filter erstellen", "relier.sc.de": "Von", "relier.sc.boiteEviter": "Posteingang überspringen", "relier.filtre.attente": "Filter: wartet auf die erste E-Mail", "relier.filtre.verifie": "Filter bestätigt", "relier.transfert.attente": "Weiterleitung: wartet auf die erste E-Mail", "relier.transfert.verifie": "Weiterleitung bestätigt", "relier.copier": "Kopieren", "relier.regles.faites": "{n} von {total} Regeln erstellt", "relier.regles.delai": "Eine Regel kann 15 Minuten brauchen, bis sie greift.", "relier.outlook.1.titre": "Outlook-Weiterleitung öffnen", "relier.outlook.1.phrase": "Auf outlook.com: ⚙︎ Einstellungen → E-Mail → Weiterleitung.", "relier.outlook.2.titre": "VRM-Adresse einfügen", "relier.outlook.2.phrase": "Weiterleitung aktivieren und deine VRM-Adresse einfügen.", "relier.outlook.3.titre": "Eine Kopie behalten", "relier.outlook.3.phrase": "„Kopie weitergeleiteter Nachrichten behalten“ ankreuzen, dann Speichern.", "relier.icloud.1.titre": "iCloud-Regeln öffnen", "relier.icloud.1.phrase": "Auf icloud.com/mail: ⚙︎ → Einstellungen → Regeln → Regel hinzufügen.", "relier.icloud.2.titre": "Nur Vinted", "relier.icloud.2.phrase": "Wenn „Von“ „vinted“ enthält.", "relier.icloud.3.titre": "An VRM weiterleiten", "relier.icloud.3.phrase": "Dann „Weiterleiten an“: VRM-Adresse einfügen, dann Speichern.", "relier.orange.1.titre": "Orange-Einstellungen öffnen", "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Einstellungen → „Mails weiterleiten“.", "relier.orange.2.titre": "VRM-Adresse einfügen", "relier.orange.2.phrase": "„Kopie senden“: VRM-Adresse einfügen, dann Bestätigen. Deine E-Mails bleiben auch bei Orange.", "relier.free.1.titre": "Free-Einstellungen öffnen", "relier.free.1.phrase": "Free-Webmail → Einstellungen → Mail.", "relier.free.2.titre": "VRM-Adresse einfügen", "relier.free.2.phrase": "„Weiterleiten“: VRM-Adresse einfügen, Kopie bei Free behalten, Speichern.", "relier.yahoo.1.titre": "Yahoo-Weiterleitung öffnen", "relier.yahoo.1.phrase": "Einstellungen → Postfächer → Weiterleitung (Yahoo Mail Plus).", "relier.yahoo.2.titre": "VRM-Adresse einfügen", "relier.yahoo.2.phrase": "VRM-Adresse einfügen, dann „Bestätigen“.", "relier.yahoo.3.titre": "Erhaltenen Link öffnen", "relier.yahoo.3.phrase": "Yahoo sendet einen Link an deine VRM-Adresse: Er erscheint hier. Öffnen, dann Speichern.", "relier.inconnue.1.titre": "Weiterleitung finden", "relier.inconnue.1.phrase": "Suche in den Einstellungen deines Dienstes „Weiterleitung“ oder „Umleiten“.", "relier.inconnue.2.titre": "VRM-Adresse einfügen", "relier.inconnue.2.phrase": "VRM-Adresse einfügen und eine Kopie bei dir behalten.", "relier.inconnue.3.titre": "Ein Code verlangt?", "relier.inconnue.3.phrase": "Sendet dein Dienst einen Code an deine VRM-Adresse, erscheint er hier von selbst.", "relier.sc.exemple": "{nom} · gezeichnetes Beispiel", "relier.sc.general": "Allgemein", "relier.sc.libelles": "Labels", "relier.sc.transfertGmail": "Weiterleitung und POP/IMAP", "relier.sc.filtres": "Filter", "relier.sc.ajouterTransfert": "Weiterleitungsadresse hinzufügen", "relier.sc.suivant": "Weiter", "relier.sc.codeConfirmation": "Bestätigungscode", "relier.sc.valider": "Bestätigen", "relier.sc.desactiver": "Weiterleitung deaktivieren", "relier.sc.transfererCopie": "Kopie eingehender Nachrichten weiterleiten", "relier.sc.enregistrer": "Speichern", "relier.sc.disposition": "Layout", "relier.sc.regles": "Regeln", "relier.sc.transfert": "Weiterleitung", "relier.sc.comptes": "Konten", "relier.sc.activerTransfert": "Weiterleitung aktivieren", "relier.sc.conserverCopie": "Kopie weitergeleiteter Nachrichten behalten", "relier.sc.siDe": "Wenn „Von“", "relier.sc.contient": "enthält", "relier.sc.transfererA": "Weiterleiten an", "relier.sc.transfererMails": "Mails weiterleiten", "relier.sc.envoyerCopie": "Kopie senden an", "relier.sc.faireSuivre": "Weiterleiten an", "relier.sc.boites": "Postfächer", "relier.sc.adresseTransfert": "Weiterleitungsadresse", "relier.sc.verifier": "Bestätigen", "relier.sc.lienRecu": "Bestätigungslink erhalten", "relier.sc.tonAdresse": "deine VRM-Adresse", "relier.essai.titre": "Prüfe, ob es klappt", "relier.essai.phrase": "Schick dir eine Test-E-Mail aus deinem Postfach: VRM wartet live darauf.", "relier.essai.objet": "Betreff der E-Mail", "relier.essai.copierObjet": "Betreff kopieren", "relier.essai.envoyer": "Test-E-Mail senden", "relier.essai.renvoyer": "Erneut senden", "relier.essai.attente": "Warte auf deine E-Mail…", "relier.essai.long": "Noch nicht erhalten", "relier.essai.longPhrase": "Prüfe die eingefügte Adresse in deinem Dienst und sende sie erneut.", "relier.essai.passu": "Im Moment unbekannt", "relier.essai.verifier": "Prüfen", "relier.essai.nouveau": "Neuer Code", "relier.recu.titre": "Erhalten ✓", "relier.recu.phrase": "Deine VRM-Adresse empfängt deine E-Mails", "relier.recu.compte": "Die E-Mails von {login} kommen an", "relier.recu.voir": "Meine E-Mails ansehen", "relier.recu.refaire": "Noch ein Test", "relier.recu.autre": "Weiteres Postfach verknüpfen", "bm.colis": "Paket", "bm.venduBordereau": "Verkauft · Etikett", "bm.achatRecu": "Kauf · Bestellbeleg", "bm.vendu": "Verkauft", "bm.venduVestiaire": "Auf Vestiaire verkauft", "bm.argentRecu": "Geld erhalten", "bm.offreRecue": "Angebot erhalten", "bm.message": "Nachricht", "bm.favori": "Favorisiert", "bm.demandeVinted": "Anfrage von Vinted", "bm.pasReconnu": "Von VRM nicht erkannt", "bm.enCours": "Wird abgelegt", "bm.email": "E-Mail", "bm.colisRetirer": "Paket abholen", "bm.acheteurRetire": "Dein Käufer hat das Paket abgeholt", "bm.colisLivre": "Paket zugestellt", "bm.colisRoute": "Paket unterwegs", "bm.colisRenvoye": "Paket an Absender zurück", "bm.nouvellesColis": "Neues zu einem Paket", "bm.bordereau": "Versandetikett", "bm.achat": "Kauf", "bm.colisRetireAcheteur": "Vom Käufer abgeholt", "bm.remboursement": "Erstattung", "bm.virement": "Überweisung auf dein Konto", "bm.achatLivreVerifier": "Kauf zugestellt, prüfen", "bm.nouvelArticle": "Neuer Artikel gefolgt", "bm.detailNonGarde": "Detail nicht gespeichert", "bm.ventePasReconnue": "Verkauf nicht erkannt", "bm.bordereauVinted": "Etikett auf Vinted holen", "bm.bordereauPret": "Etikett bereit", "bm.recuCommande": "Bestellbeleg", "bm.delie": "von dir gelöst", "bm.detailPasLu": "Detail nicht gelesen", "bm.aFaireVinted": "auf Vinted erledigen", "bm.aLire": "zu lesen", "bm.codePasLu": "Code noch nicht gelesen", "bm.aRetirer": "abholen", "bm.aVerifier": "prüfen", "bm.enAttente": "ausstehend", "bm.rienAFaire": "nichts zu tun", "bm.aujourdhui": "Heute", "bm.hier": "Gestern", "bm.dateNonLue": "Datum nicht gelesen", "bm.voirColisRetirer": "Paket zum Abholen ansehen", "bm.voirColis": "Paket ansehen", "bm.voirColisEnvoyer": "Paket zum Versenden ansehen", "bm.voirAchat": "Kauf ansehen", "bm.voirVente": "Verkauf ansehen", "bm.voirVenteVestiaire": "Vestiaire-Verkauf ansehen", "bm.ouvrirOffres": "Angebote in Nachrichten öffnen", "bm.code": "Code {x}", "bm.envoyerAvantAuj": "versenden bis {x} (heute)", "bm.envoyerAvantDemain": "versenden bis {x} (morgen)", "bm.envoyerAvant": "versenden bis {x}", "bm.avantAuj": "bis {x} (heute)", "bm.avantDemain": "bis {x} (morgen)", "bm.avant": "bis {x}", "bm.delaiPasse": "Frist abgelaufen ({x})", "bm.tuRecois": "du erhältst {x}", "bm.sur": "zu {x}", "bm.de": "von {x}", "bm.par": "von {x}", "bm.voirNum": "N°{x} ansehen", "bm.identColis": "Paket Nr. {x}", "bm.identVente": "Verkauf Nr. {x}", "bm.kops.paye": "Kauf über Kops · bezahlt", "bm.kops.encours": "Kauf über Kops · in Bearbeitung", "bm.kops.route": "Kauf über Kops · unterwegs", "bm.kops.retirer": "Kauf über Kops · abholbereit", "bm.kops.arrive": "Kauf über Kops · angekommen", "bm.kops.valide": "Kauf über Kops · bestätigt", "bm.kops.annule": "Kauf über Kops · storniert", "bm.kops.rembourse": "Kauf über Kops · erstattet", "bm.kops.retour": "Kauf über Kops · zurückzusenden", "bm.kops.litige": "Kauf über Kops · Streitfall", "bm.kops.suspendue": "Kauf über Kops · ausgesetzt", "bm.kops.averifier": "Kauf über Kops · zu prüfen", "bm.identAchatKops": "Kops-Kauf Nr. {x}", "bm.identAchat": "Kauf Nr. {x}", "bm.identVestiaire": "Vestiaire-Anzeige Nr. {x}", "relier.icloud.4.titre": "Eine Regel pro Absender", "relier.icloud.4.phrase": "Wiederhole dieselbe Regel für jedes Wort, das du brauchst, und hake es ab.", "relier.mots.copier": "„{mot}“ kopieren", "emails.copie": "Kopiert", "emails.envoyerAvant": "zu senden vor dem", "emails.extraitVrmGarde": "Auszug: VRM behält den Anfang der Nachricht. Der Rest ist in deinem Postfach.", "emails.mentionsExpediteur": "Hinweise des Absenders", "emails.texteGardeDans": "Text nicht in VRM gespeichert (vor dem 31. Okt. einsortiert): Er ist in deinem Postfach.", "emails.marquerNonLu": "Als ungelesen markieren", "emails.eMailSans": "E-Mail ohne Betreff", "emails.chercherEMail": "E-Mail suchen", "emails.articleCodeSuivi": "Artikel, Code, Sendungsnummer…", "emails.toutMarquerLu": "Alle als gelesen markieren", "emails.imagesBloquees": "{images} Bilder blockiert", "emails.1ImageBloquee": "1 Bild blockiert", "emails.afficherImages": "Bilder anzeigen", "je.rangeColis": "Abgelegt bei Paket Nr. {s}", "je.rangeAchatConv": "Bei deinem Kauf abgelegt, über die Unterhaltung der Bestellung", "je.rangeRetirer": "Bei deinen abzuholenden Paketen abgelegt (Vinted-E-Mail zu deinem Kauf)", "je.gardeSansColis": "Behalten, mit keinem Paket verknüpft", "je.gardeSansVente": "Vollständig behalten, mit keinem Verkauf verknüpft", "je.ajouteExpedier": "Zu den zu versendenden Paketen hinzugefügt · Verkauf Nr. {tx}", "je.dejaTamponne": "schon gestempelt", "je.gardeArgent": "Bei deinem von Vinted erhaltenen Geld behalten", "je.delie": "Von dir vom Kauf Nr. {tx} gelöst", "je.recuRange": "Beleg bei deinem Kauf Nr. {tx} abgelegt", "je.gardeSansAchat": "Behalten, mit keinem Kauf verknüpft", "je.ajouteAchats": "Zu deinen Käufen hinzugefügt", "je.dejaConnu": "Schon bekannt: ergänzt", "je.commandeN": "Bestellung Nr. {tx}", "je.gardeSansAchatCree": "Vollständig behalten, kein Kauf angelegt", "je.gardeRienNote": "Vollständig behalten, nichts vermerkt", "je.notee": "Vermerkt, Benachrichtigung gesendet", "je.facture": "Rechnung {fac}", "je.ajouteeVentes": "Zu deinen Verkäufen und zu versendenden Paketen hinzugefügt", "je.dejaConnue": "Schon bekannt: ergänzt", "je.annonceN": "Anzeige {p}", "je.envoyerAvant": "vor dem {jour} zu versenden", "je.notif": "Benachrichtigung gesendet", "je.notifVinted": "Benachrichtigung gesendet – die Antwort erfolgt auf Vinted", "je.rienAFaire": "Nichts zu tun – behalten", "je.gardeJamaisJete": "Vollständig behalten, nie weggeworfen", "je.garde": "Behalten", "je.reessai": "Noch nicht abgelegt: Der Empfangsdienst sendet es von selbst erneut." } };
  var LOC = { fr: "fr-FR", en: "en-GB", es: "es-ES", it: "it-IT", de: "de-DE" };
  var langueCourante = () => {
    try {
      const l = globalThis.VRM_UI && globalThis.VRM_UI.langue();
      return D[l] ? l : "fr";
    } catch (_) {
      return "fr";
    }
  };
  var localeCourante = () => LOC[langueCourante()];
  var remplir = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? String(v[k]) : m);
  var tr = (cle, v) => {
    let e = D[langueCourante()][cle];
    if (e == null) e = D.fr[cle];
    if (e == null) return cle;
    if (typeof e === "object") e = e[new Intl.PluralRules(localeCourante()).select(Number(v && v.n) || 0)] || e.other;
    return remplir(e, v);
  };
  var trOu = (cle, repli, v) => {
    if (langueCourante() === "fr") return remplir(repli, v);
    const t = tr(cle, v);
    return t === cle ? remplir(repli, v) : t;
  };

  // src/journalEmail.js
  var F = (cle, fr, v) => trOu("je." + cle, fr, v);
  var etatJ = (picto, cle, fr) => ({ picto, get mot() {
    return F(cle, fr);
  } });
  var ETATS_JOURNAL = {
    range: etatJ("✓", "etat.range", "Rangé"),
    verifier: etatJ("⚠", "etat.verifier", "À vérifier"),
    incompris: etatJ("✗", "etat.incompris", "Pas compris"),
    reessai: etatJ("↻", "etat.reessai", "En attente de réessai"),
    delie: etatJ("–", "etat.delie", "Délié par toi")
  };
  var ONGLETS = { cat_bord: "Ouvrir Colis", achats: "Ouvrir Achats", retraits: "Ouvrir Colis à retirer", cat_ventes: "Ouvrir Ventes", cat_msg: "Ouvrir Messages", cat_annonces: "Ouvrir Annonces" };
  var lien = (tab) => tab ? { tab, label: ONGLETS[tab] ? F("onglet." + tab, ONGLETS[tab]) : "" } : null;
  var maj = (s) => {
    const t = String(s || "").trim();
    return t ? t[0].toLocaleUpperCase("fr") + t.slice(1) : "";
  };
  var euros = (m) => {
    const t = String(m || "").trim();
    return t ? `${t.replace(".", ",")} €` : "";
  };
  var codeLisible = (c) => {
    const t = String(c || "").replace(/\s+/g, "");
    return /^\d{6,}$/.test(t) ? t.replace(/(\d{3})(?=\d)/g, "$1 ") : String(c || "").trim();
  };
  function expediteurLisible(from) {
    const f = String(from || "").toLowerCase();
    if (!f.trim()) return F("expNonLu", "Expéditeur non lu");
    if (/mondial\s*relay|mondialrelay/.test(f)) return "Mondial Relay";
    if (/chronopost/.test(f)) return "Chronopost";
    if (/colissimo|laposte/.test(f)) return "La Poste";
    if (/relaiscolis|relais\s*colis/.test(f)) return "Relais Colis";
    if (/vintedgo|vinted\s*go\b/.test(f)) return "Vinted Go";
    if (/vinted/.test(f)) return "Vinted";
    if (/leboncoin/.test(f)) return "Leboncoin";
    if (/ebay/.test(f)) return "eBay";
    if (/vestiaire/.test(f)) return "Vestiaire Collective";
    const brut = String(from || "");
    const nom = brut.replace(/<[^>]*>/g, "").replace(/["']/g, "").trim();
    if (nom && !nom.includes("@")) return nom.slice(0, 40);
    const dom = (brut.match(/@([a-z0-9.-]+)/i) || [])[1];
    return dom ? dom.slice(0, 40) : F("expNonLu", "Expéditeur non lu");
  }
  var POURQUOI_PAS_DELIER = {
    get bordereau() {
      return F("pq.bordereau", "Ce bordereau est relié par le n° de transaction que Vinted a écrit dedans : il appartient à cette vente et à aucune autre. Si le N° de rangement est faux, corrige-le dans Colis.");
    },
    get suivi() {
      return F("pq.suivi", "Ce colis est relié par son n° de suivi, écrit dans l’e-mail par le transporteur : rien n’a été deviné.");
    }
  };
  var SITE_ACHAT = { leboncoin: "Leboncoin", ebay: "eBay", vestiaire: "Vestiaire" };
  var ancien = () => F("ancien", "Classé avant le 31 oct. — détail non gardé.");
  var ongletDuType = { suivi: "cat_bord", bordereau: "cat_bord", achat: "achats", "achat-site": "achats", "achat-a-verifier": "achats", "vente-site": "cat_ventes", vente: "cat_ventes", "vente-vestiaire": "cat_ventes", finalisation: "cat_ventes", offre: "cat_msg", message: "cat_msg", favori: "cat_annonces", action: "cat_msg" };
  var typeAncien = (t) => TYPES_ANCIENS[t] ? F("type." + t, TYPES_ANCIENS[t]) : F("type.email", "E-mail");
  var TYPES_ANCIENS = { suivi: "Suivi de colis", bordereau: "Bordereau", achat: "Reçu d’achat", vente: "Vente", "vente-vestiaire": "Vente Vestiaire", finalisation: "Argent reçu", offre: "Offre", message: "Message", favori: "Favori", action: "Demande Vinted", "connu-sans-action": "Information", information: "Information", ignoré: "E-mail non reconnu" };
  var SUJET_ACHAT_VINTED = /^\s*(?:(?:TR|Fwd?|Re)\s*:\s*)*Commande mise [àa] jour pour\s+\S/i;
  function arriveeAchatVinted(e) {
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    if (!r || r.t !== "suivi" || r.s || r.tr !== "autre" || r.st !== "available" || r.sens === "sortant") return false;
    if (r.av && r.av !== "sans-suivi") return false;
    return !!r.cv || SUJET_ACHAT_VINTED.test(String(e && e.subject || ""));
  }
  function lectureEmail(e, delies = {}) {
    const de = expediteurLisible(e && e.from);
    const sujet = String(e && e.subject || "").trim() || F("sansObjet", "E-mail sans objet");
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    const base = { de, sujet, num: null, lien: null, raison: "", geste: "", delier: null, cible: null };
    if (e && e.etat === "erreur" || r && r.t === "panne") {
      return {
        ...base,
        etat: "reessai",
        quoi: sujet,
        fait: F("reessai", "Pas encore rangé : le service de réception va le renvoyer tout seul."),
        raison: F("r.reessai", "Le rangement n’a pas été confirmé (serveur de données injoignable ou traitement interrompu)."),
        geste: F("g.reessai", "Rien à faire : il revient tout seul. S’il est encore là dans une heure, regarde l’Aperçu des e-mails.")
      };
    }
    if (!r) {
      const ancienIncompris = e && e.type === "ignoré";
      return {
        ...base,
        etat: ancienIncompris ? "incompris" : e && e.etat === "integre" ? "range" : "verifier",
        quoi: `${typeAncien(e && e.type)} · « ${sujet} »`,
        fait: ancien(),
        raison: e && e.etat === "integre" ? "" : ancienIncompris ? F("r.ancienIncompris", "Aucune règle de VRM ne le reconnaissait. Il est gardé, jamais jeté.") : F("r.ancien", "Classé avant le 31 oct. : la raison n’a pas été gardée."),
        geste: e && e.etat === "integre" ? "" : F("g.original", "Ouvre l’original dans ta messagerie pour vérifier."),
        lien: lien(ongletDuType[e && e.type])
      };
    }
    const t = r.t;
    let o;
    switch (t) {
      case "suivi": {
        const lieu = r.lieu ? " " + F("q.chez", "chez {lieu}", { lieu: r.lieu }) : "";
        const quoi = r.st === "available" ? r.code ? `${F("q.codeRetrait", "Code de retrait {code}", { code: codeLisible(r.code) })}${lieu}` : `${F("q.colisArrive", "Colis arrivé au point de retrait")}${lieu}` : r.st === "delivered" ? r.sens === "sortant" ? F("q.acheteurRetire", "Ton acheteur a retiré son colis") : F("q.colisLivre", "Colis livré") : r.st === "transit" ? F("q.colisRoute", "Colis en route") : r.st === "retour" ? F("q.colisRepart", "Colis reparti chez l’expéditeur") : F("q.nouvelles", "Nouvelles d’un colis");
        const parAchat = arriveeAchatVinted(e);
        o = {
          quoi: r.lim && r.st === "available" ? `${quoi} · ${F("q.retirerAvant", "à retirer avant le {lim}", { lim: r.lim })}` : quoi,
          fait: r.s ? F("rangeColis", "Rangé avec le colis n° {s}", { s: r.s }) : parAchat ? r.cv ? F("rangeAchatConv", "Rangé avec ton achat, par la conversation de sa commande") : F("rangeRetirer", "Rangé avec tes colis à retirer (l’e-mail de Vinted de ton achat)") : F("gardeSansColis", "Gardé, relié à aucun colis"),
          lien: lien(r.sens === "sortant" && r.st === "delivered" ? "cat_ventes" : r.st === "delivered" || parAchat ? "achats" : "cat_bord"),
          cible: r.s ? { k: "suivi", v: r.s } : parAchat && r.cv ? { k: "conv", v: r.cv } : null
        };
        if (parAchat) {
          o.etat = "range";
          o.delier = { offert: false, pourquoi: F("pq.conv", "Cet e-mail de Vinted est relié à ton achat par la conversation de sa commande, écrite dans son lien : rien n’a été deviné.") };
          break;
        }
        if (r.av === "sans-suivi") Object.assign(o, { raison: F("r.sansSuivi", "Je n’ai pas trouvé le n° de suivi dans cet e-mail : je ne sais pas à quel colis il appartient."), geste: F("g.sansSuivi", "Lis le texte ci-dessous ; si c’est un de tes colis, retrouve-le dans Colis par son code.") });
        o.delier = { offert: false, pourquoi: POURQUOI_PAS_DELIER.suivi };
        break;
      }
      case "bordereau": {
        if (r.av === "analyse") {
          o = {
            quoi: `${F("q.bordereau", "Bordereau")} · « ${sujet} »`,
            fait: F("gardeSansVente", "Gardé entier, relié à aucune vente"),
            raison: F("r.bordereauAnalyse", "Je reconnais un bordereau, mais je n’ai pas su lire à quelle vente il appartient."),
            geste: F("g.bordereauAnalyse", "Imprime-le depuis la vente sur Vinted. Rien n’a été relié par le titre."),
            lien: lien("cat_bord")
          };
          break;
        }
        const numSur = r.n && !r.nt;
        o = {
          quoi: F("q.bordereauVente", "Bordereau de la vente {x}", { x: r.a ? r.a : "n° " + (r.tx || "?") }),
          fait: `${F("ajouteExpedier", "Ajouté aux colis à expédier · vente n° {tx}", { tx: r.tx })}${numSur ? ` · N°${r.n}` : ""}${r.tp ? " · " + F("dejaTamponne", "déjà tamponné") : ""}`,
          lien: lien("cat_bord"),
          num: numSur ? String(r.n) : null,
          cible: { k: "tx", v: r.tx }
        };
        if (r.av === "num-titre") Object.assign(o, { raison: F("r.numTitre", "Le N°{n} a été retrouvé par le titre de l’annonce, pas lu dans l’e-mail : il peut désigner {autre}.", { n: r.n, autre: motsVendeur().autre }), geste: F("g.numTitre", "Vérifie ce N° là où l’article est rangé (carton, étagère, bac…) avant d’imprimer le bordereau (Colis).") });
        if (r.av === "sans-pdf") Object.assign(o, { raison: F("r.sansPdf", "L’e-mail ne portait pas de PDF : il n’y a rien à imprimer depuis VRM."), geste: F("g.sansPdf", "Télécharge le bordereau depuis la vente sur Vinted.") });
        o.delier = { offert: false, pourquoi: POURQUOI_PAS_DELIER.bordereau };
        break;
      }
      case "finalisation":
        o = { quoi: `${F("q.argentRecu", "Argent reçu")}${r.mt ? ` : ${euros(r.mt)}` : ""}${r.a ? ` · ${r.a}` : ""}`, fait: F("gardeArgent", "Gardé avec ton argent reçu Vinted"), lien: lien("cat_ventes") };
        break;
      case "achat": {
        const d = r.id && delies && delies[r.id];
        o = {
          quoi: `${F("q.recuAchat", "Reçu d’achat")}${r.a ? ` · ${r.a}` : ""}${r.px ? ` (${euros(r.px)})` : ""}`,
          fait: r.tx ? d ? F("delie", "Délié par toi de l’achat n° {tx}", { tx: r.tx }) : F("recuRange", "Reçu rangé avec ton achat n° {tx}", { tx: r.tx }) : F("gardeSansAchat", "Gardé, relié à aucun achat"),
          lien: lien("achats"),
          cible: r.tx ? { k: "tx", v: r.tx } : null
        };
        if (r.av === "sans-tx") Object.assign(o, { raison: F("r.sansTx", "Je n’ai pas trouvé le n° de transaction dans ce reçu : il n’est relié à aucun achat (jamais par le titre)."), geste: F("g.sansTx", "Retrouve-le dans Achats → Reçus d’achat par email.") });
        if (r.tx && r.id) o.delier = { offert: true, id: r.id, tx: r.tx, delie: !!d };
        if (d) o.etat = "delie";
        break;
      }
      // (11 nov., lot achats-auto) Achat Leboncoin / eBay / Vestiaire lu dans l'e-mail.
      case "achat-site": {
        const site = SITE_ACHAT[r.si] || F("q.autreSite", "un autre site");
        const etatAchat = r.fm === "annulation" ? " · " + F("q.annule", "annulé") : r.fm === "remboursement" ? " · " + F("q.rembourse", "remboursé") : r.fm === "expedition" ? " · " + F("q.expedie", "expédié") : "";
        o = {
          quoi: `${F("q.achatSite", "Achat {site}", { site })}${r.a ? ` : ${r.a}` : ""}${r.mt ? ` · ${euros(r.mt)}` : ""}${etatAchat}`,
          fait: `${r.nv ? F("ajouteAchats", "Ajouté à tes achats") : F("dejaConnu", "Déjà connu : complété")} · ${F("commandeN", "commande n° {tx}", { tx: r.tx })}`,
          lien: lien("achats"),
          cible: r.tx ? { k: "commande", v: r.tx } : null
        };
        break;
      }
      case "achat-a-verifier":
        o = {
          quoi: `${F("q.achatSite", "Achat {site}", { site: SITE_ACHAT[r.si] || "" }).trim()} · « ${sujet} »`,
          fait: F("gardeSansAchatCree", "Gardé entier, aucun achat créé"),
          raison: F("r.achatAVerifier", "Je reconnais un achat, mais je n’ai pas su lire son n° de commande sans hésiter (ou l’e-mail est transféré)."),
          geste: F("g.achatAVerifier", "Regarde-le dans Achats → « À vérifier » : rien n’est relié par le titre."),
          lien: lien("achats")
        };
        break;
      // (29 déc., revue e-mails #2) Vente Leboncoin / eBay / Vestiaire lue sans gabarit : relié par la commande ou l'annonce LUES.
      case "vente-site": {
        const site = SITE_ACHAT[r.si] || "";
        const id = r.cmd ? F("commandeN", "commande n° {tx}", { tx: r.cmd }) : r.an ? F("annonceN", "annonce {p}", { p: r.an }) : "";
        o = {
          quoi: `${F("venteSite", "Vente {site}", { site })}${r.a ? ` : ${r.a}` : ""}`,
          fait: r.pr ? F("venteAConfirmer", "Gardée « à confirmer », hors de tes totaux") : `${F("venteAjoutee", "Ajoutée à tes ventes")}${id ? " · " + id : ""}`,
          lien: lien("cat_ventes"),
          cible: r.cmd ? { k: "commandeVente", v: r.cmd, si: r.si } : r.an ? { k: "annonceVente", v: r.an, si: r.si } : null
        };
        if (r.pr) Object.assign(o, { raison: F("venteSite.raison", "Je reconnais une vente, sans être sûr de l’expéditeur ou de son n°."), geste: F("venteSite.geste", "Vérifie-la sur {site}, puis dans Ventes.", { site: site || "le site" }) });
        break;
      }
      case "vente": {
        if (r.av === "analyse") {
          o = {
            quoi: `${F("q.vente", "Vente")} · « ${sujet} »`,
            fait: F("gardeRienNote", "Gardé entier, rien noté"),
            raison: F("r.venteAnalyse", "Je reconnais une vente, mais je n’ai pas su lire l’article ni le prix."),
            geste: F("g.venteAnalyse", "Vérifie la vente dans Ventes : elle arrive aussi par l’extension."),
            lien: lien("cat_ventes")
          };
          break;
        }
        o = {
          quoi: `${F("q.vente", "Vente")}${r.a ? ` : ${r.a}` : ""}${r.px ? ` · ${euros(r.px)}` : ""}${r.ps ? ` · ${F("q.a", "à {ps}", { ps: r.ps })}` : ""}`,
          fait: `${F("notee", "Notée, notification envoyée")}${r.n ? ` · N°${r.n}` : ""}${r.fac ? " · " + F("facture", "facture {fac}", { fac: r.fac }) : ""}`,
          lien: lien("cat_ventes"),
          num: r.n ? String(r.n) : null
        };
        break;
      }
      case "vente-vestiaire": {
        if (r.av === "analyse") {
          o = {
            quoi: `${F("q.venteVestiaire", "Vente Vestiaire")} · « ${sujet} »`,
            fait: F("gardeRienNote", "Gardé entier, rien noté"),
            raison: F("r.vcAnalyse", "Je reconnais une vente Vestiaire, mais je n’ai pas su lire de quelle annonce il s’agit (ou deux références différentes)."),
            geste: F("g.vcAnalyse", "Vérifie la vente sur Vestiaire : elle arrive aussi par l’extension."),
            lien: lien("cat_ventes")
          };
          break;
        }
        const jour = r.lim && /^\d{4}-\d{2}-\d{2}/.test(r.lim) ? r.lim.slice(8, 10) + "/" + r.lim.slice(5, 7) : "";
        o = {
          quoi: `${F("q.venteVestiaire", "Vente Vestiaire")}${r.a ? ` : ${r.a}` : ""}${r.mt ? ` · ${F("q.tuRecois", "tu reçois {mt}", { mt: euros(r.mt) })}` : ""}`,
          fait: `${r.nv ? F("ajouteeVentes", "Ajoutée à tes ventes et à tes colis à envoyer") : F("dejaConnue", "Déjà connue : complétée")} · ${F("annonceN", "annonce {p}", { p: r.p })}${jour ? " · " + F("envoyerAvant", "à envoyer avant le {jour}", { jour }) : ""}`,
          lien: lien("cat_ventes")
        };
        break;
      }
      case "offre":
        o = { quoi: `${F("q.offre", "Offre")}${r.mt ? ` ${F("q.de", "de {x}", { x: euros(r.mt) })}` : ""}${r.de ? ` ${F("q.de", "de {x}", { x: r.de })}` : ""}${r.a ? ` ${F("q.sur", "sur {x}", { x: r.a })}` : ""}`, fait: F("notif", "Notification envoyée"), lien: lien("cat_msg") };
        break;
      case "message":
        o = { quoi: `${F("q.message", "Message")}${r.de ? ` ${F("q.de", "de {x}", { x: r.de })}` : ""}${r.a ? ` ${F("q.aPropos", "à propos de {x}", { x: r.a })}` : ""}`, fait: F("notif", "Notification envoyée"), lien: lien("cat_msg") };
        break;
      case "favori":
        o = { quoi: F("q.favori", "{de} a mis {a} en favori", { de: r.de || F("q.quelquun", "Quelqu’un"), a: r.a ? `« ${r.a} »` : F("q.tonArticle", "ton article") }), fait: F("notif", "Notification envoyée"), lien: lien("cat_annonces") };
        break;
      case "action":
        o = { quoi: maj(r.f) || `« ${sujet} »`, fait: F("notifVinted", "Notification envoyée — la réponse se fait sur Vinted"), lien: lien(/achat/i.test(r.f || "") ? "achats" : "cat_msg") };
        break;
      case "connu-sans-action":
        o = { quoi: maj(r.f) || `« ${sujet} »`, fait: F("rienAFaire", "Rien à faire — gardé") };
        break;
      case "incompris":
        o = {
          quoi: `« ${sujet} »`,
          fait: F("gardeJamaisJete", "Gardé entier, jamais jeté"),
          etat: "incompris",
          raison: F("r.incompris", "Aucune règle de VRM ne reconnaît cet email."),
          geste: F("g.incompris", "Lis-le ci-dessous : s’il compte pour toi, traite-le sur Vinted ou dans ta messagerie.")
        };
        break;
      default:
        o = { quoi: `« ${sujet} »`, fait: F("garde", "Gardé") };
    }
    const etat = o.etat || (r.av ? "verifier" : "range");
    return { ...base, ...o, etat };
  }

  // src/i18n/langues/fr/emailsMail.js
  var emailsMail_default = {
    "mail.passu.email": "Cet e-mail : pas encore chargé",
    "mail.passu.boite": "Ta boîte VRM : pas encore chargée",
    "mail.passu.suite": "La suite de ta boîte : pas encore chargée",
    "mail.compris": "Ce que VRM a compris",
    "mail.colisRetirer": "Colis à retirer",
    "mail.codeRetrait": "Code de retrait",
    "mail.codeAbsent": "Code pas encore lu : il est dans le message ci-dessous ou dans l’app du transporteur.",
    "mail.copierCode": "Copier le code",
    "mail.montant": "Montant",
    "mail.point": "Point de retrait",
    "mail.retirerAvant": "À retirer avant le",
    "mail.relie": "Relié par {ident}",
    "mail.dateNonLue": "date non lue",
    "mail.cadreTitre": "Message d’origine : {sujet}",
    "mail.origine.pasLue": "Mise en page d’origine pas lue cette fois : voici le texte.",
    "mail.origine.trop": "Mise en page trop lourde ({poids}) : VRM n’en garde que le texte.",
    "mail.origine.vieux": "La mise en page d’origine n’est gardée que 30 jours : voici le texte.",
    "mail.pdfRecu": "Le PDF joint est gardé avec le reçu d’achat.",
    "mail.pdfBordereau": "Le PDF joint est gardé avec le bordereau.",
    "mail.lecturePasAboutie": "La lecture n’a pas abouti. Rien n’est perdu : il reste rangé.",
    "mail.nonLuPoint": "Non lu. ",
    "mail.pile": {
      "one": "{titre} — {n} e-mail",
      "other": "{titre} — {n} e-mails"
    },
    "mail.pileSujet": {
      "one": "{n} e-mail pareil",
      "other": "{n} e-mails pareils"
    },
    "mail.marquesLus": {
      "one": "{n} e-mail marqué lu",
      "other": "{n} e-mails marqués lus"
    },
    "mail.toutLu": "Tout est marqué lu",
    "mail.rienPerdu": "Rien n’est perdu : tes e-mails restent rangés.",
    "mail.suiteRestent": "Les e-mails ci-dessus restent lus.",
    "mail.fin": {
      "one": "{n} e-mail · c’est tout",
      "other": "{n} e-mails · c’est tout"
    },
    "mail.panne.horsLigne": "Cet appareil n’est pas connecté à internet.",
    "mail.panne.delai": "VRM n’a pas répondu à temps.",
    "mail.panne.session": "Ta session n’a pas été reconnue : reconnecte-toi.",
    "mail.panne.connexion": "La connexion à VRM a échoué.",
    "mail.panne.lecture": "VRM n’a pas pu lire ta boîte.",
    "mail.vide.rechercheDetail": "Essaie le nom de l’article, un code de retrait, un n° de suivi ou l’expéditeur.",
    "mail.vide.effacer": "Effacer la recherche",
    "mail.vide.voirTout": "Tout voir",
    "mail.vide.rienATraiter": "Rien à traiter",
    "mail.vide.rienATraiterDetail": "Tous tes e-mails sont rangés.",
    "mail.vide.compte": "Aucun e-mail reçu sur {compte}",
    "mail.vide.relierDetail": "Relie ta boîte : chaque e-mail de Vinted, des transporteurs et des autres sites arrivera ici, déjà rangé.",
    "relier.etape": "Étape {n} sur {total}",
    "relier.retour": "Retour",
    "relier.suivant": "Suivant",
    "relier.cestFait": "C’est fait",
    "relier.lecture": "Lecture de ton adresse VRM…",
    "relier.passu": "Ton adresse VRM n’a pas pu être lue. Rien n’a changé.",
    "relier.ferme.titre": "Bientôt disponible",
    "relier.ferme.phrase": "Ton adresse VRM n’est pas encore ouverte.",
    "relier.messagerie.titre": "Quelle messagerie utilises-tu ?",
    "relier.messagerie.phrase": "Celle où arrivent tes e-mails Vinted.",
    "relier.autres.titre": "Une autre messagerie",
    "relier.autres.phrase": "Choisis la tienne.",
    "relier.autre": "Autre messagerie",
    "relier.inconnue": "Une autre",
    "relier.detectee": "Détectée",
    "relier.taMessagerie": "ta messagerie",
    "relier.relaisApple": "Cette adresse est un relais « Masquer mon adresse » d’Apple : choisis la messagerie de la boîte vers laquelle Apple fait suivre.",
    "relier.adresse.titre": "Ton adresse VRM",
    "relier.adresse.phrase": "{nom} fera suivre tes e-mails ici. Copie-la : tu la colleras à l’étape suivante.",
    "relier.adresse.off": "Ton adresse est désactivée : rien n’est rangé. Réactive-la dans « Réglages de l’adresse », plus bas.",
    "relier.copierAdresse": "Copier mon adresse VRM",
    "relier.copierVinted": "Copier « vinted »",
    "relier.copie": "Copié",
    "relier.copieKo": "Sélectionne-la et copie-la",
    "relier.compte.titre": "Pour quel compte ?",
    "relier.compte.boite": "Boîte de {login} :",
    "relier.ouvrir": "Ouvrir {nom}",
    "relier.verifieA": "vérifié à {heure}",
    "relier.code.attente": "Le code arrive ici, tout seul",
    "relier.code.de": "Code de {nom} · {quand}",
    "relier.code.pour": "Pour {source}. Pas ta boîte ? Ne confirme pas.",
    "relier.code.copier": "Copier le code",
    "relier.code.confirmer": "Confirmer dans {nom}",
    "relier.gmail.1.titre": "Ouvre le transfert de Gmail",
    "relier.gmail.1.phrase": "Sur un ordinateur : ⚙︎ → Voir tous les paramètres → « Transfert et POP/IMAP ».",
    "relier.gmail.2.titre": "Ajoute ton adresse VRM",
    "relier.gmail.2.phrase": "« Ajouter une adresse de transfert » → colle ton adresse VRM → Suivant → Continuer → OK.",
    "relier.gmail.3.titre": "Confirme avec le code",
    "relier.gmail.3.phrase": "Gmail envoie un code à ton adresse VRM. Il s’affiche ici tout seul : colle-le dans Gmail.",
    "relier.gmail.4.titre": "Garde une copie dans Gmail",
    "relier.gmail.4.phrase": "Coche « Transférer une copie des messages entrants », garde la copie dans Gmail, puis Enregistrer.",
    "relier.gmail.f4.titre": "Ne transfère pas toute ta boîte",
    "relier.gmail.f4.phrase": "Laisse « Désactiver le transfert » coché : seuls tes e-mails de vente et de colis partiront.",
    "relier.gmail.f5.titre": "Crée un filtre",
    "relier.gmail.f5.phrase": "Onglet « Filtres et adresses bloquées » → « Créer un filtre ».",
    "relier.gmail.f6.titre": "Colle le filtre de VRM",
    "relier.gmail.f6.phrase": "Dans le champ « De », colle le filtre, puis « Créer un filtre ».",
    "relier.gmail.f7.titre": "Envoie-les à VRM",
    "relier.gmail.f7.phrase": "Coche « Transférer à », choisis ton adresse VRM, puis « Créer un filtre ». Tes e-mails restent aussi dans Gmail.",
    "relier.copierFiltre": "Copier le filtre",
    "relier.variante.tout": "Plutôt toute ma boîte",
    "relier.variante.filtre": "Plutôt un filtre : seulement mes ventes",
    "relier.sc.filtresBloquees": "Filtres et adresses bloquées",
    "relier.sc.importerFiltres": "Importer des filtres",
    "relier.sc.creerFiltre": "Créer un filtre",
    "relier.sc.de": "De",
    "relier.sc.boiteEviter": "Ne pas afficher dans la boîte de réception",
    "relier.filtre.attente": "Filtre : en attente du premier e-mail",
    "relier.filtre.verifie": "Filtre vérifié",
    "relier.transfert.attente": "Transfert : en attente du premier e-mail",
    "relier.transfert.verifie": "Transfert vérifié",
    "relier.copier": "Copier",
    "relier.regles.faites": "{n} règles faites sur {total}",
    "relier.regles.delai": "Une règle peut mettre 15 minutes à démarrer.",
    "relier.outlook.1.titre": "Ouvre le transfert d’Outlook",
    "relier.outlook.1.phrase": "Sur outlook.com : ⚙︎ Paramètres → Courrier → Transfert.",
    "relier.outlook.2.titre": "Colle ton adresse VRM",
    "relier.outlook.2.phrase": "Active le transfert et colle ton adresse VRM.",
    "relier.outlook.3.titre": "Garde une copie",
    "relier.outlook.3.phrase": "Coche « Conserver une copie des messages transférés », puis Enregistrer.",
    "relier.icloud.1.titre": "Ouvre les règles d’iCloud",
    "relier.icloud.1.phrase": "Sur icloud.com/mail : ⚙︎ → Réglages → Règles → Ajouter une règle.",
    "relier.icloud.2.titre": "Seulement Vinted",
    "relier.icloud.2.phrase": "Si « De » contient « vinted ».",
    "relier.icloud.3.titre": "Fais suivre à VRM",
    "relier.icloud.3.phrase": "Alors « Transférer à » : colle ton adresse VRM, puis Enregistrer.",
    "relier.orange.1.titre": "Ouvre les préférences d’Orange",
    "relier.orange.1.phrase": "Mail Orange → ⚙︎ → Préférences → « Transférer mes mails ».",
    "relier.orange.2.titre": "Colle ton adresse VRM",
    "relier.orange.2.phrase": "« Envoyer une copie » : colle ton adresse VRM, puis Valider. Tes e-mails restent aussi chez Orange.",
    "relier.free.1.titre": "Ouvre les préférences de Free",
    "relier.free.1.phrase": "Webmail Free → Préférences → Mail.",
    "relier.free.2.titre": "Colle ton adresse VRM",
    "relier.free.2.phrase": "« Faire suivre » : colle ton adresse VRM, garde une copie chez Free, puis Enregistrer.",
    "relier.yahoo.1.titre": "Ouvre le transfert de Yahoo",
    "relier.yahoo.1.phrase": "Paramètres → Boîtes aux lettres → Transfert (Yahoo Mail Plus).",
    "relier.yahoo.2.titre": "Colle ton adresse VRM",
    "relier.yahoo.2.phrase": "Colle ton adresse VRM, puis « Vérifier ».",
    "relier.yahoo.3.titre": "Ouvre le lien reçu",
    "relier.yahoo.3.phrase": "Yahoo envoie un lien à ton adresse VRM : il s’affiche ici. Ouvre-le, puis Enregistrer.",
    "relier.inconnue.1.titre": "Trouve le transfert",
    "relier.inconnue.1.phrase": "Dans les réglages de ta messagerie, cherche « Transfert » ou « Faire suivre ».",
    "relier.inconnue.2.titre": "Colle ton adresse VRM",
    "relier.inconnue.2.phrase": "Colle ton adresse VRM et garde une copie chez toi.",
    "relier.inconnue.3.titre": "Un code demandé ?",
    "relier.inconnue.3.phrase": "Si ta messagerie envoie un code à ton adresse VRM, il s’affiche ici tout seul.",
    "relier.sc.exemple": "{nom} · exemple dessiné",
    "relier.sc.general": "Général",
    "relier.sc.libelles": "Libellés",
    "relier.sc.transfertGmail": "Transfert et POP/IMAP",
    "relier.sc.filtres": "Filtres",
    "relier.sc.ajouterTransfert": "Ajouter une adresse de transfert",
    "relier.sc.suivant": "Suivant",
    "relier.sc.codeConfirmation": "Code de confirmation",
    "relier.sc.valider": "Valider",
    "relier.sc.desactiver": "Désactiver le transfert",
    "relier.sc.transfererCopie": "Transférer une copie des messages entrants",
    "relier.sc.enregistrer": "Enregistrer",
    "relier.sc.disposition": "Disposition",
    "relier.sc.regles": "Règles",
    "relier.sc.transfert": "Transfert",
    "relier.sc.comptes": "Comptes",
    "relier.sc.activerTransfert": "Activer le transfert",
    "relier.sc.conserverCopie": "Conserver une copie des messages transférés",
    "relier.sc.siDe": "Si « De »",
    "relier.sc.contient": "contient",
    "relier.sc.transfererA": "Transférer à",
    "relier.sc.transfererMails": "Transférer mes mails",
    "relier.sc.envoyerCopie": "Envoyer une copie à",
    "relier.sc.mail": "Mail",
    "relier.sc.faireSuivre": "Faire suivre à",
    "relier.sc.boites": "Boîtes aux lettres",
    "relier.sc.adresseTransfert": "Adresse de transfert",
    "relier.sc.verifier": "Vérifier",
    "relier.sc.lienRecu": "Lien de vérification reçu",
    "relier.sc.tonAdresse": "ton adresse VRM",
    "relier.essai.titre": "Vérifie que ça marche",
    "relier.essai.phrase": "Envoie-toi un e-mail d’essai depuis ta boîte : VRM le guette en direct.",
    "relier.essai.objet": "Objet de l’e-mail",
    "relier.essai.copierObjet": "Copier l’objet",
    "relier.essai.envoyer": "Envoyer l’e-mail d’essai",
    "relier.essai.renvoyer": "Le renvoyer",
    "relier.essai.attente": "En attente de ton e-mail…",
    "relier.essai.long": "Pas encore reçu",
    "relier.essai.longPhrase": "Vérifie l’adresse collée dans ta messagerie, puis renvoie-le.",
    "relier.essai.passu": "Pas su pour l’instant",
    "relier.essai.verifier": "Vérifier",
    "relier.essai.nouveau": "Nouveau code",
    "relier.recu.titre": "Reçu ✓",
    "relier.recu.phrase": "Ton adresse VRM reçoit bien tes e-mails",
    "relier.recu.compte": "Les e-mails de {login} arrivent",
    "relier.recu.voir": "Voir mes e-mails",
    "relier.recu.refaire": "Refaire un essai",
    "relier.recu.autre": "Relier une autre boîte",
    "relier.reglages.titre": "Réglages de l’adresse",
    "relier.reglages.active": "Adresse active",
    "relier.reglages.offPied": "Désactivée : rien n’est rangé chez toi.",
    "relier.reglages.remplacer": "Remplacer l’adresse",
    "relier.reglages.remplacerConfirmer": "Remplacer pour de bon",
    "relier.reglages.remplacerNote": "L’ancienne adresse s’arrête tout de suite : mets la nouvelle dans ton transfert.",
    "relier.reglages.ko": "Pas enregistré. Réessaie.",
    "relier.reglages.remplacee": "Adresse remplacée. Mets la nouvelle dans ton transfert.",
    "relier.mes.fait": "Fait",
    "relier.mes.afaire": "À faire",
    "relier.mes.averifier": "À vérifier",
    "relier.mes.phrase": "Toi seul vois ceci. Ce qui manque :",
    "relier.mes.doc": "Le pas-à-pas :",
    "relier.feuille.titre": "Recevoir tes e-mails",
    "relier.feuille.termine": "Terminé",
    "relier.feuille.detail": "Tes e-mails Vinted arrivent seuls",
    "mail.reglages.titre": "Réception des e-mails",
    "mail.reglages.sous": "Aperçu, journal, adresses",
    "bm.colis": "Colis",
    "bm.venduBordereau": "Vendu · bordereau",
    "bm.achatRecu": "Achat · reçu de commande",
    "bm.vendu": "Vendu",
    "bm.venduVestiaire": "Vendu sur Vestiaire",
    "bm.argentRecu": "Argent reçu",
    "bm.offreRecue": "Offre reçue",
    "bm.message": "Message",
    "bm.favori": "Mis en favori",
    "bm.demandeVinted": "Demande de Vinted",
    "bm.information": "Information",
    "bm.pasReconnu": "Pas reconnu par VRM",
    "bm.enCours": "En cours de rangement",
    "bm.email": "E-mail",
    "bm.colisRetirer": "Colis à retirer",
    "bm.acheteurRetire": "Ton acheteur a retiré son colis",
    "bm.colisLivre": "Colis livré",
    "bm.colisRoute": "Colis en route",
    "bm.colisRenvoye": "Colis renvoyé à l’expéditeur",
    "bm.nouvellesColis": "Nouvelles d’un colis",
    "bm.bordereau": "Bordereau",
    "bm.achat": "Achat",
    "bm.colisRetireAcheteur": "Colis retiré par l’acheteur",
    "bm.remboursement": "Remboursement",
    "bm.virement": "Virement vers ta banque",
    "bm.achatLivreVerifier": "Achat livré à vérifier",
    "bm.nouvelArticle": "Nouvel article suivi",
    "bm.detailNonGarde": "détail non gardé",
    "bm.ventePasReconnue": "vente pas reconnue",
    "bm.bordereauVinted": "bordereau à prendre sur Vinted",
    "bm.bordereauPret": "bordereau prêt",
    "bm.recuCommande": "reçu de commande",
    "bm.delie": "délié par toi",
    "bm.detailPasLu": "détail pas lu",
    "bm.aFaireVinted": "à faire sur Vinted",
    "bm.aLire": "à lire",
    "bm.codePasLu": "code pas encore lu",
    "bm.aRetirer": "à retirer",
    "bm.aVerifier": "à vérifier",
    "bm.enAttente": "en attente",
    "bm.rienAFaire": "rien à faire",
    "bm.aujourdhui": "Aujourd’hui",
    "bm.hier": "Hier",
    "bm.dateNonLue": "Date non lue",
    "bm.voirColisRetirer": "Voir le colis à retirer",
    "bm.voirColis": "Voir le colis",
    "bm.voirColisEnvoyer": "Voir le colis à envoyer",
    "bm.voirAchat": "Voir l’achat",
    "bm.voirVente": "Voir la vente",
    "bm.voirVenteVestiaire": "Voir la vente Vestiaire",
    "bm.ouvrirOffres": "Ouvrir les offres dans Messages",
    "bm.code": "code {x}",
    "bm.envoyerAvantAuj": "à envoyer avant le {x} (aujourd’hui)",
    "bm.envoyerAvantDemain": "à envoyer avant le {x} (demain)",
    "bm.envoyerAvant": "à envoyer avant le {x}",
    "bm.avantAuj": "avant le {x} (aujourd’hui)",
    "bm.avantDemain": "avant le {x} (demain)",
    "bm.avant": "avant le {x}",
    "bm.delaiPasse": "délai passé ({x})",
    "bm.tuRecois": "tu reçois {x}",
    "bm.sur": "sur {x}",
    "bm.de": "de {x}",
    "bm.par": "par {x}",
    "bm.voirNum": "Voir le N°{x}",
    "bm.identColis": "colis n° {x}",
    "bm.identVente": "vente n° {x}",
    "bm.kops.paye": "Achat via Kops · payé",
    "bm.kops.encours": "Achat via Kops · en cours",
    "bm.kops.route": "Achat via Kops · en route",
    "bm.kops.retirer": "Achat via Kops · à retirer",
    "bm.kops.arrive": "Achat via Kops · arrivé",
    "bm.kops.valide": "Achat via Kops · validé",
    "bm.kops.annule": "Achat via Kops · annulé",
    "bm.kops.rembourse": "Achat via Kops · remboursé",
    "bm.kops.retour": "Achat via Kops · à renvoyer",
    "bm.kops.litige": "Achat via Kops · litige",
    "bm.kops.suspendue": "Achat via Kops · suspendu",
    "bm.kops.averifier": "Achat via Kops · à vérifier",
    "bm.identAchatKops": "achat Kops n° {x}",
    "bm.identAchat": "achat n° {x}",
    "bm.identVestiaire": "annonce Vestiaire n° {x}",
    // (4 déc., A4) « Mon adresse VRM » en un écran : adresse · Copier · Faire l’essai · état.
    "adr.simple.tonAdresse": "Ton adresse VRM",
    "adr.simple.copier": "Copier",
    "adr.simple.essai": "Faire l’essai",
    "adr.simple.refaire": "Refaire l’essai",
    "adr.simple.jamais": "Pas encore essayée",
    "adr.simple.attente": "En attente de ton e-mail d’essai",
    "adr.simple.recu": "Reçu {quand}",
    "adr.simple.pasRecu": "Pas reçu",
    "adr.simple.pasRecuQuoi": "Envoie-le à l’adresse exacte ci-dessus, puis refais l’essai. Toujours rien : relie ta boîte pas à pas.",
    "adr.simple.parcours": "Relier ma boîte, pas à pas",
    "adr.simple.ferme": "Ton adresse VRM n’est pas encore ouverte",
    "adr.simple.manque": "Il manque : {quoi}.",
    "adr.simple.manqueOuverture": "VRM doit encore ouvrir la réception des e-mails. Rien à faire de ton côté.",
    "adr.simple.pourquoi": "Les e-mails de Vinted (ventes, bordereaux, codes de retrait) envoyés à cette adresse arrivent seuls dans VRM. Fais-les suivre depuis ta messagerie (Gmail, Outlook, iCloud…) : « Relier ma boîte » montre les gestes, pas à pas. Le bouton d’essai t’ouvre un e-mail tout prêt : envoie-le, VRM le guette et dit « Reçu ✓ » quand il est arrivé. Une boîte Gmail peut aussi passer par le script Gmail de VRM, réglé à part.",
    "adr.simple.manque.domaine": "le domaine de réception, réglé sur le serveur de VRM",
    "adr.simple.manque.cloisonnement": "une base séparée pour chaque vendeur, côté VRM",
    // (13 déc., lot tuto-boite) Le tuto animé et lu à voix haute (src/TutoBoite.jsx) ; iCloud : les transporteurs.
    "tuto.voir": "Voir le tuto",
    "tuto.duree": "1 min, avec la voix",
    "tuto.titre": "Tuto · {nom}",
    "tuto.idee.titre": "Tes e-mails arrivent dans VRM",
    "tuto.idee.phrase": "Ta boîte fait suivre une copie : Vinted, colis, sites de vente.",
    "tuto.adresse.titre": "Voici ton adresse VRM",
    "tuto.adresse.phrase": "Elle est à toi. Un toucher la copie.",
    "tuto.essai.titre": "Envoie un e-mail d’essai",
    "tuto.essai.phrase": "VRM le guette et dit « Reçu » dès qu’il arrive.",
    "tuto.fin.titre": "À toi de jouer",
    "tuto.fin.phrase": "Je te guide, étape par étape.",
    "tuto.commencer": "Je commence",
    "tuto.passer": "Passer le tuto",
    "tuto.revoir": "Revoir",
    "tuto.precedent": "Précédent",
    "tuto.suivant": "Suivant",
    "tuto.pause": "Pause",
    "tuto.lire": "Lire",
    "tuto.couperSon": "Couper le son",
    "tuto.mettreSon": "Mettre le son",
    "tuto.sansVoix": "Pas de voix de qualité sur ce navigateur",
    "tuto.sansVoixCourt": "Sans voix ici : lis la légende.",
    "tuto.roue": "la roue dentée",
    "tuto.puis": "puis",
    "tuto.sc.sources": "Vinted, colis",
    "tuto.sc.taBoite": "Ta boîte",
    "tuto.sc.vrm": "Rangé tout seul",
    "tuto.sc.a": "À",
    "tuto.sc.objet": "Objet",
    "tuto.sc.envoyer": "Envoyer",
    "relier.icloud.4.titre": "Une règle par expéditeur",
    "relier.icloud.4.phrase": "Refais la même règle pour chaque mot dont tu te sers, puis coche-la.",
    "relier.mots.copier": "Copier « {mot} »",
    "mail.famille.averifier": "À vérifier",
    "mail.famille.codes": "Codes de retrait",
    "mail.famille.arrives": "Colis arrivés",
    "mail.famille.bordereaux": "Bordereaux",
    "mail.famille.ventes": "Ventes",
    "mail.famille.achats": "Achats",
    "mail.famille.colis": "Colis en route",
    "mail.famille.offres": "Offres",
    "mail.famille.gardes": "Gardés",
    "mail.famille.gardesSous": "rien à faire, rien n’est jeté"
    // (20 déc., emails-utiles) « Tout » rangé par ce que VRM a compris
  };

  // api/_lib/boite-email.js
  var TYPES = {
    // (29 déc., revue e-mails #2 #10) + les ventes et achats Leboncoin / eBay / Vestiaire lus sans gabarit : ils tombaient dans « Autres ».
    ventes: ["vente", "finalisation", "vente-vestiaire", "vente-site"],
    achats: ["achat", "achat-site", "achat-a-verifier"],
    colis: ["suivi", "bordereau"],
    offres: ["offre"]
  };
  var PRINCIPAUX = [...TYPES.ventes, ...TYPES.achats, ...TYPES.colis, ...TYPES.offres];
  var RANGS_TRI = /* @__PURE__ */ Object.freeze(["retirer", "ventes", "bordereaux", "route", "echanges", "litiges", "autres"]);
  var TYPES_ECHANGES = ["offre", "message", "favori"];
  var TYPES_RETOUR = ["bordereau-retour", "retour-demande"];
  var FAMILLES_LITIGE = /* @__PURE__ */ Object.freeze(["litige ouvert par l'acheteur", "demande d'annulation de l'acheteur", "remboursement d'un de tes achats"]);
  function rangEmail(e) {
    const t = String(e && e.type || "");
    const r = e && e.resume && typeof e.resume === "object" && !Array.isArray(e.resume) ? e.resume : {};
    if (TYPES_RETOUR.includes(t)) return "litiges";
    if (t === "suivi") return r.st === "retour" ? "litiges" : r.st === "available" && !r.sens ? "retirer" : "route";
    if (t === "bordereau") return "bordereaux";
    if (TYPES.ventes.includes(t)) return "ventes";
    if (TYPES_ECHANGES.includes(t)) return "echanges";
    return FAMILLES_LITIGE.includes(r.f) ? "litiges" : "autres";
  }

  // src/boiteEmails.js
  var dateEmail = (e) => e && (e.sourceDate || e.at) || null;
  var INVISIBLES = new RegExp("[\\u200b-\\u200f\\u00ad\\u034f\\ufeff\\u2060-\\u2064]", "g");
  var SEPARATEURS = new RegExp("[\\u2028\\u2029]", "g");
  var ESPACES = new RegExp("[ \\t\\u00a0]+", "g");
  var ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", ecirc: "ê", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", euro: "€", hellip: "…", ndash: "–", mdash: "—" };
  var entite = (m, nom) => {
    if (nom[0] === "#") {
      const n = nom[1] === "x" || nom[1] === "X" ? parseInt(nom.slice(2), 16) : parseInt(nom.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 1114112 ? String.fromCodePoint(n) : "";
    }
    const k = nom.toLowerCase();
    return Object.prototype.hasOwnProperty.call(ENTITES, k) ? ENTITES[k] : m;
  };
  var BLOCS_MORTS = /<(style|script|head|title)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi;
  var FIN_DE_BLOC = /<(?:br|\/p|\/div|\/li|\/tr|\/h\d)\b[^>]*>/gi;
  var BALISE = /<\/?[a-zA-Z][^<>]*>|<!--[\s\S]*?(?:-->|$)|<![^<>]*>/g;
  var BALISE_COUPEE = /<\/?[a-zA-Z][^<>]*$/;
  var ENTITE = /&(#x?[0-9a-fA-F]{1,6}|[a-zA-Z]{2,8});/g;
  function retirerBalises(texte) {
    let t = String(texte == null ? "" : texte);
    for (let i = 0; i < 2; i++) {
      t = t.replace(BLOCS_MORTS, " ").replace(FIN_DE_BLOC, "\n").replace(BALISE, " ").replace(BALISE_COUPEE, " ").replace(ENTITE, entite);
    }
    return t;
  }
  var enc = encodeURIComponent;
  var urlAchat = (tx) => `?tab=achats&cible=achat&tx=${enc(tx)}`;
  var IDENT_OBJ = /^[A-Za-z0-9_-]{1,40}$/;
  function objetRelie(e, delies = {}) {
    if (!e) return null;
    const l = lectureEmail(e, delies);
    const r = e.resume && typeof e.resume === "object" ? e.resume : null;
    if (!r || l.etat === "reessai") return null;
    const c = l.cible;
    if (c && c.k === "suivi" && r.t === "suivi" && r.sens !== "sortant") return { k: "retrait", url: `?tab=cat_bord&cible=retrait&suivi=${enc(c.v)}`, mot: r.st === "available" ? "Voir le colis à retirer" : "Voir le colis", ident: `colis n° ${c.v}` };
    if (c && c.k === "tx" && r.t === "bordereau") return { k: "colis", url: `?tab=cat_bord&cible=colis&tx=${enc(c.v)}`, mot: "Voir le colis à envoyer", ident: `vente n° ${c.v}` };
    if (c && c.k === "commande" && r.t === "achat-site" && IDENT_OBJ.test(String(c.v || ""))) return { k: "achat", url: `?tab=achats&cible=achat&tx=${enc(c.v)}`, mot: "Voir l’achat", ident: `commande n° ${c.v}` };
    if (c && (c.k === "commandeVente" || c.k === "annonceVente") && r.t === "vente-site" && IDENT_OBJ.test(String(c.v || ""))) {
      if (r.si === "vestiaire" && c.k === "annonceVente") return { k: "vcvente", url: `?tab=cat_ventes&cible=vcvente&vc=${enc(c.v)}`, mot: "Voir la vente Vestiaire", ident: `annonce n° ${c.v}` };
      if (r.si === "leboncoin" && c.k === "commandeVente") return { k: "vente", url: `?tab=cat_ventes&cible=lbcvente&tx=${enc(c.v)}`, mot: "Voir la vente", ident: `commande n° ${c.v}` };
      return { k: "vente", url: "?tab=cat_ventes", mot: "Ouvrir Ventes", ident: (c.k === "commandeVente" ? "commande" : "annonce") + ` n° ${c.v}` };
    }
    if (c && c.k === "tx" && r.t === "achat" && l.etat !== "delie") return { k: "achat", url: urlAchat(c.v), mot: "Voir l’achat", ident: `achat n° ${c.v}` };
    if (l.num) return { k: "num", num: l.num, mot: `Voir le N°${l.num}`, ident: `N°${l.num}` };
    return null;
  }
  function ceQueVrmAFait(e, delies = {}) {
    const l = lectureEmail(e, delies);
    return { quoi: l.quoi, fait: l.fait, etat: l.etat, raison: l.raison, geste: l.geste };
  }
  var MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function jourCourt(v) {
    const s = String(v == null ? "" : v).trim();
    if (!s) return "";
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    let j = 0, mo = 0;
    if (m) {
      j = +m[3];
      mo = +m[2];
    } else if (m = /^(\d{1,2})[/.](\d{1,2})(?:[/.]\d{2,4})?\b/.exec(s)) {
      j = +m[1];
      mo = +m[2];
    }
    return j >= 1 && j <= 31 && mo >= 1 && mo <= 12 ? `${j} ${MOIS[mo - 1]}` : s;
  }
  var prix = (m) => {
    const t = String(m == null ? "" : m).trim();
    return t ? `${t.replace(".", ",")} €` : "";
  };
  var maj2 = (s) => {
    const t = String(s || "").trim();
    return t ? t[0].toLocaleUpperCase("fr") + t.slice(1) : "";
  };
  var insecable = (s) => String(s).replace(/ /g, " ");
  var sansParenthese = (s) => String(s || "").replace(/\s*\([^)]*\)\s*/g, " ").trim();
  var ANCIENS = { suivi: "Colis", bordereau: "Vendu · bordereau", achat: "Achat · reçu de commande", vente: "Vendu", "vente-vestiaire": "Vendu sur Vestiaire", finalisation: "Argent reçu", offre: "Offre reçue", message: "Message", favori: "Mis en favori", action: "Demande de Vinted", "connu-sans-action": "Information", information: "Information", ignoré: "Pas reconnu par VRM" };
  function titreSimple(e, delies = {}) {
    const l = lectureEmail(e || {}, delies);
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    const d = (...x) => x.filter((v) => typeof v === "string" && v.trim());
    if (l.etat === "reessai") return { titre: "En cours de rangement", details: [], rien: true };
    if (!r) return { titre: ANCIENS[e && e.type] || "E-mail", details: ["détail non gardé"], rien: !!e && e.type === "connu-sans-action" };
    switch (r.t) {
      case "suivi": {
        if (r.st === "available") return { titre: "Colis à retirer", details: d(r.lieu, r.code ? `code ${insecable(codeLisible(r.code))}` : "code pas encore lu", r.lim ? `avant le ${insecable(jourCourt(r.lim))}` : "") };
        if (r.st === "delivered") return r.sens === "sortant" ? { titre: "Ton acheteur a retiré son colis", details: [], rien: true } : { titre: "Colis livré", details: [] };
        if (r.st === "transit") return { titre: "Colis en route", details: [] };
        if (r.st === "retour") return { titre: "Colis renvoyé à l’expéditeur", details: [] };
        return { titre: "Nouvelles d’un colis", details: [] };
      }
      case "bordereau": {
        if (r.av === "analyse") return { titre: "Bordereau", details: ["vente pas reconnue"] };
        const num = r.n && !r.nt ? `N°${r.n}` : "";
        return { titre: "Vendu", details: d(r.a, num, r.av === "sans-pdf" ? "bordereau à prendre sur Vinted" : "bordereau prêt") };
      }
      case "finalisation":
        return { titre: "Argent reçu", details: d(prix(r.mt), r.a) };
      case "achat":
        return { titre: "Achat", details: d("reçu de commande", r.a, prix(r.px), l.etat === "delie" ? "délié par toi" : "") };
      case "vente":
        if (r.av === "analyse") return { titre: "Vendu", details: ["détail pas lu"] };
        return { titre: "Vendu", details: d(r.a, prix(r.px), r.n ? `N°${r.n}` : "") };
      case "vente-vestiaire":
        if (r.av === "analyse") return { titre: "Vendu sur Vestiaire", details: ["détail pas lu"] };
        return { titre: "Vendu sur Vestiaire", details: d(r.a, r.mt ? `tu reçois ${prix(r.mt)}` : "", r.lim ? `à envoyer avant le ${insecable(jourCourt(r.lim))}` : "") };
      case "offre":
        return { titre: "Offre reçue", details: d(prix(r.mt), r.a ? `sur ${r.a}` : "", r.de ? `de ${r.de}` : "") };
      case "message":
        return { titre: "Message", details: d(r.de ? `de ${r.de}` : "", r.a) };
      case "favori":
        return { titre: "Mis en favori", details: d(r.a, r.de ? `par ${r.de}` : "") };
      case "action":
        return { titre: maj2(sansParenthese(r.f)) || "Demande de Vinted", details: ["à faire sur Vinted"] };
      case "connu-sans-action":
        return { titre: maj2(sansParenthese(r.f)) || "Information", details: [], rien: true };
      case "incompris":
        return { titre: "Pas reconnu par VRM", details: ["à lire"] };
      default:
        return { titre: "Information", details: [] };
    }
  }
  var cleJour = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  function motJour(t, maintenant = Date.now()) {
    if (!Number.isFinite(t)) return "Date non lue";
    const d = new Date(t), auj = new Date(maintenant), hier = new Date(maintenant);
    hier.setDate(hier.getDate() - 1);
    if (cleJour(d) === cleJour(auj)) return "Aujourd’hui";
    if (cleJour(d) === cleJour(hier)) return "Hier";
    const o = { weekday: "long", day: "numeric", month: "long" };
    if (d.getFullYear() !== auj.getFullYear()) o.year = "numeric";
    const l = (() => {
      try {
        return langueCourante();
      } catch (_) {
        return "fr";
      }
    })();
    const txt = maj2(d.toLocaleDateString(l === "fr" ? "fr-FR" : localeCourante(), o));
    return l === "fr" ? txt.replace(/ 1 /, " 1er ") : txt;
  }
  function groupesParJour(emails, maintenant = Date.now()) {
    const groupes = /* @__PURE__ */ new Map();
    for (const e of Array.isArray(emails) ? emails : []) {
      const t = Date.parse(dateEmail(e) || "");
      const cle = Number.isFinite(t) ? cleJour(new Date(t)) : "sans-date";
      if (!groupes.has(cle)) groupes.set(cle, { cle, mot: motJour(t, maintenant), emails: [] });
      groupes.get(cle).emails.push(e);
    }
    const l = [...groupes.values()];
    const sans = l.findIndex((g) => g.cle === "sans-date");
    if (sans >= 0) l.push(l.splice(sans, 1)[0]);
    return l;
  }
  function siteExpediteur(from) {
    const n = expediteurLisible(from);
    return n === "Vinted" || n === "Vinted Go" ? "vinted" : n === "Leboncoin" ? "leboncoin" : n === "eBay" ? "ebay" : n === "Vestiaire Collective" ? "vestiaire" : "";
  }
  function monogramme(nom) {
    let s = String(nom == null ? "" : nom).trim();
    if (!s || s === "Expéditeur non lu") return "?";
    if (!/\s/.test(s) && s.includes(".")) s = s.split(".")[0];
    const mots = s.split(/[\s\-_'’]+/).filter((m) => /[\p{L}\p{N}]/u.test(m));
    const lettre = (m) => (m.match(/[\p{L}\p{N}]/u) || [""])[0].toLocaleUpperCase("fr");
    return mots.slice(0, 2).map(lettre).join("") || "?";
  }
  function joursAvant(lim, maintenant = Date.now()) {
    const s = String(lim == null ? "" : lim).trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s), a, mo, j;
    if (m) {
      a = +m[1];
      mo = +m[2];
      j = +m[3];
    } else if (m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/.exec(s)) {
      j = +m[1];
      mo = +m[2];
      a = +m[3];
    } else return null;
    if (!(mo >= 1 && mo <= 12 && j >= 1 && j <= 31)) return null;
    const auj = new Date(maintenant);
    const d0 = Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate());
    return Math.round((Date.UTC(a, mo - 1, j) - d0) / 864e5);
  }
  var ECHEANCE = /^(?:à envoyer )?avant le /;
  var GESTES_MOTS = { "bordereau prêt": "bordereau", "bordereau à prendre sur Vinted": "bordereau", "à faire sur Vinted": "action", "à lire": "verifier" };
  var rang = (x) => /^(?:code |N°)/.test(x) ? 0 : /€$/.test(x) ? 1 : 2;
  var NATURE_COURTE = {
    "Virement du porte-monnaie vers ta banque": "Virement vers ta banque",
    "Achat livré, à vérifier avant la date limite": "Achat livré à vérifier",
    "Nouvel article d'un membre suivi": "Nouvel article suivi",
    "Remboursement d'un de tes achats": "Remboursement",
    "Ton acheteur a retiré son colis": "Colis retiré par l’acheteur"
  };
  function ligneEmail(e, delies = {}, maintenant = Date.now()) {
    const t = titreSimple(e, delies);
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    let geste = null;
    const garde = [];
    for (const x of t.details) {
      if (ECHEANCE.test(x) && r && r.lim) {
        const n = joursAvant(r.lim, maintenant);
        const k = r.t === "vente-vestiaire" ? "envoi" : "retrait";
        const date = insecable(jourCourt(r.lim));
        const quand = n === 0 ? " (aujourd’hui)" : n === 1 ? " (demain)" : "";
        geste = n != null && n < 0 ? { k, mot: `délai passé (${date})`, proche: false, passe: true } : { k, mot: `${k === "envoi" ? "à envoyer " : ""}avant le ${date}${quand}`, proche: n === 0 || n === 1, passe: false };
        continue;
      }
      if (GESTES_MOTS[x]) {
        geste = geste || { k: GESTES_MOTS[x], mot: x, proche: false, passe: false };
        continue;
      }
      if (x === "reçu de commande") continue;
      garde.push(x);
    }
    if (!geste && r && r.t === "suivi" && r.st === "available" && r.sens !== "sortant") geste = { k: "retrait", mot: "à retirer", proche: false, passe: false };
    if (e && e.etat && e.etat !== "integre" && e.etat !== "reessai" && !(e.etat === "a-verifier" && arriveeAchatVinted(e))) geste = { k: "verifier", mot: e.etat === "erreur" ? "en attente" : "à vérifier", proche: false, passe: false };
    const essentiel = garde.map((x, i) => [rang(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
    return { titre: NATURE_COURTE[t.titre] || t.titre, essentiel, geste, rien: !!t.rien && !geste };
  }
  var gesteAmbre = (g) => !!(g && !g.passe && (g.proche || g.k === "verifier"));
  var PETITS = /* @__PURE__ */ new Set(["de", "du", "des", "la", "le", "les", "et", "à", "au", "aux", "en", "sur", "sous", "d", "l"]);
  var VOIE = /^(?:\d|rue\b|avenue\b|av\.?\s|bd\b|boulevard\b|place\b|chemin\b|all[ée]e\b|route\b|quai\b|impasse\b|cours\b|rond[- ]point\b|zone\b|za\b|zi\b|centre commercial\b|lieu[- ]dit\b)/i;
  function casse(s) {
    const t = String(s || "").trim();
    if (!t || /[a-zà-ÿ]/.test(t)) return t;
    const bas = t.toLocaleLowerCase("fr");
    return bas.replace(/(^|[\s\-'’/(])([\p{L}])([\p{L}]*)/gu, (m, a, l, reste, i) => a + (i > 0 && PETITS.has(l + reste) ? l : l.toLocaleUpperCase("fr")) + reste);
  }
  function lieuLisible(lieu) {
    const s = String(lieu == null ? "" : lieu).replace(/\s+/g, " ").trim();
    if (!s) return null;
    const segs = s.split(",").map((x) => x.trim()).filter(Boolean);
    let i = segs.findIndex((x, k) => k > 0 && VOIE.test(x));
    if (i < 0) i = segs.length;
    const vus = /* @__PURE__ */ new Set(), noms = [];
    for (const x of segs.slice(0, i)) {
      const k = x.toLocaleLowerCase("fr");
      if (!vus.has(k)) {
        vus.add(k);
        noms.push(casse(x));
      }
    }
    return { nom: noms.join(" · ") || casse(segs[0]), adresse: segs.slice(i).map(casse).join(", ") };
  }
  function limiteLue(lim, maintenant = Date.now()) {
    const s = String(lim == null ? "" : lim).trim();
    if (!s) return null;
    const n = joursAvant(s, maintenant);
    const date = jourCourt(s);
    const mot = n == null ? "" : n < 0 ? "délai passé" : n === 0 ? "aujourd’hui" : n === 1 ? "demain" : `dans ${n} j`;
    return { date, jours: n, mot, proche: n === 0 || n === 1, passe: n != null && n < 0 };
  }
  function carteHeros(e, delies = {}, maintenant = Date.now()) {
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    const t = titreSimple(e || {}, delies);
    const base = { titre: t.titre, genre: "info" };
    if (!r || t.titre === "En cours de rangement") return base;
    const prixLu = (m) => {
      const x = String(m == null ? "" : m).trim();
      return x ? `${x.replace(".", ",")} €` : "";
    };
    const num = r.n && !r.nt ? String(r.n) : "";
    const tr2 = r.tr && r.tr !== "autre" ? String(r.tr) : "";
    switch (r.t) {
      case "suivi":
        if (r.st === "available" && r.sens !== "sortant") return { ...base, genre: "retrait", code: codeSurLigne(e), lieu: lieuLisible(r.lieu), limite: limiteLue(r.lim, maintenant), transporteur: tr2 };
        return { ...base, genre: "colis", transporteur: tr2 };
      case "bordereau":
        return r.av === "analyse" ? base : { ...base, genre: "bordereau", article: r.a || "", num };
      case "vente":
        return r.av === "analyse" ? base : { ...base, genre: "vente", montant: prixLu(r.px), montantMot: r.px ? "vendu" : "", article: r.a || "", num };
      case "vente-vestiaire":
        return r.av === "analyse" ? base : { ...base, genre: "vente", montant: prixLu(r.mt), montantMot: r.mt ? "tu reçois" : "", article: r.a || "", limite: limiteLue(r.lim, maintenant) };
      case "offre":
        return { ...base, genre: "offre", montant: prixLu(r.mt), montantMot: r.mt ? "proposé" : "", article: r.a || "" };
      case "achat":
        return { ...base, genre: "achat", montant: prixLu(r.px), montantMot: r.px ? "payé" : "", article: r.a || "" };
      case "finalisation":
        return { ...base, genre: "argent", montant: prixLu(r.mt), montantMot: r.mt ? "versé sur ton porte-monnaie" : "", article: r.a || "" };
      case "favori":
      case "message":
        return { ...base, article: r.a || "" };
      default:
        return base;
    }
  }
  var IDENT = /^[A-Za-z0-9_-]{1,40}$/;
  var MOT_ACHAT_KOPS = /* @__PURE__ */ Object.freeze(Object.fromEntries(Object.entries(emailsMail_default).filter(([k, v]) => k.startsWith("bm.kops.") && typeof v === "string" && v).map(([k, v]) => [k.slice(8), v])));
  var identAchatKops = (tx) => String(emailsMail_default["bm.identAchatKops"] || "").replace("{x}", tx);
  function gestesEmail(e, delies = {}) {
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    const o = objetRelie(e, delies);
    const l = [];
    if (o) l.push({ ...o, principal: true });
    if (r && r.t === "bordereau" && r.av !== "analyse" && IDENT.test(String(r.tx || ""))) l.push({ k: "vente", url: `?tab=cat_ventes&cible=vente&tx=${encodeURIComponent(r.tx)}`, mot: "Voir la vente", ident: `vente n° ${r.tx}` });
    if (r && r.t === "vente-vestiaire" && r.av !== "analyse" && IDENT.test(String(r.p || ""))) l.push({ k: "vcvente", url: `?tab=cat_ventes&cible=vcvente&vc=${encodeURIComponent(r.p)}`, mot: "Voir la vente Vestiaire", ident: `annonce Vestiaire n° ${r.p}` });
    if (r && r.t === "offre") l.push({ k: "offres", url: "?tab=cat_msg&cible=offres", mot: "Ouvrir les offres dans Messages", ident: "" });
    const ak = e && e.achatOutil && e.achatOutil.via === "kops" && /^\d{5,20}$/.test(String(e.achatOutil.tx || "")) && MOT_ACHAT_KOPS[e.achatOutil.etat] ? e.achatOutil : null;
    if (ak) {
      const g = { k: "achatkops", tx: String(ak.tx), etat: ak.etat, url: urlAchat(ak.tx), mot: MOT_ACHAT_KOPS[ak.etat], ident: identAchatKops(String(ak.tx)) };
      const i = l.findIndex((x) => x.k === "achat");
      if (i >= 0) l[i] = { ...g, principal: l[i].principal };
      else l.push(g);
    }
    if (l.length && !l.some((x) => x.principal)) l[0] = { ...l[0], principal: true };
    return l;
  }
  var PIED = /^(?:Cet e-mail t['’]a été envoyé par|Cet e-mail vous a été envoyé|Vous pouvez consulter toutes les informations relatives|Si tu ne souhaites plus recevoir|Nous sommes tenus de t['’]envoyer|Vous recevez cet e-mail|Pour vous désabonner|MONDIAL RELAY, \d|SASU au capital|TRANSPORTEUR INVENTÉ)/i;
  var IMAGE = /\[image:[^\]]*\]/gi;
  var TETE = /^E-mail Vinted$/i;
  var PUCE = /^(?:[-•–]\s+|(\d{1,2})[.)]\s+)/;
  var LIEN = /\bhttps?:\/\/[^\s<>()"'\]]+[^\s<>()"'\].,;:!?»)]/g;
  function morceaux(ligne) {
    const parts = [];
    const pousse = (t, o = {}) => {
      if (!t) return;
      LIEN.lastIndex = 0;
      let m2, k2 = 0;
      while (m2 = LIEN.exec(t)) {
        if (m2.index > k2) parts.push({ t: t.slice(k2, m2.index), ...o });
        let d = "";
        try {
          const u = new URL(m2[0]);
          d = /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, "") : "";
        } catch (_) {
        }
        parts.push(d ? { t: d, lien: m2[0], ...o } : { t: m2[0], ...o });
        k2 = m2.index + m2[0].length;
      }
      if (k2 < t.length) parts.push({ t: t.slice(k2), ...o });
    };
    const re = /\*{1,2}([^*\n]*[^*\s\n][^*\n]*?)\s*\*{1,2}/g;
    let m, k = 0;
    while (m = re.exec(ligne)) {
      if (m.index > k) pousse(ligne.slice(k, m.index));
      pousse(m[1].trim(), { gras: true });
      k = m.index + m[0].length;
    }
    if (k < ligne.length) pousse(ligne.slice(k));
    return parts.map((p) => ({ ...p, t: p.t.replace(/\*+/g, "").replace(/\s+/g, " ") })).filter((p) => p.t.trim() || p.lien);
  }
  function lireCorps(texte) {
    if (typeof texte !== "string") return null;
    const t = retirerBalises(texte).replace(INVISIBLES, "").replace(SEPARATEURS, "\n").replace(/\r/g, "").replace(IMAGE, " ").replace(/\*{3,}(?=\d)/g, "•••• ");
    const jointes = [];
    for (const brut of t.split("\n")) {
      const n = jointes.length;
      if (n && /[ \t]$/.test(jointes[n - 1]) && jointes[n - 1].trim() && brut.trim() && !PUCE.test(brut.trim()) && (jointes[n - 1].trim().length >= 55 || /^[a-zà-ÿ]/.test(brut.trim()))) jointes[n - 1] = jointes[n - 1].replace(/[ \t]+$/, " ") + brut.replace(/^[ \t]+/, "");
      else jointes.push(brut);
    }
    const paras = [];
    for (const p of jointes.join("\n").split(/\n\s*\n/)) {
      const x = p.split("\n").map((l) => l.replace(/[ \t ]+/g, " ").trim()).filter((l) => l && !/^[.·•\-–—]$/.test(l) && !(TETE.test(l) && !paras.length));
      if (!x.length) continue;
      const prec = paras[paras.length - 1];
      if (prec && /^[a-zà-ÿ]/.test(x[0]) && !/[.!?:»)…]$/.test(prec[prec.length - 1])) {
        prec[prec.length - 1] += " " + x[0];
        prec.push(...x.slice(1));
      } else paras.push(x);
    }
    const blocs = [], pied = [];
    let dansPied = false;
    for (const p of paras) {
      p.forEach((l, i) => {
        if (TETE.test(l) && !blocs.length) return;
        if (!dansPied && PIED.test(l)) dansPied = true;
        if (dansPied) {
          pied.push(l);
          return;
        }
        const puce = PUCE.exec(l);
        const corps = puce ? l.slice(puce[0].length) : l;
        const capitale = l.length <= 32 && !/[a-zà-ÿ\d]/.test(l) && /[A-ZÀ-Ý]{3}/.test(l);
        const precE = blocs.length && blocs[blocs.length - 1].k === "etiquette";
        const k = puce ? "li" : /^Vinted te transfère cet e-mail/i.test(l) ? "note" : capitale && !precE ? "etiquette" : "p";
        const parts = morceaux(corps);
        if (parts.length) blocs.push({ k, ...puce && puce[1] ? { n: Number(puce[1]) } : {}, parts, fin: i === p.length - 1 });
      });
    }
    return { blocs, pied: pied.join(" ").replace(/\s+([.,])/g, "$1").replace(/\s{2,}/g, " ").trim() };
  }
  function codeSurLigne(e) {
    const r = e && e.resume && typeof e.resume === "object" ? e.resume : null;
    return r && r.t === "suivi" && r.st === "available" && r.sens !== "sortant" && typeof r.code === "string" && r.code.trim() ? codeLisible(r.code) : "";
  }
  function adresseLisible(from) {
    const f = String(from || "");
    const m = /\(([^\s()@]+@[^\s()]+?)\.[a-z0-9]{8,}\.[a-z0-9]{6,}\)/i.exec(f);
    if (m) return m[1];
    return (f.match(/[^\s<>"'()]+@[^\s<>"'()]+/) || [""])[0];
  }
  var MOTS_FIXES = {
    "Colis": "bm.colis",
    "Vendu · bordereau": "bm.venduBordereau",
    "Achat · reçu de commande": "bm.achatRecu",
    "Vendu": "bm.vendu",
    "Vendu sur Vestiaire": "bm.venduVestiaire",
    "Argent reçu": "bm.argentRecu",
    "Offre reçue": "bm.offreRecue",
    "Message": "bm.message",
    "Mis en favori": "bm.favori",
    "Demande de Vinted": "bm.demandeVinted",
    "Information": "bm.information",
    "Pas reconnu par VRM": "bm.pasReconnu",
    "En cours de rangement": "bm.enCours",
    "E-mail": "bm.email",
    "Colis à retirer": "bm.colisRetirer",
    "Ton acheteur a retiré son colis": "bm.acheteurRetire",
    "Colis livré": "bm.colisLivre",
    "Colis en route": "bm.colisRoute",
    "Colis renvoyé à l’expéditeur": "bm.colisRenvoye",
    "Nouvelles d’un colis": "bm.nouvellesColis",
    "Bordereau": "bm.bordereau",
    "Achat": "bm.achat",
    "Colis retiré par l’acheteur": "bm.colisRetireAcheteur",
    "Remboursement": "bm.remboursement",
    "Virement vers ta banque": "bm.virement",
    "Achat livré à vérifier": "bm.achatLivreVerifier",
    "Nouvel article suivi": "bm.nouvelArticle",
    "détail non gardé": "bm.detailNonGarde",
    "vente pas reconnue": "bm.ventePasReconnue",
    "bordereau à prendre sur Vinted": "bm.bordereauVinted",
    "bordereau prêt": "bm.bordereauPret",
    "reçu de commande": "bm.recuCommande",
    "délié par toi": "bm.delie",
    "détail pas lu": "bm.detailPasLu",
    "à faire sur Vinted": "bm.aFaireVinted",
    "à lire": "bm.aLire",
    "code pas encore lu": "bm.codePasLu",
    "à retirer": "bm.aRetirer",
    "à vérifier": "bm.aVerifier",
    "en attente": "bm.enAttente",
    "rien à faire": "bm.rienAFaire",
    "Aujourd’hui": "bm.aujourdhui",
    "Hier": "bm.hier",
    "Date non lue": "bm.dateNonLue",
    "Voir le colis à retirer": "bm.voirColisRetirer",
    "Voir le colis": "bm.voirColis",
    "Voir le colis à envoyer": "bm.voirColisEnvoyer",
    ...Object.fromEntries(Object.entries(MOT_ACHAT_KOPS).map(([k, v]) => [v, "bm.kops." + k])),
    "Voir l’achat": "bm.voirAchat",
    "Voir la vente": "bm.voirVente",
    "Voir la vente Vestiaire": "bm.voirVenteVestiaire",
    "Ouvrir les offres dans Messages": "bm.ouvrirOffres",
    "Ouvrir Ventes": "bm.ouvrirVentes"
    // (29 déc., revue e-mails #2)
  };
  var FORMES = [
    [/^code (.+)$/, "bm.code"],
    [/^à envoyer avant le (.+?) \(aujourd’hui\)$/, "bm.envoyerAvantAuj"],
    [/^à envoyer avant le (.+?) \(demain\)$/, "bm.envoyerAvantDemain"],
    [/^à envoyer avant le (.+)$/, "bm.envoyerAvant"],
    [/^avant le (.+?) \(aujourd’hui\)$/, "bm.avantAuj"],
    [/^avant le (.+?) \(demain\)$/, "bm.avantDemain"],
    [/^avant le (.+)$/, "bm.avant"],
    [/^délai passé \((.+)\)$/, "bm.delaiPasse"],
    [/^tu reçois (.+)$/, "bm.tuRecois"],
    [/^sur (.+)$/, "bm.sur"],
    [/^de (.+)$/, "bm.de"],
    [/^par (.+)$/, "bm.par"],
    [/^Voir le N°(.+)$/, "bm.voirNum"],
    [/^colis n° (.+)$/, "bm.identColis"],
    [/^vente n° (.+)$/, "bm.identVente"],
    [/^commande n° (.+)$/, "bm.identCommande"],
    [/^annonce n° (.+)$/, "bm.identAnnonce"],
    // (29 déc., revue e-mails #2 #10)
    [/^achat Kops n° (.+)$/, "bm.identAchatKops"],
    [/^achat n° (.+)$/, "bm.identAchat"],
    [/^annonce Vestiaire n° (.+)$/, "bm.identVestiaire"]
  ];
  function enClair(mot) {
    const s = String(mot == null ? "" : mot);
    if (MOTS_FIXES[s]) return tr(MOTS_FIXES[s]);
    for (const [re, cle] of FORMES) {
      const m = re.exec(s);
      if (m) return tr(cle, { x: m[1] });
    }
    return s;
  }

  // src/relierBoite.js
  var SUIVI = "suivi, colis disponibles";
  var DISPONIBLE = "Votre colis est disponible";
  var EN_RELAIS = "Votre colis est en point relais";
  var ARRIVE = "Votre colis est arrivé";
  var EXPEDITEURS = [
    { id: "vinted", nom: "Vinted", mot: "vinted", domaines: ["vinted.fr", "vinted.com"], sujet: "Ton article a été vendu", quoi: "ventes, bordereaux, reçus d’achat, offres" },
    { id: "vintedgo", nom: "Vinted Go", mot: "vintedgo", domaines: ["vintedgo.com"], sujet: "Ton colis t’attend au casier", quoi: "codes de retrait des casiers" },
    { id: "mondialrelay", nom: "Mondial Relay", mot: "mondialrelay", domaines: ["mondialrelay.fr", "mondialrelay.com"], sujet: DISPONIBLE, quoi: "colis arrivés, codes de retrait" },
    { id: "chronopost", nom: "Chronopost", mot: "chronopost", domaines: ["chronopost.fr"], sujet: EN_RELAIS, quoi: SUIVI },
    { id: "relaiscolis", nom: "Relais Colis", mot: "relaiscolis", domaines: ["relaiscolis.com"], sujet: ARRIVE, quoi: "colis disponibles" },
    { id: "leboncoin", nom: "Leboncoin", mot: "leboncoin", domaines: ["leboncoin.fr"], sujet: "Votre annonce a trouvé preneur", quoi: "ventes et messages Leboncoin" },
    { id: "ebay", nom: "eBay", mot: "ebay", domaines: ["ebay.fr", "ebay.com"], sujet: "Votre objet est vendu", quoi: "ventes et offres eBay" },
    { id: "vestiaire", nom: "Vestiaire Collective", mot: "vestiairecollective", domaines: ["vestiairecollective.com"], sujet: "Félicitations, votre article est vendu", quoi: "ventes Vestiaire" },
    // (26 déc., filtre Gmail par défaut) Les autres transporteurs que la réception sait classer (api/_lib/expediteur-authentifie.js). `filtre` :
    // ce que Gmail cherche — un DOMAINE quand le mot seul prendrait du courrier personnel (laposte.net est une messagerie grand public).
    { id: "colissimo", nom: "Colissimo, La Poste", mot: "colissimo", filtre: ["colissimo", "laposte.fr"], domaines: ["colissimo.fr", "laposte.fr"], sujet: DISPONIBLE, quoi: SUIVI },
    { id: "dpd", nom: "DPD", mot: "dpd", filtre: ["dpd.fr", "dpd.com", "dpdgroup.com"], domaines: ["dpd.fr", "dpd.com", "dpdgroup.com"], sujet: EN_RELAIS, quoi: SUIVI },
    { id: "gls", nom: "GLS", mot: "gls", filtre: ["gls-france.com", "gls-group.eu", "gls-group.com"], domaines: ["gls-france.com", "gls-group.eu", "gls-group.com"], sujet: ARRIVE, quoi: SUIVI },
    { id: "ups", nom: "UPS", mot: "ups", filtre: ["ups.com"], domaines: ["ups.com"], sujet: DISPONIBLE, quoi: SUIVI }
  ];
  var MESSAGERIES = [
    {
      id: "gmail",
      nom: "Gmail",
      famille: "Google",
      regle: "filtre",
      etapes: [
        { scene: "reglages", titre: "Ouvre les paramètres", geste: "Sur ordinateur, dans Gmail : la roue en haut à droite → « Voir tous les paramètres »." },
        { scene: "adresse", titre: "Ajoute l’adresse de VRM", geste: "Onglet « Transfert et POP/IMAP » → « Ajouter une adresse de transfert » → colle l’adresse de VRM." },
        { scene: "code", titre: "Valide le transfert", geste: "Gmail envoie un code de validation à la boîte de VRM : VRM te le rend dans Paramètres → Comptes et sites → Ma boîte e-mail, une fois ton adresse confirmée. Tape-le à côté de « Valider »." },
        { scene: "filtre", titre: "Crée le filtre", geste: "Dans la barre de recherche : l’icône des options → champ « De » : colle la règle ci-dessous → « Créer un filtre » → coche « Transférer à » l’adresse de VRM." },
        { scene: "flux", titre: "C’est en place", geste: "Le prochain e-mail d’un de ces expéditeurs part aussi vers VRM. Ton courrier personnel, lui, ne part pas." }
      ]
    },
    {
      id: "icloud",
      nom: "iCloud Mail",
      famille: "Apple",
      regle: "regles",
      etapes: [
        { scene: "reglages", titre: "Ouvre les réglages", geste: "Sur icloud.com/mail (ordinateur) : la roue → « Réglages » → « Règles »." },
        { scene: "adresse", titre: "Ajoute une règle", geste: "« Ajouter une règle » → « Si un message est de » → l’expéditeur (un par règle)." },
        { scene: "filtre", titre: "Fais-la suivre à VRM", geste: "« Alors » → « Transférer à » → colle l’adresse de VRM. Recommence pour chaque expéditeur de la liste." },
        { scene: "code", titre: "Garde une copie", geste: "Laisse les e-mails aussi dans ta boîte : le transfert envoie une copie, rien n’est déplacé." },
        { scene: "flux", titre: "C’est en place", geste: "Le prochain e-mail d’un de ces expéditeurs part aussi vers VRM." }
      ]
    },
    {
      id: "outlook",
      nom: "Outlook / Hotmail",
      famille: "Microsoft",
      regle: "regles",
      etapes: [
        { scene: "reglages", titre: "Ouvre les paramètres", geste: "Sur outlook.com : la roue → « Courrier » → « Règles »." },
        { scene: "adresse", titre: "Ajoute une règle", geste: "« Ajouter une nouvelle règle » → condition « De » → l’expéditeur." },
        { scene: "filtre", titre: "Fais-la suivre à VRM", geste: "Action « Transférer à » → colle l’adresse de VRM → « Enregistrer ». Ajoute les autres expéditeurs à la même condition." },
        { scene: "code", titre: "Si Outlook bloque", geste: "Certains comptes Outlook refusent le transfert automatique. Si, après le prochain e-mail de Vinted, rien n’apparaît dans la boîte de réception de VRM, c’est qu’Outlook l’a bloqué." },
        { scene: "flux", titre: "C’est en place", geste: "Le prochain e-mail d’un de ces expéditeurs part aussi vers VRM." }
      ]
    },
    {
      id: "fai",
      nom: "Orange, SFR, Free",
      famille: "Fournisseur d’accès",
      regle: "regles",
      etapes: [
        { scene: "reglages", titre: "Ouvre les préférences", geste: "Dans le webmail de ton fournisseur, cherche « Préférences », « Paramètres » ou « Réglages »." },
        { scene: "adresse", titre: "Trouve les filtres", geste: "Le menu s’appelle selon la version « Filtres », « Règles » ou « Règles de tri » (parfois « Messages » → « Filtres »)." },
        { scene: "filtre", titre: "Crée la règle", geste: "Condition « Expéditeur contient » → l’expéditeur ; action « Rediriger » ou « Transférer » vers l’adresse de VRM." },
        { scene: "code", titre: "Garde une copie", geste: "Choisis l’option qui garde aussi le message dans ta boîte, si elle existe." },
        { scene: "flux", titre: "C’est en place", geste: "Les menus changent d’une version à l’autre : si un nom ne correspond pas, cherche « filtre », « règle » ou « transfert »." }
      ]
    },
    // (6 nov., onglets C) Yahoo : le transfert automatique est réservé à Yahoo Mail Plus
    // (payant) depuis le 15 janv. 2021, et il fait suivre TOUTE la boîte, sans filtre
    // (help.yahoo.com/kb/SLN35503.html, SLN36684.html). On le DIT, avec le geste gratuit.
    {
      id: "yahoo",
      nom: "Yahoo Mail",
      famille: "Yahoo",
      regle: "transfert",
      etapes: [
        { scene: "reglages", titre: "Le transfert de Yahoo est payant", geste: "Yahoo ne fait suivre les e-mails qu’avec Yahoo Mail Plus, et il envoie alors TOUTE la boîte (pas seulement Vinted)." },
        { scene: "flux", titre: "Le plus simple, gratuit", geste: "Dans les paramètres du compte Vinted, remplace l’adresse e-mail par celle d’une boîte déjà reliée à VRM (Gmail ou iCloud)." },
        { scene: "adresse", titre: "Avec Yahoo Mail Plus", geste: "Sur ordinateur, dans Yahoo Mail : la roue → « Plus de paramètres » → « Boîtes aux lettres » → ta boîte → « Transfert » → colle l’adresse de VRM." },
        { scene: "code", titre: "Vérifie le transfert", geste: "Yahoo envoie un lien de vérification à l’adresse de VRM. Si l’option « Transfert » n’apparaît pas, elle n’est pas disponible pour ton compte." }
      ]
    },
    // (6 nov., onglets C) L'adresse « Masquer mon adresse » d'Apple (…@privaterelay.appleid.com) :
    // ce n'est pas une boîte, c'est un relais. Apple fait suivre ses e-mails vers UNE boîte
    // (« Transférer à ») ; il suffit que ce soit une boîte déjà reliée à VRM. Sources :
    // support.apple.com/102571 (Se connecter avec Apple : « Transférer à », transfert par
    // développeur) et support.apple.com/102548 (Masquer mon adresse e-mail, iCloud+).
    // Mesuré le 6 nov. : les trois comptes Vinted sans aucun e-mail utilisent ce relais.
    {
      id: "relais-apple",
      nom: "Masquer mon adresse (Apple)",
      famille: "Adresse relais d’Apple",
      regle: "relais",
      etapes: [
        { scene: "reglages", titre: "Ouvre « Masquer mon adresse »", geste: "Sur l’iPhone : Réglages → ton nom → iCloud → « Masquer mon adresse e-mail »." },
        { scene: "adresse", titre: "Choisis où Apple fait suivre", geste: "« Transférer à » → choisis une boîte qui arrive DÉJÀ à VRM. Seules les adresses de ton compte Apple sont proposées." },
        { scene: "code", titre: "Le transfert doit être activé pour Vinted", geste: "Réglages → ton nom → Connexion et sécurité → « Se connecter avec Apple » → Vinted : le transfert des e-mails doit être activé." },
        { scene: "flux", titre: "C’est en place", geste: "Le prochain e-mail de Vinted pour ce compte arrive dans cette boîte, qui le fait suivre à VRM." }
      ]
    },
    {
      id: "autre",
      nom: "Autre messagerie",
      famille: "Toutes les autres",
      regle: "regles",
      etapes: [
        { scene: "reglages", titre: "Ouvre les paramètres", geste: "Cherche « Paramètres », « Préférences » ou la roue." },
        { scene: "adresse", titre: "Trouve « Filtres » ou « Règles »", geste: "Le nom change d’une messagerie à l’autre ; « transfert » marche aussi dans la recherche des paramètres." },
        { scene: "filtre", titre: "Crée la règle", geste: "Condition sur l’expéditeur, action « Transférer » vers l’adresse de VRM." },
        { scene: "code", titre: "Valide si on te le demande", geste: "Si ta messagerie envoie un code à VRM, VRM te le rend dans Paramètres → Comptes et sites → Ma boîte e-mail (une fois ton adresse confirmée)." },
        { scene: "flux", titre: "C’est en place", geste: "Le prochain e-mail d’un de ces expéditeurs part aussi vers VRM." }
      ]
    }
  ];
  function regleFiltre(messagerie, ids) {
    const choisis = EXPEDITEURS.filter((x) => (ids || []).includes(x.id));
    if (!choisis.length) return { lignes: [], texte: "" };
    const m = MESSAGERIES.find((x) => x.id === messagerie) || MESSAGERIES[MESSAGERIES.length - 1];
    if (m.regle === "transfert" || m.regle === "relais") return { lignes: [], texte: "" };
    if (m.regle === "filtre") {
      const texte = choisis.flatMap((x) => x.filtre || [x.mot]).join(" OR ");
      return { lignes: [texte], texte };
    }
    const lignes = choisis.map((x) => `L’expéditeur contient « ${x.mot} »`);
    return { lignes, texte: choisis.map((x) => x.mot).join("\n") };
  }
  var FILTRE_VENTE = regleFiltre("gmail", EXPEDITEURS.map((x) => x.id)).texte;
  function dansLeFiltre(de) {
    const a = (String(de || "").match(/[^\s<>"'()]+@[^\s<>"'()]+/) || [""])[0].toLowerCase().replace(/_at_/g, "@").replace(/_/g, ".");
    const mots = (s) => " " + s.split(/[^a-z0-9]+/).filter(Boolean).join(" ") + " ", d = a.indexOf("@") < 0 ? "" : mots(a.slice(a.indexOf("@") + 1));
    return !!d && FILTRE_VENTE.split(" OR ").some((x) => d.includes(mots(x)));
  }

  // src/adresseReception.js
  var codeAMontrer = (d, maintenant = Date.now()) => !!(d && d.code && (d.code.code || d.code.lien) && maintenant - Date.parse(d.code.recuLe || "") < 3 * 864e5);
  var NOM_FOURNISSEUR = { gmail: "Gmail", yahoo: "Yahoo", outlook: "Outlook" };
  var FOURNISSEURS = [
    {
      id: "gmail",
      nom: "Gmail",
      lettre: "G",
      lien: "https://mail.google.com/mail/u/0/#settings/fwdandpop",
      lienMot: "Ouvrir Gmail",
      pas: [
        { t: "Sur ordinateur, ouvre « Transfert et POP/IMAP ».", geste: "ouvrir" },
        { t: "« Ajouter une adresse de transfert » : colle ton adresse VRM.", geste: "copier" },
        { t: "Valide avec le code, puis « Transférer une copie ».", geste: "code" }
      ],
      filtre: true
    },
    {
      id: "icloud",
      nom: "iCloud Mail",
      lettre: "i",
      lien: "https://www.icloud.com/mail/",
      lienMot: "Ouvrir iCloud Mail",
      pas: [
        { t: "Sur icloud.com : ⚙︎ → Réglages → Règles.", geste: "ouvrir" },
        { t: "Nouvelle règle : « De » contient « vinted ».", geste: "vinted" },
        { t: "Alors « Transférer à » : colle ton adresse VRM.", geste: "copier" }
      ]
    },
    {
      id: "outlook",
      nom: "Outlook",
      lettre: "O",
      lien: "https://outlook.live.com/mail/0/options/mail/forwarding",
      lienMot: "Ouvrir Outlook",
      pas: [
        { t: "Sur outlook.com, ouvre Courrier → Transfert.", geste: "ouvrir" },
        { t: "Active le transfert et colle ton adresse VRM.", geste: "copier" },
        { t: "Coche « Conserver une copie », puis Enregistrer.", geste: "code" }
      ]
    },
    {
      id: "orange",
      nom: "Orange",
      lettre: "O",
      lien: "https://mail.orange.fr/",
      lienMot: "Ouvrir Mail Orange",
      pas: [
        { t: "Mail Orange → ⚙︎ → Préférences → « Transférer mes mails ».", geste: "ouvrir" },
        { t: "« Envoyer une copie » : colle ton adresse VRM.", geste: "copier" },
        { t: "Valide. Tes e-mails restent aussi chez Orange.", geste: "" }
      ]
    },
    {
      id: "free",
      nom: "Free",
      lettre: "F",
      lien: "https://zimbra.free.fr/",
      lienMot: "Ouvrir le webmail Free",
      pas: [
        { t: "Webmail Free → Préférences → Mail.", geste: "ouvrir" },
        { t: "« Faire suivre » : colle ton adresse VRM.", geste: "copier" },
        { t: "Garde une copie chez Free, puis Enregistrer.", geste: "" }
      ]
    },
    {
      id: "yahoo",
      nom: "Yahoo",
      lettre: "Y",
      lien: "https://mail.yahoo.com/",
      lienMot: "Ouvrir Yahoo Mail",
      pas: [
        { t: "Paramètres → Boîtes aux lettres → Transfert (Yahoo Mail Plus).", geste: "ouvrir" },
        { t: "Colle ton adresse VRM, puis « Vérifier ».", geste: "copier" },
        { t: "Ouvre le lien reçu, puis Enregistrer.", geste: "code" }
      ]
    },
    {
      id: "autre",
      nom: "Autre messagerie",
      lettre: "@",
      lien: "",
      lienMot: "",
      pas: [
        { t: "Dans tes réglages, cherche « Transfert » ou « Faire suivre ».", geste: "" },
        { t: "Colle ton adresse VRM, garde une copie chez toi.", geste: "copier" },
        { t: "Un code demandé ? Il s’affiche ici.", geste: "code" }
      ]
    }
  ];
  var HOTES_CONFIRMATION = {
    gmail: /^(?:mail-settings\.google\.com|mail\.google\.com|isolated\.mail\.google\.com)$/,
    yahoo: /(?:^|\.)(?:yahoo\.com|yahoo\.net)$/,
    outlook: /(?:^|\.)(?:live\.com|outlook\.com|microsoft\.com|office\.com)$/
  };
  function lienConfirmationSur(code) {
    if (!code || !code.lien) return "";
    try {
      const u = new URL(code.lien);
      const re = HOTES_CONFIRMATION[code.fournisseur];
      return u.protocol === "https:" && re && re.test(u.hostname) ? u.href : "";
    } catch (_) {
      return "";
    }
  }
  var ALPHABET_ESSAI = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  function nouveauCodeEssai(aleas) {
    const n = ALPHABET_ESSAI.length;
    let out = "";
    while (out.length < 4) {
      let octets;
      if (aleas) octets = aleas(16);
      else {
        octets = new Uint8Array(16);
        try {
          crypto.getRandomValues(octets);
        } catch (_) {
          for (let i = 0; i < octets.length; i++) octets[i] = Math.floor(Math.random() * 256);
        }
      }
      for (const b of octets) {
        if (b >= 256 - 256 % n) continue;
        out += ALPHABET_ESSAI[b % n];
        if (out.length === 4) break;
      }
    }
    return out;
  }
  var sujetEssai = (code) => `Essai VRM ${code}`;
  var lienEssai = (adresse, code = "") => adresse ? `mailto:${adresse}?subject=${encodeURIComponent(code ? sujetEssai(code) : "Essai VRM")}&body=${encodeURIComponent("Un e-mail d’essai pour vérifier que mon adresse VRM reçoit bien.")}` : "";
  var ATTENTE_ESSAI_MS = 15 * 6e4;
  function etatEssai(d, attendu, maintenant = Date.now()) {
    if (!attendu || !attendu.code) return { etat: "repos" };
    if (d && d.essai && String(d.essai.code || "").toUpperCase() === attendu.code) return { etat: "recu", at: d.essai.at };
    if (d === null || d && !("essai" in d)) return { etat: "passu" };
    if (maintenant - (attendu.depuis || 0) > ATTENTE_ESSAI_MS) return { etat: "trop-long" };
    return { etat: "attente" };
  }
  var etatFiltre = (d) => d && d.dernier && dansLeFiltre(d.dernier.de) ? "verifie" : "attente";
  var parFiltre = (messagerie) => ["gmail", "icloud"].includes(messagerie);

  // src/relierMaBoite.js
  var TUILES = ["gmail", "outlook", "icloud", "autre"];
  var AUTRES = ["orange", "free", "yahoo", "inconnue"];
  var lien2 = (id) => (FOURNISSEURS.find((f) => f.id === id) || {}).lien || "";
  var ETAPES_MESSAGERIE = {
    // (26 déc., vie privée) PAR DÉFAUT, UN FILTRE : l'adresse est ajoutée et confirmée, « Désactiver le transfert » reste coché, et seuls les
    // e-mails de vente et de colis partent (la chaîne : src/relierBoite.js `FILTRE_VENTE`). « Toute la boîte » : second choix (`gmailtout`).
    // Ceux qui sont déjà reliés ne changent rien. Même ordre que le kit de tournage du tuto (26 déc.).
    gmail: [
      { cle: "relier.gmail.1", geste: "ouvrir", lien: lien2("gmail"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.libelles", "relier.sc.filtresBloquees", "relier.sc.transfertGmail"], surligne: 3 } },
      { cle: "relier.gmail.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.ajouterTransfert", "relier.sc.suivant"] } },
      { cle: "relier.gmail.3", geste: "code", scene: { k: "code", items: ["relier.sc.codeConfirmation", "relier.sc.valider"] } },
      { cle: "relier.gmail.f4", geste: "", variante: "gmailtout", scene: { k: "coche", items: ["relier.sc.desactiver", "relier.sc.transfererCopie"], surligne: 0, sansBouton: true } },
      { cle: "relier.gmail.f5", geste: "ouvrir", lien: "https://mail.google.com/mail/u/0/#settings/filters", scene: { k: "menu", items: ["relier.sc.filtresBloquees", "relier.sc.importerFiltres", "relier.sc.creerFiltre"], surligne: 2 } },
      { cle: "relier.gmail.f6", geste: "filtre", scene: { k: "champ", items: ["relier.sc.de", "relier.sc.creerFiltre"], mot: "vinted OR vintedgo OR …" } },
      { cle: "relier.gmail.f7", geste: "", scene: { k: "coche", items: ["relier.sc.boiteEviter", "relier.sc.transfererA", "relier.sc.creerFiltre"], surligne: 1 } }
    ],
    gmailtout: [
      { cle: "relier.gmail.1", geste: "ouvrir", lien: lien2("gmail"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.libelles", "relier.sc.transfertGmail", "relier.sc.filtres"], surligne: 2 } },
      { cle: "relier.gmail.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.ajouterTransfert", "relier.sc.suivant"] } },
      { cle: "relier.gmail.3", geste: "code", scene: { k: "code", items: ["relier.sc.codeConfirmation", "relier.sc.valider"] } },
      { cle: "relier.gmail.4", geste: "", variante: "gmail", scene: { k: "coche", items: ["relier.sc.desactiver", "relier.sc.transfererCopie", "relier.sc.enregistrer"], surligne: 1 } }
    ],
    outlook: [
      { cle: "relier.outlook.1", geste: "ouvrir", lien: lien2("outlook"), scene: { k: "menu", items: ["relier.sc.disposition", "relier.sc.regles", "relier.sc.transfert", "relier.sc.comptes"], surligne: 2 } },
      { cle: "relier.outlook.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.activerTransfert", "relier.sc.enregistrer"] } },
      { cle: "relier.outlook.3", geste: "", scene: { k: "coche", items: ["relier.sc.activerTransfert", "relier.sc.conserverCopie", "relier.sc.enregistrer"], surligne: 1 } }
    ],
    icloud: [
      { cle: "relier.icloud.1", geste: "ouvrir", lien: lien2("icloud"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.comptes", "relier.sc.regles", "relier.sc.disposition"], surligne: 2 } },
      { cle: "relier.icloud.2", geste: "vinted", scene: { k: "regle", items: ["relier.sc.siDe", "relier.sc.contient"] } },
      { cle: "relier.icloud.3", geste: "copier", scene: { k: "champ", items: ["relier.sc.transfererA", "relier.sc.enregistrer"] } },
      // (13 déc., lot tuto-boite : « relier les messages des transporteurs ») La règle « vinted » ne fait suivre ni
      // Mondial Relay, ni Chronopost, ni Relais Colis, ni les autres sites : une règle de plus par mot (src/tutoBoite.js).
      { cle: "relier.icloud.4", geste: "mots", scene: { k: "regle", items: ["relier.sc.siDe", "relier.sc.contient"], mot: "mondialrelay" } }
    ],
    orange: [
      { cle: "relier.orange.1", geste: "ouvrir", lien: lien2("orange"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.transfererMails", "relier.sc.filtres"], surligne: 1 } },
      { cle: "relier.orange.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.envoyerCopie", "relier.sc.valider"] } }
    ],
    free: [
      { cle: "relier.free.1", geste: "ouvrir", lien: lien2("free"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.mail", "relier.sc.filtres"], surligne: 1 } },
      { cle: "relier.free.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.faireSuivre", "relier.sc.enregistrer"] } }
    ],
    yahoo: [
      { cle: "relier.yahoo.1", geste: "ouvrir", lien: lien2("yahoo"), scene: { k: "menu", items: ["relier.sc.general", "relier.sc.boites", "relier.sc.filtres"], surligne: 1 } },
      { cle: "relier.yahoo.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.adresseTransfert", "relier.sc.verifier"] } },
      { cle: "relier.yahoo.3", geste: "code", scene: { k: "code", items: ["relier.sc.lienRecu", "relier.sc.enregistrer"] } }
    ],
    inconnue: [
      { cle: "relier.inconnue.1", geste: "", scene: { k: "menu", items: ["relier.sc.general", "relier.sc.transfert", "relier.sc.filtres"], surligne: 1 } },
      { cle: "relier.inconnue.2", geste: "copier", scene: { k: "champ", items: ["relier.sc.transfererA", "relier.sc.enregistrer"] } },
      { cle: "relier.inconnue.3", geste: "code", scene: { k: "code", items: ["relier.sc.codeConfirmation", "relier.sc.valider"] } }
    ]
  };
  var NOM_MESSAGERIE = { gmail: "Gmail", gmailtout: "Gmail", outlook: "Outlook", icloud: "iCloud Mail", orange: "Orange", free: "Free", yahoo: "Yahoo" };
  function messagerieDuParcours(id) {
    if (ETAPES_MESSAGERIE[id]) return id;
    return id === "autre" ? "inconnue" : "";
  }
  var varianteDe = (etape) => {
    const v = etape && etape.variante;
    if (!v) return null;
    const n = Number(String(etape.id).split(".")[1]) || 1;
    return { messagerie: v, ecran: `${v}.${Math.min(n, ETAPES_MESSAGERIE[v].length)}` };
  };
  function filDuParcours(messagerie) {
    const m = messagerieDuParcours(messagerie);
    const etapes = m ? ETAPES_MESSAGERIE[m].map((e, i) => ({ id: `${m}.${i + 1}`, k: "messagerie-etape", ...e })) : [];
    return [{ id: "messagerie", k: "messagerie" }, { id: "adresse", k: "adresse" }, ...etapes, { id: "essai", k: "essai" }, { id: "recu", k: "recu" }];
  }
  function ecranCourant({ fil, voulu, recu }) {
    const n = fil.length;
    if (recu) return n - 1;
    const i = fil.findIndex((x) => x.id === voulu);
    if (i < 0) return 0;
    return Math.min(i, n - 2);
  }
  function compteEtapes(fil, i) {
    const total = Math.max(1, fil.length - 2);
    const n = Math.min(total, Math.max(0, i));
    return { n, total };
  }
  function repriseLue(brut, adresse) {
    try {
      const x = typeof brut === "string" ? JSON.parse(brut) : brut;
      if (!x || typeof x !== "object" || x.adresse !== adresse) return null;
      const m = messagerieDuParcours(x.messagerie) || "";
      return { messagerie: m, ecran: typeof x.ecran === "string" ? x.ecran : "messagerie" };
    } catch (_) {
      return null;
    }
  }

  // src/tutoVideo.js
  var LANGUES_VIDEO = /* @__PURE__ */ Object.freeze([["fr", "Français"], ["en", "English"], ["es", "Español"], ["it", "Italiano"], ["de", "Deutsch"]]);
  var VIDEOS = /* @__PURE__ */ Object.freeze({
    // gmail: 'relier-gmail',
  });
  function videoTuto(messagerie, langue = "fr", videos = VIDEOS) {
    const n = videos[messagerie === "gmailtout" ? "gmail" : messagerie];
    if (!n) return null;
    const de = (suite) => `/tuto/${n}.${suite}`;
    return { src: de("mp4"), affiche: de("jpg"), pistes: LANGUES_VIDEO.map(([l, nom]) => ({ langue: l, nom, src: de(l + ".vtt"), defaut: l === langue })) };
  }

  // src/tutoBoite.js
  var MOTS_EN_PLUS = /* @__PURE__ */ Object.freeze([
    "mondialrelay",
    "chronopost",
    "relaiscolis",
    "leboncoin",
    "ebay",
    "vestiairecollective",
    "colissimo",
    "laposte.fr",
    "dpd",
    "gls-",
    "ups.com"
  ]);
  var REGLES_A_POSER = /* @__PURE__ */ Object.freeze(["vinted", ...MOTS_EN_PLUS]);
  var reglesLues = (brut) => {
    try {
      const x = typeof brut === "string" ? JSON.parse(brut) : brut;
      return Array.isArray(x) ? REGLES_A_POSER.filter((m) => x.includes(m)) : [];
    } catch (_) {
      return [];
    }
  };
  var basculerRegle = (faites, mot) => REGLES_A_POSER.filter((m) => m === mot ? !faites.includes(m) : faites.includes(m));

  // src/plateformes/marques.js
  var MARQUES = /* @__PURE__ */ Object.freeze({
    vinted: /* @__PURE__ */ Object.freeze({
      nom: "Vinted",
      // Le « V » de Vinted (Simple Icons, CC0). Cadre serré sur le dessin.
      vb: [4.25, 0, 15.51, 24],
      // (20 déc., logo-extension-sites — Julien : « même pas droits, même pas bien mis ») Les quatre marques à la MÊME hauteur optique
      // (0,84 de la boîte) : le V plein-hauteur dépassait les autres et la rangée paraissait de travers.
      echelle: 0.84,
      elements: /* @__PURE__ */ Object.freeze([
        { plein: true, d: "M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.99 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.63 0 19.317 0z" }
      ])
    }),
    leboncoin: /* @__PURE__ */ Object.freeze({
      nom: "Leboncoin",
      // (23 déc., offres-v3 — Julien : « tu peux pas mettre le logo de leboncoin », « propose mieux ») Le mot « lbc » en minuscules
      // grasses, au trait (un l, un b, un c ouvert à droite), dessiné pour VRM : lisible dès 14 px, monochrome comme les autres (aucune
      // couleur de marque, pas d'orange). Le carré au coin replié d'avant ne se reconnaissait pas. Ce n'est pas le logo officiel.
      vb: [0.9, 5.8, 20.4, 12.2],
      echelle: 0.8,
      elements: /* @__PURE__ */ Object.freeze([
        { trait: 2.2, d: "M2.1 7V16.7" },
        { trait: 2.2, d: "M5.6 7V16.7M5.6 13.7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" },
        { trait: 2.2, d: "M20.03 11.4A3 3 0 1 0 20.03 16" }
      ])
    }),
    ebay: /* @__PURE__ */ Object.freeze({
      nom: "eBay",
      // Le mot « ebay » (Simple Icons, CC0). Cadre serré sur les lettres : le mot est la marque.
      vb: [0, 7.21, 24, 9.58],
      echelle: 0.86,
      elements: /* @__PURE__ */ Object.freeze([
        { plein: true, d: "M6.056 12.132v-4.92h1.2v3.026c.59-.703 1.402-.906 2.202-.906 1.34 0 2.828.904 2.828 2.855 0 .233-.015.457-.06.668.24-.953 1.274-1.305 2.896-1.344.51-.018 1.095-.018 1.56-.018v-.135c0-.885-.556-1.244-1.53-1.244-.72 0-1.245.3-1.305.81h-1.275c.136-1.29 1.5-1.62 2.686-1.62 1.064 0 1.995.27 2.415 1.02l-.436-.84h1.41l2.055 4.125 2.055-4.126H24l-3.72 7.305h-1.346l1.07-2.04-2.33-4.38c.13.255.2.555.2.93v2.46c0 .346.01.69.04 1.005H16.8a6.543 6.543 0 01-.046-.765c-.603.734-1.32.96-2.32.96-1.48 0-2.272-.78-2.272-1.695 0-.15.015-.284.037-.405-.3 1.246-1.36 2.086-2.767 2.086-.87 0-1.694-.315-2.2-.93 0 .24-.015.494-.04.734h-1.18c.02-.39.04-.855.04-1.245v-1.05h-4.83c.065 1.095.818 1.74 1.853 1.74.718 0 1.355-.3 1.568-.93h1.24c-.24 1.29-1.61 1.725-2.79 1.725C.95 15.009 0 13.822 0 12.232c0-1.754.982-2.91 3.116-2.91 1.688 0 2.93.886 2.94 2.806v.005zm9.137.183c-1.095.034-1.77.233-1.77.95 0 .465.36.97 1.305.97 1.26 0 1.935-.69 1.935-1.814v-.13c-.45 0-.99.006-1.484.022h.012zm-6.06 1.875c1.11 0 1.876-.806 1.876-2.02s-.768-2.02-1.893-2.02c-1.11 0-1.89.806-1.89 2.02s.765 2.02 1.875 2.02h.03zm-4.35-2.514c-.044-1.125-.854-1.546-1.725-1.546-.944 0-1.694.474-1.815 1.546z" }
      ])
    }),
    vestiaire: /* @__PURE__ */ Object.freeze({
      nom: "Vestiaire Collective",
      // « VC » : un V et un C au même trait, sur la même hauteur (le C ouvert vers la droite).
      vb: [0.45, 4.45, 22.9, 15.1],
      echelle: 0.84,
      elements: /* @__PURE__ */ Object.freeze([
        { trait: 2.3, d: "M1.6 5.6 5.95 18.4 10.3 5.6" },
        { trait: 2.3, d: "M22.2 7.75A6.4 6.4 0 1 0 22.2 16.25" }
      ])
    }),
    // (20 déc., Julien : « essaye de mettre le logo Kops ») Kops : un outil de comptes d'achat, pas un site de vente. Simple Icons n'a
    // pas de Kops et rien n'est téléchargé : monogramme DESSINÉ pour VRM — un carré plein aux coins ronds, un « K » évidé dedans (le
    // tracé du K tourne à l'envers du carré : il le perce, sans `fill-rule`). Plein, il ne se confond ni avec le carré au trait de
    // Leboncoin ni avec le V de Vinted. Ce n'est pas le logo officiel.
    kops: /* @__PURE__ */ Object.freeze({
      nom: "Kops",
      vb: [2, 2, 20, 20],
      echelle: 0.86,
      elements: /* @__PURE__ */ Object.freeze([
        { plein: true, d: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM7.7 6.5v11h2.4v-4.7l3.4 4.7h2.9l-4.4-5.9 4.2-5.1h-2.9l-3.2 4.1V6.5z" }
      ])
    })
  });
  var IDS_MARQUES = /* @__PURE__ */ Object.freeze(Object.keys(MARQUES));
  var marque = (id) => MARQUES[String(id || "").toLowerCase()] || null;

  // src/cadreEmail.js
  function avecImages(html) {
    return String(html || "").replace(/ data-vrm-src="(https:\/\/[^"\s<>]{1,2000})"/g, (m, u) => ` src="${u}"`);
  }
  function politiqueCadre(images) {
    return [
      "default-src 'none'",
      "script-src 'none'",
      "style-src 'unsafe-inline'",
      `img-src data:${images ? " https:" : ""}`,
      "font-src data:",
      "form-action 'none'",
      "base-uri 'none'"
    ].join("; ");
  }
  function documentCadre(html, { images = false, sombre = false, defile = false } = {}) {
    let corps = images ? avecImages(html) : String(html || "");
    const schema = sombre ? "light dark" : "light";
    let attrsCorps = "";
    corps = corps.replace(/<div data-vrm-corps=""((?:\s[a-z-]+="[^"<>]*")*)>/, (m, a) => {
      attrsCorps = a;
      return '<div data-vrm-corps="">';
    });
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${politiqueCadre(images)}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="${schema}"><style>:root{color-scheme:${schema}}html,body{margin:0;padding:0}html{overflow:${defile ? "auto" : "hidden"}}html{background:${sombre ? "Canvas" : "#ffffff"}}body{color:${sombre ? "CanvasText" : "#1d1d1f"};font:15px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif;-webkit-text-size-adjust:100%;text-size-adjust:100%;overflow-wrap:break-word}.vrm-cadre-corps{padding:14px 14px 18px;box-sizing:border-box}img{max-width:100%;height:auto}img[data-vrm-src]{display:inline-block;min-width:28px;min-height:28px;background:#ececf0;border-radius:4px;color:transparent}a{color:#16181D}pre{white-space:pre-wrap}</style></head><body${attrsCorps}><div class="vrm-cadre-corps">` + corps + "</div></body></html>";
  }
  return __toCommonJS(mails_regles_entree_exports);
})();
