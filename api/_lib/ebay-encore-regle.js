// api/_lib/ebay-encore-regle.js — ⚠️ NE PAS MODIFIER À LA MAIN.
// Copie EXACTE du bloc `<ebay-encore-regle>` de src/ebay/apresVente.js (une annonce eBay vendue ailleurs, encore
// achetable : identité seule, lecture COMPLÈTE et fraîche, « pas su » n'est jamais « retirée »), refabriquée par
// `node scripts/_recopie-ebay-encore.cjs --recopie` ; `scripts/audit-ebay-vendue-ailleurs-serveur.cjs` exige
// qu'elle soit identique et l'exécute à côté de l'originale.
// <copie>
const str = (v) => (v == null ? '' : String(v));
export const LECTURE_MAX_MS = 24 * 3600000;   // une lecture eBay plus vieille ne prouve plus rien

// ── 2 · VENDUE AILLEURS, ENCORE ACHETABLE SUR eBAY ───────────────────────────
// `liste`    : `vrm_retirer_partout` ({ items, pasSurs, at }) — null/absente ⇒ pas su.
// `lectures` : [{ compte, items: [annonces ebay_listings] | undefined (illisible), at: ms de la lecture, complet }] ; null ⇒ pas su.
//              `complet !== true` : la lecture n'a pas tout parcouru — une ABSENCE n'y prouve rien (« lecture-incomplete »).
// `journal`  : itemId → dernière entrée de `ebay_retraits_auto` (`journalEbayParId`) ; {} si aucune.
// Rend null (pas su) · { ecarts, aVerifier, pasSurs, ok: n annonces vérifiées retirées }.
//   ecart     : { num, itemId, compte, venduSur, qty, journal: 'pause'|'fin'|'' , geste: 'retirer' }
//   aVerifier : { num, itemId, compte, venduSur, raison: 'compte-pas-lu'|'lecture-ancienne'|'lecture-incomplete'|'quantite-pas-lue' }
export function encoreSurEbay({ liste, lectures, journal = {}, maintenant = Date.now() } = {}) {
  if (!liste || typeof liste !== 'object' || !Array.isArray(liste.items) || !Array.isArray(lectures)) return null;
  const parId = new Map(), comptesLus = new Map(), luA = new Map();
  for (const l of lectures) {
    if (!l) continue;
    const c = str(l.compte || 'principal');
    if (!Array.isArray(l.items)) { comptesLus.set(c, 'pas-lu'); continue; }
    const at = Number(l.at);
    luA.set(c, at);
    comptesLus.set(c, !(Number.isFinite(at) && maintenant - at <= LECTURE_MAX_MS && at <= maintenant + 120000) ? 'ancien' : l.complet === true ? 'frais' : 'partiel');
    for (const a of l.items) if (a && a.itemId != null) parId.set(str(a.itemId), { a, compte: c });
  }
  const ecarts = [], aVerifier = [], pasSurs = [];
  let ok = 0;
  const j = journal && typeof journal === 'object' ? journal : {};
  for (const e of liste.items) {
    if (!e || e.site !== 'ebay' || !/^\d{9,19}$/.test(str(e.id))) continue;
    const id = str(e.id), base = { num: str(e.num), itemId: id, compte: str(e.compte || 'principal'), venduSur: str(e.venduSur), titre: str(e.titre), photo: e.photo || null };
    const vu = parId.get(id);
    const etatCompte = comptesLus.get(vu ? vu.compte : base.compte);
    if (etatCompte === 'pas-lu' || (!vu && etatCompte === undefined)) { aVerifier.push({ ...base, raison: 'compte-pas-lu' }); continue; }
    if (etatCompte === 'ancien') { aVerifier.push({ ...base, raison: 'lecture-ancienne' }); continue; }
    if (!vu && etatCompte === 'partiel') { aVerifier.push({ ...base, raison: 'lecture-incomplete' }); continue; }
    if (!vu) { ok++; continue; }   // la lecture complète et fraîche de SON compte ne la montre plus : plus en vente
    const q = /^\d{1,6}$/.test(str(vu.a.qty).trim()) ? Number(vu.a.qty) : null;
    if (q == null) { aVerifier.push({ ...base, compte: vu.compte, raison: 'quantite-pas-lue' }); continue; }
    if (q === 0) { ok++; continue; }
    const je = j[id];
    // Un retrait de VRM PLUS RÉCENT que la lecture (journal écrit après, eBay ayant confirmé — la route relit la quantité) :
    // la lecture ne peut pas le contredire ; la prochaine lecture tranchera.
    if (je && !je.remisAt && !je.termineeAt && Number(je.at) > Number(luA.get(vu.compte))) { ok++; continue; }
    ecarts.push({ ...base, compte: vu.compte, qty: q, sku: str(vu.a.sku), journal: je && !je.remisAt ? (je.mode === 'pause' ? 'pause' : 'fin') : '', geste: 'retirer' });
  }
  for (const e of Array.isArray(liste.pasSurs) ? liste.pasSurs : []) {
    if (!e || e.site !== 'ebay' || !/^\d{9,19}$/.test(str(e.id))) continue;
    const vu = parId.get(str(e.id));
    const q = vu && /^\d{1,6}$/.test(str(vu.a.qty).trim()) ? Number(vu.a.qty) : null;
    if (vu && q === 0) continue;
    pasSurs.push({ num: str(e.num), itemId: str(e.id), compte: vu ? vu.compte : str(e.compte || 'principal'), venduSur: str(e.venduSur), titre: str(e.titre), photo: e.photo || null, qty: q });
  }
  const tri = (a, b) => a.num.localeCompare(b.num, 'fr', { numeric: true }) || a.itemId.localeCompare(b.itemId);
  // `n` : le nombre d'écarts, compté ICI (le propriétaire de la règle) — « Ce matin » le lit, il ne recompte rien.
  return { n: ecarts.length, ecarts: ecarts.sort(tri), aVerifier: aVerifier.sort(tri), pasSurs: pasSurs.sort(tri), ok };
}
// </copie>
