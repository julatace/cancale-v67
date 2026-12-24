import {favorisDepuisNotifications,lienFavoriVinted} from '../../src/favorisVinted.js';
import {RefusFavoris} from './favoris-file.js';
const id=v=>typeof v==='string'&&/^[1-9]\d{0,19}$/.test(v)?v:Number.isSafeInteger(v)&&v>0?String(v):null;
function lien(n,domain){
 const s=lienFavoriVinted(n?.link,domain);if(!s)return null;
 const u=new URL(s),m=/^\/items\/([1-9]\d{0,19})\/([a-z_-]{1,40})\/new\/?$/.exec(u.pathname);
 if(!m)return null;u.hash='';u.pathname=u.pathname.replace(/\/$/,'');u.hostname=u.hostname.replace(/^www\./,'');u.searchParams.sort();
 return {itemId:m[1],forme:u.hostname+'/'+m[2]+'?'+[...u.searchParams.keys()].sort().join('&'),url:u.href,params:u.searchParams};
}
function corpsNatif(trace,uid){
 if(String(trace?.uid)!==String(uid)||trace?.method!=='POST'||trace?.path!=='/api/v2/conversations')return null;
 let c;try{c=typeof trace.body==='string'&&trace.body.length<=100000?JSON.parse(trace.body):null;}catch{}
 return c&&Object.keys(c).sort().join(',')==='initiator,item_id,opposite_user_id'&&id(c.item_id)&&id(c.opposite_user_id)&&id(c.opposite_user_id)!==String(uid)&&typeof c.initiator==='string'&&c.initiator&&c.initiator.length<=80?{itemId:id(c.item_id),recipientId:id(c.opposite_user_id),initiator:c.initiator}:null;
}
// ══ 5.455.6 (Julien, 27 nov. 22:42, vendeurx_f : 5 favoris « Ignoré · acheteur pas encore confirmé », rien ne peut partir) ══
// Vintex et Bleam n'apprennent rien : la personne est DANS la notification. Formes MESURÉES (vraie base) :
//  · lien d'application `vintedfr://messaging?item_id=X&user_id=Y[&portal=fr]` (23 nov., 3900000010 : « l'article et le
//    destinataire du job, exactement ») ;
//  · lien web `/items/X/want_it/new?offering_id=Y` (1 057 lignes ; le 28 oct., 77 favoris d'un compte résolus par des
//    ouvertures natives : `offering_id` = le destinataire, 77 personnes distinctes, messages partis).
//  La notification porte SES deux identités ⇒ prouvée, sans trace apprise. Jamais `n.user_id` (le même pour toutes : jamais une
//  preuve), jamais un pseudo ni un titre. Clés exactes, une fois chacune, chiffres ; la personne ≠ le compte, ≠ l'article,
//  ≠ `n.user_id`. Sinon `null` (l'ancienne preuve par trace reste un chemin en plus).
const RE_LIEN_APP=/^vinted([a-z]{2})?:\/\/messaging\/?\?([^#]{1,300})$/i;
export function identiteDirecteFavori(n,uid,domain){
 const s=typeof n?.link==='string'?n.link:'';if(!s||s.length>400)return null;
 const personne=(item,user)=>item&&user&&user!==String(uid)&&user!==item&&user!==id(n.user_id)?{itemId:item,recipientId:user}:null;
 const m=RE_LIEN_APP.exec(s);
 if(m){const q={};for(const part of m[2].split('&')){const kv=/^([a-z_]{1,20})=([a-z0-9]{1,20})$/i.exec(part);if(!kv||kv[1] in q)return null;q[kv[1]]=kv[2];}
  if(Object.keys(q).some(k=>!['item_id','user_id','portal'].includes(k)))return null;
  return personne(id(q.item_id),id(q.user_id));}
 const l=lien(n,domain);if(!l||!/\/want_it$/.test(l.forme.split('?')[0]))return null;
 const ks=[...l.params.keys()];if(ks.length!==1||ks[0]!=='offering_id'||l.params.getAll('offering_id').length!==1)return null;
 return personne(l.itemId,id(l.params.get('offering_id')));
}
// La raison PRÉCISE d'un favori qu'aucune preuve ne relie : sa notification ne porte pas de personne.
export function raisonSansPreuveFavori(capture,notificationId,uid){
 const n=(Array.isArray(capture?.payload?.notifications)?capture.payload.notifications:[]).find(x=>x&&x.id===notificationId);
 return n&&identiteDirecteFavori(n,uid,capture.domain)?'non_prouve':'sans_acheteur';
}
const INITIATEUR_FAVORI='seller_enters_notification';   // mesuré (Bleam, 26 nov.) ; le chemin des requêtes ne l'envoie pas
// Native item/member pairs prove the role of user_id; an observed native link
// can instead prove its recipient parameter, or that exact notification alone.
// No identity is guessed from text, title, photo, username or parameter names.
export function resoudreCiblesFavoris(o){
 const {uid,capture,selection}=o;
 if(capture?.type==='notifications'&&String(capture.uid)===String(uid)&&Array.isArray(selection)&&selection.length&&selection.length<=500&&new Set(selection).size===selection.length){
  const notifs=Array.isArray(capture.payload?.notifications)?capture.payload.notifications:[];
  let favs;try{favs=new Set(favorisDepuisNotifications(capture.payload,capture.domain).lignes.map(x=>x.id));}catch{favs=new Set();}
  const directs=selection.map(nid=>{const ns=notifs.filter(n=>n&&n.id===nid);if(ns.length!==1||!favs.has(nid))return null;const d=identiteDirecteFavori(ns[0],uid,capture.domain);return d?{notificationId:nid,...d,initiator:INITIATEUR_FAVORI}:null;});
  if(directs.every(Boolean)){
   // Une preuve APPRISE qui désigne une AUTRE personne pour ce favori : rien (jamais deux personnes pour un favori). Une preuve
   //    apprise simplement absente ne change rien.
   if(o.trace){let t=null;try{t=resoudreCiblesAppris(o);}catch(e){if(e&&(e.code==='favoris_contradiction'||/contredisent/.test(String(e.message))))throw new RefusFavoris('Deux preuves se contredisent pour un favori. Aucun envoi lancé.');}
    if(Array.isArray(t)&&t.some((x,i)=>x.recipientId!==directs[i].recipientId||x.itemId!==directs[i].itemId))throw new RefusFavoris('Deux preuves se contredisent pour un favori. Aucun envoi lancé.');}
   return directs;
  }
  // Une partie seulement : l'ancienne preuve pour le reste, et jamais deux personnes pour un même favori.
  const anciens=resoudreCiblesAppris(o);
  return anciens.map((t,i)=>{const d=directs[i];if(!d)return t;if(d.recipientId!==t.recipientId||d.itemId!==t.itemId)throw new RefusFavoris('Deux preuves se contredisent pour un favori. Aucun envoi lancé.');return {...t,...d,initiator:t.initiator||d.initiator};});
 }
 return resoudreCiblesAppris(o);
}
function resoudreCiblesAppris({uid,capture,trace,selection,conversations=[],traces=[],lectures=[],parametresAilleurs=[],parametresSeuls=false}){
 if(capture?.type!=='notifications'||String(capture.uid)!==String(uid)||String(trace?.uid)!==String(uid)||trace?.method!=='POST'||trace?.path!=='/api/v2/conversations')throw new RefusFavoris('Ouvre un favori sur Vinted avec ce compte, puis actualise : le raccordement natif doit être confirmé.');
 const corps=corpsNatif(trace,uid);if(!corps)throw new RefusFavoris('La création native de conversation ne confirme pas le format attendu.');
 if(!Array.isArray(selection)||!selection.length||selection.length>500||new Set(selection).size!==selection.length||selection.some(x=>typeof x!=='string'||!x||x.length>160))throw new RefusFavoris('Sélectionne au moins un favori, sans doublon.',400);   // 500 = la capacité de la file (jamais un plafond de messages)
 const notifications=capture.payload?.notifications,favoris=favorisDepuisNotifications(capture.payload,capture.domain),idsFavoris=new Set(favoris.lignes.map(x=>x.id));
 const candidats=(Array.isArray(notifications)?notifications:[]).filter(n=>idsFavoris.has(n.id));
 const infos=candidats.map(n=>({n,l:lien(n,capture.domain),user:id(n.user_id)})),parUrl=new Map(),parId=new Map();
 for(const info of infos){const ids=parId.get(info.n.id)||[];ids.push(info);parId.set(info.n.id,ids);if(info.l){const urls=parUrl.get(info.l.url)||[];urls.push(info);parUrl.set(info.l.url,urls);}}
 const natifs=[trace,...(Array.isArray(traces)?traces.slice(-100):[])].map(t=>{const c=corpsNatif(t,uid);return c?{...c,contexte:lien({link:t.contexteFavori},capture.domain)}:null;}).filter(Boolean);
 for(const l of (Array.isArray(lectures)?lectures.slice(-50):[])){
  const conv=id(l?.conversationId),item=id(l?.itemId),recipient=id(l?.recipientId);
  if(String(l?.uid)!==String(uid)||!item||!recipient||recipient===String(uid))continue;
  const contexte=lien({link:l.contexteFavori},capture.domain);if(!contexte||contexte.itemId!==item)continue;
  if(l?.method==='NAV'){
   // The tab showed Vinted's own receiver_id/item_id route for this favorite.
   // It counts only if receiver_id equals the single numeric parameter of the
   // captured link (identity, not a translated name) and the path is a
   // messaging route of that article.
   const path=String(l.path||''),ks=[...contexte.params.keys()];
   if(!/^\/(?:inbox|conversations?|messages?)(?:\/[a-z_-]{1,40}){0,2}$/.test(path)&&!new RegExp('^/items/'+item+'/[a-z_-]{1,40}(?:/new)?$').test(path))continue;
   if(ks.length!==1||contexte.params.getAll(ks[0]).length!==1||id(contexte.params.get(ks[0]))!==recipient||recipient===item)continue;
  }else if(l?.method!=='GET'||!conv||!new RegExp('^/api/v[0-9]+/conversations/'+conv+'$').test(String(l.path||'')))continue;
  natifs.push({itemId:item,recipientId:recipient,initiator:corps.initiator,contexte});
 }
 const paires=new Set(conversations.filter(c=>String(c.uid)===String(uid)&&id(c.conversationId)&&id(c.itemId)&&id(c.recipientId)&&id(c.recipientId)!==String(uid)).map(c=>id(c.itemId)+':'+id(c.recipientId)));
 for(const c of natifs)paires.add(c.itemId+':'+c.recipientId);
 const formes=new Set(infos.filter(({l,user})=>l&&user&&paires.has(l.itemId+':'+user)).map(({l})=>l.forme));
 if(formes.size>1)throw new RefusFavoris('Plusieurs formes de favoris se contredisent. Aucun envoi lancé.');
 const exacts=new Map();let parametres=[];
 for(const c of natifs){
  if(!c.contexte||c.contexte.itemId!==c.itemId)continue;
  const ns=parUrl.get(c.contexte.url)||[];
  // A shared URL for different actors cannot establish a unique recipient.
  if(ns.length!==1)continue;
  const liste=exacts.get(c.contexte.url)||[];liste.push(c);exacts.set(c.contexte.url,liste);
  const clefs=[...c.contexte.params.keys()].filter(k=>/^[a-zA-Z_][a-zA-Z0-9_.-]{0,79}$/.test(k)&&c.contexte.params.getAll(k).length===1&&id(c.contexte.params.get(k))===c.recipientId);
  if(clefs.length===1&&c.itemId!==c.recipientId)parametres.push({forme:c.contexte.forme,cle:clefs[0],initiator:c.initiator,recipientId:c.recipientId,source:c.contexte.url});
 }
 // A contradictory native binding cannot train a parameter for other rows.
 parametres=parametres.filter(p=>new Set((exacts.get(p.source)||[]).map(x=>x.recipientId)).size===1);
 const parForme=new Map();for(const p of parametres){if(!parForme.has(p.forme))parForme.set(p.forme,new Set());parForme.get(p.forme).add(p.cle);}
 parametres=parametres.filter(p=>parForme.get(p.forme).size===1);
 // Two different native recipients must establish an unknown parameter before
 // it can address favorites that have never been opened natively.
 parametres=parametres.filter(p=>new Set(parametres.filter(q=>q.forme===p.forme&&q.cle===p.cle).map(q=>q.recipientId)).size>=2);
 // (28 oct.) Un paramètre de lien (« offering_id = destinataire ») prouvé par
 // deux destinataires natifs distincts sur un AUTRE compte du même vendeur vaut
 // ici : c'est la forme du lien de Vinted. Jamais la forme « user_id » (elle
 // porte la même valeur pour toutes les notifications d'un compte).
 if(parametresSeuls)return [...new Map(parametres.map(p=>[p.forme+'\u0000'+p.cle,{forme:p.forme,cle:p.cle}])).values()];
 const ailleurs=(Array.isArray(parametresAilleurs)?parametresAilleurs:[]).filter(a=>a&&typeof a.forme==='string'&&typeof a.cle==='string'&&/^[a-zA-Z_][a-zA-Z0-9_.-]{0,79}$/.test(a.cle));
 for(const a of ailleurs){
  if(ailleurs.some(b=>b.forme===a.forme&&b.cle!==a.cle))continue;   // ils se contredisent : rien
  if(parametres.some(p=>p.forme===a.forme&&p.cle!==a.cle))continue;   // contredit ici : ignoré
  parametres.push({forme:a.forme,cle:a.cle,initiator:corps.initiator,recipientId:null,source:'ailleurs'});
 }
 const erreurRaccordement=(message,code)=>{const e=new RefusFavoris(message);e.code=code;e.diagnostic={notifications:candidats.length,tracesNatives:natifs.length,pairesNatives:paires.size,formesUserId:formes.size,liensExacts:exacts.size,parametresConfirmes:new Set(parametres.map(p=>p.forme+':'+p.cle)).size,selection:selection.length};return e;};
 if(!formes.size&&!exacts.size&&!parametres.length){throw erreurRaccordement('Le lien du favori n’est pas confirmé. Avec l’extension 5.229 ou plus récente, ouvre ce favori depuis la cloche de Vinted (connecté sur ce compte), attends que sa page de message s’affiche, puis relance. Aucun message envoyé.','favoris_preuve_absente');}
 return selection.map(notificationId=>{
  const ns=parId.get(notificationId)||[],n=ns[0]?.n,l=ns[0]?.l;
  if(ns.length!==1||!l)throw new RefusFavoris('Un favori sélectionné n’a pas de destinataire confirmé. Aucun envoi lancé.');
  const preuves=[...(exacts.get(l.url)||[])];
  if(formes.has(l.forme)&&id(n.user_id))preuves.push({recipientId:id(n.user_id),initiator:corps.initiator});
  for(const p of parametres)if(p.forme===l.forme&&l.params.getAll(p.cle).length===1&&id(l.params.get(p.cle)))preuves.push({recipientId:id(l.params.get(p.cle)),initiator:p.initiator});
  const personnes=new Set(preuves.map(p=>p.recipientId));
  if(personnes.size>1)throw erreurRaccordement('Deux preuves se contredisent pour un favori. Aucun envoi lancé.','favoris_contradiction');   // 5.455.6 : une vraie contradiction, distinguée d'une preuve absente
  if(personnes.size!==1||personnes.has(String(uid)))throw erreurRaccordement('Un favori sélectionné n’a pas de destinataire unique confirmé. Aucun envoi lancé.','favoris_identite_non_unique');
  return {notificationId,itemId:l.itemId,recipientId:[...personnes][0],initiator:preuves[0].initiator};
 });
}
