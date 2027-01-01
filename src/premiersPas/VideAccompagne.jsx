// ── L'ÉCRAN VIDE D'UN COMPTE NEUF (31 déc. 2026, revue critique, constat 9) ──────────────────────────────────────────────
// Julien : « on doit être beaucoup plus accompagné ». Avant : quatre dessins différents, un bouton, et le reste de l'écran noir ; rien ne
// disait qu'il faut un ordinateur ni ce qui vient après. UN dessin pour tous : le titre, une ligne, LE bouton ; puis les trois étapes
// numérotées (la 1re « maintenant »), et « Voir avec des exemples » (le mode exemple de toujours, rien n'est enregistré).
// Montré seulement quand AUCUN compte n'est relié (prouvé, src/aucunCompte.js). Rien ne se coche ici : la coche est dans Premiers pas.
import React from 'react';
import { tr } from '../i18n/index.js';
import { VideV4 } from '../natif/v4.jsx';
import { entrerModeExemple, exempleActif } from '../modeExemple.js';
import { CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { etapesVide } from './etapesVide.js';
import './vide-accompagne.css';

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) { /* hors navigateur */ } };
const lireSites = () => { try { return JSON.parse(localStorage.getItem(CLE_PLATEFORMES) || 'null'); } catch (_) { return null; } };   // « Tu vends où ? », relu à chaque rendu

// `centre` : sous un état vide centré (les tableaux et le Stock à l'ordinateur).
export function EtapesVide({ arrive = '', centre = false }) {
  const ETAPES = etapesVide(lireSites());
  return (
    <div className={centre ? 'va-suite is-centre' : 'va-suite'} data-va-etapes={String(ETAPES.length)}>
      <ol className="va-etapes">
        {ETAPES.map(([k, lien], i) => {
          const corps = <><span className="va-n" aria-hidden="true">{i + 1}</span><span className="va-mots"><b>{k === 'arrive' && arrive ? arrive : tr('va.e.' + k)}</b><small>{tr('va.s.' + k)}</small></span></>;
          return <li key={k} data-va-etape={k}>{lien ? <button type="button" onClick={() => aller(lien)}>{corps}<i aria-hidden="true">›</i></button> : <div>{corps}</div>}</li>;
        })}
      </ol>
      {exempleActif() ? null : <button type="button" className="va-exemple" onClick={() => entrerModeExemple()} data-va-exemple="">{tr('va.exemple')}</button>}
    </div>
  );
}

export function VideAccompagne({ ecran = '', titre = '', ligne = '', arrive = '', onRelier = null, attrsGeste = null }) {
  return (
    <div className="va" data-va={ecran} data-ux-vide-ecran={ecran || undefined} data-vide-premier-site="">
      <VideV4 titre={titre || tr('v4.vide.compte.titre')} ligne={ligne} bouton={tr('commun.relierCompte')} onClick={onRelier || (() => aller('?tab=messites'))} attrs={{ 'data-v4-vide': 'sans-compte', 'data-vide-geste': 'relier' }} attrsGeste={attrsGeste}/>
      <EtapesVide arrive={arrive}/>
    </div>
  );
}
export default VideAccompagne;
