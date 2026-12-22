// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES MESSAGES NON LUS DE LEBONCOIN ET DE VESTIAIRE — UNE règle par site (22 déc. 2026, lot lbc-vc-niveau)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « Leboncoin, Vestiaire, c'est pas encore ouf » ; CLAUDE.md §2.11 : chaque site a les MÊMES informations.
// Avant : l'onglet d'un site (src/ecrans/EspaceSite.jsx) montrait la tuile « Messages » pour Vinted seulement ; Leboncoin et
// Vestiaire n'en avaient pas (« aucun propriétaire ne publie leurs non lus »), alors que l'extension relève leurs compteurs
// depuis des semaines (Leboncoin 5.153 `lbc_messages.compteurs`, Vestiaire 5.299 `vc_messages.compteurs`) et que les écrans
// Messages · Leboncoin et Vestiaire les affichent déjà.
//
// ⚠️ Module PUR (aucun import de l'app) : exécuté tel quel par scripts/audit-lbc-vc-niveau.cjs.
// Trois états (§5) : `null` = pas su (rien relevé, lecture ratée) · un nombre (≥ 0). Jamais 0 pour « rien relevé ».
// Identité : un compte, jamais par ressemblance — l'identifiant de messagerie Leboncoin et sa session privée
// (`lbc-account:{id}`) sont LE MÊME compte (5.212) : compté une fois.

const nombreSur = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,6}$/.test(v.trim()) ? Number(v) : NaN);

// Vestiaire (1er nov., 5.299, déplacée d'App.jsx telle quelle) : le compteur que la page relit est celui du compte OUVERT ;
// l'extension le range par compte (`vc_messages.compteurs`). On additionne ce qu'on sait de chacun, avec la date du relevé le
// plus ancien ; avant la 5.299, le seul dernier relevé (`compteur`).
//   rend null · { n, comptes, at }
export function nonLusVestiaire(compteur, compteurs) {
  const par = compteurs && typeof compteurs === 'object' ? Object.values(compteurs).filter((c) => c && typeof c.messages === 'number' && isFinite(c.messages) && c.messages >= 0) : [];
  if (par.length) return { n: par.reduce((t, c) => t + c.messages, 0), comptes: par.length, at: par.map((c) => String(c.at || '')).filter(Boolean).sort()[0] || '' };
  if (compteur && typeof compteur.messages === 'number' && isFinite(compteur.messages)) return { n: compteur.messages, comptes: 1, at: compteur.at || '' };
  return null;
}

// Leboncoin : le compteur que Leboncoin tient lui-même (`…/hal/{id}/counter`, relevé par l'extension : `lbc_messages.compteurs`,
// { [id]: { unread, at } }). Un compte vu sous ses deux identifiants compte UNE fois (la forme nue d'abord, comme
// Messages · Leboncoin). Un compteur illisible ne compte pas ; aucun compteur lisible ⇒ null (pas su), jamais 0.
//   rend null · { n, comptes, at }
export function nonLusLeboncoin(compteurs) {
  if (!compteurs || typeof compteurs !== 'object') return null;
  const parId = new Map();
  const nu = (id) => String(id || '').replace(/^lbc-account:/, '');
  for (const id of Object.keys(compteurs)) {
    const k = nu(id);
    if (!k || parId.has(k)) continue;
    const c = compteurs[k] || compteurs['lbc-account:' + k];
    const u = c && typeof c === 'object' ? nombreSur(c.unread) : NaN;
    if (!(Number.isSafeInteger(u) && u >= 0 && u < 10000)) continue;
    parId.set(k, { n: u, at: String(c.at || '') });
  }
  if (!parId.size) return null;
  const L = [...parId.values()];
  return { n: L.reduce((t, c) => t + c.n, 0), comptes: L.length, at: L.map((c) => c.at).filter(Boolean).sort()[0] || '' };
}

// La lecture (UNE requête, deux lignes, scalaires projetés — jamais `select=data`, §4.4).
export const REQ_NONLUS_SITES = '/rest/v1/app_data?id=in.(lbc_messages,vc_messages)&select=id,compteur:data->compteur,compteurs:data->compteurs';

// Les lignes lues ⇒ { leboncoin, vestiaire } (null · nombre chacun). Lecture ratée (pas un tableau) ⇒ null (les deux pas sus).
export function nonLusSitesDeLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const par = {};
  for (const r of rows) if (r && typeof r === 'object' && r.id) par[r.id] = r;
  const lbc = par.lbc_messages ? nonLusLeboncoin(par.lbc_messages.compteurs) : null;
  const vc = par.vc_messages ? nonLusVestiaire(par.vc_messages.compteur, par.vc_messages.compteurs) : null;
  return { leboncoin: lbc ? lbc.n : null, vestiaire: vc ? vc.n : null };
}
