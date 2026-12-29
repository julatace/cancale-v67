// ── src/FactureAcheteur.jsx — « Envoyer la facture à l'acheteur » à côté de CHAQUE vente (29 nov., lot factures-acheteur) ──
// Chargé à la demande par Ventes (colonne « Facture » du tableau, rangée du téléphone, fiche de la vente). Une VUE : la
// règle est src/facturePro/envoiAcheteur.js, la preuve de l'acheteur src/facturePro/rattachement.js, l'émission et le
// numéro le serveur. `ligne` : la forme de VentesToutes (src/App.jsx) — `site`, `id` (le n° de SA plateforme), `compteCle`,
// `compte`, `titre`, `conv`, `brut` (la vente lue). L'identité est TOUJOURS le n° de la plateforme, jamais le titre (§5).
import React from 'react';
import { FactureCellule } from './FacturePro.jsx';
import { FactureAutreCellule } from './FactureAutres.jsx';

export function CelluleFactureVente({ ligne, deps, forme = 'cellule' }) {
  const l = ligne;
  if (!l || !l.id || !deps) return null;
  if (l.site === 'vinted') {
    const uid = String(l.compteCle || '').replace(/^vinted:/, '');
    return <FactureCellule deps={deps} forme={forme} vente={{ tx: String(l.id), uid: uid || undefined, compte: l.compte || '', titre: l.titre || '', conv: l.conv || '', etatVinted: l.etatVinted || null, venteLe: l.t != null ? new Date(l.t).toISOString() : '' }}/>;
  }
  if ((l.site === 'leboncoin' || l.site === 'ebay' || l.site === 'vestiaire') && l.brut) return <FactureAutreCellule plateforme={l.site} vente={l.brut} deps={deps}/>;
  return null;
}
export default CelluleFactureVente;
