// ════════════════════════════════════════════════════════════════════════════
//  L'APP PUBLIE LA LIGNE `vrm_gestion`, ET REPREND CE QUE LE PANNEAU A POSÉ (26 déc., ro-gestion)
//  Appelé par l'écran Ventes quand SES lignes sont complètes (les mêmes gardes que `vinted_urssaf_mois`). Une écriture au plus toutes les
//  10 minutes, seulement si le contenu a changé : une ligne à part, jamais `main`.
// ════════════════════════════════════════════════════════════════════════════
import { jourVente } from '../ventesJours.js';
import { publicationMois, statsPubliees, LIGNE_GESTION } from './publication.js';
import { articlesDuVendu } from '../graphes/calculs.js';
import { lignesDuReleve } from '../lignesReleve.js';
import { fabriqueFamDe, lireTableFamilles } from '../categoriesLecture.js';
import { CLE_CATEGORIES_MAIN } from '../statsCategories.js';
import { statsPointsRelais } from '../statsPointsRelais.js';
import { reunirPubTransp } from '../statsTransporteurs.js';
import { statsTransporteurs, delai } from '../statsTransporteurs.js';
import { beneficeReleve } from '../vraiBenefice.js';
import { publicationCoupDoeil } from '../coupDoeil.js';
import { CLE_STATS_ACHATS } from '../achats/statsAchatsLigne.js';

const CLE_ENVOI = 'vrm_gestion_envoi';
const PAUSE_MS = 10 * 60000, ATTENTE_MS = 4000;
let minuteur = null, derniere = 0, empreinte = '', enVol = false;
const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const hacher = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + t.length; };

// (2 janv. 2027) LE REÇU DE CHAQUE COMPTE, au jour du versement : les lignes mêmes de la compta (`ventesDeclarables`), rangées par compte.
export function recusParCompte(lignes, compteDe) {
  const m = {}; for (const l of lignes) { if (!l || l.eur == null || !l.ts && !l.ym) continue; const k = (l.plateforme || '') + '|' + String(compteDe(l) || ''), j = l.ts ? jourVente(l.ts) : l.ym; if (!j) continue; const o = m[k] || (m[k] = {}), x = o[j] || (o[j] = [0, 0]); x[0] += Math.round(l.eur * 100); x[1] += 1; }
  return m;
}
// Le détail et les statistiques, à partir de ce que l'écran Ventes a déjà calculé. Pur, sauf la lecture des points relais (cet appareil).
export function construire({ lignes, vendus, releve, compteDe, extras, table, choixCat, outils, pc, fe, pays, stock, points, transp, envoi, offres, annee }) {
  const m = publicationMois({ lignes, releve, compteDe, depuis: `${annee - 1}-01` }); if (!m) return null;
  let s = null;
  if (extras) {
    const A = lignesDuReleve({ l: releve }, extras, null, outils) || [], famDe = fabriqueFamDe({ extras, fiches: null, table, main: choixCat }), R = new Map(releve.map((r) => [r[0] === 'Vinted' ? 'Vinted|' + r[2] : r[0] + '|' + String(r[2]).replace(/^\w+:/, ''), r]));
    const items = extras.items || {}, lusSur = (id) => { const it = id ? items[id] : null; return { favoris: it && it.favourites != null ? it.favourites : null, vues: it && it.views != null ? it.views : null }; };
    const photoDe = (tx) => { const t = extras.txn ? extras.txn[tx] : null, it = t && t.item ? items[t.item] : null; return it && /^https:/.test(it.photo || '') ? it.photo : ''; };
    const V = vendus.filter((l) => l && Number.isFinite(l.ts) && l.eur != null), P = articlesDuVendu(V, A, extras, outils.dateMiseEnLigneMs);
    const L = P.length === V.length ? V.map((l, i) => { const r = R.get(l.plateforme + '|' + l.tx), f = l.tx ? famDe(l.plateforme, l.tx) : ''; return { ...P[i], ...l, cat: (f && f.famille) || '', achat: r ? r[5] : null, frais: r ? r[6] : null, ...lusSur(P[i].item), acheteur: l.plateforme === 'Vinted' && extras.txn && extras.txn[l.tx] ? extras.txn[l.tx].acheteur || '' : '' }; }) : null;
    const cptDe = new Map(V.map((l) => [l.plateforme + '|' + l.tx, String(l.compte || '')]));
    s = statsPubliees({ L, recus: recusParCompte(lignes, compteDe), points, stock, transp, envoi, offres, top: releve.filter((r) => r[4] != null).map((r) => [r[3], Math.round(r[4] * 100), String(r[7] || ''), String(r[8] || ''), beneficeReleve(r) == null ? null : Math.round(beneficeReleve(r) * 100), r[0], r[0] === 'Vinted' ? photoDe(String(r[2])) : '', cptDe.get(r[0] + '|' + String(r[2]).replace(/^\w+:/, '')) || '']) });
  }
  return { v: 1, pays, pc, fe: fe || null, m, s };
}

// LES OFFRES : lues par l'écran Statistiques (jamais relues ici) ; il dépose ses totaux par mois (`statsOffres`, sa règle).
const CLE_OFFRES = 'vrm_gestion_offres';
export function deposerOffres({ owner, calculer, maintenant = Date.now() }) {
  const m = {}, d = new Date(maintenant);
  for (let k = 0; k < 24; k++) { const de = new Date(d.getFullYear(), d.getMonth() - k, 1), a = new Date(d.getFullYear(), d.getMonth() - k + 1, 1), t = calculer(de.getTime(), a.getTime()); if (t && (t.recues || t.parOffre)) m[`${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, '0')}`] = [t.recues, t.acceptees, t.parOffre, t.cout == null ? null : Math.round(t.cout * 100)]; }
  try { if (owner && Object.keys(m).length) localStorage.setItem(CLE_OFFRES, JSON.stringify({ owner, m, at: maintenant })); } catch (_) { /* plein : rien */ }
}
export function planifierGestion(entree) {
  if (minuteur) clearTimeout(minuteur);
  minuteur = setTimeout(() => { minuteur = null; envoyer(entree).catch(() => {}); }, Math.max(ATTENTE_MS, derniere + PAUSE_MS - Date.now()));
  return () => { if (minuteur) { clearTimeout(minuteur); minuteur = null; } };
}
// (31 déc., stats-simples) « TOUS TES COMPTES » POUR LE PANNEAU : les publications des propriétaires (achats, colis à retirer, stock en
// vente) et l'argent à venir de la coque, resserrés par `publicationCoupDoeil` — les comptes hors des totaux déjà retirés. Rien de recalculé.
function coupDoeilDe(owner, cg) {
  try {
    const x = typeof cg === 'function' ? cg() : null; if (!x) return null;
    const a = lireLocal(CLE_STATS_ACHATS), uidDe = new Map((x.comptes || []).map((k) => [k.login, k.uid]));
    const garde = (site, compte) => !(site === 'vinted' && x.ecarte && x.ecarte(uidDe.get(compte) || compte));
    return { ...publicationCoupDoeil({ achats: a && (!a.owner || a.owner === owner) ? a : null, retirer: lireLocal('vrm_colis_retirer'), aVenir: x.aVenir, stock: lireLocal('vrm_stats_stock'), garde, comptes: x.comptes || [] }), at: Date.now() };
  } catch (_) { return null; }
}
async function envoyer({ ctx, lireExtras, cg: cgDe, ...e }) {
  if (enVol) return; enVol = true;
  try {
    const c = ctx(); if (!c.owner) return;
    const cg = coupDoeilDe(c.owner, cgDe), cgH = cg ? hacher(JSON.stringify({ ...cg, at: 0 })) : '';
    const rel = lireLocal('vrm_stats_ventes'); if (!rel || !Array.isArray(rel.l)) return;
    // Rien de neuf depuis le dernier envoi (cet appareil, moins d'un jour) : on ne relit ni les annonces ni les transactions.
    const vite = hacher(JSON.stringify([publicationMois({ lignes: e.lignes, releve: rel.l, compteDe: e.compteDe, depuis: `${new Date().getFullYear() - 1}-01` }), e.vendus.length, lireLocal('vrm_ebay_frais_hv'), e.pc, cgH])), dejaV = lireLocal(CLE_ENVOI);
    if (dejaV && dejaV.owner === c.owner && dejaV.h === vite && Date.now() - Number(dejaV.at) < 864e5) return;
    const [extras, table] = await Promise.all([lireExtras().catch(() => null), lireTableFamilles().catch(() => null)]);
    const { L: colis } = reunirPubTransp('achats', (k) => { const v = lireLocal(k); return v && v.owner === c.owner && Array.isArray(v.L) ? v.L : null; });
    const PR = colis ? statsPointsRelais({ lignes: colis }) : null;
    const points = PR && PR.points.length ? { total: PR.total, lus: PR.identifies, L: PR.points.slice(0, 8).map((q) => [q.nom || q.rue || '', q.ville || q.cp || '', q.n, q.acheminement && q.acheminement.mediane != null ? q.acheminement.mediane : null]) } : null;
    // Les transporteurs et le délai d'envoi : la règle de Statistiques, sur les colis des 4 derniers mois de CET appareil.
    const { L: departs } = reunirPubTransp('ventes', (k) => { const v = lireLocal(k); return v && v.owner === c.owner && Array.isArray(v.L) ? v.L : null; });
    const TR = departs ? statsTransporteurs({ ventes: departs, de: 0, a: Date.now() + 864e5 }) : null, dep = departs ? delai(departs.map((x) => [x.venteAt, x.depotAt])) : null;
    const transp = TR && TR.ventes && TR.ventes.total ? { total: TR.ventes.total, L: TR.ventes.transporteurs.slice(0, 7).map((t) => [t.nom, t.n]) } : null;
    const jD = (departs || []).filter((x) => x.venteAt && x.depotAt && x.depotAt >= x.venteAt).map((x) => (x.depotAt - x.venteAt) / 864e5), envoi = dep && dep.jours != null ? { jours: dep.jours, mode: dep.mode, n: jD.length, sur: departs.length, C: [1, 2, 3, 4, 5, 7, Infinity].map((fin, i, B) => jD.filter((j) => j < fin && j >= (i ? B[i - 1] : 0)).length) } : null;
    const of = lireLocal(CLE_OFFRES), offres = of && of.owner === c.owner ? of.m : null;
    const st = lireLocal('vrm_stats_stock'), d = construire({ ...e, releve: rel.l, extras, table, transp, envoi, offres, choixCat: lireLocal(CLE_CATEGORIES_MAIN) || {}, fe: lireLocal('vrm_ebay_frais_hv'), points, stock: st && st.dort ? { dort: st.dort, at: st.at } : null, annee: new Date().getFullYear() });
    if (!d) return;
    if (cg) d.cg = cg;
    const h = c.owner + hacher(JSON.stringify({ ...d, cg: cgH })); if (h === empreinte) return;
    const c2 = ctx(); if (c2.owner !== c.owner) return;
    const r = await fetch(`${c.url}/rest/v1/app_data?on_conflict=${c.conflit}`, { method: 'POST', headers: c.entetes({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify([c.avecOwner({ id: LIGNE_GESTION, data: { ...d, at: Date.now() } })]) });
    if (r && r.ok) { empreinte = h; derniere = Date.now(); try { localStorage.setItem(CLE_ENVOI, JSON.stringify({ owner: c.owner, h: vite, at: derniere })); } catch (_) { /* plein : rien */ } }
  } finally { enVol = false; }
}

export { reprendreGestesPanneau } from './reprise.js';
