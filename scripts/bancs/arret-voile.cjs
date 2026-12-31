// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « TOUT ARRÊTER » DU VOILE DE L'ONGLET DE TRAVAIL + LE BLOC « À REGARDER » (30 déc., <arret-total>)
//
//  Julien (prod, extension 5.821.x, onglet « VRM · onglet de travail » sur /inbox) : « quand j'appuie sur tout arrêter ça
//  n'arrête pas » ; « l'onglet en bas à regarder marche pas quand on l'ouvre ».
//  Cause mesurée : le voile envoyait `arreter` sans `delibere` (le fond le refuse depuis le 29 déc.) et écrivait « Arrêté »
//  quand même ; le voile retenait aussi les clics du bloc des tâches (`vrm-taches` absent de sa liste blanche).
//
//  Ce banc EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) et le VRAI script du voile (extrait de background.js tel
//  quel) dans un vrai Chromium, avec vrm-ui.js et vrm-taches.js ; `chrome.runtime.sendMessage` de la page est relié au
//  `onMessage` du fond exécuté (la même porte qu'en vrai). Le clic est un VRAI clic de souris (isTrusted).
//   A  une série de republication (atelier) ET un envoi aux favoris en cours ; SON clic sur « Tout arrêter » du voile :
//      A1 l'arrêt est RANGÉ (`vrmToutArrete.on`), A2 favoris finis, série arrêtée, A3 aucune requête d'écriture vers Vinted
//      ensuite (tours des favoris, tour de l'atelier), A4 le voile dit ce qui est arrêté puis s'en va, l'onglet est rendu,
//      A5 après un redémarrage du service worker (même stockage) : rien ne repart (favoris, atelier, créneau programmé dû,
//      offres, baisses, republication par commande de VRM).
//   B  une republication EN VOL (formulaire) : SON clic pendant le remplissage ⇒ le champ suivant n'est pas saisi, aucun
//      brouillon, aucune suppression, l'ancienne annonce intacte.
//   C  le bloc « À regarder » : un échec hors republication + un échec de republication ⇒ le bloc de la page ne montre que le
//      premier (« À regarder 1 ») ; replié en pastille, SON clic sur le chevron l'OUVRE, même sous le voile.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` juge l'ancien code (rouge attendu). Données inventées (dépôt public).
//  Captures : $BANC_CAPTURES/arret-voile, sinon scripts/bancs/captures/arret-voile.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond } = require('../_fond-vm.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT ? path.resolve(process.env.BANC_EXT) : path.join(RACINE, 'vinted-sync-extension');
const BG = path.join(EXT, 'background.js');
const SRC_BG = fs.readFileSync(BG, 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const TACHES = fs.readFileSync(path.join(EXT, 'vrm-taches.js'), 'utf8');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'arret-voile') : path.join(__dirname, 'captures', 'arret-voile');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const PARTIE = (x) => !process.env.PARTIES || process.env.PARTIES.split(',').includes(x);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const UID = '424242', OWNER = 'owner-banc';
const SENDER = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' };
const ecritures = (f, depuis = 0) => f.j.vinted.slice(depuis).filter((v) => v.methode && v.methode !== 'GET');

// Le script posé dans l'onglet : la fonction `func:` de marquerOngletTravail, telle quelle.
function scriptDuVoile() {
  const i = SRC_BG.indexOf('async function marquerOngletTravail(');
  const d = SRC_BG.indexOf('func: ', i) + 6;
  const f = SRC_BG.indexOf('\n    } });', d);
  return SRC_BG.slice(d, f + 6);
}

// ── La VRAIE file du serveur des favoris, en mémoire (la même que audit-favoris-arret-relance) ─────────────────────────────
async function serveur() {
  const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href);
  const P = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisProgression.js')).href);
  let d = null, n = 0;
  const jeton = () => { n++; return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`; };
  const s = { d: () => d };
  const cibles = (k) => Array.from({ length: k }, (_, i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' }));
  s.lancer = (k = 4) => { d = F.lancerFile(d, { owner: OWNER, targets: cibles(k), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: Date.now(), lot: 'lot1' }).data; };
  s.vrm = async (req) => {
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    const now = Date.now(), c = req.corps || {};
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(d), OWNER); return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      let r;
      if (c.action === 'suivant') r = F.reserverFile(d, { owner: OWNER, maintenant: now, jeton: jeton(), suivi: 's' });
      else if (c.action === 'consommer') r = F.consommerFile(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'verifier') r = F.verifierReservation(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'terminer') { const t = P.traduireResultatFavori(c.brut); r = F.terminerFile(d, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs }); }
      else if (c.action === 'arreter') r = F.arreterFile(d, OWNER);
      else return { status: 400, body: { message: 'inconnu' } };
      if (r.data) d = r.data;
      const v = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur.vue : r.valeur;
      const corps = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur : { vue: r.valeur };
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, corps, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
  return s;
}
const conv = (i) => ({ id: 3000 + i, opposite_user: { id: 7000 + i, login: 'acheteuse_' + i }, transaction: { id: 5000 + i, item_id: 9000 + i, item_title: 'Basket test ' + (40 + i) }, allow_reply: true, messages: [] });
function vintedFavoris(req) {
  if (req.methode === 'GET' && /\/inbox-notifications\/v1\/notifications$/.test(req.chemin)) return { status: 200, body: { notifications: [0, 1, 2, 3].map((i) => ({ id: 'n' + i, entry_type: 20 })) } };
  if (req.methode === 'POST' && /\/api\/v2\/conversations$/.test(req.chemin)) { let b = {}; try { b = JSON.parse(req.corps || '{}'); } catch (_) {} return { status: 200, body: { code: 0, conversation: conv(Number(b.item_id) - 9000) } }; }
  const mc = /\/api\/v2\/conversations\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mc) return { status: 200, body: { conversation: conv(Number(mc[1]) - 3000) } };
  const mt = /\/api\/v2\/transactions\/(\d+)$/.exec(req.chemin); if (req.methode === 'GET' && mt) { const i = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + i, item_id: 9000 + i, item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
  if (req.methode === 'POST' && /\/(offers|replies)$/.test(req.chemin)) return { status: 200, body: { code: 0 } };
  return { status: 404, body: {} };
}
function sansRythme(o) { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^prochain/.test(k) && typeof o[k] === 'number') o[k] = 0; else sansRythme(o[k]); } }
async function tours(f, sv, n) { for (let i = 0; i < n; i++) { sansRythme(sv.d()); if (f.store.vrmFavorisCarte) f.store.vrmFavorisCarte.prochain = 0; await f.ctx.tickFavorisCarte().catch(() => {}); } }
const repliques = (f, depuis = 0) => f.j.vinted.slice(depuis).filter((v) => v.methode === 'POST' && /\/replies$/.test(v.chemin));

function mondeFavoris(sv, store) {
  const lignes = { main: { vinted_annonce_numeros: { '9000': { numero: '41' }, '9001': { numero: '42' }, '9002': { numero: '43' }, '9003': { numero: '44' } } } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store, lignes, vrm: sv.vrm, vinted: vintedFavoris });
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  return f;
}

// ── La page : une fausse vinted.fr, vrm-ui.js, (vrm-taches.js), le voile ; sendMessage relié au fond exécuté ──────────────
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Messagerie | Vinted</title></head>
<body style="margin:0;font:15px sans-serif;background:#fff"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px"><b style="color:#007782">Vinted</b> · Messagerie</header>
<main style="padding:20px;height:2000px"><p>Conversation avec acheteuse_0</p><button id="cible">Envoyer</button></main></body></html>`;
async function ouvrirPage(nav, relais, { taches = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 1512, height: 900 } });
  const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE }));
  await pg.exposeFunction('__vrmEnvoi', async (m) => { const r = await relais(m); return r === undefined ? null : JSON.parse(JSON.stringify(r)); });
  await pg.goto('https://www.vinted.fr/inbox');
  await pg.evaluate(({ ui, taches }) => {
    window.__envoyes = [];
    const ori = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return ori.call(this, Object.assign({}, o, { mode: 'open' })); };   // lisible par le banc
    const local = {};
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.823.2' }),
      sendMessage: (m, cb) => { window.__envoyes.push(JSON.parse(JSON.stringify(m))); const p = window.__vrmEnvoi(m); p.then((r) => cb && cb(r), () => cb && cb(null)); return p; } },
      storage: { local: { get: (k, cb) => { const o = {}; for (const x of [].concat(k || [])) if (x in local) o[x] = local[x]; if (cb) setTimeout(() => cb(o), 0); return Promise.resolve(o); }, set: (o, cb) => { Object.assign(local, o); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    for (const js of [ui].concat(taches ? [taches] : [])) { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); }
  }, { ui: UI, taches: taches ? TACHES : '' });
  const FN = scriptDuVoile();
  await pg.evaluate((fn) => { const f = (0, eval)('(' + fn + ')'); f(''); }, FN);
  await pg.waitForTimeout(700);   // le bouton visible depuis un moment (<geste-delibere> : 400 ms au moins avant SON appui)
  return { ctx, pg, erreurs };
}
const voile = (pg) => pg.evaluate(() => { const h = document.getElementById('vrm-travail'); const o = h && h.shadowRoot; const b = o && o.querySelector('[data-arreter]');
  return { la: !!h, libre: !!h && h.getAttribute('data-libre') === '1', titre: o ? o.querySelector('[data-titre]').textContent : '', note: o ? o.querySelector('[data-note]').textContent : '', raison: o ? o.querySelector('[data-raison]').textContent : '', bouton: b ? b.textContent : '', boutonVu: !!b && !b.hidden && b.style.display !== 'none', titrePage: document.title, envoyes: window.__envoyes }; });
async function cliquerArreter(pg) {
  const bb = await pg.evaluate(() => { const b = document.getElementById('vrm-travail').shadowRoot.querySelector('[data-arreter]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await pg.mouse.click(bb.x, bb.y);
}
async function attendre(fn, ms = 6000) { const fin = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > fin) return v; await pause(100); } }

// Sans PARTIES : chaque partie dans SON processus (le fond exécuté garde ses minuteries ; un navigateur neuf par partie).
if (!process.env.PARTIES) {
  const cp = require('child_process');
  let rouges = 0;
  for (const x of ['A', 'B', 'C']) {
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { PARTIES: x }), encoding: 'utf8', timeout: 240000 });
    process.stdout.write((r.stdout || '').replace(/\n[✅❌] arret-voile : .*\n?$/, '\n'));
    if (r.status !== 0) { rouges++; if (r.status !== 1) console.log(`  ❌ partie ${x} : sortie ${r.status} ${r.signal || ""} ${String(r.stderr || '').slice(0, 300)}`); }
  }
  console.log(rouges ? `\n❌ arret-voile : ${rouges} partie(s) rouge(s) sur 3` : '\n✅ arret-voile : 3 parties vertes');
  process.exit(rouges ? 1 : 0);
}
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    // ════ A — série de republication + envoi aux favoris en cours, SON clic sur le voile ══════════════════════════════════
    if (PARTIE('A')) {
      console.log('\nA. « Tout arrêter » du voile, pendant une série de republication et un envoi aux favoris');
      const sv = await serveur(); sv.lancer(4);
      const t = Date.now();
      const store = {
        __commeBleamDefaut: true,
        vrmFavorisCarte: { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: t, total: 4, file: null, attente: null, prochain: null, fin: null, premierFait: false },
        vrmAtelierRepub: { v: 1, uid: UID, ids: ['9101', '9102', '9103'], i: 1, paires: { '9101': { etape: 'fait', at: t - 60000 } }, etat: 'cours', lanceLe: t - 120000, prochain: 0, espacement: { mode: 'fixe', min: 1 }, options: {}, reponses: {} },
        vrmOngletTravail: { tabId: 7, uid: UID, adopte: true, depuis: t - 120000, serie: t - 120000, maj: t, occupe: 0 },
        vrmAtelierProg: { v: 2, slots: { c1: { id: 'c1', uid: UID, at: t + 3000, ids: ['9201', '9202'], etat: 'attente', espacement: { mode: 'fixe', min: 1 } } }, journal: [] },
      };
      const f = mondeFavoris(sv, store);
      await tours(f, sv, 1);
      const avant = repliques(f).length;
      dit(avant >= 1, 'témoin : l’envoi aux favoris tourne (au moins un message parti avant l’arrêt)', JSON.stringify({ avant, diags: f.j.diags.slice(-8) }));
      const { ctx, pg, erreurs } = await ouvrirPage(nav, (m) => f.envoyer(m, SENDER));
      await pg.screenshot({ path: path.join(SORTIE, 'arret-1-voile.png') });
      const n0 = f.j.vinted.length, r0 = repliques(f).length;
      await cliquerArreter(pg);
      await attendre(async () => (await voile(pg)).libre || !!(f.store.vrmToutArrete && f.store.vrmToutArrete.on), 4000);
      await pause(300);
      let v = await voile(pg);
      await pg.screenshot({ path: path.join(SORTIE, 'arret-2-confirmation.png') });
      const msg = (v.envoyes || []).find((m) => m.action === 'arreter');
      dit(!!msg && msg.delibere === true, 'A0 SON clic envoie l’arrêt avec la preuve de SON geste (`delibere`)', JSON.stringify(v.envoyes));
      dit(!!(f.store.vrmToutArrete && f.store.vrmToutArrete.on === true), 'A1 l’arrêt est RANGÉ dans le stockage (`vrmToutArrete.on`) : il survit au service worker', JSON.stringify({ ta: f.store.vrmToutArrete, diags: f.j.diags.filter((d) => /arret/.test(d)) }));
      const st = f.store.vrmFavorisCarte || {}, at = f.store.vrmAtelierRepub || {};
      dit(st.actif === false && at.etat === 'arretee', 'A2 l’envoi aux favoris est fini ET la série de republication arrêtée (marqués dans le stockage)', JSON.stringify({ favActif: st.actif, fin: st.fin, atelier: at.etat }));
      dit(v.libre && /Tout est arrêté/.test(v.titre) && /favoris/.test(v.note) && /republication/.test(v.note) && /Reprendre/.test(v.note) && !v.boutonVu, 'A4 le voile dit « Tout est arrêté » et CE qui s’est arrêté (republication, favoris), plus de bouton', JSON.stringify(v));
      dit(!/^VRM · /.test(v.titrePage), 'A4 le titre de l’onglet n’est plus « VRM · onglet de travail »', v.titrePage);
      const parti = await attendre(async () => !(await pg.evaluate(() => !!document.getElementById('vrm-travail'))), 6000);
      dit(parti, 'A4 le voile s’en va de lui-même (l’onglet est à lui)');
      // Plus rien ne part : les tours des favoris, le tour de l'atelier.
      await tours(f, sv, 4);
      const ra = await f.ctx.atelierRepubTick(Date.now()).catch((e) => ({ erreur: String(e) }));
      await pause(200);
      const w = ecritures(f, n0);
      dit(repliques(f).length === r0 && w.length === 0, 'A3 après SON arrêt : AUCUNE requête d’écriture vers Vinted (favoris, republication)', JSON.stringify({ ecritures: w.map((x) => x.methode + ' ' + x.chemin), atelier: ra }));
      const libre = await attendre(async () => !(f.store.vrmOngletTravail && f.store.vrmOngletTravail.tabId != null), 4000);
      dit(libre, 'A4 l’onglet de travail est rendu (plus d’onglet de travail dans le mémo)', JSON.stringify(f.store.vrmOngletTravail));
      dit(!erreurs.length, 'A aucune erreur de page', JSON.stringify(erreurs));
      await ctx.close();
      // ── A5 : le service worker redémarre (le même stockage, un fond neuf) ──
      const store2 = JSON.parse(JSON.stringify(f.store));
      const f2 = mondeFavoris(sv, store2);
      await tours(f2, sv, 4);
      const ra2 = await f2.ctx.atelierRepubTick(Date.now()).catch((e) => ({ erreur: String(e) }));
      await pause(3200);
      const rp = await f2.ctx.atelierProgDepart('c1', Date.now()).catch((e) => ({ erreur: String(e) }));
      const portes = {};
      for (const s of ['favori', 'offre', 'baisse', 'republier', 'prix', 'message']) { const p = await f2.ctx.porteDiscretion(UID, s).catch((e) => ({ erreur: String(e) })); portes[s] = p && p.code; }
      const rc = await f2.ctx.executerCommande({ cmd: 'recreerVinted', uid: UID, id: '9102', num: '42', prix: 54, titre: 'Basket test', confirme: true }).catch((e) => ({ erreur: String(e) }));
      await pause(200);
      const w2 = ecritures(f2);
      dit(w2.length === 0 && repliques(f2).length === 0, 'A5 après un redémarrage du service worker : aucune requête d’écriture vers Vinted', JSON.stringify(w2.map((x) => x.methode + ' ' + x.chemin)));
      dit((f2.store.vrmFavorisCarte || {}).actif === false && (f2.store.vrmAtelierRepub || {}).etat === 'arretee' && f2.store.vrmToutArrete && f2.store.vrmToutArrete.on === true && ra2 && ra2.etat === 'rien', 'A5 après redémarrage : favoris toujours finis, série toujours arrêtée, arrêt toujours posé', JSON.stringify({ ra2, ta: f2.store.vrmToutArrete }));
      dit(rp && rp.etat === 'pas-partie' && rp.code === 'arrete' && !(f2.store.vrmAtelierRepub && f2.store.vrmAtelierRepub.etat === 'cours'), 'A5 un créneau programmé dû pendant l’arrêt ne lance AUCUNE série (« pas parti », dit)', JSON.stringify({ rp, atelier: f2.store.vrmAtelierRepub && f2.store.vrmAtelierRepub.etat }));
      dit(Object.values(portes).every((c) => c === 'tout-arrete'), 'A5 toutes les portes des moteurs (favoris, offres, baisses, republication, prix, messages) disent « tout arrêté »', JSON.stringify(portes));
      dit(!(rc && rc.accepte === true), 'A5 une republication demandée par VRM pendant l’arrêt n’est pas faite', String(JSON.stringify(rc)).slice(0, 300));
    }

    // ════ B — une republication EN VOL (le formulaire), SON clic pendant le remplissage ═══════════════════════════════════
    if (PARTIE('B')) {
      console.log('\nB. « Tout arrêter » du voile pendant qu’une annonce se republie');
      const MODELE = JSON.stringify({ item: { id: 9101, title: 'Basket test 42', description: 'Très bon état', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, brand: 'Marque test', color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } });
      const CATALOGUE = JSON.stringify({ catalogs: [{ id: 1, title: 'Hommes', catalogs: [{ id: 1234, title: 'Baskets test' }] }] });
      const now = new Date().toISOString();
      const lignes = { main: { capturedAt: now, vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {}, vrm_vinted_modele: { '9101': { corps: MODELE, at: now, uid: '111' } }, vinted_catalogue: { corps: CATALOGUE },
        coffre_111_9101: { id: '9101', uid: '111', title: 'Basket test 42', price: 60, desc: 'Très bon état', photos: ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg'] } };
      const etat = { ancienne: 'en-ligne', brouillon: null };
      const f = faireFond({ src: BG, lignes, connecte: '111', store: { __commeBleamDefaut: true }, cdn: () => ({ status: 200 }),
        vinted: (e) => (e.methode === 'GET' && /\/api\/v2\/item_upload\/items\/9101$/.test(e.chemin) ? (etat.ancienne === 'en-ligne' ? { status: 200, body: { item: { id: 9101, is_draft: false } } } : { status: 404, body: {} }) : { status: 404, body: {} }) });
      f.ctx.notifierApp = async () => {}; f.ctx.__vrmPausesVues = [];
      const { ctx, pg } = await ouvrirPage(nav, (m) => f.envoyer(m, { tab: { id: 7, url: 'https://www.vinted.fr/items/new' } }));
      const pas = [], diagB = {}; let clique = false, apresClic = 0;
      f.ctx.__vrmFormulaire = async (e, d) => {
        pas.push(e === 'champ' ? d.quoi : e);
        if (clique && e === 'champ') apresClic++;
        if (e === 'champ' && !clique) { clique = true; await cliquerArreter(pg); await attendre(async () => !!(f.store.vrmToutArrete && f.store.vrmToutArrete.on), 4000); diagB.ta = f.store.vrmToutArrete || null; diagB.voile = await voile(pg); }
        if (e === 'ouvrirVente') return { ok: true, chemin: '/items/new' };
        if (e === 'photos') return { ok: true, n: d.photos.length };
        if (e === 'champ') return { ok: true };
        if (e === 'brouillon') { etat.brouillon = 'brouillon'; return { ok: true, rep: { status: 200, ok: true, json: { draft: { id: 88001 } }, corps: '{}' } }; }
        if (e === 'supprimer') { etat.ancienne = 'partie'; return { ok: true, rep: { status: 200, ok: true, json: { code: 0 } } }; }
        if (e === 'formulairePret') return { ok: true };
        if (e === 'publier') { etat.brouillon = 'en-ligne'; return { ok: true, rep: { status: 200, ok: true, json: { item: { id: 88001 } } } }; }
        return { ok: false, code: 'etape' };
      };
      const r = await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', num: '41', prix: 54, titre: 'Basket test 42', confirme: true }).catch((e) => ({ erreur: String(e && e.stack || e) }));
      dit(clique, 'témoin : le remplissage du formulaire a commencé (SON clic a eu lieu pendant)', pas.join('>'));
      dit(r && r.accepte === false && apresClic <= 0 && !pas.includes('brouillon') && !pas.includes('supprimer') && !pas.includes('publier') && etat.ancienne === 'en-ligne',
        'B SON clic pendant le remplissage ⇒ le champ suivant n’est pas saisi, aucun brouillon, aucune suppression, l’ancienne intacte', JSON.stringify({ r: r && { accepte: r.accepte, code: r.code, raison: r.raison }, pas: pas.join('>'), apresClic, diagB }));
      await ctx.close();
    }

    // ════ C — le bloc « À regarder » sous le voile ════════════════════════════════════════════════════════════════════════
    if (PARTIE('C')) {
      console.log('\nC. Le bloc « À regarder » en bas à droite');
      const t = Date.now();
      const store = {
        vrmAtelierRepub: { v: 1, uid: UID, ids: ['9101'], i: 1, paires: { '9101': { etape: 'arret', at: t - 5000, raison: 'Vinted a refusé le brouillon.' } }, etat: 'arretee', lanceLe: t - 60000, finLe: t - 5000, espacement: { mode: 'fixe', min: 1 }, options: {}, reponses: {} },
        vrmTaches: { v: 1, efface: {}, annulees: [], notees: [{ id: 'n1', sorte: 'offre', g: 'offre', uid: UID, site: 'vinted', etat: 'fini', depot: t - 9000, fin: t - 4000, issue: 'incertaine', raison: 'Pas su si l’offre est partie.', titre: 'acheteuse_0' }] },
      };
      const sv = await serveur();
      const f = mondeFavoris(sv, store);
      const brut = await f.envoyer({ from: 'vrm-taches', action: 'lire' }, SENDER);
      const types = brut && brut.taches ? brut.taches.taches.map((x) => x.type + ':' + x.statut) : null;
      dit(!!types && types.length === 1 && !types.some((x) => /^(republier|publier|programme):/.test(x)), 'C1 le bloc de la page ne montre pas la republication (elle a SA carte) : un seul échec, hors republication', JSON.stringify(types));
      const { ctx, pg, erreurs } = await ouvrirPage(nav, (m) => f.envoyer(m, SENDER), { taches: true });
      const bloc = () => pg.evaluate(() => { const h = document.getElementById('vrm-taches'); const o = h && h.shadowRoot; const q = h ? h.getBoundingClientRect() : null; const s = o && o.querySelector('section');
        return { vu: !!h && h.style.display !== 'none', plie: !!s && s.classList.contains('plie'), h: q ? Math.round(q.height) : 0, texte: o ? (o.querySelector('header') || {}).textContent || '' : '', lignes: o ? o.querySelectorAll('.ligne').length : 0, liste: o ? Array.from(o.querySelectorAll('.ligne')).map((l) => l.textContent.trim().slice(0, 60)) : [] }; });
      await pause(9000);   // nouveau ⇒ montré 8 s, puis rangé en pastille
      let b = await bloc();
      await pg.screenshot({ path: path.join(SORTIE, 'arret-3-pastille.png') });
      dit(b.vu && b.plie && /À regarder/.test(b.texte), 'C2 rangé : la pastille « À regarder » en bas à droite', JSON.stringify(b));
      const ch = await pg.evaluate(() => { const o = document.getElementById('vrm-taches').shadowRoot; const q = o.querySelector('[data-plier]').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
      await pg.mouse.click(ch.x, ch.y);
      await pause(500);
      b = await bloc();
      await pg.screenshot({ path: path.join(SORTIE, 'arret-4-pastille-ouverte.png') });
      dit(b.vu && !b.plie && b.lignes === 1 && b.h > 100, 'C3 SON clic sur le chevron OUVRE la liste (même sous le voile de l’onglet de travail)', JSON.stringify(b));
      dit(!erreurs.length, 'C aucune erreur de page', JSON.stringify(erreurs));
      await ctx.close();
    }
  } catch (e) { ko++; console.log('  ❌ a levé : ' + String(e && e.stack || e).slice(0, 600)); }
  await nav.close();
  console.log(ko ? `\n❌ arret-voile : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ arret-voile : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
