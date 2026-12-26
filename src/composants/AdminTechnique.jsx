// ── src/composants/AdminTechnique.jsx — « Technique et statistiques » (19 déc., propriétaire seul) ─────────────────────────────
// Julien (19 déc.) : « un vrai onglet statistiques … voir vraiment absolument tout … l'utilisation de la base de données »,
// « le nombre d'utilisations par utilisateur … je veux kiffer », « des vraies statistiques … avec de beaux graphiques ».
// Le langage de Ma journée et de « Pilotage » (src/natif/v4.jsx) : UN grand chiffre (combien de vendeurs avant la première limite
// technique), quatre cases, puis cinq sections (Limites · Base · Services · Comptes · Produit) choisies d'un toucher — une à la fois,
// rien ne bouge au chargement (squelettes à la place exacte). Aucun chiffre n'est calculé ici : tout vient de
// `/api/compte?mode=pilotage&quoi=technique` (api/_lib/admin-technique.js), qui refuse tout autre compte que le propriétaire (403)
// AVANT toute lecture. Trois états (§5) : `undefined` en lecture, `null` pas su (« — » et la raison, et le geste qui le débloque),
// la valeur. Courbes : une série chacune, à l'encre, l'axe dit le maximum, le doigt ou la souris donne la valeur du jour.
import { jourParis } from '../dateParis.js';
import React from 'react';
import { tr, nombre, date as dateLoc, localeCourante } from '../i18n/index.js';
import { GrandChiffre, DuoCases, Lab, ListeChiffres, useToucheGraphe } from '../natif/v4.jsx';
import './admin-technique.css';

const ROUTE = '/api/compte?mode=pilotage&quoi=technique';
const ONGLETS = ['limites', 'fiabilite', 'base', 'services', 'comptes', 'produit'];
const RAISONS = ['forme', 'migration-069', 'pat-absent', 'pat-refus', 'supabase-muet', 'supabase-journaux', 'jeton-absent', 'jeton-refus', 'vercel-muet', 'vercel-facturation', 'journal-absent', 'stats-absentes', 'cron-absent', 'comptes-illisibles', 'proprietaire', 'session', 'fiabilite-absente'];
// Les gestes d'administrateur (Supabase, Vercel) : seulement pour le propriétaire (l'écran ne s'ouvre que pour lui, et la consigne ne s'écrit que sous `proprio`).
const gestesPour = (proprio) => (proprio ? { 'migration-069': 'tec.geste.069', 'pat-absent': 'tec.geste.pat', 'pat-refus': 'tec.geste.pat', 'jeton-absent': 'tec.geste.vercel', 'jeton-refus': 'tec.geste.vercel' } : {});
const Gestes = React.createContext({});
// (22 déc.) Une réponse « ok » qui n'a pas la forme de la route (vide, tronquée, autre version) n'est JAMAIS rendue :
// elle plantait l'écran (`d.limites.length`). Elle devient « — » avec la raison `forme`.
export const formeTechnique = (j) => !!(j && j.ok && Array.isArray(j.limites));
const txtRaison = (r) => tr(RAISONS.includes(r) ? 'tec.raison.' + r : 'tec.raison.base');
const jourCourt = (j) => dateLoc(j + 'T12:00:00Z', { day: 'numeric', month: 'short' });
const pct = (a, b) => (b > 0 && a != null ? Math.round((a / b) * 100) : null);
const pctTxt = (p) => (p == null ? '—' : nombre(p) + '\u00a0%');
// Les octets dans la langue de l'app (Intl : « 257,5 Mo », « 257.5 MB »).
export function octets(n) {
  if (n == null || !Number.isFinite(Number(n))) return '—';
  const v = Number(n), U = [['gigabyte', 1024 ** 3], ['megabyte', 1024 ** 2], ['kilobyte', 1024]];
  const [u, d] = U.find(([, x]) => v >= x) || ['byte', 1];
  try { return new Intl.NumberFormat(localeCourante(), { style: 'unit', unit: u, unitDisplay: 'short', maximumFractionDigits: v / d >= 100 ? 0 : 1 }).format(v / d); } catch (_) { return nombre(Math.round(v / d)); }
}
const compact = (n) => { if (n == null) return '—'; try { return new Intl.NumberFormat(localeCourante(), { notation: 'compact', maximumFractionDigits: 1 }).format(n); } catch (_) { return nombre(n); } };
const quand = (iso) => { if (!iso) return tr('tec.c.jamais'); const t = Date.parse(iso); if (!Number.isFinite(t)) return '—'; const j = Math.floor((Date.now() - t) / 864e5); try { return new Intl.RelativeTimeFormat(localeCourante(), { numeric: 'auto', style: 'short' }).format(-j, 'day'); } catch (_) { return jourCourt(jourParis(t)); } };
const valeurLimite = (cle, v) => (v == null ? null : /Disque|Egress|Stockage|Transfert/.test(cle) ? octets(v) : compact(v));

// « — » avec sa raison, et le geste qui débloque (replié sous « Pourquoi ? »).
function PasSu({ raison, attrs = null }) {
  const g = React.useContext(Gestes)[raison];
  return (
    <div className="n-tec-passu" data-tec-passu={raison || 'base'} {...(attrs || {})}>
      <p><b aria-hidden="true">—</b> {txtRaison(raison)}</p>
      {g ? <details><summary>{tr('tec.pourquoi')}</summary><p>{tr(g)}</p></details> : null}
    </div>
  );
}

// La courbe d'une série (30 jours) : aire légère, trait de 2 px, maximum écrit en haut, premier et dernier jour dessous.
function Courbe({ points, titre, format = nombre, attrs = null }) {
  const L = Array.isArray(points) ? points : [];
  const W = 300, H = 96, HAUT = 6, BAS = 90;
  const max = Math.max(0, ...L.map((p) => Number(p.n) || 0));
  const x = (i) => (L.length > 1 ? (i * W) / (L.length - 1) : 0);
  const y = (v) => (max > 0 ? BAS - ((BAS - HAUT) * v) / max : BAS);
  const ligne = L.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(Number(p.n) || 0).toFixed(1)).join(' ');
  const aire = L.length > 1 ? `${ligne} L${W},${H} L0,${H} Z` : '';
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length);
  const vu = ti != null && L[ti] ? L[ti] : L[L.length - 1];
  const id = React.useId().replace(/:/g, '');
  return (
    <figure className="n-tec-courbe" role="img" aria-label={tr('tec.courbe.aria', { titre, n: L.length })} {...(attrs || {})} data-tec-courbe={L.length}>
      <figcaption className="n-tec-axe-haut"><span>{titre}</span><span>{max > 0 ? format(max) : ''}</span></figcaption>
      <div className="n-tec-courbe-zone" {...tAttrs}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs><linearGradient id={'a' + id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".16"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
          <line x1="0" y1={BAS} x2={W} y2={BAS} className="n-tec-base" vectorEffect="non-scaling-stroke"/>
          {aire ? <path d={aire} fill={`url(#a${id})`}/> : null}
          {ligne ? <path d={ligne} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/> : null}
        </svg>
        {ti != null && L[ti] ? <span className="n-tec-trait" style={{ left: (x(ti) / W) * 100 + '%' }} aria-hidden="true"><i style={{ top: (y(Number(L[ti].n) || 0) / H) * 100 + '%' }}/></span> : null}
      </div>
      <div className="n-tec-axe-bas" aria-hidden="true"><span>{L[0] ? jourCourt(L[0].jour) : '\u00a0'}</span><span>{L.length ? jourCourt(L[L.length - 1].jour) : ''}</span></div>
      <p className="n-tec-legende">{vu ? tr('tec.courbe.leg', { jour: jourCourt(vu.jour), v: format(Number(vu.n) || 0) }) : '\u00a0'}</p>
    </figure>
  );
}

// Les bâtons d'une série par jour (la grammaire de Ma journée : aujourd'hui à l'encre, le reste en trace, toucher = la valeur).
function Batons({ points, titre, format = nombre, attrs = null }) {
  const L = Array.isArray(points) ? points : [];
  const max = Math.max(1, ...L.map((x) => Number(x.n) || 0));
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length, true);
  const vu = ti != null && L[ti] ? L[ti] : L[L.length - 1];
  return (
    <figure className="n-tec-batons-bloc" {...(attrs || {})} data-tec-batons={L.length}>
      <figcaption className="n-tec-axe-haut"><span>{titre}</span><span>{format(max)}</span></figcaption>
      <div className={'n-tec-batons' + (ti != null ? ' is-touche' : '')} style={{ gridTemplateColumns: `repeat(${Math.max(1, L.length)}, minmax(0, 1fr))` }} role="img" aria-label={tr('tec.courbe.aria', { titre, n: L.length })} {...tAttrs}>
        {L.map((x, k) => <span key={x.jour} className={'n-tec-baton' + (k === L.length - 1 ? ' on' : '') + (k === ti ? ' touche' : '')} data-n={x.n}><i style={{ height: (Number(x.n) > 0 ? Math.max(3, Math.round(((Number(x.n) || 0) / max) * 100)) : 0) + '%' }}/></span>)}
      </div>
      <div className="n-tec-axe-bas" aria-hidden="true"><span>{L[0] ? jourCourt(L[0].jour) : '\u00a0'}</span><span>{L.length ? jourCourt(L[L.length - 1].jour) : ''}</span></div>
      <p className="n-tec-legende">{vu ? tr('tec.courbe.leg', { jour: jourCourt(vu.jour), v: format(Number(vu.n) || 0) }) : '\u00a0'}</p>
    </figure>
  );
}

// Une barre horizontale : libellé, barre, valeur (et la part du total, facultative).
function Barres({ lignes, attrs = null, plafond = null }) {
  const max = plafond || Math.max(1, ...lignes.map((l) => Number(l.n) || 0));
  return (
    <div className="n-tec-barres" {...(attrs || {})}>
      {lignes.map((l) => (
        <div key={l.cle} className="n-tec-barre" data-tec-barre={l.cle}>
          <span className="n-tec-barre-l" title={l.libelle}>{l.libelle}</span>
          <span className="n-tec-barre-t" aria-hidden="true"><i style={{ width: Math.max(Number(l.n) > 0 ? 1.5 : 0, ((Number(l.n) || 0) / max) * 100) + '%' }}/></span>
          <b className="n-tec-barre-v">{l.texte != null ? l.texte : nombre(l.n)}</b>
        </div>
      ))}
    </div>
  );
}

// La petite courbe d'une rangée (14 jours d'écritures), sans axe : la forme seulement, la valeur est à côté.
function Etincelle({ valeurs }) {
  const V = Array.isArray(valeurs) ? valeurs : [];
  if (V.length < 2) return <span className="n-tec-etincelle" aria-hidden="true"/>;
  const max = Math.max(1, ...V), W = 64, H = 20;
  const d = V.map((v, i) => (i ? 'L' : 'M') + ((i * W) / (V.length - 1)).toFixed(1) + ',' + (H - 2 - ((H - 4) * v) / max).toFixed(1)).join(' ');
  return <svg className="n-tec-etincelle" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/></svg>;
}

// Une jauge actuel / plafond : à l'encre ; au-delà de 80 %, le point ambre (un geste à faire).
function Jauge({ part }) {
  const p = part == null ? null : Math.max(0, Math.min(100, part));
  return <span className={'n-tec-jauge' + (p != null && p >= 80 ? ' is-haut' : '')} aria-hidden="true"><i style={{ width: (p == null ? 0 : Math.max(p > 0 ? 1.5 : 0, p)) + '%' }}/></span>;
}

// La carte des cohortes : une rangée par semaine d'inscription, une case par semaine écoulée, la part active (une teinte, 5 paliers).
function Cohortes({ semaines }) {
  const S = Array.isArray(semaines) ? semaines.filter((s) => s.taille > 0) : [];
  const largeur = Math.max(1, ...S.map((s) => s.actifs.length));
  if (!S.length) return <p className="n-tec-note">{tr('tec.p.cohorte.vide')}</p>;
  const palier = (p) => (p == null || p <= 0 ? 0 : Math.min(4, Math.ceil(p / 25)));
  return (
    <div className="n-tec-cohortes" role="table" aria-label={tr('tec.p.cohorte.aria')} data-tec-cohortes={S.length} style={{ '--n-tec-col': largeur }}>
      <div className="n-tec-coh-tete" role="row"><span role="columnheader"/><span role="columnheader"/>{Array.from({ length: largeur }, (_, k) => <span key={'S' + k} role="columnheader">S{k}</span>)}</div>
      {S.map((s) => (
        <div key={s.semaine} className="n-tec-coh-ligne" role="row">
          <span role="rowheader" className="n-tec-coh-sem">{jourCourt(s.semaine)}</span>
          <span role="cell" className="n-tec-coh-taille">{nombre(s.taille)}</span>
          {Array.from({ length: largeur }, (_, k) => {
            const v = s.actifs[k]; const p = v == null ? null : pct(v, s.taille);
            return <span key={'S' + k} role="cell" className="n-tec-coh-case" data-p={v == null ? '' : palier(p)} title={v == null ? '' : `${tr('tec.p.cohorte.semaine', { jour: jourCourt(s.semaine) })} · S${k} · ${pctTxt(p)}`}>{v == null ? '' : p}</span>;
          })}
        </div>
      ))}
    </div>
  );
}

const TRIS = ['octets', 'ecritures30', 'joursActifs30', 'fiabilite', 'lectures30', 'actionsJour', 'notifs30', 'emails30', 'connecte'];
function TableComptes({ comptes, octetsBase }) {
  const [tri, setTri] = React.useState('octets');
  const [sens, setSens] = React.useState(-1);
  const val = (c, k) => (k === 'connecte' ? (c.connecte ? Date.parse(c.connecte) : -1) : c[k] == null ? -1 : c[k]);
  const L = [...comptes].sort((a, b) => (val(a, tri) - val(b, tri)) * sens || String(a.email).localeCompare(String(b.email)));
  const choisir = (k) => { if (k === tri) setSens(-sens); else { setTri(k); setSens(-1); } };
  const sitesTxt = (c) => ['vinted', 'lbc', 'ebay', 'vc'].map((s) => (c.sites[s] ? `${tr('tec.s.site.' + s)} ${c.sites[s]}` : null)).filter(Boolean).join(' · ') || '—';
  const offre = (c) => (c.abonnement === null ? '—' : !c.abonnement ? tr('tec.c.sans') : `${c.abonnement.plan || c.abonnement.statut || '?'}${c.abonnement.test ? ' · ' + tr('tec.c.essai') : ''}`);
  const ext = (c) => (c.extension === null ? '—' : c.extension ? c.extension.version || tr('tec.s.inconnue') : tr('tec.c.sans'));
  const nb = (v) => (v == null ? '—' : nombre(v));
  if (!L.length) return <p className="n-tec-note">{tr('tec.c.vide')}</p>;
  return (
    <>
      <div className="n-tec-tri" role="group" aria-label={tr('tec.c.tri')}>
        {TRIS.map((k) => <button key={k} type="button" className="n-tec-puce" aria-pressed={tri === k} onClick={() => choisir(k)} data-tec-tri={k}>{tr('tec.c.t.' + k)}{tri === k ? <span aria-hidden="true">{sens < 0 ? ' ↓' : ' ↑'}</span> : null}</button>)}
      </div>
      <div className="n-tec-table-zone">
        <table className="n-tec-table" data-tec-comptes={L.length} data-tec-tri-actif={tri}>
          <thead><tr>
            <th scope="col">{tr('tec.c.compte')}</th>
            {['octets', 'ecritures30', 'joursActifs30', 'fiabilite', 'lectures30', 'actionsJour', 'notifs30', 'emails30', 'connecte'].map((k) => <th key={k} scope="col" aria-sort={tri === k ? (sens < 0 ? 'descending' : 'ascending') : 'none'}><button type="button" onClick={() => choisir(k)}>{tr('tec.c.t.' + k)}</button></th>)}
          </tr></thead>
          <tbody>{L.map((c) => (
            <tr key={c.id} data-tec-compte="" data-octets={c.octets == null ? '' : c.octets}>
              <th scope="row"><span className="n-tec-mail">{c.email || '—'}</span>{c.proprietaire ? <span className="n-tec-toi">{tr('tec.c.toi')}</span> : null}<small className="n-tec-gris">{sitesTxt(c)} · {ext(c)} · {offre(c)}</small></th>
              <td><b>{octets(c.octets)}</b><small>{octetsBase && c.octets != null ? tr('tec.c.part', { p: pctTxt(pct(c.octets, octetsBase)) }) : nb(c.lignes)}</small></td>
              <td><span className="n-tec-avec-etincelle"><Etincelle valeurs={c.courbe}/>{nb(c.ecritures30)}</span></td>
              <td>{nb(c.joursActifs30)}</td><td data-tec-fiab={c.fiabilite == null ? '' : c.fiabilite}>{c.fiabilite == null ? '—' : pctTxt(c.fiabilite)}{c.fiabiliteFaibles && c.fiabiliteFaibles.length ? <small>{c.fiabiliteFaibles.join(' · ')}</small> : null}</td><td>{nb(c.lectures30)}</td><td>{nb(c.actionsJour)}</td>
              <td>{nb(c.notifs30)}{c.notifsEchec30 ? <small>{tr('tec.s.depErreurs', { n: nombre(c.notifsEchec30) })}</small> : null}</td>
              <td>{nb(c.emails30)}</td><td>{quand(c.connecte)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      {/* Le téléphone : une carte par compte, le tri choisi au-dessus. */}
      <div className="n-tec-cartes" data-tec-cartes={L.length}>
        {L.map((c) => (
          <div key={c.id} className="n-tec-carte" data-tec-carte="">
            <div className="n-tec-carte-tete"><span className="n-tec-mail">{c.email || '—'}</span>{c.proprietaire ? <span className="n-tec-toi">{tr('tec.c.toi')}</span> : null}<Etincelle valeurs={c.courbe}/></div>
            <div className="n-tec-carte-chiffres">
              <span><b>{octets(c.octets)}</b><small>{tr('tec.c.t.octets')}</small></span>
              <span><b>{nb(c.ecritures30)}</b><small>{tr('tec.c.t.ecritures30')}</small></span>
              <span><b>{nb(c.joursActifs30)}</b><small>{tr('tec.c.t.joursActifs30')}</small></span>
              <span><b>{tri === 'octets' || tri === 'ecritures30' || tri === 'joursActifs30' ? nb(c.lectures30) : tri === 'connecte' ? quand(c.connecte) : nb(c[tri])}</b><small>{tr('tec.c.t.' + (['octets', 'ecritures30', 'joursActifs30'].includes(tri) ? 'lectures30' : tri))}</small></span>
            </div>
            <p className="n-tec-carte-pied">{sitesTxt(c)} · {ext(c)} · {offre(c)} · {quand(c.connecte)}</p>
          </div>
        ))}
      </div>
      <p className="n-tec-note">{tr('tec.c.periode')}</p>
    </>
  );
}

export default function AdminTechnique({ entetes = () => ({}), proprio = false }) {
  const gestes = React.useMemo(() => gestesPour(proprio), [proprio]);
  const [d, setD] = React.useState(undefined);
  const [onglet, setOnglet] = React.useState('limites');
  const lire = React.useCallback(async (frais = false) => {
    setD((x) => (x && !x.erreur ? { ...x, relecture: true } : undefined));
    try {
      const r = await fetch(ROUTE + (frais ? '&frais=1' : ''), { headers: entetes(), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      setD(r.ok && formeTechnique(j) ? j : { erreur: r.ok && j && j.ok ? 'forme' : (j && j.raison) || 'base' });
    } catch (_) { setD({ erreur: 'base' }); }
  }, [entetes]);
  React.useEffect(() => { lire(false); }, [lire]);

  if (d && d.erreur) {
    return (
      <div className="n-v4-pil n-tec" data-admin-technique="" data-tec-etat="erreur">
        <GrandChiffre libelle={tr('tec.heros')} valeur={null} sous={txtRaison(d.erreur)}/>
        <button type="button" className="n-v4-pil-relire" onClick={() => lire(true)} data-tec-relire="">{tr('tec.relire')}</button>
      </div>
    );
  }
  const lecture = d === undefined;
  const R = (d && d.raisons) || {};
  const pr = d && d.premiereTechnique;
  const nomLimite = (c) => tr('tec.l.' + c);
  const heros = lecture ? undefined : pr ? '≈\u202f' + nombre(pr.casseA) : null;
  const sousHeros = lecture ? '' : pr ? tr('tec.heros.sous', { quoi: nomLimite(pr.cle), n: d.vendeursActifs == null ? '—' : nombre(d.vendeursActifs) }) : tr('tec.heros.inconnu');
  const contrat = d && d.premiere && d.premiere.sorte === 'contrat';
  const b = d && d.base;
  const act = d && d.activite;
  const moyEcritures = act ? Math.round(act.reduce((s, x) => s + x.ecritures, 0) / Math.max(1, act.length)) : null;
  const plant30 = d && d.plantages ? d.plantages.reduce((s, x) => s + x.n, 0) : null;
  const disque = d && (d.limites || []).find((l) => l.cle === 'supabaseDisque');
  const cases = [
    { cle: 'base', valeur: lecture ? undefined : b ? octets(b.octets) : null, libelle: tr('tec.case.base'), sous: b && disque && disque.part != null ? pctTxt(disque.part) + ' / ' + octets(disque.plafond) : '', onClick: () => setOnglet('base'), attrs: { 'data-tec-case': 'base' } },
    { cle: 'actifs', valeur: lecture ? undefined : d.vendeursActifs == null ? null : nombre(d.vendeursActifs), libelle: tr('tec.case.actifs'), sous: d && d.comptes ? tr('tec.case.actifs.sous', { n: nombre(d.comptes.length) }) : '', onClick: () => setOnglet('comptes'), attrs: { 'data-tec-case': 'actifs' } },
    { cle: 'ecritures', valeur: lecture ? undefined : moyEcritures == null ? null : compact(moyEcritures), libelle: tr('tec.case.ecritures'), sous: '', onClick: () => setOnglet('produit'), attrs: { 'data-tec-case': 'ecritures' } },
    { cle: 'erreurs', valeur: lecture ? undefined : plant30 == null ? null : nombre(plant30), libelle: tr('tec.case.erreurs'), sous: '', onClick: () => setOnglet('services'), attrs: { 'data-tec-case': 'erreurs' } },
  ];

  return (
    <Gestes.Provider value={gestes}>
    <div className="n-v4-pil n-tec" data-admin-technique="" data-tec-etat={lecture ? 'lecture' : 'lu'} aria-busy={lecture ? 'true' : undefined}>
      <GrandChiffre libelle={tr('tec.heros')} valeur={heros} unite={pr ? tr('tec.heros.unite') : ''} sous={sousHeros} attrs={{ 'data-tec-heros': pr ? String(pr.casseA) : '' }}/>
      <p className={'n-tec-contrat' + (contrat ? '' : ' is-vide')} data-tec-contrat={contrat ? '1' : ''}>{contrat ? <><i aria-hidden="true"/>{tr('tec.contrat')}</> : '\u00a0'}</p>
      <DuoCases cases={cases} attrs={{ 'data-tec-cases': '' }}/>

      <div className="n-tec-onglets" role="tablist" aria-label={tr('tec.onglets')}>
        {ONGLETS.map((o) => <button key={o} type="button" role="tab" aria-selected={onglet === o} className="n-tec-onglet" onClick={() => setOnglet(o)} data-tec-onglet={o}>{tr('tec.o.' + o)}</button>)}
      </div>

      <section className="n-tec-section" role="tabpanel" data-tec-section={onglet} aria-busy={lecture ? 'true' : undefined}>
        {lecture ? <div className="n-tec-squelette" aria-hidden="true"><span/><span/><span/><span/></div> : null}

        {!lecture && onglet === 'limites' ? <>
          <Lab>{tr('tec.l.titre')}</Lab>
          <div className="n-tec-limites" data-tec-limites={(d.limites || []).length}>
            {[...(d.limites || [])].sort((x, y) => (x.casseA == null) - (y.casseA == null) || (x.casseA || 0) - (y.casseA || 0)).map((l) => (
              <div key={l.cle} className={'n-tec-limite' + (pr && pr.cle === l.cle ? ' is-premiere' : '')} data-tec-limite={l.cle} data-casse={l.casseA == null ? '' : l.casseA}>
                <div className="n-tec-limite-tete">
                  <span className="n-tec-limite-nom">{nomLimite(l.cle)}<small>{tr('tec.l.sorte.' + l.sorte)}</small></span>
                  <b className="n-tec-limite-casse">{l.casseA != null ? tr('tec.l.casseA', { n: compact(l.casseA) }) : l.actuel != null && !l.croit ? <span className="n-tec-gris">{tr('tec.l.ne-grandit-pas')}</span> : '—'}</b>
                </div>
                <Jauge part={l.part}/>
                <div className="n-tec-limite-pied">
                  <span>{l.actuel == null ? <span className="n-tec-gris">— {txtRaison(l.raison)}</span> : `${valeurLimite(l.cle, l.actuel)} / ${valeurLimite(l.cle, l.plafond)}`}</span>
                  {l.croit ? <span className="n-tec-proj">{l.projection.map((p) => <span key={p.vendeurs} data-tec-proj={p.vendeurs}><small>{compact(p.vendeurs)}</small>{p.valeur == null ? '—' : valeurLimite(l.cle, p.valeur)}</span>)}</span> : null}
                </div>
                {l.actuel == null && gestes[l.raison] ? <details className="n-tec-geste"><summary>{tr('tec.pourquoi')}</summary><p>{tr(gestes[l.raison])}</p></details> : null}
              </div>
            ))}
          </div>
          <Lab>{tr('tec.l.etudies')}</Lab>
          <ListeChiffres attrs={{ 'data-tec-etudies': '' }} lignes={d.etudies.map((s) => ({ cle: s.cle, libelle: nomLimite(s.cle), valeur: s.sorte === 'contrat' ? tr('tec.l.sorte.contrat') : tr('tec.l.casseA', { n: '≈\u202f' + nombre(s.casseA) }) }))}/>
          <p className="n-tec-note">{tr('tec.l.regle')}</p>
        </> : null}

        {!lecture && onglet === 'fiabilite' ? (() => {
          const f = d.fiabilite;
          // (24 déc.) Les cassures où le VENDEUR n'a rien à faire (« On corrige ») : plus poussées chez lui, montrées ici.
          const P = Array.isArray(d.pannesSite) ? d.pannesSite : null;
          const pannes = d.pannesSite === undefined ? null : <>
            <Lab>{tr('tec.f.pannes')}</Lab>
            {P == null ? <PasSu raison={R.pannesSite}/> : P.length ? <ListeChiffres attrs={{ 'data-tec-pannes': P.length }} lignes={P.map((x) => ({ cle: x.cle, libelle: `${x.site} · ${x.flux.join(', ') || '—'}`, valeur: tr('tec.f.pannes.ligne', { n: nombre(x.vendeurs), jour: jourCourt(jourParis(Date.parse(x.depuis))) }) }))}/> : <p className="n-tec-note" data-tec-pannes="0">{tr('tec.f.pannes.vide')}</p>}
          </>;
          if (!f || !f.mesures) return <>{pannes}<PasSu raison={R.fiabilite}/></>;
          const tj = (f.tendance || []).filter((x) => x.partSur != null);
          const auj = tj.length ? tj[tj.length - 1] : null;
          return <>
            {pannes}
            <GrandChiffre libelle={tr('tec.f.titre')} valeur={auj ? pctTxt(auj.partSur) : null} sous={tr('tec.f.sous', { n: nombre(f.mesures) })} attrs={{ 'data-tec-fiab-heros': auj ? String(auj.partSur) : '' }}/>
            <Lab>{tr('tec.f.notions')}</Lab>
            <Barres plafond={100} attrs={{ 'data-tec-fiab-notions': f.notions.length }} lignes={f.notions.map((o) => ({ cle: o.notion, libelle: o.notion, n: o.partSur, texte: `${pctTxt(o.partSur)} · ${nombre(o.utilisateurs)}` }))}/>
            <p className="n-tec-note">{tr('tec.f.etats')}</p>
            <Lab>{tr('tec.f.raisons')}</Lab>
            {f.raisons.length ? <ListeChiffres attrs={{ 'data-tec-fiab-raisons': f.raisons.length }} lignes={f.raisons.map((x) => ({ cle: x.raison, libelle: x.raison, valeur: tr('tec.s.comptes', { n: nombre(x.n) }) }))}/> : <p className="n-tec-note">{tr('tec.vide')}</p>}
            {tj.length > 1 ? <Courbe titre={tr('tec.f.tendance')} points={tj.map((x) => ({ jour: x.jour, n: x.partSur }))} format={(v) => pctTxt(v)} attrs={{ 'data-tec-fiab-tendance': tj.length }}/> : <p className="n-tec-note">{tr('tec.vide')}</p>}
            <Lab>{tr('tec.f.faibles')}</Lab>
            {(() => { const L = (d.comptes || []).filter((c) => c.fiabilite != null).sort((x, y) => x.fiabilite - y.fiabilite).slice(0, 8); return L.length ? <ListeChiffres attrs={{ 'data-tec-fiab-comptes': L.length }} lignes={L.map((c) => ({ cle: c.id, libelle: `${c.email || '—'}${c.fiabiliteFaibles && c.fiabiliteFaibles.length ? ' · ' + c.fiabiliteFaibles.join(', ') : ''}`, valeur: pctTxt(c.fiabilite) }))}/> : null; })()}
          </>;
        })() : null}

        {!lecture && onglet === 'base' ? (!b ? <PasSu raison={R.base}/> : <>
          <GrandChiffre libelle={tr('tec.b.taille')} valeur={octets(b.octets)} sous={tr('tec.b.sous', { fichiers: b.stockage ? octets(b.stockage.octets) : '—', connexions: b.connexions ? nombre(b.connexions.total) : '—', max: b.maxConnexions == null ? '—' : nombre(b.maxConnexions) })} attrs={{ 'data-tec-taille': String(b.octets || '') }}/>
          <Lab>{tr('tec.b.schemas')}</Lab>
          <Barres attrs={{ 'data-tec-schemas': '' }} lignes={b.schemas.slice(0, 8).map((s) => ({ cle: s.schema, libelle: s.schema, n: s.octets, texte: octets(s.octets) }))}/>
          <Lab>{tr('tec.b.familles')}</Lab>
          <Barres attrs={{ 'data-tec-familles': '' }} lignes={b.familles.slice(0, 15).map((f) => ({ cle: f.famille, libelle: `${f.famille} · ${compact(f.lignes)}`, n: f.octets, texte: octets(f.octets) }))}/>
          <Lab>{tr('tec.b.tables')}</Lab>
          <div className="n-tec-table-zone n-tec-toujours">
            <table className="n-tec-table n-tec-table-base" data-tec-tables={b.tables.length}>
              <thead><tr><th scope="col">{tr('tec.b.table')}</th><th scope="col">{tr('tec.b.taille.col')}</th><th scope="col">{tr('tec.b.index')}</th><th scope="col">{tr('tec.b.lignes')}</th><th scope="col">{tr('tec.b.mortes')}</th></tr></thead>
              <tbody>{b.tables.slice(0, 15).map((t) => <tr key={t.schema + '.' + t.table}><th scope="row"><span className="n-tec-gris">{t.schema}.</span>{t.table}</th><td>{octets(t.octets)}</td><td>{octets(t.index)}</td><td>{compact(t.lignes)}</td><td className={t.lignes && t.mortes / Math.max(1, t.lignes) > 0.2 ? 'n-tec-geste-txt' : undefined}>{compact(t.mortes)}</td></tr>)}</tbody>
            </table>
          </div>
          <Lab>{tr('tec.b.connexions')}</Lab>
          {b.connexions ? <Barres lignes={['actives', 'inactives', 'transaction', 'autres'].map((k) => ({ cle: k, libelle: tr('tec.b.c.' + k), n: b.connexions[k] || 0 }))}/> : <PasSu raison="base"/>}
          <Lab>{tr('tec.b.requetes')}</Lab>
          {b.requetes ? <ListeChiffres attrs={{ 'data-tec-requetes': b.requetes.length }} lignes={b.requetes.map((q, k) => ({ cle: 'q' + k, libelle: `${q.op} ${q.cible} · ${tr('tec.b.appels', { n: compact(q.appels) })}`, valeur: tr('tec.b.moyenne', { ms: nombre(q.moyenneMs) }) }))}/> : <PasSu raison={R.requetes}/>}
          <Lab>{tr('tec.b.crons')}</Lab>
          {b.crons ? <ListeChiffres attrs={{ 'data-tec-crons': b.crons.length }} lignes={b.crons.map((c) => ({ cle: c.nom, libelle: `${c.nom} · ${c.passages7 == null ? '—' : tr('tec.b.cron.passages', { n: nombre(c.passages7) })}${c.echecs7 ? ' · ' + tr('tec.b.cron.echecs', { n: nombre(c.echecs7) }) : ''}`, valeur: c.dernier ? `${tr(c.dernier.etat === 'failed' ? 'tec.b.cron.ko' : 'tec.b.cron.ok')} · ${nombre(c.dernier.dureeMs || 0)} ms` : null }))}/> : <PasSu raison={R.crons}/>}
        </>) : null}

        {!lecture && onglet === 'services' ? <>
          <Lab>{tr('tec.s.supabase')}</Lab>
          {d.supabase ? <>
            {d.supabase.apiJours && d.supabase.apiJours.length ? <Courbe titre={tr('tec.s.api')} points={d.supabase.apiJours.map((x) => ({ jour: x.jour, n: x.rest + x.auth + x.stockage + x.tempsReel }))} format={compact} attrs={{ 'data-tec-api': '' }}/> : null}
            <ListeChiffres lignes={[
              { cle: 'eg', libelle: tr('tec.s.egress'), valeur: d.supabase.egress7j == null ? null : octets(d.supabase.egress7j) },
              { cle: 'pl', libelle: tr('tec.s.plan'), valeur: d.supabase.plan },
            ]}/>
          </> : <PasSu raison={R.supabase}/>}
          <Lab>{tr('tec.s.vercel')}</Lab>
          {d.vercel ? <>
            {d.vercel.deploiements ? <Batons titre={tr('tec.s.deploiements')} points={d.vercel.deploiements.jours} attrs={{ 'data-tec-deploiements': d.vercel.deploiements.h24 }}/> : null}
            <ListeChiffres lignes={[
              { cle: 'd24', libelle: tr('tec.s.dep24', { n: d.vercel.deploiements ? nombre(d.vercel.deploiements.h24) : '—' }), valeur: d.vercel.deploiements ? tr('tec.s.depErreurs', { n: nombre(d.vercel.deploiements.erreurs24 || 0) }) : null },
              { cle: 'inv', libelle: tr('tec.s.invocations'), valeur: d.vercel.services && d.vercel.services.invocations ? compact(d.vercel.services.invocations.quantite) : null },
              { cle: 'tr', libelle: tr('tec.s.transfert'), valeur: d.vercel.services && d.vercel.services.transfert ? compact(d.vercel.services.transfert.quantite) + ' ' + (d.vercel.services.transfert.unite || '') : null },
            ]}/>
          </> : <PasSu raison={R.vercel}/>}
          <Lab>{tr('tec.s.emails')}</Lab>
          {d.emails ? <>
            <Batons titre={tr('tec.s.emails')} points={d.emails.map((e) => ({ jour: e.jour, n: e.recus }))} attrs={{ 'data-tec-emails': d.emails.reduce((s, e) => s + e.recus, 0) }}/>
            <ListeChiffres lignes={['ranges', 'aVerifier', 'erreurs', 'misDeCote'].map((k) => ({ cle: k, libelle: tr('tec.s.emails.' + k), valeur: nombre(d.emails.reduce((s, e) => s + e[k], 0)) }))}/>
          </> : <PasSu raison={R.emails}/>}
          <Lab>{tr('tec.s.notifs')}</Lab>
          {d.notifications ? <>
            <Batons titre={tr('tec.s.notifs')} points={d.notifications.map((x) => ({ jour: x.jour, n: x.envoyees + x.echecs + x.silencieuses }))} attrs={{ 'data-tec-notifs': '' }}/>
            <ListeChiffres lignes={['envoyees', 'echecs', 'silencieuses'].map((k) => ({ cle: k, libelle: tr('tec.s.notifs.' + k), valeur: nombre(d.notifications.reduce((s, x) => s + x[k], 0)) }))}/>
          </> : <PasSu raison={R.notifications}/>}
          <Lab>{tr('tec.s.extension')}</Lab>
          {d.extension ? <>
            <ListeChiffres attrs={{ 'data-tec-versions': d.extension.versions.length }} lignes={d.extension.versions.slice(0, 6).map((v) => ({ cle: v.version, libelle: v.version === 'aucune' ? tr('tec.s.aucune') : v.version === 'inconnue' ? tr('tec.s.inconnue') : v.version, valeur: tr('tec.s.comptes', { n: nombre(v.comptes) }) }))}/>
            {d.extension.lectures ? <>
              <Batons titre={tr('tec.s.lectures')} points={d.extension.lectures.map((x) => ({ jour: x.jour, n: x.vinted + x.lbc + x.ebay + x.vc }))} attrs={{ 'data-tec-lectures': '' }}/>
              <Barres lignes={['vinted', 'lbc', 'ebay', 'vc'].map((s) => ({ cle: s, libelle: tr('tec.s.site.' + s), n: d.extension.lectures.reduce((t, x) => t + x[s], 0) }))}/>
            </> : <PasSu raison={R.base}/>}
            {d.extension.budgets ? <DuoCases cases={['actionsHeure', 'lecturesHeure', 'actionsJour'].map((k) => ({ cle: k, valeur: nombre(d.extension.budgets[k]), libelle: tr('tec.s.b.' + k) }))}/> : null}
          </> : <PasSu raison={R.comptes}/>}
          <Lab>{tr('tec.s.plantages')}</Lab>
          {d.plantages ? <>
            <Batons titre={tr('tec.s.plantages')} points={d.plantages.map((x) => ({ jour: x.jour, n: x.n }))} attrs={{ 'data-tec-plantages': plant30 }}/>
            {d.plantages.some((x) => x.ecranTombe) ? <p className="n-tec-note n-tec-geste-txt">{tr('tec.s.ecranTombe', { n: nombre(d.plantages.reduce((s, x) => s + x.ecranTombe, 0)) })}</p> : null}
          </> : <PasSu raison={R.plantages}/>}
        </> : null}

        {!lecture && onglet === 'comptes' ? (!d.comptes ? <PasSu raison={R.comptes}/> : <>
          <Lab>{tr('tec.c.top')}</Lab>
          {d.comptes.some((c) => c.octets != null) ? <Barres attrs={{ 'data-tec-top': '' }} lignes={[...d.comptes].filter((c) => c.octets).sort((x, y) => y.octets - x.octets).slice(0, 5).map((c) => ({ cle: c.id, libelle: c.email || '—', n: c.octets, texte: octets(c.octets) }))}/> : <PasSu raison={R.base}/>}
          <Lab>{tr('tec.c.titre')}</Lab>
          <TableComptes comptes={d.comptes} octetsBase={b ? Math.max((b.familles || []).reduce((s, f) => s + (f.octets || 0), 0), d.comptes.reduce((s, c) => s + (c.octets || 0), 0)) : null}/>
        </>) : null}

        {!lecture && onglet === 'produit' ? (() => {
          const p = d.produit || {}, e = p.entonnoir, co = p.cohortes, ar = p.argent;
          const app = act ? ['ordinateur', 'iphone', 'android', 'autre'].map((k) => ({ cle: k, libelle: tr('tec.p.a.' + k), n: act.reduce((s, x) => s + x[k], 0) })) : null;
          const totalApp = app ? app.reduce((s, x) => s + x.n, 0) : 0;
          return <>
            <Lab>{tr('tec.p.entonnoir')}</Lab>
            {e ? <Barres attrs={{ 'data-tec-entonnoir': e.inscrits }} lignes={['inscrits', 'extension', 'compte_relie', 'lecture', 'action', 'payant'].map((k) => ({ cle: k, libelle: tr('tec.p.e.' + k), n: e[k] || 0, texte: `${nombre(e[k] || 0)} · ${pctTxt(pct(e[k] || 0, e.inscrits))}` }))}/> : <PasSu raison={R.entonnoir}/>}
            <Lab>{tr('tec.p.retention')}</Lab>
            {co ? <DuoCases attrs={{ 'data-tec-retention': '' }} cases={['j1', 'j7', 'j30'].map((k) => ({ cle: k, valeur: co[k] && co[k].eligibles ? pctTxt(pct(co[k].retenus, co[k].eligibles)) : null, libelle: tr('tec.p.r.' + k), sous: co[k] ? tr('tec.p.r.sur', { r: nombre(co[k].retenus || 0), e: nombre(co[k].eligibles || 0) }) : '' }))}/> : <PasSu raison={R.cohortes}/>}
            {co ? <><Lab>{tr('tec.p.cohortes')}</Lab><Cohortes semaines={co.semaines}/></> : null}
            <Lab>{tr('tec.p.actifs')}</Lab>
            {act ? <Courbe titre={tr('tec.p.actifs')} points={act.map((x) => ({ jour: x.jour, n: x.vendeurs }))} attrs={{ 'data-tec-dau': '' }}/> : <PasSu raison={R.activite}/>}
            {app && totalApp ? <><Lab>{tr('tec.p.appareils')}</Lab><Barres lignes={app.map((x) => ({ ...x, texte: pctTxt(pct(x.n, totalApp)) }))}/></> : null}
            {p.ecrans && p.ecrans.length ? <><Lab>{tr('tec.p.ecrans')}</Lab><Barres lignes={p.ecrans.slice(0, 10).map((x) => ({ cle: x.ecran, libelle: x.ecran, n: x.ouvertures }))}/></> : null}
            {p.gestes && p.gestes.length ? <><Lab>{tr('tec.p.gestes')}</Lab><Barres lignes={p.gestes.slice(0, 10).map((x) => ({ cle: x.geste, libelle: x.geste, n: x.n }))}/></> : null}
            {p.ecrit && p.ecrit.length ? <><Lab>{tr('tec.p.ecrit')}</Lab><Barres lignes={p.ecrit.slice(0, 10).map((x) => ({ cle: x.famille, libelle: x.famille, n: x.ecritures, texte: compact(x.ecritures) }))}/></> : null}
            <Lab>{tr('tec.p.argent')}</Lab>
            {ar ? <ListeChiffres attrs={{ 'data-tec-argent': '' }} lignes={[
              { cle: 'mrr', libelle: tr('tec.p.mrr'), valeur: ar.mensuelCentimes == null ? null : new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR' }).format(ar.mensuelCentimes / 100) },
              { cle: 'ab', libelle: tr('tec.p.abonnes'), valeur: ar.abonnes == null ? null : nombre(ar.abonnes) },
              { cle: 'es', libelle: tr('tec.p.essais'), valeur: ar.essais && ar.essais.enCours != null ? nombre(ar.essais.enCours) : null },
              { cle: 'cv', libelle: tr('tec.p.conversion'), valeur: ar.essais && ar.essais.taux != null ? pctTxt(ar.essais.taux) : null },
              { cle: 'pa', libelle: tr('tec.p.passages'), valeur: ar.passages30 == null ? null : nombre(ar.passages30) },
              { cle: 'de', libelle: tr('tec.p.departs'), valeur: ar.departs30 == null ? null : nombre(ar.departs30) },
              { cle: 'su', libelle: tr('tec.p.supprimes'), valeur: p.desinscrits ? nombre(p.desinscrits.j30) : null },
            ]}/> : <PasSu raison={R.argent}/>}
            {co && co.depuis ? <p className="n-tec-note">{tr('tec.p.depuis', { jour: jourCourt(co.depuis) })}</p> : null}
          </>;
        })() : null}
      </section>

      <p className="n-v4-pil-pied" data-tec-pied="">{d && !lecture ? `${tr('tec.lu', { heure: dateLoc(d.at, { hour: '2-digit', minute: '2-digit' }) })} · ${tr('tec.pied')}` : '\u00a0'}</p>
      <button type="button" className="n-v4-pil-relire" onClick={() => lire(true)} disabled={lecture || (d && d.relecture)} data-tec-relire="">{tr('tec.relire')}</button>
    </div>
    </Gestes.Provider>
  );
}
