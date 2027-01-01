// ══════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN « LITIGES EN COURS » (10 nov., lots BB et BI)
//  Julien (non développeur) : « peu de texte, du visuel ». Donc UNE CARTE PAR
//  VENTE en litige ou en retour : la photo de son annonce (identité), son N°, ce
//  qui se passe en un mot, la date limite LUE (sinon « Date limite non lue »), et
//  les PREUVES déjà rangées pour cette vente en quatre pastilles (photo, suivi,
//  bordereau, carton — le carton viendra du lot AZ : son emplacement est là). Un
//  seul geste : un LIEN vers le site (son clic), jamais une action de VRM.
//  Puis « Retours par modèle » : une barre par modèle, « 2 sur 15 ». Le modèle
//  est un regroupement d'affichage (src/ceQuiRapporte.js), aucune action dessus.
//  Les nombres et les règles : src/litigesEcran.js. Style : src/styles-litiges.css
//  (direction artistique 6 : widgets blancs ; ambre = un geste ; jamais de rouge).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { GroupeIos, RangeeIos } from './composants/Ios.jsx';
import { phraseLimite, texteRetours, NOM_SITE } from './litigesEcran.js';
import { texteTauxRetours } from './argentPrixTextes.js';   // (14 nov., lot argent-prix — 112) les deux taux, chacun à part
import './styles-litiges.css';
import './argent-prix.css';
import { BoutonPasAPas } from './RetoursLitiges.jsx';
import { lienGeste, libelleGeste, gesteDansVrm, clicGeste } from './ebay/gesteLitige.js';   // (24 déc., ebay-litiges)
import { tr } from './i18n/index.js';
import { trj } from './i18n/react.js';
import { ListeGroupee, LigneListe } from './natif/v3.jsx';   // (9 déc., v4 maquette 46) la liste des retours au téléphone
import { VignetteV4, titreTaille } from './natif/v4.jsx';
import { Segmente } from './natif/Segmente.jsx';
import { Groupe } from './natif/index.js';
import { useCalculsEtat } from './abonnement/ChiffreFerme.jsx';
import { RangeeVerrou } from './abonnement/ProposerOffre.jsx';

// (9 déc., v4 maquette 46) AU TÉLÉPHONE : « En cours N » / « Anciens N » en pilules, puis UNE liste (photo, « Modèle · taille »,
// N° + ce qui se passe) ; une rangée de vente ouvre SON pas à pas (gestes, lien, dossier PDF), une rangée d'achat ouvre sa commande.
// Les cartes d'avant (preuves, dossier) restent à l'ordinateur ; « VRM a lu » et les retours par modèle restent sous la liste.
function LigneV4({ c, onPasAPas }) {
  const ph = c.preuves && c.preuves.photo && c.preuves.photo.etat === 'ok' ? c.preuves.photo.src : '';
  const sous = <>{c.num ? <span className="n-v3-n" data-litige-v4-num={c.num}>{c.num}</span> : null}<span className="vrm-lit-v4-etat">{c.etape || c.libelle}</span></>;
  return <LigneListe image={<VignetteV4 src={ph || null}/>} titre={c.titre ? titreTaille(c.titre) : tr('rlc.sansTitre')} sous={sous}
    onClick={onPasAPas ? () => onPasAPas(c) : gesteDansVrm(c.geste) ? clicGeste(c.geste) : (c.geste && c.geste.url ? () => { try { window.open(c.geste.url, '_blank', 'noopener'); } catch (_) {} } : undefined)}
    attrs={{ 'data-litige-carte': c.cle, 'data-litige-v4': '', 'data-litige-genre': c.genre, 'data-litige-num': c.num || '' }}/>;
}
function LigneAchatV4({ l }) {
  const sous = <>{l.num ? <span className="n-v3-n">{l.num}</span> : null}<span className="vrm-lit-v4-etat">{tr('lit2.etape.' + l.etape)}</span></>;
  return <LigneListe image={<VignetteV4/>} titre={l.titre ? titreTaille(l.titre) : tr('lit2.genre.retourAchat')} sous={sous}
    onClick={l.geste ? () => { try { window.open(l.geste.url, '_blank', 'noopener'); } catch (_) {} } : undefined}
    attrs={{ 'data-retour-achat-ligne': l.cle, 'data-litige-v4': '', 'data-litige-sens': 'achat' }}/>;
}

const svg = (d, extra = {}) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra}>{d}</svg>
);
const ICONES = {
  photo: svg(<><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></>),
  suivi: svg(<><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></>),
  bordereau: svg(<><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/></>),
  carton: svg(<><path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v9l9 4 9-4V8"/><path d="M12 12v9"/></>),
};
const COCHE = svg(<path d="M5 12.5l4.5 4.5L19 7.5"/>, { width: 14, height: 14, strokeWidth: 2.6 });
const MOTS_PREUVE = { photo: 'Photo', suivi: 'Suivi', bordereau: 'Bordereau', carton: 'Carton' };

// Une pastille de preuve : l'icône, un mot, et ce qui est rangé (✓, le statut, « bientôt »).
function Preuve({ type, p }) {
  const etat = (p && p.etat) || 'aucun';
  let valeur = null, titre = MOTS_PREUVE[type];
  if (etat === 'ok') {
    if (type === 'suivi') { valeur = p.statut || 'n° rangé'; titre = `Suivi ${p.n}${p.statut ? ' : ' + p.statut : ''}`; }
    else valeur = COCHE;
  } else if (etat === 'a-venir') valeur = 'bientôt';
  else if (etat === 'encours') valeur = '…';
  else if (etat === 'passu') { valeur = 'pas lu'; if (type === 'suivi' && p.n) titre = `Suivi ${p.n} : statut pas lu`; }
  else valeur = '—';
  return (
    <span className="vrm-lit-preuve" data-preuve={type} data-preuve-etat={etat} data-preuve-suivi={type === 'suivi' && p && p.n ? p.n : undefined} title={titre}>
      <span className="vrm-lit-preuve-icone">{ICONES[type]}</span>
      <span className="vrm-lit-preuve-mot">{MOTS_PREUVE[type]}</span>
      <span className="vrm-lit-preuve-val">{valeur}</span>
    </span>
  );
}

function Carte({ c, Photo, onDossier = null, onPasAPas = null }) {
  const P = Photo || (() => null);   // (11 nov.) sans la règle des photos (PhotoVinted), aucune <img> brute
  const ph = c.preuves && c.preuves.photo && c.preuves.photo.etat === 'ok' ? c.preuves.photo.src : '';
  const tuile = <span className="vrm-lit-tuile" aria-hidden="true">{ICONES.photo}</span>;
  return (
    <article className="vrm-lit-carte" data-litige-carte={c.cle} data-litige-genre={c.genre} data-litige-plateforme={c.plateforme}
      data-litige-a-confirmer={c.aConfirmer ? '1' : undefined} data-litige-age={c.aConfirmer && c.ageEtatJ != null ? String(c.ageEtatJ) : undefined} data-litige-num={c.num || ''} data-litige-limite={c.limite || ''} data-litige-limite-lue={c.limiteTexte ? '1' : '0'} data-litige-presse={c.presse ? '1' : '0'}>
      <div className="vrm-lit-haut">
        {ph ? <P src={ph} alt="" loading="lazy" className="vrm-lit-photo" repli={tuile}/> : tuile}
        <div className="vrm-lit-textes">
          <span className="vrm-lit-num">{c.num ? `N°${c.num}` : tr('ventes.sans')}</span>
          <span className="vrm-lit-genre">{c.libelle}{c.etape ? ` · ${c.etape}` : ''}{c.plateforme === 'ebay' ? ' · eBay' : ''}</span>
          <span className={'vrm-lit-limite' + (c.presse ? ' is-presse' : '')} data-litige-phrase-limite="">{phraseLimite(c)}</span>
        </div>
      </div>
      <div className="vrm-lit-preuves" data-litige-preuves="">
        {['photo', 'suivi', 'bordereau', 'carton'].map((t) => <Preuve key={t} type={t} p={c.preuves && c.preuves[t]}/>)}
      </div>
      {c.titre ? <p className="vrm-lit-titre" title={c.titre}>{c.titre}</p> : null}
      {c.geste && c.geste.url ? (
        <a className="vrm-lit-geste" {...lienGeste(c.geste)} {...(gesteDansVrm(c.geste) ? { href: '#', role: 'button' } : {})} data-litige-geste={c.geste.url}>{libelleGeste(c.geste)}{gesteDansVrm(c.geste) ? '' : ' ↗'}</a>
      ) : null}
      {onPasAPas ? <BoutonPasAPas c={c} onOuvrir={onPasAPas}/> : null}
      {onDossier ? <Dossier c={c} onDossier={onDossier}/> : null}
    </article>
  );
}

// (10 nov., lot BJ) « Dossier PDF » : fabriqué dans le navigateur (src/dossierLitige.js), rien
// n'est envoyé. La page du bordereau porte l'adresse de l'acheteur : jointe seulement s'il coche.
function Dossier({ c, onDossier }) {
  const [etat, setEtat] = React.useState('');
  const [avecB, setAvecB] = React.useState(false);
  const bordOk = !!(c.preuves && c.preuves.bordereau && c.preuves.bordereau.etat === 'ok');
  const lancer = async () => {
    if (etat === 'encours') return;
    setEtat('encours');
    let r = 'passu';
    try { r = await onDossier(c, { avecBordereau: bordOk && avecB }); } catch (_) { r = 'passu'; }
    setEtat(r === 'ok' ? 'ok' : 'passu');
  };
  return (
    <div className="vrm-lit-dossier" data-litige-dossier={etat || 'pret'}>
      <button type="button" className="vrm-lit-dossier-b" data-litige-dossier-b={c.cle} onClick={lancer} disabled={etat === 'encours'} aria-busy={etat === 'encours' ? 'true' : undefined}>
        {ICONES.bordereau}<span>{etat === 'encours' ? tr('ventes.creation') : tr('ventes.dossierPdf')}</span>
      </button>
      {bordOk ? (
        <label className="vrm-lit-dossier-case">
          <input type="checkbox" checked={avecB} onChange={(e) => setAvecB(e.target.checked)} data-litige-dossier-bordereau=""/>
          <span>{tr('ventes.joindreBordereau')} <small>{tr('ventes.porteAdresse')}</small></span>
        </label>
      ) : null}
      {etat === 'ok' ? <span className="vrm-lit-dossier-msg" role="status" data-litige-dossier-ok="">{tr('ventes.pdfTelecharge')}</span> : null}
      {etat === 'passu' ? <span className="vrm-lit-dossier-msg is-passu" role="status" data-litige-dossier-passu="">{tr('ventes.pdfCreeReessaie')}</span> : null}
    </div>
  );
}

function RetoursParModele({ bi }) {
  const [tout, setTout] = React.useState(false);
  const calculs = useCalculsEtat();
  if (!bi) return null;
  // (1er janv. 2027) Un taux de retour par modèle est une ANALYSE (23 déc., Julien : « ni les analyses ») : hors de son offre, la rangée au
  // cadenas ; les retours et litiges eux-mêmes, un par un, restent. Offre pas encore lue ⇒ rien (ni le taux, ni le cadenas).
  if (calculs !== true) return calculs === false ? <section className="vrm-lit-bi" data-retours-modeles="ferme"><Groupe><RangeeVerrou raison="calculs" titre={tr('ap.ret.titre')}/></Groupe></section> : null;
  const MAX = 10;
  const lignes = bi.etat === 'lu' ? bi.lignes : [];
  const montrees = tout ? lignes : lignes.slice(0, MAX);
  const maxTaux = Math.max(0.0001, ...lignes.map((l) => l.taux || 0));
  const toutZero = lignes.length > 0 && lignes.every((l) => !(l.total > 0));
  return (
    <section className="vrm-lit-bi" data-retours-modeles={bi.etat} data-retours-inconnues={bi.inconnues || 0} aria-label={tr('ventes.retoursModele')}>
      <h2 className="vrm-lit-h2">{tr('ap.ret.titre')}</h2>
      {bi.etat === 'lu' && bi.couverture && bi.couverture.ventes > 0 ? <p className="vrm-lit-note" data-retours-couverture={bi.couverture.ventes} data-retours-sans-modele={bi.couverture.sansModele}>{tr('ap.ret.couverture', { n: bi.couverture.ventes, s: bi.couverture.sansModele })}</p> : null}
      {bi.etat === 'encours' ? <p className="vrm-lit-note" role="status">{tr('messages.lecture')}</p> : null}
      {bi.etat === 'passu' ? <p className="vrm-lit-note" data-retours-passu="">{tr('ventes.ventesOntPu')}</p> : null}
      {bi.etat === 'lu' && !lignes.length ? <p className="vrm-lit-note">{tr('ventes.aucuneVenteLue')}</p> : null}
      {/* (14 déc., chiffres-coherents — audit visuel #11) Aucun retour ni litige prouvé sur AUCUN modèle : une phrase, et les modèles
          repliés (un tableau de barres vides « 0 sur 56 » ne disait rien). La ligne d'un modèle à 0 ne redit pas « 0 % · 0 % ». */}
      {lignes.length && toutZero ? <p className="vrm-lit-note" data-retours-aucun="">{tr('ap.ret.aucun')}</p> : null}
      {lignes.length ? React.createElement(toutZero ? 'details' : React.Fragment, toutZero ? { className: 'vrm-lit-bi-repli', 'data-retours-repli': '' } : null,
        toutZero ? <summary className="vrm-lit-bi-plus">{tr('ap.ret.voirModeles', { n: lignes.length })}</summary> : null,
        <div className="vrm-lit-bi-carte">
          {montrees.map((l) => (
            <div key={l.cle || 'autres'} className="vrm-lit-bi-ligne" data-retours-modele={l.cle || 'autres'} data-retours-n={l.total} data-ventes-n={l.ventes} data-au-moins={l.auMoins ? '1' : '0'}
              data-taux-retour={l.tauxRetour == null ? '' : l.tauxRetour} data-taux-litige={l.tauxLitige == null ? '' : l.tauxLitige} data-n-retours={l.retours} data-n-litiges={l.litiges}>
              <span className="vrm-lit-bi-nom">{l.nom}{l.total > 0 ? <small className="vrm-ap-sous">{texteTauxRetours(l)}</small> : null}</span>
              <span className="vrm-lit-bi-barre" aria-hidden="true"><span style={{ width: `${l.taux ? Math.max(4, Math.round((l.taux / maxTaux) * 100)) : 0}%` }}/></span>
              <span className="vrm-lit-bi-val">{texteRetours(l)}</span>
            </div>
          ))}
          {lignes.length > MAX ? (
            <button type="button" className="vrm-lit-bi-plus" data-retours-tout={lignes.length - MAX} onClick={() => setTout((x) => !x)}>{tout ? tr('stock.moins') : tr('ventes.modeles', { x: String(lignes.length - MAX) })}</button>
          ) : null}
        </div>) : null}
      {bi.etat === 'lu' && bi.inconnues > 0 ? <p className="vrm-lit-note" data-retours-cause-non-lue={bi.inconnues}>{trj('ventes.ventesRembourseesCause', { n: bi.inconnues })}</p> : null}
      {bi.manques && bi.manques.length ? <p className="vrm-lit-note" data-retours-manques={bi.manques.join('|')}>{trj('ventes.lu3', { x: bi.manques.join(', ') })}</p> : null}
    </section>
  );
}

// (23 nov., lot litiges-retours) UN RETOUR D'ACHAT en cours (src/litigesTousSites.js) : son N°, ce qui se passe en un
// mot, la date limite LUE (sinon « Date limite non lue »), le geste = un LIEN vers sa commande sur Vinted (son clic).
// Jamais une carte de VENTE (`data-litige-carte`) : les deux sens ne se mélangent pas.
function LigneRetourAchat({ l }) {
  return (
    <article className="vrm-lit-carte vrm-lit-achat" data-retour-achat-ligne={l.cle} data-retour-achat-etape={l.etape} data-retour-achat-limite-lue={l.limiteLue ? '1' : '0'}
      data-retour-achat-presse={l.presse ? '1' : '0'} data-litige-sens="achat">
      <div className="vrm-lit-haut">
        <span className="vrm-lit-tuile" aria-hidden="true">{ICONES.carton}</span>
        <div className="vrm-lit-textes">
          <span className="vrm-lit-num">{l.num ? `N°${l.num}` : tr('ventes.sans')}</span>
          <span className="vrm-lit-genre">{tr('lit2.genre.retourAchat')} · {tr('lit2.etape.' + l.etape)}</span>
          <span className={'vrm-lit-limite' + (l.presse ? ' is-presse' : '')} data-litige-phrase-limite="">{l.limiteLue ? tr('lit2.avant', { d: l.limiteTexte }) : tr('lit2.nonLue')}</span>
        </div>
      </div>
      {l.titre ? <p className="vrm-lit-titre" title={l.titre}>{l.titre}</p> : null}
      {l.geste ? <a className="vrm-lit-geste" href={l.geste.url} target="_blank" rel="noreferrer" data-litige-geste={l.geste.url}>{tr('lit2.geste.' + l.geste.cle)} ↗</a> : null}
    </article>
  );
}

// `ra` (23 nov.) : l'assemblage TOUS SITES, ventes ET achats (`litigesEtRetours`) — facultatif : sans lui, l'écran d'avant.
// (17 déc., retours-litiges) `cas` : la liste UNIQUE « un cas par vente » (src/natif/ecrans/CasRetours.jsx, règle
// src/retoursLitigesCas.js) — posée sous l'en-tête ; elle REMPLACE les listes de cartes (téléphone et ordinateur, anciennes
// comprises), jamais deux fois le même litige à l'écran. Le reste (retours d'achat, « VRM a lu », retours par modèle) reste.
export default function LitigesEnCours({ r, bi, ra = null, Photo = null, entete = null, onDossier = null, onPasAPas = null, v4 = false, cas = null }) {
  const [vueV4, setVueV4] = React.useState('cours');
  // (28 déc., visuel3 — « tout doit être fixe ») Les blocs du bas (retours d'achat, « Ce que VRM lit », retours par modèle) attendent
  // que les lectures du haut soient posées (lu ou pas su), au plus 10 s : avant, chacun grandissait à son tour et poussait les autres
  // (0,16 de mouvement au téléphone). Rien n'est caché pour toujours : passé le plafond, ils s'affichent tels qu'ils sont.
  const lectureEnCours = !r || r.etat === 'encours' || (ra && (ra.etat === 'encours' || ((ra.parSite || []).find((p) => p.sens === 'achat') || {}).etat === 'encours')) || (bi && bi.etat === 'encours');
  const [basPose, setBasPose] = React.useState(!lectureEnCours);
  React.useEffect(() => {
    if (basPose) return undefined;
    if (!lectureEnCours) { setBasPose(true); return undefined; }
    const t = setTimeout(() => setBasPose(true), 10000);
    return () => clearTimeout(t);
  }, [basPose, lectureEnCours]);
  if (!r) return null;
  const n = r.cartes.length;
  const partiel = r.manques.length > 0;
  const achats = ra ? ra.lignes.filter((l) => l.sens === 'achat') : [];
  const etatAchats = ra ? (ra.parSite.find((p) => p.sens === 'achat') || {}).etat : null;
  const total = ra ? ra.lignes.length : null;
  return (
    <div className="vrm-lit" data-litiges-ecran={r.etat} data-litiges-n={r.etat === 'lu' ? n : ''} data-litiges-partiel={partiel ? '1' : '0'}
      data-litiges-total={ra && ra.etat === 'lu' ? total : undefined} data-litiges-achats={ra ? achats.length : undefined} data-litiges-total-partiel={ra && ra.partiel ? '1' : undefined}>
      {v4 ? null : entete}
      {cas}
      {v4 && !cas ? (() => { const enCours = r.etat === 'lu' ? r.cartes.length + achats.length : null; return <div className="vrm-lit-v4" data-litiges-v4={vueV4}>
        <Segmente forme="pilules" libelle={tr('v4.retours.titre')} valeur={vueV4} onChange={setVueV4}
          options={[['cours', tr('v4.ret.enCours'), enCours], ['anciens', tr('v4.ret.anciens'), r.etat === 'lu' ? r.anciennes.length : null]].map(([k, l, nn]) => ({ cle: k, libelle: l, n: nn || null, attrs: { 'data-litiges-v4-vue': k } }))}/>
        {r.etat === 'encours' ? <ListeGroupee attrs={{ 'aria-hidden': 'true', 'data-litiges-v4-squelette': '' }}>{[0, 1].map((i) => <LigneListe key={i} image={<VignetteV4/>} titre={<span className="n-v4-os n-v4-os-sous"/>} sous={<span className="n-v4-os n-v4-os-sous"/>}/>)}</ListeGroupee> : null}
        {vueV4 === 'cours' && r.etat === 'lu' && (r.cartes.length || achats.length) ? <ListeGroupee attrs={{ 'data-litiges-v4-liste': 'cours' }}>
          {r.cartes.map((c) => <LigneV4 key={c.cle} c={c} onPasAPas={onPasAPas}/>)}
          {achats.map((l) => <LigneAchatV4 key={l.cle} l={l}/>)}
        </ListeGroupee> : null}
        {vueV4 === 'anciens' && r.anciennes.length ? <ListeGroupee attrs={{ 'data-litiges-v4-liste': 'anciens' }}>{r.anciennes.map((c) => <LigneV4 key={c.cle} c={c} onPasAPas={onPasAPas}/>)}</ListeGroupee> : null}
      </div>; })() : null}
      {r.etat === 'encours' && !v4 && !cas ? <p className="vrm-lit-note" role="status">{tr('stats.lectureVentes')}</p> : null}
      {r.etat === 'passu' && !cas ? <p className="vrm-lit-note" data-litiges-passu="">{tr('ventes.ventesOntPu2')}</p> : null}
      {/* (23 nov., lot litiges-retours) UN nombre : avec l'assemblage tous sites, le total ventes + retours d'achat (« au moins »
          dès qu'un site ou un sens n'est pas lu) ; jamais deux fois sur l'écran (§7). */}
      {!v4 && !cas && r.etat === 'lu' && (ra ? total > 0 : n > 0) ? (
        <div className="vrm-lit-resume" data-litiges-resume={n} data-litiges-total-ligne={ra ? total : undefined}>
          {(ra ? ra.partiel : partiel) ? <span>{tr('stats.moins2')}</span> : null}<b className="vrm-lit-total">{ra ? total : n}</b><span>{tr('ventes.cours')}</span>
          {ra && ra.nPresses ? <span className="vrm-lit-presses">· {tr('lit2.dontPresses', { n: ra.nPresses })}</span> : null}
        </div>
      ) : null}
      {!v4 && !cas && r.etat === 'lu' && n > 0 ? <div className="vrm-lit-grille">{r.cartes.map((c) => <Carte key={c.cle} c={c} Photo={Photo} onDossier={onDossier} onPasAPas={onPasAPas}/>)}</div> : null}
      {!cas && r.etat === 'lu' && n === 0 && !achats.length ? (
        <div className="vrm-lit-vide vrm-vide-dessin" data-litiges-vide={partiel ? 'partiel' : 'zero'}>
          <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" fill="currentColor" opacity=".10"/><path d="M22 37.5 31.5 47 50 26" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          <p className="vrm-lit-vide-titre">{partiel ? tr('ventes.aucunLitigeDans') : tr('ventes.aucunLitigeCours')}</p>
        </div>
      ) : null}
      {!v4 && !cas && r.anciennes.length ? (
        <details className="vrm-lit-anciennes vrm-repli" data-litiges-anciennes={r.anciennes.length}>
          <summary>{trj('ventes.plusAnciensEcheance', { n: r.anciennes.length })}</summary>
          <div className="vrm-lit-grille">{r.anciennes.map((c) => <Carte key={c.cle} c={c} Photo={Photo} onDossier={onDossier} onPasAPas={onPasAPas}/>)}</div>
        </details>
      ) : null}
      {ra && !v4 && basPose ? (
        <section className="vrm-lit-achats" data-retours-achat-section={etatAchats || ''} aria-label={tr('lit2.achats.titre')}>
          <h2 className="vrm-lit-h2">{tr('lit2.achats.titre')}</h2>
          {etatAchats === 'encours' ? <p className="vrm-lit-note" role="status">{tr('messages.lecture')}</p> : null}
          {etatAchats === 'passu' && !achats.length ? <p className="vrm-lit-note" data-retours-achat-passu="">{tr('lit2.achats.passu')}</p> : null}
          {etatAchats === 'lu' && !achats.length ? <p className="vrm-lit-note" data-retours-achat-vide="">{tr('lit2.achats.vide')}</p> : null}
          {achats.length ? <div className="vrm-lit-grille">{achats.map((l) => <LigneRetourAchat key={l.cle} l={l}/>)}</div> : null}
        </section>
      ) : null}
      {basPose && (r.plateformes.length > 1 || partiel || ra) ? (
        <GroupeIos titre={tr('ventes.vrmLit')} data-litiges-plateformes="" className="vrm-lit-sites">
          {r.plateformes.map((p) => (
            <RangeeIos key={p.site} data-litiges-site={p.site} data-litiges-site-etat={p.etat}
              titre={NOM_SITE[p.site] || p.site} detail={p.raison || null} valeur={p.etat === 'lu' ? '✓' : p.etat === 'encours' ? '…' : '—'}/>
          ))}
          {ra ? (() => { const p = ra.parSite.find((x) => x.sens === 'achat') || { etat: 'passu' }; return (
            <RangeeIos key="achats" data-litiges-site="vinted-achats" data-litiges-site-etat={p.etat}
              titre={tr('lit2.site.achats')} detail={p.raison || null} valeur={p.etat === 'lu' ? '✓' : p.etat === 'encours' ? '…' : '—'}/>
          ); })() : null}
        </GroupeIos>
      ) : null}
      {basPose ? <RetoursParModele bi={bi}/> : null}
    </div>
  );
}

// L'entrée depuis Ventes (10 nov.) : une rangée qui OUVRE l'écran. Le nombre est celui que
// l'écran a publié pour « À trancher » (`ligne` de src/aTrancher.js) — consommé, jamais
// recompté ici (§11) ; pas su ⇒ pas de nombre (jamais « 0 »).
// (16 déc., tri des PR — #2103) Dans Ventes v4, la case « Retours et litiges » est L'entrée : la rangée ne vit plus que DANS
// cette case, et y dit ce qu'elle ouvre de plus (`libelle` : « Délais et preuves »), jamais le même nom deux fois sur l'écran.
export function EntreeLitiges({ ligne, onOuvrir, libelle = null, site = '' }) {
  const n = ligne && Number.isInteger(ligne.n) ? ligne.n : null;
  return (
    <button type="button" className="vrm-lit-entree" data-entree-litiges={n == null ? '' : n} data-entree-litiges-site={site || undefined} onClick={onOuvrir}>
      <span className="vrm-lit-entree-icone" aria-hidden="true">{ICONES.carton}</span>
      <span className="vrm-lit-entree-mot">{libelle || tr('ventes.litigesRetours')}</span>
      {n > 0 ? <span className="vrm-lit-entree-n">{n}</span> : null}
      <svg className="vrm-lit-entree-chevron" width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.5 1.5 5 5-5 5"/></svg>
    </button>
  );
}
