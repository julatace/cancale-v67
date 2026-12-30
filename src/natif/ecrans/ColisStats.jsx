// ════════════════════════════════════════════════════════════════════════════
//  « COLIS ARRIVÉS ET RETIRÉS » (30 déc. 2026, lot colisstats) — la feuille ouverte depuis Achats (src/natif/ecrans/ColisStatsEntree.jsx).
//  Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés aujourd'hui, et comme ça toute la semaine. Un graphique
//  à barres avec la répartition de la semaine, des mois, des jours. Pouvoir trier par point relais, et par transporteur. »
//  AUCUNE RÈGLE ICI : chaque nombre vient de src/colis/statsColis.js (`colisDesAchats`, `colisDesEmails`, `unirColis`, `statsColis`).
//  Haut : Aujourd'hui · Cette semaine (le lundi : les 7 derniers jours — jamais le même nombre deux fois), arrivés et retirés.
//  Le graphique (les pièces de Statistiques, src/graphes/pieces.jsx : `Cadre` ; les barres dessinées ici, `BarresColis`) : Jours · Semaines · Mois, deux colonnes par
//  case (arrivés teal, retirés bleu nuit : la paire de la palette vérifiée `--gx-3` / `--gx-4`), toucher = la valeur dans l'en-tête,
//  le tableau des mêmes valeurs derrière sa grille. Filtres : point relais, transporteur, compte. Le détail triable dessous.
//  Le manque NOMMÉ : « sans date lue », les e-mails sans identité, les comptes pas relus. Chaque nombre porte `data-cst-*`.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Cadre, useLargeur, LectureCtx } from '../../graphes/pieces.jsx';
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

const moinsDeMouvement = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Un nombre qui monte jusqu'à SA valeur (≈ 650 ms, sortie douce) ; mouvement réduit : posé tel quel. La valeur vraie est dans
// `data-cst-n-*` et dans le texte lu par un lecteur d'écran (aria-label), jamais l'intermédiaire.
function Compte({ v }) {
  const [vu, setVu] = React.useState(() => (moinsDeMouvement() ? v : 0));
  const de = React.useRef(vu);
  React.useEffect(() => {
    if (moinsDeMouvement()) { setVu(v); de.current = v; return undefined; }
    const a = de.current, t0 = performance.now(), D = 650; let id = 0;
    const pas = (t) => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3), x = Math.round(a + (v - a) * e); setVu(x); de.current = x; if (k < 1) id = requestAnimationFrame(pas); };
    id = requestAnimationFrame(pas); return () => cancelAnimationFrame(id);
  }, [v]);
  return <b aria-label={nombre(v)}><span aria-hidden="true">{nombre(vu)}</span></b>;
}

// Une paire de chiffres : arrivés · retirés, la pastille de la série À CÔTÉ du libellé (jamais la couleur seule).
function Duo({ titre, v, attrs }) {
  const pas = v == null;
  return (
    <div className="cst-duo" {...attrs}>
      <p className="cst-duo-t">{titre}</p>
      <div className="cst-duo-l">
        <span className="cst-duo-c" data-cst-n-arrives={pas ? '' : String(v.arrives)}>{pas ? <b>—</b> : <Compte v={v.arrives}/>}<i><em style={{ background: C_ARR }}/>{tr('cst.arrives')}</i></span>
        <span className="cst-duo-c" data-cst-n-retires={pas ? '' : String(v.retires)}>{pas ? <b>—</b> : <Compte v={v.retires}/>}<i><em style={{ background: C_RET }}/>{tr('cst.retires')}</i></span>
      </div>
    </div>
  );
}

// UN contrôle segmenté : une piste, un curseur qui glisse sous le choix (mouvement réduit : il se pose), cibles de 44 px.
function Rail({ valeurs, choisi, onChoisir, libelle, nom }) {
  const refs = React.useRef([]), piste = React.useRef(null);
  const [th, setTh] = React.useState(null);
  const k0 = Math.max(0, valeurs.indexOf(choisi));
  React.useLayoutEffect(() => {
    const mesure = () => { const b = refs.current[k0]; if (b) setTh((t) => (t && t.x === b.offsetLeft && t.w === b.offsetWidth ? t : { x: b.offsetLeft, w: b.offsetWidth })); };
    mesure();
    if (typeof ResizeObserver === 'undefined' || !piste.current) return undefined;
    const ro = new ResizeObserver(mesure); ro.observe(piste.current); return () => ro.disconnect();
  }, [k0, valeurs.join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const clavier = (e, k) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = (k + d + valeurs.length) % valeurs.length; onChoisir(valeurs[n]); const el = refs.current[n]; if (el) el.focus(); };
  return (
    <div className="cst-seg" role="radiogroup" aria-label={libelle} data-cst-rail={nom} ref={piste} style={{ '--cst-n': valeurs.length }}>
      {th ? <span className="cst-seg-th" aria-hidden="true" style={{ transform: `translateX(${th.x}px)`, width: th.w }}/> : null}
      {valeurs.map((v, k) => <button key={v} type="button" role="radio" ref={(el) => { refs.current[k] = el; }} aria-checked={choisi === v ? 'true' : 'false'} tabIndex={choisi === v ? 0 : -1}
        className="cst-seg-b" onClick={() => onChoisir(v)} onKeyDown={(e) => clavier(e, k)} data-cst-choix={v}>{tr(`cst.${nom === 'grain' ? 'g' : 'par'}.${v}`)}</button>)}
    </div>
  );
}

// LES BARRES : deux par case (arrivés, retirés), coins hauts arrondis, un jour d'air entre les cases, montée échelonnée à l'entrée
// (mouvement réduit : un fondu). Survol ou toucher : la case s'allume, ses deux valeurs s'écrivent au-dessus, l'en-tête la lit.
const pasGradue = (max) => { const brut = Math.max(1, max) / 4, p10 = Math.pow(10, Math.floor(Math.log10(brut))); for (const m of [1, 2, 5, 10]) if (m * p10 >= brut) return Math.max(1, m * p10); return 10 * p10; };
const barreHaut = (x, y, l, hh) => { if (hh <= 0) return ''; const r = Math.min(4, l / 2, hh); const b = y + hh; return `M${x},${b}V${y + r}Q${x},${y} ${x + r},${y}H${x + l - r}Q${x + l},${y} ${x + l},${y + r}V${b}Z`; };
function BarresColis({ groupes, aria, lire, h = 220 }) {
  const [ref, w] = useLargeur();
  const dire = React.useContext(LectureCtx);
  const [i, setI] = React.useState(null);
  const n = groupes.length;
  React.useEffect(() => { setI(null); }, [n, groupes[0] && groupes[0].k]);
  React.useEffect(() => { if (dire) dire(i != null && groupes[i] ? lire(groupes[i]) : ''); }, [i]);   // eslint-disable-line react-hooks/exhaustive-deps
  const m = { g: 26, d: 2, h: 30, b: 26 };
  const max = Math.max(1, ...groupes.map((g) => Math.max(g.a, g.r))), st = pasGradue(max), top = Math.max(st, Math.ceil(max / st) * st);
  const ticks = []; for (let v = 0; v <= top + 1e-9; v += st) ticks.push(v);
  const Y = (v) => m.h + (1 - v / top) * (h - m.h - m.b);
  const pas = n ? (w - m.g - m.d) / n : 0, ecart = Math.max(2, Math.min(4, pas * 0.08)), lar = Math.max(4, Math.min(20, (pas * 0.76 - ecart) / 2));
  const pasL = Math.max(1, Math.ceil((Math.max(0, ...groupes.map((g) => String(g.lib).length)) * 7.2 + 10) / Math.max(1, pas)));
  const pose = (e) => { const r = e.currentTarget.getBoundingClientRect(); const k = Math.floor(((e.clientX - r.left - m.g) / Math.max(1, w - m.g - m.d)) * n); const ok = k >= 0 && k < n ? k : null; setI((v) => (e.type === 'pointerdown' && e.pointerType !== 'mouse' && ok === v ? null : ok)); };
  const clavier = (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setI((k) => (k == null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, k + d)))); } else if (e.key === 'Escape') setI(null); };
  return (
    <div className="cst-barres" ref={ref} style={{ height: h }}>
      {w ? <svg width={w} height={h} role="img" aria-label={aria} tabIndex={0} onPointerDown={pose} onPointerMove={(e) => { if (e.pointerType === 'mouse') pose(e); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setI(null); }} onBlur={() => setI(null)} onKeyDown={clavier} data-cst-choisi={i == null ? '' : groupes[i].k}>
        {ticks.map((v) => <g key={v}><line x1={m.g} x2={w - m.d} y1={Y(v)} y2={Y(v)} className={v === 0 ? 'cst-base' : 'cst-grille'}/><text x={m.g - 8} y={Y(v) + 4} textAnchor="end" className="gx-axe">{nombre(v)}</text></g>)}
        {groupes.map((g, k) => {
          const x0 = m.g + pas * k + (pas - (2 * lar + ecart)) / 2, on = i === k, eteint = i != null && !on;
          const ha = g.a > 0 ? Math.max(3, Y(0) - Y(g.a)) : 0, hr = g.r > 0 ? Math.max(3, Y(0) - Y(g.r)) : 0;
          return (
            <g key={g.k} className={cx('cst-g', eteint && 'is-eteint', on && 'is-on')} style={{ '--i': k }}>
              {on ? <rect x={m.g + pas * k + 1} y={m.h - 6} width={Math.max(0, pas - 2)} height={Y(0) - m.h + 6} rx="6" className="cst-halo"/> : null}
              <path d={barreHaut(x0, Y(0) - ha, lar, ha)} style={{ fill: C_ARR }} className="cst-b"/>
              <path d={barreHaut(x0 + lar + ecart, Y(0) - hr, lar, hr)} style={{ fill: C_RET }} className="cst-b"/>
              {on && lar >= 13 ? <>
                <text x={x0 + lar / 2} y={Y(0) - ha - 6} textAnchor="middle" className="cst-v">{nombre(g.a)}</text>
                <text x={x0 + lar * 1.5 + ecart} y={Y(0) - hr - 6} textAnchor="middle" className="cst-v">{nombre(g.r)}</text>
              </> : null}
              {on && lar < 13 ? (() => { const t = `${nombre(g.a)} · ${nombre(g.r)}`, lw = t.length * 7 + 16, cxm = Math.max(m.g + lw / 2, Math.min(w - m.d - lw / 2, m.g + pas * (k + 0.5))), yy = Math.max(2, Y(0) - Math.max(ha, hr) - 28);
                return <g className="cst-bulle"><rect x={cxm - lw / 2} y={yy} width={lw} height={22} rx={11}/><text x={cxm} y={yy + 15} textAnchor="middle" className="cst-v">{t}</text></g>; })() : null}
              {(k % pasL === (n - 1) % pasL) ? <text x={m.g + pas * (k + 0.5)} y={h - 7} textAnchor="middle" className={cx('gx-axe', g.fort && 'is-fort')} aria-hidden="true">{g.lib}</text> : null}
            </g>);
        })}
      </svg> : null}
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
  const refFiltres = React.useRef(null);
  React.useEffect(() => { const e = refFiltres.current; if (e && !(filtre.point || filtre.transporteur || filtre.compte)) e.scrollTo({ left: 0, behavior: moinsDeMouvement() ? 'auto' : 'smooth' }); }, [filtre]);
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
  const groupes = S.cases.map((c) => ({ k: c.cle, lib: libCase(c.cle, S.grain, S.auj), fort: c === S.cases[S.cases.length - 1], a: c.arrives, r: c.retires, c }));
  const lire = (g) => `${nomCase(g.k, S.grain)} · ${tr('cst.nArrives', { n: g.c.arrives })} · ${tr('cst.nRetires', { n: g.c.retires })}`;
  const filtreActif = !!(filtre.point || filtre.transporteur || filtre.compte);
  const d = {
    id: 'colis-' + S.grain, nom: tr('cst.graphe'), etat: 'lu',
    val: `${tr('cst.nArrives', { n: S.fenetre.arrives })} · ${tr('cst.nRetires', { n: S.fenetre.retires })}`,
    couv: tr('cst.p.' + S.grain), periode: tr('cst.p.' + S.grain),
    choix: <Rail valeurs={GRAINS} choisi={S.grain} onChoisir={choisirGrain} libelle={tr('cst.graphe')} nom="grain"/>,
    corps: (h) => (S.fenetre.arrives + S.fenetre.retires > 0
      ? <div className="cst-graphe" data-cst-graphe={S.grain} data-cst-cases={S.cases.map((c) => `${c.cle}:${c.arrives}/${c.retires}`).join(',')}>
          <BarresColis key={S.grain + '|' + filtre.point + '|' + filtre.transporteur + '|' + filtre.compte} groupes={groupes} lire={lire} h={h} aria={tr('cst.aria', { p: tr('cst.p.' + S.grain) })}/>
          <ul className="cst-legende" aria-hidden="true"><li><em style={{ background: C_ARR }}/>{tr('cst.arrives')}</li><li><em style={{ background: C_RET }}/>{tr('cst.retires')}</li></ul>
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
        <svg className="cst-filtre-ch" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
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
      <div className="cst-filtres" role="group" aria-label={tr('cst.filtres')} ref={refFiltres}>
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
