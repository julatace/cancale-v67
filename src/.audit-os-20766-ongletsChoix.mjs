// ── src/ongletsChoix.js — LE CONTEXTE DES ONGLETS ET LE SITE EN COURS ───────────────────────────────────────────────────────
// ⚠️⚠️ (24 déc., train 7 — intendant : « deux catalogues de barre ») Ce module ne porte PLUS AUCUN catalogue de barre : LE catalogue
// (ce qu'on peut poser, le défaut, l'ordre, 3 à 5 places, Admin pour le propriétaire seul) est src/navigation/espaces.js
// (`catalogueBarre`, `barreDe`, `idsNiveau1`), lu par la barre du téléphone, la colonne de l'ordinateur, le Menu et la tête.
// L'ancienne barre « au choix » du 9 déc. (`vrm_onglets_barre`, « Plus », la feuille src/onglets/ModifierBarre.jsx) est retirée ;
// la clé reste dans SYNC_KEYS (rien perdu), plus lue. Garde : scripts/audit-espaces.cjs A10 (un seul catalogue exporté).
// Reste ici : le CONTEXTE (les sites prouvés, eBay relié — posé par l'app) et le SITE EN COURS (l'entrée de site allumée).
import React from 'react';

// Les sites qui ont un espace (le même ordre qu'avant) ; `cibleOnglet` : l'écran (`tab`) de l'espace d'un site.
const SITES = Object.freeze(['ebay', 'leboncoin', 'vestiaire', 'vinted']);
// ⚠️⚠️ (19 déc., Julien : « l'onglet Vinted … je sais qu'il sert à rien, on a déjà tout dans l'application … pour les personnes qui
// ont que Vinted, faire un truc global ; pour les personnes qui ont plusieurs plateformes, des onglets de plateforme ») + (19 déc.,
// audit de design §1.4, transmis par le coordinateur : « Argent doit rester dans la barre » — avec 4 sites, l'onglet eBay chassait
// Argent) LA BARRE DU BAS EST FIXE ET GLOBALE : Aujourd'hui · Annonces · Ventes · Achats · Argent. UN SITE N'Y ENTRE JAMAIS (ni par
// défaut — la barre eBay du 10 déc. est retirée —, ni posé : un site posé avant sort et sa place revient aux onglets d'aujourd'hui ;
// « Modifier » ne propose plus de site). LES ONGLETS DE PLATEFORME sont un groupe « Sites » (en tête de Plus au téléphone, dans la
// colonne de l'ordinateur), et SEULEMENT pour qui vend sur plusieurs sites. `contexte.sites` : les sites PROUVÉS (src/sitesUtilises.js :
// un compte relié ou des données lues), `null` = pas su. La règle (`regleOngletsSites`) :
//   · pas su ⇒ aucun groupe « Sites » (rien n'est promis sans preuve ; la dernière réponse lue est gardée sur l'appareil) ;
//   · un seul site (Vinted seul, même avec 5 comptes ; Leboncoin seul ; eBay seul) ou aucun ⇒ AUCUN espace de site : tout est
//     global ; ses comptes vivent dans Plus → Mes comptes ;
//   · deux sites ou plus ⇒ un espace par site QU'IL UTILISE (`sitesEspaces`), jamais celui d'un site qu'il n'utilise pas.
export function regleOngletsSites(ctx = contexte) {
  const s = ctx && ctx.sites;
  if (!Array.isArray(s)) return 'passu';
  return s.length >= 2 ? 'parSite' : 'aucun';
}
// Le groupe « Sites » (Plus, colonne) : les sites prouvés quand il y en a deux ou plus, sinon rien.
export const sitesEspaces = (ctx = contexte) => (regleOngletsSites(ctx) !== 'aucun' ? [...(ctx.sites || SITES_ONGLETS)] : []);
// (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes ») un site ⇒ SON espace (src/ecrans/EspaceSite.jsx).
export const cibleOnglet = (id) => (id === 'ebay' ? 'espace_ebay' : SITES.includes(id) ? 'espace_' + id : id);


// Le contexte de la page : { ebay } — posé par l'app (App.jsx `useEbayRelieBarre`), lu par défaut par les règles ci-dessous
// (un seul endroit sait si eBay est relié ; chaque lecteur de la barre — barre du bas, Menu, colonne, tête — le suit).
// (19 déc.) + { sites } : les sites prouvés (tableau) ou null (pas su) — posé par App.jsx `useSitesBarre`. Chaque champ se pose seul :
// `poserContexteOnglets({ ebay })` ne touche pas aux sites, et l'inverse.
// (23 déc., navigation « comme Boursorama ») + { auMoins } : les sites DÉJÀ prouvés pendant que d'autres lectures ne sont pas revenues
// (ex. Vinted : ses comptes lus, Leboncoin pas encore) — l'ESPACE d'un écran de Vinted s'ouvre dès que Vinted est prouvé, sans
// attendre ; la BARRE du niveau 1 attend `sites` (elle se dessine en entier, une fois). Jamais un site deviné.
let contexte = Object.freeze({ ebay: false, sites: null, auMoins: null });
export const contexteOnglets = () => contexte;
const memesSites = (a, b) => (a === b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]));
export function poserContexteOnglets(c) {
  const ebay = c && Object.prototype.hasOwnProperty.call(c, 'ebay') ? !!(c.ebay === true) : contexte.ebay;
  const sites = c && Object.prototype.hasOwnProperty.call(c, 'sites')
    ? (Array.isArray(c.sites) ? Object.freeze([...new Set(c.sites.map(String).filter((x) => SITES.includes(x)))].sort()) : null) : contexte.sites;
  const auMoins = c && Object.prototype.hasOwnProperty.call(c, 'auMoins')
    ? (Array.isArray(c.auMoins) ? Object.freeze([...new Set(c.auMoins.map(String).filter((x) => SITES.includes(x)))].sort()) : null) : contexte.auMoins;
  if (ebay === contexte.ebay && memesSites(sites, contexte.sites) && memesSites(auMoins, contexte.auMoins)) return false;
  contexte = Object.freeze({ ebay, sites, auMoins });
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('vrm:onglets-contexte')); } catch (_) { /* rien */ }
  return true;
}

// ⚠️ (13 déc., revue navigation n° 2, 13, 14, 23) LE SITE EN COURS : l'onglet d'un site (Vinted, Leboncoin, Vestiaire) ouvre SON espace
// (src/ecrans/EspaceSite.jsx) ; une rubrique de l'espace ouvre un écran commun filtré sur le site (Annonces, Ventes…). L'onglet du
// site reste allumé tant que cet écran est montré — dans la barre du bas comme dans la colonne de l'ordinateur (un état, deux
// lecteurs). `annoncer(site)` : la rubrique touchée ; le PROCHAIN écran posé (dans les 4 s) le prend (`suivreSiteEnCours`) ; tout
// autre écran l'efface. Les identifiants comparés sont ceux de la barre (`groupeBarre` de l'app : Annonces = « paires »).
let siteEnCours = null;
const direSite = () => { try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('vrm:onglets-site')); } catch (_) { /* rien */ } };
export const lireSiteEnCours = () => siteEnCours;
export function annoncerSiteEnCours(site, maintenant = Date.now()) {
  siteEnCours = SITES.includes(site) ? Object.freeze({ site, groupe: '', at: maintenant }) : null; direSite();
}
export function poserSiteEnCours(site, groupe) {
  siteEnCours = SITES.includes(site) && groupe ? Object.freeze({ site, groupe, at: 0 }) : null; direSite();
}
// L'écran posé (son groupe de barre) : il prend le site annoncé, ou l'efface s'il n'est pas le sien.
export function suivreSiteEnCours(groupe, maintenant = Date.now()) {
  const s = siteEnCours; if (!s) return;
  if (!s.groupe) { siteEnCours = maintenant - s.at < 4000 && groupe ? Object.freeze({ site: s.site, groupe, at: 0 }) : null; direSite(); return; }
  if (s.groupe !== groupe) { siteEnCours = null; direSite(); }
}
export const siteAllumePour = (s, groupe) => (s && s.groupe && s.groupe === groupe ? s.site : '');
export function useSiteEnCours() {
  const [s, setS] = React.useState(siteEnCours);
  React.useEffect(() => { const f = () => setS(siteEnCours); f(); window.addEventListener('vrm:onglets-site', f); return () => window.removeEventListener('vrm:onglets-site', f); }, []);
  return s;
}
