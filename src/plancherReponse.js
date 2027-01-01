// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
// Source d'avant : src/reponseAcheteurApp.js (réexporté là-bas) et `raPlancher` de src/reponseAcheteur.js — le MÊME résultat, tenu par
// scripts/audit-reponse-acheteur.cjs (R1b) : la garde unique du prix (src/plancherPrix.js `sansPrixMini`).
import { sansPrixMini } from './plancherPrix.js';
const c100 = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
// Le plancher d'un article (centimes) : prix mini de SA fiche, sinon SA règle générale (`regle`, sur le prix affiché `prix` en
// euros), sinon null. (23 déc., Julien) L'achat + 10 % est RETIRÉ.
export function plancherDe(fiche, regle, prix) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  const m = c100(f.min); if (m) return m;
  const s = regle && typeof regle === 'object' && !Array.isArray(regle) ? sansPrixMini({ prixC: Number(prix) > 0 ? c100(Number(prix)) : null, regle }) : null;
  return s ? s.c : null;
}
