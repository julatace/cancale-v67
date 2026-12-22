// (21 déc., publier-serie) « Fond propre » pour UN article (Nouvel article) : le même réglage que la série (`vrm_serie_reglage`,
// éteint par défaut, allumé ⇒ « Studio »), le même traitement local (src/serie/traitement.js). Tout VRM.
import React from 'react';
import { Interrupteur } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { reglageSerie, PRESETS } from './serie.js';
import { apercuFond } from './traitement.js';
import './serie.css';

export const CLE_REGLAGE_SERIE = 'vrm_serie_reglage';
export const lireReglageSerie = () => { try { return reglageSerie(JSON.parse(localStorage.getItem(CLE_REGLAGE_SERIE) || 'null')); } catch (_) { return reglageSerie(null); } };
export const ecrireReglageSerie = (r) => { try { localStorage.setItem(CLE_REGLAGE_SERIE, JSON.stringify(r)); } catch (_) {} };

export function FondPropre({ reglage, onChange }) {
  const poser = (r) => { const n = reglageSerie({ ...reglage, ...r }); ecrireReglageSerie(n); onChange(n); };
  return (
    <div className="se-carte" data-se-reglage={reglage.fondPropre ? reglage.preset : 'sans'} data-se-un="">
      <div className="se-ligne">
        <span className="se-ligne-txt"><b>{tr('se.fond')}</b><small>{tr('se.fondSous')}</small></span>
        <Interrupteur element="bouton" actif={reglage.fondPropre} libelle={tr('se.fond')} onChange={(x) => poser({ fondPropre: !!x })} attrs={{ 'data-se-fond': reglage.fondPropre ? 'on' : 'off' }}/>
      </div>
      {reglage.fondPropre ? <div className="se-presets" role="radiogroup" aria-label={tr('se.vue')}>
        {Object.keys(PRESETS).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={reglage.preset === k} className={'se-preset' + (reglage.preset === k ? ' is-choisi' : '')} onClick={() => poser({ preset: k, fond: PRESETS[k].fond })} data-se-preset={k}>
            <img src={apercuFond(PRESETS[k].fond, PRESETS[k].vignette)} alt="" className="se-preset-fond"/>
            <span>{tr('se.preset.' + k)}</span>
          </button>))}
      </div> : null}
      <div className="se-ligne se-format">
        <span className="se-ligne-txt"><b>{tr('se.format')}</b><small>{tr('se.formatSous')}</small></span>
        <span className="se-formats" role="radiogroup" aria-label={tr('se.format')}>
          {['4:5', '1:1'].map((f) => (
            <button key={f} type="button" role="radio" aria-checked={reglage.format === f} className={'se-format-choix' + (reglage.format === f ? ' is-choisi' : '')} onClick={() => poser({ format: f })} data-se-format={f}>
              <span className="se-format-cadre" aria-hidden="true" style={{ aspectRatio: f === '1:1' ? '1 / 1' : '4 / 5' }}/>
              <span>{tr('se.format.' + (f === '1:1' ? 'carre' : 'portrait'))}</span>
            </button>))}
        </span>
      </div>
    </div>
  );
}
