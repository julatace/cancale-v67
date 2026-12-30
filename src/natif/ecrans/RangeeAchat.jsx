// ── src/natif/ecrans/RangeeAchat.jsx — LA RANGÉE D'UN ACHAT, UNE POUR TOUT (30 déc. 2026) ─────────────────────────────────────────
// Julien (maquette approuvée : « ok applique tout ») : « un design pour tout, et arrête de le changer 50 000 fois », « un colis par ligne,
// toutes les informations sur cette ligne », « pas des gros blocs ». En livraison, À valider, Vente finalisée, Retour / litige, Annulé : CETTE
// rangée et aucune autre (scripts/audit-achats-six-onglets.cjs S4). « À retirer » garde SES cartes (il les aime : voir les colis arrivés).
// La rangée (~68 px) : la photo 48 px en PLEINE couleur (deux vignettes qui se chevauchent pour un lot) · le titre · la taille ; dessous, le
// logo du transporteur (16 px), le point relais en petit, le N° ; à droite l'état (une étiquette) et sa date. Aucune règle ici : chaque champ
// arrive déjà lu (AchatsV3.jsx `champsRangee`, RetoursUnis.jsx). Ce qui n'est pas lu ne s'écrit pas.
import React from 'react';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import './rangee-achat.css';

const Vignette = ({ src, Photo }) => (src && Photo ? Photo(src) : <span className="ra-vide" aria-hidden="true"/>);

export default function RangeeAchat({ photos = [], Photo = null, titre, taille = '', transp = null, point = '', num = '', etat = null, date = '', dateTitre = '', onToucher = null, attrs = {}, libelle = '', geste = null }) {
  const lot = photos.length > 1;
  const contenu = <>
    <span className={'ra-photo' + (lot ? ' ra-lot' : '')} aria-hidden="true" data-ra-photo="">
      {lot ? photos.slice(0, 2).map((p, i) => <span key={(p || 'vide') + '#' + i} className="ra-vi">{<Vignette src={p} Photo={Photo}/>}</span>) : <Vignette src={photos[0]} Photo={Photo}/>}
    </span>
    <span className="ra-corps">
      <span className="ra-l1"><b className="ra-titre">{titre}</b>{taille ? <span className="ra-taille"> · {taille}</span> : null}</span>
      <span className="ra-l2">
        {transp && transp.cle ? <span className="ra-logo" data-ra-transport={transp.cle} title={transp.nom || undefined}><LogoTransporteur cle={transp.cle} taille={16}/></span> : null}
        {point ? <span className="ra-point" data-ra-point="">{point}</span> : null}
        {num ? <><span className="ra-sep" aria-hidden="true">·</span><span className="ra-num" data-ra-num={num}>{'N° ' + num}</span></> : null}
      </span>
    </span>
    <span className="ra-droite">
      {etat && etat.texte ? <span className="ra-etat" data-ra-ton={etat.ton || 'gris'} data-ra-etat={etat.cle || ''}>{etat.texte}</span> : null}
      {date ? <span className="ra-date" title={dateTitre || undefined}>{date}</span> : null}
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
