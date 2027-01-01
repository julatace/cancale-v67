import {formaterMontantEbay as montant} from './montantsEbay.js';
import { pucesAffichees, suggLuIci } from './messages/suggestionsSites.js';   // (31 déc.) « Réponses suggérées » d'eBay
import { tr as trEbt, trOu as trOuEbt, monnaie as monnaieTr, localeCourante } from './i18n/index.js';
import { planchersAPublier, seuilMiniEbay, majorationDe } from './ebay/automatismes.js';   // (9 déc., lot espace-ebay) les repères d'une offre
import { reperesOffre } from './ebay/espace.js';
import { EtatSite } from './sites/SiteSoigne.jsx';
import { Groupe } from './natif/Groupe.jsx';
import { useOrdinateur } from './natif/Coque.jsx';
import { Rangee } from './natif/Rangee.jsx';
import { AttenteLignes, LecturesEbay, useLectureEbay, useLecturesEbay } from './ebay/AttenteEbay.jsx';   // (27 déc.) les onglets eBay au téléphone
import { Bouton } from './natif/Bouton.jsx';   // (28 nov.) les pages des sites soignées   // (15 nov., 2e tour) les libellés des gestes nouveaux du journal
import { motsVendeur } from './profilVendeur.js';
import {appelerEbay} from './ebayRequetes.js';
import { usePasLu } from './ebay/PasLuUneFois.jsx';   // (19 déc.) « pas lu » dit une fois en tête de Promotion
import { AlerteArnaque } from './AlerteArnaque.jsx';
import {useReponseIncertaine} from './ebayEtatIncertain.js';
import {lireBrouillon,sauverBrouillon,effacerBrouillonSiIdentique} from './brouillonsMessages.js';
import {bilanCommandeEbay,codesRetraitEbay} from './ebayParcours.js';
import {centimes} from './beneficePaire.js';
import {gardePrixRegle} from './gardePrix.js';   // (1er déc., offres partout) la contre-offre eBay passe aussi par la garde du prix
import CoutsVente from './CoutsVente.jsx';
import './ebay-interface.css';
import './messages/refonte-tel-messages.css';   // (27 déc.) … ni la conversation ouverte celle de Messages
import './ebay/refonte-tel-ebay.css';   // (27 déc.) Messages et Retours ne chargent pas ecrans/Ebay.jsx : la feuille du téléphone n'y arrivait jamais
import './ebay/sobre-ebay.css';   // (28 déc., v18-ebay2) l'espace eBay sobre : carré, encadré, rien ne bouge au chargement
import {offresAffichees} from './ebayOffresVue.js';
import {ecartOffre,pucesContre,sousMini,cleSucces,MOT_MAX} from './ebay/offreCarte.js';   // (24 déc., ebay-finitions2) la carte d'offre : écart, puces, garde, issue
import {etatCommandeEbay} from '../api/_lib/ebay-etat-commande.js';
import {libelleEtatEbay} from './ebay/etatCommandeTexte.js';   // (29 déc., revue) l'état dans la langue de l'app
import {messageEbayNonLu} from '../api/_lib/ebay-messages-nonlus.js';
import {estQuestion,questionsParAnnonce} from './questionsEbay.js';
import {trierRecents,sansDoublons} from './ordreConversations.js';
import {etatEnvoiEbay} from './envoiFil.js';
import {EnvoiDansFil,FilPasLu,FilIllisible} from './composants/EnvoiDansFil.jsx';
import {useBrouillonCommande} from './brouillonsCommandesEbay.js';
import {useConversationFocus} from './conversationFocus.js';
import {createPortal} from 'react-dom';
import React,{useEffect,useState,useRef} from 'react';
import { useNouveautes, MarqueNouveau } from './vu/Nouveaute.jsx';   // (24 déc., litiges-sites) un nouveau retour / une nouvelle annulation = « Nouveau » sur eBay · Retours
import { retourAControler } from './ebay/retourControle.js';   // (9 déc., lot ebay-retour-video) « Contrôler la paire » d'un retour arrivé
import { lazySur } from './chargementSur.js';
// (11 déc., lot ebay-tout-dans-vrm) « rien à faire sur eBay » : objet non reçu, retour reçu, annulation par le vendeur.
import { ReclamationsEbay, RetourRecuEbay, AnnulerCommandeEbay, etatRetourMots, retourARecevoir } from './ebay/GestesApresVenteEbay.jsx';
import EtiquetteRetourEbay from './ebay/EtiquetteRetourEbay.jsx';   // (22 déc., ebay-plus-22dec) SON étiquette de retour (transporteur + suivi), jamais achetée
import { limiteRetourTexte } from './ebay/retoursLimite.js';
const ControleRetourEbay=lazySur(()=>import('./ebay/ControleRetourEbay.jsx'));
import { publierAchatsSite } from './achats/nombresAchatsSites.js';
import { publierTuilesSite } from './achats/tuilesAchatsSites.js';
import { nomCompteVente } from './plateformes.js';   // (5 déc.) le nom du compte d'un achat (filtre Comptes d'Achats)   // (4 déc. soir, A2) les achats eBay dans la grille de la vitrine d'Achats
import { useVueAchatsVitrine } from './achats/vitrineRetraits.js';   // (25 nov.) le nombre d'achats eBay montrés (filtre par plateforme d'Achats)
// (5 nov., chantier G) Messages · eBay : « Actualiser » est le bouton commun (jetons), plus un bouton aux couleurs écrites en dur.
import {BoutonBase} from './composants/Bouton.jsx';
// (28 nov., lot ebay-crm) La fiche acheteur (ouverte par l'hôte d'App.jsx) et les modèles de réponse du CRM.
import {ouvrirFicheAcheteur} from './crm/api.js';
import ModelesReponse from './crm/ModelesReponse.jsx';
import { tr } from './i18n/index.js';
// (9 déc., ebay-fiche-texte) Les réponses remplies avec les infos certaines de CETTE paire ; un toucher remplit, rien ne part seul.
const ReponsesQuestion = lazySur(() => import('./ebay/ReponsesQuestion.jsx'));
const QuestionGestes = lazySur(() => import('./ebay/gerer/QuestionGestes.jsx'));   // (23 déc., lot ebay-gestion) points 27, 29, 18
// (22 déc., ebay-plus-22dec) Les réponses rapides de Vinted (mesures, envoi groupé…), la MÊME règle et les MÊMES modèles
// (`vrm_reponses_rapides`, src/ReponsesRapidesApp.jsx), comme Leboncoin et Vestiaire : les mêmes gestes sur chaque site.
const ReponsesRapidesEbay = lazySur(() => import('./ebay/ReponsesRapidesEbay.jsx'));

// (6 nov., vitesse 2) Le portail des conversations vit dans ChatPortal.jsx : Messages
// (Vinted) s'en sert sans charger les écrans eBay (chargés à la demande). Ré-exporté.
export {ResponsiveChatPortal} from './ChatPortal.jsx';

export {appelerEbay} from './ebayRequetes.js';
const styleUI=C=>({input:{width:'100%',padding:'9px 10px',border:`1px solid ${C.border}`,borderRadius:12,color:C.text,background:C.card,fontFamily:'inherit',fontSize:13,boxSizing:'border-box'},button:{padding:'9px 12px',minHeight:44,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,background:C.card,fontFamily:'inherit',fontSize:13,fontWeight:600,cursor:'pointer'},label:{display:'grid',gap:5,fontSize:12,color:C.muted}});
const Erreur=({message})=>message?<p role="status" style={{fontSize:12,lineHeight:1.5}}>{message}</p>:null;
// (16 octobre, revue) Le titre d'un onglet qui redit l'onglet (« Messages eBay »
// sous l'onglet « Messages ») est caché au téléphone, gardé pour les lecteurs
// d'écran : la classe `vrm-ebay-titre-onglet` (ebay-interface.css).
const heureCourte=d=>{const t=Date.parse(d || '');if(!Number.isFinite(t))return '';const x=new Date(t),n=new Date();return x.toDateString()===n.toDateString()?x.toLocaleTimeString(localeCourante(),{hour:'2-digit',minute:'2-digit'}):x.toLocaleDateString(localeCourante(),{day:'numeric',month:'short'});};
const corpsLisible=body=>/<(?:div|p|span|br|a)\b/i.test(body || '')?String(body).replace(/<br\s*\/?\s*>|<\/p>/gi,'\n').replace(/<\/?[a-z][^>]*>/gi,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&'):body;

export function EbayCommande({order,ouvrir=false,costs={},onCosts,owner,compte='principal',headers,confirm,theme:C,achatLu=null}){
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const S=styleUI(C),[open,setOpen]=useState(ouvrir),[data,setData]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[carriers,setCarriers]=useState(null),[carrier,setCarrier]=useState(''),[tracking,setTracking]=useState(''),[copie,setCopie]=useState('');
 const draft=useBrouillonCommande(owner,compte,order.orderId),body=draft.body,subject=draft.subject;
 async function relire(){setBusy(true);setMessage('');try{setData(await call('commande',{orderId:order.orderId},headers));}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 useEffect(()=>{if(open && !data)relire();},[open]);
 async function transporteurs(){if(carriers)return;try{const j=await call('transporteurs',{},headers);setCarriers(j.carriers || []);}catch(e){setMessage(e.message);}}
 const frais=data?.order?.pricingSummary,ship=data?.order?.fulfillmentStartInstructions?.[0]?.shippingStep?.shipTo;
 const adresse=ship?.contactAddress;
 const etat=etatCommandeEbay(data?.order),peutExpedier=etat.peutExpedier;
 const adresseTexte=ship?[ship.fullName,adresse?.addressLine1,adresse?.addressLine2,[adresse?.postalCode,adresse?.city].filter(Boolean).join(' '),adresse?.countryCode].filter(Boolean).join('\n'):'';
 return <details className="vrm-ebay-order-actions" open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary style={{minHeight:44,display:'flex',alignItems:'center'}}>{trEbt('ebcmd.gerer')}</summary>
  <div style={{padding:'8px 0',display:'grid',gap:12}}>
   <Erreur message={message}/>{busy && <span style={{fontSize:12,color:C.muted}}>{trEbt('ebcmd.lecture')}</span>}
   {data && <>
    <div className="vrm-ebay-order-state">{libelleEtatEbay(etat)}</div>
    {/* (24 déc., ebay-finitions2, point 49) La NOTE de l'acheteur au paiement (Fulfillment `buyerCheckoutNotes`) : une consigne
        d'envoi, montée sur la commande À ENVOYER, lue à chaque ouverture et jamais gardée (l'historique la retire, ebay-historique.js). */}
    {peutExpedier && typeof data.order.buyerCheckoutNotes==='string' && data.order.buyerCheckoutNotes.trim() ? <p className="vrm-ebay-order-note" data-ebay-note-acheteur="" style={{fontSize:13,margin:0,padding:'8px 10px',border:`1px solid ${C.border}`,borderRadius:10}}><b>{tr('ebf2.commande.note')}</b> « {data.order.buyerCheckoutNotes.trim().slice(0,500)} »</p> : null}
    <section aria-label={tr('td.articlesCommandeEbay')} className="vrm-ebay-order-items"><h3>{trEbt('ebcmd.contenu')}</h3>{data.order.lineItems?.length?data.order.lineItems.map((li,i)=><div className="vrm-ebay-order-item" key={li.lineItemId || i}><div><b>{li.title || trEbt('ebcmd.sansTitre')}</b><small>{li.sku?trEbt('ebcmd.reference',{sku:li.sku})+' · ':''}{Number.isInteger(li.quantity) && li.quantity>0?trEbt('ebcmd.quantite',{n:li.quantity}):trEbt('ebcmd.quantiteInconnue')}</small></div><span>{montant((li.discountedLineItemCost || (li.discounts?.length?null:li.lineItemCost))?.value,(li.discountedLineItemCost || li.lineItemCost)?.currency)}</span></div>):<p>{trEbt('ebcmd.detailAbsent')}</p>}</section>
    {onCosts && <EbayBenefice order={data.order} costs={costs} achatLu={achatLu} onCosts={onCosts} theme={C}/>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10,fontSize:12}}>
     <div><b>{trEbt('ebcmd.commande',{id:order.orderId})}</b><div style={{color:C.muted,marginTop:4}}>{trEbt('ebcmd.acheteur',{nom:data.order.buyer?.username || '—'})}</div>{data.order.buyer?.username && !String(data.order.buyer.username).includes('*') && <button type="button" data-crm-fiche-commande="" style={{...S.button,marginTop:6,minHeight:44}} onClick={()=>ouvrirFicheAcheteur({acheteur:data.order.buyer.username,compte})}>{trEbt('crm.fiche.ouvrir')}</button>}<div style={{marginTop:4}}>{trEbt('ebcmd.total',{montant:montant(frais?.total?.value,frais?.total?.currency)})}</div></div>
     <div><b>{trEbt('ebcmd.livraison')}</b>{ship?<div style={{color:C.muted,lineHeight:1.5,marginTop:4}}>{ship.fullName}<br/>{[adresse?.addressLine1,adresse?.addressLine2].filter(Boolean).join(' ')}<br/>{[adresse?.postalCode,adresse?.city,adresse?.countryCode].filter(Boolean).join(' ')}{adresseTexte && <div><button type="button" style={{...S.button,marginTop:6}} onClick={async()=>{try{await navigator.clipboard.writeText(adresseTexte);setCopie(trEbt('ebcmd.adresseCopiee'));}catch(_){setCopie(trEbt('ebcmd.copieIndispo'));}}}>{trEbt('ebcmd.copierAdresse')}</button><span role="status" style={{display:'block',marginTop:4}}>{copie}</span></div>}</div>:<div style={{color:C.muted}}>{trEbt('ebcmd.adresseAbsente')}</div>}</div>
    </div>
    <div style={{fontSize:12}}><b>{trEbt('ebcmd.suivi')}</b>{data.fulfillments===null?<p>{trEbt('ebcmd.suiviIllisible')}</p>:data.fulfillments.length?data.fulfillments.map((f,i)=><div key={f.fulfillmentId || i} style={{marginTop:5,color:C.muted}}>{f.shippingCarrierCode || trEbt('ebcmd.transporteur')} · {f.shipmentTrackingNumber || trEbt('ebcmd.numeroAbsent')}{f.shippedDate?` · ${new Date(f.shippedDate).toLocaleDateString(localeCourante())}`:''}</div>):<p style={{color:C.muted}}>{trEbt('ebcmd.aucuneExpedition')}</p>}</div>
    {peutExpedier && <details onToggle={e=>{if(e.currentTarget.open)transporteurs();}}><summary style={{fontSize:13,cursor:'pointer',fontWeight:600,minHeight:44,display:'flex',alignItems:'center'}}>{trEbt('ebcmd.enregistrerExpedition')}</summary>
     <div style={{display:'grid',gap:8,marginTop:8}}>
      <label style={S.label}>{trEbt('ebcmd.transporteur')}<select aria-label={tr('td.transporteurEbay')} value={carrier} onChange={e=>setCarrier(e.target.value)} style={S.input}><option value="">{trEbt('ebcmd.choisirTransporteur')}</option>{(carriers || []).map(c=><option key={c.code} value={c.code}>{c.label}</option>)}</select></label>
      <label style={S.label}>{trEbt('ebcmd.numeroSuivi')}<input aria-label={tr('td.numeroSuiviEbay')} value={tracking} onChange={e=>setTracking(e.target.value)} style={S.input}/></label>
      <button type="button" disabled={busy || !carrier || !tracking.trim() || data.fulfillments===null} style={S.button} onClick={async()=>{
       if(!await confirm({title:trEbt('ebcmd.conf.titre'),desc:trEbt('ebcmd.conf.desc',{id:order.orderId,suivi:`${carrier} · ${tracking}`}),ok:trEbt('ebcmd.enregistrerSuivi'),cancel:trEbt('ebcmd.annuler')}))return;
       setBusy(true);setMessage('');try{const j=await call('expedier',{orderId:order.orderId,shippingCarrierCode:carrier,trackingNumber:tracking,confirme:true},headers,{write:true});await relire();setMessage(j.deja?trEbt('ebcmd.suiviDeja'):trEbt('ebcmd.expeditionFaite'));}catch(e){setMessage(e.message);}finally{setBusy(false);}
      }}>{trEbt('ebcmd.enregistrerSuivi')}</button>
     </div>
    </details>}
    <details><summary style={{fontSize:13,cursor:'pointer',fontWeight:600,minHeight:44,display:'flex',alignItems:'center'}}>{trEbt('ebcmd.ecrire')}</summary><div style={{display:'grid',gap:8,marginTop:8}}>
     <label style={S.label}>{trEbt('ebcmd.objet')}<input aria-label={tr('td.objetMessageEbay')} maxLength={200} value={subject} onChange={e=>draft.modifier({subject:e.target.value})} style={S.input}/></label>
     <label style={S.label}>{trEbt('ebcmd.message')}<textarea aria-label={tr('td.messageAcheteurEbay')} maxLength={2000} rows={4} value={body} onChange={e=>draft.modifier({body:e.target.value})} style={S.input}/></label>
     {body && <small style={{color:C.muted}}>{draft.saved?trEbt('ebcmd.brouillonGarde'):trEbt('ebcmd.brouillonNon')}</small>}
     <button type="button" style={S.button} disabled={busy || !body.trim() || !subject.trim()} onClick={async()=>{
      const sent={body,subject};
      if(!await confirm({title:trEbt('ebcmd.envoyerA',{nom:data.order.buyer?.username || trEbt('ebcmd.lacheteur')}),desc:`${trEbt('ebcmd.commande',{id:order.orderId})}\n${subject}\n\n${body}`,ok:trEbt('ebcmd.envoyer'),cancel:trEbt('ebcmd.annuler')}))return;
      setBusy(true);setMessage('');try{await call('messageacheteur',{orderId:order.orderId,...sent,confirme:true},headers,{write:true});draft.effacerEnvoye(sent);setMessage(trEbt('ebcmd.envoye'));}catch(e){setMessage(e.message);}finally{setBusy(false);}
     }}>{trEbt('ebcmd.envoyer')}</button>
    </div></details>
    {peutExpedier && <AnnulerCommandeEbay compte={compte} orderId={order.orderId} headers={headers} confirm={confirm} onAnnulee={()=>relire()}/>}
   </>}
   <button type="button" disabled={busy} onClick={relire} style={{...S.button,justifySelf:'start'}}>{trEbt('ebcmd.actualiser')}</button>
  </div>
 </details>;
}

export function EbayMessages({compte='principal',owner,cible,onClearCible,headers,confirm,theme:C,compo,paireDe}){
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const selection=useRef(null);
 // (4 nov.) « Questions » (défaut) : une ligne par annonce, la question à traiter
 // d'abord (src/questionsEbay.js) ; « Tout » : la liste des échanges d'avant.
 const [vue,setVue]=useState('questions');
 const S=styleUI(C),[rows,setRows]=useState(null),[selected,setSelected]=useState(null),[body,setBody]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(1),[pages,setPages]=useState(null),[search,setSearch]=useState(''),[historySearch,setHistorySearch]=useState(''),[draftOK,setDraftOK]=useState(true),[codeCopie,setCodeCopie]=useState('');
 // (12 nov.) L'envoi se voit DANS le fil (src/envoiFil.js) : { id, etat, texte } ; la lecture de la liste ratée est gardée à part (≠ vide).
 const [envoiFil,setEnvoiFil]=useState(null),[lectureKo,setLectureKo]=useState(false);
 const fermerConversation=()=>{selection.current=null;setSelected(null);};
 const chatPanel=useConversationFocus(selected?.id,fermerConversation);
 const resultatIncertain=useReponseIncertaine(owner,compte,selected?.id);
 const selectMessage=m=>{selection.current=m.id;setSelected(m);setEnvoiFil(e=>e && e.id===m.id?e:null);setBody(lireBrouillon(owner,compte,m.id));setDraftOK(true);setHistorySearch('');setCodeCopie('');setMessage('');};
 const modifierBody=v=>{setBody(v);if(selected)setDraftOK(sauverBrouillon(owner,compte,selected.id,v));};
 const cibleOuverte=useRef(null);
 useEffect(()=>{
  if(!cible || !rows || cibleOuverte.current===cible.id)return;
  let stop=false;cibleOuverte.current=cible.id;
  const m=rows.find(m=>String(m.id)===cible.id && (!cible.itemId || String(m.itemId)===cible.itemId));
  if(m){selectMessage(m);return;}
  if(cible.itemId)call('message',{messageId:cible.id,itemId:cible.itemId},headers).then(j=>{if(!stop && j.message && String(j.message.id)===cible.id && String(j.message.itemId)===cible.itemId){selectMessage(j.message);setRows(p=>[...(p || []),j.message]);}}).catch(e=>{if(!stop)setMessage(e.message);});
  return()=>{stop=true;};
 },[cible?.id,rows]);
 async function charger(next=1){setBusy(true);setMessage('');setLectureKo(false);try{const j=await call('messages',{page:next},headers);if(!Array.isArray(j.messages))throw new Error(trEbt('ebmsg.illisibles'));setRows(p=>next===1?j.messages:[...new Map([...(p || []),...j.messages].map(m=>[m.id,m])).values()]);setPage(next);setPages(j.totalPages);setSelected(p=>p?(j.messages.find(m=>m.id===p.id && m.itemId===p.itemId) || p):p);}catch(e){setMessage(e.message);setLectureKo(true);}finally{setBusy(false);}}
 useEffect(()=>{charger();},[]);
 async function relireEchange(){
  const m=selected;if(!m?.itemId)return;
  setBusy(true);setMessage('');
  try{
   const j=await call('message',{messageId:m.id,itemId:m.itemId},headers);
   if(String(j.message?.id)!==String(m.id) || String(j.message?.itemId)!==String(m.itemId))throw new Error(trEbt('ebmsg.pasRelu'));
   setRows(p=>p?.map(x=>x.id===m.id?j.message:x));
   if(selection.current===m.id){setSelected(j.message);setMessage(trEbt('ebmsg.relu'));}
   resultatIncertain.marquer(false);
  }catch(e){if(selection.current===m.id)setMessage(e.message);}
  finally{setBusy(false);}
 }
 // (12 nov.) Le même échange rendu deux fois par eBay (même n° de message) : une ligne, la copie la plus fraîche.
 const affiches=trierRecents(sansDoublons(rows || [],m=>m && m.id!=null?String(m.id):'',m=>m && m.date).filter(m=>`${m.sender} ${m.subject} ${m.titre} ${m.body} ${(m.responses || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())),m=>m&&m.date); // (11 nov.) le plus récent en haut, par horodatage
 const groupes=questionsParAnnonce(affiches);
 const groupeSel=selected && estQuestion(selected)?questionsParAnnonce(rows || []).find(g=>g.itemId===String(selected.itemId)) || null:null;
 const nVus=vue==='questions'?groupes.length:affiches.length;
 // (1er nov.) La présentation de Messages · Vinted (liste · fil · fiche de la
 // paire) par la composition PARTAGÉE de l'app (`compo`, passée par App.jsx).
 // Les gestes restent EXACTEMENT ceux d'avant : répondre (`repondre`, sur SON
 // clic, confirmé), relire l'échange, copier un code, charger la suite. La fiche
 // et le N° viennent de `paireDe` (App.jsx) : l'ItemID de l'échange, puis le SKU
 // VRM-{n°} de CETTE annonce (§5) — sans ItemID, « Pas reliée ».
 const {LigneConv,CadreFil,TeteFil,BulleConv,RapidesConv,ComposeConv,PiedSansEnvoi,FicheConvVolet,rapides}=compo;
 async function envoyer(){
  const m=selected,texte=body;if(!m || !m.itemId || !estQuestion(m) || busy || resultatIncertain.value || !texte.trim())return;
  if(!await confirm({title:trEbt('ebmsg.conf.titre',{nom:m.sender || trEbt('ebmsg.cetAcheteur')}),desc:`${m.titre || m.subject}\n\n${texte}`,ok:trEbt('ebmsg.conf.ok'),cancel:trEbt('ebcmd.annuler')}))return;
  setBusy(true);setMessage('');setEnvoiFil({id:m.id,etat:'envoi',texte});try{await call('repondre',{itemId:m.itemId,messageId:m.id,body:texte,confirme:true},headers,{write:true});effacerBrouillonSiIdentique(owner,compte,m.id,texte);setRows(p=>p?.map(x=>x.id===m.id?{...x,responses:[...(x.responses || []),texte]}:x));setSelected(p=>p?.id===m.id?{...p,responses:[...(p.responses || []),texte]}:p);setEnvoiFil({id:m.id,etat:'ok',texte,dejaLu:true});if(selection.current===m.id){setBody(current=>current===texte?'':current);}}catch(e){setEnvoiFil({id:m.id,etat:etatEnvoiEbay(e),texte});if(e.reason==='incertain')resultatIncertain.marquer(true);if(selection.current===m.id)setMessage(e.message);}finally{setBusy(false);}
 }
 const paireSel=selected && paireDe?paireDe(selected):null;
 const codes=selected?codesRetraitEbay([selected.body,...(selected.responses || [])]):[];
 const q=historySearch.toLowerCase();
 return <section data-messagerie-site="ebay" data-ebt-n={rows===null?'attente':nVus}><div className="ebt-tete-msg" style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}><h2 className="vrm-ebay-titre-onglet" style={{margin:0,fontSize:20,color:C.text}}>{trEbt('etel.msg.titre')}</h2><button type="button" className="sb-rond" disabled={busy} aria-busy={busy?'true':undefined} aria-label={trEbt('ss.cx.actualiser')} title={trEbt('ss.cx.actualiser')} data-ebay-messages-relire="" onClick={()=>{cibleOuverte.current=null;charger();}} style={{marginLeft:'auto'}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg></button></div><Erreur message={(rows===null && lectureKo) || selected?'':message}/>{/* (12 nov.) Échange ouvert : la phrase est dite au pied du fil, une seule fois. */}
  {cible && <p style={{fontSize:12}}>{trEbt('ebmsg.selectionne')} <button type="button" className="sb-lien" style={{minHeight:44}} onClick={onClearCible}>{trEbt('ebmsg.tous')}</button>{rows && !rows.some(m=>String(m.id)===cible.id) && <span role="status"> · {trEbt('ebmsg.pasDansPage')}</span>}</p>}
  <div className="vrm-message-workspace"><div className="vrm-inbox-column">{Array.isArray(rows) && rows.length>0 && <input type="search" aria-label={tr('td.rechercherMessageEbay')} value={search} onChange={e=>setSearch(e.target.value)} placeholder={tr('td.rechercherEchange')} style={{...S.input,marginBottom:10}}/>}
   <div className="vrm-seg vrm-ebay-q-vue" role="group" aria-label={tr('td.echangesEbay')} style={{marginBottom:10}}>{[['questions',trEbt('etel.msg.questions'),groupes.length],['tout',trEbt('etel.msg.tout'),affiches.length]].map(([v,l,n])=><button key={v} type="button" className="vrm-seg-btn" aria-pressed={vue===v} data-ebay-vue={v} onClick={()=>setVue(v)}>{l}{rows?<span className="ebt-n" hidden>{n}</span>:null}</button>)}</div>
   {busy && rows===null && <><p className="ebt-lecture" style={{fontSize:12,color:C.muted}}>{trEbt('etel.msg.lecture')}</p><AttenteLignes n={6} forme="message" recherche/></>}
   {/* (12 nov.) Lecture ratée ≠ vide : jamais « Aucune question » sur une liste qu'eBay n'a pas rendue. */}
   {!busy && rows===null && lectureKo && <FilIllisible attrs={{'data-ebay-lecture':'pas-su'}} texte={tr('ta17.ebayMsgKo')} onRelire={()=>{cibleOuverte.current=null;charger();}}/>}
   {rows && !nVus && <p className="ebt-vide" style={{fontSize:12,color:C.muted}} data-ebay-vide={vue}>{trEbt(vue==='questions'?'etel.msg.aucuneQuestion':'etel.msg.aucunEchange')}</p>}
   {vue==='questions' && <div className="vrm-msg-list" data-ebay-questions={groupes.length} style={{display:groupes.length?undefined:'none'}}>{groupes.map(g=>{const m=g.aTraiter;const p=paireDe?paireDe(m):null;const t=Date.parse(m.date || '');const apercu=corpsLisible(m.body || '').replace(/\s+/g,' ').trim();
    return <LigneConv key={g.itemId} nouveau={{genre:'ebay',id:'q:'+g.itemId,t:Number.isFinite(t)?t:null}} actif={!!selected && estQuestion(selected) && String(selected.itemId)===g.itemId} onClick={()=>selectMessage(m)} style={{color:C.text}}
     attrs={{'data-ebay-question-annonce':g.itemId,'data-q-n':g.questions.length,'data-q-sans':g.nSans,'data-q-cible':m.id,'data-nonlu':g.nSans?'1':undefined,'data-conv-num':p && p.num?p.num:undefined}}
     ariaLabel={[(p && p.titre) || g.titre,p && p.num?`N°${p.num}`:'',g.nSans?trEbt('ebmsg.sansReponse',{n:g.nSans}):''].filter(Boolean).join(' ')}
     photo={p && p.photo} nom={m.sender || 'Acheteur'} sensible quand={Number.isFinite(t)?t:null} couleurHeure={g.nSans?C.accent:C.muted}
     titre={(p && p.titre) || g.titre} num={p && p.num} etat={g.questions.length>1?{k:'questions',t:`${g.questions.length} questions`}:null} extrait={apercu || m.subject || ''} couleurExtrait={g.nSans?C.text:C.muted}
     point={g.nSans?C.accent:null}/>;})}</div>}
   <div className="vrm-msg-list" style={{display:vue==='tout' && affiches.length?undefined:'none'}}>{affiches.map(m=>{const aRepondre=messageEbayNonLu(m);const apercu=corpsLisible(m.body || '').replace(/\s+/g,' ').trim();const nom=m.sender || 'Acheteur',sujet=m.subject || m.titre || '',heure=heureCourte(m.date);const p=paireDe?paireDe(m):null;const t=Date.parse(m.date || '');
    return <LigneConv key={m.id} nouveau={{genre:'ebay',id:'msg:'+m.id,t:Number.isFinite(t)?t:null}} actif={selected?.id===m.id} onClick={()=>selectMessage(m)} style={{color:C.text}}
     attrs={{'data-ebay-message':m.id,'data-nonlu':aRepondre?'1':undefined,'data-conv-num':p && p.num?p.num:undefined,'data-conv-item':m.itemId || undefined}}
     ariaLabel={[nom,sujet,heure,aRepondre?trEbt('ebmsg.pasRepondu'):''].filter(Boolean).join(' ')}
     photo={p && p.photo} nom={nom} sensible quand={Number.isFinite(t)?t:null} couleurHeure={aRepondre?C.accent:C.muted}
     titre={(p && p.titre) || m.titre || ''} num={p && p.num} extrait={apercu || sujet} couleurExtrait={aRepondre?C.text:C.muted}
     point={aRepondre?C.accent:null}/>;})}</div>
   {rows && ((pages!=null && page<pages) || (pages==null && rows.length>=50*page)) && <button type="button" disabled={busy} onClick={()=>charger(page+1)} className="ebt-suite" style={{...S.button,marginTop:10}}>{trEbt('etel.suite')}</button>}
   <p className="ebt-note" style={{fontSize:11,color:C.muted}}>{trEbt('etel.msg.jours')}</p>
  </div><div className="vrm-chat-column">
   {selected?<CadreFil etiquette={trEbt('a11y.conversationSur',{site:'eBay'})} onFermer={fermerConversation} refPanneau={chatPanel}>
    <TeteFil onFermer={fermerConversation} libelleFermer={trEbt('ebmsg.fermer')} nom={selected.sender || trEbt('ebmsg.acheteur')} sensible titre={selected.titre || selected.subject} compte="eBay"/>
    {selected.sender && !String(selected.sender).includes('*') && <div style={{padding:'0 16px 8px',flexShrink:0}}><button type="button" data-crm-fiche-message="" style={{...S.button,minHeight:44}} onClick={()=>ouvrirFicheAcheteur({acheteur:selected.sender,compte})}>{trEbt('crm.fiche.ouvrir')}</button></div>}
    {codes.length>0 && <div style={{display:'flex',flexWrap:'wrap',gap:6,padding:8}}>{codes.map(code=><button key={code} type="button" aria-label={trEbt('ebmsg.copierCode',{code})} style={S.button} onClick={async()=>{try{await navigator.clipboard.writeText(code);setCodeCopie(code);}catch(_){setCodeCopie('erreur');}}}>{code} · {codeCopie===code?trEbt('ebmsg.copie'):trEbt('ebmsg.copier')}</button>)}{codeCopie==='erreur' && <span role="status" style={{fontSize:11}}>{trEbt('ebmsg.copieKo')}</span>}</div>}
    <div style={{padding:'0 16px 8px',flexShrink:0}}><input type="search" aria-label={tr('td.rechercherConversationEbay')} placeholder={tr('td.rechercherMessageOuCode')} value={historySearch} onChange={e=>setHistorySearch(e.target.value)} style={S.input}/></div>
    {groupeSel && groupeSel.questions.length>1 && <div className="vrm-seg vrm-ebay-q-nav" role="group" aria-label={tr('td.questionsAnnonce')} data-q-nav={groupeSel.questions.length} style={{margin:'0 16px 8px'}}>{groupeSel.questions.map((q,i)=><button key={q.id} type="button" className="vrm-seg-btn" aria-pressed={q.id===selected.id} data-q-aller={q.id} data-q-sans-reponse={messageEbayNonLu(q)?'1':undefined} onClick={()=>selectMessage(q)}>{i+1}</button>)}</div>}
    <div className="vrm-chat-history" style={{flex:1,overflow:'auto',padding:16,display:'flex',flexDirection:'column',gap:8}}>
     {/* (11 nov., anti-arnaque) Le message lu n'est PROUVÉ de l'acheteur que pour une question d'acheteur ; ses réponses ne sont jamais lues. */}
     <AlerteArnaque site="ebay" lien={selected.itemId?`https://www.ebay.fr/itm/${encodeURIComponent(selected.itemId)}`:''} messages={[{t:corpsLisible(selected.body),deMoi:estQuestion(selected)?false:null},...(selected.responses || []).map(r=>({t:corpsLisible(r),deMoi:true}))]}/>
     {corpsLisible(selected.body).toLowerCase().includes(q) && <BulleConv moi={false} qui="L’acheteur" texte={corpsLisible(selected.body)} quand={Date.parse(selected.date || '') || null} avecDate traduire={corpsLisible(selected.body)}/>}
     {historySearch && ![selected.body,...(selected.responses || [])].some(r=>corpsLisible(r).toLowerCase().includes(q)) && <p style={{fontSize:12,color:C.muted}}>{trEbt('ebmsg.aucunRecherche')}</p>}
     {(selected.responses || []).filter(r=>corpsLisible(r).toLowerCase().includes(q)).map((r,i)=><BulleConv key={i} moi qui="Toi" texte={corpsLisible(r)}/>)}
     {/* (12 nov.) Un échange listé dont le texte n'est pas arrivé : « pas encore lu · Relire », jamais un fil vide. */}
     {!historySearch && !corpsLisible(selected.body).trim() && !(selected.responses || []).length && (selected.itemId ? <FilPasLu onRelire={relireEchange}/> : <FilIllisible texte={tr('ta17.d.ebaySansTexte')} onRelire={()=>{cibleOuverte.current=null;charger();}}/>)}
     {envoiFil && envoiFil.id===selected.id && <EnvoiDansFil envoi={envoiFil} Bulle={BulleConv} site="eBay" onReessayer={envoyer} reessayerDesactive={busy || !body.trim()} dejaLu={envoiFil.dejaLu===true}/>}
    </div>
    {selected.itemId && estQuestion(selected) ? <div className="vrm-chat-foot" style={{borderTop:`1px solid ${C.border}`,background:C.card}}>
     <Erreur message={message}/>{body && <small style={{display:'block',color:C.muted,marginBottom:6}}>{draftOK?trEbt('ebcmd.brouillonGarde'):trEbt('ebmsg.brouillonNon')}</small>}
     <React.Suspense fallback={null}><ReponsesQuestion paire={paireSel} question={corpsLisible(selected.body || '')} onChoisir={modifierBody}/></React.Suspense>
     {pucesAffichees(suggLuIci(), 'ebay', compte) ? <React.Suspense fallback={null}><ReponsesRapidesEbay question={corpsLisible(selected.body || '')} reponses={(selected.responses || []).map(corpsLisible)} acheteur={selected.sender || ''} article={selected.titre || ''} onChoisir={modifierBody}/></React.Suspense> : null}
     <ModelesReponse headers={headers} compte={compte} vars={{acheteur:selected.sender || '',article:selected.titre || '',suivi:null}} onChoisir={modifierBody}/>
     <RapidesConv liste={rapides()} onChoisir={modifierBody} desactive={busy}/>
     <ComposeConv site="ebay" valeur={body} onChange={v=>modifierBody(String(v).slice(0,2000))} onEnvoyer={envoyer} etiquette="Réponse au message eBay" libelleEnvoyer="Envoyer la réponse" placeholder={tr('td.ecrisReponse')}
      envoiBloque={busy || resultatIncertain.value || !body.trim() || !selected.itemId || !estQuestion(selected)} enCours={busy} attrsChamp={{maxLength:2000}}/>
     {/* (23 déc., lot ebay-gestion) Traduire SA réponse (sur l'appareil), répondre en public, proposer un prix : src/ebay/gerer/QuestionGestes.jsx. */}
     <React.Suspense fallback={null}><QuestionGestes compte={compte} headers={headers} confirm={confirm} itemId={selected.itemId} messageId={selected.id} question={corpsLisible(selected.body || '')} reponse={body} onReponse={modifierBody} onEnvoye={(texte)=>{effacerBrouillonSiIdentique(owner,compte,selected.id,texte);setRows(p=>p?.map(x=>x.id===selected.id?{...x,responses:[...(x.responses || []),texte]}:x));setSelected(p=>p?.id===selected.id?{...p,responses:[...(p.responses || []),texte]}:p);setBody('');}}/></React.Suspense>
     {resultatIncertain.value && <div style={{fontSize:12,color:C.muted}}><p>{trEbt('ebmsg.incertain')}</p><button type="button" style={S.button} disabled={busy || !selected.itemId} onClick={relireEchange}>{trEbt('ebmsg.relire')}</button></div>}
    </div> : selected.itemId ? <PiedSansEnvoi attrs={{'data-ebay-pas-question':selected.type || 'inconnu'}} lien={`https://www.ebay.fr/itm/${encodeURIComponent(selected.itemId)}`} texteLien={trEbt('ebmsg.ouvrirAnnonce')} raison={trEbt('ebmsg.pasQuestion')}><Erreur message={message}/>{selected.sender && !String(selected.sender).includes('*') && <button type="button" data-crm-ecrire-message="" style={{...S.button,minHeight:44}} onClick={()=>ouvrirFicheAcheteur({acheteur:selected.sender,compte,ecrire:{itemId:selected.itemId,article:selected.titre || ''}})}>{trEbt('crm.fiche.ecrire',{acheteur:selected.sender})}</button>}</PiedSansEnvoi>
    : <PiedSansEnvoi lien="https://www.ebay.fr/" texteLien={trEbt('ebmsg.ouvrirEbay')} raison={trEbt('ebmsg.sansAnnonce')}><Erreur message={message}/></PiedSansEnvoi>}
   </CadreFil>:<div className="vrm-chat-empty"><span>{trEbt('ebmsg.choisis')}</span><small>{trEbt('ebmsg.choisisPhrase')}</small></div>}
  </div>{!selected ? <FicheConvVolet site="ebay" etat="aucune"/> : <FicheConvVolet site="ebay" etat={paireSel?'reliee':'non-reliee'} fc={paireSel} raison={trEbt('ebmsg.nonRattache')}/>}</div>
 </section>;
}

// (9 déc., lot espace-ebay) `reperes` : { numDe(itemId), fiches(), achats() } posés par l'app ⇒ à côté de chaque offre, le N°
// de l'annonce (par IDENTITÉ : le lien posé, jamais le titre), son prix mini et son prix d'achat (la publication des planchers,
// `planchersAPublier`, propriétaire de la règle) — pour trancher à SA main. Rien n'est accepté tout seul (§3).
function ReperesOffre({r}){
 if(r===undefined)return null;
 const eur=(c)=>c==null?'—':monnaieTr(c/100,'EUR');
 if(!r.num)return <div className="vrm-ebay-offre-reperes" data-ebay-offre-reperes="sans-num">{trEbt('ebe.offre.sansNum')}</div>;
 return <div className="vrm-ebay-offre-reperes" data-ebay-offre-reperes={r.num} data-mini={r.miniC==null?'pas-su':r.miniC} data-achat={r.achatC==null?'pas-su':r.achatC}>{trEbt('ebe.offre.reperes',{num:r.num,mini:eur(r.miniC),achat:eur(r.achatC)})}</div>;
}
export function EbayOffres({compte='principal',cible,onClearCible,headers,confirm,theme:C,onAnnonces,onReconnecter=null,reperes=null}){
 const parNum=React.useMemo(()=>{if(!reperes)return undefined;try{return planchersAPublier(reperes.fiches(),reperes.achats(),null).parNum;}catch(_){return null;}},[reperes]);
 // ⚠️ (29 déc., revue) Le repère « mini » d'une offre eBay est LE PLANCHER eBAY du N° : son prix mini remonté de SA majoration eBay
 // (`seuilMiniEbay`, la règle des automatismes, de la modification en masse et du seuil natif) — avant, le mini brut : une offre sous
 // le plancher eBay ne disait rien et la puce « mini » proposait une contre-offre dessous.
 const majPct=React.useMemo(()=>{if(!reperes || typeof reperes.majorations!=='function')return 0;try{return majorationDe(reperes.majorations(),compte);}catch(_){return 0;}},[reperes,compte]);
 const reperesDe=(itemId)=>{if(!reperes)return undefined;let n=null;try{n=reperes.numDe(itemId);}catch(_){n=null;}const rp=reperesOffre(parNum,n);if(rp && rp.miniC!=null && majPct){const sm=seuilMiniEbay({parNum},rp.num,majPct);if(Number.isInteger(sm))return {...rp,miniC:sm};}return rp;};
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const S=styleUI(C),[rows,setRows]=useState(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[prices,setPrices]=useState({}),[page,setPage]=useState(1),[pages,setPages]=useState(null),[search,setSearch]=useState(''),[sort,setSort]=useState('deadline'),[now,setNow]=useState(Date.now()),[mots,setMots]=useState({}),[raison,setRaison]=useState(''),[parCarte,setParCarte]=useState({});
 // (29 déc., revue) Le retour d'un geste s'écrit SOUS la carte touchée (« Indique un prix valide. », « Contre-offre envoyée »), jamais en haut hors de vue.
 const direCarte=(id,texte)=>setParCarte(m=>({...m,[id]:texte}));
 async function charger(next=1){if(next===1)offreCibleLue.current=null;setBusy(true);setMessage('');setRaison('');try{const j=await call('offresrecues',{page:next},headers);if(!Array.isArray(j.offres))throw new Error(trEbt('eboff.illisibles'));setRows(p=>next===1?j.offres:[...new Map([...(p || []),...j.offres].map(o=>[o.id,o])).values()]);setPage(next);setPages(j.totalPages);}catch(e){setMessage(e.message);setRaison(e.reason || '');}finally{setBusy(false);}}
 useEffect(()=>{charger();const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer);},[]);
 const affiches=offresAffichees(rows,{search,sort,cible,now});
 const offreCibleLue=useRef(null);
 useEffect(()=>{if(!cible || !rows || offreCibleLue.current===cible.id)return;let stop=false;offreCibleLue.current=cible.id;if(rows.some(o=>String(o.id)===cible.id && (!cible.itemId || String(o.itemId)===cible.itemId)))return;if(cible.itemId)call('offredetail',{offerId:cible.id,itemId:cible.itemId},headers).then(j=>{if(!stop && String(j.offre?.id)===cible.id && String(j.offre?.itemId)===cible.itemId)setRows(p=>[...(p || []),j.offre]);}).catch(e=>{if(!stop)setMessage(e.message);});return()=>{stop=true;};},[cible?.id,rows]);

 async function agir(o,decision){const prix=prices[o.id];if(decision==='Counter' && (!/^\d+(?:[.,]\d{1,2})?$/.test(String(prix || '')) || Number(String(prix).replace(',','.'))<=0)){direCarte(o.id,trEbt('eboff.prixInvalide'));return;}
  // (1er déc., offres partout) La contre-offre eBay (Action « Counter », SON toucher, §3) : au-dessus de l'offre reçue, et la
  // garde du prix à la main (`gardePrixRegle`) contre la faute de frappe ×10 / ÷10 face à l'offre — la confirmation la DIT.
  let gardeTxt='';
  if(decision==='Counter'){const pc=Math.round(Number(String(prix).replace(',','.'))*100),oc=centimes(o.price);
   if(oc!=null && pc<=oc){direCarte(o.id,trEbt('ebay.offre.contreSous'));return;}
   const g=gardePrixRegle({prixC:pc,actuelC:oc,plancher:null,mode:'main'});
   if(!g.ok && !g.aConfirmer){direCarte(o.id,trEbt('eboff.prixInvalide'));return;}
   if(!g.ok)gardeTxt=trEbt('ebay.offre.garde',{prix:montant(String(prix).replace(',','.'),o.currency)})+'\n\n';
   // (24 déc., ebay-finitions2, point 22) La MÊME garde que pour Accepter : sous SON prix mini, la confirmation le dit.
   if(reperes){const rp=reperesDe(o.itemId);if(rp && sousMini(pc,o.currency,rp.miniC))gardeTxt+=trEbt('ebe.offre.sousMini',{mini:monnaieTr(rp.miniC/100,'EUR')})+'\n\n';}}
  const action=trEbt(decision==='Accept'?'etel.off.accepter':decision==='Decline'?'etel.off.refuser':'etel.off.proposer');
  // (9 déc., lot espace-ebay) Accepter sous SON prix mini (repère lu par identité) : la confirmation le DIT, elle ne l'empêche pas.
  if(decision==='Accept' && reperes){const rp=reperesDe(o.itemId),oc=centimes(o.price);if(rp && rp.miniC!=null && oc!=null && o.currency==='EUR' && oc<rp.miniC)gardeTxt=trEbt('ebe.offre.sousMini',{mini:monnaieTr(rp.miniC/100,'EUR')})+'\n\n';}
  // (24 déc., ebay-finitions2, point 23) SON mot, avec une contre-offre ou un refus seulement ; la confirmation le montre.
  const mot=decision==='Accept'?'':String(mots[o.id] || '').trim().slice(0,MOT_MAX);
  if(!await confirm({title:trEbt('eboff.conf.titre',{action,prix:decision==='Counter'?montant(String(prix).replace(',','.'),o.currency):montant(o.price,o.currency)}),desc:`${gardeTxt}${o.titre}\n${trEbt('ebcmd.acheteur',{nom:o.buyer || '—'})}\n${trEbt('ebcmd.quantite',{n:o.quantity})}${mot?'\n'+trEbt('ebf2.offre.mot.conf',{mot}):''}\n\n${trEbt(decision==='Accept'?'eboff.conf.accepte':'eboff.conf.transmise')}`,ok:action,cancel:trEbt('ebcmd.annuler')}))return;
  direCarte(o.id,'');
  setBusy(true);setMessage('');try{await call('repondreoffre',{itemId:o.itemId,offerId:o.id,decision,price:prix,expectedPrice:o.price,currency:o.currency,...(mot?{message:mot}:{}),confirme:true},headers,{write:true});await charger();direCarte(o.id,trEbt(cleSucces(decision),{prix:montant(String(prix || '').replace(',','.'),o.currency)}));}catch(e){direCarte(o.id,e.message);}finally{setBusy(false);}
 }
 return <section className="vrm-ebay-offers" data-ebt-n={rows===null?'attente':rows.length}><div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}><h2 className="vrm-ebay-titre-onglet" style={{margin:0,fontSize:20,color:C.text}}>{trEbt('etel.off.titre')}</h2>{/* (19 déc., audit design §7) la carte « illisibles » porte déjà « Réessayer » : le ⟳ ne la double plus */}{rows===null && message && !busy ? null : <button type="button" className="sb-rond" onClick={()=>charger()} disabled={busy} aria-busy={busy?'true':undefined} aria-label={trEbt('ss.cx.actualiser')} title={trEbt('ss.cx.actualiser')} data-ebay-offres-relire="" style={{marginLeft:'auto'}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg></button>}</div>{rows===null && message && !busy ? <EtatSite site="ebay" sorte="panne" titre={trEbt('ss.offres.illisibles.titre')} phrase={/* (27 déc.) connexion refusée : « réessaie dans un moment » ne servait à rien, le geste est de reconnecter */ onReconnecter && GESTE_RECONNECTER.has(raison)?message:trEbt('ss.offres.illisibles.phrase')} action={onReconnecter && GESTE_RECONNECTER.has(raison)?{libelle:trEbt('ebt.reconnecter'),onClick:onReconnecter,attrs:{'data-ebay-reconnecter':''}}:{libelle:trEbt('ebt.reessayer'),onClick:()=>charger()}} attrs={{'data-ebay-offres':'illisibles'}}/> : <Erreur message={message}/>}
  {rows===null && busy && <><p className="ebt-lecture" style={{fontSize:12,color:C.muted}}>{trEbt('etel.off.lecture')}</p><AttenteLignes n={3} forme="offre" recherche/></>}{rows && !rows.length && <p className="ebt-vide" data-ebay-offres-vide="" style={{fontSize:12,color:C.muted}}>{trEbt('etel.off.aucune')}</p>}
  {cible && <p style={{fontSize:12}}>{trEbt('eboff.cible',{id:cible.id})} <button type="button" className="sb-lien" style={{minHeight:44}} onClick={onClearCible}>{trEbt('eboff.toutes')}</button>{rows && !rows.some(o=>String(o.id)===cible.id) && <span role="status"> · {trEbt('eboff.plusLue')}</span>}</p>}
  {!cible && rows && <div className="vrm-ebay-offer-toolbar"><input type="search" aria-label={tr('td.rechercherOffreEbay')} value={search} onChange={e=>setSearch(e.target.value)} placeholder={tr('td.articleOuAcheteur')} style={S.input}/><label style={S.label}><select aria-label={tr('td.trierOffresEbay')} value={sort} onChange={e=>setSort(e.target.value)} style={S.input}><option value="deadline">{trEbt('etel.off.echeance')}</option><option value="title">{trEbt('etel.off.article')}</option><option value="buyer">{trEbt('etel.off.acheteur')}</option></select></label></div>}
  {!cible && rows && <div className="vrm-ebay-results" role="status"><span>{trEbt('etel.off.affichees',{n:affiches.length})}{((pages!=null && page<pages) || (pages==null && rows.length>=50*page))?' · '+trEbt('etel.off.pages'):''}</span>{search && <button type="button" onClick={()=>setSearch('')}>{trEbt('etel.off.effacer')}</button>}</div>}
  {rows?.length>0 && !affiches.length && !cible && <p className="ebt-vide" style={{fontSize:12,color:C.muted}}>{trEbt('etel.off.rien')}</p>}
  <div className="vrm-ebay-offer-grid" style={{display:'grid',gap:10}}>{affiches.map(o=>{const active=['Active','Pending'].includes(o.status) && (!o.expiresAt || Date.parse(o.expiresAt)>now);const known=active && /^[A-Z]{3}$/.test(o.currency || '') && centimes(o.price)!=null && centimes(o.price)>0 && Number.isInteger(o.quantity) && o.quantity>0;const ec=ecartOffre(o),rpo=reperes?reperesDe(o.itemId):undefined,photo=reperes && reperes.photoDe?(()=>{try{return String(reperes.photoDe(o.itemId) || '');}catch(_){return '';}})():'',puces=known?pucesContre(o,rpo?rpo.miniC:null):[];return <article className="vrm-ebay-offer-card" key={o.id} style={{border:`1px solid ${C.border}`,borderRadius:12,padding:14,background:C.card}}><div className="vrm-ebay-offer-heading" style={{display:'flex',gap:10,justifyContent:'space-between'}}>{/^https:\/\/i\.ebayimg\.com\//.test(photo)?<img src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" data-ebay-offre-photo="" style={{width:48,height:48,borderRadius:10,objectFit:'cover',flexShrink:0}}/>:null}<div style={{minWidth:0,flex:1}}><b style={{fontSize:13}}>{o.titre || trEbt('etel.annonceN',{id:o.itemId})}</b><div style={{fontSize:11,color:C.muted,marginTop:4}}>{o.buyer || trEbt('etel.off.acheteur')}{o.buyerScore!=null?<span data-ebay-offre-evals={o.buyerScore}>{' · '+trEbt('ebf2.offre.evals',{n:o.buyerScore})}</span>:null}{Number.isInteger(o.quantity) && o.quantity>0?<span className={o.quantity===1?'ebt-ordi':undefined}>{' · '+trEbt('etel.off.quantite',{n:o.quantity})}</span>:null}{o.expiresAt?' · '+trEbt('etel.off.expire',{quand:new Date(o.expiresAt).toLocaleString(localeCourante(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}):''}</div>{reperes?<ReperesOffre r={rpo}/>:null}</div><span style={{textAlign:'right',flexShrink:0}}><b className="vrm-display" style={{fontSize:20,whiteSpace:'nowrap',display:'block'}}>{montant(o.price,o.currency)}</b>{ec?<small data-ebay-offre-ecart={ec.pct} data-ebay-offre-annonce={ec.annonceC} style={{fontSize:11,color:C.muted,whiteSpace:'nowrap'}}>{trEbt('ebf2.offre.surPrix',{prix:montant((ec.annonceC/100).toFixed(2),o.currency),pct:ec.pct})}</small>:null}</span></div>{active && o.expiresAt && Date.parse(o.expiresAt)-now<=3600000 && <p className="vrm-ebay-offer-state">{trEbt('etel.off.heure')}</p>}{o.message && <p style={{fontSize:12,color:C.muted}}>{o.message}</p>}
   {!known && <p className="vrm-ebay-offer-state" role="status">{trEbt(active?'etel.off.manque':'etel.off.inactive')}</p>}<div className="vrm-ebay-offer-actions" style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:12}}><button type="button" className="sb-touche" style={{...S.button,fontWeight:700,opacity:(busy || !known)?0.45:1}} disabled={busy || !known} onClick={()=>agir(o,'Accept')}>{trEbt('etel.off.accepter')}</button><button type="button" className="sb-touche" style={{...S.button,background:'transparent',opacity:(busy || !known)?0.45:1}} disabled={busy || !known} onClick={()=>agir(o,'Decline')}>{trEbt('etel.off.refuser')}</button></div><details className="vrm-ebay-counteroffer" style={{marginTop:10}}><summary style={{fontSize:13,cursor:'pointer',color:C.accentSoft || C.accent,fontWeight:700,textDecoration:'underline',textUnderlineOffset:3,minHeight:44}}>{trEbt('etel.off.contre')}</summary>{puces.length?<div style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:8}} data-ebay-contre-puces={puces.length}>{puces.map(p=><button key={p.cle} type="button" className="sb-touche" style={{...S.button,minHeight:44}} disabled={busy} data-ebay-contre-puce={p.cle} data-c={p.c} onClick={()=>setPrices(x=>({...x,[o.id]:(p.c/100).toFixed(2)}))}>{trEbt('ebf2.offre.puce.'+p.cle,{prix:montant((p.c/100).toFixed(2),o.currency)})}</button>)}</div>:null}<div style={{display:'flex',gap:8,marginTop:8}}><input aria-label={trEbt('eboff.contreAria',{id:o.id})} inputMode="decimal" value={prices[o.id] || ''} onChange={e=>setPrices(p=>({...p,[o.id]:e.target.value}))} placeholder={trEbt('eboff.prixDevise',{devise:o.currency || ''})} style={S.input}/><button type="button" className="sb-touche" style={S.button} disabled={busy || !known} onClick={()=>agir(o,'Counter')}>{trEbt('etel.off.proposer')}</button></div><label style={{...S.label,marginTop:8}}>{trEbt('ebf2.offre.mot')}<input type="text" maxLength={MOT_MAX} value={mots[o.id] || ''} onChange={e=>setMots(m=>({...m,[o.id]:e.target.value}))} placeholder={trEbt('ebf2.offre.mot.exemple')} data-ebay-offre-mot="" style={S.input}/></label></details>
   {parCarte[o.id]?<p role="status" className="vrm-ebay-offer-issue" data-ebay-offre-issue={o.id} style={{fontSize:13,margin:'10px 0 0'}}>{parCarte[o.id]}</p>:null}
  </article>;})}</div>
  {rows && ((pages!=null && page<pages) || (pages==null && rows.length>=50*page)) && <button type="button" disabled={busy} onClick={()=>charger(page+1)} className="ebt-suite" style={{...S.button,marginTop:10}}>{trEbt('etel.suite')}</button>}
  {!(rows===null && message && !busy) && <button type="button" className="sb-touche" onClick={onAnnonces} style={{...S.button,marginTop:14}}>{trEbt('etel.off.observateurs')}</button>}
 </section>;
}

// (16 nov., ebay-a-traiter) Vu en production : « Compte eBay mal désigné » sous
// « Actualiser » — ce bloc envoyait `compte:'principal'` (le nom que l'app donne
// au principal), et l'action `agent` répondait 410 depuis le 11 nov. Il lit
// désormais l'action `taches` (lecture seule) et désigne le compte comme tous
// les autres blocs : absent pour le principal, sa clé sinon.
export const corpsCompteGestion=compte=>(compte && compte!=='principal'?{compte}:{});
export function EbayAgent({compte='principal',headers,theme:C,onSection,onReconnecter,relire=0,actualiserIci=true}){
 const S=styleUI(C),[data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[raison,setRaison]=useState(''),[search,setSearch]=useState(''),[allHistory,setAllHistory]=useState(false),[sectionFilter,setSectionFilter]=useState('all');
 async function charger(){setBusy(true);setError('');setRaison('');try{setData(await appelerEbay('taches',corpsCompteGestion(compte),headers));}catch(e){setError(e.message);setRaison(e.reason || '');}finally{setBusy(false);}}
 useEffect(()=>{charger();},[relire]);
 useLectureEbay('taches',busy || (!data && !error));
 const labels={agentpublie:'Publiée par l’agent',expedier:'Expédition',messageacheteur:'Message acheteur',repondre:'Réponse',repondreoffre:'Offre',modifierannonce:'Annonce modifiée',terminerannonce:'Fin d’annonce',get corrigeraspects(){return trEbt('ebt.journal.corrigeraspects');},get lierproduit(){return trEbt('ebt.journal.lierproduit');},get ajouterphotos(){return trEbt('ebt.journal.ajouterphotos');},get photosannonce(){return trEbt('ebt.journal.photosannonce');}};
 const matchingTasks=(data?.tasks || []).filter(t=>`${t.title || ''} ${t.ref} ${t.label}`.toLowerCase().includes(search.toLowerCase()));
 const tasks=matchingTasks.filter(t=>sectionFilter==='all' || t.section===sectionFilter);
 const history=data?.journal || [],incertains=history.filter(j=>['incertain','en_cours'].includes(j.etat)),autres=history.filter(j=>!['incertain','en_cours'].includes(j.etat));
 return <section className="vrm-ebay-tasks" data-ebt-n={data?(data.tasks || []).length:error?'pas-su':'attente'}><div className="vrm-ebay-heading" style={{display:'flex',gap:8,alignItems:'center'}}><h3 data-ebay-titre-taches="" style={{fontSize:15,margin:0,color:C.text}}>{trEbt('etel.tac.titre')}</h3>{actualiserIci?<button type="button" disabled={busy} onClick={charger} style={{...S.button,marginLeft:'auto'}}>{busy?trEbt('ebcmd.lecture'):trEbt('ss.cx.actualiser')}</button>:null}</div><div data-ebay-taches-erreur={raison || undefined}><Erreur message={error}/>{onReconnecter && GESTE_RECONNECTER.has(raison) && <button type="button" data-ebay-reconnecter="" onClick={onReconnecter} style={{...S.button,minHeight:44}}>{trEbt('ebt.reconnecter')}</button>}</div>
 {/* (27 déc., Julien : « Tâches à traiter » vide) Pas encore lu : c'est DIT, jamais un titre seul. */}
 {!data && !error && <p className="ebt-lecture ebt-vide" role="status" style={{fontSize:12,color:C.muted}}>{trEbt('etel.lecture')}</p>}
 {data && <>
 {(data.sources || []).some(s=>!s.ok || s.ancien) && <p className="ebt-note" role="status" style={{fontSize:12,color:C.muted}}>{trEbt('etel.tac.anciennes')}</p>}
 <input type="search" aria-label={tr('td.rechercherTacheEbay')} placeholder={trEbt('etel.tac.chercher')} value={search} onChange={e=>setSearch(e.target.value)} style={{...S.input,marginTop:12}}/>
 <nav className="vrm-ebay-task-filters" aria-label={tr('td.filtrerTachesEbay')}>{[['all',trEbt('etel.msg.tout')],['ventes',trEbt('etel.tac.expeditions')],['messages',trEbt('esp.o.messages')],['offres',trEbt('esp.o.offres')]].map(([value,label])=><button type="button" key={value} aria-pressed={sectionFilter===value} onClick={()=>setSectionFilter(value)} style={{...S.button,color:sectionFilter===value?C.text:C.muted,background:sectionFilter===value?C.border:C.card}}>{label}<span className="vrm-ebay-filter-count">{value==='all'?matchingTasks.length:matchingTasks.filter(t=>t.section===value).length}</span></button>)}</nav>
 <div className="vrm-ebay-task-groups" style={{display:'grid',gap:16,marginTop:14}}>{[['ventes',trEbt('etel.tac.expeditions')],['messages',trEbt('esp.o.messages')],['offres',trEbt('esp.o.offres')]].map(([section,label])=>{const group=tasks.filter(t=>t.section===section);return group.length>0 && <div key={section}><h3 style={{fontSize:13,margin:'0 0 7px',color:C.muted}}>{label} · {group.length}</h3><div style={{display:'grid',gap:6}}>{group.map(t=><button className="vrm-ebay-task-row" type="button" key={t.id} onClick={()=>onSection(t.section,t)} style={{...S.button,display:'flex',gap:10,alignItems:'center',textAlign:'left',minWidth:0}}><span style={{flex:1,minWidth:0}}><b style={{display:'block',overflowWrap:'anywhere'}}>{t.title || t.label}</b><small style={{display:'block',color:C.muted,marginTop:3}}>{t.label} · {t.ref}</small>{t.deadline && <small style={{display:'block',marginTop:4,color:t.urgent?C.warn:C.muted}}>{trEbt('etel.tac.echeance',{quand:new Date(t.deadline).toLocaleString(localeCourante(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})})}</small>}</span><span style={{flexShrink:0,textAlign:'right'}}>{t.price!=null && /^\d+(?:[.,]\d{1,2})?$/.test(String(t.price)) && <b style={{display:'block'}}>{montant(String(t.price).replace(',','.'),t.currency)}</b>}<span aria-hidden="true">→</span></span></button>)}</div></div>;})}</div>
 {!tasks.length && <p className="ebt-vide" data-ebay-taches-vide="" style={{fontSize:12,color:C.muted}}>{trEbt(search?'etel.tac.rienRecherche':sectionFilter!=='all'?'etel.tac.rienCategorie':'etel.tac.rien')}</p>}
 <details className="ebt-sources" style={{marginTop:14,fontSize:11,color:C.muted}}><summary style={{cursor:'pointer'}}>{trEbt('etel.tac.sources')}</summary><div style={{display:'grid',gap:5,marginTop:8}}>{(data.sources || []).map(s=><span key={s.nom}>{s.nom} : {trEbt(s.ok?(s.partiel?'etel.tac.partielle':'etel.tac.aJour'):'etel.tac.indisponible')}{s.at?` · ${new Date(s.at).toLocaleString(localeCourante())}`:''}</span>)}</div></details>
 <h3 className="ebt-h-titre" style={{fontSize:15,marginTop:24}}>{trEbt('etel.his.titre')}</h3>{!data.journalLisible?<p className="ebt-vide ebt-h" role="status" style={{fontSize:12}}>{trEbt('etel.his.indisponible')}</p>:!history.length?<p className="ebt-vide ebt-h" style={{fontSize:12,color:C.muted}}>{trEbt('etel.his.vide')}</p>:<><div className="ebt-h ebt-historique" style={{display:'grid',gap:8}}>{[...incertains,...(allHistory?autres:autres.slice(0,5))].map(j=><div key={j.id} style={{padding:10,border:`1px solid ${C.border}`,borderRadius:12,fontSize:12}}><b>{labels[j.action] || j.action}</b> · {j.ref}<div style={{fontSize:11,color:C.muted,marginTop:4}}>{new Date(j.at).toLocaleString(localeCourante())} · {trEbt(j.etat==='reussi'?'etel.his.confirme':j.etat==='refuse'?'etel.his.refuse':'etel.his.averifier')}</div>{['incertain','en_cours'].includes(j.etat) && <button type="button" style={{...S.button,marginTop:8}} onClick={()=>onSection(j.action.includes('offre')?'offres':j.action==='repondre'?'messages':(j.action.includes('annonce')||j.action==='agentpublie')?'annonces':'ventes',{targetId:j.entityId || (['expedier','messageacheteur'].includes(j.action)?j.ref:null),ref:j.ref})}>{trEbt('etel.his.relire')}</button>}</div>)}</div>{autres.length>5 && <button type="button" className="ebt-suite ebt-h" onClick={()=>setAllHistory(v=>!v)} style={{...S.button,marginTop:8}}>{allHistory?trEbt('etel.his.reduire'):trEbt('etel.his.voir',{n:history.length})}</button>}</>}
 </>}
 </section>;
}

// ⚠️ (29 déc., revue) Le prix d'achat du bénéfice d'UNE commande : celui de LA fiche du N° de la commande (identité SKU/lien, la règle
// d'Argent et des Ventes : `achatDuNumeroLu(numLigneEbay(o, li))`, passé par l'écran) AVANT la saisie libre par commande
// (`vrm_ebay_couts`) — un seul propriétaire du prix d'achat, plus deux bénéfices pour la même vente.
export const coutsAvecAchatLu=(costs,achatLu)=>{const c=costs||{};const a=achatLu!=null && String(achatLu).trim()!=='' && centimes(achatLu)!=null?achatLu:null;return a==null?c:{...c,buyPrice:a,achatParIdentite:true};};
function EbayBenefice({order,costs:costsSaisis,achatLu=null,onCosts,theme:C}){
 const costs=coutsAvecAchatLu(costsSaisis,achatLu);
 const S=styleUI(C),b=bilanCommandeEbay(order,costs);
 if(!b.entry)return <p style={{fontSize:11,color:C.muted}} data-ebay-benefice-raison={b.cle||''}>{b.cle?trOuEbt('ebben.raison.'+b.cle,b.raison):b.raison}</p>;
 return <details style={{fontSize:12}}><summary style={{cursor:'pointer',minHeight:44,display:'flex',alignItems:'center'}}>{trEbt(order.orderPaymentStatus==='PAID'?'ebben.titre':'ebben.titrePrev')} : {b.benefice==null?trEbt('ebben.aCompleter'):montant(b.benefice,'EUR')+(b.complet?'':' '+trEbt('ebben.estime'))}</summary><p style={{color:C.muted}}>{trEbt('ebben.article',{m:montant(b.prixArticle,'EUR')})} · {b.commissionAuto!=null?trEbt('ebben.commissionLue',{m:montant(b.commissionAuto,'EUR')}):trEbt('ebben.commissionAbsente')}</p>{costs.achatParIdentite
  ?<p style={{color:C.muted}} data-ebay-achat-identite="1">{trEbt('ebben.achatFiche',{m:montant(centimes(costs.buyPrice)/100,'EUR')})}</p>
  :<label style={S.label}>{trEbt('ebben.prixAchat')}<input aria-label={tr('td.prixAchatEbay')} inputMode="decimal" defaultValue={costs.buyPrice || ''} key={costs.buyPrice || ''} style={S.input} onBlur={ev=>{const v=ev.target.value.trim();if(v && centimes(v)==null){ev.target.setCustomValidity(trEbt('ebben.montantInvalide'));ev.target.reportValidity();return;}ev.target.setCustomValidity('');onCosts({buyPrice:v});}} onInput={ev=>ev.target.setCustomValidity('')}/></label>}<CoutsVente entry={b.entry} readonlyKeys={b.commissionAuto!=null?['commission']:[]} onSave={patch=>onCosts({...patch,...(patch.fraisComplets===true && b.commissionAuto!=null?{commissionLueConfirmee:b.commissionAuto}:{})})} theme={C}/></details>;
}

// (17 octobre) ÉVALUATIONS À LAISSER — Julien : « toutes les fonctionnalités
// d'eBay dans l'app ». eBay ne permet au vendeur qu'une évaluation POSITIVE
// envers son acheteur : un commentaire (80 caractères au plus), sur SON clic et
// après confirmation ; la route relit la vente chez eBay avant d'écrire. Rien
// n'est laissé tout seul. Une réponse sans issue claire est « incertaine ».
// (29 déc., revue) Le commentaire proposé est dans la langue de l'app (il part public et définitif chez eBay) : jamais une constante française.
const commentaireEval=()=>trEbt('ebeval.defaut');
export function EbayEvaluations({compte='principal',headers,confirm,theme:C,relire=0,actualiserIci=true}){
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const S=styleUI(C),[rows,setRows]=useState(undefined),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[textes,setTextes]=useState({}),[faits,setFaits]=useState({});
 async function charger(){setBusy(true);setMessage('');try{const j=await call('evaluations',{},headers);if(!Array.isArray(j.evaluations))throw new Error(trEbt('ebeval.illisibles'));setRows(j.evaluations);}catch(e){setRows(null);setMessage(e.message);}finally{setBusy(false);}}
 useEffect(()=>{charger();},[relire]);
 const ordi=useOrdinateur();   // (27 déc.) au téléphone le commentaire se lit en entier (deux lignes)
 useLectureEbay('evaluations',busy || rows===undefined);
 async function evaluer(e){const k=e.itemId+':'+e.transactionId,t=String(textes[k] ?? commentaireEval()).trim();
  if(!t || t.length>80){setMessage(trEbt('ebeval.long'));return;}
  if(!await confirm({title:trEbt('ebeval.conf.titre',{nom:e.buyer}),desc:trEbt('ebeval.conf.desc',{titre:e.titre || trEbt('ebeval.vente',{id:e.itemId}),texte:t}),ok:trEbt('ebeval.conf.ok'),cancel:trEbt('ebcmd.annuler')}))return;
  setBusy(true);setMessage('');
  try{await call('evaluer',{itemId:e.itemId,transactionId:e.transactionId,buyer:e.buyer,commentaire:t,confirme:true},headers,{write:true});setFaits(f=>({...f,[k]:'fait'}));}
  catch(x){setFaits(f=>({...f,[k]:x.reason==='incertain'?'incertain':''}));setMessage(x.message);}
  finally{setBusy(false);}
 }
 return <section className="vrm-ebay-evaluations" data-ebay-evaluations={rows===undefined?'en-cours':rows===null?'pas-su':rows.length}>
  <div style={{display:'flex',alignItems:'center',gap:8,margin:'18px 0 10px'}}><h3 style={{margin:0,fontSize:15,color:C.text}}>{trEbt('etel.eva.titre')}{Array.isArray(rows)&&rows.length?` · ${rows.length}`:''}</h3>{actualiserIci?<button type="button" onClick={charger} disabled={busy} style={{...S.button,marginLeft:'auto'}}>{trEbt('ss.cx.actualiser')}</button>:null}</div>
  <Erreur message={message}/>
  {rows===undefined && <p className="ebt-lecture" style={{fontSize:12,color:C.muted}}>{trEbt('etel.eva.lecture')}</p>}
  {Array.isArray(rows) && !rows.length && <p className="ebt-vide" data-ebay-evaluations-vide="" style={{fontSize:12,color:C.muted}}>{trEbt('etel.eva.aucune')}</p>}
  <div style={{display:'grid',gap:8}}>{(rows||[]).map(e=>{const k=e.itemId+':'+e.transactionId,f=faits[k];return <article key={k} data-ebay-evaluation={k} style={{border:`1px solid ${C.border}`,borderRadius:12,padding:12,background:C.card}}>
   <b style={{fontSize:13,display:'block',overflowWrap:'anywhere'}}>{e.titre || trEbt('etel.annonceN',{id:e.itemId})}</b><div style={{fontSize:12,color:C.muted,marginTop:3}}>{trEbt('ss.ret.acheteur',{nom:e.buyer})}</div>
   {f==='fait'?<p role="status" style={{fontSize:12,margin:'8px 0 0'}}>{trEbt('ebeval.fait')}</p>:f==='incertain'?<p role="status" style={{fontSize:12,margin:'8px 0 0',color:C.warn}}>{trEbt('ebeval.incertain')}</p>:
   <div style={{display:'flex',gap:8,marginTop:8,flexWrap:'wrap'}}>{React.createElement(ordi?'input':'textarea',{'aria-label':trEbt('etel.eva.aria',{nom:e.buyer}),maxLength:80,...(ordi?{}:{rows:2}),value:textes[k] ?? commentaireEval(),onChange:ev=>setTextes(t=>({...t,[k]:ev.target.value})),style:{...S.input,flex:'1 1 200px',fontSize:17}})}<button type="button" disabled={busy} onClick={()=>evaluer(e)} style={{...S.button,minHeight:44}}>{trEbt('etel.eva.geste')}</button></div>}
  </article>;})}</div>
 </section>;
}

// ── (17 octobre) APRÈS LA VENTE : retours, annulations, promotion, achats ──────
// Chaque geste : un clic, une confirmation qui DIT la conséquence d'argent, puis
// le serveur relit l'état chez eBay avant d'écrire. Trois issues : fait (dit par
// eBay) · refusé (la raison d'eBay) · incertain (« regarde sur eBay »).
// (29 déc., revue) Le montant dans la langue de l'app, deux décimales (« 12,50 € », « €12.50 ») — avant « 12,5 € » en français partout.
const euros=m=>!m?'':Number.isFinite(Number(m.value)) && /^[A-Z]{3}$/.test(String(m.currency||''))?monnaieTr(Number(m.value),m.currency):montant(m.value,m.currency);
// (29 déc., revue) Le motif d'un retour, traduit (`ebret.motif.<CODE>`) ; un code inconnu ⇒ une phrase générique traduite, jamais le code brut.
const MOTIFS_RETOUR=Object.freeze(['DOES_NOT_FIT','NOT_AS_DESCRIBED','DEFECTIVE_ITEM','WRONG_ITEM','ORDERED_ACCIDENTALLY','CHANGED_MIND','ARRIVED_DAMAGED','FOUND_BETTER_PRICE','MISSING_PARTS']);
const motifRetour=code=>trEbt(MOTIFS_RETOUR.includes(String(code))?'ebret.motif.'+code:'ebret.motif.autre');
// La signature d'une demande lue (son état, son remboursement) : ce qui change quand eBay a pris SON geste.
const signatureDemande=x=>[String(x && x.etat || ''),x && x.rembourse?'r':'',x && x.remboursementPrevu?'p':''].join('|');
const issueTexte=(f,C)=>f==='fait'?<span role="status" className="ss-ret-issue" data-ss-issue="fait">{trEbt('ss.ret.fait')}</span>:f==='incertain'?<span role="status" className="ss-ret-issue" data-ss-issue="incertain">{trEbt('ss.ret.incertain')}</span>:null;
// Les refus qui se règlent en reconnectant le compte eBay (droit manquant,
// jeton expiré, compte déconnecté ou mal désigné) : un bouton y mène.
const GESTE_RECONNECTER=new Set(['scope','compte','compte-deconnecte','compte-inconnu','reconnecter','not-connected']);
export function EbayRetours({compte='principal',headers,confirm,theme:C,onCommandeAnnulee,onReconnecter,controle=null,relire=0,actualiserIci=true}){
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const S=styleUI(C),[ret,setRet]=useState(undefined),[ann,setAnn]=useState(undefined),[message,setMessage]=useState(''),[raisons,setRaisons]=useState({}),[busy,setBusy]=useState(false),[faits,setFaits]=useState({}),[motifs,setMotifs]=useState({}),[controleId,setControleId]=useState(null),[parLigne,setParLigne]=useState({});
 const auGeste=useRef({});   // l'état lu de chaque demande au moment de SON geste (« Fait » tenu tant qu'eBay le rend encore)
 async function charger(){setBusy(true);setMessage('');
  const [r,a]=await Promise.all([call('retours',{},headers).then(j=>({ok:j.retours}),e=>({ko:e})),call('annulations',{},headers).then(j=>({ok:j.annulations}),e=>({ko:e}))]);
  setRet(r.ok || null);setAnn(a.ok || null);setRaisons({r:r.ko?.message || '',a:a.ko?.message || '',rr:r.ko?.reason || '',ar:a.ko?.reason || ''});
  // ⚠️ (29 déc., revue) La relecture tranche : « Fait » ne reste que si la demande relue est encore dans l'état d'avant SON geste
  // (eBay pas encore à jour) ; un état changé ou un « incertain » relu rend les gestes de l'état LU. Une liste pas relue ne change rien.
  const lus=new Map([...(Array.isArray(r.ok)?r.ok.map(x=>['r:'+x.returnId,signatureDemande(x)]):[]),...(Array.isArray(a.ok)?a.ok.map(x=>['c:'+x.cancelId,signatureDemande(x)]):[])]);
  setFaits(f=>{const n={};for(const [k,v] of Object.entries(f)){const relue=k.startsWith('r:')?Array.isArray(r.ok):Array.isArray(a.ok);if(!relue || (v==='fait' && lus.has(k) && lus.get(k)===auGeste.current[k]))n[k]=v;}return n;});
  setBusy(false);}
 useEffect(()=>{charger();},[relire]);
 useLectureEbay('retours',busy || ret===undefined || ann===undefined);
 async function agir(k,action,payload,dialog){if(!await confirm(dialog))return;setBusy(true);setMessage('');
  {const x=k.startsWith('r:')?(ret||[]).find(y=>'r:'+y.returnId===k):(ann||[]).find(y=>'c:'+y.cancelId===k);auGeste.current[k]=x?signatureDemande(x):null;}
  try{const j=await call(action,{...payload,confirme:true},headers,{write:true});setFaits(f=>({...f,[k]:'fait'}));if(action==='decannulation' && payload.decision==='accepter'){onCommandeAnnulee&&onCommandeAnnulee(j.orderId,j.commandeRangee);if(j.commandeRangee!==true)setMessage(trEbt('ebret.annulAcceptee'));}}
  catch(x){setFaits(f=>({...f,[k]:x.reason==='incertain'?'incertain':''}));setMessage(x.message);}finally{setBusy(false);}}
 const ouverts=Array.isArray(ret)?ret.filter(r=>!/^(CLOSED|RETURN_CLOSED|REFUND_ISSUED|CLOSED_WITH_REFUND)$/i.test(r.etat)):ret;
 const aDecider=Array.isArray(ann)?ann.filter(c=>/^(CANCEL_REQUESTED|CANCEL_PENDING)$/i.test(c.etat)):ann;
 const desListes=Array.isArray(ouverts) && Array.isArray(aDecider) && (ouverts.length>0 || aDecider.length>0);
 // (24 déc., litiges-sites) LE REGISTRE UNIQUE des nouveautés (src/vu/nouveaute.js), genre `litiges_ebay_vente` : la pastille de l'onglet
 // Retours de l'espace eBay. Identité : SON n° chez eBay (retour, annulation) ; temps : la date de la demande lue (sinon « pas su » : rien).
 const itemsNouv=React.useMemo(()=>(Array.isArray(ouverts)&&Array.isArray(aDecider)?[...ouverts.map(r=>({id:'r:'+r.returnId,t:r.date||null})),...aDecider.map(c=>({id:'c:'+c.cancelId,t:c.date||null}))]:null),[ret,ann]);// eslint-disable-line react-hooks/exhaustive-deps
 useNouveautes('litiges_ebay_vente',itemsNouv);
 const actualiser=actualiserIci?<Bouton variante="texte" onClick={charger} chargement={busy}>{trEbt('ss.cx.actualiser')}</Bouton>:null;
 return <section data-ebay-retours={ouverts===undefined?'en-cours':ouverts===null?'pas-su':ouverts.length} data-ebay-annulations={aDecider===undefined?'en-cours':aDecider===null?'pas-su':aDecider.length}>
  {/* (28 nov., sites soignés) L'état des demandes en liste groupée native : plus de lignes de texte nu. */}
  {/* (29 nov.) Quand les deux lectures ont rendu des demandes, l'état n'a rien à dire : le groupe garde son titre et
      « Actualiser », sans carte vide (elle se dessinait en simple trait sous le titre). */}
  {/* (11 déc., lot ebay-tout-dans-vrm — « un seul niveau de titre ») Des demandes lues : plus de titre « Retours et annulations »
      au-dessus de « Retours » ; « Actualiser » passe sur le premier groupe de demandes. */}
  {!desListes && <Groupe titre={trEbt('ss.ret.titre')} action={actualiser} attrs={{'data-ss-retours':''}}>
   {(ouverts===undefined || aDecider===undefined) && <Rangee titre={trEbt('ss.ret.lecture')}/>}
   {aDecider===null && <Rangee titre={trEbt('ss.ret.annulations')} sousTitre={raisons.a || trEbt('ss.ret.passu')} sousLignes={2} ton="ambre" attrs={{'data-pas-su':'annulations'}}/>}
   {ouverts===null && <Rangee titre={trEbt('ss.ret.retours')} sousTitre={raisons.r || trEbt('ss.ret.passu')} sousLignes={2} ton="ambre" attrs={{'data-pas-su':'retours','data-raison':raisons.rr || undefined}}/>}
   {onReconnecter && (GESTE_RECONNECTER.has(raisons.rr) || GESTE_RECONNECTER.has(raisons.ar)) && <Rangee titre={trEbt('ebt.reconnecter')} fin="chevron" onClick={onReconnecter} attrs={{'data-ebay-reconnecter':''}}/>}
   {Array.isArray(ouverts) && Array.isArray(aDecider) && !ouverts.length && !aDecider.length && <Rangee titre={trEbt('ss.ret.aucune')} lignes={2} attrs={{'data-ss-retours-vide':''}}/>}
  </Groupe>}
  <Erreur message={message}/>
  {/* (29 nov., finitions-29) Les demandes elles-mêmes en liste groupée native, comme le reste d'eBay (SiteSoigne) : plus
      de cartes bordées d'avant. Une rangée par demande (ce qui est demandé, qui, combien), ses gestes en pied (jamais un
      bouton dans un bouton), le motif d'un refus dans un champ natif. Aucun geste ni texte de confirmation ne change. */}
  {(aDecider||[]).length>0 && <Groupe titre={trEbt('ss.ret.annulations')} action={actualiser} attrs={{'data-ss-annulations':String(aDecider.length)}}>
   {aDecider.map(c=>{const k='c:'+c.cancelId,f=faits[k];return <Rangee key={k} titre={<><MarqueNouveau genre="litiges_ebay_vente" id={k} t={c.date||null}/>{trEbt('ss.ret.annul.titre',{id:String(c.orderId)})}</>} lignes={2}
    sousTitre={[c.acheteur?trEbt('ss.ret.acheteur',{nom:c.acheteur}):'',c.montant?trEbt('ss.ret.aRembourser',{montant:euros(c.montant)}):'',c.date?heureCourte(c.date):''].filter(Boolean).join(' · ')} sousLignes={2}
    attrs={{'data-ebay-annulation':c.cancelId}}
    pied={issueTexte(f,C) || <span className="ss-ret-gestes">
     <Bouton variante="teinte" indisponible={busy} raison={busy?trEbt('ebret.gesteEnCours'):''} attrs={{'data-geste':'annulation-accepter'}} onClick={()=>agir(k,'decannulation',{cancelId:c.cancelId,orderId:c.orderId,decision:'accepter'},{title:trEbt('ebret.annAcc.titre'),desc:trEbt('ebret.annAcc.desc',{id:String(c.orderId),acheteur:c.acheteur?' · '+c.acheteur:'',montant:c.montant?' ('+euros(c.montant)+')':''}),ok:trEbt('ebret.annAcc.ok'),cancel:trEbt('ebcmd.annuler')})}>{trEbt('ss.ret.annul.accepter')}</Bouton>
     <Bouton variante="texte" indisponible={busy} raison={busy?trEbt('ebret.gesteEnCours'):''} attrs={{'data-geste':'annulation-refuser'}} onClick={()=>agir(k,'decannulation',{cancelId:c.cancelId,orderId:c.orderId,decision:'refuser'},{title:trEbt('ebret.annRef.titre'),desc:trEbt('ebret.annRef.desc',{id:String(c.orderId)}),ok:trEbt('ebret.refuser'),cancel:trEbt('ebcmd.annuler')})}>{trEbt('ss.ret.refuser')}</Bouton>
    </span>}/>;})}
  </Groupe>}
  {(ouverts||[]).length>0 && <Groupe titre={trEbt('ss.ret.retours')} action={(aDecider||[]).length?null:actualiser} attrs={{'data-ss-retours-liste':String(ouverts.length)}}>
   {ouverts.map(r=>{const k='r:'+r.returnId,f=faits[k],attend=String(r.etat).toUpperCase()==='RETURN_REQUESTED';return <Rangee key={k} titre={<><MarqueNouveau genre="litiges_ebay_vente" id={k} t={r.date||null}/>{trEbt('ss.ret.retour.titre',{titre:r.titre || trEbt('ss.ret.retour.annonce',{id:String(r.itemId)})})}</>} lignes={2}
    sousTitre={[r.rembourse?'':etatRetourMots(r.etat),r.acheteur?trEbt('ss.ret.acheteur',{nom:r.acheteur}):'',r.motif?motifRetour(r.motif):'',r.remboursementPrevu?trEbt('ss.ret.aRembourser',{montant:euros(r.remboursementPrevu)}):'',limiteRetourTexte(r)].filter(Boolean).join(' · ')} sousLignes={2}
    note={r.commentaire?`« ${r.commentaire} »`:''}
    attrs={{'data-ebay-retour':r.returnId}}
    pied={issueTexte(f,C) || <>{(attend ? <span className="ss-ret-gestes ss-ret-gestes-motif">
     <span className="ss-ret-gestes">
      <Bouton variante="teinte" indisponible={busy} raison={busy?trEbt('ebret.gesteEnCours'):''} attrs={{'data-geste':'retour-accepter'}} onClick={()=>agir(k,'deciderretour',{returnId:r.returnId,decision:'ACCEPT'},{title:trEbt('ebret.retAcc.titre'),desc:trEbt('ebret.retAcc.desc',{titre:r.titre || r.itemId,montant:r.remboursementPrevu?' ('+euros(r.remboursementPrevu)+')':''}),ok:trEbt('ebret.retAcc.ok'),cancel:trEbt('ebcmd.annuler')})}>{trEbt('ss.ret.retour.accepter')}</Bouton>
      <Bouton variante="texte" indisponible={busy} raison={busy?trEbt('ebret.gesteEnCours'):''} attrs={{'data-geste':'retour-refuser'}} onClick={()=>{const t=String(motifs[k]||'').trim();if(!t){setParLigne(m=>({...m,[k]:trEbt('ebret.motifRequis')}));return;}setParLigne(m=>({...m,[k]:''}));return agir(k,'deciderretour',{returnId:r.returnId,decision:'DECLINE',commentaire:t},{title:trEbt('ebret.retRef.titre'),desc:trEbt('ebret.retRef.desc',{titre:r.titre || r.itemId,motif:t}),ok:trEbt('ebret.retRef.ok'),cancel:trEbt('ebcmd.annuler')});}}>{trEbt('ss.ret.refuser')}</Bouton>
     </span>
     <span className="n-champ-ligne ss-ret-motif"><input className="n-champ-saisie" aria-label={trEbt('ss.ret.motifAria')} maxLength={1000} placeholder={trEbt('ss.ret.motif')} value={motifs[k]||''} onChange={e=>setMotifs(m=>({...m,[k]:e.target.value}))}/></span>
     {parLigne[k]?<span role="status" className="ss-ret-issue" data-ss-ret-issue={k}>{parLigne[k]}</span>:null}
    </span> : r.remboursementPrevu && !r.rembourse ? <span className="ss-ret-gestes">
     <Bouton variante="teinte" indisponible={busy} raison={busy?trEbt('ebret.gesteEnCours'):''} attrs={{'data-geste':'retour-rembourser'}} onClick={()=>agir(k,'rembourserretour',{returnId:r.returnId,montantVu:r.remboursementPrevu.value,devise:r.remboursementPrevu.currency},{title:trEbt('ebret.remb.titre',{montant:euros(r.remboursementPrevu)}),desc:trEbt('ebret.remb.desc',{titre:r.titre || r.itemId,acheteur:r.acheteur?' · '+r.acheteur:'',montant:euros(r.remboursementPrevu)}),ok:trEbt('ebret.remb.ok',{montant:euros(r.remboursementPrevu)}),cancel:trEbt('ebcmd.annuler')})}>{trEbt('ss.ret.rembourser',{montant:euros(r.remboursementPrevu)})}</Bouton>
     <RetourRecuEbay compte={compte} retour={r} headers={headers} confirm={confirm}/>
    </span> : <span className="ss-ret-gestes">{r.rembourse?<span className="ss-ret-etat">{trEbt('ss.ret.rembourse',{montant:euros(r.rembourse)})}</span>:null}<RetourRecuEbay compte={compte} retour={r} headers={headers} confirm={confirm}/></span>)}
    <EtiquetteRetourEbay compte={compte} retour={r} headers={headers} confirm={confirm}/>
    {/* (11 déc., lot ebay-tout-dans-vrm) UN geste principal par retour : quand « Article reçu » est proposé, « Contrôler à
        l'arrivée » est un lien, après lui. */}
    {controle && retourAControler(r) && <span className="ss-ret-gestes">
     <Bouton variante={retourARecevoir(r)?'texte':'teinte'} icone={null} attrs={{'data-geste':'retour-controler','data-erv-ouvrir':r.returnId}} onClick={()=>setControleId(r.returnId)}>{trEbt('erv.ouvrir')}</Bouton>
    </span>}</>}/>;})}
  </Groupe>}
  <ReclamationsEbay compte={compte} headers={headers} confirm={confirm} relire={relire} actualiserIci={actualiserIci}/>
  {/* (9 déc., lot ebay-retour-video) La feuille de contrôle à l'arrivée (src/ebay/ControleRetourEbay.jsx), chargée à la demande. */}
  {controle && controleId && (ouverts||[]).some(r=>r.returnId===controleId) && <React.Suspense fallback={null}>
   <ControleRetourEbay retour={(ouverts||[]).find(r=>r.returnId===controleId)} appel={(action,payload,options)=>call(action,payload,headers,options)} confirm={confirm} deps={controle.deps || {}} onAssistant={controle.onAssistant || null}
    onFermer={()=>setControleId(null)} onFait={(etat)=>{setFaits(x=>({...x,['r:'+controleId]:etat==='rembourse'?'fait':etat}));}}/>
  </React.Suspense>}
 </section>;
}

// (19 déc., sans-doublons — Julien : « le même geste deux fois, c'est débile ») « À traiter » d'eBay : quatre lectures
// (retours et annulations, objet non reçu, tâches, évaluations) avaient CHACUNE leur « Actualiser » sur le même écran.
// UN « Actualiser » en tête relit les quatre (`relire` change, chaque lecture repart) ; ailleurs (Retours) rien ne change.
const LECTURES_A_TRAITER=['retours','reclamations','taches','evaluations'];
export function EbayATraiter({children}){
 const [relire,setRelire]=useState(0);
 // (27 déc., le téléphone) Les quatre lectures arrivent l'une après l'autre : au téléphone l'écran attend la dernière sous des rangées à
 // la taille des vraies, puis se montre d'un coup (rien ne glisse). Un « Actualiser » garde ce qui est lu à l'écran, le bouton tourne.
 const [premiere,enCours,poser]=useLecturesEbay(LECTURES_A_TRAITER);
 return <LecturesEbay poser={poser}>
  <div className="vrm-ebay-atraiter-tete" style={{display:'flex',justifyContent:'flex-end'}} data-ebt-attente-page={premiere?'1':undefined}><Bouton variante="texte" chargement={enCours && !premiere} attrs={{'data-ebay-actualiser-tout':String(relire)}} onClick={()=>setRelire(n=>n+1)}>{trEbt('ss.cx.actualiser')}</Bouton></div>
  {premiere?<AttenteLignes n={3} forme="demande" titre/>:null}
  {children(relire)}
 </LecturesEbay>;
}

export function EbayPromotion({compte='principal',headers,confirm,theme:C}){
 const call=(action,payload,headers,options)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers,options);
 const S=styleUI(C),[data,setData]=useState(undefined),[message,setMessage]=useState(''),[raison,setRaison]=useState(''),[busy,setBusy]=useState(false),[taux,setTaux]=useState({});
 async function charger(){setBusy(true);try{const j=await call('promotion',{},headers);setData(j);setRaison('');}catch(e){setData(null);setRaison(e.message);}finally{setBusy(false);}}
 useEffect(()=>{charger();},[]);
 const enTete=usePasLu('promotion',data===null,raison);
 async function geste(action,payload,dialog){if(!await confirm(dialog))return;setBusy(true);setMessage('');
  try{await call(action,{...payload,confirme:true},headers,{write:true});setMessage('Fait, confirmé par eBay.');await charger();}
  catch(x){setMessage(x.reason==='incertain'?'Je ne sais pas si c’est parti : regarde sur eBay avant de recommencer.':x.message);setBusy(false);}}
 const promues=new Map((data?.promues||[]).map(p=>[p.listingId,p]));
 const promoActive=!!data?.reglages?.promo?.actif,plafondPromo=data?.reglages?.promo?.plafond ?? null;
 const lignes=data?(Array.isArray(data.annonces)?data.annonces:[...promues.keys()].map(id=>({itemId:id,titre:''}))):[];
 const FRAIS=trOuEbt('ebx.fraisPromo', `Des frais prélevés par eBay UNIQUEMENT si ${motsVendeur().le} se vend par la promotion : ce pourcentage du prix de vente, en plus des frais habituels.`);
 return <section data-ebay-promotion={data===undefined?'en-cours':data===null?'pas-su':promues.size}>
  {/* (28 nov., sites soignés) En-tête, frais et état en liste groupée native (la tête du site dit déjà « Promotion eBay »). */}
  <Groupe titre={trEbt('ss.promo.titre')} pied={FRAIS} action={<Bouton variante="texte" onClick={charger} chargement={busy}>{trEbt('ss.cx.actualiser')}</Bouton>} attrs={{'data-ss-promo':''}}>
   {data===undefined && <Rangee titre={trEbt('ss.promo.lecture')}/>}
   {data===null && <Rangee titre={enTete?trEbt('plu.voir'):trEbt('ss.promo.passu')} sousTitre={enTete?'':(raison || '')} valeur={enTete?'—':undefined} sousLignes={2} ton="ambre" attrs={{'data-pas-su':'promotion'}}/>}
   {data && !lignes.length && <Rangee titre={trEbt('ss.promo.aucune')}/>}
   {data && lignes.length>0 && <Rangee titre={trEbt('ss.promo.n', {n: String(promues.size), total: String(lignes.length)})}/>}
  </Groupe>
  <Erreur message={message}/>
  {/* (9 déc., lot ebay-marketing) SA garde : promotion éteinte ⇒ « Promouvoir » éteint ; jamais un taux au-dessus de SON plafond
      (la route le refuse aussi : api/_lib/ebay-marketing.js). Arrêter reste toujours possible. */}
  <div style={{display:'grid',gap:8}}>{lignes.map(a=>{const p=promues.get(a.itemId),t=taux[a.itemId] ?? (p?String(p.taux).replace('.',','):String(Math.min(5,plafondPromo??5)).replace('.',','));const tN=Number(String(t).replace(',','.')),auDessus=plafondPromo!=null && tN>plafondPromo,bloque=!promoActive || auDessus,raisonBloque=!promoActive?trEbt('emk.promo.off'):auDessus?trEbt('emk.audessus',{taux:String(plafondPromo).replace('.',',')}):'';return <article key={a.itemId} data-ebay-promo={a.itemId} data-promue={p?'oui':'non'} style={{border:`1px solid ${C.border}`,borderRadius:12,padding:12,background:C.card}}>
   <b style={{fontSize:13,display:'block',overflowWrap:'anywhere'}}>{a.titre || 'Annonce '+a.itemId}</b>
   <div style={{fontSize:12,color:C.muted,marginTop:3}}>{p?`Promue à ${String(p.taux).replace('.',',')}\u00a0%`:'Pas promue'}</div>
   <div style={{display:'flex',gap:8,marginTop:8,flexWrap:'wrap',alignItems:'center'}}>
    <label style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:C.muted}}>Taux <input aria-label={`Taux pour ${a.titre || a.itemId}`} inputMode="decimal" value={t} onChange={e=>setTaux(x=>({...x,[a.itemId]:e.target.value}))} style={{...S.input,width:70,fontSize:17}}/> %</label>
    {!p && <button type="button" disabled={busy || bloque} title={raisonBloque || undefined} data-geste="promouvoir" style={{...S.button,minHeight:44}} onClick={()=>geste('promouvoir',{listingId:a.itemId,taux:t},{title:`Promouvoir à ${t}\u00a0% ?`,desc:`${a.titre || a.itemId}\n\n${FRAIS}`,ok:'Promouvoir',cancel:'Annuler'})}>Promouvoir</button>}
    {p && <button type="button" disabled={busy || bloque || String(t).replace(',','.')===String(p.taux)} title={raisonBloque || undefined} data-geste="changer-taux" style={{...S.button,minHeight:44}} onClick={()=>geste('changertaux',{listingId:a.itemId,taux:t,tauxVu:p.taux},{title:`Passer à ${t}\u00a0% ?`,desc:`${a.titre || a.itemId}\nTaux actuel : ${String(p.taux).replace('.',',')} %\n\n${FRAIS}`,ok:'Changer le taux',cancel:'Annuler'})}>Changer le taux</button>}
    {p && <button type="button" disabled={busy} data-geste="arreter-promo" style={{...S.button,minHeight:44}} onClick={()=>geste('arreterpromo',{listingId:a.itemId},{title:'Arrêter la promotion ?',desc:`${a.titre || a.itemId}\n\nL’annonce reste en ligne, sans promotion.`,ok:'Arrêter',cancel:'Annuler'})}>Arrêter</button>}
   </div>
  </article>;})}</div>
 </section>;
}

// `sansTitre` : rendu sous le repli « Tes achats gagnés sur eBay » d'eBay → Achats,
// qui le dit déjà (§7, une phrase une fois) — seul « Actualiser » reste.
export function EbayAchats({compte='principal',headers,theme:C,sansTitre=false}){
 const call=(action,payload,headers)=>appelerEbay(action,{...payload,...(compte && compte!=='principal'?{compte}:{})},headers);
 const S=styleUI(C),[rows,setRows]=useState(undefined),[raison,setRaison]=useState(''),[busy,setBusy]=useState(false);
 async function charger(){setBusy(true);try{const j=await call('achats',{},headers);setRows(Array.isArray(j.achats)?j.achats:null);setRaison('');}catch(e){setRows(null);setRaison(e.message);}finally{setBusy(false);}}
 useEffect(()=>{charger();},[]);
 // (25 nov., filtre par plateforme d'Achats) Le nombre d'achats de CE compte eBay, publié (lu seulement : pas su ⇒ rien).
 useEffect(()=>{ publierAchatsSite('ebay','compte:'+compte,Array.isArray(rows)?rows.length:null,{pasLu:rows===null}); },[rows,compte]);   // (3 déc.) lecture ratée ⇒ « — pas lu »
 useEffect(()=>()=>publierAchatsSite('ebay','compte:'+compte,null),[compte]);
 // (4 déc. soir, A2 — règle 11) Les MÊMES achats en tuiles pour la grille de la vitrine (clé = SON itemId, jamais rapprochée
 // d'une autre ; l'étape ne dit que ce qu'eBay rend : expédié, payé, à payer). Sous la vitrine, la liste ci-dessous se tait.
 const vitrine=useVueAchatsVitrine();
 const sigEb=Array.isArray(rows)?rows.map(a=>a.itemId+'~'+(a.expedieLe?'e':a.payeLe?'p':'')+'~'+a.prix).join('|'):(rows===null?'null':'');
 useEffect(()=>{ publierTuilesSite('ebay','compte:'+compte,Array.isArray(rows)?rows.map((a,i)=>{ const pn=Number(a.prix); const eur=!a.devise || a.devise==='EUR';
   return { cle:String(a.itemId)+(rows.findIndex(b=>b.itemId===a.itemId)!==i?':'+i:''), titre:a.titre || '', photo:a.photo || '', prix:a.prix && Number.isFinite(pn)?euros({value:pn.toFixed(2),currency:a.devise || 'EUR'}):'',
     prixN:eur && Number.isFinite(pn) && pn>0?pn:null, etat:a.expedieLe?trEbt('av.etat.expedie'):(a.payeLe || /^complete$/i.test(a.statut || ''))?trEbt('av.etat.paye'):/incomplete|pending/i.test(a.statut || '')?trEbt('av.etat.aPayer'):'',
     cat:a.expedieLe?'route':'autre', t:Date.parse(a.date || '') || 0, href:`https://www.ebay.fr/itm/${encodeURIComponent(a.itemId)}`, flou:false,
     compte:nomCompteVente('ebay',{_compte:String(compte)},{}) || '', compteCle:'ebay:'+String(compte) }; }):null); },[sigEb,compte]);   // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>()=>publierTuilesSite('ebay','compte:'+compte,null),[compte]);
 return <section data-ebay-achats={rows===undefined?'en-cours':rows===null?'pas-su':rows.length}>
  <div style={{display:'flex',alignItems:'center',gap:8,margin:'0 0 10px'}}>{!sansTitre && <h3 className="vrm-ebay-titre-onglet" style={{margin:0,fontSize:15,color:C.text}}>Achats eBay · 60 derniers jours</h3>}<button type="button" onClick={charger} disabled={busy} style={{...S.button,marginLeft:'auto'}}>Actualiser</button></div>
  {rows===undefined && <p style={{fontSize:12,color:C.muted}}>Lecture de tes achats…</p>}
  {rows===null && <p style={{fontSize:12,color:C.muted}} data-pas-su="achats">{raison || 'Je n’ai pas pu lire tes achats eBay.'}</p>}
  {Array.isArray(rows) && !rows.length && <p style={{fontSize:12,color:C.muted}}>Aucun achat eBay sur les 60 derniers jours.</p>}
  {Array.isArray(rows) && rows.length>0 && !vitrine && <div className="vrm-buy-list" style={{background:C.card,border:`1px solid ${C.border}`}}>{rows.map((a,i)=>{
   // La même ligne que les achats Vinted (`vrm-buy-row`). L'étape ne dit que
   // ce qu'eBay rend : expédié (ShippedTime), payé, ou à payer. « Reçu » n'est
   // jamais affiché : eBay ne le dit pas à l'acheteur dans cette réponse.
   const st=a.expedieLe?{label:'Expédié',color:C.blue || C.accent}:(a.payeLe || /^complete$/i.test(a.statut || ''))?{label:'Payé',color:C.muted}:/incomplete|pending/i.test(a.statut || '')?{label:'À payer',color:C.warn}:null;
   return <div key={a.itemId+':'+i} className="vrm-buy-row" data-ebay-achat={a.itemId}>
    <div className="vrm-buy-ph" style={{background:C.card2 || C.bg}}>{a.photo?<img src={a.photo} alt="" data-vrm-vignette="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:null}</div>
    <div className="vrm-buy-main">
     <div className="vrm-buy-title" style={{color:C.text}} title={a.titre || ''}>{a.titre || 'Annonce '+a.itemId}</div>
     <div className="vrm-buy-meta" style={{color:C.muted}}>
      {st && <span className="vrm-buy-statut" style={{color:C.text}} data-ebay-achat-etape={st.label}><i style={{background:st.color}}/>{st.label}</span>}
      {a.date && <span style={{whiteSpace:'nowrap'}}>{new Date(a.date).toLocaleDateString(localeCourante(),{day:'numeric',month:'short'})}</span>}
      {a.vendeur && <span>· {a.vendeur}</span>}
      {a.suivi && <span data-ebay-achat-suivi="">· {a.suivi.transporteur?a.suivi.transporteur+' ':''}n°{a.suivi.numero}</span>}
     </div>
    </div>
    <div className="vrm-buy-price" style={{color:C.text}}>{a.prix && Number.isFinite(Number(a.prix))?euros({value:Number(a.prix).toFixed(2),currency:a.devise || 'EUR'}):''}</div>
    <div className="vrm-buy-act"><a className="vrm-buy-quick" href={`https://www.ebay.fr/itm/${encodeURIComponent(a.itemId)}`} target="_blank" rel="noreferrer" title={tr('ebt.diag.voir')} aria-label={tr('ebt.diag.voir')} style={{color:C.muted,fontSize:13,fontWeight:600,textDecoration:'none'}}>↗</a></div>
   </div>;})}</div>}
  {/* (20 déc., Julien : « dans Achats, il y a mes favoris eBay tout en bas, je sais pas pourquoi c'est là ») Les favoris eBay vivent
      avec eBay : la page « Recherches et alertes eBay » (src/App.jsx, `ebayRecherches`), plus sous les achats. */}
 </section>;
}

// (30 nov., lot ebay-complet-lecture) SES FAVORIS eBAY — les objets qu'il SUIT sur eBay (côté acheteur, Trading
// GetMyeBayBuying → WatchList, action `favoris`). Julien : « sur l'application j'avais des favoris et ils se retrouvent
// pas du tout dans VRM ». LECTURE seule : rien n'est acheté, ni enchéri, ni retiré d'ici. Pas lu ⇒ dit (jamais « aucun »).
export function EbayFavoris({compte='principal',headers,theme:C}){
 const [f,setF]=useState(undefined),[busy,setBusy]=useState(false);
 async function charger(){setBusy(true);try{const j=await appelerEbay('favoris',{...(compte && compte!=='principal'?{compte}:{})},headers);setF(Array.isArray(j.favoris)?{l:j.favoris,total:j.total}:null);}catch(_){setF(null);}finally{setBusy(false);}}
 useEffect(()=>{charger();},[compte]);
 const l=f && Array.isArray(f.l)?f.l:null;
 return <section data-ebay-favoris={f===undefined?'en-cours':l===null?'pas-su':l.length} style={{marginTop:16}}>
  <div style={{display:'flex',alignItems:'center',gap:8,margin:'0 0 6px'}}><h3 data-ebay-favoris-titre="" style={{margin:0,fontSize:15,fontWeight:600,color:C.text}}>{trEbt('ebf.titre')}{l && l.length?` · ${f.total!=null && f.total>l.length?trEbt('ebf.surN',{n:l.length,total:f.total}):l.length}`:''}</h3><button type="button" onClick={charger} disabled={busy} style={{...styleUI(C).button,marginLeft:'auto'}} aria-label={trEbt('ebf.voir')}>↻</button></div>
  <p style={{fontSize:12,color:C.muted,margin:'0 0 8px'}}>{trEbt('ebf.aide')}</p>
  {f===null && <p style={{fontSize:12,color:C.muted}} data-pas-su="favoris">{trEbt('ebf.illisible')}</p>}
  {l && !l.length && <p style={{fontSize:12,color:C.muted}}>{trEbt('ebf.vide')}</p>}
  {l && l.length>0 && <div className="vrm-buy-list" style={{background:C.card,border:`1px solid ${C.border}`}}>{l.map((a)=>{
   const fin=Date.parse(a.fin || '');
   return <a key={a.itemId} className="vrm-buy-row" data-ebay-favori={a.itemId} href={`https://www.ebay.fr/itm/${encodeURIComponent(a.itemId)}`} target="_blank" rel="noreferrer" style={{textDecoration:'none'}}>
    <div className="vrm-buy-ph" style={{background:C.card2 || C.bg}}>{a.photo?<img src={a.photo} alt="" data-vrm-vignette="" loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:null}</div>
    <div className="vrm-buy-main">
     <div className="vrm-buy-title" style={{color:C.text}} title={a.titre || ''}>{a.titre || a.itemId}</div>
     <div className="vrm-buy-meta" style={{color:C.muted}}>
      {Number.isFinite(fin) && <span style={{whiteSpace:'nowrap'}}>{trEbt('ebf.fin',{quand:new Date(fin).toLocaleDateString(localeCourante(),{day:'numeric',month:'short'})})}</span>}
      {a.enchere && <span>{trEbt('ebf.enchere')}</span>}
      {a.vendeur && <span>{a.vendeur}</span>}
     </div>
    </div>
    <div className="vrm-buy-price" style={{color:C.text}}>{a.prix!=null?euros({value:Number(a.prix).toFixed(2),currency:a.devise || 'EUR'}):'—'}</div>
    <div className="vrm-buy-act" aria-hidden="true" style={{color:C.muted,fontSize:13,fontWeight:600}}>↗</div>
   </a>;})}</div>}
 </section>;
}
