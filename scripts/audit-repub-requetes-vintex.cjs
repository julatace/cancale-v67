#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER « COMME VINTEX » PAR LES REQUÊTES DE LA PAGE (ext. 5.571, `repubrequetes`)
//
//  Julien, 7 déc. : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire, mais tu fais tout comme les
//  fonctionnalités etc. » ; « tu fais absolument tout pareil ». La séquence capturée chez lui (une republication de Vintex,
//  tout depuis la page d'UN onglet vinted.fr) : lecture de l'annonce → attributs → photos une par une (~1–1,4 s) → brouillon
//  → suppression de l'ancienne (~0,26 s après) → après SON délai (2 min par défaut depuis le 31 déc.) relecture du brouillon → mise en ligne
//  (completion) → relecture du dressing (~10 s). On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted :
//   Q1  défaut = les requêtes : l'ordre exact L A P P B S, puis (planifié) L M W ; tout part de la PAGE (cookies, jeton de la
//       page, jamais d'`Authorization`)
//   Q2  les corps : brouillon {draft:{id:null,…, assigned_photos longues, temp_uuid}, parcel:null, upload_session_id} ;
//       completion {draft:{id,…, assigned_photos [{id,orientation}]}, parcel:null, push_up:false, upload_session_id}
//   Q3  les pauses mesurées, tirées au hasard dans leur plage, aucune en plus ; deux passages ⇒ des délais différents
//   Q4  SON délai de mise en ligne (2 min par défaut depuis le 31 déc., 80–120 %) ; « Publier automatiquement » éteint ⇒ le brouillon reste
//   Q5  « fait » seulement VU dans le dressing ; absente ou pas lue ⇒ « incertain », jamais « fait »
//   Q6  brouillon refusé, brouillon sans identifiant, photo refusée ⇒ AUCUNE suppression
//   Q7  le coffre pas écrit ⇒ RIEN ne part chez Vinted ; sans jeton de la page ⇒ le formulaire de la page (2 janv.) ; sans confirmation ⇒ rien
//   Q8  la porte (`vintedPageRepub`) refuse toute autre écriture (prix, mise à jour, favoris) : rien ne part
//   Q9  403 sur une photo ⇒ pause posée, ni brouillon ni suppression ; « Dupliquer » ⇒ jamais de suppression
//   Q10 `vrmRepubChemin: 'formulaire'` (d'avant) IGNORÉ (22 déc., aucun choix) ; `methode: 'formulaire'` interne ⇒ le formulaire
//   Q13 (18 déc.) une mise en ligne ACCEPTÉE (identifiant rendu) pas vue dans la page 1 du dressing : relue par son identifiant
//       (en ligne ⇒ « fait ») ; sinon « Publiée, Vinted vérifie », suivie seule (3–8 min au hasard, lecture seule), jamais « à reprendre »
//   Q12 (18 déc.) la page sans meta : le jeton de SA config passe avant celui gardé par le fond (périmé) ; aucun jeton dans la
//       page ⇒ celui du fond en dernier recours
//   Q11 (16 déc., 5.670) brouillon refusé en 429, 403 ou par un captcha ⇒ la phrase dit quoi, jusqu'à quand (l'heure de la
//       pause POSÉE) et le geste (« Captcha sur Vinted … Résous-le dans l'onglet Vinted, puis touche « Reprendre » ») ; un 422
//       garde sa phrase ; aucune suppression
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { heureAttendue, HEURE_DITE } = require('./_heure-attendue.cjs');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'porte-ouverte': ["function ecritureRepubPermise(adresse) { const a = String(adresse || ''); return ECRITURES_REPUB.some((re) => re.test(a)); }", 'function ecritureRepubPermise(adresse) { return true; }'],
  'formulaire-par-defaut': ["return v === 'formulaire' ? 'formulaire' : 'requetes'; } catch (_) { return 'requetes'; } }", "return v === 'requetes' ? 'requetes' : 'formulaire'; } catch (_) { return 'formulaire'; } }"],
  // 5.756 : le panneau pourrait de nouveau ranger « formulaire » (le choix rendu)
  'choix-rendu': ["if (v !== 'requetes') return { ok: false, raison: 'la republication passe par la page de Vinted (aucun autre chemin à choisir)' };", "if (v !== 'requetes' && v !== 'formulaire') return { ok: false, raison: 'chemin inconnu' };"],
  // 5.756 : une valeur « formulaire » rangée par une version d'avant survivrait à la mise à jour (le choix caché)
  'choix-garde': ["async function oublierCheminRepub() { try { await chrome.storage.local.remove(CHEMIN_REPUB); return true; } catch (_) { return false; } }", "async function oublierCheminRepub() { return true; }"],
  'supprime-sans-id': ["if (!draftId) {\n    noterDiag('repub_req_brouillon_sans_id');", "if (false) {\n    noterDiag('repub_req_brouillon_sans_id');"],
  'supprime-sur-refus': ["if (!rb.ok) {\n    noterDiag(`repub_req_brouillon_refuse_${rb.status}`);", "if (false) {\n    noterDiag(`repub_req_brouillon_refuse_${rb.status}`);"],
  'photos-sans-pause': ["if (i > 0) await pauseRepubPage('photo', uid);", ''],
  'delai-fixe': ['return Math.round(base * 60000 * (0.8 + hasard() * 0.4));', 'return Math.round(base * 60000);'],
  'pauses-fixes': ['const ms = Math.round(p[0] + Math.random() * (p[1] - p[0])) * (await facteurPrudence(uid));', 'const ms = Math.round((p[0] + p[1]) / 2) * (await facteurPrudence(uid));'],
  'fait-sans-dressing': ["      if (vu !== true) {   // « pas su » ne vaut pas « oui »", '      if (false) {'],
  'coffre-ignore': ["if (okCoffre !== true) { noterDiag('repub_req_coffre_rate');", "if (false) { noterDiag('repub_req_coffre_rate');"],
  'photos-courtes': ['longues.push(photoAssigneeLongue(pid, rp.json));', 'longues.push({ id: pid, orientation: 0 });'],
  'dupliquer-supprime': ["if (!dupliquer) {\n    etapeRepub(id, 'suppression');", "if (true) {\n    etapeRepub(id, 'suppression');"],
  'refus-muet': ['async function phraseRefusRepub(rb, uid, frein, quoi) {\n  const st = Number(rb && rb.status) || 0;', 'async function phraseRefusRepub(rb, uid, frein, quoi) { return null;\n  const st = Number(rb && rb.status) || 0;'],
  'refus-sans-captcha': ['  if (captcha) return { code: \'verification\'', '  if (false) return { code: \'verification\''],
  'jeton-fond-dabord': ["        const differe = !!(csrf && RE_J.test(String(csrfFond || '')) && String(csrfFond) !== csrf);\n        if (!csrf && RE_J.test(String(csrfFond || ''))) { csrf = String(csrfFond); source = 'entete'; }\n        // </jeton-page-repub-regle>", "        const differe = false; if (RE_J.test(String(csrfFond || ''))) { csrf = String(csrfFond); source = 'entete'; }\n        // </jeton-page-repub-regle>"],
  'sans-relecture-id': ["if (vu !== true && idRendu && (await annonceParId(acc, nouvelIdV)) === 'en-ligne') vu = true;", ''],
  'verif-a-reprendre': ["const reussi = verif || (sorte === 'republier'", "const reussi = (sorte === 'republier'"],
  'suivi-delai-fixe': ['const suiviVerifDelai = (n) => (Number(n) >= SUIVI_VERIF_MAX ? tirerEntre(2 * 3600000, 4 * 3600000) : tirerEntre(180000, 480000));', 'const suiviVerifDelai = () => 300000;'],
  'push-up': ['return { draft: d, parcel: null, push_up: false, upload_session_id: temp };', 'return { draft: d, parcel: null, push_up: true, upload_session_id: temp };'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ Q\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-vintex-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Nike Air Max 1', description: 'nickel', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];

function monter(o = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', title: 'Nike Air Max 1', price: 60, desc: 'Nickel, boîte d’origine', photos: PHOTOS },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } };
  let n = 500, publiee = false;
  const store = o.chemin ? { vrmRepubChemin: o.chemin } : { __repubRequetes: true };
  const f = faireFond({ src: BG, lignes, store, cdn: () => ({ status: 200 }), ecritureKO: (id) => !!o.coffreKO && /^coffre_/.test(id),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return { status: 200, body: MODELE };
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return publiee && o.parId ? (typeof o.parId === 'function' ? o.parId() : o.parId) : { status: 200, body: { item: { id: 88001, is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; if (o.photo403 && n === 502) return { status: 403, body: {} }; if (o.photoRefus && n === 502) return { status: 422, body: { code: 99 } }; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) return o.brouillon || { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { publiee = true; return o.completion || { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return o.dressing || { status: 200, body: { items: [{ id: 88001, is_draft: false }] } };
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  // 18 déc. : la page de vinted.fr n'a plus de balise meta (mesuré chez Julien : `repub_csrf_entete` 17, `meta` 0) — `jetonConfig`
  //    sert le jeton là où la page le tient maintenant (sa config CSRF_TOKEN), sans meta.
  if (o.jetonConfig) f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: () => null, scripts: [{ textContent: 'self.__next_f.push([1,"{\\"CSRF_TOKEN\\":\\"' + JETON + '\\",\\"X\\":1}"])' }] };
  else if (!o.sansJeton) f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  else f.ctx.document = { cookie: '', querySelector: () => null, scripts: [] };
  return f;
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const seq = (f) => f.j.vinted.map((v) => v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin) ? 'L' : /attributes$/.test(v.chemin) ? 'A' : /photos$/.test(v.chemin) ? 'P' : /completion$/.test(v.chemin) ? 'M' : /drafts$/.test(v.chemin) ? 'B' : /delete$/.test(v.chemin) ? 'S' : /wardrobe/.test(v.chemin) ? 'W' : '?').join('');
const corpsDe = (f, re) => { const v = f.j.vinted.find((x) => x.methode === 'POST' && re.test(x.chemin)); try { return JSON.parse(v.corps); } catch (_) { return null; } };
async function republier(f, extra = {}) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 54, titre: 'Nike Air Max 1', confirme: true, ...extra }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
async function publierMaintenant(f) {
  const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1;
  try { await f.ctx.miseEnLigneTick(); } catch (_) {}
  return (f.store.vrmRepubFins || {})['9101'] || null;
}
const pauses = (f) => (f.ctx.__vrmPausesVues || []).filter((p) => /^repubpage_/.test(p[0]));

(async () => {
  console.log('Q1–Q5 · le chemin de Vintex, par défaut');
  const f = monter();
  const t0 = Date.now();
  const r = await republier(f);
  dit(r && r.accepte === true && r.etape === 'attente' && r.draftId === '88001' && r.methode === 'requetes', 'Q1 par défaut : les requêtes de la page ; brouillon rangé, ancienne supprimée, mise en ligne planifiée', JSON.stringify(r));
  dit(seq(f) === 'LAPPBS', 'Q1 ordre de Vintex avant la mise en ligne : lecture → attributs → photo ×2 → brouillon → suppression', seq(f));
  const tous = f.j.vinted;
  dit(tous.length > 0 && tous.every((v) => v.origine === 'page'), 'Q1 tout part de la PAGE de l’onglet vinted.fr (aucune requête du fond)', JSON.stringify(tous.map((v) => v.origine)));
  dit(ecr(f).length > 0 && ecr(f).every((v) => v.credentials === 'include' && v.entetes && v.entetes['x-csrf-token'] === JETON && !Object.keys(v.entetes).some((k) => /^authorization$/i.test(k))), 'Q1 écritures : cookies de la page, jeton de la page, jamais d’Authorization', JSON.stringify(ecr(f).map((v) => [v.credentials, Object.keys(v.entetes || {})])));
  const att = corpsDe(f, /attributes$/);
  dit(att && JSON.stringify(att) === JSON.stringify({ attributes: [{ code: 'category', value: [1234] }] }), 'Q2 attributs : {attributes:[{code:"category", value:[catalog_id]}]}', JSON.stringify(att));
  const cb = corpsDe(f, /item_upload\/drafts$/) || {}, d = cb.draft || {};
  dit(d.id === null && d.title === 'Nike Air Max 1' && String(d.price) === '54' && d.catalog_id === 1234 && cb.parcel === null && typeof d.temp_uuid === 'string' && d.temp_uuid.length > 8 && cb.upload_session_id === d.temp_uuid && !('push_up' in cb), 'Q2 brouillon : draft.id null, champs de CETTE annonce, parcel null, upload_session_id = temp_uuid, pas de push_up', JSON.stringify({ id: d.id, t: d.title, p: d.price, c: d.catalog_id, u: cb.upload_session_id, tu: d.temp_uuid }));
  dit(Array.isArray(d.assigned_photos) && d.assigned_photos.map((p) => p.id).join(',') === '501,502' && d.assigned_photos.every((p) => JSON.stringify(Object.keys(p).sort()) === '["ai_detected","c2pa_read_error","digital_source_type","id","orientation"]'), 'Q2 brouillon : photos NEUVES dans l’ordre, forme longue de Vintex (id, orientation, ai_detected, c2pa_read_error, digital_source_type)', JSON.stringify(d.assigned_photos));
  const fd = f.j.vinted.filter((v) => /photos$/.test(v.chemin));
  dit(fd.length === 2 && fd.every((v) => /photo\[type\]/.test(String(v.corps)) || String(v.corps) === '[object FormData]'), 'Q2 photos : multipart (FormData), une requête par photo', JSON.stringify(fd.map((v) => String(v.corps).slice(0, 40))));
  const pv = pauses(f).map((p) => p[0].slice(10));
  const plage = { attributs: [150, 260], premierePhoto: [400, 650], photo: [900, 1400], brouillon: [650, 950], suppression: [200, 340], completion: [150, 260], verifier: [8500, 11500] };
  dit(pv.join(',') === 'attributs,premierePhoto,photo,brouillon,suppression', 'Q3 les pauses mesurées chez Vintex, aucune en plus : attributs, 1re photo, entre deux photos, brouillon, suppression (+0,26 s)', pv.join(','));
  dit(pauses(f).every(([q, ms]) => { const p = plage[q.slice(10)]; return p && ms >= p[0] && ms <= p[1]; }), 'Q3 chaque pause dans SA plage mesurée (photo 0,9–1,4 s ; suppression 0,2–0,34 s)', JSON.stringify(pauses(f)));
  const job = Object.values(f.store.vrmRepubAttente || {})[0] || {};
  const dms = Number(job.du) - t0;
  dit(job.chemin === 'requetes' && dms >= 0.8 * 2 * 60000 - 5000 && dms <= 1.2 * 2 * 60000 + 5000, 'Q4 mise en ligne planifiée à SON délai : 2 min par défaut (décision du 31 déc., 15 avant), tiré entre 80 et 120 %', `du-t0=${Math.round(dms / 1000)} s chemin=${job.chemin}`);
  f.ctx.__vrmPausesVues = []; f.j.vinted.length = 0;
  const fin = await publierMaintenant(f);
  dit(seq(f) === 'LMW', 'Q1 après le délai : relecture du brouillon → completion → relecture du dressing', seq(f));
  const cc = corpsDe(f, /completion$/) || {}, dc = cc.draft || {};
  dit(dc.id === 88001 && cc.push_up === false && cc.parcel === null && typeof cc.upload_session_id === 'string' && cc.upload_session_id.length > 8 && Array.isArray(dc.assigned_photos) && dc.assigned_photos.length === 2 && dc.assigned_photos.every((p) => JSON.stringify(Object.keys(p).sort()) === '["id","orientation"]'), 'Q2 completion : draft.id = le brouillon, photos {id, orientation}, parcel null, push_up false', JSON.stringify(cc).slice(0, 300));
  dit(pauses(f).map((p) => p[0].slice(10)).join(',') === 'completion,verifier', 'Q3 completion +0,2 s, dressing relu ~10 s après, rien de plus', JSON.stringify(pauses(f)));
  dit(fin && fin.etape === 'fait' && fin.nouvelId === '88001', 'Q5 « fait » : la nouvelle annonce VUE dans le dressing', JSON.stringify(fin));
  // Q3 deux passages : des délais différents (au hasard).
  { const g = monter(); await republier(g); const a1 = pauses(f).concat(pauses(g)).map((p) => p[1]); const h = monter(); await republier(h);
    const x = pauses(g).map((p) => p[1]).join(','), y = pauses(h).map((p) => p[1]).join(',');
    dit(x && y && x !== y && new Set(pauses(g).filter((p) => p[0] === 'repubpage_photo').concat(pauses(h).filter((p) => p[0] === 'repubpage_photo')).map((p) => p[1])).size === 2, 'Q3 deux republications ⇒ des délais différents (tirés au hasard)', `${x} | ${y}`); void a1;
    const d1 = Object.values(g.store.vrmRepubAttente || {})[0], d2 = Object.values(h.store.vrmRepubAttente || {})[0];
    dit(d1 && d2 && Math.abs((d1.du - d2.du)) > 1000, 'Q4 deux délais de mise en ligne différents (jamais deux fois le même)', `${d1 && d1.du} ${d2 && d2.du}`); }
  { const g = monter(); const rr = await republier(g, { delaiPublication: 3 }); const jb = Object.values(g.store.vrmRepubAttente || {})[0] || {}; const ms = Number(jb.du) - Date.now();
    dit(rr.etape === 'attente' && ms > 0.8 * 3 * 60000 - 5000 && ms <= 1.2 * 3 * 60000 + 5000, 'Q4 SON délai (3 min) respecté, au hasard autour', `${Math.round(ms / 1000)} s`); }
  { const g = monter(); const rr = await republier(g, { versBrouillon: true });
    dit(rr.etape === 'fait' && rr.brouillon === true && seq(g) === 'LAPPBS' && !Object.keys(g.store.vrmRepubAttente || {}).length, '« Publier automatiquement » éteint : le brouillon reste, aucune mise en ligne planifiée', `${seq(g)} ${JSON.stringify(rr)}`.slice(0, 300)); }
  console.log('Q5 · « fait » seulement vu');
  // 18 déc. : absente de la page 1 du dressing ET encore brouillon relue par son identifiant ⇒ « Vinted vérifie » (Q13), jamais « fait ».
  { const g = monter({ dressing: { status: 200, body: { items: [{ id: 77 }] } } }); await republier(g); const fn = await publierMaintenant(g);
    dit(fn && fn.etape !== 'fait', 'Q5 absente du dressing (et pas en ligne par son identifiant) ⇒ jamais « fait »', JSON.stringify(fn)); }
  { const g = monter({ dressing: { status: 500, body: {} } }); await republier(g); const fn = await publierMaintenant(g);
    dit(fn && fn.etape !== 'fait', 'Q5 dressing pas lu ⇒ jamais « fait » (« pas su » ne vaut pas « oui »)', JSON.stringify(fn)); }
  { const g = monter({ dressing: { status: 200, body: { items: [{ id: 77 }] } }, completion: { status: 200, body: { code: 0 } } }); await republier(g); const fn = await publierMaintenant(g);
    // 31 déc. (<serie-tient-regle>) : rien n'est dit « fait » ni redit « à reprendre » — le MÊME brouillon est relu dans 2 min, aucune 2ᵉ mise en ligne à ce tour.
    const j5 = Object.values(g.store.vrmRepubAttente || {})[0];
    dit((!fn || fn.etape === 'incertain') && j5 && j5.phase === 'envoi' && seq(g).split('M').length === 2, 'Q5 Vinted n’a rendu AUCUN identifiant et l’annonce n’est pas vue ⇒ jamais « fait » : le brouillon sera relu, rien n’est renvoyé', JSON.stringify({ fn, j5: j5 && j5.phase, s: seq(g) })); }
  console.log('Q6 · jamais de suppression sans brouillon prouvé');
  { const g = monter({ brouillon: { status: 422, body: { code: 99, message: 'refus' } } }); const rr = await republier(g);
    dit(!/S/.test(seq(g)) && rr.etape === 'echec', 'Q6 brouillon refusé ⇒ aucune suppression, l’annonce reste en ligne', `${seq(g)} ${rr.etape}`); }
  { const g = monter({ brouillon: { status: 422, body: { code: 99, draft: { id: 88001 } } } }); const rr = await republier(g);
    dit(!/S/.test(seq(g)) && rr.etape === 'echec', 'Q6 brouillon refusé même avec un identifiant dans la réponse ⇒ aucune suppression', `${seq(g)} ${rr.etape}`); }
  { const g = monter({ brouillon: { status: 200, body: { ok: true } } }); const rr = await republier(g);
    dit(!/S/.test(seq(g)) && rr.etape !== 'fait', 'Q6 brouillon sans identifiant ⇒ aucune suppression', `${seq(g)} ${rr.etape}`); }
  { const g = monter({ photoRefus: true }); const rr = await republier(g);
    dit(seq(g) === 'LAPP' && rr.etape !== 'fait', 'Q6 photo refusée ⇒ ni brouillon ni suppression', `${seq(g)} ${rr.etape}`); }
  console.log('Q7 · rien ne part sans ses gardes');
  { const g = monter({ coffreKO: true }); const rr = await republier(g);
    dit(ecr(g).length === 0 && rr.etape === 'echec', 'Q7 coffre pas écrit ⇒ aucune écriture chez Vinted', `${seq(g)} ${JSON.stringify(rr).slice(0, 200)}`); }
  { const g = monter({ sansJeton: true }); const rr = await republier(g);
    // (2 janv., cause vraie : « si une méthode marche pas, elle en teste plusieurs ») la requête de VRM ne part pas sans jeton ; l'autre voie, les boutons de la page.
    dit(g.j.vinted.every((v) => v.methode === 'GET' || !(v.entetes && v.entetes['x-csrf-token'])) && rr.methode === 'formulaire' && (seq(g).match(/B/g) || []).length === 1 && (seq(g).match(/S/g) || []).length === 1, 'Q7 sans jeton de la page ⇒ aucune requête de VRM ; le formulaire de la page prend le relais, UN brouillon, UNE suppression', `${seq(g)} ${JSON.stringify(rr).slice(0, 200)}`); }
  { const g = monter(); const rr = await republier(g, { confirme: false });
    dit(ecr(g).length === 0 && rr.accepte === false, 'Q7 sans SA confirmation ⇒ rien ne part', `${seq(g)} ${JSON.stringify(rr).slice(0, 200)}`); }
  console.log('Q8 · la porte n’ouvre que cinq écritures');
  { const g = monter(); const acc = { vinted_user_id: '111', domain: 'www.vinted.fr', access_token: 'jeton' };
    const essais = [['/api/v2/items/9101', { item: { price: 1 } }], ['/api/v2/item_upload/items/9101', { item: {} }], ['/api/v2/transactions/5/offers', {}], ['/api/v2/items/9101/is_hidden', {}], ['/api/v2/photos', { a: 1 }]];
    const rs = []; if (typeof g.ctx.vintedPageRepub === 'function') for (const [a, c] of essais) rs.push(await g.ctx.vintedPageRepub(acc, a, c));
    dit(ecr(g).length === 0 && rs.length === essais.length && rs.every((x) => x && x.rienParti), 'Q8 prix, mise à jour, offre, masquer, photo sans fichier ⇒ refusés, rien ne part', `${ecr(g).length} ${JSON.stringify(rs.map((x) => x && x.rienParti))}`); }
  console.log('Q9 · freins et Dupliquer');
  { const g = monter({ photo403: true }); const rr = await republier(g);
    dit(seq(g) === 'LAPP' && rr.accepte === false && !!(g.store.vrmPauseVinted || g.store.vrmPauseBloque), 'Q9 403 sur une photo ⇒ pause posée, ni brouillon ni suppression', `${seq(g)} ${JSON.stringify(rr).slice(0, 160)} ${Object.keys(g.store).filter((k) => /ause/.test(k))}`); }
  { const g = monter(); const rr = await republier(g, { dupliquer: true });
    dit(!/S/.test(seq(g)) && /B/.test(seq(g)), 'Q9 « Dupliquer » ⇒ un brouillon, jamais de suppression', `${seq(g)} ${JSON.stringify(rr).slice(0, 160)}`); }
  console.log('Q10 · aucun choix de chemin (22 déc.) ; le formulaire reste en réserve interne');
  { const g = monter(); const rr = await g.ctx.poserReglagesCommeBleam({ repub: 'formulaire' }); const v1 = g.store.vrmRepubChemin; const r2 = await g.ctx.poserReglagesCommeBleam({ repub: 'requetes' });
    dit(rr && rr.ok === false && v1 === undefined && r2 && r2.ok !== false, 'Q10 le panneau ne peut plus ranger « formulaire » (refusé, rien d’écrit) ; « requetes » reste accepté', JSON.stringify({ rr, r2, v1 })); }
  { const g = monter({ chemin: 'formulaire' }); const ok = await g.ctx.oublierCheminRepub();
    dit(ok === true && g.store.vrmRepubChemin === undefined && (await g.ctx.cheminRepub()) === 'requetes', 'Q10 une valeur « formulaire » d’avant est effacée à la mise à jour ⇒ les requêtes de la page', JSON.stringify(g.store.vrmRepubChemin)); }
  { const g = monter({ chemin: 'formulaire' }); const rr = await republier(g);
    dit(!g.j.vinted.some((v) => /attributes$/.test(v.chemin)) && rr.methode !== 'requetes' && (g.j.etapesPage || []).length > 0, 'Q10 le formulaire en réserve (posé par le banc) ⇒ le formulaire de la page, aucune écriture fabriquée', `${seq(g)} ${(g.j.etapesPage || []).length}`); }
  console.log('Q11 · un brouillon refusé dit quoi, jusqu’à quand, quel geste');
  const heureDe = (g) => { const p = g.store.vrmPauseVinted; const j = p && Number(p.jusqua); if (!(j > Date.now())) return null; return heureAttendue(j); };   // « HH:MM », ou « jeu. 00:10 » si la pause finit le lendemain
  { const g = monter({ brouillon: { status: 429, body: {} } }); const rr = await republier(g); const h = heureDe(g); const t = String(rr.raison || '');
    dit(!/S/.test(seq(g)) && rr.etape === 'echec' && !!h && t.startsWith(`Vinted freine (429) : VRM attend jusqu'à ${h}. Relance cet article ensuite.`) && rr.rjCode === 'pause', 'Q11 429 ⇒ « Vinted freine (429) : VRM attend jusqu’à HH:MM » (l’heure de la pause posée) et le geste', `${h} ${t}`); }
  { const g = monter({ brouillon: { status: 403, body: { code: 106, message: 'refus' } } }); const rr = await republier(g); const t = String(rr.raison || '');
    const m = new RegExp("^Vinted a refusé le brouillon \\(403\\) : VRM attend jusqu'à (" + HEURE_DITE + ")\\. Relance cet article ensuite\\.").exec(t);
    dit(!/S/.test(seq(g)) && rr.etape === 'echec' && !!m && rr.rjCode === 'refus-vinted', 'Q11 403 ⇒ « Vinted a refusé le brouillon (403) : VRM attend jusqu’à HH:MM. Relance cet article ensuite. »', t); }
  { const g = monter({ brouillon: { status: 403, body: { url: 'https://geo.captcha-delivery.com/captcha/?initialCid=banc' } } }); const rr = await republier(g); const t = String(rr.raison || '');
    dit(!/S/.test(seq(g)) && rr.etape === 'echec' && t.startsWith("Captcha sur Vinted (403) : le brouillon n'est pas parti. Résous-le dans l'onglet Vinted, puis touche « Reprendre ».") && rr.rjCode === 'verification', 'Q11 captcha ⇒ « Captcha sur Vinted (403) … Résous-le dans l’onglet Vinted, puis touche « Reprendre » »', t); }
  { const g = monter({ brouillon: { status: 422, body: { code: 99, message: 'refus' } } }); const rr = await republier(g); const t = String(rr.raison || '');
    dit(/^Vinted a refusé le brouillon \(422/.test(t) && !('rjCode' in rr), 'Q11 422 (un champ) ⇒ la phrase du refus, inchangée', t); }
  console.log('Q12 · le jeton que la PAGE tient maintenant, jamais celui gardé par le fond (18 déc.)');
  //  Mesuré chez Julien (diag de l'extension) : `repub_csrf_entete` 17 fois, `meta` 0, `config` 0 — chaque écriture de la
  //  republication partait avec le jeton gardé par le fond, qui peut dater d'une session d'avant (le 403 ACCESS_DENIED des
  //  favoris le 8 déc. : `2026-12-08-requetes-vintex.md`). La page tient son jeton dans sa config : il passe d'abord.
  { const g = monter({ jetonConfig: true });
    const PERIME = 'jeton-perime-d-une-session-d-avant-0000';
    await g.envoyer({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'csrf', csrf: PERIME }, { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 });
    const rr = await republier(g); const W = ecr(g); const jetons = W.map((x) => (x.entetes || {})['x-csrf-token']);
    dit(rr && rr.accepte === true && seq(g) === 'LAPPBS' && jetons.length === 5 && jetons.every((t) => t === JETON), 'Q12 sans meta : chaque écriture porte le jeton de la config de la PAGE, jamais l’en-tête périmé gardé par le fond', JSON.stringify(jetons));
    const dg = JSON.stringify(g.j.diags.filter((k) => /csrf/.test(k)));
    dit(/repub_csrf_config/.test(dg) && /repub_csrf_fond_perime/.test(dg) && !/repub_csrf_entete/.test(dg), 'Q12 diagnostic : source « config » et « fond périmé » notés, jamais « entete »', dg.slice(0, 300)); }
  { const g = monter({ sansJeton: true }); g.ctx.document = { cookie: '', querySelector: () => null, scripts: [] };
    await g.envoyer({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'csrf', csrf: 'jeton-garde-par-le-fond-0123456789' }, { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox', frameId: 0 });
    const rr = await republier(g); const W = ecr(g);
    dit(W.length > 0 && W.every((x) => (x.entetes || {})['x-csrf-token'] === 'jeton-garde-par-le-fond-0123456789'), 'Q12 la page n’en tient aucun : le jeton gardé par le fond reste le dernier recours (rien inventé)', JSON.stringify(rr && rr.raison)); }
  console.log('Q13 · une mise en ligne ACCEPTÉE se suit par son identifiant (18 déc., capture de Julien : « 0 sur 1 · à reprendre »)');
  //  Mesuré (repub_trace du 18 déc.) : completion 200, `item.id` rendu ; la page 1 du dressing (20 par pertinence) ne la montrait
  //  pas encore. Avant : « incertain » ⇒ « Faites : 0 · à reprendre : 1 », « En ligne · arrêtée ici ».
  const PAS_DANS_PAGE1 = { status: 200, body: { items: [{ id: 77 }, { id: 78 }] } };
  { const g = monter({ dressing: PAS_DANS_PAGE1, parId: { status: 200, body: { item: { id: 88001, is_draft: false } } } }); await republier(g); const fn = await publierMaintenant(g);
    const apres = g.j.vinted.filter((v) => v.methode !== 'GET' && /completion$/.test(v.chemin)).length;
    dit(fn && fn.etape === 'fait' && fn.nouvelId === '88001' && apres === 1, 'Q13 pas dans la page 1 du dressing mais relue EN LIGNE par son identifiant ⇒ « fait » (une seule mise en ligne)', JSON.stringify(fn)); }
  { const g = monter({ dressing: PAS_DANS_PAGE1, parId: { status: 200, body: { item: { id: 88001, is_draft: true } } } }); await republier(g); const fn = await publierMaintenant(g);
    const sv = (g.store.vrmRepubVerif || {})['9101'] || null; const ms = sv ? Number(sv.du) - Date.now() : 0;
    dit(fn && fn.etape === 'verification' && fn.accepte === true && fn.nouvelId === '88001' && /Vinted la vérifie/.test(String(fn.raison || '')), 'Q13 acceptée, pas encore relue en ligne ⇒ « Publiée : Vinted la vérifie », jamais « incertain » ni « à reprendre »', JSON.stringify(fn));
    dit(sv && sv.nouvelId === '88001' && ms >= 170000 && ms <= 490000, 'Q13 suivie seule par son identifiant, prochaine relecture au hasard dans 3 à 8 min', JSON.stringify(sv));
    // Le suivi, l'heure passée, encore en vérification : une LECTURE, aucune écriture chez Vinted, la suivante replanifiée.
    const avant = ecr(g).length; sv.du = Date.now() - 1; g.store.vrmRepubVerif = { '9101': sv };
    await g.ctx.suiviVerifTick();
    const sv2 = (g.store.vrmRepubVerif || {})['9101'];
    dit(ecr(g).length === avant && sv2 && sv2.n === 1 && Number(sv2.du) > Date.now(), 'Q13 le suivi ne fait AUCUNE écriture chez Vinted (lecture seule) et replanifie', JSON.stringify({ avant, apres: ecr(g).length, sv2 })); }
  { let enLigne = false;
    const g = monter({ dressing: PAS_DANS_PAGE1, parId: () => ({ status: 200, body: { item: { id: 88001, is_draft: !enLigne } } }) }); await republier(g); await publierMaintenant(g);
    const sv = (g.store.vrmRepubVerif || {})['9101']; if (sv) sv.du = Date.now() - 1;
    enLigne = true; await g.ctx.suiviVerifTick();
    const vb = ((g.lignes['coffre_111_9101'] || {}).versBrouillon) || {};
    dit(!(g.store.vrmRepubVerif || {})['9101'] && vb.etat === 'fait' && String(vb.nouvelId) === '88001', 'Q13 relue en ligne par son identifiant au suivi ⇒ « fait » rangé, le suivi s’arrête', JSON.stringify({ etat: vb.etat, n: vb.nouvelId, reste: Object.keys(g.store.vrmRepubVerif || {}) })); }
  { const g = monter(); await g.ctx.planifierSuiviVerif({ id: '9201', uid: '111', nouvelId: '88002' }); await g.ctx.planifierSuiviVerif({ id: '9202', uid: '111', nouvelId: '88003' });
    const v = g.store.vrmRepubVerif || {}; const d1 = Number((v['9201'] || {}).du), d2 = Number((v['9202'] || {}).du);
    dit(Math.abs(d1 - d2) > 1000, 'Q13 deux relectures de suivi : deux délais différents (jamais le même)', `${d1} ${d2}`); }
  { const g = monter();
    const fm = g.ctx.finModif('republier', { modif: { id: '9101', sorte: 'republier', preuves: { coffre: 1, brouillon: 2, supprimee: 3 } } }, { id: '9101' }, { accepte: true, etape: 'verification', nouvelId: '88001', nouveau: 54 }, null, null);
    const l = fm && fm.bilan && fm.bilan[fm.bilan.length - 1];
    dit(l && l.ok === true && l.verif === true && !l.erreur && l.apres && l.apres.id === '88001', 'Q13 le bilan la compte FAITE (« Vinted vérifie »), sans « à reprendre » ni « Reprendre »', JSON.stringify(l)); }
  console.log(ko ? `\n❌ republier comme Vintex : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ republier comme Vintex : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
