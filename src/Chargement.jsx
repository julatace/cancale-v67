// ════════════════════════════════════════════════════════════════════════════
//  CHARGEMENT — deux attentes de l'app (30 nov., chargements — Julien : « améliore aussi les écrans de chargement, un peu
//  tout »). Les deux parlent la langue choisie (`tr`) et prennent les jetons de VRM natif (clair ET sombre, mouvement réduit).
//   · `DemarrageVRM` : le fond des pages ouvertes sans l'app (Film, Tarifs) — le MÊME écran que celui d'index.html
//     (logo, barre, mêmes fonds : #FFFFFF / #22262B, décision du 26 nov.), plus un autre « Ouverture de ton espace… » à part.
//   · `SqueletteChargement` : un morceau de liste encore en route. Avant : trois boîtes bordées aux anciennes couleurs
//     (`--vrm-line`) qui pulsaient ; maintenant la forme des VRAIES rangées (un groupe, rangées de 72, vignette 56, briques
//     `n-os` très pâles au reflet doux) — la même que les squelettes d'écran (src/natif/Attente.jsx). Classes
//     `vrm-skeleton is-lignes|is-cartes` gardées : les bancs les cherchent.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import './styles-chargement.css';
import { tr } from './i18n/index.js';

const TRAITS = Array.from({ length: 12 }, (_, i) => i);
export function DemarrageVRM() {
  return <main className="vrm-demarrage" aria-busy="true" data-demarrage-vrm="">
    <section role="status" aria-live="polite" className="vrm-demarrage-carte">
      {/* (3 déc.) Le monogramme qui se dessine, le même que l'écran d'index.html (styles `.vrm-mono` en ligne dans index.html) :
          plus d'image téléchargée. */}
      <span className="vrm-mono" role="img" aria-label="VRM">{TRAITS.map((i) => <i key={i}><b/><s/></i>)}</span>
      <span className="vrm-demarrage-mot">{tr('demarrage.ouverture')}</span>
    </section>
  </main>;
}

const LARGEURS = [62, 48, 70, 55, 66, 44];
export function SqueletteChargement({ variant = 'row', count = 6 }) {
  const n = Number.isFinite(Number(count)) ? Math.max(1, Math.min(12, Math.floor(Number(count)))) : 6;
  const cards = variant === 'card';
  const suite = Array.from({ length: n }, (_, i) => i);
  return <div className={'vrm-skeleton ' + (cards ? 'is-cartes' : 'is-lignes')} role="status" aria-label={tr('natif.attente')} aria-busy="true" aria-live="polite">
    {cards
      ? suite.map((i) => <div key={i} className="vrm-skeleton-fiche" aria-hidden="true">
        <span className="n-os vrm-skeleton-photo"/>
        <span className="vrm-skeleton-texte"><span className="n-os n-os-second" style={{ width: '40%' }}/><span className="n-os n-os-ligne" style={{ width: LARGEURS[i % 6] + '%' }}/></span>
      </div>)
      : <div className="n-groupe-carte" aria-hidden="true">{suite.map((i) => (
        <div key={i} className="n-rangee vrm-skeleton-rangee" data-n-taille="72" data-n-tete="vignette-56">
          <div className="n-rangee-corps">
            <span className="n-os n-vignette" data-n-taille="56"/>
            <span className="n-rangee-bloc">
              <span className="n-os n-os-ligne" style={{ width: LARGEURS[i % 6] + '%' }}/>
              <span className="n-os n-os-second" style={{ width: LARGEURS[(i + 2) % 6] - 14 + '%' }}/>
            </span>
          </div>
        </div>))}</div>}
  </div>;
}
