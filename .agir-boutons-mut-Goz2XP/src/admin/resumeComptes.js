// ═══════════════════════════════════════════════════════════════════════════
// L'ADMINISTRATION, LOT 3 (7 déc. 2026) — LE RÉSUMÉ DES COMPTES (fonction PURE)
// ═══════════════════════════════════════════════════════════════════════════
// Tiré de la liste que rend `/api/compte?mode=pilotage&quoi=admin` (api/_lib/admin-comptes.js,
// le propriétaire seul) : AUCUNE nouvelle lecture. Le propriétaire de l'installation ne
// compte dans aucun total (comme le tableau « Ton entreprise »).
// La DERNIÈRE ACTIVITÉ d'un compte = la plus récente de : sa dernière connexion, son
// dernier jour de visite (`vrm_vu`), le dernier signe de vie de son extension.
// Actif aujourd'hui / 7 j / 30 j : dernière activité dans la fenêtre (jour de Paris pour
// « aujourd'hui »). Rétention à 7 j (30 j) : parmi les comptes créés il y a au moins 7
// (30) jours, la part active sur les 7 (30) derniers jours — `null` s'il n'y en a aucun.
// Une valeur de la liste « pas sue » (`null`) rend le total qui en dépend `null` : jamais 0.
// La version d'extension « en retard » se compare à la version SERVIE (`attendue`, lue dans
// /extension-version.json) ; sans elle, `enRetard` est `null`.
// ═══════════════════════════════════════════════════════════════════════════
const JOUR_MS = 864e5;
const t = (iso) => { const x = Date.parse(String(iso || '')); return Number.isFinite(x) ? x : null; };
export const jourDeParis = (ms) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)); } catch (_) { return ''; } };

// Compare deux versions « 5.472.0 » : < 0, 0, > 0 ; `null` si l'une est illisible.
export function comparerVersions(a, b) {
  const p = (v) => (/^\d+(\.\d+){0,3}$/.test(String(v || '')) ? String(v).split('.').map(Number) : null);
  const x = p(a), y = p(b);
  if (!x || !y) return null;
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}

export function derniereActivite(c) {
  const l = [t(c && c.connecte), c && c.extension && t(c.extension.vu), c && /^\d{4}-\d{2}-\d{2}$/.test(String(c.derniereVisite || '')) ? t(c.derniereVisite + 'T12:00:00Z') : null].filter((x) => x != null);
  return l.length ? Math.max(...l) : null;
}
export const nbComptesRelies = (c) => (['vinted', 'lbc', 'ebay', 'vc'].some((k) => c[k] == null) ? null : c.vinted + c.lbc + c.ebay + c.vc);

export function resumeComptes(comptes, { maintenant = Date.now(), attendue = null } = {}) {
  if (!Array.isArray(comptes)) return null;
  const L = comptes.filter((c) => c && !c.proprietaire);
  const auj = jourDeParis(maintenant);
  const act = L.map((c) => derniereActivite(c));
  const dans = (j) => act.filter((a) => a != null && maintenant - a < j * JOUR_MS).length;
  const cree = L.map((c) => t(c.cree));
  const nouveaux = (j) => cree.filter((x) => x != null && maintenant - x < j * JOUR_MS).length;
  const retention = (j) => {
    const anciens = L.map((c, i) => ({ c, i })).filter(({ i }) => cree[i] != null && maintenant - cree[i] >= j * JOUR_MS);
    if (!anciens.length) return null;
    return { taux: anciens.filter(({ i }) => act[i] != null && maintenant - act[i] < j * JOUR_MS).length / anciens.length, sur: anciens.length };
  };
  const extensionSue = L.every((c) => c.extension !== null && c.extension !== undefined);
  const sansExtension = extensionSue ? L.filter((c) => c.extension === false).length : null;
  const reliesSus = L.every((c) => nbComptesRelies(c) != null);
  const sansCompte = reliesSus ? L.filter((c) => nbComptesRelies(c) === 0).length : null;
  const somme = (k) => (L.some((c) => c[k] == null) ? null : L.reduce((s, c) => s + c[k], 0));
  // Les versions : une par compte (la plus récente vue), du plus vu au moins vu.
  let versions = null, enRetard = null, vus24h = null, derniereSynchro = null;
  if (extensionSue) {
    const m = new Map();
    const avecExt = L.filter((c) => c.extension && typeof c.extension === 'object');
    for (const c of avecExt) { const v = c.extension.version || '?'; m.set(v, (m.get(v) || 0) + 1); }
    versions = [...m.entries()].map(([version, n]) => ({ version, n, retard: attendue ? (comparerVersions(version, attendue) == null ? null : comparerVersions(version, attendue) < 0) : null }))
      .sort((a, b) => b.n - a.n || String(b.version).localeCompare(String(a.version), undefined, { numeric: true }));
    enRetard = attendue ? avecExt.filter((c) => { const d = comparerVersions(c.extension.version, attendue); return d != null && d < 0; }).length : null;
    vus24h = avecExt.filter((c) => { const x = t(c.extension.vu); return x != null && maintenant - x < JOUR_MS; }).length;
    const toutes = avecExt.map((c) => t(c.extension.vu)).filter((x) => x != null);
    derniereSynchro = toutes.length ? new Date(Math.max(...toutes)).toISOString() : null;
  }
  return {
    total: L.length, confirmes: L.filter((c) => c.confirme).length,
    nouveaux: { jour: cree.filter((x) => x != null && jourDeParis(x) === auj).length, j7: nouveaux(7), j30: nouveaux(30) },
    actifs: { jour: act.filter((a) => a != null && jourDeParis(a) === auj).length, j7: dans(7), j30: dans(30) },
    retention: { j7: retention(7), j30: retention(30) },
    sansExtension, sansCompte, jamaisConnectes: L.filter((c) => !c.connecte).length,
    relies: { vinted: somme('vinted'), lbc: somme('lbc'), ebay: somme('ebay'), vc: somme('vc') },
    extension: { versions, enRetard, vus24h, derniereSynchro, attendue: attendue || null },
  };
}

// La recherche de la liste (e-mail ou pseudo, sans accents ni casse) et le tri.
const plier = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function filtrerComptes(comptes, { q = '', tri = 'recents' } = {}) {
  if (!Array.isArray(comptes)) return [];
  const m = plier(q).trim();
  const L = m ? comptes.filter((c) => plier(c.email).includes(m) || (Array.isArray(c.pseudos) && c.pseudos.some((p) => plier(p).includes(m)))) : comptes.slice();
  if (tri === 'activite') L.sort((a, b) => (derniereActivite(b) || 0) - (derniereActivite(a) || 0));
  else if (tri === 'comptes') L.sort((a, b) => (nbComptesRelies(b) || 0) - (nbComptesRelies(a) || 0));
  return L;
}
