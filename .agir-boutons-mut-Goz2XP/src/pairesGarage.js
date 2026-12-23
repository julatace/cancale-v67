// ═══════════════════════════════════════════════════════════════════════════
// LES PAIRES RANGÉES AU GARAGE — « pas su » n'est jamais 0 (1er déc. 2026, audit fiabilité des données)
// ═══════════════════════════════════════════════════════════════════════════
// Mesuré sur sa vraie base le 1er déc. : `widget_stats.pairesStock` publié à 0 alors que la ligne
// `vrm_room` du nuage porte 76 N° rangés. La cause : le compte ne lisait QUE la copie locale du plan
// (`vrm_room_plan`, posée seulement quand l'écran Stock a été ouvert sur CET appareil) ; absente,
// `normalizePlan(null)` rendait un garage vide ⇒ 0, et un plan illisible ⇒ 0 aussi (« plan illisible → 0 »).
// Statistiques affichait alors « 0 article en stock » comme un fait (§5 : « rien lu » ne vaut pas « rien »).
//
// LA RÈGLE (une seule, ici) :
//   · le plan du NUAGE fait foi quand il a été lu (c'est celui que l'écran Stock montre) ;
//   · sinon la copie de l'appareil, si elle existe ;
//   · le nuage a répondu « aucune ligne » et l'appareil n'a rien ⇒ 0 (aucun garage : un fait) ;
//   · rien de lu (nuage muet, pas de copie) ou plan illisible ⇒ null (« pas su », l'écran dit « — »).
// Un N° compte une fois (boîte seule `num`, pile `nums`, cases `slots`), en minuscules, sans espaces autour.

const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

export function numerosRanges(plan) {
  const vus = new Set();
  const add = (v) => { const t = String(v == null ? '' : v).trim(); if (t) vus.add(t.toLowerCase()); };
  for (const rm of (plan && Array.isArray(plan.rooms) ? plan.rooms : [])) {
    for (const it of (rm && Array.isArray(rm.items) ? rm.items : [])) {
      if (!it) continue;
      if (it.num) add(it.num);
      if (Array.isArray(it.nums)) it.nums.forEach(add);
      const s = objet(it.slots) ? it.slots : {};
      for (const c in s) if (Array.isArray(s[c])) s[c].forEach(add);
    }
  }
  return vus;
}

// nuage     : l'objet lu · null (aucune ligne) · undefined (la base n'a pas répondu)
// local     : la copie de l'appareil (`vrm_room_plan`) ou null
// normaliser: `normalizePlan` de l'app (anciens formats ⇒ pièces)
export function pairesAuGarage({ nuage, local, normaliser } = {}) {
  let source;
  if (objet(nuage)) source = nuage;
  else if (objet(local)) source = local;
  else if (nuage === null) return 0;
  else return null;
  try {
    const plan = typeof normaliser === 'function' ? normaliser(source) : source;
    return numerosRanges(plan).size;
  } catch (_) { return null; }
}
