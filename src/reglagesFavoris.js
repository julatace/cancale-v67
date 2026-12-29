import {preparerMessageFavori} from './favorisVinted.js';
import {VARIANTES_MAX,variantesARanger} from './variantesMessage.js';
import {defautsFavorisUniques} from './favorisDefauts.js';
import {styleFavoriPropre} from './favorisIa.js';
// (19 nov., ext. 5.409) `rythme` : 'normal' (40–90 s au hasard, le défaut — sa décision), 'prudent' (2–4 min), 'perso' (ses minutes).
export const RYTHMES_REGLAGE=Object.freeze(['normal','prudent','perso']);
const BASE={message:'',variantes:[],pourcentage:null,offreMode:null,offreValeur:null,arrondi:false,intervalleMinutes:6,intervalleMaxMinutes:null,rythme:'normal'};
function identite({uid,owner,ownerActuel}) {
  if(!owner||ownerActuel()!==owner||!/^\d{1,20}$/.test(String(uid||'')))throw Error('Le compte et la session doivent être confirmés.');
  return `vrm_favoris_reglages_${uid}`;
}
// Temps entre deux messages : fixe (intervalleMaxMinutes null) ou tiré au
// hasard par le SERVEUR entre le minimum et le maximum (28 oct., sa demande :
// « le temps aléatoire comme pour les republications »).
// L'offre Vinted jointe au message (29 oct., comme Vintex) : « Diminuer » d'un
// pourcentage (`pourcentage`, forme d'avant) ou d'un montant en euros, ou
// « Fixer à » un prix ; arrondi à l'euro inférieur en option. Rien = pas d'offre.
export const MESSAGE_PAR_DEFAUT='Bonjour ! Tu as mis cet article en favori : je te propose une offre dessus.';
const MONTANT=/^\d{1,5}(?:[.,]\d{1,2})?$/;
export function offreFavori({pourcentage=null,offreMode=null,offreValeur=null,arrondi=false}={}){
  const mode=offreMode==null||offreMode===''||offreMode==='aucune'?(String(pourcentage??'').trim()?'pct':null):offreMode;
  if(mode==null)return {pourcentage:null,offreMode:null,offreValeur:null,arrondi:false};
  if(!['pct','euros','prix'].includes(mode))throw Error('Type d’offre inconnu.');
  if(arrondi!=null&&typeof arrondi!=='boolean')throw Error('Arrondi invalide.');
  if(mode==='pct'){
    const brut=String(pourcentage??'').trim();
    if(!/^\d{1,6}$/.test(brut)||Number(brut)<1||Number(brut)>99)throw Error('Saisis un pourcentage entier entre 1 et 99.');
    return {pourcentage:Number(brut),offreMode:'pct',offreValeur:null,arrondi:arrondi===true};
  }
  const brut=String(offreValeur??'').trim().replace(/\s|€/g,'');
  if(!MONTANT.test(brut))throw Error(mode==='euros'?'Saisis le montant à retirer en euros (par exemple 5 ou 4,50).':'Saisis le prix de l’offre en euros (par exemple 45 ou 44,90).');
  const v=Math.round(Number(brut.replace(',','.'))*100)/100;
  if(mode==='euros'&&!(v>=0.01&&v<=9999))throw Error('Le montant à retirer doit être entre 0,01\u00a0€ et 9 999\u00a0€.');
  if(mode==='prix'&&!(v>=1&&v<=99999))throw Error('Le prix de l’offre doit être d’au moins 1\u00a0€.');
  return {pourcentage:null,offreMode:mode,offreValeur:v,arrondi:arrondi===true};
}
export function validerReglagesFavoris({message='',variantes=[],pourcentage=null,offreMode=null,offreValeur=null,arrondi=false,intervalleMinutes,intervalleMaxMinutes=null,rythme='normal',style=null},{graine=null,langue='fr'}={}) {
  if(!RYTHMES_REGLAGE.includes(rythme))throw Error('Choisis un rythme : au hasard (20 à 60 s, ou ta cadence), plus prudent (2 à 4 min), ou tes minutes.');
  if(typeof message!=='string')throw Error('Le message doit être du texte.');
  // (12 nov., ext. 5.369) Ses AUTRES versions du message (2 à 5) : VRM en tire une au
  // hasard à chaque envoi, jamais celle du message précédent. Vides retirées.
  if(variantes!=null&&(!Array.isArray(variantes)||variantes.some(v=>typeof v!=='string')))throw Error('Les autres versions doivent être du texte.');
  if(Array.isArray(variantes)&&variantes.filter(v=>v.trim()).length>VARIANTES_MAX-1)throw Error(`${VARIANTES_MAX} versions au plus.`);
  const autres=variantesARanger(variantes);
  for(let i=0;i<autres.length;i++){const mv=preparerMessageFavori(autres[i],null);if(mv.erreur)throw Error(`Version ${i+2} : ${mv.erreur}`);}
  const intervalle=String(intervalleMinutes??'').trim();
  // 0 = « comme Vintex » (6 à 10 s, tiré par le serveur) ; sinon des minutes entières.
  if(!/^\d{1,6}$/.test(intervalle)||Number(intervalle)>1440)throw Error('Choisis un intervalle entier entre 0 et 1 440 minutes (0 = rapide, 6 à 10 s).');
  const maxTexte=String(intervalleMaxMinutes??'').trim();let max=null;
  if(maxTexte&&Number(intervalle)>0){
    if(!/^\d{1,6}$/.test(maxTexte)||Number(maxTexte)<1||Number(maxTexte)>1440)throw Error('Choisis un maximum entier entre 1 et 1 440 minutes.');
    if(Number(maxTexte)<Number(intervalle))throw Error('Le maximum doit être au moins égal au minimum.');
    if(Number(maxTexte)>Number(intervalle))max=Number(maxTexte);
  }
  const o=offreFavori({pourcentage,offreMode,offreValeur,arrondi});
  // (29 oct., « tout à l'heure ça marchait ») Avant la 5.281, un message VIDE avec une
  // réduction partait avec « Je te propose une réduction… ». Message vide + offre ⇒ ce
  // texte par défaut (sans variable : toute extension sait l'envoyer). Sans offre, un
  // message vide n'a rien à envoyer : refusé.
  // 5.455.7 (Julien : « on ne doit pas pouvoir voir une même template d'un utilisateur à l'autre ») : rien d'écrit + une offre ⇒
  //    SON jeu de versions par défaut (src/favorisDefauts.js, tiré de SA graine) ; sans graine (lecture d'un réglage d'avant) ⇒
  //    le texte d'avant. Ce qu'IL a écrit gagne toujours.
  const uniques=!message.trim()&&o.offreMode&&graine!=null&&String(graine)?defautsFavorisUniques(String(graine),langue,1+Math.min(2,VARIANTES_MAX-1)):null;
  const texte=message.trim()?message:uniques?uniques[0]:(o.offreMode?MESSAGE_PAR_DEFAUT:'');
  if(uniques&&!autres.length)autres.push(...uniques.slice(1));
  const m=preparerMessageFavori(texte,o.pourcentage);
  if(m.erreur)throw Error(m.erreur);
  if(!m.message)throw Error('Écris un message, ou choisis une offre : sans l’un ni l’autre, il n’y a rien à envoyer.');
  if(autres.length&&!message.trim()&&!uniques)throw Error('Écris d’abord la 1re version du message.');
  return {version:1,message:texte.trim(),...(autres.length?{variantes:autres.map(v=>v.trim())}:{}),...o,intervalleMinutes:Number(intervalle),intervalleMaxMinutes:max,rythme,...(styleFavoriPropre(style)?{style:styleFavoriPropre(style)}:{}),envoisActifs:false};   // (27 déc.) SON style (tu / vous, ton, longueur…), gardé par l'app aussi
}
export async function lireReglagesFavoris(opts) {
  const id=identite(opts),{owner,ownerActuel,base,headers,fetcher=fetch}=opts;
  const r=await fetcher(`${base}/rest/v1/app_data?id=eq.${id}&owner=eq.${encodeURIComponent(owner)}&select=id,owner,data`,{headers,cache:'no-store'});
  if(!r.ok)throw Error('Les réglages enregistrés n’ont pas pu être lus. Réessaie avant de les modifier.');
  const rows=await r.json();
  if(ownerActuel()!==owner)throw Error('La session a changé. Recharge les réglages.');
  if(!Array.isArray(rows)||rows.length>1||rows.some(x=>x?.owner!==owner||x.id!==id))throw Error('Les réglages ne confirment pas le compte attendu.');
  if(!rows.length)return {...BASE,enregistres:false};
  const d=rows[0].data;
  if(d?.version!==1||d.envoisActifs!==false||typeof d.message!=='string'||!(d.pourcentage===null||Number.isInteger(d.pourcentage))||!(d.offreMode==null||['pct','euros','prix'].includes(d.offreMode))||!(d.offreValeur==null||typeof d.offreValeur==='number')||!(d.arrondi==null||typeof d.arrondi==='boolean')||!Number.isInteger(d.intervalleMinutes)||!(d.intervalleMaxMinutes==null||Number.isInteger(d.intervalleMaxMinutes))||!(d.rythme==null||RYTHMES_REGLAGE.includes(d.rythme))||!(d.variantes==null||Array.isArray(d.variantes)&&d.variantes.every(v=>typeof v==='string')))throw Error('Le format des réglages enregistrés doit être vérifié avant de les remplacer.');
  return {...validerReglagesFavoris(d),enregistres:true};
}
export async function sauverReglagesFavoris(opts,reglages) {
  const id=identite(opts),data=validerReglagesFavoris(reglages,{graine:opts.owner,langue:opts.langue||'fr'}),{owner,ownerActuel,base,headers,fetcher=fetch}=opts;
  const r=await fetcher(`${base}/rest/v1/app_data?on_conflict=owner,id`,{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({id,owner,data})});
  if(!r.ok)throw Error('Enregistrement non confirmé. Relis les réglages avant de réessayer.');
  const rows=await r.json();
  if(ownerActuel()!==owner)throw Error('La session a changé. Relis les réglages.');
  if(!Array.isArray(rows)||rows.length!==1||rows[0]?.owner!==owner||rows[0]?.id!==id||Object.keys(data).some(k=>JSON.stringify(rows[0].data?.[k])!==JSON.stringify(data[k])))throw Error('Enregistrement non confirmé. Relis les réglages avant de réessayer.');
  return data;
}
