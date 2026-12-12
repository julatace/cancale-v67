// ── src/retourAction/RetoursAction.jsx — LE RETOUR D'UNE ACTION, DANS VRM (11 déc., ext. 5.599 `retourrassurant`) ─────────
// Julien : « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le pop-up
// ou une info […] et même quand ça réussit pas, dire où ça en est », avec le petit robot de l'extension.
// Chargé à la demande (rien au démarrage) quand l'extension a publié un retour que l'app n'a pas encore dit (aMontrer.js).
// (11 déc., Julien en voyant la feuille : « Tu peux juste faire le robot qui parle ») — PLUS de feuille ni de voile :
//   LE ROBOT (src/robot/Robot.jsx) et UNE bulle de parole à côté de lui, non bloquante (rien derrière n'est couvert ni éteint) :
//   · au téléphone, au-dessus de la barre d'onglets (mesurée : jamais sur elle ni sur un bouton plein du bas) ; à l'ordinateur,
//     en bas à droite ;
//   · RÉUSSI (prouvé par l'extension) : `role="status"`, le robot sourit, la bulle se referme seule (tenue sous le doigt/la souris) ;
//   · ÉCHEC / PAS SU : `role="alert"`, elle RESTE jusqu'à son geste ou la croix — ce qui n'a pas marché · l'état RÉEL d'après
//     (la phrase choisie PAR L'EXTENSION après sa relecture : l'app ne la choisit jamais) · le geste court dans la bulle ;
//   · plusieurs retours ⇒ UNE bulle qui dit le compte (« 3 retours ») et se déplie, jamais une pile ;
//   · la croix est DESSINÉE ici (un trait SVG), jamais un glyphe posé par l'app (une croix vide ne se voit pas : 11 déc.).
// (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux », « comme quand je reçois un message »)
//   PLUS DE ROBOT : la bulle devient une NOTIFICATION D'IPHONE en haut de l'écran — l'icône de VRM, « VRM · maintenant », le
//   titre en gras (ce qui s'est passé), la ligne (l'état réel). Le comportement ne change pas (réussi : part seule ; échec : reste
//   jusqu'à son geste ou la croix). L'humeur du retour reste une DONNÉE (`data-retour-humeur`), plus un visage.
// Les mots : textes.gen.js, copie refabriquée de vinted-sync-extension/vrm-ui.js (les MÊMES que la page du site).
import React from 'react';
import { createPortal } from 'react-dom';
import { langueCourante, localeCourante, tr } from '../i18n/index.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { MOTS_RETOUR, retourTextes } from './textes.gen.js';
import { noterRetourVu } from './aMontrer.js';
import { usePeutAgir } from '../agir/porte.js';
import { GESTES_AGIR } from '../agir/peutAgir.js';
import { PasConnectee } from '../agir/Agir.jsx';
import './retour-action.css';

const T = (cle, vars) => { const m = MOTS_RETOUR[cle]; const s = m ? (m[langueCourante()] || m.fr) : String(cle); return vars ? String(s).replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
const F = {
  heure: (ms) => { try { return new Date(Number(ms)).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } },
  euros: (n) => { try { return Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }); } catch (_) { return n + ' €'; } },
};
export const motsRetour = (r) => retourTextes(r, T, F);

// L'humeur du retour (celle de l'extension) : une donnée posée sur la notification, plus un visage (12 déc.).
const HUMEURS = ['content', 'souci', 'doute', 'regarde'];
// La phrase rassurante d'une commande (Agir, `EtatEnvoi`) : la MÊME que le pop-up.
export function PhraseRetour({ retour }) {
  const m = retour ? motsRetour(retour) : null;
  if (!m || m.issue !== 'echec' || !m.phrase) return null;
  return <span className="n-retour-phrase" data-retour-rassure="" data-retour-etat={m.etat}>{m.phrase}</span>;
}

// Le geste de la porte (`peutAgir`) que rouvre « Reprendre » / « Réessayer » : celui de l'action ratée, sinon le panneau complet.
const GESTE_DE_RETOUR = { republier: 'republier', prix: 'prix', masquer: 'masquer', message: 'repondre', offre: 'offre', favoris: 'favoris', bordereau: 'bordereau' };
function siteRetour(r) { const s = (r.vars && r.vars.site) || 'vinted'; return s === 'ebay' || !GESTES_AGIR[s] ? 'vinted' : s; }
function gestePorte(r) { const g = GESTE_DE_RETOUR[r.action]; return g && GESTES_AGIR[siteRetour(r)][g] ? g : 'automatisations'; }

function gesteRetour(r) {
  const site = siteRetour(r);
  const page = r.action === 'favoris' ? 'favoris' : r.action === 'offre' || r.action === 'message' ? 'messages' : r.action === 'bordereau' ? 'ventes' : 'annonces';
  const ids = r.cible ? [String(r.cible)] : [];
  if (r.geste === 'connecter') { try { window.dispatchEvent(new Event('vrm:extension-ouvrir')); } catch (_) {} return; }
  // « Reprendre » / « Réessayer » / « Ouvrir » : le panneau de l'extension, sur la bonne page — rien ne part sans SON toucher là-bas.
  try { ouvrirPanneau({ site, page, ids, action: r.geste === 'reprendre' && r.action === 'republier' ? 'republier' : '' }); } catch (_) {}
}

// (avant le 12 déc.) Où poser la bulle en bas — gardé pour la mesure, la notification se pose désormais en haut.
function basLibre() {
  try {
    const H = window.innerHeight || 0;
    let haut = H;
    for (const b of document.querySelectorAll('[data-n-onglets]')) {
      const r = b.getBoundingClientRect();
      if (r.height > 0 && r.width > 0 && r.top > H / 2 && r.top < haut && getComputedStyle(b).visibility !== 'hidden') haut = r.top;
    }
    return Math.max(0, Math.round(H - haut));
  } catch (_) { return 0; }
}

const Croix = () => (
  <svg className="n-retour-croix-trait" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

// Le bouton du geste passe par la porte (`peutAgir`, par le panneau de CE navigateur) : extension pas prête ⇒ bouton éteint et la
// ligne courte qui dit pourquoi ; rien ne part. « Connecter » ouvre seulement la page Extension de VRM (aucun geste).
function GesteRetour({ x, onGeste }) {
  const { r, m } = x;
  const v = usePeutAgir(siteRetour(r), '*', gestePorte(r), 'panneau');
  const libre = r.geste === 'connecter' || v.ok;
  return (
    <>
      <button type="button" className="sb-touche n-retour-geste" data-retour-geste={m.cleGeste} aria-disabled={libre ? undefined : 'true'}
        data-agir={libre ? 'ok' : 'lecture'} onClick={libre ? () => onGeste(x) : undefined}>{m.geste}</button>
      {libre ? null : <PasConnectee verdict={v}/>}
    </>
  );
}

function Ligne({ x, onGeste, principale = false }) {
  const { r, m } = x;
  return (
    <div className="n-retour-ligne" data-retour={m.issue === 'echec' ? 'echec' : 'ok'} data-retour-etat={m.etat || undefined}
      data-retour-action={r.action} data-retour-phrase={r.phrase} data-retour-principale={principale ? '' : undefined}>
      <b className="n-retour-quoi" data-retour-quoi="">{m.quoi}</b>
      {m.phrase ? <span className="n-retour-phrase" data-retour-rassure="" data-retour-etat={m.etat}>{m.phrase}</span> : null}
      {m.issue === 'echec' && m.geste ? <GesteRetour x={x} onGeste={onGeste}/> : null}
    </div>
  );
}

function Bulle({ items, onFin, onGeste }) {
  const echec = items.some((x) => x.m.issue === 'echec');
  const [ouverte, setOuverte] = React.useState(false);
  const [bas, setBas] = React.useState(() => basLibre());
  const [part, setPart] = React.useState(false);
  const tenu = React.useRef(false);
  const ids = items.map((x) => x.r.id).join(',');
  React.useLayoutEffect(() => {
    const poser = () => setBas(basLibre());
    poser(); const t = setTimeout(poser, 400);
    window.addEventListener('resize', poser);
    return () => { clearTimeout(t); window.removeEventListener('resize', poser); };
  }, []);
  // Réussi seul : la bulle part seule (4 s, tenue tant qu'on la touche ou la survole ; le focus clavier la tient aussi).
  React.useEffect(() => {
    if (echec) return undefined;
    const fin = Date.now() + 4000;
    const t = setInterval(() => { if (Date.now() > fin && !tenu.current) { clearInterval(t); setPart(true); setTimeout(onFin, 220); } }, 200);
    return () => clearInterval(t);
  }, [echec, ids, onFin]);
  const premier = items[0];
  const autres = items.slice(1);
  const n = items.length;
  const tenir = (v) => () => { tenu.current = v; };
  // (12 déc.) Deux notifications en haut ne se couvrent jamais : la sienne pose sa hauteur, l'île du haut se pose dessous (ile.css).
  const boite = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = boite.current; const r = document.documentElement; if (!el) return undefined;
    const poser = () => { try { r.style.setProperty('--n-retour-h', Math.round(el.getBoundingClientRect().height + 8) + 'px'); } catch (_) {} };
    poser(); let ro = null; try { ro = new ResizeObserver(poser); ro.observe(el); } catch (_) {}
    return () => { if (ro) ro.disconnect(); try { r.style.removeProperty('--n-retour-h'); } catch (_) {} };
  }, []);
  return (
    <div ref={boite} className="n-retour-bulle" style={{ '--n-retour-bas': bas + 'px' }} data-retour-bulle="" data-retour-n={n}
      data-retour-part={part ? '' : undefined} data-retour-issue={echec ? 'echec' : 'ok'}
      data-retour-humeur={HUMEURS.includes(premier.m.humeur) ? premier.m.humeur : 'regarde'}
      role={echec ? 'alert' : 'status'} aria-live={echec ? 'assertive' : 'polite'}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onFin(); } }}
      onPointerEnter={tenir(true)} onPointerLeave={tenir(false)} onFocus={tenir(true)} onBlur={tenir(false)}>
      <img className="n-retour-app" src="/vrm-icon-v5-96.png" alt="" width="38" height="38" decoding="async" draggable="false" aria-hidden="true" data-retour-app=""/>
      <div className="n-retour-parole">
        <div className="n-retour-appli" data-retour-entete=""><span className="n-retour-nom">{tr('pop.app')}</span><span className="n-retour-quand">{tr('pop.maintenant')}</span></div>
        <div className="n-retour-tete">
          {n > 1
            ? <button type="button" className="sb-lien n-retour-compte" aria-expanded={ouverte} data-retour-compte="" onClick={() => setOuverte((o) => !o)}>
                {T('rt_n_retours', { n })}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d={ouverte ? 'M3 7.5l3-3 3 3' : 'M3 4.5l3 3 3-3'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            : <span/>}
          <button type="button" className="sb-rond n-retour-croix" aria-label={premier.m.fermer} title={premier.m.fermer} data-retour-fermer="" onClick={onFin}><Croix/></button>
        </div>
        <Ligne x={premier} onGeste={onGeste} principale/>
        {n > 1 && ouverte ? autres.map((x) => <Ligne key={x.r.id} x={x} onGeste={onGeste}/>) : null}
      </div>
    </div>
  );
}

export default function RetoursAction({ retours = [] }) {
  const [faits, setFaits] = React.useState(() => new Set());
  const items = retours.filter((x) => x && !faits.has(x.id)).map((r) => ({ r, m: motsRetour(r) })).filter((x) => x.m && (x.m.issue === 'echec' || x.m.issue === 'ok'))
    // l'échec d'abord (il attend un geste), le plus récent d'abord dans chaque groupe
    .sort((a, b) => (a.m.issue === 'echec' ? 0 : 1) - (b.m.issue === 'echec' ? 0 : 1) || Number(b.r.at || 0) - Number(a.r.at || 0));
  const cles = items.map((x) => x.r.id).join(',');
  const finirTout = React.useCallback(() => {
    const l = cles ? cles.split(',') : [];
    for (const id of l) noterRetourVu(id);
    setFaits((s) => new Set([...s, ...l]));
  }, [cles]);
  const geste = React.useCallback((x) => { gesteRetour(x.r); noterRetourVu(x.r.id); setFaits((s) => new Set([...s, x.r.id])); }, []);
  if (!items.length) return null;
  return createPortal(<Bulle key={items[0].r.id} items={items} onFin={finirTout} onGeste={geste}/>, document.body);
}
