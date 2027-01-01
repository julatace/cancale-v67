// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
// Source : src/statsPlus.js (réexporté là-bas) ; l'identité est celle de `cleVendu`.
// Les titres des ventes lues, par identité (affichage seulement). Entrées : les listes BRUTES que `ventesFaites` reçoit.
export const titresVendu = ({ vinted, lbc, ebay, vestiaire } = {}) => {
  const out = {};
  const pose = (k, t) => { const x = String(t == null ? '' : t).trim(); if (k && x && !out[k]) out[k] = x.slice(0, 120); };
  for (const o of (Array.isArray(vinted) ? vinted : [])) if (o) { const tx = o.transaction_id != null ? o.transaction_id : o.id; if (tx != null) pose('Vinted:' + tx, o.title); }
  for (const v of (Array.isArray(lbc) ? lbc : [])) if (v && v.txId) pose('lbc:' + v.txId, v.title);
  for (const e of (Array.isArray(ebay) ? ebay : [])) if (e && e.orderId) pose('ebay:' + e.orderId, Array.isArray(e.lineItems) && e.lineItems[0] ? e.lineItems[0].title : '');
  for (const v of (Array.isArray(vestiaire) ? vestiaire : [])) if (v && v.id) pose('vestiaire:' + v.id, v.titre || v.title || v.name);
  return out;
};
// (30 déc.) Les photos des ventes lues, par la MÊME identité (affichage seulement) ; `photoDe` = `photoArticle` (src/photosArticles.js),
// lu sur la vente elle-même (jamais une annonce qui lui ressemble). Une adresse qui n'est pas une image http(s) n'est pas gardée.
export const photosVendu = ({ vinted, lbc, ebay, vestiaire } = {}, photoDe = null) => {
  const out = {};
  if (typeof photoDe !== 'function') return out;
  const pose = (k, o) => { if (!k || out[k] || !o) return; let u = null; try { u = photoDe(o); } catch (_) { u = null; } if (typeof u === 'string' && /^https?:\/\//i.test(u)) out[k] = u; };
  for (const o of (Array.isArray(vinted) ? vinted : [])) if (o) { const tx = o.transaction_id != null ? o.transaction_id : o.id; if (tx != null) pose('Vinted:' + tx, o); }
  for (const v of (Array.isArray(lbc) ? lbc : [])) if (v && v.txId) pose('lbc:' + v.txId, v);
  for (const e of (Array.isArray(ebay) ? ebay : [])) if (e && e.orderId) pose('ebay:' + e.orderId, e);
  for (const v of (Array.isArray(vestiaire) ? vestiaire : [])) if (v && v.id) pose('vestiaire:' + v.id, v);
  return out;
};
