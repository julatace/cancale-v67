// ── LA MARQUE D'UN SITE : UN SEUL COMPOSANT (15 déc., chantier « rendu-sites ») ──────────────────────────────────────────
// Julien, 15 déc. : « Tu peux faire un meilleur visuel sur le rendu des plateformes, tu peux faire beaucoup mieux partout. »
// Avant : quatre façons de dessiner un site (un masque CSS sur `public/brands/*.svg`, une <img>, un SVG en ligne à 11, 13, 18
// ou 22 px, une lettre « V » ou « lbc » blanche dans une tuile turquoise ou orange), chacune sa taille et son alignement.
// Ici, UNE marque :
//   · `MarqueSite`   — le dessin du site (src/plateformes/marques.js, UNE source de tracés), en ligne, à la couleur du texte
//                      (monochrome : aucune couleur de marque, l'accent reste rare), dans une boîte de la MÊME largeur pour les
//                      quatre sites (1,5 × la hauteur : un mot comme « ebay » s'y lit, une colonne de marques reste alignée),
//                      sur UNE échelle de tailles (12 · 14 · 16 · 20 · 24 · 32 ; 12 = le badge d'un avatar de compte). `forme="tuile"` : la marque dans un carré neutre
//                      (une icône de rangée, la tête d'un site).
//   · `PastilleSite` — la marque et un nombre (chiffres alignés), la même partout où un site porte un compte.
//   · `EtatSite`     — la marque et l'état du site, dit par un MOT (en ligne, brouillon, en pause, vendu, pas publié, à
//                      confirmer) : jamais un logo pâli. L'état vient de la règle de l'écran (`<enligne-regle>`, ficheSites),
//                      ce composant ne le calcule pas (`etatVisuelSite` ne fait que ranger le mot de la règle).
//   · `ApercuAnnonce` — l'annonce telle qu'elle apparaîtra sur le site (photo, titre, prix, taille, état, marque), dans les
//                      jetons de VRM : la DISPOSITION du site, jamais ses couleurs ni son nom de marque au-delà du logo.
// Aucun autre fichier ne dessine un site (scripts/audit-marque-site-unique.cjs, banc scripts/bancs/rendu-sites.cjs).
import React from 'react';
import { marque } from './marques.js';
import { tr } from '../i18n/index.js';
import './marque-site.css';

export const SITES_MARQUE = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export const ECHELLE_MARQUE = Object.freeze([12, 14, 16, 20, 24, 32]);   // 12 : le badge d'un avatar de compte seulement
// Une taille demandée hors de l'échelle prend la plus proche (une ancienne taille 11, 13 ou 18 n'existe plus).
export const tailleMarque = (t) => {
  const n = Number(t) || 16;
  return ECHELLE_MARQUE.reduce((m, x) => (Math.abs(x - n) < Math.abs(m - n) ? x : m), ECHELLE_MARQUE[0]);
};
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
export const nomMarqueSite = (site) => NOMS[site] || '';
const r1 = (v) => Math.round(v * 10) / 10;

// Le dessin seul, posé dans sa boîte : `h` la hauteur optique de la marque, bornée par la largeur de la boîte.
function Dessin({ m, boiteL, boiteH }) {
  const [, , vw, vh] = m.vb;
  let h = boiteH * m.echelle;
  let w = (h * vw) / vh;
  if (w > boiteL) { w = boiteL; h = (w * vh) / vw; }
  return (
    <svg className="vrm-ms-dessin" viewBox={m.vb.join(' ')} width={r1(w)} height={r1(h)} style={{ width: r1(w), height: r1(h) }} aria-hidden="true" focusable="false" shapeRendering="geometricPrecision">
      {m.elements.map((e) => (e.trait
        ? <path key={e.d} d={e.d} fill={e.plein ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={e.trait} strokeLinecap="round" strokeLinejoin="round"/>
        : <path key={e.d} d={e.d} fill="currentColor"/>))}
    </svg>
  );
}

// Props : site, taille (sur l'échelle), forme ('seule' | 'serree' | 'tuile'), ton ('doux' : l'encre secondaire, défaut | 'encre'),
// nom (lu par le lecteur d'écran ; sans nom la marque est décorative), className, attrs (posés sur la boîte).
export function MarqueSite({ site, taille = 16, forme = 'seule', ton = 'doux', nom = '', className = '', attrs = null, style }) {
  const m = marque(site);
  if (!m) return null;
  const t = tailleMarque(taille);
  const tuile = forme === 'tuile';
  // « serree » (dans une pilule, une pastille, une ligne de texte) : la boîte prend la largeur naturelle de la marque,
  // bornée à 1,5 × la hauteur comme « seule » (eBay garde la même lisibilité) ; « seule » garde une largeur commune
  // aux quatre sites pour qu'une colonne reste alignée.
  const serree = forme === 'serree';
  const L = tuile ? t : serree ? Math.min(Math.round(t * 1.5), Math.ceil((t * m.echelle * m.vb[2]) / m.vb[3])) : Math.round(t * 1.5);
  // Dans une tuile, la marque occupe le centre (62 % de la hauteur, 78 % de la largeur).
  const dL = tuile ? t * 0.78 : L, dH = tuile ? t * 0.62 : t;
  return (
    <span className={'vrm-marque-site' + (className ? ' ' + className : '')} data-marque-site={site} data-ms-taille={t} data-ms-forme={tuile ? 'tuile' : serree ? 'serree' : 'seule'} data-ms-ton={ton}
      role={nom ? 'img' : undefined} aria-label={nom || undefined} aria-hidden={nom ? undefined : 'true'} title={nom || undefined}
      style={{ width: L, height: t, '--ms-l': L + 'px', ...(style || {}) }} {...(attrs || {})}>
      <Dessin m={m} boiteL={dL} boiteH={dH}/>
    </span>
  );
}

// La pastille d'un site : la marque (14) et un nombre. Un nombre absent ne s'écrit pas (jamais deviné) ; le nombre s'écrit
// comme ceux des segments (« 1 073 », espace fine insécable des milliers).
export function PastilleSite({ site, n = null, nom = '', attrs = null }) {
  if (!marque(site)) return null;
  const a = Number.isFinite(n) ? n : null;
  return (
    <span className="vrm-pastille-site" data-pastille-site={site} aria-label={nom || undefined} role={nom ? 'img' : undefined} {...(attrs || {})}>
      <MarqueSite site={site} taille={14} forme="serree"/>
      {a != null ? <span className="vrm-ps-n" data-pastille-n="" aria-hidden={nom ? 'true' : undefined}>{a.toLocaleString('fr-FR')}</span> : null}
    </span>
  );
}

// ── Les états d'un site ──────────────────────────────────────────────────────
export const ETATS_SITE = Object.freeze(['en-ligne', 'brouillon', 'pause', 'vendu', 'pas-publie', 'a-confirmer']);
// Le mot de la règle (src/ficheSites.js, src/publierAilleurs.js, le dressing lu) rangé dans un des six états visuels.
// Rien n'est jugé ici : un mot inconnu ⇒ null (l'écran garde son propre texte).
const VERS_ETAT = {
  'en-ligne': 'en-ligne', 'vue-en-ligne': 'en-ligne', enligne: 'en-ligne', active: 'en-ligne',
  brouillon: 'brouillon', preparee: 'brouillon', attente: 'brouillon', corriger: 'brouillon',
  'en-pause': 'pause', pause: 'pause', masquee: 'pause', 'hors-ligne': 'pause',
  vendue: 'vendu', vendu: 'vendu',
  'pas-publiee': 'pas-publie', 'pas-publie': 'pas-publie', retiree: 'pas-publie', refusee: 'pas-publie', 'a-publier': 'pas-publie',
  // « Publiée » : créée par VRM, PAS encore relue sur le site — « en ligne » ne se dit qu'après la lecture (<enligne-regle>).
  publiee: 'a-confirmer', 'pas-revue': 'a-confirmer', 'a-confirmer': 'a-confirmer', aconfirmer: 'a-confirmer', 'pas-su': 'a-confirmer',
};
export const etatVisuelSite = (etat) => VERS_ETAT[String(etat || '')] || null;

// Props : site, etat (un mot de la règle ou un des six états), mot (le texte de l'écran, sinon le mot de l'état), taille.
export function EtatSite({ site, etat, mot = '', avecMarque = true, className = '', attrs = null }) {
  const e = etatVisuelSite(etat);
  if (!e) return null;
  const texte = mot || tr('site.etat.' + e);
  return (
    <span {...(attrs || {})} className={'vrm-etat-site' + (className ? ' ' + className : '')} data-etat-site={e} data-etat-site-de={site || undefined}>
      {avecMarque && marque(site) ? <MarqueSite site={site} taille={14} forme="serree"/> : null}
      <span className="vrm-es-point" aria-hidden="true"/>
      <span className="vrm-es-mot" data-etat-site-mot="">{texte}</span>
    </span>
  );
}

// ── L'aperçu d'une annonce, à la manière du site ────────────────────────────
// ap : { titre, prix, photos, taille, etat, marque } (src/publierAilleurs.js `apercuEnvoi`). Photo : (url) => nœud.
// La disposition suit le site : Vinted et Vestiaire, la photo en hauteur et le prix d'abord ; Leboncoin, la photo en
// largeur et le titre d'abord ; eBay, la photo à gauche et le texte à droite. Ce qui manque s'écrit « — », jamais inventé.
const eur = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : `${(Math.round(Number(n) * 100) / 100).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`);
export function ApercuAnnonce({ site, ap = {}, Photo = null, attrs = null, parts = {} }) {
  if (!marque(site)) return null;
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

export default MarqueSite;
