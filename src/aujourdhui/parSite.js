// (19 déc., revue-logique) « Ventes de la semaine par site » (Aujourd'hui) : le nombre de ventes de CHAQUE site, à place fixe.
// Règle (§5 « pas su ne vaut pas 0 ») : un site dont les ventes ne sont PAS LUES (il est dans `manque`, ou la lecture est
// en cours, `enAttente`) vaut `null` (« — »), jamais 0 ; une ligne du site au nombre pas su (`n == null`) aussi. Avant, la
// case faisait la somme des seules lignes au nombre connu : eBay et Vestiaire pas lus s'affichaient « 0 » alors que
// l'Argent du même écran disait « il manque 2 sites ».
//   cases     : les clés de site dans l'ordre (vinted, leboncoin, ebay, vestiaire)
//   semaine   : les lignes de `parCompteEtSite(...).semaine` ({ site: 'Vinted'|'Leboncoin'|'eBay'|'Vestiaire', n }) ou non lues
//   manque    : les NOMS de ce qui n'est pas lu (`venduManque` : 'eBay', 'Vestiaire', 'Leboncoin', ou un login Vinted)
//   enAttente : une lecture de site encore en cours
//   sansMontant : les sites (« Vinted », « eBay »…) des ventes de la semaine SANS montant lu — une par vente : elles comptent
//                 dans le nombre (une vente reste une vente) ; `null` = pas su ⇒ un site qui a des ventes sans montant… on ne
//                 le sait pas : la case reste sur ses lignes (comme avant).
export const NOM_SITE_SEMAINE = Object.freeze({ vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' });

export function ventesParSite({ cases = [], semaine, manque = null, enAttente = false, sansMontant = [] } = {}) {
  const lue = Array.isArray(semaine);
  const pasLus = new Set(Array.isArray(manque) ? manque.map(String) : []);
  // `venduManque` nomme les sites par leur nom, et un compte Vinted pas lu par son login : tout autre nom est un compte Vinted.
  const autres = new Set(['Leboncoin', 'eBay', 'Vestiaire']);
  return (Array.isArray(cases) ? cases : []).map((cle) => {
    const site = NOM_SITE_SEMAINE[cle];
    if (!site) return null;
    if (!lue) return { site, cle, n: null };
    // un site non lu, ou (Vinted) un de ses comptes non lu : pas su ; une lecture encore en cours et aucune ligne : pas su.
    const siteManque = pasLus.has(site) || (cle === 'vinted' && [...pasLus].some((x) => !autres.has(x)));
    const L = semaine.filter((r) => r && r.site === site);
    const sm = (Array.isArray(sansMontant) ? sansMontant : []).filter((x) => x === site).length;
    if (siteManque || L.some((r) => r.n == null) || (enAttente && !L.length && !sm)) return { site, cle, n: null };
    return { site, cle, n: L.reduce((t, r) => t + r.n, 0) + sm };
  }).filter(Boolean);
}
