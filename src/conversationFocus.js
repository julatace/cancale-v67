import {useEffect,useRef,useState} from 'react';
import { MQ_TELEPHONE } from './coque.js';
import { verrouillerDefilement } from './verrouDefilement.js';   // (17 déc., tablette) LA règle de coque, src/coque.js

// Une conversation mobile est modale ; sur ordinateur la liste reste accessible.
export function useConversationFocus(selectedId,onClose){
 const close=useRef(onClose);close.current=onClose;
 const [node,setNode]=useState(null);
 const [mobile,setMobile]=useState(()=>window.matchMedia(MQ_TELEPHONE).matches);
 useEffect(()=>{const media=window.matchMedia(MQ_TELEPHONE),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
 useEffect(()=>{
  if(!selectedId || !node)return;
  const opener=document.activeElement;
  // (30 déc., iphone-stabilite) le verrou COMPTÉ (src/verrouDefilement.js) : une galerie ouverte dans la conversation ne le défait plus.
  const locks=mobile?[document.body,document.querySelector('main')].filter(Boolean).map(el=>verrouillerDefilement(el)):[];
  if(mobile)node.setAttribute('aria-modal','true');else node.removeAttribute('aria-modal');
  const controls=()=>[...node.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length>0);
  const initial=node.querySelector('[aria-label="Fermer la conversation eBay"]')||controls()[0];   // (1er janv.) dans les 4 autres langues, le libellé change : la sortie est le premier bouton
  initial?.focus({preventScroll:true});
  let composition=false;
  const debutComposition=()=>{composition=true;},finComposition=()=>{composition=false;};
  const keyboard=event=>{
   if(composition||event.defaultPrevented||event.isComposing||event.keyCode===229)return;
   // Une confirmation d’envoi ouverte au-dessus conserve ses propres touches.
   if(!node.contains(event.target))return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current();return;}
   if(!mobile || event.key!=='Tab')return;
   const items=controls(),first=items[0],last=items[items.length-1];
   if(!first)return;
   if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
  };
  node.addEventListener('keydown',keyboard);
  node.addEventListener('compositionstart',debutComposition);node.addEventListener('compositionend',finComposition);
  return()=>{
   node.removeEventListener('keydown',keyboard);
   node.removeEventListener('compositionstart',debutComposition);node.removeEventListener('compositionend',finComposition);
   locks.forEach((rendre)=>rendre());
   if(opener?.isConnected && opener!==document.body)opener.focus({preventScroll:true});
   else document.querySelector('[aria-label="Rechercher un message eBay"]')?.focus({preventScroll:true});
  };
 },[selectedId,mobile,node]);
 return setNode;
}
