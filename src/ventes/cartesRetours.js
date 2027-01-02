// ── src/ventes/cartesRetours.js — CE QUE LA LISTE « RETOURS ET LITIGES » MONTRE, POUR CE QUI EST DESSOUS (2 janv. 2027) ──────────
// Sous deux retours, l'écran disait « Aucune vente ici pour l'instant. » : la liste des ventes ne savait pas ce que les cartes montrent.
// Les cartes publient ici leur nombre et l'état de leur lecture ; la liste dessous attend avec elles, et ne dit « aucun » que si tout est LU
// et à zéro. `undefined` : pas de cartes sur cet écran.
import React from 'react';
let courant, reclam;
const abonnes = new Set(), prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const abonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };
// `etat` : 'encours' · 'lu' · 'passu'.
export function usePublierCartesRetours(n, etat) {
  React.useLayoutEffect(() => { const x = { n, etat }; courant = x; prevenir(); return () => { if (courant === x) { courant = undefined; prevenir(); } }; }, [n, etat]);
}
export const useCartesRetours = () => React.useSyncExternalStore(abonner, () => courant, () => courant);
// Les demandes « objet non reçu » d'eBay (src/ebay/GestesApresVenteEbay.jsx) : des litiges, montrés plus bas avec leurs gestes.
export function usePublierReclamations(n) {
  React.useLayoutEffect(() => { if (!n) return undefined; reclam = n; prevenir(); return () => { reclam = undefined; prevenir(); }; }, [n]);
}
export const useReclamationsVues = () => React.useSyncExternalStore(abonner, () => reclam, () => reclam) || 0;

// La rangée des filtres n'existe que si les retours sont à plusieurs étapes, et rien ne le dit avant la lecture : l'attente garde la place
// de la DERNIÈRE fois, sur cet appareil. Un simple dessin : rien n'en dépend.
const CLE = (site) => 'vrm_retours_filtres_' + site;
export const retenirFiltres = (site, oui) => { try { if (oui) localStorage.setItem(CLE(site), '1'); else localStorage.removeItem(CLE(site)); } catch (_) { /* rien */ } };
export const filtresDeLaDerniereFois = (site) => { try { return localStorage.getItem(CLE(site)) === '1'; } catch (_) { return false; } };
