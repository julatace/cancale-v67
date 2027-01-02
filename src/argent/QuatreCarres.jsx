// ── LES QUATRE CARRÉS : Vendu · Reçu · En attente · Disponible (27 déc. 2026) ─────────────────────────────────────────────
// Julien : « pas de phrase, hyper clair, dans des carrés, avec des graphiques simples ». Un mot et un nombre par carré, toujours les
// mêmes mots, le même ordre. Toucher un carré ouvre la liste exacte dont la somme est ce nombre (src/argent/quatre.js) ; ce que veut
// dire le carré n'est écrit que là. Aucun calcul ici. Trois états : undefined = lecture · null = pas su (« — ») · le nombre.
//   cases : [{ cle: 'vendu'|'recu'|'attente'|'dispo', valeur, auMoins, n, liste: () => [{ id, ts, titre, site, compte, c, sansDate }] | null, sous, onGeste, attrs }]
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { precompteCommence } from '../urssafPrecompte.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Points, LectureCtx } from '../graphes/pieces.jsx';
import '../graphes/graphes.css';
import { sommeC } from './quatre.js';
import { ComptesPasLus } from '../calculs/ComptesPasLus.jsx';
import './quatre.css';

// Ce qui n'est pas l'essentiel : derrière UN bouton, monté seulement quand on le demande.
export function Plus({ ouvrir, fermer, nom, children }) {
  const [ouvert, setOuvert] = React.useState(false);
  return <>
    <button type="button" className="q4-plus sb-lien" data-q4-plus={nom} aria-expanded={ouvert ? 'true' : 'false'} onClick={() => setOuvert((v) => !v)}>{ouvert ? fermer : ouvrir}</button>
    {ouvert ? children : null}
  </>;
}

const PAGE = 60;
const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const jourDe = (ts) => { try { return new Date(ts).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
export const heureLue = (at) => { if (!at) return ''; const d = new Date(at), auj = new Date().toDateString() === d.toDateString(); return auj ? tr('q4.luA', { h: d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) }) : tr('q4.luLe', { d: jourDe(at) }); };

// (28 déc., comme un CRM) L'ÉCART sous Vendu et Reçu : « +12 % vs 1–28 nov. » (vert, une HAUSSE seulement) ou « −8 % … » (gris) ;
// rien à comparer de sûr ⇒ « pas de comparaison » (jamais 0 % ni ∞). Calculé par l'écran (`comparaisonMemePoint`), jamais ici.
// La petite courbe : les points du graphique en dessous (`jours`, les MÊMES lignes), sans les cases à venir.
// (1er janv. 2027, WebKit) UNE SEULE LIGNE, quelle que soit la police : « +5 255 % vs 1–29 nov. » passait à la ligne avec une police plus large (le
// serveur de la CI, certains Android) et toute la page descendait de 16 px à son arrivée. Mesuré avant la peinture : trop long ⇒ la taille baisse juste
// ce qu'il faut, jamais sous 9 px ; au-delà seulement, deux lignes. Une police qui tient (SF, Inter) n'est pas touchée.
function useUneLigne(texte) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const ajuster = () => { const el = ref.current; if (!el) return; el.style.fontSize = ''; el.style.whiteSpace = 'nowrap';
      const c = getComputedStyle(el), marges = parseFloat(c.paddingLeft) + parseFloat(c.paddingRight), taille = parseFloat(c.fontSize), place = el.clientWidth - marges, r = document.createRange(); r.selectNodeContents(el); const il = r.getBoundingClientRect().width;
      if (!(place > 0) || il <= place + 0.5) return;
      const t = Math.floor(taille * (place / il) * 10) / 10;
      if (t >= 9) el.style.fontSize = t + 'px'; else el.style.whiteSpace = ''; };
    ajuster(); window.addEventListener('resize', ajuster); return () => window.removeEventListener('resize', ajuster);
  }, [texte]);
  return ref;
}
function Ecart({ e }) {
  const ref = useUneLigne(e && e.texte ? e.texte + (e.suite || '') : '');
  if (e === undefined || e === null) return null;
  if (!e.texte) return <span className="q4-ev" data-q4-ecart="" data-q4-ecart-raison={e.raison || 'pasSu'}>{tr('q4.pasDeComparaison')}</span>;
  // (31 déc., capture de Julien : « ▼ 7 % vs nov. au 30 » ici, « −7 % vs novembre » là) UNE écriture partout dans Argent : le signe, le %, les jours comparés.
  return <span ref={ref} className="q4-ev" data-q4-ecart={String(e.pct)} data-signe={e.pct > 0 ? '+' : undefined}>{e.texte}{e.suite ? ' ' + e.suite : ''}</span>;
}
function MiniCarre({ J, k }) {
  const v = (J || []).filter((x) => !x.futur).map((x) => x[k]).filter((x) => x != null && Number.isFinite(Number(x)));
  if (v.length < 2) return null;
  const L = 64, H = 22, mx = Math.max(1, ...v), X = (i) => 1 + (i / (v.length - 1)) * (L - 2), Y = (x) => H - 2 - (x / mx) * (H - 4);
  return <svg className="q4-mini" width={L} height={H} viewBox={`0 0 ${L} ${H}`} aria-hidden="true" data-q4-mini={k}><path d={v.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join('')} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}

export function QuatreCarres({ cases, montant, periode = '', jours = null, pasLus = [] }) {
  const [ouvert, setOuvert] = React.useState('');
  const X = cases.find((x) => x.cle === ouvert) || null;
  // (1er janv. 2027) La LONGUEUR écrite règle la taille (panneau.css) : « 123 456,00 € » sortait de son carré et se lisait « 123 456,0 ».
  // Le premier carré a la sienne ; les trois petits partagent la plus longue (une seule taille à côté).
  const long = (L) => Math.max(4, ...L.map((x) => (x.valeur == null ? 1 : String(montant(x.valeur)).length)));
  return (
    <>
      <div className="q4" data-q4="" role="group" aria-label={tr('q4.aria')} style={{ '--q4-l1': long(cases.slice(0, 1)), '--q4-l3': long(cases.slice(1)) }}>{cases.map((x) => {
        const passu = x.valeur == null, texte = passu ? '—' : montant(x.valeur), Tag = x.liste ? 'button' : 'div';
        return (
          <Tag key={x.cle} type={x.liste ? 'button' : undefined} className="q4-c" data-q4-cle={x.cle} data-q4-c={cents(x.valeur)} onClick={x.liste ? () => setOuvert(x.cle) : undefined} {...(x.attrs || {})}>
            <span className="q4-mot">{tr('q4.' + x.cle)}{x.mini && jours ? <MiniCarre J={jours} k={x.mini}/> : null}</span>
            <b className="q4-n">{x.valeur === undefined ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : texte}</b>
            <span className="q4-s">{[x.auMoins && !passu && !x.couverture ? tr('q4.auMoins') : '', x.sous].filter(Boolean).join(' · ') || '\u00a0'}</span>
            {x.ecart !== undefined ? <Ecart e={x.ecart}/> : null}
          </Tag>
        );
      })}</div>
      <ComptesPasLus noms={pasLus}/>
      <ListeCarre x={X} montant={montant} periode={X && (X.cle === 'vendu' || X.cle === 'recu') ? periode : ''} fermer={() => setOuvert('')}/>
    </>
  );
}

function ListeCarre({ x, montant, periode, fermer }) {
  const garde = React.useRef(null); if (x) garde.current = x;
  const X = x || garde.current, [n, setN] = React.useState(PAGE);
  React.useEffect(() => { if (x) setN(PAGE); }, [x && x.cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const L = React.useMemo(() => (X && X.liste ? X.liste() : null), [X]);   // (29 déc., revue argent n° 32) la feuille qui se ferme garde SA liste (jamais « pas lu » à tort)
  if (!X) return null;
  const s = sommeC(L), pm = X.cle === 'attente' || X.cle === 'dispo';
  return (
    <Feuille ouverte={!!x} onFermer={fermer} titre={[tr('q4.' + X.cle), periode].filter(Boolean).join(' · ')} attrs={{ 'data-q4-liste': X.cle, 'data-q4-somme': s == null ? '' : String(s), 'data-q4-total': cents(X.valeur) }}>
      <div className="q4-tete"><b>{s == null ? '—' : montant(s / 100)}</b><span>{L == null ? tr('q4.pasLu') : tr(pm ? 'q4.nComptes' : 'q4.nVentes', { n: L.length })}</span></div>
      {L && L.length ? <ul className="q4-l">{L.slice(0, n).map((l) => (
        <li key={l.id} data-q4-l={l.id} data-q4-lc={String(l.c)}>
          <span><b>{l.titre || (pm ? l.compte : [l.site, l.compte].filter(Boolean).join(' · '))}</b><small>{[l.ts ? (pm ? heureLue(l.ts) : jourDe(l.ts)) : '', pm || !l.titre ? '' : [l.site, l.compte].filter(Boolean).join(' · '), l.sansDate ? tr('q4.sansMois') : ''].filter(Boolean).join(' · ')}</small></span>
          <b className="q4-m">{montant(l.c / 100)}</b>
        </li>))}</ul> : null}
      {L && L.length > n ? <button type="button" className="q4-suite sb-lien" onClick={() => setN((v) => v + 200)}>{tr('q4.suite', { n: L.length - n })}</button> : null}
      <p className="q4-dit">{tr('q4.dit.' + X.cle)}{pm && precompteCommence() ? <span data-q4-cotis={X.cle}>{' ' + tr('upc.pm.' + X.cle)}</span> : null}</p>
    </Feuille>
  );
}

// VENDU PAR JOUR, REÇU À CÔTÉ : les mêmes lignes que les deux carrés. `J` : [{ jour, v, r, futur }] (centimes) ou des mois.
// (28 déc., Julien : « des graphiques en points reliés ») deux courbes à points : Vendu à la couleur vive, Reçu en gris à tirets ; un jour
// (un mois) pas encore arrivé est un TROU, jamais un zéro. La somme des points de chaque courbe = son carré (`J.sansMois` : le reçu sans
// mois de versement, dit sous le dessin) — scripts/audit-courbes-points.cjs.
export function BarresVenduRecu({ titre, J, montant, court, nomDe, libDe, incomplet = false, recuInconnu = false }) {
  const [lu, setLu] = React.useState('');
  if (!Array.isArray(J) || !J.length) return null;
  const recu = !recuInconnu && J.some((x) => x.r != null), trou = (x) => !!x.futur;
  const series = [...(recu ? [{ k: 'r', nom: tr('q4.recu'), avant: true, v: J.map((x) => (trou(x) ? null : x.r || 0)) }] : []), { k: 'v', nom: tr('q4.vendu'), v: J.map((x) => (trou(x) ? null : x.v)) }];
  // (1er janv. 2027) Rien vendu ni reçu : une phrase, jamais une grille « 0 € / 1 € » vide qui ressemble à une panne. Un reçu pas su ne dit que le vendu.
  // `recuInconnu` (2 janv. 2027) : le carré Reçu dit « — » ⇒ ni courbe ni phrase ne parlent du reçu.
  // `incomplet` (un compte pas lu, un montant illisible) : on ne SAIT pas qu'il n'y a rien ⇒ « Pas encore lu », jamais « Rien vendu ».
  if (!J.sansMois && J.every((x) => !x.v && !x.r)) return (
    <section className="q4-g gx" data-q4-jours={J.map((x) => x.v).join(',')} data-q4-recus={recu ? J.map((x) => x.r || 0).join(',') : ''} data-q4-rien={incomplet ? 'passu' : ''}>
      <p className="q4-lu">{titre}</p><p className="q4-rien">{tr(incomplet ? 'q4.pasLu' : recu ? 'q4.rien' : 'q4.rienVendu')}</p>
    </section>
  );
  return (
    <LectureCtx.Provider value={setLu}><section className="q4-g gx" data-q4-jours={J.map((x) => x.v).join(',')} data-q4-recus={recu ? J.map((x) => x.r || 0).join(',') : ''} data-q4-sans-mois={J.sansMois ? String(J.sansMois) : undefined}>
      <p className="q4-lu" aria-live="polite">{lu || titre}</p>
      <Points h={220} exact={(c) => montant(c / 100)} court={court} aria={`${titre} · ${tr('q4.vendu')} ${montant(series[series.length - 1].v.reduce((t, x) => t + (x || 0), 0) / 100)}`} libs={J.map(libDe)} series={series}
        lire={(i) => { const x = J[i]; return trou(x) ? `${nomDe(x)} · —` : `${nomDe(x)} · ${tr('q4.vendu')} ${montant(x.v / 100)}${x.r == null ? '' : ` · ${tr('q4.recu')} ${montant(x.r / 100)}`}`; }}
        legende={[{ k: 'v', nom: tr('q4.vendu'), couleur: 'var(--vrm-vif)' }, ...(recu ? [{ k: 'r', nom: tr('q4.recu'), couleur: 'var(--gx-avant, #6B7280)', tirets: true }] : [])]}/>{/* (1er janv. 2027) toujours là : elle arrivait avec le reçu et poussait la page de 30 px */}
      {J.sansMois ? <p className="q4-sans-mois" data-q4-sans-mois-dit="">{tr('q4.sansMoisN', { v: montant(J.sansMois / 100) })}</p> : null}
    </section></LectureCtx.Provider>
  );
}
