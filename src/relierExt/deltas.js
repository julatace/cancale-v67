// ════════════════════════════════════════════════════════════════════════════
//  RELIER DEPUIS LE PANNEAU DE L'EXTENSION (31 déc., v18-relier-ext) — module PUR, recopié tel quel dans background.js
//  (<relier-deltas>, `node scripts/relier-extension.cjs --recopie`).
//  Julien : « relier les achats aux ventes aussi dans le panneau » ; « il n'y a que les articles du compte » (celui de l'onglet).
//  L'extension n'écrit JAMAIS la ligne `main` (§5). Sur SON « Oui », elle range le lien dans SA ligne `vrm_liens_ext`
//  (comparer-et-échanger sur `data.rev`, relue avant : une lecture ratée n'écrit rien) :
//    { v:1, l: { '<cible>': { at, op:'relier'|'delier', achat:'<n° de transaction>', compte:'<compte Vinted>', item?, lot?, achatVu? } }, at }
//  cible = 'a:<item_id>' (annonce) · 'v:<n° de vente>' (vente) · 'ea:<id de fiche préparée>'. Des IDENTITÉS, jamais un titre.
//  L'app REPREND ce qui est plus récent que `vrm_liens_ext_lu` (dans `main`) et l'écrit par SES écritures : buyFromId + l'instantané
//  `buyFrom` ; JAMAIS un prix (le reçu de CET achat se pose seul ensuite, src/prixAchatRecu.js ; un lot reste « à saisir », jamais
//  divisé). Un article d'un autre compte n'est jamais touché. Une annulation dans le panneau = le lien d'avant, reposé (plus récent).
// ════════════════════════════════════════════════════════════════════════════
export const LIGNE_LIENS_EXT = 'vrm_liens_ext', CLE_LIENS_LU = 'vrm_liens_ext_lu', LIENS_EXT_MAX = 300;
const objetL = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const RE_CIBLE = /^(?:a:\d{4,20}|v:\d{4,20}|ea:[\w-]{1,80})$/, RE_TX = /^\d{4,20}$/, RE_CPT = /^\d{1,20}$/;
export const cibleLienValide = (c) => RE_CIBLE.test(String(c || ''));
const txtL = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const lotTitre = (t) => /^lot\b/i.test(String(t || '').trim());
// Une entrée de la ligne, revérifiée (rien d'autre ne voyage).
export function entreeLienValide(c, x) {
  if (!cibleLienValide(c) || !x || !(x.op === 'relier' || x.op === 'delier') || !RE_TX.test(String(x.achat || '')) || !RE_CPT.test(String(x.compte || '')) || !(Number(x.at) > 0)) return null;
  const vu = objetL(x.achatVu);
  return { at: Number(x.at), op: x.op, achat: String(x.achat), compte: String(x.compte), ...(RE_TX.test(String(x.item || '')) ? { item: String(x.item) } : {}),
    lot: x.lot === true || lotTitre(vu.titre), achatVu: { titre: txtL(vu.titre, 200), date: txtL(vu.date, 40), photo: /^https:\/\/[\w.-]+\//.test(String(vu.photo || '')) ? String(vu.photo).slice(0, 600) : '', compte: txtL(vu.compte, 60) },
    ...(x.art ? { art: { titre: txtL(objetL(x.art).titre, 200), photo: /^https:\/\/[\w.-]+\//.test(String(objetL(x.art).photo || '')) ? String(objetL(x.art).photo).slice(0, 600) : '' } } : {}) };
}
// La ligne d'après SON « Oui ». `lu` et les dates déjà rangées bornent l'heure (une horloge en retard n'efface jamais un geste).
export function ligneAvecLien(ext, { cible, op, achat, compte, item = '', lot = false, achatVu = null, art = null, lu = 0, maintenant = Date.now() } = {}) {
  const e = objetL(ext), l = {};
  for (const [c, x] of Object.entries(objetL(e.l))) { const v = entreeLienValide(c, x); if (v && v.at > (Number(lu) || 0)) l[c] = v; }
  const at = Math.max(maintenant, (Number(lu) || 0) + 1, ...Object.values(l).map((x) => x.at + 1));
  const n = entreeLienValide(cible, { at, op, achat, compte, item, lot, achatVu, art });
  if (!n) return null;
  l[cible] = n;
  const garde = Object.entries(l).sort((a, b) => b[1].at - a[1].at).slice(0, LIENS_EXT_MAX);
  return { v: 1, l: Object.fromEntries(garde), at };
}
// L'instantané posé sur l'article : ce que Vinted a dit de l'achat, SANS PRIX (le reçu le pose ensuite ; un lot : à saisir).
export const instantaneAchat = (x) => ({ title: x.achatVu.titre, date: x.achatVu.date, photo: x.achatVu.photo, price: null, devise: 'EUR', account: x.achatVu.compte, via: 'panneau', ...(x.lot ? { lot: true, aSaisir: true } : {}) });
const videL = (v) => v == null || String(v).trim() === '';
const nombreL = (v) => { if (videL(v)) return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
// Délier : la règle de l'app (src/relierAutreAchat.js `patchDelier`) — le prix part seulement s'il venait de CE lien.
export function patchDelierLien(e) {
  if (!e || videL(e.buyFromId)) return null;
  const pose = nombreL(e.buyFrom && e.buyFrom.price), prix = nombreL(e.buyPrice);
  const duLien = prix == null || (pose != null && Math.abs(prix - pose) < 0.005) || (e.buyPriceSource === 'recu' && String(e.buyPriceRecuTx || '') === String(e.buyFromId));
  return { buyFromId: null, buyFrom: null, ...(duLien ? { buyPrice: '', ...(e.buyPriceSource != null || e.buyPriceRecuTx != null ? { buyPriceSource: null, buyPriceRecuTx: null } : {}) } : {}) };
}
// Où vit le lien de CETTE cible : { k, id, entree } — la fiche de l'annonce (celle d'une vente si son annonce a une fiche),
// la vente, la fiche préparée. `compte` : l'article d'un autre compte ⇒ null (jamais touché).
export function porteurLien(cible, x, { fiches = {}, ventes = {}, neuves = {} } = {}) {
  const [g, id] = [String(cible).split(':')[0], String(cible).slice(String(cible).indexOf(':') + 1)];
  const autre = (acc) => !videL(acc) && String(acc) !== String(x.compte);
  if (g === 'a') { const f = objetL(fiches)[id]; if (f && autre(f.accountId)) return null; return { k: 'vinted_annonce_numeros', id, entree: f || null }; }
  if (g === 'ea') { const f = objetL(neuves)[id]; if (!f || f.retireeAt || (f.site && f.site !== 'vinted') || autre(f.compte)) return null; return { k: 'vrm_fiches_neuves', id, entree: f }; }
  if (g === 'v') { const f = x.item ? objetL(fiches)[x.item] : null; if (f && autre(f.accountId)) return null; if (f) return { k: 'vinted_annonce_numeros', id: x.item, entree: f }; return { k: 'vinted_sale_overrides', id, entree: objetL(ventes)[id] || null }; }
  return null;
}
// Ce que l'app reprend : { ops, at, n } — des opérations du moteur des gestes (src/gesteAnnulable.js), par identité.
export function liensARependre({ lu = 0, fiches = {}, ventes = {}, neuves = {} } = {}, ext) {
  const e = objetL(ext), L = Number(lu) || 0, ops = [], vus = new Set();
  const entrees = Object.entries(objetL(e.l)).map(([c, x]) => [c, entreeLienValide(c, x)]).filter(([, x]) => x && x.at > L).sort((a, b) => a[1].at - b[1].at);
  let at = L;
  for (const [c, x] of entrees) {
    at = Math.max(at, x.at);
    const p = porteurLien(c, x, { fiches, ventes, neuves }); if (!p) continue;
    const cle = p.k + '|' + p.id; if (vus.has(cle)) continue; vus.add(cle);   // un article, un geste par reprise (le plus ancien d'abord ; le suivant attend)
    const f = p.entree;
    if (x.op === 'relier') {
      if (f && String(f.buyFromId || '') === x.achat) continue;
      const bf = instantaneAchat(x);
      // Un autre achat déjà dessus : CHANGER — son prix part seulement s'il venait de son lien (`patchDelierLien`).
      const avantLien = f && !videL(f.buyFromId) ? patchDelierLien(f) || {} : {};
      const champs = { ...avantLien, buyFromId: x.achat, buyFrom: bf };
      if (f) ops.push({ k: p.k, type: 'champs', id: p.id, apres: champs, avant: Object.fromEntries(Object.keys(champs).map((k) => [k, f[k]])) });
      else if (p.k === 'vinted_annonce_numeros') ops.push({ k: p.k, type: 'cle', id: p.id, apres: { title: (x.art && x.art.titre) || '', photo: (x.art && x.art.photo) || null, accountId: x.compte, buyFromId: x.achat, buyFrom: bf }, avant: undefined });
      else if (p.k === 'vinted_sale_overrides') ops.push({ k: p.k, type: 'cle', id: p.id, apres: { buyFromId: x.achat, buyFrom: bf }, avant: undefined });
    } else {
      if (!f || String(f.buyFromId || '') !== x.achat) continue;   // délier seulement CE lien
      const patch = patchDelierLien(f); if (!patch) continue;
      ops.push({ k: p.k, type: 'champs', id: p.id, apres: patch, avant: Object.fromEntries(Object.keys(patch).map((k) => [k, f[k]])) });
    }
  }
  return { ops, at, n: entrees.length };
}
// Le lien que le panneau MONTRE : ce qu'il a posé et que l'app n'a pas encore repris, sinon ce que l'app a écrit.
export function lienMontre(cible, { lu = 0, fiches = {}, ventes = {}, neuves = {}, item = '', compte = '' } = {}, ext) {
  const x = entreeLienValide(cible, objetL(objetL(ext).l)[cible]);
  if (x && x.at > (Number(lu) || 0)) return x.op === 'relier' ? { achat: x.achat, titre: x.achatVu.titre, attente: true } : null;
  const p = porteurLien(cible, { compte, item }, { fiches, ventes, neuves }), f = p && p.entree;
  return f && !videL(f.buyFromId) ? { achat: String(f.buyFromId), titre: txtL(f.buyFrom && f.buyFrom.title, 200), attente: false } : null;
}
