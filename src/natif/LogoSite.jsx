// ── src/natif/LogoSite.jsx — le petit logo du site d'une rangée (20 nov. soir) ───────────────────────────────────────────
// Julien : « tu vas aussi enlever les onglets par plateforme, ça ne marche pas du tout ». Tout est mélangé : chaque rangée
// porte le logo de SON site.
// (15 déc., rendu-sites — Julien : « tu peux faire beaucoup mieux partout ») Le dessin est celui de la marque UNIQUE
// (src/plateformes/MarqueSite.jsx : SVG en ligne, monochrome, sur l'échelle 14 · 16 · 20 · 24 · 32, même largeur pour les
// quatre sites). Ce relais garde la classe `n-logo-site` et `data-site` que lisent les bancs.
// Props : site ('vinted' | 'leboncoin' | 'ebay' | 'vestiaire'), taille (16 par défaut), nom (lu par le lecteur d'écran).
import React from 'react';
import './logo-site.css';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';

const SITES = new Set(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export function LogoSite({ site, taille = 16, nom = '', serree = false }) {
  if (!SITES.has(site)) return null;
  return <MarqueSite site={site} taille={taille} nom={nom} forme={serree ? 'serree' : 'seule'} className="n-logo-site" attrs={{ 'data-site': site }}/>;
}
export default LogoSite;
