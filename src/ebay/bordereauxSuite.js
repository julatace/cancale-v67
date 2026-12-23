// ── src/ebay/bordereauxSuite.js — LES BORDEREAUX eBAY « À LA SUITE » (23 déc., lot ebay-parite, chantier 1) — règle PURE ──
// Julien : « bordereaux à la suite : toutes les étiquettes eBay du jour en UN PDF ». Sur eBay c'est l'ACHETEUR qui paie
// l'étiquette (§2.8, livraison gérée par eBay) : VRM ne l'achète jamais.
// Doc officielle (lue le 23 déc. 2026) : la seule route d'eBay qui rend un PDF d'étiquette est l'API Logistics
// (`/sell/logistics/v1_beta/shipment/{id}/download_label_file`), RÉSERVÉE aux partenaires approuvés, aux États-Unis, USPS,
// et seulement pour une étiquette ACHETÉE par cette API (https://developer.ebay.com/api-docs/sell/logistics/overview.html).
// Aucune route ne rend l'étiquette prépayée d'une vente en livraison gérée. Donc :
//   · l'étiquette arrivée par l'E-MAIL d'eBay (`email_bordebay_{n°}`, 4 déc.) a SON PDF : elle part déjà dans « Imprimer N
//     bordereaux », avec les Vinted, en UN PDF tamponné de son N° (src/lotSelection.js) — rien à refaire ici ;
//   · les autres se prennent CHEZ eBay : VRM les ouvre À LA SUITE (une page eBay par toucher, la suivante proposée), ou la
//     liste « à expédier » de Seller Hub d'un coup. Dit tel quel à l'écran, jamais « imprimé » à sa place.
// Entrée : les rangées « À envoyer » de Ventes (`rangeeEnvoyer`), forme { cle, site, num, titre, bordExiste, gestes.lien }.

export const ORDRE_EBAY = /^\d{2}-\d{5}-\d{5}$|^\d{6,20}$/;
const hoteEbay = (u) => { try { const h = new URL(String(u || '')).host; return /^www\.ebay\.[a-z.]{2,6}$/.test(h) ? h : ''; } catch (_) { return ''; } };

// Les ventes eBay à envoyer, séparées : celles dont le PDF est rangé (elles partent dans le PDF commun) et celles à prendre chez eBay.
export function bordereauxEbaySuite(rangs) {
  const ebay = (Array.isArray(rangs) ? rangs : []).filter((r) => r && r.site === 'ebay');
  const dansPdf = ebay.filter((r) => r.bordExiste || r.pdf === true);
  const surEbay = ebay.filter((r) => !(r.bordExiste || r.pdf === true) && r.gestes && r.gestes.lien && r.gestes.lien.sorte === 'etiquette-ebay' && hoteEbay(r.gestes.lien.url))
    .map((r) => ({ cle: String(r.cle), num: r.num ? String(r.num) : '', titre: String(r.titre || ''), url: r.gestes.lien.url, hote: hoteEbay(r.gestes.lien.url) }));
  const hote = (surEbay[0] && surEbay[0].hote) || 'www.ebay.fr';
  return { dansPdf: dansPdf.length, surEbay, lienTous: `https://${hote}/sh/ord/?filter=status:AWAITING_SHIPMENT` };
}

// La suivante à ouvrir : la première pas encore ouverte, dans l'ordre de la liste ; toutes ouvertes ⇒ null.
export function suivante(surEbay, ouvertes) {
  const o = ouvertes instanceof Set ? ouvertes : new Set(Array.isArray(ouvertes) ? ouvertes : []);
  const i = (Array.isArray(surEbay) ? surEbay : []).findIndex((x) => x && !o.has(x.cle));
  return i < 0 ? null : { ...surEbay[i], rang: i + 1, total: surEbay.length };
}
