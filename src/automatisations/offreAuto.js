// ── src/automatisations/offreAuto.js — UN AUTOMATISME FERMÉ PAR L'OFFRE, CÔTÉ ÉCRAN (23 déc., parametres-coherence) ──────────
// Julien (23 déc.) : « ce qui est fermé par l'offre : visible, éteint, avec l'offre qui l'ouvre ». Rien n'est décidé ici : la
// règle est celle du catalogue (`LIGNES_OFFRES` → `DROITS`, src/abonnement/catalogueOffres.js, qui lit api/_lib/plan-regle.js) ;
// le serveur refuse le geste de lui-même. L'écran montre seulement la carte FERMÉE quand l'offre LUE l'exclut :
//   · « pas su » (abonnement pas lu, plan absent) ⇒ rien n'est fermé à l'écran ;
//   · le propriétaire de l'installation ⇒ jamais fermé ;
//   · un quota (Gratuit : 10 favoris / semaine…) n'est PAS une fermeture ;
//   · « toujours actif » (masquer, décision du 19 nov.) et « réglé sur son écran » (eBay) ne sont jamais montrés fermés ici.
import { LIGNES_OFFRES, DROITS } from '../abonnement/catalogueOffres.js';

// Chaque automatisme de l'écran ⇒ la ligne du catalogue qui l'ouvre (son nom dans `LIGNES_OFFRES`).
export const LIGNE_DE_AUTO = Object.freeze({
  offres: 'offresAccepter', refus: 'offresAccepter', paliers: 'offresPaliers', relanceOffres: 'offresRelance', offreAcceptee: 'relances',
  repondreAcheteurs: 'iaReponse', baisse: 'baisse', retirerLbc: 'retirerPartout', retirerVc: 'retirerPartout', retirerEbay: 'retirerPartout',
  favorisAuto: 'favoris', lotFavoris: 'favorisLot', bordereau: 'bordereau', msgVente: 'messagesVente', msgEvaluation: 'evaluation', eval5: 'evaluation',
});
// Les offres qu'on propose, de la moins chère à la plus complète (OFFRES_DEMANDABLES de src/abonnement/ouvrirOffres.js, sans le Gratuit).
// (1er janv. 2027) + Elite : « Retirer partout » (deux sites) disait « Inclus dans Pro » et ouvrait Pro, qui ne l'a pas.
export const OFFRES_ORDRE = Object.freeze(['extension', 'pro', 'illimite']);

const permis = (droit, plan) => { try { const f = DROITS[droit]; return f ? f(plan) : null; } catch (_) { return null; } };

// { ferme: false } ou { ferme: true, cible } — `cible` : la première offre qui l'ouvre (null si aucune des offres proposées).
export function fermeParOffre(cle, sorte, abo) {
  if (sorte === 'fixe' || sorte === 'lien') return { ferme: false };
  const id = LIGNE_DE_AUTO[cle];
  const ligne = id ? LIGNES_OFFRES.find((l) => l.id === id) : null;
  if (!ligne) return { ferme: false };
  if (!abo || typeof abo !== 'object' || abo.ok === false || abo.proprietaire === true) return { ferme: false };
  const plan = typeof abo.plan === 'string' && abo.plan ? abo.plan : null;
  if (!plan) return { ferme: false };
  if (permis(ligne.droit, plan) !== false) return { ferme: false };
  const cible = OFFRES_ORDRE.find((p) => p !== plan && permis(ligne.droit, p) !== false && permis(ligne.droit, p) != null) || null;
  return { ferme: true, cible };
}
