// (26 déc. 2026) Les mesures que Vinted propose pour LA catégorie choisie (src/publier/champsCategorie.js) : longueur, largeur, en cm.
import React from 'react';
import { tr } from '../i18n/index.js';
import { mesureLue } from './champsCategorie.js';

export function MesuresCategorie({ proposees = [], valeur = null, requis = false, onChange }) {
  const v = valeur && typeof valeur === 'object' ? valeur : {};
  if (!proposees.length) return null;
  return proposees.map((k) => { const t = String(v[k] == null ? '' : v[k]); const faux = !!t.trim() && mesureLue(t) == null; return (
    <div key={k} className="atv-champ" data-atv-champ={'mesure:' + k} data-cv-mesure={k} data-cv-requis={requis ? '1' : '0'}>
      <label className="atv-champ-lib" htmlFor={'cv-mes-' + k}>{tr('cv.mes.' + k)}</label>
      <div className="atv-champ-val"><input id={'cv-mes-' + k} className="na-saisie" inputMode="decimal" maxLength={6} value={t} placeholder={tr('cv.mes.cm')} aria-invalid={faux} onChange={(e) => onChange({ ...v, [k]: e.target.value.replace(/[^\d.,]/g, '') })}/></div>
    </div>); });
}
