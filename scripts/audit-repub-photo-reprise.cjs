#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : UNE PHOTO SANS RÉPONSE N'EST PAS « REFUSÉE », ET LA SÉRIE REPRISE RELIT SES PHOTOS (<photo-repub-regle>, 29 déc.)
//
//  Julien, 29 déc. (photo de 20:04) : la série s'était mise en pause (« Vinted vérifie… »), puis, à la reprise, le 6ᵉ article
//  s'est arrêté sur « Vinted n'a pas accepté la photo 12 (0) » ; la même rangée disait « Arrêtée avant de commencer » et le
//  pop-up « Le site n'a pas répondu ». Mesuré : le « (0) » est le STATUT 0 de `vintedPageRepub` — aucune réponse lue de la
//  page (délai dépassé, page qui change, réseau) —, pas un refus de Vinted ; la liste des 12 photos était propre (12 clés
//  distinctes, aucune vide) ; l'arrêt n'avait AUCUN code, donc la série l'a rangé « sans-reponse ».
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) sur une annonce de 12 photos :
//   P1  la photo 12 reste sans réponse UNE fois ⇒ la même photo est renvoyée une fois, le brouillon part avec 12 photos
//       DISTINCTES (aucune vide, aucun doublon), rien n'est dit « refusé »
//   P2  la photo 12 reste sans réponse ⇒ deux essais, puis UN arrêt au code `photo-sans-reponse` : la phrase dit « n'a pas
//       répondu », jamais « n'a pas accepté » ; aucun brouillon, aucune suppression ; le pop-up (même code) dit « le site n'a
//       pas répondu », « rien n'a bougé », geste « Reprendre »
//   P3  la photo 12 vraiment refusée (400) ⇒ UN essai, code `photo-refusee`, le pop-up dit « le site a refusé »
//   P4  la série reprise après une pause : les liens rangés AVANT (coffre, fiche) ne servent plus (403) ; la relecture GET de
//       l'annonce donne les liens neufs des MÊMES photos (même clé) ⇒ ce sont eux qui partent, la republication aboutit
//   P5  une liste rangée avec doublons (deux formes d'une photo) et entrées vides ⇒ chaque photo part une fois
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'sans-second-essai': ['    if (photoSansReponse(rp)) {   // aucune réponse lue', '    if (false) {   // aucune réponse lue'],
  'sans-code': ["code: 'photo-sans-reponse', photo: i + 1, ", ''],
  'liens-ranges': ['if (f && f !== urls[k]) { second[k] = urls[k]; urls[k] = f; nf++; }', 'if (false) {}'],
  'cause-reseau': ["  if (c === 'photo-sans-reponse') return 'reseau';", ''],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ P\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-photo-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const DESC = 'Très bon état, portées deux fois, boîte d’origine';
const CLES = Array.from({ length: 12 }, (_, i) => `0${(i % 6) + 1}_0${String(i + 10).padStart(4, '0')}_Banc${String.fromCharCode(65 + i)}photo${i}`);
const lien = (k, sig) => `https://images1.vinted.net/tc/${k}/${(1000 + CLES.indexOf(k)).toString(16)}.jpeg?s=${sig}`;
const RANGEES = CLES.map((k) => lien(k, 'vieux'));
const NEUVES = CLES.map((k) => lien(k, 'neuf'));
const annonce = (photos) => ({ id: 9101, title: 'Adidas Handball Spezial', description: DESC, price: { amount: '60.0', currency_code: 'EUR' }, currency: 'EUR', catalog_id: 1234, brand_id: 53,
  brand_dto: { id: 53, title: 'Adidas' }, color1_id: 1, color2_id: null, item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1,
  isbn: null, imei: null, manufacturer: null, manufacturer_labelling: null, measurement_length: null, measurement_width: null, shipment_prices: { domestic: null }, is_draft: false,
  photos: photos.map((u, i) => ({ id: 700 + i, url: u, full_size_url: u })) });

// o.photo12 : (n° d'essai de la photo 12) ⇒ 'rien' (aucune réponse) | 400 | 'ok'
function monter(o = {}) {
  const coffre = { id: '9101', title: 'Adidas Handball Spezial', price: 60, photos: o.coffrePhotos || RANGEES, desc: DESC };
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '269' } } }, vinted_item_details: {}, coffre_111_9101: coffre };
  let n = 500; const essais12 = { n: 0 }; const corps = [];
  const f = faireFond({ src: BG, lignes, store: { __repubRequetes: true },
    cdn: (u) => (o.cdn ? o.cdn(u) : { status: 200, body: 'JPEG-' + u }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return { status: 200, body: { item: annonce(o.lues || RANGEES) } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) {
        const k = f.j.vinted.filter((v) => v.methode === 'POST' && /\/api\/v2\/photos$/.test(v.chemin)).length;   // n° d'envoi
        const rang = k - essais12.n;   // la photo visée (1…12), les renvois de la 12 comptés à part
        if (rang >= 12 && o.photo12) { essais12.n++; const r = o.photo12(essais12.n); if (r === 'rien') throw new Error('pas de réponse'); if (typeof r === 'number') return { status: r, body: { errors: [{ field: 'photo', value: 'refusée' }] } }; essais12.n--; }
        n++; return { status: 200, body: { id: n, orientation: 0 } };
      }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { corps.push(e.corps); return { status: 200, body: { draft: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/item_upload\/catalogs/.test(e.chemin)) return { status: 200, body: { catalogs: [] } };
      if (e.methode === 'GET' && /\/item_upload\/colors/.test(e.chemin)) return { status: 200, body: { colors: [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.essais12 = essais12; f.brouillons = corps;
  return f;
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const envoisPhoto = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /\/api\/v2\/photos$/.test(v.chemin)).length;
const brouillon = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /\/item_upload\/drafts$/.test(v.chemin));
const suppr = (f) => f.j.vinted.filter((v) => /delete$/.test(v.chemin) || v.methode === 'DELETE');
const idsBrouillon = (f) => { try { const b = JSON.parse(f.brouillons[0]); const d = b.draft || b.item || b; return (d.assigned_photos || []).map((p) => p && p.id); } catch (_) { return null; } };
async function republier(f) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 60, titre: 'Adidas Handball Spezial', confirme: true }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
const propre = (ids) => Array.isArray(ids) && ids.length === 12 && ids.every((x) => Number(x) > 0) && new Set(ids).size === 12;

(async () => {
  console.log('P1 · la photo 12 sans réponse une fois');
  { const f = monter({ photo12: (k) => (k === 1 ? 'rien' : 'ok') }); const r = await republier(f); const ids = idsBrouillon(f);
    dit(envoisPhoto(f) === 13 && brouillon(f).length === 1, 'P1 la photo 12 est renvoyée UNE fois, le brouillon part', `envois=${envoisPhoto(f)} brouillons=${brouillon(f).length} r=${JSON.stringify(r).slice(0, 300)}`);
    dit(propre(ids), 'P1 le brouillon porte 12 photos distinctes, aucune vide', JSON.stringify(ids));
    dit(!/pas accepté|refus/i.test(String(r && r.raison || '')), 'P1 rien n’est dit « refusé »', r && r.raison); }

  console.log('P2 · la photo 12 reste sans réponse');
  { const f = monter({ photo12: () => 'rien' }); const r = await republier(f);
    const ret = f.ctx.echecRassurant('republier', { code: String((r && r.code) || 'sans-reponse'), etape: 'coffre', lu: { enLigne: true } });
    dit(envoisPhoto(f) === 13 && !brouillon(f).length && !suppr(f).length, 'P2 deux essais de la photo 12, aucun brouillon, aucune suppression', `envois=${envoisPhoto(f)} ${ecr(f).map((v) => v.chemin).join(',')}`);
    dit(r && r.code === 'photo-sans-reponse' && /n'a pas répondu/.test(String(r.raison)) && !/pas accepté/.test(String(r.raison)) && /photo 12/.test(String(r.raison)), 'P2 UN arrêt `photo-sans-reponse` : « Vinted n’a pas répondu … photo 12 », jamais « n’a pas accepté »', JSON.stringify(r).slice(0, 400));
    dit(ret.cause === 'reseau' && ret.etat === 'intact' && ret.geste === 'reprendre', 'P2 le pop-up (même code) : « le site n’a pas répondu », « rien n’a bougé », geste « Reprendre »', JSON.stringify(ret)); }

  console.log('P3 · la photo 12 vraiment refusée');
  { const f = monter({ photo12: () => 400 }); const r = await republier(f);
    const ret = f.ctx.echecRassurant('republier', { code: String((r && r.code) || 'sans-reponse'), etape: 'coffre', lu: { enLigne: true } });
    dit(envoisPhoto(f) === 12 && !brouillon(f).length, 'P3 un seul envoi de la photo refusée (un refus n’est pas renvoyé)', `envois=${envoisPhoto(f)}`);
    dit(r && r.code === 'photo-refusee' && /a refusé la photo 12 \(400\)/.test(String(r.raison)) && ret.cause === 'refus' && ret.etat === 'intact', 'P3 code `photo-refusee`, « Vinted a refusé la photo 12 (400) », le pop-up dit « le site a refusé »', JSON.stringify({ r, ret }).slice(0, 400)); }

  console.log('P4 · la série reprise après une pause : les liens rangés avant ne servent plus');
  { const f = monter({ lues: NEUVES, cdn: (u) => (/s=vieux/.test(u) ? { status: 403, body: '' } : { status: 200, body: 'JPEG-' + u }) }); const r = await republier(f);
    dit(brouillon(f).length === 1 && propre(idsBrouillon(f)), 'P4 les liens LUS à l’instant (mêmes photos, même clé) partent : brouillon avec 12 photos', `brouillons=${brouillon(f).length} r=${JSON.stringify(r).slice(0, 300)}`); }

  console.log('P5 · une liste rangée avec doublons et entrées vides');
  { const sale = []; RANGEES.forEach((u, i) => { sale.push(u); if (i % 3 === 0) sale.push(u.replace('/tc/', '/t/').replace(/\.jpeg\?.*$/, '/f800/x.webp')); if (i % 4 === 0) sale.push(''); });
    const f = monter({ coffrePhotos: sale }); const r = await republier(f);
    dit(envoisPhoto(f) === 12 && brouillon(f).length === 1 && propre(idsBrouillon(f)), 'P5 chaque photo part UNE fois (12 envois, 12 photos distinctes)', `envois=${envoisPhoto(f)} r=${JSON.stringify(r).slice(0, 200)}`); }

  console.log(`\n${ko ? '❌' : '✅'} republication, photos : ${ok} vérifications, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
