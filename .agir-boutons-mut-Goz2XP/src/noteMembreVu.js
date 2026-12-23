// ══════════════════════════════════════════════════════════════════════════════
//  LA NOTE D'UN MEMBRE VU (17 déc. 2026, ext. 5.692.0, `captetout`)
//  docs/passation/2026-12-17-capte-tout.md
// ══════════════════════════════════════════════════════════════════════════════
// Quand Julien ouvre la page d'un membre sur vinted.fr, l'extension range sa note sous SON identifiant
// (`harvest_{uid}_membres`, `payload.notes[id] = { rep, n, at }`). La fiche d'une vente et l'en-tête d'une conversation
// la montrent en une ligne (« ★ 4,9 · 120 évaluations »).
//  · Identité = l'identifiant du membre, porté par la conversation (`opposite_user.id`) — JAMAIS un pseudo ni un nom.
//  · Membre jamais vu ⇒ rien du tout (ni tiret, ni invitation).
//  · Lecture légère : la carte `notes` seule (jamais `select=data`, jamais les évaluations `m`), une fois par session.
// Module SANS dépendance (exécuté tel quel par scripts/audit-capte-tout.cjs).

export const ID_MEMBRE = /^[1-9]\d{0,19}$/;

// La projection : la note de chaque membre vu, de chacun de ses comptes (une ligne par compte).
export const REQUETE_NOTES = 'id=like.harvest_*_membres&select=id,notes:data->payload->notes';

// La conversation d'une vente ⇒ l'identifiant de l'acheteur (scalaire, §4.4). Compte ou conversation pas un nombre ⇒ null.
export function requeteMembreConv(uid, conv) {
  const u = String(uid == null ? '' : uid), c = String(conv == null ? '' : conv);
  if (!ID_MEMBRE.test(u) || !ID_MEMBRE.test(c)) return null;
  return `id=eq.harvest_${u}_conv_${c}&select=ou:data->payload->conversation->opposite_user->>id`;
}
// Les lignes rendues par `requeteMembreConv` ⇒ l'identifiant (chiffres seulement) ou null (pas su).
export function membreDeLignes(rows) {
  const v = Array.isArray(rows) && rows[0] ? rows[0].ou : null;
  return v != null && ID_MEMBRE.test(String(v)) ? String(v) : null;
}

// Les lignes `REQUETE_NOTES` ⇒ Map(id du membre → { rep, n, at }) — la note la plus fraîche si plusieurs comptes l'ont vu.
export function indexNotesMembres(rows) {
  if (!Array.isArray(rows)) return null;
  const idx = new Map();
  for (const r of rows) {
    const notes = r && r.notes && typeof r.notes === 'object' && !Array.isArray(r.notes) ? r.notes : null;
    if (!notes) continue;
    for (const k of Object.keys(notes)) {
      if (!ID_MEMBRE.test(k)) continue;
      const e = notes[k];
      if (!e || typeof e !== 'object') continue;
      const avant = idx.get(k);
      if (!avant || String(e.at || '') > String(avant.at || '')) idx.set(k, { rep: e.rep, n: e.n, at: e.at || null });
    }
  }
  return idx;
}
// La note d'UN membre, par son identifiant seulement. Pas lu, pas un identifiant, jamais vu ⇒ null.
export function noteMembreVue(index, membre) {
  if (!index || typeof index.get !== 'function') return null;
  const k = String(membre == null ? '' : membre);
  if (!ID_MEMBRE.test(k)) return null;
  return index.get(k) || null;
}
