// ── CE QUI EMPÊCHE UN ARTICLE DE PARTIR SUR eBAY (29 déc. 2026, revue eBay · Annonces) — RÈGLE PURE ─────────────────────────
// Constat (revue du 29 déc., critique) : la règle « vendue ailleurs / pas su ⇒ rien ne part » n'était tenue que par le formulaire
// (`gardePublier`) et le planificateur (`ventesSues`). « Publier » et « Publier les N prêts » de la liste des brouillons ne la
// regardaient pas : un N° vendu sur Vinted la veille repartait sur eBay, et un acheteur eBay payait un article déjà parti.
// UNE règle, pour les trois chemins (formulaire, liste, planificateur) — §5 « une seule règle par notion » :
//   · un lot : les ventes doivent être LUES (en cours ⇒ « en-cours », pas su ⇒ « pas-su »), puis chaque N° : vendu ⇒ « vendue »,
//     déjà sur eBay ⇒ « deja » ;
//   · un article : sans N°, aucune identité (rien à comparer : il part « pas relié », comme avant) ; vendu par son N° ⇒ « vendue » ;
//     vendu sur Vinted par l'identifiant de SON annonce (`vendusVinted`, Set) ⇒ « vendue-vinted » ; ventes en cours ⇒ « en-cours » ;
//     pas su ⇒ « pas-su » ; déjà en vente ou programmé sur eBay (`dejaSurEbay`, Map N° → { etat, via, debut }) ⇒ « deja ».
// Rend null (rien n'empêche) ou { k, num, ou?, deja?, pasSu? } ; chaque écran dit la raison avec SES mots.
const estMap = (m) => !!(m && typeof m.get === 'function');
export function gardeVenteEbay(d, { ventes = null, dejaSurEbay = null, vendusVinted = null, cle = (x) => String(x == null ? '' : x).trim() } = {}) {
  const b = d && typeof d === 'object' ? d : {};
  const lot = Array.isArray(b.lot) && b.lot.length ? b.lot : null;
  const lues = () => {
    if (!ventes || ventes.enCours) return { k: 'en-cours' };
    if (Array.isArray(ventes.pasSu) && ventes.pasSu.length) return { k: 'pas-su', pasSu: ventes.pasSu };
    if (!estMap(ventes.vendus)) return { k: 'pas-su', pasSu: [] };
    return null;
  };
  if (lot) {
    const l = lues(); if (l) return l;
    for (const n0 of lot) {
      const n = cle(n0); if (!n) continue;
      const ou = ventes.vendus.get(n);
      if (ou) return { k: 'vendue', num: n, ou };
      const deja = estMap(dejaSurEbay) ? dejaSurEbay.get(n) : null;
      if (deja) return { k: 'deja', num: n, deja };
    }
    return null;
  }
  const n = b.numero != null && String(b.numero).trim() ? cle(b.numero) : '';
  if (!n) return null;
  const ou = ventes && estMap(ventes.vendus) ? ventes.vendus.get(n) : null;
  if (ou) return { k: 'vendue', num: n, ou };
  if (b.pairId && vendusVinted && typeof vendusVinted.has === 'function' && vendusVinted.has(String(b.pairId))) return { k: 'vendue-vinted', num: n };
  const l = lues(); if (l) return { ...l, num: n };
  const deja = estMap(dejaSurEbay) ? dejaSurEbay.get(n) : null;
  if (deja) return { k: 'deja', num: n, deja };
  return null;
}

// ── LES LIMITES DE VENTE D'UN COMPTE (29 déc., revue) — RÈGLE PURE ──────────────────────────────────────────────────────────
// eBay rend les limites (nombre, montant) d'UN compte : on les compare à SES annonces en ligne et programmées seulement (la liste
// de l'écran réunit tous les comptes, `_compte`). Le montant ne somme que la devise de la limite ; un prix illisible ou une autre
// devise est ÉCARTÉ et compté (`ecartees`), jamais pris pour 0. Une liste pas lue (pas un tableau) ⇒ null : « pas su ».
// Rend { enLigne, programmees, montant, ecartees }.
const prixNb = (p) => { const v = p && typeof p === 'object' ? p.amount ?? p.value : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
export function calculLimiteEbay({ annoncesEbay, programmees, compte = 'principal', devise = 'EUR' } = {}) {
  const duCompte = (a) => ((a && a._compte) || 'principal') === (compte || 'principal');
  const enLigne = Array.isArray(annoncesEbay) ? annoncesEbay.filter(duCompte) : null;
  const prog = Array.isArray(programmees) ? programmees.filter(duCompte) : null;
  let montant = null, ecartees = 0;
  if (enLigne && prog) {
    montant = 0;
    for (const a of [...enLigne, ...prog]) {
      const n = prixNb(a && a.price);
      const dev = String((a && (a.currency || (a.price && typeof a.price === 'object' && a.price.currency))) || devise || 'EUR').toUpperCase();
      if (n == null || dev !== String(devise || 'EUR').toUpperCase()) { ecartees++; continue; }
      montant += n;
    }
  }
  return { enLigne: enLigne ? enLigne.length : null, programmees: prog ? prog.length : null, montant, ecartees };
}
