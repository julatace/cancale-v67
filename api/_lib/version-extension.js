// api/_lib/version-extension.js
// ────────────────────────────────────────────────────────────────────────────
// (17 déc., budget-ventes) LES VERSIONS DE L'EXTENSION ET SON PAQUET — sorties telles quelles d'api/_lib/garde-capture.js, qui
// les réexporte (même règle, un seul propriétaire). src/fiabilite/regles.js (chargé avec Ventes et Ma journée) n'a besoin que
// d'elles : il n'emporte plus les garde-fous de la capture (≈ 4 Ko compressés) à chaque ouverture.
// Pur : aucune lecture, aucune écriture.
// ────────────────────────────────────────────────────────────────────────────

export function comparerVersions(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
export const versionOk = (v) => /^\d+\.\d+\.\d+$/.test(String(v || ''));
export const versionCourte = (v) => String(v || '').replace(/\.0$/, '');
// 'a-jour' · 'ancienne' · 'pas-su' (version illisible, ou attendue inconnue).
// Le CODE fait foi (un manifeste neuf sur un code ancien ne sait rien de plus).
export function etatVersion(app, attendue) {
  const v = app && (versionOk(app.code) ? app.code : app.ver);
  if (!versionOk(v) || !versionOk(attendue)) return 'pas-su';
  return comparerVersions(v, attendue) >= 0 ? 'a-jour' : 'ancienne';
}

// LE PAQUET À INSTALLER (les trois gestes : api/_lib/garde-capture.js `gestesMiseAJour`).
export const LIENS_PAQUET = Object.freeze({ chromium: '/VRM-extension.zip', orion: '/VRM-Orion.xpi' });
