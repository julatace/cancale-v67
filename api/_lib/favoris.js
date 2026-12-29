import {createHash,randomUUID} from 'node:crypto';
import {redigerFinFavoris,redigerFavoriEnvoye,nombresFinFavoris} from './fin-lot-textes.js';
import {vendeurExige,lireCommeVendeur} from './session.js';
import {exclusDuSite,pseudosExclusPourCompte,pseudosSansNumero,membreVintedExclu,normaliserExclus,pseudoVinted} from './ebay-crm-regle.js';   // (28 nov., lot ebay-crm) la liste d'exclusion, toutes plateformes
import {modifierNeutre} from './neutre-cas.js';
// (20 déc.) La porte d'abonnement (`accesVendeur`) est remplacée par `decisionServeur` (offres 10/15/20) plus bas.
import {decisionServeur,accesDeRequete,rendreQuota,ownerCompteVinted} from './offres-serveur.js';
import {iaPermise,avecPlanPaye} from './plan-regle.js';   // (24 déc., favoris-ia) 19,99 € et plus : le message est écrit par l'IA (src/favorisIa.js)   // (20 déc.) la porte des gestes : Gratuit sous quotas, plateformes de l'offre
import {resoudreCiblesFavoris,raisonSansPreuveFavori,identiteDirecteFavori} from './favoris-cibles.js';
import {pseudoFavori} from '../../src/favorisEcran.js';   // (28 déc., lot exclus) le pseudo d'un favori, la règle de l'écran
import {defautsFavorisUniques,defautsFavorisSansOffre} from '../../src/favorisDefauts.js';
import {MESSAGE_PAR_DEFAUT} from '../../src/reglagesFavoris.js';
// 5.455.7 : un réglage qui porte le texte par défaut PARTAGÉ d'avant, sans autre version : SON jeu unique à la place (rien de
//    ce qu'il a écrit n'est touché ; la ligne enregistrée ne change pas).
function defautUniqueSiPartage(p,owner){if(!p||String(p.message||'').trim()!==MESSAGE_PAR_DEFAUT||(Array.isArray(p.variantes)&&p.variantes.length)||!owner)return null;const l=defautsFavorisUniques(String(owner),'fr',3);return {message:l[0],variantes:l.slice(1)};}
// ⚠️ (27 déc., Julien : « j'ai l'abonnement où c'est l'IA qui envoie un message aux favoris ») À 19,99 € et plus l'IA écrit CHAQUE message : rien
//    à écrire avant de pouvoir envoyer. Pas de réglage pour ce compte ⇒ SON jeu de secours (unique, tiré de son compte VRM), qui ne part que si
//    l'IA ne répond pas ; AUCUNE offre (une remise n'est jamais décidée à sa place). Dès qu'il enregistre un message, c'est le sien.
export function prefsIaParDefaut(owner,plan){if(!owner||!iaPermise(plan))return null;const l=defautsFavorisSansOffre(String(owner),'fr',3);try{return validerReglagesFavoris({message:l[0],variantes:l.slice(1),intervalleMinutes:6});}catch{return null;}}
const sansReglage=x=>!x||x.version!==1||!String(x.message||'').trim()&&!x.offreMode;
import {lirePreuvesConversationsFavoris} from './favoris-preuves.js';
import {ordreRecents,initialiserFile,vueFile,lancerFile,reserverFile,terminerFile,arreterFile,consommerFile,verifierReservation,cloreIncertains,trancherIncertain,reprendreFile,RefusFavoris,prolongerFile,expirerBail,versionAuMoins,refuserExtensionPerimee,MESSAGE_EXTENSION_PERIMEE} from './favoris-file.js';
import {validerReglagesFavoris} from '../../src/reglagesFavoris.js';
import {sendPushToAll,pushCategorieActive,prefsDuVendeur} from './push.js';
import {contexteVendeur} from './owner.js';
import {DESTINATIONS} from './lien-notif.js';
import {preparerMessageFavori} from '../../src/favorisVinted.js';
import {messageAutoPermis} from '../../src/messageSur.js';
import {AUTO_FAVORI_MAX_MS,fenetreFavoriMs} from '../../src/favorisAuto.js';
import {DEMANDES_AUTO} from '../../src/favorisAuto.js';
import {arretSerieAuto,ARRETS_SERIE_AUTO,rendreAutoAncien,demanderAuto,etatAuto,reglerAuto,stopAuto,pauseAgentAuto,trierFavorisAuto,ajouterAuto,captureAncienneAuto,notificationsCompletes,favorisDepuisNotifications,etatDressingAuto,etatAnnonceAuto,gardeRefuse} from './favoris-auto.js';
import {apercuCarte,resumeFileCarte} from './favoris-carte.js';
import {copieAncienne} from '../../src/favorisModeles.js';
// (8 déc., ext. 5.582 `modelestirage`) SES modèles de messages vivent dans `vrm_reglages_auto` (`vinted_bleam.comptes[uid].favMessages`,
// écrits par le panneau ou l'app) : le texte de la carte des favoris les lit D'ABORD (même copie sûre que le panneau, `copieAncienne`),
// la ligne d'avant `vrm_favoris_reglages_{uid}` seulement quand il n'y en a pas. Lu PROJETÉ (jamais `select=data`).
export const SEL_MODELES_FAVORIS='fm:data->cles->vinted_bleam->comptes';
// `lignes` : la réponse projetée (tableau) ; rend { message, variantes } | null (aucun modèle sûr pour ce compte).
export function modelesFavorisDeLigne(lignes,uid){
  const comptes=Array.isArray(lignes)&&lignes[0]&&lignes[0].fm&&typeof lignes[0].fm==='object'?lignes[0].fm:null;
  const c=comptes?comptes[String(uid)]:null;
  const un=c&&typeof c==='object'&&c.favMessages&&typeof c.favMessages==='object'&&Array.isArray(c.favMessages.un)?c.favMessages.un:null;
  return un&&un.length?copieAncienne(un):null;
}
import {traduireResultatFavori} from '../../src/favorisProgression.js';

// (11 nov., M82 de la revue serveur) Jamais `select=data` sur une capture : les
// lignes `harvest_{uid}_notifications`, `…_favoris_archive` et la trace
// `…_wreq_api_v2_conversations` sont lues PROJETÉES sur les seuls champs que la
// résolution des cibles et la file lisent (favoris-cibles.js, favoris-auto.js) :
// la liste des notifications, l'identité de la capture, les traces natives.
// Les réglages (`vrm_favoris_reglages_{uid}`, une petite ligne) restent lus entiers.
export const SEL_FAVORIS='id,owner,type:data->type,uid:data->uid,domain:data->domain,notifs:data->payload->notifications,archiveVersion:data->archiveVersion,creations:data->creations,lecturesLiees:data->lecturesLiees,method:data->method,path:data->path,body:data->body,contexteFavori:data->contexteFavori,capturedAt:data->>capturedAt';   // (14 déc.) + l'heure de la lecture (cloche ancienne ?)
const CHAMPS_FAVORIS=['type','uid','domain','archiveVersion','creations','lecturesLiees','method','path','body','contexteFavori','capturedAt'];
export function ligneFavorisProjetee(x){
  const d={};for(const k of CHAMPS_FAVORIS)if(x[k]!=null)d[k]=x[k];
  if(x.notifs!=null)d.payload={notifications:x.notifs};
  return {id:x.id,owner:x.owner,data:Object.keys(d).length?d:null};
}
// `lire(chemin)` rend un tableau ou null (pas su) ; les réglages à part, entiers.
async function lireLignesFavoris(lire,owner,lourdes,reglages){
  const a=await lire(`app_data?owner=eq.${owner}&id=in.(${lourdes.join(',')})&select=${SEL_FAVORIS}`);
  if(!Array.isArray(a))return null;
  const b=reglages?await lire(`app_data?owner=eq.${owner}&id=eq.${reglages}&select=id,owner,data`):[];
  if(!Array.isArray(b))return null;
  return [...a.map(ligneFavorisProjetee),...b];
}
// The neutral row cannot be edited by the browser (RLS). One row per Vinted
// UID, including the rolling quota shared across all devices and VRM owners.
// This endpoint NEVER calls Vinted. Only the seller's extension dispatches.
// Les paramètres de lien (« offering_id = destinataire ») prouvés par les
// ouvertures natives des AUTRES comptes de ce vendeur (jamais d'un autre
// vendeur : owner filtré, RLS). Lecture ratée ⇒ [] (rien n'est envoyé).
async function parametresDesAutresComptes(req,{owner,uid}){
  const lues=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&or=(id.like.harvest_*_favoris_archive,id.like.harvest_*_wreq_api_v2_conversations)&select=${SEL_FAVORIS}`);
  if(!Array.isArray(lues))return [];
  const rows=lues.map(ligneFavorisProjetee);
  const vus=new Map();
  for(const r of rows){
    const m=/^harvest_([1-9]\d{0,19})_favoris_archive$/.exec(String(r.id||''));if(!m||m[1]===uid||r.owner!==owner)continue;
    const a=r.data,trace=rows.find(x=>x.id===`harvest_${m[1]}_wreq_api_v2_conversations`&&x.owner===owner)?.data;
    if(!a||a.archiveVersion!==1||String(a.uid)!==m[1]||!trace)continue;
    try{for(const p of resoudreCiblesFavoris({uid:m[1],capture:{...a,type:'notifications'},trace,selection:['x'],traces:a.creations||[],lectures:a.lecturesLiees||[],parametresSeuls:true}))vus.set(p.forme+'\u0000'+p.cle,p);}catch{}
  }
  // Deux clés différentes pour une même forme : ça se contredit, rien.
  const parForme=new Map();for(const p of vus.values())parForme.set(p.forme,(parForme.get(p.forme)||0)+1);
  return [...vus.values()].filter(p=>parForme.get(p.forme)===1);
}

// (23 déc., ext. 5.791, Julien : « quand je fais des envois de messages aux favoris […] je voudrais bien une petite notif »)
// UNE notification par file finie, les nombres du bilan serveur (`fin.bilan` = bilanFavoris du lot) : « Favoris : 12 messages
// envoyés · 2 non envoyés » + la raison courte ; rien parti ni échoué ⇒ AUCUNE (null). Le texte : api/_lib/fin-lot-textes.js
// (le même en cinq langues par la sorte `finFavoris` de api/_lib/notif-redaction.js) ; ici, le repli français.
export function texteFinFavoris(fin){
  return redigerFinFavoris(fin,'fr');
}
export async function notifierFinFavoris(owner,fin,{envoyer=sendPushToAll}={}){
  return contexteVendeur.run({owner},async()=>{
    if(!(await pushCategorieActive('favoris')))return {envoye:false,raison:'coupee'};
    const nombres=nombresFinFavoris(fin);
    const t=texteFinFavoris(fin);
    if(!t)return {envoye:false,raison:'rien-parti'};
    // (19 déc.) Elle SONNE par défaut (il veut savoir quand c'est fini) ; SON interrupteur (`finSeries.favoris === false`) la range
    // sans sonner quand tout est parti — jamais quand il y a quelque chose à faire.
    const prefs=await prefsDuVendeur().catch(()=>null);
    const {interrompue,incertains,non:interrompus}=nombres;   // « non envoyés » (refusés ou sautés) : quelque chose à voir
    const discret=!interrompue&&!incertains&&!interrompus&&!!(prefs&&prefs.finSeries&&prefs.finSeries.favoris===false);
    const r=await envoyer({cat:'favoris',title:t.title,body:t.body,url:DESTINATIONS.favorisFile(),tag:'favoris-file-'+String((fin&&fin.lot)||''),cle:'favoris-fin-'+String((fin&&fin.lot)||''),redaction:{sorte:'finFavoris',nombres},...(discret?{discret:true}:{})});
    return {envoye:!!(r&&r.sent),titre:t.title};
  });
}
// ── (27 déc.) UN MESSAGE PARTI = UNE NOTIFICATION ────────────────────────────
// Julien : « je reçois pas de notification sur mon iPhone comme quoi VRM aurait envoyé des messages aux favoris […] à chaque fois
// qu'un favori part, je veux que VRM m'informe » (remplace, pour les envois, le « jamais une par message » du 23 déc.).
// LA PREUVE est la file du serveur : `valeur.envoi` n'existe qu'au passage à « envoyé » d'une tentative AUTORISÉE (jamais refusé,
// jamais incertain), ou quand un « à vérifier » a été RELU dans la conversation. Ce que l'extension ajoute (`dit` : pseudo, titre,
// prix de l'offre faite) n'est que du texte, nettoyé ici ; absent ⇒ pas dit. Une par envoi : la transition n'arrive qu'une fois,
// et la clé (`cle`) tient dans la cloche. Aucune attente de regroupement : son étiquette n'est d'aucun genre (notif-belle.js) ;
// seules SES heures calmes la rangent sans sonner. Réglage à elle : famille « Messages aux favoris » (notif-textes.js).
export function ditPropre(brut){
  const r=brut&&typeof brut==='object'&&!Array.isArray(brut)?brut:{};
  const x=r.dit&&typeof r.dit==='object'?r.dit:{},lot=r.lot&&typeof r.lot==='object'?r.lot:null;
  const qui=String((lot&&lot.pseudo)||x.qui||''),article=typeof x.article==='string'?x.article.replace(/\s+/g,' ').trim().slice(0,80):'';
  const n=lot?Number(lot.n):0,p=Number(lot?lot.prix:x.prix);
  return {...(/^[\w.-]{1,40}$/.test(qui)?{qui}:{}),...(article&&!lot?{article}:{}),...(Number.isInteger(n)&&n>=2&&n<=100?{lot:n}:{}),...(Number.isFinite(p)&&p>0&&p<1e6?{prix:Math.round(p*100)/100}:{})};
}
// 28 déc. (favauto2, Julien : « c'est marqué fait, et c'est marqué en file ») : combien attendent ENCORE après CE message, lu sur la
// file relue (`vue`) — un lot à la main : ses favoris pas encore partis ; le mode auto : les favoris comptés à venir par le dernier tour
// (moins celui-ci) ou posés en file. Pas su ⇒ 0 (rien n'est dit, jamais un nombre inventé).
export function resteApresEnvoi(vue,envoi){
  const jobs=Array.isArray(vue&&vue.jobs)?vue.jobs:[],att=j=>j&&['attente','reserve'].includes(j.etat);
  if(envoi&&envoi.auto){const posees=jobs.filter(j=>att(j)&&j.auto).length,av=Number.isInteger(vue&&vue.auto&&vue.auto.aVenir)?vue.auto.aVenir-1:0;return Math.max(0,posees,av);}
  return jobs.filter(j=>att(j)&&!j.auto&&vue&&vue.lot!=null&&j.lot===vue.lot).length;
}
export async function notifierFavoriEnvoye(owner,uid,envoi,brut,{envoyer=sendPushToAll,reste=0}={}){
  if(!envoi||!envoi.id)return {envoye:false,raison:'pas-envoye'};
  return contexteVendeur.run({owner},async()=>{
    const redaction={sorte:'favoriEnvoye',...ditPropre(brut),...(Number.isInteger(reste)&&reste>0&&reste<100000?{reste}:{})};
    const t=redigerFavoriEnvoye(redaction,'fr');
    const idem=createHash('sha256').update(String(uid)+':'+String(envoi.id)+':'+String(envoi.at)).digest('hex').slice(0,24);
    const r=await envoyer({cat:'favorienvoi',title:t.title,body:t.body,url:DESTINATIONS.favorisFile(),tag:'fav-envoi-'+idem,cle:'fav-envoi-'+idem,redaction});
    return {envoye:!!(r&&r.sent),...(r&&r.coupe?{raison:r.coupe}:r&&r.calme?{raison:'heures calmes'}:{})};
  });
}
// Un lot d'UN seul favori, parti et déjà dit : le bilan « 1 message envoyé » répéterait la même chose.
export const finDejaDite=(fin,dit)=>!!(dit&&fin&&fin.total===1&&fin.envoyes===1&&!fin.interrompue);
// ── LE TOUR DU MODE AUTOMATIQUE (2 nov.) ─────────────────────────────────────
// Appelé par le pilote de l'app (VRM ouvert dans un onglet, intervalle tiré au
// hasard). 1. L'état de la file seule (éteint, pause, horaires, quotas…) : rien
// d'autre n'est lu s'il ne permet rien. 2. Les captures du vendeur, projetées.
// 3. Un favori à la fois : identité prouvée, paire en vente (dressing complet de
// moins de 24 h + garde des ventes ailleurs), aucune conversation avec cette
// personne. 4. Le comparer-et-échanger revérifie tout et pose AU PLUS un message
// dans la file existante (autorisation unique, consommée par l'extension 5.309).
// Toute lecture ratée ⇒ `lecture` : rien n'est ajouté (« pas su » ≠ « oui »).
const lecture=async(req,chemin)=>{const r=await lireCommeVendeur(req,chemin);if(!Array.isArray(r))throw Object.assign(Error('lecture'),{auto:'lecture'});return r;};
// (2 nov., 13 h) Une demande NOUVELLE à Julien part aussi en notification (catégorie
// « favoris »), une seule fois par demande : la ligne neutre la garde jusqu'à ce que
// le problème soit réglé.
async function notifierDemandeAuto(owner,code){
  return contexteVendeur.run({owner},async()=>{
    if(!(await pushCategorieActive('favoris')))return {envoye:false};
    return sendPushToAll({cat:'favoris',title:'Messages automatiques aux favoris : un geste à faire',body:DEMANDES_AUTO[code],url:DESTINATIONS.favorisFile(),tag:'favoris-auto-'+code});
  });
}
export async function tourAuto(req,{owner,uid,cle,maintenant,extension=null,plan=null}){
  // 5.459.1 (revue, défaut 4) : chaque tour de l'agent CONSTATE l'expiration d'un bail (un worker mort en plein envoi) — avant,
  //    seul `suivant` le faisait, et l'agent restait « occupé » pour toujours.
  const avant=await modifierNeutre(cle,d=>{const dd=initialiserFile(d);const ch=[expirerBail(dd,maintenant),rendreAutoAncien(dd,owner,maintenant)].includes(true);return {...(ch?{data:dd}:{}),valeur:{e:etatAuto(dd,owner,maintenant),vue:vueFile(dd,owner)}};});
  if(!avant)return {etat:'lecture',ajoute:false};
  if(avant.valeur.e.etat==='a_verifier'){const r=await modifierNeutre(cle,d=>demanderAuto(d,{owner,code:'a_verifier',maintenant}));return {etat:'a_verifier',ajoute:false,vue:avant.valeur.vue,...(r?.valeur?.nouvelle?{nouvelleDemande:'a_verifier'}:{})};}
  // 28 déc. (favauto2) : la limite du jour, ses horaires, la pause de VRM — des favoris attendent ⇒ la série le DIT une fois (`arretSerieAuto`).
  if(['quota_jour','hors_horaires','pause'].includes(avant.valeur.e.etat)){const ar=await modifierNeutre(cle,d=>arretSerieAuto(d,{owner,code:avant.valeur.e.etat,jusqua:avant.valeur.e.jusqua||0,maintenant}));if(ar?.valeur?.pousser)await notifierFinFavoris(owner,ar.valeur.pousser).catch(()=>{});}
  if(avant.valeur.e.etat!=='libre')return {etat:avant.valeur.e.etat,jusqua:avant.valeur.e.jusqua||null,...(avant.valeur.e.limite?{limite:avant.valeur.e.limite}:{}),ajoute:false,vue:avant.valeur.vue};
  // Un arrêt qui attend un geste de Julien (dressing, garde, boîte, capture,
  // réglages) : la demande est posée (une fois) avant de rendre la main.
  let nouvelleDemande=null;
  const stop=async etat=>{
    if(DEMANDES_AUTO[etat]){const r=await modifierNeutre(cle,d=>demanderAuto(d,{owner,code:etat,maintenant}));if(r?.valeur?.nouvelle)nouvelleDemande=etat;}
    return {etat,ajoute:false,vue:avant.valeur.vue,...(nouvelleDemande?{nouvelleDemande}:{})};
  };
  try{
    const ids=[`harvest_${uid}_notifications`,`harvest_${uid}_wreq_api_v2_conversations`,`vrm_favoris_reglages_${uid}`,`harvest_${uid}_favoris_archive`];
    const rows=await lireLignesFavoris(c=>lecture(req,c),owner,[ids[0],ids[1],ids[3]],ids[2]);
    if(rows.some(x=>x.owner!==owner))return await stop('lecture');
    const lire=id=>rows.find(x=>x.id===id)?.data;
    const sansIa=avant.valeur.vue?.auto?.reglages?.ia===false;   // (27 déc.) « Mon message » choisi : jamais un texte de secours à la place du sien
    const parIa=!sansIa&&sansReglage(lire(ids[2]))?prefsIaParDefaut(owner,plan):null;
    const prefs=parIa?{...parIa,version:1,envoisActifs:false}:lire(ids[2]);if(prefs?.version!==1||prefs.envoisActifs!==false)return await stop('reglages');
    // (12 nov.) Un mot qui fait bannir dans le message enregistré : rien ne part, le geste est demandé.
    if(typeof prefs.message==='string'&&!messageAutoPermis(prefs.message,'vinted'))return await stop('message_risque');
    let p;try{p=validerReglagesFavoris(prefs);}catch{return await stop('reglages');}
    {const u=defautUniqueSiPartage(p,owner);if(u){p.message=u.message;p.variantes=u.variantes;}}   // 5.455.7
    const message=preparerMessageFavori(p.message,p.pourcentage).message;if(!message)return await stop('reglages');
    const offre=p.offreMode?{mode:p.offreMode,valeur:p.offreMode==='pct'?p.pourcentage:p.offreValeur,arrondi:p.arrondi===true}:null;
    const archive=lire(ids[3]),capture0=lire(ids[0])||archive,trace=lire(ids[1]);
    if(!capture0||capture0.type!=='notifications'||String(capture0.uid)!==uid)return await stop('capture');
    // 5.455.6 : plus d'arrêt faute de création native observée — chaque notification qui porte SES deux identités est prouvée
    //    seule (`identiteDirecteFavori`) ; celles qui n'en portent pas sont sautées une à une (`destinataire_non_prouve`).
    if(archive&&(archive.archiveVersion!==1||String(archive.uid)!==uid||!Array.isArray(archive.payload?.notifications)))return await stop('capture');
    let capture;try{capture=notificationsCompletes(capture0,archive);}catch{return await stop('capture');}
    const lignes=favorisDepuisNotifications(capture.payload,capture.domain).lignes;
    const opts={uid,capture,trace,traces:archive?.creations||[],lectures:archive?.lecturesLiees||[]};
    let conversations=null,ailleurs=null;   // 5.455.6 : `trace` peut manquer — la preuve directe de chaque notification suffit
    const resoudre=async id=>{
      const essai=extra=>resoudreCiblesFavoris({...opts,...extra,selection:[id]})[0];
      try{return essai({});}catch(e){if(e.code!=='favoris_preuve_absente'&&e.code!=='favoris_identite_non_unique')throw e;}
      if(conversations==null)conversations=await lirePreuvesConversationsFavoris(req,{owner,uid,capture,selection:[id]}).catch(()=>[]);
      try{return essai({conversations});}catch(e){if(e.code!=='favoris_preuve_absente')throw e;}
      if(ailleurs==null)ailleurs=await parametresDesAutresComptes(req,{owner,uid}).catch(()=>[]);
      if(!ailleurs.length)throw Error('non prouvé');
      return essai({conversations,parametresAilleurs:ailleurs});
    };
    // Les cibles d'abord (synchrone sur ce qui est déjà lu), puis les lectures d'appoint.
    // Seuls les favoris arrivés APRÈS l'allumage, de moins de 3 jours, sont résolus
    // (jamais l'arriéré : un favori d'avant l'allumage n'est jamais repris).
    // 29 déc. (Julien : « pas plus de 3 semaines, sauf si la personne veut bien dans les paramètres ») : la fenêtre de SON réglage, plus d'« après l'allumage ».
    const fen=fenetreFavoriMs(avant.valeur.vue?.auto?.reglages);
    const cibles=new Map();
    for(const l of lignes){const t=Date.parse(l.date||'');if(!Number.isFinite(t)||maintenant-t>fen)continue;try{cibles.set(l.id,await resoudre(l.id));}catch{}}
    const lu=await modifierNeutre(cle,d=>({valeur:initialiserFile(d)}));if(!lu)return await stop('lecture');
    const tri=trierFavorisAuto({lignes,d:lu.valeur,owner,maintenant,resoudre:id=>{const c=cibles.get(id);if(!c)throw Error('non prouvé');return c;}});
    const sauts=[...tri.sauts];let choisi=null,encoreATrier=false;
    if(tri.prets.length){
      // La paire : dressing COMPLET de moins de 24 h, et la garde des ventes ailleurs.
      const [dr]=await lecture(req,`app_data?owner=eq.${owner}&id=eq.harvest_${uid}_listings&select=cap:data->>capturedAt,pg:data->payload->pagination,items:data->payload->items`).then(r=>r.length?r:[null]);
      // 5.455.6 (Julien, 27 nov. 22:50 : « comme Vintex ») : un dressing ancien ou partiel, une garde des ventes ailleurs ou une
      //    boîte de réception pas relues n'ARRÊTENT plus le mode auto : l'extension relit l'annonce et la conversation à l'envoi.
      //    Une annonce PROUVÉE vendue, réservée, en pause ou fermée reste écartée ; « absente » d'un dressing pas sûr : pas su ⇒ on continue.
      const drSur=!etatDressingAuto(dr,maintenant);
      const m=await lecture(req,`app_data?owner=eq.${owner}&id=eq.main&select=g:data->vinted_offres_garde`);
      const garde=m[0]?.g||null;
      // (14 déc., famine) La borne de 5 ne compte que les LECTURES réellement faites (boîte, fils) : un favori écarté sur ce
      //    qui est déjà lu (paire vendue, en pause…) ou à l'identifiant illisible ne prend plus une des 5 places.
      let lus=0,exAuto;
      for(const pr of tri.prets){
        // 28 déc. (Julien : « je sais pas pourquoi ça part pas ») : la borne de 5 lectures ATTEINTE avec des favoris pas encore vus
        //    ⇒ `tri` : le tour suivant revient dans 30 s (`AUTO_TRI_MS`) au lieu de 2 à 5 min. Mesuré le 27 déc. : 88 favoris déjà en
        //    conversation (écrits ailleurs) passés 5 par 5, 66 en 50 min, aucun message parti, et l'écran disait « J'attends un nouveau favori ».
        const g0=gardeRefuse(garde,pr.cible.itemId,maintenant),ea0=dr&&Array.isArray(dr.items)?etatAnnonceAuto(pr.cible.itemId,dr,g0):(g0==='vendue-ailleurs'?'vendue':null);
        const ea=ea0==='annonce_absente'&&!drSur?null:ea0;
        if(ea){sauts.push({...pr,raison:ea});continue;}
        // (28 déc., lot exclus) SA liste d'exclusion (numéro OU pseudo tapé par lui) : un exclu n'est jamais choisi, il est noté
        //    « exclu » ; la liste pas relue ⇒ `lecture` arrête le tour (rien n'est ajouté, pas su ≠ personne).
        if(exAuto===undefined){const rx=await lecture(req,`app_data?owner=eq.${owner}&id=eq.vrm_crm_exclus&select=l:data->liste`);exAuto=normaliserExclus({liste:rx[0]?.l||[]}).liste;}
        if(membreVintedExclu(exAuto,uid,pr.cible.recipientId,pseudoFavori(pr.l))===true){sauts.push({...pr,raison:'exclu'});continue;}
        // Une conversation avec cette personne (n'importe quel article) : jamais.
        const n=Number(pr.cible.recipientId);if(!Number.isSafeInteger(n))continue;
        if(lus>=5){encoreATrier=true;break;}lus++;
        const dansBoite=await lecture(req,`app_data?owner=eq.${owner}&id=eq.harvest_${uid}_inbox&data->payload->conversations=cs.${encodeURIComponent(JSON.stringify([{opposite_user:{id:n}}]))}&select=id`);
        const fil=await lecture(req,`app_data?owner=eq.${owner}&id=like.harvest_${uid}_conv_*&data->payload->conversation->opposite_user->>id=eq.${n}&select=id&limit=1`);
        // (27 déc.) l'ARCHIVE aussi : au-delà des 300 plus récentes, une conversation avec cette personne n'est plus dans la boîte.
        const archivee=dansBoite.length||fil.length?[]:await lecture(req,`app_data?owner=eq.${owner}&id=eq.harvest_${uid}_inbox_archive&data->conversations=cs.${encodeURIComponent(JSON.stringify([{opposite_user:{id:n}}]))}&select=id`);
        if(dansBoite.length||fil.length||archivee.length){sauts.push({...pr,raison:'conversation_existante'});continue;}
        choisi=pr;break;
      }
    }
    // Aucun favori prêt, et au moins un sauté faute d'identité prouvée : un geste de
    // Julien (ouvrir un favori depuis la cloche) le réglera — VRM le demande.
    // (14 déc.) La cloche pas relue depuis plus de 2 h : « rien lu » n'est pas « rien » — l'état le dit (`capture_ancienne`) et
    //    VRM demande le geste une fois, au lieu de « en attente d'un nouveau favori ».
    const captureAncienne=captureAncienneAuto(archive,capture0,maintenant);
    const demande=!choisi&&sauts.some(x=>x.raison==='destinataire_non_prouve')?'destinataire_non_prouve':!choisi&&captureAncienne&&!tri.prochainFavori?'capture_ancienne':null;
    // 15 déc. : les cibles prouvées (date comprise) pour compter les favoris qui attendent encore (`aVenir`, le robot le dit).
    const datesDe=new Map(lignes.map(l=>[l.id,l.date]));
    const ciblesLues=[...cibles.entries()].map(([id,c])=>({id,date:datesDe.get(id),itemId:c.itemId,recipientId:c.recipientId}));
    const r=await modifierNeutre(cle,d=>ajouterAuto(d,{owner,maintenant,choisi,sauts,message,variantes:p.variantes||null,offre,prochainFavori:tri.prochainFavori,prochaineLigne:tri.prochaineLigne,extension,demande,captureAncienne,cibles:ciblesLues,encoreATrier}));
    if(!r)return await stop('lecture');
    return r.valeur;
  }catch(e){if(e?.auto)return await stop(e.auto);if(e instanceof RefusFavoris)throw e;return await stop('lecture');}
}
// ══ 5.376 : l'aperçu pour la carte du logo (« N favoris à qui écrire ») ══════════
// LECTURE seule (aucune écriture, aucune requête à Vinted) : qui peut recevoir un
// message, le message rendu et l'offre calculée, par les règles de l'app
// (api/_lib/favoris-carte.js). Le destinataire est PROUVÉ par la même résolution
// que `lancer` ; les preuves plus lourdes (conversations, autres comptes) ne sont
// lues que si la première passe en laisse sans preuve.
// (28 déc., lot exclus) Les numéros de membre que les favoris LUS de CE compte montrent avec un de ces pseudos (la personne
//    portée par la notification, `identiteDirecteFavori` — jamais deviné). Lecture ratée ⇒ null (pas su).
async function numerosDesPseudos(req,{owner,uid,pseudos}){
  const r=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.harvest_${uid}_notifications&select=dom:data->>domain,n:data->payload->notifications`);
  if(!Array.isArray(r))return null;
  const out=new Set();if(!r[0]||!Array.isArray(r[0].n))return out;
  const brutes=new Map(r[0].n.filter(n=>n&&typeof n.id==='string').map(n=>[n.id,n]));
  for(const l of favorisDepuisNotifications({notifications:r[0].n},r[0].dom).lignes){
    if(!pseudos.has(pseudoVinted(pseudoFavori(l))))continue;
    const b=brutes.get(String(l.id)),idt=b?identiteDirecteFavori(b,uid,r[0].dom):null;
    if(idt&&/^\d{1,20}$/.test(String(idt.recipientId)))out.add(String(idt.recipientId));
  }
  return out;
}
async function apercuPourCarte(req,{owner,uid,cle,maintenant,plan=null}){
  const lu=await modifierNeutre(cle,d=>({valeur:vueFile(initialiserFile(d),owner)}));
  if(!lu)throw new RefusFavoris('L’état des envois n’a pas pu être relu. Réessaie dans un instant.',503);
  const vue=lu.valeur;
  // 5.459.1 : une file active ne cache plus la liste (« Des messages partent déjà… » sans favoris, sans fin) : chaque favori est
  //    montré avec SON état (en attente, en cours, envoyé), les autres restent envoyables.
  const ids=[`harvest_${uid}_notifications`,`harvest_${uid}_wreq_api_v2_conversations`,`vrm_favoris_reglages_${uid}`,`harvest_${uid}_favoris_archive`];
  const rows=await lireLignesFavoris(c=>lireCommeVendeur(req,c),owner,[ids[0],ids[1],ids[3]],ids[2]);
  if(!Array.isArray(rows)||rows.some(x=>x.owner!==owner))throw new RefusFavoris('Tes favoris n’ont pas pu être relus. Réessaie dans un instant.',503);
  const lire=id=>rows.find(x=>x.id===id)?.data;
  let prefs=null;const brut=lire(ids[2]);
  const lm=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.vrm_reglages_auto&select=${SEL_MODELES_FAVORIS}`);
  if(!Array.isArray(lm))throw new RefusFavoris('Tes messages aux favoris n’ont pas pu être relus. Réessaie dans un instant.',503);
  const modeles=modelesFavorisDeLigne(lm,uid);
  if(brut?.version===1&&brut.envoisActifs===false){try{prefs=validerReglagesFavoris(modeles?{...brut,message:modeles.message,variantes:modeles.variantes}:brut);}catch{prefs=null;}}
  else if(modeles){try{prefs=validerReglagesFavoris({message:modeles.message,variantes:modeles.variantes,intervalleMinutes:6});}catch{prefs=null;}}
  if(prefs&&!preparerMessageFavori(prefs.message,prefs.pourcentage).message)prefs=null;
  if(!prefs&&sansReglage(brut))prefs=prefsIaParDefaut(owner,plan);
  const ia=iaPermise(plan)?{ia:true}:{};
  const archive=lire(ids[3]),capture0=lire(ids[0])||archive,trace=lire(ids[1]);
  if(!capture0||capture0.type!=='notifications'||String(capture0.uid)!==uid)return {...apercuCarte({vue,prefs,maintenant}),...ia};
  let capture;try{capture=notificationsCompletes(capture0,archive);}catch{throw new RefusFavoris('Une notification a changé sur Vinted : rouvre la cloche de Vinted, puis réessaie.',409);}
  const dr=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.harvest_${uid}_listings&select=cap:data->>capturedAt,pg:data->payload->pagination,items:data->payload->items`);
  const mg=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.main&select=g:data->vinted_offres_garde`);
  if(!Array.isArray(dr)||!Array.isArray(mg))throw new RefusFavoris('Ton dressing n’a pas pu être relu. Réessaie dans un instant.',503);
  const garde=mg[0]?.g||null;
  // Vendue AILLEURS et prouvée : écartée. Garde absente ou périmée : « pas su », dit
  // dans l'aperçu (comme « Accepter » à la main) — c'est son clic qui décide.
  const gardeDe=item=>Array.isArray(garde?.items)&&garde.items.includes(String(item))?'vendue-ailleurs':null;
  const ventesAilleurs=gardeRefuse(garde,'0',maintenant)&&gardeRefuse(garde,'0',maintenant)!=='vendue-ailleurs'?'pas_su':'ok';
  // (28 déc., lot exclus) SA liste d'exclusion : un exclu (numéro, ou pseudo tapé par lui) est montré « Exclu », jamais cochable ;
  //    pas relue ⇒ `null` : personne n'est cochable (pas su ≠ personne).
  const lx=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.vrm_crm_exclus&select=l:data->liste`);
  const exclus=Array.isArray(lx)?normaliserExclus({liste:lx[0]?.l||[]}).liste:null;
  const opts={uid,capture,trace,traces:archive?.creations||[],lectures:archive?.lecturesLiees||[]};
  const passe=extra=>{
    // 5.455.6 : une notification qui porte SES deux identités est prouvée sans trace ; sinon la raison précise (`sans_acheteur`).
    const prouve=id=>{try{const t=resoudreCiblesFavoris({...opts,...extra,selection:[id]});if(t.length===1&&String(t[0].notificationId)===String(id))return true;}catch{}return raisonSansPreuveFavori(capture,String(id),uid);};
    return apercuCarte({vue,prefs,capture,dressing:dr[0]||null,garde:gardeDe,prouve,exclus,maintenant});
  };
  let a=passe({});
  if(a.nonProuves>0&&trace){
    const conversations=await lirePreuvesConversationsFavoris(req,{owner,uid,capture,selection:[]}).catch(()=>[]);
    a=passe({conversations});
    if(a.nonProuves>0){const parametresAilleurs=await parametresDesAutresComptes(req,{owner,uid});if(parametresAilleurs.length)a=passe({conversations,parametresAilleurs});}
  }
  return {...a,...ia,ventesAilleurs};
}
// Ce qui reste permis sans abonnement : arrêter, mettre en pause, et ranger le résultat d'un envoi déjà parti.
export const ACTIONS_SANS_ABONNEMENT=new Set(['arreter','auto_stop','auto_pause','terminer','clore','trancher']);
export const permisSansAbonnement=c=>!!c&&typeof c==='object'&&ACTIONS_SANS_ABONNEMENT.has(String(c.action||''))&&!(c.action==='auto_pause'&&c.pause!==true);
export async function routeFavoris(req,res){
  res.setHeader('Cache-Control','no-store');
  if(!['GET','POST'].includes(req.method))return res.status(405).json({message:'GET ou POST seulement.'});
  const u=await vendeurExige(req,res);if(!u)return;
  // (4 déc., R7 bug 4) Sans abonnement (CLAUDE.md §3 « aucune action ») : rien ne se remplit ni ne part. Seuls les gestes
  // qui ARRÊTENT ou rangent ce qui est déjà parti restent permis ; la lecture (GET) aussi. « Pas su » (null) ne coupe pas
  // (la même porte que le détourage et l'agenda) ; seul `false` bloque.
  // (20 déc., offres 10/15/20) Sans abonnement, c'est le GRATUIT : 10 messages aux favoris par mois, Vinted. La porte
  // est celle de tous les gestes (api/_lib/offres-serveur.js `decisionServeur`) : chaque message CONSOMMÉ (l'autorisation à
  // usage unique que l'extension demande juste avant d'écrire chez Vinted) décompte une place, sa clé = le jeton (un
  // message ne se compte qu'une fois) ; les autres actions vérifient sans décompter. Refus ⇒ rien ne part, la raison dite.
  let rendrePlace='';   // (27 déc., audit serveur) le jeton d'une tentative terminée SANS rien envoyer : sa place du mois est rendue
  let planGeste=null;   // (24 déc., favoris-ia) le plan lu par la porte, pour `messageIa` du travail
  if(req.method==='POST'&&!permisSansAbonnement(req.body)){
    const consommer=req.body&&req.body.action==='consommer';
    // (21 déc.) Le compte Vinted de la file (`uid` de la demande) : dans les places de l'offre (Gratuit 1, Extension 5).
    const g=avecPlanPaye(await decisionServeur(u.id,await accesDeRequete(req),'favori','vinted',{verifier:!consommer,cle:consommer&&typeof req.body.jeton==='string'?'fav:'+req.body.jeton:null,compte:String(req.query?.uid||'')}));   // (26 déc.) tout est ouvert ⇒ SON offre payée dit encore SON IA
    if(!g.ok)return res.status(g.raison==='pas-su'?503:402).json({ok:false,reason:g.raison==='quota'?'quota':g.raison==='pas-su'?'pas-su':g.raison==='comptes'?'comptes':'abonnement',quota:g.quota||null,message:g.message});
    planGeste=g.plan||null;
  }
  try{
    const uid=String(req.query?.uid||'');
    if(!/^[1-9]\d{0,19}$/.test(uid))throw new RefusFavoris('Choisis le compte Vinted.',400);
    const comptes=await lireCommeVendeur(req,`vinted_accounts?owner=eq.${u.id}&vinted_user_id=eq.${uid}&select=owner,vinted_user_id&limit=2`);
    if(!Array.isArray(comptes))throw new RefusFavoris('Le compte ne peut pas être vérifié maintenant.',503);
    if(comptes.length!==1||comptes[0].owner!==u.id||String(comptes[0].vinted_user_id)!==uid)throw new RefusFavoris('Ce compte n’est pas accessible dans ta session.',403);
    const cle='favoris_file_'+createHash('sha256').update(uid).digest('hex');
    const owner=u.id,maintenant=Date.now();let decision;
    if(req.method==='GET')decision=d=>({valeur:vueFile(initialiserFile(d),owner)});
    else{
      const c=req.body;
      // (5.369) 5 versions du message (2 000 caractères chacune) peuvent voyager dans les réglages.
      if(!c||typeof c!=='object'||Array.isArray(c)||JSON.stringify(c).length>(c&&c.action==='lancer'?100000:16000))throw new RefusFavoris('Commande invalide.',400);
      if(c.action==='apercu')return res.status(200).json({ok:true,uid,apercu:await apercuPourCarte(req,{owner,uid,cle,maintenant,plan:planGeste}),serveur:maintenant});
      if(c.action==='lancer'){
        const ids=[`harvest_${uid}_notifications`,`harvest_${uid}_wreq_api_v2_conversations`,`vrm_favoris_reglages_${uid}`];
        const archiveId=`harvest_${uid}_favoris_archive`;
        const rows=await lireLignesFavoris(c=>lireCommeVendeur(req,c),owner,[ids[0],ids[1],archiveId],ids[2]);
        // 5.455.6 : la création native observée (`wreq_api_v2_conversations`) n'est plus exigée — une notification qui porte ses
        //    deux identités est prouvée seule ; seuls les RÉGLAGES (son message) le sont.
        if(!Array.isArray(rows)||rows.some(x=>x.owner!==owner)||(rows.filter(x=>x.id===ids[2]).length!==1&&!iaPermise(planGeste))||rows.filter(x=>x.id===ids[1]).length>1)throw new RefusFavoris('Capture ou réglages indisponibles. Actualise et enregistre tes réglages avant de lancer.');
        const lire=id=>rows.find(x=>x.id===id)?.data;
        const parIa=sansReglage(lire(ids[2]))?prefsIaParDefaut(owner,planGeste):null;
        const prefs=parIa?{...parIa,version:1,envoisActifs:false}:lire(ids[2]);if(prefs?.version!==1||prefs.envoisActifs!==false)throw new RefusFavoris('Relis et enregistre les réglages de ce compte.');
        const p=validerReglagesFavoris(prefs);
        // Ce qu'il a vu est ce qui part : des réglages changés ailleurs depuis l'aperçu ⇒ refusé (409) ; 5.459.1 : l'extension relit
        //    alors l'aperçu et relance UNE fois d'elle-même avec ses réglages à jour (aucun cul-de-sac).
        if(!c.reglages||JSON.stringify(validerReglagesFavoris(c.reglages))!==JSON.stringify(p))throw new RefusFavoris('Les réglages ont changé dans une autre fenêtre. Actualise et vérifie l’aperçu avant de lancer.');
        const archive=rows.find(x=>x.id===archiveId)?.data,capture=lire(ids[0])||archive;
        if(!capture||capture.type!=='notifications'||String(capture.uid)!==uid)throw new RefusFavoris('La capture de ce compte doit être actualisée.');
        if(archive&&(archive.archiveVersion!==1||String(archive.uid)!==uid||!Array.isArray(archive.payload?.notifications)))throw new RefusFavoris('L’historique de ce compte doit être vérifié avant de lancer.');
        const parId=new Map();
        for(const n of [...(archive?.payload?.notifications||[]),...(capture?.payload?.notifications||[])]){
          const avant=parId.get(n.id);
          if(avant&&(String(avant.user_id)!==String(n.user_id)||avant.link!==n.link))throw new RefusFavoris('Une notification a changé d’identité. Actualise avant de lancer.');
          parId.set(n.id,{...avant,...n});
        }
        const complete={...capture,payload:{...capture.payload,notifications:[...parId.values()]}};
        const opts={uid,capture:complete,trace:lire(ids[1]),selection:c.selection,traces:archive?.creations||[],lectures:archive?.lecturesLiees||[]};let targets;
        try{targets=resoudreCiblesFavoris(opts);}catch(e){
          if(e.code!=='favoris_preuve_absente')throw e;
          const conversations=await lirePreuvesConversationsFavoris(req,{owner,uid,capture:complete,selection:c.selection});
          try{targets=resoudreCiblesFavoris({...opts,conversations});}catch(e2){
            if(e2.code!=='favoris_preuve_absente')throw e2;
            // Le paramètre du lien prouvé sur un autre compte du MÊME vendeur.
            const parametresAilleurs=await parametresDesAutresComptes(req,{owner,uid});
            if(!parametresAilleurs.length)throw e2;
            targets=resoudreCiblesFavoris({...opts,conversations,parametresAilleurs});
          }
        }
        targets=ordreRecents(targets,t=>{const n=parId.get(t.notificationId);return n&&(n.updated_at||n.created_at);}).map(t=>{const n=parId.get(t.notificationId),le=Date.parse(String(n&&(n.updated_at||n.created_at)||''));return Number.isFinite(le)?{...t,le}:t;});
        // (28 déc., lot exclus) le PSEUDO du favori (la règle de l'écran, `pseudoFavori`) noté sur sa tâche : un pseudo exclu
        //    (tapé par lui, numéro pas encore connu) la retire de la file à la réservation, comme un numéro exclu.
        {const pseudos=new Map(favorisDepuisNotifications(complete.payload,complete.domain).lignes.map(l=>[String(l.id),pseudoFavori(l)]));targets=targets.map(t=>{const ps=pseudos.get(String(t.notificationId));return ps?{...t,nom:String(ps).slice(0,80)}:t;});}
        // 5.455.7 : le message par défaut PARTAGÉ d'avant (jamais écrit par lui) ⇒ SON jeu unique (graine = son compte VRM).
        {const u=defautUniqueSiPartage(p,owner);if(u){p.message=u.message;p.variantes=u.variantes;}}
        // (27 déc., audit) L'offre de CE lot (un prix choisi dans la feuille) : elle ne touche jamais le réglage du compte, que le mode auto lit.
        const oL=c.offre==null?null:c.offre;
        if(oL!=null&&(typeof oL!=='object'||Array.isArray(oL)||!(oL.mode==='aucune'||oL.mode==='prix'&&Number(oL.valeur)>=1&&Number(oL.valeur)<=99999)))throw new RefusFavoris('L’offre de cet envoi n’est pas valide. Rien n’est parti.',400);
        const pourcentage=oL?null:p.pourcentage;
        const message=preparerMessageFavori(p.message,pourcentage).message;
        const lot=randomUUID();const offre=oL?oL.mode==='aucune'?null:{mode:'prix',valeur:Math.round(Number(oL.valeur)*100)/100,arrondi:false}:p.offreMode?{mode:p.offreMode,valeur:p.offreMode==='pct'?p.pourcentage:p.offreValeur,arrondi:p.arrondi===true}:null;
        decision=d=>lancerFile(d,{owner,targets,message,variantes:p.variantes||null,intervalleMinutes:p.intervalleMinutes,intervalleMax:p.intervalleMaxMinutes,maintenant,lot,pourcentage,offre,
          // (19 nov., 5.409) Le rythme : celui choisi pour CET envoi (étape « Rythme » de la carte), sinon ses réglages ;
          // absent (réglages d'avant) ⇒ « normal » (40–90 s au hasard, sa décision) ; `perso` ⇒ ses minutes.
          rythme:['normal','prudent'].includes(c.rythme)?c.rythme:p.rythme==='perso'?null:p.rythme==='prudent'?'prudent':'normal',
          // (20 nov., ext. 5.410) SA cadence : la plage de pause du compte (bornée par `plageValide`, 20 s à 4 min).
          plage:c.plage&&typeof c.plage==='object'?{min:c.plage.min,max:c.plage.max}:null,ajouter:c.ajouter===true});
      }else if(c.action==='auto_regler'){
        decision=d=>reglerAuto(d,{owner,reglages:c.reglages,confirme:c.confirme===true,maintenant});
      }else if(c.action==='auto_stop'){
        decision=d=>stopAuto(d,{owner,maintenant});
      }else if(c.action==='auto_pause'){
        decision=d=>pauseAgentAuto(d,{owner,pause:c.pause===true,maintenant});
      }else if(c.action==='auto'){
        // L'état de l'extension vu par l'app (onglet, compte, version) : seulement
        // pour DEMANDER un geste ; le serveur ne lui fait jamais confiance pour envoyer
        // (l'autorisation reste consommée par l'extension elle-même, version vérifiée).
        const x=c.extension&&typeof c.extension==='object'?c.extension:null;
        const extension=x?{disponible:x.disponible===true,code:typeof x.code==='string'&&DEMANDES_AUTO[x.code]?x.code:'extension_indisponible'}:null;
        const r=await tourAuto(req,{plan:planGeste,owner,uid,cle,maintenant,extension});
        if(r.nouvelleDemande)await notifierDemandeAuto(owner,r.nouvelleDemande).catch(()=>{});
        // 28 déc. : la série automatique est finie ⇒ UNE notification, son bilan relu (« Favoris : 12 envoyés sur 100 · 88 non envoyés : déjà en conversation »).
        if(r.finAuto){if(!finDejaDite(r.finAuto,true))await notifierFinFavoris(owner,r.finAuto).catch(()=>{});delete r.finAuto;}   // une série d'UN message : déjà dite par SA notification
        return res.status(200).json({ok:true,uid,...r,serveur:maintenant});
      }else if(c.action==='auto_arret'){
        // 28 déc. (favauto2) : l'EXTENSION dit pourquoi elle ne peut pas envoyer (aucun onglet Vinted, session, vérification, pause de
        //   Vinted, plafond d'actions du jour) — rien n'est lu chez Vinted ni envoyé ici ; une notification une fois par raison, si des favoris attendent.
        const code=String(c.code||''),jq=Number(c.jusqua);
        if(!ARRETS_SERIE_AUTO.includes(code))throw new RefusFavoris('Raison inconnue.',400);
        const ar=await modifierNeutre(cle,d=>arretSerieAuto(d,{owner,code,jusqua:Number.isSafeInteger(jq)&&jq>maintenant&&jq-maintenant<8*86400000?jq:0,maintenant}));
        if(!ar)throw new RefusFavoris('État non confirmé.',503);
        if(ar.valeur.pousser)await notifierFinFavoris(owner,ar.valeur.pousser).catch(()=>{});
        return res.status(200).json({ok:true,uid,dit:!!ar.valeur.pousser,enFile:ar.valeur.enFile??null,serveur:maintenant});
      }else if(c.action==='reprendre'){
        decision=d=>reprendreFile(d,{owner,maintenant});
      }else if(c.action==='suivant'){
        // (28 nov., lot ebay-crm, C6) SA liste d'exclusion (toutes plateformes) : un membre Vinted exclu ne reçoit plus rien.
        const ex=await lireCommeVendeur(req,`app_data?owner=eq.${owner}&id=eq.vrm_crm_exclus&select=l:data->liste`);
        let exclus=Array.isArray(ex)?exclusDuSite({liste:ex[0]?.l||[]},'vinted',uid):null;   // (23 déc., ext-mesure) « sur ce compte » : CE compte de la file
        // (28 déc., lot exclus) les PSEUDOS exclus : par le pseudo noté sur la tâche ; et, tant qu'un pseudo n'a pas encore son numéro,
        //    les numéros que les favoris de CE compte montrent avec lui (une tâche d'avant, sans pseudo noté) — lecture ratée ⇒ rien ne part.
        const listeEx=Array.isArray(ex)?normaliserExclus({liste:ex[0]?.l||[]}).liste:null;
        const pseudosExclus=listeEx?pseudosExclusPourCompte(listeEx,uid):new Set();
        if(exclus&&[...pseudosSansNumero(listeEx)].some(p=>pseudosExclus.has(p))){const n=await numerosDesPseudos(req,{owner,uid,pseudos:pseudosExclus});if(n===null)exclus=null;else for(const m of n)exclus.add(m);}
        const jeton=randomUUID(),suivi=randomUUID();decision=d=>reserverFile(d,{owner,maintenant,jeton,suivi,exclus,pseudosExclus,plageAuto:c.plageAuto&&typeof c.plageAuto==='object'?{min:c.plageAuto.min,max:c.plageAuto.max}:null});
      }else if(c.action==='terminer'){
        if(typeof c.jeton!=='string'||!/^[0-9a-f-]{36}$/.test(c.jeton))throw new RefusFavoris('Tentative invalide.',400);
        // (5.376) La carte du logo rend la réponse BRUTE de l'extension : la traduction est
        // celle de l'app (traduireResultatFavori), une seule règle, faite ici.
        const t=c.brut&&typeof c.brut==='object'&&!Array.isArray(c.brut)?traduireResultatFavori(c.brut):{resultat:c.resultat,raison:c.raison,ecrits:c.ecrits,variante:c.variante};
        const rienParti=!['envoye','incertain'].includes(t.resultat)&&(t.ecrits===0||t.aucunEnvoi===true||t.offreFaite===true||t.resultat==='ignore');   // (27 déc.) aucun MESSAGE n'est parti : il ne compte pas
        decision=d=>{const e=d&&d.enCours;rendrePlace=rienParti&&e&&e.owner===owner&&e.jeton===c.jeton?c.jeton:'';   // la tentative EN COURS seulement : un ancien jeton ne rend rien
          return terminerFile(d,{owner,jeton:c.jeton,resultat:t.resultat,raison:t.raison,maintenant,ecrits:Number.isInteger(t.ecrits)?t.ecrits:null,variante:Number.isInteger(t.variante)?t.variante:null,apresMs:Number.isSafeInteger(t.apresMs)?t.apresMs:null,etape:t.etape||null,cause:t.cause||null,aucunEnvoi:t.aucunEnvoi===true,offreFaite:t.offreFaite===true});};
      }else if(c.action==='consommer'){
        const v=typeof c.version==='string'&&c.version.length<32?/^(\d+)\.(\d+)\.(\d+)$/.exec(c.version):null;
        if(!v||!(Number(v[1])>5||Number(v[1])===5&&Number(v[2])>=217))throw new RefusFavoris('Recharge l’extension 5.217 pour vérifier l’historique avant tout envoi.');
        if(typeof c.jeton!=='string'||!/^[0-9a-f-]{36}$/.test(c.jeton))throw new RefusFavoris('Tentative invalide.',400);
        if(!versionAuMoins(c.version)){   // 7 déc. : extension d'avant le sas des favoris ⇒ rien ne part, la file s'arrête et le dit
          const r0=await modifierNeutre(cle,d=>refuserExtensionPerimee(d,{owner,jeton:c.jeton}));
          throw new RefusFavoris(MESSAGE_EXTENSION_PERIMEE,r0?426:503);
        }
        const version5281=Number(v[1])>5||Number(v[1])===5&&Number(v[2])>=281;
        const version5280=Number(v[1])>5||Number(v[1])===5&&Number(v[2])>=280;
        const version5309=Number(v[1])>5||Number(v[1])===5&&Number(v[2])>=309;
        decision=d=>consommerFile(d,{owner,jeton:c.jeton,maintenant,version5281,version5280,version5309});
      }else if(c.action==='prolonger'){
        if(typeof c.jeton!=='string'||!/^[0-9a-f-]{36}$/.test(c.jeton))throw new RefusFavoris('Tentative invalide.',400);
        decision=d=>prolongerFile(d,{owner,jeton:c.jeton,maintenant});
      }else if(c.action==='verifier'){
        if(typeof c.jeton!=='string'||!/^[0-9a-f-]{36}$/.test(c.jeton))throw new RefusFavoris('Tentative invalide.',400);
        decision=d=>verifierReservation(d,{owner,jeton:c.jeton,maintenant});
      }else if(c.action==='arreter')decision=d=>arreterFile(d,owner);
      else if(c.action==='clore')decision=d=>cloreIncertains(d,{owner,maintenant});
      else if(c.action==='trancher')decision=d=>trancherIncertain(d,{owner,notificationId:c.notificationId,parti:c.parti,maintenant,preuve:c.preuve==='page'?'page':''});   // 26 nov. : SON choix sur un envoi incertain
      else throw new RefusFavoris('Commande inconnue.',400);
    }
    const r=await modifierNeutre(cle,decision);
    if(!r)throw new RefusFavoris('État non confirmé. Actualise la file : aucun nouvel envoi ne doit être lancé.',503);
    if(rendrePlace)await rendreQuota([owner,ownerCompteVinted(uid)],'favori','fav:'+rendrePlace).catch(()=>null);
    // 5.459.1 (revue 2, défaut 3) : un renouvellement refusé (noté chez VRM) se dit en REFUS : l'extension arrête l'envoi avant sa prochaine écriture.
    if(req.body?.action==='prolonger'&&r.valeur?.prolonge===false)throw new RefusFavoris('La tentative n’est plus en cours.',409);
    // (28 oct., « que ça me prévienne ») La file vient de finir : une notification
    // avec le bilan (catégorie « favoris », activée par défaut). Un échec d'envoi
    // ne change rien à la réponse : la file est déjà rangée.
    // (27 déc.) CHAQUE message parti (à la main ou automatique) : une notification, avant le bilan de la file.
    let ditSeul=false;
    if(req.method==='POST'&&['terminer','trancher'].includes(req.body?.action)&&r.valeur?.envoi){
      const n=await notifierFavoriEnvoye(owner,uid,r.valeur.envoi,req.body.action==='terminer'?req.body.brut?.data:{dit:req.body.dit},{reste:resteApresEnvoi(r.valeur,r.valeur.envoi)}).catch(()=>null);
      ditSeul=!!(n&&n.envoye);delete r.valeur.envoi;
    }
    if(req.method==='POST'&&req.body?.action==='terminer'&&r.valeur?.fin&&!finDejaDite(r.valeur.fin,ditSeul))await notifierFinFavoris(owner,r.valeur.fin).catch(()=>{});
    if(req.method==='POST'&&req.body?.action==='terminer'&&r.valeur?.nouvelleDemande)await notifierDemandeAuto(owner,r.valeur.nouvelleDemande).catch(()=>{});
    // (5.376) La carte du logo demande le suivi en NOMBRES (`carte`), calculé ici par la règle de l'app.
    const pourCarte=req.method==='GET'?String(req.query?.carte||'')==='1':req.body?.carte===true;
    // (24 déc., favoris-ia — Julien : « à 19,99 l'IA booste ces messages favoris ; à 9,99 c'est une template ») Le travail dit
    // à l'extension si CE message est écrit par l'IA : `iaPermise` du plan lu par la porte (9,99 €, Gratuit, pas su ⇒ faux : le
    // modèle). Rien d'autre ne change : la file, les plafonds, le rythme, l'offre et les gardes sont ceux d'avant.
    if(['suivant','consommer'].includes(req.body?.action)&&r.valeur?.travail&&typeof r.valeur.travail==='object')r.valeur.travail.messageIa=iaPermise(planGeste)&&r.valeur.travail.sansIa!==true;   // (27 déc.) SON choix « Mon message » ; et sur `consommer` AUSSI : l'extension écrit d'après CE travail-là (avant : le modèle partait toujours)
    const vueR=['suivant','consommer','verifier'].includes(req.body?.action)?r.valeur?.vue:r.valeur;
    return res.status(200).json({ok:true,uid,...(['suivant','consommer','verifier'].includes(req.body?.action)?r.valeur:{vue:r.valeur}),...(pourCarte&&vueR?{carte:resumeFileCarte(vueR,maintenant)}:{}),serveur:maintenant});
  }catch(e){return res.status(e instanceof RefusFavoris?e.status:503).json({message:e instanceof RefusFavoris?e.message:'La file n’a pas pu être confirmée. Actualise avant toute nouvelle action.',...(e instanceof RefusFavoris&&['favoris_preuve_absente','favoris_identite_non_unique'].includes(e.code)?{code:e.code,diagnostic:e.diagnostic}:{})});}
}
