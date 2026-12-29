// (24 déc.) src/ebay/erreurServeur.js (l'échec dans la langue du vendeur, 568 phrases `ebs.*`) n'est chargé qu'à un ÉCHEC : rien au démarrage.
import { tr, langueCourante, aCle } from './i18n/index.js';
const erreur=(message,reason)=>Object.assign(new Error(message),{reason});
// (29 déc., revue eBay) les trois phrases d'échec dans la langue du vendeur, avec un geste ; l'échec sans texte ne nomme plus eBay.
const dire=(k,repli)=>{try{return aCle(k)?tr(k):repli;}catch(_){return repli;}};
const incertain=()=>erreur(dire('eec.req.incertain','Pas sûr que ce soit fait : regarde avant de recommencer.'),'incertain');
const pasLu=()=>erreur(dire('eec.req.pasLu','Rien lu : réessaie dans un moment.'),'lecture');
export async function appelerEbay(action,payload,headers,{write=false,fetcher=globalThis.fetch,timeoutMs=30000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const r=await fetcher('/api/ebay',{method:'POST',headers:{'Content-Type':'application/json',...headers()},body:JSON.stringify({...payload,action}),signal:controller.signal});
  let j;try{j=await r.json();}catch(_){throw write?incertain():pasLu();}
  if(!j || typeof j.ok!=='boolean')throw write?incertain():pasLu();
  if(!r.ok || !j.ok){
   const reason=j.reason || (write && r.status>=500?'incertain':undefined);
   if(reason==='incertain')throw incertain();
   let msg='';try{const {messageServeurEbay}=await import('./ebay/erreurServeur.js');msg=messageServeurEbay(j,{langue:langueCourante(),traduire:(k)=>(aCle(k)?tr(k):null)});}catch(_){msg=typeof j.error==='string'?j.error.trim():'';}
   throw Object.assign(erreur(msg || dire('eec.req.echec','Ça n’a pas marché : réessaie dans un moment.'),reason),{status:r.status,detail:j.error||''});
  }
  return j;
 }catch(e){if(e.name==='AbortError' || e instanceof TypeError)throw write?incertain():pasLu();throw e;}
 finally{clearTimeout(timer);}
}
