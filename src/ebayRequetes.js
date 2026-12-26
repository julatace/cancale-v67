// (24 déc.) src/ebay/erreurServeur.js (l'échec dans la langue du vendeur, 568 phrases `ebs.*`) n'est chargé qu'à un ÉCHEC : rien au démarrage.
import { tr, langueCourante, aCle } from './i18n/index.js';
const erreur=(message,reason)=>Object.assign(new Error(message),{reason});
const incertain=()=>erreur('Résultat incertain : relis les données eBay avant de recommencer.','incertain');
export async function appelerEbay(action,payload,headers,{write=false,fetcher=globalThis.fetch,timeoutMs=30000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const r=await fetcher('/api/ebay',{method:'POST',headers:{'Content-Type':'application/json',...headers()},body:JSON.stringify({...payload,action}),signal:controller.signal});
  let j;try{j=await r.json();}catch(_){throw write?incertain():erreur('Pas lu','lecture');}
  if(!j || typeof j.ok!=='boolean')throw write?incertain():erreur('Pas lu','lecture');
  if(!r.ok || !j.ok){
   const reason=j.reason || (write && r.status>=500?'incertain':undefined);
   if(reason==='incertain')throw incertain();
   let msg='';try{const {messageServeurEbay}=await import('./ebay/erreurServeur.js');msg=messageServeurEbay(j,{langue:langueCourante(),traduire:(k)=>(aCle(k)?tr(k):null)});}catch(_){msg=typeof j.error==='string'?j.error.trim():'';}
   throw Object.assign(erreur(msg || 'eBay est indisponible.',reason),{status:r.status,detail:j.error||''});
  }
  return j;
 }catch(e){if(e.name==='AbortError' || e instanceof TypeError)throw write?incertain():erreur('Pas lu','lecture');throw e;}
 finally{clearTimeout(timer);}
}
