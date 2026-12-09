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
// et les espaces de site. `cible` : ce que `setTab` reçoit (un espace de site passe par l'ancien chemin `plat_<site>`, qui
// mène à la tâche filtrée sur le site, src/navigationTache.js ; l'espace eBay a son écran, `espace_ebay`, qui retombe sur
// Ventes · eBay tant que l'écran n'existe pas). `site` : le logo du site sert d'icône.
export const CATALOGUE_ONGLETS = Object.freeze([
  { id: 'journee', cible: 'journee' },
  { id: 'paires', cible: 'paires' },
  { id: 'ventes', cible: 'ventes' },
  { id: 'achats', cible: 'achats' },
  { id: 'compta', cible: 'compta' },
  { id: 'garage', cible: 'garage' },
  { id: 'messages', cible: 'messages' },
  { id: 'emails', cible: 'emails' },
  { id: 'ebay', cible: 'espace_ebay', site: 'ebay' },
  { id: 'leboncoin', cible: 'plat_leboncoin', site: 'leboncoin' },
  { id: 'vestiaire', cible: 'plat_vestiaire', site: 'vestiaire' },
  { id: 'vinted', cible: 'plat_vinted', site: 'vinted' },
  { id: 'communaute', cible: 'communaute' },
  { id: 'extension', cible: 'extension' },
  { id: 'adistance', cible: 'adistance' },
].map(Object.freeze));
const CONNUS = new Set(CATALOGUE_ONGLETS.map((e) => e.id));
export const entreeCatalogue = (id) => CATALOGUE_ONGLETS.find((e) => e.id === id) || null;

const egal = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// « Plus » est-il nécessaire ? Oui dès qu'un des onglets d'aujourd'hui n'est pas dans la barre.
export const plusNecessaire = (ids) => ONGLETS_DEFAUT.some((id) => !ids.includes(id));

// Le choix lu (n'importe quelle forme) ⇒ la liste propre (connue, sans doublon, bornée), ou null (rien de valable posé).
export function listeChoisie(brut) {
  const l = brut && typeof brut === 'object' && Array.isArray(brut.barre) ? brut.barre : null;
  if (!l) return null;
  const vus = [];
  for (const x of l) { const id = String(x || ''); if (CONNUS.has(id) && !vus.includes(id)) vus.push(id); }
  if (!vus.length) return null;
  // 5 places : avec « Plus », 4 écrans ; sans (les cinq d'aujourd'hui réordonnés), 5.
  return vus.slice(0, plusNecessaire(vus.slice(0, PLACES_BARRE)) ? PLACES_BARRE - 1 : PLACES_BARRE);
}

// LA BARRE à dessiner : { ids (sans « Plus »), plus, perso }.
export function barreDe(brut) {
  const l = listeChoisie(brut);
  if (!l) return { ids: [...ONGLETS_DEFAUT], plus: false, perso: false };
  return { ids: l, plus: plusNecessaire(l), perso: !egal(l, ONGLETS_DEFAUT) };
}

// L'ordre de la tête de la barre latérale (ordinateur) : la liste choisie, puis les onglets d'aujourd'hui qui n'y sont pas.
export function ordreLaterale(brut) {
  const { ids } = barreDe(brut);
  return [...ids, ...ONGLETS_DEFAUT.filter((id) => !ids.includes(id))];
}

// « Plus » : les écrans du catalogue qui ne sont pas dans la barre (l'ordre du catalogue).
export const horsBarre = (ids) => CATALOGUE_ONGLETS.map((e) => e.id).filter((id) => !ids.includes(id));

// Peut-on AJOUTER cet écran à la liste ? 5 places en tout : 4 écrans + « Plus », sauf quand l'ajout rend les cinq d'aujourd'hui.
export function peutAjouter(ids, id) {
  if (!CONNUS.has(id) || ids.includes(id)) return false;
  const apres = [...ids, id];
  return apres.length <= (plusNecessaire(apres) ? PLACES_BARRE - 1 : PLACES_BARRE);
}
// AJOUTER quand la barre est pleine : comme sur iPhone, le dernier écran de la barre laisse sa place (et une de plus si
// « Plus » doit paraître : les cinq d'aujourd'hui pleins, ajouter un autre écran = 3 d'aujourd'hui + lui + « Plus »).
export function ajouterA(ids, id) {
  if (!CONNUS.has(id) || ids.includes(id)) return [...ids];
  const l = [...ids];
  while (l.length && !peutAjouter(l, id)) l.pop();
  return [...l, id];
}
// On garde au moins un écran dans la barre (sinon il n'y aurait que « Plus »).
export const peutRetirer = (ids, id) => ids.includes(id) && ids.length > 1;

// L'onglet allumé : l'écran montré s'il est dans la barre, « Plus » s'il n'y est pas (et qu'il y a « Plus »), sinon rien.
// `groupe` : l'onglet de l'écran montré (App.jsx `groupeBarre`) ; `site` : l'espace de site touché en dernier (sa tâche filtrée).
export function ongletAllume({ ids, plus }, groupe, site = '') {
  if (site && ids.includes(site)) return site;
  if (groupe === 'espace_ebay' && ids.includes('ebay')) return 'ebay';
  if (ids.includes(groupe)) return groupe;
  return plus ? ID_PLUS : '';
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
export function tabsDeBarre(brut) {
  return barreDe(brut).ids.flatMap((id) => { const e = entreeCatalogue(id); return id === 'ebay' ? ['espace_ebay', 'ebay'] : [e ? e.cible : id]; });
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
  const poser = React.useCallback((ids) => {
    if (!o || !Array.isArray(ids)) return;
    const r = nouveauChoix(choixPlusRecent(ref.current, lire()), ids);
    ref.current = r; memoire = r; setBrut(r);
    try { o.save(o.cle || CLE_ONGLETS, r); } catch (_) { /* l'écriture ratée garde le choix à l'écran ; il repartira au prochain geste */ }
    try { window.dispatchEvent(new Event('vrm:onglets-choix')); } catch (_) { /* rien */ }
  }, [o, lire]);
  const barre = React.useMemo(() => barreDe(brut), [brut]);
  return { brut, barre, poser, parDefaut: () => poser([...ONGLETS_DEFAUT]) };
}
