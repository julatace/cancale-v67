// ══════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR DU ROBOT — CE QUE L'IA UTILISE EN CE MOMENT (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  L'ordre décidé (§2.9, 22 déc.) : l'IA de Chrome si elle est PRÊTE (gratuite, dans le navigateur) ; sinon l'IA en ligne
//  d'un abonné (comptée dans SON quota) ; sinon les règles (mots-clés). Le moteur reste INVISIBLE à l’écran (22 déc. soir, Julien).
//
//  POINT D'ENTRÉE : `brancherEtatMoteurs(fn)`. Quand `claude/pack-ia-22dec` sera fusionnée, son `etatMoteurs()` s'y branche
//  (une ligne dans la coque) et le robot suit SA réponse. D'ici là, `choisirMoteur` décide sur ce qu'on lui passe :
//    chrome   : le résultat de `etatModele()` (src/iaNavigateur.js) ;
//    enLigne  : { active: true|false } (l'état du mois, pack IA) ou null/undefined (pas su ⇒ pas d'IA en ligne).
//  PUR (aucun appel) : scripts/audit-robot-ia.cjs l'exécute.
// ══════════════════════════════════════════════════════════════════════════════
export const MOTEURS = Object.freeze(['chrome', 'enligne', 'regles']);

// La forme de `etatModele()` : on n'accepte que « prêt tout de suite » pour Chrome (un téléchargement n'est pas « prêt »).
//   `etatModele()` rend 'disponible' · 'telechargeable' · 'telechargement' · 'absente' : seul 'disponible' est prêt.
export const chromePret = (e) => e === 'disponible';

export function choisirMoteur({ chrome, enLigne } = {}) {
  if (chromePret(chrome)) return 'chrome';
  if (enLigne && enLigne.active === true) return 'enligne';
  return 'regles';
}

// Le branchement de pack IA : une fonction async qui rend { moteur: 'chrome'|'enligne'|'regles', ... } ou rien.
let externe = null;
export function brancherEtatMoteurs(fn) { externe = typeof fn === 'function' ? fn : null; return () => { if (externe === fn) externe = null; }; }

// Rend 'chrome' | 'enligne' | 'regles'. `lireChrome` et `lireEnLigne` sont des fonctions async (fournies par l'appelant).
export async function etatMoteurRobot({ lireChrome, lireEnLigne } = {}) {
  if (externe) {
    try { const r = await externe(); const m = r && (r.moteur || r.actif || r); if (MOTEURS.includes(m)) return m; } catch (_) { /* on décide nous-mêmes */ }
  }
  let chrome = null, enLigne = null;
  try { chrome = lireChrome ? await lireChrome() : null; } catch (_) { chrome = null; }
  if (chromePret(chrome)) return 'chrome';
  try { enLigne = lireEnLigne ? await lireEnLigne() : null; } catch (_) { enLigne = null; }
  return choisirMoteur({ chrome, enLigne });
}
