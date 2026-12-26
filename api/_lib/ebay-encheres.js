// ════════════════════════════════════════════════════════════════════════════
//  (24 déc. 2026, proposition 109) UNE ENCHÈRE eBAY ET SES ENCHÉRISSEURS, LUS DANS LA LISTE DU VENDEUR
// ════════════════════════════════════════════════════════════════════════════
//  `GetMyeBaySelling` rend, pour chaque <Item> de <ActiveList>, son <ListingType> (« Chinese » = une enchère,
//  « FixedPriceItem » = prix fixe) et <SellingStatus><BidCount> (le nombre d'enchères). Une enchère AVEC enchérisseurs
//  engage le vendeur : l'app arrête pour cet article l'acceptation automatique des offres Vinted (src/offresGarde.js,
//  `retenues`). Absent ou illisible ⇒ null (« pas su »), jamais 0. Module PUR, sans import : api/ebay.js (`extraireItem`)
//  et scripts/audit-propositions-101.cjs appellent la MÊME fonction.
// ════════════════════════════════════════════════════════════════════════════
const dexmlCourt = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
export function encheresDeItem(blk) {
  const b = String(blk || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  const t = (/<ListingType>([\s\S]*?)<\/ListingType>/.exec(b) || [])[1];
  const ss = (/<SellingStatus>([\s\S]*?)<\/SellingStatus>/.exec(b) || [])[1] || '';
  const n = dexmlCourt((/<BidCount>([\s\S]*?)<\/BidCount>/.exec(ss) || [])[1]);
  const type = t == null ? '' : dexmlCourt(t);
  return { type, encheres: /^\d{1,6}$/.test(n) ? Number(n) : null };
}
// Une enchère avec au moins un enchérisseur (prouvé) ? true · false · null (pas su).
export function enchereEngagee(it) {
  if (!it || typeof it !== 'object') return null;
  const t = String(it.type || '');
  if (!t) return null;
  if (t !== 'Chinese') return false;
  return Number.isInteger(it.encheres) ? it.encheres > 0 : null;
}
