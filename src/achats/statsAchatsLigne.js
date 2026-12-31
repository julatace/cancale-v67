// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES D'ACHATS — LA LIGNE PUBLIÉE (17 déc. 2026, budget-ventes)
//  Sortie telle quelle de src/achats/statsAchats.js, qui la réexporte (une seule règle, §11) : les noms (clé, signaux, périodes,
//  sites), la borne de la publication et la forme d'UNE ligne. L'app (le signal qui ouvre la feuille) et l'écran Achats (qui
//  écrit la publication, src/ecrans/Comptabilite.jsx) n'ont besoin que de ça : importés de statsAchats.js, ils emportaient les
//  calculs des statistiques (≈ 4 Ko compressés) à chaque ouverture de Ventes et de Ma journée. Module PUR.
// ════════════════════════════════════════════════════════════════════════════

export const CLE_STATS_ACHATS = 'vrm_achats_stats';
export const EVT_STATS_ACHATS = 'vrm:stats-achats';
export const EVT_OUVRIR_STATS_ACHATS = 'vrm:stats-achats-ouvrir';
// (15 déc., lot stats-achats-2 — Julien : « mois, année, tout ») + « Tout » : depuis le début de la publication (`depuis`, 24 mois).
export const PERIODES_ACHATS = Object.freeze(['j7', 'j30', 'm12', 'tout', 'jour', 'semaine', 'mois']);
// (15 déc., Julien : « mets les statistiques d'achat dans Ma journée ») Les périodes de MA JOURNÉE (le sélecteur Jour · Semaine ·
// Mois des indicateurs, src/natif/ecrans/IndicateursJournee.jsx) : aujourd'hui, la semaine du lundi, le mois du 1er — en cours,
// donc sans évolution (une période pas finie ne se compare pas à une période finie).
export const PERIODES_JOURNEE = Object.freeze(['jour', 'semaine', 'mois']);
export const SITES_ACHATS = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire', 'hors']);
// La publication remonte 24 mois : l'évolution de « 12 mois » compare aux 12 mois d'avant.
export const MOIS_PUBLIES = 24;

const str = (v) => String(v == null ? '' : v).trim();

// La borne basse de la publication : le 1er du mois, `MOIS_PUBLIES - 1` mois avant celui-ci (heure locale).
export function depuisPublication(maintenant = Date.now()) {
  const d = new Date(maintenant); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - (MOIS_PUBLIES - 1));
  return d.getTime();
}

// UNE ligne publiée (l'écran Achats l'écrit ; tout ce qui n'a pas la forme est refusé : null).
// `eur` : le coût en euros (nombre) ou null ; `devise` : 'EUR' par défaut quand un prix est là.
// (15 déc., coefficient) `marqueLue` : la marque vient du CHAMP marque de l'achat (Vinted `brand_title`, la fiche hors plateforme), pas
// du nom écrit dans son titre — seule une marque LUE sert au coefficient par marque ([7] = 1).
// (21 déc.) `articleSeul` : le coût connu est le prix de l'ANNONCE seul (ni reçu ni saisie : protection acheteur et port pas lus) —
// un minimum, jamais présenté comme complet ([8] = 1).
// (31 déc., stats-simples — Julien : « la valeur du stock que j'ai retiré, combien ça a coûté, combien arrive ») + `etat` : l'ÉTAPE de
// l'achat telle que l'écran Achats la range (`categorieAchat` sur `etapeAchat`, jamais une règle neuve) — 'r' en route · 'p' à retirer ·
// 'a' arrivé · 'y' payé pas encore parti · '' pas su (un autre site : son étape n'est pas lue ici) ; + `articles` : le nombre d'articles
// de CET achat (`nombreLot` : un lot de 5 = 5 ; sinon 1) — le coût d'un lot n'est JAMAIS divisé, il reste celui de l'achat ([9], [10]).
export const ETATS_ACHAT_LIGNE = Object.freeze({ route: 'r', retirer: 'p', arrive: 'a', paye: 'y' });
export function ligneStatsAchat({ t, site, compte = '', eur = null, devise = 'EUR', marque = '', annule = false, marqueLue = false, articleSeul = false, etat = '', articles = 1 } = {}) {
  const ts = Number(t);
  if (!Number.isFinite(ts) || ts <= 0 || !SITES_ACHATS.includes(site)) return null;
  const e = eur == null || eur === '' ? null : Number(eur);
  const c = e != null && Number.isFinite(e) && e >= 0 ? Math.round(e * 100) : null;
  const dev = str(devise).toUpperCase();
  const et = Object.values(ETATS_ACHAT_LIGNE).includes(etat) ? etat : '', na = Number.isInteger(Number(articles)) && Number(articles) >= 1 ? Math.min(999, Number(articles)) : 1;
  return [ts, site, str(compte).slice(0, 80), c, dev, str(marque).slice(0, 60), annule ? 1 : 0, marqueLue && str(marque) ? 1 : 0, articleSeul && c != null ? 1 : 0, et, na];
}
