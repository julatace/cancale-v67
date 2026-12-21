// ── LES SITES QUI ENTRENT DANS L'ÉCRAN ACHATS (19 déc. soir, Julien) ─────────────────────────────────────────────────────────
// Achats = ce qu'il ACHÈTE pour revendre : chaque compte Vinted (Kops compris), Vestiaire Collective, Leboncoin. **eBay n'y entre pas** :
// ses achats vivent dans l'onglet eBay (src/ebayGestion.jsx `EbayAchats`, inchangé). Une seule règle, lue par les deux tableaux
// publiés (tuiles et nombres) et par le bloc « Annulés et retours » de Comptabilité (audit-achats-sans-ebay).
export const SITES_HORS_ACHATS = Object.freeze(['ebay']);
export const siteDansAchats = (site) => !SITES_HORS_ACHATS.includes(String(site || '').toLowerCase());
