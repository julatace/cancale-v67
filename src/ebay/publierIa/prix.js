// ════════════════════════════════════════════════════════════════════════════
//  « TU ES D'ACCORD AVEC CE PRIX ? » SUR eBAY (23 déc. 2026, lots ebay-publier-ia puis article-pilote) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « l'IA fait tout, prix compris, sauf qu'elle demande : est-ce que tu es d'accord avec ce prix ? ».
// (24 déc., ia-prix-propose — Julien : « l'IA choisit le prix et après ça demande confirmation, juste avant de publier ») Le prix
// PROPOSÉ est l'estimation de l'IA quand l'app l'a (`estimation`, src/publier/prixIA.js : fondée, jamais sous le plancher, jamais
// posée seule), sinon `prixDepart` (SES ventes, sinon SA marge). Rien ne part sans SON « oui » sur CE prix (`prixBloquePublication`).
// UN SEUL module de prix pour Vinted et eBay : la question et le « Ne plus te demander » de src/publier/prixAccord.js (les mêmes réglages
// `validerPrix` / `accords` que Créer une annonce). Le « oui » vaut pour CE prix ; sous SON prix minimum, aucun « oui » ;
// un prix qu'il a TAPÉ est le sien (aucune question) ; « Valider le prix » éteint ⇒ le prix proposé SÛR est posé seul
// (`prixPoseSeulPermis`, jamais sous le prix minimum), dit « posé par VRM ».
// ════════════════════════════════════════════════════════════════════════════
import { ouiVautPour, prixPoseSeulPermis } from '../../publier/prixAccord.js';
import { prixDepart } from '../../publier/prixDepart.js';
import { validerPrixIA } from '../../publier/prixIA.js';
import { centimesDe } from '../prixMemeNet.js';

// Le prix que VRM propose pour CET article (ou null) : la même règle que Créer une annonce. Jamais l'achat + 10 %.
export function prixProposeEbay({ article = {}, ventes = [], prixMiniC = null, prixAchat = null, marge = null, estimation = null } = {}) {
  try {
    const mini = Number.isInteger(prixMiniC) && prixMiniC > 0 ? prixMiniC / 100 : null;
    if (estimation && typeof estimation === 'object') { const e = validerPrixIA(estimation, { plancher: mini, nComparables: Number(estimation.n) || 0 }); if (e) return e; }
    const pd = prixDepart(article || {}, Array.isArray(ventes) ? ventes : [], { prixAchat: Number(prixAchat) > 0 ? Number(prixAchat) : null, prixMini: mini, marge, estimationIA: null });
    return pd && pd.prix != null && Number(pd.prix) > 0 ? pd : null;
  } catch (_) { return null; }
}

export function questionPrixEbay({ prix, plancherC = null, oui = null, touche = false, propose = null, validerPrix = true } = {}) {
  const prixC = centimesDe(prix);
  if (prixC == null) return { etat: 'sansPrix' };
  const pl = Number.isInteger(plancherC) && plancherC > 0 ? plancherC : null;
  if (pl != null && prixC < pl) return { etat: 'sousPlancher', prixC, plancherC: pl };
  if (touche) return { etat: 'sien', prixC, plancherC: pl };
  if (ouiVautPour(oui, prixC / 100)) return { etat: 'accorde', prixC, plancherC: pl };
  if (propose && ouiVautPour(propose.prix, prixC / 100) && prixPoseSeulPermis({ validerPrix, prix: propose, plancher: pl != null ? pl / 100 : null })) return { etat: 'poseSeul', prixC, plancherC: pl, source: propose.source };
  return { etat: 'aDemander', prixC, plancherC: pl, source: propose && ouiVautPour(propose.prix, prixC / 100) ? propose.source : null };
}

// Rien ne part sur eBay, aides ouvertes, tant qu'un prix attend SON « oui » (ou est sous son prix minimum).
export const prixBloquePublication = (q) => !!(q && (q.etat === 'aDemander' || q.etat === 'sousPlancher'));
