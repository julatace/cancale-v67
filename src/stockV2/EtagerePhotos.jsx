// ── src/stockV2/EtagerePhotos.jsx — L'ÉTAGÈRE EN PHOTOS, AU TÉLÉPHONE (26 déc. 2026) ──────────────────────────────────────────
// Julien veut la voir en premier : quatre articles par ligne, la photo, SON N° dessus, SA case dessous. Un meuble à la fois
// (pastilles) ; toucher un article ouvre sa fiche, une case libre y range, « Voir le meuble » le montre de face (StockV4, 17b/17c).
// Une VUE : les cases et les N° viennent de `s.caseInfo` ; aucun N° n'est écrit ni deviné ici (§5).
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { cx } from '../natif/outils.js';
import { VignetteV4 } from '../natif/v4.jsx';
import { Pilule, RangeePilules } from '../natif/v3.jsx';
import { libelleCase, dimsMeuble, estPortant } from './casesV4.js';
import { caseUtilisable } from '../stockPlaces.js';

const PETIT = 24;      // jusque-là, un meuble se montre entier, cases libres comprises
const VUS = 16;        // quatre lignes, puis « Voir les N autres »
const PAS = 40;

// Deux meubles du même nom : leur lettre (celle de leurs cases) les distingue.
export const nomMeuble = (meubles, m, lettres) => (meubles.filter((x) => x.name === m.name).length > 1 ? lettres.get(String(m.id)) + ' · ' : '') + String(m.name || '—');

export function placesDuMeuble(s, m, lettre) {
  const { cols, rows } = dimsMeuble(m); const L = [];
  const petit = cols * rows <= PETIT;
  for (let i = 0; i < cols * rows; i++) {
    const o = s.caseInfo(m.id, i); const arts = o ? (o.articles || [o]) : [];
    const adr = libelleCase(lettre, i);
    if (arts.length) arts.forEach((a, j) => L.push({ cle: m.id + ':' + i + ':' + j, i, adr, a }));
    else if (petit && caseUtilisable(m, i)) L.push({ cle: m.id + ':' + i, i, adr, a: null });
  }
  return L;
}

export function EtagerePhotos({ s, lettres, ouvrirMeuble, ouvrirFiche, Forme }) {
  // Le premier meuble qui contient quelque chose ; un N° en double (§5) l'emporte : il doit se voir sans chercher.
  const parMeuble = React.useMemo(() => s.meubles.map((m) => ({ m, id: String(m.id), L: placesDuMeuble(s, m, lettres.get(String(m.id))) })), [s, lettres]);
  const defaut = parMeuble.find((x) => x.L.some((p) => p.a && p.a.double)) || parMeuble.find((x) => x.L.some((p) => p.a)) || parMeuble[0];
  const [choix, setChoix] = React.useState('');
  const [max, setMax] = React.useState(VUS);
  const g = parMeuble.find((x) => x.id === choix) || defaut;
  if (!g) return null;
  // Un article en double au-delà des premières lignes est montré quand même.
  const vus = g.L.filter((p, k) => k < max || (p.a && p.a.double));
  const reste = g.L.length - vus.length;
  const nom = (m) => nomMeuble(s.meubles, m, lettres);
  return (
    <section className="ro-ep" data-ro-etagere={g.id} data-ro-etagere-n={String(g.L.filter((p) => p.a).length)} data-v4st-type={estPortant(g.m) ? 'portant' : 'etagere'} aria-label={nom(g.m)}>
      <div className="ro-ep-tete">
        {s.meubles.length > 1 ? (
          <RangeePilules defile libelle={tr('sm.seg.meubles')} className="ro-ep-meubles">
            {s.meubles.map((m) => <Pilule key={m.id} actif={String(m.id) === g.id} onClick={() => { setChoix(String(m.id)); setMax(VUS); }} attrs={{ 'data-ro-ep-meuble': String(m.id) }}>{nom(m)}</Pilule>)}
          </RangeePilules>) : <h2 className="ro-titre">{nom(g.m)}</h2>}
        <button type="button" className="ro-ep-face" onClick={() => ouvrirMeuble(g.id)} data-v4st-ouvrir={g.id} aria-label={tr('v4st.ouvrir', { nom: nom(g.m) })}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></button>
      </div>
      {vus.length ? <div className="ro-ep-grille">
        {vus.map((p) => { const a = p.a, dbl = !!(a && a.double); const f = a ? s.ficheDe(a.cle) : null; const photo = (f && f.photo) || (a && a.photo) || '';
          return (
            <button key={p.cle} type="button" className={cx('ro-ep-place', !a && 'is-libre', dbl && 'is-doublon')} data-v4st-case={p.adr} data-v4st-i={String(p.i)} data-v4st-etat={a ? 'pleine' : 'libre'} data-v4st-nums={a ? String(a.num) : undefined} data-v4st-n={a ? '1' : '0'} data-v4st-doublon={dbl ? '' : undefined}
              onClick={() => (a ? (dbl ? ouvrirMeuble(g.id, p.i) : ouvrirFiche(a.cle, g.m.id, p.i)) : s.toucherPlaceLibre(g.m.id, p.i))}
              aria-label={[p.adr, a ? tr('v4st.numero', { num: String(a.num) }) : tr('v4st.libre'), dbl ? tr('sm.case.double') : '', f && f.title].filter(Boolean).join(' · ')}>
              <span className="ro-ep-photo" aria-hidden="true">{a ? (photo ? <VignetteV4 src={photo} alt=""/> : <Forme cle={a.cle} pendue={estPortant(g.m)}/>) : null}{a ? <b className="ro-ep-num">{String(a.num)}</b> : null}</span>
              <span className="ro-ep-case" aria-hidden="true">{p.adr}</span>
            </button>); })}
      </div> : <p className="ro-ep-vide">{tr('ro.stock.vide')}</p>}
      {reste > 0 ? <button type="button" className="ro-suite" onClick={() => setMax((n) => n + PAS)} data-ro-ep-suite={String(reste)}>{tr('ro.voirAutres', { n: nombre(reste) })}</button> : null}
    </section>
  );
}
