// ── LA PILE D'UN POINT RELAIS (26 déc. 2026) ──────────────────────────────────────────────────────────────────────────────────────
// Julien : « s'il y en a plusieurs dans le même point relais, ils sont superposés, et après quand on appuie, on peut les dérouler à
// l'horizontale ». Repliée : la carte du dessus (la date limite la plus proche) et le bord des suivantes. Un toucher les déroule, « Replier »
// les rassemble ; la place prise ne change pas. Deux gestes ne partagent JAMAIS une surface : repliée, glisser à gauche = « Retiré » (la carte
// du dessus, c'est écrit) ; déroulée, glisser fait défiler et « Retiré » est un bouton sur chaque carte. Un seul colis : la carte seule.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { parLimite } from '../../colis/gestesRetrait.js';

const DUREE = 260, COURBE = 'cubic-bezier(.2, 0, 0, 1)';
const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// `rendre(item, { bouton, note })` : la carte. `limiteDe(item)` : sa date limite (AAAA-MM-JJ) ou ''.
export function PilePoint({ items, limiteDe, rendre, attrs = {} }) {
  const [ouvert, setOuvert] = React.useState(false), [i, setI] = React.useState(0), [h, setH] = React.useState(0);
  const boite = React.useRef(null), rail = React.useRef(null), occupe = React.useRef(false);
  const l = parLimite(items, limiteDe), n = l.length;
  React.useLayoutEffect(() => { // dérouler : chaque carte part de la pile et va à sa place
    const r = rail.current; if (!ouvert || !r || calme() || typeof r.animate !== 'function') return;
    const x0 = r.getBoundingClientRect().left; for (const c of [...r.children].slice(1, 4)) c.animate([{ transform: `translateX(${x0 - c.getBoundingClientRect().left + 8}px)`, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: DUREE, easing: COURBE }); }, [ouvert]);
  if (n < 2) return <div className="apt-pile" role="list" data-noswipe="1" {...attrs}>{l.map((x) => rendre(x, {}))}</div>;
  const derouler = () => { const b = boite.current; if (b) setH(Math.round(b.getBoundingClientRect().height)); setI(0); setOuvert(true); };
  const replier = () => { const r = rail.current; if (!r || occupe.current) return;
    if (calme() || typeof r.animate !== 'function') { setOuvert(false); return; }
    occupe.current = true; const x0 = r.getBoundingClientRect().left, c = [...r.children]; let fin = null;
    for (const e of c) { const d = x0 - e.getBoundingClientRect().left; if (Math.abs(d) < window.innerWidth * 1.5) fin = e.animate([{ transform: 'none' }, { transform: `translateX(${d}px)` }], { duration: 220, easing: COURBE, fill: 'forwards' }); }
    const poser = () => { occupe.current = false; setOuvert(false); }; if (fin) fin.onfinish = poser; else poser(); };
  // Repliée, un toucher déroule ; le code se copie et le QR s'ouvre en grand comme sur une carte seule ; au clavier, chaque bouton garde son geste.
  const toucher = (e) => { if (ouvert || e.detail === 0 || (e.target.closest && e.target.closest('.apt-cote-code, .apt-montrer, a[href], .apt-glisse-clavier, .apt-retire-btn, .apt-relier'))) return; e.preventDefault(); e.stopPropagation(); derouler(); };
  const defile = (e) => { const r = e.currentTarget, c = r.children[0]; if (!c) return; const pas = r.children[1] ? r.children[1].offsetLeft - c.offsetLeft : c.offsetWidth; const fin = r.scrollLeft + r.clientWidth >= r.scrollWidth - 2; setI(fin ? n - 1 : Math.min(n - 1, Math.max(0, Math.round(r.scrollLeft / pas)))); };
  const vu = Math.min(i, n - 1);
  return (
    <div className={'apt-empile' + (ouvert ? ' est-ouvert' : '')} data-av-pile={String(n)} data-av-pile-ouverte={ouvert ? '1' : '0'} data-noswipe="1" {...attrs}>
      <div ref={boite} className="apt-empile-boite" style={ouvert && h ? { minHeight: h } : null} onClickCapture={toucher}>
        {ouvert ? <div ref={rail} className="apt-deroule" role="list" onScroll={defile} tabIndex={0} aria-label={tr('atel.pile.n', { n })}>{l.map((x) => rendre(x, { bouton: true }))}</div>
          : <><div className="apt-pile" role="list">{rendre(l[0], { note: tr('atel.pile.dessus') })}</div>{/* les suivantes sont là, dessous : on n'en voit que le bord, elles ne se touchent ni ne se lisent avant d'être déroulées */}
            {l.slice(1).map((x) => rendre(x, { dessous: true })).map((c, k) => <div key={c.key} className="apt-bord" inert="" aria-hidden="true" style={{ '--k': Math.min(2, k + 1), zIndex: k < 2 ? 2 - k : 0 }}>{c}</div>)}</>}
      </div>
      <div className="apt-empile-pied">
        {ouvert ? <span className="apt-points" aria-live="polite" data-av-pile-position={`${vu + 1}/${n}`}><span aria-hidden="true">{l.map((_, k) => <i key={'place-' + k} className={k === vu ? 'est-la' : ''}/>)}</span><b>{vu + 1}/{n}</b></span>
          : <b className="apt-empile-n">{tr('atel.pile.n', { n })}</b>}
        <button type="button" className="sb-touche apt-touche apt-derouler" data-av-derouler={ouvert ? 'replier' : 'derouler'} aria-expanded={ouvert} aria-label={ouvert ? tr('atel.pile.replier') : tr('atel.pile.deroulerN', { n })} onClick={ouvert ? replier : derouler}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ouvert ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}/></svg><span>{ouvert ? tr('atel.pile.replier') : tr('atel.pile.derouler')}</span></button>
      </div>
    </div>
  );
}
