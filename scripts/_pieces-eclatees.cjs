// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES PIÈCES D'ÉCRANS, ÉCLATÉES AU BUILD (30 déc., v18-allege — budget-vitesse)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// `src/ecrans/PiecesEcrans.jsx` (28 pièces sorties d'App.jsx le 28 déc. : lignes de ventes, conversations, fil,
// répartitions, Bien démarrer, CGV…) est UN module : Ma journée, Ventes, Annonces, Achats, Messages et E-mails en
// téléchargeaient les ≈ 19 Ko compressés à l'ouverture pour une ou deux pièces chacun (couverture : 93 % jamais
// exécutés). Au BUILD seulement (vite.config.js, `piecesEclatees`), comme les sections de Comptabilite : le dépôt
// NE CHANGE PAS (les balises de découpe d'App.jsx et les audits le lisent tel quel), `vite dev` le sert tel quel.
// Le fichier livré devient un « relais » :
//   · chaque groupe de déclarations de tête qui se lisent l'une l'autre (composante fortement connexe) part dans
//     son module (`PiecesEcrans.piece<N>.jsx`, même dossier : les chemins relatifs ne bougent pas), avec ses seuls
//     imports, et importe des autres groupes ce qu'il lit — même texte, même ordre ;
//   · le relais ré-exporte chaque pièce de son module : les écrans importent toujours `./PiecesEcrans.jsx` ;
//   · un import qui a un effet à l'évaluation (ou des feuilles de style) RESTE importé, nu, par le relais, à sa
//     place (la règle de scripts/_sections-differees.cjs `examinerModule`) : rien n'est évalué plus tard qu'avant,
//     la cascade ne bouge pas ; un import « nu » (le français d'une entrée) reste en tête.
//   · une déclaration dont l'évaluation fait quelque chose (`const x = creer()`, hors constructions connues) : son
//     module est importé, nu, par le relais — il s'évalue au même moment qu'avant.
//   · un `let`/`var` reste dans le module de chaque déclaration qui l'écrit (une liaison importée ne s'écrit pas) ;
//     une instruction de tête (`for`, appel) part avec tout ce qu'elle touche et s'évalue par le relais ;
//     les modules à effet s'évaluent dans l'ordre du fichier (réunis sinon) ; `export … from` reste dans le relais.
// Refusé (le fichier reste d'un seul tenant, et le build le dit) : un fichier dans une boucle d'imports statiques ; `import.meta` ; un export par défaut sans nom ;
// une déstructuration en tête ; un import réécrit.
// La garde : scripts/audit-pieces-eclatees.cjs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SUFFIXE = '.piece';
// Les fichiers éclatés (chemins depuis la racine).
// (30 déc.) PiecesEcrans, puis les modules du morceau App dont App.jsx (ou ce qu'il importe au démarrage) ne lit qu'une partie —
// mesuré sur la composition du build (au moins ≈ 1,5 Ko que le morceau App ne lit pas) : le reste part avec les écrans qui le lisent.
const FICHIERS = ['src/ecrans/PiecesEcrans.jsx',
  'src/CascadeVente.jsx', 'src/VerrouCode.jsx', 'src/aDistance.js', 'src/abonnement/PlansSoloPro.jsx', 'src/abonnement/numerosOffre.js',
  'src/abonnement/offresApp.js', 'src/abonnement/plateformeOffre.js', 'src/accueilReste/aides.js', 'src/accueilReste/essaiBilan.js',
  'src/accueilSites.js', 'src/achats/filtresAchats.js', 'src/achats/nombresAchatsSites.js', 'src/achats/statsAchatsLigne.js',
  'src/achats/vitrineRetraits.js', 'src/achatsARelier.js', 'src/achatsHorsRelier.js', 'src/achatsSourcing.js', 'src/agentVrm.js',
  'src/agir/Agir.jsx', 'src/agir/porte.js', 'src/aideEcrans.js', 'src/alertesPlantages.js', 'src/annonceVinted.js', 'src/annulerCommandes.js',
  'src/arriveeAchat.js', 'src/atelier/reconnaissance.js', 'src/atelierArrivee.js', 'src/automatisationsEtat.js', 'src/beneficeArticle.js',
  'src/bilanSynchronisation.js', 'src/calculParesseux.js', 'src/capteNotif/arrivee.js', 'src/caseCapacite.js', 'src/communaute/accompagnement.js',
  'src/compteBloque.js', 'src/compteRestreint.js', 'src/comptesEntreprise.js', 'src/configurationDepart.js', 'src/controleNuit.js',
  'src/coutAchatNet.js', 'src/coutVente.js', 'src/design/carteChiffres.js', 'src/discretion.js', 'src/douchette.js', 'src/ebay/argentDevise.js',
  'src/ecransGardes.jsx', 'src/emballages.js', 'src/erreurLisible.js', 'src/etiquetage/modeles.js', 'src/etiquetteNumero.js',
  'src/extension/peutFaire.js', 'src/ficheProduit.js', 'src/fournisseurs.js', 'src/fusionFiches.js', 'src/gardePrix.js', 'src/gardesAutomatismes.js',
  'src/gestesSites.js', 'src/ideesArgent/venteMain.js', 'src/importAchatsCsv.js', 'src/importDepart.js', 'src/impression/tampons.js',
  'src/impression/thermique.js', 'src/infosPaire.js', 'src/inventaire.js', 'src/inventaireHorsLigne.js', 'src/journalNotifs.js',
  'src/journalPrixAchat.js', 'src/kopsRetours.js', 'src/liaisonEtat.js', 'src/litigeFil.js', 'src/lotRelance.js', 'src/lotsAchetes.js',
  'src/messages/v4Messages.js', 'src/messagesLisibles.js', 'src/mesureDemarrage.js', 'src/microEntreprise.js', 'src/modelesDescription.js',
  'src/natif/CompteV4.jsx', 'src/natif/Coque.jsx', 'src/natif/Jeu.jsx', 'src/natif/ListeOrdonnee.jsx', 'src/navigation/reglagesSites.js',
  'src/negociationPaliers.js', 'src/noteAcheteur.js', 'src/offresCroisees.js', 'src/offresGarde.js', 'src/offresSures.js', 'src/offresVinted.js',
  'src/ouRanger.js', 'src/outilSuivi.js', 'src/parametres/categories.js', 'src/parcoursArrivee.js', 'src/parcoursNouveau/regle.js',
  'src/parcoursVestiaire.js', 'src/parrainage/parrainage.js', 'src/pays.js', 'src/periodeCalendrier.js', 'src/photoCarton.js', 'src/photoFine.js',
  'src/photosComptes.js', 'src/porteMonnaie.js', 'src/prixAchatPropose.js', 'src/prixAchatVente.js', 'src/publier/pretRobot.js',
  'src/publierAilleurs.js', 'src/publierPartout.js', 'src/raccourcisSiri.js', 'src/receptionEmail.js', 'src/reglagesAutoLigne.js',
  'src/reglesAuto.js', 'src/relier/lienFige.js', 'src/relierBoite.js', 'src/repriseNumero.js', 'src/republieeDisparue.js', 'src/retirerAilleurs.js',
  'src/retirerPartout.js', 'src/retoursAchat.js', 'src/robot/parole.js', 'src/scanColis.js', 'src/scanUniversel.js', 'src/seuilsAnnee.js',
  'src/stockEtageres.js', 'src/stockHorsLigne.js', 'src/stockSortie.js', 'src/suiviMessagerieVinted.js', 'src/suiviTravail.js',
  'src/urssafPrecompte.js', 'src/vacancesPartout.js', 'src/veilleChiffres.js', 'src/veilleLigne.js', 'src/vendrePlus.js', 'src/venteAchatKops.js',
  'src/ventesJours.js', 'src/versementPeriode.js', 'src/vintedPro.js', 'src/vu/Nouveaute.jsx', 'src/vu/nouveaute.js', 'src/vuesFavoris.js',
  // (30 déc.) et les modules du morceau Comptabilite (Comptabilite.jsx lui-même, APRÈS la découpe de ses sections)
  'src/AnnoncesMasquees.jsx', 'src/AvisNegatifJournee.jsx', 'src/DeuxComptes.jsx', 'src/FriseVente.jsx', 'src/PasEnLigne.jsx',
  'src/SuiviEnvoi.jsx', 'src/UneLigne.jsx', 'src/aConfirmer.js', 'src/achatDivise.js', 'src/achatMemeAnnonce.js',
  'src/achats/achatsRetires.js', 'src/achatsAVerifier.js', 'src/annoncesACompleter.js', 'src/annoncesGrille.js', 'src/annuleesChezToi.js',
  'src/annulesRetours.js', 'src/articleDort.js', 'src/avisVente.js', 'src/baisseConseillee.js', 'src/bordereauVenteEmail.js',
  'src/brouillonsARefaire.js', 'src/carnetVendeurs.js', 'src/colis/lienPassages.js', 'src/colis/pretsVinted.js', 'src/colis/retraitsNumeros.js',
  'src/colisColonnes.js', 'src/comparerPaires.js', 'src/conseilPrix.js', 'src/coutRetours.js', 'src/delaiRetrait.js',
  'src/designV2/LigneAnnonce.jsx', 'src/designV2/LigneConversation.jsx', 'src/deuxComptes.js', 'src/doublonsCompte.js',
  'src/ebay/ApresVenteFeuilles.jsx', 'src/ebay/EnvoiHorsUE.jsx', 'src/ebay/VigilanceEbay.jsx', 'src/ebay/venduDirect.js',
  'src/ecrans/Comptabilite.jsx', 'src/emballage.js', 'src/enLigneDeuxFois.js', 'src/envoiAlertes.js', 'src/envoiDepot.js', 'src/etiquetteEbay.js',
  'src/expedieesVinted.js', 'src/favorisJournee.js', 'src/favorisParcours.js', 'src/friseProuvee.js', 'src/friseTransporteur.js',
  'src/idees29/photosFiches.js', 'src/journeeWidgets.js', 'src/listeRecherche.js', 'src/litiges/litigesSite.js', 'src/litigesTousSites.js',
  'src/memeColis.js', 'src/messages/archiveBoite.js', 'src/natif/ecrans/AnnulesRetours.jsx',
  'src/natif/ecrans/OffresSansReponse.jsx', 'src/numeroPartout.js', 'src/outilsArticlesVinted.js', 'src/phraseJour.js', 'src/plancherOffre.js',
  'src/preuvesEmailRetrait.js', 'src/prixAchatRecu.js', 'src/prochainGesteAnnonces.js', 'src/prochainGesteColis.js', 'src/qrCapture.js',
  'src/qualiteAnnonce.js', 'src/reconnu/ancienne.js', 'src/recuesAcheteur.js', 'src/relanceFavoris.js', 'src/relectureImpression.js',
  'src/relier/useLiensFiges.js', 'src/relierFiltres.js', 'src/relierGlisser.js', 'src/relierPropositions.js', 'src/relireBordereauxRetour.js',
  'src/remiseEnLigne.js', 'src/republieTelephone.js', 'src/republierCompteur.js', 'src/retirerSite.js', 'src/retoursLitigesCas.js',
  'src/retrait/aMontrer.js', 'src/retraitPreuves.js', 'src/retraitSuivi.js', 'src/sansFiligrane.js', 'src/sourcesRetrait.js', 'src/stockVendus.js',
  'src/tempsColis.js', 'src/tournee.js', 'src/transporteurAchat.js', 'src/ui/ComparerFeuille.jsx', 'src/ui/useGlisserSelection.js',
  'src/venduesParEmail.js', 'src/ventes/VentesVerre.jsx', 'src/versementsConnus.js', 'src/villeRelais.js', 'src/villesRetrait.js',
  // (1er janv. 2027, v20-bancs-1) et ceux dont l'ouverture (Ma journée, Achats, Annonces) ne lit qu'une partie : au moins 0,5 Ko de trop chacun,
  // mesuré fichier par fichier sur ce que le navigateur télécharge. En dessous, le gain ne paie pas la requête de plus.
  'api/_lib/colis-non-retire.js', 'api/_lib/colis-rappel-textes.js', 'api/_lib/fetch-delai.js', 'api/_lib/notif-belle.js', 'api/_lib/notif-textes.js',
  'api/_lib/plan-offres.js', 'api/_lib/plan-regle.js', 'api/_lib/recu-achat.js', 'api/_lib/retour-vente-suivi.js', 'api/_lib/retrait-guide.js',
  'api/_lib/signalement.js', 'api/_lib/statut-commande.js', 'api/_lib/transporteur-bordereau.js', 'api/_lib/veille-plantages.js',
  'api/_lib/vendu-retirer.js', 'api/_lib/ventes-regle.js', 'src/MeilleuresSources.jsx', 'src/ModeRelais.jsx', 'src/TraduireLocal.jsx',
  'src/aRetirerAilleurs.js', 'src/accueil/tempsGagne.js', 'src/accueilReste/conseilDuJour.js', 'src/accueilReste/visiteEcrans.js', 'src/achatTicket.js',
  'src/achats/statsAchats.js', 'src/acre.js', 'src/adresseReception.js', 'src/argent/constatsDecisions.js', 'src/argentDort.js',
  'src/articles/modele.js', 'src/assistantLitige.js', 'src/atelier/camera.js', 'src/beneficeNoms.js', 'src/ceQuiRapporte.js', 'src/clotureAnnee.js',
  'src/colis/gestesRetrait.js', 'src/colisEnvoyes.js', 'src/comptaJuste/ComptaJuste.jsx', 'src/compteRelie.js', 'src/conversationsRetirees.js',
  'src/correspondances.js', 'src/coupDoeil.js', 'src/coutReel.js', 'src/decisions/textes.js', 'src/depot/regles.js', 'src/design/friseFusion.js',
  'src/dormantes.js', 'src/ebay/espace.js', 'src/ebay/tableau.js', 'src/ebayPariteVentes.js', 'src/enAttente.js', 'src/enAttente/reprise.js',
  'src/enLigneLbc.js', 'src/estimationVersement.js', 'src/etatLecture.js', 'src/etiquetage/methode.js', 'src/etiquetage/numeroVendeur.js',
  'src/fiabilite/Fiabilite.jsx', 'src/fiabilite/rapport.js', 'src/fiabilite/regles.js', 'src/ficheSites.js', 'src/fraicheur.js',
  'src/fraisPlateformes.js', 'src/guideDemarrage.js', 'src/guides/GuidesPremiereFois.jsx', 'src/histoireArticle.js', 'src/ia/consignesModele.js',
  'src/ia/consignesVocabulaire.js', 'src/impression/uneFace.js', 'src/journalVrmPlus.js', 'src/journeeHorsLigne.js', 'src/lectureGroupee.js',
  'src/liaisonActions.js', 'src/memePhoto.js', 'src/mesSites/MesSites.jsx', 'src/mesSites/regle.js', 'src/modeDepot.js',
  'src/natif/Courbe.jsx', 'src/natif/GrapheSemaine.jsx', 'src/natif/ecrans/AchatsSuivi.jsx', 'src/natif/placeCarte.js', 'src/natif/v4.jsx',
  'src/notesRecues.js', 'src/ongletsChoix.js', 'src/photosVinted.js', 'src/premiersPas/regle.js', 'src/preparerRelais.js', 'src/prixAttente.js',
  'src/prixPartout.js', 'src/publier/annonceVinted.js', 'src/publier/avantPublier.js', 'src/publier/defauts.js', 'src/publier/exemplesVendus.js',
  'src/recapVente.js', 'src/rechercheEcran.js', 'src/registres.js', 'src/relaisChange.js', 'src/reponsesRapides.js', 'src/republier/retouchePhoto.js',
  'src/republierReglages.js', 'src/reseauBorne.js', 'src/restauration.js', 'src/robot/profil.js', 'src/santeDonnees.js', 'src/securiteComptes.js',
  'src/sortieSansVente.js', 'src/sourceAchats.js', 'src/statsCategories.js', 'src/statsPointsRelais.js', 'src/statsTransporteurs.js',
  'src/statsVentes.js', 'src/stockRegles.js', 'src/themeMineral.js', 'src/venteEmailFraiche.js', 'src/venteMailAnnonce.js', 'src/ventesEcran.js',
  'src/vitesseEnvoi.js', 'src/vraiBenefice.js'];

function babel(R) {
  return { parser: require(path.join(R, 'node_modules', '@babel', 'parser')), traverse: require(path.join(R, 'node_modules', '@babel', 'traverse')).default };
}

// Tarjan : les composantes fortement connexes d'un graphe { i: Set(j) }, dans l'ordre (une composante après celles qu'elle lit).
function composantes(n, succ) {
  let index = 0; const idx = new Array(n).fill(-1), low = new Array(n).fill(0), surPile = new Array(n).fill(false), pile = [], out = [];
  const visiter = (v0) => {
    const travail = [[v0, 0]];
    idx[v0] = low[v0] = index++; pile.push(v0); surPile[v0] = true;
    while (travail.length) {
      const top = travail[travail.length - 1]; const [v] = top; const voisins = [...succ[v]];
      if (top[1] < voisins.length) {
        const w = voisins[top[1]++];
        if (idx[w] === -1) { idx[w] = low[w] = index++; pile.push(w); surPile[w] = true; travail.push([w, 0]); }
        else if (surPile[w]) low[v] = Math.min(low[v], idx[w]);
      } else {
        travail.pop();
        if (travail.length) { const u = travail[travail.length - 1][0]; low[u] = Math.min(low[u], low[v]); }
        if (low[v] === idx[v]) { const c = []; let w; do { w = pile.pop(); surPile[w] = false; c.push(w); } while (w !== v); out.push(c.sort((a, b) => a - b)); }
      }
    }
  };
  for (let v = 0; v < n; v++) if (idx[v] === -1) visiter(v);
  return out;
}

// Les effets à l'évaluation d'un module importé, et ses feuilles de style : la règle de scripts/_sections-differees.cjs
// (`instrPure`, `SANS_EFFET`), sur TOUT son sous-graphe — sans rien tenir pour « déjà évalué » : un module découpé ici
// peut être au démarrage, et la pièce qui l'importait partir avec un écran ; ce qui a un effet reste donc importé par
// le relais, quel que soit le reste du graphe. Mémorisé par build (`memo`).
function effetsDe(R, S, f, memo, parser, enCours = new Set()) {
  if (memo.has(f)) return memo.get(f);
  if (/\.css$/.test(f)) { const r = { pur: true, css: [f] }; memo.set(f, r); return r; }
  if (enCours.has(f)) return { pur: true, css: [], partiel: new Set([f]) };        // un cycle : jugé par celui qui l'a ouvert
  if (!/\.(m?js|jsx)$/.test(f)) { const r = { pur: false, css: [] }; memo.set(f, r); return r; }
  if (/[\\/]src[\\/]App\.jsx$/.test(f)) { const r = { pur: true, css: [] }; memo.set(f, r); return r; }   // la même règle que examinerModule
  let texte; try { texte = fs.readFileSync(f, 'utf8'); } catch (_) { const r = { pur: false, css: [] }; memo.set(f, r); return r; }
  if (S.SANS_EFFET && S.SANS_EFFET.has(path.relative(R, f).split(path.sep).join('/')) && !/^\s*import\s/m.test(texte)) { const r = { pur: true, css: [] }; memo.set(f, r); return r; }
  let ast; try { ast = parser.parse(texte, { sourceType: 'module', plugins: ['jsx'] }); } catch (_) { const r = { pur: false, css: [] }; memo.set(f, r); return r; }
  enCours.add(f);
  let pur = true; const css = [], partiel = new Set();
  for (const st of ast.program.body) {
    if (!S.instrPure(st)) pur = false;
    const v = (st.type === 'ImportDeclaration' || ((st.type === 'ExportNamedDeclaration' || st.type === 'ExportAllDeclaration') && st.source)) ? st.source.value : null;
    if (v == null) continue;
    if (!v.startsWith('.')) { if (!/^react(-dom)?(\/|$)/.test(v)) pur = false; continue; }
    const g = resoudreDepuis(path.dirname(f), v);
    if (!g) { pur = false; continue; }
    const e = effetsDe(R, S, g, memo, parser, enCours);
    if (!e.pur) pur = false;
    if (e.partiel) for (const x of e.partiel) partiel.add(x);
    for (const c of e.css) if (!css.includes(c)) css.push(c);
  }
  enCours.delete(f); partiel.delete(f);
  // (1er janv.) « pur » lu AU MILIEU d'une boucle d'imports n'est pas une réponse : un voisin pas encore lu peut avoir un effet. Rangé,
  // il dépendait de l'ordre des imports de tout le reste (un import ajouté ailleurs changeait la réponse d'un module inchangé).
  if (partiel.size) return { pur, css, partiel };
  const r = { pur, css }; memo.set(f, r); return r;
}
// Les modules en boucle d'imports statiques avec le fichier (A importe B qui importe A) : l'ordre d'évaluation d'une boucle
// dépend de qui entre le premier — éclater un fichier qui en fait partie pourrait le changer. Refusé.
function enBoucle(R, fichier, memo, parser) {
  if (!memo.has('#boucles')) {
    const succ = new Map(); const pile = [path.join(R, 'src', 'main.jsx')];
    for (const f of FICHIERS) pile.push(path.join(R, f));
    while (pile.length) {
      const f = pile.pop(); if (succ.has(f)) continue; succ.set(f, []);
      if (!/\.(m?js|jsx)$/.test(f)) continue;
      let ast; try { ast = parser.parse(fs.readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }); } catch (_) { continue; }
      for (const st of ast.program.body) {
        const v = (st.type === 'ImportDeclaration' || ((st.type === 'ExportNamedDeclaration' || st.type === 'ExportAllDeclaration') && st.source)) ? st.source.value : null;
        if (!v || !v.startsWith('.')) continue;
        const g = resoudreDepuis(path.dirname(f), v); if (g) { succ.get(f).push(g); pile.push(g); }
      }
    }
    const noms = [...succ.keys()]; const ix = new Map(noms.map((n, i) => [n, i]));
    const comps = composantes(noms.length, noms.map((n) => new Set(succ.get(n).map((g) => ix.get(g)))));
    const boucle = new Set(); for (const c of comps) if (c.length > 1) for (const i of c) boucle.add(noms[i]);
    memo.set('#boucles', boucle);
  }
  return memo.get('#boucles').has(fichier);
}
function resoudreDepuis(dir, spec) {
  const b = path.resolve(dir, spec.split('?')[0]);
  for (const e of ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx']) { try { if (fs.statSync(b + e).isFile()) return b + e; } catch (_) {} }
  return null;
}

// Éclate `src` (le texte du fichier `fichier`, tel que le build le reçoit). Rend
// { code, modules: Map(cheminAbsolu -> code), refus: [raisons], groupes: [[noms]], gardes, aEffet } ; `modules` vide ⇒ rien d'éclaté.
// opts : { memo } (les effets des modules importés, à garder d'un fichier à l'autre d'un même build).
function eclater(R, fichier, src, opts = {}) {
  const { parser, traverse } = babel(R);
  const S = opts.sections || require(path.join(R, 'scripts', '_sections-differees.cjs'));
  const refus = [];
  const rien = (raison) => { refus.push(raison); return { code: src, modules: new Map(), refus, groupes: [], gardes: [], aEffet: [] }; };
  let ast;
  try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] }); } catch (e) { return rien('illisible : ' + e.message); }
  if (/\bimport\.meta\b/.test(src)) return rien('import.meta');
  if (enBoucle(R, fichier, opts.memo || (opts.memo = new Map()), parser)) return rien('dans une boucle d’imports statiques');
  const body = ast.program.body;
  const decl = [];          // { s, noms: [..], instr: bool (une instruction sans nom : `for`, appel…), mutable: bool }
  const imports = [];       // les ImportDeclaration, dans l'ordre
  const exportes = [];      // [local, exporte]
  const reexports = [];     // lignes `export … from` gardées telles quelles par le relais, à leur place
  const exportesImport = [];// [local (un import), exporte]
  for (const s of body) {
    if (s.type === 'ImportDeclaration') { if (s.importKind === 'type') continue; imports.push(s); continue; }
    if (s.type === 'ExportAllDeclaration') { reexports.push(src.slice(s.start, s.end)); continue; }
    if (s.type === 'ExportNamedDeclaration' && !s.declaration) {
      if (s.source) { reexports.push(src.slice(s.start, s.end)); continue; }
      for (const sp of s.specifiers) { if (sp.type !== 'ExportSpecifier') return rien('export inconnu'); exportes.push([sp.local.name, sp.exported.name || sp.exported.value]); }
      continue;
    }
    if (s.type === 'ExportDefaultDeclaration') {
      const d = s.declaration;
      if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) { decl.push({ s, noms: [d.id.name], defaut: true }); exportes.push([d.id.name, 'default']); continue; }
      if (d.type === 'Identifier') { exportes.push([d.name, 'default']); continue; }
      return rien('export default sans nom (ligne ' + s.loc.start.line + ')');
    }
    let d = s; let exporte = false;
    if (s.type === 'ExportNamedDeclaration') { d = s.declaration; exporte = true; }
    if (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') { decl.push({ s, noms: [d.id.name] }); if (exporte) exportes.push([d.id.name, d.id.name]); continue; }
    if (d.type === 'VariableDeclaration') {
      const noms = [];
      for (const v of d.declarations) { if (v.id.type !== 'Identifier') return rien('déstructuration en tête (ligne ' + s.loc.start.line + ')'); noms.push(v.id.name); }
      decl.push({ s, noms, mutable: d.kind !== 'const' }); if (exporte) for (const n of noms) exportes.push([n, n]);
      continue;
    }
    if (/Declaration$/.test(s.type)) return rien(s.type + ' en tête (ligne ' + s.loc.start.line + ')');
    decl.push({ s, noms: [], instr: true });   // une instruction : elle part avec tout ce qu'elle touche (ci-dessous)
  }
  const declDe = new Map(); decl.forEach((x, i) => x.noms.forEach((n) => declDe.set(n, i)));
  const importDe = new Map();   // nom local -> { s, sp }
  for (const s of imports) for (const sp of s.specifiers) importDe.set(sp.local.name, { s, sp });
  for (const e of exportes) if (!declDe.has(e[0])) { if (importDe.has(e[0])) exportesImport.push(e); else return rien('exporté sans déclaration de tête : ' + e[0]); }
  for (const e of exportesImport) exportes.splice(exportes.indexOf(e), 1);
  if (!exportes.length && !exportesImport.length && !reexports.length) return rien('rien d’exporté');
  // Les lectures : chaque identifiant lu dont la liaison est de tête (une déclaration ou un import).
  const succ = decl.map(() => new Set());
  const ensemble = (i, j) => { if (i !== j) { succ[i].add(j); succ[j].add(i); } };   // i et j dans le même module
  const importsLus = decl.map(() => new Set());
  const jsx = decl.map(() => false);
  const instr = (p) => { let q = p; while (q.parentPath && q.parentPath.node !== ast.program) q = q.parentPath; return q.node; };
  const indexDe = new Map(); decl.forEach((x, i) => indexDe.set(x.s, i));
  const ecritImport = [];
  traverse(ast, {
    ReferencedIdentifier(p) {
      const nom = p.node.name; if (!nom) return;
      const b = p.scope.getBinding(nom);
      if (!b || b.scope.block !== ast.program) return;
      const i = indexDe.get(instr(p)); if (i == null) return;
      if (declDe.has(nom)) { const j = declDe.get(nom); if (j !== i) { succ[i].add(j); if (decl[i].instr) ensemble(i, j); } }
      else if (importDe.has(nom)) importsLus[i].add(nom);
    },
    JSXElement(p) { const i = indexDe.get(instr(p)); if (i != null) jsx[i] = true; },
    JSXFragment(p) { const i = indexDe.get(instr(p)); if (i != null) jsx[i] = true; },
  });
  // Un `let`/`var` de tête : une liaison importée ne s'écrit pas — chaque déclaration qui l'ÉCRIT reste dans son module
  // (`constantViolations` : affectation, ++, for…of, déclaration redoublée), la lecture ailleurs suit la valeur vivante.
  const prog = (() => { let r = null; traverse(ast, { Program(p) { r = p; p.stop(); } }); return r; })();
  for (const [nom, i] of declDe) {
    const b = prog.scope.getBinding(nom); if (!b) continue;
    for (const v of b.constantViolations) { const j = indexDe.get(instr(v)); if (j == null) return rien('écriture de ' + nom + ' hors d’une instruction de tête'); ensemble(i, j); }
  }
  for (const [nom] of importDe) { const b = prog.scope.getBinding(nom); if (b && b.constantViolations.length) ecritImport.push(nom); }
  if (ecritImport.length) return rien('import réécrit : ' + ecritImport.join(', '));
  // Ce qui s'évalue avec un effet (une instruction, `const x = creer()`…) : son module est importé, nu, par le relais.
  const effet = decl.map((x) => !!x.instr || !S.instrPure(x.s));
  let comps, groupeDe, aEffet;
  // L'ordre : les modules à effet s'évaluent dans l'ordre du fichier. Si l'un lit (même de loin) un module à effet
  // placé APRÈS lui, les deux sont réunis — jusqu'à ce que l'ordre tienne.
  for (let tour = 0; ; tour++) {
    comps = composantes(decl.length, succ);
    groupeDe = new Array(decl.length); comps.forEach((c, g) => c.forEach((i) => { groupeDe[i] = g; }));
    aEffet = new Set(); decl.forEach((x, i) => { if (effet[i]) aEffet.add(groupeDe[i]); });
    const premier = (g) => Math.min(...comps[g]);
    const depsDe = (g) => { const vus = new Set(), pile = [g]; while (pile.length) { const h = pile.pop(); for (const i of comps[h]) for (const j of succ[i]) { const k = groupeDe[j]; if (k !== g && !vus.has(k)) { vus.add(k); pile.push(k); } } } return vus; };
    let reuni = false;
    for (const g of aEffet) for (const h of depsDe(g)) if (aEffet.has(h) && premier(h) > premier(g)) { ensemble(comps[g][0], comps[h][0]); reuni = true; }
    if (!reuni) break;
    if (tour > decl.length) return rien('ordre des effets introuvable');
  }
  const dir = path.dirname(fichier), base = path.basename(fichier).replace(/\.(m?jsx?)$/, '');
  const ext = (path.extname(fichier) || '.jsx');
  const nomModule = (g) => `${base}${SUFFIXE}${g}${ext}`;
  // Ce que chaque groupe doit exporter : ce que les autres groupes lisent, ce que le relais ré-exporte.
  const aExporter = comps.map(() => new Set());
  decl.forEach((x, i) => succ[i].forEach((j) => { if (groupeDe[j] !== groupeDe[i]) decl[j].noms.forEach((n) => aExporter[groupeDe[j]].add(n)); }));
  for (const [loc] of exportes) aExporter[groupeDe[declDe.get(loc)]].add(loc);
  const texte = (n) => src.slice(n.start, n.end);
  const specTexte = (sp) => (sp.type === 'ImportDefaultSpecifier' ? { def: sp.local.name } : sp.type === 'ImportNamespaceSpecifier' ? { ns: sp.local.name }
    : { nom: (sp.imported.name || sp.imported.value) === sp.local.name ? sp.local.name : `${sp.imported.type === 'StringLiteral' ? JSON.stringify(sp.imported.value) : sp.imported.name} as ${sp.local.name}` });
  const modules = new Map();
  comps.forEach((c, g) => {
    const lus = new Set(); let avecJsx = false; c.forEach((i) => { importsLus[i].forEach((n) => lus.add(n)); if (jsx[i]) avecJsx = true; });
    const lignes = [];
    for (const s of imports) {
      const sps = s.specifiers.filter((sp) => lus.has(sp.local.name) || (avecJsx && sp.type === 'ImportDefaultSpecifier' && sp.local.name === 'React' && s.source.value === 'react'));
      if (!sps.length) continue;
      const t = sps.map(specTexte);
      const def = t.find((x) => x.def), ns = t.find((x) => x.ns), noms = t.filter((x) => x.nom).map((x) => x.nom);
      if (ns && (def || noms.length)) { if (def) lignes.push(`import ${def.def} from ${JSON.stringify(s.source.value)};`); lignes.push(`import * as ${ns.ns} from ${JSON.stringify(s.source.value)};`); if (noms.length) lignes.push(`import { ${noms.join(', ')} } from ${JSON.stringify(s.source.value)};`); continue; }
      const parts = []; if (def) parts.push(def.def); if (ns) parts.push('* as ' + ns.ns); if (noms.length) parts.push('{ ' + noms.join(', ') + ' }');
      lignes.push(`import ${parts.join(', ')} from ${JSON.stringify(s.source.value)};`);
    }
    // des autres groupes : ce que celui-ci lit
    const deps = new Map();
    c.forEach((i) => succ[i].forEach((j) => { const h = groupeDe[j]; if (h === g) return; if (!deps.has(h)) deps.set(h, new Set()); decl[j].noms.forEach((n) => deps.get(h).add(n)); }));
    for (const [h, noms] of [...deps].sort((a, b) => a[0] - b[0])) lignes.push(noms.size ? `import { ${[...noms].join(', ')} } from ${JSON.stringify('./' + nomModule(h))};` : `import ${JSON.stringify('./' + nomModule(h))};`);
    for (const i of c) lignes.push(decl[i].defaut ? texte(decl[i].s.declaration) : texte(decl[i].s).replace(/^export\s+/, ''));
    if (aExporter[g].size) lignes.push(`export { ${[...aExporter[g]].join(', ')} };`);
    modules.set(path.join(dir, nomModule(g)), lignes.join('\n') + '\n');
  });
  // Le relais : les imports nus (le français d'une entrée) et ceux qui ont un effet / des feuilles de style, à leur place ;
  // puis les modules à effet (dans l'ordre du fichier), puis la ré-exportation de chaque pièce.
  const memo = opts.memo || new Map();
  const relais = [];
  const gardes = [];
  for (const s of imports) {
    const v = s.source.value;
    if (!s.specifiers.length) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v + ' (nu)'); continue; }
    if (!v.startsWith('.')) { if (!/^react(-dom)?(\/|$)/.test(v)) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); } continue; }
    const f = resoudreDepuis(dir, v);
    if (!f) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v + ' (introuvable)'); continue; }
    const ex = effetsDe(R, S, f, memo, parser);
    if (!ex.pur) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); continue; }
    for (const css of ex.css) { let r = path.relative(dir, css).split(path.sep).join('/'); if (!r.startsWith('.')) r = './' + r; relais.push(`import ${JSON.stringify(r)};`); gardes.push(r); }
  }
  const premier = (g) => Math.min(...comps[g]);
  for (const g of [...aEffet].sort((a, b) => premier(a) - premier(b))) { relais.push(`import ${JSON.stringify('./' + nomModule(g))};`); gardes.push(nomModule(g) + ' (évaluation)'); }
  for (const l of reexports) relais.push(l);
  for (const [loc, ex] of exportesImport) {
    const { s, sp } = importDe.get(loc); const v = JSON.stringify(s.source.value);
    if (sp.type === 'ImportNamespaceSpecifier') relais.push(`export * as ${ex} from ${v};`);
    else { const imp = sp.type === 'ImportDefaultSpecifier' ? 'default' : (sp.imported.name || JSON.stringify(sp.imported.value)); relais.push(`export { ${imp === ex ? imp : imp + ' as ' + ex} } from ${v};`); }
  }
  const parGroupe = new Map();
  for (const [loc, ex] of exportes) { const g = groupeDe[declDe.get(loc)]; if (!parGroupe.has(g)) parGroupe.set(g, []); parGroupe.get(g).push(loc === ex ? loc : `${loc} as ${ex}`); }
  for (const [g, l] of [...parGroupe].sort((a, b) => a[0] - b[0])) relais.push(`export { ${l.join(', ')} } from ${JSON.stringify('./' + nomModule(g))};`);
  const vusR = new Set(); const relaisSeul = relais.filter((l) => (vusR.has(l) ? false : (vusR.add(l), true)));
  return { code: relaisSeul.join('\n') + '\n', modules, refus, groupes: comps.map((c) => c.flatMap((i) => decl[i].noms.length ? decl[i].noms : ['#' + i])), gardes, aEffet: [...aEffet].map(nomModule) };
}

module.exports = { eclater, effetsDe, FICHIERS, SUFFIXE, composantes };
