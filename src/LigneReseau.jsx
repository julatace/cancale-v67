// ════════════════════════════════════════════════════════════════════════════
//  LA LIGNE DU RÉSEAU — la seule mention du hors ligne (31 déc. 2026, v19 ; la règle : src/horsLigneRegle.js §4)
//  « Hors ligne · données de 14:32 · Recharger », et au retour « Envoi de 3 gestes… » puis « Envoyés ». Toujours au même endroit :
//  au ras du haut de la barre d'onglets (téléphone), au bas de la zone des écrans (ordinateur). Fixe, hors de la page : rien ne bouge
//  quand elle arrive ou s'en va, et elle ne couvre rien (la fin de l'écran défile au-dessus d'elle, `.vrm-main::after`).
//  Plusieurs demandes peuvent coexister : UNE seule est montrée, choisie par src/ligneReseauRegle.js.
//  La MÊME ligne est peinte avant l'app avec la copie de l'écran (src/CopieEcran.jsx) : elle ne saute pas à l'arrivée de l'app.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from './i18n/index.js';
import { observerTaille } from './tailleObservee.js';
import { vuHorsLigne } from './horsLigneRegle.js';
import { demander, retirer, ligneElue, suivreLigne } from './ligneReseauRegle.js';
import './ligne-reseau.css';

// « données de 14:32 », ou « données du 30/12 à 14:32 » si elles ne sont pas d'aujourd'hui ; '' si l'heure n'est pas sue.
export function texteDonnees(uid) {
  const v = vuHorsLigne(uid); if (!v) return { texte: '', heure: '' };
  try {
    const d = new Date(v.at), heure = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
    return { heure, texte: v.aujourdhui ? tr('horsligne.badge.donnees', { heure }) : tr('horsligne.badge.donneesJour', { jour: d.toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }), heure }) };
  } catch (_) { return { texte: '', heure: '' }; }
}
// La hauteur de la barre d'onglets relevée à la dernière ouverture (« h|largeur ») : la place est juste avant même que l'app la mesure.
const barreConnue = () => { try { const [h, l] = String(localStorage.getItem('vrm_barre_bas_px') || '').split('|').map(Number); return h > 0 && h < 400 && l === window.innerWidth ? h : 84; } catch (_) { return 84; } };
const gauche = () => { try { if (window.innerWidth < 1024) return 0; const m = document.querySelector('.vrm-main'); return m ? Math.max(0, Math.round(m.getBoundingClientRect().left)) : 0; } catch (_) { return 0; } };

export function LigneReseau({ uid = '', etat = 'hors', texte = '', detail = '', onToucher = null, action = null, attrs = null, dansLaCopie = false }) {
  const hors = etat === 'hors';
  const [x, setX] = React.useState(gauche), [ouvert, setOuvert] = React.useState(false);
  const moi = React.useId(), elue = React.useSyncExternalStore(suivreLigne, ligneElue, () => null), montree = dansLaCopie || elue === moi;
  React.useLayoutEffect(() => { if (!dansLaCopie) demander(moi, etat); }, [moi, etat, dansLaCopie]);
  React.useLayoutEffect(() => () => retirer(moi), [moi]);
  React.useLayoutEffect(() => {
    if (!montree) return undefined;
    const f = () => setX(gauche()); f();   // (la copie d'avant l'app aussi : sa zone d'écran n'est dans la page qu'après ce rendu)
    if (dansLaCopie) return undefined;
    const root = document.documentElement; root.setAttribute('data-ligne-reseau', ''); window.addEventListener('resize', f);
    const arreter = observerTaille([document.querySelector('.vrm-main')], f);
    return () => { root.removeAttribute('data-ligne-reseau'); window.removeEventListener('resize', f); arreter(); };
  }, [dansLaCopie, montree]);
  if (!montree || typeof document === 'undefined' || !document.body) return null;
  const d = hors ? texteDonnees(uid) : null;
  const ligne = (
    <div className="vrm-lr" role="status" aria-live="polite" data-etat-reseau={etat} style={{ '--lr-barre': barreConnue() + 'px', left: x || undefined }}
      {...(hors ? { 'data-hors-ligne-badge': '', 'data-hors-ligne-vu': d.heure || undefined, title: d.heure && !dansLaCopie ? tr('horsligne.badge.vuA', { heure: d.heure }) : undefined } : {})} {...(attrs || {})}>
      {hors ? <svg className="vrm-lr-ic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11.3-3.8M16.9 11.3A10 10 0 0 1 19 12.9M5 12.9a10 10 0 0 1 5.2-2.7M12 20h.01"/></svg> : null}
      {detail && !hors ? <button type="button" className="vrm-lr-geste vrm-lr-tap" aria-expanded={ouvert ? 'true' : 'false'} data-pastille-tap="" onClick={() => { setOuvert((o) => !o); if (onToucher) onToucher(); }}>
        <span className="vrm-lr-texte" {...(ouvert ? { 'data-pastille-detail': '' } : {})}>{ouvert ? detail : texte}</span></button>
      : <span className="vrm-lr-texte">{hors ? [tr('horsligne.badge'), d.texte].filter(Boolean).join(' · ') : texte}</span>}
      {action ? <button type="button" className="vrm-lr-geste" onClick={action.onClick} {...(action.attrs || {})}>{action.libelle}</button> : null}
    </div>
  );
  return dansLaCopie ? ligne : createPortal(ligne, document.body);
}
export default LigneReseau;
