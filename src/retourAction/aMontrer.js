// ── src/retourAction/aMontrer.js — QUEL RETOUR D'ACTION L'APP DIT (11 déc., ext. 5.599 `retourrassurant`) ──────────────
// Petit exprès (il est au démarrage) : la VUE et les mots sont chargés à la demande (RetoursAction.jsx, textes.gen.js).
// La source est l'extension SEULE (`etatPourApp().retours`, ou les champs à plat d'une commande `cmd_dist_*`) : l'app ne dit
// « réussi » que pour un retour `issue: 'ok'` publié par l'extension après la réponse LUE du site — jamais déduit d'un dépôt.
//   · un retour AUTOMATIQUE (`auto`, une règle) n'est jamais un pop-up (§2.10 : il reste au journal) ;
//   · un retour déjà dit dans la page du site (`vu`) n'est redit ici que si c'est un échec (il a pu le manquer) ;
//   · « en cours » n'est jamais un pop-up (la ligne « En direct » le dit) ; 24 h au plus ; une fois (`vrm_retours_vus`).
export const CLE_RETOURS_VUS = 'vrm_retours_vus';
export function retoursAMontrer(liste, vus, maintenant = Date.now()) {
  if (!Array.isArray(liste)) return [];
  const deja = new Set(Array.isArray(vus) ? vus : []);
  return liste.filter((x) => x && x.v === 1 && typeof x.id === 'string' && !deja.has(x.id) && x.origine !== 'auto'
    && (x.issue === 'echec' || (x.issue === 'ok' && !x.vu)) && maintenant - Number(x.at || 0) < 86400000 && maintenant - Number(x.at || 0) > -120000)
    .sort((a, b) => Number(a.at) - Number(b.at));
}
export function lireRetoursVus() { try { const l = JSON.parse(localStorage.getItem(CLE_RETOURS_VUS) || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } }
export function noterRetourVu(id) { try { const l = lireRetoursVus().filter((x) => x !== id); l.push(String(id)); localStorage.setItem(CLE_RETOURS_VUS, JSON.stringify(l.slice(-40))); } catch (_) {} }
// Les champs à plat d'une commande (`retourIssue`, `retourPhrase`…) ⇒ le retour (null s'ils manquent : extension plus ancienne).
export function retourDeCommande(l) {
  if (!l || !l.retourIssue || !l.retourPhrase) return null;
  let vars = {}; try { vars = JSON.parse(l.retourVars || '{}') || {}; } catch (_) { vars = {}; }
  return { v: 1, issue: String(l.retourIssue), action: String(l.retourAction || ''), cause: String(l.retourCause || ''), etat: String(l.retourEtat || ''), phrase: String(l.retourPhrase), geste: String(l.retourGeste || 'aucun'), vars: vars && typeof vars === 'object' ? vars : {} };
}
