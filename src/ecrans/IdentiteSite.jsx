// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'IDENTITÉ D'UN ESPACE DE SITE (18 déc., Julien : « quand tu arrives sur l'onglet Vinted, c'est trop sobre — pas trop sobre,
// mais ça n'a pas d'identité »). Un bloc sous le titre de l'espace (Vinted, Leboncoin, Vestiaire : src/ecrans/EspaceSite.jsx ;
// eBay : l'accueil de src/ecrans/EspaceEbay.jsx) : la MÊME structure pour les quatre sites, l'identité de CHAQUE site.
// Trois directions proposées à Julien (il choisit ; une branche par direction, `DIRECTION_IDENTITE`) :
//   A « Enseigne »        — une carte héros comme celle de Ma journée : la marque du site en tuile, SON grand chiffre (les articles
//                           en ligne, le nombre de la case Annonces, qui ne l'écrit plus une seconde fois), la marque en très grand
//                           filigrane et un halo léger (la teinte de Vinted ; un neutre pour les trois autres : l'orange de
//                           Leboncoin et les couleurs d'eBay sont refusées dans VRM, Vestiaire est noir et blanc) ;
//   B « Carte de membre » — une carte, comme dans Cartes d'iPhone : une matière par site (pétrole, graphite, acier, ivoire), la
//                           marque, le compte (pseudo ou nombre de comptes) et l'heure de la dernière lecture ; aucun chiffre ;
//   C « Vitrine »         — la couverture des dernières ventes du site : la première photo floutée en fond, les trois suivantes
//                           en éventail ; sans photo, la marque du site en motif.
// Règles : aucun chiffre nouveau (le chiffre de A est `online` / le nombre publié par la liste du site / `annoncesEnLigneDe` d'eBay,
// déjà calculés ailleurs, §5) ; « pas su » ⇒ A n'écrit PAS de grand chiffre (jamais « — » en tête, jamais 0) ; la teinte d'un site
// n'est jamais un accent d'action (aucun bouton dans le bloc, sauf le bloc entier quand il ouvre un écran) ; textes par tr().
// Le réglage de banc `vrm_identite_banc` (a | b | c | aucune) choisit la direction pour les captures (scripts/bancs/identite-sites.cjs).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { texteNombre } from './espaceNombres.js';
import { PhotoVinted } from '../App.jsx';
import './espace-site.css';

import { directionIdentite } from './identiteDirection.js';
export { directionIdentite, DIRECTION_IDENTITE, DIRECTIONS_IDENTITE } from './identiteDirection.js';

const nbLu = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);
// « compte_essai · lu à 17:54 » sous le pseudo « compte_essai » : le pseudo ne s'écrit pas deux fois (§7).
const sansQui = (ligne, qui) => { const l = String(ligne || ''), q = String(qui || '').trim(); if (!q) return l; if (l === q) return ''; return l.startsWith(q + ' · ') ? l.slice(q.length + 3) : l; };
const initiale = (s) => (String(s || '').trim().charAt(0) || '').toUpperCase();

// A — L'ENSEIGNE
function Enseigne({ site, ligne, enLigne }) {
  const n = nbLu(enLigne);
  return (
    <section className="vrm-ids vrm-ids-a" data-identite="a" data-ids-site={site} aria-label={nomMarqueSite(site)}>
      <span className="vrm-ids-halo" aria-hidden="true"/>
      <span className="vrm-ids-filigrane" aria-hidden="true"><MarqueSite site={site} taille={32} ton="encre"/></span>
      <div className="vrm-ids-tete">
        <MarqueSite site={site} taille={32} forme="tuile" ton="encre" className="vrm-ids-tuile"/>
        {ligne ? <span className="vrm-ids-ligne" data-ids-texte="" translate="no">{ligne}</span> : null}
      </div>
      {n != null ? (
        <div className="vrm-ids-corps">
          <span className="vrm-ids-chiffre" data-ids-chiffre="" data-ids-texte="">{texteNombre(n)}</span>
          <span className="vrm-ids-libelle" data-ids-texte="">{tr('ids.enligne', { n })}</span>
        </div>
      ) : null}
    </section>
  );
}

// B — LA CARTE DE MEMBRE
const FOND_MATIERE = { vinted: 'rgb(14,73,78)', leboncoin: 'rgb(52,50,47)', ebay: 'rgb(44,49,57)', vestiaire: 'rgb(221,214,200)' };
function Carte({ site, qui, ligne, onOuvrir }) {
  const ini = qui ? initiale(qui) : '';
  const corps = (
    <>
      <span className="vrm-ids-grain" aria-hidden="true"/>
      <span className="vrm-ids-carte-haut">
        <MarqueSite site={site} taille={32} forme="tuile" ton="encre" className="vrm-ids-tuile"/>
        <span className="vrm-ids-site" data-ids-texte="">{nomMarqueSite(site)}</span>
      </span>
      <span className="vrm-ids-carte-bas">
        {ini ? <span className="vrm-ids-avatar" aria-hidden="true">{ini}</span> : null}
        <span className="vrm-ids-qui">
          <span className="vrm-ids-pseudo" data-ids-texte="" translate="no">{qui || tr('ids.carte.membre')}</span>
          {ligne ? <span className="vrm-ids-ligne" data-ids-texte="">{ligne}</span> : null}
        </span>
        {onOuvrir ? <span className="vrm-ids-chevron" aria-hidden="true">›</span> : null}
      </span>
    </>
  );
  // `data-ids-fond` : le bout le plus défavorable du dégradé de la matière (la sonde de contraste du banc ne lit pas un dégradé).
  const attrs = { className: 'vrm-ids vrm-ids-b', 'data-identite': 'b', 'data-ids-site': site, 'data-ids-fond': FOND_MATIERE[site] || FOND_MATIERE.ebay };
  return onOuvrir
    ? <button type="button" {...attrs} onClick={onOuvrir} aria-label={tr('ids.carte.ouvrir', { site: nomMarqueSite(site) })}>{corps}</button>
    : <section {...attrs} aria-label={nomMarqueSite(site)}>{corps}</section>;
}

// C — LA VITRINE
function Photo({ src, className }) {
  const [ko, setKo] = React.useState(false);
  if (ko || !src) return <span className={className + ' vrm-ids-photo-vide'}/>;
  return <PhotoVinted className={className} src={src} loading="lazy" onError={() => setKo(true)}/>;
}
function Vitrine({ site, ligne, photos, onOuvrir }) {
  const ph = (Array.isArray(photos) ? photos : []).filter((p) => typeof p === 'string' && p).slice(0, 4);
  const corps = (
    <>
      {ph.length ? (
        <>
          <span className="vrm-ids-fond-photo" aria-hidden="true" style={{ backgroundImage: `url("${ph[0].replace(/"/g, '%22')}")` }}/>
          <span className="vrm-ids-voile" aria-hidden="true"/>
          <span className="vrm-ids-eventail" aria-hidden="true">
            {ph.slice(0, 3).map((p, i) => <Photo key={p + i} src={p} className={'vrm-ids-vignette vrm-ids-v' + i}/>)}
          </span>
        </>
      ) : (
        <span className="vrm-ids-motif" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => <MarqueSite key={i} site={site} taille={24} ton="encre"/>)}
        </span>
      )}
      <span className="vrm-ids-vitrine-texte" data-ids-fond={ph.length ? 'rgb(12,12,14)' : undefined}>
        <MarqueSite site={site} taille={32} forme="tuile" ton="encre" className="vrm-ids-tuile"/>
        <span className="vrm-ids-qui">
          <span className="vrm-ids-titre" data-ids-texte="">{ph.length ? tr('ids.vitrine.titre') : nomMarqueSite(site)}</span>
          {ligne ? <span className="vrm-ids-ligne" data-ids-texte="" translate="no">{ligne}</span> : null}
        </span>
      </span>
    </>
  );
  const attrs = { className: 'vrm-ids vrm-ids-c' + (ph.length ? ' vrm-ids-c-photos' : ''), 'data-identite': 'c', 'data-ids-site': site, 'data-ids-photos': String(ph.length) };
  return onOuvrir && ph.length
    ? <button type="button" {...attrs} onClick={onOuvrir} aria-label={tr('ids.vitrine.ouvrir', { site: nomMarqueSite(site) })}>{corps}</button>
    : <section {...attrs} aria-label={nomMarqueSite(site)}>{corps}</section>;
}

// Props : site · direction (a | b | c, sinon rien) · ligne (« compte · lu à 13:27 », déjà traduite) · qui (le pseudo, ou « 3 comptes »)
// · enLigne (nombre | null | undefined) · photos (adresses des dernières ventes du site) · onComptes · onVentes.
// Le fondu sous la tête (défaut 6 de la capture de Julien : les cases passaient sous le titre, coupées net) : un drapeau sur la
// racine tant qu'un espace de site est monté (espace-site.css `data-vrm-ids-fondu`), jamais un `:has` (§7).
function useFonduTete(actif) {
  React.useEffect(() => {
    if (!actif || typeof document === 'undefined') return undefined;
    const r = document.documentElement; r.setAttribute('data-vrm-ids-fondu', '');
    return () => r.removeAttribute('data-vrm-ids-fondu');
  }, [actif]);
}

export default function IdentiteSite({ site, direction, ligne = '', qui = '', enLigne, photos = [], onComptes = null, onVentes = null }) {
  useFonduTete(direction === 'a' || direction === 'b' || direction === 'c');
  if (direction === 'a') return <Enseigne site={site} ligne={ligne || qui} enLigne={enLigne}/>;
  if (direction === 'b') return <Carte site={site} qui={qui} ligne={sansQui(ligne, qui)} onOuvrir={onComptes}/>;
  if (direction === 'c') return <Vitrine site={site} ligne={qui || ligne} photos={photos} onOuvrir={onVentes}/>;
  return null;
}
