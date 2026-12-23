// ═══════════════════════════════════════════════════════════════════════════
// LES LECTURES DE LEBONCOIN ET VESTIAIRE POUR LES DÉLAIS (déplacé TEL QUEL de src/ecrans/Stats.jsx le 15 déc.,
// lot vitesse-par-site) : Statistiques (temps pour vendre, taux de vente) et la vitesse de vente par site
// (src/VitesseSites.jsx : fiche, « Publier ailleurs », Argent) lisent les MÊMES dates — une lecture, une règle.
// ═══════════════════════════════════════════════════════════════════════════
import { datesMiseAutres, enLigneAutres } from './delaisSites.js';
import { vcVenteAnnulee, etatAnnonceVcBrut } from '../api/_lib/vestiaire-regle.js';
import { lbcListingsSession, lireBaseRelue, annonceLbcEnVente, annoncesLbcVendues, SUPABASE_URL } from './App.jsx';

// (4 déc., lot parite-app) LEBONCOIN ET VESTIAIRE : les lectures des dates de mise en ligne et du nombre en ligne.
// Projetées (§4.4) ; une lecture ratée ⇒ `null` pour CE site (pas su), jamais une liste vide.
export async function lireAutresSitesStats() {
  const ligne = (u) => lireBaseRelue(u).then((r) => (Array.isArray(r) ? (r[0] || {}) : null), () => null);
  const [ls, lv, vl, vv] = await Promise.all([
    lbcListingsSession().catch(() => null),
    ligne(`${SUPABASE_URL}/rest/v1/app_data?id=eq.lbc_ventes&select=ventes:data->ventes`),
    ligne(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,cap:data->>capturedAt`),
    ligne(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_ventes&select=ventes:data->ventes`),
  ]);
  const lbcItems = ls && ls.items ? ls.items : null;
  const lbcVentes = lv ? (lv.ventes || {}) : null;
  const vcItems = vl ? (vl.items || {}) : null;
  const vcVentes = vv ? (vv.ventes || {}) : null;
  const dates = datesMiseAutres({ lbcVentes, lbcItems, vcVentes, vcItems });
  const vendusLbc = lbcVentes ? annoncesLbcVendues(lbcVentes) : null;
  const vendusVc = vcVentes ? new Set(Object.values(vcVentes).filter((v) => v && v.productId && !vcVenteAnnulee(v)).map((v) => String(v.productId))) : null;
  const enLigne = enLigneAutres({
    lbc: lbcItems && vendusLbc ? { items: lbcItems, lectures: ls.lectures || null, enVente: (ad) => annonceLbcEnVente(ad, vendusLbc) } : null,
    vc: vl && vendusVc ? { lst: { items: vcItems, capturedAt: vl.cap || '' }, vendus: vendusVc, etat: etatAnnonceVcBrut } : null,
  });
  return { dates, enLigne };
}
