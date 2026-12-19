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

// (19 déc.) Le style des badges (« tuile » par défaut, « mono » à essayer) : `localStorage.vrm_badges`, lu une fois, posé à la racine.
try { if (typeof document !== 'undefined' && localStorage.getItem('vrm_badges') === 'mono') document.documentElement.setAttribute('data-vrm-badges', 'mono'); } catch (_) {}
const SITES = new Set(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export function LogoSite({ site, taille = 16, nom = '', serree = false }) {
  // (18 déc.) Kops et V-Tools (outils de comptes d'achat, choisis comme un site dans Achats) : leur initiale dans un carré arrondi,
  // monochrome comme les marques des sites (aucune marque de l'outil copiée).
  if (site === 'kops' || site === 'vtools') {
    const t = Number(taille) || 16;
    return <span className="n-logo-outil" data-site={site} role={nom ? 'img' : undefined} aria-label={nom || undefined} aria-hidden={nom ? undefined : 'true'}
      style={{ display: 'inline-grid', placeItems: 'center', width: t, height: t, borderRadius: Math.round(t * 0.28), border: '1.5px solid currentColor', fontSize: Math.round(t * 0.62), fontWeight: 700, lineHeight: 1, flex: 'none' }}>{site === 'kops' ? 'K' : 'V'}</span>;
  }
  if (!SITES.has(site)) return null;
  // (19 déc.) Le BADGE carré partout jusqu'à 24 px (rangées, pilules, colonnes, avatars) : le même dessin centré pour les quatre
  // sites. Au-delà (une tête de site), la marque seule.
  const t = Number(taille) || 16;
  return <MarqueSite site={site} taille={taille} nom={nom} forme={t <= 24 ? 'badge' : serree ? 'serree' : 'seule'} className="n-logo-site" attrs={{ 'data-site': site }}/>;
}
export default LogoSite;
