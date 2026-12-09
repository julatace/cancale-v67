// ── src/ebay/retourStock.js — LA PAIRE D'UN RETOUR eBAY : SA FICHE ET SA REMISE EN STOCK (9 déc.) ──
// Par IDENTITÉ seulement (§5) : le N° vient du SKU « VRM-{n°} » de l'annonce eBay (ou du lien posé à la main),
// lu par la règle de l'app `numEbayLu` — jamais par le titre. Sans N° : la feuille le dit, rien n'est deviné.
// La remise en stock écrit les MÊMES registres que « Remettre en stock » de Colis / Litiges
// (`vinted_retours_recus`, `vinted_retours_remis`, clé `ebay:{returnId}`) : le N° d'ORIGINE est gardé ; un N°
// déjà porté par une autre paire présente n'est jamais repris (rien n'est choisi à sa place) ; un ancien N°
// (013) ne se redonne pas. Les dépendances de l'app sont INJECTÉES (`deps`) : le module reste testable.

const photoDe = (f) => { const p = f && f.photo; return typeof p === 'string' ? p : (p && typeof p.url === 'string' ? p.url : ''); };

// La fiche d'une annonce eBay : { num, titre, photos } — `num: null` si aucune identité ne la désigne.
export function ficheRetourEbay({ itemId, sku } = {}, deps = {}) {
  const { numEbayLu, fiches = {}, cleNum = (x) => String(x) } = deps;
  let num = null;
  try { num = numEbayLu ? numEbayLu(sku || '', itemId || '') : null; } catch (_) { num = null; }
  if (!num) return { num: null, titre: '', photos: [] };
  const k = cleNum(num);
  const porteurs = Object.values(fiches || {}).filter((f) => f && f.numero != null && cleNum(f.numero) === k);
  const photos = [...new Set(porteurs.map(photoDe).filter((u) => /^https?:\/\//.test(u)))].slice(0, 4);
  const titre = porteurs.map((f) => String(f.title || '')).find(Boolean) || '';
  return { num: String(num), titre, photos };
}

// Ce que la remise en stock doit DEMANDER : { ok:false, raison } · { ok:true, num, archive, conflit, presentsSu }.
export function jugerRemiseRetourEbay({ num } = {}, deps = {}) {
  const { cleNum = (x) => String(x), numsPresents = () => null, numeroReprenable = () => true } = deps;
  if (!num) return { ok: false, raison: 'sans-numero' };
  let presents = null; try { presents = numsPresents(); } catch (_) { presents = null; }
  const k = cleNum(num);
  return { ok: true, num: String(num), archive: !numeroReprenable(num), conflit: !!(presents && presents.has(k)), presentsSu: !!presents };
}

// Écrit la remise (APRÈS sa confirmation). `num` = null si le N° est porté ailleurs (« en stock sans N° »).
export function ecrireRemiseRetourEbay({ returnId, num, archive = false }, deps = {}) {
  const { load, save, maintenant = () => new Date().toISOString() } = deps;
  if (!returnId || !load || !save) return false;
  const k = 'ebay:' + String(returnId), at = maintenant();
  const recus = { ...(load('vinted_retours_recus', {}) || {}) };
  if (!recus[k]) { recus[k] = at; save('vinted_retours_recus', recus); }
  const remis = { ...(load('vinted_retours_remis', {}) || {}) };
  remis[k] = { at, num: num || null, archive: !!archive, conflit: null, site: 'ebay' };
  save('vinted_retours_remis', remis);
  return true;
}
