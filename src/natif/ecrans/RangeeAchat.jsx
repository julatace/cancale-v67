// ── src/natif/ecrans/RangeeAchat.jsx — LA RANGÉE D'UN ACHAT, UNE POUR TOUT (30 déc. 2026) ─────────────────────────────────────────
// Julien (maquette approuvée : « ok applique tout ») : « un design pour tout, et arrête de le changer 50 000 fois », « un colis par ligne,
// toutes les informations sur cette ligne », « pas des gros blocs ». En livraison, À valider, Vente finalisée, Retour / litige, Annulé : CETTE
// rangée et aucune autre (scripts/audit-achats-six-onglets.cjs S4). « À retirer » garde SES cartes (il les aime : voir les colis arrivés).
// La rangée (~68 px) : la photo 48 px en PLEINE couleur (deux vignettes qui se chevauchent pour un lot) · le titre · la taille ; dessous, le
// logo du transporteur (16 px), le point relais en petit, le N° et l'état (une étiquette) ; la date à droite du titre. Aucune règle ici : chaque champ
// arrive déjà lu (AchatsV3.jsx `champsRangee`, RetoursUnis.jsx). Ce qui n'est pas lu ne s'écrit pas.
import React from 'react';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import './rangee-achat.css';

const Vignette = ({ src, Photo }) => (src && Photo ? Photo(src) : <span className="ra-vide" aria-hidden="true"/>);

export default function RangeeAchat({ photos = [], Photo = null, titre, taille = '', articles = null, transp = null, point = '', num = '', etat = null, date = '', dateTitre = '', onToucher = null, attrs = {}, libelle = '', geste = null }) {
  const lot = photos.length > 1;
  // (30 déc., revue : « Nike Air Max 90 … » coupé) le titre a toute la ligne, seule la date courte à droite ; l'état descend sur la 2ᵉ ligne.
  // La taille ne se coupe jamais (le titre s'abrège avant elle). Un lot : UNE ligne par article (titre · taille), jamais « Lot de 2 · Nike ».
  const arts = Array.isArray(articles) && articles.length ? articles.slice(0, 3) : null;
  const ligneTitre = (ti, ta, k, avecDate, aRelier = false) => <span className={'ra-l1' + (aRelier ? ' ra-a-relier' : '')} key={(ti || '') + '#' + k} data-ra-article={arts ? String(k) : undefined}>
    <span className="ra-titre">{ti}</span>{ta ? <span className="ra-taille">{'\u00a0·\u00a0' + ta}</span> : null}
    {avecDate && date ? <span className="ra-date" title={dateTitre || undefined}>{date}</span> : null}
  </span>;
  const contenu = <>
    <span className={'ra-photo' + (lot ? ' ra-lot' : '')} aria-hidden="true" data-ra-photo="">
      {lot ? photos.slice(0, 2).map((p, i) => <span key={(p || 'vide') + '#' + i} className="ra-vi">{<Vignette src={p} Photo={Photo}/>}</span>) : <Vignette src={photos[0]} Photo={Photo}/>}
    </span>
    <span className="ra-corps">
      {arts ? arts.map((a, k) => ligneTitre(a.titre, a.taille, k, k === 0, !!a.aRelier)) : ligneTitre(titre, taille, 0, true)}
      {arts && articles.length > 3 ? <span className="ra-plus">{'+' + (articles.length - 3)}</span> : null}
      <span className="ra-l2">
        {transp && transp.cle ? <span className="ra-logo" data-ra-transport={transp.cle} title={transp.nom || undefined}><LogoTransporteur cle={transp.cle} taille={16}/></span> : null}
        {point ? <span className="ra-point" data-ra-point="">{point}</span> : null}
        {num ? <><span className="ra-sep" aria-hidden="true">·</span><span className="ra-num" data-ra-num={num}>{'N° ' + num}</span></> : null}
        {etat && etat.texte ? <span className="ra-etat" data-ra-ton={etat.ton || 'gris'} data-ra-etat={etat.cle || ''}>{etat.texte}</span> : null}
      </span>
    </span>
  </>;
  // Un geste sur la rangée (« Remettre à retirer », « Bordereau ») : la rangée n'est plus un bouton (jamais un bouton dans un bouton), le geste se touche seul.
  if (geste) return <div className="ra ra-avec-geste" role="listitem" data-ra="" {...attrs}>{onToucher ? <button type="button" className="ra-zone" onClick={onToucher} aria-label={libelle || undefined}>{contenu}</button> : <span className="ra-zone">{contenu}</span>}<span className="ra-geste-place">{geste}</span></div>;
  const a = { 'data-ra': '', ...attrs };
  return onToucher
    ? <button type="button" className="ra" role="listitem" onClick={onToucher} aria-label={libelle || undefined} {...a}>{contenu}</button>
    : <div className="ra" role="listitem" {...a}>{contenu}</div>;
}

// La liste groupée (un cadre, des filets entre les rangées, comme une liste iOS).
export const ListeRangees = ({ children, attrs = {} }) => <div className="ra-liste" role="list" {...attrs}>{children}</div>;
