// ═══════════════════════════════════════════════════════════════════════════
//  LES PLATEFORMES OUVERTES, CÔTÉ APP (22 déc. 2026, décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// « Leboncoin et Vestiaire Collective s'affichent “Bientôt”, pour donner envie : vrai logo, mention “Bientôt”, pas de
// geste. eBay reste fermé tant qu'il n'est pas validé, et s'affiche aussi “Bientôt”. Julien, le propriétaire, garde les 4. »
//
// LA RÈGLE n'est PAS ici : elle est dans api/_lib/plateformes-ouvertes.js (un seul propriétaire, §5), importée telle
// quelle. Ce module ne fait que deux choses :
//   · savoir, pour l'ÉCRAN, si le compte ouvert est le propriétaire de l'installation (la coque le pose :
//     `poserProprioPlateformes`, depuis la réponse LUE de la base ; tant que rien n'est lu, la dernière réponse lue sur
//     cet appareil — une commodité d'affichage : la PORTE, elle, est au serveur, `decisionServeur`, eBay, abonnement) ;
//   · rendre la liste ouverte / « Bientôt » à qui l'affiche (Mes sites, les sélecteurs, l'onglet d'un site fermé).
// « Pas su » n'ouvre JAMAIS une plateforme à un client : sans réponse lue ni mémoire « propriétaire », Vinted seul.
import React from 'react';
import { PLATEFORMES_TOUTES_PO, plateformePO, plateformesOuvertes, plateformesBientot, sitesProposes, estPropose as estProposeRegle, parmiProposes as parmiProposesRegle, seulAutreSite } from '../api/_lib/plateformes-ouvertes.js';
// (30 déc., lancement — Julien : « rien de visuellement présent […] hormis le fait que ça arrive ») L'interrupteur VISUEL : une plateforme
// de PLATEFORMES_BIENTOT n'est ouverte à l'ÉCRAN de personne, propriétaire compris (ses données et ses totaux restent : src/plateformesVisibles.js).
import { plateformeCachee } from './plateformesVisibles.js';

export { PLATEFORMES_TOUTES_PO, plateformePO };
// (27 déc.) OUVERTE (il voit et gère) n'est pas PROPOSÉE (VRM offre d'y publier) : la seconde vaut pour tous, propriétaire compris.
export { sitesProposes, seulAutreSite };
// (30 déc., lancement) … et une plateforme CACHÉE (src/plateformesVisibles.js) n'est jamais montrée, même quand il y a déjà quelque chose.
export const estPropose = (site) => estProposeRegle(site) && !plateformeCachee(site);
export const parmiProposes = (sites, garde) => parmiProposesRegle(sites, garde).filter((s) => !plateformeCachee(s));

const ETAT = { proprio: undefined, serveur: undefined, cleServeur: '', cleIci: () => '' };
const ecoutes = new Set();

// La coque pose ce qu'elle sait : true (propriétaire lu), false (client lu), null / undefined (pas su).
export function poserProprioPlateformes(v) {
  const n = v === true ? true : v === false ? false : undefined;
  if (ETAT.proprio === n) return;
  ETAT.proprio = n;
  [...ecoutes].forEach((f) => { try { f(); } catch (_) { /* rien */ } });
}

// (22 déc.) Ce que le SERVEUR a dit pour CETTE session (`/api/compte?mode=abonnement` → `ouvertes`, la même règle, le
// propriétaire lu côté serveur) : il prime sur le calcul local. Une liste illisible (pas un tableau, une plateforme inconnue,
// Vinted absent) n'est pas posée — « pas su » retombe sur le calcul local, qui n'ouvre jamais rien à un client.
// La réponse vaut pour la SESSION qui l'a lue (`cle`, le jeton) : un autre compte ouvert sur cet appareil ne la reprend pas.
export function poserCleSessionPO(f) { if (typeof f === 'function') ETAT.cleIci = f; }
const serveurIci = () => { try { return ETAT.serveur && ETAT.cleServeur === String(ETAT.cleIci() || '') ? ETAT.serveur : undefined; } catch (_) { return undefined; } };
export function poserOuvertesServeur(liste, cle = '') {
  const ok = Array.isArray(liste) && liste.includes('vinted') && liste.every((x) => PLATEFORMES_TOUTES_PO.includes(x));
  const n = ok ? Object.freeze([...new Set(liste)]) : undefined;
  if (JSON.stringify(ETAT.serveur || null) === JSON.stringify(n || null) && ETAT.cleServeur === String(cle || '')) return;
  ETAT.serveur = n;
  ETAT.cleServeur = String(cle || '');
  [...ecoutes].forEach((f) => { try { f(); } catch (_) { /* rien */ } });
}

// Les plateformes ouvertes / « Bientôt » pour un état « propriétaire » donné (true · false · pas su) — la réponse du serveur
// d'abord, quand elle a été lue.
export const ouvertesPour = (proprio) => (serveurIci() ? serveurIci().slice() : plateformesOuvertes({ proprietaire: proprio === true ? true : undefined })).filter((p) => !plateformeCachee(p));
export const bientotPour = (proprio) => { const o = ouvertesPour(proprio); return PLATEFORMES_TOUTES_PO.filter((p) => !o.includes(p)); };
// Ce que VOIT un visiteur des pages publiques (jamais connecté comme propriétaire) : la vue d'un client.
export const PLATEFORMES_BIENTOT_PUBLIC = Object.freeze([...new Set([...plateformesBientot({ proprietaire: false }), ...PLATEFORMES_TOUTES_PO.filter((p) => plateformeCachee(p))])]);

export const plateformesOuvertesIci = () => ouvertesPour(ETAT.proprio);
export const estBientotIci = (site) => { const p = plateformePO(site); return !!p && !plateformesOuvertesIci().includes(p); };
// Un ensemble de sites (Set ou liste) privé des plateformes fermées ; `null` (pas su) reste `null`.
export function filtrerOuvertes(sites, proprio = ETAT.proprio) {
  if (sites == null) return sites;
  const o = ouvertesPour(proprio);
  const l = [...sites].filter((s) => { const p = plateformePO(s); return !p || o.includes(p); });
  return sites instanceof Set ? new Set(l) : l;
}

// (31 déc., réunion des branches) LES DONNÉES ET LES TOTAUX, PAS L'ÉCRAN. Le portillon du 29 déc. (un site fermé n'entre dans aucun total) est
// REMPLACÉ, pour une plateforme CACHÉE, par la décision du 30 déc. (src/plateformesVisibles.js) : « rien ne sort d'un total, un total
// qui la compte la compte encore, sans la nommer » — propriétaire compris. Fermée sans être cachée ⇒ le portillon du 29 déc.
export const horsTotauxPour = (site, proprio = ETAT.proprio) => { const p = plateformePO(site); return !!p && !plateformeCachee(p) && !ouvertesPour(proprio).includes(p); };

export function usePlateformesOuvertes() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { ecoutes.add(maj); return () => { ecoutes.delete(maj); }; }, []);
  const proprio = ETAT.proprio;
  return { proprio, ouvertes: ouvertesPour(proprio), bientot: bientotPour(proprio), estBientot: (s) => { const p = plateformePO(s); return !!p && !ouvertesPour(proprio).includes(p); }, horsTotaux: (s) => horsTotauxPour(s, proprio) };
}
