#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER = UNE COPIE PURE, QUELLE QUE SOIT LA CATÉGORIE (<copie-pure-regle>, 30 déc.)
//
//  Julien, 30 déc. : « J'essaie de republier des BD… ça me met que Vinted ne prend pas d'annonce sans couleur. Mais c'est une BD. »
//  — « c'est simplement de la republication. Elle a juste à regarder la catégorie, l'ISBN et toutes les caractéristiques de
//  l'annonce et aller recopier. Elle n'a rien à inventer. »
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted qui sert l'annonce de chaque catégorie
//  (données inventées) :
//   C1  BD / livre (ISBN, auteur, titre du livre, langue, état ; AUCUNE couleur, taille ni marque) : brouillon envoyé, ISBN et
//       langue INCHANGÉS, aucune couleur ajoutée, ancienne supprimée APRÈS le brouillon, mise en ligne planifiée
//   C2  jeux vidéo (plateforme, PEGI), électronique (marque, modèle, stockage), jouets, maison, vêtements/chaussures (taille,
//       couleurs, marque, matière) : chaque champ lu repart TEL QUEL dans le brouillon
//   C3  une catégorie dont VRM ne sait rien (réponse des attributs vide) : on essaie
//   C4  Vinted refuse VRAIMENT le brouillon (couleur exigée pour des chaussures, ISBN refusé) : arrêt, SA phrase citée, le champ
//       nommé, AUCUNE suppression ; jamais « Vinted refuse une annonce sans couleur » sans réponse de Vinted
//   C5  la vérification avant (`verifierRepub`) ne dit plus « à corriger » pour une BD sans couleur
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
const BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
const ID = '9101';
const base = (x) => ({ id: Number(ID), currency: 'EUR', price: '12.0', package_size_id: 1, is_unisex: false, measurement_length: null, measurement_width: null, manufacturer: null, manufacturer_labelling: null, imei: null, isbn: null, brand_id: null, brand: null, color_ids: [], ...x });
const CAS = {
  bd: base({ title: 'BD Les chevaliers inventés T3 EO', description: 'Album en très bon état, édition originale.', catalog_id: 2320, isbn: '9999999999',
    item_attributes: [{ code: 'language_book', ids: [11] }, { code: 'condition', ids: [3] }, { code: 'author', ids: [], value: 'Auteur Inventé' }, { code: 'book_title', ids: [], value: 'Les chevaliers inventés' }],
    book_author: 'Auteur Inventé', book_title: 'Les chevaliers inventés' }),
  jeu: base({ title: 'Jeu de course inventé', description: 'Complet avec notice.', catalog_id: 3001, video_game_rating_id: 4, item_attributes: [{ code: 'video_game_platform', ids: [7] }, { code: 'condition', ids: [2] }] }),
  electronique: base({ title: 'Téléphone inventé 128 Go', description: 'Fonctionne parfaitement.', catalog_id: 3661, brand_id: 999, brand: 'MarqueInventée', imei: '000000000000000', item_attributes: [{ code: 'model', ids: [5] }, { code: 'internal_memory_capacity', ids: [3] }, { code: 'condition', ids: [2] }] }),
  jouet: base({ title: 'Peluche inventée', description: 'Comme neuve, jamais lavée.', catalog_id: 1764, item_attributes: [{ code: 'condition', ids: [1] }] }),
  maison: base({ title: 'Vase inventé', description: 'Céramique, aucun éclat.', catalog_id: 1918, color_ids: [12], item_attributes: [{ code: 'condition', ids: [2] }, { code: 'material', ids: [44] }] }),
  chaussures: base({ title: 'Baskets inventées 42', description: 'Portées deux fois.', catalog_id: 1242, brand_id: 53, brand: 'MarqueBasket', color_ids: [1, 12], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }, { code: 'material', ids: [9] }] }),
  inconnue: base({ title: 'Objet inventé', description: 'Très bon état général.', catalog_id: 7777, item_attributes: [{ code: 'condition', ids: [2] }, { code: 'attribut_neuf', ids: [3] }], champ_neuf: 'valeur lue' }),
};
function monter(item, o = {}) {
  const lignes = { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: { [ID]: { numero: '41' } } }, vinted_item_details: {},
    [`coffre_111_${ID}`]: { id: ID, title: item.title, price: 12, desc: item.description, photos: PHOTOS } };
  let n = 500;
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && new RegExp(`/item_upload/items/${ID}$`).test(e.chemin)) return { status: 200, body: { item } };
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001, is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: o.attributs || { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: false, digital_source_type: null } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return o.brouillon || { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001 } } };
      if (e.methode === 'POST' && new RegExp(`/items/${ID}/delete$`).test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const seq = (f) => f.j.vinted.map((v) => v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'L' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?').join('');
const brouillon = (f) => { const v = f.j.vinted.find((x) => x.methode === 'POST' && /item_upload\/drafts$/.test(x.chemin)); try { return JSON.parse(v.corps).draft; } catch (_) { return null; } };
const republier = async (f) => { try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: ID, confirme: true }); } catch (e) { return { erreur: String(e && e.message || e) }; } };
const CHAMPS = (it) => Object.keys(it).filter((k) => !['id', 'title', 'price', 'description', 'assigned_photos', 'temp_uuid'].includes(k));
const memes = (it, d) => CHAMPS(it).filter((k) => !(k === 'price') && JSON.stringify(d[k]) !== JSON.stringify(k === 'color_ids' ? it[k] : it[k]));
(async () => {
  for (const [nom, it] of Object.entries(CAS)) {
    console.log(`C${nom === 'bd' ? 1 : nom === 'inconnue' ? 3 : 2} · ${nom}`);
    const f = monter(it); const r = await republier(f); const d = brouillon(f) || {};
    dit(r && r.accepte === true && r.etape === 'attente' && seq(f) === 'LAPPBS', `${nom} : republiée (lecture → attributs → photos → brouillon → suppression), mise en ligne planifiée`, `${seq(f)} ${JSON.stringify(r).slice(0, 400)}`);
    const ecarts = memes(it, d);
    dit(brouillon(f) && !ecarts.length, `${nom} : chaque champ lu repart TEL QUEL dans le brouillon (${CHAMPS(it).length} champs)`, ecarts.map((k) => `${k}: lu ${JSON.stringify(it[k])} / envoyé ${JSON.stringify(d[k])}`).join(' ; '));
    if (nom === 'bd') {
      dit(d.isbn === '9999999999' && JSON.stringify((d.item_attributes || []).find((a) => a.code === 'language_book')) === JSON.stringify({ code: 'language_book', ids: [11] }), 'BD : ISBN « 9999999999 » et langue inchangés', JSON.stringify([d.isbn, d.item_attributes]));
      dit(Array.isArray(d.color_ids) && d.color_ids.length === 0 && !(d.item_attributes || []).some((a) => /colou?r|size|brand/.test(a.code)) && !(Number(d.brand_id) > 0), 'BD : aucune couleur, taille ni marque ajoutée', JSON.stringify([d.color_ids, d.brand_id]));
    }
  }
  console.log('C4 · seul un refus RÉEL de Vinted arrête, cité');
  { const sans = { ...CAS.chaussures, color_ids: [] };
    const f = monter(sans, { brouillon: { status: 422, body: { code: 99, message: 'Validation failed', errors: [{ field: 'color', value: 'Le champ Couleur doit être renseigné' }] } } });
    const r = await republier(f);
    dit(/B/.test(seq(f)) && !/S/.test(seq(f)), 'chaussures sans couleur : le brouillon part, Vinted le refuse ⇒ AUCUNE suppression', seq(f));
    dit(r && r.etape === 'echec' && /Couleur doit être renseigné/.test(String(r.raison)), 'le refus cite LA phrase de Vinted', JSON.stringify(r).slice(0, 400));
    dit(!/Vinted refuse (une annonce|de mettre en ligne une annonce) sans couleur/.test(JSON.stringify(r)), 'jamais la phrase inventée « Vinted refuse une annonce sans couleur »', String(r.raison)); }
  { const f = monter(CAS.bd, { brouillon: { status: 422, body: { code: 99, message: 'Validation failed', errors: [{ field: 'isbn', value: 'ISBN invalide' }] } } });
    const r = await republier(f);
    dit(r && r.etape === 'echec' && /ISBN invalide/.test(String(r.raison)) && !/S/.test(seq(f)), 'ISBN refusé par Vinted : SA phrase citée, aucune suppression, l’ISBN envoyé tel quel', `${seq(f)} ${String(r && r.raison).slice(0, 300)} ${JSON.stringify((brouillon(f) || {}).isbn)}`);
    const q = r && r.question; dit(!q || /isbn/i.test(JSON.stringify(q)) || /ISBN/.test(String(r.raison)), 'le champ à corriger est nommé (ISBN)', JSON.stringify(q)); }
  console.log('C5 · la vérification avant ne bloque plus une BD sans couleur');
  { const f = monter(CAS.bd); let r = null; try { r = await f.ctx.verifierRepub({ cmd: 'verifierRepub', uid: '111', ids: [ID] }); } catch (e) { r = { erreur: String(e) }; }
    const p = r && Array.isArray(r.paires) ? r.paires[0] : null;
    dit(p && p.etat !== 'a-corriger' && !(p.manque || []).some((m) => /couleur/.test(m)), 'verifierRepub : BD « ok », aucune couleur demandée', JSON.stringify(r).slice(0, 400)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-copie-pure : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
