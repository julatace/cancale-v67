// LE MONDE DU BANC « PUBLIER UN ARTICLE » (1er janv. 2027, v20-publier) : le réglage « comme Julien » + un petit catalogue Vinted à
// sa vraie forme (`vinted_catalogue` : at, corps), les grilles de tailles de chaque rayon et des photos DESSINÉES. Rien de réel.
'use strict';
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), { photosDessinees } = require('./_photos-dessinees.cjs');
const c = (id, title, catalogs = []) => ({ id, title, catalogs });
const ARBRE = { catalogs: [
  c(1904, 'Femmes', [c(4, 'Vêtements', [c(10, 'Robes', [c(178, "Robes d'été"), c(179, 'Robes longues')]), c(12, 'Hauts et t-shirts', [c(221, 'T-shirts'), c(222, 'Débardeurs')])]), c(16, 'Chaussures', [c(2632, 'Baskets'), c(543, 'Sandales')]), c(19, 'Sacs', [c(156, 'Sacs à main')])]),
  c(5, 'Hommes', [c(2050, 'Vêtements', [c(1206, 'Manteaux et vestes', [c(1223, 'Vestes en jean')]), c(76, 'Hauts et t-shirts', [c(1806, 'T-shirts')])]), c(1231, 'Chaussures', [c(1242, 'Baskets'), c(1233, 'Bottes')])]),
  c(1193, 'Enfants', [c(1194, 'Filles', [c(1246, 'Robes'), c(1255, 'Chaussures')]), c(1195, 'Garçons', [c(1200, 'T-shirts')])]),
  c(2309, 'Divertissement', [c(2312, 'Livres', [c(2319, 'Littérature et fiction'), c(2320, 'Bandes dessinées')])]),
] };
const o = (l) => l.map((t, i) => ({ id: 100 + i, t }));
const S = ['XS', 'S', 'M', 'L', 'XL', 'XXL'], F = ['36', '37', '38', '39', '40', '41'], H = ['39', '40', '41', '42', '42,5', '43', '44', '45'], E = ['2 ans / 92 cm', '3 ans / 98 cm', '4 ans / 104 cm', '5 ans / 110 cm', '6 ans / 116 cm', '8 ans / 128 cm'];
const GRILLES = { 178: S, 179: S, 221: S, 222: S, 2632: F, 543: F, 1223: S, 1806: S, 1242: H, 1233: H, 1246: E, 1200: E, 1255: ['24', '25', '26', '27', '28', '29', '30'], 156: null, 2319: null, 2320: null };
function base({ catalogue = true, grilles = true } = {}) {
  const b = J.base(), at = new Date(Date.now() - 864e5).toISOString();
  b.rows = b.rows.filter((r) => !/^vinted_(catalogue|tailles_)/.test(r.id));
  if (catalogue) b.rows.push({ id: 'vinted_catalogue', data: { at, corps: JSON.stringify(ARBRE) } });
  if (grilles) for (const [id, l] of Object.entries(GRILLES)) b.rows.push({ id: 'vinted_tailles_' + id, data: { v: 1, cat: Number(id), options: l ? o(l) : [], sansTaille: l ? null : true, at } });
  return b;
}
const SUJETS = {
  chaussure: { formes: ['basket', '#8a4b2f'], q: 'baskets hommes', cat: 'Hommes > Chaussures > Baskets', taille: '42', marque: 'Nike', modele: 'Dunk Low', prix: '65' },
  vetement: { formes: ['robe', '#3f6b57'], q: 'robes ete', cat: "Femmes > Vêtements > Robes > Robes d'été", taille: 'M', marque: 'Sézane', modele: '', prix: '38' },
  enfant: { formes: ['robe', '#a9607c'], q: 'filles robes', cat: 'Enfants > Filles > Robes', taille: '4 ans / 104 cm', marque: 'Petit Bateau', modele: '', prix: '12' },
  livre: { formes: ['livre', '#35527a'], q: 'littérature', cat: 'Divertissement > Livres > Littérature et fiction', taille: '', marque: '', modele: 'Le Grand Voyage, de C. Martin', prix: '6' },
};
async function photos(nav, sujet, n = 4) {
  const [forme, coul] = SUJETS[sujet].formes, fonds = ['#e9e6e0', '#dfe4e8', '#ece3d6', '#e3e8e0', '#e8e0e6'];
  const d = await photosDessinees(nav, Array.from({ length: n }, (_, i) => ['p' + i, forme, coul, fonds[i % 5]]));
  // À la taille d'une photo de téléphone (1 200 px, en hauteur) : une image de 240 px serait dite « petite » à juste titre.
  const pg = await nav.newPage();
  const g = await pg.evaluate((l) => Promise.all(l.map((u) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1600; const x = c.getContext('2d'); x.fillStyle = '#dcd8d0'; x.fillRect(0, 0, 1200, 1600); x.drawImage(im, 0, 200, 1200, 1200);
    for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? '#0000000c' : '#ffffff14'; x.fillRect((i * 7919) % 1200, (i * 104729) % 1600, 3, 3); } ok(c.toDataURL('image/jpeg', 0.85)); }; im.src = u; }))), Object.values(d));
  await pg.close();
  return g.map((u, i) => ({ name: `photo-${i + 1}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(u.split(',')[1], 'base64') }));
}
// Les ÉCRITURES gardées : le faux serveur de base répond « fait » sans rien retenir, donc une ligne relue manquait et l'écran disait (à
// juste titre) « Les photos ne sont pas enregistrées ». Ici un upsert et un PATCH de `app_data` posent vraiment leur ligne.
async function retenir(pg, b) {
  await pg.route('**/rest/v1/app_data**', async (r) => {
    const q = r.request(), m = q.method();
    if (m !== 'POST' && m !== 'PATCH') return r.fallback();
    if (b.panneEcriture) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"indisponible"}' });
    let c = null; try { c = q.postDataJSON(); } catch (_) {}
    const l = Array.isArray(c) ? c : c ? [c] : [], id = m === 'PATCH' ? (/[?&]id=eq\.([^&]+)/.exec(q.url()) || [])[1] : null;
    for (const x of l) { const cle = x.id || (id && decodeURIComponent(id)); if (!cle || cle === 'main' || !('data' in x)) continue; const i = b.rows.findIndex((y) => y.id === cle); if (i >= 0) b.rows[i] = { ...b.rows[i], ...x, id: cle }; else b.rows.push({ ...x, id: cle }); }
    return r.fallback();
  });
}
async function ouvrir(nav, { W = 390, sombre = true, b = null, ls = {}, api = null, url = '/?tab=annonces', abonnement } = {}) {
  const B = require('./_base-messages-stock.cjs'), bb = b || base(); if (abonnement) bb.abonnement = abonnement;
  const o = await P.ouvrir(nav, { W, sombre, dsf: W < 600 ? 2 : 1, b: bb, url, api: api || B.apiVolume, ls: J.ls(ls), vignette: J.vignette, contexte: J.contexte(W) });
  bb.garderEcritures = true; await retenir(o.pg, bb); o.b = bb; return o;
}
module.exports = { P, J, base, ouvrir, photos, SUJETS, ARBRE, GRILLES };
