// ── src/navigation/espaces.js — LA NAVIGATION « COMME BOURSORAMA » (23 déc. 2026, décision de Julien) ─────────────────────────────
// Julien (23 déc., 15 h 24) : « comme sur Boursorama, mais avec les onglets : un onglet Ma journée, Vinted, eBay, Stock, Argent ;
// Argent avec les statistiques des 2 ; et dans Vinted et eBay, quand on clique dessus, on a annonces, achats, ventes, […] remplacé
// par les onglets » ; « pour revenir […] une petite flèche en haut à gauche ». Validé à 15 h 30 : « Vas-y, c'est incroyable ».
// Spécification complète, tableau de tous les cas : docs/passation/2026-12-23-vinted-ebay-archi.md §6 ; construction :
// docs/passation/2026-12-23-navigation-sites.md.
//
// Ce module ne porte que la RÈGLE (aucun React, aucun DOM) — la coque (src/App.jsx), les bancs et scripts/audit-espaces.cjs la lisent :
//   · NIVEAU 1 (barre du bas, tête de la colonne) : Ma journée · <les sites PROUVÉS et OUVERTS> · Argent — ⚠️⚠️ (24 déc., Julien :
//     « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre en bas » ; « tu fais un onglet Vinted en bas, quand on
//     clique dessus ça réouvre d'autres onglets, ça remplace ceux actuels, et en haut à gauche on peut revenir en arrière ») AUCUN
//     écran mélangé (tous sites) n'est une place du niveau 1 : ni Messages, ni Annonces/Ventes/Achats (`N1_MELANGES`) ; ils restent
//     joignables (Menu, recherche, liens, notifications). Seule exception, voulue : STOCK (24 déc., Julien : « on peut mettre Stock, et là
//     on met le filtre eBay, Leboncoin… pour les deux plateformes à chaque fois » — l'inventaire physique, commun aux sites, avec son
//     filtre par site) — docs/passation/2026-12-24-barre-sites.md ;
//   · ESPACE D'UN SITE : toucher Vinted ou eBay REMPLACE la barre par celle du site (ses onglets à lui) ; « ‹ » ramène au niveau 1 ;
//     chaque onglet d'un espace est l'ÉCRAN COMMUN filtré sur le site (aucune copie de liste) — `cibleOnglet` ;
//   · L'ESPACE MONTRÉ SE DÉDUIT DE L'ÉCRAN (`espaceCourant`) : un lien profond, une notification, le widget, le retour du navigateur
//     qui ouvrent « Ventes · Vinted » ouvrent l'espace Vinted sur Ventes, sans état caché qui pourrait mentir ;
//   · LE ROND MESSAGES (en haut à droite) est retiré dès qu'un onglet Messages est visible dans la barre en cours (Julien) ;
//   · SA BARRE : 3 à 5 onglets par barre, réglage du compte (nuage), SÉPARÉ téléphone / ordinateur, « Rétablir par défaut » ;
//     un onglet retiré reste joignable (le « ⋯ » de l'espace, le Menu, la recherche, les liens).
// « Pas su » ne vaut pas « oui » (§5) : un site n'entre au niveau 1 que PROUVÉ (src/sitesUtilises.js) et ouvert à ce compte
// (src/plateformesOuvertesApp.js : eBay « Bientôt » pour un client).

import { plateformeCachee } from '../plateformesVisibles.js';

export const SITES_ESPACE = Object.freeze(['vinted', 'ebay', 'leboncoin', 'vestiaire']);
// La couleur d'un site : un REPÈRE (pastille, filet de 2 px), jamais un aplat. eBay : bleu-gris doux (ni ambre = geste, ni bleu vif
// interdit) — recommandation n° 5 de la passation, présentée à Julien.
export const COULEUR_SITE = Object.freeze({ vinted: '#5EC8CF', ebay: '#8FA8D6', leboncoin: '#9A9A9A', vestiaire: '#B9B4AC' });

// ── LE NIVEAU 1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Les places possibles (catalogue de « Modifier la barre ») : `messages` (tous sites) n'y est PAS par défaut mais s'ajoute
// (recommandation n° 3).
// (24 déc., décisions de Julien) Ma journée, Stock (son filtre par site) et Argent : Messages (tous sites) quitte la barre et son
// catalogue — une barre rangée qui le porte le perd (`barreDe` ne garde que le catalogue) ; il reste au rond du haut.
export const N1_FIXES = Object.freeze(['journee', 'garage', 'compta']);
export const N1_AJOUTABLES = Object.freeze([]);
// Les écrans MÉLANGÉS (tous sites) qui ne sont JAMAIS une place du niveau 1 (scripts/audit-barre-racine.cjs le vérifie sur la règle
// ET sur la coque) : Argent (« à part Argent ») et Stock (son filtre par site) sont les seules exceptions voulues.
export const N1_MELANGES = Object.freeze(['annonces', 'paires', 'ventes', 'achats', 'messages', 'colis', 'cat_bord', 'favoris']);
// (23 déc., demande de Julien) « Admin » (`administration`) : un onglet qu'on peut poser dans la barre du NIVEAU 1, pour le PROPRIÉTAIRE
// de l'installation SEULEMENT — décidé par le serveur (la règle propriétaire d'App.jsx, `useEstProprietaire`, posée ici par
// `poserProprietaireBarre`). Tout autre compte : absent du catalogue, donc ignoré même si SA barre rangée le contient (`barreDe` ne
// garde que le catalogue) ; « pas su » = pas propriétaire. La route reste refusée côté serveur quoi qu'il arrive.
export const ID_ADMIN = 'administration';
let proprietaireBarre = false;
export function poserProprietaireBarre(v) { proprietaireBarre = v === true; }
export const proprietaireDeLaBarre = () => proprietaireBarre;
export const PLACES_MIN = 3;
export const PLACES_MAX = 5;

// Les sites du niveau 1, dans l'ordre fixe (Vinted d'abord). `sites` : les sites prouvés ET ouverts (tableau) ; null = pas su ⇒ aucun.
export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : []);

// ── (24 déc., Julien : « pour les personnes qui n'ont que Vinted, il y aura que Vinted en bas ; tu mettras eBay pour ceux qui ont
// eBay ; dans le Plus, tous les autres floutés, avec Vestiaire Collective et Leboncoin ; quand tu appuies sur eBay, ça te proposera
// de passer à l'offre supérieure ; les autres, tu mets que ça arrive bientôt ») LES SITES DE LA BARRE ET LES AUTRES.
//   `prouves` : les sites prouvés ET ouverts (la règle d'avant, null = pas su) ; `offre` : les sites de SON offre LUE
//   (src/abonnement/plateformeOffre.js `sitesDeLOffreIci`), null = l'offre ne borne rien ou n'est pas sue ; `ouverts` : les
//   plateformes ouvertes à ce compte (src/plateformesOuvertesApp.js, Leboncoin / Vestiaire / eBay « Bientôt » pour un client).
//   · offre lue ⇒ la barre = les sites de l'offre qui sont ouverts (même sans compte encore relié : l'offre est SON choix, lu) ;
//   · offre pas sue / propriétaire ⇒ la règle d'avant (les sites prouvés).
// (27 déc., Julien : « ne doit pas avoir Leboncoin et Vestiaire Collective ») Le propriétaire n'a pas d'offre lue : SES sites prouvés, plus
// eBay dès qu'il lui est ouvert — sa place dans la barre ne revient jamais à Leboncoin (`sitesBarre` ci-dessous).
export function sitesBarreOffre({ prouves = null, offre = null, ouverts = null, proprietaire = false } = {}) {
  if (!Array.isArray(offre)) return proprietaire === true && Array.isArray(prouves) && Array.isArray(ouverts) && ouverts.includes('ebay') && !prouves.includes('ebay')
    ? SITES_ESPACE.filter((s) => s === 'ebay' || prouves.includes(s)) : prouves;
  const o = Array.isArray(ouverts) ? ouverts : ['vinted'];
  return SITES_ESPACE.filter((s) => offre.includes(s) && o.includes(s));
}
// Les AUTRES sites (le « Plus », en tuiles floutées) : { site, etat } —
//   'bientot' : fermé à ce compte (« Arrive bientôt », l'écran Bientôt) ;
//   'offre'   : ouvert mais hors de SON offre (la feuille « Passer à l'offre supérieure ») ;
// un site de la barre (ou, offre pas sue, un site ouvert) n'y est jamais.
export function sitesAutres({ offre = null, ouverts = null } = {}) {
  const o = Array.isArray(ouverts) ? ouverts : ['vinted'];
  const l = [];
  for (const s of SITES_ESPACE) {
    if (plateformeCachee(s)) continue;   // (30 déc., lancement) une plateforme cachée n'a pas de tuile (src/plateformesVisibles.js)
    if (!o.includes(s)) l.push(Object.freeze({ site: s, etat: 'bientot' }));
    else if (Array.isArray(offre) && !offre.includes(s)) l.push(Object.freeze({ site: s, etat: 'offre' }));
  }
  return l;
}

// La barre par défaut : Ma journée · sites · Stock · Argent (deux sites : 5 places). Au-delà (trois sites ou plus), les sites en trop
// restent dans le Menu (groupe « Sites ») — ni Stock ni Argent ne sortent de la barre (24 déc. ; audit de design du 19 déc. §1.4).
// Un seul site : Ma journée · Vinted · Stock · Argent ; sites pas sus : Ma journée · Stock · Argent (aucun site promis sans preuve).
// ⚠️ (27 déc., Julien : « ne doit pas avoir Leboncoin et Vestiaire Collective ») Ces deux sites n'ont plus de place dans la barre par défaut :
// ils restent dans le Menu (`horsBarreNiveau1`), et dans « Modifier la barre » pour qui les veut. Un vendeur qui n'a QUE ces sites les garde.
const SITES_AU_MENU = Object.freeze(['leboncoin', 'vestiaire']);
export function barreN1Defaut(sites) {
  const tous = sitesNiveau1(sites), v = tous.filter((x) => !SITES_AU_MENU.includes(x));
  const s = (v.length ? v : tous).slice(0, PLACES_MAX - 3);
  return ['journee', ...s, 'garage', 'compta'];
}

// ── LES ESPACES ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Chaque onglet : son id (stable : liens, bancs, réglage), son libellé (clé tr), son icône (ICON_PATHS de l'app) et sa CIBLE —
// l'écran commun filtré sur le site, par le chemin d'aujourd'hui (`setTab` + section : src/navigationTache.js `redirigerOnglet`).
//   cible.tab      ce que reçoit `setTab` (ou `allerSection(tab, section)` quand `section` est posée)
//   cible.section  la section demandée (« annonces », « offres »…)
// `court` : le libellé de la barre du bas quand le nom entier ne tient pas à 375 px (« Favoris », « Retours ») ; le nom entier reste
// dans la colonne, le « Plus » et le nom accessible.
const O = (id, cle, icone, tab, section) => Object.freeze({ id, cle, icone, cible: Object.freeze(section ? { tab, section } : { tab }) });
export const ONGLETS_ESPACE = Object.freeze({
  // Julien : « Vinted : Annonces · Ventes · Achats · Messages · Favoris et offres (Comptes dans Plus) ».
  vinted: Object.freeze([
    O('annonces', 'esp.o.annonces', 'doc', 'plat_vinted', 'annonces'),
    O('ventes', 'esp.o.ventes', 'check', 'plat_vinted', 'ventes'),
    O('achats', 'esp.o.achats', 'cart', 'plat_vinted', 'achats'),
    O('messages', 'esp.o.messages', 'chat', 'plat_vinted', 'messages'),
    Object.freeze({ ...O('favoris', 'esp.o.favoris', 'heart', 'favoris'), court: 'esp.o.favoris.court' }),
  ]),
  // Julien (23 déc.) : « eBay : Annonces · Commandes · Messages · Offres · Retours et litiges (Performances dans Plus) ».
  // ⚠️⚠️ (31 déc., Julien) PLUS D'ONGLET « RETOURS ET LITIGES » : rangés dans Commandes, sous les mêmes onglets que Ventes · Vinted (À expédier ·
  // En route · Terminées · Litiges · Retours · Annulées). Un ancien lien (`section=agent`) ouvre Commandes sur Retours (App.jsx).
  ebay: Object.freeze([
    O('annonces', 'esp.o.annonces', 'doc', 'plat_ebay', 'annonces'),
    O('commandes', 'esp.o.commandes', 'box', 'plat_ebay', 'ventes'),
    O('messages', 'esp.o.messages', 'chat', 'plat_ebay', 'messages'),
    O('offres', 'esp.o.offres', 'sync', 'plat_ebay', 'offres'),
  ]),
  // Recommandation n° 4 : Leboncoin et Vestiaire, une fois ouverts, ont chacun leur espace, mêmes règles.
  leboncoin: Object.freeze([
    O('annonces', 'esp.o.annonces', 'doc', 'plat_leboncoin', 'annonces'),
    O('ventes', 'esp.o.ventes', 'check', 'plat_leboncoin', 'ventes'),
    O('achats', 'esp.o.achats', 'cart', 'plat_leboncoin', 'achats'),
    O('messages', 'esp.o.messages', 'chat', 'plat_leboncoin', 'messages'),
  ]),
  vestiaire: Object.freeze([
    O('annonces', 'esp.o.annonces', 'doc', 'plat_vestiaire', 'annonces'),
    O('ventes', 'esp.o.ventes', 'check', 'plat_vestiaire', 'ventes'),
    O('achats', 'esp.o.achats', 'cart', 'plat_vestiaire', 'achats'),
    O('messages', 'esp.o.messages', 'chat', 'plat_vestiaire', 'messages'),
  ]),
});
// Le « Plus » d'un espace (le « ⋯ » de sa tête) : ses pages à lui, puis ses réglages (« Réglages Vinted », « Réglages eBay » :
// src/navigation/reglagesSites.js). `cible.reglagesSite` : Paramètres ouvert sur les réglages de CE site.
export const PLUS_ESPACE = Object.freeze({
  vinted: Object.freeze([O('comptes', 'esp.p.comptes', 'users', 'vintedaccounts'), Object.freeze({ id: 'reglages', cle: 'esp.p.reglages.vinted', icone: 'gear', cible: Object.freeze({ tab: 'settings', reglagesSite: 'vinted' }) })]),
  ebay: Object.freeze([O('performances', 'esp.p.performances', 'pulse', 'plat_ebay', 'sante'), Object.freeze({ id: 'reglages', cle: 'esp.p.reglages.ebay', icone: 'gear', cible: Object.freeze({ tab: 'settings', reglagesSite: 'ebay' }) })]),
  leboncoin: Object.freeze([O('comptes', 'esp.p.comptes', 'users', 'vintedaccounts'), Object.freeze({ id: 'reglages', cle: 'esp.p.reglages.leboncoin', icone: 'gear', cible: Object.freeze({ tab: 'settings', reglagesSite: 'leboncoin' }) })]),
  vestiaire: Object.freeze([O('comptes', 'esp.p.comptes', 'users', 'vintedaccounts'), Object.freeze({ id: 'reglages', cle: 'esp.p.reglages.vestiaire', icone: 'gear', cible: Object.freeze({ tab: 'settings', reglagesSite: 'vestiaire' }) })]),
});
export const ongletsEspace = (site) => ONGLETS_ESPACE[site] || [];
export const ongletEspace = (site, id) => [...ongletsEspace(site), ...(PLUS_ESPACE[site] || [])].find((o) => o.id === id) || null;
export const barreEspaceDefaut = (site) => ongletsEspace(site).map((o) => o.id);

// ── QUEL ESPACE MONTRE L'ÉCRAN ──────────────────────────────────────────────────────────────────────────────────────────────────
// Les écrans communs filtrés par site (src/navigationTache.js `TACHES_SITE`) : la partie du `sub` avant le point est le site,
// la partie après la section (« ebay.offres »). Recopié ici sans l'importer (module pur, lu par les audits sans le reste) : une
// valeur inconnue rend `null` (« pas un espace »), jamais un espace deviné.
const TACHES = Object.freeze({ ventes: true, annonces: false, messages: true, achats: false });
const siteDuSub = (tab, sub) => {
  if (!Object.prototype.hasOwnProperty.call(TACHES, tab)) return null;
  const s = typeof sub === 'string' ? sub.split('.')[0] : '';
  if (SITES_ESPACE.includes(s)) return s;
  if (s === 'toutes' && TACHES[tab]) return 'toutes';
  // Pas de filtre posé : Annonces et Achats montrent Vinted (leur défaut), Ventes et Messages « Toutes ».
  return TACHES[tab] ? 'toutes' : 'vinted';
};
const sectionDuSub = (sub) => (typeof sub === 'string' && sub.includes('.') ? sub.split('.')[1] : '');
// Ventes · eBay : chaque section dit l'onglet allumé (Commandes, Offres, Retours et litiges ; Performances est dans « Plus »).
const ONGLET_VENTES_EBAY = Object.freeze({ ventes: 'commandes', tableau: 'commandes', clients: 'commandes', argent: 'commandes', chiffres: 'commandes', offres: 'offres', agent: 'commandes', sante: 'performances' });

// L'écran ⇒ { site, onglet } ou null. `zone` : la zone de Messages montrée (« favoris » : Favoris et offres de Vinted).
export function ongletDeLEcran(tab, sub, zone = '') {
  const t = String(tab || '');
  { const m = /^espace_(vinted|ebay|leboncoin|vestiaire)$/.exec(t); if (m) return { site: m[1], onglet: '' }; }
  if (t === 'messages' && zone === 'favoris') return { site: 'vinted', onglet: 'favoris' };
  const site = siteDuSub(t, sub);
  if (!site) return null;
  if (site === 'toutes') return { site: 'toutes', onglet: t };
  if (site === 'ebay' && t === 'ventes') return { site, onglet: ONGLET_VENTES_EBAY[sectionDuSub(sub)] || 'commandes' };
  return { site, onglet: t };
}

// L'ESPACE EN COURS. `sites` : les sites prouvés et ouverts (null = pas su ⇒ aucun espace). `collant` : la page du « Plus » d'un
// espace ouverte depuis lui ({ site, tab } : Comptes, Réglages Vinted) — elle garde la barre de CET espace tant qu'elle est montrée.
// Rend { site, onglet } ou null (le niveau 1).
//   · un écran filtré sur un site PROUVÉ ⇒ son espace ;
//   · « Toutes » (Ventes, Messages) avec UN seul site ⇒ l'espace de ce site (il n'y a rien d'autre à montrer) ; avec deux ou plus ⇒
//     le niveau 1 (« Toutes les ventes » est un écran du Menu) ;
//   · un site non prouvé (sa liste ouverte par un filtre) ⇒ le niveau 1, aucun onglet allumé : jamais l'espace d'un site qu'il n'a pas.
export function espaceCourant({ tab, sub, zone = '', sites, collant = null }) {
  const s = sitesNiveau1(sites);
  if (collant && collant.tab === tab && s.includes(collant.site)) return { site: collant.site, onglet: collant.onglet || '' };
  const r = ongletDeLEcran(tab, sub, zone);
  if (!r) return null;
  if (r.site === 'toutes') {
    if (s.length !== 1) return null;
    const site = s[0];
    const onglet = r.onglet === 'ventes' && site === 'ebay' ? 'commandes' : r.onglet;
    return ongletsEspace(site).some((o) => o.id === onglet) ? { site, onglet } : { site, onglet: '' };
  }
  return s.includes(r.site) ? r : null;
}

// L'onglet allumé au NIVEAU 1 pour un écran (son groupe : `groupeBarre` de l'app) : les écrans de la barre, sinon rien.
export const ongletN1Allume = (groupe, ids) => (ids.includes(groupe) ? groupe : '');

// ── SA BARRE (réglage du compte, `vrm_barres`) ──────────────────────────────────────────────────────────────────────────────────
// { v: 1, tel: { n1?: [...], vinted?: [...], ebay?: [...] }, ordi: { … }, rev, at } — téléphone et ordinateur SÉPARÉS
// (recommandation n° 1). Une barre non posée = son défaut. Un choix reçu plus ancien n'écrase rien (`rev`, puis `at`).
export const CLE_BARRES = 'vrm_barres';
export const VERSION_BARRES = 1;
export const APPAREILS = Object.freeze(['tel', 'ordi']);

// Le catalogue d'une barre (ce que « Modifier » propose) et son défaut.
export const catalogueBarre = (barre, sites) => (barre === 'n1'
  ? ['journee', ...sitesNiveau1(sites), 'garage', 'compta', ...N1_AJOUTABLES, ...(proprietaireBarre ? [ID_ADMIN] : [])]
  : [...barreEspaceDefaut(barre), ...(PLUS_ESPACE[barre] || []).map((o) => o.id).filter((id) => id !== 'reglages')]);
export const defautBarre = (barre, sites) => (barre === 'n1' ? barreN1Defaut(sites) : barreEspaceDefaut(barre));

// La barre à dessiner : le choix posé, propre (connu, sans doublon, 3 à 5 places), sinon le défaut.
//   · un site PROUVÉ après le choix (pas dans `connus`) entre à sa place (après les sites déjà là) : un compte ajouté recalcule la
//     barre, la personnalisation est gardée ; un site qui n'est plus prouvé sort ;
//   · moins de 3 places valables ⇒ complétée par le défaut ; plus de 5 ⇒ coupée.
export function barreDe(brut, { appareil = 'tel', barre = 'n1', sites = null } = {}) {
  const defaut = defautBarre(barre, sites);
  const cat = catalogueBarre(barre, sites);
  const pose = brut && typeof brut === 'object' && brut[appareil] && typeof brut[appareil] === 'object' ? brut[appareil][barre] : null;
  const choix = pose && Array.isArray(pose.ids) ? pose : null;
  if (!choix) return { ids: defaut, perso: false };
  const l = [];
  for (const x of choix.ids) { const id = String(x || ''); if (cat.includes(id) && !l.includes(id)) l.push(id); }
  if (barre === 'n1') {
    const connus = Array.isArray(choix.connus) ? choix.connus : [];
    const neufs = sitesNiveau1(sites).filter((s) => !connus.includes(s) && !l.includes(s));
    if (neufs.length) {
      const k = l.reduce((m, id, i) => (id === 'journee' || SITES_ESPACE.includes(id) ? i + 1 : m), 0);
      l.splice(k, 0, ...neufs);
    }
  }
  for (const id of defaut) { if (l.length >= PLACES_MIN) break; if (!l.includes(id)) l.push(id); }
  const ids = l.slice(0, PLACES_MAX);
  if (barre === 'n1' && l.length > PLACES_MAX) {
    // (règle §1.4 : Argent et Stock ne sortent JAMAIS de la barre niveau 1) Un site prouvé après coup est inséré puis la barre
    // est coupée à PLACES_MAX ; sans garde, « Argent » (compta) ou « Stock » (garage) en fin de barre PERSO pleine tombait tout
    // seul. Un site protégé évincé reprend la place du DERNIER site/ajout non protégé (le site neuf cède, pas Argent/Stock).
    for (const garde of ['garage', 'compta']) {
      if (!l.includes(garde) || ids.includes(garde)) continue;
      let i = ids.length - 1;
      while (i > 0 && (ids[i] === 'journee' || ids[i] === 'garage' || ids[i] === 'compta')) i--;
      if (i > 0) ids[i] = garde;
    }
  }
  return { ids, perso: !(ids.length === defaut.length && ids.every((x, i) => x === defaut[i])) };
}

// (24 déc., coordinateur : « Admin ajouté au téléphone ⇒ présent à l'ordinateur, propriétaire seul ») La TÊTE DE LA COLONNE de
// l'ordinateur : SA barre de l'ordinateur (téléphone et ordinateur restent deux barres, décision de Julien), PLUS « Admin » quand le
// propriétaire l'a posé dans la barre de l'un OU de l'autre — l'outil du propriétaire ne dépend pas de l'appareil où il l'a posé.
// Un autre compte : « Admin » n'est dans aucun catalogue (`catalogueBarre`), donc jamais ici, même rangé.
// ⚠️ (26 déc., Julien : « tu peux enlever, genre, les sites. Le Bon Coin et Vestiaire Collectif. Sur l'ordi pour l'instant ») LES SITES DE
// LA COLONNE de l'ordinateur : Leboncoin et Vestiaire n'y sont plus (ni groupe, ni « Arrive bientôt ») ; remplace, à l'ordinateur SEUL, le
// 23 déc. (« On laisse le bouton ») — le Menu du téléphone garde leurs boutons. Leur chemin : le menu du compte (« Mes sites », et une ligne
// par site relié), la recherche et les liens. L'espace OUVERT garde son groupe (jamais un écran sans colonne) ; un vendeur qui n'a
// QUE ces sites les garde (un ancien abonné n'est jamais enfermé dehors).
export const SITES_HORS_COLONNE = Object.freeze(['leboncoin', 'vestiaire']);
export function sitesColonne(ids, espSite = '') {
  const l = SITES_ESPACE.filter((s) => (Array.isArray(ids) ? ids : []).includes(s) || s === espSite);
  const v = l.filter((s) => !SITES_HORS_COLONNE.includes(s) || s === espSite);
  return v.some((s) => !SITES_HORS_COLONNE.includes(s)) ? v : l;
}
export function barreColonne(brut, sites = null) {
  const ordi = barreDe(brut, { appareil: 'ordi', barre: 'n1', sites }).ids;
  if (!proprietaireBarre || ordi.includes(ID_ADMIN)) return ordi;
  const tel = barreDe(brut, { appareil: 'tel', barre: 'n1', sites }).ids;
  return tel.includes(ID_ADMIN) ? [...ordi, ID_ADMIN] : ordi;
}

// Poser une barre (le geste « OK » de « Modifier la barre ») ; `ids` vide ⇒ « Rétablir par défaut » (la barre n'est plus posée).
export function poserBarre(avant, { appareil = 'tel', barre = 'n1', ids = [], sites = null, maintenant = Date.now() } = {}) {
  const b = avant && typeof avant === 'object' ? avant : {};
  const app = { ...((b[appareil] && typeof b[appareil] === 'object') ? b[appareil] : {}) };
  if (!Array.isArray(ids) || !ids.length) delete app[barre];
  else app[barre] = { ids: ids.map(String).slice(0, PLACES_MAX), connus: barre === 'n1' ? sitesNiveau1(sites) : undefined };
  return { ...b, v: VERSION_BARRES, [appareil]: app, rev: (Number(b.rev) || 0) + 1, at: maintenant };
}
export function barresPlusRecentes(a, b) {
  const ok = (x) => !!x && typeof x === 'object' && x.v === VERSION_BARRES;
  if (!ok(a)) return ok(b) ? b : null;
  if (!ok(b)) return a;
  const ra = Number(a.rev) || 0, rb = Number(b.rev) || 0;
  if (ra !== rb) return ra > rb ? a : b;
  return (Number(b.at) || 0) > (Number(a.at) || 0) ? b : a;
}

// ── LE ROND MESSAGES ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Julien : le rond Messages en haut à droite est RETIRÉ dès qu'un onglet Messages est visible dans la barre en cours ; il reste ailleurs.
export const messagesDansBarre = (ids) => Array.isArray(ids) && ids.includes('messages');

// ── L'HISTORIQUE (retour du système, glisser du bord, ‹) ────────────────────────────────────────────────────────────────────────
// La zone d'une entrée : 'n1' ou 'espace:<site>'. Entre deux onglets du MÊME espace, l'entrée est REMPLACÉE (comme entre deux onglets
// de la barre : le retour n'a pas d'onglet voisin à montrer) ; entrer dans un espace depuis le niveau 1 EMPILE (le retour, le glisser
// du bord et « ‹ » ramènent au niveau 1). Rend 'remplacer', 'empiler' ou '' (la règle d'avant décide : src/navHistorique.js).
export const zoneDe = (espace) => (espace && espace.site ? 'espace:' + espace.site : 'n1');
export function entreeEspace(zoneAvant, zoneApres) {
  if (!zoneApres || !zoneAvant) return '';
  if (zoneApres !== 'n1' && zoneAvant === zoneApres) return 'remplacer';
  if (zoneApres !== 'n1' && zoneAvant === 'n1') return 'empiler';
  return '';
}

// ── L'ÉTAT PARTAGÉ DE LA PAGE ───────────────────────────────────────────────────────────────────────────────────────────────────
// La coque pose l'espace calculé (une source) ; la barre du bas, la colonne, la tête et le rond Messages le lisent. Un seul écrivain
// (`poserEspacePage`, la coque), plusieurs lecteurs (`lireEspacePage`, l'événement `vrm:espace`).
// `n1` : la barre du NIVEAU 1 de CET appareil (SA barre, `barreDe(…, { barre: 'n1' })`), même dans un espace — la colonne de
// l'ordinateur, le Menu et l'onglet allumé la lisent ici ; il n'y a plus d'autre catalogue (src/ongletsChoix.js n'en exporte plus).
let page = Object.freeze({ espace: null, ids: [], n1: [], collant: null });
export const lireEspacePage = () => page;
export function poserEspacePage(espace, ids, n1) {
  const e = espace && espace.site ? Object.freeze({ site: espace.site, onglet: espace.onglet || '' }) : null;
  const l = Object.freeze(Array.isArray(ids) ? ids.slice() : []);
  const n = Array.isArray(n1) ? Object.freeze(n1.slice()) : (e ? page.n1 : l);
  const meme = (page.espace === e || (page.espace && e && page.espace.site === e.site && page.espace.onglet === e.onglet)) && page.ids.join() === l.join() && page.n1.join() === n.join();
  if (meme) return false;
  page = Object.freeze({ ...page, espace: e, ids: l, n1: n });
  return true;
}
// La barre du niveau 1 en cours (SA barre de cet appareil, propre).
export const idsNiveau1 = () => page.n1;
// Le « Plus » du Menu : les écrans du niveau 1 PAR DÉFAUT qu'elle a retirés de SA barre (rien retiré ⇒ rien), dans l'ordre du défaut.
export const horsBarreNiveau1 = (ids, sites) => { const d = barreN1Defaut(sites); return [...d, ...sitesNiveau1(sites).filter((s) => !d.includes(s))].filter((id) => !(Array.isArray(ids) ? ids : []).includes(id)); };
export const annoncerEspacePage = () => { try { if (typeof window !== 'undefined') window.dispatchEvent(new Event('vrm:espace')); } catch (_) { /* rien */ } };
// La page « Plus » d'un espace (Comptes, Réglages de ce site) : elle garde la barre de l'espace tant qu'elle est montrée.
export function poserCollant(c) { page = Object.freeze({ ...page, collant: c && c.site && c.tab ? Object.freeze({ site: c.site, tab: c.tab, onglet: c.onglet || '' }) : null }); }
export const lireCollant = () => page.collant;
export function ongletMessagesVisible() { return messagesDansBarre(page.ids); }

// Le dernier onglet ouvert de chaque espace (CET appareil : « retour sur le dernier onglet ouvert ») et le dernier écran du niveau 1
// (là où « ‹ » ramène quand le retour du navigateur ne peut pas : un espace ouvert par un lien).
export const CLE_DERNIER = 'vrm_espaces_dernier';
export function dernierOnglet(stock, site) {
  try { const m = JSON.parse((stock && stock.getItem(CLE_DERNIER)) || '{}') || {}; const id = m[site]; return ongletsEspace(site).some((o) => o.id === id) ? id : ''; } catch (_) { return ''; }
}
export function noterDernierOnglet(stock, site, onglet) {
  if (!stock || !SITES_ESPACE.includes(site) || !ongletsEspace(site).some((o) => o.id === onglet)) return;
  try { const m = JSON.parse(stock.getItem(CLE_DERNIER) || '{}') || {}; if (m[site] === onglet) return; m[site] = onglet; stock.setItem(CLE_DERNIER, JSON.stringify(m)); } catch (_) { /* stockage refusé : le premier onglet */ }
}
// L'onglet où entrer dans un espace : le dernier ouvert s'il est dans SA barre, sinon le premier de sa barre.
export const ongletEntree = (site, ids, dernier) => (dernier && ids.includes(dernier) ? dernier : (ids[0] || barreEspaceDefaut(site)[0] || ''));

// Les sections d'un écran commun rangées sous UN onglet de l'espace (la 2e rangée, qui ne répète jamais la barre) : eBay · Commandes ⇒
// Commandes, Tableau, Clients, Argent, Chiffres ; Offres, Retours, Performances ⇒ aucune rangée (moins de deux). `sous` : la liste
// [[id, libellé, …]] de l'écran (src/navigationTache.js) ; un site sans table rend la liste telle quelle.
export function sectionsSousOnglet(site, onglet, sous) {
  if (!Array.isArray(sous)) return null;
  if (site !== 'ebay') return sous;
  const l = sous.filter(([id]) => id !== 'agent' && (ONGLET_VENTES_EBAY[id] || 'commandes') === onglet);   // (31 déc.) « À traiter » vit sous les onglets Retours et Litiges
  return l.length >= 2 ? l : null;
}

// ⚠️⚠️ (26 déc. 2026, Julien : « dans commandes, dans eBay, j'ai les commandes de Vinted ») L'ESPACE IMPOSE SON SITE. Un écran commun
// (Ventes) ouvert dans l'espace d'un site n'y montre QUE ce site : ses lignes, ses compteurs, ses cartes. UNE règle, lue par l'hôte
// (`rendreTache`) et passée à tout ce qu'il monte ; elle ne dépend ni du chemin (« Tout l'écran eBay », la barre, le retour du
// navigateur, un rechargement) ni d'un filtre retenu. `sub` : le site écrit par l'écran (« ebay », « ebay.offres ») ; `sitesLus` faux =
// les sites prouvés ne sont pas encore lus (l'espace n'est pas encore posé) : le site écrit vaut déjà. Rend '' hors d'un espace
// (« Toutes les ventes », un vendeur à un seul site sans site écrit) : rien n'est retiré.
export function siteImpose({ sub, espace = null, sitesLus = true } = {}) {
  const ecrit = String(sub == null ? '' : sub).split('.')[0];
  if (!SITES_ESPACE.includes(ecrit)) return '';
  if (espace && espace.site) return espace.site === ecrit ? ecrit : '';
  return sitesLus ? '' : ecrit;
}

// Le grand titre dans un espace : le nom de l'onglet choisi (« Offres », « Commandes »), jamais celui de l'écran commun (« Ventes »).
export function titreOngletEspace(esp) {
  if (!esp || !esp.site || !esp.onglet) return '';
  const o = ongletEspace(esp.site, esp.onglet);
  return o && o.cible && o.cible.tab !== 'settings' ? o.cle : '';
}
