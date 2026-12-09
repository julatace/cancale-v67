// ════════════════════════════════════════════════════════════════════════════
// eBay : VENDRE UN LOT · BOÎTE ET ACCESSOIRES · DÉFAUTS (9 déc., lot ebay-lot-boite-defauts)
// Règles PURES (aucune lecture, aucune écriture) : l'app (src/ecrans/Ebay.jsx), la route
// (api/ebay.js) et l'app « vendu » (src/App.jsx) les importent — une règle, un propriétaire.
// Récit : docs/passation/2026-12-09-ebay-lot-boite-defauts.md.
//
// 1. LE LOT. Plusieurs articles choisis par SES touchers, par IDENTITÉ (leur N°), jamais par
//    ressemblance. L'annonce porte le SKU `VRM-LOT-12-15-B7` : c'est eBay lui-même qui garde la
//    liste des N° du lot (aucune ligne en base, la même sur tous ses appareils). Vendue ⇒ chaque
//    N° de ce SKU est vendu par les chemins existants (`numerosLigneEbay`, App.jsx).
//    Le prix est SA saisie ; la somme des prix mini est montrée comme plancher, couverture dite.
// 2. BOÎTE ET ACCESSOIRES, par article : quatre cases. Cochée ⇒ dite dans la description, et
//    posée dans la caractéristique eBay qui lui correspond SI la catégorie en a une avec « oui »
//    dans sa liste. Pas cochée ⇒ RIEN n'est dit (inconnu ne vaut ni oui ni non).
// 3. LES DÉFAUTS, par article : SON texte + une de SES photos. En tête de la description, dans un
//    bloc net, et dans `ConditionDescription`. Aucun défaut saisi ⇒ aucun bloc, aucune phrase :
//    VRM n'écrit jamais « sans défaut » ni n'en invente un.
// ════════════════════════════════════════════════════════════════════════════

export const CLE_DETAILS_EBAY = 'vrm_ebay_details';   // { [cleNum]: { acc: {boite:true…}, defauts: [{texte, photo}], at } }
export const ACCESSOIRES = Object.freeze(['boite', 'etiquettes', 'accessoires', 'facture']);
export const DEFAUTS_MAX = 10;
export const DEFAUT_TEXTE_MAX = 140;
export const LOT_MIN = 2;
export const LOT_MAX = 12;
export const SKU_MAX = 50;                 // la longueur d'un SKU chez eBay
export const PHOTOS_MAX = 24;              // les photos d'une annonce eBay
export const COND_DESC_MAX = 1000;         // ConditionDescription, borne d'eBay
export const PREFIXE_LOT = 'VRM-LOT-';

const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);
export const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const urlPhoto = (u) => { const s = String(u == null ? '' : u).trim(); return /^https?:\/\/\S+$/.test(s) ? s : ''; };
const texte1 = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// ── Les détails d'UN article, relus champ par champ (jamais recopiés tels quels) ──
export function detailsPropres(d) {
  const o = obj(d) || {};
  const acc = {};
  const a = obj(o.acc) || {};
  for (const k of ACCESSOIRES) if (a[k] === true) acc[k] = true;
  const defauts = (Array.isArray(o.defauts) ? o.defauts : [])
    .map((x) => (obj(x) ? { texte: texte1(x.texte, DEFAUT_TEXTE_MAX), photo: urlPhoto(x.photo) } : null))
    .filter((x) => x && x.texte)
    .slice(0, DEFAUTS_MAX);
  return { acc, defauts };
}
export const detailsVides = (d) => { const p = detailsPropres(d); return !Object.keys(p.acc).length && !p.defauts.length; };
export const detailsDe = (store, num) => { const s = obj(store); const k = cleNum(num); return detailsPropres(s && k ? s[k] : null); };
// Le registre après SON geste sur UN article (par son N°). Vide ⇒ la clé est retirée.
export function avecDetails(store, num, d, maintenant = Date.now()) {
  const k = cleNum(num);
  const out = { ...(obj(store) || {}) };
  if (!k || !NUM_OK.test(k)) return out;
  const p = detailsPropres(d);
  if (!Object.keys(p.acc).length && !p.defauts.length) delete out[k];
  else out[k] = { ...p, at: maintenant };
  return out;
}

// ── LE LOT : son SKU, et les N° qu'un SKU lu chez eBay désigne ──────────────
// Un N° illisible, en double, trop peu ou trop d'articles, ou un SKU trop long ⇒ '' (rien ne part).
export function skuLot(numeros) {
  if (!Array.isArray(numeros)) return '';
  const l = numeros.map(cleNum);
  if (l.length < LOT_MIN || l.length > LOT_MAX) return '';
  if (l.some((k) => !k || !NUM_OK.test(k))) return '';
  if (new Set(l).size !== l.length) return '';
  const s = PREFIXE_LOT + l.join('-');
  return s.length <= SKU_MAX ? s : '';
}
// STRICT, comme `numDeSkuEbay` : « VRM-LOT-12-15 » et rien d'autre ; null si ce n'est pas un lot.
export function numerosDeSkuLot(sku) {
  const m = /^\s*VRM-LOT-((?:[A-Z]{1,3})?\d{1,6}(?:-(?:[A-Z]{1,3})?\d{1,6})+)\s*$/i.exec(String(sku == null ? '' : sku));
  if (!m) return null;
  const l = m[1].split('-').map(cleNum);
  if (l.length < LOT_MIN || l.length > LOT_MAX || l.some((k) => !NUM_OK.test(k)) || new Set(l).size !== l.length) return null;
  return l;
}

// Les photos du lot : la 1re de chaque article d'abord, puis la 2e… (chaque article montré), 24 au plus.
export function photosDuLot(articles, max = PHOTOS_MAX) {
  const listes = (Array.isArray(articles) ? articles : []).map((a) => (Array.isArray(a && a.photos) ? a.photos.map(urlPhoto).filter(Boolean) : []));
  const out = [], vus = new Set();
  for (let i = 0; out.length < max && listes.some((l) => i < l.length); i++) {
    for (const l of listes) { if (i < l.length && !vus.has(l[i]) && out.length < max) { vus.add(l[i]); out.push(l[i]); } }
  }
  return out;
}
// Le plancher : la somme des prix mini CONNUS, et combien le sont. Aucun ⇒ totalC null (« — »).
const centimes = (v) => { if (v == null || typeof v === 'object' || typeof v === 'boolean') return null; const t = String(v).replace(/\s|€/g, '').replace(',', '.'); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };
export function plancherLot(articles) {
  const l = Array.isArray(articles) ? articles : [];
  let totalC = 0, connus = 0;
  for (const a of l) { const c = centimes(a && a.min); if (c != null) { totalC += c; connus++; } }
  return { totalC: connus ? totalC : null, connus, n: l.length, complet: l.length > 0 && connus === l.length };
}

// ── BOÎTE ET ACCESSOIRES → la caractéristique eBay qui leur correspond ──────
// Seulement une caractéristique QUE LA CATÉGORIE A, et seulement si sa liste porte un « oui » :
// la valeur est celle d'eBay, jamais écrite par VRM. Sinon : rien (dit dans la description seule).
const MOTIFS_ACC = {
  boite: /bo[iî]te d.?origine|emballage d.?origine|original (?:box|packaging)|with original box|originalverpackung|originalkarton|scatola original|confezione original|caja original|embalaje original/i,
  etiquettes: /avec [ée]tiquettes?|[ée]tiquettes? d.?origine|with (?:original )?tags|original tags|mit etikett|con etichett|con etiquetas/i,
  accessoires: /accessoires? d.?origine|avec accessoires|original accessor|with accessor|mit zubeh[öo]r|originalzubeh[öo]r|accessori original|con accessori|accesorios original|con accesorios/i,
  facture: /facture|re[çc]u d.?achat|receipt|invoice|with papers|papiers|rechnung|kaufbeleg|papiere|fattura|scontrino|factura|ticket de compra/i,
};
const OUI = /^(oui|yes|ja|s[iìí])$/i;
export function aspectsAccessoires(attributs) {
  const out = {};
  const l = Array.isArray(attributs) ? attributs : [];
  for (const k of ACCESSOIRES) {
    for (const a of l) {
      const nom = String((a && a.nom) || '');
      if (!nom || !MOTIFS_ACC[k].test(nom)) continue;
      const oui = (Array.isArray(a.valeurs) ? a.valeurs : []).find((v) => OUI.test(String(v).trim()));
      if (oui) { out[k] = { nom, valeur: String(oui) }; break; }
    }
  }
  return out;
}
// Les caractéristiques à ajouter : une case cochée chez CHAQUE article de l'annonce (un lot :
// tous), une caractéristique que la catégorie a — sans jamais écraser ce qu'il a choisi.
export function aspectsAvecAccessoires(aspects, correspondances, detailsArticles) {
  const out = { ...(obj(aspects) || {}) };
  const c = obj(correspondances) || {};
  const l = Array.isArray(detailsArticles) ? detailsArticles.map(detailsPropres) : [];
  if (!l.length) return out;
  for (const k of ACCESSOIRES) {
    const m = obj(c[k]);
    if (!m || !m.nom || !m.valeur) continue;
    if (!l.every((d) => d.acc[k] === true)) continue;
    const deja = out[m.nom];
    if (deja != null && (Array.isArray(deja) ? deja.some((x) => String(x).trim()) : String(deja).trim())) continue;
    out[m.nom] = m.valeur;
  }
  return out;
}

// ── LA DESCRIPTION eBAY et `ConditionDescription` ───────────────────────────
// `articles` : [{ num, titre, details }] (un seul pour une annonce simple) ; `lot` : vrai pour un lot ;
// `photos` : les photos qui partent (l'index « photo 3 » vient d'elles) ; `t` : la traduction.
// RIEN à ajouter (pas de lot, aucun défaut, aucune case) ⇒ le texte d'avant AU CARACTÈRE PRÈS.
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function composerDescription({ texte = '', articles = [], lot = false, photos = [], t }) {
  const T = typeof t === 'function' ? t : (k) => k;
  const arts = (Array.isArray(articles) ? articles : []).map((a) => ({ num: cleNum(a && a.num), titre: texte1(a && a.titre, 80), d: detailsPropres(a && a.details) }));
  const ph = (Array.isArray(photos) ? photos : []).map(urlPhoto);
  const defauts = [];
  for (const a of arts) for (const x of a.d.defauts) {
    const i = x.photo ? ph.indexOf(x.photo) : -1;
    defauts.push({ num: a.num, texte: x.texte, photo: i >= 0 ? x.photo : '', n: i >= 0 ? i + 1 : null });
  }
  const accDe = (d) => ACCESSOIRES.filter((k) => d.acc[k]).map((k) => T('ebld.acc.' + k));
  const unAcc = arts.some((a) => accDe(a.d).length);
  const base = String(texte == null ? '' : texte);
  if (!lot && !defauts.length && !unAcc) return { description: base, conditionDescription: '', ajoute: false };
  const pref = (num) => (lot && num ? 'N°' + num + ' : ' : '');
  const h = [];
  if (defauts.length) {
    h.push('<div style="border:2px solid #333;border-radius:8px;padding:10px 14px;margin:0 0 14px">');
    h.push('<p style="margin:0 0 6px;font-weight:bold">' + esc(T('ebld.d.defauts')) + '</p><ul style="margin:0;padding-left:20px">');
    for (const x of defauts) h.push('<li>' + esc(pref(x.num) + x.texte) + (x.n ? ' (' + esc(T('ebld.d.photo', { n: String(x.n) })) + ')' : '') + '</li>');
    h.push('</ul>');
    const imgs = defauts.filter((x) => x.photo);
    if (imgs.length) h.push('<p style="margin:8px 0 0">' + imgs.map((x) => '<img src="' + esc(x.photo) + '" alt="" style="width:160px;max-width:45%;margin:0 6px 6px 0;border-radius:6px">').join('') + '</p>');
    h.push('</div>');
  }
  if (base.trim()) h.push('<p>' + esc(base).replace(/\r?\n/g, '<br>') + '</p>');
  if (lot) {
    h.push('<p style="font-weight:bold">' + esc(T('ebld.d.lot', { n: String(arts.length) })) + '</p><ul>');
    for (const a of arts) { const ac = accDe(a.d); h.push('<li>' + esc('N°' + a.num + (a.titre ? ' — ' + a.titre : '')) + (ac.length ? ' · ' + esc(T('ebld.d.fourni', { liste: ac.join(', ') })) : '') + '</li>'); }
    h.push('</ul>');
  } else if (unAcc) {
    h.push('<p>' + esc(T('ebld.d.fourni', { liste: accDe(arts[0].d).join(', ') })) + '</p>');
  }
  const cd = defauts.length ? (T('ebld.d.defauts') + ' : ' + defauts.map((x) => pref(x.num) + x.texte + (x.n ? ' (' + T('ebld.d.photo', { n: String(x.n) }) + ')' : '')).join(' ; ')).slice(0, COND_DESC_MAX) : '';
  return { description: h.join(''), conditionDescription: cd, ajoute: true };
}
// La garde du serveur : un texte simple, borné, sans balise.
export const conditionDescriptionPropre = (s) => texte1(s, COND_DESC_MAX);
