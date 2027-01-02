// ═══════════════════════════════════════════════════════════════════════════
// AUDIT DE COHÉRENCE APP ↔ EXTENSION   —   node scripts/audit-coherence.cjs
// ═══════════════════════════════════════════════════════════════════════════
// À LANCER APRÈS TOUTE MODIFICATION D'UNE RÈGLE MÉTIER (statut de vente, « à
// expédier », « au point relais », normalisation de titre…).
//
// Pourquoi : l'app et l'extension répondent aux MÊMES questions avec DEUX codes
// différents. Quand une seule des deux évolue, elles se contredisent en silence
// — et c'est ce que l'utilisateur voit en premier (« le panneau me dit une
// vente en cours, l'app dit annulée »). Ce script extrait les prédicats des
// deux fichiers, les exécute sur TOUS les statuts réellement présents en base,
// et affiche chaque désaccord.
//
// Lecture seule. Aucune écriture, aucun appel à Vinted.
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs=require('fs'), vm=require('vm'), path=require('path');
// ⚠️ §5.80 : chemins RELATIFS au script. Avec des chemins absolus, ce fichier
// copié dans un arbre de preuve relisait le dépôt courant — et la preuve
// « ça échoue sur le code d'avant » était truquée.
const RACINE=path.join(__dirname,'..');
const APP=fs.readFileSync(path.join(RACINE,'src/App.jsx'),'utf8');
const BG=fs.readFileSync(path.join(RACINE,'vinted-sync-extension/background.js'),'utf8');

// ⚠️⚠️ CE FICHIER IMPRIMAIT DES ❌ ET SORTAIT TOUJOURS EN 0 (trouvé le
// 8 septembre). Le balayage des audits (`for f in scripts/audit-*.cjs`) le
// comptait donc VERT quoi qu'il arrive : casser `EXT_ATTENDUE` à 9.99.9
// affichait « ❌ version d'extension attendue » et le script rendait 0. Or
// CLAUDE.md annonçait « audit-coherence vérifie que la constante suit le
// manifeste » — elle ne vérifiait rien du tout, elle le RACONTAIT.
// C'est la règle de preuve du projet à l'envers : un contrôle qui ne peut pas
// échouer ne prouve rien, et il est PIRE qu'absent — il rassure.
// `ko` compte, et `dit` remplace les `console.log((ok?…))` un par un.
// « 5.9.0 » < « 5.52.0 » : une comparaison de chaînes dirait l'inverse.
const cmpVer = (a, b) => { const A=String(a).split('.').map(Number), B=String(b).split('.').map(Number);
  for (let i=0;i<Math.max(A.length,B.length);i++){ const d=(A[i]||0)-(B[i]||0); if(d) return d<0?-1:1; } return 0; };
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

// corpus : tous les statuts distincts des commandes moissonnées
// Corpus : tous les statuts distincts des commandes réellement moissonnées.
// On lit la base (clé publique, lecture seule) ; à défaut, un jeu de secours
// pour que le script reste utile hors ligne.
const SECOURS=['Bordereau envoyé au vendeur','Paiement validé','Commande expédiée et en cours d\'acheminement !',
 'Commande livrée !','Commande finalisée - l\'acheteur a validé la commande','Remboursement effectué',
 'Remboursement validé','Retour initié','Transaction suspendue - en attente de vérification.',
 'Commande non réclamée - Retournée à l\'expéditeur.rice',
 // (17 déc., constat D7) Corpus ÉLARGI : 10 statuts ne voyaient ni les échecs, ni les casiers, ni une capture en langue
 // étrangère (d'avant 5.611), ni les tournures qu'une règle seule reconnaît. Libellés seulement, aucun acheteur.
 'Le paiement a échoué','Échec du paiement','Transaction refusée','Commande annulée','Commande annulée - article indisponible',
 'Bordereau d\'envoi commandé','Commande du bordereau d\'envoi validée','Le paiement a été validé',
 'La livraison n\'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais',
 'Ton colis est disponible dans le casier Vinted Go','Colis déposé à la consigne','Ton colis est prêt à être retiré',
 'Colis arrivé au point de retrait','Livré à domicile','Commande annulée - colis déposé en point relais',
 'Order cancelled','Refund completed','Payment failed','Shipping label sent to seller','Order completed!',
 'Order cancelled - parcel dropped off at a pick-up point','Refund issued - parcel at the locker',
 'Pedido cancelado','Rückerstattung abgeschlossen','Cancelled - colis déposé en point relais','Refund requested - colis disponible au casier Vinted Go','Préparation de la commande en cours',''];
let S=SECOURS.slice();
const APPSRC=APP;
const URLB=(/const SUPABASE_URL = [^"\n]*"([^"]+)"/.exec(APPSRC)||[])[1];
const KEYB=(/const SUPABASE_KEY = [^"\n]*"([^"]+)"/.exec(APPSRC)||[])[1];
// (19 déc., audit complet) LA VRAIE BASE N'EST PLUS LUE PAR DÉFAUT. Ce script lisait, à CHAQUE lancement (CI comprise),
// `select=data` sur les lignes de commandes de la PRODUCTION (§4.4 : jamais `select=data` sur une ligne lourde ; §6 : un
// audit sert des données inventées). Le corpus par défaut est SECOURS (les statuts connus) ; la lecture réelle ne se fait
// que sur demande, à la main (`AUDIT_COHERENCE_BASE_REELLE=1`), et la garde réseau la refuse sous lancer-audits/CI.
async function corpus(){
  if(process.env.AUDIT_COHERENCE_BASE_REELLE!=='1') return;
  if(!URLB||!KEYB) return;
  try{
    const r=await fetch(`${URLB}/rest/v1/app_data?id=like.harvest_%25_orders_%25&select=data`,{headers:{apikey:KEYB,Authorization:'Bearer '+KEYB}});
    if(!r.ok) return;
    const st=new Set();
    for(const row of await r.json()) for(const o of (((row.data||{}).payload||{}).my_orders||[])) if(o&&o.status) st.add(String(o.status));
    if(st.size) S=[...new Set([...SECOURS,...st])].sort();   // (17 déc., D7) la base ÉLARGIT le corpus, elle ne le remplace plus
  }catch(_){}
}

// extraction d'une fonction par son texte source (elles sont pures)
const extraire=(src,motif)=>{ const m=motif.exec(src); if(!m) return null;
  try { return eval('('+m[1]+')'); } catch(e){ return null; } };

const bloc=(src,nom)=>{ const i=src.indexOf('const '+nom+' = ('); if(i<0) return null;
  let j=src.indexOf('=>',i); let k=src.indexOf('{',j); let n=1,x=k+1;
  while(n>0&&x<src.length){ const c=src[x]; if(c==='{')n++; else if(c==='}')n--; x++; }
  const txt=src.slice(src.indexOf('(',i), x);
  try { return eval('('+txt+')'); } catch(e){ console.log('eval KO',nom,e.message); return null; } };
const appClassify = bloc(APP,'classifyOrderStatus');
// (17 déc., constat D7) `classifySale` et `awaitingShip` n'existent plus dans l'extension : l'audit les cherchait encore,
// affichait « non extraits » et SAUTAIT deux comparaisons sans rougir. Ré-ancré sur les fonctions d'aujourd'hui :
//   · « vente revenue ? » — l'app `classifyOrderStatus(s) === 'cancelled'` ⇔ l'extension `PAS_UNE_VENTE.test(s)` ;
//   · « à expédier ? » sur une VENTE (objet, avec et sans le champ machine) — l'app `aExpedier` (table des transactions
//     vide) ⇔ l'extension `A_EXPEDIER`.
// Et un extrait qui manque est désormais ROUGE : un contrôle qui ne peut pas échouer est pire qu'absent (§6.1).
globalThis.classifyOrderStatus = appClassify;   // elle se nomme elle-même (sa mémoire par chaîne)
const appPasVente = appClassify ? ((s) => appClassify(s) === 'cancelled') : null;
const bgPasVenteRe = extraire(BG, /^const PAS_UNE_VENTE = (\/[^\n]*\/[a-z]*);$/m);
const bgPasVente = bgPasVenteRe ? ((s) => bgPasVenteRe.test(s)) : null;
const appShip = extraire(APP, /^const isAwaitingShipStatus = (\(s\) => [^\n]*?);$/m);
const appRelay = extraire(APP, /^const isAtRelayStatus = (\(s\) => [^\n]*?);$/m);
const bgShipConst = extraire(BG, /const AWAITING_SHIP = (\(s\) => [^\n]*?);\n/);
const bgRelayConst = extraire(BG, /const AT_RELAY = (\(s\) => [^\n]*?);\n/);
globalThis.isAwaitingShipStatus = appShip; globalThis.isAtRelayStatus = appRelay;
const appNeedsBord = bloc(APP,'needsBordereau');
// L'« à expédier » de l'app, avec ses voisines (table des transactions VIDE : la liste seule, comme l'extension).
const appAExp = (() => {
  const re = (nom) => extraire(APP, new RegExp('^const ' + nom + ' = (\\/[^\\n]*\\/[a-z]*);$', 'm'));
  globalThis.needsBordereau = appNeedsBord; globalThis.PAS_UN_ENVOI = re('PAS_UN_ENVOI'); globalThis.COLIS_DEJA_BOUGE = re('COLIS_DEJA_BOUGE');
  globalThis.tusDe = (o) => String((o && o.transaction_user_status) || '').toLowerCase();
  globalThis.txnBloqueEnvoi = () => false; globalThis.txnPartiPlusFrais = () => false;
  return globalThis.PAS_UN_ENVOI && globalThis.COLIS_DEJA_BOUGE ? bloc(APP,'aExpedier') : null;
})();
const bgAExp = (() => {
  const i = BG.indexOf('function A_EXPEDIER(o) {'); if (i < 0) return null;
  const j = BG.indexOf('\n}\n', i);
  const dep = ['PAS_UN_ENVOI','COLIS_DEJA_BOUGE'].map((n) => (new RegExp('^const ' + n + ' = [^\\n]*$', 'm').exec(BG) || [''])[0]).join('\n');
  const aw = (/^const AWAITING_SHIP = [^\n]*$/m.exec(BG) || [''])[0];
  const bb = (() => { const a = BG.indexOf('function besoinBordereauTexte(status) {'); return a < 0 ? '' : BG.slice(a, BG.indexOf('\n}\n', a) + 2); })();
  try { return new Function(dep + '\n' + aw + '\n' + bb + '\n' + BG.slice(i, j + 2) + '\nreturn A_EXPEDIER;')(); } catch (_) { return null; }
})();
// « faut-il GÉNÉRER le bordereau ? » — écrite dans les deux fichiers (l'app pour
// l'afficher, l'extension pour agir). Deux copies = deux comportements possibles.
const appGen = bloc(APP,'aGenererBordereau');
const bgGen  = bloc(BG,'aGenererBordereau');
const appNorm = extraire(APP, /const normTitle = (\(t\) => [^\n]*?);\n/);
const bgNorm = extraire(BG, /const normT = (\(t\) => [^\n]*?);\n/);

// `bgNorm` vivait dans le panneau (buildPanelData, retiré en 5.130) : sans lui
// l'extension ne rapproche plus aucun titre, il n'y a donc plus deux règles à
// comparer. S'il revient, la comparaison revient avec lui.
const dispo={appPasVente,bgPasVente,appShip,appRelay,bgShipConst,bgRelayConst,appNeedsBord,appAExp,bgAExp,appGen,bgGen};
const manquants=Object.entries(dispo).filter(([k,v])=>!v).map(([k])=>k);
dit(!manquants.length, 'chaque règle comparée est extraite de son fichier (un extrait qui manque ne saute plus en silence)', manquants.join(', '));

const cmp=(nom,a,b)=>{
  if(!a||!b){ dit(false, nom, 'une des deux règles n\'a pas été extraite — rien n\'est comparé'); return; }
  const ecarts=S.filter(s=>String(a(s))!==String(b(s)));
  dit(ecarts.length===0, nom, `${ecarts.length} désaccord(s) sur ${S.length} statuts`);
  ecarts.slice(0,8).forEach(s=>console.log(`     « ${s} » → app=${a(s)} / ext=${b(s)}`));
};
(async()=>{
await corpus();
console.log('Statuts distincts en base :', S.length);
cmp('vente REVENUE (annulée, refusée, remboursée, paiement échoué) : app vs extension', appPasVente, bgPasVente);
cmp('bordereau en attente d\'envoi (texte) : app vs extension', appShip, bgShipConst);
// Sur des VENTES (objets), avec chaque valeur du champ machine et sans lui.
for (const tus of [undefined, 'needs_action', 'waiting', 'completed', 'failed']) {
  const a = appAExp && ((s) => appAExp(tus === undefined ? { status: s } : { status: s, transaction_user_status: tus }));
  const b = bgAExp && ((s) => bgAExp(tus === undefined ? { status: s } : { status: s, transaction_user_status: tus }));
  cmp(`à expédier, vente ${tus ? '`' + tus + '`' : 'sans champ machine'} : app aExpedier vs extension A_EXPEDIER`, a, b);
}
cmp('au point relais (app vs extension)', appRelay, bgRelayConst);
cmp('bordereau À GÉNÉRER (app vs extension)', appGen, bgGen);
const titres=['Nike  Air   MAX 1','  adidas Spezial ','ÉTÉ  Blanc'];
if (bgNorm) dit(titres.every(t=>appNorm&&appNorm(t)===bgNorm(t)), 'normalisation de titre (app vs extension)');
else console.log("ℹ️  normalisation de titre : l'extension n'en a plus (panneau retiré) — rien à comparer");
// besoin d'un bordereau : l'extension n'a pas la même notion — on regarde l'écart
if(appNeedsBord&&bgShipConst){
  const d=S.filter(s=>appNeedsBord(s)!==bgShipConst(s));
  console.log(`ℹ️  « à expédier » : ${d.length} statuts où l'app dit « bordereau nécessaire » et l'extension non (ou l'inverse)`);
  d.slice(0,10).forEach(s=>console.log(`     « ${s} » → app.needsBordereau=${appNeedsBord(s)} / ext.aExpedier=${bgShipConst(s)}`));
}
// ── LA VERSION D'EXTENSION QUE L'APP ANNONCE ─────────────────────────────
// L'app dit à Julien « ton extension est en retard » en comparant la version
// captée par le pont à `EXT_ATTENDUE`. Si cette constante n'est pas celle du
// manifeste, elle ment dans un sens ou dans l'autre : soit elle réclame un
// rechargement pour rien, soit elle laisse tourner une version qui ne capte
// plus ce que l'app attend — exactement ce qu'on veut rendre visible.
{
  const man=JSON.parse(fs.readFileSync(path.join(RACINE,'vinted-sync-extension/manifest.json'),'utf8'));
  const m=/const EXT_ATTENDUE\s*=\s*'([^']+)'/.exec(APP);
  const ok = m && m[1]===man.version;
  dit(ok, "version d'extension attendue par l'app", `app=${m?m[1]:'ABSENTE'} / manifeste=${man.version}`);

  // ── LES TROIS CAPACITÉS, ET LA VERSION OÙ CHACUNE EST ARRIVÉE ────────────
  // L'app ne promet « l'extension le fait toute seule » qu'au-dessus d'un
  // seuil (`EXT_CAPACITES`). Deux façons de mentir, et l'audit couvre les deux :
  //   • citer une capacité que l'extension n'a plus (fonction retirée) — on
  //     promettrait dans le vide sur une extension pourtant à jour ;
  //   • annoncer un seuil PLUS HAUT que le manifeste — aucune version livrée ne
  //     l'atteindrait, donc la promesse ne s'afficherait JAMAIS, et on
  //     enverrait Julien chercher une mise à jour qui n'existe pas. C'est le
  //     défaut du zip, retourné.
  const FONCTIONS = {seriedirect:'serieReprendreApp',confirmerachat:'confirmerAchatVinted',filigranearticle:'filigranePour',filigranevisible:'filigranePour',lireannonce:'lireAnnonceVinted',boiteforme:'personneDeBoite',parrainlien:'parrainLienExt',notifdiscretes:'creerNotifBureau',boitecurseur:'pagesSuivantesBoite',boitearchive:'inboxFusionnee',reapprendre:'reapprentissageTick',reculrelecture:'delaiRelecture',tvapanneau:'mentionTvaExt',gestesite:'changerSiteOffre',apercuapp:'apercuAppDe',stagpanneau:'vrm-badge.js:stagnantesHtml6',tierslignes:'tiersEcrireLignes',studiostockage:'photoStudioStockage',imagesgardees:'vrm-badge.js:garderImages',numtuile:'vrm-badge.js:numTuile6',comptebloquediscret:'vrm-badge.js:comptesBloques8',marquesites:'marqueAttributLbc',voircommeext:'voirCommeMessage',abonnementpanneau:'compteAbonnementExt',comptespanneau:'vrm-badge.js:comptesHtml8',bienvenueinstall:'bienvenueInstalle',pagedesinstall:'poserPageDesinstallation',ebaypays:'siteEbayEtiquette',restrictionlangue:'crLangueLue',favorisia:'messageFavoriFinal', redigeria:'prIaRediger', arrivebientot:'siteBientot', bilanplus:'bilanLundiTick', bravovente:'bravoDecider', gestesauto:'envoyerGestesAuto', annoncesfroides:'annoncesFroides', deuxfoispanneau:'deuxFoisDuCompte', exportannonces:'exportCarte', photosavant:'qualitePhotosPanneau', ebayoptionnel:'ouvrirAutorisationEbay', premierspas:'premiersPasCarte', reponsesarticle:'reponsesArticleCarte', lotgroupe:'lotDepuisFile', vacancespage:'vintedPageVacances', photomessage:'envoyerPhotosConversation', exclumembre:'membreExclu', bilansemaine:'bilanSemaineTick', arretpush:'arretsPushTick', enverification:'etatAnnonceLue', brouillonsupprimer:'supprimerBrouillonRequete', botstout:'tiersCouverture', botsreperes:'botsReferent', publierrelu:'relireEnLigneDepot', repub30j:'atelierProgDecaler', pausetout:'poserPauseTout', annulergeste:'annulerGeste', aidepanneau:'vrm-badge.js:aideHtml6', payshorseuro:'paysVintedDe', repubjour30:'plafondRepubJour', copieseule:'copieQuiAgit', resteheure:'resteHeure', prete:'preteEtat', reglagesext:'synchroReglagesExt', autreoutil:'observerAutreOutil', diagnostic:'diagApercu', navcompat:'navigateurCompat', pannesvrm:'pannesTick', coupesites:'porteSite', formeporte:'porteSolide', coupees:'rafraichirCoupees', quesestil:'rpFile', santejour:'santeTick', retirerphotoetiquette:'retirerPhotoEtiquette', absencevacances:'absenceTick', remettreretour:'commandeRemettreRetour', payseuro:'domaineCompteOnglet', remiseenvente:'gardeRemiseEnVente', reponsesia:'raTick', publierprog:'faProgDue', kopsretours:'tiersRecevoirRetourPdf', relanceacceptee:'relancesUniquesLire', soukcapte:'tiersMotifsLus', tiersoffre:'tiersDansOffre', publierfrise:'poserDepotAction', offresplan:'offrePanneau', achatsliens:'achatsLiensMiroir', ongletachats:'carteAchats', repubretoucheslbc:'planPhotosRepubLbc', kopstout:'tiersAutresNets', permisgeste:'permisGeste', repubreglages:'optionsRepubDist', repubretouches:'appliquerPlanPhotos', robotdiff:'rcTextes', offreaccepteemsg:'accepteMsgReglage', visiteext:'vrm-visite.js:peutEtre', marquesrelevees:'gardeImageCdn', relecturefond:'relectureFondTick', cataloguechamps:'chercherMarquesVinted', clocheapprise:'apprendreClocheVc', lbcpanneauprouve:'statutPanneauLbc', compteajoute:'noterComptesAjoutes', gesteappris:'reperesAppris', lecturenouveau:'incCommandesNouvelle', achatsdest:'lirePointCommande', relancesregles:'relancesUniquesLire', vcrelirearticles:'lireAnnoncesVcFav', lbcinteret:'interessesBoiteLbc', dressingbout:'dressingParLaPage', accordjetons:'accordJetons', repubchoix:'modeRepubLancement', partoutfiche:'fichePourFile', kopsrequetes:'tiersDireTotaux', kopsmessages:'tiersRecevoirDiscussions', arretlevelu:'leverArretSurLecture', vccanalappris:'vc-inject.js:requeteCanalFav', captetout:'rangerCapteTout', etatunique:'etatExtension', boiteapprise:'apprendreRouteBoite', robotjournal:'robotEtat', reconnurepub:'reconnuApresMarque', publierpret:'prRobotEtat', lbcgrille:'grilleDepotLbc', repubmodes:'commandeRepubMode', minitel:'miniEtat', obsrecettes:'comparerRecettes', favorislot:'lotAuLieuDuFavori', robotfavoris:'rfNoter', agentcloche:'clocheAgentSiDue', expeditionapprise:'apprendreModeleExpedition', lbcboite:'storeLbcBoite', lbccatchemin:'categorieLbcParChemin', robotlu:'robotLu', lbcrepubseul:'copieRepubLbcSeule', panneausimple:'vrm-badge.js:parametresHtml6', datesetat:'publierEtatDates', robotrelie:'lienVrmRobot', kopsbilan:'vrm-capte.js:phrasesOutil', vcnumpage:'infosVcPage', vcacheteur:'rangerVcPersonnes', marquetoutes:'marquePremiere', configdistante:'verifierConfig', autodiag:'noterPanneLecture', ventesescrow:'hoteApiCommandes', retourrassurant:'echecRassurant', vcprofil:'pseudoSiteValide', vcachatsots:'vc-inject.js:estListeAchats', robotcompte:'capteIci', vcaction:'motActionVc', vcventeslues:'ventesRangeesASuivreVc', accueiletat:'accueilEtat', captevol:'capteLotVol', bilanlecture:'poserBilanLecture', retirerdefaut:'rpBilanTick', vcveille:'veilleVentesVc', vintedfile:'faVintedTache', marquev2:'photosEbayMarques', avatarsites:'noterAvatarSite', commandecycle:'appliquerCycleCommandes', messageriepage:'repondreMessagerie', ecranfin:'nettoyerActionAuDemarrage', seriefiable:'estimerFinSerie', commandesfrais:'etatVenteFrais', modelestirage:'fpTirerVersion', panneaulibre:'vrm-action.js:dansPanneauVrm', nouveauxpanneau:'vrm-badge.js:majVu8', arretferme:'fermerTravailApresArret', outilsuivi:'tiersSuiviNoter', outilrelecture:'tiersRelectureTick', kopscapte:'tiersRecevoirAchats', kopsparcours:'tiersParcours', repubrequetes:'vintedPageRepub', modifannonce:'modifEnPlacePage', commandesboite:'commandesBoiteTick', formetiers:'tiersRecevoirForme', favorispilote:'distFavorisPilote', travailtenu:'ongletTravailBouge', favorissas:'sasFavorisActif', compterestreint:'restrictionCompteDit', averifierseul:'issueRelectureFavori', lbcrepublier:'republierLbcLot', vcsupprime:'vc-suppr-ui.js:executer', etiquetteebay:'etiquetteEbayCommande', paritesites:'veilleSitesTick', offresautosites:'offresAutoSitesTick', commandesmodele:'modeleDeRequete', favorisdemande:'envoiParDemande', distanceonglet:'ouvrirVintedPourDistance', commandesnouvelle:'commandesDeLaNouvelleListe', favorispiste:'identitePisteFavori', codepage:'noterCodeRetraitPage', lirecloche:'lireClocheParPage', ventesdetail:'relireVentesParDetail', versementspage:'detailsPrioritaires', marqueaccord:'accordMarques', repubmain:'supprimerVintedCoeur', marquecle:'cleMarqueVendeurLue', favorispage:'lireConversationPage', offreacheteur:'offreVintedMain', offrespanneau:'offresVcPanneau', aussifile:'aussiFileTick', contreoffrepage:'contreOffreVintedMain', lbccontreoffre:'lbc-ecrire.js:contrer', vccontreoffre:'vc-offre-ui.js:contrer', fichevc:'publierFicheCarte', supprimervinted:'supprimerVintedCarte', serveur:'serveurTick', marquelue:'marquesUnTour', verroupartage:'prendreTourPartage', vcaccepteroffre:'repondreOffreVcInterface', lbcaccepteroffre:'repondreOffreLbc', repubsansrisque:'etatRepub', accepteroffre:'gardeAcceptationMain', connexionpanneau:'ouvrirPanneauConnexion', vcfavmessages:'envoyerVcFav', favorisfenetreoffre:'vrm-formulaire.js:dialogueOffre', favorisdistance:'distFavoris', favorishumains:'taperMessageFavori', envoisurs:'heureReprise', agirtout:'distFavoris', suiviescrow:'formeEscrowMesuree', observation:'commandeObservation', favorislienapp:'lienFavoriProfond', favoriscommande:'identiteParCommande', reperage:'vrm-trouver.js:trouver', clocheauto:'pageNotifsConnue', messagerieuuid:'retenirRouteConv', fenetrefavoris:'lignesFavoris', vcmoderation:'transitionModVc', prixminipublier:'prixMiniCarte', negointelligente:'palierIntelligent', formulairerythme:'ordreChampsVariable', descriptioncoller:'vrm-formulaire.js:coller', favorisautobilan:'bilanPiloteFavoris', repubverification:'atelierVerifAvantSuite', nuitaussi:'eveilTick', santenote:'noteCompteDe', precieux:'precieuxBloque', relancesansachat:'lrOffreSansAchat', lotauto:'lotFavorisAuto', brouillonsauto:'brouillonsAutoTick', demasquee:'moderationCarte', adistance:'distanceTick', retoursuivi:'capterSuivisRetours', bordereauxunpdf:'imprimerOuvrir', vacancesinterface:'vacancesCarte', favorisreponses:'noterReponsesFavori', santecomptes:'santeComptes', favorisetapes:'vrm-badge.js:etapesEnvHtml', ventesfavoris:'attribuerVentesFavoris', relaisprevu:'relaisDestinationEscrow', vcecrireui:'vc-ecrire.js:ecrire', vcfilpanneau:'filVcCarte', vcaimespanneau:'aimesVcCarte', panneautelephone:'vrm-badge.js:barreTelephone6', toutinterface:'interfaceVinted', connexionsimple:'etatConnexion', lbcinterface:'gesteLbcInterface', favorisperso2:'choisirMessageFavori', favorisenvoi9:'vrm-badge.js:envTauxHtml', commandeslot:'bordereauxCommanderCarte', ongletravail:'marquerOngletTravail', marquelu:'marquerLuCommeBleam', repubformulaire:'recreerParFormulaire', favorisbleam:'sequenceFavoriBleam', apresvente:'apresVenteTick', stockauto:'stockAutoGeste', cyclevie:'cycleVieTick', sauvegardeauto:'sauvegardeAutoTick', dressingplus:'vrm-dressing.js:decorer', negotranches:'plancherAbsoluPalier', favfiltres:'favoriFiltre', panneaureste:'panneauEtatCarte', imprimerpanneau:'bordereauCarte', vcdatemise:'dateMiseVcFiche', baissevc:'regleBaisseVcTick', lbcinteresses:'interessesLbcPanneau', lbcecrireinteresses:'ecrireInteressesLbc', repubfidele:'recetteFidele', repubverif:'verifierRepub', messagesmalins:'texteSurVinted', panneaucomplet:'vrm-badge.js:vxHtml', lienpanneau:'vrm-badge.js:lireLienPanneau', lbcpubliee:'garderPublieeLbc', vcpubliee:'retenirPublieeVc', masquercarte:'masquerCarte', baisselbc:'regleBaisseLbcTick', contreoffres:'palierContreOffre', repondrecarte:'repondreCarte', publierfiche:'publierFicheSite', listesvinted:'listesVintedPourApp', lbcformulaire:'formulaireLbcDe', vcrelu:'categorieRelueVc', captejournal:'journalCapte', etatici:'etatIciPourApp', suivicolis:'noterAchatsExpedies', comptebloque:'pauseCompteBloqueDit', prixattente:'prixAttenteTick', baisseregle:'regleBaisseTick', masquerailleurs:'masquerAilleursTick', repubetapes:'vbAvecEtapes', repubreprise:'reprendreRepub', favorisliste2:'cochablesApercu', actionplein:'avecActionPlein', carte5:'vrm-ui.js:habiller', suivisliste:'numerosDuTrajet', fichepublier:'annoncerFicheAPublier', empreinteebay:'empreintesImagesPourApp', vccategorie:'categorieVcDemandee', relueoffre:'relireOffre', salutation:'texteJamaisRepete', photovrm:'noterPhotosVrm', vcaimes:'offrirAuxAimesVc', versementsauto:'ordrePlusRecentes', memephotosure:'verifFineUnTour', memephoto:'empreintesSitesUnTour', numerotes:'annoncerNumerotes', lbccriteres:'criteresFicheLbc', relevemois:'apprendreRecetteReleve', popupcapte:'annoncerCapte', cartelistes:'carteListes', favoriscoches:'vrm-badge.js:listeFavTriee', versementconv:'versementDeConversation', remiseprix:'remisePermise', rechercheachat:'vinted-infos.js:signauxAchat', carteliens:'liensCartePour', favoriscarte:'tickFavorisCarte', bordrelance:'tickBordereaux', filecaptures:'viderFileCaptures', capturecarte:'capturePourCarte', importpasse:'importerAnnonces', vcventeorion:'vc-inject.js:rattraperVentes', vcventedate:'dateVenteVcRangee', favoriattente:'attendreOffreMessage', suivinumero:'suiviDeTransaction', majdispo:'etatMiseAJour', carte4:'vrm-badge.js:quatreLignes', reparer:'reparerExtension', rapportext:'envoyerRapport', fileReseau:'mettreEnFileReseau', barresfixes:'vrm-badge.js:eviterBarres', ecriturehumaine:'attendreEcriture', variantes:'choisirVariante', formevinted:'formeDouteuse', prudence:'poserPrudence', resumemois:'moisPourCarte', verifdepot:'alertesDepotVinted', moderation:'guetterDressing', favorisouvrir:'ouvrirFavoriNatif', favorisliste:'lirePageFavoris', favoris:'executerMessageFavori', codes:'capterRetraits', releve:'capterReleves', places:'mpChoisi', ebay:'buildEbayData', lbctitre:'lbcTitre', photoslbc:'photosEnOctets', photosebay:'photosPourEbay', commande:'executerCommande', publication:'publierDepuisApp', lbcdate:'dateVenteLbc', versement:'capterDatesVersement', messagerie:'executerPourApp', lbcpdf:'pdfBordereauLbc', lbcmsg:'storeLbcMessages', vestiaire:'storeVcRecon', supprimees:'noterSuppression', enligne:'relireAnnoncesAutresComptes', liaison:'demanderLiaison', preuves:'capterPreuvesVente', etatcompte:'noterEtatCompte', lbcfiche:'appliquerAnnonceLbc', relais:'traiterRelais', lbcpack:'noterPackPhoto', annulee:'purgeBordereauxAnnules', confirmer:'capterConfirmations', retraitnotif:'envoyerNotifsRetrait', suivivinted:'capterSuivisAchats', offresauto:'autoAccepterOffres', vcpublier:'publierVestiaire', vcauto:'rangerVcAnnonces', vcventes:'rangerVcVentes', vcmessages:'rangerVcMessages', vcachats:'rangerVcAchats', republier:'republierVinted', republiermodif:'corpsAvecPrixBaisse', recreer:'recreerVinted', brouillon:'publierBrouillon', versbrouillon:'recreerVinted', republierbrouillon:'recreerVinted', refaire:'refaireBrouillon', republierpage:'vintedPage', republierfile:'miseEnLigneTick', favorisperso:'erreurVariablesFavori', transp:'transpTick', lbcsupprime:'supprimeLbcDepuisApp', lbcstats:'noterStatsAnnonceLbc', vcsession:'noterSessionVc', vcfil:'rangerVcFil', vcrepondre:'repondreVestiaire', vcfavoris:'rangerVcAnnonces', relaisdest:'relaisDestination', vcfiche:'ficheVcAnnonce', offresgarde:'offreGardeDit', favorisauto:'freinFavoriAuto', republierquestion:'reglerAvant', freinrepub:'poserFreinRepub', numeroscompte:'numerosDuCompte', plafondcompte:'publierActions', lbcfil:'rangerLbcFil', lbcrepondre:'repondreLeboncoin', vcoffres:'rangerVcOffres', vcoffrerepondre:'repondreOffreVestiaire', avis:'capterAvis', ventesfusion:'fusionnerCommandes', releveidentite:'txDeLigneReleve', numeroecrit:'numeroEcritAllume', numerodescription:'lectureNumeroDescription', lieroauth:'fournisseursConnexion', ventesleger:'commandesParServeur', appareil:'publierAppareil', secoursenvoi:'commandesSecours', connexioncarte:'sessionDepuis', cartesansonglet:'prendreVerrouRenouv', cartecode:'authCodeVerif', comptepush:'signalerCompteRelie', cartecadre:'vrm-badge.js:cadreVoulu', lbcclair:'resumeCarteLbc', baisseprix:'baisserPrixVinted', vacances:'mettreVacancesVinted', jauge:'publierJaugeVisite', journal:'noterJournal', infosvinted:'infosDuCompte', achatvinted:'annonceDUnAutre', journalvacances:'journalVacances', vcprixvente:'prixVenteVc', avishisto:'historiqueAvis', versementrapide:'tickVersements', offrespage:'seuilOffreLu', importdepart:'importerHistorique', avisnegatif:'signalerAvisLus', empreintes:'tickEmpreintes', importsites:'importerSite', discretion:'porteDiscretion', repubdepart:'etatDepartRepub', creervinted:'creerVintedFiche', securite:'secuGeste', vcprix:'baisserPrixVestiaire', lbcprix:'baisserPrixLbc', filevisible:'dansFile', pauseapres:'fileGeste', reessai:'peutReessayer', apprisclic:'vrm-appris.js:apprendre', pushcapte:'pousserCapte', repubprogramme:'atelierProgrammer', reponsesrapides:'reponsesRapidesCarte', lotfavoris:'lotsFavorisCarte', relanceoffres:'relancesCarte', agentvrm:'agentTick', modifavantapres:'preuveModif', gardeprix:'gardePrixEcriture', prixpartout:'prixPartoutSites', depotprepare:'depotTick', ordrephotos:'vrm-formulaire.js:nomsFichiers', suiviboost:'noterSuiviAnnonces', depotpanneau:'vrm-depot.js:depotHtml', publieraussi:'publierAussiLancer', relances:'relancesAcheteursCarte', triconversations:'triConversationsCarte', retirerpartout:'retirerPartoutTick', alertemasquee:'masquesConnusLocaux', courbeannonce:'noterCourbes', endirect:'etatDirectPourApp', noteacheteur:'noteAcheteurLue', traductionlocale:'vrm-badge.js:tradBulle', sauvegardereglages:'sauvegardeReglagesCarte', lbcoffres:'lbc-inject.js:offreMsgLbc', retoursautres:'retourLbcDe', routesadaptatives:'lireNotion', placespanneau:'libererPlaceExt', prixminipanneau:'prixMiniCarte', favorisordi:'favorisOrdiCarte', distanceserveur:'commandeEtatParServeur', lbcvcoptionnel:'sitesAccorder', arretvisible:'etatToutArrete', sansprixmini:'direSansPrixMini', prixreference:'prixRefsOuvrir', fluxlegers:'retirerFluxHorsOffre'};
  const t = /const EXT_CAPACITES\s*=\s*\{([^}]*)\}/.exec(APP);
  dit(!!t, "l'app tient une table des capacités de l'extension",
    "sans elle, chaque promesse « tout seul » est reprise à la main — et une seule était gardée");
  if (t) {
    const caps = [...t[1].matchAll(/(\w+)\s*:\s*'([0-9.]+)'/g)].map(x => ({ nom:x[1], v:x[2] }));
    for (const c of caps) {
      // 5.332 : « fichier:fonction » quand la capacité vit hors du service worker (la carte).
      const [fic, fn] = String(FONCTIONS[c.nom] || '').includes(':') ? FONCTIONS[c.nom].split(':') : [null, FONCTIONS[c.nom]];
      const SRC_FN = fic ? fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', fic), 'utf8') : BG;
      dit(!!fn && new RegExp('function\\s+' + fn + '\\b').test(SRC_FN),
        `capacité « ${c.nom} » : \`${fn || '?'}\` existe toujours dans l'extension`,
        fn ? '' : 'capacité inconnue de cet audit — ajoute-la à FONCTIONS avec sa fonction');
      dit(cmpVer(c.v, man.version) <= 0,
        `capacité « ${c.nom} » : son seuil ${c.v} est atteignable`,
        `manifeste ${man.version} — un seuil plus haut ne s'affiche jamais`);
    }
    // ⚠️⚠️ (revue du 11 octobre) LE SEUIL DOIT ÊTRE AU-DESSUS DE TOUTE VERSION
    //    PUBLIÉE QUI N'A PAS LA FONCTION. `preuves` valait 5.169.0 pendant que la
    //    5.170.0 servie en production (PR #473) n'avait pas `capterPreuvesVente` :
    //    l'app lui promettait « l'extension lit sa transaction toute seule » — le
    //    défaut le plus coûteux du projet, refait par un numéro pris ailleurs.
    //    « Atteignable » (ci-dessus) ne le voit pas. Les versions publiées se
    //    LISENT dans l'historique de `main` (`_versions-publiees.cjs`), jamais une
    //    liste recopiée : celle d'audit-preuve-vente oubliait justement la 5.170.
    //    « Pas su » (pas d'historique lisible ici) n'est pas « aucune » : rouge,
    //    avec le geste (`VRM_GIT=<dépôt>` depuis une copie, §6.1).
    {
      const { versionsPubliees, versionsSans } = require('./_versions-publiees.cjs');
      const pub = versionsPubliees({ racine: RACINE });
      dit(!!pub, 'les versions PUBLIÉES de l\'extension se lisent dans l\'historique de main',
        pub ? '' : 'historique illisible ici — relance avec VRM_GIT=<chemin du dépôt> (depuis une copie) ; rien n\'est conclu');
      if (pub) {
        const fautes = [];
        for (const c of caps) {
          const fn = FONCTIONS[c.nom];
          if (!fn) continue;
          // (2 janv. 2027) Une capacité dont la fonction a changé de nom : une version publiée l'a si elle porte L'UN des deux noms.
          const AVANT = { bordereauxunpdf: 'bordereauxUnPdf' }[c.nom], ancien = AVANT ? new Set(versionsSans(pub, AVANT)) : null;
          const sans = versionsSans(pub, fn).filter((v) => cmpVer(c.v, v) <= 0 && (!ancien || ancien.has(v)));
          if (sans.length) fautes.push(`${c.nom} ${c.v} ≤ ${sans.sort(cmpVer).join(', ')} (publiée${sans.length > 1 ? 's' : ''} sans \`${fn}\`)`);
        }
        dit(!fautes.length, `aucune capacité n'est promise à une version PUBLIÉE qui ne l'a pas (${pub.commits.length} commits de ${pub.ref} lus)`, fautes.join(' · '));
      }
    }
    // ⚠️⚠️ CE QUE L'APP DIT DES PHOTOS DÉPEND DE LA VERSION INSTALLÉE.
    // Elles étaient téléchargées sur son disque jusqu'à la 5.58 (Leboncoin) et
    // la 5.59 (eBay) ; depuis, elles s'attachent au formulaire. Le 13 septembre
    // la phrase a été corrigée à un endroit… et laissée à l'autre (l'écran
    // Leboncoin), sans aucune garde de version. *Une suppression « terminée » se
    // vérifie sur ce qui RESTE.*
    // ⚠️ Même forme que le contrôle de `panne.cjs` : toute phrase qui AFFIRME ce
    //    que l'extension fait des photos doit avoir une garde dans son voisinage
    //    immédiat. Un contrôle qui interdirait le mot attraperait la phrase
    //    honnête ; celui-ci exige la GARDE, pas une formulation.
    {
      // ⚠️ TREIZIÈME FOIS QU'UN DE MES CONTRÔLES CRIE AU LOUP, et c'est la
      //    récidive exacte du balayage des sondes (§« deux fois de plus ») :
      //    premier jet, il s'est déclenché sur MON PROPRE COMMENTAIRE — celui
      //    qui cite la phrase d'avant pour expliquer pourquoi elle est partie.
      //    Retirer les lignes qui COMMENCENT par `//` ne suffit pas : un bloc
      //    `/* … */` de dix lignes n'en a aucune. *Un audit lit le CODE* — on
      //    neutralise les blocs en gardant les retours à la ligne, pour que les
      //    numéros signalés restent ceux du fichier.
      const sansCommentaires = APP
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(Math.max(0, m.length - p1.length)));
      const lignes = sansCommentaires.split('\n');
      const sansGarde = [];
      lignes.forEach((l, i) => {
        if (!/photos? (attachées|téléchargées)/i.test(l)) return;
        const autour = lignes.slice(Math.max(0, i - 8), i + 3).join('\n');
        if (!/capPhotos|photoslbc|photosebay/.test(autour)) sansGarde.push(i + 1);
      });
      dit(sansGarde.length === 0, 'ce que l\'app dit des PHOTOS est gardé par la version installée',
        sansGarde.length ? 'ligne(s) ' + sansGarde.join(', ') + ' : affirme sans savoir ce que l\'extension sait faire' : '');
    }
    // (24 déc., train app 7) Une capacité dont la fonction n'est pas dans l'extension SERVIE (reportée au train ext) : ni
    // déclarée ni exigée — la déclarer promettrait ce que la version installée ne sait pas faire.
    for (const k in FONCTIONS) if (!BG.includes('function ' + FONCTIONS[k]) && !caps.some(c => c.nom === k)) console.log(`⏸ « ${k} » (${FONCTIONS[k]}) : absente de l'extension servie, reportée au train ext — non déclarée`);
    for (const k in FONCTIONS) if (BG.includes('function ' + FONCTIONS[k]) || caps.some(c => c.nom === k)) dit(caps.some(c => c.nom === k),
      `la capacité « ${k} » est déclarée dans la table`,
      'une capacité livrée mais non déclarée retombe sur EXT_ATTENDUE');
  }

  // ⚠️⚠️ LA VERSION ÉCRITE EN BASE EST UN CONSTAT, JAMAIS UNE CAPACITÉ.
  // `panel_diag_capture.ver` dit quelle extension a capté EN DERNIER, quelque
  // part — pas laquelle tourne dans le navigateur qui lit l'app. S'en servir
  // pour décider ce qu'on PROMET reviendrait à annoncer à un iPhone (où il n'y
  // a aucune extension) ce qu'un Chrome sait faire : le défaut le plus coûteux
  // du projet, cinq fois répété. Seul le pont (`vmrExtVersion`) a le droit de
  // décider, et c'est ce que fait `extSait`.
  {
    const bloc = (/const extSait = [\s\S]*?\n\};/.exec(APP) || [])[0]
      || (/const extSait = [^\n]*\n/.exec(APP) || [])[0] || '';
    dit(!!bloc, '`extSait` est trouvable dans App.jsx');
    if (bloc) dit(!/derniereExt|panel_diag_capture|\bver\b/.test(bloc),
      '`extSait` ne décide que sur le PONT, jamais sur la version écrite en base',
      'une version lue en base dirait à un iPhone ce qu\'un Chrome sait faire');
    // Et l'autre moitié : la phrase qui l'affiche ne doit pas se transformer en
    // promesse. Elle CONSTATE (« la dernière capture est partie d'une … »).
    const i = APP.indexOf('function ConnexionsSetting');
    const j = i < 0 ? -1 : APP.indexOf('\nfunction ', i + 10);
    const S2 = i < 0 ? '' : APP.slice(i, j < 0 ? APP.length : j);
    if (S2 && /derniereExt/.test(S2)) {
      dit(/dernière capture/i.test(S2),
        'la version lue en base est présentée comme un CONSTAT',
        'elle doit dire d\'où vient la capture, pas ce que l\'extension d\'ici sait faire');
      // Trois états : en cours · pas su · lu. Une lecture ratée ne doit pas
      // se lire comme « aucune extension n'a capté ».
      dit(/setDerniereExt\(null\)/.test(S2) && /'aucune'/.test(S2),
        'et sa lecture distingue « pas su » de « aucune »');
    }
  }
}
console.log('\nStatuts réels :'); S.forEach(s=>console.log('  -',s));
console.log(ko ? `\n${ko} contrôle(s) non conforme(s).` : "\nL'app et l'extension disent la même chose.");
process.exit(ko ? 1 : 0);
})();


