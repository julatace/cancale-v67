// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  PROGRAMMER LA PUBLICATION (22 déc. 2026, lot publication-programmee) — la règle : src/serie/programme.js.
//  · ProgrammerVue : SON jour (7 tuiles), SON heure de début, s'il veut SA plage (fin), SON espacement (au hasard entre deux
//    durées, ou fixe), l'aperçu de CHAQUE heure de départ avant de toucher « Programmer » (rien n'est écrit avant) ;
//  · FileProgrammee : la file des publications programmées, relue (ouverture, retour sur l'onglet, signal de l'extension,
//    toutes les 30 s), chaque entrée avec son heure et son état ; « Annuler » et « Maintenant » tant que rien n'est parti ;
//    plage passée ⇒ « Continuer » (au même rythme) ou annuler.
//  Design : tuiles + diode 6 px (aucune pilule), un seul bouton plein (celui de la feuille), aucun vert ni orange (CLAUDE.md §7).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Glyphe, Interrupteur } from '../natif/index.js';
import { tr, localeCourante } from '../i18n/index.js';
import { planifier, PROG_DEFAUT, PROG_ECART_MIN, PROG_ECART_MAX, tachesProgrammees } from './programme.js';

// Un tirage REPRODUCTIBLE (l'aperçu = ce qui sera écrit ; « Autres heures » change la graine).
export function tirage(graine) { let a = (Number(graine) >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const deux = (n) => String(n).padStart(2, '0');
const jourDe = (maintenant, k) => { const d = new Date(maintenant); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + k); return d; };
const aHeure = (jour, hhmm) => { const [h, m] = String(hhmm || '').split(':').map(Number); if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN; const d = new Date(jour); d.setHours(h, m, 0, 0); return d.getTime(); };
// Le premier quart d'heure à au moins 10 min devant soi.
export function heureParDefaut(maintenant) { const d = new Date(maintenant + 10 * 60000); const m = Math.ceil(d.getMinutes() / 15) * 15; d.setMinutes(m, 0, 0); return { jour: Math.round((jourDe(d.getTime(), 0) - jourDe(maintenant, 0)) / 86400000), hhmm: deux(d.getHours()) + ':' + deux(d.getMinutes()) }; }
export function heureCourte(ms, maintenant) {
  const d = new Date(ms); const h = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
  const k = Math.round((jourDe(ms, 0) - jourDe(maintenant, 0)) / 86400000);
  if (k === 0) return h;
  if (k === 1) return tr('se.prog.demainA', { h });
  return d.toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric' }) + ' · ' + h;
}

// ── LE FORMULAIRE ──
// `n` : articles à programmer ; `titres` : leurs titres (aperçu) ; `compte` : le nom du compte ; `onPlan(plan | null)` : le plan à écrire.
export function ProgrammerVue({ n, titres = [], compte = '', maintenant, onPlan }) {
  const dft = React.useMemo(() => heureParDefaut(maintenant), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [jour, setJour] = React.useState(dft.jour);
  const [debut, setDebut] = React.useState(dft.hhmm);
  const [plage, setPlage] = React.useState(false);
  const [fin, setFin] = React.useState(() => { const [h, m] = dft.hhmm.split(':').map(Number); return deux(Math.min(23, h + 3)) + ':' + deux(m); });
  const [esp, setEsp] = React.useState(PROG_DEFAUT);
  const [graine, setGraine] = React.useState(() => Math.floor(Math.random() * 1e9));
  const j0 = jourDe(maintenant, jour);
  const tDebut = aHeure(j0, debut);
  let tFin = plage ? aHeure(j0, fin) : 0; if (plage && Number.isFinite(tFin) && tFin <= tDebut) tFin += 86400000;   // 22 h → 1 h : le lendemain
  const plan = React.useMemo(() => planifier({ n, debut: tDebut, fin: tFin, espacement: esp, maintenant, rnd: tirage(graine) }), [n, tDebut, tFin, esp, maintenant, graine]);
  React.useEffect(() => { onPlan(plan.ok ? { ...plan, fin: tFin } : null); }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps
  const borne = (v) => Math.max(PROG_ECART_MIN, Math.min(PROG_ECART_MAX, Math.round(Number(v) || PROG_ECART_MIN)));
  const jours = Array.from({ length: 7 }, (_, k) => k);
  const nomJour = (k) => (k === 0 ? tr('se.prog.aujourdhui') : k === 1 ? tr('se.prog.demain') : jourDe(maintenant, k).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric' }));
  return (
    <div className="se-corps se-prog-form" data-se-programmer={String(n)}>
      <p className="se-compte" data-se-prog-compte={compte}>{tr('se.prog.compte', { c: compte || '—' })}</p>
      <section className="se-carte" aria-labelledby="se-prog-quand">
        <b id="se-prog-quand" className="se-carte-titre">{tr('se.prog.quand')}</b>
        <div className="se-tuiles" role="radiogroup" aria-label={tr('se.prog.jour')}>
          {jours.map((k) => <button key={k} type="button" role="radio" aria-checked={jour === k} className={'se-tuile' + (jour === k ? ' is-choisi' : '')} onClick={() => setJour(k)} data-se-prog-jour={k}>{nomJour(k)}</button>)}
        </div>
        <label className="se-ligne se-heure"><span className="se-ligne-txt"><b>{tr('se.prog.debut')}</b></span>
          <input type="time" className="se-saisie" value={debut} onChange={(e) => setDebut(e.target.value)} data-se-prog-debut="" aria-label={tr('se.prog.debut')}/></label>
        <div className="se-ligne"><span className="se-ligne-txt"><b>{tr('se.prog.plage')}</b><small>{tr('se.prog.plageSous')}</small></span>
          <Interrupteur element="bouton" actif={plage} onChange={(v) => setPlage(!!v)} libelle={tr('se.prog.plage')} attrs={{ 'data-se-prog-plage': plage ? 'on' : 'off' }}/></div>
        {plage ? <label className="se-ligne se-heure"><span className="se-ligne-txt"><b>{tr('se.prog.fin')}</b></span>
          <input type="time" className="se-saisie" value={fin} onChange={(e) => setFin(e.target.value)} data-se-prog-fin="" aria-label={tr('se.prog.fin')}/></label> : null}
      </section>
      <section className="se-carte" aria-labelledby="se-prog-esp">
        <b id="se-prog-esp" className="se-carte-titre">{tr('se.prog.espacement')}</b>
        <div className="se-tuiles is-deux" role="radiogroup" aria-label={tr('se.prog.espacement')}>
          {['hasard', 'fixe'].map((m) => <button key={m} type="button" role="radio" aria-checked={esp.mode === m} className={'se-tuile' + (esp.mode === m ? ' is-choisi' : '')}
            onClick={() => setEsp((e) => ({ mode: m, min: e.min, max: m === 'hasard' ? Math.max(e.min, e.max) : e.min }))} data-se-prog-mode={m}>{tr('se.prog.mode.' + m)}</button>)}
        </div>
        {esp.mode === 'hasard' ? <div className="se-ligne se-minutes">
          <span>{tr('se.prog.entre')}</span>
          <input type="number" inputMode="numeric" min={PROG_ECART_MIN} max={PROG_ECART_MAX} className="se-saisie is-court" value={esp.min} onChange={(e) => { const v = borne(e.target.value); setEsp((x) => ({ ...x, min: v, max: Math.max(v, x.max) })); }} data-se-prog-min="" aria-label={tr('se.prog.minLib')}/>
          <span>{tr('se.prog.et')}</span>
          <input type="number" inputMode="numeric" min={PROG_ECART_MIN} max={PROG_ECART_MAX} className="se-saisie is-court" value={esp.max} onChange={(e) => { const v = borne(e.target.value); setEsp((x) => ({ ...x, max: Math.max(v, x.min) })); }} data-se-prog-max="" aria-label={tr('se.prog.maxLib')}/>
          <span>{tr('se.prog.min')}</span></div>
          : <div className="se-ligne se-minutes"><span>{tr('se.prog.toutesLes')}</span>
          <input type="number" inputMode="numeric" min={PROG_ECART_MIN} max={PROG_ECART_MAX} className="se-saisie is-court" value={esp.min} onChange={(e) => { const v = borne(e.target.value); setEsp({ mode: 'fixe', min: v, max: v }); }} data-se-prog-min="" aria-label={tr('se.prog.fixeLib')}/>
          <span>{tr('se.prog.min')}</span></div>}
      </section>
      <section className="se-carte" aria-labelledby="se-prog-apercu" data-se-prog-plan={plan.ok ? 'ok' : plan.raison}>
        <div className="se-ligne"><b id="se-prog-apercu" className="se-carte-titre se-flex">{tr('se.prog.apercu')}</b>
          {plan.ok && esp.mode === 'hasard' ? <button type="button" className="se-retirage" onClick={() => setGraine((g) => g + 1)} data-se-prog-retirer=""><Glyphe nom="sync" taille={16}/><span>{tr('se.prog.retirer')}</span></button> : null}</div>
        {plan.ok ? <ol className="se-plan" data-se-prog-heures={plan.heures.length}>
          {plan.heures.map((h, i) => <li key={i} className="se-plan-l" data-se-prog-h={h}><span className="se-plan-h">{heureCourte(h, maintenant)}</span><span className="se-plan-t">{titres[i] || tr('se.articleN', { n: i + 1 })}</span></li>)}
        </ol> : <p className="se-raison" role="status" data-se-prog-raison={plan.raison}>{tr('se.prog.raison.' + plan.raison, { n: plan.tient || 0 })}</p>}
        <p className="se-note">{tr('se.prog.note')}</p>
      </section>
    </div>);
}

// ── LA FILE PROGRAMMÉE ──
// `taches` : les tâches de la file (undefined en cours · null pas su · objet) ; `titreDe(job)` ; `id` : une programmation (vide = toutes).
export function FileProgrammee({ taches, id = '', maintenant, titreDe, onAnnuler, onMaintenant, onContinuer, occupe = '' }) {
  if (taches === undefined) return <p className="se-note" data-se-file-lue="encours">{tr('se.prog.lecture')}</p>;
  if (taches === null) return <p className="se-raison" role="status" data-se-file-lue="non">{tr('se.prog.pasLue')}</p>;
  const l = tachesProgrammees(taches, maintenant, id);
  const plage = l.filter((x) => x.etat === 'plage');
  const restent = l.filter((x) => ['programmee', 'attend', 'plage'].includes(x.etat)).length;
  return (
    <div className="se-corps" data-se-file={String(l.length)} data-se-file-restent={String(restent)}>
      {plage.length ? <div className="se-carte" data-se-plage-passee={String(plage.length)}>
        <p className="se-ligne-txt"><b>{tr('se.prog.plagePassee', { n: plage.length })}</b><small>{tr('se.prog.plagePasseeSous')}</small></p>
        <div className="se-actions">
          <button type="button" className="se-action is-fort" disabled={!!occupe} onClick={() => onContinuer(plage.map((x) => x.cle))} data-se-continuer=""><Glyphe nom="play" taille={16}/><span>{tr('se.prog.continuer')}</span></button>
          <button type="button" className="se-action" disabled={!!occupe} onClick={() => onAnnuler(plage.map((x) => x.cle))} data-se-annuler-plage=""><Glyphe nom="close" taille={16}/><span>{tr('se.prog.toutAnnuler')}</span></button>
        </div></div> : null}
      {!l.length ? <p className="se-note" data-se-file-vide="">{tr('se.prog.vide')}</p> : null}
      <ol className="se-file">
        {l.map((x) => {
          const libre = ['programmee', 'attend', 'plage'].includes(x.etat);
          return (
            <li key={x.cle} className={'se-file-l is-' + x.etat} data-se-file-l={x.cle} data-se-file-etat={x.etat}>
              <span className="se-file-h">{heureCourte(Number(x.job.prog.a), maintenant)}</span>
              <span className="se-file-txt"><b>{titreDe(x.job)}</b><span className={'se-etat is-p-' + x.etat}>{tr('se.prog.etat.' + x.etat)}</span></span>
              {libre ? <span className="se-file-gestes">
                {x.etat !== 'attend' ? <button type="button" className="se-rond" disabled={!!occupe} onClick={() => onMaintenant([x.cle])} aria-label={tr('se.prog.maintenantLib', { n: x.job.numero })} data-se-maintenant={x.cle}><Glyphe nom="send" taille={16}/></button> : null}
                <button type="button" className="se-rond" disabled={!!occupe} onClick={() => onAnnuler([x.cle])} aria-label={tr('se.prog.annulerLib', { n: x.job.numero })} data-se-annuler={x.cle}><Glyphe nom="close" taille={16}/></button>
              </span> : null}
            </li>);
        })}
      </ol>
    </div>);
}
