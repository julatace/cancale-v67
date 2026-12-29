// ── src/graphes/ChoixDates.jsx — (29 déc., v18-stats — Julien : « chaque carte ouvre un choix de dates, du … au … ») ──
// Le choix de dates des Statistiques et de l'Argent : les raccourcis (7 j, 30 j, ce mois, le mois dernier, cette année, l'année
// dernière, tout) et « du … au … » sur un calendrier — deux mois à l'ordinateur, une feuille au téléphone. Un jour touché pose « du »,
// le second pose « au » (dans l'ordre ou pas) ; « Appliquer » rend la plage (src/graphes/calculs.js `plageEntre`). Les chiffres de la
// carte se refont sur cette plage, par les MÊMES règles (bornesG). Échap, le retour et le fond ferment ; tout se fait au clavier.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, date as dateLoc } from '../i18n/index.js';
import { FermeAuRetourUi } from '../ui/retour.jsx';
import * as K from './calculs.js';

const J = 864e5;
const minuit = (t, k = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime(); };
const jourCourt = (t) => dateLoc(t, { day: 'numeric', month: 'short', year: 'numeric' });
// La phrase d'une plage : « du 1 déc. 2026 au 15 déc. 2026 » (`a` exclu : le dernier jour est la veille de `a`).
export const nomPlage = (P) => (P && P.type === 'plage' ? tr('gx.dates.duAu', { de: jourCourt(P.de), a: jourCourt(P.a - J) }) : '');

function Mois({ an, mois, j1, j2, survol, now, choisir, setSurvol }) {
  const premier = new Date(an, mois, 1), decal = (premier.getDay() + 6) % 7, nJ = new Date(an, mois + 1, 0).getDate();
  const bas = j1 != null ? Math.min(j1, j2 != null ? j2 : survol != null ? survol : j1) : null, haut = j1 != null ? Math.max(j1, j2 != null ? j2 : survol != null ? survol : j1) : null;
  const jours = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((_, k) => dateLoc(new Date(2024, 0, 1 + k), { weekday: 'narrow' }));
  const cases = [];
  for (let k = 0; k < decal; k++) cases.push(<span key={'v' + k} className="gx-dates-vide" aria-hidden="true"/>);
  for (let d = 1; d <= nJ; d++) {
    const t = new Date(an, mois, d).getTime(), dans = bas != null && t >= bas && t <= haut, bout = t === j1 || t === j2, futur = t > now;
    cases.push(<button key={t} type="button" className={'gx-dates-jour' + (dans ? ' is-dans' : '') + (bout ? ' is-bout' : '') + (t === minuit(now) ? ' is-auj' : '')} disabled={futur}
      aria-pressed={bout ? 'true' : 'false'} aria-label={jourCourt(t)} data-gx-jour={`${an}-${String(mois + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`}
      onClick={() => choisir(t)} onMouseEnter={() => setSurvol(t)} onFocus={() => setSurvol(t)}>{d}</button>);
  }
  return (
    <div className="gx-dates-mois">
      <b className="gx-dates-titre">{dateLoc(premier, { month: 'long', year: 'numeric' })}</b>
      <div className="gx-dates-grille" role="group" aria-label={dateLoc(premier, { month: 'long', year: 'numeric' })}>
        {jours.map((j, k) => <span key={'t' + k} className="gx-dates-sem" aria-hidden="true">{j}</span>)}
        {cases}
      </div>
    </div>
  );
}

export default function ChoixDates({ P, now, large, onChoisir, onFermer }) {
  const plage = P && P.type === 'plage' ? P : null;
  const [j1, setJ1] = React.useState(plage ? plage.de : null), [j2, setJ2] = React.useState(plage ? minuit(plage.a - J) : null), [survol, setSurvol] = React.useState(null);
  const d0 = new Date(plage ? plage.a - J : now);
  const [vue, setVue] = React.useState({ an: d0.getFullYear(), mois: d0.getMonth() - (large ? 1 : 0) });
  const boite = React.useRef(null);
  React.useEffect(() => { const b = boite.current; const e = b && b.querySelector('[data-gx-raccourci]'); if (e) e.focus(); }, []);
  React.useEffect(() => { const f = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onFermer(); } }; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); }, [onFermer]);
  const choisir = (t) => { if (j1 == null || j2 != null) { setJ1(t); setJ2(null); } else setJ2(t); };
  const decaler = (s) => setVue((v) => { const d = new Date(v.an, v.mois + s, 1); return { an: d.getFullYear(), mois: d.getMonth() }; });
  const mois = large ? [0, 1] : [0];
  const pret = j1 != null && j2 != null, voulu = pret ? K.plageEntre(j1, j2) : null;
  return createPortal(
    <div className="gx gx-dates-fond" data-gx-dates-feuille={large ? 'calendrier' : 'feuille'} onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <FermeAuRetourUi fermer={onFermer}/>
      <div className={'gx-dates' + (large ? ' is-large' : ' is-feuille')} role="dialog" aria-modal="true" aria-label={tr('gx.dates.titre')} ref={boite}>
        <div className="gx-dates-tete"><b>{tr('gx.dates.titre')}</b><button type="button" className="gx-outil" aria-label={tr('gx.dates.fermer')} onClick={onFermer} data-gx-dates-fermer="">×</button></div>
        <div className="gx-dates-raccourcis" role="group" aria-label={tr('gx.dates.raccourcis')}>
          {K.RACCOURCIS_DATES.map((k) => { const q = K.plageDe(k, now), pris = q && P && (q.type === 'tout' ? P.type === 'tout' : P.type === 'plage' && P.de === q.de && P.a === q.a);
            return <button key={k} type="button" className="gx-choix" aria-pressed={pris ? 'true' : 'false'} data-gx-raccourci={k} onClick={() => onChoisir(q)}>{tr('gx.dates.r.' + k)}</button>; })}
        </div>
        <p className="gx-dates-plage" aria-live="polite" data-gx-dates-plage="">{j1 == null ? tr('gx.dates.aide') : j2 == null ? tr('gx.dates.du', { de: jourCourt(j1) }) : nomPlage(voulu)}</p>
        <div className="gx-dates-nav">
          <button type="button" className="gx-fleche" onClick={() => decaler(-1)} aria-label={tr('gx.avant')} data-gx-dates-aller="-1"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
          <div className="gx-dates-mois-l">{mois.map((k) => { const d = new Date(vue.an, vue.mois + k, 1); return <Mois key={k} an={d.getFullYear()} mois={d.getMonth()} j1={j1} j2={j2} survol={survol} now={now} choisir={choisir} setSurvol={setSurvol}/>; })}</div>
          <button type="button" className="gx-fleche" onClick={() => decaler(1)} aria-label={tr('gx.apres')} data-gx-dates-aller="1" disabled={new Date(vue.an, vue.mois + mois.length, 1).getTime() > now}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
        </div>
        <div className="gx-dates-pied">
          <button type="button" className="gx-choix" onClick={onFermer}>{tr('gx.dates.annuler')}</button>
          <button type="button" className="gx-choix gx-dates-ok" disabled={!pret} onClick={() => onChoisir(voulu)} data-gx-dates-ok="">{tr('gx.dates.appliquer')}</button>
        </div>
      </div>
    </div>, document.body);
}
