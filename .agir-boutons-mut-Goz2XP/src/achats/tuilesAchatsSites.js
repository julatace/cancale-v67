// ── src/achats/tuilesAchatsSites.js — LES ACHATS DES AUTRES SITES DANS LA GRILLE D'ACHATS (4 déc. soir, A2 — règle 11) ─────
// « Vinted n'est pas la plateforme principale des autres vendeurs » : la vitrine d'Achats (src/natif/ecrans/AchatsVitrine.jsx)
// met les achats Leboncoin, eBay et Vestiaire dans la MÊME grille que Vinted, avec le même geste et une petite marque du site.
// Comme pour les nombres (src/achats/nombresAchatsSites.js) : chaque morceau qui LIT ses achats (src/achats/AchatsSite.jsx,
// src/ebayGestion.jsx `EbayAchats`) PUBLIE ici ses tuiles — rien n'est relu, rien n'est deviné, rien n'est écrit en base.
// Une tuile n'est JAMAIS rapprochée d'une autre : sa clé est « site:identifiant » (n° de transaction Leboncoin, id Vestiaire,
// itemId eBay) — deux achats au même titre restent deux tuiles (§5 « L'identité d'une paire »).
// Tuile : { cle, site, titre, photo, prix (texte), prixN (nombre|null), etat (texte), cat ('route' | 'autre'),
//   etat3 ('cours' | 'finalises' | 'annules' | 'retours' : la case d'Achats que SA lecture dit, 10 déc. ; absente ⇒ en cours), t (ms), href, flou,
//   compte (le NOM lu du compte acheteur, '' sinon), compteCle (« site:identifiant » posé par SA lecture — le filtre Comptes, 5 déc.) }.
import React from 'react';
import { siteDansAchats } from './sitesAchats.js';   // (19 déc. soir) eBay n'entre pas dans Achats

const parts = new Map();   // `${site}|${source}` → tuiles[]
const abonnes = new Set();
let version = 0;
const prevenir = () => { version += 1; for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const sig = (l) => (l || []).map((t) => [t.cle, t.etat, t.etat3 || '', t.prix, t.photo, t.cat, t.flou ? 1 : 0, t.compteCle || '', t.compte || ''].join('~')).join('|');

// `tuiles` null ⇒ ce morceau ne montre rien (pas lu, en cours, démonté) : ses tuiles s'en vont.
export function publierTuilesSite(site, source, tuiles) {
  const k = site + '|' + (source || '');
  if (!Array.isArray(tuiles)) { if (parts.delete(k)) prevenir(); return; }
  const l = tuiles.filter((t) => t && t.cle).map((t) => ({ ...t, site, cle: site + ':' + t.cle }));
  if (parts.has(k) && sig(parts.get(k)) === sig(l)) return;
  parts.set(k, l); setTimeout(prevenir, 0);   // publié pendant un rendu : prévenu APRÈS (jamais un setState dans un autre rendu)
}

export function tuilesSites() { const out = []; const vus = new Set(); for (const l of parts.values()) for (const t of l) { if (vus.has(t.cle) || !siteDansAchats(t.site)) continue; vus.add(t.cle); out.push(t); } return out; }

export function useTuilesSites() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { abonnes.add(maj); if (version) maj(); return () => { abonnes.delete(maj); }; }, []);
  return tuilesSites();
}

// Pour les bancs : repartir de rien.
export function viderTuilesSites() { parts.clear(); prevenir(); }
