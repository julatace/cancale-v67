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
import { statsPointsRelais, lienCartePoint, SEMAINES_COURBE, PARTS_DONUT } from '../../statsPointsRelais.js';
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

// UNE mesure, UN nombre (16 déc., revue de Julien : « 2 j » à côté de « moyenne 2 j » ne se lisait pas) : la MÉDIANE en grand
// sous un libellé qui le dit (« Acheminement médian »), et sur une ligne la couverture et la moyenne (« sur 3 · moy. 2 j »).
// Moins de 3 mesures ⇒ « — » et « 2 mesurés, trop peu ».
function Duree({ d, cle, libelle }) {
  return (
    <span className="n-pr-stat" data-pr-duree={cle} data-pr-mediane={d.mediane == null ? '' : String(d.mediane)} data-pr-moyenne={d.moyenne == null ? '' : String(d.moyenne)} data-pr-n={String(d.n)}>
      <small>{libelle}</small>
      <b>{j(d.mediane)}</b>
      <small className="n-pr-couv">{d.mediane == null ? (d.n ? tr('pr.peu', { n: d.n }) : tr('pr.pasMesure')) : tr('pr.surMoy', { n: nombre(d.n), j: nombre(d.moyenne) })}</small>
    </span>
  );
}

// (16 déc., Julien : « une répartition en camembert ») LE DONUT : les colis de la période par point, les 5 plus utilisés puis
// « Autres », les colis sans point lu à part (le cercle = TOUS les colis : la part écrite est celle de la liste). Midi, sens des
// aiguilles ; un écart de la couleur de la carte entre deux parts ; des crans d'ARDOISE (stats.css `--pr-d*`, validés au
// contraste par le skill dataviz, clair et sombre) — rangés par usage, l'identité est portée par la liste dessous (pastille).
const R_EXT = 56, R_INT = 37, C0 = 60;
const pt = (r, ang) => [C0 + r * Math.sin(ang), C0 - r * Math.cos(ang)];
function arc(a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
  const g = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = pt(R_EXT, a0), [x1, y1] = pt(R_EXT, a1), [x2, y2] = pt(R_INT, a1), [x3, y3] = pt(R_INT, a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R_EXT} ${R_EXT} 0 ${g} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${R_INT} ${R_INT} 0 ${g} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
const classePart = (cle, i) => (cle === 'autres' ? 'n-pr-part-autres' : cle === 'pas-lu' ? 'n-pr-part-paslu' : `n-pr-part-${i}`);
const nomPart = (d, S) => (d.cle === 'autres' ? tr('pr.donut.autres', { n: d.k }) : d.cle === 'pas-lu' ? tr('pr.donut.pasLu') : titrePoint(S.points.find((x) => x.cle === d.cle) || {}));
function Donut({ S, choisi, choisir }) {
  let a = 0;
  const parts = S.donut.map((d, i) => { const a0 = a; a += (d.n / S.total) * Math.PI * 2; return { ...d, i, a0, a1: a }; });
  return (
    <div className="n-pr-donut" data-a-choix={choisi && S.donut.some((d) => d.cle === choisi) ? '' : undefined} data-pr-donut={S.donut.map((d) => `${d.cle}:${d.n}`).join(',')}>
      <svg className="n-pr-donut-svg" viewBox="0 0 120 120" role="img" aria-label={tr('pr.donut.aria', { n: nombre(S.total), k: nombre(S.points.length) })}>
        <defs><pattern id="n-pr-hachure" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" className="n-pr-hachure-fond"/><rect width="1.6" height="4" className="n-pr-hachure-trait"/></pattern></defs>
        {parts.map((d) => (
          <path key={d.cle} d={arc(d.a0, d.a1)} data-pr-part={d.cle} data-pr-part-n={String(d.n)} data-choisi={choisi === d.cle ? '' : undefined}
            className={`n-pr-part ${classePart(d.cle, d.i)}`} onClick={() => choisir(d.cle)}><title>{`${nomPart(d, S)} · ${tr('pr.bulle', { n: nombre(d.n), p: p(d.part) })}`}</title></path>))}
        <text x="60" y="61" textAnchor="middle" className="n-pr-donut-total" data-pr-donut-total={String(S.total)}>{nombre(S.total)}</text>
        <text x="60" y="76" textAnchor="middle" className="n-pr-donut-unite">{tr('pr.donut.colis', { n: S.total })}</text>
      </svg>
    </div>
  );
}
// La petite courbe d'un point : ses colis par semaine sur 4 mois (date de SA commande), une série, l'encre secondaire ; une
// semaine sans colis est un trait de base, jamais une barre inventée.
function Courbe({ v }) {
  const max = Math.max(1, ...v);
  const w = 6, ecart = 3, h = 28, L = v.length * (w + ecart) - ecart;
  const somme = v.reduce((t, x) => t + x, 0);
  return (
    <svg className="n-pr-courbe" viewBox={`0 0 ${L} ${h}`} preserveAspectRatio="none" role="img" data-pr-courbe={v.join(',')}
      aria-label={tr('pr.courbeAria', { n: nombre(somme), s: SEMAINES_COURBE })}>
      {v.map((n, i) => { const hh = n ? Math.max(3, (n / max) * h) : 1.5; return <rect key={`il-y-a-${v.length - 1 - i}-sem`} x={i * (w + ecart)} y={h - hh} width={w} height={hh} rx={n ? 1.5 : 0} className={n ? 'n-pr-courbe-plein' : 'n-pr-courbe-vide'}/>; })}
      <title>{tr('pr.courbeAria', { n: nombre(somme), s: SEMAINES_COURBE })}</title>
    </svg>
  );
}
function Tendance({ t }) {
  const cases = [['j30', 'pr.p.30'], ['j90', 'pr.p.90'], ['m4', 'pr.p.tout']];
  return (
    <div className="n-pr-tendance" data-pr-tendance={t.sens || ''}>
      <div className="n-pr-bloc-tete"><small>{tr('pr.tendance')}</small>{t.sens ? <span className="n-pr-etiquette">{tr(`pr.sens.${t.sens}`)}</span> : null}</div>
      <div className="n-pr-tend-cases">
        {cases.map(([k, l]) => <span key={k} data-pr-tend={k} data-pr-tend-n={String(t[k].n)} data-pr-tend-part={t[k].part == null ? '' : String(t[k].part)}>
          <small>{tr(l)}</small><b>{nombre(t[k].n)}</b><small className="n-pr-couv">{p(t[k].part)}</small></span>)}
      </div>
    </div>
  );
}
// Le détail d'un point, sous SA ligne : les mesures (une par case), puis la tendance, puis la courbe, puis la carte.
function Detail({ x }) {
  const lien = lienCartePoint(x, { apple: apple() });
  return (
    <div className="n-pr-detail" data-pr-detail={x.cle}>
      <div className="n-pr-stats">
        <Duree d={x.acheminement} cle="ach" libelle={tr('pr.achMedian')}/>
        <Duree d={x.retrait} cle="ret" libelle={tr('pr.retMedian')}/>
        <span className="n-pr-stat" data-pr-nr={String(x.nonRetires)}><small>{tr('pr.nonRetires')}</small><b>{nombre(x.nonRetires)}</b><small className="n-pr-couv">{p(x.partNonRetires)}</small></span>
        <span className="n-pr-stat" data-pr-retours={x.retours == null ? '' : String(x.retours)}><small>{tr('pr.retours')}</small><b>{x.retours == null ? '—' : nombre(x.retours)}</b>
          <small className="n-pr-couv">{x.retours == null ? tr('pr.retoursPasLus') : tr('pr.sur', { n: nombre(x.retoursSur) })}</small></span>
        <span className="n-pr-stat" data-pr-dernier={x.dernier == null ? '' : String(x.dernier)}><small>{tr('pr.dernier')}</small><b>{x.dernier == null ? '—' : dateLoc(x.dernier, { day: 'numeric', month: 'short' })}</b></span>
        <span className="n-pr-stat" data-pr-transporteurs={x.transporteurs.join(',')}><small>{tr('pr.transporteurs')}</small>
          <span className="n-pr-tr-liste">{x.transporteurs.length ? x.transporteurs.map((t) => <span key={t} className="n-pr-tr"><LogoTransporteur cle={t} taille={16}/>{nomTr(t)}</span>) : <b>—</b>}</span></span>
      </div>
      <Tendance t={x.tendance}/>
      <div className="n-pr-courbe-bloc">
        <div className="n-pr-bloc-tete"><small>{tr('pr.courbe', { s: SEMAINES_COURBE })}</small></div>
        <Courbe v={x.courbe}/>
      </div>
      {lien ? <a className="n-pr-carte" href={lien} target="_blank" rel="noreferrer" data-pr-carte={x.cle}>{tr('pr.carte')} ↗</a> : null}
    </div>
  );
}

// `enTete` : false sous la rangée « Points relais » d'Achats (qui porte déjà le titre).
// (16 déc., revue « plus qualitatif ») UNE liste sous le donut, qui EST sa légende : chaque point une fois (pastille, nom, ville,
// nombre, part), « le plus utilisé » en étiquette sur SA ligne ; toucher une ligne ou une part ouvre le point. Plus de liste à
// barres en double, plus de « 13 colis » répété : le total est au centre du donut, nulle part ailleurs.
export default function PointsRelais({ lignes, depuisStats = false, enTete = true }) {
  const [per, setPer] = React.useState(() => lire('vrm_pr_periode', Object.keys(PERIODES), 'j90'));
  const [tra, setTra] = React.useState('tous');
  const [cpt, setCpt] = React.useState('tous');
  const [ouvert, setOuvert] = React.useState(null);
  const [autresOuverts, setAutresOuverts] = React.useState(false);
  const liste = React.useRef(null);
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
    return <Carte className="n-pr" titre={titre} sousTitre={dit} attrs={{ 'data-pr': lignes === undefined ? 'encours' : 'passu' }}/>;
  }
  // Toucher une part ou une ligne : le point s'ouvre DANS la liste (amené à l'écran) ; « Autres » déplie les autres points ;
  // « point pas encore lu » n'a pas de détail. Retoucher referme.
  const choisir = (cle) => {
    if (cle === 'autres') { setAutresOuverts((v) => !v); setOuvert(ouvert === 'autres' ? null : 'autres'); return; }
    if (cle === 'pas-lu') { setOuvert(ouvert === 'pas-lu' ? null : 'pas-lu'); return; }
    if (ouvert === cle) { setOuvert(null); return; }
    setOuvert(cle);
    if (!S.points.slice(0, PARTS_DONUT).some((x) => x.cle === cle)) setAutresOuverts(true);
    setTimeout(() => { try { const el = liste.current && [...liste.current.querySelectorAll('[data-pr-point]')].find((e) => e.getAttribute('data-pr-point') === cle); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) { /* rien */ } }, 0);
  };
  const maxR = S.repartition.reduce((m, x) => Math.max(m, x.n), 0) || 1;
  const premiers = S.points.slice(0, PARTS_DONUT), reste = S.points.slice(PARTS_DONUT);
  const autres = S.donut.find((d) => d.cle === 'autres'), pasLu = S.donut.find((d) => d.cle === 'pas-lu');
  const Ligne = ({ x, i }) => {
    const ouv = ouvert === x.cle;
    return (
      <li className="n-pr-point" data-pr-point={x.cle} data-pr-n={String(x.n)} data-pr-part={x.part == null ? '' : String(x.part)} data-pr-nr={String(x.nonRetires)} data-choisi={ouv ? '' : undefined}>
        <button type="button" className="n-pr-rang" data-pr-leg={x.cle} aria-expanded={ouv} aria-pressed={ouv} onClick={() => choisir(x.cle)}>
          <span className={`n-pr-pastille ${i == null ? 'n-pr-part-autres' : classePart(x.cle, i)}`} aria-hidden="true"/>
          <span className="n-pr-quoi"><span className="n-pr-nom">{titrePoint(x)}</span>
            <span className="n-pr-ville">{S.plusUtilise === x.cle ? <span className="n-pr-etiquette" data-pr-plus-utilise={x.cle}>{tr('pr.plusUtilise')}</span> : null}{[x.nom ? x.rue : '', ville(x)].filter(Boolean).join(', ')}</span></span>
          <b className="n-pr-n">{nombre(x.n)}</b><small className="n-pr-pct">{p(x.part)}</small>
        </button>
        {ouv ? <Detail x={x}/> : null}
      </li>
    );
  };
  return (
    <Carte className="n-pr" titre={enTete ? titre : ''}
      attrs={{ 'data-pr': 'lu', 'data-pr-total': String(S.total), 'data-pr-pas-lu': String(S.pasLu), 'data-pr-points': String(S.points.length), 'data-pr-depuis-stats': depuisStats ? '1' : undefined }}>
      <div className="n-pr-filtres" data-pr-filtres="">
        <Segmente libelle={tr('pr.filtre.periode')} valeur={per} onChange={(v) => { setPer(v); garder('vrm_pr_periode', v); }}
          options={[{ cle: 'j30', libelle: tr('pr.p.30') }, { cle: 'j90', libelle: tr('pr.p.90') }, { cle: 'tout', libelle: tr('pr.p.tout') }]}/>
        {S.transporteurs.length > 1 || tra !== 'tous' ? (
          <label className="n-pr-choix"><span className="n-pr-sr">{tr('pr.filtre.transporteur')}</span>
            <select value={tra} onChange={(e) => setTra(e.target.value)} data-pr-filtre="transporteur" aria-label={tr('pr.filtre.transporteur')}>
              <option value="tous">{tr('pr.tousTransporteurs')}</option>
              {S.transporteurs.map((t) => <option key={t} value={t}>{nomTr(t)}</option>)}
            </select></label>) : null}
        {S.comptes.length > 1 || cpt !== 'tous' ? (
          <label className="n-pr-choix"><span className="n-pr-sr">{tr('pr.filtre.compte')}</span>
            <select value={cpt} onChange={(e) => setCpt(e.target.value)} data-pr-filtre="compte" aria-label={tr('pr.filtre.compte')}>
              <option value="tous">{tr('pr.tousComptes')}</option>
              {S.comptes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></label>) : null}
      </div>
      {!S.total ? <p className="n-pr-vide" data-pr-vide="">{tr('pr.vide')}</p>
        : !S.points.length ? <div className="n-pr-donut-vide" data-pr-donut="aucun"><b aria-hidden="true">—</b><p>{tr('pr.donut.aucun')}</p></div> : <>
        <Donut S={S} choisi={ouvert} choisir={choisir}/>
        <ol className="n-pr-liste" data-pr-liste="" ref={liste}>
          {premiers.map((x, i) => <Ligne key={x.cle} x={x} i={i}/>)}
          {autres ? <li className="n-pr-point n-pr-groupe">
            <button type="button" className="n-pr-rang" data-pr-leg="autres" aria-expanded={autresOuverts} onClick={() => choisir('autres')}>
              <span className="n-pr-pastille n-pr-part-autres" aria-hidden="true"/>
              <span className="n-pr-quoi"><span className="n-pr-nom">{tr('pr.donut.autres', { n: autres.k })}</span></span>
              <b className="n-pr-n">{nombre(autres.n)}</b><small className="n-pr-pct">{p(autres.part)}</small>
            </button></li> : null}
          {autres && autresOuverts ? reste.map((x) => <Ligne key={x.cle} x={x} i={null}/>) : null}
          {pasLu ? <li className="n-pr-point n-pr-groupe">
            <button type="button" className="n-pr-rang" data-pr-leg="pas-lu" aria-expanded={ouvert === 'pas-lu'} onClick={() => choisir('pas-lu')}>
              <span className="n-pr-pastille n-pr-part-paslu" aria-hidden="true"/>
              <span className="n-pr-quoi"><span className="n-pr-nom">{tr('pr.donut.pasLu')}</span></span>
              <b className="n-pr-n">{nombre(pasLu.n)}</b><small className="n-pr-pct">{p(pasLu.part)}</small>
            </button>
            {ouvert === 'pas-lu' ? <p className="n-pr-note">{tr('pr.pasLuPourquoi')}</p> : null}</li> : null}
        </ol>
        <h3 className="n-pr-sous-titre">{tr('pr.tousPoints')}</h3>
        <div className="n-pr-stats n-pr-stats-tous" data-pr-chiffres="">
          <Duree d={S.acheminement} cle="tous-ach" libelle={tr('pr.achMedian')}/>
          <Duree d={S.retrait} cle="tous-ret" libelle={tr('pr.retMedian')}/>
          <span className="n-pr-stat" data-pr-non-retires={String(S.nonRetires)}><small>{tr('pr.nonRetires')}</small><b>{nombre(S.nonRetires)}</b>
            <small className="n-pr-couv">{p(S.total ? Math.round((S.nonRetires / S.total) * 1000) / 10 : null)}</small></span>
        </div>
        <h3 className="n-pr-sous-titre">{tr('pr.repartition')}</h3>
        <div className="n-pr-histo" data-pr-histo={S.repartition.map((c) => c.n).join(',')} role="img" aria-label={tr('pr.repartitionAria', { n: nombre(S.mesures) })}>
          {S.repartition.map((c) => {
            const lib = c.a == null ? tr('pr.classeOuverte', { de: nombre(c.de) }) : tr('pr.classe', { de: nombre(c.de), a: nombre(c.a) });
            return (
              <span key={c.de} className="n-pr-col" title={tr('pr.bulleClasse', { n: nombre(c.n), c: lib })}>
                <span className="n-pr-col-zone"><span className="n-pr-col-plein" style={{ height: `${c.n ? Math.max(4, (c.n / maxR) * 100) : 0}%` }}/></span>
                <span className="n-pr-col-n">{c.n ? nombre(c.n) : ''}</span>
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
