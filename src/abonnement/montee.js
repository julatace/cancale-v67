// ════════════════════════════════════════════════════════════════════════════
//  MONTER, DESCENDRE, RESTER — CE QUE L'ÉCRAN ABONNEMENT EN DIT (24 déc. 2026, propositions 60, 61, 62, 65, 81, 84)
// ════════════════════════════════════════════════════════════════════════════
//  Les RÈGLES sont celles du serveur (api/_lib/montee-regle.js, api/_lib/mention-tva.js) : ici, seulement ce que l'écran
//  en tire, sans rien deviner.
//   · `ouvertesDe(e)` : les offres que le serveur dit OUVERTES (prix posé chez Stripe) — jamais une offre « Bientôt ».
//   · `faitsOffreDessus` (61) : ce que l'offre du dessus ouvrirait chez LUI, en FAITS LUS — les comptes au-delà du plafond
//     de SON offre (comptes lus, plafond du serveur), les annonces présentes SANS N° (publiées par Annonces, par identité,
//     `vinted_nums_physiques.enLigne`). Un fait pas lu n'est pas dit ; aucun fait ⇒ liste vide, jamais un exemple.
//   · `annuelDejaPropose` / `noterAnnuelPropose` (81) : « une seule fois » — retenu sur l'appareil dès qu'il l'a vue.
//   · `mentionTva` (65) : 'franchise' ou 'ttc', celle que le serveur a lue ; sinon lue dans public/legal/editeur.js ;
//     pas su ⇒ 'ttc'.
// ════════════════════════════════════════════════════════════════════════════
import { offreDessus, offreDessous, annuelAProposer, OFFRES_ECHELLE } from '../../api/_lib/montee-regle.js';
import { mentionTvaDe, MENTIONS_TVA } from '../../api/_lib/mention-tva.js';
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';

export { offreDessus, offreDessous, annuelAProposer };
export const ouvertesDe = (e) => OFFRES_ECHELLE.filter((k) => !!(e && e.offres && e.offres[k] && e.offres[k].ouvert));

// [{ cle: 'comptes' | 'sansNum', n }] — seulement des nombres LUS, > 0.
export function faitsOffreDessus({ plan, cible, comptes, plafond, enLigne } = {}) {
  if (!plan || !cible) return [];
  const a = droitsDuPlan(plan), c = droitsDuPlan(cible);
  const faits = [];
  const lim = Number.isInteger(plafond) ? plafond : (a && Number.isInteger(a.comptesVinted) ? a.comptesVinted : null);
  if (Number.isInteger(comptes) && Number.isInteger(lim) && comptes > lim && c && (c.comptesVinted == null || c.comptesVinted > lim)) {
    faits.push({ cle: 'comptes', n: (c.comptesVinted == null ? comptes : Math.min(comptes, c.comptesVinted)) - lim });
  }
  if (a && c && a.numerosVrm !== true && c.numerosVrm === true && enLigne && Number.isInteger(enLigne.sansNum) && enLigne.sansNum > 0) {
    faits.push({ cle: 'sansNum', n: enLigne.sansNum });
  }
  return faits;
}
// Ce qu'Annonces a publié (`vinted_nums_physiques.enLigne`) : { presentes, sansNum } ou null (jamais publié).
export function enLigneLu() {
  try {
    const p = JSON.parse(localStorage.getItem('vinted_nums_physiques') || 'null');
    const x = p && p.enLigne;
    return x && Number.isInteger(x.presentes) && Number.isInteger(x.sansNum) ? x : null;
  } catch (_) { return null; }
}

const CLE_ANNUEL = 'vrm_annuel_propose';
export const annuelDejaPropose = () => { try { return !!localStorage.getItem(CLE_ANNUEL); } catch (_) { return false; } };
export const noterAnnuelPropose = () => { try { localStorage.setItem(CLE_ANNUEL, String(Date.now())); } catch (_) {} };

// La mention TVA : celle du serveur (`e.mentionTva`), sinon celle de public/legal/editeur.js déjà chargé, sinon 'ttc'.
export function mentionTva(e) {
  if (e && MENTIONS_TVA.includes(e.mentionTva)) return e.mentionTva;
  if (typeof window !== 'undefined' && window.VRM_EDITEUR) return mentionTvaDe(window.VRM_EDITEUR);
  return 'ttc';
}
