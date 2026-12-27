// ── LES QUATRE CARRÉS : Vendu · Reçu · En attente · Disponible (27 déc. 2026) ─────────────────────────────────────────────
// Julien : « pas de phrase, hyper clair, dans des carrés, avec des graphiques simples ». Un mot et un nombre par carré, toujours les
// mêmes mots, le même ordre. Toucher un carré ouvre la liste exacte dont la somme est ce nombre (src/argent/quatre.js) ; ce que veut
// dire le carré n'est écrit que là. Aucun calcul ici. Trois états : undefined = lecture · null = pas su (« — ») · le nombre.
//   cases : [{ cle: 'vendu'|'recu'|'attente'|'dispo', valeur, auMoins, n, liste: () => [{ id, ts, titre, site, compte, c, sansDate }] | null, sous, onGeste, attrs }]
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Colonnes, LectureCtx } from '../graphes/pieces.jsx';
import '../graphes/graphes.css';
import { sommeC } from './quatre.js';
import './quatre.css';

// Ce qui n'est pas l'essentiel : derrière UN bouton, monté seulement quand on le demande.
export function Plus({ ouvrir, fermer, nom, children }) {
  const [ouvert, setOuvert] = React.useState(false);
  return <>
    <button type="button" className="q4-plus" data-q4-plus={nom} aria-expanded={ouvert ? 'true' : 'false'} onClick={() => setOuvert((v) => !v)}>{ouvert ? fermer : ouvrir}</button>
    {ouvert ? children : null}
  </>;
}

const PAGE = 60;
const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const jourDe = (ts) => { try { return new Date(ts).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
export const heureLue = (at) => { if (!at) return ''; const d = new Date(at), auj = new Date().toDateString() === d.toDateString(); return auj ? tr('q4.luA', { h: d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) }) : tr('q4.luLe', { d: jourDe(at) }); };

export function QuatreCarres({ cases, montant, periode = '' }) {
  const [ouvert, setOuvert] = React.useState('');
  const X = cases.find((x) => x.cle === ouvert) || null;
  return (
    <>
      <div className="q4" data-q4="" role="group" aria-label={tr('q4.aria')}>{cases.map((x) => {
        const passu = x.valeur == null, texte = passu ? '—' : montant(x.valeur), Tag = x.liste ? 'button' : 'div';
        return (
          <Tag key={x.cle} type={x.liste ? 'button' : undefined} className="q4-c" data-q4-cle={x.cle} data-q4-c={cents(x.valeur)} onClick={x.liste ? () => setOuvert(x.cle) : undefined} {...(x.attrs || {})}>
            <span className="q4-mot">{tr('q4.' + x.cle)}</span>
            <b className="q4-n">{x.valeur === undefined ? <span className="n-v4-os n-v4a-os-val" aria-hidden="true"/> : texte}</b>
            <span className="q4-s">{[x.auMoins && !passu ? tr('q4.auMoins') : '', x.sous].filter(Boolean).join(' · ') || '\u00a0'}</span>
          </Tag>
        );
      })}</div>
      <ListeCarre x={X} montant={montant} periode={X && (X.cle === 'vendu' || X.cle === 'recu') ? periode : ''} fermer={() => setOuvert('')}/>
    </>
  );
}

function ListeCarre({ x, montant, periode, fermer }) {
  const garde = React.useRef(null); if (x) garde.current = x;
  const X = x || garde.current, [n, setN] = React.useState(PAGE);
  React.useEffect(() => { if (x) setN(PAGE); }, [x && x.cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const L = React.useMemo(() => (x && x.liste ? x.liste() : null), [x]);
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
      {L && L.length > n ? <button type="button" className="q4-suite" onClick={() => setN((v) => v + 200)}>{tr('q4.suite', { n: L.length - n })}</button> : null}
      <p className="q4-dit">{tr('q4.dit.' + X.cle)}</p>
    </Feuille>
  );
}

// VENDU PAR JOUR, REÇU À CÔTÉ : les mêmes lignes que les deux carrés. `J` : [{ jour, v, r, futur }] (centimes) ou des mois.
export function BarresVenduRecu({ titre, J, montant, court, nomDe, libDe }) {
  const [lu, setLu] = React.useState('');
  if (!Array.isArray(J) || !J.length) return null;
  const recu = J.some((x) => x.r != null);
  return (
    <LectureCtx.Provider value={setLu}><section className="q4-g gx" data-q4-jours={J.map((x) => x.v).join(',')} data-q4-recus={recu ? J.map((x) => x.r || 0).join(',') : ''}>
      <p className="q4-lu" aria-live="polite">{lu || titre}</p>
      <Colonnes h={220} court={court} aria={titre} lire={(g) => `${nomDe(g.x)} · ${tr('q4.vendu')} ${montant(g.x.v / 100)}${g.x.r == null ? '' : ` · ${tr('q4.recu')} ${montant(g.x.r / 100)}`}`}
        groupes={J.map((x) => ({ k: x.jour, lib: libDe(x), x, barres: [{ k: 'v', v: x.v / 100, couleur: 'var(--vrm-vif)' }, ...(recu ? [{ k: 'r', v: (x.r || 0) / 100, couleur: 'var(--gx-avant, #6B7280)' }] : [])] }))}
        legende={[{ k: 'v', nom: tr('q4.vendu'), couleur: 'var(--vrm-vif)' }, ...(recu ? [{ k: 'r', nom: tr('q4.recu'), couleur: 'var(--gx-avant, #6B7280)' }] : [])]}/>
    </section></LectureCtx.Provider>
  );
}
