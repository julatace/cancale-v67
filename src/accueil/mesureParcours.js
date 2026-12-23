// ══════════════════════════════════════════════════════════════════════════
// LA MESURE DES PARCOURS DE LA PAGE PUBLIQUE — PRÉPARÉE, ÉTEINTE (21 déc., landing-seo ; conseils #6 Clarity, #105 PostHog)
// ══════════════════════════════════════════════════════════════════════════
// Trois verrous, tous tenus ici :
//   1. ÉTEINTE tant qu'aucun identifiant n'est posé dans src/accueil-reglages.js (`MESURE_CLARITY_ID`, `MESURE_POSTHOG_CLE`) :
//      `mesureParcoursPrevue()` rend false, la page ne demande même pas le morceau du bandeau ;
//   2. JAMAIS DANS L'APP : seulement sur `/` (la vitrine, visiteur sans session) et `/tarifs`. Un visiteur qui entre dans
//      l'app après avoir accepté repart par un VRAI chargement de page (src/Accueil.jsx `entrer`) : le script de mesure
//      ne survit pas dans l'app (ventes, n° de suivi, adresses) ;
//   3. RIEN SANS CONSENTEMENT : « Refuser » vaut autant qu'« Accepter » ; sans choix, aucun script, aucune requête, aucun
//      cookie. Le choix est gardé 6 mois (CNIL), dans CE navigateur seulement, et se change depuis le pied de page.
// La CSP (vercel.json) n'autorise AUCUN de ces hôtes aujourd'hui : l'allumer est un geste de Julien (voir accueil-reglages.js).
// ══════════════════════════════════════════════════════════════════════════
import { MESURE_CLARITY_ID, MESURE_POSTHOG_CLE } from '../accueil-reglages.js';

const CLE = 'vrm_mesure_consentement';
const DUREE_MS = 182 * 86400000;   // ~6 mois
const PAGES_PUBLIQUES = /^\/(tarifs\/?)?$/;
let chargee = false;

export const mesureParcoursPrevue = () => !!(MESURE_CLARITY_ID || MESURE_POSTHOG_CLE);
// La page actuelle est-elle une page publique où la mesure a le droit de tourner ?
export const pagePubliqueMesurable = () => {
  try { return PAGES_PUBLIQUES.test(window.location.pathname || '/'); } catch (_) { return false; }
};
// Le choix gardé : 'oui' · 'non' · null (pas de choix, ou plus de 6 mois). Stockage refusé ⇒ null (on redemande).
export function choixMesure() {
  try {
    const v = JSON.parse(window.localStorage.getItem(CLE) || 'null');
    if (!v || (v.choix !== 'oui' && v.choix !== 'non') || !(Date.now() - v.at < DUREE_MS)) return null;
    return v.choix;
  } catch (_) { return null; }
}
export function poserChoixMesure(choix) {
  try { window.localStorage.setItem(CLE, JSON.stringify({ choix, at: Date.now() })); } catch (_) {}
  if (choix === 'oui') demarrerMesure();
}
// Un script de mesure tourne-t-il dans CETTE page ? (l'entrée dans l'app passe alors par un vrai chargement)
export const mesureChargee = () => chargee;

function script(src) {
  const s = document.createElement('script');
  s.async = true; s.src = src;
  document.head.appendChild(s);
}
// Démarre la mesure — seulement si elle est prévue, consentie, et sur une page publique.
export function demarrerMesure() {
  if (chargee || !mesureParcoursPrevue() || choixMesure() !== 'oui' || !pagePubliqueMesurable()) return false;
  chargee = true;
  if (MESURE_CLARITY_ID && /^[a-z0-9]{6,20}$/i.test(MESURE_CLARITY_ID)) {
    // La file d'attente de Clarity (son extrait officiel), sans script en ligne : posée depuis ce module.
    window.clarity = window.clarity || function clarity() { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consent');
    script(`https://www.clarity.ms/tag/${encodeURIComponent(MESURE_CLARITY_ID)}`);
  }
  if (MESURE_POSTHOG_CLE && /^phc_[A-Za-z0-9]{20,64}$/.test(MESURE_POSTHOG_CLE)) {
    // PostHog UE : la bibliothèque complète, puis `init` à son chargement (aucune file d'attente à imiter).
    const s = document.createElement('script');
    s.async = true; s.src = 'https://eu-assets.i.posthog.com/static/array.full.js';
    s.onload = () => {
      try {
        window.posthog && window.posthog.init(MESURE_POSTHOG_CLE, {
          api_host: 'https://eu.i.posthog.com', person_profiles: 'identified_only',
          // Rien de ce qu'on tape n'est gardé (les champs de la page sont tous masqués).
          session_recording: { maskAllInputs: true },
        });
      } catch (_) {}
    };
    document.head.appendChild(s);
  }
  return true;
}
