// ── src/comparaisonVendu.js — « Vendu en décembre · +12 % vs nov. au 22 » (22 déc., concurrents-vinted) ─────────────────────
// Le VENDU (date de vente, `ventesFaites`, les comptes sélectionnés) comparé à la période d'avant au MÊME point, comme le reçu
// (src/comparaisonMemePoint.js, dont on reprend les bornes et les règles de silence) :
//   cur     : { valeur, partiel } le vendu de la période en cours — celui de la rangée elle-même (`valeurChiffre('vendu')`) ;
//   lire    : (de, aExclu) → { valeur, partiel } le vendu entre deux instants, par la MÊME règle (`valeurChiffre('vendu')` sur une
//             plage) — jamais une autre somme ;
//   lignes  : les ventes lues (`S.vendu.lignes`) : l'historique couvre la période d'avant si une vente lue la PRÉCÈDE.
// La ligne SE TAIT (pct null + raison) dès qu'un côté n'est pas sûr : pas su, partiel, historique trop court, période d'avant à 0.
// Le vendu n'a pas de ventes « à dater » (il est daté à la vente) : `aDaterEntre` ne s'applique pas.
import { comparaisonMemePoint } from './comparaisonMemePoint.js';

export function comparaisonVendu({ maintenant = Date.now(), mode = 'mois', cur = null, lire = null, lignes = null } = {}) {
  if (typeof lire !== 'function') return { pct: null, raison: 'pasSu' };
  // Pas de lignes lues ⇒ on ne sait pas si l'historique couvre la période d'avant : la ligne se tait (« rien lu » ≠ « rien »).
  const L = Array.isArray(lignes) ? lignes : null;
  return comparaisonMemePoint({ maintenant, mode, cur,
    // `bornesMemePoint` rend une fin INCLUSE (23:59:59.999) : la plage de `valeurChiffre` est [de, a) ⇒ a + 1.
    recuEntre: (de, a) => { try { return lire(de, a + 1) || { valeur: null }; } catch (_) { return { valeur: null }; } },
    couvert: (de) => !!L && L.some((l) => l && Number(l.ts) < de) });
}
