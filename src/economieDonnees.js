// ═══════════════════════════════════════════════════════════════════════════
// L'ÉCONOMISEUR DE DONNÉES DU TÉLÉPHONE (24 déc., lot comptes-confiance — Julien, proposition 82)
// ═══════════════════════════════════════════════════════════════════════════
// Quand le téléphone dit « économiser les données » (`navigator.connection.saveData`, Chrome Android,
// Samsung Internet, Edge ; le réglage « Économiseur de données » ou « Mode données réduites ») :
//   · aucune photo en haute définition : on garde la taille que l'app a déjà reçue, jamais une plus
//     grande (src/photoTaille.js `photoPour`, `pleineTaille`, `facteurEcran` ⇒ 1 pixel par point) ;
//     une plus PETITE taille déjà connue reste permise (`photoAssez` : elle économise) ;
//   · aucun préchargement : les écrans que la personne n'a pas ouverts ne sont pas téléchargés
//     d'avance (src/App.jsx `prechargerOnglets`), la plus grande photo n'est pas préchargée.
// Rien d'autre ne change : les données que l'écran montre sont lues comme avant (un écran vide ne
// serait pas une économie). Navigateur qui ne le dit pas (Safari, Firefox) ⇒ `false` : rien ne change.
// Module PUR à l'import (lit `navigator` à chaque appel) : exécuté par scripts/audit-comptes-confiance.cjs.

const connexion = () => {
  try { const n = globalThis.navigator; return n && n.connection && typeof n.connection === 'object' ? n.connection : null; } catch (_) { return null; }
};

// true seulement si le navigateur DIT que l'économiseur est allumé.
export function economiseDonnees() {
  const c = connexion();
  return !!(c && c.saveData === true);
}

// Prévient quand le réglage change (le navigateur envoie `change` sur `navigator.connection`).
export function ecouterEconomie(f) {
  const c = connexion();
  if (!c || typeof f !== 'function' || typeof c.addEventListener !== 'function') return () => {};
  const h = () => { try { f(economiseDonnees()); } catch (_) {} };
  c.addEventListener('change', h);
  return () => { try { c.removeEventListener('change', h); } catch (_) {} };
}
