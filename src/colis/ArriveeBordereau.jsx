// ════════════════════════════════════════════════════════════════════════════
//  L'ARRIVÉE D'UN BORDEREAU (21 déc. 2026, « moment 8 », choisi par Julien : « bordereau capté par e-mail »)
//  Dans Ventes › « À envoyer », pour les bordereaux captés depuis la dernière fois qu'il a regardé (« Nouveau », genre
//  « expedier » du registre partagé src/vu/nouveaute.js — jamais une autre règle) :
//   1. l'e-mail tombe du haut, l'enveloppe s'ouvre ;
//   2. le bordereau en sort, net, au centre : le MODÈLE du transporteur (données floutées, 24 déc.), l'article et le N° ;
//   3. il file dans la liste et se réduit sur SA rangée (`[data-arrivee-id]`), qui s'allume (teinte, diode 6 px, « Nouveau ») ;
//      le nombre « À envoyer » roule ;
//   4. le robot le dit UNE fois : « Bordereau capté · N° 214 » (plusieurs à la fois : UNE animation, « 3 bordereaux captés »).
//  Une fois par bordereau (mémoire de la page + de l'appareil) ; mouvement réduit ⇒ aucun vol : la bulle du robot seule, posée.
//  Rien de lointain : Web Animations du navigateur, aucun script de CDN. Textes par tr().
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import Robot from '../robot/Robot.jsx';
import { marquerOuvert, retenirVu } from '../vu/Nouveaute.jsx';
import ModeleBordereau, { modeleDe } from './modelesBordereaux.jsx';
import { LogoTransporteur, LogoInconnu } from '../PastilleTransporteur.jsx';
import './arrivee-bordereau.css';

const CLE_JOUES = 'vrm_arrivees_jouees';   // commodité d'affichage (appareil) : une arrivée ne se rejoue pas
const lireJoues = () => { try { const o = JSON.parse(localStorage.getItem(CLE_JOUES) || '[]'); return Array.isArray(o) ? o.map(String) : []; } catch (_) { return []; } };
const ecrireJoues = (ids) => { try { localStorage.setItem(CLE_JOUES, JSON.stringify([...new Set([...lireJoues(), ...ids])].slice(-300))); } catch (_) { /* rien */ } };
const _jouesPage = new Set();
const sansMouvement = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Quels bordereaux jouer : les nouveaux pas encore joués (page et appareil), dans l'ordre de la liste.
export function aJouer(nouveaux, joues = []) {
  const deja = new Set([...joues, ..._jouesPage].map(String));
  return (nouveaux || []).filter((x) => x && x.id && !deja.has(String(x.id)));
}

const attendre = (ms) => new Promise((res) => setTimeout(res, ms));
const anim = (el, k, o) => { try { return el.animate(k, { fill: 'forwards', ...o }).finished.catch(() => {}); } catch (_) { return Promise.resolve(); } };

// (24 déc., Julien : « un modèle par type de bordereau, pas le vrai, données floutées ») Le bordereau qui sort : le MODÈLE du
// transporteur (src/colis/modelesBordereaux.jsx), choisi par la clé MACHINE `transporteurCle` — il ne reçoit QUE cette clé (aucun
// nom, aucune adresse, aucun n° du vrai bordereau). À côté, net, ce que VRM relie par la transaction : la photo, le titre, le N°.
export function Etiquette({ x, plus }) {
  const nom = x.transporteur || (x.transporteurCle ? '' : tr('ab.bordereau'));
  return (
    <div className="vrm-ab-lab" data-ab-etiquette="" data-ab-transporteur={modeleDe(x.transporteurCle)}>
      <div className="vrm-ab-papier"><ModeleBordereau cle={x.transporteurCle}/></div>
      <div className="vrm-ab-info">
        <div className="vrm-ab-lab-tete">
          {x.transporteurCle ? <LogoTransporteur cle={x.transporteurCle} taille={22} repli={<LogoInconnu taille={22}/>}/> : <LogoInconnu taille={22}/>}
          <b>{nom || tr('ab.bordereau')}</b>
        </div>
        <div className="vrm-ab-article">
          {x.photo ? <img className="vrm-ab-vignette" src={x.photo} alt="" decoding="async"/> : <span className="vrm-ab-vignette" aria-hidden="true"/>}
          <div className="vrm-ab-t1">{x.titre || tr('ab.article')}</div>
        </div>
        {x.limite ? <div className="vrm-ab-t2">{x.limite}</div> : null}
        {x.num ? <div className="vrm-ab-no">{tr('ab.numero', { n: x.num })}</div> : null}
        <div className="vrm-ab-legende">{tr('ab.modele')}</div>
      </div>
      {plus > 0 ? <span className="vrm-ab-plus" data-ab-plus={plus}>{'+' + plus}</span> : null}
    </div>
  );
}

// L'écran se remplit-il encore ? (les blocs d'attente et la ligne d'état de la coque, VISIBLES)
function enLecture() {
  try { return [...document.querySelectorAll('.vrm-main :is([data-etat-lecture], .n-os, .vrm-sq-barre, [data-squelette]), [data-copie-ecran]')].some((e) => e.getClientRects().length > 0); } catch (_) { return false; }
}

// `nouveaux` : [{ id, titre, num, transporteur, transporteurCle, photo, limite }] — les rangées « Nouveau » de la liste, dans son ordre.
export default function ArriveeBordereau({ nouveaux = [] }) {
  const [scene, setScene] = React.useState(null);   // { lot, phrase }
  const racine = React.useRef(null);
  const cle = (nouveaux || []).map((x) => x && x.id).join('|');
  React.useEffect(() => {
    const lot = aJouer(nouveaux, lireJoues());
    if (!lot.length) return undefined;
    const phrase = lot.length === 1 ? (lot[0].num ? tr('ab.capteN', { n: lot[0].num }) : tr('ab.capte')) : tr('ab.captesN', { n: lot.length });
    // (29 déc., revue colis) Le lot n'est noté « joué » qu'au DÉPART de la scène : une liste qui change dans les 350 ms annule le
    // minuteur, et la course suivante reprend ces bordereaux avec les nouveaux (avant : notés joués, jamais montrés).
    const jouer = () => { for (const x of lot) _jouesPage.add(String(x.id)); ecrireJoues(lot.map((x) => String(x.id))); setScene({ lot, phrase }); };
    // (2 janv., Julien : « ça bouge dans tous les sens pendant le chargement ») jamais PENDANT le chargement : la scène attend que l'écran
    // soit posé (plus un bloc gris, plus de « lecture en cours »), 20 s au plus ; la liste se pose d'abord (350 ms).
    const t0 = Date.now(); let t = 0, calme = 0;
    const voir = () => { calme = enLecture() ? 0 : calme + 1; if (calme >= 2 || Date.now() - t0 > 20000) jouer(); else t = setTimeout(voir, 350); };
    t = setTimeout(voir, 1);
    return () => clearTimeout(t);
  }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!scene) return undefined;
    let fini = false;
    const r = racine.current;
    const jouer = async () => {
      // La rangée VISIBLE (le téléphone et l'ordinateur peuvent monter chacun la leur ; une rangée `display: contents` n'a pas de boîte).
      const boite = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const cible = [...document.querySelectorAll(`[data-arrivee-id="${CSS.escape(String(scene.lot[0].id))}"]`)]
        .map((e) => (boite(e) ? e : [...e.children].find(boite) || null)).find(Boolean) || null;
      const ids = scene.lot.map((x) => x.id);
      retenirVu('expedier', ids);
      const noterVus = () => { retenirVu('expedier', ids, false); for (const y of scene.lot) if (y.t) marquerOuvert('expedier', y.id, y.t); };
      try { window.dispatchEvent(new CustomEvent('vrm:arrivee', { detail: { espace: 'expedier', ids: scene.lot.map((x) => String(x.id)) } })); } catch (_) { /* rien */ }
      const robot = r && r.querySelector('.vrm-ab-robot');
      if (sansMouvement() || !r) {
        if (robot) robot.classList.add('is-pose');
        setTimeout(noterVus, 4000);
        await attendre(2600); return;
      }
      const ml = r.querySelector('.vrm-ab-mail'), rabat = r.querySelector('.vrm-ab-rabat'), lab = r.querySelector('.vrm-ab-lab'), lueur = r.querySelector('.vrm-ab-lueur');
      if (cible) cible.setAttribute('data-ab-attend', '');
      // 1. l'e-mail tombe, l'enveloppe s'ouvre
      await anim(ml, [{ transform: 'translateY(-120px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.2,1.2,.35,1)' });
      anim(rabat, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(-1)' }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
      await attendre(220);
      // 2. le bordereau sort, net, au centre
      const m = ml.getBoundingClientRect();
      const L = lab.getBoundingClientRect();
      const dx0 = m.left + 30 - (L.left + L.width / 2), dy0 = m.top + 30 - (L.top + L.height / 2);
      anim(lueur, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'ease-out' });
      await anim(lab, [{ transform: `translate(${dx0}px,${dy0}px) scale(.12) rotate(-6deg)`, opacity: 0 }, { transform: `translate(${dx0 * .2}px,${dy0 * .2}px) scale(.9) rotate(-1deg)`, opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' });
      // Le modèle « sort de l'imprimante » : il descend de sa fente, ligne après ligne (≤ 600 ms).
      anim(lab.querySelector('.vrm-ab-modele'), [{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-10%)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.2,1)' });
      await attendre(1050);
      // 3. il file dans la liste et se réduit sur SA rangée
      anim(ml, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-120px)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.55,0,1,.45)' });
      anim(lueur, [{ opacity: 1 }, { opacity: 0 }], { duration: 520 });
      const c = cible ? cible.getBoundingClientRect() : null;
      const visible = c && c.bottom > 0 && c.top < window.innerHeight;
      const L2 = lab.getBoundingClientRect();
      const dx = visible ? (c.left + c.width / 2) - (L2.left + L2.width / 2) : 0, dy = visible ? (c.top + c.height / 2) - (L2.top + L2.height / 2) : window.innerHeight * .35;
      await anim(lab, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .25 + 30}px,${dy * .25 + 24}px) scale(.8) rotate(-2deg)`, opacity: 1, offset: .35 }, { transform: `translate(${dx}px,${dy}px) scale(.28)`, opacity: .9, offset: .85 }, { transform: `translate(${dx}px,${dy}px) scale(.24)`, opacity: 0 }], { duration: 820, easing: 'cubic-bezier(.65,0,.35,1)' });
      // La rangée se pose, allumée (« Nouveau ») ; elle reste allumée 4 s, puis la scène la note VUE (elle s'éteint en fondu).
      if (cible) { cible.removeAttribute('data-ab-attend'); cible.setAttribute('data-ab-pose', ''); setTimeout(() => cible.removeAttribute('data-ab-pose'), 1200); }
      setTimeout(noterVus, 4000);
      const n = document.querySelector('[data-colis-onglet-choix="envoyer"] .n-v3-compteur-n');
      if (n) { n.classList.remove('vrm-ab-roule'); void n.offsetWidth; n.classList.add('vrm-ab-roule'); }
      // 4. le robot le dit une fois
      if (robot) await anim(robot, [{ opacity: 0, transform: 'translateY(16px) scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' });
      await attendre(1900);
      if (robot) await anim(robot, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px) scale(.9)' }], { duration: 380, easing: 'ease-in' });
    };
    jouer().finally(() => { if (!fini) setScene(null); });
    return () => { fini = true; retenirVu('expedier', scene.lot.map((x) => x.id), false); const c = document.querySelector('[data-ab-attend]'); if (c) c.removeAttribute('data-ab-attend'); };
  }, [scene]);

  if (!scene || typeof document === 'undefined') return null;
  const x = scene.lot[0];
  const reduit = sansMouvement();
  return createPortal(
    <div ref={racine} className={'vrm-ab' + (reduit ? ' is-reduit' : '')} data-arrivee-bordereau={String(scene.lot.length)} aria-hidden={reduit ? undefined : 'true'}>
      {reduit ? null : <>
        <div className="vrm-ab-lueur"/>
        <div className="vrm-ab-mail">
          <span className="vrm-ab-env"><svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="7" width="22" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2"/><path className="vrm-ab-rabat" d="M4 9l10 7 10-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <span className="vrm-ab-mail-txt"><b>{tr('ab.mailDe')}</b><small>{scene.lot.length > 1 ? tr('ab.mailN', { n: scene.lot.length }) : tr('ab.mail')}</small></span>
          <time>{tr('ab.maintenant')}</time>
        </div>
        <div className="vrm-ab-scene"><Etiquette x={x} plus={scene.lot.length - 1}/></div>
      </>}
      <div className="vrm-ab-robot" role="status" aria-live="polite" data-ab-robot="">
        <Robot attitude="bien" taille={34}/>
        <span className="vrm-ab-bulle">{scene.phrase}</span>
      </div>
    </div>, document.body);
}
