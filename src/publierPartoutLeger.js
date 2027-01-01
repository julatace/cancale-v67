// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
// Source : src/publierPartout.js (réexporté là-bas).
import { trOu } from './i18n/index.js';
const arr = (a) => (Array.isArray(a) ? a : []);
const cents = (n) => Math.round(n * 100) / 100;

// L'ordre d'envoi : les deux dépôts d'extension d'abord (ils ouvrent un onglet),
// le brouillon eBay ensuite (rien ne s'ouvre).
export const SITES_PARTOUT = Object.freeze(['leboncoin', 'vestiaire', 'ebay']);
export const NOM_PARTOUT = Object.freeze({ leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' });
// La limite de titre de chaque site (Leboncoin 50, eBay 80 ; Vestiaire : le titre
// que l'extension compose, `lbcTitre(…, 80)`).
export const TITRE_MAX_PARTOUT = Object.freeze({ leboncoin: 50, vestiaire: 80, ebay: 80 });
// Le prix se règle-t-il par site ? Vestiaire : non (la voie part du prix Vinted).
export const PRIX_REGLABLE = Object.freeze({ leboncoin: true, vestiaire: false, ebay: true });

// ── LE PRIX PAR SITE ───────────────────────────────────────────────────────
// Réglage rangé dans `vrm_partout_prix` (SYNC_KEYS) : { [site]: { mode, valeur } }.
//   mode : 'egal' (le prix Vinted — le défaut) · 'eur' (± euros) · 'pct' (± %).
//   valeur : un nombre, négatif pour baisser. Rien de lisible ⇒ 'egal'.
export const CLE_PRIX_PARTOUT = 'vrm_partout_prix';
export const MODES_PRIX = Object.freeze(['egal', 'eur', 'pct']);
export function reglagePrix(brut) {
  const b = brut && typeof brut === 'object' ? brut : {};
  const out = {};
  for (const site of SITES_PARTOUT) {
    const r = b[site] && typeof b[site] === 'object' ? b[site] : {};
    const mode = PRIX_REGLABLE[site] && MODES_PRIX.includes(r.mode) ? r.mode : 'egal';
    const v = Number(String(r.valeur == null ? '' : r.valeur).replace(',', '.'));
    const valeur = mode === 'egal' || !Number.isFinite(v) ? 0 : (mode === 'pct' ? Math.max(-90, Math.min(200, v)) : Math.max(-99999, Math.min(99999, v)));
    out[site] = { mode: valeur === 0 ? 'egal' : mode, valeur };
  }
  return out;
}
// Le prix qui part sur ce site. null = pas su (prix Vinted pas lu) ou impossible
// (≤ 0 après l'ajustement) — jamais un prix deviné.
export function prixPourSite(prixVinted, r) {
  const p = Number(prixVinted);
  if (!Number.isFinite(p) || p <= 0) return null;
  const x = r && typeof r === 'object' ? r : { mode: 'egal' };
  let n = p;
  if (x.mode === 'eur') n = p + Number(x.valeur || 0);
  else if (x.mode === 'pct') n = p * (1 + Number(x.valeur || 0) / 100);
  n = cents(n);
  return n > 0 ? n : null;
}

// ── LES PASTILLES « AUSSI SUR » DE L'ANNONCE VINTED ────────────────────────
// Les sites où CE N° est en ligne, prouvé par identité : `lbc` (posée et encore
// en vente, `lbcAussi`), `ebay` (SKU), `vestiaire` (N° donné au produit, lien
// posé ou référence relue). Rien de su ⇒ aucune pastille (jamais une fausse).
export function aussiSur({ lbc = false, ebay = false, vestiaire = false } = {}) {
  return ['leboncoin', 'ebay', 'vestiaire'].filter((s) => (s === 'leboncoin' ? lbc : s === 'ebay' ? ebay : vestiaire) === true);
}
export const texteAussiSur = (l) => {
  const x = arr(l).map((s) => NOM_PARTOUT[s] || s);
  return x.length ? trOu('rnum.aussiSur', 'aussi sur {sites}', { sites: x.join(' · ') }) : '';
};
