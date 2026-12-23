// ══════════════════════════════════════════════════════════════════════════════
//  LA GARDE, CÔTÉ COQUE (11 déc., lot coherence-donnees)
//  La coque a déjà calculé ce que Ma journée, le widget et la carte du logo
//  affichent (`liveStatsVus`, la publication des colis, les fiches N°, ses ventes
//  Vinted lues). Avant que ces chiffres soient pris pour vrais, la garde confronte
//  (src/coherence/invariants.js) et range le résultat dans le journal de l'appareil
//  (src/coherence/journal.js) : la ligne « à vérifier » de chaque écran le lit.
//  `entreesCoque` est PURE (l'audit l'exécute) ; le hook ne fait que l'appeler.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { verifier, ventesAEnvoyerParEtat } from './invariants.js';
import { noterJournal } from './journal.js';
import { totauxComparables, deposerTotal, suivreTotaux } from './totaux.js';

// `c` : { stats (liveStatsVus), ventes (commandes Vinted lues, `_acc`), classer
// (classifyOrderStatus), colisPub (`vrm_colis_aposter`), colisAffiche (le nombre
// montré, `aExpedierPourCarte(..).n`), cochees (`vinted_ship_done`), fiches
// (`vinted_annonce_numeros`), comptes (uids de SES comptes Vinted, null = pas lus),
// exclus (comptes hors totaux), totaux (`totauxComparables()`), maintenant }.
export function entreesCoque(c = {}) {
  const e = {};
  const s = c.stats && typeof c.stats === 'object' ? c.stats : null;
  const lignes = s && !s.venduPasSu && Array.isArray(s.venduLignes) ? s.venduLignes : null;
  if (lignes) {
    const ident = lignes.map((l) => `${l.plateforme}:${l.tx || ''}`).filter((k) => !/:$/.test(k));
    e.doublon = { ids: ident };
    e['compte-exclu'] = { lignes: lignes.filter((l) => l.plateforme === 'Vinted').map((l) => ({ tx: `${l.plateforme}:${l.tx}`, uid: l.uid })), exclus: c.exclus || null };
    e['montant-illisible'] = { montants: lignes.map((l) => ({ id: `${l.plateforme}:${l.tx || ''}`, prix: l.eur })) };
    e['dates-impossibles'] = { lignes: lignes.map((l) => ({ id: `${l.plateforme}:${l.tx || ''}`, tsVente: l.ts })), maintenant: c.maintenant };
  }
  if (Array.isArray(c.ventes) && typeof c.classer === 'function') {
    e['etat-contredit'] = { ventes: c.ventes, classer: c.classer };
    // Une vente Vinted comptée dans les ventes ET les achats du même compte (une ligne d'achats qui porte des ventes).
    if (Array.isArray(c.achats)) {
      const tx = (o) => (o && (o.transaction_id != null ? o.transaction_id : o.id));
      e['achat-vente'] = { ventes: c.ventes.map((o) => ({ tx: tx(o), compte: o && o._acc && o._acc.vinted_user_id })), achats: c.achats.map((o) => ({ tx: tx(o), compte: o && o._acc && o._acc.vinted_user_id })) };
    }
  }
  if (c.colisPub && typeof c.colisPub === 'object') {
    const candidates = Array.isArray(c.ventes) ? ventesAEnvoyerParEtat(c.ventes.filter((o) => !(c.exclus && o && o._acc && c.exclus.has && c.exclus.has(String(o._acc.vinted_user_id)))), c.cochees ? Object.keys(c.cochees) : null) : null;
    e['a-envoyer'] = { affiche: c.colisAffiche, publication: c.colisPub, candidates };
  }
  if (c.fiches && Array.isArray(c.comptes) && c.comptes.length) e['fiche-hors-comptes'] = { fiches: c.fiches, comptes: c.comptes };
  if (c.totaux && typeof c.totaux === 'object' && Object.keys(c.totaux).length >= 2) e.totaux = { sources: c.totaux };
  return e;
}

export function useCoherence(c, deps) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => suivreTotaux(() => setTick((t) => t + 1)), []);
  React.useEffect(() => {
    const id = setTimeout(() => {
      try {
        const s = c && c.stats;
        // La coque dépose SON total (Ma journée, widget) : complet seulement si toutes ses sources sont lues.
        if (s && Array.isArray(s.venduLignes)) deposerTotal('journee', { lignes: s.venduLignes, complet: !s.venduPasSu && !s.venduEnAttente && !(Array.isArray(s.venduManque) && s.venduManque.length) });
        noterJournal(verifier(entreesCoque({ ...c, totaux: totauxComparables() })));
      } catch (_) { /* la garde ne casse jamais l'écran */ }
    }, 400);
    return () => clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
}
