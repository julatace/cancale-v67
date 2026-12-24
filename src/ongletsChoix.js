// ── src/ongletsChoix.js — LA BARRE D'ONGLETS AU CHOIX (9 déc., Julien : « on peut laisser le choix un peu comme les apps
// iPhone de mettre les onglets que on veut ») ───────────────────────────────────────────────────────────────────────────
// Comme l'onglet « Plus » de Musique ou d'Horloge sur iPhone : la barre du bas porte 5 places au plus ; quand il a retiré
// un des cinq onglets d'aujourd'hui, la dernière place est « Plus », qui ouvre la liste de tous les écrans (l'écran Menu)
// et son bouton « Modifier » (glisser pour réordonner, − pour retirer, + pour ajouter).
// Règles (vérifiées par scripts/audit-onglets-choix.cjs, avec mutations) :
//   · RIEN POSÉ ⇒ LA BARRE D'AUJOURD'HUI, EXACTEMENT : Aujourd'hui · Annonces · Ventes · Achats · Argent, sans « Plus » ;
//   · « Plus » paraît dès qu'un des cinq onglets d'aujourd'hui n'est plus dans la barre (il reste joignable : Plus → sa tuile,
//     deux touchers) ; avec « Plus », 4 écrans choisis au plus (5 places en tout) ;
//   · les cinq onglets d'aujourd'hui dans un autre ordre : 5 places, sans « Plus » (rien n'est retiré) ;
//   · un identifiant inconnu (un écran qui n'existe plus, une valeur abîmée) est ignoré ; un choix vide = le défaut ;
//   · le choix est un RÉGLAGE du compte (`vrm_onglets_barre`, SYNC_KEYS de l'app) : { v, barre, rev, at } ; un choix reçu
//     plus ancien que celui qu'on tient n'écrase rien (`rev`, puis `at`) ; relu au chargement du nuage (`onCloudReady`),
//     à chaque écriture de l'app (`vrm:save`) et d'un autre onglet (`storage`) ;
//   · à l'ordinateur, la même liste ordonne la tête de la barre latérale ; les onglets d'aujourd'hui qu'il a retirés de la
//     barre y restent, à la suite (la colonne a la place).
// Fonctions pures + un hook (le banc et l'audit passent leurs outils : { load, save, onCloudReady, cle }).
import React from 'react';

export const CLE_ONGLETS = 'vrm_onglets_barre';
export const VERSION_ONGLETS = 1;
// La barre d'aujourd'hui, dans SON ordre (App.jsx `ORDRE_NATIF`) : « paires » est l'alias d'Annonces.
export const ONGLETS_DEFAUT = Object.freeze(['journee', 'paires', 'ventes', 'achats', 'compta']);
export const PLACES_BARRE = 5;
export const ID_PLUS = '__plus';
// Les écrans qu'on peut mettre dans la barre — ceux qu'on ouvre souvent, déjà joignables aujourd'hui (Menu, colonne),
// et les espaces de site (SITES_ONGLETS : le logo du site sert d'icône). `cibleOnglet` : ce que `setTab` reçoit (un espace
// de site passe par l'ancien chemin `plat_<site>`, la tâche filtrée sur le site, src/navigationTache.js ; l'espace eBay a son
// écran, `espace_ebay`, qui retombe sur Ventes · eBay tant que l'écran n'existe pas). Au démarrage : des identifiants seuls
// (budget de vitesse) ; ajouter, retirer : src/onglets/edition.js, avec la feuille « Modifier ».
export const SITES_ONGLETS = Object.freeze(['ebay', 'leboncoin', 'vestiaire', 'vinted']);
export const IDS_ONGLETS = Object.freeze(['journee', 'paires', 'ventes', 'achats', 'compta', 'garage', 'messages', 'emails', ...SITES_ONGLETS, 'communaute', 'extension', 'adistance']);
export const ongletConnu = (id) => IDS_ONGLETS.includes(id);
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
// Dans la BARRE (et « Modifier ») : jamais un site.
export const ongletPermis = (id) => !SITES_ONGLETS.includes(id);
// Le groupe « Sites » (Plus, colonne) : les sites prouvés quand il y en a deux ou plus, sinon rien.
export const sitesEspaces = (ctx = contexte) => (regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : []);
// (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes ») un site ⇒ SON espace (src/ecrans/EspaceSite.jsx).
export const cibleOnglet = (id) => (id === 'ebay' ? 'espace_ebay' : SITES_ONGLETS.includes(id) ? 'espace_' + id : id);

const egal = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// « Plus » est-il nécessaire ? Oui dès qu'un des onglets d'aujourd'hui n'est pas dans la barre — SAUF quand la barre porte toute
// la barre par défaut de SON compte (13 déc., revue navigation n° 1 : avec eBay relié, réordonner Aujourd'hui · Annonces · Ventes ·
// Achats · eBay coupait la barre à 4 + « Plus » et retirait eBay ou Achats sans rien dire ; Argent reste au Menu, comme sans choix).
const contientTout = (ids, l) => l.every((id) => ids.includes(id));
export const plusNecessaire = (ids, ctx = contexte) => !contientTout(ids, ONGLETS_DEFAUT) && !contientTout(ids, defautDe(ctx));

// Le choix lu (n'importe quelle forme) ⇒ la liste propre (connue, sans doublon, bornée), ou null (rien de valable posé).
export function listeChoisie(brut, ctx = contexte) {
  const l = brut && typeof brut === 'object' && Array.isArray(brut.barre) ? brut.barre : null;
  if (!l) return null;
  const vus = [];
  let retire = false;
  for (const x of l) { const id = String(x || ''); if (!ongletConnu(id) || vus.includes(id)) continue; if (ongletPermis(id)) vus.push(id); else retire = true; }
  // (19 déc.) Un onglet de site (jamais dans la barre) rend SA place aux onglets d'aujourd'hui (dans leur ordre) : la barre redevient
  // globale au lieu de rester à 3 places et « Plus ».
  if (retire) for (const id of ONGLETS_DEFAUT) if (!vus.includes(id)) vus.push(id);
  if (!vus.length) return null;
  // 5 places : avec « Plus », 4 écrans ; sans (les cinq d'aujourd'hui réordonnés), 5.
  return vus.slice(0, plusNecessaire(vus.slice(0, PLACES_BARRE), ctx) ? PLACES_BARRE - 1 : PLACES_BARRE);
}

// ⚠️ (10 déc., Julien : « tu n'as pas fait un onglet dédié pour eBay ») LA BARRE D'UN VENDEUR QUI A UN COMPTE eBAY RELIÉ, quand il
// n'a RIEN posé : Aujourd'hui · Annonces · Ventes · Achats · eBay — 5 places, sans « Plus » ; Argent reste joignable par le Menu
// (son groupe « Plus », App.jsx `groupesMenu`) et, à l'ordinateur, à la suite dans la colonne. Sans compte eBay : la barre
// d'aujourd'hui, inchangée. Un choix POSÉ gagne toujours (même s'il redit la barre d'aujourd'hui). « Pas su » (registre des
// comptes eBay illisible ou pas encore lu) ne vaut pas « relié » : `ebay` n'est vrai que PROUVÉ (ou gardé de la dernière lecture
// sur cet appareil, pour que la barre ne bouge pas au chargement).
export const ONGLETS_DEFAUT_EBAY = Object.freeze(['journee', 'paires', 'ventes', 'achats', 'ebay']);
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
    ? (Array.isArray(c.sites) ? Object.freeze([...new Set(c.sites.map(String).filter((x) => SITES_ONGLETS.includes(x)))].sort()) : null) : contexte.sites;
  const auMoins = c && Object.prototype.hasOwnProperty.call(c, 'auMoins')
    ? (Array.isArray(c.auMoins) ? Object.freeze([...new Set(c.auMoins.map(String).filter((x) => SITES_ONGLETS.includes(x)))].sort()) : null) : contexte.auMoins;
  if (ebay === contexte.ebay && memesSites(sites, contexte.sites) && memesSites(auMoins, contexte.auMoins)) return false;
  contexte = Object.freeze({ ebay, sites, auMoins });
  try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('vrm:onglets-contexte')); } catch (_) { /* rien */ }
  return true;
}
// (19 déc., audit de design §1.4) La barre par défaut est la même pour tous, eBay relié ou non : Argent ne sort jamais. L'espace eBay
// est dans le groupe « Sites » quand il vend aussi ailleurs. (`ctx` gardé pour les lecteurs qui le passent.)
export const defautDe = (ctx = contexte) => (void ctx, ONGLETS_DEFAUT);

// LA BARRE à dessiner : { ids (sans « Plus »), plus, perso, auto }. `auto` : 'ebay' quand la barre par défaut porte eBay.
export function barreDe(brut, ctx = contexte) {
  const l = listeChoisie(brut, ctx);
  if (!l) { const d = defautDe(ctx); return { ids: [...d], plus: false, perso: false, auto: d === ONGLETS_DEFAUT_EBAY ? 'ebay' : '' }; }
  return { ids: l, plus: plusNecessaire(l, ctx), perso: !egal(l, ONGLETS_DEFAUT) && !egal(l, defautDe(ctx)), auto: '' };
}

// L'ordre de la tête de la barre latérale (ordinateur) : la liste choisie, puis les onglets d'aujourd'hui qui n'y sont pas.
export function ordreLaterale(brut, ctx = contexte) {
  const { ids } = barreDe(brut, ctx);
  return [...ids, ...ONGLETS_DEFAUT.filter((id) => !ids.includes(id))];
}

// « Plus » : les écrans du catalogue qui ne sont pas dans la barre (l'ordre du catalogue).
// (19 déc.) Un site n'y est jamais (il est dans le groupe « Sites », `sitesEspaces`).
export const horsBarre = (ids) => IDS_ONGLETS.filter((id) => !ids.includes(id) && ongletPermis(id));

// L'onglet allumé : l'écran montré s'il est dans la barre, « Plus » s'il n'y est pas (et qu'il y a « Plus »), sinon rien.
// `groupe` : l'onglet de l'écran montré (App.jsx `groupeBarre`) ; `site` : l'espace de site touché en dernier (sa tâche filtrée).
export function ongletAllume({ ids, plus }, groupe, site = '') {
  if (site && ids.includes(site)) return site;
  if (groupe === 'espace_ebay' && ids.includes('ebay')) return 'ebay';
  { const m = /^espace_(vinted|leboncoin|vestiaire)$/.exec(String(groupe || '')); if (m && ids.includes(m[1])) return m[1]; }
  if (ids.includes(groupe)) return groupe;
  return plus ? ID_PLUS : '';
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
  siteEnCours = SITES_ONGLETS.includes(site) ? Object.freeze({ site, groupe: '', at: maintenant }) : null; direSite();
}
export function poserSiteEnCours(site, groupe) {
  siteEnCours = SITES_ONGLETS.includes(site) && groupe ? Object.freeze({ site, groupe, at: 0 }) : null; direSite();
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

export function choixPlusRecent(a, b) {
  const ok = (x) => !!x && typeof x === 'object' && Array.isArray(x.barre);
  if (!ok(a)) return ok(b) ? b : null;
  if (!ok(b)) return a;
  const ra = Number(a.rev) || 0, rb = Number(b.rev) || 0;
  if (ra !== rb) return ra > rb ? a : b;
  return (Number(b.at) || 0) > (Number(a.at) || 0) ? b : a;
}
export const nouveauChoix = (avant, barre, maintenant = Date.now()) => ({ v: VERSION_ONGLETS, barre: [...barre], rev: (Number(avant && avant.rev) || 0) + 1, at: maintenant });

// Les identifiants d'ÉCRAN (`tab`) que porte la barre choisie — pour la coque (une place de la barre ne porte pas « ‹ Menu »,
// et passer de l'une à l'autre remplace l'historique au lieu d'empiler). L'onglet eBay : `espace_ebay`, ou l'écran `ebay`
// (branche claude/espace-ebay) quand il existe. `load` : celui de l'app.
export function tabsDeBarre(brut, ctx = contexte) {
  return barreDe(brut, ctx).ids.flatMap((id) => (id === 'ebay' ? ['espace_ebay', 'ebay'] : [cibleOnglet(id)]));
}
export const choixCourant = (load) => { let v = null; try { v = load ? load(CLE_ONGLETS, null) : null; } catch (_) { v = null; } return choixPlusRecent(memoire, v); };
// `memoire` : le dernier choix posé dans CETTE page — l'écriture de l'app peut partir un peu plus tard (sa file), la barre,
// le Menu et la colonne (chacun son hook) lisent tout de suite le même.
let memoire = null;
// Le hook : { brut, barre, poser(ids), parDefaut() }. Sans outils ⇒ le défaut, rien d'écrit.
export function useOngletsChoix(o) {
  const lire = React.useCallback(() => { let v = null; try { v = o ? o.load(o.cle || CLE_ONGLETS, null) : null; } catch (_) { v = null; } return choixPlusRecent(memoire, v); }, [o]);
  const [brut, setBrut] = React.useState(lire);
  const ref = React.useRef(brut); ref.current = brut;
  const relire = React.useCallback(() => setBrut((cur) => choixPlusRecent(cur, lire())), [lire]);
  React.useEffect(() => (o && o.onCloudReady ? o.onCloudReady(relire) : undefined), [o, relire]);
  React.useEffect(() => {
    if (!o) return undefined;
    const cle = o.cle || CLE_ONGLETS;
    const f = (e) => { if (!e || !e.detail || e.detail.k === cle) relire(); };
    const g = (e) => { if (!e || e.key == null || String(e.key).endsWith(cle)) relire(); };
    window.addEventListener('vrm:save', f); window.addEventListener('storage', g); window.addEventListener('vrm:onglets-choix', relire);
    return () => { window.removeEventListener('vrm:save', f); window.removeEventListener('storage', g); window.removeEventListener('vrm:onglets-choix', relire); };
  }, [o, relire]);
  // (10 déc.) Le contexte (eBay relié) change la barre par défaut : chaque lecteur se redessine.
  const [ctx, setCtx] = React.useState(contexte);
  React.useEffect(() => {
    const h = () => setCtx(contexte);
    h();
    window.addEventListener('vrm:onglets-contexte', h);
    return () => window.removeEventListener('vrm:onglets-contexte', h);
  }, []);
  const poser = React.useCallback((ids) => {
    if (!o || !Array.isArray(ids)) return;
    const r = nouveauChoix(choixPlusRecent(ref.current, lire()), ids);
    ref.current = r; memoire = r; setBrut(r);
    try { o.save(o.cle || CLE_ONGLETS, r); } catch (_) { /* l'écriture ratée garde le choix à l'écran ; il repartira au prochain geste */ }
    try { window.dispatchEvent(new Event('vrm:onglets-choix')); } catch (_) { /* rien */ }
  }, [o, lire]);
  const barre = React.useMemo(() => barreDe(brut, ctx), [brut, ctx]);
  // « Barre d'origine » : RIEN de posé (une liste vide) ⇒ la barre par défaut de SON compte (avec eBay s'il est relié).
  return { brut, barre, poser, parDefaut: () => poser([]) };
}
