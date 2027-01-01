// LES PETITS MORCEAUX DE L'OUVERTURE, RÉUNIS (1er janv. 2027) — récit et mesures : docs/passation/2027-01-01-premier-chargement.md
// La découpe (scripts/_pieces-eclatees.cjs) laisse des centaines de morceaux de moins de 20 Ko qui partent TOUJOURS ensemble. Deux morceaux :
//   · « ouverture » : lus par les huit écrans mesurés (Ma journée, Ventes, Annonces, Achats, Messages, Stock, Argent, E-mails) ;
//   · « listes » : lus par les cinq premiers, par aucun des trois autres.
// La liste est un relevé ; la RÈGLE, au build, décide : un module n'est réuni que si TOUT ce qu'il importe est déjà là (le morceau de la page,
// React) ou réuni aussi. Un morceau réuni n'importe donc pas ceux qui l'importent, même quand le code bouge (une liste seule avait
// fait cinq boucles dès la fusion suivante) ; l'audit relit le build livré et rougit à la première boucle. Un module qui ne remplit plus la règle retourne où Rollup le mettait, sans erreur.
// Une pièce découpée est reconnue par un nom qu'elle exporte (`fichier#nom`), jamais par son numéro : il change à chaque modification.
// Jamais ici : une feuille de style (la cascade bougerait), un module de l'accueil public ou de /tarifs. La garde : scripts/audit-morceaux-reunis.cjs.
'use strict';
const GROUPES = {
  ouverture: [
    'api/_lib/ebay-crm-regle.js', 'api/_lib/plan-regle.js#USAGES_IA_OFFERTE', 'api/_lib/ventes-email-sites.js', 'src/accueil/tempsGagne.js#GESTES',
    'src/accueilReste/aides.js#JOURS_NEUF', 'src/accueilReste/aides.js#JOUR_MS', 'src/accueilReste/aides.js#compteNeuf',
    'src/accueilReste/aides.js#jourDuCompte', 'src/articles/modele.js#CLE_ARTICLES', 'src/articles/modele.js#ETATS_FILTRE',
    'src/articles/modele.js#NOM_SITE', 'src/articles/modele.js#STATUTS_EN_LIGNE', 'src/articles/modele.js#cleDefaut',
    'src/articles/modele.js#cleSite', 'src/articles/modele.js#str', 'src/articles/numerosSites.js', 'src/articles/sources.js',
    'src/capteNotif/arrivee.js#SELECT_JOURNAL_CAPTE', 'src/ceQuiRapporte.js#cleMarque', 'src/ceQuiRapporte.js#sansAccents',
    'src/ceQuiRapporte.js#texteNormal', 'src/colisPartis/regle.js', 'src/composants/Bouton.jsx', 'src/composants/icones.jsx', 'src/crm/api.js',
    'src/dateParis.js', 'src/decisions/regle.js', 'src/ebay/espace.js#PAR_CLE', 'src/ebay/espace.js#PAR_SEC', 'src/ebay/espace.js#RUBRIQUES',
    'src/ebay/espace.js#observateursAnnonce', 'src/ebay/numeroEbay.js', 'src/ebayRequetes.js', 'src/etiquetage/modeles.js#CLE_DEPART',
    'src/facturePro/DemandeFacturesPorte.jsx', 'src/facturePro/couleurs.js', 'src/facturePro/fiche.js', 'src/feteVente.js', 'src/fusionNuage.js',
    'src/gestesHorsLigne.js', 'src/guides/premiereFois.js', 'src/i18n/langues/fr/commun.js', 'src/ia/temoin.js',
    'src/journalVrmPlus.js#evenementsNumeros', 'src/journalVrmPlus.js#evenementsRetraitsPartout', 'src/journalVrmPlus.js#ms',
    'src/journalVrmPlus.js#txt', 'src/natif/Segmente.jsx', 'src/natif/ile.js', 'src/natif/v4.jsx#BoutonBlanc', 'src/notifications/ouvrir.js',
    'src/notifsBonMoment.js', 'src/publier/moteurIA.js', 'src/robot/dessin.js', 'src/robot/dits.js', 'src/robot/ia/robotDit.js',
    'src/robot/parole.js#publierVus', 'src/robot/parole.js#vus', 'src/ventesEmailSites.js', 'src/vuesFavoris.js#CLE_VUES_FAVORIS',
  ],
  listes: [
    'api/_lib/marque-lue.js', 'api/_lib/statut-commande.js#jourParisSc', 'api/_lib/statut-commande.js#limiteDepasseeSc',
    'api/_lib/ventes-regle.js#lbcAnnulee', 'src/ChatPortal.jsx', 'src/achats/statsAchatsLigne.js#CLE_STATS_ACHATS',
    'src/achats/statsAchatsLigne.js#ETATS_ACHAT_LIGNE', 'src/achats/statsAchatsLigne.js#EVT_STATS_ACHATS',
    'src/achats/statsAchatsLigne.js#MOIS_PUBLIES', 'src/achats/statsAchatsLigne.js#SITES_ACHATS', 'src/achats/statsAchatsLigne.js#depuisPublication',
    'src/achats/statsAchatsLigne.js#ligneStatsAchat', 'src/achats/statsAchatsLigne.js#str', 'src/achatsDoubles.js',
    'src/agir/Agir.jsx#BoutonReconfirmer', 'src/agir/Agir.jsx#eur', 'src/argent/constatsDecisions.js#CLE_ATTENTE_VENTE',
    'src/argent/constatsDecisions.js#CLE_DE_COTE', 'src/argent/constatsDecisions.js#CLE_STOCK_CONSTATS', 'src/argent/constatsDecisions.js#J',
    'src/argent/constatsDecisions.js#MOTIFS_DE_COTE', 'src/argent/constatsDecisions.js#cents', 'src/argent/constatsDecisions.js#cleMois',
    'src/argent/constatsDecisions.js#deCoteDuNumero', 'src/argent/constatsDecisions.js#fini', 'src/argent/constatsDecisions.js#motifDeCote',
    'src/argent/constatsDecisions.js#pad', 'src/argent/constatsDecisions.js#un', 'src/attenteBornee.js', 'src/aujourdhui/destinations.js',
    'src/avisNegatif.js', 'src/ceQuiRapporte.js#AUTRES', 'src/ceQuiRapporte.js#eclaterReleveLots', 'src/comptaJuste/ComptaJuste.jsx#eurC',
    'src/correspondances.js#COULEUR_VERS_LBC', 'src/coutReel.js#netDeVenteRangee', 'src/ebay/apresVente.js', 'src/ebay/tableau.js#ATTEND_TOI',
    'src/ebay/tableau.js#OUVERT', 'src/ebay/tableau.js#datesVersementEbay', 'src/ebay/tableau.js#litigesOuverts',
    'src/enAttente.js#ORIGINE_EN_ATTENTE', 'src/enAttente.js#cleDefaut', 'src/enAttente.js#estEnAttente', 'src/enAttente.js#ms',
    'src/enAttente.js#numeroDeMarque', 'src/enAttente.js#str', 'src/enAttente/marquesLues.js', 'src/enAttente/marquesRegle.js',
    'src/enAttente/reprise.js#cleDefaut', 'src/enAttente/reprise.js#originesReprise', 'src/enAttente/reprise.js#str', 'src/factureAchat.js',
    'src/fraisPlateformes.js#ORDRE', 'src/fraisPlateformes.js#c', 'src/fraisPlateformes.js#eurLu', 'src/fraisPlateformes.js#fraisParPlateforme',
    'src/fraisPlateformes.js#jourOk', 'src/gardePrix.js#GARDE_SEUIL_BORNES', 'src/gardePrix.js#GARDE_SEUIL_DEFAUT', 'src/gardePrix.js#gardePrixRegle',
    'src/gardePrix.js#gardeSeuil', 'src/impression/lotSimple.js', 'src/journeeHorsLigne.js#cleGeste', 'src/journeeHorsLigne.js#jourLocal',
    'src/journeeHorsLigne.js#txValide', 'src/journeeHorsLigne.js#txt', 'src/litiges/montresVentes.js', 'src/meilleuresSources.js',
    'src/messages/avatarPersonne.js', 'src/modePaiement.js', 'src/montantsEbay.js', 'src/natif/Carte.jsx', 'src/natif/Faits.jsx',
    'src/natif/RangeeArticle.jsx', 'src/natif/ecrans/RelancesVentes.jsx', 'src/natif/relier-anim.js', 'src/numerosAccord.js',
    'src/offresVestiaire.js', 'src/offresVinted.js#etatOffreVinted', 'src/offresVinted.js#texte', 'src/operations/atelier.js',
    'src/publier/avantPublier.js#str', 'src/publier/avantPublier.js#txDe', 'src/publier/defauts.js#MOTS_DEFAUT', 'src/publier/defauts.js#TOUS',
    'src/publier/defauts.js#TYPES_CRITIQUES', 'src/publier/defauts.js#TYPES_NETS', 'src/publier/defauts.js#norm', 'src/publier/listes.js',
    'src/recapVente.js#ETAPES_VENTE', 'src/recapVente.js#friseVente', 'src/recapVente.js#ms', 'src/reconnu/pourquoiTrace.js', 'src/reconnu/regle.js',
    'src/reglesAuto.js#MASQUER_CLE', 'src/reglesAuto.js#MASQ_V', 'src/relaisColis.js', 'src/relierExt/deltas.js', 'src/republier/photosRepub.js',
    'src/republier/retouchePhoto.js#BORNES_RETOUCHE', 'src/republier/retouchePhoto.js#CADRES_RETOUCHE',
    'src/republier/retouchePhoto.js#PHOTOS_REPUB_MAX', 'src/republier/retouchePhoto.js#RETOUCHE_NEUTRE', 'src/republier/retouchePhoto.js#arrondi',
    'src/republier/retouchePhoto.js#borne', 'src/republier/retouchePhoto.js#bornerRetouche', 'src/republier/retouchePhoto.js#cleDePhoto',
    'src/republier/retouchePhoto.js#cleOk', 'src/republier/retouchePhoto.js#estPhotoVinted', 'src/republier/retouchePhoto.js#listePhotosRepub',
    'src/republier/retouchePhoto.js#planPhotos', 'src/republier/retouchePhoto.js#retoucheCourte', 'src/republier/retouchePhoto.js#retoucheNeutre',
    'src/republierMain.js', 'src/retoursStock.js', 'src/retraitQr.js', 'src/sortieSansVente.js#CLE_SORTIES_SANS_VENTE',
    'src/sortieSansVente.js#MOTIFS_SORTIE', 'src/sortieSansVente.js#estObjet', 'src/sourceAchats.js#CLE_SOURCES', 'src/sourceAchats.js#LIB',
    'src/sourceAchats.js#SOURCES_CONNUES', 'src/sourceAchats.js#horsParNumero', 'src/sourceAchats.js#sansAccents', 'src/sourceAchats.js#sourceSaisie',
    'src/sourceAchats.js#str', 'src/statsPointsRelais.js#str', 'src/statsTransporteurs.js#CLE_PUB_NON_RETIRES',
    'src/statsTransporteurs.js#CLE_PUB_TRANSP', 'src/statsTransporteurs.js#SITES', 'src/statsTransporteurs.js#clePubTransp',
    'src/statsVentes.js#SEUILS_DORT', 'src/statsVentes.js#TRANCHES_PRIX', 'src/statsVentes.js#stockQuiDort', 'src/statsVentes.js#tranchePrix',
    'src/variantesMessage.js', 'src/venteLot.js', 'src/ventePersonnelle.js', 'src/ventes/nombresListeVentes.js', 'src/ventesEcran.js#ETATS',
    'src/verificationArticle.js', 'src/vestiaire/acheteurVc.js', 'src/vitesseEnvoi.js#CLE_VITESSE', 'src/vitesseEnvoi.js#EVT_VITESSE',
    'src/vitesseEnvoi.js#str',
  ],
};
const PIECE = /^(.*)\.(?:piece|section)\d+(\.jsx?)$/;
const estReact = (id) => id === '\0commonjsHelpers.js' || /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/.test(id);   // l'aide CommonJS AVEC React : ailleurs, index et react s'importent l'un l'autre

// Ce qu'un module lit vraiment. Importer un fichier découpé, c'est lire la pièce qui porte le nom (et celles qu'il importe « nues », à effet),
// pas toutes ses pièces. Dans le doute (nom introuvable, `import *`), tout.
function dependances(id, info) {
  const x = info(id); if (!x) return [];
  const noeuds = ((x.ast && x.ast.body) || []).filter((n) => n.source);
  const sources = [...new Set(noeuds.map((n) => n.source.value))];
  if (sources.length !== x.importedIds.length) return x.importedIds;
  const vers = new Map(sources.map((s, i) => [s, x.importedIds[i]])), lus = new Set();
  for (const n of noeuds) {
    const t = vers.get(n.source.value), y = info(t), m = PIECE.exec(id);
    const pieces = y && !PIECE.test(t) ? y.importedIds.filter((p) => { const q = PIECE.exec(p); return q && q[1] + q[2] === t; }) : [];
    if (!pieces.length || (m && m[1] + m[2] === t)) { lus.add(t); continue; }
    const noms = n.type === 'ImportDeclaration' ? n.specifiers.map((s) => (s.type === 'ImportSpecifier' ? s.imported.name || s.imported.value : s.type === 'ImportDefaultSpecifier' ? 'default' : '*'))
      : n.type === 'ExportNamedDeclaration' ? n.specifiers.map((s) => s.local.name || s.local.value) : ['*'];
    const de = noms.map((nom) => pieces.find((p) => (info(p).exports || []).includes(nom)));
    if (de.some((p) => !p)) { y.importedIds.forEach((p) => lus.add(p)); continue; }
    de.forEach((p) => lus.add(p));
    const nus = ((y.ast && y.ast.body) || []).filter((b) => b.type === 'ImportDeclaration' && !b.specifiers.length).map((b) => b.source.value);
    const sy = [...new Set(((y.ast && y.ast.body) || []).filter((b) => b.source).map((b) => b.source.value))];
    if (sy.length !== y.importedIds.length) y.importedIds.forEach((p) => lus.add(p)); else nus.forEach((s) => lus.add(y.importedIds[sy.indexOf(s)]));
  }
  return [...lus];
}

// Le rangement d'un build : Map module → morceau. `ids` : tous les modules ; `info` : `getModuleInfo` de Rollup.
function ranger(racine, ids, info) {
  const memo = new Map(), deps = (id) => { let d = memo.get(id); if (!d) memo.set(id, d = dependances(id, info)); return d; };
  const page = new Set(), pile = ids.filter((id) => (info(id) || {}).isEntry);   // le morceau de la page, et ce qu'il importe
  while (pile.length) { const id = pile.pop(); if (page.has(id)) continue; page.add(id); pile.push(...deps(id)); }
  const parNom = new Map();
  for (const id of ids) {
    if (!id.startsWith(racine + '/')) continue;
    const r = id.slice(racine.length + 1), p = PIECE.exec(r);
    if (!p) parNom.set(r, id); else for (const nom of (info(id) || {}).exports || []) parNom.set(p[1] + p[2] + '#' + nom, id);
  }
  const ou = new Map();
  for (const [g, l] of Object.entries(GROUPES)) {
    const m = new Set(l.map((n) => parNom.get(n)).filter((id) => id && !page.has(id) && !ou.has(id)));
    for (let n = -1; n !== m.size;) { n = m.size; for (const id of m) if (!deps(id).every((d) => m.has(d) || ou.has(d) || page.has(d) || estReact(d))) m.delete(id); }
    m.forEach((id) => ou.set(id, g));
  }
  return ou;
}

// La fonction `manualChunks` de Rollup. Le rangement se calcule une fois par build (≈ une seconde), au premier module demandé.
function morceaux(racine) {
  let ou = null, de = null;
  return (id, { getModuleIds, getModuleInfo }) => {
    if (estReact(id)) return 'react';
    if (!ou || de !== getModuleInfo) { de = getModuleInfo; ou = ranger(racine, [...getModuleIds()], getModuleInfo); }
    return ou.get(id);
  };
}
module.exports = { GROUPES, PIECE, dependances, ranger, morceaux };
