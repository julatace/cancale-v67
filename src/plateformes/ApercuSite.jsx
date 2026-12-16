// (16 déc., rendu-sites) L'aperçu d'une annonce à la manière du site, sorti de MarqueSite.jsx : seul « Publier ailleurs »
// (chargé à la demande) le montre, son français n'a rien à faire au démarrage (audit-francais-differe, 86 Ko).
import React from 'react';
import { tr } from '../i18n/index.js';
import { MarqueSite, SITES_MARQUE, nomMarqueSite } from './MarqueSite.jsx';

// ── L'aperçu d'une annonce, à la manière du site ────────────────────────────
// ap : { titre, prix, photos, taille, etat, marque } (src/publierAilleurs.js `apercuEnvoi`). Photo : (url) => nœud.
// La disposition suit le site : Vinted et Vestiaire, la photo en hauteur et le prix d'abord ; Leboncoin, la photo en
// largeur et le titre d'abord ; eBay, la photo à gauche et le texte à droite. Ce qui manque s'écrit « — », jamais inventé.
const eur = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : `${(Math.round(Number(n) * 100) / 100).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`);
export function ApercuAnnonce({ site, ap = {}, Photo = null, attrs = null, parts = {} }) {
  if (!SITES_MARQUE.includes(site)) return null;
  const a = ap || {};
  const photos = Array.isArray(a.photos) ? a.photos.filter(Boolean) : [];
  const faits = [a.taille, a.etat].map((x) => String(x || '').trim()).filter(Boolean);
  const p = (k) => (parts && parts[k]) || {};
  const photo = (
    <span className="vrm-aa-photo" {...p('photos')}>
      {photos[0] && Photo ? Photo(photos[0]) : <span className="vrm-aa-sans" aria-hidden="true"/>}
      {photos.length > 1 ? <span className="vrm-aa-n" aria-label={tr('site.apercu.photos', { n: photos.length })}>1/{photos.length}</span> : null}
    </span>
  );
  const titre = <span className="vrm-aa-titre" {...p('titre')}>{a.titre || '—'}</span>;
  const prix = <span className="vrm-aa-prix" {...p('prix')}>{eur(a.prix)}</span>;
  const marqueArt = a.marque ? <span className="vrm-aa-marque">{a.marque}</span> : null;
  const meta = faits.length ? <span className="vrm-aa-meta">{faits.join(' · ')}</span> : null;
  return (
    <figure className="vrm-apercu-annonce" data-apercu-site={site} {...(attrs || {})}>
      <figcaption className="vrm-aa-tete"><MarqueSite site={site} taille={14}/><span>{tr('site.apercu.titre', { site: nomMarqueSite(site) })}</span></figcaption>
      <div className="vrm-aa-carte" data-aa-disposition={site}>
        {photo}
        <div className="vrm-aa-texte">
          {site === 'vinted' ? <>{prix}{marqueArt}{meta}{titre}</>
            : site === 'vestiaire' ? <>{marqueArt}{titre}{meta}{prix}</>
            : site === 'ebay' ? <>{titre}{meta}{prix}</>
            : <>{titre}{prix}{meta}</>}
        </div>
      </div>
    </figure>
  );
}

