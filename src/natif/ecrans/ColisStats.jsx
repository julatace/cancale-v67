// ════════════════════════════════════════════════════════════════════════════
//  « COLIS ARRIVÉS ET RETIRÉS » (30 déc. 2026, lot colisstats) — la feuille ouverte depuis Achats (src/natif/ecrans/ColisStatsEntree.jsx).
//  Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés aujourd'hui, et comme ça toute la semaine. Un graphique
//  à barres avec la répartition de la semaine, des mois, des jours. Pouvoir trier par point relais, et par transporteur. »
//  AUCUNE RÈGLE ICI : chaque nombre vient de src/colis/statsColis.js (`colisDesAchats`, `colisDesEmails`, `unirColis`, `statsColis`).
//  Haut : Aujourd'hui · Cette semaine (le lundi : les 7 derniers jours — jamais le même nombre deux fois), arrivés et retirés.
//  Le graphique (les pièces de Statistiques, src/graphes/pieces.jsx : `Cadre`, `Colonnes`) : Jours · Semaines · Mois, deux colonnes par
//  case (arrivés teal, retirés bleu nuit : la paire de la palette vérifiée `--gx-3` / `--gx-4`), toucher = la valeur dans l'en-tête,
//  le tableau des mêmes valeurs derrière sa grille. Filtres : point relais, transporteur, compte. Le détail triable dessous.
//  Le manque NOMMÉ : « sans date lue », les e-mails sans identité, les comptes pas relus. Chaque nombre porte `data-cst-*`.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Cadre, Colonnes } from '../../graphes/pieces.jsx';
import { Pourquoi } from '../Actions.jsx';
import { LogoTransporteur, LogoInconnu } from '../../PastilleTransporteur.jsx';
import { nomDuTransporteur } from '../../transporteursVisuels.js';
import { colisDesAchats, colisDesEmails, unirColis, statsColis, CLE_INCONNU, GRAINS } from '../../colis/statsColis.js';
import { useChoixAchats } from '../../achats/FiltreAchats.jsx';
import '../../graphes/graphes.css';
import '../colis-stats.css';

const cx = (...a) => a.filter(Boolean).join(' ');
const C_ARR = 'var(--gx-3)', C_RET = 'var(--gx-4)';
const OUTILS = { kops: 'Kops', vtools: 'V-Tools', souk: 'Souk' };
const jourDe = (j) => { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(j || '')); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, m[3] ? +m[3] : 1, 12)) : null; };
const fmt = (j, o) => { const d = jourDe(j); return d ? dateLoc(d, { ...o, timeZone: 'UTC' }) : ''; };
const libCase = (k, grain, auj) => (grain === 'mois' ? fmt(k, { month: 'short' }) : grain === 'semaine' ? fmt(k, { day: 'numeric', month: 'short' }) : String(Number(k.slice(8, 10))));
const nomCase = (k, grain) => (grain === 'mois' ? fmt(k, { month: 'long', year: 'numeric' }) : grain === 'semaine' ? tr('cst.semaineDu', { d: fmt(k, { day: 'numeric', month: 'short' }) }) : fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }));

// Une paire de chiffres : arrivés · retirés, la pastille de la série À CÔTÉ du libellé (jamais la couleur seule).
function Duo({ titre, v, attrs }) {
  const pas = v == null;
  return (
    <div className="cst-duo" {...attrs}>
      <p className="cst-duo-t">{titre}</p>
      <div className="cst-duo-l">
        <span className="cst-duo-c" data-cst-n-arrives={pas ? '' : String(v.arrives)}><b>{pas ? '—' : nombre(v.arrives)}</b><i><em style={{ background: C_ARR }}/>{tr('cst.arrives')}</i></span>
        <span className="cst-duo-c" data-cst-n-retires={pas ? '' : String(v.retires)}><b>{pas ? '—' : nombre(v.retires)}</b><i><em style={{ background: C_RET }}/>{tr('cst.retires')}</i></span>
      </div>
    </div>
  );
}

function Rail({ valeurs, choisi, onChoisir, libelle, nom }) {
  const refs = React.useRef([]);
  const clavier = (e, k) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = (k + d + valeurs.length) % valeurs.length; onChoisir(valeurs[n]); const el = refs.current[n]; if (el) el.focus(); };
  return (
    <div className="cst-rail" role="radiogroup" aria-label={libelle} data-cst-rail={nom}>
      {valeurs.map((v, k) => <button key={v} type="button" role="radio" ref={(el) => { refs.current[k] = el; }} aria-checked={choisi === v ? 'true' : 'false'} tabIndex={choisi === v ? 0 : -1}
        className="gx-choix cst-choix" onClick={() => onChoisir(v)} onKeyDown={(e) => clavier(e, k)} data-cst-choix={v}>{tr(`cst.${nom === 'grain' ? 'g' : 'par'}.${v}`)}</button>)}
    </div>
  );
}

const nomDim = (dim, e) => {
  if (e.cle === CLE_INCONNU) return tr('cst.inconnu.' + dim);
  if (dim === 'transporteur') return nomDuTransporteur(e.cle) || e.cle;
  if (dim === 'compte') return e.outil && OUTILS[e.outil] ? tr('cst.outil', { nom: e.nom || '—', outil: OUTILS[e.outil] }) : (e.nom || '—');
  return e.nom || '—';
};

export default function ColisStats({ lignes, emails = null, lireFrises = null, maintenant = null }) {
  const [frises, setFrises] = React.useState(lireFrises ? undefined : null);
  React.useEffect(() => {
    if (!lireFrises || !Array.isArray(lignes)) return undefined;
    let vivant = true;
    const t = setTimeout(() => { if (vivant) setFrises((f) => (f === undefined ? null : f)); }, 8000);   // une lecture lente ne bloque rien
    Promise.resolve(lireFrises(lignes)).then((m) => { if (vivant) setFrises(m || null); }).catch(() => { if (vivant) setFrises(null); });
    return () => { vivant = false; clearTimeout(t); };
  }, [lireFrises, Array.isArray(lignes) ? lignes.length : -1]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [grain, setGrain] = React.useState(() => { try { const g = localStorage.getItem('vrm_cst_grain'); return GRAINS.includes(g) ? g : 'jour'; } catch (_) { return 'jour'; } });
  const choisirGrain = (g) => { setGrain(g); try { localStorage.setItem('vrm_cst_grain', g); } catch (_) {} };
  const [filtre, setFiltre] = React.useState({ point: '', transporteur: '', compte: '' });
  const [dim, setDim] = React.useState('point');
  const [tri, setTri] = React.useState({ col: 'arrives', sens: -1 });
  const choix = useChoixAchats();
  const now = maintenant == null ? Date.now() : maintenant;

  const base = React.useMemo(() => {
    if (!Array.isArray(lignes)) return lignes === undefined ? undefined : null;
    const e = Array.isArray(emails) ? colisDesEmails(emails) : { colis: [], sansIdentite: 0 };
    return { colis: unirColis([...colisDesAchats(lignes, { frises: frises || null }), ...e.colis]), sansIdentite: e.sansIdentite };
  }, [lignes, emails, frises]);
  // Les comptes d'achat : ceux de la rangée « Comptes » d'Achats (Vinted, Kops, V-Tools), et ceux que portent les achats ; leur dernière
  // lecture : la liste d'achats du compte (Vinted), ou l'état lu par l'outil (Kops).
  const comptes = React.useMemo(() => {
    if (!Array.isArray(lignes)) return null;
    const m = new Map();
    const poser = (cle, nom, outil, lu) => { if (!cle) return; const x = m.get(cle) || { cle, nom: nom || '', outil: outil || '', luMs: null }; if (!x.nom && nom) x.nom = nom; if (Number(lu) > 0 && (!x.luMs || lu > x.luMs)) x.luMs = Number(lu); m.set(cle, x); };
    for (const c of (choix && choix.optComptes) || []) { const g = String(c.cle || '').split(':')[0]; if (g === 'vinted' || OUTILS[g]) poser(c.cle, c.nom || c.libelle, OUTILS[g] ? g : '', null); }
    for (const l of lignes) { if (!l || (l.site && l.site !== 'vinted')) continue; const cle = l.compteCle || (l.compte ? `vinted:nom:${l.compte}` : ''); poser(cle, l.compte, l.via, l.luListeMs || Date.parse((l.o && l.o._etatLuLe) || '') || null); }
    return [...m.values()];
  }, [lignes, choix && choix.optComptes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const S = React.useMemo(() => (base ? statsColis(base.colis, { maintenant: now, grain, filtre, comptes, sansIdentite: base.sansIdentite }) : base), [base, now, grain, filtre, comptes]);

  if (S === undefined || frises === undefined) return <div className="gx cst" data-cst="lecture" aria-busy="true"><p className="cst-note">{S === undefined ? tr('cst.lecture') : tr('cst.frises')}</p><div className="cst-place"/></div>;
  if (S === null) return <div className="gx cst" data-cst="passu"><Duo titre={tr('cst.auj')} v={null} attrs={{ 'data-cst-duo': 'auj' }}/><p className="cst-note">{tr('cst.pasSu')}</p></div>;

  const estLundi = S.auj === S.lundi;
  const semaineV = estLundi ? S.sept : S.semaine;
  const groupes = S.cases.map((c) => ({ k: c.cle, lib: libCase(c.cle, S.grain, S.auj), fort: c === S.cases[S.cases.length - 1],
    barres: [{ k: 'a', v: c.arrives, couleur: C_ARR }, { k: 'r', v: c.retires, couleur: C_RET }], c }));
  const lire = (g) => `${nomCase(g.k, S.grain)} · ${tr('cst.nArrives', { n: g.c.arrives })} · ${tr('cst.nRetires', { n: g.c.retires })}`;
  const filtreActif = !!(filtre.point || filtre.transporteur || filtre.compte);
  const d = {
    id: 'colis-' + S.grain, nom: tr('cst.graphe'), etat: 'lu',
    val: `${tr('cst.nArrives', { n: S.fenetre.arrives })} · ${tr('cst.nRetires', { n: S.fenetre.retires })}`,
    couv: tr('cst.p.' + S.grain), periode: tr('cst.p.' + S.grain),
    choix: <Rail valeurs={GRAINS} choisi={S.grain} onChoisir={choisirGrain} libelle={tr('cst.graphe')} nom="grain"/>,
    corps: (h) => (S.fenetre.arrives + S.fenetre.retires > 0
      ? <div className="cst-graphe" data-cst-graphe={S.grain} data-cst-cases={S.cases.map((c) => `${c.cle}:${c.arrives}/${c.retires}`).join(',')}>
          <Colonnes groupes={groupes} lire={lire} court={(v) => nombre(v)} axeEntier h={h} aria={tr('cst.aria', { p: tr('cst.p.' + S.grain) })}
            legende={[{ k: 'a', couleur: C_ARR, nom: tr('cst.arrives') }, { k: 'r', couleur: C_RET, nom: tr('cst.retires') }]}/>
        </div>
      : <p className="cst-vide" data-cst-vide="">{tr(filtreActif ? 'cst.videFiltre' : 'cst.vide')}</p>),
    table: { tetes: [tr('cst.graphe'), tr('cst.arrives'), tr('cst.retires')], lignes: [...S.cases].reverse().map((c) => ({ k: c.cle, c: [nomCase(c.cle, S.grain), nombre(c.arrives), nombre(c.retires)] })) },
  };

  // Les filtres : chaque choix dit son nombre de colis (avec les autres filtres posés) ; « inconnu » en dernier.
  const selecteur = (dm) => {
    const L = S.repartition[dm];
    return (
      <label className={cx('cst-filtre', filtre[dm] && 'is-on')} key={dm}>
        <span className="cst-filtre-l">{tr('cst.f.' + dm)}</span>
        <select className="cst-select" value={filtre[dm]} onChange={(e) => setFiltre((f) => ({ ...f, [dm]: e.target.value }))} data-cst-filtre={dm} data-cst-filtre-n={String(L.length)}>
          <option value="">{tr('cst.f.tous.' + dm)}</option>
          {L.map((x) => <option key={x.cle} value={x.cle}>{[nomDim(dm, x), dm === 'point' && x.ville ? x.ville : ''].filter(Boolean).join(' · ')} ({nombre(x.total)})</option>)}
        </select>
      </label>
    );
  };
  // Le détail : la dimension choisie, triée par SA colonne (toucher l'en-tête), sur la fenêtre du graphique.
  const lignesT = [...S.repartition[dim]].filter((x) => x.arrives + x.retires > 0).sort((a, b) => {
    if (tri.col === 'nom') return tri.sens * nomDim(dim, a).localeCompare(nomDim(dim, b), 'fr');
    return tri.sens * (a[tri.col] - b[tri.col]) || nomDim(dim, a).localeCompare(nomDim(dim, b), 'fr');
  });
  const tete = (col, lib) => {
    const on = tri.col === col;
    return <th scope="col" aria-sort={on ? (tri.sens > 0 ? 'ascending' : 'descending') : 'none'} className={col === 'nom' ? 'cst-th-nom' : 'cst-th-n'}>
      <button type="button" className="cst-tri" onClick={() => setTri((t) => (t.col === col ? { col, sens: -t.sens } : { col, sens: col === 'nom' ? 1 : -1 }))} aria-label={tr('cst.trier', { c: lib })} data-cst-tri={col}>
        {lib}<span aria-hidden="true" className={cx('cst-fl', on && 'is-on')}>{on && tri.sens > 0 ? '↑' : '↓'}</span></button></th>;
  };
  const cv = S.couverture;
  return (
    <div className="gx cst" data-cst="lu" data-cst-total={String(S.n)} data-cst-sans-date={`${S.sansDate.arrives}/${S.sansDate.retires}`} data-cst-sans-identite={String(S.sansIdentite)}>
      <div className="cst-haut">
        <Duo titre={tr('cst.auj')} v={S.aujourdhui} attrs={{ 'data-cst-duo': 'auj' }}/>
        <Duo titre={estLundi ? tr('cst.sept') : tr('cst.semaine')} v={semaineV} attrs={{ 'data-cst-duo': estLundi ? 'sept' : 'semaine' }}/>
      </div>
      <div className="cst-filtres" role="group" aria-label={tr('cst.filtres')}>
        {['point', 'transporteur', 'compte'].map(selecteur)}
        {filtreActif ? <button type="button" className="gx-choix cst-effacer" onClick={() => setFiltre({ point: '', transporteur: '', compte: '' })} data-cst-effacer="">{tr('cst.f.effacer')}</button> : null}
      </div>
      <Cadre d={d} h={220} classe="cst-cadre"/>
      <section className="cst-detail" aria-label={tr('cst.table')}>
        <Rail valeurs={['point', 'transporteur', 'compte']} choisi={dim} onChoisir={(v) => { setDim(v); setTri({ col: 'arrives', sens: -1 }); }} libelle={tr('cst.table')} nom="dim"/>
        {lignesT.length ? <div className="gx-table cst-table"><table data-cst-table={dim}>
          <thead><tr>{tete('nom', tr('cst.f.' + dim))}{tete('arrives', tr('cst.arrives'))}{tete('retires', tr('cst.retires'))}</tr></thead>
          <tbody>{lignesT.map((x) => <tr key={x.cle} data-cst-ligne={x.cle} data-cst-a={String(x.arrives)} data-cst-r={String(x.retires)}>
            <th scope="row"><span className="cst-nom">
              {dim === 'transporteur' ? (x.cle === CLE_INCONNU ? <LogoInconnu taille={22}/> : <LogoTransporteur cle={x.cle} taille={22} repli={<LogoInconnu taille={22}/>}/>) : null}
              <span className="cst-nom-t"><span>{nomDim(dim, x)}</span>{dim === 'point' && x.ville ? <small>{x.ville}</small> : null}</span></span></th>
            <td>{nombre(x.arrives)}</td><td>{nombre(x.retires)}</td></tr>)}</tbody></table></div>
          : <p className="cst-vide">{tr(filtreActif ? 'cst.videFiltre' : 'cst.vide')}</p>}
      </section>
      <div className="cst-notes">
        {S.sansDate.arrives + S.sansDate.retires > 0 ? <p className="cst-note" data-cst-note="sans-date">{tr('cst.sansDate', { a: tr('cst.nArrives', { n: S.sansDate.arrives }), r: tr('cst.nRetires', { n: S.sansDate.retires }) })}</p> : null}
        {S.sansIdentite > 0 ? <p className="cst-note" data-cst-note="sans-identite">{tr('cst.sansIdentite', { n: S.sansIdentite })}</p> : null}
        {!Array.isArray(emails) ? <p className="cst-note" data-cst-note="emails">{tr('cst.emailsPasLus')}</p> : null}
        {cv ? (cv.anciens.length
          ? <div className="cst-note" data-cst-note="comptes" data-cst-comptes={String(cv.n)} data-cst-anciens={String(cv.anciens.length)}>
              <p>{tr('cst.couv', { n: cv.n })} · {tr('cst.anciens')}</p>
              <ul className="cst-anciens">{cv.anciens.slice(0, 8).map((a) => <li key={a.cle} data-cst-ancien={a.cle}>{a.outil && OUTILS[a.outil] ? tr('cst.outil', { nom: a.nom || '—', outil: OUTILS[a.outil] }) : (a.nom || '—')} · {a.luMs ? tr('cst.luLe', { d: dateLoc(new Date(a.luMs), { day: 'numeric', month: 'short' }) }) : tr('cst.jamais')}</li>)}
                {cv.anciens.length > 8 ? <li>+{nombre(cv.anciens.length - 8)}</li> : null}</ul>
            </div>
          : <p className="cst-note" data-cst-note="comptes" data-cst-comptes={String(cv.n)} data-cst-anciens="0">{tr('cst.couvTous', { n: cv.n })}</p>) : null}
      </div>
      <div className="cst-pourquoi"><Pourquoi>{tr('cst.pourquoi')}</Pourquoi></div>
    </div>
  );
}
