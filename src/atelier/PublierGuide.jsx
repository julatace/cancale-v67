// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER CET ARTICLE » — LE PARCOURS GUIDÉ (21 déc., publier-refonte)
//  Julien : « créer une publication c'est de la merde », « pas du tout guidé, accompagné », « il n'y a pas les catégories
//  comme sur Vinted », « c'est pas fait par l'IA ». La même langue que « Nouvel article » (src/enAttente/FicheGuidee.jsx) :
//  « Étape N sur 4 · Nom », une frise, UNE phrase, UN bouton plein ; ce que VRM a rempli est marqué (« Rempli par VRM »,
//  « À vérifier ») ; aucune pilule, rayon 12, ni orange ni rouge.
//  Ce fichier DESSINE seulement (aucune écriture) : src/atelier/Publier.jsx garde l'état, les gardes et les envois.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { ETAPES_PUBLIER, PAS_FRISE } from './publier.js';

const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// « Étape 2 sur 4 · Pour chaque site », la frise, la phrase de ce qu'il y a à faire MAINTENANT.
export function EnteteEtape({ pas, phrase }) {
  const total = ETAPES_PUBLIER.length;
  const k = ETAPES_PUBLIER[pas];
  return (
    <div className="pg-etapes" data-pg-etape={k} data-pg-n={String(pas + 1)} data-pg-total={String(total)}>
      <p className="pg-etapes-titre"><span className="pg-etapes-n">{tr('pg.etapeN', { n: pas + 1, total })}</span> · <span className="pg-etapes-nom">{tr('pg.etape.' + k)}</span></p>
      <div className="pg-frise-etapes" aria-hidden="true">
        {ETAPES_PUBLIER.map((x, i) => <i key={x} className={'pg-frise-pas' + (i < pas ? ' is-fait' : i === pas ? ' is-ici' : '')}/>)}
      </div>
      <p className="pg-phrase" data-pg-phrase="">{phrase}</p>
    </div>);
}

// L'article publié : la couverture, le titre, le N°.
export function BandeArticle({ photo, titre, numero }) {
  return (
    <div className="pg-article" data-pg-article={numero || ''}>
      <span className="pg-article-ph">{photo ? <img src={photo} alt=""/> : <Glyphe nom="photo" taille={18}/>}</span>
      <span className="pg-article-txt"><b>{titre}</b>{numero ? <small>{tr('pg.numero', { n: numero })}</small> : null}</span>
    </div>);
}

// La marque d'un champ : 'vrm' (Rempli par VRM, sûr) · 'verifier' (Rempli par VRM, à vérifier) · 'fiche' (de ta fiche) ·
// 'manque' (à choisir) · 'fixe' (imposé, rien à faire).
export function Marque({ m }) {
  if (!m) return null;
  const cle = { vrm: 'pg.m.vrm', verifier: 'pg.m.verifier', fiche: 'pg.m.fiche', manque: 'pg.m.manque', fixe: 'pg.m.fixe' }[m] || 'pg.m.fiche';
  return <span className={'pg-marque is-' + m} data-pg-marque={m}>{tr(cle)}</span>;
}

// Une rangée de champ : le libellé, la valeur, sa marque ; toucher ⇒ choisir (sauf 'fixe').
export function RangeeChamp({ champ, libelle, valeur, marque, onToucher, attrs = {}, i = 0 }) {
  const style = { '--pg-i': String(Math.min(i, 8)) };
  const corps = <>
    <span className="pg-champ-txt"><small>{libelle}</small><b className={valeur ? '' : 'is-vide'}>{valeur || tr('pg.aChoisir')}</b></span>
    <Marque m={marque}/>
    {onToucher ? <Glyphe nom="chevron" taille={14}/> : <Glyphe nom="lock" taille={14}/>}
  </>;
  return onToucher
    ? <button type="button" className={'pg-champ pg-champ-bouton is-' + marque} style={style} onClick={onToucher} data-pg-champ={champ} data-pg-marque-champ={marque} {...attrs}>{corps}</button>
    : <div className={'pg-champ is-' + marque} style={style} data-pg-champ={champ} data-pg-marque-champ={marque} {...attrs}>{corps}</div>;
}

// L'annonce de ce que VRM a préparé, puis le bilan (« 7 champs remplis · 2 à vérifier ») — animée une fois, calme.
export function AnnonceVRM({ remplis, verifier, ia }) {
  const [vu, setVu] = React.useState(() => mouvementReduit());
  React.useEffect(() => { if (vu) return undefined; const t = setTimeout(() => setVu(true), 520); return () => clearTimeout(t); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'pg-annonce' + (vu ? ' is-fini' : ' is-encours')} role="status" data-pg-annonce="" data-pg-bilan={`${remplis}/${verifier}`}>
      <span className="pg-annonce-ic"><Glyphe nom="spark" taille={16}/></span>
      <span className="pg-annonce-txt">
        <b>{tr(ia ? 'pg.annonce.ia' : 'pg.annonce')}</b>
        <small data-pg-bilan-txt="">{vu ? tr('pg.bilan', { n: remplis, v: verifier }) : tr('pg.annonce.encours')}</small>
      </span>
    </div>);
}

// LE SUIVI D'UN SITE : sa frise (Envoyé → Photos → Brouillon → En ligne) ; le pas en cours respire doucement.
export function FriseSite({ site, frise }) {
  return (
    <ol className="pg-frise" data-pg-frise={site} aria-label={tr('pg.friseDe')}>
      {PAS_FRISE.map((p) => (
        <li key={p} className={'pg-pas is-' + frise[p]} data-pg-pas={p} data-pg-pas-etat={frise[p]}>
          <i aria-hidden="true">{frise[p] === 'fait' ? <Glyphe nom="check" taille={11}/> : null}</i>
          <span>{tr('pg.pas.' + p)}</span>
        </li>))}
    </ol>);
}

// Le pied : UN bouton plein, et la ligne de ce qu'il y a à savoir juste au-dessus.
export function PiedGuide({ ligne, children }) {
  return <>{ligne ? <p className="pg-pied-ligne" role="status" data-pg-ligne="">{ligne}</p> : null}{children}</>;
}
