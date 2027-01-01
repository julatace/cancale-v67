// ── src/filtrePlateforme.js — LE FILTRE PAR PLATEFORME DES ONGLETS (25 nov. soir) ─────────────────────────────────────
// Julien : « On doit avoir un filtre avec toutes les plateformes et par plateforme dans les onglets. » (et, plus tôt :
// « laisse le design de l'app actuel » — aucune refonte : la rangée de puces d'Annonces, le menu de filtres du tableau).
//
// Module PUR (aucun React) : UNE règle dit à quelle plateforme appartient une ligne, la même pour chaque écran.
//   · sitesDeLigne(x) : les sites d'une ligne PAR SON CHAMP LU — `x.site` (une vente, un colis, un achat : la ligne de
//     l'écran le porte déjà, posé par SA lecture) ; un ARTICLE (Annonces) appartient aux sites de SES annonces
//     (`x.annonces[].site`, la règle de `filtrerArticles`). Jamais par titre, jamais par ressemblance (§5) : un site
//     inconnu ou absent ⇒ aucune plateforme (la ligne n'est montrée que sous « Toutes »).
//   · nombresPlateformes(lignes) : { toutes, vinted?, leboncoin?, ebay?, vestiaire? } — un site sans ligne n'a pas d'entrée.
//   · optionsPlateformes(nombres) : « Toutes » puis chaque site PRÉSENT, dans l'ordre de src/plateformes.js ; moins de deux
//     sites ⇒ [] (un filtre à une seule plateforme ne filtrerait rien : il n'est pas montré).
//   · choixEffectif(choix, options) : le choix retenu, s'il a une entrée ; sinon « toutes » (jamais un filtre vide).
//   · filtrerPlateforme(lignes, choix) : les lignes du site choisi (« toutes » ⇒ toutes).
//   · lireChoixPlateforme(ecran) / ecrireChoixPlateforme(ecran, choix) : le choix de CET appareil, par écran, dans UNE clé
//     nommée (`vrm_filtre_plateformes`, jamais synchronisée : elle ne touche à aucune donnée).
// Gardien : scripts/bancs/filtre-plateformes.cjs (rendu) et scripts/audit-filtre-plateformes.cjs (la règle).
import { IDS_PLATEFORMES, nomPlateforme } from './plateformes.js';
import { plateformeCachee } from './plateformesVisibles.js';
import { lireLocal, ecrireLocal, lireJSON } from './stockageSur.js';

export const TOUTES = 'toutes';
export const CLE_FILTRE_PLATEFORMES = 'vrm_filtre_plateformes';
export const ECRANS_FILTRE = Object.freeze(['annonces', 'ventes', 'achats', 'messages', 'stock']);   // (28 nov.) Messages aussi (messages-parfaits) ; (5 déc.) Stock aussi (ligne-plateforme-partout)

// (18 déc., Julien : « dans les achats, je veux un endroit avec les comptes Kops, comme pour les comptes Vinted ») Les OUTILS de
// comptes d'achat (Kops) se choisissent comme un site dans Achats seulement (leurs achats sont des achats Vinted lus
// sur l'outil). Ils ne sont pas des plateformes : aucun autre écran ne les propose.
export const OUTILS_ACHAT = Object.freeze(['kops', 'souk']);   // (21 déc., ext. 5.753) + Souk
export const NOM_OUTIL_ACHAT = Object.freeze({ kops: 'Kops', souk: 'Souk' });
export const nomSiteOuOutil = (s) => NOM_OUTIL_ACHAT[s] || nomPlateforme(s) || s;
const connu = (s) => IDS_PLATEFORMES.includes(s) || OUTILS_ACHAT.includes(s);

export function sitesDeLigne(x) {
  if (!x || typeof x !== 'object') return [];
  if (Array.isArray(x.annonces)) return [...new Set(x.annonces.map((a) => a && a.site).filter(connu))];
  return connu(x.site) ? [x.site] : [];
}

export function nombresPlateformes(lignes) {
  const out = { [TOUTES]: 0 };
  for (const x of Array.isArray(lignes) ? lignes : []) {
    out[TOUTES] += 1;
    for (const s of sitesDeLigne(x)) out[s] = (out[s] || 0) + 1;
  }
  return out;
}

// (3 déc., lot gestes-partout — Julien : « un filtre par site ») L'ORDRE du filtre : Tous · Vinted · Leboncoin · Vestiaire · eBay.
export const ORDRE_FILTRE = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);

// `nombres` : { toutes, site: n } (nombresPlateformes, ou les nombres qu'un écran tient déjà de SA règle) ; `null` = pas su.
// (3 déc., lot gestes-partout) `o.pasLus` : les sites dont la LECTURE a manqué (« rien lu » ne vaut pas « rien », §5). Un tel
// site sans aucune ligne a SON entrée « — pas lu » (`pasLu: true`, `n: null` — jamais 0) ; elle ne se choisit pas (rien à
// montrer), elle dit seulement que ce site manque. Un site lu sans ligne n'a pas d'entrée (comme avant).
export function optionsPlateformes(nombres, o = {}) {
  if (!nombres || typeof nombres !== 'object') return [];
  const pasLus = new Set((o && Array.isArray(o.pasLus) ? o.pasLus : []).filter((s) => IDS_PLATEFORMES.includes(s)));
  const avec = (s) => Number.isFinite(nombres[s]) && nombres[s] > 0;
  const sites = ORDRE_FILTRE.filter((s) => avec(s) || pasLus.has(s));
  if (sites.length < 2) return [];
  return [{ cle: TOUTES, n: Number.isFinite(nombres[TOUTES]) ? nombres[TOUTES] : null },
    ...sites.map((s) => (avec(s) ? { cle: s, n: nombres[s] } : { cle: s, n: null, pasLu: true }))];
}

// Le choix retenu, s'il a une entrée QUI SE CHOISIT (une entrée « — pas lu » n'a rien à montrer) ; sinon « toutes ».
export function choixEffectif(choix, options) {
  return Array.isArray(options) && options.some((o) => o.cle === choix && !o.pasLu) ? choix : TOUTES;
}
// Les sites pas lus d'un écran : ceux dont la lecture vaut `null` (ratée), parmi les sites qu'il montre (`montres`, null = tous).
// `lus` : { site: valeur lue | null (ratée) | undefined (en cours) } — « en cours » n'est pas « pas lu » (rien n'est dit).
export function sitesPasLus(lus, montres = null) {
  const m = Array.isArray(montres) && montres.length ? new Set(montres) : null;
  return ORDRE_FILTRE.filter((s) => lus && Object.prototype.hasOwnProperty.call(lus, s) && lus[s] === null && (!m || m.has(s)));
}

export function filtrerPlateforme(lignes, choix) {
  if (!Array.isArray(lignes) || !choix || choix === TOUTES) return lignes;
  return lignes.filter((x) => sitesDeLigne(x).includes(choix));
}

// ── (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part » — « qu'on puisse choisir plusieurs ») ─────────────
// LES CHOIX MULTIPLES. Un choix de sites s'écrit « toutes » ou la liste des sites cochés, dans l'ordre du filtre
// (« vinted,ebay ») : la MÊME valeur retenue qu'avant (un site seul s'écrit comme avant), lue par les mêmes hooks. Un écran qui
// ne connaît que le choix simple (`choixEffectif`) retombe sur « toutes » devant une liste — jamais un filtre caché.
//   · sitesDuChoix(choix) : les sites cochés ([] = toutes) ; choixDesSites(sites) : la valeur à retenir ;
//   · sitesEffectifs(choix, options) : les sites cochés QUI ONT une entrée qui se choisit (un site disparu ou « — pas lu » sort) ;
//   · filtrerSites(lignes, sites) : les lignes d'un des sites cochés ([] ⇒ toutes) ;
//   · optionsSites(lignes, { pasLus }) : CHAQUE site présent (même seul : le filtre se voit toujours), puis les sites pas lus ;
//   · comptesEffectifs / filtrerComptes / optionsComptes : la même chose pour les comptes (identité `cleCompteLigne`, §5).
export const ORDRE_CHOIX = Object.freeze([...ORDRE_FILTRE, ...OUTILS_ACHAT]);
export const sitesDuChoix = (choix) => (typeof choix === 'string' && choix && choix !== TOUTES ? ORDRE_CHOIX.filter((s) => choix.split(',').includes(s)) : []);
export const choixDesSites = (sites) => { const l = ORDRE_CHOIX.filter((s) => Array.isArray(sites) && sites.includes(s)); return l.length ? l.join(',') : TOUTES; };
function choixValide(v) {
  if (v === TOUTES || connu(v)) return true;
  if (typeof v !== 'string' || !v) return false;
  const p = v.split(',');
  return p.length > 0 && p.every(connu) && new Set(p).size === p.length;
}
export { choixValide as choixPlateformeValide };
// (1er janv. 2027) Un site caché (Leboncoin, Vestiaire : 30 déc.) n'a pas de pilule, même quand le compte y a des articles : ils restent
// dans la liste et dans le total, seul le filtre ne les nomme plus.
export function optionsSites(lignes, o = {}) {
  const n = nombresPlateformes(lignes);
  const pasLus = new Set((o && Array.isArray(o.pasLus) ? o.pasLus : []).filter(connu));
  return ORDRE_FILTRE.filter((s) => !plateformeCachee(s) && (n[s] > 0 || pasLus.has(s))).map((s) => (n[s] > 0 ? { cle: s, n: n[s] } : { cle: s, n: null, pasLu: true }));
}
export function sitesEffectifs(choix, options) {
  const ok = new Set((Array.isArray(options) ? options : []).filter((o) => o && !o.pasLu).map((o) => o.cle));
  const l = sitesDuChoix(choix).filter((s) => ok.has(s));
  // (15 déc., ventes-iphone — capture iPhone de Julien : sous « Annulées », Vinted ET Vestiaire allumés, « Tous » éteint, pour la même
  // liste) Cocher CHAQUE site présent, c'est « Tous » : la barre allume « Tous » (une seule pilule allumée), la liste et les nombres
  // ne changent pas. Le choix retenu n'est pas réécrit : sous une autre case où un site de plus est présent, il filtre comme avant.
  return l.length && l.length === ok.size ? [] : l;
}
export function filtrerSites(lignes, sites) {
  if (!Array.isArray(lignes) || !Array.isArray(sites) || !sites.length) return lignes;
  const S = new Set(sites);
  return lignes.filter((x) => sitesDeLigne(x).some((s) => S.has(s)));
}
export function optionsComptes(lignes) {
  const n = new Map();
  for (const x of Array.isArray(lignes) ? lignes : []) { const k = cleCompteLigne(x); if (k) n.set(k, (n.get(k) || 0) + 1); }
  return comptesDeLignes(lignes).map((c) => ({ ...c, n: n.get(c.cle) || 0 }));
}
export function comptesEffectifs(choix, comptes) {
  const ok = new Set((Array.isArray(comptes) ? comptes : []).map((c) => c && c.cle));
  return (Array.isArray(choix) ? choix : []).filter((k) => typeof k === 'string' && k && ok.has(k));
}
export function filtrerComptes(lignes, cles) {
  if (!Array.isArray(lignes) || !Array.isArray(cles) || !cles.length) return lignes;
  const K = new Set(cles);
  return lignes.filter((x) => x && K.has(cleCompteLigne(x)));
}

// (5 déc., Julien : « partout », banc ligne-plateforme-partout) UN ARTICLE À PLUSIEURS ANNONCES (le Stock : une paire réunie par
// identité, src/stockAnnonces.js) : `x.annonces` = [{ site, compte, compteCle }], une par site ET par compte. Le site de chaque
// annonce vient de SA lecture (identifiant d'annonce, SKU, référence) ; son compte, de la même lecture (`cleCompteLigne` : son
// identité, jamais son nom seul quand l'identifiant est lu). Un article est gardé si UNE de ses annonces passe les sites ET les
// comptes cochés (la règle d'Annonces, `modeleF`). Une ligne sans `annonces` se lit comme avant (une annonce : elle-même).
const annoncesDe = (x) => (x && typeof x === 'object' ? (Array.isArray(x.annonces) ? x.annonces.filter((a) => a && typeof a === 'object') : [x]) : []);
export function optionsComptesArticles(lignes) {
  const L = Array.isArray(lignes) ? lignes : [];
  const n = new Map();
  for (const x of L) for (const k of new Set(annoncesDe(x).map(cleCompteLigne).filter(Boolean))) n.set(k, (n.get(k) || 0) + 1);
  return comptesDeLignes(L.flatMap(annoncesDe)).map((c) => ({ ...c, n: n.get(c.cle) || 0 }));
}
export function gardeSitesComptes(sites, cles) {
  const S = new Set(Array.isArray(sites) ? sites : []), K = new Set(Array.isArray(cles) ? cles : []);
  if (!S.size && !K.size) return () => true;
  return (x) => annoncesDe(x).some((a) => (!S.size || sitesDeLigne(a).some((s) => S.has(s))) && (!K.size || K.has(cleCompteLigne(a))));
}

const tous = () => { const v = lireJSON(lireLocal(CLE_FILTRE_PLATEFORMES, null), null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
export function lireChoixPlateforme(ecran) {
  const v = tous()[ecran];
  return choixValide(v) ? v : TOUTES;
}
export function ecrireChoixPlateforme(ecran, choix) {
  if (!ECRANS_FILTRE.includes(ecran) || !choixValide(choix)) return false;
  return ecrireLocal(CLE_FILTRE_PLATEFORMES, { ...tous(), [ecran]: choix });
}

// ── (27 nov.) LE FILTRE « COMPTE » DES VENTES, au téléphone comme à l'ordinateur ─────────────────────────────────────────
// Julien a choisi de rendre au téléphone le filtre « Compte » que le tableau de l'ordinateur avait déjà. UNE règle pour
// les deux : une vente appartient au compte que SA lecture a posé sur sa ligne (`x.compte`, le compte sous lequel la vente
// a été lue — jamais son titre, jamais une ressemblance, §5). Un compte exclu n'a aucune ligne (l'écran l'écarte avant,
// `compteEcarte`) : il n'apparaît donc jamais ici.
//   · comptesDeLignes(lignes) : les comptes présents [{ cle, libelle }] PAR IDENTITÉ (`cleCompteLigne`), triés (fr) ;
//   · choixCompteEffectif(choix, comptes) : le choix retenu s'il est encore présent, sinon '' (« Tous les comptes ») ;
//   · filtrerCompte(lignes, cle) : les lignes de CE compte ('' ⇒ toutes).
// Le choix est retenu comme celui du site (la même clé `vrm_filtre_plateformes`, jamais synchronisée), mais PAR VENDEUR
// (l'identifiant de sa session VRM) : un autre vendeur sur le même appareil repart de « Tous les comptes ».
export const COMPTE_TOUS = '';
// (27 nov., chasse aux bugs) UN COMPTE = SON IDENTITÉ, JAMAIS SON NOM. Le nom d'un compte Leboncoin est son nom AFFICHÉ
// (`accountName`, souvent un prénom : deux comptes « Julien »), et un vendeur garde souvent le même pseudo sur Vinted et sur
// eBay. Filtrer par le nom réunissait deux comptes en un choix (« Julien » montrait les ventes des DEUX comptes) — §5 : jamais
// par ressemblance. La clé d'un compte est `x.compteCle` (posée par SA lecture : le site et l'identifiant du compte,
// `vinted:{uid}`, `leboncoin:{id}`, `ebay:{réf}`) ; sans identifiant lu, le site et le nom (deux sites ne se mêlent jamais).
// Le libellé est le nom ; un nom porté par plusieurs comptes dit son site, puis la fin de son identifiant (« Julien · Leboncoin · …4821 »).
export const cleCompteLigne = (x) => {
  // Une ligne sans NOM de compte lu n'entre dans aucun choix (comme avant) : on ne montre jamais un identifiant brut.
  if (!x || typeof x !== 'object' || typeof x.compte !== 'string' || !x.compte) return '';
  if (typeof x.compteCle === 'string' && x.compteCle) return x.compteCle;
  return `${typeof x.site === 'string' ? x.site : ''}:nom:${x.compte}`;
};
// Rend [{ cle, libelle, nom, site }] triés par libellé (fr) ; une ligne sans compte n'en ajoute aucun.
export function comptesDeLignes(lignes) {
  const par = new Map();
  for (const x of Array.isArray(lignes) ? lignes : []) {
    const cle = cleCompteLigne(x);
    if (!cle || par.has(cle)) continue;
    par.set(cle, { cle, nom: x.compte, site: typeof x.site === 'string' ? x.site : '' });
  }
  const C = [...par.values()];
  const bas = (t) => t.toLocaleLowerCase('fr');
  const compter = (f) => { const m = new Map(); for (const c of C) m.set(bas(f(c)), (m.get(bas(f(c))) || 0) + 1); return m; };
  const parNom = compter((c) => c.nom);
  for (const c of C) c.libelle = parNom.get(bas(c.nom)) > 1 ? `${c.nom} · ${nomSiteOuOutil(c.site)}` : c.nom;
  const parLib = compter((c) => c.libelle);
  for (const c of C) if (parLib.get(bas(c.libelle)) > 1) { const id = c.cle.replace(/^[^:]*:(nom:)?/, ''); c.libelle = `${c.libelle} · …${id.slice(-4)}`; }
  return C.sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr') || a.cle.localeCompare(b.cle));
}
export function choixCompteEffectif(choix, comptes) {
  return typeof choix === 'string' && choix && Array.isArray(comptes) && comptes.some((c) => c && c.cle === choix) ? choix : COMPTE_TOUS;
}
export function filtrerCompte(lignes, compte) {
  if (!Array.isArray(lignes) || !compte) return lignes;
  return lignes.filter((x) => x && cleCompteLigne(x) === compte);
}
const cleCompte = (ecran) => 'compte:' + ecran;
export function lireChoixCompte(ecran, vendeur) {
  const v = tous()[cleCompte(ecran)];
  if (!v || typeof v !== 'object' || !vendeur || v.vendeur !== String(vendeur)) return COMPTE_TOUS;
  return typeof v.compte === 'string' ? v.compte : COMPTE_TOUS;
}
export function ecrireChoixCompte(ecran, vendeur, compte) {
  if (!ECRANS_FILTRE.includes(ecran) || !vendeur || typeof compte !== 'string') return false;
  return ecrireLocal(CLE_FILTRE_PLATEFORMES, { ...tous(), [cleCompte(ecran)]: { vendeur: String(vendeur), compte } });
}

// (5 déc.) Les comptes COCHÉS d'un écran (choix multiples), retenus par vendeur sur cet appareil, à côté du choix simple.
const cleComptes = (ecran) => 'comptes:' + ecran;
export function lireChoixComptes(ecran, vendeur) {
  const v = tous()[cleComptes(ecran)];
  if (!v || typeof v !== 'object' || !vendeur || v.vendeur !== String(vendeur) || !Array.isArray(v.comptes)) return [];
  return v.comptes.filter((k) => typeof k === 'string' && k);
}
export function ecrireChoixComptes(ecran, vendeur, comptes) {
  if (!ECRANS_FILTRE.includes(ecran) || !vendeur || !Array.isArray(comptes)) return false;
  return ecrireLocal(CLE_FILTRE_PLATEFORMES, { ...tous(), [cleComptes(ecran)]: { vendeur: String(vendeur), comptes: comptes.filter((k) => typeof k === 'string' && k) } });
}

// ── (14 déc., Julien : « l'utilisateur choisit de trier les onglets par app ou non […] ça ne doit pas casser les liens entre les
// annonces du même article sur plusieurs plateformes ») LE RANGEMENT DES ONGLETS, un réglage de Paramètres :
//   · 'site' (défaut) : chaque onglet porte la rangée « Tous les sites · Vinted · Leboncoin · eBay · Vestiaire », le choix est
//     retenu PAR ÉCRAN (`vrm_filtre_plateformes`, ci-dessus) ;
//   · 'ensemble' : aucune rangée de sites, chaque liste montre TOUT (le choix retenu par écran est GARDÉ, pas effacé : il revient
//     tel quel en repassant à « Ranger par site »). Les pastilles de sites de chaque carte restent : l'identité d'une paire (N°,
//     annonce, photo, §5) ne dépend jamais de ce réglage, il ne touche à aucune donnée.
// Cet appareil seulement (`vrm_onglets_rangement`), comme le choix par écran.
export const CLE_RANGEMENT = 'vrm_onglets_rangement';
export const RANGEMENTS = Object.freeze(['site', 'ensemble']);
export function lireRangement() {
  const v = lireLocal(CLE_RANGEMENT, null);
  return v === 'ensemble' ? 'ensemble' : 'site';
}
export function ecrireRangement(v) {
  if (!RANGEMENTS.includes(v)) return false;
  return ecrireLocal(CLE_RANGEMENT, v);
}
