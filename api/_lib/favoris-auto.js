// ══════════════════════════════════════════════════════════════════════════════
// MODE AUTOMATIQUE DES MESSAGES AUX FAVORIS — LA DÉCISION SERVEUR (2 nov. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, « Oui, mode auto » : quand quelqu'un met une annonce en favori, VRM lui
// écrit tout seul. Règles pures : src/favorisAuto.js. Ici :
//   · `etatAuto`   : ce que la file permet MAINTENANT (éteint, pause, horaires,
//                    quotas, espacement, un envoi en cours…) — sans rien lire
//                    d'autre que la ligne neutre ;
//   · `choisirAuto`: les favoris éligibles, un par un (identité PROUVÉE par
//                    `resoudreCiblesFavoris`, paire en vente, jamais contactée) ;
//   · `ajouterAuto`: dans le comparer-et-échanger, revérifie TOUT sur l'état
//                    relu et pose au plus UN message dans la file existante
//                    (autorisation à usage unique, dédoublonnage, `consommer`).
// Le serveur ne contacte jamais Vinted : c'est l'extension, depuis l'onglet
// vinted.fr de CE compte, qui envoie (comme pour un envoi sur son clic).
// « Pas su » ne vaut pas « oui » : toute lecture ratée ⇒ rien n'est ajouté.
import {initialiserFile,autoRienParti,vueFile,RefusFavoris,abandonRetient,archiverTraites,traitesDe,GARDES_FILE} from './favoris-file.js';
import {AUTO_SAUTS_PASSAGERS,parHeureAuto,AUTO_ATTENTES,AUTO_CAPTURE_MAX_MS,AUTO_ESSAIS,DEMANDES_AUTO,ETATS_DEMANDE,validerAutoFavoris,dansPlageAuto,limiteJourAuto,attenteFavoriMs,AUTO_FAVORI_MAX_MS,fenetreFavoriMs,AUTO_RECONTACT_MS,AUTO_AVANT_ECRITURE,AUTO_JOUR_MS,AUTO_HEURE_MS,etatDressingAuto,etatAnnonceAuto} from '../../src/favorisAuto.js';
import {favoriRejouable} from '../../src/favorisProgression.js';   // (27 déc.) un saut où rien n'est parti n'est pas un contact
import {gardeRefuse} from '../../src/offresGarde.js';
import {favorisDepuisNotifications} from '../../src/favorisVinted.js';

const ENVOI_FAIT=['envoye','incertain','reserve','verifie','ignore'];
// Ce couple article/personne a-t-il déjà été traité (pour toujours) ? Seuls un
// favori annulé avant départ, et un refus CERTAIN avant toute écriture chez Vinted
// (l'extension 5.309 dit `ecrits: 0`), laissent le mode auto le reprendre.
// (2 nov., 13 h) Jamais de boucle : un favori refusé avant toute écriture n'est
// repris que tant qu'il lui reste un essai (AUTO_ESSAIS en tout), puis il est traité.
// (14 déc.) Un refus PASSAGER (`AUTO_ATTENTES` : onglet, compte, session, autorisation, plafond), rien d'écrit, reste toujours
// reprenable : il n'use aucun essai (le favori expire à 72 h).
export const reprenable=j=>j.etat==='annule'||j.auto===true&&j.etat==='ignore'&&j.ecrits===0&&AUTO_SAUTS_PASSAGERS.includes(j.raison)||j.etat==='refuse'&&j.ecrits===0&&(AUTO_ATTENTES.includes(j.raison)||AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS)||autoRienParti(j);
export function coupleDejaTraite(d,itemId,recipientId,quand){
  const id=itemId+':'+recipientId;
  return Object.values(d?.groupes||{}).some(g=>(g.jobs||[]).some(j=>j.id===id&&!reprenable(j))||Array.isArray(g.traites?.[id])   // (27 déc., revue) les archivés aussi
    // 29 déc. (« Sauter si déjà contacté pour CET article ») : un LOT proposé à cette personne après l'arrivée de ce favori couvrait CET article.
    ||Number.isFinite(quand)&&(g.jobs||[]).some(j=>j.lot===true&&j.recipientId===recipientId&&j.etat==='envoye'&&(Number(j.traiteLe||j.envoyeLe)||0)>=quand));
}
// (14 déc., audit des automatismes — FAMINE) Un favori écarté au tour (paire vendue, plus en ligne, personne déjà en
// conversation) n'allait qu'au journal : au tour suivant il revenait en tête (tri du plus ancien), et 5 écartés de suite
// cachaient tous les favoris valides derrière eux jusqu'à leurs 72 h. Il est désormais NOTÉ (`g.auto.ecartes[item:personne]`) :
// définitif pour vendue / fermee / conversation_existante, 45 min pour un état qui peut changer (en pause, réservée, absente
// d'un dressing lu). Borné à 500, purgé après 72 h (le favori a expiré de toute façon). Rien n'est envoyé de plus : un écarté
// est seulement sauté sans être relu.
export const ECARTS_DEFINITIFS=['vendue','fermee','conversation_existante'],ECARTS_PASSAGERS=['en_pause','reservee','annonce_absente','exclu'];   // (28 déc.) « exclu » : 45 min, il peut être réintégré
export const ECART_PASSAGER_MS=45*60000,ECARTS_MAX=500;
export function ecarteAuto(d,itemId,recipientId,maintenant){
  const id=itemId+':'+recipientId;
  // 29 déc. : un écart « conversation_existante » posé AVANT la règle « CET article » (sans `a`, jugé sur la personne) ne compte plus.
  return Object.values(d?.groupes||{}).some(g=>{const e=g?.auto?.ecartes?.[id];return !!e&&!(e.raison==='conversation_existante'&&e.a!==1)&&!(Number(e.jusqua)>0&&Number(e.jusqua)<=maintenant);});
}
function noterEcarts(g,sauts,maintenant){
  let change=false;const e=g.auto.ecartes&&typeof g.auto.ecartes==='object'?g.auto.ecartes:{};
  for(const s of sauts){
    if(!s?.cible?.itemId||!s.cible.recipientId)continue;
    const def=ECARTS_DEFINITIFS.includes(s.raison),pas=ECARTS_PASSAGERS.includes(s.raison);if(!def&&!pas)continue;
    const id=s.cible.itemId+':'+s.cible.recipientId,avant=e[id];
    if(avant&&!avant.jusqua&&def&&!(avant.raison==='conversation_existante'&&avant.a!==1))continue;   // 29 déc. : un écart d'avant la règle « CET article » est réécrit
    e[id]={raison:s.raison,at:maintenant,...(s.raison==='conversation_existante'?{a:1}:{}),...(pas?{jusqua:maintenant+ECART_PASSAGER_MS}:{})};change=true;   // 29 déc. : `a` = jugé sur CET article (les écarts d'avant, sans `a`, ne comptent plus)
  }
  for(const [k,v] of Object.entries(e))if(!(maintenant-Number(v?.at)<AUTO_FAVORI_MAX_MS)){delete e[k];change=true;}
  const cles=Object.keys(e);if(cles.length>ECARTS_MAX){for(const k of cles.sort((a,b)=>Number(e[a].at)-Number(e[b].at)).slice(0,cles.length-ECARTS_MAX))delete e[k];change=true;}
  if(change)g.auto.ecartes=e;
  return change;
}
// (14 déc.) La cloche lue il y a plus de 2 h (la plus fraîche de l'archive et de la capture) ; aucune date lue ⇒ pas su ⇒ faux.
export function captureAncienneAuto(archive,capture,maintenant){
  const ts=[archive?.capturedAt,capture?.capturedAt].map(v=>Date.parse(v||'')).filter(Number.isFinite);
  return ts.length>0&&maintenant-Math.max(...ts)>AUTO_CAPTURE_MAX_MS;
}
// LA DEMANDE À JULIEN (2 nov., 13 h) : un geste de sa part débloquerait le mode
// auto. Posée une fois (`nouvelle` vrai la première fois : la route envoie alors
// une notification), elle reste affichée tant que le problème dure, et tombe
// d'elle-même dès qu'un tour repart (message posé, ou plus rien qui bloque).
export function noterDemande(g,code,maintenant){
  if(!g?.auto||!DEMANDES_AUTO[code])return false;
  if(g.auto.demande?.code===code)return false;
  g.auto.demande={code,at:maintenant};return true;
}
// Cette personne a-t-elle reçu (ou pu recevoir) un message de ce compte Vinted ces 30 jours ?
export function contacteRecemment(d,recipientId,maintenant){
  return Object.values(d?.groupes||{}).some(g=>(g.jobs||[]).some(j=>j.recipientId===recipientId&&(ENVOI_FAIT.includes(j.etat)&&!(j.etat==='ignore'&&j.ecrits===0&&favoriRejouable(j))||j.etat==='refuse'&&j.ecrits!==0)&&maintenant-(Number(j.traiteLe||j.envoyeLe)||maintenant)<AUTO_RECONTACT_MS)
    ||traitesDe(g).some(([id,v])=>v[1]!=='z'&&id.endsWith(':'+recipientId)&&maintenant-(Number(v[0])||maintenant)<AUTO_RECONTACT_MS));
}
// Ce que la file permet maintenant, sans aucune autre lecture.
export function etatAuto(d,owner,maintenant){
  d=initialiserFile(d);const g=d.groupes[owner],a=g?.auto;
  if(!a?.reglages?.actif)return {etat:'eteint'};
  const pause=Number(d.pauseAutoJusqua)||0;
  if(pause>maintenant)return {etat:'pause',jusqua:pause};
  // 5.459.1 : un envoi « à vérifier » n'arrête plus l'agent (il bloquait tout, sans fin) ; il reste écarté pour SON favori seul.
  // 5.459.1 (revue, défaut 4) : une tentative ABANDONNÉE (bail expiré, constaté par `expirerBail` à chaque tour de l'agent) ne
  //    rend plus l'agent « occupé » pour toujours : elle le retient seulement pendant sa grâce.
  // 5.459.1 (revue 2, défaut 1) : une file de CE compte qui ne fait qu'ATTENDRE (un favori automatique en tête, rien en vol, aucun
  //    autre compte actif) n'est jamais « occupée » : l'agent doit la faire avancer (`a_reserver` ⇒ il demande `suivant`). Avant :
  //    une réservation ratée (réseau, accusé pas rejoué, liste d'exclusion pas lue) laissait l'agent « occupé » pour toujours.
  const enVol=(d.enCours&&!d.enCours.abandonne)||abandonRetient(d.enCours,maintenant);
  if(!enVol&&g?.active&&!Object.entries(d.groupes).some(([o,x])=>o!==owner&&x.active)){
    const j=g.jobs.find(x=>x.etat==='attente');
    if(j&&j.auto===true&&!g.jobs.some(x=>x.etat==='reserve')){
      if(a.pauseAgent)return {etat:'pause_agent'};
      const pr=Math.max(g.prochain||0,d.prochainGlobal||0);
      return {etat:'a_reserver',...(pr>maintenant?{jusqua:pr}:{})};
    }
  }
  if(enVol||Object.values(d.groupes).some(x=>x.active))return {etat:'occupe'};
  if(a.pauseAgent)return {etat:'pause_agent'};
  if(!dansPlageAuto(a.reglages,maintenant))return {etat:'hors_horaires'};
  const env=(Array.isArray(d.autoEnvois)?d.autoEnvois:[]).filter(t=>t>maintenant-AUTO_JOUR_MS);
  // (27 déc.) quelle limite, sa valeur, et l'heure EXACTE où une place se libère (celle du plus ancien message en trop, pas toujours le premier).
  const libreA=(l,max,duree)=>[...l].sort((x,y)=>x-y)[Math.max(0,l.length-max)]+duree;
  const envH=env.filter(t=>t>maintenant-AUTO_HEURE_MS),limH=parHeureAuto(a.reglages);
  if(envH.length>=limH)return {etat:'quota_heure',limite:limH,jusqua:libreA(envH,limH,AUTO_HEURE_MS)};
  const lim=limiteJourAuto(a.reglages);
  if(env.length>=lim)return {etat:'quota_jour',limite:lim,jusqua:libreA(env,lim,AUTO_JOUR_MS)};
  const prochain=Math.max(g.prochain||0,d.prochainGlobal||0);
  if(prochain>maintenant)return {etat:'espacement',jusqua:prochain};
  return {etat:'libre',limite:lim};
}
// Allumer, régler ou éteindre. L'allumage exige `confirme` (l'app a montré le
// risque) et pose `allumeLe` (montée progressive, favoris d'avant jamais repris).
export function reglerAuto(d,{owner,reglages,confirme,maintenant}){
  d=initialiserFile(d);
  let r;try{r=validerAutoFavoris(reglages);}catch(e){throw new RefusFavoris(e.message,400);}
  const g=d.groupes[owner]||{jobs:[],active:false,prochain:0};
  const avant=g.auto?.reglages?.actif===true;
  if(r.actif&&!avant&&confirme!==true)throw new RefusFavoris('Confirme l’allumage du mode automatique.',400);
  const allumeLe=r.actif?(avant&&Number.isSafeInteger(g.auto?.allumeLe)?g.auto.allumeLe:maintenant):(g.auto?.allumeLe||null);
  g.auto={...(g.auto||{}),reglages:r,allumeLe,journal:g.auto?.journal||[]};
  if(!r.actif)arreterAutoGroupe(g,maintenant);
  d.groupes[owner]=g;d.proprietaires=Object.keys(d.groupes);
  return {data:d,valeur:vueFile(d,owner)};
}
function arreterAutoGroupe(g,maintenant){
  for(const j of g.jobs)if(j.auto&&j.etat==='attente'){j.etat='annule';j.raison='auto_arrete';j.traiteLe=maintenant;}
  if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;
}
// Stop immédiat : éteint, et retire le message auto pas encore parti.
// 5.459.1 (revue) : « Pause » de l'agent, PAR COMPTE, chez VRM (tous les Chrome de ce compte la voient) ; « Reprendre » l'enlève.
export function pauseAgentAuto(d,{owner,pause,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g?.auto)throw new RefusFavoris('L’agent n’est pas allumé sur ce compte.',400);
  if(pause===true)g.auto.pauseAgent=maintenant;else delete g.auto.pauseAgent;
  return {data:d,valeur:vueFile(d,owner)};
}
export function stopAuto(d,{owner,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g?.auto)return {valeur:vueFile(d,owner)};
  g.auto.reglages={...g.auto.reglages,actif:false};arreterAutoGroupe(g,maintenant);
  return {data:d,valeur:vueFile(d,owner)};
}
// 5.818 (Julien, 27 déc. : « toujours les derniers en priorité ») : un favori posé que personne n'est venu chercher depuis 5 min (Chrome fermé)
// ne garde pas la tête : rien n'est parti pour lui, il est RENDU et le choix se refait parmi tous, le plus récent d'abord. Une offre déjà
// faite, un essai déjà tenté ou une tentative en vol ne se rendent jamais.
export const AUTO_RENDU_MS=5*60000;
// 28 déc. : l'écart entre deux tours qui TRIENT encore (5 conversations relues dans la base VRM par tour, aucune requête à Vinted).
export const AUTO_TRI_MS=30000;
export function rendreAutoAncien(d,owner,maintenant){
  const g=d?.groupes?.[owner];if(!g?.auto||d.enCours&&!d.enCours.abandonne)return false;
  const garde=g.jobs.filter(j=>!(j.auto===true&&j.etat==='attente'&&Number(j.poseLe)>0&&maintenant-Number(j.poseLe)>AUTO_RENDU_MS&&j.offreFaite!==true&&!j.reessais&&(Number(j.essais)||1)<=1&&!(Number(j.ecrits)>0)));
  if(garde.length===g.jobs.length)return false;
  g.jobs=garde;g.auto.suivant=null;if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;
  return true;
}
// Les favoris de la capture, avec ce que le mode auto en pense — avant toute
// lecture réseau supplémentaire (dates, attente, déjà traité, identité).
// `resoudre(notificationId)` rend la cible prouvée ou lève (jamais devinée).
export function trierFavorisAuto({lignes,d,owner,maintenant,resoudre}){
  const a=d.groupes[owner]?.auto,fen=fenetreFavoriMs(a?.reglages);   // 29 déc. : 3 semaines (SON réglage « plus anciens aussi »), plus d'« après l'allumage »
  const sauts=[],prets=[];let prochainFavori=null,prochaineLigne=null,plusRecentAttend=null;
  for(const l of [...lignes].sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0))){   // 5.818 (Julien, 27 déc.) : le DERNIER favori d'abord, puis on descend
    const t=Date.parse(l.date||'');
    if(!Number.isFinite(t))continue;                                 // date inconnue : jamais repris
    if(maintenant-t>fen){sauts.push({l,raison:'expire'});continue;}
    const quand=t+attenteFavoriMs(l.id,a.reglages);
    if(quand>maintenant){
      if(prochainFavori==null||quand<prochainFavori){prochainFavori=quand;prochaineLigne=l;}
      // 5.818 (Julien, 28 déc. : « il y en a un qui vient d'arriver : tu donnes priorité à celui qui vient d'arriver ») : un favori
      //    qui fait encore SES 20 à 60 s d'attente et qui POURRA partir (identité prouvée, couple jamais traité, pas écarté, personne
      //    pas contactée) RETIENT les plus anciens : il part le premier, à la fin de son attente (60 s au plus). Rien n'est sauté.
      if(!plusRecentAttend){let c=null;try{c=resoudre(l.id);}catch{c=null;}
        if(c&&!coupleDejaTraite(d,c.itemId,c.recipientId,t)&&!ecarteAuto(d,c.itemId,c.recipientId,maintenant))plusRecentAttend={l,quand};}
      continue;
    }
    let cible;try{cible=resoudre(l.id);}catch{sauts.push({l,raison:'destinataire_non_prouve'});continue;}
    if(coupleDejaTraite(d,cible.itemId,cible.recipientId,t)||ecarteAuto(d,cible.itemId,cible.recipientId,maintenant))continue;   // déjà fait, ou écarté (14 déc.) : rien à dire de neuf
    // 29 déc. (Julien : « Sauter si déjà contacté pour CET article ») : plus de règle « contactée ces 30 jours » (tout article) — `coupleDejaTraite` juge CET article.
    if(plusRecentAttend)continue;                                    // plus ancien qu'un favori qui finit son attente : il attend son tour
    prets.push({l,cible});
  }
  // Retenus pour lui : c'est LUI le prochain (le robot le nomme), à l'heure où son attente finit.
  if(plusRecentAttend&&!prets.length)return {sauts,prets,prochainFavori:plusRecentAttend.quand,prochaineLigne:plusRecentAttend.l,retenuPar:plusRecentAttend.l.id};
  return {sauts,prets,prochainFavori,prochaineLigne};
}
// Dans le comparer-et-échanger : revérifie sur l'état RELU et pose au plus un
// message. `choisi` = { l, cible } (ou null), `sauts` = à noter au journal.
export function ajouterAuto(d,{owner,maintenant,choisi,sauts=[],message,variantes=null,offre,prochainFavori=null,prochaineLigne=null,extension=null,demande=null,captureAncienne=false,cibles=null,encoreATrier=false}){
  d=initialiserFile(d);const g=d.groupes[owner];
  const e=etatAuto(d,owner,maintenant);
  if(!g?.auto)return {valeur:{...e,vue:vueFile(d,owner)}};
  const journal=g.auto.journal||[];const vus=new Set(journal.map(x=>x.notificationId+'\u0000'+x.raison));
  let change=false;
  for(const s of sauts){
    const k=s.l.id+'\u0000'+s.raison;if(vus.has(k))continue;vus.add(k);change=true;
    journal.unshift({at:maintenant,notificationId:s.l.id,...(s.cible?{itemId:s.cible.itemId}:{}),...(s.l.nom?{nom:String(s.l.nom).slice(0,80)}:{}),etat:'saute',raison:s.raison});
  }
  g.auto.journal=journal.slice(0,200);
  if(noterEcarts(g,sauts,maintenant))change=true;
  let ajoute=false,etat=e.etat,nouvelle=false;
  const pret=e.etat==='libre'&&choisi&&!coupleDejaTraite(d,choisi.cible.itemId,choisi.cible.recipientId);   // 29 déc. : CET article seulement (plus « contactée ces 30 jours »)
  // Un message est prêt, mais l'extension ne peut pas l'envoyer (onglet, compte,
  // version) : rien n'est posé (aucun essai gâché), et VRM DEMANDE le geste.
  if(pret&&extension&&extension.disponible!==true){etat='extension';nouvelle=noterDemande(g,DEMANDES_AUTO[extension.code]?extension.code:'extension_indisponible',maintenant);change=change||nouvelle;}
  else if(pret){
    const t=choisi.cible,id=t.itemId+':'+t.recipientId,ancien=g.jobs.find(x=>x.id===id);
    // (14 déc.) Un refus passager d'avant (rien d'écrit) n'a pas compté pour un essai.
    const passager=!!ancien&&ancien.etat==='refuse'&&ancien.ecrits===0&&AUTO_ATTENTES.includes(ancien.raison);
    const essais=(ancien&&ancien.etat==='refuse'?Number(ancien.essais)||1:0)+(passager?0:1);
    g.jobs=[...g.jobs.filter(x=>x.id!==id),{id,poseLe:maintenant,...(Number.isFinite(Date.parse(choisi.l.date||''))?{le:Date.parse(choisi.l.date)}:{}),notificationId:t.notificationId,itemId:t.itemId,recipientId:t.recipientId,initiator:t.initiator,etat:'attente',auto:true,essais,message,...(g.auto.reglages?.ia===false?{sansIa:true}:{}),...(g.auto.reglages?.lot!==false?{lotAuto:true}:{}),...(Array.isArray(variantes)&&variantes.length?{variantes:[...variantes]}:{}),intervalleMinutes:0,...(offre?{offre}:{}),lot:'auto',...(choisi.l.nom?{nom:String(choisi.l.nom).slice(0,80)}:{})}];
    archiverTraites(g,GARDES_FILE,maintenant);
    if(g.jobs.length>500){const sansAuto=g.jobs.filter(x=>!(x.auto&&['annule','refuse'].includes(x.etat)&&x.ecrits===0));if(sansAuto.length>500)throw new RefusFavoris('La file a atteint sa capacité. Aucun historique de dédoublonnage n’a été effacé.');g.jobs=sansAuto;}
    g.active=true;g.raison='';ajoute=true;change=true;etat='pret';
  }else if(e.etat==='libre')etat=encoreATrier?'tri':prochainFavori?'attente_favori':captureAncienne?'capture_ancienne':'veille';
  // La demande : un état de la file qui attend un geste, ou une demande calculée par
  // le tour (identité jamais prouvée) ; sinon, plus rien ne bloque ⇒ elle tombe.
  if(ETATS_DEMANDE.includes(e.etat)){nouvelle=noterDemande(g,e.etat,maintenant)||nouvelle;change=true;}
  else if(demande&&!ajoute){nouvelle=noterDemande(g,demande,maintenant)||nouvelle;change=change||nouvelle;}
  else if(etat!=='extension'&&g.auto.demande&&(ajoute||['veille','attente_favori','tri'].includes(etat))){delete g.auto.demande;change=true;}
  // 28 déc. : `tri` (favoris pas encore vus, borne de lectures atteinte) ⇒ le tour d'après dans 30 s ; un favori qui finit son attente plus tôt passe d'abord.
  // 28 déc. (Julien : « à la fin, quand tout est envoyé, je veux une notification ») : la SÉRIE automatique finie (plus rien à
  //   envoyer ni à trier) ⇒ son bilan, UNE fois (`g.auto.finDite`), lu au journal : envoyés = relus « envoyé », le reste avec sa raison.
  // 28 déc. (favauto2, Julien : « c'est marqué fait, et c'est marqué en file ») : « Fait » SEULEMENT quand plus rien n'attend — aucun favori
  //   compté à venir (`nAvenir`, les règles du tri) ni posé en file. Pas su (`null`) ne vaut pas « vide ».
  let finAuto=null;
  const nAvenir0=Array.isArray(cibles)?compterAVenir(d,owner,cibles,sauts,maintenant):null;
  const resteFile=g.jobs.some(x=>x.auto===true&&['attente','reserve'].includes(x.etat));
  if(ajoute&&g.auto.arretDit){delete g.auto.arretDit;change=true;}   // un message repart : un arrêt suivant sera redit
  if(etat==='veille'&&!ajoute&&nAvenir0===0&&!resteFile){const f=finSerieAuto(g,maintenant);if(f){finAuto=f;g.auto.finDite=maintenant;delete g.auto.arretDit;change=true;}}
  const prochain=e.jusqua||(etat==='attente_favori'?prochainFavori:etat==='tri'?Math.min(maintenant+AUTO_TRI_MS,Number(prochainFavori)>maintenant?Number(prochainFavori):Infinity):null);
  if(g.auto.etat!==etat||g.auto.prochain!==prochain){g.auto.etat=etat;g.auto.prochain=prochain;change=true;}
  // 27 déc. (la barre des favoris) : QUI est le prochain — le message posé, sinon le favori retenu à ce tour, sinon celui dont l'attente
  //    finit la première — et combien attendent. Rangés avec la file : l'extension et l'app disent la même chose.
  const enFile=g.jobs.find(x=>x.auto===true&&['attente','reserve'].includes(x.etat));
  const lSuiv=enFile?{id:enFile.notificationId,nom:enFile.nom,item:enFile.itemId}:choisi?{id:choisi.l.id,nom:choisi.l.nom,item:choisi.cible.itemId}:prochaineLigne?{id:prochaineLigne.id,nom:prochaineLigne.nom,item:String(prochaineLigne.identiteNotification||'').split(':')[0]}:null;
  const suivantAt=lSuiv?(enFile?Math.max(Number(g.prochain)||0,d.prochainGlobal||0):choisi?Number(e.jusqua)||0:Number(prochainFavori)||0):0;
  const suivant=lSuiv?{n:String(lSuiv.id||'').slice(0,160),nom:String(lSuiv.nom||'').slice(0,80),itemId:String(lSuiv.item||'').slice(0,20),at:suivantAt}:null;
  const nAvenir=nAvenir0;
  if(JSON.stringify(g.auto.suivant||null)!==JSON.stringify(suivant)||(g.auto.aVenir??null)!==nAvenir){g.auto.suivant=suivant;g.auto.aVenir=nAvenir;change=true;}
  d.proprietaires=Object.keys(d.groupes);
  if(JSON.stringify(d).length>1500000)throw new RefusFavoris('La file a atteint sa capacité.');
  // 15 déc. (le robot dit tout) : combien de NOUVEAUX favoris attendent encore leur message — lu sur l'état RELU, les mêmes
  //    règles que le tri (après l'allumage, moins de 3 jours, identité prouvée, couple jamais traité, pas écarté, personne pas
  //    contactée ces 30 jours, pas sauté à ce tour). `null` : pas su (aucune cible fournie) — jamais 0 à la place.
  const aVenir=nAvenir;
  // (15 déc., revue) QUAND part le prochain message — le robot le dit (« J'envoie le premier maintenant », sinon « dans N min ») : un message posé ⇒ dès
  //    que l'écart entre deux messages le permet ; sinon l'heure où l'attente du prochain favori finit (`attenteFavoriMs`, la
  //    même graine que le tri), ou la fin de l'écart en cours. Rien de daté ⇒ absent (« — » chez le robot), jamais deviné.
  const premierA=ajoute?Math.max(maintenant,Number(g.prochain)||0):Number.isSafeInteger(prochain)&&prochain>0?Math.max(prochain,maintenant):null;
  // 5.818 (28 déc.) : l'heure où le favori retenu finit son attente est RENDUE (`jusqua`) : l'agent se réveille à cette heure-là
  //    (avant : rien n'était rendu, il dormait 2 à 5 min et le nouveau favori partait bien après ses 20 à 60 s).
  return {...(change?{data:d}:{}),valeur:{etat,ajoute,...(!ajoute&&Number.isSafeInteger(prochain)&&prochain>maintenant?{jusqua:prochain}:{}),...(aVenir!=null?{aVenir}:{}),...(aVenir&&premierA!=null?{premierA}:{}),...(nouvelle?{nouvelleDemande:g.auto.demande.code}:{}),...(finAuto?{finAuto}:{}),vue:vueFile(d,owner)}};
}
// La série automatique depuis le dernier bilan dit (sinon depuis 3 h, jamais avant l'allumage) : { lot, total, envoyes, bilan } au
// format de `bilanFavoris`, ou null (aucun message parti ⇒ rien à dire). Un favori compte une fois (son dernier état) ; une reprise
// (rien de parti, il repassera) n'est ni envoyée ni laissée.
const RAISONS_SAUT_AUTO={exclu:'exclu',conversation_existante:'conversation_deja_contactee',contacte_30j:'contacte_30j',vendue:'annonce_indisponible',fermee:'annonce_indisponible',en_pause:'annonce_indisponible',reservee:'annonce_indisponible',annonce_absente:'annonce_indisponible',expire:'favori_trop_ancien'};
export function finSerieAuto(g,maintenant,{force=false}={}){
  const a=g?.auto;if(!a)return null;
  const depuis=Math.max(Number(a.finDite)||0,Number(a.allumeLe)||0,Number(a.finDite)>0?0:maintenant-3*AUTO_HEURE_MS);
  const vus=new Set(),b={envoyes:0,sautes:0,refuses:0,incertains:0,attente:0,parSaut:{},parRefus:{}};
  for(const x of [...(a.journal||[])].sort((p,q)=>Number(q.at)-Number(p.at))){
    if(!x||!(Number(x.at)>depuis)||x.reprise===true)continue;
    const k=String(x.notificationId||x.itemId||x.at);if(vus.has(k))continue;vus.add(k);
    if(x.etat==='envoye')b.envoyes++;
    else if(x.etat==='incertain')b.incertains++;
    else if(x.etat==='saute'||x.etat==='ignore'){b.sautes++;const c=RAISONS_SAUT_AUTO[x.raison]||'autre';b.parSaut[c]=(b.parSaut[c]||0)+1;}
    else if(x.etat==='refuse'){b.refuses++;const c=['texte_refuse','texte_interdit','offre_refusee','vinted_robot','pause_vinted'].includes(x.raison)?x.raison:'autre';b.parRefus[c]=(b.parRefus[c]||0)+1;}
  }
  if(!b.envoyes&&!b.incertains&&!force)return null;
  return {lot:'auto-'+maintenant,total:b.envoyes+b.sautes+b.refuses+b.incertains,envoyes:b.envoyes,incertains:b.incertains,interrompus:b.refuses,interrompue:false,bilan:b};
}
// ── 28 déc. (favauto2) LA SÉRIE AUTOMATIQUE QUI NE PEUT PLUS ENVOYER ────────────────────────────────────────────────
// Julien : « si j'ai activé le mode favori et que l'extension est allumée, ça doit envoyer les favoris… automatiques, c'est pas pour
// rien » ; « je reçois une notification comme quoi c'est marqué fait, et c'est marqué en file ». Quand des favoris ATTENDENT (compté par
// le dernier tour, `g.auto.aVenir`, ou posés en file) et que rien ne peut partir pour une raison qui DURE — la limite du jour, ses
// horaires, la pause de VRM après un frein, et ce que l'extension dit (`auto_arret` : aucun onglet Vinted, session Vinted à renouveler,
// vérification de Vinted, pause de Vinted après un 403/429, plafond d'actions du jour) — UNE notification par raison et par série :
// « Favoris : 3 envoyés · 12 en file » / « aucun onglet Vinted ouvert · reprise 20:15 ». Jamais « Fait ». Un message qui repart lève le
// « déjà dit » (`arretDit`) : le prochain arrêt est redit. La limite de L'HEURE (15/h) n'en fait pas : elle repart seule dans l'heure,
// l'app et le panneau la disent avec son heure. Rien n'est envoyé ni réservé ici : la file, les plafonds et le rythme ne changent pas.
export const ARRETS_SERIE_AUTO=['quota_jour','hors_horaires','pause','onglet','session','verification','pause_vinted','jour','compte'];
export function arretSerieAuto(d,{owner,code,jusqua=0,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner],a=g?.auto;
  if(!a?.reglages?.actif||!ARRETS_SERIE_AUTO.includes(code))return {valeur:{pousser:null}};
  const posees=g.jobs.filter(x=>x.auto===true&&['attente','reserve'].includes(x.etat)).length;
  const enFile=Math.max(Number.isSafeInteger(a.aVenir)?a.aVenir:0,posees);
  const dejaDit=a.arretDit&&a.arretDit.code===code;
  if(!(enFile>0)||dejaDit)return {valeur:{pousser:null,enFile,dejaDit:!!dejaDit}};
  const f=finSerieAuto(g,maintenant,{force:true});
  a.arretDit={code,at:maintenant};
  const rep=Number(jusqua)>maintenant?Number(jusqua):0;
  return {data:d,valeur:{pousser:{...f,lot:'auto-arret-'+code+'-'+maintenant,enFile,arret:code,dit:maintenant,...(rep?{reprise:rep}:{})}}};
}
// Les favoris qui attendent encore leur message : `cibles` = [{ id (notification), date, itemId, recipientId }].
export function compterAVenir(d,owner,cibles,sauts,maintenant){
  const a=d.groupes[owner]?.auto,fen=fenetreFavoriMs(a?.reglages);   // 29 déc. : 3 semaines (SON réglage « plus anciens aussi »), plus d'« après l'allumage »
  const sautes=new Set((sauts||[]).map(x=>String(x?.l?.id||'')));
  const vus=new Set();let n=0;
  for(const c of cibles){
    if(!c||!c.itemId||!c.recipientId||sautes.has(String(c.id)))continue;
    const t=Date.parse(c.date||'');if(!Number.isFinite(t)||maintenant-t>fen)continue;
    const k=c.itemId+':'+c.recipientId;if(vus.has(k))continue;vus.add(k);
    const job=(d.groupes[owner]?.jobs||[]).find(x=>x.id===k);
    if(job&&job.auto&&['attente','reserve'].includes(job.etat)){n++;continue;}   // posé, pas encore parti : il reste à venir
    if(coupleDejaTraite(d,c.itemId,c.recipientId,t)||ecarteAuto(d,c.itemId,c.recipientId,maintenant))continue;
    n++;
  }
  return n;
}
// Un tour arrêté AVANT le comparer-et-échanger final (lecture qui demande un geste :
// dressing, garde, boîte, capture, réglages) : la demande est posée quand même.
export function demanderAuto(d,{owner,code,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g?.auto?.reglages?.actif||!noterDemande(g,code,maintenant))return {valeur:{nouvelle:false}};
  return {data:d,valeur:{nouvelle:true}};
}
// La fusion archive + capture, exactement comme le lancement sur clic.
export function notificationsCompletes(capture,archive){
  const parId=new Map();
  for(const n of [...(archive?.payload?.notifications||[]),...(capture?.payload?.notifications||[])]){
    const avant=parId.get(n.id);
    if(avant&&(String(avant.user_id)!==String(n.user_id)||avant.link!==n.link))throw new RefusFavoris('Une notification a changé d’identité.');
    parId.set(n.id,{...avant,...n});
  }
  return {...capture,payload:{...capture.payload,notifications:[...parId.values()]}};
}
export {favorisDepuisNotifications,etatDressingAuto,etatAnnonceAuto,gardeRefuse};
