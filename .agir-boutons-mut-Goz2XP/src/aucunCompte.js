// ── src/aucunCompte.js — « AUCUN COMPTE RELIÉ, SUR AUCUN SITE » (10 déc., bugs iPhone) ─────────────────────────────────────
// Un nouveau vendeur sans compte relié voyait Ma journée et Argent en attente (squelettes, « — », « ouvre Ventes une fois ») pour
// toujours : rien ne viendrait. La coque sait déjà quels comptes sont présents, site par site (src/CompteRelie.jsx `presentsDe`,
// la règle de src/compteRelie.js `comptesPresents`) : elle PUBLIE ici le seul fait utile aux écrans.
//   true      les QUATRE sites lus (Vinted, Leboncoin, Vestiaire, eBay) et aucun compte sur aucun ;
//   false     au moins un compte ;
//   undefined pas su (une lecture en cours ou ratée, mode exemple, hors ligne) — jamais « aucun » (§5 : pas su ≠ rien).
// Rien n'est lu ni écrit en base ici.
import React from 'react';

const PLATEFORMES = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
let etat;
const abonnes = new Set();

// `presents` : { liste, lues } (src/compteRelie.js `comptesPresents`), ou undefined.
export function aucunCompteDe(presents) {
  if (!presents || !Array.isArray(presents.liste) || !Array.isArray(presents.lues)) return undefined;
  if (presents.liste.length) return false;
  return PLATEFORMES.every((p) => presents.lues.includes(p)) ? true : undefined;
}

export function publierAucunCompte(v) {
  const n = v === true ? true : v === false ? false : undefined;
  if (n === etat) return;
  etat = n;
  setTimeout(() => { for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } }, 0);
}
export const aucunCompte = () => etat;
export function useAucunCompte() {
  return React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => etat, () => etat);
}
