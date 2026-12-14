// ── src/guideVentesEmailEtat.js — l'état « e-mail reçu » de chaque site, PUR (10 déc.) ──────────────────────────────────
// Lu par le guide « Recevoir tes ventes par e-mail » (src/GuideVentesEmail.jsx) ; exécuté par scripts/audit-ventes-email-sites.cjs.
import { SITES_EMAIL } from '../api/_lib/ventes-email-sites.js';

// Le motif d'expéditeur de chaque site, pour le journal de réception (repli quand `email_sites_vus` ne le dit pas encore).
export const MOTIF_JOURNAL = Object.freeze({
  vestiaire: 'or=(data->>from.ilike.*vestiairecollective*)',
  leboncoin: 'or=(data->>from.ilike.*leboncoin.fr*,data->>from.ilike.*_at_leboncoin_fr_*)',
  ebay: 'or=(data->>from.ilike.*@ebay.*,data->>from.ilike.*.ebay.*,data->>from.ilike.*_at_ebay_*)',
});
// Ce que l'on recopie dans les règles : le mot de l'expéditeur.
export const MOT_REGLE = Object.freeze({ vestiaire: 'vestiairecollective', leboncoin: 'leboncoin', ebay: 'ebay' });
export const FILTRE_GMAIL = 'from:(vestiairecollective.com OR leboncoin.fr OR ebay.fr OR ebay.com)';
export const CLE_PROPOSE = 'vrm_guide_ventes_email_propose';

// L'ÉTAT de chaque site : { [site]: ms du 1er e-mail | 0 (aucun) | null (pas su) } ; `undefined` pendant la lecture.
// Pur : `lire(requete)` rend un tableau ou null.
export async function etatSitesEmail(lire) {
  const out = {};
  let marque = null;
  try { const r = await lire('id=eq.email_sites_vus&select=v:data->vestiaire,l:data->leboncoin,e:data->ebay'); marque = Array.isArray(r) ? (r[0] || {}) : null; } catch (_) { marque = null; }
  const parSite = { vestiaire: 'v', leboncoin: 'l', ebay: 'e' };
  await Promise.all(SITES_EMAIL.map(async (s) => {
    const m = marque && marque[parSite[s]];
    const t = m && Date.parse(String(m.premier || ''));
    if (Number.isFinite(t) && t > 0) { out[s] = t; return; }
    try {
      const r = await lire(`id=like.email_reception_*&${MOTIF_JOURNAL[s]}&select=at:data->>receivedAt&order=data->>receivedAt.asc&limit=1`);
      if (!Array.isArray(r)) { out[s] = null; return; }
      const a = r[0] ? Date.parse(String(r[0].at || '')) : NaN;
      out[s] = Number.isFinite(a) && a > 0 ? a : (marque === null ? null : 0);
    } catch (_) { out[s] = null; }
  }));
  return out;
}
