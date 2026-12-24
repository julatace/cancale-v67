// ════════════════════════════════════════════════════════════════════════════
//  « TU ES D'ACCORD AVEC CE PRIX ? » SUR eBAY (23 déc. 2026, lot ebay-publier-ia) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « Le prix : question « Tu es d'accord avec ce prix ? », jamais sous son plancher ». L'IA ne propose
// AUCUN prix (§3) : la question porte sur SON prix (celui du champ, venu de SON choix de prix eBay). Le « oui » vaut pour CE
// prix (`ouiVautPour`, src/publier/prixAccord.js, la même règle que Nouvel article) ; sous SON prix minimum, aucun « oui ».
// ════════════════════════════════════════════════════════════════════════════
import { ouiVautPour } from '../../publier/prixAccord.js';
import { centimesDe } from '../prixMemeNet.js';

export function questionPrixEbay({ prix, plancherC = null, oui = null } = {}) {
  const prixC = centimesDe(prix);
  if (prixC == null) return { etat: 'sansPrix' };
  const pl = Number.isInteger(plancherC) && plancherC > 0 ? plancherC : null;
  if (pl != null && prixC < pl) return { etat: 'sousPlancher', prixC, plancherC: pl };
  if (ouiVautPour(oui, prixC / 100)) return { etat: 'accorde', prixC, plancherC: pl };
  return { etat: 'aDemander', prixC, plancherC: pl };
}
