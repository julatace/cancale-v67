// ── src/natif/LogoSite.jsx — le petit logo du site d'une rangée (20 nov. soir) ───────────────────────────────────────────
// Julien : « tu vas aussi enlever les onglets par plateforme, ça ne marche pas du tout ». Tout est mélangé : chaque rangée
// porte le logo de SON site.
// (15 déc., rendu-sites — Julien : « tu peux faire beaucoup mieux partout ») Le dessin est celui de la marque UNIQUE
// (src/plateformes/MarqueSite.jsx : SVG en ligne, monochrome, sur l'échelle 14 · 16 · 20 · 24 · 32, même largeur pour les
// quatre sites). Ce relais garde la classe `n-logo-site` et `data-site` que lisent les bancs.
// Props : site ('vinted' | 'leboncoin' | 'ebay' | 'vestiaire'), taille (16 par défaut), nom (lu par le lecteur d'écran).
import React from 'react';
import './logo-site.css';
import { MarqueSite, tailleMarque } from '../plateformes/MarqueSite.jsx';

const SITES = new Set(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
// (22 déc., design-final) `badge` : le VRAI logo du site, dans ses couleurs, là où il dit le site d'un COMPTE (Julien : « tu prends
// juste les vrais logos de chaque plateforme ») — MarqueSite `forme="badge"`.
export function LogoSite({ site, taille = 16, nom = '', serree = false, badge = false }) {
  // (18 déc.) Kops et V-Tools (outils de comptes d'achat, choisis comme un site dans Achats) : leur initiale dans un carré arrondi,
  // monochrome comme les marques des sites (aucune marque de l'outil copiée).
  // (20 déc., Julien : « essaye de mettre le logo Kops ») Kops a SA marque dessinée (src/plateformes/marques.js), comme les sites.
  if (site === 'kops') return <MarqueSite site="kops" taille={taille} nom={nom} forme={serree ? 'serree' : 'seule'} className="n-logo-site" attrs={{ 'data-site': site }}/>;
  // (20 déc., logo-extension-sites) V-Tools : dans la MÊME boîte que les marques des sites (`.vrm-marque-site`, 1,5 × la taille, l'échelle) :
  // un carré arrondi au trait (0,84 de la hauteur, la hauteur optique des marques) et l'initiale, au centre — une rangée
  // « Vinted · Kops » reste alignée. Avant : un carré de la taille demandée, hors échelle, posé à côté.
  if (site === 'vtools') {
    const t = tailleMarque(taille);
    const c = Math.round(t * 0.84 * 10) / 10;
    return <span className="vrm-marque-site n-logo-outil" data-site={site} data-marque-site={site} data-ms-taille={t} data-ms-forme={serree ? 'serree' : 'seule'} data-ms-ton="doux"
      role={nom ? 'img' : undefined} aria-label={nom || undefined} aria-hidden={nom ? undefined : 'true'} title={nom || undefined} style={{ width: Math.round(t * 1.5), height: t, '--ms-l': Math.round(t * 1.5) + 'px' }}>
      <svg className="vrm-ms-dessin" viewBox="0 0 24 24" width={c} height={c} style={{ width: c, height: c }} aria-hidden="true" focusable="false">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="none" stroke="currentColor" strokeWidth="2.2"/>
        <text x="12" y="12" textAnchor="middle" dominantBaseline="central" fontSize="13.5" fontWeight="700" fill="currentColor" style={{ fontFamily: 'inherit' }}>V</text>
      </svg>
    </span>;
  }
  if (!SITES.has(site)) return null;
  if (badge) return <MarqueSite site={site} taille={taille} nom={nom} forme="badge" className="n-logo-site" attrs={{ 'data-site': site }}/>;
  return <MarqueSite site={site} taille={taille} nom={nom} forme={serree ? 'serree' : 'seule'} className="n-logo-site" attrs={{ 'data-site': site }}/>;
}
export default LogoSite;
