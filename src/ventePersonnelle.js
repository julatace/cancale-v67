// ── UNE VENTE « AFFAIRE PERSONNELLE » (24 déc. 2026, compta-juste-2, proposition 165 validée par Julien) ─────────────────
// Julien a validé : « Pouvoir marquer une vente “affaire personnelle” (un vêtement à lui, jamais acheté pour revendre).
// Elle sort du CA déclaré et des registres, et c'est dit. » Un micro-entrepreneur qui vide aussi son placard sur le même
// compte surdéclarait son CA.
//
// LA RÈGLE :
//   · SUR SON CHOIX SEUL (son toucher, confirmé : « ce n'est pas une vente de ton activité »), jamais deviné, par
//     l'IDENTITÉ de la vente — la clé des lignes de `ventesDeclarables` ('vinted:{tx}', 'lbc:{tx}', 'ebay:{commande}',
//     'vestiaire:{id}') — dans `vrm_ventes_perso` = { [identité]: { at } } ; « Remettre dans l'activité » la retire ;
//   · `ventesDeclarables` (App.jsx, miroir serveur refabriqué) la SORT des lignes et des « à dater » et la rend à part
//     (`personnelles`) : le CA déclaré, l'URSSAF, les registres et les exports la laissent dehors, et l'écran le DIT ;
//   · elle reste une vente (Vendu, colis, stock) : seul le chiffre d'affaires PROFESSIONNEL change.
// Ce que dit la loi n'est pas tranché ici (aucun texte relu depuis la session : « à vérifier » avec un comptable) : VRM
// applique SON choix et le montre, il ne juge pas si la vente relève de l'activité.
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs.
export const CLE_VENTES_PERSO = 'vrm_ventes_perso';
const ID = /^(vinted|lbc|ebay|vestiaire):[^\s:]+$/;
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

export const identiteVente = (site, tx) => {
  const p = { vinted: 'vinted', leboncoin: 'lbc', lbc: 'lbc', ebay: 'ebay', vestiaire: 'vestiaire' }[String(site || '').toLowerCase()];
  const t = String(tx == null ? '' : tx).trim();
  return p && t && !/\s|:/.test(t) ? p + ':' + t : '';
};

// Le prédicat que reçoit `ventesDeclarables` (`perso`) ; null quand la carte n'est pas lue (rien n'est sorti : « pas su »).
export function estPersoDe(carte) {
  if (!estObjet(carte)) return null;
  const ids = new Set(Object.keys(carte).filter((k) => ID.test(k) && carte[k]));
  return ids.size ? (id) => ids.has(String(id)) : null;
}

// Les opérations du geste (src/gesteAnnulable.js, type 'cle') ; null = refusé.
export function opVentePerso({ carte, id, perso, maintenant = new Date().toISOString() } = {}) {
  if (carte === undefined || !ID.test(String(id || ''))) return null;
  const avant = estObjet(carte) ? carte[id] : undefined;
  if (perso === true) return avant ? null : { k: CLE_VENTES_PERSO, type: 'cle', id: String(id), apres: { at: maintenant }, avant };
  if (perso === false) return avant ? { k: CLE_VENTES_PERSO, type: 'cle', id: String(id), apres: undefined, avant } : null;
  return null;
}

// La part que `ventesDeclarables` applique (copiée telle quelle dans sa fin ; ici pour l'audit) : rend { lignes, aDater, personnelles }.
export function separerPerso({ lignes, aDater }, perso) {
  if (typeof perso !== 'function') return { lignes, aDater, personnelles: [] };
  const personnelles = [];
  const garde = (l) => { if (l && perso(l.id)) { personnelles.push(l); return false; } return true; };
  return { lignes: lignes.filter(garde), aDater: aDater.filter(garde), personnelles };
}
