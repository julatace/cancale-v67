// ── L'EN-TÊTE D'UN POINT « À RETIRER » : LA VILLE · LE COMMERCE (22 déc., Julien : « <la ville> c'est la ville, donc ça doit mettre la
// ville et le point relais, par exemple <ville> et accueil de <enseigne> ») ─────────────────────────────────────────────────────
// Pure, sans import d'écran : l'écran Achats, le banc `retraits-cartes` et `audit-retraits-cartes` lisent la même règle.
//   · le COMMERCE : le nom LU du point (e-mail, transporteur du même n°, Vinted, Kops — `p.nom` après `verifierTitrePoint`), jamais
//     un repli « Point Chronopost · <ville> » (`nomRepli`), jamais le nom du RÉSEAU (« Point Vinted Go », « DPD Pickup » : le logo de
//     la carte le dit déjà) ;
//   · la VILLE : celle lue pour CE point ;
//   · ce qui manque s'écrit « — », et `manque` dit quoi (« commerce » · « ville » · « tout ») pour le « Pourquoi ? » de l'écran.
// Un point = une carte = un en-tête : toujours la même forme, « <Ville> · <Commerce> ».

const MOTS_RESEAU = new Set(['point', 'points', 'relais', 'retrait', 'pickup', 'pick', 'up', 'consigne', 'locker', 'casier', 'automatique', 'colis',
  'mondial', 'relay', 'mondialrelay', 'inpost', 'chronopost', 'chrono', 'shop2shop', 'vinted', 'go', 'vintedgo', 'colissimo', 'laposte', 'la', 'poste',
  'dpd', 'ups', 'access', 'gls', 'parcelshop', 'dhl', 'servicepoint', 'relaiscolis', '24', '7', 'station']);
const mots = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
// Le nom n'est que le réseau (« Point Chronopost », « Consigne Vinted Go », « DPD Pickup ») ⇒ ce n'est pas un commerce.
export const nomDeReseau = (nom) => { const w = mots(nom); return !w.length || w.every((x) => MOTS_RESEAU.has(x)); };
// Un texte TOUT EN MAJUSCULES (« BETTON », « ST MELOIR DES ONDES ») s'écrit lisiblement ; le reste tel quel.
export const lisibleVille = (s) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  if (!t || t !== t.toUpperCase() || !/[A-Z]/.test(t)) return t;
  return t.toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/(\s)(De|Du|La|Le|Les|Des|Sur|En)(?=\s)/g, (m, a, w) => a + w.toLowerCase());
};
const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// `g` : un groupe de `grouperParPointTransporteur` ({ inconnu, p: { nom, nomRepli, nomLu, ville, cp, … } }).
// Rend { ville, commerce, manque, texte } — `texte` = « Ville · Commerce », « — » à la place de ce qui manque.
export function enteteDuPoint(g, { tiret = '—' } = {}) {
  const p = g && !g.inconnu ? g.p || null : null;
  let commerce = p && !p.nomRepli ? String(p.nom || '').replace(/\s+/g, ' ').trim() : '';
  if (commerce && nomDeReseau(commerce)) commerce = '';
  const ville = p ? lisibleVille(p.ville) : '';
  // La ville au bout du nom (« Consigne Pickup Super U Cancale ») n'est pas répétée : elle est déjà en tête.
  if (commerce && ville) { const n = sansAccent(commerce), v = sansAccent(ville); if (n.endsWith(' ' + v) && n.length > v.length + 3) commerce = commerce.slice(0, commerce.length - ville.length).trim(); }
  commerce = commerce.replace(/[\s·,–—-]+$/, '');   // (26 déc.) « Speed Queen - » : le tiret qui restait devant la ville
  const manque = !commerce && !ville ? 'tout' : !commerce ? 'commerce' : !ville ? 'ville' : '';
  return { ville, commerce, manque, texte: `${ville || tiret} · ${commerce || tiret}` };
}
