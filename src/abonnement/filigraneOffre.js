// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, soir) LE FILIGRANE DE VRM : TOUT VRM (20 €) SEUL — `filigraneDansOffre`, LA porte unique côté app
// ════════════════════════════════════════════════════════════════════════════
//  Julien : l'étiquetage de VRM se débloque à 20 €. Le filigrane (la marque invisible à clé `marqueId`, et le N° en filigrane)
//  et ce qu'il permet — l'ancienne annonce reconnue sur la nouvelle, le N° qui suit, « Supprimer l'ancienne », le scanner —
//  sont dans Tout VRM. « Republier à la main » reste dans TOUTES les offres (Gratuit : sous ses 5 republications du mois) :
//  description, photos, retouches, tout part ; seulement les photos ne sont PAS marquées, et l'écran le dit en UNE ligne.
//  Règle (droitsDuPlan(plan).filigrane, api/_lib/plan-regle.js) :
//    · réponse du serveur pas encore lue / illisible ⇒ { ok: false, raison: 'pas-su' } : rien n'est marqué, dit une fois ;
//    · abonnement pas encore obligatoire (plan null, lu) ⇒ ok, comme avant ; abonnement obligatoire et plan null ⇒ 'pas-su' ;
//    · plan lu ⇒ son droit : Tout VRM (et le propriétaire, `pro`) oui ; Gratuit et Extension ⇒ 'offre'.
//  Chaque chemin qui POSE une marque passe par ici : src/enAttente/photos.js (`poserMarque`, `marquerPhotosCle`),
//  src/studioMarque.js, src/sortieMarquee.js, l'atelier et « En attente » (`marquerActif`), Republier à la main et son kit
//  (src/ecrans/Republier.jsx, src/ecrans/Comptabilite.jsx), le scanner. L'extension a SA porte du même nom
//  (`filigraneDansOffre`, background.js : `permisGeste('filigrane')`, décidé par le serveur). Pur, sauf `filigranePermis()`.
// ════════════════════════════════════════════════════════════════════════════
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';
import { abonnementPublie } from './etatAbonnement.js';

export function filigraneDansOffre(abo) {
  if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });
  const plan = abo.plan == null || abo.plan === '' ? null : String(abo.plan);
  if (plan == null) return abo.obligatoire === true ? Object.freeze({ ok: false, raison: 'pas-su' }) : Object.freeze({ ok: true, raison: null });
  return droitsDuPlan(plan).filigrane === true ? Object.freeze({ ok: true, raison: null }) : Object.freeze({ ok: false, raison: 'offre' });
}
// La réponse du serveur que l'app a reçue (`publierAbonnement`).
export const filigraneIci = () => { try { return filigraneDansOffre(abonnementPublie()); } catch (_) { return filigraneDansOffre(null); } };
export const filigranePermis = () => filigraneIci().ok === true;
