// ════════════════════════════════════════════════════════════════════════════
//  UN COMPTE EST-IL PRO ? — LA RÈGLE UNIQUE (22 déc. 2026, Vinted comme eBay)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « traite les comptes PRO Vinted exactement comme ceux d'eBay ».
// Un compte est PRO seulement si c'est LU :
//   · Vinted : le profil que l'extension capte (`harvest_{uid}_profile`, `payload.user.business`, `business_account`,
//     `business_account_id`) — mesuré le 22 déc. sur la vraie base (projection, rien recopié) : 17 profils `business:false`,
//     3 `business:true` (avec `business_account` objet), 2 sans le champ (« pas su ») ;
//   · eBay : `SellerBusinessType` de l'API officielle, rangé dans le registre `ebay_comptes` (`type`).
// « Pas su » ⇒ null : ni pro, ni particulier, et c'est DIT. Jamais déduit du volume de ventes.
// `typeCompteVinted` est le MÊME TEXTE que celui d'App.jsx et de l'extension (audit-etat-compte, audit-urssaf-precompte).
// Module PUR, sans import : la carte précompte, le badge « Pro », le moment du robot, le
// serveur (api/_lib/rappel-urssaf.js) et les audits l'exécutent tels quels.

// Le profil Vinted (forme capturée `{ user: {...} }`) : true · false · null.
export function typeCompteVinted(json) {
  const u = json && typeof json === 'object' ? (json.user && typeof json.user === 'object' ? json.user : null) : null;
  if (!u) return null;
  const ba = u.business_account;
  const baid = u.business_account_id;
  if (u.business === true || (ba && typeof ba === 'object') || (baid != null && baid !== 0 && baid !== '')) return true;
  if (u.business === false && (ba == null) && (baid == null || baid === 0 || baid === '')) return false;
  return null;
}
// Une ligne PROJETÉE de src/lectureProfils.js (`uid`, `business`, `business_account_id`, `business_account`).
export const typeDeProfilProjete = (r) => (r && typeof r === 'object'
  ? typeCompteVinted({ user: { business: r.business, business_account_id: r.business_account_id, business_account: r.business_account } })
  : null);
const uidDe = (r) => {
  if (!r || typeof r !== 'object') return '';
  if (r.uid != null && String(r.uid)) return String(r.uid);
  const m = /^harvest_(\d+)_profile$/.exec(String(r.id || ''));
  return m ? m[1] : '';
};
// { uid: 'pro' | 'particulier' | null } — undefined en lecture, null si la lecture a raté (pas su).
export function typesVintedDesProfils(rows) {
  if (rows === undefined) return undefined;
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    const uid = uidDe(r); if (!uid) continue;
    const t = typeDeProfilProjete(r);
    out[uid] = t === true ? 'pro' : t === false ? 'particulier' : null;
  }
  return out;
}
// Le type d'UN compte : 'pro' · 'particulier' · null (pas su) · undefined (en lecture).
export function typeDuCompte(types, ref) {
  if (types === undefined) return undefined;
  if (!types || ref == null || ref === '') return null;
  const t = types[String(ref)];
  return t === 'pro' || t === 'particulier' ? t : null;
}
