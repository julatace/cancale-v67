// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE STOCK SANS LES ARTICLES VENDUS (19 déc. 2026, lot stock-sans-vendus)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Le stock me propose de ranger des articles qui sont vendus, c'est débile. Ça devrait proposer que des annonces
// en ligne ou des articles pris en photo pas encore postés. Les articles vendus et expédiés doivent être enlevés
// automatiquement de l'onglet Stock. »
//
// LA CAUSE (mesurée le 19 déc., lecture seule) : le Stock ne savait « vendu » que par `vrm_stock_vendus`, une clé de
// l'APPAREIL publiée par l'écran Annonces (src/ecrans/Comptabilite.jsx). Elle n'est pas dans le nuage (`main` ne la porte
// chez aucun vendeur) : sur un appareil où Annonces n'a pas tourné depuis la vente, l'ensemble était VIDE ou VIEUX, et la
// paire vendue repartait dans « À ranger ». Le Stock lit désormais la PREUVE elle-même, dans la base, par la même règle que
// tout le reste (<preuve-vente-regle>, `lirePreuvesVenteVinted` : transaction → annonce, bordereau → annonce), et l'état
// d'envoi dans les ventes lues par la coque (`aExpedier`, `statutDitParti` : les règles uniques de l'app).
//
// LA RÈGLE, par clé de N° (`cle`, jamais le titre — §5) :
//   · 'aexpedier' — vente PROUVÉE, le colis reste à poster (`aExpedier`, ou la publication fraîche de Ventes) : l'article est
//                   encore là, à emballer. Jamais « à ranger » ; montré dans « À expédier », avec SON N° et SA case.
//   · 'vendue'    — vente PROUVÉE, l'état d'envoi pas lu (ventes de la coque pas lues, autre site) : jamais « à ranger » ;
//                   montrée dans « À vérifier » avec « envoi pas lu » (26 déc. : « pas su » n'est jamais « à expédier », le nombre
//                   du Stock est celui de Colis). Jamais retirée seule.
//   · 'expedie'   — vente PROUVÉE et le colis PARTI selon le statut de la plateforme : retirée du Stock toute seule.
//   · une vente annulée, un retour, un paiement échoué (`annulee`) ⇒ RIEN : l'article revient (`revenus`).
//   · une vente sous ce N° par UNE AUTRE annonce, alors que l'annonce en ligne qui le porte a été publiée APRÈS la vente ⇒
//     pas sûr (remise en ligne après un retour hors Vinted ?) : l'article RESTE, « à vérifier » — jamais retiré en silence.
//   · Vinted a fermé l'annonce « vendue » sans aucune transaction qui le prouve ⇒ « à vérifier » (mesuré : des annonces
//     « sold » n'ont que des transactions revenues, §5).
// Une ABSENCE ne prouve jamais rien : une annonce en pause, masquée ou plus lue n'est pas vendue.
// Trois états (§5) : `preuves` undefined = en cours · null = pas su ⇒ on garde l'ancienne publication (rien de plus, rien de moins).
// Module PUR : src/ecrans/Stock.jsx et scripts/audit-stock-sans-vendus.cjs l'EXÉCUTENT.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const aSet = (x) => (x instanceof Set ? x : new Set(Array.isArray(x) ? x.map(String) : []));
const RANG = { aexpedier: 3, vendue: 2, expedie: 1 };

export const ETATS_VENTE_STOCK = Object.freeze(['aexpedier', 'vendue', 'expedie']);

// preuves   : { vendus: Set<idAnnonce>, paires: [{ tx, uid, item, etat }], revenuesItems: Set<idAnnonce> } | null | undefined
// ventes    : les ventes Vinted lues par la coque (tableau) | null | undefined — { transaction_id, status, transaction_user_status, date }
// numeros   : { [idAnnonce]: { numero } } — la fiche de chaque annonce Vinted
// publies   : Set des clés de `vrm_stock_vendus` (Annonces : Vinted + Leboncoin, eBay, Vestiaire, par identité)
// aExpPub   : Set des clés à expédier publiées par Ventes (`vrm_colis_aposter`, fraîche seulement)
// actuelles : Map clé → { ids: Set<idAnnonce Vinted>, depuis: ms|null, depuisAutre?: ms|null } — les annonces présentes (en ligne, masquées) ;
//             `depuisAutre` : la plus récente mise en ligne sous ce N° sur eBay ou Leboncoin
// fermeesVendues : Set<idAnnonce> fermées « vendue » par Vinted dans le dressing lu
// aExpedier(o), parti(o), annulee(o) : les règles de l'app (injectées, jamais recopiées ici)
export function etatsVenteStock({ preuves, ventes, numeros, publies, aExpPub, actuelles, fermeesVendues, aExpedier, parti, annulee, cle = cleDefaut } = {}) {
  const fiches = numeros && typeof numeros === 'object' ? numeros : {};
  const numDe = (id) => { const f = fiches[str(id)]; return f && f.numero != null ? cle(f.numero) : ''; };
  const etat = new Map();       // clé → { etat, tx, date, items:Set }
  const aVerifier = new Map();  // clé → raison
  const revenus = new Set();
  const partisDit = new Set();      // (27 déc.) vendus dont la TRANSACTION elle-même dit le colis parti (« Commande livrée »)
  const pub = aSet(publies), aexp = aSet(aExpPub);
  const su = !!(preuves && preuves.vendus instanceof Set);
  const parTx = new Map();
  for (const o of (Array.isArray(ventes) ? ventes : [])) if (o && o.transaction_id != null) parTx.set(str(o.transaction_id), o);
  const poser = (k, e, tx, date, item) => {
    if (!k) return;
    const d = etat.get(k);
    if (!d) { etat.set(k, { etat: e, tx: tx || '', date: Number.isFinite(date) ? date : null, items: new Set(item ? [str(item)] : []) }); return; }
    if (item) d.items.add(str(item));
    if (Number.isFinite(date) && (d.date == null || date > d.date)) d.date = date;
    if (RANG[e] > RANG[d.etat]) { d.etat = e; if (tx) d.tx = tx; }
  };
  if (su) {
    const vusItems = new Set();
    for (const p of (Array.isArray(preuves.paires) ? preuves.paires : [])) {
      if (!p || p.item == null) continue;
      const item = str(p.item); if (!preuves.vendus.has(item)) continue;
      const k = numDe(item); vusItems.add(item); if (!k) continue;
      const o = parTx.get(str(p.tx)) || null;
      if (o && typeof annulee === 'function' && annulee(o)) continue;            // annulée, retour : elle revient
      const date = o ? Date.parse(str(o.date)) : NaN;
      const e = !o ? 'vendue' : (typeof aExpedier === 'function' && aExpedier(o)) ? 'aexpedier' : (typeof parti === 'function' && parti(o)) ? 'expedie' : 'vendue';
      // (27 déc., Julien : « arrête de proposer […] des articles qui sont déjà vendus ») La liste des ventes de ce compte n'est pas lue,
      // mais la transaction qui prouve la vente dit « livrée » : l'envoi est SU. L'état reste 'vendue' (aucune case n'est libérée
      // là-dessus : la sortie automatique garde sa preuve) ; l'écran ne montre plus un vendu livré qui n'est dans aucune case.
      if (e === 'vendue' && str(p.etat) && typeof parti === 'function' && parti({ status: str(p.etat), transaction_user_status: '' })) partisDit.add(k);
      poser(k, e, str(p.tx), date, item);
    }
    for (const item of preuves.vendus) { if (vusItems.has(str(item))) continue; poser(numDe(item), 'vendue', '', NaN, item); }
    for (const item of aSet(preuves.revenuesItems)) { const k = numDe(item); if (k && !etat.has(k)) revenus.add(k); }
  }
  // La publication d'Annonces (les autres sites, et Vinted quand la preuve n'est pas encore lue) : vendue, l'envoi pas lu.
  // Une clé que la preuve fraîche dit REVENUE (annulée, retour) n'en sort plus vendue.
  for (const k of pub) { if (!k || revenus.has(k)) continue; if (!etat.has(k)) poser(k, 'vendue', '', NaN, null); }
  // La publication fraîche de Ventes (règle `aExpedier`) : encore à poster — elle l'emporte sur « parti » (jamais retirée trop tôt).
  for (const k of aexp) { if (!k) continue; if (etat.has(k)) { const d = etat.get(k); if (d.etat !== 'aexpedier') d.etat = 'aexpedier'; } else poser(k, 'aexpedier', '', NaN, null); }
  // Une vente sous ce N° par une AUTRE annonce, l'annonce présente publiée APRÈS la vente : pas sûr — elle reste, « à vérifier ».
  const act = actuelles instanceof Map ? actuelles : new Map();
  for (const [k, a] of act) {
    const d = etat.get(k); if (!d) continue;
    const ids = a && a.ids instanceof Set ? a.ids : aSet(a && a.ids);
    if ([...d.items].some((it) => ids.has(it))) continue;                         // SON annonce est celle vendue : vendue
    // (29 déc.) `depuisAutre` : la mise en ligne la plus récente sous ce N° sur un AUTRE site (eBay, Leboncoin) — remis en vente là-bas
    // après la vente Vinted, il reste « à vérifier », jamais sorti du Stock en silence.
    const dv = a && Number.isFinite(a.depuis) ? a.depuis : null, da = a && Number.isFinite(a.depuisAutre) ? a.depuisAutre : null;
    const depuis = dv == null ? da : da == null ? dv : Math.max(dv, da);
    if (depuis != null && d.date != null && depuis > d.date && d.etat !== 'aexpedier') { etat.delete(k); aVerifier.set(k, 'remise-en-ligne'); continue; }
    // (29 déc., revue stock) Le colis vendu est PARTI, mais une AUTRE annonce présente porte ce N° et rien ne prouve qu'elle est
    // plus récente (dates inconnues, ou plus ancienne : deux articles sous un N°, ou le même sur deux comptes) : jamais retirée
    // en silence — « à vérifier ». Seule une clé dont on sait ce qui a été vendu (`items`) et ce qui est présent (`ids`) est jugée.
    if (d.etat === 'expedie' && d.items.size && ids.size) { etat.delete(k); aVerifier.set(k, 'autre-annonce'); }
  }
  // Vinted dit « vendue » (annonce fermée) sans transaction qui le prouve : à vérifier, jamais retirée.
  for (const id of aSet(fermeesVendues)) { const k = numDe(id); if (k && !etat.has(k) && !aVerifier.has(k) && !revenus.has(k)) aVerifier.set(k, 'vinted-sans-preuve'); }
  // (27 déc.) Sauf si une AUTRE annonce, plus RÉCENTE que toutes les fermées (les identifiants de Vinted montent), est présente sous ce N° :
  // il est en vente — le même article ne peut pas être à la fois « à ranger » et « Vinted dit vendu ».
  const fermeeMax = new Map();
  for (const id of aSet(fermeesVendues)) { const k = numDe(id), n = Number(id); if (k && Number.isFinite(n)) fermeeMax.set(k, Math.max(n, fermeeMax.get(k) || 0)); }
  for (const [k, max] of fermeeMax) { if (aVerifier.get(k) !== 'vinted-sans-preuve' || !act.has(k)) continue; const a = act.get(k), ids = a && a.ids instanceof Set ? a.ids : aSet(a && a.ids); if ([...ids].some((x) => Number(x) > max)) aVerifier.delete(k); }
  const vendus = new Set(etat.keys());
  const de = (e) => [...etat].filter(([, v]) => v.etat === e).map(([k]) => k);
  // `aExpedier` : la règle unique, la même que Colis et Aujourd'hui. `envoiPasLu` : vendus dont l'envoi n'est pas su. `restants` : les deux.
  return { su, etat, vendus, aExpedier: new Set(de('aexpedier')), envoiPasLu: new Set(de('vendue')), restants: new Set([...de('aexpedier'), ...de('vendue')]), expedies: new Set(de('expedie')), partisDit, revenus, aVerifier };
}

// ── « DEPUIS TA DERNIÈRE VISITE » ──────────────────────────────────────────────────────────────────────────────────────
// Ce qui a changé pendant que l'app était fermée, en UNE ligne (jamais une carte) : les articles sortis du Stock parce que
// vendus et expédiés, et ceux revenus (vente annulée, retour). Comparé à l'image gardée sur l'appareil à la visite d'avant
// (`vrm_stock_vu`). Pas d'image ⇒ rien (une première visite n'a rien à dire). « Pas su » ⇒ rien n'est comparé ni gardé.
export function imageStock({ presents, expedies, vendus, at = Date.now() } = {}) {
  return { at, presents: [...aSet(presents)].sort(), expedies: [...aSet(expedies)].sort(), vendus: [...aSet(vendus)].sort() };
}
// `vendus` (facultatif) : les vendus d'aujourd'hui — un article vendu la dernière fois, ni vendu ni expédié aujourd'hui, a vu sa vente
// DÉFAITE (annulée, retour) : il est revenu, même si son annonce n'est pas encore relue (sinon il disparaissait d'« À expédier » sans un mot).
export function depuisDerniereVisite(avant, { presents, expedies, vendus } = {}) {
  if (!avant || !Array.isArray(avant.presents)) return null;
  const p0 = new Set(avant.presents.map(String)), e0 = new Set((avant.expedies || []).map(String)), v0 = new Set((avant.vendus || []).map(String));
  const p1 = aSet(presents), e1 = aSet(expedies);
  const retires = [...e1].filter((k) => !e0.has(k) && (p0.has(k) || v0.has(k))).sort();
  const defaits = vendus == null ? [] : [...v0].filter((k) => !aSet(vendus).has(k) && !e1.has(k) && !p1.has(k));
  const revenus = [...new Set([...[...p1].filter((k) => !p0.has(k) && (e0.has(k) || v0.has(k))), ...defaits])].sort();
  return { retires, revenus, at: Number.isFinite(avant.at) ? avant.at : null };
}
// Pendant que l'écran est ouvert : ce qui SORT (vendu et expédié) et ce qui REVIENT, d'un rendu à l'autre.
export function changementsStock(avant, apres) {
  if (!avant || !apres) return { sortis: [], revenus: [] };
  const e0 = aSet(avant.expedies), e1 = aSet(apres.expedies), p0 = aSet(avant.presents), p1 = aSet(apres.presents);
  return {
    sortis: [...e1].filter((k) => !e0.has(k) && (p0.has(k) || aSet(avant.vendus).has(k))).sort(),
    // revenu : présent de nouveau après une vente ou un envoi, OU une vente défaite (annulée, retour) avant même que son annonce soit relue
    revenus: [...new Set([...[...p1].filter((k) => !p0.has(k) && (e0.has(k) || aSet(avant.vendus).has(k))),
      ...[...aSet(avant.vendus)].filter((k) => !aSet(apres.vendus).has(k) && !e1.has(k) && !p1.has(k))])].sort(),
    // vendu pendant l'écran : il passe de « présent » à « à expédier » (une ligne qui ARRIVE dans « À expédier »)
    aExpedier: [...aSet(apres.vendus)].filter((k) => !aSet(avant.vendus).has(k)).sort(),
  };
}
