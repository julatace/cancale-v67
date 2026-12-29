import ConfigurerTransfert from './ConfigurerTransfert.jsx';
import { ChoixCompte } from './natif/ChoixCompte.jsx';   // (4 déc., lot selecteur-comptes) LE choix de compte
import { comptesDesAdresses } from './choixCompte.js';
import React,{useState,useEffect,useCallback,useRef} from 'react';
import {typesEmail,destinationEmail} from './receptionEmail.js';
import './reception-emails.css';
import {reponseReception,gestesEmails,ceQueVrmAFait,arriveesParAdresse} from './emailsApercu.js';
import {requeteJsonBornee} from './requeteJsonBornee.js';
import {EtatPanne} from './composants/EtatPanne.jsx';
import {ChampRecherche} from './composants/ChampRecherche.jsx';
import { tr, localeCourante } from './i18n/index.js';
import { trj } from './i18n/react.js';
// (29 déc., revue e-mails #27 #40) heure de PARIS (le serveur date tout ainsi) ; chaque mot par tr().
const date=v=>v?new Date(v).toLocaleString(localeCourante(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}):tr('eap29.pasMesure');
const Picto=({nom,...props})=><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{nom==='refresh'?<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1a8 8 0 0 1 13 2.4M4.9 15.5a8 8 0 0 0 13 2.4"/></>:nom==='chevron'?<path d="m9 5 7 7-7 7"/>:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></>}</svg>;
const LIBELLES={integre:'eap29.lib.integre','a-verifier':'eap29.lib.averifier',erreur:'eap29.lib.erreur'};
const libelle=(etat)=>LIBELLES[etat]?tr(LIBELLES[etat]):String(etat||'');
export default function ReceptionEmails({owner,headers,quarantaine,onVerifier,theme={},version=0,onAdresses,onComptes,onDeclarer,preuves,onConfirmer,section='tout',adresseGuide,guideOuvert=false,onFermerGuide,onVoirReception,onAdresseGuide,onJournal,onOnglet}){
 const [donnees,setDonnees]=useState(),[erreur,setErreur]=useState(false),[lecture,setLecture]=useState(false),[filtre,setFiltre]=useState('tous'),[recherche,setRecherche]=useState(''),[adresse,setAdresse]=useState('toutes'),[max,setMax]=useState(10),[maintenant,setMaintenant]=useState(Date.now());
 const generation=useRef(0),enCours=useRef(null),zone=useRef(null),visible=useRef(true),derniereLecture=useRef(0),versionLue=useRef(version),auth=useRef(headers);auth.current=headers;const retourAdresses=useRef(onAdresses);retourAdresses.current=onAdresses;
 const charger=useCallback((forcer=false)=>{
  if(enCours.current?.owner===owner&&forcer!==true)return enCours.current.promesse;
  enCours.current?.controle.abort();
  const g=++generation.current,controle=new AbortController(),travail={owner,g,controle,promesse:null};
  enCours.current=travail;setLecture(true);setErreur(false);
  travail.promesse=(async()=>{
   try{const r=await requeteJsonBornee('/api/email-rattacher?mode=reception',{headers:auth.current(),cache:'no-store',signal:controle.signal});if(!r.ok)throw Error();const j=r.json;if(!j?.ok||!Array.isArray(j.emails))throw Error();if(g===generation.current){setDonnees({...j,owner});retourAdresses.current?.({owner,adresses:j.adresses||[]});return true;}return false;}
   catch(_){if(g===generation.current&&!controle.signal.aborted)setErreur(true);return false;}
   finally{if(g===generation.current){derniereLecture.current=Date.now();setLecture(false);setMaintenant(Date.now());}if(enCours.current===travail)enCours.current=null;}
  })();
  return travail.promesse;
 },[owner]);
 useEffect(()=>{
  setDonnees(undefined);setFiltre('tous');setRecherche('');setAdresse('toutes');setMax(10);versionLue.current=version;charger();
  const retour=()=>{if(document.visibilityState==='visible'&&visible.current)charger();};
  document.addEventListener('visibilitychange',retour);
  const timer=setInterval(()=>{if(document.visibilityState==='visible'&&visible.current){setMaintenant(Date.now());charger();}},60000);
  return()=>{generation.current++;enCours.current?.controle.abort();enCours.current=null;clearInterval(timer);document.removeEventListener('visibilitychange',retour);};
 },[charger]);
 useEffect(()=>{if(versionLue.current!==version){versionLue.current=version;charger(true);}},[version,charger]);
 useEffect(()=>{
  if(typeof IntersectionObserver!=='function'||!zone.current)return;
  const observateur=new IntersectionObserver(entries=>{const avant=visible.current;visible.current=entries.some(e=>e.isIntersecting);if(!avant&&visible.current&&document.visibilityState==='visible'&&Date.now()-derniereLecture.current>=60000)charger();});
  observateur.observe(zone.current);return()=>observateur.disconnect();
 },[charger]);
 const d=donnees?.owner===owner?donnees:undefined;
 const emails=d?.emails||[],q=recherche.trim().toLocaleLowerCase('fr');
 const parAdresse=emails.filter(e=>adresse==='toutes'||e.adresses?.includes(adresse));
 const liste=parAdresse.filter(e=>(filtre==='tous'||e.etat===filtre)&&(!q||[e.subject,e.from,e.compte?.nom,...(e.adresses||[]),e.raison,typesEmail[e.type]||e.type].join(' ').toLocaleLowerCase('fr').includes(q)));
 return <section ref={zone} style={{'--card':theme.card,'--text':theme.text,'--border':theme.border,'--muted':theme.muted}} className="vrm-reception" aria-label={tr('achats.receptionEMails')} data-reception-emails="" data-mode={section}>
 <div hidden={section==='configuration'}>
 <ApercuEmails d={erreur&&!d?null:d} erreur={erreur} lecture={lecture} maintenant={maintenant} quarantaine={quarantaine} preuves={preuves} onActualiser={()=>charger(true)} onVerifier={onVerifier} onJournal={onJournal} onOnglet={onOnglet}/>
 {d&&<details className="vrm-repli vrm-reception-repli" data-reception-liste="">
 <summary>{tr('emails.chercherEMail2')}</summary>

 {Array.isArray(d.adresses)&&d.adresses.length>0&&<div className="vrm-reception-comptes"><span>{tr('emails.compteAdresse')}</span>{(()=>{const ch=comptesDesAdresses(d.adresses);return <ChoixCompte comptes={ch.comptes} nonRelies={ch.nonRelies} valeur={adresse==='toutes'?'':adresse} onChange={v=>{setAdresse(v||'toutes');setMax(10);}}/>;})()}<select id="vrm-reception-compte" className="vrm-compte-select-cache" tabIndex={-1} aria-hidden="true" value={adresse} onChange={e=>{setAdresse(e.target.value);setMax(10);}}><option value="toutes">{tr('emails.tousMesComptes2')}</option>{d.adresses.map(a=><option key={a.adresse} value={a.adresse}>{a.comptes?.length===1?a.comptes[0].nom+' · ':''}{a.adresse}{a.comptes?.length>1?tr('emails.associationCorriger'):''}</option>)}</select>{adresse!=='toutes'&&<small>{d.adresses.find(a=>a.adresse===adresse)?.declaree===false?tr('emails.adresseDeclarerDans'):tr('emails.receptionAutresComptes', { adresse: String(adresse) })}</small>}</div>}

 <div className="vrm-reception-filtres"><ChampRecherche valeur={recherche} onChange={v=>{setRecherche(v);setMax(10);}} label={tr('emails.rechercherDansReception')} placeholder={tr('emails.sujetCompteExpediteur')} micro voix="brut"/>{filtre!=='tous'&&<button type="button" className="vrm-pied-lien" onClick={()=>setFiltre('tous')}>{tr('emails.tousEtats')}</button>}</div>
 {!liste.length&&<p>{emails.length?tr('emails.aucunEMail5'):tr('emails.aucunEMail6')}</p>}
 <ul className="vrm-reception-liste">{liste.slice(0,max).map(e=><li key={e.id}><details><summary aria-label={tr('emails.detailsConservation', { subject: String(e.subject), x: libelle(e.etat) })}><span className="vrm-reception-email-picto"><Picto/></span><span className="vrm-reception-email-titre"><strong>{e.subject}</strong><small className="vrm-reception-email-meta"><span className="vrm-reception-compte-nom" title={e.compte?.nom||''}>{e.compte?.nom||(e.compteAmbigu?tr('emails.compteAmbigu'):tr('emails.compteIdentifier'))}</span>{e.compte?.bloque&&<span className="vrm-reception-bloque" title={e.compte.etatLuLe?tr('emails.etatVintedObserve', { date: String(date(e.compte.etatLuLe)) }):tr('emails.blocageConfirmeProfil')}>{tr('emails.bloque')}</span>}<span>{typesEmail[e.type]||tr('emails.information')} · {date(e.at)}</span></small></span><span className="vrm-reception-etat" data-etat={e.etat}>{libelle(e.etat)}</span><Picto nom="chevron" className="vrm-reception-chevron"/></summary><div className="vrm-reception-contenu">{e.adresses?.length>0&&<p><b>{tr('emails.adressesReception')}</b> · {e.adresses.join(' · ')}</p>}{e.adresses?.length>1&&<p>{tr('emails.plusieursAdressesBoutique')}</p>}{e.compte?.bloque&&<p>{tr('emails.blocageSignaleProfil')}{e.compte.etatLuLe?tr('emails.etatLu', { date: String(date(e.compte.etatLuLe)) }):''}.</p>}{!e.compte&&<p>{e.compteAmbigu?tr('emails.plusieursComptesSont'):tr('emails.associeAdresseBon')}</p>}<p><b>{tr('emails.expediteur')}</b> · {e.from||tr('emails.nonRenseigne')}</p>{e.sourceDate&&<p>{trj('emails.mailDate', { date: date(e.sourceDate) })}</p>}{e.raison&&<p>{e.raison}</p>}<p>{destinationEmail(e)}</p><p className="vrm-reception-note">{tr('emails.vrmGardeE')}</p></div></details></li>)}</ul>
 {liste.length>max&&<button type="button" onClick={()=>setMax(n=>n+10)}>{tr('emails.afficherSuivants')}</button>}
 </details>}
 </div>
 <div hidden={section==='reception'}> {section==='configuration'&&guideOuvert&&<button type="button" className="vrm-email-fermer-guide" onClick={onFermerGuide}>{tr('emails.fermerGuide')}</button>}{d?<ConfigurerTransfert adresses={d.adresses||[]} preuves={preuves} onComptes={onComptes} onDeclarer={onDeclarer} onConfirmer={onConfirmer} onActualiser={charger} ouvert={section==='configuration'&&guideOuvert} adresseInitiale={adresseGuide} onChoixAdresse={onAdresseGuide}/>:erreur?<EtatPanne role="alert" quoi={tr('eap29.panne.transfert')} raison={tr('eap29.panne.rienPerdu')} onReessayer={()=>charger(true)}/>:<p role="status">{tr('emails.lectureTransfert')}</p>}</div>
 </section>;
}

// ── L'APERÇU (2 nov.) ───────────────────────────────────────────────────────
// 1. « Est-ce que mes e-mails arrivent ? » (oui / à vérifier / pas su) et le
//    dernier arrivé ; 2. ce qu'il reste à faire, une ligne par cause, son geste
//    en ambre ; 3. ce que VRM en a fait, en mots simples ; 4. chaque adresse et
//    son dernier e-mail. Les phrases viennent de src/emailsApercu.js, sur les
//    mêmes lectures que l'écran d'avant — aucune règle neuve.
function ApercuEmails({d,erreur,lecture,maintenant,quarantaine,preuves,onActualiser,onVerifier,onJournal,onOnglet}){
 const rep=reponseReception(d,maintenant);
 const gestes=d?gestesEmails({d,quarantaine,preuves}):[];
 const fait=ceQueVrmAFait(d),adresses=arriveesParAdresse(d,maintenant);
 const aller=(g)=>{if(g.vers==='journal')return onJournal?.(g.etat||'','');onOnglet?.(g.vers);};
 // « Rien à faire » ne se dit que si tout ce qui pourrait demander un geste a été LU.
 // (29 déc., revue e-mails #8) « pas su » (`preuves === null`, lecture ratée) ne vaut pas « rien » : ni « rien à faire », et l'écran le dit.
 const toutLu=d&&Array.isArray(quarantaine)&&preuves!=null;
 // (5 nov., chantier G, revues 1.10 et 3.8) Une panne se dit par `EtatPanne` (la raison, UN
 // « Réessayer ») ; « Actualiser » ne s'affiche jamais à côté de « Réessayer ».
 return <div className="vrm-emails-apercu" data-emails-apercu="" data-reponse={rep.etat}>
  {erreur&&!d
   ?<EtatPanne role="alert" data-apercu-reponse={rep.etat} quoi={tr('eap29.panne.reception')} raison={tr('eap29.panne.ranges')} onReessayer={onActualiser}/>
   :<section className="vrm-apercu-reponse" data-apercu-reponse={rep.etat} aria-live="polite">
   <span className="vrm-apercu-pastille" aria-hidden="true"/>
   <div className="vrm-apercu-reponse-texte"><h3>{rep.titre}</h3>{rep.phrase&&<p data-apercu-dernier="">{rep.phrase}</p>}</div>
   {!erreur&&<button type="button" className="vrm-apercu-actualiser" onClick={onActualiser} disabled={lecture}>{lecture?tr('messages.lecture'):tr('emails.actualiser')}</button>}
  </section>}
  {erreur&&d&&<EtatPanne compact role="alert" className="vrm-apercu-alerte" quoi={tr('eap29.panne.relecture')} raison={tr('eap29.panne.dateDe')} onReessayer={onActualiser}/>}
  {d&&(gestes.length>0
   ?<section className="vrm-apercu-bloc" data-apercu-gestes={gestes.length}><h4>{tr('journee.faire')}</h4><ul className="vrm-apercu-lignes">{gestes.map(g=><li key={g.k} data-apercu-geste={g.k} data-n={g.n}><span>{g.phrase}</span><button type="button" className="vrm-apercu-geste" aria-label={`${g.bouton} : ${g.phrase}`} onClick={()=>aller(g)}>{g.bouton}</button></li>)}</ul></section>
   :toutLu?<p className="vrm-apercu-rien" data-apercu-gestes="0">{tr('emails.rienFaireCote')}</p>:null)}
  {d&&quarantaine===null&&<p className="vrm-apercu-note" data-apercu-mis-de-cote="pas-su">{tr('emails.eMailsMis')}</p>}
  {d&&preuves===null&&<p className="vrm-apercu-note" data-apercu-preuves="pas-su">{tr('eap29.preuvesPasSu')}</p>}
  {fait&&<section className="vrm-apercu-bloc" data-apercu-fait={fait.sur}><h4>{tr('emails.vrmFait')}</h4>
   {fait.lignes.length?<ul className="vrm-apercu-lignes">{fait.lignes.map(l=><li key={l.k} data-apercu-famille={l.k} data-n={l.n}><button type="button" className="vrm-apercu-lien" onClick={()=>onJournal?.(l.etat||'',l.type||'')}><span>{l.phrase}</span><span aria-hidden="true">›</span></button></li>)}</ul>:<p className="vrm-apercu-note">{tr('emails.aucunEMail7')}</p>}
   {fait.sur>0&&<p className="vrm-apercu-note" data-apercu-sur={fait.sur}>{tr('eap29.sur',{n:fait.sur})}{fait.plus?' '+tr('eap29.surPlus'):''} {tr('eap29.toucher')}</p>}
  </section>}
  {adresses&&adresses.length>1&&<section className="vrm-apercu-bloc" data-apercu-adresses={adresses.length}><h4>{tr('emails.adresse')}</h4><ul className="vrm-apercu-lignes">{adresses.map(a=><li key={a.adresse} data-apercu-adresse={a.adresse} data-vu={a.vu?'1':'0'}><span className="vrm-apercu-adresse"><b>{a.nom}</b><small>{a.adresse}</small></span><span className="vrm-apercu-quand" data-vu={a.vu?'1':'0'}>{a.phrase}</span></li>)}</ul></section>}
 </div>;
}
