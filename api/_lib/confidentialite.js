// Test de lecture, sans clé de service et sans contenu métier.
// La présence d’une colonne owner ne prouve pas que RLS filtre réellement.
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
export async function verifierConfidentialite({url,anon,jeton,uid,fetcher=fetchAvecDelai}) {
 if(!uid||!jeton)return {ok:false,raison:'session'};
 const verifier=async(table,token,filtre='')=>{
  try{
   const r=await fetcher(`${url}/rest/v1/${table}?select=owner&limit=1${filtre}`,{headers:{apikey:anon,Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(10000)});
   if(r.status===401||r.status===403)return token===anon?true:null;
   if(!r.ok)return null;
   const j=await r.json();return Array.isArray(j)?j.length===0:null;
  }catch(_){return null;}
 };
 // (21 déc.) Une sonde « pas su » (base lente, 5xx passager) est refaite UNE fois avant de répondre 503 : une seule des
 // quatre qui hoquetait suffisait à bloquer la porte du vendeur. Un « non » (false) n'est jamais refait.
 const sonde=async(t,token,filtre)=>{const v=await verifier(t,token,filtre);return v===null?verifier(t,token,filtre):v;};
 const resultats=await Promise.all(['app_data','vinted_accounts'].flatMap(t=>[
  sonde(t,anon),sonde(t,jeton,`&or=${encodeURIComponent(`(owner.neq.${uid},owner.is.null)`)}`),
 ]));
 return resultats.some(v=>v===false)?{ok:false,raison:'separation-non-confirmee'}:resultats.every(v=>v===true)?{ok:true}:{ok:false,raison:'verification-indisponible'};
}
