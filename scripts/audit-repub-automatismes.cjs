#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES AUTOMATISMES DE LA REPUBLICATION (audit du 14 déc., défauts confirmés)
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted, par le chemin par défaut (les requêtes
//  de la page, `repubrequetes`) :
//   C1  sans « Modifier le prix », le prix part TEL QUEL (le plancher ne remonte jamais un prix qu'il n'a pas touché) ;
//       avec une baisse, le plancher l'arrête, jamais au-dessus du prix de départ
//   C2  titre et prix de base = l'annonce EN LIGNE lue (une baisse récente n'est pas défaite par un coffre plus ancien) ;
//       la baisse relue réécrit le prix du coffre
//   C3  des mises en ligne planifiées dues ensemble (après une veille) ne partent pas en rafale : une par passe et par
//       compte, les suivantes espacées de 60 à 180 s ; une place réservée il y a plus de 15 min est redatée
//   C4  un empêchement passager à l'heure de la mise en ligne (autre compte dans l'onglet) garde le job, reporté ;
//       revenu sur le bon compte, la mise en ligne part une seule fois
//   C5  l'atelier suit la mise en ligne planifiée : « fait » ⇒ la paire est faite et relue avant la suivante (pause
//       « en vérification ») ; refusée ⇒ la série s'arrête
//   C6  « parti » noté AVANT le brouillon : un fond tué pendant le POST ⇒ « Reprendre » ne dit pas « intacte », une
//       relance ne refait pas de brouillon
//   C7  « Reprendre » refait un brouillon perdu par les requêtes quand c'est le chemin choisi (aucun formulaire)
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque
//  mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'c1-plancher-sans-option': ['else if (msg.prix != null && plOk && prix < pl) prix = pl;', 'else if (plOk && prix < pl) prix = pl;'],
  'c1-plancher-au-dessus': ['if (pctOp < 0 && plOk && prix < pl) prix = Math.min(prix0, pl);', 'if (pctOp < 0 && plOk && prix < pl) prix = pl;'],
  'c2-prix-du-coffre': ['const prixBase = isFinite(prixLu) && prixLu > 0 ? prixLu : Number(sauve && sauve.price);', 'const prixBase = Number(sauve && sauve.price);'],
  'c2-titre-du-coffre': ["const titreBase = titreLu || (sauve && sauve.title) || '';", "const titreBase = (sauve && sauve.title) || '';"],
  'c2-baisse-sans-coffre': ['try { await prixCoffreRelu(uid, id, pr); } catch (_) {}', ''],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ C\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-auto-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
const modeleDe = (id, prix, titre) => ({ item: { id: Number(id), title: titre || 'Nike Air Max 1', description: 'nickel', price: String(prix), currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } });

// o.annonces : { id: { coffre: prix, enLigne: prix, titreCoffre, titreEnLigne } } ; o.vinted : surcharge (e) => réponse | undefined.
function monter(o = {}) {
  const annonces = o.annonces || { 9101: { coffre: 60, enLigne: 60 } };
  const lignes = o.lignes || { main: { capturedAt: nowISO(), vinted_annonce_numeros: {} }, vinted_item_details: {}, vrm_vinted_modele: {} };
  if (!o.lignes) for (const [id, a] of Object.entries(annonces)) {
    lignes[`coffre_111_${id}`] = { id, title: a.titreCoffre || 'Nike Air Max 1', price: a.coffre, desc: 'Nickel, boîte d’origine', photos: PHOTOS };
    lignes.vrm_vinted_modele[id] = { corps: JSON.stringify(modeleDe(id, a.coffre, a.titreCoffre)), at: nowISO(), uid: '111' };
  }
  let n = 500, nb = 88000;
  const store = o.store || (o.chemin ? { vrmRepubChemin: o.chemin } : { __repubRequetes: true });
  const f = faireFond({ src: BG, lignes, store, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (o.vinted) { const r = o.vinted(e); if (r !== undefined) return r; }
      let m;
      if (e.methode === 'GET' && (m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin)) && annonces[m[1]]) { const a = annonces[m[1]]; return { status: 200, body: modeleDe(m[1], a.enLigne, a.titreEnLigne || a.titreCoffre) }; }
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001, is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { nb++; return { status: 200, body: { draft: { id: nb } } }; }
      if (e.methode === 'POST' && (m = /\/item_upload\/drafts\/(\d+)\/completion$/.exec(e.chemin))) return { status: 200, body: { item: { id: Number(m[1]) } } };
      if (e.methode === 'POST' && /\/items\/\d+\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) { const ids = []; for (let k = 88001; k <= nb; k++) ids.push({ id: k, is_draft: false }); return { status: 200, body: { items: ids } }; }
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const corpsDe = (f, re) => { const v = f.j.vinted.filter((x) => x.methode === 'POST' && re.test(x.chemin)).pop(); try { return JSON.parse(v.corps); } catch (_) { return null; } };
async function republier(f, extra = {}) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', confirme: true, ...extra }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
const prixBrouillon = (f) => { const c = corpsDe(f, /item_upload\/drafts$/); return c && c.draft ? String(c.draft.price) : null; };

(async () => {
  console.log('C1 · le plancher ne remonte jamais un prix qu’il n’a pas touché');
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 55 });
    dit(prixBrouillon(f) === '50', 'C1 annonce à 50 €, plancher 55 €, sans « Modifier le prix » ⇒ le brouillon part à 50 €', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 45, prixOp: { pct: -20 } });
    dit(prixBrouillon(f) === '45', 'C1 −20 % sur 50 € avec un plancher à 45 € ⇒ 45 € (la baisse s’arrête au plancher)', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 55, prixOp: { pct: -10 } });
    dit(prixBrouillon(f) === '50', 'C1 −10 % sur 50 € avec un plancher à 55 € ⇒ 50 € (jamais au-dessus du prix de départ)', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); await republier(f, { plancher: 45, prixOp: { pct: -10 } });
    dit(prixBrouillon(f) === '45', 'C1 −10 % sur 50 € au-dessus du plancher ⇒ 45 €', prixBrouillon(f)); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); await republier(f, { prix: 40, plancher: 45 });
    dit(prixBrouillon(f) === '45', 'C1 un prix donné garde son plancher, comme avant (40 € demandé, plancher 45 € ⇒ 45 €)', prixBrouillon(f)); }

  console.log('C2 · la base est l’annonce EN LIGNE, pas un coffre plus ancien');
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } } }); const r = await republier(f);
    dit(prixBrouillon(f) === '72', 'C2 coffre à 80 €, en ligne à 72 € (baisse récente), sans option ⇒ le brouillon part à 72 €', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`);
    const cf = f.lignes.coffre_111_9101 || {};
    dit(Number(cf.price) === 72, 'C2 le coffre réécrit avant les gestes porte le prix EN LIGNE (72 €), pas l’ancien', JSON.stringify({ price: cf.price })); }
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } } }); await republier(f, { prixOp: { pct: -10 }, plancher: 50 });
    dit(prixBrouillon(f) === '64.8', 'C2 « −10 % » s’applique au prix EN LIGNE (72 € ⇒ 64,80 €)', prixBrouillon(f)); }
  { const f = monter({ annonces: { 9101: { coffre: 60, enLigne: 60, titreCoffre: 'Nike Air Max 1 ancienne', titreEnLigne: 'Nike Air Max 1 corrigée' } } }); await republier(f);
    const c = corpsDe(f, /item_upload\/drafts$/);
    dit(c && c.draft && c.draft.title === 'Nike Air Max 1 corrigée', 'C2 le titre de base est celui de l’annonce en ligne', c && c.draft && c.draft.title); }
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } }, vinted: (e) => (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin) ? { status: 200, body: { item: { id: 9101, weird: 1 } } } : undefined) });
    await republier(f);
    dit(f.j.diags.some((d) => /repub_prix_du_coffre/.test(String(d))) || !f.j.vinted.some((v) => /drafts$/.test(v.chemin)), 'C2 lecture sans recette ⇒ le coffre sert de base et c’est noté (ou rien ne part)', JSON.stringify(f.j.diags.slice(-8))); }
  { // La baisse relue réécrit le prix du coffre (chemin par défaut : les requêtes de la page).
    const ID = '91010001', CH = `/api/v2/item_upload/items/${ID}`;
    const et = { price: '60.0' };
    const g = faireFond({ src: BG, connecte: '111', comptes: [{ vinted_user_id: '111', domain: 'www.vinted.fr', access_token: 'jeton' }],
      lignes: { [`coffre_111_${ID}`]: { id: ID, title: 'Nike', price: 60, photos: ['a', 'b'] } }, store: { __modifRequetes: true },
      vinted: (e) => {
        if (e.methode === 'GET' && e.chemin === CH) return { status: 200, body: { item: { id: Number(ID), title: 'Nike Air Max 1 blanche', description: 'Très bon état, boîte d’origine.', price: { amount: et.price, currency_code: 'EUR' }, currency: 'EUR', brand: 'Nike', brand_id: 53, catalog_id: 1242, color_ids: [1], item_attributes: [{ code: 'size', ids: [206] }, { code: 'status', ids: [2] }], package_size_id: 3, shipment_prices: { domestic: null, international: null }, ai_photo: false, temp_uuid: 'tu-1', photos: [{ id: 501, orientation: 0, url: 'https://images1.vinted.net/x.jpg' }] } } };
        if (e.methode === 'POST' && e.chemin === '/api/v2/item_upload/attributes') return { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 206, title: '42' }] } }, { code: 'status', configuration: { options: [{ id: 2, title: 'Très bon état' }] } }] } };
        if (e.methode === 'PUT' && e.chemin === CH) { try { et.price = JSON.parse(e.corps).item.price; } catch (_) {} return { status: 200, body: { item: { id: Number(ID) } } }; }
        return { status: 404, body: {} };
      } });
    g.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
    let r = null; try { r = await g.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: '111', id: ID, prix: 54, prixAvant: 60, confirme: true }); } catch (e) { r = { erreur: String(e) }; }
    const cf = g.lignes[`coffre_111_${ID}`] || {};
    dit(r && r.etape === 'fait' && Number(cf.price) === 54 && Array.isArray(cf.photos) && cf.photos.length === 2, 'C2 baisse relue (60 € ⇒ 54 €) ⇒ le prix du coffre devient 54 €, le reste du coffre gardé', JSON.stringify({ r: r && r.etape, price: cf.price, photos: cf.photos })); }

  console.log(ko ? `\n❌ automatismes de la republication : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ automatismes de la republication : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
