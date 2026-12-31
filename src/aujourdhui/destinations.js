// (29 déc., revue Aujourd'hui) OÙ MÈNE UN CHIFFRE D'AUJOURD'HUI QUI COMPTE PLUSIEURS SITES. Les alias `cat_ventes`, `cat_msg`,
// `cat_annonces` imposent Vinted (src/App.jsx ONGLETS_DEPLACES : `cat_ventes` ⇒ Ventes · Vinted, dans l'espace Vinted) : un total de
// tous les sites ouvrait une liste réduite à Vinted, où le chiffre touché ne se retrouvait pas. Ici, les liens que la coque sait ouvrir
// (`vrm:aller`, `?tab=…&site=…`, src/App.jsx `goto`) — le même nombre que la liste ouverte. Règles pures, sans état.
const SITES = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];

// « Tout » et la vignette d'une vente d'un site inconnu : Ventes de TOUS les sites (`site=toutes`, gardé par `siteDeTache`).
export const LIEN_TOUTES_VENTES = '?' + new URLSearchParams({ tab: 'ventes', site: 'toutes' });

// « N offres sans réponse » : la vue « Offres » de Messages est celle de Vinted (Comptabilite.jsx `prendreVue('offressansreponse')`,
// hors fil « Tous »). Toutes les offres sont Vinted ⇒ `null` (le chemin d'avant : Messages · Vinted, vue Offres — le même nombre).
// Un seul autre site ⇒ Messages de CE site ; plusieurs sites ⇒ Messages de tous les sites (`?tab=messages`, défaut « Tous »).
export function lienOffresSansReponse(lignes) {
  const L = Array.isArray(lignes) ? lignes : [];
  const sites = [...new Set(L.map((l) => String((l && l.site) || '')).filter((s) => SITES.includes(s)))];
  if (!sites.length || (sites.length === 1 && sites[0] === 'vinted')) return null;
  return sites.length === 1 ? '?tab=messages&site=' + sites[0] : '?tab=messages';
}

// La case « Bénéfice » des indicateurs : l'écran qui montre LE MÊME bénéfice. Semaine ⇒ Ma semaine ; Jour ⇒ Ma semaine aussi (la ligne
// du jour y est, même règle) ; Mois ⇒ Argent, avec la période « mois » posée (le bloc bénéfice d'Argent reprend sinon la dernière choisie,
// trimestre ou année : `vrm_compta_periode_benef`, src/ecrans/Compta.jsx). Rend { tab, periodeArgent? }.
export const CLE_PERIODE_BENEF_ARGENT = 'vrm_compta_periode_benef';
export function destinationBenefice(p) {
  if (p === 'mois') return { tab: 'compta', periodeArgent: 'mois' };
  return { tab: 'semaine' };
}
export function ouvrirBenefice(p, onNav) {
  const d = destinationBenefice(p);
  if (d.periodeArgent) { try { localStorage.setItem(CLE_PERIODE_BENEF_ARGENT, d.periodeArgent); } catch (_) {} }
  if (typeof onNav === 'function') onNav(d.tab);
  return d;
}

export function allerLien(lien) {
  if (!lien) return false;
  try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: lien })); return true; } catch (_) { return false; }
}
