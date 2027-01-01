// ── src/graphes/conclusions.js — « CE QUE TES CHIFFRES DISENT » (31 déc. 2026, revue critique n° 20) ─────────────────────────────────────
// Trois conclusions au plus, en tête de Statistiques : chacune un nombre, SA base (« sur 9 ventes ») et le geste qui la prouve. Module PUR.
// AUCUNE règle neuve (§5) : chaque conclusion lit le propriétaire de sa notion, et se tait quand il ne conclut pas.
//   'racheter' — ce qui rapporte ET part vite : `vendsMieuxAxe(...).aRacheter` (src/vendsMieux.js, le score de src/quoiRacheter.js : au moins
//                3 ventes au prix d'achat relié ET datées, bénéfice moyen positif) ; le modèle sûr d'abord, sinon la marque ;
//   'dort'     — les annonces en ligne depuis `SEUIL` jours : la publication `vrm_stats_stock` (`stockQuiDort`), leur achat CONNU (`k` sur `n`) ;
//   'reste'    — ce qu'il reste sur 100 € vendus : `cascade` (src/graphes/calculs.js), sur au moins MIN_RESTE ventes au prix et aux frais connus.
// Pas lu, ou rien de prouvé ⇒ la conclusion n'existe pas (jamais « 0 », jamais un conseil sur deux ventes).
import { vendsMieuxAxe } from '../vendsMieux.js';
import { MIN_RACHAT } from '../quoiRacheter.js';
import { cascade } from './calculs.js';

export const SEUIL = 60;
export const MIN_RESTE = 5;
export const MAX = 3;

export function conclusionsStats({ lignes = null, arts = null, dort = null } = {}) {
  const L = [];
  if (Array.isArray(lignes)) {
    for (const axe of ['modele', 'marque']) {
      const X = vendsMieuxAxe({ lignes, axe, de: 0, a: Infinity });
      const R = X ? X.aRacheter.filter((g) => g.n >= MIN_RACHAT && g.moyen > 0) : [];
      if (!R.length) continue;
      const tete = R[0], c = Math.round(tete.moyen * 100);
      L.push({ id: 'racheter', axe, nom: tete.nom, c, v: c, jours: tete.mediane, n: tete.n, liste: R.map((g) => ({ k: g.k, nom: g.nom, c: Math.round(g.moyen * 100), jours: g.mediane, n: g.n })) });
      break;
    }
  }
  const s = dort && dort.seuils && dort.seuils[SEUIL];
  if (s && Number(s.n) > 0) {
    const k = Number(s.nCout) || 0;
    L.push({ id: 'dort', n: Number(s.n), v: Number(s.n), jours: SEUIL, k, c: k ? Math.round(Number(s.cout) * 100) : null });
  }
  const C = Array.isArray(arts) ? cascade(arts) : null;
  if (C && C.k >= MIN_RESTE && C.sur100 != null) L.push({ id: 'reste', sur100: C.sur100, v: C.sur100, k: C.k, n: C.n });
  return L.slice(0, MAX);
}
