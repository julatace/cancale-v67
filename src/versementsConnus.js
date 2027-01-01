// ════════════════════════════════════════════════════════════════════════════
//  UNE DATE DE VERSEMENT CONNUE NE REDEVIENT JAMAIS « PAS LUE » (13 nov., source unique)
//
//  Le CA déclaré est daté au VERSEMENT (§5). Mesuré (banc versements-course) : la date de
//  versement d'une vente, publiée dans le relevé des ventes (`vrm_stats_ventes` [9]), passait
//  de « 2026-11-12… » à « » d'une ouverture d'écran à l'autre. Deux causes :
//   · l'écran publiait PENDANT que les dates étaient encore en cours de lecture (`undefined`),
//     puis, les dates arrivées dans la demi-seconde, comparait au relevé du navigateur PAS
//     ENCORE réécrit (la sauvegarde attend 500 ms) : « identique » ⇒ rien republié, et la
//     sauvegarde en attente (sans dates) l'emportait ;
//  · une relecture ratée ou partielle pouvait remplacer des dates déjà lues.
//  Règles (§5 « une capture partielle n'écrase jamais une complète », « rien lu ne vaut pas rien ») :
//   · `undefined` (en cours) : on ne publie pas ; la publication d'avant reste ;
//   · `null` (pas su) : dit comme tel (« » = pas lue) — sauf une date DÉJÀ publiée, gardée ;
//   · une date lue n'est jamais remplacée par du vide.
// ════════════════════════════════════════════════════════════════════════════

// La relecture des dates (`lu` : map tx → date | null pas su) fusionnée avec ce qu'on savait.
export function fusionnerVersements(avant, lu) {
  const connu = avant && typeof avant === 'object' ? avant : null;
  if (lu == null) return connu || lu;            // pas su : ce qu'on savait reste ; rien su ⇒ null
  if (typeof lu !== 'object') return connu || null;
  if (!connu) return lu;
  let change = false;
  const out = { ...connu };
  for (const [tx, d] of Object.entries(lu)) {
    if (!d) continue;                            // jamais du vide par-dessus une date
    if (out[tx] !== d) { out[tx] = d; change = true; }
  }
  // (31 déc.) une retenue de cotisations lue APRÈS la date : la carte neuve la porte.
  const rA = connu.__vrmRetenues, rB = lu.__vrmRetenues;
  if (rB instanceof Map && [...rB].some(([tx, x]) => { const y = rA instanceof Map ? rA.get(tx) : null; return !y || y.c !== x.c || y.taux !== x.taux; })) change = true;
  { const a = connu.__vrmCredits, b = lu.__vrmCredits; if (b instanceof Map && [...b].some(([tx, c]) => !(a instanceof Map) || a.get(tx) !== c)) change = true; }
  const mB = lu.__vrmCotisMois; if (mB && typeof mB === 'object' && JSON.stringify(mB) !== JSON.stringify(connu.__vrmCotisMois || {})) change = true;   // la page « Cotisations sociales » de Vinted
  const gB = lu.__vrmRetGlobales;   // … et une retenue globale (virement) de même : la lecture neuve fait foi
  if (gB && typeof gB === 'object' && JSON.stringify(gB) !== JSON.stringify(connu.__vrmRetGlobales || {})) change = true;
  if (!change) return connu;
  // (14 nov., lot dates-versement) D'où vient chaque date (`__vrmSources`, `__vrmParReleve`,
  // propriétés NON énumérables de `datesDeVersement`) : la copie les perdait, et « dont N par
  // ton porte-monnaie / par la conversation » retombait à 0. La lecture neuve fait foi.
  for (const k of ['__vrmSources', '__vrmParReleve', '__vrmRetenues', '__vrmCredits']) {
    const a = connu[k], b = lu[k];
    if (!(a instanceof Map || a instanceof Set) && !(b instanceof Map || b instanceof Set)) continue;
    const v = b instanceof Map ? new Map([...(a instanceof Map ? a : []), ...b]) : b instanceof Set ? new Set([...(a instanceof Set ? a : []), ...b]) : a;
    Object.defineProperty(out, k, { value: v, enumerable: false });
  }
  { const g = mB || connu.__vrmCotisMois; if (g) Object.defineProperty(out, '__vrmCotisMois', { value: g, enumerable: false }); }
  { const g = gB || connu.__vrmRetGlobales; if (g) Object.defineProperty(out, '__vrmRetGlobales', { value: g, enumerable: false }); }
  return out;
}

// Le relevé à publier (`lignes` : [plateforme, compte, id, …, [9] date de versement]) : une
// date déjà publiée pour la MÊME vente (plateforme + identifiant) remplace un « » (pas lue).
export function garderDatesConnues(lignes, publiees, col = 9) {
  if (!Array.isArray(lignes) || !Array.isArray(publiees) || !publiees.length) return lignes;
  const connues = new Map();
  for (const l of publiees) if (Array.isArray(l) && l[col]) connues.set(`${l[0]}|${l[2]}`, l[col]);
  if (!connues.size) return lignes;
  return lignes.map((l) => {
    if (!Array.isArray(l) || l[col]) return l;
    const d = connues.get(`${l[0]}|${l[2]}`);
    if (!d) return l;
    const n = l.slice(); n[col] = d; return n;
  });
}
