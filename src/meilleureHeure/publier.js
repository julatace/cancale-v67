// ── src/meilleureHeure/publier.js — les meilleures heures PAR COMPTE, calculées ici et publiées pour le panneau (23 déc., idée 2) ──
// Calcul : `meilleuresHeuresParCompte` (./meilleureHeure.js) sur les ventes PROUVÉES (`liveStats.venduLignes`, VENDU = date de
// la vente, jamais du versement), à l'heure de Paris. Trois états (§5) : undefined en cours · null pas su · { [uid]: résultat }.
// Publication : la ligne `vrm_heures_vente` du vendeur (`withOwner`), lue par l'extension sous « Programmer à … » de l'atelier
// (background.js `heuresVenteCarte`) — l'extension ne recalcule rien et ne lit rien chez Vinted. Écrite seulement quand le
// résultat CHANGE (signature), depuis l'écran « Republier » d'Annonces — jamais au démarrage. Ventes pas sues ⇒ rien écrit.
import React from 'react';
import { meilleuresHeuresParCompte, resumeHeures, signatureHeures, LIGNE_HEURES } from './meilleureHeure.js';

// `ls` : la carte des chiffres (`LiveStatsCarte`) — undefined/en attente ⇒ undefined ; pas sues ⇒ null.
export function lignesVenduDe(ls) {
  if (!ls || ls.venduEnAttente) return undefined;
  if (ls.venduPasSu) return null;
  return Array.isArray(ls.venduLignes) ? ls.venduLignes : undefined;
}

// dep : { base, headers(), owner(), withOwner(row) } — une écriture par changement, jamais au rendu.
export function useHeuresComptes(ls, dep) {
  const lignes = lignesVenduDe(ls);
  const heures = React.useMemo(() => (lignes === undefined ? undefined : lignes === null ? null : meilleuresHeuresParCompte(lignes)), [lignes]);
  React.useEffect(() => {
    if (!heures || !dep) return undefined;
    const owner = dep.owner && dep.owner();
    if (!owner) return undefined;
    const res = resumeHeures(heures);
    const sig = signatureHeures(res);
    const cle = 'vrm_heures_vente_sig:' + owner;
    let avant = null; try { avant = localStorage.getItem(cle); } catch (_) {}
    if (avant === sig) return undefined;
    let vivant = true;
    const t = setTimeout(async () => {
      try {
        const w = await fetch(`${dep.base}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...dep.headers(), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([dep.withOwner({ id: LIGNE_HEURES, data: res })]) });
        if (vivant && w.ok && dep.owner() === owner) { try { localStorage.setItem(cle, sig); } catch (_) {} }
      } catch (_) {}
    }, 1500);
    return () => { vivant = false; clearTimeout(t); };
  }, [heures, dep]);
  return heures;
}
