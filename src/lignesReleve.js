// ═══════════════════════════════════════════════════════════════════════════
// LES LIGNES DU RELEVÉ DE VENTES (`vrm_stats_ventes`), une règle (9 déc., lot ebay-chiffres)
// ═══════════════════════════════════════════════════════════════════════════
// Déplacé TEL QUEL de src/ecrans/Stats.jsx (useReleveStats) : Statistiques et « Ce qui part vite sur eBay »
// (src/ebay/ChiffresEbay.jsx) lisent les MÊMES lignes — jamais deux copies d'une notion (CLAUDE.md §5, §11).
// Chaque vente du relevé → { plateforme, compte, id, ts, eur, achat, frais, titre, marque, taille, modele, marqueLue,
// modeleSur, enLigne } ; la date de mise en ligne de l'annonce est reliée par SA transaction (Vinted) ou par
// l'identifiant que la vente porte (Leboncoin, Vestiaire : src/delaisSites.js) — jamais par le titre.
// Pur : `clesVenteStats` et `dateMiseEnLigneMs` (App.jsx) arrivent en paramètres.
// ═══════════════════════════════════════════════════════════════════════════
import { modeleSur, eclaterReleveLots } from './ceQuiRapporte.js';
import { marqueLueReleve } from './marqueLue.js';

export function lignesDuReleve(releve, extras, autres, { clesVenteStats, dateMiseEnLigneMs }) {
  if (!releve) return null;
  const x = extras || {};
  const da = autres && autres.dates ? autres.dates : { lbc: null, vc: null };
  // (11 nov., lot ventes-lot) Une vente en lot : une ligne par article, à SA part du prix et avec
  // SON annonce (src/ceQuiRapporte.js `eclaterReleveLots`).
  return eclaterReleveLots(releve.l).map((r) => {
    const [plateforme, compte, id, ts, eur, achat, frais, titre] = r;
    const itemLot = typeof r[10] === 'string' && r[10] ? r[10] : null;
    const t = plateforme === 'Vinted' && x.txn && id ? x.txn[String(id)] : null;
    const it = itemLot ? (x.items ? x.items[itemLot] || null : null) : (t && t.item && x.items ? x.items[t.item] : null);
    if (plateforme === 'Leboncoin' || plateforme === 'Vestiaire') {
      const src = plateforme === 'Leboncoin' ? da.lbc : da.vc;
      const k = String(id || '');
      const t2 = titre || (src && src.titres[k]) || '';
      const mq2 = marqueLueReleve(r, null);
      return { plateforme, compte, id, ts, eur, achat, frais, titre: t2, ...clesVenteStats(t2, null), marque: mq2, marqueLue: mq2, modeleSur: modeleSur(mq2, t2), enLigne: src && Number.isFinite(src.dates[k]) ? src.dates[k] : null, numero: String(r[8] || ''), achatTs: null, verse: null };
    }
    // (19 déc., lot stats-vendeur) + ce que la ligne PORTE par identité, pour « Mes chiffres » (src/statsVendeur.js) : l'annonce
    // (`item`, par SA transaction), le pays et l'identifiant de l'acheteur LUS sur la transaction, les favoris LUS sur l'annonce,
    // le N° de la fiche. Rien n'est deviné : absent ⇒ '' / null.
    // (17 déc., stats-tous-sites) La marque d'une ligne = la marque LUE (Vinted : l'annonce reliée par SA transaction ;
    // eBay : [13], le champ « Marque » de SON annonce) — `marque` aussi : plus jamais devinée du titre (src/marqueLue.js).
    const mq = marqueLueReleve(r, it);
    return { plateforme, compte, id, ts, eur, achat, frais, titre, ...clesVenteStats(titre, !itemLot && !(it && it.size) && t && t.taille ? { ...(it || {}), size: t.taille } : it), marque: mq, marqueLue: mq, modeleSur: modeleSur(mq, titre), enLigne: it ? dateMiseEnLigneMs(it, x.dates || null, x.items || null) : null,
      cat: itemLot ? String((it && it.cat) || '') : String((t && t.cat) || (it && it.cat) || ''),   // (31 déc.) la catégorie LUE sur SA commande, sinon sur son annonce (src/famillesTaille.js)
      numero: String(r[8] || ''), item: itemLot || (t && t.item ? String(t.item) : ''), lot: !!itemLot,   // (24 déc., compta-restes) un article d'un lot : SA part du prix, jamais comparée à une offre
      pays: t && t.cc ? String(t.cc) : '', acheteur: t && t.acheteur ? String(t.acheteur) : '',
      favoris: it && it.favourites != null && Number.isFinite(Number(it.favourites)) ? Number(it.favourites) : null,
      // (24 déc., lot constats-decisions) la date de l'achat RELIÉ ([13]) et, pour Vinted SEULEMENT, la date de VERSEMENT lue ([9]) :
      // sur les autres lignes, [9] est la date de la vente (la règle du CA), jamais un versement.
      achatTs: Number.isFinite(Number(r[13])) && Number(r[13]) > 0 ? Number(r[13]) : null,
      verse: plateforme === 'Vinted' && r[9] && Number.isFinite(Date.parse(r[9])) ? Date.parse(r[9]) : null };
  });
}
