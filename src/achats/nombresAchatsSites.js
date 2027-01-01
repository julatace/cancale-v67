// ── src/achats/nombresAchatsSites.js — combien d'achats chaque site MONTRE dans l'onglet Achats (25 nov., filtre par plateforme)
// L'onglet Achats est fait de morceaux qui lisent chacun SES achats (Vinted : la liste de Comptabilite ; Leboncoin et
// Vestiaire : src/achats/AchatsSite.jsx ; eBay : EbayAchats, un par compte). « Un écran publie, les autres consomment » (§5) :
// chaque morceau publie ICI le nombre de SA liste (un nombre lu, jamais deviné ; `null` = pas su ⇒ aucune entrée), et le filtre
// de l'onglet (src/filtrePlateforme.js `optionsPlateformes`) les lit. Mémoire de la page seulement : rien n'est écrit.
import React from 'react';
import { siteDansAchats } from './sitesAchats.js';   // (19 déc. soir) eBay n'entre pas dans Achats

const OUTILS_LECTEURS = new Set(['kops']);
const parts = new Map();   // `${site}|${source}` → n (nombre fini ≥ 0)
const abonnes = new Set();
let version = 0;
const prevenir = () => { version += 1; for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };

// (3 déc., lot gestes-partout) `o.pasLu` : la lecture de ce morceau a RATÉ (« rien lu » ne vaut pas « rien ») ⇒ son site
// s'affiche « — pas lu » dans le filtre, jamais 0. `null` sans `pasLu` = en cours / rien à dire ⇒ aucune entrée (comme avant).
const pasLus = new Set();   // `${site}|${source}`
export function publierAchatsSite(site, source, n, o = {}) {
  const k = site + '|' + (source || '');
  const v = Number.isFinite(n) && n >= 0 ? n : null;
  const pl = v == null && !!(o && o.pasLu);
  if (pl !== pasLus.has(k)) { if (pl) pasLus.add(k); else pasLus.delete(k); if (v == null) { parts.delete(k); prevenir(); return; } }
  if (v == null) { if (parts.delete(k)) prevenir(); return; }
  if (parts.get(k) === v) return;
  parts.set(k, v); prevenir();
}

// { toutes, vinted?, leboncoin?, ebay?, vestiaire? } — la forme de `nombresPlateformes` ; un site sans publication n'a pas d'entrée.
export function nombresAchats() {
  const out = { toutes: 0 };
  // (22 déc.) Kops LISENT des achats Vinted (déjà comptés sous Vinted) : leur tuile a son nombre, « Toutes » ne les recompte pas.
  for (const [k, n] of parts) { const s = k.split('|')[0]; if (!siteDansAchats(s)) continue; out[s] = (out[s] || 0) + n; if (!OUTILS_LECTEURS.has(s)) out.toutes += n; }
  return out;
}
// Les sites dont un morceau n'a pas pu lire, et qu'aucun autre morceau n'a comptés.
export function pasLusAchats() {
  const n = nombresAchats();
  return [...new Set([...pasLus].map((k) => k.split('|')[0]))].filter((s) => siteDansAchats(s) && !Number.isFinite(n[s]));
}

export function useNombresAchats() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); if (version) maj(); return () => { abonnes.delete(maj); }; }, []);
  return nombresAchats();
}
export function usePasLusAchats() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); if (version) maj(); return () => { abonnes.delete(maj); }; }, []);
  return pasLusAchats();
}

// ── (5 déc., A2 — la rangée Plateformes · Comptes d'Achats) LES COMPTES des achats VINTED, publiés par leur liste (les autres sites
// portent leur compte sur leurs tuiles, src/achats/tuilesAchatsSites.js). Une ligne : { site, compte (nom lu), compteCle
// (« vinted:{uid} », l'identité posée par SA lecture — jamais le nom, §5) }. `null` ⇒ rien de lu : aucune entrée.
const comptesParts = new Map();   // `${site}|${source}` → lignes[]
const sigC = (l) => l.map((x) => x.compteCle + '~' + x.compte).join('|');
export function publierComptesAchats(site, source, lignes) {
  const k = site + '|' + (source || '');
  if (!Array.isArray(lignes)) { if (comptesParts.delete(k)) prevenir(); return; }
  const l = lignes.filter((x) => x && typeof x.compte === 'string' && x.compte).map((x) => ({ site, compte: x.compte, compteCle: String(x.compteCle || '') }));
  if (comptesParts.has(k) && sigC(comptesParts.get(k)) === sigC(l)) return;
  comptesParts.set(k, l); prevenir();
}
export function lignesComptesAchats() { return [...comptesParts.values()].flat(); }
export function useLignesComptesAchats() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); if (version) maj(); return () => { abonnes.delete(maj); }; }, []);
  return lignesComptesAchats();
}

// ── (27 déc., chiffres — « En livraison 32 » sur l'onglet, « En route 31 » dans la bande juste dessous) LE PARTAGE DES ONGLETS
// (src/achats/ongletsAchats.js) publie ses nombres ; la bande de chiffres d'Achats les LIT au lieu de recompter. `null` : pas su.
let partage = null;
export function publierPartageAchats(n) {
  const v = n && Number.isFinite(n.route) && Number.isFinite(n.arrives) ? { route: n.route, arrives: n.arrives, retirer: Number.isFinite(n.retirer) ? n.retirer : null } : null;
  if ((partage && v && partage.route === v.route && partage.arrives === v.arrives && partage.retirer === v.retirer) || (!partage && !v)) return;
  partage = v; prevenir();
}
export function usePartageAchats() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); if (version) maj(); return () => { abonnes.delete(maj); }; }, []);
  return partage;
}

// Pour les bancs : repartir de rien.
export function viderNombresAchats() { parts.clear(); pasLus.clear(); comptesParts.clear(); partage = null; prevenir(); }
