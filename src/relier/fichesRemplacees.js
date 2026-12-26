// (26 déc. 2026, lot ro-relier) Une annonce REPUBLIÉE garde son achat : la reprise copie toute la fiche de l'ancienne sur la
// nouvelle (`recreeDe` = l'ancienne, une identité). Les deux fiches portent alors le MÊME achat pour le MÊME article : l'ancienne
// ne compte plus (sinon « relié deux fois », et un lot de 2 se croyait complet avec un seul article). Rend les ids d'anciennes.
export function fichesRemplacees(numeros) {
  const out = new Set();
  for (const [id, e] of Object.entries(numeros || {})) {
    if (!e || typeof e !== 'object' || e.buyFromId == null || String(e.buyFromId) === '') continue;
    for (const c of ['recreeDe', 'repriseDe']) { const a = e[c] != null ? String(e[c]) : ''; const f = a && a !== id ? numeros[a] : null; if (f && f.buyFromId != null && String(f.buyFromId) === String(e.buyFromId)) out.add(a); }
  }
  return out;
}
// Le lien suit la republication même quand le N° ne suit pas (N° posé à la main sur la nouvelle, ancien N° d'archive, ancienne sans
// N°) : `recrees` = { nouvelle: ancienne } (l'extension ou SON clic). Jamais sur une fiche qui a déjà un achat, un prix saisi ou un
// « Délier » (`buyFromId: null`) ; deux nouvelles pour la même ancienne ⇒ aucune. Rend { nouvelle: champs à poser }.
export function liensRepublies({ recrees, numeros, enLigneIds = null } = {}) {
  const out = {}; if (!recrees || typeof recrees !== 'object') return out;
  const vus = enLigneIds ? new Set([...enLigneIds].map(String)) : null; const n = new Map();
  for (const [nid, a] of Object.entries(recrees)) if (!vus || vus.has(String(nid))) n.set(String(a), (n.get(String(a)) || 0) + 1);
  for (const [nid, a0] of Object.entries(recrees)) {
    const a = String(a0), anc = numeros[a], cur = numeros[nid];
    if (n.get(a) !== 1 || a === String(nid) || (vus && !vus.has(String(nid))) || !anc || anc.buyFromId == null || String(anc.buyFromId) === '' || !cur) continue;
    if (cur.buyFromId !== undefined || (cur.buyPrice != null && String(cur.buyPrice).trim() !== '') || (cur.buyGros && cur.buyGros.id)) continue;
    out[nid] = { buyFromId: anc.buyFromId, buyFrom: anc.buyFrom, buyPrice: anc.buyPrice, ...(anc.buyPriceSource ? { buyPriceSource: anc.buyPriceSource } : {}), recreeDe: cur.recreeDe || a };
  }
  return out;
}
// Les porteurs EN TROP d'un achat (tous si `tx` est null) : un même article ne compte qu'une fois. Rend un Set de 'a:<annonce>' |
// 'v:<vente>'. `registre` (src/relier/lienFige.js) joint l'annonce, la vente annulée et la nouvelle ; sans lui, seules les annonces
// remplacées se voient. Le porteur gardé : la fiche la plus récente d'abord (elle a le N°), sinon la dernière vente.
export function porteursEnTrop(registre, tx, { numeros = {}, saleOv = {} } = {}) {
  const out = new Set(); for (const id of fichesRemplacees(numeros)) out.add('a:' + id);
  const l = registre && typeof registre === 'object' && registre.l && typeof registre.l === 'object' ? registre.l : {};
  for (const x of Object.values(l)) {
    const t = x && x.a ? String(x.a.tx) : ''; if (!t || (tx && t !== String(tx)) || !x.p) continue;
    const la = Object.keys(x.p).filter((k) => { const e = k[0] === 'a' ? (numeros || {})[k.slice(2)] : k[0] === 'v' ? (saleOv || {})[k.slice(2)] : null; return e && e.buyFromId != null && String(e.buyFromId) === t && !out.has(k); });
    if (la.length < 2) continue;
    la.sort((a, b) => (a[0] === b[0] ? Number(x.p[b].at || 0) - Number(x.p[a].at || 0) : a[0] === 'a' ? -1 : 1));
    for (const k of la.slice(1)) out.add(k);
  }
  return out;
}
