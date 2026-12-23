// ════════════════════════════════════════════════════════════════════════════
//  LE CLASSEMENT ET LES ANALYSES D'UN GROUPE (1er déc. 2026, migration 051)
//  Podium (rangs 1-3), liste classée (fenêtrée par 50), non classés avec LEUR raison,
//  courbe de progression (deux membres + la médiane du groupe), analyses par marque et
//  par modèle (agrégées par la base, ≥ 3 vendeurs). Les règles : ./groupesPro.js.
//  Couleurs des données (skill dataviz, validées par son script, clair ET sombre) :
//  deux teintes seulement — bleu ardoise et sarcelle — jamais orange, ambre ni violet ;
//  le vert n'est pas une couleur de série. La médiane : le gris du texte, en tirets.
//  Toute courbe a sa légende, des étiquettes directes et une vue en tableau.
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { tr, monnaie, nombre } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import Pourquoi from '../composants/PourquoiReplie.jsx';
import { periodeDe, clesCourbe, classer, podium, pointsCourbe, debutCle, bornesAnalyses } from './groupesPro.js';
import { libelleMois, lundiDe } from './accompagnement.js';

const PAS_SU = '—';
export const formatValeur = (m, v) => {
  if (v == null || !Number.isFinite(v)) return PAS_SU;
  if (m === 'ventes') return nombre(v);
  if (m === 'vitesse') return tr('gp.jours', { n: v < 10 ? Math.round(v * 10) / 10 : Math.round(v) });
  return monnaie(v, 'EUR', { maximumFractionDigits: 0 });
};
// Les initiales : la 1re lettre (ou le 1er chiffre) des deux premiers mots — « Membre 1931 » ⇒ « M1 », « Bruno » ⇒ « BR ».
export const initiales = (nom) => {
  const mots = String(nom || '').trim().split(/[\s\-—–_.]+/).map((m) => Array.from(m).filter((c) => /[\p{L}\p{N}]/u.test(c))).filter((m) => m.length);
  const t = mots.length >= 2 ? mots[0][0] + mots[1][0] : mots.length ? mots[0].slice(0, 2).join('') : '';
  return t.toLocaleUpperCase() || '·';
};
export function Pastille({ nom, moi = false }) { return <span className={'gp-pastille' + (moi ? ' moi' : '')} aria-hidden="true">{initiales(nom)}</span>; }

function Segments({ valeur, options, onChange, libelle, data }) {
  return <div className="gp-segments" role="radiogroup" aria-label={libelle} {...data}>
    {options.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={valeur === k} className={'gp-seg' + (valeur === k ? ' pris' : '')} onClick={() => onChange(k)} data-gp-seg={k}>{t}</button>)}
  </div>;
}

// ── LE PODIUM ────────────────────────────────────────────────────────────────
function Podium({ marches, metrique }) {
  if (!marches.length) return null;
  // L'ordre visuel classique : 2 · 1 · 3 (le 1er au centre) ; l'ordre de lecture reste 1, 2, 3.
  const ordre = [marches[1], marches[0], marches[2]].filter(Boolean);
  return <ol className="gp-podium" aria-label={tr('gp.cl.podium')} data-gp-podium={marches.map((x) => x.id).join(',')}>
    {ordre.map((x) => <li key={x.id} className={'gp-marche r' + Math.min(x.rang, 3) + (x.moi ? ' moi' : '')} style={{ order: x === marches[0] ? 2 : x === marches[1] ? 1 : 3 }}
      data-gp-marche={x.rang} data-gp-valeur={String(x.valeur)}>
      <Pastille nom={x.nom} moi={x.moi} />
      <b className="gp-marche-nom">{x.nom}{x.moi ? <span className="gp-toi"> · {tr('gp.toi')}</span> : null}</b>
      <span className="gp-marche-valeur">{x.partiel ? <span className="gp-aumoins" title={tr('gp.cl.auMoinsAide')}>{tr('ta17.auMoins')}</span> : null}{formatValeur(metrique, x.valeur)}</span>
      <span className="gp-socle" aria-hidden="true"><span className="gp-plaque">{x.rang}</span></span>
      <span className="gp-sr">{tr('gp.cl.rangSr', { rang: x.rang })}</span>
    </li>)}
  </ol>;
}

// ── LA COURBE DE PROGRESSION (SVG, mesurée, survol + tableau) ────────────────
const SERIES = ['var(--gp-serie-1)', 'var(--gp-serie-2)'];
const libCle = (k) => { if (/^\d{4}-W\d{2}$/.test(k)) { const l = lundiDe(k); return l ? `${l.getUTCDate()}/${l.getUTCMonth() + 1}` : k; } return /^\d{4}-\d{2}$/.test(k) ? libelleMois(k).replace(/ \d{4}$/, '') : k; };
export function Courbe({ cles, series, mediane, metrique, titre, data }) {
  useLangue();
  const boite = useRef(null);
  const [l, setL] = useState(640), [survol, setSurvol] = useState(null), [tableau, setTableau] = useState(false);
  useLayoutEffect(() => {
    const el = boite.current; if (!el) return undefined;
    const f = () => setL(Math.max(260, Math.round(el.getBoundingClientRect().width)));
    f(); if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  const H = 220, G = 44, D = 56, Hh = 12, B = 28;
  const toutes = [...series.flatMap((s) => s.points.map((p) => p.v)), ...(mediane || []).map((p) => p.v)].filter((v) => v != null && Number.isFinite(v));
  const max = Math.max(1, ...toutes);
  const pas = (() => { const brut = max / 4; const p = Math.pow(10, Math.floor(Math.log10(brut))); const m = brut / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; })();
  const haut = pas * 4;
  const x = (i) => G + (cles.length <= 1 ? 0 : (i * (l - G - D)) / (cles.length - 1));
  const y = (v) => Hh + (H - Hh - B) * (1 - v / haut);
  const chemin = (pts) => { let d = '', ouvert = false; pts.forEach((p, i) => { if (p.v == null) { ouvert = false; return; } d += (ouvert ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); ouvert = true; }); return d; };
  const fmt = (v) => formatValeur(metrique, v);
  const sortir = () => setSurvol(null);
  const bouger = (e) => {
    const r = e.currentTarget.getBoundingClientRect(); const px = e.clientX - r.left;
    let i = Math.round(((px - G) / Math.max(1, l - G - D)) * (cles.length - 1)); i = Math.max(0, Math.min(cles.length - 1, i)); setSurvol(i);
  };
  const derniere = (pts) => { for (let i = pts.length - 1; i >= 0; i--) if (pts[i].v != null) return i; return -1; };
  const vide = toutes.length === 0;
  return <figure className="gp-courbe" {...data}>
    <figcaption className="gp-courbe-tete">
      <b>{titre}</b>
      <ul className="gp-legende" aria-label={tr('gp.cl.legende')}>
        {series.map((s, i) => <li key={s.id}><span className="gp-legende-trait" style={{ background: SERIES[i] }} aria-hidden="true" />{s.nom}</li>)}
        {mediane && <li><span className="gp-legende-trait tirets" aria-hidden="true" />{tr('gp.cl.mediane')}</li>}
      </ul>
    </figcaption>
    <div ref={boite} className="gp-courbe-zone">
      {vide ? <p className="gp-aide gp-courbe-vide">{tr('gp.cl.courbeVide')}</p> :
      <svg width={l} height={H} role="img" aria-label={tr('gp.cl.courbeAria', { titre })} onPointerMove={bouger} onPointerLeave={sortir} onPointerDown={bouger} data-gp-courbe-max={haut}>
        {[0, 1, 2, 3, 4].map((k) => <g key={k}><line x1={G} x2={l - D} y1={y(k * pas)} y2={y(k * pas)} className="gp-grille" />
          <text x={G - 8} y={y(k * pas)} dy="0.32em" textAnchor="end" className="gp-axe">{metrique === 'ca' ? nombre(k * pas) : nombre(k * pas)}</text></g>)}
        {cles.map((k, i) => ((cles.length - 1 - i) % (l < 520 && cles.length > 6 ? 3 : cles.length > 8 ? 2 : 1) === 0) && <text key={k} x={x(i)} y={H - 8} textAnchor="middle" className="gp-axe">{libCle(k)}</text>)}
        {mediane && <path d={chemin(mediane)} className="gp-ligne-mediane" />}
        {series.map((s, i) => <path key={s.id} d={chemin(s.points)} className="gp-ligne" style={{ stroke: SERIES[i] }} data-gp-serie={s.id} />)}
        {series.map((s, i) => { const j = derniere(s.points); return j < 0 ? null : <g key={'f' + s.id}>
          <circle cx={x(j)} cy={y(s.points[j].v)} r="4" className="gp-point" style={{ fill: SERIES[i] }} />
          <text x={x(j) + 8} y={y(s.points[j].v)} dy="0.32em" className="gp-etiquette">{fmt(s.points[j].v)}</text></g>; })}
        {survol != null && <g className="gp-reticule"><line x1={x(survol)} x2={x(survol)} y1={Hh} y2={H - B} />
          {series.map((s, i) => s.points[survol] && s.points[survol].v != null ? <circle key={s.id} cx={x(survol)} cy={y(s.points[survol].v)} r="5" className="gp-point" style={{ fill: SERIES[i] }} /> : null)}</g>}
      </svg>}
      {survol != null && !vide && <div className="gp-bulle" role="status" style={{ left: Math.min(Math.max(x(survol) - 80, 0), l - 170) }}>
        <b>{libCle(cles[survol])}</b>
        {series.map((s, i) => <span key={s.id}><i style={{ background: SERIES[i] }} aria-hidden="true" />{s.nom} · {fmt(s.points[survol] ? s.points[survol].v : null)}</span>)}
        {mediane && <span><i className="tirets" aria-hidden="true" />{tr('gp.cl.mediane')} · {fmt(mediane[survol] ? mediane[survol].v : null)}</span>}
      </div>}
    </div>
    <button type="button" className="gp-btn gp-btn-3 gp-petit" onClick={() => setTableau((t) => !t)} aria-expanded={tableau} data-gp-tableau-ouvrir>{tableau ? tr('gp.cl.masquerTableau') : tr('gp.cl.voirTableau')}</button>
    {tableau && <div className="gp-tableau-defile"><table className="gp-tableau" data-gp-tableau>
      <thead><tr><th scope="col">{tr('gp.cl.periode')}</th>{series.map((s) => <th key={s.id} scope="col">{s.nom}</th>)}{mediane && <th scope="col">{tr('gp.cl.mediane')}</th>}</tr></thead>
      <tbody>{cles.map((k, i) => <tr key={k}><th scope="row">{libCle(k)}</th>{series.map((s) => <td key={s.id} data-gp-cellule={s.id + ':' + k}>{fmt(s.points[i] ? s.points[i].v : null)}</td>)}
        {mediane && <td>{fmt(mediane[i] ? mediane[i].v : null)}</td>}</tr>)}</tbody>
    </table></div>}
  </figure>;
}

// ── LE CLASSEMENT D'UN GROUPE ────────────────────────────────────────────────
const LOT = 50;
export function ClassementGroupe({ api, groupe, role, maintenant: mFixe }) {
  useLangue();
  const [periode, setPeriode] = useState('mois'), [metrique, setMetrique] = useState('ventes');
  const [lu, setLu] = useState(undefined), [msg, setMsg] = useState(''), [n, setN] = useState(LOT);
  const [a, setA] = useState(null), [b, setB] = useState(null), [courbes, setCourbes] = useState(undefined);
  const maintenant = mFixe || Date.now();
  const P = useMemo(() => periodeDe(periode, maintenant), [periode]);
  useEffect(() => {
    let vivant = true; setLu(undefined); setN(LOT);
    api({ action: 'pro-classement', groupe, cle: P.cle }).then((r) => { if (!vivant) return; if (r.ok) setLu(r.classement); else { setLu(null); setMsg(r.message || tr('gp.pasSu')); } });
    return () => { vivant = false; };
  }, [groupe, P.cle]);
  const C = useMemo(() => (lu ? classer(lu.lignes, metrique, P, maintenant) : null), [lu, metrique, P]);
  const marches = useMemo(() => podium(C), [C]);
  const moi = C ? C.classes.find((x) => x.moi) : null;
  // Les deux courbes : par défaut le 1er et toi (ou le 2e) — l'entité garde SA couleur.
  const choixA = a || (C && C.classes[0] ? C.classes[0].id : null);
  const choixB = b || (moi && moi.id !== choixA ? moi.id : C && C.classes[1] ? C.classes[1].id : null);
  const cles = useMemo(() => clesCourbe(periode, maintenant), [periode]);
  const metC = metrique === 'ca' ? 'ca' : 'ventes';
  useEffect(() => {
    if (!C) return undefined;
    let vivant = true; setCourbes(undefined);
    const ids = [choixA, choixB].filter(Boolean);
    api({ action: 'pro-courbes', groupe, cles, membres: ids }).then((r) => { if (vivant) setCourbes(r.ok ? r.courbes : null); });
    return () => { vivant = false; };
  }, [C && C.classes.length, choixA, choixB, cles.join()]);

  if (lu === undefined) return <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')} data-gp-classement="charge"><span /><span /><span /></div>;
  if (lu === null) return <p className="gp-erreur gp-erreur-bloc" role="alert" data-gp-classement="pas-su">{msg}</p>;
  // L'entité garde SA couleur : l'ordre est celui des deux choix (A puis B), jamais celui de la réponse.
  const ordreIds = [choixA, choixB];
  const series = courbes ? courbes.series.slice().sort((p, q) => ordreIds.indexOf(p.id) - ordreIds.indexOf(q.id))
    .map((s) => ({ id: s.id, nom: s.moi ? tr('gp.toi') : s.nom, points: pointsCourbe(s, cles, metC, debutCle) })) : [];
  const med = courbes && courbes.mediane ? cles.map((cle, i) => ({ cle, v: courbes.mediane[i] ? (metC === 'ca' ? courbes.mediane[i][1] / 100 : courbes.mediane[i][0]) : null })) : null;
  const visibles = C.classes.slice(3, n);
  const ligne = (x) => <li key={x.id} className={x.moi ? 'moi' : ''} data-gp-rang={x.rang} data-gp-ligne={x.id} data-gp-valeur={String(x.valeur)}>
    <span className="gp-rang">{x.rang}</span><Pastille nom={x.nom} moi={x.moi} />
    <span className="gp-ligne-nom"><b>{x.nom}</b>{x.moi ? <span className="gp-toi">{tr('gp.toi')}</span> : x.role === 'coach' ? <span className="gp-puce-role coach">{tr('gp.role.coach')}</span> : null}
      {x.couverture && metrique === 'benefice' && x.couverture.sur != null && x.couverture.connues < x.couverture.sur ? <small data-gp-couverture>{tr('gp.cl.surVentes', { n: x.couverture.connues, sur: x.couverture.sur })}</small> : null}
      {x.couverture && metrique === 'vitesse' ? <small>{tr('gp.cl.ventesDatees', { n: x.couverture.connues })}</small> : null}</span>
    <span className="gp-ligne-valeur">{x.partiel ? <span className="gp-aumoins" title={tr('gp.cl.auMoinsAide')}>{tr('ta17.auMoins')}</span> : null}{formatValeur(metrique, x.valeur)}</span>
  </li>;
  const options = C.classes.slice(0, 100);
  return <div className="gp-classement" data-gp-classement="lu" data-gp-metrique={metrique} data-gp-periode={periode}>
    <div className="gp-filtres">
      <Segments libelle={tr('gp.cl.periode')} valeur={periode} onChange={setPeriode} options={[['semaine', tr('gp.cl.p.semaine')], ['mois', tr('gp.cl.p.mois')], ['annee', tr('gp.cl.p.annee')]]} data={{ 'data-gp-periodes': '' }} />
      <Segments libelle={tr('gp.cl.metrique')} valeur={metrique} onChange={setMetrique} options={[['ventes', tr('gp.cl.m.ventes')], ['ca', tr('gp.cl.m.ca')], ['benefice', tr('gp.cl.m.benefice')], ['vitesse', tr('gp.cl.m.vitesse')]]} data={{ 'data-gp-metriques': '' }} />
    </div>
    <p className="gp-couverture" data-gp-couv={`${C.classes.length}/${lu.membres}/${lu.partagent}`}>
      {tr('gp.cl.couverture', { n: C.classes.length, membres: lu.membres, partagent: lu.partagent })}
      <Pourquoi>{tr(role === 'membre' ? 'gp.cl.pourquoiMembre' : 'gp.cl.pourquoiEquipe')} {tr('gp.cl.pourquoi.' + metrique)}</Pourquoi>
    </p>
    {C.classes.length === 0 ? <div className="gp-vide-bloc" data-gp-classement-vide><b>{tr('gp.cl.videT')}</b><p>{tr(role === 'membre' ? 'gp.cl.videMembre' : 'gp.cl.videEquipe')}</p></div> : <>
      <Podium marches={marches} metrique={metrique} />
      {(() => { const n1 = C.classes.filter((x) => x.rang === 1).length; return n1 > 1 ? <p className="gp-aide gp-ex-aequo" data-gp-ex-aequo={n1}>{tr('gp.cl.exAequo', { n: n1 })}</p> : null; })()}
      {moi && moi.rang > 3 && n <= C.classes.indexOf(moi) && <ul className="gp-liste-classee gp-moi-epingle" aria-label={tr('gp.cl.taPlace')}>{ligne(moi)}</ul>}
      {visibles.length > 0 && <ol className="gp-liste-classee" aria-label={tr('gp.cl.liste')} start={4} data-gp-liste={visibles.length}>{visibles.map(ligne)}</ol>}
      {C.classes.length > n && <button type="button" className="gp-btn gp-btn-2 gp-btn-large" onClick={() => setN((k) => k + LOT)} data-gp-plus>{tr('gp.cl.voirPlus', { n: Math.min(LOT, C.classes.length - n), reste: C.classes.length - n })}</button>}
    </>}
    {C.horsClasse.length > 0 && <details className="gp-repli" data-gp-hors={C.horsClasse.length}>
      <summary>{tr('gp.cl.horsClasse', { n: C.horsClasse.length })}</summary>
      <ul className="gp-liste-classee">{C.horsClasse.slice(0, 200).map((x) => <li key={x.id} data-gp-hors-ligne={x.id} data-gp-raison={x.raison}>
        <span className="gp-rang" aria-hidden="true" /><Pastille nom={x.nom} moi={x.moi} /><span className="gp-ligne-nom"><b>{x.nom}</b><small>{tr('gp.cl.raison.' + x.raison)}</small></span><span className="gp-ligne-valeur">{PAS_SU}</span></li>)}</ul>
    </details>}
    {C.classes.length > 0 && <section className="gp-section" aria-labelledby="gp-prog-t">
      <div className="gp-section-tete"><h3 id="gp-prog-t">{tr('gp.cl.progression')}</h3>
        <div className="gp-comparer">
          <label><span className="gp-sr">{tr('gp.cl.serieA')}</span><select value={choixA || ''} onChange={(e) => setA(e.target.value)} data-gp-choix-a>{options.map((x) => <option key={x.id} value={x.id}>{x.rang}. {x.moi ? tr('gp.toi') : x.nom}</option>)}</select></label>
          <span aria-hidden="true">·</span>
          <label><span className="gp-sr">{tr('gp.cl.serieB')}</span><select value={choixB || ''} onChange={(e) => setB(e.target.value)} data-gp-choix-b>{options.map((x) => <option key={x.id} value={x.id}>{x.rang}. {x.moi ? tr('gp.toi') : x.nom}</option>)}</select></label>
        </div></div>
      {courbes === undefined ? <div className="gp-squelette gp-squelette-courbe" role="status" aria-label={tr('gp.lecture')}><span /></div>
        : courbes === null ? <p className="gp-erreur gp-erreur-bloc" role="alert">{tr('gp.pasSu')}</p>
        : <Courbe cles={cles} series={series} mediane={med} metrique={metC} titre={tr(metC === 'ca' ? 'gp.cl.courbeCa' : 'gp.cl.courbeVentes', { pas: tr(periode === 'annee' ? 'gp.cl.parMois' : 'gp.cl.parSemaine') })} data={{ 'data-gp-courbe': metC }} />}
      {metrique === 'benefice' || metrique === 'vitesse' ? <p className="gp-aide">{tr('gp.cl.courbeNote')}</p> : null}
    </section>}
  </div>;
}

// ── LES ANALYSES PAR MARQUE ET PAR MODÈLE ────────────────────────────────────
const TRIS_AN = ['ventes', 'prix', 'delai'];
export function AnalysesGroupe({ api, groupe, maintenant: mFixe }) {
  useLangue();
  const [axe, setAxe] = useState('marque'), [fenetre, setFenetre] = useState('90'), [tri, setTri] = useState('ventes');
  const [lu, setLu] = useState(undefined), [msg, setMsg] = useState('');
  const maintenant = mFixe || Date.now();
  useEffect(() => {
    let vivant = true; setLu(undefined);
    const B = bornesAnalyses(fenetre, maintenant);
    api({ action: 'pro-analyses', groupe, axe, debut: B.debut, fin: B.fin }).then((r) => { if (!vivant) return; if (r.ok) setLu(r.analyses); else { setLu(null); setMsg(r.message || tr('gp.pasSu')); } });
    return () => { vivant = false; };
  }, [groupe, axe, fenetre]);
  const lignes = useMemo(() => {
    if (!lu) return [];
    const l = lu.lignes.slice();
    const v = (x) => (tri === 'prix' ? x.prix : tri === 'delai' ? x.delai : x.ventes);
    return l.sort((p, q) => {
      const a = v(p), b = v(q);
      if (a == null && b == null) return q.ventes - p.ventes; if (a == null) return 1; if (b == null) return -1;
      return (tri === 'delai' ? a - b : b - a) || q.ventes - p.ventes;
    });
  }, [lu, tri]);
  if (lu === undefined) return <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')} data-gp-analyses="charge"><span /><span /><span /></div>;
  if (lu === null) return <p className="gp-erreur gp-erreur-bloc" role="alert" data-gp-analyses="pas-su">{msg}</p>;
  const maxV = Math.max(1, ...lu.lignes.map((x) => x.ventes));
  const maxP = Math.max(1, ...lu.lignes.map((x) => x.p75 || x.prix || 0));
  return <div className="gp-analyses" data-gp-analyses="lu" data-gp-axe={axe}>
    <div className="gp-filtres">
      <Segments libelle={tr('gp.an.axe')} valeur={axe} onChange={setAxe} options={[['marque', tr('gp.an.marques')], ['modele', tr('gp.an.modeles')]]} />
      <Segments libelle={tr('gp.an.fenetre')} valeur={fenetre} onChange={setFenetre} options={[['30', tr('gp.an.f30')], ['90', tr('gp.an.f90')], ['365', tr('gp.an.f365')]]} />
    </div>
    <p className="gp-couverture" data-gp-an-couv={`${lu.contributeurs}/${lu.membres}/${lu.ventes}/${lu.masquees}/${lu.sans}`}>
      {tr('gp.an.couverture', { n: lu.contributeurs, membres: lu.membres, ventes: lu.ventes })}
      {lu.masquees > 0 ? ' · ' + tr('gp.an.masquees', { n: lu.masquees }) : ''}{lu.sans > 0 ? ' · ' + tr(axe === 'modele' ? 'gp.an.sansModele' : 'gp.an.sansMarque', { n: lu.sans }) : ''}
      <Pourquoi>{tr('gp.an.pourquoi')}</Pourquoi>
    </p>
    {lignes.length === 0 ? <div className="gp-vide-bloc" data-gp-analyses-vide><b>{tr('gp.an.videT')}</b><p>{tr('gp.an.vide')}</p></div>
      : <div className="gp-tableau-defile"><table className="gp-tableau gp-tableau-an" data-gp-an-table={lignes.length}>
        <caption className="gp-sr">{tr(axe === 'modele' ? 'gp.an.captionModeles' : 'gp.an.captionMarques')}</caption>
        <thead><tr>
          <th scope="col">{tr(axe === 'modele' ? 'gp.an.modele' : 'gp.an.marque')}</th>
          {TRIS_AN.map((k) => <th key={k} scope="col" className="gp-th-tri" aria-sort={tri === k ? (k === 'delai' ? 'ascending' : 'descending') : 'none'}>
            <button type="button" className="gp-tri" onClick={() => setTri(k)} data-gp-tri={k}>{tr('gp.an.col.' + k)}{tri === k ? <span aria-hidden="true"> {k === 'delai' ? '↑' : '↓'}</span> : null}</button></th>)}
          <th scope="col" className="gp-num">{tr('gp.an.col.vendeurs')}</th>
        </tr></thead>
        <tbody>{lignes.map((x) => <tr key={x.cle} data-gp-an-ligne={x.cle} data-gp-an-prix={x.prix} data-gp-an-delai={x.delai == null ? '' : x.delai} data-gp-an-ventes={x.ventes}>
          <th scope="row"><span className="gp-an-nom">{x.nom}</span></th>
          <td><span className="gp-barre-cellule"><span className="gp-barre" style={{ '--p': x.ventes / maxV }} aria-hidden="true" /><span className="gp-num">{nombre(x.ventes)}</span></span></td>
          <td><span className="gp-prix-cellule"><span className="gp-num">{monnaie(x.prix / 100, 'EUR', { maximumFractionDigits: 0 })}</span>
            <span className="gp-intervalle" aria-hidden="true" style={{ '--a': (x.p25 || 0) / maxP, '--b': (x.p75 || 0) / maxP, '--m': (x.prix || 0) / maxP }}><span /></span>
            <small>{tr('gp.an.intervalle', { a: monnaie((x.p25 || 0) / 100, 'EUR', { maximumFractionDigits: 0 }), b: monnaie((x.p75 || 0) / 100, 'EUR', { maximumFractionDigits: 0 }) })}</small></span></td>
          <td className="gp-num">{x.delai == null ? <span title={tr('gp.an.delaiPeu')}>{PAS_SU}</span> : formatValeur('vitesse', x.delai / 10)}</td>
          <td className="gp-num">{nombre(x.vendeurs)}</td>
        </tr>)}</tbody>
      </table></div>}
  </div>;
}
