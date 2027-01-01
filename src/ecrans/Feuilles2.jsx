// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { horsLigneMaintenant } from '../horsLigneEtat.js';
import { ModaleAccessible } from '../natif/modaleAccessible.js';   // (28 nov., boutons-donnees-2 — audit a11y O1) les fenêtres faites main : role=dialog, focus piégé, Échap
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { publierLbcDepuisVrm } from '../agir/Agir.jsx';
import { useEnFile } from '../agir/enFile.js';   // (18 déc., publier-relier-gestes n°3) « En file » lu dans la vraie file
import { champsFacultatifs } from '../profilVendeur.js';
import React from 'react';
import { jourParis } from '../dateParis.js';
// (28 nov.) « Relier à un achat » et « Prix minimum accepté » avant « Publier aussi sur… » (src/publier/AvantPublierHote.jsx).
import { gesteVrm as gesteVrmAvant, emettreClesRelues as emettreAvant, save as saveApp, AUTH as AUTH_APP, withOwner as withOwnerApp, appelEbay as appelEbayApp, STUDIO_BASE as STUDIO_BASE_APP } from '../App.jsx';
import { bleamDe as bleamDeAvant } from '../reglagesAutoLigne.js';
const AvantPublierAnnonce = aLaDemande(() => import('../publier/AvantPublierHote.jsx'));
import { Btn, C, DEMANDE_EBAY_PAIRE, signalerDemandeSite, FermeAuRetour, Icon, PhotoVinted, SUPABASE_URL, aLaDemande, askConfirm, cleNum, descriptionDeFaits, descriptionLbcDe, ebayTitre, familleArticle, lbcTitre, load, mpChoisi, prixAchatDe, sbAuth, toast, useEbayPaires, useExtVivante, vendActuel } from '../App.jsx';

// ⟦← App.jsx #2⟧
// ⟦→ ecrans/Comptabilite.jsx #102⟧   // (6 nov., v36-visuel-2) les dessins des états vides
import { SITES_PUBLIER, apercuEnvoi, manquesEnvoi, etatsPaire, partoutLeMeme, lienVu, chercherPaires, enLigneSur } from "../publierAilleurs.js";
import { tr } from '../i18n/index.js';
import { parmiProposes } from '../plateformesOuvertesApp.js';
import { annoncesAProposer, sitesPasLus, sourceDuChoix } from '../publier/annoncesChoix.js';   // (20 déc., autre-site)
import { plateformesAffichees, CLE_PLATEFORMES } from '../plateformesAffichage.js';

// ⟦← App.jsx #1⟧   // (22 nov., ext. 5.436 `adistance`) « Mes comptes » : tes comptes à distance, ton ordinateur exécute   // (19 nov., demande H) LE seul endroit « Extension »   // (11 nov., ext. 5.350) « Vinted a masqué / fait disparaître / limite »
const PublierAilleurs = aLaDemande(() => import('../PublierAilleurs.jsx'), true);
const VendrePartout = aLaDemande(() => import('../vendrePartout/VendrePartout.jsx'), true);   // (17 déc.) « Vendre partout, 1 fiche » : chargée à la demande
// ⟦← App.jsx #3⟧
// ⟦→ ecrans/Feuilles.jsx #16⟧
// ══════════════════════════════════════════════════════════════════════════════
// PUBLIER AILLEURS — LE PARCOURS GUIDÉ (5 nov., règle : src/publierAilleurs.js)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « Vinted → Leboncoin, Vestiaire et eBay : beaucoup plus accompagné,
// pro, pointilleux et fiable ». Les paires proposables sont celles de la source
// partagée (`useEbayPaires` : en ligne sur Vinted ou « toujours chez moi », §11) ;
// ce qui part est construit par les règles des moteurs (`lbcTitre`,
// `descriptionLbcDe`, `descriptionEbayPropre`) ; ce qui manque par la
// vérification de l'app ; « vue en ligne » par `sitesDuNumero` (identité).
// « Publier » ouvre le moteur EXISTANT sur CET article — la fiche Leboncoin
// (`DEMANDE_LBC_FICHE`), le formulaire eBay (`DEMANDE_EBAY_PAIRE`), la ligne
// Vestiaire (`DEMANDE_VC_PAIRE`) — avec toutes ses gardes : rien ne part d'ici.
function HotePublierAilleurs({ comptes, num, site, sitesVus, manquesLecture, lecture, onChoisir, onFermer, onNav }) {
  // (1er janv. 2027) Sans réseau, la feuille disait « Aucune annonce eBay » sans dire pourquoi rien ne part.
  React.useEffect(() => { if (horsLigneMaintenant()) toast(tr('pa.horsLigne'), 'err'); }, []);
  const { paires, pret } = useEbayPaires(comptes);
  const { jobs } = useExtVivante();
  // Les marques « déjà publiée » (Leboncoin, Vestiaire) et les brouillons eBay de
  // ses paires : trois états (undefined en cours · null pas su · Set).
  const [postes, setPostes] = React.useState({ leboncoin: undefined, vestiaire: undefined });
  const [brouillons, setBrouillons] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    const ids = async (id) => { try { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=ids:data->ids`, { headers: sbAuth() }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? new Set(((j[0] && j[0].ids) || []).map(String)) : null; } catch (_) { return null; } };
    (async () => {
      const [lbc, vc] = await Promise.all([ids('vinted_lbc_posted'), ids('vinted_vc_posted')]);
      // ⚠️ (relecture du 5 nov.) Un brouillon eBay MIS EN LIGNE (ou programmé) garde sa ligne avec
      //    `programme.itemId` (`lireBrouillonsEbay`) : il n'est plus « préparé », il est PUBLIÉ —
      //    le dire « préparée » proposait « Reprendre sur eBay » sur une annonce déjà en ligne.
      let br = null;
      try { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.ebay_brouillons&select=items:data->items`, { headers: sbAuth() }); if (r.ok) { const j = await r.json(); const it = Array.isArray(j) && j[0] && j[0].items; const l = (Array.isArray(it) ? it : Object.values(it || {})).filter((b) => b && b.pairId != null);
        const publie = (b) => !!((b.programme && b.programme.itemId) || b.itemId);
        br = { prepares: new Set(l.filter((b) => !publie(b)).map((b) => String(b.pairId))), publies: new Set(l.filter(publie).map((b) => String(b.pairId))) }; } } catch (_) { br = null; }
      if (vivant) { setPostes({ leboncoin: lbc, vestiaire: vc }); setBrouillons(br); }
    })();
    return () => { vivant = false; };
  }, [num]);
  const liste = pret ? paires : undefined;
  const k = num ? cleNum(num) : '';
  const paire = k && Array.isArray(liste) ? (liste.find((p) => cleNum(p.num) === k) || null) : null;
  const fiches = load('vinted_annonce_numeros', {}) || {};
  // (18 déc., n°3) Une publication Leboncoin de CETTE annonce qui attend dans la file : la carte le dit, « Publier » éteint.
  const fileLbc = useEnFile({ site: 'leboncoin', ids: paire ? [String(paire.id)] : [], base: `${SUPABASE_URL}/rest/v1`, entetes: sbAuth });
  const cartes = React.useMemo(() => {
    if (!paire) return [];
    const fiche = fiches[String(paire.id)] || {};
    let achat = null; try { achat = prixAchatDe(fiche, load('vinted_buyprice_by_num', {}) || {}); } catch (_) { achat = null; }
    const famille = familleArticle({ titre: paire.title, taille: paire.taille, marque: paire.marque }).famille;
    const etats = etatsPaire(paire, { sitesVus: lecture ? null : sitesVus, manquesLecture, jobs, brouillonsEbay: brouillons ? brouillons.prepares : null, publiesEbay: brouillons ? brouillons.publies : null,
      postes: { leboncoin: postes.leboncoin === undefined ? null : postes.leboncoin, vestiaire: postes.vestiaire === undefined ? null : postes.vestiaire } });
    // (27 déc., Julien) Un site fermé n'a sa carte que pour ce qui y est DÉJÀ : vue en ligne, publiée, préparée ou dans la file.
    return parmiProposes(SITES_PUBLIER, (sx) => ['vue-en-ligne', 'publiee', 'preparee'].includes(etats[sx]) || (sx === 'leboncoin' && !!(fileLbc && fileLbc[String(paire.id)]))).map((sx) => {
      const apercu = apercuEnvoi(sx, paire, { titreLbc: (m, t, ta) => lbcTitre(m, t, ta), titreVc: (m, t, ta) => lbcTitre(m, t, ta, 80), titreEbay: (t, ta) => ebayTitre(t || '', ta || ''),
        descriptionLbc: (o) => descriptionLbcDe(o), descriptionEbay: (pp) => (pp && pp.desc) || descriptionDeFaits(pp || {}) });
      return { site: sx, apercu, manques: manquesEnvoi(sx, apercu, { achat, famille, mpLbc: mpChoisi(fiche, 'lbc'), horsVinted: paire.chezMoi === true, facultatifs: champsFacultatifs(vendActuel()) }), etat: etats[sx], lien: lienVu(sx, sitesVus),
        enFile: sx === 'leboncoin' && fileLbc ? fileLbc[String(paire.id)] || '' : '' };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paire, sitesVus, manquesLecture, lecture, jobs, postes, brouillons, fileLbc]);
  const publier = (sx) => {
    if (!paire) return;
    const id = String(paire.id), at = Date.now();
    // (20 nov., décision de Julien) Leboncoin et Vestiaire : la publication se fait dans le panneau de l'extension, sur le
    // site, depuis CETTE annonce Vinted (son identifiant) ; eBay reste ici (API serveur, pas de panneau).
    // (24 nov., lot agir-tout) Leboncoin DEPUIS VRM (la file, compte Leboncoin ouvert par une extension connectée) ; Vestiaire
    // reste au panneau : VRM n'y clique jamais « Publier » à sa place (il relit et publie lui-même).
    if (sx === 'leboncoin') { publierLbcDepuisVrm(id, { panneau: () => ouvrirPanneau({ site: sx, page: 'publier', ids: [id], action: 'publier' }) }); onFermer(); return; }
    if (sx === 'vestiaire') { ouvrirPanneau({ site: sx, page: 'publier', ids: [id], action: 'publier' }); onFermer(); return; }
    if (sx === 'ebay') { DEMANDE_EBAY_PAIRE.id = id; DEMANDE_EBAY_PAIRE.at = at; signalerDemandeSite(); onNav && onNav('ebay_annonces'); }
    // L'écran du site est rendu d'abord ; la feuille se ferme ensuite (son retour
    // d'historique ne doit pas ramener l'écran d'avant — même piège que « qui dorment »).
    setTimeout(() => onFermer(), 400);
  };
  const avis = num && Array.isArray(liste) && !paire ? `N°${num} n’est pas proposable ici (vendu, plus en ligne, ou à trancher).` : '';
  // (20 déc., autre-site — Julien : Nouveau → Publier → « Une annonce déjà en ligne » ne proposait RIEN, « Nike » non plus) Sans N°
  // demandé, la liste est celle de SES annonces EN LIGNE sur chaque site — la lecture de l'écran Annonces (`lireAnnoncesEgalite`,
  // tous sites), plus seulement les fiches N° en ligne sur Vinted. Un site pas lu ⇒ dit, avec son geste. Toucher ⇒ la fiche pour
  // les autres sites (`VendrePartout`), bâtie de CETTE annonce (son identifiant ; l'article numéroté par SON id Vinted s'il existe).
  const [luTous, setLuTous] = React.useState(undefined);
  const [choixA, setChoixA] = React.useState(null);
  React.useEffect(() => {
    if (num || !Array.isArray(comptes)) return undefined;
    let vivant = true;
    import('./AnnoncesEgalite.jsx').then((m) => m.lireAnnoncesEgalite(comptes)).then((r) => { if (vivant) setLuTous(r && Array.isArray(r.annonces) ? r : null); }, () => { if (vivant) setLuTous(null); });
    return () => { vivant = false; };
  }, [num, comptes]);
  // Le N° d'une annonce Vinted : celui de SA fiche (`vinted_annonce_numeros`, par son identifiant) — la lecture ne le porte pas.
  const groupes = React.useMemo(() => (luTous ? annoncesAProposer(luTous.annonces.map((a) => (a && a.site === 'vinted' && !a.numero && fiches[String(a.id)] && fiches[String(a.id)].numero != null
    ? { ...a, numero: String(fiches[String(a.id)].numero).trim() } : a)), { cle: cleNum }) : luTous), [luTous]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pasLus = React.useMemo(() => {
    if (!luTous) return [];
    const relies = {}; for (const a of luTous.annonces) if (a && a.site) relies[a.site] = true;
    let choisis = null; try { choisis = plateformesAffichees(load(CLE_PLATEFORMES, null), relies); } catch (_) { choisis = null; }
    return sitesPasLus(luTous.manque, choisis);
  }, [luTous]);
  const M_VP = React.useMemo(() => magasinVendrePartout(), []);   // la fiche des autres sites publie par SES moteurs (audit-vendre-partout)
  if (!num && choixA) {
    const pv = choixA.vinted && Array.isArray(liste) ? liste.find((p) => String(p.id) === String(choixA.vinted.id)) || null : null;
    const sd = sourceDuChoix(choixA, { paire: pv, pasLus });
    return <VendrePartout key={choixA.cle} M={M_VP} source={sd.source} sur={sd.sur} onFermer={() => setChoixA(null)}
      onUneAUne={pv ? () => { setChoixA(null); onChoisir(String(pv.num)); } : null}/>;
  }
  return <PublierAilleurs choix={num ? null : { annonces: groupes, pasLus, cle: cleNum, onChoisir: (g) => setChoixA(g) }} paire={paire} paires={liste} lecture={lecture} cartes={cartes} partout={lecture ? [] : partoutLeMeme(sitesVus)} siteDemande={site}
    avis={avis} chercher={(l, q) => chercherPaires(l, q, cleNum)} onChoisir={(p) => onChoisir(String(p.num))} onChanger={() => onChoisir(null)}
    onPublier={publier} onFermer={onFermer} Photo={(src) => <PhotoVinted src={src} alt="" loading="lazy"/>} Retour={FermeAuRetour}
    avant={paire ? <AvantPublierAnnonce itemId={String(paire.id)} prixC={(() => { const n = Number(paire.prix); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; })()}
      app={{ load, gesteVrm: gesteVrmAvant, askConfirm, emettreClesRelues: emettreAvant, bleamDe: bleamDeAvant }}/> : null}/>;
}
// ══════════════════════════════════════════════════════════════════════════════
// « VENDRE PARTOUT, 1 FICHE » — L'HÔTE (17 déc., lot vendre-partout ; la feuille : src/vendrePartout/VendrePartout.jsx)
// ══════════════════════════════════════════════════════════════════════════════
// L'article de CE N° (source partagée `useEbayPaires`, par identité — jamais par ressemblance) devient la source de la fiche
// « partout » : titre, description, marque, taille, état, prix (celui VU sur Vinted), prix mini, achat (`prixAchatDe`), photos.
// `sur` : les sites qui portent DÉJÀ l'article (par identité, `sitesPrixDe`) ; un site pas relu ⇒ null (« pas su », rien ne part).
// eBay : un brouillon de CE N° existe déjà ⇒ « en file » (le chemin eBay le refuserait de toute façon : un N°, un brouillon).
function HoteVendrePartout({ comptes, num, sitesVus, manquesLecture, onUneAUne, onFermer }) {
  const { paires, pret } = useEbayPaires(comptes);
  const k = num ? cleNum(num) : '';
  const paire = k && pret && Array.isArray(paires) ? (paires.find((p) => cleNum(p.num) === k) || null) : null;
  const [ebayBr, setEbayBr] = React.useState('lecture');   // (29 déc., revue) en lecture ≠ « aucun brouillon » ; lecture ratée = null (pas su)
  React.useEffect(() => {
    let vivant = true;
    (async () => {
      let v = null;
      try { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.ebay_brouillons&select=items:data->items`, { headers: sbAuth() });
        if (r.ok) { const j = await r.json(); const it = Array.isArray(j) && j[0] ? j[0].items : null; const l = Array.isArray(it) ? it : Object.values(it || {});
          v = l.some((b) => b && b.numero != null && cleNum(b.numero) === k && !(b.programme && b.programme.itemId) && !b.itemId); } } catch (_) { v = null; }
      if (vivant) setEbayBr(v);
    })();
    return () => { vivant = false; };
  }, [k]);
  const sur = React.useMemo(() => {
    const o = {};
    // `sitesPrixDe` (src/prixPartout.js `sitesDuNumero`) : `sites` = [{ site, id }] EN LIGNE par identité ; `manques` = les sources
    // non lues, par leur NOM (« Leboncoin », « Vestiaire », « eBay ») — un site non lu est « pas su », jamais « pas en ligne ».
    const NOM = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
    for (const s of ['leboncoin', 'vestiaire', 'ebay']) {
      if (!Array.isArray(sitesVus) || (Array.isArray(manquesLecture) && manquesLecture.includes(NOM[s]))) { o[s] = null; continue; }
      o[s] = sitesVus.some((x) => x && x.site === s);
    }
    return o;
  }, [sitesVus, manquesLecture]);
  const source = React.useMemo(() => {
    if (!paire) return null;
    const fiche = (load('vinted_annonce_numeros', {}) || {})[String(paire.id)] || {};
    let achat = null; try { achat = prixAchatDe(fiche, load('vinted_buyprice_by_num', {}) || {}); } catch (_) { achat = null; }
    const vv = Array.isArray(sitesVus) ? sitesVus.find((x) => x && x.site === 'vinted' && String(x.id) === String(paire.id) && Number(x.prix) > 0) : null;   // le prix VU sur CETTE annonce
    const vu = vv ? Number(vv.prix) : Number(paire.prix);
    return { numero: paire.num, titre: paire.title, description: paire.desc, marque: paire.marque, taille: paire.taille, etat: paire.etat,
      prix: Number.isFinite(vu) && vu > 0 ? vu : null, min: paire.min, achat, photos: paire.photos, vinted: { id: paire.id, compte: paire.uid } };
  }, [paire, sitesVus]);
  const M = React.useMemo(() => ({ load, save: saveApp, emettreClesRelues: emettreAvant, cleNum, SUPABASE_URL, sbAuth, AUTH: AUTH_APP, withOwner: withOwnerApp, appelEbay: appelEbayApp, STUDIO_BASE: STUDIO_BASE_APP }), []);
  if (!pret) return null;
  if (!paire) return <VendrePartout M={M} source={{ numero: num }} sur={sur} onFermer={onFermer} onUneAUne={onUneAUne}/>;
  return <VendrePartout key={String(paire.id)} M={M} source={source} sur={sur} ebayBrouillon={ebayBr} onFermer={onFermer} onUneAUne={onUneAUne}/>;
}
// ⟦← App.jsx #4⟧
// ⟦→ ecrans/Stock.jsx #8⟧

/* ── App ─────────────────────────────────────────────── */

/* ── BackupModal ─────────────────────────────────────── */
function BackupModal({catalog,sales,garageGrid,blockedCells,onClose,onImport}) {
  const exportData=()=>{
    const data={
      catalog,sales,garageGrid,blockedCells,
      exportedAt:new Date().toISOString(),
      version:'1.0',
    };
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`vrm-backup-${jourParis()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const importData=(e)=>{
    const file=e.target.files[0];
    if(!file) return;
    const reader=new FileReader();
    reader.onload=async (ev)=>{
      try{
        const data=JSON.parse(ev.target.result);
        if(!data.catalog&&!data.sales){
          toast(tr('td.fichierInvalidePasDonnees'));
          return;
        }
        if(await askConfirm(`Importer cette sauvegarde ?\n\nCatalogue: ${data.catalog?.length||0} articles\nVentes: ${data.sales?.length||0} ventes\n\n⚠️ Tes données actuelles seront remplacées.`)){
          onImport(data);
        }
      }catch(err){
        toast(tr('td.erreurLecture', { msg: err.message }));
      }
    };
    reader.readAsText(file);
  };
  
  return (
    <ModaleAccessible onFermer={onClose} onClick={onClose} style={{
      position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',zIndex:100,
      display:'flex',alignItems:'center',justifyContent:'center',padding:20,
      animation:'fadeIn 0.2s',
    }}>
      <FermeAuRetour fermer={onClose}/>
      <div onClick={e=>e.stopPropagation()} style={{
        background:C.card,border:`1px solid ${C.border}`,borderRadius:12,
        padding:24,maxWidth:480,width:'100%',
      }}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
          <h3 style={{margin:0,color:C.accentTexte,fontSize:20,fontWeight:600}}>💾 Sauvegarde</h3>
          <button className="vrm-icon-control" type="button" aria-label={tr('td.fermerFenetre')} onClick={onClose} style={{background:'transparent',border:'none',color:C.muted,fontSize:20,cursor:'pointer'}}><Icon name="close" size={15}/></button>
        </div>
        
        <div style={{fontSize:12,color:C.muted,marginBottom:18,lineHeight:1.5}}>
          Toutes tes données dans un fichier, à restaurer partout.
        </div>
        
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <div style={{background:`${C.accent}11`,border:`1px solid ${C.accent}44`,borderRadius:12,padding:14}}>
            <div style={{fontSize:11,color:C.muted,textTransform:'none',letterSpacing:'normal',marginBottom:4}}>📤 Exporter</div>
            <div style={{fontSize:12,color:C.text,marginBottom:10}}>
              <b>{catalog.length}</b> articles ·<b>{sales.length}</b> ventes
            </div>
            <Btn small onClick={exportData}>Télécharger la sauvegarde</Btn>
          </div>

          <div style={{background:`${C.warn}11`,border:`1px solid ${C.warn}44`,borderRadius:12,padding:14}}>
            <div style={{fontSize:11,color:C.muted,textTransform:'none',letterSpacing:'normal',marginBottom:4}}>📥 Restaurer</div>
            <div style={{fontSize:12,color:C.text,marginBottom:10}}>
              ⚠️ Cela remplacera toutes tes données actuelles
            </div>
            <label style={{display:'inline-block',cursor:'pointer'}}>
              <input type="file" accept=".json" onChange={importData} style={{display:'none'}}/>
              <span style={{
                display:'inline-block',background:C.warn,color:'#000',
                border:'none',borderRadius:12,padding:'5px 12px',
                fontSize:12,fontWeight:400,fontFamily:'inherit',
              }}>📁 Choisir un fichier JSON</span>
            </label>
          </div>
        </div>
      </div>
    </ModaleAccessible>
  );
}
// (20 déc., autre-site) Le magasin de « Vendre partout » (ses moteurs : la file par site, le brouillon eBay), pour « Une annonce déjà en
// ligne » : la feuille « Publier ailleurs » elle-même n'envoie rien (audit-plateformes-logo B18).
function magasinVendrePartout() {
  return { load, save: saveApp, emettreClesRelues: emettreAvant, cleNum, SUPABASE_URL, sbAuth, AUTH: AUTH_APP, withOwner: withOwnerApp, appelEbay: appelEbayApp, STUDIO_BASE: STUDIO_BASE_APP };
}
export { BackupModal, HotePublierAilleurs, HoteVendrePartout };
