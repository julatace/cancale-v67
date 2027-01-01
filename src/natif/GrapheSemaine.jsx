// ── src/natif/GrapheSemaine.jsx — LE GRAPHIQUE D'AUJOURD'HUI (31 déc. 2026) ────────────────────────────────────────────────────────────
// Julien : « je trouve qu'il est pas très très beau, tu pourrais faire 10 fois mieux ; c'est juste le graphique, le reste est bien ». Même place, 146 px (133 avant).
// SEPT COLONNES pleines, une par jour : aujourd'hui en lumière, les autres en teal profond, SON montant écrit au-dessus ; la semaine passée est la silhouette
// juste derrière la même colonne (elle dépasse : on a vendu moins ; elle disparaît derrière : on a fait mieux). À venir = une fine base, rien d'autre. 0 € lu = un
// socle et « 0 € ». Pas su = un tiret pâle, jamais 0. La ligne du haut dit ce que sont les deux teintes, et la phrase du jour sous le doigt pendant qu'il glisse.
// Aucune valeur n'est inventée ENTRE deux jours (une courbe lissée le faisait). Variante ('duo') : la semaine passée à côté, au lieu de derrière.
// L'entrée (de bas en haut, 380 ms) ne se joue qu'UNE fois par ouverture de l'app ; mouvement réduit : jamais.
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import './graphe-semaine.css';

export const H = 84, HAUT = 17;   // la zone des colonnes, dont la ligne des montants au-dessus de la plus haute
const CLE_FORME = 'vrm_banc_graphe_semaine';   // pour comparer les deux dessins ; sans elle, FORME
export const FORME = 'colonnes';
const formeVoulue = () => { try { return localStorage.getItem(CLE_FORME) === 'duo' ? 'duo' : FORME; } catch (_) { return FORME; } };
// La hauteur d'une colonne : pas su ⇒ null ; 0 lu ⇒ 3 px (il se voit) ; une vente ⇒ 7 px au moins ; la plus haute laisse la place de son montant.
export const hauteurDe = (v, max) => (v == null ? null : !(v > 0) || !(max > 0) ? 3 : Math.max(7, Math.round(((H - HAUT) * v) / max)));
// Un montant tient au-dessus de sa colonne (49 px de large à 390) jusqu'à 8 signes ; plus long, il se lit au toucher.
export const tient = (t) => !!t && String(t).length <= 8;
// Où s'écrit le montant : au-dessus de sa colonne ; si le haut de la silhouette tombe dans ses 18 px, il passe au-dessus d'elle (jamais une arête à travers un nombre).
export const piedMontant = (h, ha) => (ha != null && ha > h && ha - h < 18 ? ha : h) + 3;
let DEJA = false;
const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// `jours` : [{ cle, lettre }] · `vals` / `avant` : null = pas su · `avenir` : [bool] · `auj` : son rang · `choisi` : le jour touché ou null · `ecrire` : le montant court.
// `lire` : la phrase du jour touché (« mardi 29 · 37,50 € · 212 € la semaine passée »), '' au repos.
export function DessinSemaine({ jours, vals, avant, avecAvant, avenir, auj, choisi, lire, ecrire }) {
  const forme = formeVoulue(), n = jours.length || 7, prets = vals.some((v) => v != null);
  const passe = avecAvant ? avant.map((v, i) => (avenir[i] ? null : v)) : [], max = Math.max(0, ...vals.filter((v) => v != null), ...passe.filter((v) => v != null));
  const dernier = (() => { for (let k = vals.length - 1; k >= 0; k--) if (vals[k] != null) return k; return -1; })();
  const entree = React.useRef(null); if (prets && entree.current == null) entree.current = !DEJA && !calme();
  React.useEffect(() => { if (prets) DEJA = true; }, [prets]);
  const pct = (i) => ((i + 0.5) / n) * 100 + '%';
  return (<>
    <div className="gs-tete" aria-hidden="true"><span className="n-v4-touche-val gs-val">{choisi != null ? lire : null}</span>
      {choisi == null && prets ? <span className="gs-legende" data-v4-legende=""><i className="gs-teinte"/>{tr('v4.courbe.cette')}{avecAvant ? <><i className="gs-teinte is-avant"/>{tr('v4.courbe.passee')}</> : null}</span> : null}</div>
    <div className={cx('gs-zone', 'is-' + forme, entree.current && 'is-entree')} data-gs-forme={forme} style={{ height: H }}>
      {jours.map((j, i) => { const v = vals[i], a = passe[i], h = hauteurDe(v, max), ha = a == null ? null : hauteurDe(a, max), t = v == null ? '' : ecrire(v), autre = choisi != null && choisi !== i;
        return <div key={j.cle || 'case' + i} className={cx('gs-jour', i === auj && 'is-auj', avenir[i] && 'is-avenir', autre && 'is-pale')} style={{ '--r': i }} data-gs-jour={i}>
          {choisi === i ? <span className="n-v4-touche-trait gs-trait" aria-hidden="true"/> : null}
          {ha != null && a > 0 ? <span className="gs-avant" data-gs-avant={i} style={{ height: ha }}/> : null}
          {avenir[i] || !j.cle ? <span className="gs-base"/> : v == null ? <span className="gs-passu"/> : <span className={cx('gs-colonne', !(v > 0) && 'is-zero')} data-gs-colonne={i} data-v4-dernier={i === dernier ? i : undefined} style={{ height: h }}/>}
          {!avenir[i] && j.cle ? <span className={cx('n-v4-point', v == null && 'is-passu')} data-v4-point={i} data-v4-point-etat={v == null ? 'passu' : 'lu'} style={{ left: '50%', top: v == null ? H - 2 : H - h }}/> : null}
          {v != null && !avenir[i] && tient(t) && !(forme === 'duo' && ha != null && ha > h + 2 && i !== auj) ? <b className="gs-montant" data-gs-montant={i} data-v4-val-defaut={i === dernier && choisi == null ? '' : undefined} style={{ bottom: piedMontant(h, forme === 'duo' ? null : ha) }}>{t}</b> : null}
        </div>; })}
    </div>
    <div className="n-v4-jours gs-jours" aria-hidden="true">{jours.map((j, i) => <span key={j.cle ? 'j' + j.cle : 'case' + i} className={cx(i === auj && 'on', i === choisi && 'is-choisi', avenir[i] && 'is-avenir') || undefined} data-v4-jour={i} data-v4-jour-avenir={avenir[i] ? '' : undefined} style={{ left: pct(i) }}>{j.lettre}</span>)}</div>
  </>);
}
export default DessinSemaine;
