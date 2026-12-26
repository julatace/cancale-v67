// ════════════════════════════════════════════════════════════════════════════
// LES CONVERSATIONS AU-DELÀ DE 300 (24 déc., train app 7 — demandé par le train ext 19, `boitearchive`)
// ════════════════════════════════════════════════════════════════════════════
// L'extension garde 300 conversations par compte dans `harvest_{uid}_inbox` ; au-delà, plus rien n'est JETÉ : le
// surplus part dans `harvest_{uid}_inbox_archive` (`data.conversations`, fusion par identifiant). Messages lit cette
// archive sur SON toucher (« Voir les plus anciennes »), une ligne par compte, en projection (jamais `select=data`).
// Une lecture ratée ⇒ `null` (« pas su », dit) ; une archive absente ⇒ [] (rien au-delà de 300 pour ce compte).
// Une conversation déjà dans la boîte (même compte, même identifiant) n'est jamais doublée : la boîte, plus fraîche, gagne.
// ════════════════════════════════════════════════════════════════════════════
export const INBOX_MAX = 300;
export const idArchive = (uid) => `harvest_${uid}_inbox_archive`;
const uidDe = (c) => String((c && c._acc && c._acc.vinted_user_id) || '');

// Un compte dont la boîte est pleine (300) peut avoir une archive : le bouton n'apparaît que là.
export function comptesAArchive(items) {
  const n = new Map();
  for (const c of Array.isArray(items) ? items : []) { const u = uidDe(c); if (u) n.set(u, (n.get(u) || 0) + 1); }
  return [...n].filter(([, k]) => k >= INBOX_MAX).map(([u]) => u);
}

// Lit l'archive d'un compte. `lire(url)` rend les lignes (tableau) ou null.
export async function lireArchive(uid, { base, lire }) {
  if (!/^\d{1,20}$/.test(String(uid))) return null;
  let rows = null;
  try { rows = await lire(`${base}/rest/v1/app_data?id=eq.${idArchive(uid)}&select=c:data->conversations`); } catch (_) { rows = null; }
  if (!Array.isArray(rows)) return null;
  const c = rows[0] && rows[0].c;
  return Array.isArray(c) ? c.filter((x) => x && x.id != null) : [];
}

// La liste de Messages + les archives lues (`{ [uid]: { acc, conversations } }`), sans doublon.
export function fusionArchive(items, archives) {
  const base = Array.isArray(items) ? items : [];
  if (!archives || typeof archives !== 'object') return base;
  const vus = new Set(base.map((c) => uidDe(c) + '|' + String(c && c.id)));
  const plus = [];
  for (const { acc, conversations } of Object.values(archives)) {
    if (!acc || !Array.isArray(conversations)) continue;
    for (const c of conversations) {
      const k = String(acc.vinted_user_id) + '|' + String(c.id);
      if (vus.has(k)) continue;
      vus.add(k); plus.push({ ...c, _acc: acc, _archive: true });
    }
  }
  return plus.length ? base.concat(plus) : base;
}
