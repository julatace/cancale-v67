// AUDIT « POLITIQUE DE CONFIDENTIALITÉ ↔ HÔTES CONTACTÉS PAR LE NAVIGATEUR »
// (22 octobre, relecture du chantier « carte »).
// Le défaut : en remplaçant la ligne « Nominatim, CARTO » par OpenFreeMap, la
// politique a perdu la seule ligne qui disait que l'écran ACHATS envoie, depuis
// TON navigateur, l'adresse de chaque point relais à la Base Adresse Nationale
// et à Nominatim (géocodage automatique à chaque ouverture). Rien ne liait le
// code à la politique : une déclaration vraie est partie sans que rien ne crie.
// Ce contrôle relit TOUTES les adresses https:// écrites dans le CODE de src/
// (commentaires retirés) et exige que chaque couple (fichier, hôte) soit dans
// une liste FERMÉE, avec sa raison :
//   · « politique » : le navigateur contacte cet hôte tout seul (fetch, image,
//     script, tuiles) ⇒ la politique doit avoir une ligne qui NOMME le service,
//     dit À QUOI il sert ici (l'écran) et QUI envoie (« ton navigateur » / ton
//     adresse IP) — juger le seul nom du service serait vert sur le défaut
//     (Nominatim restait nommé, pour la communauté seulement) ;
//   · « lien » : une adresse que la personne OUVRE d'un clic (rien ne part tout
//     seul) ; « vrm » : VRM lui-même ; « eteint » : chargé seulement quand un
//     réglage l'allume (dit, pas exigé) ; « recopie » (24 nov.) : une liste qui
//     RECOPIE la politique de sécurité (connect-src) sans rien contacter.
// Un couple inconnu ⇒ ROUGE : un nouvel hôte appelé par le navigateur se
// déclare (politique + cette liste), il ne passe pas en silence.
// `--prouve` réaffaiblit la politique ou le code : chaque mutation ⇒ ROUGE.
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── Ce que la politique doit dire, par usage ────────────────────────────────
const SERVICE = {
  'api-adresse.data.gouv.fr': /Base Adresse Nationale/,
  'nominatim.openstreetmap.org': /Nominatim/,
  'tiles.openfreemap.org': /OpenFreeMap/,
  'cdn.discordapp.com': /Discord/,
  'cdn.jsdelivr.net': /jsDelivr/,
  'lgonxzrzjcqthjtbdpzo.supabase.co': /Supabase/,
  'ws.chronopost.fr': /Chronopost/,
  'carrier.vintedgo.com': /Vinted Go/,
  'www.mondialrelay.fr': /Mondial Relay/,
  // (13 nov., lot 89) les API officielles lues par le serveur quand leur clé est posée
  // (5 nov.) les icônes de site des transporteurs (src/transporteursVisuels.js, PastilleTransporteur)
  'www.chronopost.fr': /Chronopost/,
  'www.laposte.fr': /La Poste/,
  'vintedgo.com': /Vinted Go/,
  'www.relaiscolis.com': /Relais Colis/,
  'www.dpd.fr': /DPD/,
  'www.ups.com': /UPS/,
  'gls-group.com': /GLS/,
  'www.colisprive.com': /Colis Privé/,
  'inpost.fr': /InPost/,
  'www.dhl.com': /DHL/,
  'www.fedex.com': /FedEx/,
};
const USAGES = {
  achats: { quoi: 'géocodage automatique des points relais (écran Achats)', role: /points? relais/i, donnee: /navigateur/i },
  ville: { quoi: 'recherche de ville de la carte de la communauté (repli du navigateur)', role: /communaut/i, donnee: /navigateur/i },
  // (16 nov.) La carte de tes ventes (Argent, 14 nov.) : ville + code postal à la BAN, depuis le navigateur.
  ventes: { quoi: 'villes de la carte de tes ventes (écran Argent)', role: /carte de tes ventes/i, donnee: /navigateur/i },
  fond: { quoi: 'fond de la carte de la communauté (tuiles)', role: /carte de la communaut/i, donnee: /adresse IP/i },
  avatar: { quoi: 'photos de profil Discord sur la carte', role: /communaut/i, donnee: /navigateur|adresse IP/i },
  pdfjs: { quoi: 'aperçu des bordereaux (pdf.js)', role: /pdf\.js|aperçu des bordereaux/i, donnee: /navigateur|adresse IP/i },
  ort: { quoi: 'détourage du Studio photo (onnxruntime)', role: /Studio photo|onnxruntime/i, donnee: /navigateur|adresse IP/i },
  // (16 nov., bancs-rouges-a) la carte de tes ventes (Argent, 14 nov.) cherche la VILLE à la BAN, depuis le navigateur.
  carteventes: { quoi: 'villes de la carte de tes ventes (écran Argent)', role: /carte de tes ventes/i, donnee: /navigateur/i },
  base: { quoi: 'la base de données de VRM', role: /./, donnee: /./ },
  // (5 nov.) deux outils de plus chargés de jsDelivr par le navigateur, et les logos des transporteurs.
  zxing: { quoi: 'lecture du code-barres d’un colis à la caméra (ZXing, src/ScannerColis.jsx)', role: /ZXing/, donnee: /navigateur|adresse IP/i },
  tesseract: { quoi: 'lecture d’un ticket de dépense photographié (Tesseract, src/depensesTicket.js)', role: /Tesseract/, donnee: /navigateur|adresse IP/i },
  logos: { quoi: 'logo du transporteur (icône de son site, src/transporteursVisuels.js)', role: /logo du transporteur/i, donnee: /navigateur/i },
  // (24 oct.) Le statut public d'un colis, lu par le SERVEUR (Chronopost, Vinted Go).
  transp: { quoi: 'statut public des colis, lu par le serveur', role: /statut public des colis/i, donnee: /n° de suivi[\s\S]*serveur VRM/i },
  // (24 oct., suite) Mondial Relay lu par le SERVEUR (route `_mvc`) : n° ET code postal.
  transpmr: { quoi: 'statut public des colis Mondial Relay, lu par le serveur (n° + code postal)', role: /statut public des colis/i, donnee: /code postal[\s\S]*serveur VRM/i },
};
// ── La liste FERMÉE des couples (fichier, hôte) écrits dans le code ─────────
const LIEN = 'lien ouvert d’un clic par la personne (rien ne part tout seul)';
const COUPLES = {
  'src/App.jsx|api-adresse.data.gouv.fr': ['politique', 'achats'],
  'src/App.jsx|nominatim.openstreetmap.org': ['politique', 'achats'],
  // (1er nov.) La carte des points relais (Colis → À retirer, Tournée) géocode par la même BAN, depuis le navigateur.
  'src/CarteRelais.jsx|api-adresse.data.gouv.fr': ['politique', 'achats'],
  // (16 nov., audits-vert-main) Arrivés du 9 au 15 nov., lus un à un : une recherche du navigateur (la carte des ventes)
  // et des liens ouverts d'un clic.
  'src/CarteVentes.jsx|api-adresse.data.gouv.fr': ['politique', 'ventes'],
  'src/lisibleParLaPage.js|lgonxzrzjcqthjtbdpzo.supabase.co': ['recopie', 'copie de connect-src (vercel.json) : sert à savoir si la page a le DROIT de lire une adresse, ce fichier ne contacte rien (24 nov., bugs-terrain ; audit-lecture-csp exige l’égalité avec vercel.json)'],
  'src/lisibleParLaPage.js|tiles.openfreemap.org': ['recopie', 'copie de connect-src (vercel.json) : sert à savoir si la page a le DROIT de lire une adresse, ce fichier ne contacte rien (24 nov., bugs-terrain ; audit-lecture-csp exige l’égalité avec vercel.json)'],
  'src/lisibleParLaPage.js|cdn.jsdelivr.net': ['recopie', 'copie de connect-src (vercel.json) : sert à savoir si la page a le DROIT de lire une adresse, ce fichier ne contacte rien (24 nov., bugs-terrain ; audit-lecture-csp exige l’égalité avec vercel.json)'],
  'src/lisibleParLaPage.js|api-adresse.data.gouv.fr': ['recopie', 'copie de connect-src (vercel.json) : sert à savoir si la page a le DROIT de lire une adresse, ce fichier ne contacte rien (24 nov., bugs-terrain ; audit-lecture-csp exige l’égalité avec vercel.json)'],
  'src/lisibleParLaPage.js|nominatim.openstreetmap.org': ['recopie', 'copie de connect-src (vercel.json) : sert à savoir si la page a le DROIT de lire une adresse, ce fichier ne contacte rien (24 nov., bugs-terrain ; audit-lecture-csp exige l’égalité avec vercel.json)'],
  // (28 déc., brancher-claude) L'adresse du connecteur, affichée et copiée dans le presse-papier sur SON toucher (Paramètres → Mon compte), jamais appelée par l'app.
  'src/BrancherClaude.jsx|vrm.center': ['vrm', 'VRM lui-même (adresse du connecteur https://vrm.center/mcp, affichée et copiée sur SON toucher, jamais appelée)'],
  'src/notifsBonMoment.js|vrm.center': ['vrm', 'VRM lui-même (base pour lire le lien d’une notification, jamais appelé)'],
  // (22 nov., intégration) ext. 5.428 / 5.424 : des liens ouverts d'un clic.
  'src/parrainage/EcranParrainage.jsx|wa.me': ['lien', LIEN + ' — « WhatsApp » du parrainage : le lien de partage (25 nov.)'],
  // (28 déc.) « Voir » du journal de l'IA : la conversation ou l'annonce, par son n°, ouverte d'un clic.
  'src/ia/JournalIA.jsx|www.vinted.fr': ['lien', LIEN + ' — « Voir » la conversation ou l’annonce du journal de l’IA (28 déc.)'],
  // (14 déc., publier-article) « Voir » : l'annonce EN LIGNE (vue par identité), bâtie de SON identifiant (`lienAnnonce`), ouverte sur SON toucher.
  'src/atelier/publier.js|www.ebay.fr': ['lien', LIEN + ' — « Voir » l’annonce eBay publiée (14 déc., publier-article)'],
  'src/premiersPas/accueilSites.js|www.vinted.fr': ['lien', LIEN + ' — premiers pas : « Ouvrir » le site choisi pour que l’extension voie le compte, sur SON toucher (20 déc., premiers-pas-sites)'],
  'src/premiersPas/accueilSites.js|www.leboncoin.fr': ['lien', LIEN + ' — premiers pas : « Ouvrir » le site choisi pour que l’extension voie le compte, sur SON toucher (20 déc., premiers-pas-sites)'],
  'src/premiersPas/accueilSites.js|www.vestiairecollective.com': ['lien', LIEN + ' — premiers pas : « Ouvrir » le site choisi pour que l’extension voie le compte, sur SON toucher (20 déc., premiers-pas-sites)'],
  'src/pays.js|eur-lex.europa.eu': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|finances.belgium.be': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|info.portaldasfinancas.gov.pt': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|sede.agenciatributaria.gob.es': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.agenziaentrate.gov.it': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.belastingdienst.nl': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.boe.es': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.bzst.de': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.gesetze-im-internet.de': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.gov.uk': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.inps.it': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.normattiva.it': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/pays.js|www.seg-social.es': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (facture, déclaration), ouverte sur SON toucher (22 déc., international)'],
  'src/fiscalitePays.js|www.gov.uk': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.gesetze-im-internet.de': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.agenziaentrate.gov.it': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.belastingdienst.nl': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.irs.gov': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.ebay.com': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|sede.agenciatributaria.gob.es': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|finances.belgium.be': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|info.portaldasfinancas.gov.pt': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|pfi.public.lu': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.bmf.gv.at': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.revenue.ie': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.vero.fi': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.aade.gr': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.financnasprava.sk': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.vmi.lt': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/fiscalitePays.js|www.porezna-uprava.gov.hr': ['lien', LIEN + ' — la SOURCE officielle d’un seuil fiscal du pays, ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/pays.js|www.irs.gov': ['lien', LIEN + ' — la SOURCE officielle d’une règle du pays (1099-K), ouverte sur SON toucher (23 déc., international-ebay)'],
  'src/natif/ecrans/RetoursUnis.jsx|www.vinted.fr': ['lien', LIEN + ' — « Retours et litiges » : ouvrir SA conversation (obtenir le bordereau, voir le litige), sur SON toucher (27 déc.)'],
  'src/taches/Taches.jsx|www.vinted.fr': ['lien', LIEN + ' — tâche en échec : ouvrir la conversation ou l’annonce, sur SON toucher (27 déc.)'],
  'src/secours/BandeauSecours.jsx|www.vinted.fr': ['lien', LIEN + ' — mode secours : « Ouvrir Vinted » sur SON toucher (22 déc., lancement-secours)'],
  'src/taches/Taches.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir sur Vinted » : la conversation ou l’annonce d’une tâche qui a échoué, sur SON toucher (27 déc.)'],
  'src/atelier/publier.js|www.vinted.fr': ['lien', LIEN + ' — « Voir » l’annonce Vinted publiée (14 déc., publier-article)'],
  'src/atelier/publier.js|www.leboncoin.fr': ['lien', LIEN + ' — « Voir » l’annonce Leboncoin publiée (14 déc., publier-article)'],
  'src/enAttente/PublierAussi.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » : la tâche en file part quand le site est ouvert (28 nov. ; 30 nov., 5.469.0)'],
  'src/vestiaire/CompteVestiaire.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir sur Vestiaire » des réglages du compte Vestiaire, sur SON toucher (11 déc., vestiaire-tout)'],
  'src/enAttente/PublierAussi.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire » : la tâche en file part quand le site est ouvert (28 nov. ; 30 nov., 5.469.0)'],
  'src/etatExtension/VoyantExtension.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvre Vinted (compte) » : le geste qui débloque un compte du voyant de l’extension, sur SON toucher (19 déc., extension-etat-visible)'],
  'src/etatExtension/VoyantExtension.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvre Leboncoin (compte) » : le geste qui débloque un compte du voyant de l’extension, sur SON toucher (19 déc., extension-etat-visible)'],
  'src/etatExtension/VoyantExtension.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvre Vestiaire (compte) » : le geste qui débloque un compte du voyant de l’extension, sur SON toucher (19 déc., extension-etat-visible)'],
  'src/aDistance/AjoutCompte.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ajouter un compte » : ouvrir le site du compte ajouté pour que l’extension le voie (le nom de l’hôte est aussi écrit en clair sur la maquette), sur SON toucher (2 déc., #1668 ajout-compte)'],
  'src/aDistance/AjoutCompte.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ajouter un compte » : ouvrir le site du compte ajouté pour que l’extension le voie (le nom de l’hôte est aussi écrit en clair sur la maquette), sur SON toucher (2 déc., #1668 ajout-compte)'],
  'src/aDistance/AjoutCompte.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — « Ajouter un compte » : ouvrir le site du compte ajouté pour que l’extension le voie (le nom de l’hôte est aussi écrit en clair sur la maquette), sur SON toucher (2 déc., #1668 ajout-compte)'],
  'src/aDistance/AjoutCompte.jsx|www.ebay.fr': ['lien', LIEN + ' — « Ajouter un compte » : ouvrir le site du compte ajouté pour que l’extension le voie (le nom de l’hôte est aussi écrit en clair sur la maquette), sur SON toucher (2 déc., #1668 ajout-compte)'],
  // (8 déc., onglets v3) des liens ouverts d'un clic : « Ouvrir Vinted » d'un état de lecture, le porte-monnaie, les ventes.
  'src/reconnu/supprimerAncienne.js|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir l’annonce » (Vinted) : l’ancienne annonce à supprimer SOI-MÊME quand l’extension ne peut pas, sur SON toucher (20 déc., repub-reconnu)'],
  'src/reconnu/supprimerAncienne.js|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir l’annonce » (Leboncoin) : l’ancienne annonce à supprimer SOI-MÊME quand l’extension ne peut pas, sur SON toucher (20 déc., repub-reconnu)'],
  'src/reconnu/supprimerAncienne.js|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir l’annonce » (Vestiaire) : l’ancienne annonce à supprimer SOI-MÊME quand l’extension ne peut pas, sur SON toucher (20 déc., repub-reconnu)'],
  'src/reconnu/supprimerAncienne.js|www.ebay.fr': ['lien', LIEN + ' — « Ouvrir l’annonce » (eBay) : l’ancienne annonce à supprimer SOI-MÊME quand l’extension ne peut pas, sur SON toucher (20 déc., repub-reconnu)'],
  'src/reconnu/annoncer.js|www.vinted.fr': ['lien', LIEN + ' — « Voir l’ancienne » : l’ancienne annonce encore en ligne après une republication, ouverte sur SON toucher ; supprimer reste SON clic confirmé (16 déc., repub-reconnu)'],
  // (20 déc., autre-site) « Ouvrir » sous « Vinted / Leboncoin / Vestiaire pas lu » du choix d'une annonce à mettre ailleurs, sur SON toucher.
  'src/publier/ChoixAnnonce.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir » sous « Vinted pas lu » (20 déc., autre-site)'],
  'src/publier/ChoixAnnonce.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir » sous « Leboncoin pas lu » : Mes annonces (20 déc., autre-site)'],
  'src/publier/ChoixAnnonce.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir » sous « Vestiaire pas lu » (20 déc., autre-site)'],
  'src/EtatLecture.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » sous « Pourquoi » d’une lecture pas faite (8 déc.)'],
  'src/natif/ecrans/Annonces.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir sur Vinted » : la page de SA transaction (n° lu dans l’e-mail), ouverte sur SON toucher depuis la fiche d’une vente vue par e-mail (18 déc., ventes-email-annonces)'],
  'src/natif/ecrans/Aujourdhui.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir mon porte-monnaie » quand rien n’est lu (8 déc.)'],
  'src/ventes/NoteVentesPasRelues.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Mes ventes » de la note « Ventes de … lues le … » (11 déc., urgence ventes)'],
  'src/natif/ecrans/Ventes.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir mes ventes » de l’alerte « à confirmer » (8 déc.)'],
  'src/AlerteModeration.jsx|www.vinted.fr': ['lien', LIEN + ' — l’annonce masquée par Vinted, ou la messagerie'],
  'src/messages/StatutExtension.jsx|www.vinted.fr': ['lien', LIEN + ' — Messages : la ligne d’état de l’extension, « Ouvrir Vinted » quand aucun onglet ne répond (1er déc., debutant-2)'],
  'src/connexions/EcranConnexions.jsx|www.vinted.fr': ['lien', LIEN + ' — « Connexions de l’extension » : ouvrir le site du compte pour le reconnecter (24 nov., agir-tout)'],
  'src/connexions/EcranConnexions.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Connexions de l’extension » : ouvrir le site du compte pour le reconnecter (24 nov., agir-tout)'],
  'src/connexions/EcranConnexions.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — « Connexions de l’extension » : ouvrir le site du compte pour le reconnecter (24 nov., agir-tout)'],
  'src/atelier/Publier.jsx|www.vinted.fr': ['lien', LIEN + ' — atelier « Publication » : « Ouvrir Vinted » pour que la tâche en file parte (9 déc., atelier-publier)'],
  'src/atelier/Publier.jsx|www.leboncoin.fr': ['lien', LIEN + ' — atelier « Publication » : « Ouvrir Leboncoin » pour que la tâche en file parte (9 déc., atelier-publier)'],
  'src/atelier/Publier.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — atelier « Publication » : « Ouvrir Vestiaire » pour que la tâche en file parte (9 déc., atelier-publier)'],
  'src/enAttente/fileAussi.js|www.vinted.fr': ['lien', LIEN + ' — le lien de l’annonce Vinted publiée par la file (9 déc., atelier-publier), jamais appelé'],
  'src/publier/aussi.js|www.leboncoin.fr': ['lien', LIEN + ' — l’annonce créée par « Publier aussi sur… »'],
  'src/publier/aussi.js|fr.vestiairecollective.com': ['lien', LIEN + ' — l’annonce créée par « Publier aussi sur… »'],
  'src/vacancesPartout.js|fr.vestiairecollective.com': ['lien', LIEN + ' — « Mode vacances partout » : le site Vestiaire, pour y mettre SON compte en vacances à la main (9 déc., mode-vacances)'],
  'src/ficheSites.js|www.leboncoin.fr': ['lien', LIEN + ' — la fiche « Sur les sites » : l’annonce Leboncoin en pause (22 nov., 5.435)'],
  'src/ficheSites.js|fr.vestiairecollective.com': ['lien', LIEN + ' — la fiche « Sur les sites » : l’annonce Vestiaire hors ligne (22 nov., 5.435)'],
  'src/aRetirerAilleurs.js|www.leboncoin.fr': ['lien', LIEN + ' — « retirer » l’annonce sur le site'],
  'src/aRetirerAilleurs.js|www.ebay.fr': ['lien', LIEN + ' — « retirer » l’annonce sur le site'],
  'src/ebay/fournitures.js|www.ebay.com': ['lien', LIEN + ' — Tableau eBay : « Cartons et enveloppes sur eBay », la boutique officielle de fournitures d’envoi ; VRM n’achète rien (9 déc., ebay-paiements-fideles)'],
  'src/aRetirerAilleurs.js|fr.vestiairecollective.com': ['lien', LIEN + ' — « retirer » l’annonce sur le site'],
  'src/FacturePro.jsx|www.vinted.fr': ['lien', LIEN + ' — facture d’un acheteur pas encore prouvé : ouvrir SA conversation (ou « Mes ventes ») sur Vinted, dehors (30 nov., facture-acheteur-pro-bouton)'],
  'src/achatsAVerifier.js|www.vinted.fr': ['lien', LIEN + ' — « Signaler un problème » : la conversation Vinted de CET achat, ouverte dehors (29 nov., achats-plus)'],
  'src/aRetirerAilleurs.js|www.vinted.fr': ['lien', LIEN + ' — « retirer » l’annonce sur le site'],
  'src/gestesSites.js|www.vinted.fr': ['lien', LIEN + ' — « Partout » : l’annonce Vinted MASQUÉE de CE N° (par identité), ouverte dehors sur SON toucher (3 déc., gestes-partout)'],
  'src/accompagnement.js|www.vinted.fr': ['lien', LIEN + ' — « Créer sur Vinted » (brouillons), ouvert dehors'],
  'src/alertesSeuils.js|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — la source officielle d’un seuil'],
  'src/declare/regleDeclare.js|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — les fiches officielles des seuils, citées sous « Pourquoi ? » de la page publique « Combien je déclare ? »'],
  'src/alertesSeuils.js|eur-lex.europa.eu': ['lien', LIEN + ' — la source officielle d’un seuil (DAC7)'],
  'src/deuxComptes.js|www.vinted.fr': ['lien', LIEN + ' — l’annonce sur Vinted'],
  'src/litigesTousSites.js|www.vinted.fr': ['lien', LIEN + ' — « Litiges et retours » : la conversation ou la transaction d’un retour d’achat, ouverte dehors (23 nov., lot A)'],
  'src/ouVendre.js|www.vinted.fr': ['lien', LIEN + ' — les pages d’aide de Vinted'],
  'src/ouVendre.js|www.leboncoin.fr': ['lien', LIEN + ' — les pages d’aide de Leboncoin'],
  'src/parcoursArrivee.js|www.leboncoin.fr': ['lien', LIEN + ' — « Mes annonces » sur le site'],
  'src/parcoursArrivee.js|www.vestiairecollective.com': ['lien', LIEN + ' — le site Vestiaire'],
  'src/retoursAchat.js|www.vinted.fr': ['lien', LIEN + ' — la transaction ou la conversation sur Vinted'],
  'src/App.jsx|cdn.jsdelivr.net': ['politique', 'pdfjs'],
  'src/studioPhoto.js|cdn.jsdelivr.net': ['politique', 'ort'],
  'src/communaute/Communaute.jsx|api-adresse.data.gouv.fr': ['politique', 'ville'],
  // (27 déc., refonte) Les adresses neuves de la refonte, vérifiées une à une : aucune n'est appelée par VRM, sauf la recherche de ville (le même
  // appel qu'avant, sorti de Communaute.jsx : seul le NOM tapé part, jamais une position ; déjà dans la politique).
  'src/communaute/choixVille.js|api-adresse.data.gouv.fr': ['politique', 'ville'],
  'src/Accueil.jsx|vrm.center': ['vrm', 'VRM lui-même (le nom de l’adresse écrit dans la fenêtre dessinée de l’accueil, jamais appelé)'],
  'src/agir/ModifierTiroir.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir » : la page de modification de SON annonce, sur SON toucher (26 déc., modifier)'],
  'src/colis/gestesRetrait.js|www.google.com': ['lien', LIEN + ' — « Itinéraire » : Google Maps vers les points de retrait choisis (nom et adresse des points relais seulement), sur SON toucher'],
  'src/messages/FavorisTableau.jsx|www.vinted.fr': ['lien', LIEN + ' — « Voir l’annonce » d’un favori, sur SON toucher'],
  'src/natif/CartePoints.jsx|www.openstreetmap.org': ['lien', 'lien de l’attribution de la carte (© OpenStreetMap), sur SON toucher'],
  'src/relierMaBoite.js|mail.google.com': ['lien', LIEN + ' — les filtres de SA boîte Gmail (le tuto « Relier ma boîte »), sur SON toucher'],
  // (30 déc., v18-mails) Le guide « Relier ma boîte » : la page d'aide officielle, la vidéo, le webmail de SA messagerie — des liens, sur SON toucher.
  'src/guideMessageries.js|support.google.com': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|www.youtube.com': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|support.microsoft.com': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|support.apple.com': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|proton.me': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|mail.orange.fr': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|webmail.sfr.fr': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|zimbra.free.fr': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|www.laposte.net': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|www.bouyguestelecom.fr': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|www.gmx.fr': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|mail.yahoo.com': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/guideMessageries.js|account.proton.me': ['lien', LIEN + ' — guide « Relier ma boîte » : aide officielle, vidéo ou webmail de SA messagerie, sur SON toucher'],
  'src/GuideMessagerie.jsx|accounts.google.com': ['lien', LIEN + ' — « Créer un Gmail pour Vinted » quand SA messagerie ne fait pas suivre, sur SON toucher'],
  'src/fondCarte.js|tiles.openfreemap.org': ['politique', 'fond'],
  'src/communaute/avatarDiscord.js|cdn.discordapp.com': ['politique', 'avatar'],
  'src/App.jsx|lgonxzrzjcqthjtbdpzo.supabase.co': ['politique', 'base'],
  // (19 déc., ventes-rapide) les lectures de l'ouverture (src/lecturesAvance.js) partent de main.jsx vers LA même base.
  'src/main.jsx|lgonxzrzjcqthjtbdpzo.supabase.co': ['politique', 'base'],
  // (24 déc., train 7) la même base, pour les petites pièces rendues hors de l'app (src/AppInstallable.jsx, 23 déc., lancement).
  'src/baseSupabase.js|lgonxzrzjcqthjtbdpzo.supabase.co': ['politique', 'base'],
  // (24 déc., train 7) eBay (23 déc.) : des sources officielles citées, ouvertes d'un clic, rien ne part tout seul.
  'src/ebay/horsUE.js|www.laposte.fr': ['lien', LIEN + ' — envoi hors UE : la source officielle (La Poste, CN23)'],
  'src/ebay/horsUE.js|www.douane.gouv.fr': ['lien', LIEN + ' — envoi hors UE : la source officielle (douane)'],
  'src/ebay/horsUE.js|www.ebay.fr': ['lien', LIEN + ' — envoi hors UE : l’aide eBay citée comme source'],
  'src/ebay/horsUE.js|www.gov.uk': ['lien', LIEN + ' — envoi hors UE : la source officielle (Royaume-Uni, TVA)'],
  'src/ebay/horsUE.js|www.cbp.gov': ['lien', LIEN + ' — envoi hors UE : la source officielle (États-Unis, douane)'],
  'src/ebay/programmationEbay.js|www.ebay.fr': ['lien', LIEN + ' — la page officielle des frais eBay citée comme source de la gratuité vérifiée'],
  'src/ebay/programmationEbay.js|www.ebay.de': ['lien', LIEN + ' — la page officielle des frais eBay citée comme source de la gratuité vérifiée'],
  'src/ebay/programmationEbay.js|www.ebay.com': ['lien', LIEN + ' — la page officielle des frais eBay citée comme source de la gratuité vérifiée'],
  'src/ebay/publierIa/etatsEbay.js|www.ebay.fr': ['lien', LIEN + ' — la page officielle des états d’objet eBay citée comme source'],
  'src/rienLu.js|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » quand rien n’a été lu (window.open sur SON toucher)'],
  'src/rienLu.js|www.ebay.fr': ['lien', LIEN + ' — « Ouvrir eBay » quand rien n’a été lu (window.open sur SON toucher, 24 déc., rienLu eBay)'],
  'src/App.jsx|vrm.center': ['vrm', 'VRM lui-même'],
  // (22 déc. soir, train eBay) ce que les branches fusionnées écrivent :
  'src/accueil/mesureParcours.js|www.clarity.ms': ['eteint', 'mesure de la page publique : aucun identifiant posé (src/accueil-reglages.js), consentement exigé, CSP fermée — la politique devra citer Microsoft Clarity le jour où il l’allume'],
  'src/accueil/mesureParcours.js|eu-assets.i.posthog.com': ['eteint', 'mesure de la page publique : aucune clé posée, consentement exigé, CSP fermée — la politique devra citer PostHog le jour où il l’allume'],
  'src/accueil/mesureParcours.js|eu.i.posthog.com': ['eteint', 'mesure de la page publique : aucune clé posée, consentement exigé, CSP fermée — la politique devra citer PostHog le jour où il l’allume'],
  'src/ebay/EtiquettesEbay.jsx|developer.ebay.com': ['lien', LIEN + ' — « eBay réserve cet achat » : la page officielle de l’API Logistics, ouverte sur SON toucher (22 déc., ebay-fini)'],
  'src/ebay/prixMemeNet.js|www.ebay.fr': ['lien', LIEN + ' — la source officielle des frais ebay.fr, citée dans la table des frais (22 déc., ebay-fini)'],
  'src/seo/pagesPubliques.js|vrm.center': ['vrm', 'les adresses canoniques des pages publiques (22 déc., landing-seo)'],
  'src/seo/vitrine.js|vrm.center': ['vrm', 'les adresses canoniques et hreflang de la vitrine en cinq langues (24 déc., vitrine-langues)'],
  'src/seo/pagesPubliques.js|schema.org': ['lien', 'le `@context` du JSON-LD des pages publiques : un nom de vocabulaire, jamais contacté par le navigateur (22 déc., landing-seo)'],
  'src/captcha.js|challenges.cloudflare.com': ['eteint', 'Turnstile : chargé seulement quand la clé de site est posée — la politique devra alors citer Cloudflare (Turnstile)'],
  'src/fondCarte.js|openfreemap.org': ['lien', 'lien de l’attribution de la carte'],
  'src/fondCarte.js|www.openmaptiles.org': ['lien', 'lien de l’attribution de la carte'],
  'src/fondCarte.js|www.openstreetmap.org': ['lien', 'lien de l’attribution de la carte'],
  // (20 déc., catalogue-vinted-fiche) base de `new URL` pour lire l’adresse de recherche des marques APPRISE de la page ; l’app ne l’appelle
  // jamais (c’est l’extension, depuis l’onglet vinted.fr, qui rejoue la requête apprise).
  'src/publier/catalogueVinted.js|www.vinted.fr': ['lien', 'base pour lire une adresse apprise de la page (new URL), jamais appelée par l’app'],
  'src/copieAnnonces.js|www.vinted.fr': ['lien', 'lien de l’annonce écrit dans la copie (annonces.csv), jamais appelé'],
  'src/App.jsx|discord.com': ['lien','connexion Discord : le navigateur y va sur le clic de la personne'],
  'src/communaute/Communaute.jsx|discord.com': ['lien', 'connexion Discord : le navigateur y va sur le clic de la personne'],
  'src/photoroomCle.js|app.photoroom.com': ['lien', LIEN + ' — créer sa clé Photoroom (carte « Ta clé Photoroom »)'],
  'src/photoroomCle.js|www.photoroom.com': ['lien', LIEN + ' — les tarifs de Photoroom (même carte)'],
  'src/App.jsx|supabase.com': ['lien', LIEN],
  'src/agendaEcheances.js|calendar.google.com': ['lien', LIEN + ' — « Ajouter à Google Agenda » (le lien de SON calendrier)'],
  // (intégration g1) liens ouverts d'un clic, nés des lots favoris-clair, livre-registre, retours-litiges.
  'src/FavorisEtapes.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » (favoris, la cloche)'],
  // (20 nov., actions-extension) Le lien qui ouvre le PANNEAU de l'extension sur le site (`lienPanneau`), sur SON toucher.
  'src/ouvrirPanneau.js|www.vinted.fr': ['lien', LIEN + ' — le panneau de l’extension sur vinted.fr'],
  'src/ouvrirPanneau.js|www.leboncoin.fr': ['lien', LIEN + ' — le panneau de l’extension sur leboncoin.fr'],
  'src/ouvrirPanneau.js|fr.vestiairecollective.com': ['lien', LIEN + ' — le panneau de l’extension sur Vestiaire'],
  'src/RegistresVue.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » (registres, geste à faire)'],
  'src/EtatComptes.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir vinted.fr sur ce compte » (feuille « Ton extension », À relire)'],
  'src/EtatComptes.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Mes annonces » de leboncoin.fr (feuille « Ton extension », À relire)'],
  'src/EtatComptes.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — Vestiaire (feuille « Ton extension », À relire)'],
  'src/RetoursLitiges.jsx|www.vinted.fr': ['lien', LIEN + ' — la transaction du retour sur vinted.fr'],
  // (intégration 11nov-g2) lots vestiaire-plus et annonce-vinted : liens de la feuille « VRM travaille ».
  'src/BaissePrixVestiaire.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Regarde l’annonce sur Vestiaire » (baisse de prix pas relue)'],
  'src/CreerSurVinted.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir » le brouillon créé sur vinted.fr'],
  // (15 nov., parcours nouveau) les gestes des étapes « extension » et « comptes » : le navigateur y va sur SON toucher.
  'src/parcoursNouveau/Demarrage.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » (relier ses comptes)'],
  'src/parcoursNouveau/Demarrage.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » (Mes annonces)'],
  'src/parcoursNouveau/Demarrage.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire »'],
  // (20 nov.) « Tout va bien ? » en points : un compte pas relu ⇒ « Ouvrir Vinted / Leboncoin / Vestiaire », sur SON toucher.
  'src/ToutVaBien.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » (un compte pas relu)'],
  'src/ToutVaBien.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » (un compte pas relu)'],
  'src/ToutVaBien.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire » (un compte pas relu)'],
  // (1er déc., brancher-vrm) « Brancher VRM » : le bouton d'une étape « ouvre ce compte » (un lien sur SON toucher, rien n'est contacté seul).
  'src/brancher/Brancher.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted » (Brancher VRM, un compte à ouvrir)'],
  'src/brancher/Brancher.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » (Brancher VRM, un compte à ouvrir)'],
  'src/brancher/Brancher.jsx|www.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire » (Brancher VRM, un compte à ouvrir)'],
  'src/parcoursNouveau/regle.js|apps.apple.com': ['lien', LIEN + ' — « Installer Orion » (la fiche App Store déjà citée par l’app)'],
  'src/parcoursNouveau/regle.js|www.vinted.fr': ['lien', LIEN + ' — vinted.fr (le raccourci « Ouvrir les URL »)'],
  'src/registresConformes.js|www.legifrance.gouv.fr': ['lien', LIEN + ' — les textes cités sous les registres'],
  'src/registresConformes.js|bofip.impots.gouv.fr': ['lien', LIEN + ' — le BOFiP cité sous les registres'],
  'src/registresConformes.js|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — la fiche F36018 citée sous les registres'],
  'src/LivrePoliceCarte.jsx|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — la fiche officielle du livre de police'],
  'src/LivrePoliceCarte.jsx|www.legifrance.gouv.fr': ['lien', LIEN + ' — les articles R321-1 et suivants'],
  'src/communaute/formateur.js|vrm.center': ['vrm', 'VRM lui-même (adresse de la page publique du formateur)'],
  'src/raccourcisSiri.js|vrm.center': ['vrm', 'VRM lui-même (les liens à copier dans Raccourcis)'],
  'src/parcoursNouveau/IaOrdinateur.jsx|vrm.center': ['vrm', 'VRM lui-même (« ouvre VRM sur ton ordinateur » : l’adresse affichée, jamais appelée ; 23 déc., intégration IA)'],
  'src/publier/suggestionChrome.js|vrm.center': ['vrm', 'VRM lui-même (l’adresse à ouvrir dans Chrome, affichée, jamais appelée ; 23 déc., intégration IA)'],
  'src/ia/consignesSources.js|www.vinted.fr': ['lien', LIEN + ' — la SOURCE des listes de l’annonce (aide Vinted), citée et jamais appelée par l’app (23 déc., consignes sorties de i18n)'],
  'src/profilFiscal.js|www.service-public.gouv.fr': ['lien', LIEN + ' — la fiche officielle du statut (Ma configuration)'],
  'src/profilFiscal.js|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — la fiche officielle du statut (Ma configuration)'],
  'src/profilFiscal.js|www.autoentrepreneur.urssaf.fr': ['lien', LIEN + ' — le site de l’URSSAF (Ma configuration)'],
  'src/ModeVacances.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvre vinted.fr sur ce compte » (mode vacances, sur SON clic)'],
  'src/moderationVinted.js|www.vinted.fr': ['lien', LIEN + ' — « Ouvre l’annonce sur Vinted » / « Vérifie tes messages Vinted » (alerte « Vinted a agi », sur SON clic)'],
  // (11 nov., intégration 11nov-f) liens ouverts d'un clic arrivés avec photos-comptes, publier-partout (eBay) et vinted-pro.
  'src/PhotosEntreComptes.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir l’annonce » sur Vinted (photos sur deux comptes, sur SON clic)'],
  'src/ebay/parametres.js|www.ebay.fr': ['lien', LIEN + ' — la page eBay de SES règles de vente (paramètres manquants, sur SON clic)'],
  'src/vintedPro.js|www.vinted.fr': ['lien', LIEN + ' — les pages officielles Vinted Pro citées comme source (grille, guide)'],
  // (11 nov., intégration 5.355) liens ouverts d'un clic, arrivés avec les lots du paquet (clôture de l'année, « retirer des autres sites »).
  'src/ClotureAnnee.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted ↗ » (clôture de l’année, sur SON clic)'],
  'src/RetirerAilleurs.jsx|www.vinted.fr': ['lien', LIEN + ' — « à faire sur le site ↗ » (vendu ailleurs, sur SON clic)'],
  'src/RetirerAilleurs.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « à faire sur le site ↗ » (vendu ailleurs, sur SON clic)'],
  'src/RetirerAilleurs.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « à faire sur le site ↗ » (vendu ailleurs, sur SON clic)'],
  'src/RetirerAilleurs.jsx|www.ebay.fr': ['lien', LIEN + ' — « à faire sur le site ↗ » (vendu ailleurs, sur SON clic)'],
  'src/modeVacances.js|www.leboncoin.fr': ['lien', LIEN + ' — mode vacances « À faire sur le site ↗ »'],
  'src/modeVacances.js|www.ebay.fr': ['lien', LIEN + ' — mode vacances « À faire sur le site ↗ »'],
  'src/modeVacances.js|fr.vestiairecollective.com': ['lien', LIEN + ' — mode vacances « À faire sur le site ↗ »'],
  // (11 nov., ci-vert) Lots clôture d'année et « retirer ailleurs » : des liens <a>, sur SON clic.
  'src/ClotureAnnee.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted ↗ » : ventes de l’année au détail pas encore relu'],
  'src/RetirerAilleurs.jsx|www.vinted.fr': ['lien', LIEN + ' — « à faire sur le site » : retirer l’annonce sur Vinted'],
  'src/RetirerAilleurs.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « à faire sur le site » : retirer l’annonce sur Vestiaire'],
  'src/RetirerAilleurs.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « à faire sur le site » : Mes annonces Leboncoin'],
  'src/RetirerAilleurs.jsx|www.ebay.fr': ['lien', LIEN + ' — « à faire sur le site » : annonces actives eBay'],
  'src/ecrans/Compta.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir Vinted ↗ » : ventes pas encore datées (relecture du détail)'],
  'src/ecrans/Compta.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire ↗ » : ventes pas encore datées'],
  'src/retraitsVue.js|maps.apple.com': ['lien', LIEN + ' — « Itinéraire » vers le point de retrait (carte par point, retraits-visuel, 20 nov.)'],
  'src/retraitsVue.js|www.google.com': ['lien', LIEN + ' — « Itinéraire » Google Maps vers le point de retrait (hors Apple)'],
  'src/colis/lieuExact.js|maps.apple.com': ['lien', LIEN + ' — « Itinéraire » vers le lieu exact du point de retrait (adresse lue, ou « Commerce, Ville » sans ambiguïté ; 22-23 déc., retrait-lieu-exact)'],
  'src/colis/lieuExact.js|www.google.com': ['lien', LIEN + ' — « Itinéraire » Google Maps vers le lieu exact du point de retrait (hors Apple)'],
  'src/destinationAchat.js|maps.apple.com': ['lien', LIEN + ' — « Arrive à » : « Itinéraire » vers le point de CET achat (19 déc., achats-destination)'],
  'src/destinationAchat.js|www.google.com': ['lien', LIEN + ' — « Arrive à » : Google Maps vers le point de CET achat (hors Apple)'],
  'src/relaisChange.js|maps.apple.com': ['lien', LIEN + ' — « Itinéraire » vers le nouveau point relais (adresse lue dans l’e-mail)'],
  'src/relaisChange.js|www.google.com': ['lien', LIEN + ' — « Itinéraire » (Google Maps) vers le nouveau point relais'],
  'src/statsPointsRelais.js|maps.apple.com': ['lien', LIEN + ' — Achats : « ouvrir le point relais sur une carte » (nom et adresse lus, 3 déc., #1595)'],
  'src/statsPointsRelais.js|www.google.com': ['lien', LIEN + ' — Achats : le point relais sur Google Maps (hors Apple)'],
  'src/App.jsx|vercel.com': ['lien', LIEN],
  'src/App.jsx|www.autoentrepreneur.urssaf.fr': ['lien', LIEN],
  'src/App.jsx|fr.vestiairecollective.com': ['lien', LIEN],
  // (23 déc., train ext 15, concurrents-vinted) « Ouvrir Google Sheets » : une feuille vierge, sur SON toucher ; rien n'y part tout seul.
  'src/App.jsx|sheets.new': ['lien', LIEN],
  'src/ecrans/Reglages.jsx|sheets.new': ['lien', LIEN],
  'src/App.jsx|www.chronopost.fr': ['lien', LIEN],
  'src/App.jsx|www.ebay.fr': ['lien', LIEN],
  'src/App.jsx|www.google.com': ['lien', LIEN],
  'src/App.jsx|www.leboncoin.fr': ['lien', LIEN],
  'src/App.jsx|www.mondialrelay.fr': ['lien', LIEN],
  'src/App.jsx|www.vinted.fr': ['lien', LIEN],
  'src/OutilsArticlesVinted.jsx|www.vinted.fr': ['lien', LIEN],
  'src/EnLigneDeuxFois.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir sur Vinted » l’annonce en trop (Ma journée, « en ligne deux fois »)'],
  'src/SynchronisationVinted.jsx|www.vinted.fr': ['lien', LIEN],
  'src/ebayGestion.jsx|www.ebay.fr': ['lien', LIEN],
  'src/ConfigurerTransfert.jsx|mail.google.com': ['lien', LIEN],
  'src/ConfigurerTransfert.jsx|outlook.live.com': ['lien', LIEN],
  'src/ConfigurerTransfert.jsx|www.icloud.com': ['lien', LIEN],
  // (8 nov.) « Ton adresse VRM » : le pas-à-pas ouvre la messagerie choisie, sur son clic.
  'src/adresseReception.js|mail.google.com': ['lien', LIEN],
  'src/adresseReception.js|www.icloud.com': ['lien', LIEN],
  'src/adresseReception.js|outlook.live.com': ['lien', LIEN],
  'src/adresseReception.js|mail.yahoo.com': ['lien', LIEN],
  // (10 nov.) « Recevoir tes e-mails Vinted dans VRM » : Orange et Free, sur son clic.
  'src/adresseReception.js|mail.orange.fr': ['lien', LIEN],
  'src/adresseReception.js|zimbra.free.fr': ['lien', LIEN],
  'src/navigateurExtension.js|play.google.com': ['lien', LIEN],
  'src/Tournee.jsx|maps.apple.com': ['lien', LIEN + ' — « Ouvrir dans Plans » d’un point de retrait'],
  // Une origine SENTINELLE en `.invalid` (RFC 6761 : ne se résout jamais) quand
  // le domaine Vinted reçu n'est pas reconnu — rien ne part.
  'src/favorisVinted.js|invalide.invalid': ['vrm', 'origine sentinelle .invalid, jamais contactée'],
  // (5 nov.) Hôtes écrits depuis le 24 oct. sans être déclarés ici.
  // Contactés TOUT SEULS par le navigateur ⇒ une ligne de la politique :
  'src/ScannerColis.jsx|cdn.jsdelivr.net': ['politique', 'zxing'],
  'src/depensesTicket.js|cdn.jsdelivr.net': ['politique', 'tesseract'],
  'src/transporteursVisuels.js|www.chronopost.fr': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.mondialrelay.fr': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.laposte.fr': ['politique', 'logos'],
  'src/transporteursVisuels.js|vintedgo.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.relaiscolis.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.dpd.fr': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.ups.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|gls-group.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.colisprive.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|inpost.fr': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.dhl.com': ['politique', 'logos'],
  'src/transporteursVisuels.js|www.fedex.com': ['politique', 'logos'],
  // Liens ouverts d'un clic (rien ne part tout seul) :
  'src/AchatsOutils.jsx|www.vinted.fr': ['lien', LIEN + ' — « Publier sur Vinted » (valeur par défaut de lienPublier)'],
  'src/OffresVestiaire.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Répondre sur Vestiaire ↗ »'],
  'src/annulationsCompte.js|www.vinted.fr': ['lien', LIEN + ' — la conversation ou la transaction annulée'],
  'src/dac7Comptes.js|www.vinted.fr': ['lien', LIEN + ' — Vinted → Informations fiscales'],
  'src/dac7Comptes.js|assistance.leboncoin.info': ['lien', LIEN + ' — l’aide Leboncoin sur DAC7'],
  'src/histoireArticle.js|www.vinted.fr': ['lien', LIEN + ' — l’annonce, dans l’historique d’un article'],
  'src/histoireArticle.js|www.ebay.fr': ['lien', LIEN + ' — l’annonce eBay, dans l’historique d’un article'],
  'src/litiges.js|www.ebay.fr': ['lien', LIEN + ' — « Répondre sur eBay » d’un retour'],
  'src/litiges.js|www.vinted.fr': ['lien', LIEN + ' — la conversation ou la transaction du litige'],
  'src/retoursParCompte.js|www.ebay.fr': ['lien', LIEN + ' — le retour eBay d’un cas (Statistiques, retours et litiges par compte)'],
  'src/retoursParCompte.js|www.vinted.fr': ['lien', LIEN + ' — la conversation ou la transaction d’un cas (Statistiques, retours et litiges par compte)'],
  'src/prixPartout.js|www.vinted.fr': ['lien', LIEN + ' — « À faire sur le site » de Changer le prix'],
  'src/prixPartout.js|www.ebay.fr': ['lien', LIEN + ' — l’annonce eBay de Changer le prix'],
  'src/ecrans/FilsTous.jsx|www.ebay.fr': ['lien', LIEN + ' — « Voir sur eBay » d’un message eBay sans réponse possible dans VRM (sur SON clic)'],
  'src/prixPartout.js|www.leboncoin.fr': ['lien', LIEN + ' — l’annonce Leboncoin de Changer le prix'],
  'src/prixPartout.js|fr.vestiairecollective.com': ['lien', LIEN + ' — Vestiaire, « À faire sur le site »'],
  'src/communaute/accompagnement.js|vrm.center': ['vrm', 'VRM lui-même (origine par défaut du lien d’invitation)'],
  'src/smsColis.js|vrm.center': ['vrm', 'VRM lui-même (adresse de la route SMS à coller dans Raccourcis)'],
  'src/AppInstallable.jsx|vrm.center': ['vrm', 'VRM lui-même (repli du lien à installer quand `location` manque ; 24 déc., accueil-installation)'],
  'src/NavigateurIntegre.jsx|vrm.center': ['vrm', 'VRM lui-même (repli du lien « ouvrir dans Safari / Chrome » ; 24 déc., arrivee-client)'],
  // (8 nov.) App.jsx découpé (src/ecrans/*.jsx) : le code a DÉMÉNAGÉ sans changer, chaque
  // couple ci-dessous a été relu à sa ligne (un <a href>, un `lien` de pied « … ↗ », une
  // table d'adresses ouverte d'un clic) — aucun n'est contacté tout seul par le navigateur.
  'src/ecrans/Compta.jsx|www.autoentrepreneur.urssaf.fr': ['lien', LIEN + ' — « Déclarer sur autoentrepreneur.urssaf.fr »'],
  'src/ecrans/Reglages.jsx|www.autoentrepreneur.urssaf.fr': ['lien', LIEN],
  'src/ecrans/Ebay.jsx|www.ebay.fr': ['lien', LIEN + ' — Finances eBay'],
  'src/ecrans/Ebay.jsx|www.vinted.fr': ['lien', LIEN + ' — l’annonce Vinted de la même paire'],
  'src/ecrans/ReglagesPanneaux.jsx|www.vinted.fr': ['lien', LIEN + ' — « Vérifier l’installation » : le geste « ouvrir vinted.fr » (`lienGeste`, sorti d’App.jsx le 2 déc., budget-demarrage)'],
  'src/ecrans/Guide.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir vinted.fr » du guide de démarrage (PremiersPas, sorti d’App.jsx le 27 nov.)'],
  'src/ecrans/Leboncoin.jsx|www.leboncoin.fr': ['lien', LIEN + ' — la transaction Leboncoin (générer le bordereau)'],
  'src/ecrans/Leboncoin.jsx|www.vinted.fr': ['lien', LIEN + ' — l’annonce Vinted d’origine'],
  'src/ecrans/FilsTous.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » sous les non-lus Leboncoin des Messages (12 déc., leboncoin-suite)'],
  'src/ecrans/MessagesLeboncoin.jsx|www.leboncoin.fr': ['lien', LIEN + ' — « Répondre sur Leboncoin ↗ » / « Ouvrir sur Leboncoin ↗ »'],
  'src/ecrans/Reglages.jsx|www.vinted.fr': ['lien', LIEN + ' — Comptes : « Ouvrir » le site du compte (URL_SITE_COMPTE)'],
  'src/ecrans/Reglages.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — Comptes : « Ouvrir » le site du compte'],
  'src/ecrans/Reglages.jsx|www.leboncoin.fr': ['lien', LIEN + ' — Comptes : « Ouvrir » le site du compte'],
  'src/ecrans/Reglages.jsx|www.ebay.fr': ['lien', LIEN + ' — Comptes : « Ouvrir » le site du compte'],
  'src/ecrans/Reglages.jsx|vrm.center': ['vrm', 'VRM lui-même (le lien privé du widget iPhone)'],
  'src/abonnement/etatAbonnement.js|vrm.center': ['vrm', 'VRM lui-même (le lien de parrainage, 8 nov.)'],
  'src/ecrans/Reglages.jsx|discord.com': ['lien', 'connexion Discord : le navigateur y va sur le clic de la personne'],
  'src/ecrans/Reglages.jsx|vercel.com': ['lien', LIEN],
  // (20 nov., chasse-bugs) Groupes (19 nov.) : le lien d'invitation Discord que le créateur COLLE — vérifié par sa forme
  // (`lienDiscordGroupe`), jamais appelé par la page ; l'exemple du champ dans les cinq langues.
  'src/communaute/coucou.js|discord.com': ['lien', 'invitation Discord collée par le créateur du groupe (forme vérifiée, ouverte sur son clic)'],
  'src/communaute/DemandeDiscord.jsx|discord.com': ['lien', 'ouvrir Discord après un Oui (« Copier et ouvrir Discord »), sur le clic de la personne'],
  'api/_lib/demande-discord.js|discord.com': ['lien', 'adresse de webhook du salon de modération, forme vérifiée par DISCORD_WEBHOOK_RE (rien de codé en dur)'],
  'src/i18n/langues/fr/groupes.js|discord.gg': ['lien', 'exemple du champ « invitation Discord » (texte, jamais appelé)'],
  'src/i18n/langues/en/groupes.js|discord.gg': ['lien', 'exemple du champ « invitation Discord » (texte, jamais appelé)'],
  'src/i18n/langues/es/groupes.js|discord.gg': ['lien', 'exemple du champ « invitation Discord » (texte, jamais appelé)'],
  'src/i18n/langues/it/groupes.js|discord.gg': ['lien', 'exemple du champ « invitation Discord » (texte, jamais appelé)'],
  'src/i18n/langues/de/groupes.js|discord.gg': ['lien', 'exemple du champ « invitation Discord » (texte, jamais appelé)'],
  'src/ecrans/Republier.jsx|www.vinted.fr': ['lien', LIEN + ' — « compléter sur Vinted » (page de modification de l’annonce)'],
  'src/ecrans/Vestiaire.jsx|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir » l’annonce encore en ligne sur Vinted'],
  'src/ecrans/Vestiaire.jsx|fr.vestiairecollective.com': ['lien', LIEN + ' — « Répondre sur Vestiaire ↗ »'],
  'src/enLigneLbc.js|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir « Mes annonces » sur leboncoin.fr ↗ »'],
  // (16 nov., bancs-rouges-a) couples écrits du 11 au 15 nov. sans être déclarés ici, relus à leur ligne.
  'src/CarteVentes.jsx|api-adresse.data.gouv.fr': ['politique', 'carteventes'],
  'src/aRetirerAilleurs.js|www.leboncoin.fr': ['lien', LIEN + ' — « à faire sur le site » (LIEN_SITE, un <a> de ARetirerAilleurs.jsx)'],
  'src/aRetirerAilleurs.js|www.ebay.fr': ['lien', LIEN + ' — « à faire sur le site » (LIEN_SITE)'],
  'src/aRetirerAilleurs.js|fr.vestiairecollective.com': ['lien', LIEN + ' — « à faire sur le site » (LIEN_SITE)'],
  'src/aRetirerAilleurs.js|www.vinted.fr': ['lien', LIEN + ' — « à faire sur le site » (LIEN_SITE)'],
  'src/accompagnement.js|www.vinted.fr': ['lien', LIEN + ' — « ensuite » de l’accompagnement (`dehors: true`, les brouillons Vinted)'],
  'src/alertesSeuils.js|entreprendre.service-public.gouv.fr': ['lien', LIEN + ' — la source officielle citée sous un seuil'],
  'src/alertesSeuils.js|eur-lex.europa.eu': ['lien', LIEN + ' — la directive DAC7 citée sous un seuil'],
  'src/notifsBonMoment.js|vrm.center': ['vrm', 'VRM lui-même (base de `new URL` pour juger un lien de notification, jamais appelée)'],
  'src/ouVendre.js|www.vinted.fr': ['lien', LIEN + ' — les sources des frais (OuVendre.jsx)'],
  'src/ouVendre.js|www.leboncoin.fr': ['lien', LIEN + ' — les sources des frais (OuVendre.jsx)'],
  'src/parcoursArrivee.js|www.leboncoin.fr': ['lien', LIEN + ' — « Ouvrir Leboncoin » du parcours d’arrivée'],
  'src/parcoursArrivee.js|www.vestiairecollective.com': ['lien', LIEN + ' — « Ouvrir Vestiaire » du parcours d’arrivée'],
  'src/retoursAchat.js|www.vinted.fr': ['lien', LIEN + ' — la transaction ou la conversation du retour'],
  'src/deuxComptes.js|www.vinted.fr': ['lien', LIEN + ' — « Ouvrir sur Vinted » une des deux annonces (deux comptes, même paire)'],
  'src/kops/KopsResume.jsx|kops.gg': ['lien', LIEN + ' — « Ouvrir mes achats » sur l’outil de ses comptes d’achat (un onglet à lui, jamais appelé par VRM)'],
  'src/outilSuivi.js|kops.gg': ['lien', LIEN + ' — « Ouvrir Kops » du suivi de connexion (5.578, un onglet à lui, jamais appelé par VRM)'],
  'src/mesSites/regle.js|www.vinted.fr': ['lien', LIEN + ' — « Mes sites » : le geste « Ouvrir » ouvre le site dans un onglet, sur SON toucher (window.open de MesSites.jsx, jamais appelé par VRM ; 17 déc., sites-et-vinted)'],
  'src/mesSites/regle.js|www.leboncoin.fr': ['lien', LIEN + ' — « Mes sites » : le geste « Ouvrir » ouvre « Mes annonces » dans un onglet, sur SON toucher (window.open de MesSites.jsx, jamais appelé par VRM ; 17 déc., sites-et-vinted)'],
  'src/mesSites/regle.js|www.vestiairecollective.com': ['lien', LIEN + ' — « Mes sites » : le geste « Ouvrir » ouvre le site dans un onglet, sur SON toucher (window.open de MesSites.jsx, jamais appelé par VRM ; 17 déc., sites-et-vinted)'],
  'src/premiersPas/regle.js|www.vinted.fr': ['lien', LIEN + ' — « Premiers pas » : le geste « Ouvrir Vinted » ouvre le site dans un onglet, sur SON toucher (window.open, jamais appelé par VRM ; 15 déc., premier-jour)'],
  'src/premiersPas/regle.js|www.leboncoin.fr': ['lien', LIEN + ' — « Premiers pas » : le geste « Ouvrir Leboncoin » ouvre le site dans un onglet, sur SON toucher (window.open, jamais appelé par VRM ; 15 déc., premier-jour)'],
  'src/premiersPas/regle.js|www.vestiairecollective.com': ['lien', LIEN + ' — « Premiers pas » : le geste « Ouvrir Vestiaire » ouvre le site dans un onglet, sur SON toucher (window.open, jamais appelé par VRM ; 15 déc., premier-jour)'],
  'src/premiersPas/regle.js|kops.gg': ['lien', LIEN + ' — « Premiers pas » : le geste « Ouvrir Kops » ouvre le site dans un onglet, sur SON toucher (window.open, jamais appelé par VRM ; 15 déc., premier-jour)'],
  'src/outilSuivi.js|v-tools.com': ['lien', LIEN + ' — « Ouvrir VTools » du suivi de connexion (5.578, un onglet à lui, jamais appelé par VRM)'],
  'src/bots.js|kops.gg': ['lien', LIEN + ' — la liste unique des outils d’achat (`origine` : où OUVRIR l’outil, sur SON toucher ; jamais appelé par VRM — 23 déc., ext. 5.785 `botstout`)'],
  'src/bots.js|v-tools.com': ['lien', LIEN + ' — la liste unique des outils d’achat (`origine` : où OUVRIR l’outil, sur SON toucher ; jamais appelé par VRM — 23 déc., ext. 5.785 `botstout`)'],
  'src/bots.js|souk.to': ['lien', LIEN + ' — la liste unique des outils d’achat (`origine` : où OUVRIR l’outil, sur SON toucher ; jamais appelé par VRM — 23 déc., ext. 5.785 `botstout`)'],
  'src/ecrans/AnnoncesEgalite.jsx|www.vinted.fr': ['lien', LIEN + ' — une annonce SANS N° touchée dans Annonces : sa page Vinted ouverte dans un onglet, sur SON toucher (23 déc., annonces froides)'],
  'src/outilSuivi.js|souk.to': ['lien', LIEN + ' — « Ouvrir Souk » du suivi de connexion (21 déc., ext. 5.753 `soukcapte`, un onglet à lui, jamais appelé par VRM)'],
  // (24 oct.) Le SERVEUR lit le statut public des colis (api/_lib/transporteurs-lecture.js).
  'api/_lib/transporteurs-lecture.js|ws.chronopost.fr': ['politique', 'transp'],
  'api/_lib/transporteurs-lecture.js|carrier.vintedgo.com': ['politique', 'transp'],
  'api/_lib/transporteurs-lecture.js|www.mondialrelay.fr': ['politique', 'transpmr'],
  // (13 nov., lot 89) Colissimo / La Poste (« Suivi v2 ») et UPS (« Tracking »), lus par le serveur avec la clé de l'installation.
  'api/_lib/transporteurs-lecture.js|lgonxzrzjcqthjtbdpzo.supabase.co': ['politique', 'base'],
  'api/_lib/transporteurs-lecture.js|vrm.center': ['vrm', 'le User-Agent honnête de VRM'],
  'src/facturePro/messageConversation.js|vrm.center': ['vrm', 'VRM lui-même (le lien d’exemple de l’aperçu du message de facture, jamais appelé — 29 nov., factures-acheteur-2)'],
};
// (24 oct.) Ce que la politique doit dire même si l'hôte n'est pas écrit dans
// ces fichiers : Mondial Relay est AUSSI lu depuis le navigateur, par
// l'extension (sa voie de secours, la même route `_mvc`), quand il refuse le
// serveur — avec le n° ET le code postal.
const DECLARATIONS = [
  { quoi: 'Mondial Relay (secours : statut lu par l’extension, n° + code postal, depuis le navigateur)', service: /Mondial Relay/, role: /statut public des colis/i, donnee: /code postal[\s\S]*(navigateur|extension)/i },
];

function couplesDuCode(fichiers) {
  const out = new Map();
  for (const [rel, texte] of fichiers) {
    sansCommentaires(texte).split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/https:\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi)) {
        const k = rel + '|' + m[1].toLowerCase();
        if (!out.has(k)) out.set(k, []);
        out.get(k).push(i + 1);
      }
    });
  }
  return out;
}
const texteCellule = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
function lignesPolitique(html) {
  return [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => texteCellule(c[1]))).filter((c) => c.length >= 3);
}

function juger(fichiers, politique, { muet = false } = {}) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!muet) console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
  const couples = couplesDuCode(fichiers);
  const lignes = lignesPolitique(politique);
  dit(lignes.length > 5, 'le tableau des prestataires de la politique se lit', lignes.length + ' lignes');
  const inconnus = [...couples.keys()].filter((k) => !COUPLES[k]);
  dit(inconnus.length === 0, 'chaque adresse https:// du code est dans la liste fermée (politique · lien · VRM · éteint · recopie)', inconnus.map((k) => k + ':' + couples.get(k)[0]).join(' · '));
  for (const [k, [classe, quoi]] of Object.entries(COUPLES)) {
    if (!couples.has(k)) { if (!muet) console.log('ℹ️  ' + k + ' : plus écrit dans le code (rien à exiger)'); continue; }
    if (classe !== 'politique') continue;
    const hote = k.split('|')[1], u = USAGES[quoi], service = SERVICE[hote];
    const ligne = lignes.find((c) => service.test(c[0]) && u.role.test(c[1]) && u.donnee.test(c[2]));
    dit(!!ligne, `${k.split('|')[0]} contacte ${hote} (${u.quoi}) : une ligne de la politique nomme le service, dit à quoi il sert ici et qui l’envoie`, ligne ? '« ' + ligne[1].slice(0, 70) + ' »' : 'aucune ligne');
  }
  for (const d of DECLARATIONS) {
    const ligne = lignes.find((c) => d.service.test(c[0]) && d.role.test(c[1]) && d.donnee.test(c[2]));
    dit(!!ligne, `la politique déclare ${d.quoi}`, ligne ? '« ' + ligne[2].slice(0, 70) + ' »' : 'aucune ligne');
  }
  const eteints = Object.entries(COUPLES).filter(([k, [c]]) => c === 'eteint' && couples.has(k));
  if (!muet) for (const [k, [, quoi]] of eteints) console.log('ℹ️  ' + k + ' : ' + quoi);
  return ko;
}

const SERVEUR = ['api/_lib/transporteurs-lecture.js'];
function lireFichiers() {
  const out = [];
  (function marche(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) marche(p); else if (/\.(jsx?|mjs)$/.test(f)) out.push([((r) => (r === 'src/ecrans/Comptabilite.jsx' ? 'src/App.jsx' : r))(path.relative(R, p).split(path.sep).join('/')), fs.readFileSync(p, 'utf8')]);   /* (22 nov.) Comptabilite = App.jsx découpé */ } })(path.join(R, 'src'));
  // (24 oct.) + les fichiers SERVEUR qui contactent un tiers au nom du vendeur.
  for (const rel of SERVEUR) { const p = path.join(R, rel); if (fs.existsSync(p)) out.push([rel, fs.readFileSync(p, 'utf8')]); }
  return out;
}

const fichiers = lireFichiers();
const politique = fs.readFileSync(path.join(R, 'public', 'legal', 'confidentialite.html'), 'utf8');
let ko = juger(fichiers, politique);
if (PROUVE) {
  console.log('\n── --prouve : la politique ou le code réaffaibli doit repasser au ROUGE');
  const sansLigne = (motif) => politique.replace(new RegExp('<tr>(?:(?!</tr>)[\\s\\S])*' + motif + '(?:(?!</tr>)[\\s\\S])*</tr>\\s*'), '');
  const MUT = [
    ['la ligne « points relais (écran Achats) » retirée', () => [fichiers, sansLigne('points relais où arrivent tes colis')]],
    ['la ligne Achats dit « le serveur » au lieu du navigateur', () => [fichiers, politique.replace('Adresse du point relais, envoyée par ton navigateur (ton adresse IP)', 'Adresse du point relais, envoyée par le serveur VRM')]],
    ['la ligne « carte de tes ventes » retirée', () => [fichiers, sansLigne('carte de tes ventes')]],
    ['la ligne jsDelivr retirée', () => [fichiers, sansLigne('jsDelivr')]],
    ['la ligne jsDelivr ne cite plus ZXing ni Tesseract', () => [fichiers, politique.replace(', la lecture du code-barres d’un colis à la caméra quand le téléphone ne sait pas le lire seul (ZXing) et la lecture d’un ticket de dépense photographié (Tesseract)', '')]],
    // (16 nov.) les logos sont dessinés dans l'app depuis le 10 nov. (aucune requête) : la ligne de la politique est retirée ;
    // la mutation remet un logo chargé depuis le site du transporteur ⇒ il doit être déclaré.
    ['un logo de transporteur rechargé depuis son site, non déclaré', () => [fichiers.map(([f, t]) => [f, f === 'src/transporteursVisuels.js' ? t + '\nconst icone = `https://www.chronopost.fr/favicon.ico`;\n' : t]), politique]],
    ['la ligne des photos Discord retirée', () => [fichiers, sansLigne('Photo de profil Discord')]],
    ['la ligne Chronopost / Vinted Go retirée', () => [fichiers, sansLigne('Chronopost \\(groupe La Poste\\)')]],
    ['la ligne Mondial Relay ne dit plus le secours par le navigateur', () => [fichiers, politique.replace('envoyés depuis ton navigateur par l’extension VRM', 'envoyés par le serveur VRM')]],
    ['la ligne Mondial Relay ne dit plus que le serveur VRM l’appelle', () => [fichiers, politique.replace('envoyés par le serveur VRM (son adresse IP, pas la tienne) ; en secours, quand Mondial Relay refuse le serveur, ', '')]],
    ['un nouvel hôte contacté par le serveur des transporteurs, non déclaré', () => [fichiers.map(([f, t]) => [f, f === 'api/_lib/transporteurs-lecture.js' ? t + '\nconst sonde = () => fetch(`https://suivi.exemple-tiers.com/v1/x`);\n' : t]), politique]],
    ['un nouvel hôte appelé par le navigateur, non déclaré', () => [fichiers.map(([f, t]) => [f, f === 'src/App.jsx' ? t + '\nconst sonde = () => fetch(`https://api.exemple-tiers.com/v1/x`);\n' : t]), politique]],
  ];
  let prouvees = 0;
  for (const [nom, f] of MUT) {
    const [fi, po] = f();
    if (po === politique && fi === fichiers) { console.log('❌ mutation « ' + nom + ' » : le texte visé n’existe plus'); ko++; continue; }
    const n = juger(fi, po, { muet: true });
    if (n > 0) { prouvees++; console.log(`✅ mutation « ${nom} » ⇒ ${n} contrôle(s) rouge(s)`); }
    else { ko++; console.log(`❌ mutation « ${nom} » : TOUT reste vert — le contrôle ne la voit pas`); }
  }
  console.log(`${prouvees}/${MUT.length} mutations attrapées.`);
}
console.log(ko ? `\n${ko} contrôle(s) rouge(s).` : '\nChaque service que le navigateur contacte tout seul est déclaré dans la politique, avec son usage.');
process.exit(ko ? 1 : 0);
