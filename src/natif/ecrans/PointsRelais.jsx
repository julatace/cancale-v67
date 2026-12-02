// ════════════════════════════════════════════════════════════════════════════
//  ACHATS → POINTS RELAIS (et Statistiques → Transporteurs) — 1er déc. 2026, lot achats-suivi-complet
//  Julien : « le pourcentage de colis qui arrivent là-bas, le nombre de colis par point relais, le temps qu'ils mettent à
//  arriver… des statistiques. Fais des choses bien et carrées. »
//  AUCUNE règle ici : le modèle vient de src/statsPointsRelais.js (points par IDENTITÉ — identifiant du transporteur ou
//  adresse lue, jamais le nom seul). Deux graphiques (skill dataviz) : une liste classée en barres (une série, une teinte,
//  le nombre et la part écrits à droite, l'échelle commune au plus gros point) et la répartition des temps d'acheminement
//  (une série). Chaque barre dit sa valeur au survol et au lecteur d'écran ; un tableau caché sert de vue « table ».
//  Chaque nombre porte `data-pr-*` (le banc lit les nombres, jamais un libellé).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { Carte, Segmente } from '../index.js';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { nomDuTransporteur } from '../../transporteursVisuels.js';
import { statsPointsRelais, lienCartePoint } from '../../statsPointsRelais.js';
import { reunirPubTransp } from '../../statsTransporteurs.js';
import './stats.css';

const PERIODES = { j30: 30, j90: 90, tout: null };
const lire = (k, ok, d) => { try { const v = localStorage.getItem(k); return ok.includes(v) ? v : d; } catch (_) { return d; } };
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* rien */ } };
const apple = () => { try { return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent || ''); } catch (_) { return false; } };

// La publication des achats par transporteur (l'écran Achats l'écrit sur cet appareil, de CE compte VRM). null = pas su.
export function lirePubAchats(owner) {
  const lireCle = (cle) => { try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
  return reunirPubTransp('achats', lireCle).L;
}
export function usePubAchats(owner) {
  const [L, setL] = React.useState(() => lirePubAchats(owner));
  React.useEffect(() => {
    // La publication passe par `save` (src/App.jsx), qui écrit l'appareil APRÈS un court délai : le signal arrive avant
    // l'écriture. On relit tout de suite, puis une fois l'écriture faite.
    let minuteurs = [];
    const lireMaintenant = () => setL(lirePubAchats(owner));
    const relire = () => { lireMaintenant(); minuteurs.forEach(clearTimeout); minuteurs = [400, 1500].map((ms) => setTimeout(lireMaintenant, ms)); };
    relire(); window.addEventListener('vrm:stats-transporteurs', relire); window.addEventListener('storage', relire);
    return () => { minuteurs.forEach(clearTimeout); window.removeEventListener('vrm:stats-transporteurs', relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  return L;
}

const j = (v) => (v == null ? '—' : tr('pr.jours', { j: nombre(v) }));
const p = (v) => (v == null ? '—' : tr('pr.pct', { p: nombre(v) }));
const titrePoint = (x) => x.nom || x.rue || tr('pr.sansNom');
const ville = (x) => [x.cp, x.ville].filter(Boolean).join(' ');

function Duree({ d, cle }) {
  return (
    <span className="n-pr-duree" data-pr-duree={cle} data-pr-mediane={d.mediane == null ? '' : String(d.mediane)} data-pr-moyenne={d.moyenne == null ? '' : String(d.moyenne)} data-pr-n={String(d.n)}>
      <b>{j(d.mediane)}</b>
      <small>{d.mediane == null ? tr('pr.peu', { n: nombre(d.n) }) : tr('pr.moyenneSur', { j: nombre(d.moyenne), n: nombre(d.n) })}</small>
    </span>
  );
}

// `enTete` : false sous la rangée « Points relais » d'Achats (qui porte déjà le titre) — la ligne de couverture reste, en tête.
export default function PointsRelais({ lignes, depuisStats = false, enTete = true }) {
  const [per, setPer] = React.useState(() => lire('vrm_pr_periode', Object.keys(PERIODES), 'j90'));
  const [tra, setTra] = React.useState('tous');
  const [cpt, setCpt] = React.useState('tous');
  const [ouvert, setOuvert] = React.useState(null);
  const [tout, setTout] = React.useState(false);
  const S = React.useMemo(() => {
    try {
      const jrs = PERIODES[per];
      const a = Date.now() + 1;
      return statsPointsRelais({ lignes, de: jrs == null ? null : a - jrs * 86400000, a: jrs == null ? null : a, transporteur: tra, compte: cpt });
    } catch (_) { return null; }
  }, [lignes, per, tra, cpt]);
  const titre = tr('pr.titre');
  if (!S) {
    const dit = lignes === undefined ? tr('v2.jour.lecture') : tr('pr.passu');
    return <Carte className="n-pr" titre={enTete ? titre : ''} sousTitre={enTete ? dit : ''} attrs={{ 'data-pr': lignes === undefined ? 'encours' : 'passu' }}>{enTete ? null : <p className="n-pr-note">{dit}</p>}</Carte>;
  }
  const max = S.points.reduce((m, x) => Math.max(m, x.n), 0) || 1;
  const vus = tout ? S.points : S.points.slice(0, 10);
  const maxR = S.repartition.reduce((m, x) => Math.max(m, x.n), 0) || 1;
  const sous = [tr('pr.sous', { n: nombre(S.total), k: nombre(S.points.length) }), S.partiel ? tr('pr.partiel', { n: S.pasLu }) : ''].filter(Boolean).join(' · ');
  return (
    <Carte className="n-pr" titre={enTete ? titre : ''} sousTitre={enTete ? sous : ''}
      attrs={{ 'data-pr': 'lu', 'data-pr-total': String(S.total), 'data-pr-pas-lu': String(S.pasLu), 'data-pr-points': String(S.points.length), 'data-pr-depuis-stats': depuisStats ? '1' : undefined }}>
      {enTete ? null : <p className="n-pr-note n-pr-couverture" data-pr-couverture="">{sous}</p>}
      <div className="n-pr-filtres" data-pr-filtres="">
        <Segmente libelle={tr('pr.filtre.periode')} valeur={per} onChange={(v) => { setPer(v); garder('vrm_pr_periode', v); }}
          options={[{ cle: 'j30', libelle: tr('pr.p.30') }, { cle: 'j90', libelle: tr('pr.p.90') }, { cle: 'tout', libelle: tr('pr.p.tout') }]}/>
        {S.transporteurs.length > 1 || tra !== 'tous' ? (
          <label className="n-pr-choix"><span>{tr('pr.filtre.transporteur')}</span>
            <select value={tra} onChange={(e) => setTra(e.target.value)} data-pr-filtre="transporteur">
              <option value="tous">{tr('pr.tous')}</option>
              {S.transporteurs.map((t) => <option key={t} value={t}>{nomDuTransporteur(t) || t}</option>)}
            </select></label>) : null}
        {S.comptes.length > 1 || cpt !== 'tous' ? (
          <label className="n-pr-choix"><span>{tr('pr.filtre.compte')}</span>
            <select value={cpt} onChange={(e) => setCpt(e.target.value)} data-pr-filtre="compte">
              <option value="tous">{tr('pr.tous')}</option>
              {S.comptes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>) : null}
      </div>
      {!S.total ? <p className="n-pr-vide" data-pr-vide="">{tr('pr.vide')}</p> : <>
        <div className="n-pr-chiffres" data-pr-chiffres="">
          <span className="n-pr-chiffre"><small>{tr('pr.acheminement')}</small><Duree d={S.acheminement} cle="tous-ach"/></span>
          <span className="n-pr-chiffre"><small>{tr('pr.retrait')}</small><Duree d={S.retrait} cle="tous-ret"/></span>
          <span className="n-pr-chiffre" data-pr-non-retires={String(S.nonRetires)}><small>{tr('pr.nonRetires')}</small><b>{nombre(S.nonRetires)}</b>
            <small>{tr('pr.surColis', { n: nombre(S.total) })}</small></span>
        </div>
        <h3 className="n-pr-sous-titre">{tr('pr.classement')}</h3>
        <ol className="n-pr-liste" data-pr-liste="">
          {vus.map((x) => {
            const lien = lienCartePoint(x, { apple: apple() });
            const ouv = ouvert === x.cle;
            return (
              <li key={x.cle} className="n-pr-point" data-pr-point={x.cle} data-pr-n={String(x.n)} data-pr-part={x.part == null ? '' : String(x.part)} data-pr-nr={String(x.nonRetires)}>
                <button type="button" className="n-pr-rang" aria-expanded={ouv} onClick={() => setOuvert(ouv ? null : x.cle)}
                  title={tr('pr.bulle', { n: nombre(x.n), p: p(x.part) })}>
                  <span className="n-pr-logos" aria-hidden="true">{x.transporteurs.slice(0, 2).map((t) => <LogoTransporteur key={t} cle={t} taille={20}/>)}</span>
                  <span className="n-pr-quoi"><span className="n-pr-nom">{titrePoint(x)}</span><span className="n-pr-ville">{[x.nom ? x.rue : '', ville(x)].filter(Boolean).join(', ')}</span></span>
                  <span className="n-pr-barre" aria-hidden="true"><span className="n-pr-plein" style={{ width: `${Math.max(2, (x.n / max) * 100)}%` }}/></span>
                  <span className="n-pr-val"><b>{nombre(x.n)}</b><small>{p(x.part)}</small></span>
                </button>
                {ouv ? (
                  <div className="n-pr-detail" data-pr-detail={x.cle}>
                    <span className="n-pr-chiffre"><small>{tr('pr.acheminement')}</small><Duree d={x.acheminement} cle="ach"/></span>
                    <span className="n-pr-chiffre"><small>{tr('pr.retrait')}</small><Duree d={x.retrait} cle="ret"/></span>
                    <span className="n-pr-chiffre"><small>{tr('pr.nonRetires')}</small><b>{nombre(x.nonRetires)}</b><small>{p(x.partNonRetires)}</small></span>
                    {lien ? <a className="n-pr-carte" href={lien} target="_blank" rel="noreferrer" data-pr-carte={x.cle}>{tr('pr.carte')} ↗</a> : null}
                  </div>) : null}
              </li>
            );
          })}
        </ol>
        {S.points.length > 10 ? <button type="button" className="n-pr-plus" data-pr-tout="" onClick={() => setTout((v) => !v)}>{tout ? tr('pr.moins') : tr('pr.voirTout', { n: nombre(S.points.length) })}</button> : null}
        <h3 className="n-pr-sous-titre">{tr('pr.repartition')}</h3>
        <div className="n-pr-histo" data-pr-histo={S.repartition.map((c) => c.n).join(',')} role="img" aria-label={tr('pr.repartitionAria', { n: nombre(S.mesures) })}>
          {S.repartition.map((c) => {
            const lib = c.a == null ? tr('pr.classeOuverte', { de: nombre(c.de) }) : tr('pr.classe', { de: nombre(c.de), a: nombre(c.a) });
            return (
              <span key={c.de} className="n-pr-col" title={tr('pr.bulleClasse', { n: nombre(c.n), c: lib })}>
                <span className="n-pr-col-zone"><span className="n-pr-col-plein" style={{ height: `${c.n ? Math.max(4, (c.n / maxR) * 100) : 0}%` }}/></span>
                <span className="n-pr-col-n">{c.n === maxR && c.n ? nombre(c.n) : ''}</span>
                <span className="n-pr-col-lib">{lib}</span>
              </span>);
          })}
        </div>
        <p className="n-pr-note">{tr('pr.mesures', { n: nombre(S.mesures), t: nombre(S.total) })}</p>
        <table className="n-pr-table-sr">
          <caption>{tr('pr.repartition')}</caption>
          <tbody>{S.repartition.map((c) => <tr key={c.de}><th scope="row">{c.a == null ? tr('pr.classeOuverte', { de: nombre(c.de) }) : tr('pr.classe', { de: nombre(c.de), a: nombre(c.a) })}</th><td>{nombre(c.n)}</td></tr>)}</tbody>
        </table>
      </>}
    </Carte>
  );
}

// (2 déc.) La section lue depuis la publication de CE compte VRM (Achats → Points relais, chargée à la demande).
export function PointsRelaisPublies({ owner = null, enTete = true }) {
  const L = usePubAchats(owner);
  return <PointsRelais lignes={L} enTete={enTete}/>;
}
