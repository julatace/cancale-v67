// Drapeaux de déploiement progressif (29 déc.) — sans fonction payante de Vercel.
// Un drapeau = { pourcent: 0..100, tue: bool }. Absent, inconnu ou « pas su » ⇒ ÉTEINT.
// Le tirage est STABLE : même compte VRM ⇒ même réponse (hash FNV-1a de « nom:id »).
// Source : /api/compte?mode=drapeaux (lit la variable VRM_DRAPEAUX, JSON). Tuer = tue:true
// ou pourcent:0 dans la variable : effet au prochain chargement, sans redéployer le code.
export function seau(nom, idCompte) {
  let h = 0x811c9dc5;
  const s = String(nom) + ':' + String(idCompte);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % 100;
}
export function drapeauActif(drapeaux, nom, idCompte) {
  if (!idCompte || !drapeaux || typeof drapeaux !== 'object') return false;
  const d = drapeaux[nom];
  if (!d || typeof d !== 'object' || d.tue === true) return false;
  const p = Number(d.pourcent);
  if (!Number.isFinite(p) || p <= 0) return false;
  if (p >= 100) return true;
  return seau(nom, idCompte) < p;
}
export function lireDrapeauxServeur(texte) {
  try { const o = JSON.parse(texte || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
}
export async function chargerDrapeaux(f = (typeof fetch !== 'undefined' ? fetch : null)) {
  try { const r = await f('/api/compte?mode=drapeaux'); if (!r.ok) return {}; const j = await r.json(); return (j && j.drapeaux) || {}; } catch (_) { return {}; }
}
