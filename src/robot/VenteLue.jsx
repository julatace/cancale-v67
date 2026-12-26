// ── src/robot/VenteLue.jsx — LE MOMENT « VENTE LUE » (21 déc. 2026, niveau Revolut) ─────────────────────────────────────────────
// Julien a validé le moment 1 des animations (« vente avec le robot ») : une vente vient d'être lue ⇒ le robot (celui de
// l'extension, ./Robot.jsx) apparaît à côté du titre « Ventes » avec « Vente lue sur Vinted » ⇒ le montant roule ⇒ le robot sourit
// ⇒ la rangée de la vente glisse en place, soulignée ⇒ la bulle finit sur « Rangée · N° 214 » (le N° SEULEMENT s'il est su par
// identité : `r.num` sans `r.numPasSu`, la règle de la rangée elle-même — rien n'est deviné), puis tout s'efface.
//   · Il ne joue QUE pour une vente captée depuis la dernière fois que Ventes a été vu, une fois par vente ; plusieurs ⇒ UN moment
//     groupé (« 3 ventes lues »). La première visite amorce le repère à « maintenant » : rien de ce qui existe ne s'allume.
//     (Le registre « Nouveau » synchronisé de la branche nouveautes-21dec le remplacera à la fusion ; ici la mémoire de l'appareil,
//     une commodité d'affichage, lue et écrite sous try/catch.)
//   · Aucune rangée n'est couverte : la bulle vit DANS la ligne du titre, à droite du mot « Ventes », en position absolue (aucun
//     saut de mise en page). Transform seul ; `prefers-reduced-motion` ⇒ l'état final, sans mouvement.
import React from 'react';
import { createPortal } from 'react-dom';
import Robot from './Robot.jsx';
import { tr } from '../i18n/index.js';
import { evenementRecent, venteDejaDite, noterVentesDites } from './parole.js';   // (26 déc., <robot-parle-vrai>)

const CLE = 'vrm_robot_ventes_vues';
const MAX_VUES = 600;
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };

const versMs = (t) => { if (typeof t === 'number' && Number.isFinite(t)) return t < 1e12 ? t * 1000 : t; const d = Date.parse(t); return Number.isFinite(d) ? d : null; };
function lire() { try { const o = JSON.parse(localStorage.getItem(CLE) || 'null'); return o && typeof o.amorce === 'number' ? { amorce: o.amorce, vus: Array.isArray(o.vus) ? o.vus : [] } : null; } catch (_) { return null; } }
function ecrire(o) { try { localStorage.setItem(CLE, JSON.stringify({ amorce: o.amorce, vus: o.vus.slice(-MAX_VUES) })); } catch (_) {} }
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Les ventes à montrer : lues APRÈS le repère, jamais montrées. Pur (banc) : `memo` = { amorce, vus }.
//   (26 déc.) Une vente de plus de 48 h n'est pas « lue à l'instant » (un compte rouvert après 40 jours en annonçait des dizaines), et
//   une vente déjà dite (fête, île « capté ») ne se redit pas. `dite` : (tx) → bool.
export function ventesAMontrer(rangs, memo, { maintenant = Date.now(), dite = () => false } = {}) {
  if (!memo || !Array.isArray(rangs)) return [];
  const vus = new Set(memo.vus);
  return rangs.filter((r) => r && r.cle && !vus.has(r.cle)).filter((r) => { const t = versMs(r.vendueLe ?? r.t); return t != null && t > memo.amorce && evenementRecent(t, maintenant) && !dite(r.tx); });
}

// Le montant : une seule vente ⇒ SON prix tel que la rangée l'écrit ; plusieurs ⇒ rien (jamais une somme de textes).
const montantDe = (l) => (l.length === 1 && l[0].prix ? String(l[0].prix) : '');

export default function VenteLue({ rangs }) {
  const [moment, setMoment] = React.useState(null);   // { ventes, etape }
  const [hote, setHote] = React.useState(null);
  const pret = Array.isArray(rangs);
  React.useEffect(() => {
    if (!pret || moment) return undefined;
    let memo = lire();
    if (!memo) { ecrire({ amorce: Date.now(), vus: [] }); return undefined; }   // première visite : on amorce, rien ne joue
    const l = ventesAMontrer(rangs, memo, { dite: venteDejaDite });
    if (!l.length) return undefined;
    noterVentesDites(l.map((r) => r.tx));
    memo = { amorce: memo.amorce, vus: [...memo.vus, ...l.map((r) => r.cle)] };
    ecrire(memo);   // une fois par vente, même si l'écran se ferme pendant le moment
    const h = [...document.querySelectorAll('.vrm-main h1.n-v3-titre, .vrm-main h1.n-v3-titre-dessous, .vrm-main h1.n-grand-titre, .vrm-main .vrm-screen-head .vrm-display')].find((x) => x.getClientRects().length);
    if (!h || !h.parentElement) return undefined;
    const place = document.createElement('span');
    place.className = 'vrm-vl-place';
    // La place libre entre le titre et les boutons de la barre : assez (≥ 190 px) ⇒ juste après « Ventes » ; sinon (téléphone)
    // la bulle se cale à DROITE de la ligne du titre, par-dessus ses boutons le temps du moment (un toucher la ferme) —
    // jamais sur une rangée de la liste. La place est posée dans la barre de titre entière (pas dans sa moitié gauche).
    const barre = h.closest('header, .vrm-tete-row'); const droite = barre && barre.querySelector('.n-barre-droite, .vrm-screen-actions');
    const parent = barre || h.parentElement;
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    const rp = parent.getBoundingClientRect();
    // La boîte du TEXTE du titre (un titre en bloc prend toute la ligne) : la bulle se pose juste après le mot.
    let rh = h.getBoundingClientRect(); try { const rg = document.createRange(); rg.selectNodeContents(h); const b = rg.getBoundingClientRect(); if (b.width) rh = b; } catch (_) {}
    const finLibre = droite && droite.getClientRects().length ? droite.getBoundingClientRect().left : rp.right;
    place.style.top = (rh.top - rp.top + rh.height / 2) + 'px';
    if (finLibre - rh.right - 28 >= 190) place.style.left = (rh.right - rp.left + 14) + 'px';
    else { place.style.right = Math.max(0, rp.right - (droite && droite.getClientRects().length ? droite.getBoundingClientRect().right : rp.right)) + 'px'; place.setAttribute('data-vl-droite', ''); }
    parent.appendChild(place);
    setHote(place);
    setMoment({ ventes: l, etape: reduit() ? 4 : 0 });
    return undefined;
  }, [pret, rangs, moment]);
  // La suite des étapes (0 lue · 1 montant · 2 sourire · 3 la rangée glisse · 4 rangée/N° · 5 fin).
  React.useEffect(() => {
    if (!moment || moment.etape >= 5) return undefined;
    const delais = reduit() ? [0, 0, 0, 0, 4200] : [700, 600, 500, 900, 2600];
    const t = setTimeout(() => setMoment((m) => (m ? { ...m, etape: m.etape + 1 } : m)), delais[moment.etape]);
    return () => clearTimeout(t);
  }, [moment]);
  // La rangée de la vente glisse en place, soulignée (WAAPI, transform ; le liseré est un box-shadow qui s'éteint).
  React.useEffect(() => {
    if (!moment || moment.etape !== 3 || reduit()) return;
    for (const r of moment.ventes.slice(0, 8)) {
      const q = `[data-vn-rang="${CSS.escape(r.cle)}"], [data-vn-route="${CSS.escape(r.cle)}"], [data-tt-ligne="${CSS.escape(r.cle)}"]`;
      const el = document.querySelector(q); if (!el || !el.animate) continue;
      try {
        el.animate([{ transform: 'translateX(-10px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.12,.32,1)' });
        el.animate([{ boxShadow: 'inset 3px 0 0 var(--n-v3-encre)' }, { boxShadow: 'inset 3px 0 0 var(--n-v3-encre)', offset: .7 }, { boxShadow: 'inset 0 0 0 transparent' }], { duration: 2400, easing: 'ease-out' });
      } catch (_) {}
    }
  }, [moment]);
  React.useEffect(() => {
    if (moment && moment.etape >= 5 && hote) { const t = setTimeout(() => { try { hote.remove(); } catch (_) {} setHote(null); }, 220); return () => clearTimeout(t); }
    return undefined;
  }, [moment, hote]);
  React.useEffect(() => () => { if (hote) try { hote.remove(); } catch (_) {} }, [hote]);   // l'écran quitté : la place part avec lui
  if (!moment || !hote) return null;
  const { ventes, etape } = moment;
  const n = ventes.length, un = ventes[0];
  const site = NOMS[un.site] || NOMS[String(un.site || '').split(':')[0]] || '';
  const num = n === 1 && un.num && !un.numPasSu ? String(un.num) : '';
  const texte = etape >= 4
    ? (num ? tr('vl.rangee', { n: num }) : tr('vl.dansVentes'))
    : (n > 1 ? tr('vl.lues', { n }) : site ? tr('vl.lue', { site }) : tr('vl.lueSeule'));
  const montant = montantDe(ventes);
  return createPortal(
    <span className="vrm-vl" onClick={() => setMoment((m) => (m ? { ...m, etape: 5 } : m))} data-vl-etape={etape} data-vl-n={n} data-vl-sortie={etape >= 5 ? '' : undefined} role="status">
      <Robot attitude={etape >= 2 ? 'bien' : 'lit'} taille={28}/>
      <span className="vrm-vl-bulle">
        <span key={etape >= 4 ? 'fin' : 'lu'} className="vrm-vl-t">{texte}</span>
        {montant && etape >= 1 && etape < 4 ? <span className="vrm-vl-m n-rv-roule is-roule">{montant}</span> : null}
      </span>
    </span>, hote);
}
