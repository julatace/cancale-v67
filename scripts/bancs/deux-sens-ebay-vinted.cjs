#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « eBay → VINTED » (1er janv. 2027, lot v25-deux-sens) — la vraie app (dist/), un faux Supabase à état, données INVENTÉES.
//  Un vendeur, un compte Vinted ouvert sur son ordinateur, cinq annonces eBay : deux sans N° au MÊME titre, une numérotée déjà sur
//  Vinted, une créée depuis eBay (lien rangé par l'extension), une sans photo. À 390 (tactile) et 1512, clair et sombre :
//    · le bouton est sur la rangée, dans la fiche, et en tête de liste pour plusieurs ; jamais sur une annonce déjà sur Vinted ;
//    · la feuille propose une catégorie « à vérifier », SON choix est posé, ce qui manque est nommé ; rien ne déborde ; 44 px ;
//    · l'envoi dépose UNE commande `creer` par annonce cochée, avec l'identité eBay et sans N° inventé.
//    node scripts/bancs/deux-sens-ebay-vinted.cjs        (après npm run build ; BANC_CAPTURE=/tmp/x pour les images)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4897;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-deux-sens-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', APP = 'aaaaaaaaaaaaaaaa';
let M;
const J = 86400000, iso = (ms) => new Date(ms).toISOString();
const photo1 = (n) => 'https://i.ebayimg.com/images/g/' + n + '/s-l1600.jpg';
// Dates FIXES : une annonce publiée depuis le 23 déc. 2026, 22 h 30 reçoit un N° toute seule (src/ebay/numeroEbay.js) ; celles-ci sont d'avant.
// E4 est d'après, mais déjà partie vers Vinted : son article a déjà son annonce Vinted ⇒ aucun N° neuf non plus.
const annonce = (id, title, o = {}) => ({ itemId: id, title, price: '45.00', currency: 'EUR', sku: '', qty: '1', depuis: '2026-12-10T09:00:00.000Z', observateurs: 1, photo: photo1(id), url: 'https://www.ebay.fr/itm/' + id, ...o,
  detail: { condition: 'Occasion', categoryId: '53159', categoryName: 'Vêtements, accessoires:Femmes: vêtements:Robes', photos: [photo1(id), photo1(id + 'b')], description: '<p>Portée deux fois, propre.</p>', specifics: { Marque: 'Zara', Taille: 'M', Couleur: 'Noir' }, ...(o.detail || {}) } });
const E1 = '110000000001', E2 = '110000000002', E3 = '110000000003', E4 = '110000000004', E5 = '110000000005';
function semer() {
  const t = Date.now();
  M.st.tables.app_data = [];
  const app = M.st.tables.app_data, pose = (id, data) => app.push({ id, owner: U.id, updated_at: iso(t), data });
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }];
  pose('main', { vinted_annonce_numeros: { 91010001: { numero: '17', title: 'Sac cuir', photo: photo1('v17') } } });
  pose(`harvest_${A}_listings`, { uid: A, type: 'listings', nItems: 1, capturedAt: iso(t - 4 * 60000), payload: { code: 0, pagination: {}, items: [{ id: 91010001, title: 'Sac cuir', size: '', price: { amount: '45', currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: photo1('v17') } }] } });
  pose(`harvest_${A}_orders_sold`, { uid: A, type: 'orders_sold', capturedAt: iso(t - 3 * 60000), payload: { pagination: {}, my_orders: [] } });
  pose('ebay_listings', { items: [annonce(E1, 'Robe longue noire'), annonce(E2, 'Robe longue noire', { detail: { condition: '', specifics: {} } }),
    annonce(E3, 'Sac cuir', { sku: 'VRM-17', detail: { categoryName: 'Vêtements, accessoires:Femmes: sacs, sacs à main' } }), annonce(E4, 'Pull laine gris', { depuis: '2026-12-28T09:00:00.000Z' }), annonce(E5, 'Lampe de bureau', { photo: '', detail: { photos: [] } })], capturedAt: t, complet: true });
  pose('ebay_orders', { orders: [], capturedAt: t, complet: true });
  pose('ebay_comptes', { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] });
  pose('ebay_programmees', { items: [], enLigne: [], complet: true, capturedAt: t });
  pose('vinted_brouillon_91020004', { uid: A, ficheId: 'vxebay' + E4, draftId: '91020004', etat: 'brouillon' });
  app.push({ id: 'presence_' + APP, owner: U.id, updated_at: iso(t), data: { v: 1, at: iso(t), atMs: t, ver: '5.826.0', code: '5.826.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'vinted', id: A, nom: 'boutique_a' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
  pose('ext_appareil_' + APP, { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.826.0', code: '5.826.0', atMs: t, at: iso(t), vus: { vinted: { [A]: t - 60000 } }, flux: { vinted: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: '5.826.0', depassee: false });
}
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
const STATUT = { ok: true, connected: true, comptes: [{ cle: '', pseudo: 'vendeur_banc', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] };
(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0} — lance npm run build`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 99);
  try {
    for (const [mobile, sombre] of [[true, false], [false, false], [true, true], [false, true]]) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`; console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre }), pg = await ctx.newPage(), errs = [];
      pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
      await pg.route('**/api/ebay**', (r) => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) {} return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.action === 'status' ? STATUT : { ok: true, ready: true, canConsent: true }) }); });
      await pg.goto('https://vrm.center/?tab=annonces&site=ebay', { waitUntil: 'domcontentloaded' });
      const rangs = await attendreQue(pg, (E4) => { const l = [...document.querySelectorAll('[data-ebay-vers-vinted-rangee]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-ebay-vers-vinted-rangee')); return l.length && !l.includes(E4) ? l : null; }, E4);
      await attendre(600); await photo(pg, 'liste-' + nom);
      dit(!!rangs && rangs.includes(E1) && rangs.includes(E2) && !rangs.includes(E3) && !rangs.includes(E4), 'rangées : « Vinted » sur les deux sans N°, jamais sur celles déjà sur Vinted (par N°, par lien)', JSON.stringify(rangs));
      const h = await pg.evaluate(() => [...document.querySelectorAll('[data-ebay-vers-vinted-rangee], [data-ebay-vers-vinted-entree]')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().height)));
      dit(h.length >= 3 && (!mobile || h.every((x) => x >= 44)), 'boutons et entrée visibles, 44 px au doigt', h.join());
      const geo = await pg.evaluate(() => [...document.querySelectorAll('[data-ebay-vers-vinted-rangee]')].filter((x) => x.getClientRects().length).map((b) => {
        const t = b.closest('.vrm-eb-tete'), g = [...t.querySelectorAll('.vrm-eb-gestes button')], m = [...t.querySelectorAll('.vrm-eb-meta > *')].filter((x) => x.getClientRects().length);
        const coupe = g.some((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect().height > 30; });
        const B = b.getBoundingClientRect(); return { coupe, sur: m.some((x) => { const r = x.getBoundingClientRect(); return r.right > B.left + 2 && r.left < B.right && r.bottom > B.top && r.top < B.bottom; }) }; }));
      dit(geo.length > 0 && geo.every((x) => !x.coupe && !x.sur), 'rangée : « Vinted » et « Relier » sur une ligne, sans recouvrir le texte', JSON.stringify(geo));
      // ── UNE annonce, depuis sa rangée : la catégorie proposée, SON choix
      await pg.locator(`[data-ebay-vers-vinted-rangee="${E1}"]`).filter({ visible: true }).first().click();
      const f1 = await attendreQue(pg, () => { const d = document.querySelector('[data-vv-categorie]'); return d ? { c: d.getAttribute('data-vv-categorie'), v: d.getAttribute('data-vv-verifier'), f: d.getAttribute('data-vv-finir'), n: document.querySelectorAll('[data-vv-cat]').length, t: d.innerText } : null; }, null, 20000);
      await attendre(500); await photo(pg, 'une-' + nom);
      dit(f1 && f1.c && /categorie/.test(f1.v) && /Robes/.test(f1.t) && f1.n > 1, 'feuille : une catégorie de robes proposée, « à vérifier », d’autres à un toucher', JSON.stringify(f1));
      dit((await deborde(pg)) <= 0, 'feuille : rien ne déborde');
      const autre = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-vv-cat]')].find((x) => x.getAttribute('aria-checked') !== 'true'); const i = b.getAttribute('data-vv-cat'); b.click(); return i; });
      const pris = await attendreQue(pg, (i) => { const d = document.querySelector('[data-vv-categorie]'); return d && d.getAttribute('data-vv-categorie') === i && !/categorie/.test(d.getAttribute('data-vv-verifier')); }, autre, 8000);
      dit(!!pris, 'SON choix est posé, plus « à vérifier »');
      await pg.keyboard.press('Escape'); await attendre(700);
      if (await pg.locator('[data-vv-categorie]').count()) { await pg.goBack().catch(() => {}); await attendre(700); }
      // ── PLUSIEURS : tout cocher, envoyer
      await pg.locator('[data-ebay-vers-vinted-entree]').filter({ visible: true }).first().click();
      await attendreQue(pg, () => document.querySelectorAll('[data-vv-ligne]').length, null, 15000);
      const l2 = await pg.$$eval('[data-vv-ligne]', (l) => l.map((x) => x.getAttribute('data-vv-ligne')));
      dit(l2.length === 2 && l2.includes(E1) && l2.includes(E2), 'plusieurs : les deux publiables, les trois autres laissées de côté et dites', JSON.stringify(l2));
      await pg.locator('[data-vv-tout]').click(); await attendre(900); await photo(pg, 'plusieurs-' + nom);
      const d2 = await pg.$$eval('[data-vv-categorie]', (l) => l.map((x) => [x.getAttribute('data-vv-categorie'), x.getAttribute('data-vv-finir')]));
      dit(d2.length === 2 && d2.every((x) => x[0] === autre) && d2.some((x) => /etat/.test(x[1]) && /couleur/.test(x[1]) && /taille/.test(x[1])), 'SON choix sert aussi à l’autre article de cette catégorie eBay ; ce qui n’est pas lu est nommé « à finir »', JSON.stringify(d2));
      dit((await deborde(pg)) <= 0, 'plusieurs : rien ne déborde');
      await attendreQue(pg, () => { const b = document.querySelector('[data-agir-creer-compte]'); return b && b.getAttribute('data-agir') === 'ok'; }, null, 20000);
      await pg.locator('[data-agir-creer-compte]').first().click();
      await attendreQue(pg, () => document.querySelector('[data-vv-partis]'), null, 15000); await attendre(500); await photo(pg, 'envoye-' + nom);
      const c = commandes().filter((x) => x.geste === 'creer');
      dit(c.length === 2 && c.every((x) => x.compte === A && x.args && /^vxebay1100000000/.test(x.args.fiche.id) && !x.args.fiche.numero && !x.num && x.args.reponses && x.args.reponses.catalog_id === autre) && new Set(c.map((x) => x.args.fiche.id)).size === 2,
        'envoi : une commande par annonce, identité eBay, aucun N° inventé, SA catégorie', JSON.stringify(c.map((x) => [x.num, x.args])).slice(0, 380));
      const liens = ((M.st.tables.app_data.find((r) => r.id === 'main') || {}).data || {}).vrm_ebay_liens || {};
      dit(liens[E4] && String(liens[E4].pairId) === '91020004' && !liens[E1], 'le lien de l’annonce déjà créée est rangé par identifiants', JSON.stringify(liens));
      dit(!errs.length, 'aucune erreur de page', errs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
