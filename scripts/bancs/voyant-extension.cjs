#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE VOYANT DE L'EXTENSION » + « LA NOTIFICATION QUI OUVRE LE BON ÉCRAN » (19 déc.)
//  La vraie app (dist/), le faux Supabase à état (_e2e-monde.cjs, le monde du banc agir-si-connecte) : boutique_a (A)
//  ouvert sur l'ordinateur allumé (présence fraîche, 5.706.0), atelier_b (B) ouvert nulle part. Ce navigateur n'a pas
//  d'extension (comme l'iPhone).
//    V1 la tête (390) / la colonne (1512) portent LE voyant, à taille fixe, avec une diode par compte (A vert, B gris) ;
//    V2 un toucher ouvre la feuille : A « tu peux agir » avec ses tuiles allumées, B « pas ouvert » avec SES tuiles
//       éteintes + LE geste ; « Relu il y a … » ; aucun orange ;
//    V3 Annonces : (21 déc.) plus de ligne « Relu il y a … » sur la page ; l'heure de lecture est dans la feuille « Comptes » ;
//    V5 (20 déc., 5.728) la relecture sans naviguer : « Relecture auto vers HH:MM » pour A, la raison pour B ;
//    N1 (390 sombre) l'URL d'une notification d'offre (DESTINATIONS.offre) ouvre CETTE conversation de CE compte, l'offre
//       visible, Accepter ALLUMÉ (la porte dit oui) ; la même pour B ⇒ ouverte, gestes éteints + LA ligne courte.
//    BANC_CAPTURE=/dossier node scripts/bancs/voyant-extension.cjs     (après npm run build)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4893;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-voyant-'));
const preparerDist = () => DIST0;
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002', APP = 'aaaaaaaaaaaaaaaa';
const CONV = { [A]: '7300001', [B]: '7300101' }, TX = { [A]: '8800001', [B]: '8800201' }, OID = { [A]: '9900001', [B]: '9900101' };
let M;
// La version SERVIE (public/extension-version.json) : l'ordinateur allumé a l'extension à jour (20 déc. : 5.706 en dur devenait
//    « à mettre à jour » à chaque train d'extension).
const VER = JSON.parse(fs.readFileSync(path.join(RACINE, 'public', 'extension-version.json'), 'utf8')).version;

function semer() {
  const t = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
  for (const [u, dec] of [[A, 0], [B, 1]]) {
    // LES MÊMES conversations, la même acheteuse, le même article, la même offre — seule l'identité du compte change.
    const conv = CONV[u], tx = TX[u], oid = OID[u];
    app.push({ id: `harvest_${u}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'inbox', domain: 'www.vinted.fr', nItems: 1, capturedAt: iso(t - 2 * 60000),
      payload: { conversations: [{ id: Number(conv), unread: true, updated_at: iso(t - (4 + dec) * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea' }, item_photos: [] }], pagination: {} } } });
    app.push({ id: `harvest_${u}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'conv', capturedAt: iso(t - 2 * 60000), payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: { id: 5001, login: 'acheteuse_lea' }, transaction: { id: Number(tx), item_id: 91010001 + dec },
      messages: [
        { entity_type: 'message', created_at_ts: Math.round((t - 30 * 60000) / 1000), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
        { entity_type: 'offer_request_message', created_at_ts: Math.round((t - 5 * 60000) / 1000), entity: { offer_request_id: Number(oid), transaction_id: Number(tx), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
        { entity_type: 'message', created_at_ts: Math.round((t - 4 * 60000) / 1000), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
      ] } } } });
    const item = (id, title, prix) => ({ id: Number(id), title, size: '42', price: { amount: String(prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + id + '.jpg' } });
    app.push({ id: `harvest_${u}_listings`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'listings', nItems: 2, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: {}, items: [item(91010001 + dec, 'Nike P-6000 noire', 85), item(91020001 + dec, 'Adidas Samba blanche', 60)] } } });
    const order = (txx, title, status, tus, prix) => ({ transaction_id: Number(txx), title, status, transaction_user_status: tus, price: { amount: String(prix), currency_code: 'EUR' }, date: iso(t - 86400000), photo: { url: 'https://images1.vinted.net/t/o' + txx + '.jpg' }, conversation_id: Number(conv) });
    app.push({ id: `harvest_${u}_orders_sold`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { order_details_enabled: true, pagination: {}, my_orders: [
      order(String(8800301 + dec), 'Nike Dunk Low', 'Bordereau envoyé au vendeur', 'needs_action', 95), order(String(8800401 + dec), 'Vans Old Skool', 'Commande finalisée', 'completed', 40)] } } });
  }
  // (20 déc., relecture-fond) les achats de A lus il y a 25 min : « Lu il y a … » PAR SORTE (V6) ; B n'a aucun achat lu.
  app.push({ id: `harvest_${A}_orders_purchased`, owner: U.id, updated_at: iso(t), data: { uid: A, type: 'orders', domain: 'www.vinted.fr', nItems: 0, capturedAt: iso(t - 25 * 60000), payload: { orders: [] } } });
  // L'ordinateur allumé : A dans son onglet Vinted (la forme de `publierPresence`, background.js). B nulle part.
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: VER, code: VER, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {},
    // (20 déc., ext. 5.728 `relecturefond`) la relecture sans naviguer : A relu il y a 3 min (la prochaine dans 9 min),
    //    B pas relu (l'onglet est sur un autre compte) — la forme de `relecturePourPresence`, background.js.
    relecture: { v: 1, s: { ['vinted:' + A]: { lu: t - 3 * 60000, prochain: t + 9 * 60000, code: '', jusqua: 0, n: 42 }, ['vinted:' + B]: { lu: 0, prochain: 0, code: 'autre-compte', jusqua: 0 } }, g: { vinted: { code: '', at: t } } } } });
  app.push({ id: 'ext_appareil_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: VER, code: VER, atMs: t, at: iso(t),
    vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: VER, depassee: false } });
}
// Tient la présence fraîche (< 3 min) pendant le banc.
function presenceFraiche() { const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } }

async function contexte(nav, { mobile, sombre }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, sombre }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { presenceFraiche(); const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(500); } return null; };
const ORANGE_ = () => [...document.querySelectorAll('[data-agir], [data-agir-badge], [data-agir-composer] *')].some((x) => { for (const p of ['color', 'background-color']) { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x)[p]); if (m && +m[1] > 180 && +m[2] > 80 && +m[2] < 170 && +m[3] < 70) return true; } return false; });

async function ouvrirConv(pg, uid) {
  // Le toucher est rejoué tant que le fil de CE compte n'est pas ouvert (la liste peut se redessiner après une relecture).
  const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    presenceFraiche();
    const v = await pg.evaluate((u) => { const c = document.querySelector('[data-agir-composer="vinted"]'); if (c && c.getAttribute('data-agir-compte') === u) return { agir: c.getAttribute('data-agir'), compte: u };
      const x = document.querySelector(`[data-msg-groupe="vinted:${u}"] button[data-fil]`); if (x) x.click(); return null; }, uid).catch(() => null);
    if (v) return v;
    await attendre(1200);
  }
  return null;
}


const FORMES = (process.env.FORMES || '390-sombre,390-clair,1512-sombre').split(',');
(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  try {
    for (const nom of FORMES) {
      const mobile = nom.startsWith('390'), sombre = /sombre/.test(nom);
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }); const pg = await ctx.newPage();
      if (process.env.DEBUG) pg.on('pageerror', (e) => console.log('   PAGEERROR', String(e).slice(0, 300)));
      await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
      const v = await attendreQue(pg, ({ A, B }) => {
        const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length);
        if (!b) return null;
        // (19 déc.) l'état de CHAQUE compte, porté par le bouton (au téléphone, un seul rond : les comptes sont dans la feuille)
        const cs = Object.fromEntries(String(b.getAttribute('data-voyant-comptes') || '').split(',').filter(Boolean).map((x) => x.split('=')));
        const da = cs['vinted:' + A], db = cs['vinted:' + B];
        if (!da || !db) return null;
        const r = b.getBoundingClientRect();
        return { niveau: b.getAttribute('data-voyant'), agit: b.getAttribute('data-voyant-agit'), a: da, b: db, h: Math.round(r.height), w: Math.round(r.width), forme: b.getAttribute('data-voyant-forme') };
      }, { A, B });
      await attendreQue(pg, () => (/P-6000/.test(document.body.innerText) ? true : null));   // la liste chargée avant la photo
      await attendre(1500);
      await photo(pg, `voyant-${nom}`);
      dit(!!v && v.niveau === 'connecte' && v.a === 'vert' && v.b === 'gris', 'V1 le voyant : « connectée », boutique_a en vert, atelier_b en gris', JSON.stringify(v));
      dit(!!v && v.h >= 44 && (mobile ? v.w === 44 && v.forme === 'tete' : v.forme === 'pied'), `V1 taille fixe (${mobile ? 'tête : un rond 44 × 44' : 'pied de colonne'})`, JSON.stringify(v));
      // (21 déc., niveau Revolut — Julien : « mes comptes sont écrits de manière bizarre ») la ligne « Relu il y a … » a quitté la page :
      // l'heure de lecture de chaque compte Vinted vit, discrète, dans la feuille « Comptes » (sous-titre de SA rangée).
      const relus = await pg.evaluate(() => !!document.querySelector('[data-voyant-relus]'));
      // À l'ordinateur, la feuille « Comptes » ; au téléphone, la feuille « Filtrer » (les comptes y sont des tuiles, l'heure sous le nom).
      const bc0 = pg.locator('[data-fsc-ouvrir="comptes"]').filter({ visible: true }).first();
      const bc = (await bc0.count()) ? bc0 : pg.locator('[data-af-filtrer]').filter({ visible: true }).first();
      let dansComptes = null;
      if (await bc.count()) { await bc.click().catch(() => {}); dansComptes = await attendreQue(pg, () => { const t = [...document.querySelectorAll('[role="dialog"], .n-feuille, [data-af-feuille]')].map((x) => x.innerText).join(' '); return /Relu il y a/.test(t) ? t.slice(0, 200) : null; }, undefined, 8000); await pg.keyboard.press('Escape').catch(() => {}); await attendre(600); }
      dit(!relus && !!dansComptes, 'V3 Annonces : plus de ligne « Relu il y a … » sur la page ; l\'heure de lecture est dans « Comptes »', JSON.stringify({ relus, dansComptes }));
      await pg.evaluate(() => { const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length); if (b) b.click(); });
      // (31 déc., v19-extfeuille) UNE rangée par compte : le même contenu, dans SON détail, au toucher (un compte ouvert à la fois).
      await attendreQue(pg, () => (document.querySelector('[data-voyant-feuille][data-fv-pret="1"] [data-voyant-ligne]') ? true : null));
      const deplier = (u) => pg.evaluate((u) => { const x = document.querySelector(`[data-voyant-ligne="vinted:${u}"]`); const b = x && (x.matches('button') ? x : x.querySelector('button,[role="button"]')); if (b) b.click(); }, u);
      const lireCompte = async (u) => { await deplier(u); return attendreQue(pg, (u) => {
        const l = document.querySelector(`[data-voyant-ligne="vinted:${u}"]`), d = document.querySelector(`[data-rc-detail="vinted:${u}"]`); if (!l || !d) return null;
        const so = [...d.querySelectorAll('[data-rc-fait]')].map((x) => [x.getAttribute('data-rc-fait'), x.innerText.replace(/\s+/g, ' ').trim()]), rf = d.querySelector('[data-voyant-relecture]'), g = d.querySelector('[data-voyant-geste]');
        return { e: l.getAttribute('data-voyant-etat'), t: [...d.querySelectorAll('[data-voyant-tuile]')].map((x) => x.getAttribute('data-voyant-tuile') + ':' + x.getAttribute('data-voyant-ok')), so: [(d.querySelector('[data-voyant-sortes]') || { getAttribute: () => '' }).getAttribute('data-voyant-sortes').split(',').sort().join(','), so.map((x) => x[1]).join(' · ')],
          rf: rf ? [rf.getAttribute('data-voyant-relecture'), rf.innerText] : null, g: g ? g.getAttribute('data-voyant-geste') : '', lu: (d.querySelector('[data-rc-lu]') || {}).innerText || '' }; }, u, 8000); };
      const lb = await lireCompte(B), la = await lireCompte(A);
      const orange = await pg.evaluate(() => { const fe = document.querySelector('[data-voyant-feuille]'); return !fe || [...fe.querySelectorAll('*')].some((x) => { for (const p of ['color', 'background-color', 'border-top-color']) { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(x)[p]); if (m && +m[1] > 180 && +m[2] > 90 && +m[2] < 170 && +m[3] < 80) return true; } return false; }); });
      const f = la && lb ? { a: la.e, b: lb.e, ta: la.t, tb: lb.t, gb: lb.g, soa: la.so, sob: lb.so, rfa: la.rf, rfb: lb.rf, lu: la.lu, orange } : null;
      await attendre(900);
      await photo(pg, `voyant-feuille-${nom}`);
      dit(!!f && f.a === 'agit' && f.ta.includes('republier:oui') && f.ta.includes('lire:oui'), 'V2 la feuille : boutique_a « tu peux agir », Republier et Lire allumés', JSON.stringify(f));
      dit(!!f && f.b === 'ferme' && f.tb.every((x) => /:non$/.test(x)) && f.gb === 'ouvrir', 'V2 atelier_b « pas ouvert » : chaque tuile éteinte, LE geste « Ouvre Vinted »', JSON.stringify(f));
      dit(!!f && /Dernière lecture : aujourd’hui \d+ h \d\d/.test(f.lu) && f.orange === false, 'V2 « Dernière lecture : aujourd’hui 14 h 05 » ; aucun orange', JSON.stringify(f && [f.lu, f.orange]));
      // V5 (20 déc., ext. 5.728 `relecturefond`) : la relecture sans naviguer, dite par compte — la prochaine pour A, LA raison pour B.
      dit(!!f && f.rfa && f.rfa[0] === 'ok' && /Relecture auto vers \d{2}:\d{2}/.test(f.rfa[1]), 'V5 boutique_a : « Relecture auto vers HH:MM » (relu sans naviguer)', JSON.stringify(f && f.rfa));
      dit(!!f && f.rfb && f.rfb[0] === 'autre-compte' && /autre compte/.test(f.rfb[1]), 'V5 atelier_b : « Pas relu : l’onglet est sur un autre compte »', JSON.stringify(f && f.rfb));
      // V6 (20 déc.) « Lu il y a … » par sorte : A dit ses annonces, ventes, achats (25 min) et messages ; B n'a pas d'achats lus.
      dit(!!f && f.soa && f.soa[0] === 'achats,annonces,messages,ventes' && /Achats il y a 25 min/.test(f.soa[1]), 'V6 boutique_a : « Annonces il y a … · Ventes … · Achats il y a 25 min · Messages … »', JSON.stringify(f && f.soa));
      dit(!!f && f.sob && f.sob[0] === 'annonces,messages,ventes' && !/Achats/.test(f.sob[1]), 'V6 atelier_b : seulement ce qui a été lu (pas d’achats inventés)', JSON.stringify(f && f.sob));
      if (mobile) {
        // V4 (19 déc.) atteignable de CHAQUE onglet : la rangée en tête du Menu (la tête n'a que 3 ronds ailleurs).
        await pg.goto('https://vrm.center/?tab=ventes', { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, () => (document.querySelector('[data-v4-grille-menu]') ? true : null));
        await pg.evaluate(() => { const b = document.querySelector('[data-v4-grille-menu]'); if (b) b.click(); });
        const m = await attendreQue(pg, () => { const b = document.querySelector('[data-voyant-menu] .n-voyant'); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { h: Math.round(r.height), t: b.innerText.replace(/\s+/g, ' ').trim() }; });
        await attendre(800);
        await photo(pg, `voyant-menu-${nom}`);
        dit(!!m && m.h >= 44 && /Extension connectée/.test(m.t), 'V4 le Menu (depuis Ventes) : « Extension connectée », un toucher ⇒ la feuille', JSON.stringify(m));
      }
      if (nom === '390-sombre') {
        // N1 · la notification d'offre (son URL, DESTINATIONS.offre) ouvre CETTE conversation, gestes allumés pour A.
        const url = (u) => `https://vrm.center/?tab=messages&site=vinted&compte=${u}&cible=offre&conv=${CONV[u]}`;
        await pg.goto(url(A), { waitUntil: 'domcontentloaded' });
        const na = await attendreQue(pg, ({ A }) => { const c = document.querySelector('[data-agir-composer="vinted"]'); if (!c || c.getAttribute('data-agir-compte') !== A) return null;
          const off = [...document.querySelectorAll('[data-agir-offre] [data-agir]')].map((x) => x.getAttribute('data-agir')); return off.length ? { compte: A, composer: c.getAttribute('data-agir'), off } : null; }, { A }, 45000);
        await attendre(900); await photo(pg, `notif-offre-A-${nom}`);
        dit(!!na && na.composer === 'ok' && na.off.some((x) => x === 'ok'), 'N1 la notification d’offre de boutique_a ouvre SA conversation, l’offre et ses gestes ALLUMÉS', JSON.stringify(na));
        await pg.goto(url(B), { waitUntil: 'domcontentloaded' });
        const nb = await attendreQue(pg, ({ B }) => { const c = document.querySelector('[data-agir-composer="vinted"]'); if (!c || c.getAttribute('data-agir-compte') !== B) return null;
          const off = [...document.querySelectorAll('[data-agir-offre] [data-agir]')].map((x) => x.getAttribute('data-agir')); return off.length ? { off } : null; }, { B }, 45000);
        await attendre(900); await photo(pg, `notif-offre-B-${nom}`);
        dit(!!nb && nb.off.every((x) => x === 'lecture'), 'N1 la même pour atelier_b : ouverte, gestes éteints (lecture seule, LE geste dit)', JSON.stringify(nb));
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
