#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER SANS RIEN RETIRER QUAND IL N'Y A RIEN À RETIRER (<ancienne-a-retirer-regle>, 31 déc.)
//
//  Julien, 31 déc. : « j'ai publié une annonce du cloud… VRM essaye de supprimer l'annonce alors qu'elle existe pas, elle est
//  juste dans le cloud… elle doit bien savoir que l'annonce n'existe pas » (sa photo : une annonce VENDUE puis en retour,
//  « Vinted a refusé de retirer l'annonce (403) », puis « Vinted freine »). On EXÉCUTE le vrai `background.js` (_fond-vm.cjs) :
//   S1  source CLOUD (absente du dressing, Vinted rend 404 par son identifiant) : AUCUNE requête de suppression, la copie part
//       de ce que VRM a rangé d'elle (coffre, modèle), brouillon puis mise en ligne publiée
//   S2  la dernière lecture COMPLÈTE du compte (< 24 h) ne l'a pas : aucune suppression
//   S3  VENDUE (en retour) dans le dressing rangé : aucune suppression, brouillon → mise en ligne publiée
//   S4  Vinted la rend fermée par son identifiant (dressing pas su) : aucune suppression
//   S5  une annonce VIVANTE (dressing rangé) est retirée comme avant : coffre → brouillon → suppression → mise en ligne
//   S6  la règle pure : chaque cas, et « pas su » ne vaut pas « rien à retirer »
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--prouve` : chaque mutation rend l'audit rouge.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'fermee-retiree': ["if (it.is_closed === true || it.item_closing_action === 'sold' || it.is_sold === true) return { retirer: false, pourquoi: 'fermee' };", ''],
  'absente-retiree': ["&& !lecture.ids.has(k)) return { retirer: false, pourquoi: 'absente' };", "&& false) return { retirer: false, pourquoi: 'absente' };"],
  'introuvable-arrete': ["if (a && (Number(a.status) === 404 || Number(a.status) === 410)) return { retirer: false, pourquoi: 'introuvable' };", ''],
  'decision-ignoree': ["...(sansAncienne ? { sansSuppression: true } : {}), ", ''],
  'toujours-sans': ["const sansAncienne = ancienne.retirer === false;", 'const sansAncienne = true;'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ S\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-sans-ancienne-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Manteau inventé', description: 'Très bon état, porté deux fois', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 2, status_id: 2, size_id: 56, is_unisex: false } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
// o.item : la réponse de Vinted à la lecture de 9101 · o.dressing : les annonces du dressing RANGÉ (`harvest_111_listings`)
function monter(o = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41', accountId: '111' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', title: 'Manteau inventé', price: 60, desc: 'Très bon état, porté deux fois', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  if (o.dressing) lignes.harvest_111_listings = { capturedAt: nowISO(), nItems: o.dressing.length, complet: true, payload: { items: o.dressing } };
  let publiee = false;
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true }, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return o.item || { status: 200, body: MODELE };
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001, is_draft: !publiee } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: 500 + f.j.vinted.filter((v) => /photos$/.test(v.chemin)).length, image_no: 1, url: PHOTOS[0], dominant_color: '#000', thumbnails: [] } };
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { publiee = true; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/\d+\/delete$/.test(e.chemin)) return o.suppression || { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const seq = (f) => f.j.vinted.map((v) => v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'L' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?').join('');
const suppressions = (f) => f.j.vinted.filter((v) => /\/delete$/.test(v.chemin)).length;
async function republier(f) { try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', titre: 'Manteau inventé', prix: 60, confirme: true }); } catch (e) { return { erreur: String(e && e.message || e) }; } }
async function publier(f) {
  const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1;
  try { await f.ctx.miseEnLigneTick(); } catch (_) {}
  return (f.store.vrmRepubFins || {})['9101'] || null;
}
async function cas(nom, o, attendu) {
  const f = monter(o);
  const r = await republier(f);
  const avant = seq(f);
  const fin = r && r.etape === 'attente' ? await publier(f) : null;
  const tout = seq(f);
  if (attendu === 'sans') {
    dit(suppressions(f) === 0, `${nom} : AUCUNE requête de suppression`, `${tout} · ${JSON.stringify(r)}`);
    dit(r && r.accepte === true && r.etape === 'attente' && String(r.draftId) === '88001' && /B$/.test(avant), `${nom} : brouillon rangé, mise en ligne planifiée (… → brouillon, puis plus rien avant la mise en ligne)`, `${avant} · ${JSON.stringify(r)}`);
    dit(/M/.test(tout) && fin && /fait|verif/.test(String(fin.etape || fin.etat || JSON.stringify(fin))), `${nom} : le brouillon est PUBLIÉ (completion envoyée)`, `${tout} · ${JSON.stringify(fin)}`);
    const br = Object.entries(f.lignes).find(([k]) => /^vinted_brouillon_88001$/.test(k));
    dit(br && String(br[1].ancienId) === '9101', `${nom} : le brouillon porte SON ancienne (ancienId 9101) — le N° suit par identité (src/repriseNumero.js)`, JSON.stringify(br && br[1]).slice(0, 300));
  } else {
    dit(avant === 'LAPPBS' && suppressions(f) === 1 && f.j.vinted.find((v) => /\/delete$/.test(v.chemin)).chemin.endsWith('/items/9101/delete'), `${nom} : coffre → brouillon → suppression de CETTE annonce (ordre inchangé)`, `${avant}`);
    dit(/M/.test(tout) && tout.indexOf('S') < tout.indexOf('M'), `${nom} : puis la mise en ligne, après la suppression`, tout);
  }
  return f;
}
(async () => {
  const dressingSans = [{ id: 7001, title: 'Autre annonce inventée', is_closed: false, is_draft: false, price: { amount: '30.0' } }];
  console.log('S1 · source cloud (supprimée chez Vinted, rangée chez VRM)');
  await cas('S1 cloud, Vinted rend 404', { item: { status: 404, body: {} } }, 'sans');
  console.log('S2 · absente de la lecture complète du compte');
  { const f = monter({ dressing: dressingSans }); let l = null; try { l = await f.ctx.lectureCompleteDuCompte('111'); } catch (_) {}
    console.log('    (lecture complète : lu=' + (l && l.lu) + ', ids=' + (l && l.ids ? [...l.ids].join(',') : '—') + ')'); }
  await cas('S2 absente du dressing lu', { dressing: dressingSans }, 'sans');
  console.log('S3 · vendue (en retour) dans le dressing rangé');
  await cas('S3 vendue', { dressing: [{ id: 9101, title: 'Manteau inventé', is_closed: true, item_closing_action: 'sold', price: { amount: '60.0' } }, ...dressingSans], suppression: { status: 403, body: {} } }, 'sans');
  console.log('S4 · fermée selon Vinted, dressing pas su');
  await cas('S4 fermée relue', { item: { status: 200, body: { item: { ...MODELE.item, is_closed: true, item_closing_action: 'sold' } } } }, 'sans');
  console.log('S5 · vivante : retirée comme avant');
  await cas('S5 vivante (dressing rangé)', { dressing: [{ id: 9101, title: 'Manteau inventé', is_closed: false, is_draft: false, price: { amount: '60.0' } }, ...dressingSans] }, 'avec');
  await cas('S5 vivante (relue, dressing pas su)', {}, 'avec');
  console.log('S6 · la règle pure');
  { const f = monter(); const A = f.ctx.ancienneARetirer;
    const r = (x) => (typeof A === 'function' ? A(x) : { retirer: 'absente' });
    const frais = { lu: Date.now() - 60000, ids: new Set(['7001']) }, vieux = { lu: Date.now() - 30 * 3600000, ids: new Set(['7001']) };
    dit(r({ id: '9101', dressing: { 9101: { is_closed: true } } }).retirer === false, 'S6 fermée au dressing ⇒ rien à retirer');
    dit(r({ id: '9101', dressing: { 9101: { is_hidden: true } } }).retirer === true, 'S6 masquée au dressing ⇒ elle est là, retirée');
    dit(r({ id: '9101', lecture: frais }).retirer === false, 'S6 absente de la lecture complète fraîche ⇒ rien à retirer');
    dit(r({ id: '9101', lecture: vieux }).retirer === null, 'S6 lecture de plus de 24 h ⇒ pas su (jamais « rien à retirer »)');
    dit(r({ id: '9101', lecture: vieux, appris: { status: 404 } }).retirer === false, 'S6 pas su, Vinted rend 404 par son identifiant ⇒ rien à retirer');
    dit(r({ id: '9101', appris: { status: 0, code: 'vinted-pause' } }).retirer === null, 'S6 relecture refusée ⇒ pas su');
    dit(r({ id: '9101', appris: { status: 200 } }).retirer === true, 'S6 relue ⇒ elle est là'); }
  console.log(ko ? `\n❌ republier sans ancienne : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ republier sans ancienne : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
