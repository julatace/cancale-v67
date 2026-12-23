// (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») LE PRIX DE RÉFÉRENCE de SA règle
// générale, côté serveur (eBay) : la MÊME ligne synchronisée que l'extension (`vrm_prix_ref`, { v: 1, refs }) et la MÊME
// règle (`prixReferenceDe`, `fusionPrixRef`, bloc <plancher-prix-regle> de src/plancherPrix.js) : le plus haut prix affiché
// vu pour CETTE annonce, jamais redescendu. Une baisse faite par VRM ne redescend donc jamais le plancher d'une offre.
// Lecture ratée ⇒ seul le prix affiché (et ce que l'appelant sait déjà) compte ; l'écriture relit et fusionne (le plus haut
// gagne), elle n'efface jamais une référence.
import { PRIX_REF_LIGNE, prixReferenceDe, fusionPrixRef } from './garde-prix-regle.js';

export async function ouvrirPrixRef({ lireDonnee, modifierDonnee, owner } = {}) {
  let refs = {};
  try { const d = typeof lireDonnee === 'function' ? await lireDonnee(PRIX_REF_LIGNE, owner) : null; if (d && d.refs && typeof d.refs === 'object') refs = d.refs; } catch (_) { refs = {}; }
  const neufs = {};
  return {
    // `cle` : « ebay:<itemId> » ; `prixC` : le prix affiché (centimes) ; `deja` : une référence connue par ailleurs (état).
    de(cle, prixC, deja = null) {
      const r = prixReferenceDe(refs, cle, prixC);
      const v = Math.max(r || 0, Number.isInteger(deja) && deja > 0 ? deja : 0) || null;
      if (v && !(Number(refs[cle]) >= v)) { refs = { ...refs, [cle]: v }; neufs[cle] = v; }
      return v;
    },
    async fermer() {
      if (!Object.keys(neufs).length || typeof modifierDonnee !== 'function') return;
      await modifierDonnee(PRIX_REF_LIGNE, owner, (d) => ({ ...(d && typeof d === 'object' ? d : {}), v: 1, refs: fusionPrixRef(d && d.refs, neufs) })).catch(() => null);
    },
  };
}
