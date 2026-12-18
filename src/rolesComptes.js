// ═══════════════════════════════════════════════════════════════════════════
// LE RÔLE D'UN COMPTE VINTED (20 nov., lot bleam-suite, « comme Bleam ») — une seule règle (§11)
// ═══════════════════════════════════════════════════════════════════════════
// Paramètres › Comptes liés › Gérer : « Compte de vente » (par défaut) · « Compte d'achats » · « Compte personnel
// (hors URSSAF et livre des recettes) ». Un compte PERSONNEL n'entre dans AUCUN total de CA déclaré, d'URSSAF ni du
// livre des recettes — exactement comme un compte écarté (« les comptes sélectionnés », `vinted_accounts_hidden`) :
// ses ventes restent visibles (colis, annonces, alertes : un colis caché est un colis perdu), seuls les TOTAUX
// l'écartent, et l'écart est DIT (le CA déclaré compte ce qu'il écarte, jamais en silence).
// ⚠️ (12 déc., lot chiffres-alignes) « Les TOTAUX » = TOUS les totaux et statistiques de ventes et d'achats, pas seulement
// le déclaré : Vendu, Reçu, CA finalisé, en cours, CA par compte, moyennes, répartitions, taux d'annulation, repères de
// prix, registres et porte-monnaie — partout où un compte ÉCARTÉ sort d'un total, un compte PERSONNEL en sort aussi
// (« exactement comme un compte écarté »). Ce que faisaient déjà Ma journée, le widget, le bilan de la semaine (serveur,
// 21 nov.), Ventes et le bénéfice (30 nov.). Les LISTES (ventes, colis, annonces, messages, recherche) le gardent.
// Un écran lit la population par `comptesHorsTotauxLus(load)` et s'abonne à `CLES_HORS_TOTAUX` (jamais
// `vinted_accounts_hidden` seul) — contrôlé par scripts/audit-chiffres-alignes.cjs.
// `vrm_roles_comptes` = { [uid]: 'vente' | 'achats' | 'perso' } — un CHOIX écrit sur SON geste, synchronisé.
// Un rôle illisible ou absent ⇒ « vente » (pas su ne retire rien des totaux).
export const CLE_ROLES_COMPTES = 'vrm_roles_comptes';
export const ROLES_COMPTE = Object.freeze(['vente', 'achats', 'perso']);
export function roleCompte(regle, uid) {
  const v = regle && typeof regle === 'object' && !Array.isArray(regle) ? regle[String(uid)] : null;
  return ROLES_COMPTE.includes(v) ? v : 'vente';
}
// Les comptes PERSONNELS (Set d'uid) : hors de tout total déclaré.
export function comptesPersonnels(regle) {
  const o = regle && typeof regle === 'object' && !Array.isArray(regle) ? regle : {};
  return new Set(Object.keys(o).filter((u) => /^\d{1,20}$/.test(u) && o[u] === 'perso'));
}
// Les comptes hors des totaux déclarés : les écartés ET les personnels (même règle).
export function comptesHorsTotaux(caches, regle) {
  const s = new Set([...(caches || [])].map(String));
  for (const u of comptesPersonnels(regle)) s.add(u);
  return s;
}
// La nouvelle valeur après SON choix (les autres comptes ne bougent pas ; « vente » = la clé retirée).
export function avecRole(regle, uid, role) {
  const o = Object.assign({}, regle && typeof regle === 'object' && !Array.isArray(regle) ? regle : {});
  if (!/^\d{1,20}$/.test(String(uid)) || !ROLES_COMPTE.includes(role)) return o;
  if (role === 'vente') delete o[String(uid)]; else o[String(uid)] = role;
  return o;
}
// (12 déc., lot chiffres-alignes) LA population des totaux, lue : les deux clés synchronisées, une seule lecture.
// `lire` = le `load` de l'app (clé, défaut) ; illisible ⇒ rien d'écarté de plus (pas su ne retire rien).
export const CLES_HORS_TOTAUX = Object.freeze(['vinted_accounts_hidden', CLE_ROLES_COMPTES]);
export function comptesHorsTotauxLus(lire) {
  let caches = [], roles = {};
  try { caches = (typeof lire === 'function' ? lire('vinted_accounts_hidden', []) : []) || []; } catch (_) { caches = []; }
  try { roles = (typeof lire === 'function' ? lire(CLE_ROLES_COMPTES, {}) : {}) || {}; } catch (_) { roles = {}; }
  return comptesHorsTotaux(Array.isArray(caches) ? caches : [], roles);
}
