// ═══════════════════════════════════════════════════════════════════════════
// LES 10 ANNONCES IA OFFERTES PAR L'IA DE CHROME (24 déc. 2026) — Julien : « l'IA de Chrome, elle peut [l']utiliser pour
// les 10 annonces gratuites ».
//  · LA RÈGLE est `porteIaChrome` (api/_lib/plan-regle.js), la même que le serveur : 9,99 € (`iaOfferte`) ⇒ l'IA de Chrome
//    s'ouvre SEULEMENT pour créer une annonce (titre, description, catégorie, état), tant que le compteur LU au serveur est
//    sous 10 ; messages, négociation, réponses : fermés (la porte globale `iaOuverte` de porteIa.js ne bouge pas).
//  · LE COMPTEUR est celui de l'IA en ligne, tenu par le SERVEUR : `etatEnLigne` le lit (`offertes`, `annonces`), et
//    `apiChromeOfferte` PREND la place (route, action « chrome ») AVANT d'ouvrir la moindre session de Chrome — une fois par
//    génération. Refus ou « pas su » ⇒ aucune session : l'écran retombe sur ses règles (et dit « dès 19,99 € » au-delà).
//  · « Pas su » (plan pas lu, compteur pas lu, abonnement en essai) ⇒ FERMÉE.
// ═══════════════════════════════════════════════════════════════════════════
import { porteIaChrome, avecPlanPaye } from '../../api/_lib/plan-regle.js';
import { reglePlanCourante } from './planVentes.js';
import { abonnementPublie } from './etatAbonnement.js';
import { iaOuverte } from './porteIa.js';
import { apiModele } from '../iaNavigateur.js';

// L'état de la porte de Chrome pour CET usage ('annonce' | 'categorie' | 'reponse'…), d'après le plan COURANT et l'état de
// l'IA en ligne LU au serveur (`etatEnLigne` ; `null` / `undefined` = pas su).
export function porteChromeIci(usage, etatEnLigne) {
  try {
    if (iaOuverte()) return 'ouverte';
    const r = reglePlanCourante();
    // (26 déc.) tout ouvert à tous : les annonces IA sont celles de SON offre (`planPaye`).
    const paye = (avecPlanPaye(abonnementPublie()) || {}).plan;
    const plan = r && typeof r.plan === 'string' ? r.plan : (typeof paye === 'string' ? paye : undefined);
    const sansCompteur = porteIaChrome({ plan, usage, utilise: undefined });
    if (sansCompteur !== 'pas-su') return sansCompteur;                // gratuit, autre usage : fermé sans rien lire
    if (plan === undefined) return 'pas-su';
    const e = etatEnLigne;
    if (!e || typeof e !== 'object' || e.ok !== true) return 'pas-su';
    if (e.offertes !== true) return 'hors-offre';                       // le serveur : pas d'annonces offertes (essai, impayé)
    const u = e.annonces && Number.isInteger(e.annonces.utilise) ? e.annonces.utilise : undefined;
    return porteIaChrome({ plan, usage, utilise: u });
  } catch (_) { return 'pas-su'; }
}

// L'API de Chrome pour UNE génération d'annonce offerte : la forme de l'API Prompt, dont `create()` PREND d'abord la place au
// serveur (`prendre()` ⇒ { ok }) — une seule fois pour toute la génération (plusieurs sessions : lecture de la photo,
// catégorie, description). Refus ⇒ `create()` rejette (comme une API absente) et rien ne s'ouvre. `null` sans modèle ici.
export function apiChromeOfferte({ w, prendre } = {}) {
  const base = apiModele(w, () => true);
  if (!base || typeof prendre !== 'function') return null;
  let pris = null;
  const tenir = () => {
    if (!pris) pris = Promise.resolve().then(() => prendre()).catch(() => null).then((r) => {
      if (!r || r.ok !== true) { const x = r && r.raison; if (!x || x === 'pas-su') pris = null; }   // panne : un autre essai reste permis
      return r;
    });
    return pris;
  };
  return {
    availability: (o) => (typeof base.availability === 'function' ? base.availability(o) : Promise.resolve('unavailable')),
    async create(opts) {
      const r = await tenir();
      if (!r || r.ok !== true) { const e = new Error((r && r.raison) || 'pas-su'); e.raison = (r && r.raison) || 'pas-su'; throw e; }
      return base.create(opts);
    },
  };
}
