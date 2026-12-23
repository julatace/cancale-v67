// ── src/natif/ecrans/argentQuestion.js — LA QUESTION D'ARGENT CHOISIE, partagée (8 déc., v3) ─────────────────────────────────
// Julien (8 déc.) : « Je ne dois avoir aucun ancien design dans l'application. » À l'ordinateur, Argent empilait DEUX segmentés
// (Mois · Statistiques · Déclarer · Factures, puis Vendu · Gagné · À déclarer · À venir). Il n'en reste qu'UNE rangée de pilules v3
// (App.jsx `ArgentNav`) : les quatre questions, puis les trois autres pages. La question choisie vit ici (cette session, comme hier :
// `vrm_argent_question`) pour que la rangée (dans la tête de l'écran) et le panneau (ArgentMois) disent la même.
// `useArgentLarge()` : vrai dès 760 px — là où la tête d'Argent est montrée (v3.css la tait en dessous, où la capsule de la v3 reste).
import React from 'react';
import { MQ_ORDINATEUR } from '../../coque.js';   // (17 déc., tablette) LA règle de coque, src/coque.js

export const QUESTIONS_ARGENT = ['vendu', 'gagne', 'declare', 'attends'];
const CLE_QUESTION = 'vrm_argent_question';
const EVT = 'vrm:argent-question';

export const lireQuestionArgent = () => { try { const q = window.sessionStorage.getItem(CLE_QUESTION); return QUESTIONS_ARGENT.includes(q) ? q : 'vendu'; } catch (_) { return 'vendu'; } };

export function choisirQuestionArgent(q) {
  if (!QUESTIONS_ARGENT.includes(q)) return;
  try { window.sessionStorage.setItem(CLE_QUESTION, q); } catch (_) { /* rien : la question reste choisie dans cet écran */ }
  try { window.dispatchEvent(new CustomEvent(EVT, { detail: q })); } catch (_) { /* rien */ }
}

// La question choisie, suivie partout où elle est montrée.
export function useQuestionArgent() {
  const [q, setQ] = React.useState(lireQuestionArgent);
  React.useEffect(() => {
    const f = (e) => { const v = e && e.detail; if (QUESTIONS_ARGENT.includes(v)) setQ(v); };
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, []);
  const choisir = React.useCallback((x) => { setQ(x); choisirQuestionArgent(x); }, []);
  return [q, choisir];
}

const REQ_LARGE = MQ_ORDINATEUR;
const abonner = (fn) => { try { const m = window.matchMedia(REQ_LARGE); m.addEventListener('change', fn); return () => m.removeEventListener('change', fn); } catch (_) { return () => {}; } };
const lireLarge = () => { try { return window.matchMedia(REQ_LARGE).matches; } catch (_) { return false; } };
export function useArgentLarge() { return React.useSyncExternalStore(abonner, lireLarge, () => false); }
