// ════════════════════════════════════════════════════════════════════════════
//  L'APP PUBLIE LA LIGNE `vrm_gestion`, ET REPREND CE QUE LE PANNEAU A POSÉ (26 déc., ro-gestion)
//  Appelé par l'écran Ventes quand SES lignes sont complètes (les mêmes gardes que `vinted_urssaf_mois`). Une écriture au plus toutes les
//  10 minutes, seulement si le contenu a changé : une ligne à part, jamais `main`.
// ════════════════════════════════════════════════════════════════════════════
import { publicationMois, statsPubliees, LIGNE_GESTION } from './publication.js';
import { gestesARependre, LIGNE_EXT, CLE_LU } from './deltas.js';
import { articlesDuVendu } from '../graphes/calculs.js';
import { lignesDuReleve } from '../lignesReleve.js';
import { fabriqueFamDe, lireTableFamilles } from '../categoriesLecture.js';
import { CLE_CATEGORIES_MAIN } from '../statsCategories.js';
import { statsPointsRelais } from '../statsPointsRelais.js';
import { reunirPubTransp } from '../statsTransporteurs.js';
import { beneficeReleve } from '../vraiBenefice.js';

const PAUSE_MS = 10 * 60000, ATTENTE_MS = 4000;
let minuteur = null, derniere = 0, empreinte = '', enVol = false;
const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const hacher = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + t.length; };

// Le détail et les statistiques, à partir de ce que l'écran Ventes a déjà calculé. Pur, sauf la lecture des points relais (cet appareil).
export function construire({ lignes, vendus, releve, compteDe, extras, table, choixCat, outils, pc, fe, pays, stock, points, annee }) {
  const m = publicationMois({ lignes, releve, compteDe, depuis: `${annee - 1}-01` }); if (!m) return null;
  let s = null;
  if (extras) {
    const A = lignesDuReleve({ l: releve }, extras, null, outils) || [], famDe = fabriqueFamDe({ extras, fiches: null, table, main: choixCat }), R = new Map(releve.map((r) => [r[0] === 'Vinted' ? 'Vinted|' + r[2] : r[0] + '|' + String(r[2]).replace(/^\w+:/, ''), r]));
    const V = vendus.filter((l) => l && Number.isFinite(l.ts) && l.eur != null), P = articlesDuVendu(V, A, extras, outils.dateMiseEnLigneMs);
    const L = P.length === V.length ? V.map((l, i) => { const r = R.get(l.plateforme + '|' + l.tx), f = l.tx ? famDe(l.plateforme, l.tx) : ''; return { ...P[i], ...l, cat: (f && f.famille) || '', achat: r ? r[5] : null, frais: r ? r[6] : null }; }) : null;
    s = statsPubliees({ L, points, stock, top: releve.filter((r) => r[4] != null).map((r) => [r[3], Math.round(r[4] * 100), String(r[7] || ''), String(r[8] || ''), beneficeReleve(r) == null ? null : Math.round(beneficeReleve(r) * 100), r[0]]) });
  }
  return { v: 1, pays, pc, fe: fe || null, m, s };
}

export function planifierGestion(entree) {
  if (minuteur) clearTimeout(minuteur);
  minuteur = setTimeout(() => { minuteur = null; envoyer(entree).catch(() => {}); }, Math.max(ATTENTE_MS, derniere + PAUSE_MS - Date.now()));
  return () => { if (minuteur) { clearTimeout(minuteur); minuteur = null; } };
}
async function envoyer({ ctx, lireExtras, ...e }) {
  if (enVol) return; enVol = true;
  try {
    const c = ctx(); if (!c.owner) return;
    const rel = lireLocal('vrm_stats_ventes'); if (!rel || !Array.isArray(rel.l)) return;
    const [extras, table] = await Promise.all([lireExtras().catch(() => null), lireTableFamilles().catch(() => null)]);
    const { L: colis } = reunirPubTransp('achats', (k) => { const v = lireLocal(k); return v && v.owner === c.owner && Array.isArray(v.L) ? v.L : null; });
    const PR = colis ? statsPointsRelais({ lignes: colis }) : null;
    const points = PR && PR.points.length ? { total: PR.total, lus: PR.identifies, L: PR.points.slice(0, 8).map((q) => [q.nom || q.rue || '', q.ville || q.cp || '', q.n, q.acheminement && q.acheminement.mediane != null ? q.acheminement.mediane : null]) } : null;
    const st = lireLocal('vrm_stats_stock'), d = construire({ ...e, releve: rel.l, extras, table, choixCat: lireLocal(CLE_CATEGORIES_MAIN) || {}, fe: lireLocal('vrm_ebay_frais_hv'), points, stock: st && st.dort ? { dort: st.dort, at: st.at } : null, annee: new Date().getFullYear() });
    if (!d) return;
    const h = c.owner + hacher(JSON.stringify(d)); if (h === empreinte) return;
    const c2 = ctx(); if (c2.owner !== c.owner) return;
    const r = await fetch(`${c.url}/rest/v1/app_data?on_conflict=${c.conflit}`, { method: 'POST', headers: c.entetes({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify([c.avecOwner({ id: LIGNE_GESTION, data: { ...d, at: Date.now() } })]) });
    if (r && r.ok) { empreinte = h; derniere = Date.now(); }
  } finally { enVol = false; }
}

// Reprendre les gestes du panneau : le registre et les réglages de l'app passent à ce qu'IL a posé, une fois (`vrm_gestion_ext_lu`).
export async function reprendreGestesPanneau({ ctx, load, save }) {
  const c = ctx(); if (!c.owner) return [];
  let l; try { const r = await fetch(`${c.url}/rest/v1/app_data?id=eq.${LIGNE_EXT}&owner=eq.${encodeURIComponent(c.owner)}&select=d:data->d,g:data->g`, { headers: c.entetes(), cache: 'no-store' }); if (!r.ok) return []; l = await r.json(); } catch (_) { return []; }
  if (!Array.isArray(l) || !l[0] || ctx().owner !== c.owner) return [];
  const { cles, at } = gestesARependre({ [CLE_LU]: load(CLE_LU, 0), vrm_urssaf_declare: load('vrm_urssaf_declare', {}) }, l[0]), K = Object.keys(cles);
  if (!K.length) return [];
  for (const k of K) save(k, cles[k]);
  save(CLE_LU, at);
  return K;
}
