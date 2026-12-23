// L'IDENTITÉ du compte d'une vente, par site (22 déc.) — une règle pure, sans texte ni traduction, pour qu'elle soit
// importée TELLE QUELLE par l'app (src/plateformes.js la ré-exporte) et par le serveur (api/_lib/ventes-regle.js) :
// un seul propriétaire, jamais une recopie.
export const idLbc = (v) => String(v == null ? '' : v).trim().replace(/^lbc-account:/i, '');
export function identiteCompteVente(site, vente) {
  const v = vente || {};
  if (site === 'vinted') { const u = v._acc && v._acc.vinted_user_id != null ? String(v._acc.vinted_user_id) : (v.accountId != null ? String(v.accountId) : ''); return u; }
  if (site === 'leboncoin') return idLbc(v.account);
  if (site === 'ebay') return v._compte ? String(v._compte) : (v.orderId || v.id ? 'principal' : '');
  if (site === 'vestiaire') return v.compte != null && /^[\w-]{1,40}$/.test(String(v.compte)) ? String(v.compte) : '';
  return '';
}
