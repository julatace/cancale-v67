#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE TIROIR « MODIFIER » (26 déc., refonte de l'ordinateur) : l'app et le panneau.
//  EXÉCUTE le vrai background.js (`_fond-vm.cjs`) et le vrai src/modifierAnnonces.js. Données INVENTÉES.
//    P1 `modifierLire` : une lecture (GET, aucune écriture), l'annonce de CE compte, photos avec identifiant, taille, couleurs ;
//    P2 hors d'un onglet Vinted ⇒ refusé, rien lu ; P3 `modifierCarte` sans `confirme` ⇒ rien ne part ;
//    P4 confirmé ⇒ le chemin gardé (`modifierAnnonceVinted` : PUT puis relu, « fait »), au nom du compte de l'ONGLET (un `uid` envoyé
//       par le panneau est ignoré), la photo retirée seule et relue ; P5 la première photo ⇒ refusée, aucun PUT ;
//    A1 l'app n'envoie que ce qui a changé (rien ⇒ `args` null, « Enregistrer » éteint) ; A2 couleurs : deux au plus, l'ordre seul ne
//       compte pas, pas lues ⇒ rien ; A3 photo : un identifiant seulement si la fiche en porte autant que de photos ;
//    A4 un champ que VRM ne sait pas écrire (catégorie, marque, état) n'est jamais une case, dans l'app comme dans le panneau.
//  `--prouve` : chaque MUTATION doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const F = { bg: path.join(R, 'vinted-sync-extension/background.js'), badge: path.join(R, 'vinted-sync-extension/vrm-badge.js'), app: path.join(R, 'src/modifierAnnonces.js'), tiroir: path.join(R, 'src/agir/ModifierTiroir.jsx') };
const S = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, fs.readFileSync(f, 'utf8')]));
const MUT = {
  'sans-confirmation': ['bg', "  if (msg.confirme !== true) return { accepte: false, code: 'confirmation', raison: 'Rien n’est parti : touche « Enregistrer ».' };\n", ''],
  'compte-du-panneau': ['bg', "const m = { cmd: 'modifierAnnonceVinted', uid: c.uid,", "const m = { cmd: 'modifierAnnonceVinted', uid: msg.uid || c.uid,"],
  'hors-onglet': ['bg', "  if (!o || o.fenetre || plateformeDe(o.url) !== 'vinted') return { refus: { ok: false, accepte: false, code: 'origine', raison: 'Modifier part", "  if (false) return { refus: { ok: false, accepte: false, code: 'origine', raison: 'Modifier part"],
  'photo-mal-alignee': ['app', '&& p.length === idsPhotos.length ? idsPhotos.map(String) : [];', '? idsPhotos.map(String) : [];'],
  'couleurs-ordre': ['app', "v.slice().sort().join() !== cl(i.couleurs).sort().join()", 'v.join() !== cl(i.couleurs).join()'],
  'ajout-sur-pas-lu': ['app', "if (champ !== 'prix' && action !== 'remplacer' && !propre(v && v[champ]).trim()) { out[k] = v; continue; }", ''],
  'marque-en-case': ['tiroir', '<Lu quoi="marque">{a.marque}</Lu>', '<input value={a.marque}/>'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUT)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 }); const rouge = r.status === 1 && /❌ [PA]\d/.test(r.stdout || ''); console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge ' + (r.stdout || '').slice(-200)}`); if (!rouge) rate++; }
  process.exit(rate ? 1 : 0);
}
const am = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
if (am) { const [q, a, b] = MUT[am]; if (!S[q].includes(a)) { console.log('mutation introuvable'); process.exit(2); } S[q] = S[q].split(a).join(b); }
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'modif-tiroir-')); process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true }); } catch (_) {} });
const BG = path.join(TMP, 'background.js'); fs.writeFileSync(BG, S.bg);
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const UID = '111', ID = '91010001', CH = `/api/v2/item_upload/items/${ID}`;
function monter() {
  const et = { title: 'Nike Air Max 1 blanche', description: 'Très bon état.', price: '60.0', photos: [501, 502, 503], couleurs: [1, 12] };
  const it = () => ({ id: Number(ID), title: et.title, description: et.description, price: { amount: et.price, currency_code: 'EUR' }, currency: 'EUR', brand: 'Nike', brand_id: 53, catalog_id: 1242, color_ids: et.couleurs, item_attributes: [{ code: 'size', ids: [206] }, { code: 'status', ids: [2] }],
    package_size_id: 3, isbn: null, measurement_length: null, measurement_width: null, manufacturer: null, manufacturer_labelling: null, shipment_prices: { domestic: null }, ai_photo: false, temp_uuid: '6b0f3c2e-1d2a-4c55-9a77-0123456789ab', photos: et.photos.map((id) => ({ id, orientation: 0, url: `https://images1.vinted.net/p${id}.jpg` })) });
  const f = faireFond({ src: BG, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], lignes: { vinted_tailles_1242: { v: 1, cat: 1242, options: [{ id: 206, t: '42' }, { id: 207, t: '43' }] } }, store: { __modifRequetes: true },
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin === CH) return { status: 200, body: { item: it() } };
      if (e.methode === 'POST' && e.chemin === '/api/v2/item_upload/attributes') return { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 206, title: '42' }] } }] } };
      if (e.methode === 'PUT' && e.chemin === CH) { const b = JSON.parse(e.corps).item; et.title = b.title; et.price = b.price; et.photos = b.assigned_photos.map((p) => p.id); et.couleurs = b.color_ids; return { status: 200, body: { item: { id: Number(ID) } } }; }
      return { status: 404, body: {} }; } });
  f.ctx.document = { cookie: 'anon_id=banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  return f;
}
const deOnglet = (url) => ({ tab: { id: 7, url, windowId: 1 }, frameId: 0, url });
const V = 'https://www.vinted.fr/member/111';
const ecr = (f) => f.j.vinted.filter((x) => x.methode !== 'GET');
const app = async () => { const m = path.join(TMP, 'm.mjs'); fs.writeFileSync(m, S.app.replace("import { SUPABASE_URL, sbAuth } from './App.jsx';", "const SUPABASE_URL = '', sbAuth = () => ({});")); return import('file://' + m); };
(async () => {
  { const f = monter(); const r = await f.ctx.modifierLireCarte({ id: ID }, deOnglet(V)).catch((e) => ({ err: e.stack }));
    dit(r && r.ok && r.prix === 60 && r.photos.length === 3 && r.photos[1].id === '502' && r.taille === 206 && r.tailles.length === 2 && r.couleurs.join() === '1,12' && !ecr(f).length, 'P1 l’annonce lue chez Vinted (photos, taille, couleurs), aucune écriture', JSON.stringify(r).slice(0, 500)); }
  { const f = monter(); const r = await f.ctx.modifierLireCarte({ id: ID }, deOnglet('https://vrm.center/')).catch((e) => ({ err: e.message })); const r2 = await f.ctx.modifierCarte({ id: ID, confirme: true, prixAvant: 60, prix: 50 }, deOnglet('https://vrm.center/')).catch((e) => ({ err: e.message }));
    dit(r.code === 'origine' && r2.code === 'origine' && !f.j.vinted.length, 'P2 hors d’un onglet Vinted : refusé, rien lu, rien envoyé', JSON.stringify({ r, r2 })); }
  { const f = monter(); const r = await f.ctx.modifierCarte({ id: ID, prixAvant: 60, prix: 50 }, deOnglet(V)); dit(r.code === 'confirmation' && /Enregistrer/.test(r.raison) && !f.j.vinted.length, 'P3 sans confirmation : rien ne part', JSON.stringify(r)); }
  { const f = monter(); const r = await f.ctx.modifierCarte({ id: ID, uid: '999', confirme: true, prixAvant: 60, titre: 'Nike Air Max 1 blanche 42', retirerPhoto: '502' }, deOnglet(V)).catch((e) => ({ err: e.stack }));
    const p = ecr(f).filter((x) => x.methode === 'PUT'), b = p[0] && JSON.parse(p[0].corps).item;
    dit(r.accepte && r.etape === 'fait' && p.length === 1 && b.assigned_photos.map((x) => x.id).join() === '501,503' && b.title === 'Nike Air Max 1 blanche 42' && b.price === '60', 'P4 confirmé : UN PUT gardé, la photo choisie retirée, le reste intact, « fait » relu, compte de l’onglet', JSON.stringify({ r, p: p.length, b: b && b.assigned_photos })); }
  { const f = monter(); const r = await f.ctx.modifierCarte({ id: ID, confirme: true, prixAvant: 60, retirerPhoto: '501' }, deOnglet(V)); dit(!r.accepte && !ecr(f).some((x) => x.methode === 'PUT'), 'P5 la première photo : refusée, aucun PUT', JSON.stringify(r)); }
  const M = await app(); const ini = { titre: 'Nike', description: 'Bon état', prix: 60, taille: '206', couleurs: [1, 12], retirer: null }, G = [{ id: 206, t: '42' }, { id: 207, t: '43' }];
  dit(M.changementsDe(ini, { ...ini, prix: '60' }, G).args === null && JSON.stringify(M.changementsDe(ini, { ...ini, prix: '54', taille: '207' }, G).args) === '{"prix":54,"taille":207}', 'A1 seulement ce qui a changé ; rien ⇒ rien à enregistrer', JSON.stringify(M.changementsDe(ini, { ...ini, prix: '54', taille: '207' }, G)));
  dit(M.changementsDe(ini, { ...ini, prix: '', couleurs: [12, 1] }, G).args === null && JSON.stringify(M.changementsDe(ini, { ...ini, prix: '', couleurs: [1, 3, 4] }, G).args) === '{"couleurs":[1,3]}' && M.changementsDe({ ...ini, couleurs: null }, { ...ini, prix: '', couleurs: [3] }, G).args === null, 'A2 couleurs : deux au plus, l’ordre seul ne compte pas, pas lues ⇒ rien', '');
  const u = (n) => `https://images1.vinted.net/${n}.jpg`, a3 = M.photosEtCouleurs([u(1), u(2)], [11, 12], [1]), b3 = M.photosEtCouleurs([u(1), u(2), u(3)], [11, 12], null), c3 = M.photosEtCouleurs([u(1), 'https://ailleurs.test/x.jpg', u(3)], [11, 12, 13], null);
  dit(a3.photos[1].id === '12' && b3.photos.every((p) => p.id === null) && c3.photos.every((p) => p.id === null) && b3.couleurs === null, 'A3 une photo n’a d’identifiant que si la fiche en porte autant que de photos', JSON.stringify({ a3, b3, c3 }));
  const panneau = S.badge.slice(S.badge.indexOf('function tiroirMo6Html('), S.badge.indexOf('function brancherTiroirMo6('));
  { // A5 (29 déc., revue) « Appliquer à tout » Préfixe/Suffixe sur une description PAS LUE (null) ne la remplace jamais par le seul ajout.
    const v = { a: { titre: 'Nike', description: null }, b: { titre: 'Air', description: 'Belle' } };
    const r = M.appliquerATout(v, 'description', 'suffixe', 'Envoi rapide'), r2 = M.appliquerATout(v, 'description', 'prefixe', 'Envoi rapide');
    dit(r.a.description == null && M.changementsDe(v.a, r.a).args === null && r2.a.description == null && r.b.description === 'Belle Envoi rapide', 'A5 Préfixe/Suffixe sur une description pas lue : rien ne part (jamais le seul ajout)', JSON.stringify({ r, r2 })); }
  dit(['categorie', 'marque', 'etat'].every((k) => new RegExp(`<Lu quoi="${k}">`).test(S.tiroir)), 'A4 dans l’app (elle ne sait pas les écrire) : catégorie, marque, état sont du texte, jamais une case', '');
  // (26 déc., Julien : « le même rendu, avec les catégories et tout ça, quand on modifie une annonce ») Le panneau les modifie, avec le formulaire
  // de création. Une case n'y est permise que parce que l'extension sait l'écrire ET refuse ce que la liste de Vinted ne contient pas : on l'EXÉCUTE.
  { const texte = ['categorie', 'marque', 'etat'].every((k) => new RegExp(`ligne\\('mo_${k}', lu\\(`).test(panneau)); const vus = [];
    for (const [k, v] of [['marque', { id: 987654321, nom: 'Marque inconnue' }], ['marque', 'Nike'], ['categorie', 987654321], ['categorie', 'Baskets'], ['etat', 987654321], ['etat', 'Neuf']]) {
      const f = monter(); const r = await f.ctx.modifierCarte({ id: ID, uid: '999', confirme: true, prixAvant: 60, [k]: v }, deOnglet(V)).catch((e) => ({ err: String(e.message || e) }));
      vus.push({ k, v, code: r && (r.code || r.err), bon: !(r && r.accepte) && !(r && r.err) && !ecr(f).some((x) => x.methode === 'PUT') }); }
    dit(texte || (/form\.html\(g\.v, formOptsMo6\(g\)\)/.test(panneau) && vus.every((x) => x.bon)), 'A4b dans le panneau : le formulaire de création, et une valeur hors des listes de Vinted est refusée (aucun PUT)', JSON.stringify(vus)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-modifier-tiroir : ${ok} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ P0 ' + e.stack); process.exit(1); });
