// ── LA NOUVEAUTÉ TOUCHÉE, ENTOURÉE SUR SON ÉCRAN (8 déc.) — la règle : ./surbrillanceNouveaute.js ──────────
// Monté une fois par la coque (App.jsx, à côté de la feuille « Nouveau »), avec l'écran ouvert (`tab`).
// Une demande pour CET écran :
//   · cherche la cible (sélecteur `data-*` seulement) jusqu'à 9 s — les écrans arrivent à la demande ;
//   · trouvée ⇒ chaque élément visible porte `data-vrm-surbrillance="<id>"` (anneau ardoise + halo,
//     ./quoi-de-neuf.css), le premier défile au milieu de l'écran (sans animation si `prefers-reduced-motion`) ;
//     un élément qui arrive ensuite (liste qui se remplit) est entouré aussi ;
//   · pas de cible, ou rien trouvé ⇒ la carte « Nouveau » entourée en haut de l'écran (titre, phrase et, pour
//     une cible absente, « Pas visible ici pour l'instant. »), « OK » la ferme — jamais un écran muet ;
//   · un toucher sur un élément entouré, « OK », ou un autre écran ⇒ tout s'efface (une fois vue, plus jamais).
// L'état se lit sur `[data-vrm-surbrillance-etat]` (cherche · trouve · absent) et `data-vrm-surbrillance-n`.
import React from 'react';
import { tr } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { abonnerSurbrillance, demandeSurbrillance, effacerSurbrillance, poserEcranCourant, surSonEcran } from './surbrillanceNouveaute.js';

const ATTR = 'data-vrm-surbrillance';
const CHERCHE_MS = 9000;
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const visible = (e) => {
  if (!e || !e.isConnected || e.closest('[inert]') || e.closest('[data-vrm-surbrillance-carte]')) return false;
  const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
  for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') return false; }
  return true;
};
const trouver = (cible) => { try { return [...document.querySelectorAll(cible)].filter(visible); } catch (_) { return []; } };
const DEDANS = 'data-vrm-surbrillance-dedans';
// (8 déc., revue de la capture) Une rangée dans une carte qui ROGNE (overflow) : l'anneau posé dehors était coupé, rien ne se
// voyait. Rognée ⇒ l'anneau passe DEDANS (outline-offset négatif, halo intérieur) — toujours visible.
const MARGE = 14;   // outline 2 + décalage 3 + halo 7, arrondi
const rogne = (e) => {
  const r = e.getBoundingClientRect();
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    if (p.classList && p.classList.contains('vrm-main')) break;   // l'écran qui défile : il amène l'élément au milieu
    const s = getComputedStyle(p);
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
    const q = p.getBoundingClientRect();
    if (r.left - MARGE < q.left || r.right + MARGE > q.right || r.top - MARGE < q.top || r.bottom + MARGE > q.bottom) return true;
  }
  return false;
};
const nettoyer = () => { try { document.querySelectorAll(`[${ATTR}]`).forEach((e) => { if (!e.closest('[data-vrm-surbrillance-carte]')) { e.removeAttribute(ATTR); e.removeAttribute(DEDANS); } }); } catch (_) {} };

export default function SurbrillanceNouveaute({ tab }) {
  useLangue();
  poserEcranCourant(tab);
  const [d, setD] = React.useState(() => demandeSurbrillance());
  const [etat, setEtat] = React.useState({ seq: 0, quoi: '', n: 0 });
  const vuSonEcran = React.useRef(0);   // la demande dont l'écran a été ouvert (pour l'effacer quand il le quitte)
  React.useEffect(() => abonnerSurbrillance(setD), []);

  // Quitter l'écran de la demande l'efface.
  React.useEffect(() => {
    if (!d) return;
    if (surSonEcran(d, tab)) { if (!d.ecran) d.ecran = tab; vuSonEcran.current = d.seq; return; }
    if (vuSonEcran.current === d.seq) effacerSurbrillance(d.seq);
  }, [tab, d]);

  // Chercher, entourer, défiler.
  React.useEffect(() => {
    nettoyer();
    if (!d || !surSonEcran(d, tab)) { setEtat({ seq: 0, quoi: '', n: 0 }); return undefined; }
    let mort = false, defile = false, trouve = false;
    const debut = Date.now();
    setEtat({ seq: d.seq, quoi: 'cherche', n: 0 });
    const passe = () => {
      if (mort) return;
      const l = d.cible ? trouver(d.cible) : [];
      if (l.length) {
        for (const e of l) {
          if (e.getAttribute(ATTR) !== d.id) e.setAttribute(ATTR, d.id);
          // rejugé à chaque passe : la mise en page bouge (données, largeur), l'anneau doit rester visible
          const r = rogne(e); if (r !== e.hasAttribute(DEDANS)) { if (r) e.setAttribute(DEDANS, ''); else e.removeAttribute(DEDANS); }
        }
        if (!defile) {
          defile = true;
          try { l[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduit() ? 'auto' : 'smooth' }); } catch (_) {}
        }
        trouve = true;
        const n = document.querySelectorAll(`[${ATTR}="${d.id}"]`).length;
        setEtat((x) => (x.seq === d.seq && x.quoi === 'trouve' && x.n === n ? x : { seq: d.seq, quoi: 'trouve', n }));
      } else if (!trouve && (!d.cible ? Date.now() - debut > 500 : Date.now() - debut > CHERCHE_MS)) {
        setEtat((x) => (x.seq === d.seq && x.quoi === 'absent' ? x : { seq: d.seq, quoi: 'absent', n: 0 }));
      }
    };
    passe();
    const t = setInterval(passe, 250);
    // Le toucher sur un élément entouré : il l'a vu, tout s'efface.
    const toucher = (ev) => { const c = ev.target && ev.target.closest && ev.target.closest(`[${ATTR}="${d.id}"]`); if (c && !c.closest('[data-vrm-surbrillance-carte]')) { clearInterval(t); nettoyer(); effacerSurbrillance(d.seq); } };
    document.addEventListener('pointerdown', toucher, true);
    return () => { mort = true; clearInterval(t); document.removeEventListener('pointerdown', toucher, true); nettoyer(); };
  }, [d, tab]);

  if (!d || !surSonEcran(d, tab) || etat.seq !== d.seq) return null;
  const marque = <span hidden data-vrm-surbrillance-etat={etat.quoi} data-vrm-surbrillance-id={d.id} data-vrm-surbrillance-n={String(etat.n)}/>;
  if (etat.quoi !== 'absent') return marque;
  // (8 déc., revue de la capture) DANS le flux, sous la tête de l'écran (le composant est monté dans <main>) : elle
  // pousse le contenu, ne le couvre jamais (posée en fixe, elle cachait le titre « Comptes »).
  return <>{marque}{(
    <div className="vrm-surb-carte" role="status" data-vrm-surbrillance-carte={d.id} {...{ [ATTR]: d.id }}>
      <div className="vrm-surb-corps">
        <div className="vrm-surb-tete"><span className="vrm-surb-mot">{tr('uxr.surb.nouveau')}</span><span className="vrm-surb-titre">{d.titre}</span></div>
        {d.phrase ? <div className="vrm-surb-phrase">{d.phrase}</div> : null}
        {d.cible ? <div className="vrm-surb-absent" data-vrm-surbrillance-absent="">{tr('uxr.surb.absent')}</div> : null}
      </div>
      <button type="button" className="n-v3-pilule vrm-surb-ok" data-vrm-surbrillance-ok="" aria-label={tr('uxr.surb.fermer')} onClick={() => effacerSurbrillance(d.seq)}>{tr('uxr.surb.ok')}</button>
    </div>)}</>;
}
