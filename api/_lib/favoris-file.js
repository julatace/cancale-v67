// State machine only. The HTTP adapter authenticates the owner and resolves
// recipients from native captures before passing targets here. No network IO
// inside a CAS decision: a retry must never repeat a Vinted request.
import {favoriAutoPermis} from '../../src/favorisAge.js';   // 29 déc. : pas de message automatique à un favori de plus de 3 semaines
export class RefusFavoris extends Error { constructor(message,status=409){super(message);this.status=status;} }
import {favoriRejouable,RAISONS_FAVORIS,bilanFavoris,ETAPE_ACCUSE,CAUSE_ACCUSE,refusLocal,REFUS_LOCAUX_MAX,MOTS_REFUS,phraseRaisonFile,sautSuspect} from '../../src/favorisProgression.js';
import {avanceJour} from '../../src/favorisAvance.js';
import {pseudoVinted} from './ebay-crm-regle.js';   // (28 déc., lot exclus) un pseudo exclu, la même règle que la liste
import {AUTO_SAUTS_PASSAGERS,AUTO_SAUT_PASSAGER_MS,parHeureAuto,AUTO_FREINS,AUTO_PAUSE_MS,AUTO_ESSAIS,AUTO_ATTENTES,AUTO_AVANT_ECRITURE,DEMANDES_AUTO,RAISONS_DEMANDE,dansPlageAuto,ecartAutoMs} from '../../src/favorisAuto.js';
const entier=v=>typeof v==='string'&&/^[1-9]\d{0,19}$/.test(v);
const clone=v=>structuredClone(v);
// Tirage du temps avant le message suivant, entre le minimum et le maximum
// choisis. Déterministe (empreinte du jeton de la tentative) : une décision
// rejouée par le comparer-et-échanger donne le même temps.
// 0 minute = « comme Vintex » (29 oct., sa demande) : MESURÉ sur 9 favoris
// envoyés par Vintex, 6,0 à 9,6 s entre la fin d'un message et le favori
// suivant. Plus de plafond de 10 messages par heure (29 oct., sa demande :
// « enlève-le », comme Vintex) ; le plafond d'actions de l'extension reste.
export const DELAI_VINTEX_MS=[6000,9600];
// (11 nov., lot favoris-clair) Plus de nombre FIXE de messages par envoi (le plafond de 10/60 min est
// RETIRÉ, décision de Julien, CLAUDE.md §3) : seul borne le plafond d'actions de l'extension (50/h,
// réserve 5). Un message refusé par CE plafond AVANT toute écriture (`quota_extension`, 0 écrite) ne
// coupe plus la file : il ATTEND qu'une place se libère (nouvel essai dans QUOTA_ATTENTE_MS), au plus
// QUOTA_ATTENTES_MAX fois (jamais de boucle sans fin) ; c'est toujours l'extension qui compte et refuse.
export const QUOTA_ATTENTE_MS=10*60000;
export const QUOTA_ATTENTES_MAX=12;
// 5.440.2 (Julien, 24 nov. 17:45 : « Sauté · Favori trop ancien » pour des favoris de la veille) : la ligne d'un favori
// que la PAGE de Vinted n'a pas montrée (`notification_pas_trouvee`, rien d'écrit) n'est jamais SAUTÉE : le favori ATTEND
// un nouvel essai (NOTIF_ATTENTE_MS), au plus NOTIF_ATTENTES_MAX fois ; ensuite « pas envoyé » avec sa raison, la file
// continue. Seule la liste de Vinted lue jusqu'à sa dernière page dit « trop ancien » (côté extension).
export const NOTIF_ATTENTE_MS=3*60000;
// 5.459.1 : ce qui ARRÊTE une file (son geste, ou la vérification de Vinted) ; ce qui la fait ATTENDRE (rien d'écrit, le favori repart).
export const ARRETS_FILE=Object.freeze(['tout_arrete','vinted_robot','texte_refuse','texte_interdit']);   // un texte que Vinted refuse : chaque favori suivant le serait aussi (après son offre) ⇒ arrêt, le geste dit
export const ATTENTES_FILE=Object.freeze(['pause_vinted','vinted_frein','onglet_vinted','compte_vinted_absent','compte_vinted_different','session_extension','autorisation_expiree','extension_indisponible','trop_tard','vrm_attend','exclusion_pas_sue','vrm_muet','creation_non_confirmee']);   // 2 janv. 2027 (<tous-les-cas-regle>) : la demande coupée par le réseau (ni offre ni message) attend, elle aussi
export const ATTENTE_FILE_MS=60000;
// (2 janv. 2027, cause vraie) Un nouvel essai attend de plus en plus : 1, 2, puis 4 minutes.
export const attenteReessai=(n)=>ATTENTE_FILE_MS*2**Math.max(0,Math.min(2,(Number(n)||1)-1));
export const NOTIF_ATTENTES_MAX=1;
export function delaiFavori(min,max,jeton){
  const a=Number(min),b=Number.isInteger(max)&&max>a?max:a;
  let h=0x811c9dc5;for(const c of String(jeton||''))h=Math.imul(h^c.charCodeAt(0),0x01000193)>>>0;
  if(a===0)return DELAI_VINTEX_MS[0]+Math.round((h/4294967296)*(DELAI_VINTEX_MS[1]-DELAI_VINTEX_MS[0]));
  // (16 nov., lot favoris-offres-irreprochable) Un temps FIXE n'est jamais une minute ronde :
  // le minimum choisi + 1 à 29 s tirées de la même empreinte (« pas de rafale, jamais une
  // minute ronde », la règle de src/securiteComptes.js). Toujours rejouable (même jeton, même temps).
  if(b===a)return a*60000+1000+Math.floor((h/4294967296)*29)*1000;
  return Math.round((a+(h/4294967296)*(b-a))*60)*1000;
}
// (19 nov., ext. 5.409 — Julien : « 4 min entre les messages c'est peut-être beaucoup, on garde toujours le temps
// aléatoire ») LE RYTHME PAR DÉFAUT : entre deux favoris, 40 à 90 s TIRÉES AU HASARD (à la seconde), jamais deux fois
// de suite la même valeur ; « Plus prudent » : 2 à 4 min. Le temps d'écriture de l'extension (`attendreEcriture`)
// s'AJOUTE ; aucun plafond ne bouge (15/h favoris, 50/h, réserve 5, plafond du jour, prudence, arrêt captcha :
// ils restent dans l'extension). `perso` (ou absent sur une ancienne file) = les minutes choisies, comme avant.
// Déterministe (empreinte du jeton + le temps précédent) : une décision rejouée donne le même temps.
export const RYTHMES_FAVORIS=Object.freeze({normal:Object.freeze([40000,90000]),prudent:Object.freeze([120000,240000])});
// (20 nov., ext. 5.410) SA cadence : une PLAGE choisie par compte (20 s à 4 min), toujours tirée au hasard, jamais deux
// fois de suite la même valeur. Hors bornes ou pas une plage ⇒ null (le rythme d'avant s'applique).
export const PLAGE_BORNES_MS=Object.freeze([20000,240000]);
export function plageValide(p){
  if(!p||typeof p!=='object')return null;
  const a=Number(p.min),b=Number(p.max);
  if(!Number.isInteger(a)||!Number.isInteger(b)||a%1000||b%1000||a<PLAGE_BORNES_MS[0]||b>PLAGE_BORNES_MS[1]||!(b>a))return null;
  return Object.freeze([a,b]);
}
export function delaiRythme(rythme,jeton,precedent){
  const b=Array.isArray(rythme)?rythme:RYTHMES_FAVORIS[rythme];if(!b)return null;
  let h=0x811c9dc5;for(const c of String(jeton||''))h=Math.imul(h^c.charCodeAt(0),0x01000193)>>>0;
  const pas=Math.round((b[1]-b[0])/1000)+1;            // 51 secondes possibles (40…90), 121 (120…240)
  let k=Math.floor((h/4294967296)*pas);
  if(b[0]+k*1000===Number(precedent))k=(k+1+(h%(pas-1)))%pas;   // jamais deux fois de suite la même valeur
  return b[0]+k*1000;
}
export function initialiserFile(d){
  if(d==null)return {version:1,groupes:{},tentatives:[],enCours:null};
  if(d.version!==1||!d.groupes||!Array.isArray(d.tentatives))throw new RefusFavoris('Le format de la file nécessite une vérification.');
  return clone(d);
}
// Ce que l'écran du mode auto montre (2 nov.) : réglages, pause, compteurs, journal.
// Les compteurs sont ceux du COMPTE Vinted (tous les propriétaires de la file).
function vueAuto(d,g){
  const pause=Number(d?.pauseAutoJusqua)||0;
  if(!g?.auto&&!pause)return null;
  const env=Array.isArray(d?.autoEnvois)?d.autoEnvois:[];
  const rg=g?.auto?.reglages||null;
  return {reglages:rg?{...rg,parHeure:parHeureAuto(rg)}:null,jour:avanceJour(g?.auto?.journal,Date.now()),suivant:g?.auto?.suivant&&!(g.auto.journal||[]).slice(0,5).some(x=>x.notificationId===g.auto.suivant.n&&x.reprise!==true)?g.auto.suivant:null,aVenir:Number.isInteger(g?.auto?.aVenir)?g.auto.aVenir:null,demande:g?.auto?.demande||null,pauseAgent:g?.auto?.pauseAgent?Number(g.auto.pauseAgent):null,allumeLe:g?.auto?.allumeLe||null,pauseJusqua:pause||null,pauseRaison:d?.pauseAutoRaison||null,envois:env.slice(-60),journal:(g?.auto?.journal||[]).slice(0,60),etat:g?.auto?.etat||null,prochain:g?.auto?.prochain||null};
}
// (27 déc., revue) LE REGISTRE DES TRAITÉS : la file gardait tous ses envois et se bloquait pour toujours au 500e (17 jours à 30 par jour).
// Au-delà de GARDES_FILE, les plus anciens TERMINÉS passent dans `g.traites` = { 'article:personne': [heure, état] } — compact, jamais
// effacé : `connus`, `coupleDejaTraite` et `contacteRecemment` le lisent comme la file (jamais deux messages pour le même article ; 30 jours
// par personne). États : e envoyé · i ignoré · v vérifié · q à vérifier (> 30 jours) · r refusé APRÈS une écriture · z laissé de côté, rien
// d'écrit (SON clic peut le renvoyer, jamais le mode auto). « annulé » (rien n'est parti, reprenable) ne laisse rien. En attente ou réservé :
// jamais touché. Heure inconnue ⇒ null (lue « maintenant », comme avant).
export const GARDES_FILE=400,TRAITES_AGE_MS=30*86400000;
export function etatTraite(j,maintenant){
  const vieux=maintenant-(Number(j?.traiteLe||j?.envoyeLe)||maintenant)>TRAITES_AGE_MS;
  switch(j?.etat){
    case 'annule':return 'x';
    case 'envoye':return 'e';case 'ignore':return favoriRejouable(j)?'x':'i';case 'verifie':return 'v';
    case 'incertain':return vieux?'q':null;
    case 'refuse':return !favoriRejouable(j)&&Number.isInteger(j.ecrits)&&j.ecrits>0?'r':vieux?'z':null;
    default:return null;
  }
}
export function archiverTraites(g,garder,maintenant){
  if(!g||!Array.isArray(g.jobs)||g.jobs.length<=garder)return false;
  const age=j=>Number(j.traiteLe||j.envoyeLe)||0;
  const l=g.jobs.map(j=>({j,e:etatTraite(j,maintenant)})).filter(x=>x.e).sort((a,b)=>(a.e==='x'?0:1)-(b.e==='x'?0:1)||age(a.j)-age(b.j)).slice(0,g.jobs.length-garder);
  if(!l.length)return false;
  const t=g.traites&&typeof g.traites==='object'?{...g.traites}:{};
  // 29 déc. (revue favoris) la RAISON est archivée avec l'état ([heure, état, raison]) : un favori sauté pour « autre personne »
  // ne devient jamais « déjà une conversation » une fois archivé.
  const entree=(j,e)=>{const h=Number(j.traiteLe||j.envoyeLe)||null,r=typeof j.raison==='string'&&/^[a-z_]{2,40}$/.test(j.raison)?j.raison:'';return r?[h,e,r]:[h,e];};
  for(const {j,e} of l)if(e!=='x')t[j.id]=entree(j,e);
  const partis=new Set(l.map(x=>x.j));
  g.traites=t;g.jobs=g.jobs.filter(j=>!partis.has(j));
  return true;
}
export const traitesDe=g=>Object.entries(g&&g.traites&&typeof g.traites==='object'?g.traites:{}).filter(([,v])=>Array.isArray(v));
const NOM_TRAITE={e:'envoye',i:'ignore',v:'verifie',q:'incertain',r:'refuse'};
// Pour la liste : les 500 plus récents archivés restent dits « déjà contacté » (par l'identité article:personne), sans rien d'autre.
const vueTraites=g=>traitesDe(g).filter(([,v])=>NOM_TRAITE[v[1]]).sort((a,b)=>(Number(b[1][0])||0)-(Number(a[1][0])||0)).slice(0,500).map(([id,v])=>({id,notificationId:null,etat:NOM_TRAITE[v[1]],lot:'archive',...(v[0]?{traiteLe:v[0],...(v[1]==='e'?{envoyeLe:v[0]}:{})}:{}),...(v[1]==='r'?{ecrits:1}:{}),...(typeof v[2]==='string'&&v[2]?{raison:v[2]}:{})}));
export function vueFile(d,owner){
  const g=d?.groupes?.[owner];
  const auto=vueAuto(d,g);
  return g?{...(auto?{auto}:{}),active:g.active,raison:g.raison||'',...(g.raisonCode?{raisonCode:g.raisonCode,...(g.raisonRefus?{raisonRefus:g.raisonRefus}:{}),...(g.raisonN?{raisonN:g.raisonN}:{})}:{}),lot:g.lot||null,bilan:bilanFavoris(g.jobs.filter(x=>x.lot===g.lot)),intervalleMinutes:g.intervalleMinutes,intervalleMaxMinutes:g.intervalleMax||null,...(g.rythme?{rythme:g.rythme}:{}),prochain:d.enCours?null:Math.max(g.prochain||0,d.prochainGlobal||0),jobs:g.jobs.map(({id,notificationId,etat,raison,lot,traiteLe,envoyeLe,auto,ecrits,offre,pourcentage,etape,cause,aucunEnvoi,offreFaite})=>({id,notificationId,etat,lot,traiteLe,envoyeLe,...(aucunEnvoi===true&&etat==='refuse'?{aucunEnvoi:true}:{}),...(offreFaite===true&&etat==='refuse'?{offreFaite:true}:{}),...(etape?{etape}:{}),...(cause?{cause}:{}),...(auto?{auto:true}:{}),...(raison?{raison}:{}),...(Number.isInteger(ecrits)?{ecrits}:{}),...(offre&&offre.mode?{offre:{mode:offre.mode,valeur:offre.valeur}}:Number.isInteger(pourcentage)?{offre:{mode:'pct',valeur:pourcentage}}:{})})).concat(vueTraites(g))}:{...(auto?{auto}:{}),active:false,raison:'',prochain:null,jobs:[]};
}
// L'offre jointe (29 oct.) : {mode:'pct'|'euros'|'prix', valeur, arrondi}, ou rien.
const offreValide=o=>o==null||(o&&typeof o==='object'&&['pct','euros','prix'].includes(o.mode)&&typeof o.valeur==='number'&&o.valeur>0&&o.valeur<=99999&&(o.mode!=='pct'||Number.isInteger(o.valeur)&&o.valeur<=99)&&typeof o.arrondi==='boolean');
// Variables du message ou offre autre qu'un simple pourcentage : seule
// l'extension 5.281 sait les faire (une plus ancienne enverrait « {username} »).
export const exige5281=j=>/[{}]/.test(String(j?.message||'')+(Array.isArray(j?.variantes)?j.variantes.join(''):''))||!!j?.offre&&(j.offre.mode!=='pct'||j.offre.arrondi===true);
// (12 nov., ext. 5.369) `variantes` : ses autres versions du message (2 à 5), copiées dans
// chaque tentative ; l'extension en tire une, jamais celle du message précédent.
const variantesValides=v=>Array.isArray(v)&&v.length>=1&&v.length<=4&&v.every(x=>typeof x==='string'&&x.trim()&&x.length<=2000);
// 5.440.2 (Julien, 24 nov. : « traite d'abord les favoris dont la ligne est visible, puis va chercher les plus anciens ») :
// la file part des favoris les PLUS RÉCENTS (date de leur notification chez Vinted, la plus récente d'abord — ceux que la
// cloche montre), puis les plus anciens ; une date inconnue garde sa place relative, après les datés. Tri stable.
export function ordreRecents(targets,dateDe){
  const l=(Array.isArray(targets)?targets:[]).map((t,i)=>{const v=Date.parse(String(dateDe(t)||''));return {t,i,v:Number.isFinite(v)?v:null};});
  l.sort((a,b)=>a.v!=null&&b.v!=null?(b.v-a.v)||(a.i-b.i):a.v!=null?-1:b.v!=null?1:a.i-b.i);
  return l.map(x=>x.t);
}
// 5.818 (Julien, 27 déc. : « tu traites toujours les derniers en priorité, c'est ceux qui sont susceptibles de plus acheter ») : des favoris
// AJOUTÉS à une série en cours passent DEVANT ceux qui attendent s'ils sont plus récents (`le`, l'heure du favori). Une offre déjà faite
// (son message manque) garde la tête ; un favori remis après les autres (pas retrouvé, fil pas relu) reste derrière ; sans heure : après les datés.
export function recentsDevant(jobs){
  const l=jobs.map((j,i)=>({j,i})).filter(x=>x.j.etat==='attente'),h=x=>Number(x.j.le)||0,r=x=>x.j.offreFaite===true?0:x.j.attentesNotif||x.j.attentesFil?2:1;
  const tri=[...l].sort((a,b)=>r(a)-r(b)||(r(a)===1?h(b)-h(a):0)||a.i-b.i),out=[...jobs];
  l.forEach((x,k)=>{out[x.i]=tri[k].j;});
  return out;
}
export function regrouperMemeAcheteur(g,nouveaux,{lot,maintenant}){
  // Le favori gardé par acheteur : celui déjà en attente ou en vol dans cette série, sinon le plus récent de la sélection.
  const garde=new Map(),enCours=new Set();
  for(const j of g.jobs||[])if(!j.auto&&['attente','reserve'].includes(j.etat)&&(!lot||j.lot===lot)){garde.set(String(j.recipientId),j);enCours.add(String(j.recipientId));}
  for(const n of nouveaux){const k=String(n.recipientId),a=garde.get(k);if(!a||!enCours.has(k)&&(Number(n.le)||0)>(Number(a.le)||0))garde.set(k,n);}
  for(const n of nouveaux){const a=garde.get(String(n.recipientId));if(a&&a!==n){n.etat='ignore';n.raison='meme_acheteur';n.traiteLe=maintenant;n.ecrits=0;n.avec=String(a.id);}}
}
export function lancerFile(d,{owner,targets,message,variantes=null,intervalleMinutes,intervalleMax=null,maintenant,lot=String(maintenant),pourcentage=null,offre=null,rythme=null,plage=null,ajouter=false}){
  const ry=RYTHMES_FAVORIS[rythme]?rythme:null;
  const pl=ry==='prudent'?null:plageValide(plage);
  d=initialiserFile(d);
  if(!offreValide(offre))throw new RefusFavoris('Offre invalide.',400);
  if(!Array.isArray(targets)||!targets.length||typeof message!=='string'||!message.trim()||message.length>2000||!Number.isInteger(intervalleMinutes)||intervalleMinutes<0||(intervalleMinutes===0&&intervalleMax!=null)||intervalleMinutes>1440||intervalleMax!=null&&(!Number.isInteger(intervalleMax)||intervalleMax<intervalleMinutes||intervalleMax>1440))throw new RefusFavoris('Sélection ou réglages invalides.',400);
  const max=intervalleMax>intervalleMinutes?intervalleMax:null;
  if(!Number.isSafeInteger(maintenant)||maintenant<0)throw new RefusFavoris('Horloge indisponible.',503);
  for(const t of targets)if(!t||!entier(t.itemId)||!entier(t.recipientId)||typeof t.notificationId!=='string'||!t.notificationId||t.notificationId.length>160||typeof t.initiator!=='string'||!t.initiator||t.initiator.length>80)throw new RefusFavoris('Le destinataire du favori n’est pas confirmé.');
  const g=d.groupes[owner]||{jobs:[],active:false,prochain:0};
  // (27 déc., audit) Des favoris AJOUTÉS à une série en cours sont de CETTE série (son numéro) : les premiers restent dans le suivi, le total, le bilan.
  if(g.active&&g.lot&&g.jobs.some(j=>j.lot===g.lot&&!j.auto&&['attente','reserve'].includes(j.etat)))lot=g.lot;
  // 5.459.1 (Julien, 28 nov. : « un envoi ne peut pas échouer […] tu ouvres la conversation, tu fais une offre et un message ») :
  //    une file restée active (un Chrome fermé, un envoi d'avant) ou un envoi « à vérifier » ne REFUSE plus un nouvel envoi. Le
  //    nouveau lot remplace ce qui attendait encore (« annulé », donc à nouveau proposable) — sauf `ajouter` : l'extension MÈNE
  //    cette file en ce moment (son envoi d'il y a un instant), la sélection s'y AJOUTE ; une tentative en vol (`reserve`)
  //    garde son état et son jeton ; un favori « à vérifier » reste écarté pour LUI seul (jamais deux fois : `connus`).
  // A new launch is exactly its new selection, never an old paused remainder.
  // 5.459.1 (revue, défaut 5) : une file EN COURS n'est JAMAIS annulée par un nouveau lancement (une autre fenêtre, un autre
  //    Chrome) : la sélection s'y AJOUTE, toujours. Seul le reste d'une file ARRÊTÉE (plus active) est remplacé — et c'est dit.
  void ajouter;
  if(!g.active&&g.jobs.some(j=>j.etat==='attente')){for(const j of g.jobs)if(j.etat==='attente'){j.etat='annule';j.raison='remplace';j.traiteLe=maintenant;}}
  // (16 nov., lot favoris-offres-irreprochable) Un favori REFUSÉ après qu'une écriture est
  // partie chez Vinted (`ecrits` ≥ 1 : la conversation ouverte, l'offre faite) reste CONNU :
  // une nouvelle file ne le recontacte jamais (avant : « refusé » le rendait à nouveau
  // sélectionnable, et seule la relecture du fil chez Vinted le protégeait).
  const connus=new Set(Object.values({...d.groupes,[owner]:g}).flatMap(x=>x.jobs).filter(x=>!favoriRejouable(x)&&(x.etat!=='refuse'||Number.isInteger(x.ecrits)&&x.ecrits>0)).map(x=>x.itemId+':'+x.recipientId));
  for(const x of Object.values(d.groupes))for(const [id,v] of traitesDe(x))if(v[1]!=='z')connus.add(id);   // (27 déc., revue) les archivés sont connus comme les autres
  // (21 nov.) Exception : un refus « vinted_robot » (le faux anti-robot corrigé en 5.410.5/5.410.6 : la conversation ouverte,
  // AUCUN message parti) ne bloque plus ce favori pour toujours — sa nouvelle file lui écrit dans la conversation déjà ouverte.
  const nouveaux=[];
  for(const t of targets){const cle=t.itemId+':'+t.recipientId;if(!connus.has(cle)){connus.add(cle);nouveaux.push({...t,id:t.itemId+':'+t.recipientId,etat:'attente',message,...(variantesValides(variantes)?{variantes:[...variantes]}:{}),intervalleMinutes,...(max?{intervalleMax:max}:{}),...(ry?{rythme:ry}:{}),...(pl?{plage:{min:pl[0],max:pl[1]}}:{}),...(Number.isInteger(pourcentage)&&pourcentage>=1&&pourcentage<=99?{pourcentage}:{}),...(offre?{offre:{mode:offre.mode,valeur:offre.valeur,arrondi:offre.arrondi}}:{}),lot});}}
  if(!nouveaux.length)throw new RefusFavoris('Ces destinataires ont déjà été préparés pour ces articles. Aucun nouvel envoi.');
  // 28 déc. (Julien, « lance tout » : comme le mode automatique) UN acheteur, UN message : quand une personne a mis plusieurs de ses
  //   articles en favori, seul son favori le plus RÉCENT reçoit le message ; les autres sont « regroupés (même acheteur) », traités,
  //   visibles dans le bilan, jamais lâchés en silence. Une personne déjà en attente ou en vol dans CETTE série garde son favori.
  regrouperMemeAcheteur(g,nouveaux,{lot,maintenant});
  archiverTraites(g,Math.max(0,GARDES_FILE-nouveaux.length),maintenant);
  const anciens=g.jobs.filter(x=>!nouveaux.some(n=>n.id===x.id));
  if(anciens.length+nouveaux.length>500)throw new RefusFavoris('La file a atteint sa capacité. Aucun historique de dédoublonnage n’a été effacé.');
  delete g.raisonCode;delete g.raisonRefus;delete g.raisonN;
  // 5.440.1 : un NOUVEL envoi repart de zéro (avant : les refus d'un ancien lot comptaient « de suite » dans le nouveau).
  d.groupes[owner]={...g,refusLocaux:0,refusTexte:0,jobs:recentsDevant([...anciens,...nouveaux]),active:true,raison:'',lot,intervalleMinutes,intervalleMax:max,rythme:ry};
  d.proprietaires=Object.keys(d.groupes);
  if(JSON.stringify(d).length>1500000)throw new RefusFavoris('La file a atteint sa capacité.');
  return {data:d,valeur:vueFile(d,owner)};
}
// 5.455.5 (revue C7/C8) : LE BAIL d'une tentative. La file d'un compte Vinted n'a qu'UNE tentative en cours (`d.enCours`), quel
// que soit le Chrome : c'est le verrou du compte. Tant que l'extension qui la mène est vivante, elle le RENOUVELLE (`prolonger`,
// toutes les 30 s) : les fenêtres d'autorisation (60 s pour `consommer`, 90 s pour `verifier`) et l'abandon (120 s ⇒ « incertain »)
// se comptent depuis le DERNIER renouvellement — une attente derrière une autre action, un envoi long, ne sont plus pris pour une
// panne. Un worker tué ne renouvelle plus : l'abandon tombe 120 s après, comme avant. Borne absolue : BAIL_MAX_MS.
export const BAIL_MAX_MS=15*60000;
const depuisBail=e=>Math.max(Number(e.at)||0,Number(e.renouvele)||0);
const bailExpire=(e,maintenant)=>maintenant-depuisBail(e)>120000||maintenant-(Number(e.at)||0)>BAIL_MAX_MS;
// 5.459.1 (revue, défaut 4) : l'expiration du bail se CONSTATE à chaque tour (réservation à la main ET tour de l'agent) : la
//    tentative perdue passe « à vérifier » (son favori seul, jamais renvoyé), marquée abandonnée. Elle retient encore le compte
//    GRACE_ABANDON_MS après son dernier signe de vie (une écriture tardive d'un worker gelé ne croise jamais une 2ᵉ écriture),
//    puis ne bloque plus rien — ni la file, ni l'agent.
export const GRACE_ABANDON_MS=240000;
export function expirerBail(d,maintenant){
  const e=d&&d.enCours;if(!e||e.abandonne||!bailExpire(e,maintenant))return false;
  const autre=d.groupes[e.owner],j=autre?.jobs.find(x=>x.id===e.id);
  if(j&&j.etat==='reserve')j.etat='incertain';
  if(autre){autre.raison='Réponse interrompue : vérifie la conversation sur Vinted. Aucun renvoi automatique.';if(!autre.jobs.some(x=>x.etat==='attente')){if(autre.active)e.seuleEnVol=true;autre.active=false;}}
  e.abandonne=true;e.abandonneLe=Number(maintenant)||0;return true;
}
// 5.459.1 (revue 2, défaut 3) : la grâce se compte depuis le DERNIER signe de la tentative — son dernier renouvellement, ou le
//    REFUS de son renouvellement (`refuseLe` : le worker était VIVANT et a peut-être une écriture en vol) — le plus tardif.
//    L'extension, elle, s'arrête AVANT toute écriture dès que son bail est refusé ou sans renouvellement réussi depuis 100 s
//    (`bailFavoriVivant`, background.js ; VRM abandonne à 120 s) : aucune 2ᵉ écriture ne la croise.
const finBail=e=>Math.max(depuisBail(e),Number(e.refuseLe)||0);
export const abandonRetient=(e,maintenant)=>!!(e&&e.abandonne&&maintenant-finBail(e)<GRACE_ABANDON_MS);
// 5.459.1 (revue 2) : les refus où RIEN n'est parti chez Vinted hors l'ouverture de la conversation (l'extension le dit,
//    `aucunEnvoi`) : le favori reste envoyable.
// 5.564 (revue, défauts 6 et 7) : aussi l'onglet perdu, le frein de Vinted sur une RELECTURE et la demande sans réponse lue,
//    APRÈS la seule demande `inquiries` (`ecrits` vaut 1, mais ni offre ni message ne sont partis) : remis en attente, envoyable.
export const RIEN_PARTI_RELANCABLE=['offre_refusee','offre_prix_inconnu','onglet_vinted','pause_vinted','vinted_frein','creation_non_confirmee',
  // 2 janv. 2027 (<tous-les-cas-regle>) : la session expirée, l'autre compte, la veille, SON arrêt ENTRE la conversation ouverte et le message.
  'vrm_attend','autorisation_expiree','session_extension','compte_vinted_absent','compte_vinted_different','vrm_muet','tout_arrete'];
// Un favori AUTOMATIQUE dont seule la conversation a été ouverte revient lui aussi, 5 fois au plus (avant : perdu à la première coupure).
export const AUTO_RIEN_PARTI_MAX=6;
export const autoRienParti=j=>!!j&&j.auto===true&&j.etat==='refuse'&&j.aucunEnvoi===true&&j.raison!=='tout_arrete'&&ATTENTES_FILE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_RIEN_PARTI_MAX
  // « à vérifier », relu en entier chez Vinted : aucun message de lui ⇒ il repart.
  ||!!j&&j.auto===true&&j.etat==='refuse'&&j.raison==='pas_vu_page'&&(Number(j.essais)||1)<AUTO_RIEN_PARTI_MAX;
export function prolongerFile(d,{owner,jeton,maintenant}){
  d=initialiserFile(d);const e=d.enCours;
  if(!e||e.owner!==owner||e.jeton!==jeton||!d.groupes[owner]?.active&&!e.abandonne)throw new RefusFavoris('La tentative n’est plus en cours.');
  // 5.459.1 (revue 2, défaut 3) : un renouvellement REFUSÉ (bail expiré ou borne de 15 min) est NOTÉ : la grâce part de ce refus.
  if(e.abandonne||bailExpire(e,maintenant)){expirerBail(d,maintenant);e.refuseLe=maintenant;return {data:d,valeur:{prolonge:false}};}
  e.renouvele=maintenant;
  return {data:d,valeur:{prolonge:true}};
}
// (28 nov., lot ebay-crm, C6) `exclus` : les identifiants de membre Vinted de SA liste d'exclusion
// (api/_lib/ebay-crm-regle.js, toutes plateformes). `null` = liste pas lue ⇒ RIEN ne part (pas su ≠ personne).
// Un favori d'un membre exclu n'est jamais réservé : il est annulé (« exclu »), rien n'est parti.
// (27 déc., ext. 5.817) `plageAuto` : SA pause entre deux favoris automatiques (20 s à 4 min, `plageValide`), tirée ICI au hasard ; absente ou hors bornes ⇒ 1 à 2 min.
// (28 déc., lot exclus) `pseudosExclus` : les PSEUDOS exclus (tapés par lui, comparés sans casse) — un favori dont le pseudo
//    noté au lancement (`nom`) en fait partie est annulé « exclu » comme par son numéro.
export function reserverFile(d,{owner,maintenant,jeton,suivi='',exclus=new Set(),pseudosExclus=new Set(),plageAuto=null}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g?.active)return {valeur:{vue:vueFile(d,owner)}};
  // 5.459.1 (revue 2, défaut 1) : la liste pas lue ⇒ le favori ATTEND (jamais annulé), la raison est DITE sur la file, et l'agent
  //    redemande au tour suivant (`etatAuto` rend « a_reserver » : une file qui ne fait qu'attendre n'est jamais « occupée »).
  if(exclus===null){const m='Ta liste d’exclusion n’a pas pu être relue : rien n’est envoyé pour l’instant. VRM réessaie dans un instant.';if(g.raison===m)return {valeur:{vue:vueFile(d,owner)}};g.raison=m;return {data:d,valeur:{vue:vueFile(d,owner)}};}
  let exclusAnnules=0;
  for(const x of g.jobs)if(x.etat==='attente'&&(exclus.has(String(x.recipientId))||pseudosExclus instanceof Set&&pseudosExclus.size&&pseudosExclus.has(pseudoVinted(x.nom)))){x.etat='annule';x.raison='exclu';x.traiteLe=maintenant;exclusAnnules++;}
  if(exclusAnnules&&!g.jobs.some(x=>x.etat==='attente')){g.active=false;return {data:d,valeur:{vue:vueFile(d,owner)}};}
  // 29 déc. (Julien : « je veux pas que l'extension envoie elle-même des messages aux favoris s'ils ont plus de 3 semaines ») : un message
  //    AUTOMATIQUE (`auto`) vers un favori de plus de 21 jours de Paris (`le`, l'heure du favori), ou dont l'heure n'est pas sue, n'est
  //    jamais réservé — annulé « favori_plus_3_semaines », rien n'est parti. Lu ICI, sur SA ligne (réglage `anciens` du mode automatique,
  //    jamais un champ envoyé avec la demande) : une extension plus ancienne ne peut pas l'envoyer. Ses favoris choisis à la main : inchangés.
  let vieuxAnnules=0;const anciensOk=g.auto?.reglages?.anciens===true;
  for(const x of g.jobs)if(x.etat==='attente'&&x.auto===true&&!favoriAutoPermis(x.le,maintenant,anciensOk)){x.etat='annule';x.raison='favori_plus_3_semaines';x.traiteLe=maintenant;vieuxAnnules++;}
  if(vieuxAnnules&&!g.jobs.some(x=>x.etat==='attente')){g.active=false;return {data:d,valeur:{vue:vueFile(d,owner)}};}
  // 5.459.1 : un envoi « à vérifier » n'arrête plus toute la file (il bloquait chaque favori suivant, sans fin) : il reste écarté
  //    pour SON favori seulement (jamais renvoyé, `connus` au lancement), les autres partent.
  if(expirerBail(d,maintenant))return {data:d,valeur:{vue:vueFile(d,owner)}};   // 5.459.1 : constaté, la file continue ensuite
  if(abandonRetient(d.enCours,maintenant))return {valeur:{vue:vueFile(d,owner)}};   // la tentative perdue retient encore le compte (grâce)
  // Une tentative vivante (bail renouvelé) : on attend. Une tentative abandonnée garde son jeton (un accusé tardif exact peut
  //    encore la régler) jusqu'à ce qu'une nouvelle la remplace, sa grâce passée.
  if(d.enCours&&!d.enCours.abandonne)return {valeur:{vue:vueFile(d,owner)}};
  const t=d.tentatives.filter(x=>x>maintenant-3600000);
  const prochain=Math.max(g.prochain||0,d.prochainGlobal||0);
  if(maintenant<prochain)return {valeur:{vue:{...vueFile(d,owner),prochain}}};
  // (27 déc., audit ; 2 janv. : éteint, son message attend que l'envoi automatique soit rallumé) Un favori automatique RETENU (« Pause » de l'agent ; son offre faite, la pause de Vinted en cours) ne barre pas la route aux favoris qu'IL a choisis.
  const horsAuto=!!g.auto&&g.auto.reglages?.actif!==true||g.auto?.reglages?.actif===true&&((d.pauseAutoJusqua||0)>maintenant||!dansPlageAuto(g.auto.reglages,maintenant));
  const retenu=x=>x.auto&&(!!g.auto?.pauseAgent||x.offreFaite===true&&horsAuto);
  const j=g.jobs.find(x=>x.etat==='attente'&&!retenu(x))||g.jobs.find(x=>x.etat==='attente');
  if(!j){g.active=false;return {data:d,valeur:{vue:vueFile(d,owner)}};}
  // 5.459.1 (revue 2, défaut 2) : « Pause » de l'agent (tenue chez VRM) : un favori AUTOMATIQUE en file ATTEND — ni réservé, ni
  //    annulé ; « Reprendre » le libère.
  if(j.auto&&g.auto?.pauseAgent)return {valeur:{vue:{...vueFile(d,owner),raison:'Agent favoris en pause : rien ne part. « Reprendre » le relance.'}}};
  // (2 nov., mode auto) Un message AUTOMATIQUE ne part que si le mode est encore
  // allumé, sans pause, dans ses horaires : sinon il est annulé (rien n'est parti,
  // le favori pourra être repris plus tard par le mode auto).
  // (27 déc., audit) L'offre est faite, il ne manque que le message : il ATTEND la fin de la pause, il n'est pas abandonné.
  if(j.auto&&j.offreFaite&&horsAuto)return {valeur:{vue:vueFile(d,owner)}};
  if(j.auto&&(g.auto?.reglages?.actif!==true||(d.pauseAutoJusqua||0)>maintenant||!dansPlageAuto(g.auto.reglages,maintenant))){
    j.etat='annule';j.raison='auto_suspendu';j.traiteLe=maintenant;
    if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;
    return {data:d,valeur:{vue:vueFile(d,owner)}};
  }
  const delai=j.auto?(plageValide(plageAuto)?delaiRythme(plageValide(plageAuto),jeton,g.dernierEcartAuto):ecartAutoMs(jeton,g.dernierEcartAuto)):(plageValide(j.plage)?delaiRythme(plageValide(j.plage),jeton,g.dernierDelai):RYTHMES_FAVORIS[j.rythme]?delaiRythme(j.rythme,jeton,g.dernierDelai):delaiFavori(j.intervalleMinutes,j.intervalleMax,jeton));
  if(!j.auto)g.dernierDelai=delai;else g.dernierEcartAuto=delai;   // (15 déc.) l'écart auto non plus jamais deux fois le même
  // Le quota du mode auto se compte à la RÉSERVATION (comme `tentatives`) : une
  // réponse perdue ne libère jamais une place.
  if(j.auto)d.autoEnvois=[...(Array.isArray(d.autoEnvois)?d.autoEnvois:[]).filter(x=>x>maintenant-86400000),maintenant];
  j.etat='reserve';d.enCours={owner,id:j.id,jeton,suivi,at:maintenant,delai,prochainAvant:g.prochain||0,globalAvant:d.prochainGlobal||0};d.tentatives=[...t,maintenant];
  g.prochain=maintenant+delai;
  d.prochainGlobal=g.prochain;
  return {data:d,valeur:{vue:vueFile(d,owner),travail:{...j,jeton,suivi}}};
}
// (27 déc.) L'identité d'un envoi pour la notification : UNE par favori et par tentative conclue ; jamais l'article ni l'acheteur en clair.
const envoiConfirme=(j,at)=>({id:j.id,notificationId:j.notificationId,itemId:j.itemId,auto:!!j.auto,at});
export function terminerFile(d,{owner,jeton,resultat,maintenant,raison,ecrits=null,variante=null,apresMs=null,etape=null,cause=null,aucunEnvoi=false,offreFaite=false}){
  d=initialiserFile(d);const e=d.enCours,g=d.groupes[owner];
  if(!e||e.owner!==owner||e.jeton!==jeton)return {valeur:vueFile(d,owner)};
  const j=g.jobs.find(x=>x.id===e.id);
  const etaitActive=g.active===true;
  // 2 janv. 2027 (<tous-les-cas-regle>) : la file fermée par le SEUL abandon de cette tentative (Chrome coupé) se rouvre si elle doit repartir ; jamais après SON arrêt.
  const rouvre=e.seuleEnVol===true;
  if(!j)throw new RefusFavoris('La tentative enregistrée nécessite une vérification.');
  if(!['envoye','ignore','refuse','incertain'].includes(resultat))throw new RefusFavoris('Accusé invalide.',400);
  if(['envoye','ignore'].includes(resultat)&&!e.autorise)throw new RefusFavoris('Cette tentative n’a pas été autorisée par le serveur.');
  const fin=Math.max(e.at,Number.isSafeInteger(maintenant)?maintenant:e.at);
  // 5.455.4 : un favori sauté APRÈS une écriture chez Vinted (la conversation ouverte) garde SON rythme (20–60 s au hasard) :
  //    seul un saut sans rien d'écrit rend sa place et son temps.
  if(resultat==='ignore'&&!(Number.isInteger(ecrits)&&ecrits>=1)){
    d.tentatives=d.tentatives.filter(t=>t!==e.at);g.prochain=e.prochainAvant||0;d.prochainGlobal=e.globalAvant||0;
  }else{d.tentatives=d.tentatives.map(t=>t===e.at?fin:t);g.prochain=Math.max(g.prochain||0,fin+(Number.isSafeInteger(e.delai)?e.delai:j.intervalleMinutes*60000));d.prochainGlobal=g.prochain;}
  const raisons=['acheteur_a_repondu','article_vendu','ecran_inactif','compte_vinted_absent','quota_extension','pause_vinted','conversation_deja_contactee','historique_non_verifie','identite_non_confirmee','autorisation_expiree','compte_vinted_different','extension_indisponible','session_extension','vinted_refus','vrm_attend','creation_non_confirmee','reponse_inconnue','onglet_vinted','offre_refusee','offre_prix_inconnu','offre_sans_plancher','offre_incertaine','offre_apres_message','offre_annonce_demande','conversation_existante','vinted_frein','vinted_robot','tout_arrete','trop_tard','annonce_indisponible','texte_interdit','texte_refuse','offre_sous_plancher','conversation_refusee','telephone_a_verifier','element_introuvable','favori_trop_ancien','notification_pas_trouvee','fil_non_relu','destinataire_different','article_different','variable_manquante','lot_propose','lot_deja','lot_pas_su'];
  if(raisons.includes(raison)||RAISONS_FAVORIS[raison])j.raison=raison;
  // (27 déc., audit) L'offre est faite, le message n'est pas parti : ce favori repart pour son MESSAGE seul (l'extension ne refait jamais l'offre).
  if(resultat==='refuse'&&offreFaite===true)j.offreFaite=true;else if(resultat!=='refuse')delete j.offreFaite;
  const attendMessage=resultat==='refuse'&&offreFaite===true&&ATTENTES_FILE.includes(raison)&&(Number(j.reessais)||0)<3;
  j.etat=resultat;d.enCours=null;delete g.raisonCode;delete g.raisonRefus;delete g.raisonN;
  // (22 nov.) L'étape et la classe de la cause, rangées sur la ligne (liste blanche : des noms de code, jamais un texte).
  if(typeof etape==='string'&&ETAPE_ACCUSE.test(etape))j.etape=etape;else delete j.etape;
  if(typeof cause==='string'&&CAUSE_ACCUSE.test(cause))j.cause=cause;else delete j.cause;
  // (5.369) Le n° de la version envoyée (1 à 5), pour « Ce que VRM a fait » — jamais le texte.
  if(resultat==='envoye'&&Number.isInteger(variante)&&variante>=1&&variante<=5)j.variante=variante;
  // Combien d'écritures sont parties chez Vinted (5.309) : 0 ⇒ rien n'est parti,
  // le mode auto pourra reprendre ce favori. Inconnu ⇒ jamais repris.
  if(Number.isInteger(ecrits)&&ecrits>=0&&ecrits<=3)j.ecrits=ecrits;
  // (27 déc., Julien : « ils n'ont plus l'air de partir ») Un refus où RIEN n'est parti (0 écriture dite) rend sa place au quota du mode auto :
  // deux sessions expirées comptaient comme deux messages (8 envoyés, « limite du jour » atteinte). Réponse perdue ou inconnue : jamais rendue.
  if(j.auto&&(['refuse','ignore'].includes(resultat)&&j.ecrits===0||attendMessage)&&Number(e.at)>0&&Array.isArray(d.autoEnvois)){const i=d.autoEnvois.indexOf(e.at);if(i>=0)d.autoEnvois.splice(i,1);}
  // 5.459.1 (revue 2, défaut 4) : ni offre ni message partis (la conversation seule ouverte : offre refusée, 404, prix ou transaction
  //    pas prouvés) ⇒ ce favori RESTE envoyable (« Pas envoyé · la raison », « Envoyer ») ; jamais deux fois une offre ou un message
  //    réellement partis. Un favori automatique : seulement une attente, bornée (`autoRienParti`).
  if((!j.auto||ATTENTES_FILE.includes(raison))&&resultat==='refuse'&&aucunEnvoi===true&&RIEN_PARTI_RELANCABLE.includes(raison))j.aucunEnvoi=true;else delete j.aucunEnvoi;
  j.traiteLe=fin;if(resultat==='envoye')j.envoyeLe=fin;
  // (2 nov.) Un frein de Vinted (429/403, captcha, « activité automatisée ») :
  // le mode AUTO de ce compte Vinted se met en pause 24 h, pour tous les
  // propriétaires de la file (l'heure de reprise est dite dans l'app).
  if(AUTO_FREINS.includes(raison)){d.pauseAutoJusqua=Math.max(d.pauseAutoJusqua||0,fin+AUTO_PAUSE_MS);d.pauseAutoRaison=raison;}
  let nouvelleDemande=null;
  if(resultat==='envoye'&&raison==='lot_propose')j.lot=true;   // 29 déc. : le lot couvre les autres articles de cette personne (`coupleDejaTraite`)
  if(j.auto&&g.auto){
    const nom=String(j.nom||'').slice(0,80);
    // (2 nov., 13 h) Jamais de boucle : un refus avant toute écriture est retenté au
    // plus AUTO_ESSAIS fois en tout ; ensuite le favori est laissé de côté, dit.
    // (14 déc.) Un refus PASSAGER (onglet, compte, session, autorisation, plafond), rien d'écrit, est toujours repris : il n'use
    // aucun essai (le favori reste borné par ses 72 h).
    const passager=resultat==='ignore'&&j.ecrits===0&&AUTO_SAUTS_PASSAGERS.includes(j.raison);
    // Relu plus tard, jamais en boucle : ce favori laisse passer les autres (45 min).
    if(passager)g.auto.ecartes={...(g.auto.ecartes||{}),[j.id]:{raison:j.raison,at:fin,jusqua:fin+AUTO_SAUT_PASSAGER_MS}};
    const reprise=attendMessage||resultat==='refuse'&&j.ecrits===0&&(AUTO_ATTENTES.includes(j.raison)||AUTO_AVANT_ECRITURE.includes(j.raison)&&(Number(j.essais)||1)<AUTO_ESSAIS)||resultat==='refuse'&&autoRienParti({...j,etat:'refuse'});
    const epuise=resultat==='refuse'&&j.ecrits===0&&AUTO_AVANT_ECRITURE.includes(j.raison)&&!reprise;
    g.auto.journal=[{at:fin,notificationId:j.notificationId,itemId:j.itemId,...(nom?{nom}:{}),etat:resultat,raison:resultat==='envoye'?(raison==='lot_propose'?'lot_propose':'envoye'):epuise?'essais_epuises':(raison||resultat),...(reprise?{reprise:true}:{})},...(g.auto.journal||[])].slice(0,200);
    // Un refus qu'un geste de Julien réglerait : VRM le lui DEMANDE (une fois).
    const code=RAISONS_DEMANDE.includes(raison)?raison:null;
    if(code&&DEMANDES_AUTO[code]&&g.auto.demande?.code!==code){g.auto.demande={code,at:fin};nouvelleDemande=code;}
    if(resultat==='envoye'&&g.auto.demande&&RAISONS_DEMANDE.includes(g.auto.demande.code))delete g.auto.demande;
  }
  const refusLocalIci=!j.auto&&refusLocal({resultat,raison,ecrits:j.ecrits,cause:j.cause,etape:j.etape})&&(Number(g.refusLocaux)||0)<REFUS_LOCAUX_MAX-1;
  if(resultat==='envoye')g.refusLocaux=0;
  const attendQuota=!j.auto&&resultat==='refuse'&&j.raison==='quota_extension'&&j.ecrits===0&&(Number(j.attentesQuota)||0)<QUOTA_ATTENTES_MAX;
  // (20 nov., ext. 5.410 `messagesmalins`) Vinted a refusé UNE version du texte : l'extension ne la tire plus jamais ;
  // s'il en reste d'autres, la file CONTINUE (au plus 2 refus de texte par lot, puis elle s'arrête et le dit).
  const attendNotif=!j.auto&&resultat==='refuse'&&j.raison==='notification_pas_trouvee'&&j.ecrits===0&&(Number(j.attentesNotif)||0)<NOTIF_ATTENTES_MAX;
  const autreVersion=!j.auto&&resultat==='refuse'&&j.raison==='texte_refuse'&&Array.isArray(j.variantes)&&j.variantes.length>0&&(Number(g.refusTexte)||0)<2;
  if(attendMessage){j.etat='attente';delete j.raison;delete j.traiteLe;j.reessais=(Number(j.reessais)||0)+1;g.active=true;g.prochain=Math.max(g.prochain||0,fin+ATTENTE_FILE_MS);d.prochainGlobal=g.prochain;g.raison='L’offre est faite, le message attend : il part tout seul dans un instant.';}
  // (27 déc., audit) Un favori AUTOMATIQUE refusé n'arrête jamais les favoris qu'IL vient de choisir (sauf « Tout arrêter » et la vérification).
  else if(j.auto&&!['envoye','ignore'].includes(resultat)&&!ARRETS_FILE.includes(raison)&&g.jobs.some(x=>x.etat==='attente')){g.raison='Un favori automatique n’est pas parti : VRM continue avec les suivants.';}
  else if(attendNotif){j.etat='attente';delete j.raison;delete j.traiteLe;j.attentesNotif=(Number(j.attentesNotif)||0)+1;
    // Les AUTRES favoris passent d'abord (ce favori repart en fin de file) ; seul, il attend NOTIF_ATTENTE_MS.
    if(g.jobs.some(x=>x!==j&&x.etat==='attente')){g.jobs.splice(g.jobs.indexOf(j),1);g.jobs.push(j);}else{g.prochain=Math.max(g.prochain||0,fin+NOTIF_ATTENTE_MS);d.prochainGlobal=g.prochain;}
    g.raison='Notification d’un favori en recherche : rien n’est parti pour lui, VRM le réessaie seul après les autres.';}
  else if(autreVersion){g.refusTexte=(Number(g.refusTexte)||0)+1;g.raison='Vinted a refusé une version de ton message : VRM ne la réutilise plus et continue avec tes autres versions.';if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;}
  // (22 nov.) Un refus qui ne tient qu'à CE favori, rien d'écrit : il est sauté, la file CONTINUE (au plus REFUS_LOCAUX_MAX de suite).
  else if(refusLocalIci){g.refusLocaux=(Number(g.refusLocaux)||0)+1;
    // 5.440.1 (Julien, 23 nov. : « plusieurs favoris de suite » dit après UN seul refus) : la phrase nomme CE refus (sa raison),
    //    et un code la fait traduire par l'extension (`raisonCode`) — le texte français reste pour l'app.
    const rr=MOTS_REFUS[raison]?raison:'autre';g.raisonCode='local_saute';g.raisonRefus=rr;g.raison=phraseRaisonFile('local_saute',{refus:rr});if(!g.jobs.some(x=>x.etat==='attente')){g.active=false;g.raison='Sélection traitée ou file arrêtée.';g.raisonCode='traitee';}}
  else if(attendQuota){j.etat='attente';delete j.raison;delete j.traiteLe;j.attentesQuota=(Number(j.attentesQuota)||0)+1;const att=Number.isSafeInteger(apresMs)&&apresMs>=5000&&apresMs<=3600000?apresMs:QUOTA_ATTENTE_MS;g.prochain=Math.max(e.prochainAvant||0,fin+att);d.prochainGlobal=g.prochain;g.raison='La limite d’actions de l’heure est atteinte : les messages suivants partent dès qu’une place se libère.';}
  // 5.455.4 : un saut « conversation ouverte mais pas relue / historique illisible » compte dans les refus de suite ; au 3ᵉ, la
  //    file s'arrête et le dit (plus jamais une conversation vide ouverte avec chaque acheteur de la file).
  // 5.455.4 (C4) : une conversation ouverte mais pas encore relue chez Vinted n'est pas perdue : le favori repart UNE fois, après
  //    les autres (rien n'est parti pour lui : ni offre ni message, le registre de l'extension le dit) ; ensuite il compte ci-dessous.
  else if(!j.auto&&resultat==='ignore'&&raison==='fil_non_relu'&&(Number(j.attentesFil)||0)<1){j.etat='attente';delete j.raison;delete j.traiteLe;j.attentesFil=(Number(j.attentesFil)||0)+1;
    if(g.jobs.some(x=>x!==j&&x.etat==='attente')){g.jobs.splice(g.jobs.indexOf(j),1);g.jobs.push(j);}
    g.raison='Une conversation pas encore relue chez Vinted : VRM réessaie ce favori après les autres.';}
  else if(!j.auto&&sautSuspect({resultat,raison,ecrits:j.ecrits})){g.refusLocaux=(Number(g.refusLocaux)||0)+1;
    if(g.refusLocaux>=REFUS_LOCAUX_MAX){g.active=false;g.raisonCode='locaux_suite';g.raisonRefus=raison;g.raisonN=g.refusLocaux;g.raison=phraseRaisonFile('locaux_suite',{refus:raison,n:g.refusLocaux});}
    else if(!g.jobs.some(x=>x.etat==='attente')){g.active=false;g.raison='Sélection traitée ou file arrêtée.';g.raisonCode='traitee';}}
  else if(j.auto&&['envoye','ignore'].includes(resultat)){if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;}
  // 5.459.1 (Julien, 28 nov. : « 2 favoris sélectionnés, Envoyer : les deux doivent partir ») : un favori refusé ou « à vérifier »
  //    n'arrête plus les AUTRES. Seuls « Tout arrêter » et la vérification de Vinted arrêtent la file. Une attente qui ne tient
  //    pas à ce favori (pause 403/429 de Vinted, onglet, compte, session, autorisation), rien d'écrit, le remet en attente
  //    (3 fois au plus) : la file ATTEND, elle ne refuse pas. Jamais deux fois : un favori « à vérifier » ou refusé après une
  //    écriture reste connu (`connus`).
  else if(!j.auto&&!['envoye','ignore'].includes(resultat)&&!ARRETS_FILE.includes(raison)&&!refusLocal({resultat,raison,ecrits:j.ecrits,cause:j.cause,etape:j.etape})&&(g.jobs.some(x=>x!==j&&x.etat==='attente')||(resultat==='refuse'&&ATTENTES_FILE.includes(raison)&&(j.ecrits===0||j.aucunEnvoi===true)&&(Number(j.reessais)||0)<3))){   // le 3ᵉ refus « local » de suite garde son arrêt (plus bas) ; le DERNIER favori garde la phrase précise d'avant
    if(resultat==='refuse'&&ATTENTES_FILE.includes(raison)&&(j.ecrits===0||j.aucunEnvoi===true)&&(Number(j.reessais)||0)<3){j.etat='attente';delete j.raison;delete j.traiteLe;j.reessais=(Number(j.reessais)||0)+1;if(rouvre)g.active=true;g.prochain=Math.max(g.prochain||0,fin+attenteReessai(j.reessais));d.prochainGlobal=g.prochain;g.raison='Une attente de Vinted ou de l’extension : ce favori repart tout seul dans un instant.';}
    else if(!g.jobs.some(x=>x.etat==='attente')){g.active=false;g.raison='Sélection traitée ou file arrêtée.';g.raisonCode='traitee';}
    else g.raison=RAISONS_FAVORIS[raison]?`${RAISONS_FAVORIS[raison]} VRM continue avec les favoris suivants.`:resultat==='incertain'?'Réponse incertaine pour un favori : vérifie sa conversation sur Vinted. VRM continue avec les suivants.':'Un favori n’est pas parti : VRM continue avec les suivants.';
  }
  else if(!['envoye','ignore'].includes(resultat)){g.active=false;const suite=!j.auto&&refusLocal({resultat,raison,ecrits:j.ecrits,cause:j.cause,etape:j.etape});if(suite){g.raisonCode='locaux_suite';g.raisonRefus=MOTS_REFUS[raison]?raison:'autre';g.raisonN=(Number(g.refusLocaux)||0)+1;}g.raison=suite?phraseRaisonFile('locaux_suite',{refus:g.raisonRefus,n:g.raisonN}):raison==='article_vendu'?'Article vendu : aucun message envoyé pour cette tentative. Les messages restants ne sont pas envoyés.':raison==='annonce_indisponible'?'Annonce réservée, masquée, fermée ou supprimée : aucun message envoyé pour cette tentative. Les messages restants ne sont pas envoyés.':raison==='ecran_inactif'?'Écran des favoris quitté avant le départ. Les messages restants ne sont pas envoyés.':raison==='vinted_robot'&&!j.auto?'Vinted a refusé l’envoi (protection anti-robot) : la file est en pause, rien ne part. Si Vinted affiche une vérification sur vinted.fr, fais-la ; puis « Reprendre » sur la carte VRM de vinted.fr (on reprend plus doucement pendant 24 h).':resultat==='incertain'?'Réponse incertaine : vérifie la conversation sur Vinted. Aucun renvoi automatique.':RAISONS_FAVORIS[raison]?`${RAISONS_FAVORIS[raison]} Les messages restants ne sont pas envoyés.`:'Vinted ou l’extension a interrompu la file. Les messages restants ne sont pas envoyés.';}
  else {if(!g.jobs.some(x=>x.etat==='attente'))g.active=false;if(!g.active){g.raison='Sélection traitée ou file arrêtée.';g.raisonCode='traitee';}}
  // (28 oct.) La file vient de se TERMINER (finie ou interrompue) : son bilan,
  // une seule fois (la transition active → inactive), pour la notification.
  const valeur=vueFile(d,owner);if(nouvelleDemande)valeur.nouvelleDemande=nouvelleDemande;
  // (27 déc., Julien : « à chaque fois qu'un favori part, je veux que VRM m'informe ») Le passage à « envoyé », une seule fois : un
  // accusé rejoué ne trouve plus la tentative (plus haut) et ne rend rien ici.
  if(resultat==='envoye')valeur.envoi=envoiConfirme(j,fin);
  if(etaitActive&&!g.active&&!j.auto){const lot=g.jobs.filter(x=>x.lot===g.lot);const n=k=>lot.filter(x=>x.etat===k).length;valeur.fin={lot:g.lot||null,total:lot.length,envoyes:n('envoye'),incertains:n('incertain'),interrompus:n('refuse'),interrompue:(!['envoye','ignore'].includes(resultat)&&!autreVersion)||g.raisonCode==='locaux_suite',bilan:bilanFavoris(lot),...(!['envoye','ignore'].includes(resultat)&&j.raison?{arret:j.raison}:{})};}   // 28 déc. : la raison de l'arrêt (un code) pour « 3 pas partis : … »
  return {data:d,valeur};
}
// (29 oct., revue) Une offre (même un simple %) ne part que d'une extension ≥ 5.280 : avant, elle
// était ignorée et, depuis la 5.281, plus aucune phrase de réduction n'est ajoutée au texte —
// l'acheteur ne recevait rien de la réduction, sans un mot.
export const exige5280=j=>!!j?.offre||Number.isInteger(j?.pourcentage)&&j.pourcentage>0;
export function consommerFile(d,{owner,jeton,maintenant,version5281=true,version5280=true,version5309=true}){
  d=initialiserFile(d);const e=d.enCours,g=d.groupes[owner];
  if(!e||e.owner!==owner||e.jeton!==jeton||e.autorise||!g?.active||maintenant<e.at||maintenant-depuisBail(e)>60000||maintenant-e.at>BAIL_MAX_MS)throw new RefusFavoris('L’autorisation d’envoi n’est plus disponible. Aucun renvoi automatique.');
  const j=g.jobs.find(x=>x.id===e.id);if(j?.etat!=='reserve')throw new RefusFavoris('La tentative n’est plus disponible.');
  if(!version5280&&exige5280(j))throw new RefusFavoris('Mets à jour l’extension (5.281) : celle-ci n’envoie pas la vraie offre Vinted aux favoris. Rien n’a été envoyé.');
  if(!version5281&&exige5281(j))throw new RefusFavoris('Mets à jour l’extension (5.281) : celle-ci ne sait pas faire les variables du message ni cette offre. Rien n’a été envoyé.');
  // (2 nov.) Un message automatique exige l'extension 5.309 : elle n'écrit RIEN dans
  // une conversation qui porte déjà un message (« conversation existante ») et dit
  // les freins de Vinted (captcha, activité automatisée) pour la pause de 24 h.
  if(j.auto&&!version5309)throw new RefusFavoris('Mets à jour l’extension (5.309) pour le mode automatique des favoris. Rien n’a été envoyé.');
  if(j.auto&&(g.auto?.reglages?.actif!==true||(d.pauseAutoJusqua||0)>maintenant))throw new RefusFavoris('Mode automatique éteint ou en pause : rien n’a été envoyé.');
  if(j.auto&&g.auto?.pauseAgent)throw new RefusFavoris('Agent favoris en pause : rien n’a été envoyé.');   // 5.459.1 (revue 2, défaut 2)
  // (20 nov., ext. 5.410.3 `favorisbleam`) `aimes` : combien d'articles de CE compte la personne a mis en favori dans la file
  // (le message « lot » part à partir de 2, une fois par personne, côté extension).
  e.autorise=true;
  return {data:d,valeur:{suivi:e.suivi,travail:{...(j.auto?{auto:true}:{}),...(j.auto&&j.lotAuto?{lotAuto:true}:{}),...(j.auto&&j.sansIa?{sansIa:true}:{}),...(j.notificationId?{notificationId:String(j.notificationId)}:{}),itemId:j.itemId,recipientId:j.recipientId,...(j.nom?{nom:String(j.nom).slice(0,80)}:{}),initiator:j.initiator,aimes:new Set(g.jobs.filter(x=>x&&x.recipientId===j.recipientId).map(x=>x.itemId)).size,message:j.message,...(variantesValides(j.variantes)?{variantes:j.variantes}:{}),...(Number.isInteger(j.pourcentage)?{pourcentage:j.pourcentage}:{}),...(j.offre?{offre:j.offre}:{})}}};
}
export function verifierReservation(d,{owner,jeton,maintenant}){
  d=initialiserFile(d);const e=d.enCours;
  if(!e||e.owner!==owner||e.jeton!==jeton||!e.autorise||!d.groupes[owner]?.active||maintenant<e.at||maintenant-depuisBail(e)>90000||maintenant-e.at>BAIL_MAX_MS)throw new RefusFavoris('La file est arrêtée ou l’autorisation a expiré.');
  return {valeur:{autorise:true}};
}
// 7 déc. (Julien : « Vinted a refusé une demande », sur une extension d'avant le sas des favoris — 5.557 et 5.561 — restée dans
//    un de ses Chrome : « ça ne doit plus être possible ») — une extension plus ancienne que `VERSION_FAVORIS_MIN` n'envoie plus
//    RIEN aux favoris Vinted. Refusé à `consommer`, AVANT toute requête chez Vinted : la réservation est rendue (le favori revient
//    « en attente », sa place et son temps aussi), la file s'arrête avec la raison ; après la mise à jour, « Reprendre ».
export const VERSION_FAVORIS_MIN='5.561.0';
export const MESSAGE_EXTENSION_PERIMEE='Mets à jour l’extension VRM (5.561 ou plus) dans ce navigateur : celle-ci est trop ancienne pour envoyer aux favoris sans risque. Rien n’a été envoyé.';
export function versionAuMoins(v,min=VERSION_FAVORIS_MIN){
  const a=/^(\d{1,4})\.(\d{1,5})\.(\d{1,5})$/.exec(String(v||''));const b=/^(\d+)\.(\d+)\.(\d+)$/.exec(min);
  if(!a||!b)return false;
  for(let i=1;i<=3;i++){if(Number(a[i])!==Number(b[i]))return Number(a[i])>Number(b[i]);}
  return true;
}
export function refuserExtensionPerimee(d,{owner,jeton}){
  d=initialiserFile(d);const g=d.groupes[owner];if(!g)return {valeur:vueFile(d,owner)};
  const e=d.enCours;let auto=false;
  if(e&&e.owner===owner&&e.jeton===jeton&&!e.autorise){
    const j=g.jobs.find(x=>x.id===e.id);if(j&&j.etat==='reserve')j.etat='attente';auto=!!j?.auto;
    d.tentatives=d.tentatives.filter(t=>t!==e.at);g.prochain=e.prochainAvant||0;d.prochainGlobal=e.globalAvant||0;d.enCours=null;
  }
  // Le mode automatique n'est jamais arrêté par là (il n'a pas de « Reprendre ») : chaque tentative de la vieille extension est
  // refusée de la même façon, sans rien chez Vinted ; une extension à jour la reprend au tour suivant.
  if(!auto)g.active=false;
  g.raison=MESSAGE_EXTENSION_PERIMEE;
  return {data:d,valeur:vueFile(d,owner)};
}
export function arreterFile(d,owner){
  d=initialiserFile(d);const g=d.groupes[owner];if(!g)return {valeur:vueFile(d,owner)};
  g.active=false;g.raison='File arrêtée. Une tentative déjà partie peut encore aboutir.';
  for(const j of g.jobs)if(j.etat==='attente')j.etat='annule';
  if(d.enCours?.owner===owner)delete d.enCours.seuleEnVol;
  return {data:d,valeur:vueFile(d,owner)};
}
// 5.407 (Julien, 17 nov. : « Arrêté : Vinted demande une vérification ») : après une vérification de
// Vinted, la MÊME file reprend — seulement sur SON toucher « Reprendre » (carte ou écran de vinted.fr),
// jamais toute seule. Seuls les favoris encore « en attente » de CE lot repartent ; rien d'autre ne change.
export function reprendreFile(d,{owner,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g||g.active===true||!g.jobs.some(x=>x.etat==='attente'&&!x.auto&&(!g.lot||x.lot===g.lot)))throw new RefusFavoris('Il n’y a plus rien à reprendre : relance depuis la liste de tes favoris.',409);
  // 5.440.1 : « Reprendre » repart d'un compte de refus « de suite » à zéro.
  g.active=true;g.raison='';g.refusLocaux=0;delete g.raisonCode;delete g.raisonRefus;delete g.raisonN;g.prochain=maintenant;d.prochainGlobal=maintenant;
  return {data:d,valeur:vueFile(d,owner)};
}
// 26 nov. (Julien, ext. 5.453.2 : « Pas parti · Vérifie les envois incertains », toute la file bloquée sans geste) : SON choix
// tranche UN envoi incertain, sur sa ligne. « C'est parti » ⇒ envoyé (jamais recontacté) ; « Pas parti » ⇒ refusé SANS écriture
// (`ecrits: 0` : il pourra être choisi à nouveau, par lui). Jamais un renvoi automatique : rien ne repart d'ici.
// 5.476 (`favorispage`) : `preuve: 'page'` — l'extension a RELU la conversation par la page (le message vu, ou aucun message de lui) :
// la même décision, la raison dit d'où elle vient (`vu_page` / `pas_vu_page`).
export function trancherIncertain(d,{owner,notificationId,parti,maintenant,preuve}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(typeof notificationId!=='string'||!notificationId||notificationId.length>160||typeof parti!=='boolean')throw new RefusFavoris('Choix invalide.',400);
  const j=g&&g.jobs.find(x=>x.notificationId===notificationId&&x.etat==='incertain');
  if(!j)throw new RefusFavoris('Cet envoi n’est plus à vérifier.');
  const page=preuve==='page';
  if(parti){j.etat='envoye';j.raison=page?'vu_page':'confirme_vendeur';}else{j.etat='refuse';j.raison=page?'pas_vu_page':'pas_parti_vendeur';j.ecrits=0;}
  j.traiteLe=maintenant;j.tranche=parti?'parti':'pas_parti';
  if(!g.jobs.some(x=>x.etat==='incertain')&&/vérifi/i.test(String(g.raison||'')))delete g.raison;
  const valeur=vueFile(d,owner);
  if(parti&&page)valeur.envoi=envoiConfirme(j,maintenant);   // (27 déc.) relu dans la conversation par l'extension : confirmé (son « C'est parti » à lui, il le sait)
  return {data:d,valeur};
}
export function cloreIncertains(d,{owner,maintenant}){
  d=initialiserFile(d);const g=d.groupes[owner];
  if(!g||g.active)throw new RefusFavoris('Arrête la file avant de clôturer la vérification.');
  if(!g.jobs.some(x=>['incertain','reserve'].includes(x.etat)))throw new RefusFavoris('Aucune tentative incertaine à clôturer.');
  const intervalle=Math.max(...g.jobs.filter(x=>['incertain','reserve'].includes(x.etat)).map(x=>x.intervalleMinutes));
  if(d.enCours?.owner===owner){
    if(!bailExpire(d.enCours,maintenant))throw new RefusFavoris('La tentative peut être encore en cours. Attends deux minutes avant de la clôturer.');
    d.enCours=null;
  }
  for(const j of g.jobs){if(['incertain','reserve'].includes(j.etat))j.etat='verifie';else if(j.etat==='attente')j.etat='annule';}
  if(d.tentatives.length)d.tentatives[d.tentatives.length-1]=Math.max(d.tentatives[d.tentatives.length-1],maintenant);
  g.prochain=Math.max(g.prochain||0,maintenant+intervalle*60000);d.prochainGlobal=Math.max(d.prochainGlobal||0,g.prochain);
  g.raison='Vérification clôturée. Ces destinataires ne seront pas recontactés automatiquement pour ces articles.';
  return {data:d,valeur:vueFile(d,owner)};
}
