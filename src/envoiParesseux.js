// ══════════════════════════════════════════════════════════════════════════════
//  L'ENVOI PARESSEUX — 668 Ko DE `main` NE PARTENT PLUS POUR UN CHANGEMENT D'ÉCRAN (17 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
// MESURÉ en base (lecture seule, 17 déc.) : l'iPhone de Julien réécrit la ligne `main` (668 Ko de texte) une vingtaine de
// fois par heure, toutes acceptées (rev 8070 → 8079 en quelques minutes). Les clés qui avaient bougé à chaque écriture :
//   · `vrm_reprise_ecrans` — le dernier écran, ses filtres, sa recherche, DATÉS (`ecran.at`) : chaque toucher d'onglet ;
//   · les PUBLICATIONS d'un écran (§11 : `vinted_urssaf_mois`, `vrm_benefice_jours`, `vrm_annonces_achetees`,
//     `vrm_capte_vu`…) refaites à chaque passage, au même contenu, seule leur heure `at` changeait.
// Chacune déclenchait `cloudPush` : la ligne ENTIÈRE repartait (CLAUDE.md §4.4, l'égress : 5,7 Go en août).
// La règle : un tel changement est gardé dans le navigateur ET dans la file d'envoi comme avant (rien n'est perdu, il
// voyage avec le prochain vrai geste), mais il ne DÉCLENCHE plus d'envoi à lui seul ; au plus un envoi « paresseux »
// toutes les 10 min s'il n'y a eu aucun vrai geste entre-temps (et à la fermeture de l'app, avec le reste).
// Module PUR : exécuté tel quel par `scripts/audit-envoi-paresseux.cjs`.

// (27 déc., banc envoi-en-ligne E1) + la mémoire du robot (`vrm_robot_guide` : chaque écran ouvert y est compté) et « déjà vu »
// (`vrm_captes_vus`) : elles bougent à chaque changement d'onglet, sans geste. Gardées ici, elles voyagent avec le prochain vrai geste.
export const CLES_TOUJOURS_PARESSEUSES = ['vrm_reprise_ecrans'];
export const CLES_MEMOIRES_PARESSEUSES = ['vrm_robot_guide', 'vrm_captes_vus', 'vrm_achats_captes'];
export const PAUSE_PARESSEUSE_MS = 10 * 60000;

const lire = (t) => { if (t == null) return undefined; if (typeof t !== 'string') return t; try { return JSON.parse(t); } catch (_) { return t; } };
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const sansHeure = (v) => { if (!estObjet(v) || !('at' in v)) return v; const o = { ...v }; delete o.at; return o; };
// Un JSON stable (clés triées) : deux valeurs égales s'écrivent pareil, quel que soit l'ordre de leurs clés.
const stable = (v) => {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (estObjet(v)) return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
};

// `avant` : le texte (ou la valeur) d'avant le geste ; `apres` : la nouvelle valeur. Vrai si ce changement n'a pas à
// partir tout seul : la reprise des écrans, ou une valeur dont SEULE l'heure `at` (au premier niveau) a changé.
// Une valeur nouvelle (rien avant) ou un vrai changement de contenu part comme avant.
export function changementParesseux(k, avant, apres) {
  if (CLES_TOUJOURS_PARESSEUSES.includes(k)) return true;
  if (CLES_MEMOIRES_PARESSEUSES.includes(k)) return true;
  const a = lire(avant), b = lire(apres);
  if (!estObjet(a) || !estObjet(b) || !('at' in a) || !('at' in b)) return false;
  if (stable(a.at) === stable(b.at)) return false;   // la même heure : ce n'est pas « seulement l'heure » (le contenu décide ailleurs)
  return stable(sansHeure(a)) === stable(sansHeure(b));
}
