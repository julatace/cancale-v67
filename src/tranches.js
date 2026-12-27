// ══════════════════════════════════════════════════════════════════════════════
//  UNE PLACE = UNE DÉCOMPRESSION (27 déc., la base saturée à 20:27 UTC)
// ══════════════════════════════════════════════════════════════════════════════
//  `select=o0:data->payload->my_orders->0,o1:…->1,…` : pour CHAQUE place, la base décompressait la ligne entière (225 Ko).
//  Mesuré (scripts/mesure-v18-base-sql.cjs) : 100 places = 76 ms de processeur, la liste entière = 1 ms ; sur sa petite
//  machine, ces requêtes finissaient en « statement timeout ». La requête part donc avec la LISTE une seule fois, et les
//  places sont rendues ici, sous les mêmes noms et la même forme (`->` : la valeur, `->>` : du texte) : rien à changer
//  chez les lecteurs. Fonctions PURES ; l'extension en porte la copie exacte (scripts/audit-v18-base.cjs).
// <tranches-regle>
const TRANCHES_MIN = 5;   // en dessous, la projection d'avant reste la moins lourde
// `requete` : ce qui suit `/rest/v1/` (ou une adresse entière). null = rien à changer.
function decouperTranches(requete) {
  const r = String(requete), m = /([?&]select=)([^&]*)/.exec(r);
  if (!m || m[2].indexOf('->') < 0) return null;
  const autres = [], places = [], chemins = [];
  for (const c of m[2].split(',')) {
    const x = /^([A-Za-z_]\w*):((?:data)(?:->[A-Za-z_]\w*)*)->(\d+)((?:->>?\w+)*)$/.exec(c);
    if (!x) { autres.push(c); continue; }
    let k = chemins.indexOf(x[2]); if (k < 0) k = chemins.push(x[2]) - 1;
    places.push({ nom: x[1], k, i: Number(x[3]), suite: x[4] });
  }
  if (places.length < TRANCHES_MIN) return null;
  const tete = r.slice(0, m.index) + m[1], queue = r.slice(m.index + m[0].length);
  return { autres, places, chemins, avec: (cols) => tete + cols.join(',') + queue, listes: chemins.map((c, k) => `vrml${k}:${c}`) };
}
function valeurTranche(liste, p) {
  let v = Array.isArray(liste) ? liste[p.i] : undefined, texte = false;
  const re = /->(>?)(\w+)/g; let s;
  while ((s = re.exec(p.suite))) { texte = s[1] === '>'; v = v != null && typeof v === 'object' ? (Array.isArray(v) ? (/^\d+$/.test(s[2]) ? v[Number(s[2])] : undefined) : v[s[2]]) : undefined; }
  if (v === undefined || v === null) return null;
  return texte && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v;
}
// La ligne rendue comme si chaque place avait été demandée : les champs d'avant, sans la liste.
function recomposerTranches(ligne, d, listes = null) {
  const o = {};
  for (const [k, v] of Object.entries(ligne || {})) if (!/^vrml\d+$/.test(k) && k !== 'vrmid' && k !== 'vrmcap' && k !== 'vrmrev') o[k] = v;
  for (const p of d.places) o[p.nom] = valeurTranche(listes ? listes[p.k] : (ligne || {})['vrml' + p.k], p);
  return o;
}
// </tranches-regle>
export { decouperTranches, recomposerTranches, TRANCHES_MIN };
