// ── src/activite/Activite.jsx — « EN DIRECT », à droite du titre de l'écran (1er janv. 2027, v25-direct) ───────────────────
// Une pastille DANS la ligne de titre, seulement quand une action tourne : l'anneau avance, « Republication 3/12 », le compte. Elle
// ne flotte pas, ne recouvre rien, ne resserre jamais le titre (elle prend la forme qui tient). Au téléphone, là où l'écran a un « ? »,
// elle prend SA place le temps de l'action et l'aide est dans la feuille. Un toucher ouvre le détail (src/activite/FeuilleActivite.jsx).
// Aucune lecture : la règle (./regle.js) range ce que l'app sait déjà.
import React from 'react';
import { tr, heure as heureLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { useFaitsAgir } from '../agir/porte.js';
import { relireEtatExtBientot } from '../App.jsx';
import { lazySur } from '../chargementSur.js';
import { activite, avancement, formePastille } from './regle.js';
import './activite.css';

const FeuilleActivite = lazySur(() => import('./FeuilleActivite.jsx'));
export const ICONES_ACT = { republier: 'sync', favoris: 'heart', baisse: 'tag', prix: 'tag', publier: 'plus', masquer: 'eyeOff', supprimer: 'trash', message: 'chat', reponse: 'chat', offre: 'chat', relance: 'chat', bordereau: 'printer', vacances: 'sleep', evaluation: 'star', lot: 'pile', agent: 'spark', pause: 'sleep' };

// Ce que fait l'action, en mots courts ; l'état quand ce n'est pas « ça avance ».
export const nomAction = (a) => tr('act.s.' + a.sorte);
export const phraseEtat = (a) => (a.etat === 'verification' ? tr('act.verification') : a.etat === 'apres' ? tr('favav.apres_repub') : a.etat === 'pause' ? tr('act.pause') : a.etat === 'prochain' ? tr('act.prochain', { h: heureLoc(a.prochain) }) : '');
export const nomCompteAct = (F, uid) => str(uid && F && F.noms && F.noms.vinted && F.noms.vinted[uid]);
const COURTS = new Set(['republier', 'favoris', 'baisse', 'publier', 'bordereau']);   // le mot court, quand la place manque (sinon « un geste »)
const str = (v) => String(v || '');

export function Anneau({ a, icone = '', Icon = null, taille = 28 }) {
  const v = avancement(a), R = 12, C = 2 * Math.PI * R;
  return (
    <span className="n-act-rond" data-act-etat={a.etat} data-act-compte={v ? '1' : '0'} style={{ width: taille, height: taille }} aria-hidden="true">
      <svg viewBox="0 0 28 28" width={taille} height={taille} fill="none"><circle className="n-act-rail" cx="14" cy="14" r={R} strokeWidth="2.5"/>
        <circle className="n-act-arc" cx="14" cy="14" r={R} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={v ? C * (1 - Math.max(.04, a.fait / v.total)) : C * .72} transform="rotate(-90 14 14)"/></svg>
      {Icon && icone ? <Icon name={icone} size={Math.round(taille * .46)}/> : null}
    </span>
  );
}

export function useActivite(horsIci = false) {
  const F = useFaitsAgir();
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 15000); return () => clearInterval(t); }, []);
  // L'extension dit elle-même que son action a bougé : son état est redemandé (un message au pont, jamais la base).
  React.useEffect(() => { const f = (e) => { const d = e && e.detail; setMaintenant(Date.now()); if (d && d.type === 'maj' && (d.quoi === 'direct' || d.quoi === 'discretion')) relireEtatExtBientot(); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f); }, []);
  const vm = React.useMemo(() => activite(F, Math.max(maintenant, Date.now() - 1000)), [F, maintenant]);
  return { F, vm, actions: horsIci ? vm.actions.filter((a) => !a.ici) : vm.actions };
}

// La place libre à droite du titre, mesurée avant d'être peinte : la ligne moins ce qu'elle porte déjà.
function usePlace(ref, actif, fixe) {
  const [px, setPx] = React.useState(fixe || 0);
  React.useLayoutEffect(() => {
    if (!actif || fixe) return undefined;
    const bouton = ref.current, tete = bouton && bouton.closest('.n-v3-tete'); if (!tete) return undefined;
    const bloc = tete.closest('.n-v3-bloc') || tete, dessous = !!bouton.closest('.n-barre-droite'), h1 = bloc.querySelector('h1');
    const mesurer = () => {
      if (!bouton.isConnected) return;
      const t = tete.getBoundingClientRect(), b = bouton.getBoundingClientRect(); let g = t.left + 16, d = t.right - 16;
      if (h1) { const r = document.createRange(); r.selectNodeContents(h1); const q = r.getBoundingClientRect(); if (q.width && q.top < b.bottom && q.bottom > b.top) g = q.right; }   // un titre posé plus bas ne prend rien ici
      // À droite, le premier bouton qui n'est pas elle (ou le début de la barre de droite).
      for (const x of tete.querySelectorAll('.n-barre-droite button')) { if (x === bouton || bouton.contains(x)) continue; const q = x.getBoundingClientRect(); if (q.width && q.left < d) d = q.left; }
      setPx(Math.max(44, Math.floor(d - g - (dessous ? 12 : 10))));
    };
    mesurer();
    const o = typeof ResizeObserver === 'function' ? new ResizeObserver(() => requestAnimationFrame(mesurer)) : null;
    if (o) { o.observe(tete); if (h1) o.observe(h1); }
    return () => { if (o) o.disconnect(); };
  }, [actif, fixe]); // eslint-disable-line react-hooks/exhaustive-deps
  return px;
}

// `lieu` : 'titre' (téléphone, à droite du titre) · 'barre' (ordinateur) · 'journee'
// (ordinateur, Aujourd'hui : la carte « En direct » dit déjà CE navigateur, la pastille ne dit que les autres).
export default function Activite({ lieu = 'titre', aide = null, Icon = null, base = '', entetes = null }) {
  useLangue();
  const { F, vm, actions } = useActivite(lieu === 'journee');
  const [ouverte, setOuverte] = React.useState(false);
  const ref = React.useRef(null);
  const a = actions[0] || null;
  const px = usePlace(ref, !!a, lieu === 'barre' || lieu === 'journee' ? 260 : 0);
  const forme = formePastille(px), v = a && avancement(a), compte = a ? nomCompteAct(F, a.uid) : '', etat = a ? phraseEtat(a) : '';
  const texte = a ? [nomAction(a), v ? tr('act.nSur', v) : a.num ? tr('act.num', { n: a.num }) : '', etat, compte, a.nav].filter(Boolean).join(' · ') : '';
  const sous = a ? etat || compte || a.nav.split(' · ')[0] || tr('act.enCours') : '';
  return (
    <>
      {a ? <button ref={ref} type="button" className="n-act" data-activite={a.sorte} data-act-forme={forme} data-act-lieu={lieu} data-act-etat={a.etat} data-act-n={actions.length} data-act-av={v ? `${v.n}/${v.total}` : ''} data-act-uid={a.uid || undefined}
        style={{ maxWidth: px }} aria-haspopup="dialog" aria-label={tr('act.ouvrir', { quoi: texte })} title={texte} onClick={() => setOuverte(true)}>
        <Anneau a={a} icone={ICONES_ACT[a.sorte] || 'pulse'} Icon={Icon}/>
        {forme === 'texte' ? <span className="n-act-t"><span className="n-act-l1"><span className="n-act-nom">{nomAction(a)}</span>{v ? <b>{v.n}/{v.total}</b> : a.num ? <b>{tr('act.num', { n: a.num })}</b> : null}</span>
          <span className={'n-act-l2' + (!etat && compte ? ' vrm-sensible' : '')}>{sous}{actions.length > 1 ? ' · +' + (actions.length - 1) : ''}</span></span>
          : forme === 'court' ? <span className="n-act-t">{v ? <b className="n-act-c">{v.n}/{v.total}</b> : a.num ? <b className="n-act-c">{tr('act.num', { n: a.num })}</b> : null}<span className="n-act-l2">{etat || tr('act.c.' + (COURTS.has(a.sorte) ? a.sorte : 'autre'))}</span></span>
            : forme === 'compte' && v ? <b className="n-act-c">{v.n}/{v.total}</b> : null}
      </button> : aide}
      {/* L'état se dit une fois au lecteur d'écran quand il change de travail, jamais à chaque pas. */}
      <span className="vrm-sr" role="status">{a ? nomAction(a) : ''}</span>
      {ouverte ? <React.Suspense fallback={null}><FeuilleActivite F={F} vm={vm} aide={a ? aide : null} Icon={Icon} base={base} entetes={entetes} onFermer={() => setOuverte(false)}/></React.Suspense> : null}
    </>
  );
}
