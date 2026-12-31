// ── src/ventes/ChoixPeriode.jsx — la période de « Terminées » au téléphone (31 déc., lot v19-ventes) ─────────────────────────
// Un choix du système (la roue d'iOS, la liste d'Android) dans la ligne « Toutes · 180 … Tous les comptes » : aucun étage de plus.
import React from 'react';
import { tr } from '../i18n/index.js';
import { PERIODES_TERMINEES } from './bandeTerminees.js';
import { usePeriodeVue, choisirPeriode } from './periodeVue.js';
import './ventes-coherentes.css';

export default function ChoixPeriode() {
  const p = usePeriodeVue();
  return <label className="vco-choix-periode" data-vco-choisie={p}>
    <span aria-hidden="true">{tr('vco.long.' + p)}</span>
    <select aria-label={tr('vco.periode')} value={p} onChange={(e) => choisirPeriode(e.target.value)} data-vco-select="">
      {PERIODES_TERMINEES.map((k) => <option key={k} value={k}>{tr('vco.long.' + k)}</option>)}
    </select>
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>
  </label>;
}
