import React,{useState,useEffect,useRef} from 'react';
import { rythme } from './rythmeLectures.js';
import { tr, date as dateI18n, heure as heureI18n } from './i18n/index.js';
import { laissezPasserHorsLigne, noterVerification, effacerLaissezPasser, poserHorsLigne, etatHorsLigne, REQUETE_SONDE_BASE } from './porteHorsLigne.js';
import { EVT_RETOUR } from './horsLigneRegle.js';
const stockage=()=>{try{return window.localStorage;}catch(_){return null;}};
const horsReseau=()=>{try{return typeof navigator!=='undefined'&&navigator.onLine===false;}catch(_){return false;}};
const heureCourte=(ms)=>{try{const d=new Date(ms);const j=d.toDateString()===new Date().toDateString();return j?heureI18n(d):tr('porte.dateHeure',{date:dateI18n(d,{day:'numeric',month:'short'}),heure:heureI18n(d)});}catch(_){return '';}};
// (9 nov.) Hors ligne à froid : src/porteHorsLigne.js porte la règle, la garde et
// le modèle de menace. Ici : QUAND on la consulte (seulement quand la
// vérification n'a pas pu partir — aucune réponse HTTP), et ce qu'on montre.
// (21 déc.) Les essais d'une vérification : 1 s, 2 s, 4 s, 8 s entre deux (≈ 15 s en tout), chacun borné à 15 s ; après
// le dernier, l'écran bloquant et un nouvel essai toutes les 15 s. Un banc peut les raccourcir (`window.__VRM_PORTE_DELAIS`,
// lu au chargement du module : jamais posé par l'app).
const delaisBanc=(()=>{try{const d=typeof window!=='undefined'&&window.__VRM_PORTE_DELAIS;return d&&typeof d==='object'?d:null;}catch(_){return null;}})();
export const DELAIS_REESSAI_MS=Array.isArray(delaisBanc?.essais)?delaisBanc.essais:[1000,2000,4000,8000];
const DELAI_ESSAI_MS=Number(delaisBanc?.essai)>0?Number(delaisBanc.essai):15000;
const REESSAI_FOND_MS=Number(delaisBanc?.fond)>0?Number(delaisBanc.fond):15000;
export default function PorteConfidentialite({session,onVerifier,onDeconnexion,onRafraichir,theme,urlBase='',cleApi='',children}){
 const signature = session.user?.id || '';
 const [controle,setControle]=useState({signature:'',etat:'verification'}),[tour,setTour]=useState(0);
 // ⚠️ (31 déc., v19) L'app n'est PLUS remontée au retour du réseau (elle l'était quand elle avait été ouverte hors ligne : tout l'écran
 // repartait de zéro sous ses yeux). `EVT_RETOUR` : chacun relit en place (src/horsLigneRegle.js §5).
 const valide=useRef(onVerifier);valide.current=onVerifier;
 const sessionRef=useRef(session);sessionRef.current=session;
 const jetonRenouvele=useRef(false);
 const rafraichir=useRef(onRafraichir);rafraichir.current=onRafraichir;
 const etat=controle.signature===signature?controle.etat:'verification';
 const etatRef=useRef(etat);etatRef.current=etat;
 useEffect(()=>{
  let stop=false,enCours=false;let dernier=0;const ac=new AbortController();
  // (31 déc., v19) UN SEUL état (src/horsLigneRegle.js §1) : `cause` 'reseau' (rien ne répond) ou 'base' (le serveur répond 5xx, ou la
  // base ne répond plus). Même laissez-passer, même lecture seule : une panne ne montre rien de plus qu'un appareil sans réseau.
  const passerHorsLigne=(cause='reseau')=>{
   const st=stockage();const d=st?laissezPasserHorsLigne({stock:st,session}):{ok:false,raison:'stockage'};
   if(d.ok){poserHorsLigne({uid:signature,at:d.at,abo:d.abo,cause});setControle(c=>c.signature===signature&&c.etat==='ok'?{...c,etat:'hors-ligne',at:d.at,depuisOk:true}:{signature,etat:'hors-ligne',at:d.at});}
   else{poserHorsLigne(null);setControle({signature,etat:'indisponible',raison:d.raison});}
  };
  // (21 déc., Julien en ligne sur l'ordinateur : « Vérification indisponible — le contrôle d'accès n'a pas abouti ») Une SEULE
  // réponse ratée (une des quatre sondes de la base lente, la fonction qui démarre à froid, un 503, le service de connexion qui
  // hoquette) remplaçait aussitôt toute l'app par l'écran bloquant — même une app vérifiée une minute plus tôt. Désormais un
  // échec PASSAGER (aucune réponse, notre délai, 5xx, 429, réponse illisible, 503 « verification-indisponible ») se
  // RÉESSAIE seul après 1 s, 2 s, 4 s puis 8 s (`DELAIS_REESSAI_MS`) ; un 401 renouvelle le jeton UNE fois avant d'être cru.
  // Pendant ces essais rien ne change à l'écran (« Vérification… » à l'ouverture, l'app déjà vérifiée reste là) et AUCUNE
  // donnée ne passe à l'ouverture : « pas su » ⇒ rien ne passe. L'écran bloquant n'arrive qu'après le dernier essai, puis
  // la vérification repart seule toutes les 15 s (et au retour du réseau, au retour sur l'onglet) : il s'efface de lui-même.
  // La base répond-elle ? true · false (5xx, aucune réponse) · null (lente, ou un autre refus : 429, quota — l'app dit sa cause).
  const baseRepond=async()=>{
   if(!urlBase)return null;
   let lent=false;const a=new AbortController();const t=setTimeout(()=>{lent=true;a.abort();},8000);
   try{const r=await fetch(urlBase+REQUETE_SONDE_BASE,{headers:{apikey:cleApi,Authorization:`Bearer ${sessionRef.current.access_token}`},cache:'no-store',signal:a.signal});return r.ok?true:r.status>=500?false:null;}
   catch(_){return lent?null:false;}
   finally{clearTimeout(t);}
  };
  const essai=async()=>{
   // Rend { r:'ok'|'non'|'passager'|'reseau'|'lent'|'jeton'|'fin', ... }.
   const ac1=new AbortController();const finEffet=()=>ac1.abort();ac.signal.addEventListener('abort',finEffet);
   let lent=false;const delai=setTimeout(()=>{lent=true;ac1.abort();},DELAI_ESSAI_MS);
   try{
    const s=sessionRef.current;
    let r;
    try{r=await fetch('/api/compte?mode=confidentialite',{headers:{Authorization:`Bearer ${s.access_token}`},cache:'no-store',signal:ac1.signal});}
    catch(_){return {r:stop?'fin':lent?'lent':'reseau'};}
    const j=await r.json().catch(()=>null);if(stop)return {r:'fin'};
    if(r.ok&&j&&j.ok===true&&j.uid===s.user?.id)return {r:'ok',uid:j.uid};
    if(j&&j.raison==='separation-non-confirmee')return {r:'non',etat:'protection'};
    if(r.status===401)return {r:'jeton'};
    return {r:'passager',serveur:r.status>=500};
   }catch(_){return {r:stop?'fin':lent?'lent':'reseau'};}
   finally{clearTimeout(delai);ac.signal.removeEventListener('abort',finEffet);}
  };
  const attendre=(ms)=>new Promise(res=>{const t=setTimeout(res,ms);ac.signal.addEventListener('abort',()=>{clearTimeout(t);res();},{once:true});});
  const verifier=async()=>{
   if(enCours||stop)return;enCours=true;dernier=Date.now();
   try{
    if(horsReseau()){passerHorsLigne();return;}
    // Un jeton d'accès arrivé à son heure (1 h) n'est pas un refus : on le renouvelle AVANT de demander au serveur.
    // Renouvelé ⇒ la session change et l'effet repart ; refusé ⇒ l'app se déconnecte ; « pas su » ⇒ on demande quand même.
    const expire=!(Number(session.expires_at)>Date.now()+30000);
    if(expire&&rafraichir.current){const x=await rafraichir.current();if(stop||x===true||x===false)return;}
    let dernierEchec=null;
    for(let n=0;n<=DELAIS_REESSAI_MS.length;n++){
     if(stop)return;
     if(n>0){await attendre(DELAIS_REESSAI_MS[n-1]);if(stop)return;if(horsReseau()){passerHorsLigne();return;}}
     const x=await essai();if(stop||x.r==='fin')return;
     if(x.r==='ok'){
      const st=stockage();if(st)noterVerification(st,session);
      jetonRenouvele.current=false;
      // Sorti d'une panne de la BASE : elle doit répondre elle-même (la vérification a pu réussir sans elle), sinon on y reste.
      if(etatHorsLigne()?.cause==='base'&&(await baseRepond())===false){if(!stop)planifier();return;}
      if(stop)return;
      const revenu=etatRef.current==='hors-ligne';
      poserHorsLigne(null);valide.current?.(x.uid);
      setControle({signature,etat:'ok'});
      if(revenu)setTimeout(()=>{try{window.dispatchEvent(new Event(EVT_RETOUR));}catch(_){}} ,0);
      return;
     }
     if(x.r==='non'){
      // Le serveur a RÉPONDU non (séparation non confirmée) : définitif, le laissez-passer part.
      const st=stockage();if(st)effacerLaissezPasser(st,signature);
      poserHorsLigne(null);setControle({signature,etat:'protection',raison:'refus'});return;
     }
     if(x.r==='jeton'){
      // Un 401 : le jeton est renouvelé UNE fois (une horloge en avance, une session tournée dans un autre onglet) avant
      // d'être cru. Renouvelé ⇒ l'effet repart avec le nouveau jeton ; refusé ⇒ déconnexion ; pas su ⇒ passager.
      if(!jetonRenouvele.current&&rafraichir.current){
       jetonRenouvele.current=true;const y=await rafraichir.current();if(stop||y===true||y===false)return;
       jetonRenouvele.current=false;dernierEchec='passager';continue;   // pas su : ni cru ni refusé, l'essai suivant redemande
      }
      const st=stockage();if(st)effacerLaissezPasser(st,signature);
      poserHorsLigne(null);setControle({signature,etat:'indisponible',raison:'refus'});return;
     }
     // Passager. Aucune réponse du réseau à une ouverture jamais vérifiée, avec un laissez-passer valide : le mode hors
     // ligne (lecture de l'appareil, aucune requête) tout de suite, comme avant — la vérification continue derrière.
     if(x.r==='reseau'&&etatRef.current==='verification'){const st=stockage();const d=st?laissezPasserHorsLigne({stock:st,session}):{ok:false};if(d.ok){passerHorsLigne();}}
     // (31 déc., v19) Le serveur répond 5xx (la base est en panne) : ce n'est pas un refus — même laissez-passer, même lecture seule.
     if(x.serveur&&etatRef.current==='verification'){const st=stockage();const d=st?laissezPasserHorsLigne({stock:st,session}):{ok:false};if(d.ok){passerHorsLigne('base');}}
     dernierEchec=x.serveur?'serveur':x.r;
    }
    // Tous les essais ont échoué.
    // LENT n'est pas HORS LIGNE (17 déc.) : une app déjà vérifiée reste ouverte sur un serveur lent ; la vérification repart.
    if(dernierEchec==='lent'&&etatRef.current==='ok'){planifier();return;}
    if(dernierEchec==='reseau'||dernierEchec==='lent'){passerHorsLigne();planifier();return;}
    if(dernierEchec==='serveur'){const st=stockage();const d=st?laissezPasserHorsLigne({stock:st,session}):{ok:false};if(d.ok){passerHorsLigne('base');planifier();return;}}
    poserHorsLigne(null);setControle({signature,etat:'indisponible',raison:'serveur'});planifier();
   }catch(_){if(!stop){passerHorsLigne();planifier();}}
   finally{enCours=false;}
  };
  // Après l'échec de tous les essais : la vérification repart seule (l'écran s'efface au premier succès).
  let prochain=null;
  const planifier=()=>{if(stop)return;clearTimeout(prochain);prochain=setTimeout(()=>{dernier=0;verifier();},REESSAI_FOND_MS);};
  verifier();
  // (21 déc.) Écran bloquant ou hors ligne : le retour sur l'onglet revérifie TOUT DE SUITE (pas après une minute).
  const reveil=()=>{if(document.visibilityState!=='hidden'&&(etatRef.current!=='ok'||Date.now()-dernier>60000))verifier();};
  // (6 nov., charge) Le contrôle périodique suit le rythme commun
  // (src/rythmeLectures.js) : chaque minute quand on s'en sert, toutes les 5 min
  // quand personne n'y touche depuis 10 min, jamais onglet caché ; le retour sur
  // l'onglet (focus, visibilité) et le geste qui revient le refont aussitôt.
  const minute=setInterval(()=>{if(rythme().doitLire('confidentialite',60000))reveil();},60000);
  const finReveil=rythme().surReveil(reveil);
  // (9 nov.) Le réseau revient : la vérification est refaite TOUT DE SUITE.
  const enLigne=()=>{dernier=0;verifier();};
  // (31 déc., v19) Le réseau tombe, app ouverte : l'état change tout de suite (avant : à la vérification suivante, jusqu'à une minute
  // plus tard — entre-temps, chaque onglet touché disait « pas su » au lieu de ses dernières données).
  const horsLigneIci=(cause)=>{if(stop||etatRef.current!=='ok')return;const st=stockage();const d=st?laissezPasserHorsLigne({stock:st,session}):{ok:false};if(d.ok)passerHorsLigne(cause);};
  const coupe=()=>horsLigneIci('reseau');
  // (17 déc., hors-ligne-pareil) La base ne répond plus alors que le navigateur se dit en ligne (l'iPhone garde `onLine` vrai sur
  // une connexion morte) : la coque demande une SONDE. Aucune réponse ⇒ le mode hors ligne (les écrans se lisent depuis
  // l'appareil) ; une réponse, quelle qu'elle soit, ne change rien ici (le serveur est joignable : la vérification d'usage suit).
  const sonde=async()=>{
   if(stop||enCours||etatRef.current!=='ok')return;
   // LENT n'est pas HORS LIGNE (Julien a lu « part au retour du réseau » en ligne) : seule une ERREUR DU RÉSEAU (la requête
   // échoue sans réponse) bascule ; notre délai de 8 s écoulé (un serveur lent) ne change rien.
   let lent=false;const ac2=new AbortController();const t=setTimeout(()=>{lent=true;ac2.abort();},8000);
   try{
    const r=await fetch('/api/compte?mode=confidentialite',{headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store',signal:ac2.signal});
    // (31 déc., v19) Le site répond, la base non : même état, cause 'base' (avant : « Je n'arrive pas à joindre tes données », écrans vides).
    if(r.status>=500||(await baseRepond())===false){horsLigneIci('base');planifier();}
   }
   catch(_){if(lent)return;horsLigneIci('reseau');}   // sans laissez-passer valide : rien (jamais l'écran « indisponible » sur une sonde)
   finally{clearTimeout(t);}
  };
  window.addEventListener('vrm:sonde-reseau',sonde);
  window.addEventListener('focus',reveil);document.addEventListener('visibilitychange',reveil);window.addEventListener('online',enLigne);window.addEventListener('offline',coupe);
  return()=>{stop=true;ac.abort();clearTimeout(prochain);clearInterval(minute);finReveil();window.removeEventListener('focus',reveil);document.removeEventListener('visibilitychange',reveil);window.removeEventListener('online',enLigne);window.removeEventListener('offline',coupe);window.removeEventListener('vrm:sonde-reseau',sonde);};
 },[signature,tour,session.access_token,session.user?.id]);
 // Démonté (déconnexion, autre compte) : plus de mode hors ligne.
 useEffect(()=>()=>poserHorsLigne(null),[]);
 // Même forme pour « ok » et « hors ligne » (le bandeau ou `false` à la même
 // place) : passer de l'un à l'autre ne remonte pas l'app.
 if(etat==='ok'||etat==='hors-ligne')return <React.Fragment>
 {/* (17 déc., Julien : « exactement pareil, simplement marqué hors ligne, avec un petit logo Wi-Fi barré, et c'est tout ») Plus de
     bandeau en tête : le badge « Hors ligne » de la coque (App.jsx, `GestesHorsLigneCoque`) est le seul signe ; la vérification
     repart seule (chaque minute, au retour au premier plan, au retour du réseau). */}
  {children}</React.Fragment>;
 return <main data-confidentialite={etat} data-confidentialite-raison={controle.raison||undefined} style={{minHeight:'100dvh',display:'grid',placeItems:'center',background:theme.bg,color:theme.text,padding:20,boxSizing:'border-box'}}><section style={{maxWidth:430,width:'100%',padding:24,border:`1px solid ${theme.border}`,background:theme.card,borderRadius:14,boxSizing:'border-box'}}><style>{'.vrm-porte-reessayer{transition:transform .12s cubic-bezier(.2,.8,.2,1)}.vrm-porte-reessayer:active{transform:scale(.97)}@media (prefers-reduced-motion:reduce){.vrm-porte-reessayer{transition:none}}'}</style><img src="/vrm-icon-v7-192.png" alt="VRM" width="44" height="44" style={{borderRadius:12}}/><h1 style={{fontSize:20,lineHeight:1.2,margin:'20px 0 8px'}}>{tr(etat==='verification'?'porte.verification.titre':etat==='protection'?'porte.protection.titre':'porte.indisponible.titre')}</h1><p role="status" style={{fontSize:15,lineHeight:1.6,color:theme.muted}}>{tr(etat==='verification'?'porte.verification.texte':etat==='protection'?'porte.protection.texte':'porte.indisponible.texte')}</p>{etat==='indisponible'&&controle.raison==='perime'&&<p style={{fontSize:13,lineHeight:1.5,color:theme.muted}}>{tr('porte.perime')}</p>}{etat!=='verification'&&<div style={{display:'flex',gap:16,flexWrap:'wrap',alignItems:'center',marginTop:8}}>
  {/* (21 déc.) Calme : UN bouton « Réessayer » ; la vérification repart aussi seule (15 s, réseau, onglet) et l'écran s'efface au
      premier succès. « Se déconnecter » reste, en simple lien. */}
  <button type="button" data-porte-reessayer className="vrm-porte-reessayer" onClick={()=>{jetonRenouvele.current=false;setTour(t=>t+1);}} style={{minHeight:44,padding:'0 18px',border:`1px solid ${theme.border}`,borderRadius:8,background:theme.card,color:theme.text,fontSize:15,fontWeight:600,cursor:'pointer'}}>{tr('commun.reessayer')}</button>
  <button type="button" onClick={onDeconnexion} style={{minHeight:44,padding:'0 4px',border:'none',background:'transparent',color:theme.muted,fontSize:14,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{tr('porte.deconnecter')}</button></div>}
 {etat==='indisponible'&&controle.raison==='serveur'&&<p data-porte-auto style={{fontSize:13,lineHeight:1.5,color:theme.muted,margin:'12px 0 0'}}>{tr('porte.indisponible.auto')}</p>}</section></main>;
}
