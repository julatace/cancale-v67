// ════════════════════════════════════════════════════════════════════════════
//  ACHATS → RETIRÉS : « RETRAITS PAR JOUR » (29 déc. 2026, lot notif-retraits)
//  Julien : « je veux des statistiques aussi des retraits par jour ».
//  AUCUNE RÈGLE ICI : chaque nombre vient de `statsRetraits` (src/achats/retraitsParJour.js) sur les achats dont le retrait est
//  PROUVÉ (`achatsRetires`). Trois cases (aujourd'hui · cette semaine · 30 jours — « cette semaine » se tait le lundi : ce serait
//  le même nombre qu'aujourd'hui), les 30 jours en barres d'encre (toucher : le nombre et le jour), d'où vient la preuve (seulement
//  s'il y a deux sources ou plus : sinon une phrase, jamais le même nombre deux fois), et le manque NOMMÉ (« dont N sans date de
//  retrait lue »). Chaque nombre porte `data-rj-*` (le banc lit les nombres, jamais un libellé).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { DuoCases, Lab, useToucheGraphe, EmplacementValeur, ListeChiffres } from '../v4.jsx';
import { Pourquoi } from '../Actions.jsx';
import { cx } from '../outils.js';
import { statsRetraits, SOURCES_STATS } from '../../achats/retraitsParJour.js';
import '../retraits-jours.css';

const jourDe = (j) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(j || '')); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null; };
const jourLong = (j) => { const d = jourDe(j); return d ? dateLoc(d, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''; };
const lundi = (j) => { const d = jourDe(j); return !!d && d.getUTCDay() === 1; };

function BarresJours({ jours = [], libelle = '' }) {
  const vals = jours.map((x) => x.n);
  const max = Math.max(0, ...vals);
  const { i: ti, attrs: tAttrs } = useToucheGraphe(vals.length, true);
  const tVal = ti != null ? tr('rj.n', { n: vals[ti] }) : '';
  const tNom = ti != null ? jourLong(jours[ti].jour) : '';
  return (
    <div className={cx('n-v4-barres', 'n-rj-barres', ti != null && 'is-touche')} role="img" aria-label={ti != null ? `${libelle} · ${tVal} · ${tNom}` : libelle}
      {...tAttrs} data-rj-jours={vals.join(',')}>
      <EmplacementValeur valeur={tVal} date={tNom}/>
      {jours.map((x, k) => (
        <div key={x.jour} className={cx(k === jours.length - 1 && 'on', k === ti && 'touche')} data-rj-jour={x.jour} data-rj-jour-n={String(x.n)}>
          <i style={{ height: max > 0 && x.n > 0 ? Math.max(6, Math.round((x.n / max) * 100)) + '%' : '2px' }}/>
          <span>{k === jours.length - 1 || (lundi(x.jour) && k < jours.length - 3) ? String(Number(x.jour.slice(8, 10))) : '\u00a0'}</span>
        </div>
      ))}
    </div>
  );
}

// liste : les achats retirés (`achatsRetires(P)`) ; `maintenant` pour les bancs.
export default function RetraitsJours({ liste, maintenant = null }) {
  const S = React.useMemo(() => statsRetraits(liste, { maintenant: maintenant == null ? Date.now() : maintenant }), [liste, maintenant]);
  const sources = SOURCES_STATS.filter((s) => S.parSource[s] > 0);
  const estLundi = S.lundi === S.auj;
  const cases = [
    { cle: 'auj', valeur: nombre(S.aujourdhui), libelle: tr('rj.auj'), attrs: { 'data-rj-case': 'auj', 'data-rj-n': String(S.aujourdhui) } },
    ...(estLundi ? [] : [{ cle: 'semaine', valeur: nombre(S.semaine), libelle: tr('rj.semaine'), attrs: { 'data-rj-case': 'semaine', 'data-rj-n': String(S.semaine) } }]),
    { cle: 'trente', valeur: nombre(S.trente), libelle: tr('rj.trente'), attrs: { 'data-rj-case': 'trente', 'data-rj-n': String(S.trente) } },
  ];
  return (
    <section className="n-rj" data-rj="" data-rj-auj={String(S.aujourdhui)} data-rj-semaine={String(S.semaine)} data-rj-trente={String(S.trente)}
      data-rj-sans-date={String(S.sansDate)} data-rj-total={String(S.total)} data-rj-sources={sources.map((s) => `${s}:${S.parSource[s]}`).join(',')}>
      <Lab attrs={{ 'data-rj-titre': '' }}>{tr('rj.titre')}</Lab>
      <DuoCases cases={cases} attrs={{ 'data-rj-cases': String(cases.length) }}/>
      {S.trente > 0 ? <BarresJours jours={S.jours} libelle={tr('rj.barres')}/> : <p className="n-rj-vide" data-rj-vide="">{tr('rj.aucun')}</p>}
      {sources.length > 1 ? <>
        <Lab>{tr('rj.parSource')}</Lab>
        <ListeChiffres attrs={{ 'data-rj-par-source': '' }} lignes={sources.map((s) => ({ cle: s, libelle: tr('rj.src.' + s), valeur: nombre(S.parSource[s]), attrs: { 'data-rj-source': s, 'data-rj-source-n': String(S.parSource[s]) } }))}/>
      </> : sources.length === 1 ? <p className="n-rj-note" data-rj-source-seule={sources[0]}>{tr('rj.seule.' + sources[0])}</p> : null}
      {S.sansDate > 0 ? <p className="n-rj-note" data-rj-note="sans-date" data-rj-sans-date-n={String(S.sansDate)}>{tr('rj.sansDate', { n: S.sansDate })}</p> : null}
      <div className="n-rj-pourquoi"><Pourquoi>{tr('rj.pourquoi')}</Pourquoi></div>
    </section>
  );
}
