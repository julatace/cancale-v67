// ── src/natif/ecrans/RangeeAchat.jsx — LA RANGÉE D'UN ACHAT, UNE POUR TOUT (30 déc. 2026) ─────────────────────────────────────────
// Julien (maquette approuvée : « ok applique tout ») : « un design pour tout, et arrête de le changer 50 000 fois », « un colis par ligne,
// toutes les informations sur cette ligne », « pas des gros blocs ». En livraison, À valider, Vente finalisée, Retour / litige, Annulé : CETTE
// rangée et aucune autre (scripts/audit-achats-six-onglets.cjs S4). « À retirer » garde SES cartes (il les aime : voir les colis arrivés).
// La rangée (~68 px) : la photo 48 px en PLEINE couleur (deux vignettes qui se chevauchent pour un lot) · le titre · la taille ; dessous, le
// logo du transporteur (16 px), le point relais en petit, le N° et l'état (une étiquette) ; la date à droite du titre. Aucune règle ici : chaque champ
// arrive déjà lu (AchatsV3.jsx `champsRangee`, RetoursUnis.jsx). Ce qui n'est pas lu ne s'écrit pas.
import React from 'react';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { tr } from '../../i18n/index.js';
import { IconeV3 } from '../v3.jsx';
import './rangee-achat.css';

const Vignette = ({ src, Photo }) => (src && Photo ? Photo(src) : <span className="ra-vide" aria-hidden="true"/>);

export default function RangeeAchat({ photos = [], Photo = null, titre, taille = '', articles = null, transp = null, point = '', num = '', etat = null, date = '', dateTitre = '', onToucher = null, attrs = {}, libelle = '', geste = null, prix = null, compte = '', avatar = null, dateDite = '', outil = '', recu = null, transpPasLu = false }) {
  const lot = photos.length > 1, l3 = prix != null || compte || dateDite ? ' ra-3l' : '';
  // (30 déc., revue : « Nike Air Max 90 … » coupé) le titre a toute la ligne, seule la date courte à droite ; l'état descend sur la 2ᵉ ligne.
  // La taille ne se coupe jamais (le titre s'abrège avant elle). Un lot : UNE ligne par article (titre · taille), jamais « Lot de 2 · Nike ».
  const arts = Array.isArray(articles) && articles.length ? articles.slice(0, 3) : null;
  // (31 déc., Julien : « avec le transporteur à chaque fois », « beaucoup plus petit, juste à côté du titre ») le transporteur, en puce de 16 px à
  // côté du titre. Pas lu ⇒ une case vide qui le DIT (jamais deviné) ; « En livraison » l'écrit déjà en mots (« pas encore dit »).
  const puce = transp && transp.cle ? <span className="ra-logo" data-ra-transport={transp.cle} role="img" aria-label={transp.nom || undefined} title={transp.nom || undefined}><LogoTransporteur cle={transp.cle} taille={16}/></span>
    : transpPasLu ? <span className="ra-logo ra-logo-vide" data-ra-transport="pas-lu" role="img" aria-label={tr('r31.transpPasSu')} title={tr('r31.transpPasSu')}>?</span> : null;
  const ligneTitre = (ti, ta, k, avecDate, aRelier = false) => <span className={'ra-l1' + (aRelier ? ' ra-a-relier' : '')} key={(ti || '') + '#' + k} data-ra-article={arts ? String(k) : undefined}>
    <span className="ra-titre">{ti}</span>{ta ? <span className="ra-taille">{'\u00a0·\u00a0' + ta}</span> : null}
    {avecDate ? puce : null}
  </span>;
  const contenu = <>
    <span className={'ra-photo' + (lot ? ' ra-lot' : '')} aria-hidden="true" data-ra-photo="">
      {lot ? photos.slice(0, 2).map((p, i) => <span key={(p || 'vide') + '#' + i} className="ra-vi">{<Vignette src={p} Photo={Photo}/>}</span>) : <Vignette src={photos[0]} Photo={Photo}/>}
    </span>
    <span className="ra-corps">
      {arts ? arts.map((a, k) => ligneTitre(a.titre, a.taille, k, k === 0, !!a.aRelier)) : ligneTitre(titre, taille, 0, true)}
      {arts && articles.length > 3 ? <span className="ra-plus">{'+' + (articles.length - 3)}</span> : null}
      <span className="ra-l2">
        {point ? <span className="ra-point" data-ra-point="">{point}</span> : null}
        {num ? <>{point ? <span className="ra-sep" aria-hidden="true">·</span> : null}<span className="ra-num" data-ra-num={num}>{'N° ' + num}</span></> : null}
        {etat && etat.texte ? <span className="ra-etat" data-ra-ton={etat.ton || 'gris'} data-ra-etat={etat.cle || ''}>{etat.texte}</span> : null}
      </span>
      {/* (31 déc., v19-relier — Julien veut le compte partout dès que plusieurs comptes sont mêlés) CE QU'IL A PAYÉ (« — » si pas lu) et LE COMPTE
          acheteur, en petit sous les deux lignes d'avant : même dessin, même hauteur (~68 px). `prix` null = la rangée n'en parle pas. */}
      {l3 ? <span className="ra-l3">
        {prix != null ? <b className="ra-prix" data-ra-prix={prix ? 'lu' : 'pas-su'}>{prix || '—'}</b> : null}
        {compte ? <span className="ra-compte" data-ra-compte={compte}>{avatar}<span className="ra-compte-nom">{compte}</span></span> : null}
        {outil === 'kops' ? <span className="ra-outil" data-ra-outil="kops"><LogoSite site="kops" taille={14} nom={tr('kops.pastille')}/></span> : null}
        {dateDite || date ? <span className="ra-date" title={dateTitre || undefined}>{dateDite || date}</span> : null}
      </span> : null}
    </span>
  </>;
  // Un geste sur la rangée (« Remettre à retirer », « Bordereau ») : la rangée n'est plus un bouton (jamais un bouton dans un bouton), le geste se touche seul.
  if (geste) return <div className={'ra ra-avec-geste' + l3} role="listitem" data-ra="" {...attrs}>{onToucher ? <button type="button" className="ra-zone" onClick={onToucher} aria-label={libelle || undefined}>{contenu}</button> : <span className="ra-zone">{contenu}</span>}<span className="ra-geste-place">{geste}</span></div>;
  // (31 déc., Julien : « avec la facture d'achat à côté ») LE REÇU de CET achat, en haut à droite : lu ⇒ il s'ouvre ; pas lu ⇒ le même toucher
  // ouvre l'attestation de VRM (l'action d'avant), et l'icône le dit. Son propre bouton, à côté de la rangée (jamais un bouton dans un bouton).
  if (recu && onToucher) return <div className={'ra ra-avec-recu' + l3} role="listitem" data-ra="" {...attrs}><button type="button" className="ra-zone" onClick={onToucher} aria-label={libelle || undefined}>{contenu}</button>
    <button type="button" className="ra-recu" data-ra-recu={recu.lu ? 'lu' : 'pas-lu'} aria-label={recu.libelle} title={recu.libelle} onClick={recu.ouvrir}><IconeV3 nom="doc" taille={17}/></button></div>;
  const a = { 'data-ra': '', ...attrs };
  return onToucher
    ? <button type="button" className={'ra' + l3} role="listitem" onClick={onToucher} aria-label={libelle || undefined} {...a}>{contenu}</button>
    : <div className={'ra' + l3} role="listitem" {...a}>{contenu}</div>;
}

// La liste groupée (un cadre, des filets entre les rangées, comme une liste iOS).
export const ListeRangees = ({ children, attrs = {} }) => <div className="ra-liste" role="list" {...attrs}>{children}</div>;
