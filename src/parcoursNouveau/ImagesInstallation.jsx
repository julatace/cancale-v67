// ═══════════════════════════════════════════════════════════════════════════
// LES IMAGES DE L'INSTALLATION DE L'EXTENSION (12 déc. 2026, lot premier-contact)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « si on arrive sur le site, on puisse se comprendre sans avoir besoin de m'appeler ». Mesuré
// (docs/passation/2026-12-12-premier-contact.md) : les quatre pas du zip étaient quatre phrases, sans rien
// à reconnaître à l'écran — « Mode développeur », « Charger l'extension non empaquetée » se cherchaient au hasard.
// Ici, UNE image par pas, dessinée (aucune capture d'un vrai compte, aucune donnée) : ce que le vendeur va VOIR.
//   1 le fichier .zip → UN dossier « VRM-extension » (CLAUDE.md §2.6 : le zip se dézippe en un seul dossier) ;
//   2 la page des extensions, l'interrupteur « Mode développeur » allumé en haut à droite ;
//   3 le bouton « Charger l'extension non empaquetée » → le dossier ;
//   4 la page rechargée : « Elle répond ».
// Les mots dans l'image sont ceux que Chrome affiche dans SA langue (tr(), cinq langues) ; le nom du dossier
// ne se traduit pas. Couleurs : les jetons --n-* (clair et sombre), l'accent seulement sur l'élément à toucher.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';

const DOSSIER = 'VRM-extension';
const ALTS = ['pc.img.alt1', 'pc.img.alt2', 'pc.img.alt3', 'pc.img.alt4'];

function Dossier({ x, y, w = 74, accent = false }) {
  const h = Math.round(w * 0.72);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 6 Q0 0 6 0 H${w * 0.36} L${w * 0.46} 9 H${w - 6} Q${w} 9 ${w} 15 V${h - 6} Q${w} ${h} ${w - 6} ${h} H6 Q0 ${h} 0 ${h - 6} Z`}
        className={accent ? 'dm-img-accent' : 'dm-img-plein'}/>
    </g>
  );
}
function Fleche({ x, y, w = 40 }) {
  return <path d={`M${x} ${y} H${x + w} M${x + w - 8} ${y - 7} L${x + w} ${y} L${x + w - 8} ${y + 7}`} className="dm-img-trait" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>;
}
function Navigateur({ adresse, children }) {
  return (
    <g>
      <rect x="1" y="1" width="318" height="118" rx="12" className="dm-img-fenetre"/>
      <rect x="1" y="1" width="318" height="30" rx="12" className="dm-img-barre"/>
      <rect x="1" y="20" width="318" height="11" className="dm-img-barre"/>
      <circle cx="16" cy="16" r="4" className="dm-img-point"/><circle cx="29" cy="16" r="4" className="dm-img-point"/><circle cx="42" cy="16" r="4" className="dm-img-point"/>
      <rect x="56" y="8" width="200" height="16" rx="8" className="dm-img-champ"/>
      <text x="66" y="20" className="dm-img-texte dm-img-petit">{adresse}</text>
      {children}
    </g>
  );
}

// Le pas `i` (0 à 3) du mode « zip ». `page` : l'adresse de la page des extensions de CE navigateur.
export function ImagePasZip({ i, page }) {
  const adresse = page || 'chrome://extensions';
  let corps = null;
  if (i === 0) {
    corps = (
      <g>
        <rect x="36" y="22" width="62" height="78" rx="8" className="dm-img-plein"/>
        <path d="M60 22 V100" className="dm-img-zip" strokeWidth="6" strokeDasharray="5 5"/>
        <text x="67" y="114" textAnchor="middle" className="dm-img-texte dm-img-petit">VRM-extension.zip</text>
        <Fleche x={122} y={60}/>
        <Dossier x={190} y={30} w={84} accent/>
        <text x="232" y="114" textAnchor="middle" className="dm-img-texte dm-img-fort">{DOSSIER}</text>
      </g>
    );
  } else if (i === 1) {
    corps = (
      <Navigateur adresse={adresse}>
        <text x="16" y="58" className="dm-img-texte dm-img-fort">Extensions</text>
        <text x="196" y="58" textAnchor="end" className="dm-img-texte dm-img-petit">{tr('pc.img.modeDev')}</text>
        <rect x="206" y="45" width="40" height="22" rx="11" className="dm-img-accent"/>
        <circle cx="235" cy="56" r="8" className="dm-img-rond"/>
        <rect x="200" y="39" width="52" height="34" rx="17" className="dm-img-cible" fill="none" strokeWidth="2"/>
        <rect x="16" y="82" width="120" height="10" rx="5" className="dm-img-gris"/>
        <rect x="16" y="98" width="80" height="8" rx="4" className="dm-img-gris"/>
      </Navigateur>
    );
  } else if (i === 2) {
    corps = (
      <Navigateur adresse={adresse}>
        <rect x="12" y="42" width="236" height="26" rx="6" className="dm-img-accent"/>
        <text x="130" y="59" textAnchor="middle" className="dm-img-texte dm-img-sur-accent">{tr('pc.img.charger')}</text>
        {/* (12 déc.) Le nom À DROITE du dossier, dans le cadre : centré sous lui, il débordait du navigateur (capture à 1512). */}
        <Fleche x={60} y={93} w={36}/>
        <Dossier x={110} y={78} w={40} accent/>
        <text x="160" y="98" className="dm-img-texte dm-img-fort">{DOSSIER}</text>
      </Navigateur>
    );
  } else {
    corps = (
      <Navigateur adresse="vrm.center">
        <path d="M24 66 a10 10 0 1 1 3 7" className="dm-img-trait" fill="none" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M22 72 l5 2 l1 -6" className="dm-img-trait" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="52" y="48" width="252" height="36" rx="10" className="dm-img-plein"/>
        <text x="64" y="71" className="dm-img-texte dm-img-fort">{tr('dm.ext.dans', { nav: 'Chrome' })}</text>
        <circle cx="282" cy="66" r="10" className="dm-img-accent"/>
        <path d="M277 66 l3.5 3.5 l6 -7" className="dm-img-coche" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <text x="266" y="71" textAnchor="end" className="dm-img-texte dm-img-petit">{tr('dm.ext.repond')}</text>
      </Navigateur>
    );
  }
  return (
    <figure className="dm-img" data-pc-image={i + 1}>
      <svg viewBox="0 0 320 120" role="img" aria-label={tr(ALTS[i])}>{corps}</svg>
    </figure>
  );
}
