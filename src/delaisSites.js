// ═══════════════════════════════════════════════════════════════════════════
// LEBONCOIN ET VESTIAIRE DANS STATISTIQUES : TEMPS POUR VENDRE, TAUX DE VENTE, CE QUI PART VITE
// (4 déc. 2026, lot parite-app — docs/passation/2026-12-04-parite-app.md)
// ═══════════════════════════════════════════════════════════════════════════
// CLAUDE.md §2.11 : l'article est central, chaque site montre les mêmes informations. Jusqu'ici Statistiques disait
// « — · pas sur ce site » pour Leboncoin et Vestiaire ; les dates de mise en ligne sont pourtant LUES :
//   · Leboncoin : `lbc_listings.items[itemId].publieeLe` (`first_publication_date` lu par l'extension) ;
//   · Vestiaire : `vc_listings.items[productId].misEnLigne` (`listingDate`, EXACTE) — JAMAIS `vueDepuis` (la 1re fois
//     que l'extension a vu l'article : une borne basse, src/dateMiseVc.js) : un délai calculé dessus serait faux.
// ⚠️ L'IDENTITÉ (§5) : une vente rejoint SON annonce par l'identifiant que la vente PORTE (Leboncoin `itemId` du détail de
//    transaction ; Vestiaire `productId`) — jamais par le titre. Sans identifiant, ou annonce pas relevée, ou date
//    illisible ⇒ la vente reste « pas datée » ET comptée (la couverture « N ventes datées sur M » le dit).
// ⚠️ « Pas su » ne vaut pas 0 : une source pas lue ⇒ `null` (l'écran dit « — » et pourquoi), jamais une liste vide.
// ⚠️ Taux de vente = la règle de Vinted (`tauxVenteMois` : vendues ÷ (vendues + en ligne)) ; le nombre EN LIGNE ne compte
//    que s'il est PROUVÉ : Leboncoin, toutes les annonces « en ligne » par la règle partagée (`bilanEnLigneLbc`, lecture
//    complète de moins de 24 h) — une seule « à confirmer » ⇒ `null` ; Vestiaire, `vc_listings` lu il y a moins de 24 h
//    et aucun article « à confirmer ».
// Module PUR : src/ecrans/Stats.jsx l'emploie, scripts/audit-parite-stats.cjs l'EXÉCUTE.
// ═══════════════════════════════════════════════════════════════════════════
import { delaisPar, tauxVenteMois } from './statsVentes.js';
import { classerSansConclureTropVite, SEUIL_CONCLUSION } from './vendrePlus.js';
import { bilanEnLigneLbc, lectureCompleteLbc } from './enLigneLbc.js';
import { dateEnLigneVc } from './dateMiseVc.js';

export const SITES_PARITE = Object.freeze(['Leboncoin', 'Vestiaire']);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const valeurs = (v) => (Array.isArray(v) ? v : objet(v) ? Object.values(v) : []);
const str = (v) => String(v == null ? '' : v).trim();
const msIso = (v) => { const t = Date.parse(str(v)); return Number.isFinite(t) && t > 0 ? t : null; };

// La date de mise en ligne de l'annonce de CHAQUE vente, par identité.
//   lbcVentes : `lbc_ventes.data.ventes` (objet ou liste) · null (pas lu) ; lbcItems : `lbc_listings.items` · null ;
//   vcVentes  : `vc_ventes.data.ventes` ({ [id]: v }) · null ;               vcItems  : `vc_listings.items` · null.
// Rend { lbc, vc } — chacun `null` (pas su) ou { dates: { ['lbc:'+tx | 'vestiaire:'+id]: ms }, titres: { … } }.
export function datesMiseAutres({ lbcVentes, lbcItems, vcVentes, vcItems } = {}) {
  const out = { lbc: null, vc: null };
  if (lbcVentes != null && objet(lbcItems)) {
    const dates = {}, titres = {};
    for (const v of valeurs(lbcVentes)) {
      if (!v || v.isSeller !== true || !str(v.txId)) continue;
      const k = 'lbc:' + str(v.txId);
      if (str(v.title)) titres[k] = str(v.title);
      const id = str(v.itemId);
      const ad = id ? lbcItems[id] : null;
      const t = ad && typeof ad === 'object' ? msIso(ad.publieeLe) : null;
      if (t != null) dates[k] = t;
    }
    out.lbc = { dates, titres };
  }
  if (vcVentes != null && objet(vcItems)) {
    const dates = {}, titres = {};
    for (const [id, v] of Object.entries(objet(vcVentes) || {})) {
      if (!v || typeof v !== 'object') continue;
      const k = 'vestiaire:' + str(id);
      const pid = str(v.productId);
      const it = pid ? vcItems[pid] : null;
      const titre = str(v.titre) || (it && str(it.titre)) || '';
      if (titre) titres[k] = titre;
      const d = it && typeof it === 'object' ? dateEnLigneVc(it) : null;
      if (d && d.exacte) dates[k] = d.t;   // une borne basse (`vueDepuis`) n'est JAMAIS une date de mise en ligne
    }
    out.vc = { dates, titres };
  }
  return out;
}

// Le nombre d'annonces EN LIGNE aujourd'hui, prouvé, par site (`null` = pas su).
//   lbc : { items, lectures, enVente(ad) } (la règle `<lbc-en-vente-regle>` de l'app) · null ;
//   vc  : { lst: { items, capturedAt }, vendus: Set(productId), etat(it, vendue, capturedAt) } · null.
export function enLigneAutres({ lbc = null, vc = null, maintenant = Date.now() } = {}) {
  let nLbc = null, nVc = null;
  if (lbc && objet(lbc.items) && typeof lbc.enVente === 'function') {
    const b = bilanEnLigneLbc(lbc.items, { enVente: lbc.enVente, lectures: lbc.lectures || null, maintenant });
    // (17 déc., sites-suite #2180, repris le 24 déc. — §5 « rien lu ≠ rien ») Aucune annonce ET aucune lecture COMPLÈTE de « Mes
    // annonces » d'aucun compte : la liste n'a jamais été lue (ligne absente = `items` vide) ⇒ pas su, jamais « 0 en ligne ».
    const lues = Object.keys(lbc.lectures && typeof lbc.lectures === 'object' ? lbc.lectures : {}).some((k) => lectureCompleteLbc(lbc.lectures, k));
    nLbc = b.aConfirmer.length || (!b.enLigne.length && !b.sorties.length && !lues) ? null : b.enLigne.length;
  }
  if (vc && vc.lst && objet(vc.lst.items) && typeof vc.etat === 'function') {
    const lu = msIso(vc.lst.capturedAt);
    if (lu != null && maintenant - lu <= 24 * 3600e3) {
      let n = 0, doute = false;
      for (const [id, it] of Object.entries(vc.lst.items)) {
        if (!objet(it)) continue;
        const e = vc.etat(it, !!(vc.vendus && vc.vendus.has(String(id))), vc.lst.capturedAt);
        if (e === 'en-ligne') n += 1; else if (e === 'a-confirmer') doute = true;
      }
      nVc = doute ? null : n;
    }
  }
  return { Leboncoin: nLbc, Vestiaire: nVc };
}

// Le bilan d'UN site sur les lignes de la période (`lignes` : celles de Statistiques, `enLigne` posé par vente) :
//   delai : { n, nDelai, mediane } (n = ventes du site, nDelai = celles datées) · null si la date n'est pas lue (`datesLues` faux) ;
//   taux  : % (vendues ÷ (vendues + en ligne)) · null (en ligne pas su, ou rien ni vendu ni en ligne) ;
//   vite  : `classerSansConclureTropVite` par modèle (5 ventes datées au moins pour classer) · null.
export function bilanSite(lignes, site, { datesLues = true, enLigne = null, cle = (l) => l.modele, min = SEUIL_CONCLUSION, max = 3 } = {}) {
  if (!Array.isArray(lignes)) return null;
  const L = lignes.filter((l) => l && l.plateforme === site && Number.isFinite(Number(l.ts)));
  const n = L.length;
  if (!datesLues) return { site, n, delai: null, taux: enLigne != null ? tauxVenteMois(n, enLigne) : null, enLigne, vite: null };
  const D = delaisPar(L, cle);
  return {
    site, n, enLigne,
    delai: { n: D.n, nDelai: D.nDelai, mediane: D.mediane },
    taux: enLigne != null ? tauxVenteMois(n, enLigne) : null,
    vite: classerSansConclureTropVite(D, min, max),
  };
}
