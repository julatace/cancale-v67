// Une base INVENTÉE pour les pages « Gestion » de l'extension : ventes, prix d'achat, charges, déclarations. Rien de réel.
// profil : 'neuf' (rien) · 'petit' · 'moyen' · 'gros'. Rend { main, pub, ext } sous la forme lue en base.
'use strict';
const J = 86400000, SITES = ['Vinted', 'eBay'];
const T = ['Nike Air Max 90 blanches 42', 'Adidas Samba OG noires 40', 'New Balance 550 crème 41', 'Puma Suede bleues 43', 'Asics Gel-Kayano 14 argent 42', 'Veste en jean Levi’s M', 'Robe midi à fleurs S', 'Sac bandoulière cuir camel', 'Pull en laine beige L', 'Salomon XT-6 grises 44'];
const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Puma', 'Asics', 'Levi’s', 'Sézane', 'Longchamp', 'Uniqlo', 'Salomon'];
const TAILLES = ['42', '40', '41', '43', '42', 'M', 'S', '', 'L', '44'], CATS = ['chaussures', 'chaussures', 'chaussures', 'chaussures', 'chaussures', 'vetements', 'vetements', 'sacs', 'vetements', 'chaussures'];
function hasard(g) { let a = g >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ymDe = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }).slice(0, 7), jourDe = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const r2 = (x) => Math.round(x * 100) / 100;
function base(profil = 'moyen', { maintenant = Date.now(), regime = 'micro', rythme = 'mensuel', declares = null, ebay = false } = {}) {
  const parMois = { neuf: 0, petit: 1.2, moyen: 26, gros: 210 }[profil], an = new Date(maintenant).getFullYear(), debut = new Date(an - 1, profil === 'petit' ? 20 : 2, 4).getTime(), R = hasard(77);
  const V = []; let k = 0;
  if (parMois) for (let t = debut; t < maintenant - J / 2; t += (30 * J / parMois) * (0.35 + R() * 1.3) * (1.25 - 0.5 * Math.sin((new Date(t).getMonth() - 6) / 12 * Math.PI) ** 2)) {
    const i = Math.floor(R() * 10), d = new Date(t); d.setHours([9, 12, 14, 18, 19, 20, 21, 22][Math.floor(R() * 8)], Math.floor(R() * 60), 12); const ts = d.getTime(); if (ts > maintenant) continue;
    const prix = r2(16 + R() * 58 + (i < 5 ? 24 : 0) + (R() > 0.94 ? 70 : 0)), eb = ebay && R() > 0.8, attente = 3 + Math.floor(R() * 7), verse = ts + attente * J, sansPrix = R() < 0.16;
    V.push({ k: k++, i, ts, prix, site: eb ? 'eBay' : 'Vinted', verse: verse < maintenant ? verse : null, achat: sansPrix ? null : r2(prix * (0.28 + R() * 0.34)), frais: R() > 0.88 ? 2.99 : 0, delai: Math.max(0.3, Math.floor(-Math.log(1 - R()) * 11)), sansDate: R() < 0.012, compte: profil === 'gros' ? ['shop_sophie', 'atelier_sophie', 'so_vintage'][Math.floor(R() * 3)] : 'shop_sophie' });
  }
  const fin = V.filter((v) => v.verse && !v.sansDate), aD = V.filter((v) => v.verse && v.sansDate), M = {}, m = {}, versees = {}, comptesVersees = {}, jours = {};
  const idDe = (v) => (v.site === 'eBay' ? 'ebay:' + (4000 + v.k) : 'vinted:' + (91000000000 + v.k));
  const rel = (v) => [v.site, v.compte, v.site === 'eBay' ? 'ebay:' + (4000 + v.k) : String(91000000000 + v.k), v.ts, v.prix, v.achat, v.frais, T[v.i], String(120 + v.k), v.verse ? new Date(v.verse).toISOString() : ''];
  const cumul = (o, c, v) => { const a = o[c] || (o[c] = Array(36).fill(0)), C = Math.round(v.prix * 100), f = Math.round(v.frais * 100); a[0]++; a[1] += C; a[2] += f; if (v.achat != null) { a[3]++; a[4] += Math.round(v.achat * 100); a[5] += C; a[6] += f; } if (v.site === 'eBay') { a[10]++; a[21] += C; if (v.achat != null) { a[11]++; a[22] += C; a[23] += Math.round(v.achat * 100); a[24] += f; } } };
  for (const v of fin) { const ym = ymDe(v.verse), x = M[ym] || (M[ym] = { ym, n: 0, ca: 0, nMasq: 0, caMasq: 0, par: {}, nApres: 0, caApres: 0, nDouble: 0, caDouble: 0, nAilleurs: 0, caAilleurs: 0, ailleurs: {}, declare: null });
    x.n++; x.ca = r2(x.ca + v.prix); const p = x.par[v.site] || (x.par[v.site] = { n: 0, ca: 0 }); p.n++; p.ca = r2(p.ca + v.prix);
    const q = m['m' + ym.replace('-', '_')] || (m['m' + ym.replace('-', '_')] = { d: [], r: [] }); q.d.push([idDe(v), SITES.indexOf(v.site) === 1 ? 2 : 0, v.verse, v.prix, null, null, v.ts, '', '', v.compte, T[v.i]]); q.r.push(rel(v));
    cumul(versees, jourDe(v.verse), v); cumul(comptesVersees[ym] || (comptesVersees[ym] = {}), v.site + '|' + v.compte, v); }
  for (const v of V) cumul(jours, jourDe(v.ts), v);
  const mois = Object.values(M).sort((a, b) => (a.ym < b.ym ? 1 : -1)), courant = ymDe(maintenant), prec = mois.map((x) => x.ym).filter((y) => y < courant);
  const reg = {}; for (const ym of (declares || prec.slice(1))) { const x = M[ym]; if (x) reg[ym] = { ids: m['m' + ym.replace('-', '_')].d.map((t) => t[0]), n: x.n, ca: x.ca, montant: null, paye: null, regle: 'versement', at: maintenant - 20 * J }; }
  const pm = {}; for (const v of aD) pm[ymDe(v.ts)] = (pm[ymDe(v.ts)] || 0) + 1;
  const main = parMois ? { vinted_urssaf_mois: { mois, aDater: { n: aD.length, ca: r2(aD.reduce((s, v) => s + v.prix, 0)), par: aD.length ? { Vinted: { n: aD.length, ca: r2(aD.reduce((s, v) => s + v.prix, 0)) } } : {}, parMois: pm, raisons: aD.length ? [{ cle: 'vinted-detail', n: aD.length, ca: 0, comptes: [] }] : [], datees: { n: fin.length } }, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' }, nonComptees: { n: 0, par: {} }, declare: 'lu', at: maintenant - 7 * 60000 },
    vrm_benefice_jours: { v: 4, jours, versees, comptesVersees, annulees: Object.fromEntries(mois.map((x, i) => [x.ym, [1 + i % 3, 4200, 0]])), at: maintenant - 7 * 60000 }, vrm_urssaf_declare: reg,
    vrm_compta: { depenses: [{ date: `${an}-03-12`, libelle: 'Enveloppes et cartons', montant: 34.9, cat: 'Emballage' }, { date: `${an}-09-03`, libelle: 'Imprimante étiquettes', montant: 89, cat: 'Matériel' }], packs: [], fixes: [], abonnements: [{ id: 'a', libelle: 'VRM Pro', montant: 19.99, periode: 'mois', debut: `${an}-05-02`, fin: '' }] } } : {};
  if (regime) main.vinted_regime = regime; if (rythme) main.vinted_urssaf_freq = rythme;
  // Les statistiques, serrées par la fonction même de l'app (src/gestionExt/publication.js).
  const P = require('esbuild').buildSync({ entryPoints: [require('path').join(__dirname, '..', '..', 'src/gestionExt/publication.js')], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text, X = { exports: {} }; new Function('module', 'exports', P)(X, X.exports);
  const recus = {}; for (const v of fin) { const o = recus[v.site + '|' + v.compte] || (recus[v.site + '|' + v.compte] = {}), x = o[jourDe(v.verse)] || (o[jourDe(v.verse)] = [0, 0]); x[0] += Math.round(v.prix * 100); x[1]++; }
  const s = parMois ? X.exports.statsPubliees({ recus, L: V.map((v) => ({ ts: v.ts, eur: v.prix, plateforme: v.site, compte: v.compte, marque: MARQUES[v.i], taille: TAILLES[v.i], cat: CATS[v.i], pays: v.k % 9 === 0 ? 'BE' : v.k % 14 === 0 ? 'ES' : 'FR', enLigne: v.k % 7 === 0 ? null : v.ts - v.delai * J, achat: v.achat, frais: v.frais, favoris: (v.k * 7) % 9, vues: 20 + (v.k * 37) % 180, acheteur: v.site === 'Vinted' ? String(5000 + (v.k * 13) % Math.max(8, Math.round(V.length * .45))) : '' })), transp: { total: 104, L: [['Mondial Relay', 51], ['Vinted Go', 29], ['Chronopost', 15], ['Colissimo', 9]] }, envoi: { jours: 1.8, mode: 'moyenne', n: 92, sur: 104, C: [18, 34, 21, 10, 5, 3, 1] }, offres: Object.fromEntries(prec.map((ym, i) => [ym, [14 + i % 6, 6 + i % 3, 7 + i % 4, 3900 + i * 120]])),
    top: V.map((v) => [v.ts, Math.round(v.prix * 100), T[v.i], String(120 + v.k), v.achat == null ? null : Math.round((v.prix - v.achat - v.frais) * 100), v.site, `https://images1.vinted.net/banc/t${v.k % 40}.jpg`, v.compte]), points: { total: 61, lus: 54, L: [['Tabac de la Gare', 'Rennes', 19, 2.1], ['Relais Pickup Fleuriste', 'Rennes', 12, 2.8], ['Consigne Leclerc', 'Cesson-Sévigné', 9, 1.9], ['Librairie du Port', 'Saint-Malo', 7, 3.2], ['Épicerie du Marché', 'Vitré', 4, null], ['Pressing Bellevue', 'Rennes', 3, 2.4]] } }) : null;
  return { s, main, pub: parMois ? { v: 1, at: maintenant - 7 * 60000, pays: 'FR', pc: { types: {}, typesVinted: {} }, fe: null, m } : null, ext: null, ventes: V, lib: { T, MARQUES, TAILLES, CATS } };
}
module.exports = { base };
