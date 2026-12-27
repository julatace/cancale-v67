// ── « CE QUE L'IA A FAIT » (27 déc., Julien : « On doit voir tout ce que l'IA fait ») ─────────────────────────────────
// Un écran de l'app (`?tab=ia`) : chaque action, la plus récente d'abord — quoi, pour quel article, ce qu'elle a écrit, et la
// suite PROUVÉE (envoyé, mis dans la fiche). Un toucher déplie ce qu'elle a LU et chaque champ écrit. Règles : ./journalIa.js.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Page } from '../natif/index.js';
import { lireTout, askConfirm, enTeteSession } from '../App.jsx';
import { actionsIa, champsIa, comptesIa, etatIa, texteIa, FILTRES_IA } from './journalIa.js';
import { deposerJournalIa } from '../iaEnLigne.js';
import './journalIa.css';

const minuit = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const quand = (at) => { try { const d = new Date(Number(at)), h = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); return Number(at) >= minuit() ? h : d.toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }) + ' · ' + h; } catch (_) { return '—'; } };

async function lireJournal() {
  try { const l = await lireTout('id=eq.vrm_ia_journal&select=l:data->l,depuis:data->>depuis', { strict: true }); return Array.isArray(l) ? { l: (l[0] && l[0].l) || [], depuis: (l[0] && l[0].depuis) || '' } : null; } catch (_) { return null; }
}

function Action({ x, ouverte, basculer }) {
  const e = etatIa(x), t = texteIa(x), champs = champsIa(x), num = /^num:(.+)$/.exec(String(x.a || ''));
  return (
    <li className="ij-a" data-ij={x.s} data-ij-etat={e}>
      <button type="button" className="ij-t" aria-expanded={ouverte} onClick={basculer}>
        <span className="ij-h"><b>{tr('iaJ.s.' + x.s)}</b><time>{quand(x.i ? x.iAt || x.at : x.at)}</time></span>
        {x.q || x.t || num ? <span className="ij-q">{[x.q, x.t, num ? 'N° ' + num[1] : ''].filter(Boolean).join(' · ')}</span> : null}
        {t && !ouverte ? <span className="ij-m">{t}</span> : null}
        <span className="ij-e" data-e={e}>{tr('iaJ.i.' + e)}</span>
      </button>
      {ouverte ? (
        <div className="ij-d">
          {x.lu || x.ph ? <section><h4>{tr('iaJ.lu')}</h4>{x.ph ? <p>{tr('iaJ.photos', { n: x.ph })}</p> : null}{x.lu ? <p>{x.lu}</p> : null}</section> : null}
          {champs.length ? <section><h4>{tr('iaJ.ecrit')}</h4><dl>{champs.map((c) => <div key={c.cle + ':' + c.valeur}><dt>{tr('iaJ.c.' + c.cle)}</dt><dd>{c.valeur}</dd></div>)}</dl></section> : null}
          {x.p && !champs.some((c) => c.valeur === x.p) ? <section><h4>{tr('iaJ.parti')}</h4><p>{x.p}</p></section> : null}
          <small>{tr(x.m === 'chrome' ? 'iaJ.chrome' : 'iaJ.ligne')}</small>
        </div>
      ) : null}
    </li>
  );
}

export default function JournalIA() {
  const [j, setJ] = React.useState(undefined);
  const [f, setF] = React.useState('tout');
  const [ouverte, setOuverte] = React.useState('');
  const [vus, setVus] = React.useState(30);
  React.useEffect(() => {
    let vivant = true;
    const lire = () => { if (document.visibilityState !== 'hidden') lireJournal().then((r) => { if (vivant) setJ((av) => r || av || null); }); };
    lire(); const m = setInterval(lire, 60000); document.addEventListener('visibilitychange', lire);
    return () => { vivant = false; clearInterval(m); document.removeEventListener('visibilitychange', lire); };
  }, []);
  const effacer = async () => {
    if (!(await askConfirm({ title: tr('iaJ.effacer_t'), confirmLabel: tr('iaJ.effacer'), danger: true }))) return;
    try { const r = await deposerJournalIa({ effacer: true }, { entetes: enTeteSession }); if (r && r.ok === true) setJ({ l: [], depuis: new Date().toISOString() }); } catch (_) { /* rien n'est effacé, la liste reste */ }
  };
  const tous = j ? j.l : [], c = comptesIa(tous, minuit()), L = actionsIa(tous, f);
  return (
    <Page titre={tr('iaJ.titre')} attrs={{ 'data-ecran-ia': '', 'data-ij-lu': j === undefined ? 'lecture' : j ? 'lu' : 'passu' }}>
      <div className="ij">
        <div className="ij-n"><div><small>{tr('iaJ.aujourdhui')}</small><b>{j ? c.jour : '—'}</b></div><div><small>{tr('iaJ.envoyes')}</small><b>{j ? c.envoyes : '—'}</b></div><div><small>{tr('iaJ.tout')}</small><b>{j ? c.total : '—'}</b></div></div>
        <div className="ij-f" role="group" aria-label={tr('iaJ.titre')}>
          {Object.keys(FILTRES_IA).map((k) => <button key={k} type="button" aria-pressed={f === k} data-ij-filtre={k} onClick={() => { setF(k); setVus(30); }}>{tr(k === 'tout' ? 'iaJ.tout' : 'iaJ.f.' + k)}{j ? <i>{actionsIa(tous, k).length}</i> : null}</button>)}
        </div>
        {j === null ? <p className="ij-v" role="status">{tr('iaJ.passu')}</p> : j && !L.length ? <p className="ij-v" data-ij-vide="">{tr('iaJ.vide')}</p> : null}
        {L.length ? <ol className="ij-l">{L.slice(0, vus).map((x) => { const k = [x.at, x.s, x.a || '', x.q || ''].join(':'); return <Action key={k} x={x} ouverte={ouverte === k} basculer={() => setOuverte(ouverte === k ? '' : k)}/>; })}</ol> : null}
        {L.length > vus ? <button type="button" className="ij-b" onClick={() => setVus(vus + 30)}>{tr('iaJ.plus')}</button> : null}
        {j && j.depuis ? <footer className="ij-p"><span>{tr('iaJ.depuis', { d: new Date(j.depuis).toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }) })}</span>{tous.length ? <button type="button" className="ij-b" data-ij-effacer="" onClick={effacer}>{tr('iaJ.effacer')}</button> : null}</footer> : null}
      </div>
    </Page>
  );
}
