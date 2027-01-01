// ═══════════════════════════════════════════════════════════════════════════
// LES LIGNES DU RELEVÉ, LUES POUR LES STATISTIQUES (23 déc. 2026, lot argent-analyses)
// ═══════════════════════════════════════════════════════════════════════════
// Déplacé TEL QUEL de src/ecrans/Stats.jsx (`useReleveStats`, `lireStatsStock`) : Statistiques et Argent › Analyses
// (src/argent/AnalysesArgent.jsx) lisent les MÊMES lignes, par la MÊME lecture — jamais deux copies (CLAUDE.md §5, §11).
// Le relevé de Ventes (`vrm_stats_ventes`), le stock publié par Annonces (`vrm_stats_stock`), le bénéfice par jour
// (`vrm_benefice_jours`), les transactions et annonces reliées (`lireExtrasRepartition`) et les dates de mise en ligne de
// Leboncoin et Vestiaire (`lireAutresSitesStats`) ; les lignes par la règle unique `lignesDuReleve` (src/lignesReleve.js).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { AUTH, load, lireReleveVentes, lireBeneficeJours, lireExtrasRepartition, clesVenteStats, datePremiereMiseEnLigneMs } from '../App.jsx';
import { lignesDuReleve } from '../lignesReleve.js';
import { useTableTailles, nommerTailles } from '../famillesTailleLecture.js';
import { lireAutresSitesStats } from '../lectureAutresSites.js';

// (29 déc., revue argent n° 11) LES AUTRES SITES, LUS UNE FOIS : `useReleveStats` est monté par plusieurs cartes (et remonté à chaque
// mois choisi) ; chaque montage relançait 4 lectures et refaisait les cartes de dates. Même vendeur et moins de 60 s ⇒ la MÊME
// promesse ; la valeur lue sert tout de suite au remontage (aucun « en cours » qui clignote). Une lecture ratée ne se garde pas.
const AUTRES_TTL_MS = 60 * 1000;
let _autres = null;
const quiAutres = () => (AUTH && AUTH.user && AUTH.user.id) || '';
const autresFrais = () => (_autres && _autres.qui === quiAutres() && Date.now() - _autres.at < AUTRES_TTL_MS ? _autres : null);
const lireAutresMemo = () => {
  const m = autresFrais(); if (m) return m.p;
  const e = { qui: quiAutres(), at: Date.now(), p: null, v: undefined };
  e.p = lireAutresSitesStats().then((x) => { e.v = x; return x; }, (err) => { if (_autres === e) _autres = null; throw err; });
  _autres = e; return e.p;
};
export const lireStatsStock = () => { try { const v = load('vrm_stats_stock', null); return v && v.dort && typeof v.dort === 'object' ? v : null; } catch (_) { return null; } };

export function useReleveStats() {
  const [releve, setReleve] = React.useState(lireReleveVentes);
  const [stock, setStock] = React.useState(lireStatsStock);
  const [benef, setBenef] = React.useState(lireBeneficeJours);
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vrm_stats_ventes') setReleve(lireReleveVentes()); if (k === 'vrm_stats_stock') setStock(lireStatsStock()); if (k === 'vrm_benefice_jours') setBenef(lireBeneficeJours()); };
    window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f);
  }, []);
  const [extras, setExtras] = React.useState(undefined);
  React.useEffect(() => { let mort = false; lireExtrasRepartition().then((x) => { if (!mort) setExtras(x); }).catch(() => { if (!mort) setExtras({ txn: null, items: null, dates: null }); }); return () => { mort = true; }; }, []);
  // (4 déc., lot parite-app) Les dates de mise en ligne de Leboncoin et Vestiaire (par l'identifiant que la vente porte,
  // src/delaisSites.js) et le nombre d'annonces en ligne prouvé de chaque site. `undefined` en cours · objet lu.
  const [autres, setAutres] = React.useState(() => { const m = autresFrais(); return m ? m.v : undefined; });
  React.useEffect(() => { let mort = false; lireAutresMemo().then((x) => { if (!mort) setAutres(x); }, () => { if (!mort) setAutres({ dates: { lbc: null, vc: null }, enLigne: { Leboncoin: null, Vestiaire: null } }); }); return () => { mort = true; }; }, []);
  // (9 déc., lot ebay-chiffres) La règle vit dans src/lignesReleve.js (pure) : « Ce qui part vite sur eBay » la lit aussi.
  const brutes = React.useMemo(() => lignesDuReleve(releve, extras, autres, { clesVenteStats, dateMiseEnLigneMs: datePremiereMiseEnLigneMs }), [releve, extras, autres]);
  // (31 déc., Julien : « adapte s'il y a des livres ou des vêtements ») une taille dit sa famille dès que le vendeur en a plusieurs.
  const tableT = useTableTailles(brutes);
  const lignes = React.useMemo(() => nommerTailles(brutes, tableT), [brutes, tableT]);
  return { releve, stock, benef, extras, lignes, brutes, autres };
}
