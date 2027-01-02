// ── src/natif/EtatAnnonce.jsx — L'ÉTAT D'UNE ANNONCE, D'UN COUP D'ŒIL (1er janv. 2027) ──────────────────────────────────────────
// Julien : « je peux pas voir si elles sont masquées d'un coup d'œil. J'aimerais bien voir en vérification ou masquées. »
//   <SigneEtat etat/>   sur la photo : l'icône de l'état (œil barré, horloge…) ; la photo passe en retrait quand aucun acheteur ne la voit ;
//   <MotEtat etat/>     sur la rangée : l'icône et le mot. « En ligne » ne se dit jamais (c'est le cas de presque toutes).
// Les états sont ceux de src/articles/modele.js, LUS chez le site : masquée = `is_hidden`, en vérification = <verification-regle>
// (`is_processing` ou une alerte posée par Vinted), réservée = `is_reserved`, brouillon = `is_draft`. Rien n'est déduit d'une absence, et
// ce n'est qu'un état par annonce : aucune alerte, aucun compteur de « modération » (décision du 17 déc.).
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import './etat-annonce.css';

const TRACES = {
  masquee: <><path d="M3.5 3.5l17 17"/><path d="M9.9 5.6A9.7 9.7 0 0 1 12 5.4c5 0 8.4 4.2 9.4 6.6a13 13 0 0 1-2.9 4M6.2 7.4A13.3 13.3 0 0 0 2.6 12c1 2.4 4.4 6.6 9.4 6.6 1.6 0 3-.4 4.2-1M10 10.2a2.8 2.8 0 0 0 3.9 3.9"/></>,
  verification: <><circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.3l3.4 2"/></>,
  reservee: <path d="M6.8 4h10.4v16.2L12 16.3l-5.2 3.9z"/>,
  pause: <path d="M8.8 5.5v13M15.2 5.5v13"/>,
  brouillon: <><path d="M4.5 19.5l.9-4L16.2 4.7a2 2 0 0 1 2.8 0l.3.3a2 2 0 0 1 0 2.8L8.5 18.6z"/><path d="M14.3 6.6l3.1 3.1"/></>,
  aconfirmer: <><circle cx="12" cy="12" r="8.6"/><path d="M9.7 9.6a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.1.8-1.1 1.6M12 16.4v.1"/></>,
  vendue: <path d="M5 12.6l4.6 4.6L19.2 7"/>,
  retiree: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>,
};
const TRACE_DE = { attente: 'verification', corriger: 'brouillon', refusee: 'retiree' };   // Vestiaire : sa validation, ses corrections
// Ce que personne ne peut acheter en ce moment : la photo passe en retrait.
const EN_RETRAIT = new Set(['masquee', 'verification', 'pause', 'retiree']);

// L'état à MONTRER d'un article : le sien ; en ligne mais réservée par Vinted pour un acheteur ⇒ « réservée ». '' = rien à dire.
export function etatAMontrer(a) {
  if (!a || !a.etat) return '';
  if (a.etat !== 'enligne') return a.etat;
  return (Array.isArray(a.annonces) ? a.annonces : []).some((x) => x && x.etat === 'enligne' && x.reservee === true) ? 'reservee' : '';
}
export const nomEtat = (etat) => (etat === 'aconfirmer' ? tr('px.an.aconfirmer') : tr('tableau.etat.' + etat));
const pourquoi = (etat) => (etat === 'verification' ? tr('egalite.verif.pourquoi') : undefined);
export function IconeEtat({ etat, taille = 14 }) {
  const t = TRACES[etat] || TRACES[TRACE_DE[etat]];
  return t ? <svg className="n-etat-ic" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{t}</svg> : null;
}
// Sur la photo. `voile` : le mot est déjà posé sur la photo ⇒ le retrait seul, sans une 2e icône. `seul` : aucun mot à côté (le filtre le dit déjà) ⇒ l'icône porte le nom pour le lecteur d'écran.
export function SigneEtat({ etat, seul = false, voile = false }) {
  if (!etat || !(TRACES[etat] || TRACE_DE[etat])) return null;
  const retrait = EN_RETRAIT.has(etat);
  if (voile && !retrait) return null;
  return <span className="n-etat-signe" data-etat-signe={etat} data-etat-retrait={retrait ? '1' : undefined} {...(seul ? { role: 'img', 'aria-label': nomEtat(etat), title: pourquoi(etat) } : { 'aria-hidden': 'true' })}>{voile ? null : <i><IconeEtat etat={etat}/></i>}</span>;
}
export function MotEtat({ etat, className = '', attrs = null, sansIcone = false }) {
  if (!etat) return null;
  return <span className={cx('n-etat-mot', className)} data-ad-bandeau={etat} title={pourquoi(etat)} data-sans-icone={sansIcone ? '' : undefined} {...(attrs || {})}>{sansIcone ? null : <IconeEtat etat={etat} taille={13}/>}<span>{nomEtat(etat)}</span></span>;
}
