// ════════════════════════════════════════════════════════════════════════════
// LES CHIFFRES eBAY (9 déc., lot ebay-chiffres — Julien : « fais tout »). Règles PURES de deux blocs de
// eBay → Chiffres (src/ebay/ChiffresEbay.jsx) ; le troisième (« Où cette paire te rapporte le plus ») est la
// règle qui existe déjà (src/ouVendre.js), jamais recopiée ici.
//
//   2. « Ce qui part vite sur eBay » — d'après SES ventes : délai MÉDIAN entre la mise en ligne de l'annonce et la
//      vente, par modèle · marque · taille, eBay contre Vinted.
//      · eBay : une vente = une ligne de commande payée et engagée (`commandeEbayEngagee`), son annonce par SON
//        n° d'annonce (`legacyItemId`) — la date de mise en ligne est le `StartTime` LU chez eBay (`ebay_listings`,
//        `depuis`), jamais une date devinée ; la marque et la taille LUES viennent de l'annonce Vinted RELIÉE à cette
//        annonce eBay (`vrm_ebay_liens`, posé sur SON geste ou à la publication) — jamais d'un titre voisin (§5).
//      · Vinted : les lignes du relevé de Ventes (`lignesDuReleve`, la règle de Statistiques, src/lignesReleve.js).
//      · Un groupe ne se COMPARE que si chaque site y a au moins `SEUIL_CONCLUSION` (5) ventes datées : sinon il
//        est montré et DIT (« 2 ventes, pas assez pour comparer ») — jamais une tendance inventée, jamais un %.
//   3. « Le relevé eBay du mois » — les lignes eBay de `ventesDeclarables` (App.jsx, LE propriétaire du CA déclaré :
//      daté au VERSEMENT, `montantRecuEbay`) d'UN mois, plus la sponsorisation LUE chez eBay (Finances,
//      `ebay_versements.commandes[n°].autresFrais`). Rien n'est recalculé : le reçu est la somme des montants
//      que la règle a posés ; leur prix de vente (`ca`, 18 déc. : CA au brut) est COMPARÉ au centime à la ligne publiée par Argent (`vinted_urssaf_mois`,
//      `mois[].par.eBay`) — un écart est dit, jamais lissé.
// « Pas su » ≠ 0 : `undefined` en cours · `null` pas su · valeur lue. Aucun prix n'est produit ici (refusé, §3).
// Exécuté par scripts/audit-ebay-chiffres.cjs (+ --mutation).
// ════════════════════════════════════════════════════════════════════════════
import { sansFormule } from '../celluleCsv.js';   // (29 déc., revue) aucune cellule d'export n'est une formule
import { delaisPar } from '../statsVentes.js';
import { SEUIL_CONCLUSION } from '../vendrePlus.js';

export const SEUIL_COMPARER = SEUIL_CONCLUSION;
export const AXES_VITE_EBAY = Object.freeze(['modele', 'marque', 'taille']);
const CLE_AXE = { modele: (l) => l.modele, marque: (l) => l.marqueLue, taille: (l) => l.taille };
const ID_ANNONCE = /^\d{6,19}$/;
const str = (v) => String(v == null ? '' : v).trim();
const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(str(v)); return Number.isFinite(t) && t > 0 ? t : null; };
const cts = (x) => { const n = Number(x); return x == null || x === '' || !Number.isFinite(n) ? null : Math.round(n * 100); };

// ── 2. CE QUI PART VITE ─────────────────────────────────────────────────────
// La date de mise en ligne de chaque annonce eBay LUE : les lignes `ebay_listings` de chaque compte
// ({ items: [{ itemId, depuis }] }). Une ligne pas lue (undefined) ⇒ ses annonces ne sont pas datées (jamais 0).
export function debutsEbay(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {};
  for (const x of lignes) {
    const items = x && Array.isArray(x.items) ? x.items : (x && x.ligne && Array.isArray(x.ligne.items) ? x.ligne.items : []);
    for (const a of items) {
      const id = str(a && a.itemId); const t = ms(a && (a.depuis || a.startTime || a.debut));
      if (!ID_ANNONCE.test(id) || t == null) continue;
      if (out[id] == null || t < out[id]) out[id] = t;   // la PREMIÈRE mise en ligne lue de cette annonce
    }
  }
  return out;
}

// Les ventes eBay en lignes de délai. commandes : les commandes eBay (tous comptes) · null (pas su).
// debuts : { itemId: ms } ; liens : `vrm_ebay_liens` ({ itemId: { pairId } }) ; items : les annonces Vinted
// lues (`lireExtrasRepartition().items`, { id: { brand, size } }) ; engagee : `commandeEbayEngagee` ;
// cles : `clesVenteStats` (App.jsx) — la même clé de modèle et de taille que Statistiques.
export function lignesEbayVendues(commandes, { debuts = null, liens = null, items = null, engagee = null, cles = null, marques = null } = {}) {
  if (commandes === undefined) return undefined;
  if (!Array.isArray(commandes)) return null;
  const out = [];
  for (const o of commandes) {
    if (!o || !str(o.orderId) || str(o.orderPaymentStatus).toUpperCase() !== 'PAID') continue;
    if (typeof engagee === 'function' && !engagee(o)) continue;
    const ts = ms(o.creationDate);
    if (ts == null) continue;
    for (const li of (Array.isArray(o.lineItems) ? o.lineItems : [])) {
      const itemId = str(li && (li.legacyItemId || li.itemId));
      if (!ID_ANNONCE.test(itemId)) continue;   // sans n° d'annonce : aucune identité, la vente n'entre pas
      const d = debuts && Number.isFinite(debuts[itemId]) ? debuts[itemId] : null;
      const lien = liens && liens[itemId] && typeof liens[itemId] === 'object' ? liens[itemId] : null;
      const it = lien && lien.pairId && items ? items[str(lien.pairId)] || null : null;
      const titre = str(li && li.title);
      const k = typeof cles === 'function' ? cles(titre, it) : { modele: '', taille: '' };
      out.push({ plateforme: 'eBay', id: 'ebay:' + str(o.orderId) + ':' + itemId, itemId, sku: str(li && li.sku), compte: str(o._compte) || 'principal', ts, enLigne: d != null && d <= ts ? d : null, titre, modele: k.modele || '', taille: k.taille || '', marqueLue: str(it && it.brand) || str(o._marqueEbay) || (marques && typeof marques[itemId] === 'string' ? str(marques[itemId]) : '') });
    }
  }
  return out;
}

// La comparaison par groupe. eBay et Vinted : des lignes { ts, enLigne, modele, marqueLue, taille } (null = pas su).
//   → { axe, ebay: {n, nDelai, mediane}, vinted: {…}, groupes: [{ k, ebay, vinted, verdict }], global: { verdict } }
//   verdict : 'ebay' (part plus vite sur eBay) · 'vinted' · 'egal' · 'peu' (pas assez pour comparer) · 'seul' (un site).
const resume = (D) => (D ? { n: D.n, nDelai: D.nDelai || 0, mediane: D.mediane != null ? D.mediane : null } : null);
export function verdictVite(e, v, min = SEUIL_COMPARER) {
  const ne = e ? e.nDelai : 0, nv = v ? v.nDelai : 0;
  if (!ne || !nv) return 'seul';
  if (ne < min || nv < min) return 'peu';
  if (e.mediane < v.mediane) return 'ebay';
  if (e.mediane > v.mediane) return 'vinted';
  return 'egal';
}
export function comparerVite(ebay, vinted, axe = 'modele', { min = SEUIL_COMPARER, max = 8 } = {}) {
  if (ebay === undefined || vinted === undefined) return undefined;
  if (ebay === null || vinted === null) return null;
  const cle = CLE_AXE[axe] || CLE_AXE.modele;
  const De = delaisPar(ebay, cle), Dv = delaisPar(vinted.filter((l) => l && l.plateforme === 'Vinted'), cle);
  const par = new Map();
  for (const g of De.groupes) par.set(g.k, { k: g.k, ebay: resume(g), vinted: null });
  for (const g of Dv.groupes) { const x = par.get(g.k) || { k: g.k, ebay: null, vinted: null }; x.vinted = resume(g); par.set(g.k, x); }
  // Seuls les groupes que les DEUX sites ont vendus : « contre » demande deux côtés.
  const groupes = [...par.values()].filter((x) => x.ebay && x.ebay.n > 0 && x.vinted && x.vinted.n > 0)
    .map((x) => ({ ...x, verdict: verdictVite(x.ebay, x.vinted, min) }))
    .sort((a, b) => (a.verdict === 'peu') - (b.verdict === 'peu') || (b.ebay.nDelai + b.vinted.nDelai) - (a.ebay.nDelai + a.vinted.nDelai) || (a.k < b.k ? -1 : 1))
    .slice(0, max);
  const e = resume(De), v = resume(Dv);
  return { axe, min, ebay: e, vinted: v, groupes, global: { verdict: verdictVite(e, v, min) }, nonDateesEbay: De.n - De.nDelai };
}

// ── 3. LE RELEVÉ eBAY DU MOIS ───────────────────────────────────────────────
// finances : `ebay_versements.commandes` de chaque compte fusionnées ({ n°: { autresFrais, … } }) · null (pas lues).
// Rend la sponsorisation LUE d'une commande (centimes), ou null (Finances n'a pas vu cette commande).
const pubDe = (finances, orderId) => {
  const c = finances && finances[orderId];
  if (!c || typeof c !== 'object') return null;
  const v = cts(c.autresFrais == null ? 0 : c.autresFrais);
  return v == null ? null : v;
};
// Les mois qui ont au moins une ligne eBay, le plus récent d'abord (+ le mois courant).
export function moisDuReleve(decl, ymCourant) {
  const s = new Set(ymCourant ? [ymCourant] : []);
  if (decl && Array.isArray(decl.lignes)) for (const l of decl.lignes) if (l && l.plateforme === 'eBay' && l.ym) s.add(l.ym);
  return [...s].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
}
// La part eBay publiée par Argent pour ce mois : { n, c } (centimes) · null (pas publiée ou eBay pas lu).
export function partPubliee(ligne, ym) {
  if (!ligne || !Array.isArray(ligne.mois)) return null;
  if (ligne.sources && ligne.sources.eBay && ligne.sources.eBay !== 'lu') return null;
  const m = ligne.mois.find((x) => x && x.ym === ym);
  if (!m) return { n: 0, c: 0 };
  const p = m.par && m.par.eBay;
  return p ? { n: Number(p.n) || 0, c: cts(p.ca) || 0 } : { n: 0, c: 0 };
}
// decl : la sortie de `ventesDeclarables` (undefined en cours · null pas su) ; ymDe : le mois de Paris d'un ts.
export function releveMoisEbay({ decl, ym, finances = null, publie = undefined, ymDe = null } = {}) {
  if (decl === undefined) return undefined;
  if (!decl || !Array.isArray(decl.lignes) || !ym) return null;
  const lignes = [];
  let cRecu = 0, cFrais = 0, cPub = 0, nPub = 0, nFrais = 0, cCa = 0;
  for (const l of decl.lignes) {
    if (!l || l.plateforme !== 'eBay' || l.ym !== ym) continue;
    const orderId = String(l.id || '').replace(/^ebay:/, '');
    const recu = cts(l.eur), frais = cts(l.frais), pub = pubDe(finances, orderId);
    if (recu == null) continue;   // impossible pour une ligne de la règle (montant sûr) — gardé hors du total si jamais
    cRecu += recu;
    // (18 déc., décision de Julien — B1) Le CA déclaré publié par Argent est au PRIX DE VENTE (`ca`, avant frais eBay).
    cCa += cts(l.ca != null ? l.ca : l.eur);
    if (frais != null) { cFrais += frais; nFrais += 1; }
    if (pub != null) { cPub += pub; nPub += 1; }
    lignes.push({ id: l.id, orderId, ts: Number.isFinite(l.ts) ? l.ts : null, tsVente: Number.isFinite(l.tsVente) ? l.tsVente : null, dateeAu: l.declaree ? 'declaration' : (l.dateeAu || 'commande'), titre: str(l.titre), cRecu: recu, cFrais: frais, cPub: pub });
  }
  lignes.sort((a, b) => (b.ts || 0) - (a.ts || 0) || (a.orderId < b.orderId ? -1 : 1));
  // À part, et NOMMÉES (le total devient « au moins ») : les ventes eBay du mois que la règle a écartées
  // (remboursement partiel, frais pas lus, autre devise), datées de leur commande.
  const mDe = typeof ymDe === 'function' ? ymDe : null;
  const aPart = (decl.ecartees || []).filter((x) => x && x.plateforme === 'eBay' && x.ts != null && mDe && mDe(x.ts) === ym)
    .map((x) => ({ id: x.id, orderId: String(x.id || '').replace(/^ebay:/, ''), raison: str(x.raison), titre: str(x.titre) }));
  const aDater = (decl.aDater || []).filter((x) => x && x.plateforme === 'eBay').length;
  // Écartées SANS date (remboursement partiel : la règle ne garde pas la date) : leur mois n'est pas su — dites à part.
  const aPartSansMois = (decl.ecartees || []).filter((x) => x && x.plateforme === 'eBay' && x.ts == null).length;
  const pub = publie === undefined ? undefined : publie;
  const accord = pub == null ? null : (pub.c === cCa && pub.n === lignes.length);
  return {
    ym, lignes, n: lignes.length, cRecu, cCa, cFrais, nFrais, cPub, nPub,
    pubComplete: nPub === lignes.length, partiel: aPart.length > 0, aPart, aDater, aPartSansMois,
    finances: finances ? 'lu' : 'pasSu', publie: pub, accord,
  };
}

// ── L'EXPORT (CSV et PDF) — les textes arrivent par `t` (tr de l'écran), jamais en dur ici ─────────────
const eurCsv = (c) => (c == null ? '' : (c < 0 ? '-' : '') + String(Math.floor(Math.abs(c) / 100)) + ',' + String(Math.abs(c) % 100).padStart(2, '0'));
const jourIso = (t) => { if (t == null) return ''; const d = new Date(t); return d.toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }); };
export function csvReleveEbay(R, t) {
  // (29 déc., revue) une cellule n'est JAMAIS une formule (« +boîte Nike », « =HYPERLINK(…) ») — LA règle des exports (src/celluleCsv.js).
  const e = (v) => { const s = sansFormule(v); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const L = [];
  L.push([t('ebc.csv.titre', { mois: R.ym })]);
  L.push([t('ebc.csv.ventes'), String(R.n)]);
  L.push([t('ebc.csv.recu'), (R.partiel ? t('ebc.auMoins') + ' ' : '') + eurCsv(R.cRecu)]);
  L.push([t('ebc.csv.frais'), eurCsv(R.cFrais)]);
  L.push([t('ebc.csv.pub'), R.nPub ? (R.pubComplete ? '' : t('ebc.auMoins') + ' ') + eurCsv(R.cPub) : '—']);
  if (R.aPart.length) L.push([t('ebc.csv.aPart'), String(R.aPart.length)]);
  L.push([]);
  L.push([t('ebc.csv.c.versement'), t('ebc.csv.c.vente'), t('ebc.csv.c.commande'), t('ebc.csv.c.article'), t('ebc.csv.c.frais'), t('ebc.csv.c.pub'), t('ebc.csv.c.recu'), t('ebc.csv.c.datee')]);
  for (const l of R.lignes) L.push([jourIso(l.ts), jourIso(l.tsVente), l.orderId, l.titre, eurCsv(l.cFrais), l.cPub == null ? '' : eurCsv(l.cPub), eurCsv(l.cRecu), t('ebc.datee.' + l.dateeAu)]);
  if (R.aPart.length) { L.push([]); L.push([t('ebc.csv.aPart')]); for (const x of R.aPart) L.push(['', '', x.orderId, x.titre, '', '', '', x.raison]); }
  return '﻿' + L.map((r) => r.map(e).join(';')).join('\r\n') + '\r\n';
}
export async function pdfReleveEbay(R, t, { PDFLib = null } = {}) {
  const PL = PDFLib || await import('pdf-lib');
  const { PDFDocument, StandardFonts, rgb } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(t('ebc.csv.titre', { mois: R.ym }));
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const ENCRE = rgb(0.11, 0.11, 0.12), GRIS = rgb(0.42, 0.42, 0.45), FILET = rgb(0.86, 0.86, 0.88);
  const A4 = [595.28, 841.89], M = 40, [W, H] = A4;
  const ok = (ch) => { try { f.encodeText(ch); return true; } catch (_) { return false; } };
  const propre = (s) => { let o = ''; for (const ch of String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[  ]/g, ' ').replace(/[−—]/g, '-').replace(/[\r\n\t]+/g, ' ')) o += ok(ch) ? ch : (ok(ch.normalize('NFD')[0]) ? ch.normalize('NFD')[0] : ''); return o; };
  const borne = (s, font, sz, mx) => { let x = propre(s); if (font.widthOfTextAtSize(x, sz) <= mx) return x; while (x.length > 1 && font.widthOfTextAtSize(x + '...', sz) > mx) x = x.slice(0, -1); return x + '...'; };
  let page = doc.addPage(A4); let y = H - M;
  const txt = (s, x, yy, { font = f, sz = 9, c = ENCRE, droite = false, mx = null } = {}) => { const v = mx ? borne(s, font, sz, mx) : propre(s); page.drawText(v, { x: droite ? x - font.widthOfTextAtSize(v, sz) : x, y: yy, size: sz, font, color: c }); };
  const eur = (c) => (c == null ? '-' : eurCsv(c) + ' EUR');
  txt(t('ebc.csv.titre', { mois: R.ym }), M, y - 8, { font: fb, sz: 17 }); y -= 34;
  const resumeL = [[t('ebc.csv.ventes'), String(R.n)], [t('ebc.csv.recu'), (R.partiel ? t('ebc.auMoins') + ' ' : '') + eur(R.cRecu)], [t('ebc.csv.frais'), eur(R.cFrais)], [t('ebc.csv.pub'), R.nPub ? (R.pubComplete ? '' : t('ebc.auMoins') + ' ') + eur(R.cPub) : '-']];
  if (R.aPart.length) resumeL.push([t('ebc.csv.aPart'), String(R.aPart.length)]);
  for (const [k, v] of resumeL) { txt(k, M, y, { sz: 10 }); txt(v, M + 300, y, { sz: 10, font: fb, droite: true }); y -= 6; page.drawLine({ start: { x: M, y }, end: { x: M + 300, y }, thickness: 0.5, color: FILET }); y -= 12; }
  y -= 10;
  const X = [M, M + 62, M + 170, M + 375, M + 430, M + 515];
  const tete = () => { [t('ebc.csv.c.versement'), t('ebc.csv.c.commande'), t('ebc.csv.c.article')].forEach((h, i) => txt(h, X[i], y, { font: fb, sz: 8, c: GRIS })); txt(t('ebc.csv.c.frais'), X[4], y, { font: fb, sz: 8, c: GRIS, droite: true }); txt(t('ebc.csv.c.recu'), X[5], y, { font: fb, sz: 8, c: GRIS, droite: true }); y -= 5; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: FILET }); y -= 11; };
  tete();
  for (const l of R.lignes) {
    if (y < M + 20) { page = doc.addPage(A4); y = H - M; tete(); }
    txt(jourIso(l.ts), X[0], y, { sz: 8 }); txt(l.orderId, X[1], y, { sz: 8, mx: 100 }); txt(l.titre, X[2], y, { sz: 8, mx: 195 });
    txt(eurCsv(l.cFrais), X[4], y, { sz: 8, droite: true }); txt(eurCsv(l.cRecu), X[5], y, { sz: 8, droite: true }); y -= 12;
  }
  if (!R.lignes.length) { txt(t('ebc.releve.vide'), M, y, { c: GRIS }); y -= 14; }
  return doc.save();
}
