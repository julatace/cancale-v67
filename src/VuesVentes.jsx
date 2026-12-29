import React, { useEffect, useId, useRef, useState } from 'react';
import { lireVues, ecrireVues, nettoyerVue, restaurerVue } from './vuesVentes.js';
import './vues-ventes.css';
import { tr, localeCourante } from './i18n/index.js';
const periodeLisible = p => p ? [p.from,p.to].map(d=>d?new Date(d).toLocaleDateString(localeCourante()):'…').join(' → ') : '';
// (29 déc., revue « ventes ») chaque texte passe par tr() (5 langues) ; les boutons ont les formes natives, 44 px au doigt.
const LIBELLES = { all:'all', pending:'pending', done:'done', cancelled:'cancelled', aexpedier:'pending', transit:'transit', finalisees:'finalisees', annulees:'cancelled' };
const libelle = (f) => (LIBELLES[f] ? tr('vv2.f.' + LIBELLES[f]) : '');
export default function VuesVentes({ owner, plateforme, valeur, onAppliquer }) {
  const contexte = JSON.stringify([owner, plateforme]);
  const [etat, setEtat] = useState(() => ({ contexte, vues:lireVues(owner, plateforme) }));
  const vues = etat.contexte === contexte ? etat.vues : lireVues(owner, plateforme);
  const [pq,setPq] = useState(false);
  const [nom,setNom] = useState(''), [message,setMessage] = useState(''), [supprimee,setSupprimee] = useState(null);
  const details = useRef(null), bouton = useRef(null), champ = useRef(null);
  const id = useId();
  useEffect(() => { setNom('');setMessage('');setSupprimee(null);if(details.current)details.current.open=false; }, [contexte]);
  useEffect(() => {
    const actualiser = e => { if(e.key === `vrm_vues_ventes:${JSON.stringify([owner,plateforme])}`) setEtat({contexte,vues:lireVues(owner,plateforme)}); };
    window.addEventListener('storage',actualiser);return()=>window.removeEventListener('storage',actualiser);
  },[contexte,owner,plateforme]);
  const sauver = liste => {
    if(!ecrireVues(owner,plateforme,liste)){setMessage(tr('vv2.m.stockage'));return false;}
    setEtat({contexte,vues:liste});return true;
  };
  const enregistrer = e => {
    e.preventDefault();const titre=nom.trim(), vue=nettoyerVue(valeur,plateforme), actuelles=lireVues(owner,plateforme);
    if(!titre){setMessage(tr('vv2.m.nom'));champ.current?.focus();return;}
    if(actuelles.some(v=>v.nom.toLocaleLowerCase('fr')===titre.toLocaleLowerCase('fr'))){setMessage(tr('vv2.m.existe'));return;}
    if(actuelles.length>=12){setMessage(tr('vv2.m.max'));return;}
    if(!vue){setMessage(tr('vv2.m.filtres'));return;}
    if(sauver([...actuelles,{id:crypto.randomUUID(),nom:titre,vue}])){setNom('');setSupprimee(null);setMessage(tr('vv2.m.enregistree'));}
  };
  const appliquer = v => {const valeur=restaurerVue(v.vue,plateforme);if(!valeur)return;onAppliquer(valeur);details.current.open=false;bouton.current?.focus();setMessage(tr('vv2.m.appliquee', { nom: v.nom }));};
  return <div className="vrm-vues" data-vues-plateforme={plateforme}>
    <details ref={details} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();details.current.open=false;bouton.current?.focus();}}}>
      <summary ref={bouton} className="sb-touche">{tr('vv2.titre')}{vues.length>0 && <span>{vues.length}</span>}</summary>
      <section aria-label={tr('td.vuesVentesEnregistrees')} className="vrm-vues-panneau">
        <p>{tr('vv2.intro')}</p>
        <button type="button" className="sb-lien vrm-vues-pq" aria-expanded={pq ? 'true' : 'false'} onClick={()=>setPq(x=>!x)}>{tr('vv2.pourquoi')}</button>{pq ? <p className="vrm-vues-pq-texte">{tr('vv2.pourquoiTexte')}</p> : null}
        {!owner ? <p>{tr('vv2.connecte')}</p> : <>
          {vues.length ? <ul>{vues.map(v=><li key={v.id}><button type="button" className="vrm-vue-appliquer" onClick={()=>appliquer(v)}><strong>{v.nom}</strong><small>{v.vue.filtre==='done' && plateforme==='ebay'?tr('vv2.f.expediees'):libelle(v.vue.filtre)}{v.vue.recherche ? ` · ${v.vue.recherche}`:''}{v.vue.periode ? ` · ${periodeLisible(v.vue.periode)}`:''}</small></button><button type="button" className="sb-rond vrm-vue-suppr" aria-label={tr('vv2.supprimer', { nom: v.nom })} onClick={()=>{if(sauver(lireVues(owner,plateforme).filter(x=>x.id!==v.id))){setSupprimee(v);setMessage(tr('vv2.m.supprimee'));}}}>×</button></li>)}</ul> : <p>{tr('vv2.aucune')}</p>}
          {supprimee && <button type="button" className="sb-touche" onClick={()=>{const actuelles=lireVues(owner,plateforme);if(actuelles.length>=12 || actuelles.some(v=>v.id===supprimee.id || v.nom.toLocaleLowerCase('fr')===supprimee.nom.toLocaleLowerCase('fr'))){setMessage(tr('vv2.m.restaurer'));return;}if(sauver([...actuelles,supprimee])){setSupprimee(null);setMessage(tr('vv2.m.restauree'));}}}>{tr('vv2.annulerSuppr')}</button>}
          <form onSubmit={enregistrer}><label htmlFor={id}>{tr('vv2.enregistrerLabel')}</label><div><input ref={champ} id={id} value={nom} onChange={e=>setNom(e.target.value)} maxLength={40} placeholder={tr('td.nomVue')} autoComplete="off"/><button type="submit" className="sb-touche">{tr('vv2.enregistrer')}</button></div></form>
        </>}
      </section>
    </details>
    <span role="status" className="vrm-vues-message">{message}</span>
  </div>;
}
