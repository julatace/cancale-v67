// (6 nov., vitesse 2) Sorti tel quel de src/ebayGestion.jsx : Messages s'en sert pour
// TOUTES les conversations, sans charger les écrans eBay (chargés à la demande).
import React,{useEffect,useState} from 'react';
import { MQ_TELEPHONE } from './coque.js';   // (17 déc., tablette) LA règle de coque, src/coque.js
import {createPortal} from 'react-dom';

// (24 nov., WCAG 2.1 AA) Au téléphone le fil est posé SUR l'écran (portail plein écran) : une feuille modale
// (`aria-modal`) ; à l'ordinateur, un volet à côté de la liste (pas modal). Même seuil que le portail.
export const telFil = () => { try { return window.matchMedia(MQ_TELEPHONE).matches; } catch (_) { return false; } };
// (5 déc., Messages en deux volets) Vrai quand la liste et la conversation sont côte à côte (ordinateur, ≥ 1000 px) :
// « Proposer une offre » y devient une touche de la barre du bas ; au téléphone, rien ne change.
export function useDeuxVolets(){
 const q='(min-width:1000px)';
 const [v,setV]=useState(()=>{ try { return window.matchMedia(q).matches; } catch (_) { return false; } });
 useEffect(()=>{ let m; try { m=window.matchMedia(q); } catch (_) { return undefined; } const f=()=>setV(m.matches); m.addEventListener('change',f); return()=>m.removeEventListener('change',f); },[]);
 return v;
}
export function ResponsiveChatPortal({children}){
 const [mobile,setMobile]=useState(()=>window.matchMedia(MQ_TELEPHONE).matches);
 useEffect(()=>{const m=window.matchMedia(MQ_TELEPHONE),change=()=>setMobile(m.matches);m.addEventListener('change',change);return()=>m.removeEventListener('change',change);},[]);
 return mobile?createPortal(children,document.body):children;
}
