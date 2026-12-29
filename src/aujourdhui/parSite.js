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

// (29 déc., semaine-site — Julien : « quand j'appuie sur la vente eBay ça me ramène sur Vinted, en plus j'ai même pas vendu sur eBay »)
// LES VENTES DE LA SEMAINE SANS MONTANT LU (`venduNonComptees` de `ventesFaites`, la règle de VENDU) qui comptent dans la case de
// LEUR site : une par vente, datée dans la semaine (de ≤ ts ≤ maintenant + 1 j). Une ligne « à vérifier » (`aVerifier` : Vinted la dit
// remboursée, date impossible…) n'est PAS une vente prouvée : elle ne compte jamais (« Vendue » se prouve, §5). `null` si pas su.
export function sansMontantSemaine(nonComptees, de, maintenant) {
  if (!Array.isArray(nonComptees) || !Number.isFinite(de)) return null;
  return nonComptees.filter((x) => x && !x.aVerifier && x.ts != null && x.ts >= de && x.ts <= maintenant + 864e5).map((x) => x.plateforme);
}

// L'ÉCRAN DES VENTES D'UN SITE, touché depuis sa case : le lien que la coque sait ouvrir (`?tab=ventes&site=…`, src/liensEcrans.js
// `vueDuSite` : eBay ⇒ l'espace eBay sur Commandes ; Leboncoin, Vestiaire ⇒ leur vue ; Vinted ⇒ les ventes Vinted). Jamais Ventes
// de tous les sites (la case eBay ouvrait les ventes Vinted). Un site inconnu ⇒ null.
export function lienVentesSite(cle) {
  return Object.prototype.hasOwnProperty.call(NOM_SITE_SEMAINE, cle) ? '?' + new URLSearchParams({ tab: 'ventes', site: cle }) : null;
}

// (29 déc., coutures-aujourdhui) La clé d'un site depuis le NOM que portent les lignes de VENDU (`plateforme` : 'Vinted', 'eBay',
// 'Leboncoin', 'Vestiaire') — l'inverse de NOM_SITE_SEMAINE. Un nom inconnu ⇒ null (aucun site deviné).
export function cleDeSite(nom) {
  const s = String(nom == null ? '' : nom).trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(NOM_SITE_SEMAINE, s)) return s;
  const k = Object.keys(NOM_SITE_SEMAINE).find((c) => NOM_SITE_SEMAINE[c].toLowerCase() === s);
  return k || null;
}

// (29 déc., coutures-aujourdhui — Julien : « la vente eBay qui renvoyait sur Vinted ») UN SEUL chemin vers les ventes d'UN site depuis
// Aujourd'hui (case « par site », vignette d'une vente sans N°, rangée d'un compte) : un site fermé à ce compte ⇒ son écran « Arrive
// bientôt » (`estBientot`, src/plateformesOuvertesApp.js) ; sinon le lien des ventes DE CE SITE (`lienVentesSite`) ouvert par la coque.
// Rend true si un geste est parti ; un site inconnu ⇒ rien (jamais les ventes Vinted à sa place).
export function allerVentesSite(cle, { onNav = null, estBientot = null, tache = 'ventes' } = {}) {
  if (!Object.prototype.hasOwnProperty.call(NOM_SITE_SEMAINE, cle)) return false;
  if (typeof estBientot === 'function' && estBientot(cle)) { if (onNav) { onNav('espace_' + cle); return true; } return false; }
  const l = tache === 'annonces' ? lienAnnoncesSite(cle) : lienVentesSite(cle);
  if (!l) return false;
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: l })); return true; } catch (_) { return false; }
}

// (29 déc., coutures-aujourdhui) Les ANNONCES d'un site (la rangée « En ligne » d'Aujourd'hui) : `?tab=annonces&site=…`
// (src/liensEcrans.js `vueDuSite` : eBay, Leboncoin, Vestiaire ⇒ leur vue ; Vinted ⇒ Annonces · Vinted). Un site inconnu ⇒ null.
export function lienAnnoncesSite(cle) {
  return Object.prototype.hasOwnProperty.call(NOM_SITE_SEMAINE, cle) ? '?' + new URLSearchParams({ tab: 'annonces', site: cle }) : null;
}

// (29 déc., coutures-aujourdhui) « En ligne » d'Aujourd'hui compte TOUS les sites (src/enLigneSites.js `enLigneTousSites`), et Annonces
// ne montre qu'UN site à la fois : la rangée ne peut ouvrir une liste qui ne contient pas son nombre. Les sites de ce nombre, dans
// l'ordre des cases (`cases`) : ceux qui ont des annonces en ligne LUES (> 0), et ceux qui ne sont pas lus (null ⇒ « — »).
//   parSite : { vinted: n|null|undefined, … } (undefined = aucune annonce de ce site, null = pas lu)
// Rend [{ cle, n }] (n null = pas su) ; `null` si la répartition n'est pas connue.
export function enLigneParSite({ cases = [], parSite = null } = {}) {
  if (!parSite || typeof parSite !== 'object') return null;
  const ordre = [...(Array.isArray(cases) ? cases : []), ...Object.keys(NOM_SITE_SEMAINE)].filter((c, i, t) => NOM_SITE_SEMAINE[c] && t.indexOf(c) === i);
  return ordre.filter((c) => parSite[c] === null || (Number.isFinite(parSite[c]) && parSite[c] > 0)).map((c) => ({ cle: c, n: Number.isFinite(parSite[c]) ? parSite[c] : null }));
}
