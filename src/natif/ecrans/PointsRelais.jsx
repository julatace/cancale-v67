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
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Carte, Segmente } from '../index.js';
import { LogoTransporteur } from '../../PastilleTransporteur.jsx';
import { nomDuTransporteur } from '../../transporteursVisuels.js';
import { statsPointsRelais, lienCartePoint, SEMAINES_COURBE } from '../../statsPointsRelais.js';
import { reunirPubTransp } from '../../statsTransporteurs.js';
import './stats.css';

const PERIODES = { j30: 30, j90: 90, tout: 120 };   // (16 déc.) « 4 mois » est 4 mois (120 j), comme son libellé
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
const nomTr = (t) => nomDuTransporteur(t) || (t === 'autre' ? tr('pr.trAutre') : t);
const titrePoint = (x) => x.nom || x.rue || tr('pr.sansNom');
const ville = (x) => [x.cp, x.ville].filter(Boolean).join(' ');

function Duree({ d, cle }) {
  return (
    <span className="n-pr-duree" data-pr-duree={cle} data-pr-mediane={d.mediane == null ? '' : String(d.mediane)} data-pr-moyenne={d.moyenne == null ? '' : String(d.moyenne)} data-pr-n={String(d.n)}>
      <b>{j(d.mediane)}</b>
      <small>{d.mediane == null ? tr('pr.peu', { n: d.n }) : tr('pr.moyenneSur', { j: nombre(d.moyenne), n: nombre(d.n) })}</small>
    </span>
  );
}

// (16 déc., Julien : « une répartition en camembert ») LE DONUT : les colis de la période par point, les 5 plus utilisés puis
// « Autres », les colis sans point lu à part (le cercle = TOUS les colis : la part écrite est la même que dans la liste). Midi,
// sens des aiguilles ; un écart de la couleur de la carte entre deux parts ; des crans d'ARDOISE (stats.css `--pr-d*`, validés au
// contraste par le skill dataviz, clair et sombre) — rangés par usage, l'identité est portée par la légende (nom, nombre, %).
const R_EXT = 56, R_INT = 36, C0 = 60;
const pt = (r, ang) => [C0 + r * Math.sin(ang), C0 - r * Math.cos(ang)];
function arc(a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
  const g = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = pt(R_EXT, a0), [x1, y1] = pt(R_EXT, a1), [x2, y2] = pt(R_INT, a1), [x3, y3] = pt(R_INT, a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R_EXT} ${R_EXT} 0 ${g} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${R_INT} ${R_INT} 0 ${g} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
const nomPart = (d, S) => (d.cle === 'autres' ? tr('pr.donut.autres', { n: d.k }) : d.cle === 'pas-lu' ? tr('pr.donut.pasLu') : titrePoint(S.points.find((x) => x.cle === d.cle) || {}));
function Donut({ S, choisi, choisir }) {
  if (!S.points.length) {
    return <div className="n-pr-donut n-pr-donut-vide" data-pr-donut="aucun"><b aria-hidden="true">—</b><p>{tr('pr.donut.aucun')}</p></div>;
  }
  let a = 0;
  const parts = S.donut.map((d, i) => { const a0 = a; a += (d.n / S.total) * Math.PI * 2; return { ...d, i, a0, a1: a }; });
  return (
    <div className="n-pr-donut" data-a-choix={choisi && S.donut.some((d) => d.cle === choisi) ? "" : undefined} data-pr-donut={S.donut.map((d) => `${d.cle}:${d.n}`).join(',')}>
      <svg className="n-pr-donut-svg" viewBox="0 0 120 120" role="img" aria-label={tr('pr.donut.aria', { n: nombre(S.total), k: nombre(S.points.length) })}>
        <defs><pattern id="n-pr-hachure" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" className="n-pr-hachure-fond"/><rect width="1.6" height="4" className="n-pr-hachure-trait"/></pattern></defs>
        {parts.map((d) => (
          <path key={d.cle} d={arc(d.a0, d.a1)} data-pr-part={d.cle} data-pr-part-n={String(d.n)} data-choisi={choisi === d.cle ? '' : undefined}
            className={`n-pr-part ${d.cle === 'autres' ? 'n-pr-part-autres' : d.cle === 'pas-lu' ? 'n-pr-part-paslu' : `n-pr-part-${d.i}`}`}
            onClick={() => choisir(d.cle)}><title>{`${nomPart(d, S)} · ${tr('pr.bulle', { n: nombre(d.n), p: p(d.part) })}`}</title></path>))}
        <text x="60" y="58" textAnchor="middle" className="n-pr-donut-total" data-pr-donut-total={String(S.total)}>{nombre(S.total)}</text>
        <text x="60" y="73" textAnchor="middle" className="n-pr-donut-unite">{tr('pr.donut.colis', { n: S.total })}</text>
      </svg>
      <ul className="n-pr-legende" data-pr-legende="">
        {parts.map((d) => (
          <li key={d.cle}>
            <button type="button" className="n-pr-leg" data-pr-leg={d.cle} aria-pressed={choisi === d.cle} onClick={() => choisir(d.cle)}>
              <span className={`n-pr-pastille ${d.cle === 'autres' ? 'n-pr-part-autres' : d.cle === 'pas-lu' ? 'n-pr-part-paslu' : `n-pr-part-${d.i}`}`} aria-hidden="true"/>
              <span className="n-pr-leg-nom">{nomPart(d, S)}</span>
              <b>{nombre(d.n)}</b><small>{p(d.part)}</small>
            </button>
          </li>))}
      </ul>
    </div>
  );
}
// La petite courbe d'un point : ses colis par semaine sur 4 mois (date de SA commande), une série, l'encre secondaire.
function Courbe({ v, cle }) {
  const max = Math.max(1, ...v);
  const w = 4, ecart = 2, h = 22;
  return (
    <svg className="n-pr-courbe" viewBox={`0 0 ${v.length * (w + ecart)} ${h}`} width={v.length * (w + ecart)} height={h} role="img" data-pr-courbe={v.join(',')}
      aria-label={tr('pr.courbeAria', { n: nombre(v.reduce((t, x) => t + x, 0)), s: SEMAINES_COURBE })}>
      {v.map((n, i) => <rect key={i} x={i * (w + ecart)} y={n ? h - Math.max(2, (n / max) * h) : h - 1} width={w} height={n ? Math.max(2, (n / max) * h) : 1} rx="1" className={n ? 'n-pr-courbe-plein' : 'n-pr-courbe-vide'}/>)}
      <title>{tr('pr.courbeAria', { n: nombre(v.reduce((t, x) => t + x, 0)), s: SEMAINES_COURBE })}</title>
    </svg>
  );
}
function Tendance({ t }) {
  const cases = [['j30', 'pr.p.30'], ['j90', 'pr.p.90'], ['m4', 'pr.p.tout']];
  return (
    <span className="n-pr-chiffre n-pr-tendance" data-pr-tendance={t.sens || ''}>
      <small>{tr('pr.tendance')}{t.sens ? ` · ${tr(`pr.sens.${t.sens}`)}` : ''}</small>
      <span className="n-pr-tend-cases">
        {cases.map(([k, l]) => <span key={k} data-pr-tend={k} data-pr-tend-n={String(t[k].n)} data-pr-tend-part={t[k].part == null ? '' : String(t[k].part)}><b>{nombre(t[k].n)}</b><small>{tr(l)} · {p(t[k].part)}</small></span>)}
      </span>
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
  const [choisi, setChoisi] = React.useState(null);
  const liste = React.useRef(null);
  // Toucher une part ou une ligne de la légende : le point est mis en avant DANS la liste (ouvert, amené à l'écran) ;
  // « Autres » ouvre toute la liste ; « sans point lu » n'a pas de ligne. Retoucher la même part l'éteint.
  const choisir = (cle) => {
    if (choisi === cle) { setChoisi(null); return; }
    setChoisi(cle);
    if (cle === 'autres') { setTout(true); return; }
    if (cle === 'pas-lu') return;
    setOuvert(cle);
    setTimeout(() => { try { const el = liste.current && [...liste.current.querySelectorAll('[data-pr-point]')].find((x) => x.getAttribute('data-pr-point') === cle); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 0);
  };
  const S = React.useMemo(() => {
    try {
      const jrs = PERIODES[per];
      const a = Date.now() + 1;
      return statsPointsRelais({ lignes, de: jrs == null ? null : a - jrs * 86400000, a: jrs == null ? null : a, transporteur: tra, compte: cpt });
    } catch (_) { return null; }
  }, [lignes, per, tra, cpt]);
  const titre = tr('pr.titre');
  if (!S) {
    // (16 déc.) Sous la rangée d'Achats (`enTete` false), « Ouvre Achats pour compter tes colis » était absurde : on Y EST, la
    // publication arrive à la lecture des achats. Rien tant qu'elle n'est pas là ; la phrase reste pour Statistiques.
    if (!enTete) return null;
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
              {S.transporteurs.map((t) => <option key={t} value={t}>{nomTr(t)}</option>)}
            </select></label>) : null}
        {S.comptes.length > 1 || cpt !== 'tous' ? (
          <label className="n-pr-choix"><span>{tr('pr.filtre.compte')}</span>
            <select value={cpt} onChange={(e) => setCpt(e.target.value)} data-pr-filtre="compte">
              <option value="tous">{tr('pr.tous')}</option>
              {S.comptes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>) : null}
      </div>
      {!S.total ? <p className="n-pr-vide" data-pr-vide="">{tr('pr.vide')}</p> : <>
        <Donut S={S} choisi={choisi} choisir={choisir}/>
        <div className="n-pr-chiffres" data-pr-chiffres="">
          <span className="n-pr-chiffre"><small>{tr('pr.acheminement')}</small><Duree d={S.acheminement} cle="tous-ach"/></span>
          <span className="n-pr-chiffre"><small>{tr('pr.retrait')}</small><Duree d={S.retrait} cle="tous-ret"/></span>
          <span className="n-pr-chiffre" data-pr-non-retires={String(S.nonRetires)}><small>{tr('pr.nonRetires')}</small><b>{nombre(S.nonRetires)}</b>
            <small>{tr('pr.surColis', { n: nombre(S.total) })}</small></span>
        </div>
        <h3 className="n-pr-sous-titre">{tr('pr.classement')}</h3>
        {S.plusUtilise ? (() => { const x = S.points[0]; return (
          <p className="n-pr-plus-utilise" data-pr-plus-utilise={x.cle}><small>{tr('pr.plusUtilise')}</small> <b>{titrePoint(x)}</b> <span>{tr('pr.bulle', { n: nombre(x.n), p: p(x.part) })}</span></p>); })() : null}
        <ol className="n-pr-liste" data-pr-liste="" ref={liste}>
          {vus.map((x) => {
            const lien = lienCartePoint(x, { apple: apple() });
            const ouv = ouvert === x.cle;
            return (
              <li key={x.cle} className="n-pr-point" data-pr-point={x.cle} data-choisi={choisi === x.cle ? '' : undefined} data-pr-n={String(x.n)} data-pr-part={x.part == null ? '' : String(x.part)} data-pr-nr={String(x.nonRetires)}>
                <button type="button" className="n-pr-rang" aria-expanded={ouv} onClick={() => setOuvert(ouv ? null : x.cle)}
                  title={tr('pr.bulle', { n: nombre(x.n), p: p(x.part) })}>
                  <span className="n-pr-logos" aria-hidden="true">{x.transporteurs.slice(0, 2).map((t) => <LogoTransporteur key={t} cle={t} taille={20}/>)}</span>
                  <span className="n-pr-quoi"><span className="n-pr-nom">{titrePoint(x)}</span><span className="n-pr-ville">{[x.nom ? x.rue : '', ville(x)].filter(Boolean).join(', ')}</span></span>
                  <span className="n-pr-courbe-rang" aria-hidden="true"><Courbe v={x.courbe} cle={x.cle}/></span>
                  <span className="n-pr-barre" aria-hidden="true"><span className="n-pr-plein" style={{ width: `${Math.max(2, (x.n / max) * 100)}%` }}/></span>
                  <span className="n-pr-val"><b>{nombre(x.n)}</b><small>{p(x.part)}</small></span>
                </button>
                {ouv ? (
                  <div className="n-pr-detail" data-pr-detail={x.cle}>
                    <span className="n-pr-chiffre"><small>{tr('pr.acheminement')}</small><Duree d={x.acheminement} cle="ach"/></span>
                    <span className="n-pr-chiffre"><small>{tr('pr.retrait')}</small><Duree d={x.retrait} cle="ret"/></span>
                    <span className="n-pr-chiffre"><small>{tr('pr.nonRetires')}</small><b>{nombre(x.nonRetires)}</b><small>{p(x.partNonRetires)}</small></span>
                    <span className="n-pr-chiffre" data-pr-retours={x.retours == null ? '' : String(x.retours)}><small>{tr('pr.retours')}</small><b>{x.retours == null ? '—' : nombre(x.retours)}</b>
                      <small>{x.retours == null ? tr('pr.retoursPasLus') : tr('pr.surColis', { n: nombre(x.retoursSur) })}</small></span>
                    <span className="n-pr-chiffre" data-pr-dernier={x.dernier == null ? '' : String(x.dernier)}><small>{tr('pr.dernier')}</small><b>{x.dernier == null ? '—' : dateLoc(x.dernier, { day: 'numeric', month: 'short' })}</b></span>
                    <span className="n-pr-chiffre" data-pr-transporteurs={x.transporteurs.join(',')}><small>{tr('pr.transporteurs')}</small>
                      <b className="n-pr-tr-liste">{x.transporteurs.length ? x.transporteurs.map((t) => <span key={t} className="n-pr-tr"><LogoTransporteur cle={t} taille={16}/>{nomTr(t)}</span>) : '—'}</b></span>
                    <Tendance t={x.tendance}/>
                    <span className="n-pr-chiffre n-pr-courbe-detail"><small>{tr('pr.courbe', { s: SEMAINES_COURBE })}</small><Courbe v={x.courbe} cle={x.cle}/></span>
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
