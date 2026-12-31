// ── src/ventes/SousVente.jsx — LA SECONDE LIGNE D'UNE VENTE au téléphone (31 déc., lot v19-ventes) ──────────────────────────
// Une seule ligne pour « En route » et « Terminées » : site · N° · ce qui change (la date, ou l'étape du colis) · le logo du transporteur
// SEUL (son nom pour le lecteur d'écran) · le compte. La rangée était passée de 97 à 130 px avec une troisième ligne ; elle tient en 88.
// Transporteur pas lu ⇒ rien (jamais deviné). Le compte est le seul morceau qui se coupe.
import React from 'react';
import { LogoSite } from '../natif/LogoSite.jsx';
import { IconeCompte } from '../natif/RangeeArticle.jsx';
import { LogoTransporteur } from '../PastilleTransporteur.jsx';
import './ventes-coherentes.css';

export default function SousVente({ site = '', nomSite = '', num = null, texte = null, tr = null, compte = '', attrsTexte = null, attente = false }) {
  return <span className="vco-une" style={attente ? { visibility: 'hidden' } : undefined}>
    {site ? <span className="n-vt-site-tel" data-vt-logo-site={site}><LogoSite site={site} taille={16} nom={nomSite || site}/></span> : null}
    {num}
    {texte ? <span className="vco-une-texte" {...(attrsTexte || {})}>{texte}</span> : null}
    {tr && tr.cle ? <span className="vco-une-tr" role="img" aria-label={tr.nom || tr.cle} title={tr.nom || tr.cle} data-vr-transport={tr.cle}><LogoTransporteur cle={tr.cle} taille={18}/></span> : null}
    {compte ? <span className="n-tt-article-qui vco-une-compte" data-tt-compte-article={compte}><IconeCompte/><span className="n-tt-article-qui-nom">{compte}</span></span> : null}
  </span>;
}
