// ── src/natif/GrapheSemaine.jsx — LE DESSIN DE LA SEMAINE, sous « Vendu cette semaine » (Aujourd'hui) ───────────────────────────────────
// ⚠️ TOUT le dessin est ICI (et sa feuille graphe-semaine.css) : changer de dessin = réécrire `DessinSemaine`, avec les mêmes entrées. Les jours, les nombres, le toucher
// et la phrase viennent de `CourbeSept` (src/natif/v4.jsx) ; la semaine de `joursSemaine` (src/aujourdhui/modele.js). Rien d'autre ne connaît le dessin.
//   entrées : `jours` [{ cle, lettre }] (7) · `vals` / `avant` (euros, null = pas su) · `avecAvant` · `avenir` [bool] · `auj` (rang, -1) · `choisi` (rang touché ou null)
//             · `lire` (la phrase du jour touché, au centime) · `lecture` (les ventes se lisent encore : la piste seule, le « — » n'est dit qu'une fois la lecture finie) ; hauteur totale : 133 px, fixe, lue ou pas.
//   repères des bancs, à garder d'un dessin à l'autre : `data-v4-jour`, `data-v4-point` + `-etat`, `data-v4-dernier`, `data-v4-val-defaut`.
// (31 déc., choix n° 2) UNE COLONNE PLEINE PAR JOUR : 36 px, rayon 13, sur sa piste ; le montant arrondi écrit dedans, au-dessus si la colonne est courte ; aujourd'hui en
// lumière. À venir : la piste seule. 0 € LU : un trait et « 0 ». Pas lu : « — », jamais 0. La semaine passée se lit au toucher.
import React from 'react';
import { localeCourante } from '../i18n/index.js';
import { cx } from './outils.js';
import './graphe-semaine.css';

export const H = 86, DEDANS = 30;   // la piste ; à partir de quelle hauteur le montant tient dans la colonne
// Pas su ⇒ null ; 0 lu ⇒ 3 px (un trait) ; une vente ⇒ 8 px au moins ; la meilleure journée laisse voir un peu de sa piste.
export const hauteurDe = (v, max) => (v == null ? null : !(v > 0) || !(max > 0) ? 3 : Math.max(8, Math.round(((H - 6) * v) / max)));
// Le montant arrondi qui tient dans 36 px : « 38 », « 1 250 », puis « 12,5k » dès 10 000 (le centime est au toucher). Une vente de 0,40 € ne s'écrit pas « 0 ».
export const montantCourt = (v) => {
  const n = v > 0 && v < 1 ? 1 : Math.round(v), loc = localeCourante();
  if (n < 10000) return n.toLocaleString(loc, { maximumFractionDigits: 0 });
  return (n / 1000).toLocaleString(loc, { maximumFractionDigits: n < 99950 ? 1 : 0 }) + 'k';
};
let DEJA = false;   // l'entrée ne se joue qu'une fois par ouverture de l'app
const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

export function DessinSemaine({ jours, vals, avenir, auj, choisi, lire, lecture = false }) {
  const n = jours.length || 7, prets = vals.some((v) => v != null), max = Math.max(0, ...vals.filter((v) => v != null));
  const dernier = (() => { for (let k = vals.length - 1; k >= 0; k--) if (vals[k] != null) return k; return -1; })();
  const entree = React.useRef(null); if (prets && entree.current == null) entree.current = !DEJA && !calme();
  React.useEffect(() => { if (prets) DEJA = true; }, [prets]);
  // La phrase tient toujours EN ENTIER (320 px, allemand, gros montants, texte agrandi) : trop longue, elle s'écrit un peu plus petit, jamais coupée par « … ».
  const phrase = React.useRef(null);
  React.useLayoutEffect(() => { const e = phrase.current; if (!e) return; e.style.removeProperty('--gs-fs'); const l = e.clientWidth, t = e.scrollWidth; if (l > 0 && t > l) e.style.setProperty('--gs-fs', Math.max(9, Math.floor((parseFloat(getComputedStyle(e).fontSize) * l * 2) / t) / 2 - 0.5) + 'px'); }, [lire, choisi]);
  return (<>
    <div className="gs-tete" aria-hidden="true"><span ref={phrase} className="n-v4-touche-val gs-val">{choisi != null ? lire : null}</span></div>
    <div className={cx('gs-zone', entree.current && 'is-entree')} style={{ height: H }}>
      {jours.map((j, i) => {
        const v = vals[i], h = hauteurDe(v, max), lu = v != null, vide = avenir[i] || !j.cle, dedans = lu && h >= DEDANS, t = lu ? montantCourt(v) : '';
        return <div key={j.cle || 'case' + i} className={cx('gs-jour', i === auj && 'is-auj', choisi != null && choisi !== i && 'is-pale', choisi === i && 'is-choisi')} style={{ '--r': i }} data-gs-jour={i}>
          <span className={cx('gs-piste', choisi === i && 'n-v4-touche-trait')} aria-hidden="true"/>
          {vide ? null : lu ? <span className={cx('gs-colonne', !(v > 0) && 'is-zero')} data-gs-colonne={i} data-v4-dernier={i === dernier ? i : undefined} style={{ height: h }}/> : null}
          {vide ? null : <span className="n-v4-point" data-v4-point={i} data-v4-point-etat={lu ? 'lu' : 'passu'} style={{ left: '50%', top: lu ? H - h : H - 2 }}/>}
          {/* « € » est écrit pour qui n'a que le texte (lecteur d'écran, montants cachés : src/montantsCaches.js ne reconnaît un montant qu'à son unité), jamais dessiné */}
          {vide ? null : lu ? <b className={cx('gs-montant', dedans && 'is-dedans', t.length > 4 && 'is-long')} data-gs-montant={i} data-v4-val-defaut={i === dernier && choisi == null ? '' : undefined} style={{ bottom: dedans ? h - 21 : h + 3 }}>{t.replace('k', '')}<span className="gs-unite">{' €'}</span>{t.endsWith('k') ? 'k' : null}</b>
            : lecture ? null : <b className="gs-montant" data-gs-passu={i} style={{ bottom: 4 }}>—</b>}
        </div>; })}
    </div>
    <div className="n-v4-jours gs-jours" aria-hidden="true">{jours.map((j, i) => <span key={j.cle ? 'j' + j.cle : 'case' + i} className={cx(i === auj && 'on', i === choisi && 'is-choisi', avenir[i] && 'is-avenir') || undefined} data-v4-jour={i} data-v4-jour-avenir={avenir[i] ? '' : undefined} style={{ left: ((i + 0.5) / n) * 100 + '%' }}>{j.lettre}</span>)}</div>
  </>);
}
export default DessinSemaine;
