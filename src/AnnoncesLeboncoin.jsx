import BilanSynchronisation from './BilanSynchronisation.jsx';
import React,{useMemo,useState} from 'react';
import DansFiche from './DansFiche.jsx';
import {attrsFicheLigne} from './ficheLigne.js';
import {etatAnnonceLeboncoin,lienAnnonceLeboncoin} from './etatAnnonceLeboncoin.js';
import './annonces-leboncoin.css';
import {STYLE_FLOU} from './flouCompte.js';
import {ListeParCompte} from './GroupesComptes.jsx'; // (11 nov.) annonces des autres comptes regroupées, repliées
import {montant} from './format.js';
import {tr,date as dateLoc,ajouterTextes} from './i18n/index.js';
import lbcFr from './i18n/langues/fr/revueLbc.js';
import lbcEn from './i18n/langues/en/revueLbc.js';
import lbcEs from './i18n/langues/es/revueLbc.js';
import lbcIt from './i18n/langues/it/revueLbc.js';
import lbcDe from './i18n/langues/de/revueLbc.js';
// (7 déc., revue textes/boutons) Ses mots arrivent avec lui : l'écran peut se dessiner sans le français de l'app (rendu seul).
ajouterTextes({ fr: lbcFr, en: lbcEn, es: lbcEs, it: lbcIt, de: lbcDe });
import {useLangue} from './i18n/react.js';
import {useJugerCibles} from './agir/porte.js';
import {PasConnectee,attrsPorte} from './agir/Agir.jsx';
// (1er déc., agir-connecte-partout) « Supprimer » d'une annonce Leboncoin : la PORTE du compte de CETTE annonce (file ou panneau) ;
// refusée ⇒ le bouton est éteint d'avance (rien ne part, aucune confirmation) et la ligne courte est dite à côté.
// (15 déc., annonces-vc-parfait) Refusée par la porte, la ligne courte (« Extension pas connectée sur ce compte ») se disait sur
// CHAQUE rangée, et dans la case de 44 px de la photo : une lettre par ligne. Une même phrase sur chaque ligne est UNE phrase
// (CLAUDE.md §7) : éteint, le bouton et sa raison ne vivent que dans la fiche de l'annonce (`DansFiche seulementFiche`).
function SupprimerLbc({ad,num,enVol,onSupprimer,cle}){
  const compte=String(ad.account||ad.lbcUser||'').replace(/^lbc-account:/i,'');
  const j=useJugerCibles([{site:'leboncoin',compte}],'supprimer');
  const b=<><button type="button" data-lbc-supprimer={ad.id} disabled={!!enVol} {...attrsPorte(j.verdict,'leboncoin','supprimer')} onClick={j.ok?()=>onSupprimer({id:String(ad.id),compte:String(ad.account||ad.lbcUser||''),numero:num,title:ad.subject||ad.title||'',prix:ad.price}):undefined} aria-label={`${tr('actionsExt.supprimer')} : ${ad.subject||ad.title||ad.id}`} data-vrm-panneau="supprimer" data-vrm-panneau-site="leboncoin">{tr('actionsExt.supprimer')}</button>{j.ok?null:<PasConnectee verdict={j.verdict}/>}</>;
  return j.ok||!cle?b:<DansFiche cle={cle} seulementFiche>{b}</DansFiche>;
}
import {BarreOutils,Filtres} from './ui/index.js';   // (14 nov.) les briques communes des listes
import {attrsAvantSite,clicAvantSite,PaireAvantSiteHote} from './paires/PaireAvantSite.jsx';   // (16 nov.) la rangée touchée monte à sa place
// (6 nov., v36-visuel-2) La règle unique des euros (`montant`) : « 90 € », jamais « 90,00 € ».
const euros = n => n != null && n !== '' && /^\d+(\.\d+)?$/.test(String(n)) && Number.isFinite(Number(n)) ? montant(Number(n)) : '—';
function Photo({src}) {
 const [ko,setKo]=useState(false);
 let url='';try {const u=new URL(src);if(u.protocol==='https:'&&!u.username&&!u.password)url=u.href;}catch{}
 return url&&!ko ? <img src={url} alt="" data-vrm-vignette="" loading="lazy" onError={()=>setKo(true)}/> : <span aria-label={tr('rt.lbc.photoIndispo')} className="vrm-lbc-catalog-photo-empty">—</span>;
}
// (28 oct.) Le N° d'une annonce est celui de la règle de tout l'écran
// (`numeroLbcIdentite` : lien posé à la main, sinon référence VRM traduite par la
// remise à zéro 013) — passé par le parent. La référence BRUTE (« 493 ») n'est
// jamais affichée : avant la 013 elle désignait une autre paire.
// (29 oct.) « Supprimer de Leboncoin » : seulement quand le parent le permet
// (`onSupprimer` : l'extension de ce Chrome sait le faire), sur une annonce
// encore en ligne ou en pause — jamais sur une vendue ou déjà retirée. Le parent
// confirme (« sans retour ») et envoie ; ici on ne fait que proposer le geste.
const SUPPRIMABLE = new Set(['active','aconfirmer','pause','inconnu']);
// (29 oct., « mêmes méthodes d'affichage que Vinted ») Sous le titre, les
// CHIFFRES de l'annonce quand Leboncoin les a donnés (statistiques lues par
// l'extension sur sa page de statistiques : favoris, vues, messages) et depuis
// quand elle est en ligne — jamais un chiffre inventé, jamais 0 pour « pas su ».
// (7 déc., revue textes/boutons) Les mots et les dates dans la langue affichée (pluriels par tr, dates par Intl).
const dateCourte = (iso) => { const t = Date.parse(String(iso || '')); if (!Number.isFinite(t)) return ''; const d = new Date(t); return dateLoc(d, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
export function chiffresAnnonceLbc(ad) {
 const s = (ad && ad.stats) || {};
 const out = [];
 if (Number.isFinite(s.favoris)) out.push(tr('rt.lbc.favoris', { n: s.favoris }));
 if (Number.isFinite(s.vues)) out.push(Number.isFinite(s.jours) && s.jours > 0 ? tr('rt.lbc.vuesEn', { n: s.vues, j: s.jours }) : tr('rt.lbc.vues', { n: s.vues }));
 if (Number.isFinite(s.messages)) out.push(tr('rt.lbc.messages', { n: s.messages }));
 return out.join(' · ');
}
// (6 nov.) `aConfirmerDe(ad)` : la règle « en ligne » de Leboncoin
// (src/enLigneLbc.js) ; `confirmer` : la raison et le geste (rendus par l'écran,
// qui sait l'état de l'extension), dits UNE fois en tête de la liste (§7).
export default function AnnoncesLeboncoin({outils=null,annonces=[],ventes={},lectureKO=false,numeroDe=null,owner='',sortieDe=null,onSupprimer=null,enVol=null,floute=null,aConfirmerDe=null,confirmer=null,compteOuvert='',achatDe=null,lienVintedDe=null,retraitDe=null,onRelierVinted=null}) {
 useLangue();
 // (31 oct.) `floute(ad)` : l'annonce d'un AUTRE compte que le compte Leboncoin
 // ouvert reste visible, estompée (le même STYLE_FLOU que Vinted, §11).
 const estFloute=ad=>typeof floute==='function'&&!!floute(ad);
 // (11 nov.) Le compte d'une annonce (identité, « lbc-account:X » = X) et son nom lu sur l'annonce, pour les groupes par compte.
 const idCompteAnn=ad=>String(ad?.account||ad?.lbcUser||'').replace(/^lbc-account:/i,'');
 const nomCompte=id=>{const a=annonces.find(x=>idCompteAnn(x)===id&&x.accountName);return a?String(a.accountName):(id?tr('rt.relie.nomId',{id:id.slice(0,8)}):'');};
 const [recherche,setRecherche]=useState(''),[filtre,setFiltre]=useState('toutes');
 const lignes=useMemo(()=>annonces.map(ad=>({ad,num:(numeroDe&&numeroDe(ad))||'',...etatAnnonceLeboncoin(ad,ventes,sortieDe,aConfirmerDe)})),[annonces,ventes,numeroDe,sortieDe,aConfirmerDe]);
 const choix=[['toutes',tr('rt.lbc.f.toutes')],['active',tr('rt.lbc.f.active')],['aconfirmer',tr('rt.lbc.f.aconfirmer')],['pause',tr('rt.lbc.f.pause')],['vendue',tr('rt.lbc.f.vendue')],['autres',tr('rt.lbc.f.autres')]];
 const CONNUS=['active','aconfirmer','pause','vendue'];
 const visibles=lignes.filter(l=>(filtre==='toutes'||(filtre==='autres'?!CONNUS.includes(l.etat):l.etat===filtre))
  && [l.ad.subject,l.ad.title,l.ad.accountName,l.num?'N°'+l.num:''].join(' ').toLocaleLowerCase('fr').includes(recherche.trim().toLocaleLowerCase('fr')));
 const compteDe=ad=>String(ad?.account||ad?.lbcUser||'non-attribue');
 const comptesBilan=[...new Map(annonces.map(ad=>[compteDe(ad),{uid:compteDe(ad),nom:ad.accountName||(compteDe(ad)==='non-attribue'?tr('rt.lbc.nonAttribue'):compteDe(ad))}])).values()];
 const bilan=[{id:'lbc-annonces',libelle:tr('rt.lbc.annonces'),comptes:comptesBilan,items:annonces.map(ad=>({id:ad.id,compte:compteDe(ad),titre:ad.subject||ad.title,valeurs:[ad.price,ad.status,ad.pauseAt,ad.plusVueAt,ad.images?.[0],ad.images?.length]})),erreur:lectureKO,partiel:true,revision:annonces.map(ad=>ad.seenAt)}];
 // (14 nov., refonte visible — Julien : « la liste arrive après un écran et demi ») LA LISTE D'ABORD :
 // une barre (le champ de recherche + les outils de l'écran, `outils`), de petites capsules de filtre,
 // puis des RANGÉES denses (photo 52, le N° et le nom, une ligne d'état, le prix) au lieu de grandes
 // cartes photo de 300 px. Les briques communes (`src/ui`) : la même forme que Annonces · Vinted.
 // « Mes annonces » et « N reçues » ne prennent plus une ligne : le nombre est dans « Toutes »,
 // la note « D'où viennent ces états ? » et « Données » passent sous la liste. Rien de retiré.
 const nDe=id=>id==='toutes'?lignes.length:lignes.filter(l=>id==='autres'?!CONNUS.includes(l.etat):l.etat===id).length;
 return <section className="vrm-pf-liste" aria-label={tr('rt.lbc.mesAnnoncesLbc')} data-pf-liste="leboncoin">
  <h2 className="vrm-sr">{tr('rt.lbc.mesAnnonces')}</h2>
  {lectureKO?<p role="status" className="vrm-pf-note" data-lbc-catalog="pas-su">{tr('rt.lbc.lectureKO')}</p>:<>
   {confirmer&&lignes.some(l=>l.etat==='aconfirmer')&&<p className="vrm-lbc-catalog-confirmer vrm-pf-note" data-lbc-confirmer-phrase="">{confirmer}</p>}
   <div className="vrm-pf-collant" data-pf-outils="leboncoin">
    <BarreOutils valeur={recherche} onChange={setRecherche} placeholder={tr('plateformes.lbc.chercher')} label={tr('rt.lbc.rechercher')}>{outils}</BarreOutils>
     <Filtres label={tr('rt.lbc.etats')} valeur={filtre} onChange={setFiltre}
     options={choix.filter(([id])=>(id!=='aconfirmer'||lignes.some(l=>l.etat==='aconfirmer'))&&(id==='toutes'||id===filtre||nDe(id)>0)).map(([id,nom])=>({v:id,l:nom,n:nDe(id)}))}/>
   </div>
   {!visibles.length?<p className="vrm-lbc-catalog-vide vrm-pf-vide">{lignes.length?tr('rt.lbc.aucuneSelection'):tr('rt.lbc.aucune')}</p>:
    <ul className="vrm-pf-rangees sb-liste" data-sb-liste="" onClick={clicAvantSite}><ListeParCompte enLi unite="annonce" libelle={tr('rt.lbc.compteOuvert')} lignes={visibles} ouvert={compteOuvert} floute={(l)=>estFloute(l.ad)} compteDe={(l)=>idCompteAnn(l.ad)} nomDe={nomCompte} rendre={({ad,num,etat,label,livraison,suivi})=>{const lien=lienAnnonceLeboncoin(ad);const lieVinted=!!lienVintedDe?.(ad);const retrait=retraitDe?.(ad);const achat=num ? achatDe?.(num) : null;const ch=chiffresAnnonceLbc(ad);const depuis=etat==='active'&&dateCourte(ad.publieeLe);
     // (14 nov., proposition 62) Toucher l'annonce ouvre LA fiche de la paire (le N° de CETTE annonce : lien posé, référence) ; « Gérer » et « Supprimer » y sont rendus (`DansFiche`).
     const fl=attrsFicheLigne({contexte:'annonce',site:'leboncoin',cle:'l'+ad.id,nums:num?[String(num)]:[],photo:ad.images?.[0]||'',titre:ad.subject||ad.title||'',prix:euros(ad.price)!=='—'?euros(ad.price):''});
     // (16 nov.) Au téléphone, la rangée touchée MONTE à sa place (la même carte qu'Annonces · Vinted) : prix, jours en ligne,
     // favoris lus par Leboncoin, et le prix d'achat saisi de SON N° ; « ⋯ » ouvre la fiche (src/paires/PaireAvantSite.jsx).
     const jours=etat==='active'&&Number.isFinite(Date.parse(String(ad.publieeLe||'')))?Math.max(0,Math.floor((Date.now()-Date.parse(String(ad.publieeLe)))/86400000)):null;
     const av=attrsAvantSite({site:'leboncoin',id:ad.id,prix:euros(ad.price),jours,favoris:Number.isFinite(ad?.stats?.favoris)?ad.stats.favoris:null,num,lien});
     return <li key={ad.id} {...fl} {...av} className="vrm-ui-ligne vrm-pf-rangee sb-rangee-site" data-lbc-catalog-id={ad.id} data-lbc-catalog-etat={etat} data-flou={estFloute(ad)?'1':'0'} style={estFloute(ad)?STYLE_FLOU:undefined}>
     <span className="vrm-ui-ligne-photo" aria-hidden="true"><Photo key={ad.images?.[0]||ad.id} src={ad.images?.[0]}/></span>
     <span className="vrm-ui-ligne-textes vrm-pf-textes">
      <strong className="vrm-ui-ligne-titre">{num?<span className="vrm-pf-num" data-lbc-catalog-num={num}>{`N°${num}`}</span>:null}<button type="button" className="vrm-pf-titre-ouvrir" data-fiche-ligne-ouvre="" data-lbc-ouvrir={ad.id} aria-haspopup="dialog"><span>{ad.subject||ad.title||tr('rt.lbc.sansTitre')}</span></button></strong>
      <span className="vrm-ui-ligne-sous vrm-lbc-meta"><span data-etat={etat}>{label}</span><span data-lbc-catalog-compte="">{` · ${ad.accountName||tr('rt.lbc.compteSansNom')}`}</span>{depuis?<span data-lbc-catalog-depuis="">{' · '+tr('rt.lbc.depuis',{date:depuis})}</span>:''}{suivi?<span>{` · ${livraison?tr('rt.lbc.livraison'):tr('rt.lbc.vente')} · ${suivi}`}</span>:null}{ch?<span data-lbc-catalog-chiffres="">{` · ${ch}`}</span>:null}</span>
      {retrait ? <span className="vrm-lbc-lien-retrait">{tr('plateformes.lbc.retraitAilleurs', { plateforme: retrait })}</span>
        : num ? <span className="vrm-lbc-lien-etat">{lieVinted ? tr('plateformes.lbc.lieeVinted') + ' · ' : ''}{achat == null ? tr('plateformes.lbc.achatNonRenseigne') : tr('plateformes.lbc.prixAchat', { prix: montant(achat) })}</span>
        : etat === 'active' && onRelierVinted ? <button type="button" className="vrm-lbc-lien-action" data-lbc-relier-vinted={ad.id}
          onClick={(e) => { e.stopPropagation(); onRelierVinted(ad); }}>{tr('plateformes.lbc.relierVinted')}</button> : null}
     </span>
     <b className="vrm-ui-ligne-valeur">{euros(ad.price)}</b>
     <DansFiche cle={fl['data-fiche-ligne']}><span className="vrm-pf-gestes">{lien&&<a href={lien} target="_blank" rel="noreferrer" aria-label={tr('rt.lbc.gererAria',{titre:ad.subject||ad.title||ad.id})} title={tr('rt.lbc.gerer')}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17 17 7M7 7h10v10"/></svg></a>}
     {typeof onSupprimer==='function'&&SUPPRIMABLE.has(etat)&&ad.status!=='deleted'&&<SupprimerLbc ad={ad} num={num} enVol={enVol} onSupprimer={onSupprimer} cle={fl['data-fiche-ligne']}/>}</span></DansFiche>
     <span className="sb-avant-place" data-sb-avant-place=""/>
    </li>;}}/></ul>}
   <PaireAvantSiteHote site="leboncoin" achatDe={achatDe}/>
   <div className="vrm-pf-pied"><span>{tr('rt.lbc.recues',{n:lignes.length})}</span><details className="vrm-pourquoi vrm-lbc-catalog-note" data-pourquoi><summary aria-label={tr('rt.lbc.dOu')} title={tr('rt.lbc.dOu')}>ⓘ</summary><div>{tr('rt.lbc.dOuTexte')}</div></details></div>
  </>}
  <BilanSynchronisation owner={owner} sources={bilan}/>
 </section>;
}
