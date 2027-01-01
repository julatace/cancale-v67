#!/usr/bin/env node
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC E2E — KOPS DE BOUT EN BOUT (1er janv. 2027) : la VRAIE extension dans Chromium, un faux Kops, la VRAIE route du serveur
//  (`routeLignesTiers`) et la VRAIE app construite (dist/), restée OUVERTE sur Achats.
//  Julien : « sur Kops, on n'a pas besoin d'aller sur les onglets et ça capte tout. On a quand même les animations pour montrer ce qui
//  est arrivé. Après ça doit bien être intégré dans les achats à relier. Un écosystème parfait. »
//    E1 UNE page Kops ouverte (l'accueil, aucune liste à l'écran) ⇒ toutes ses commandes, tous ses comptes et ses conversations, jusqu'à
//       la dernière page, rangés chez CE vendeur ; aucune écriture chez Kops ; jamais deux requêtes de l'extension à la fois
//    E2 l'app, ouverte AVANT et jamais rechargée, les montre : bonne case (à retirer, en route, terminée, annulée), logo Kops, prix payé,
//       compte d'achat, point relais ; l'achat lu par Vinted ET par Kops = UNE rangée
//    E3 « à relier » : l'article en ligne qui porte la MÊME photo que l'achat n'est PAS relié tout seul (titre, prix, marque : jamais)
//    E4 la carte de la page Kops : un total à la première lecture ; puis un achat neuf et un colis arrivé, avec photo, une fois
//    E5 … et ce qui vient d'arriver entre dans l'app ouverte, sans la recharger
//  `--prouve` : chaque maillon cassé (lecture, relais, fond, serveur, veille de l'app, écoute de l'app) ⇒ ROUGE.
//  Tout est inventé (dépôt public) ; aucune requête ne sort (le DNS de Chromium est redirigé). BANC_CAPTURE=dossier ; BANC_DIST ; BANC_EXT.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawnSync } = require('child_process'); const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..', '..');
const pw = (() => { for (const p of [RACINE, process.cwd()]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return require('playwright'); })();
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4826;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist')), EXT0 = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const CAPT = process.env.BANC_CAPTURE || '';
const MUT = (() => { const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : ''; })();
const MUTATIONS = {
  lecture: { ext: ['tiers-forme.js', 'const GARDE_SERIE = 1000;', 'const GARDE_SERIE = 1;'] },
  relais: { ext: ['tiers-relais.js', "action: 'achats'", "action: 'achatsX'"] },
  ecriture: { ext: ['background.js', "const TIERS_LIGNES_API = 'https://vrm.center/api/compte?mode=lignes-tiers'", "const TIERS_LIGNES_API = 'https://vrm.center/api/compte?mode=ailleurs'"] },
  arrivees: { ext: ['background.js', "if (avant && tiersAuRelais(neuf) && !tiersAuRelais(avant)) montre('colis');", ''] },
  veille: { dist: [/achats_tiers_t\[134\]\|achats_liens/g, 'achats_tiers_tX'] },
  ecoute: { dist: [/vrm:achats-importes/g, null] },
};
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const attendreQue = async (fn, ms, pas = 300) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await fn().catch(() => null); if (v) return v; await attendre(pas); } return null; };
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of ['', ...Object.keys(MUTATIONS)]) {
    const r = spawnSync(process.execPath, [__filename, ...(m ? ['--mutation', m] : [])], { env: process.env, encoding: 'utf8', timeout: 400000 });
    const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l)); const bon = m ? r.status !== 0 && rouges.length > 0 : r.status === 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} ${m ? 'maillon « ' + m + ' » cassé ⇒ rouge' : 'le code tel quel : vert'} (${rouges.length})`); for (const l of rouges.slice(0, 2)) console.log('     ' + l.trim().slice(0, 200));
  }
  process.exit(rate ? 1 : 0);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-e2e-kops-'));
const U = { id: 'aaaaaaaa-0000-4000-8000-0000000000f1', email: 'vendeur@exemple.test', mdp: 'bon' };
const J = 86400000, iso = (ms) => new Date(Date.now() + ms).toISOString();
const TX = 99610000;
const photo = (i) => `https://images1.vinted.net/t/k${i}/f800/17000${i}.jpeg`;
// Les commandes du faux Kops (champs mesurés, valeurs inventées).
const cmd = (i, o) => ({ id: `${String(i).padStart(8, '0')}-aaaa-4bbb-8ccc-${String(i).padStart(12, '0')}`, transaction_id: TX + i, item_id: 8820000000 + i, title: o.titre, price_amount: o.prix, service_fee_amount: '0.70', shipping_amount: '2.49', price_currency: 'EUR', photo_url: photo(i),
  created_at: iso(-(o.j || 3) * J), account_name: o.compte || 'kops_a', account_vinted_user_id: o.compte === 'kops_b' ? '71000002' : '71000001', status_title: o.etat, ...(o.livre ? { delivered_at: iso(-J) } : {}),
  shipping: { carrier_code: 'mondial_relay', tracking_code: '9861000' + i, ...(o.point ? { point_name: o.point } : {}) } });
const AU_POINT = 'Le colis est disponible au point relais';
const K = { cmds: [
  cmd(1, { titre: 'Banc Dunk noire', prix: '31.00', etat: AU_POINT, point: 'RELAIS DU BANC' }), cmd(2, { titre: 'Banc Gazelle bleue', prix: '22.50', etat: 'Colis en route', compte: 'kops_b' }),
  cmd(3, { titre: 'Banc Kayano grise', prix: '18.00', etat: 'Commande finalisée', livre: true, j: 20 }), cmd(4, { titre: 'Banc Samba verte', prix: '27.00', etat: 'Commande annulée', j: 9 }),
  cmd(5, { titre: 'Banc Forum rose', prix: '24.00', etat: 'Colis en route' })], demandes: [], ecritures: [], enVol: 0, maxEnVol: 0 };
function fauxKops(req, res, url, corps, rep) {
  const en = { 'access-control-allow-origin': String(req.headers.origin || '*'), 'access-control-allow-credentials': 'true' };
  if (req.method === 'OPTIONS') return rep(res, 204, '', en);
  if (!url.pathname.startsWith('/api/')) return rep(res, 200, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Kops</title></head><body style="margin:0;font:16px Inter,system-ui;background:#f5f6f8">
<header style="background:#fff;padding:18px 24px;border-bottom:1px solid #e4e6ea"><b>Accueil</b></header><main style="padding:24px"><p>Bonjour.</p></main>
<button style="position:fixed;right:24px;bottom:20px;padding:14px 22px;background:#1da854;color:#fff;border:0;border-radius:10px">Valider</button>
<script>fetch('https://api.kops.gg/api/moi',{credentials:'include'}).then(r=>r.json())</script></body></html>`);
  if (req.method !== 'GET') K.ecritures.push(req.method + ' ' + url.pathname);
  K.demandes.push(url.pathname + url.search); K.enVol++; K.maxEnVol = Math.max(K.maxEnVol, K.enVol);
  const p = url.pathname, c = url.searchParams.get('cursor');
  let r = { id: 'moi' };
  if (p === '/api/buying/accounts') r = [{ id: 'a', vinted_user_id: '71000001', username: 'kops_a', is_active: true }, { id: 'b', vinted_user_id: '71000002', username: 'kops_b', is_active: true }];
  else if (p === '/api/buying/inbox/scroll') r = { items: c ? [] : [{ id: 5810000001, account_username: 'kops_a', description: 'Bonjour', unread: true, updated_at: iso(-3600000), opposite_user: { id: 4001, login: 'vendeur_banc' } }], has_more: false, next_cursor: null };
  else if (p === '/api/buying/orders/scroll') { const n = Number(c || 0), fin = (n + 1) * 2 >= K.cmds.length; r = { items: K.cmds.slice(n * 2, n * 2 + 2), has_more: !fin, next_cursor: fin ? null : String(n + 1) }; }
  else if (/^\/api\/buying\/orders\/[0-9a-f-]{36}$/.test(p)) { r = K.cmds.find((x) => p.endsWith(x.id)) || {}; }
  setTimeout(() => { K.enVol--; rep(res, 200, r, en); }, 60);
}
const extId = (d) => crypto.createHash('sha256').update(path.resolve(d)).digest('hex').slice(0, 32).split('').map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
function preparer() {
  const d = path.join(TMP, 'ext'); fs.cpSync(EXT0, d, { recursive: true });
  // L'accès à Kops est facultatif (SON geste, une fenêtre de Chrome qu'un banc ne peut pas toucher) : accordé d'avance dans cette COPIE.
  const mf = path.join(d, 'manifest.json'), j = JSON.parse(fs.readFileSync(mf, 'utf8')); const k = j.optional_host_permissions.filter((x) => /kops\.gg/.test(x));
  j.host_permissions.push(...k); j.optional_host_permissions = j.optional_host_permissions.filter((x) => !k.includes(x)); fs.writeFileSync(mf, JSON.stringify(j));
  const m = MUTATIONS[MUT];
  if (MUT && !m) { console.log('❌ mutation inconnue'); process.exit(2); }
  if (m && m.ext) { const f = path.join(d, m.ext[0]), s = fs.readFileSync(f, 'utf8'); if (!s.includes(m.ext[1])) { console.log('❌ mutation ' + MUT + ' : texte introuvable'); process.exit(2); } fs.writeFileSync(f, s.split(m.ext[1]).join(m.ext[2])); }
  let dist = DIST0;
  if (m && m.dist) { dist = path.join(TMP, 'dist'); fs.cpSync(DIST0, dist, { recursive: true }); let n = 0; const va = (dir) => { for (const f of fs.readdirSync(dir)) { const q = path.join(dir, f); if (fs.statSync(q).isDirectory()) va(q); else if (/\.js$/.test(f)) { const s = fs.readFileSync(q, 'utf8');
      const t = m.dist[1] === null ? s.replace(/addEventListener\((["'`])vrm:achats-importes\1/g, 'addEventListener("vrm:rien"') : s.replace(m.dist[0], m.dist[1]); if (t !== s) { n++; fs.writeFileSync(q, t); } } } }; va(dist);
    if (!n) { console.log('❌ mutation ' + MUT + ' : rien à muter dans dist/'); process.exit(2); } }
  return { ext: d, dist };
}
const sw = (ctx, id) => attendreQue(async () => { for (const s of ctx.serviceWorkers().filter((x) => x.url().includes(id)).reverse()) { if (await Promise.race([s.evaluate(() => typeof authToken === 'function').catch(() => false), attendre(1500)])) return s; } return null; }, 20000, 200);
const shot = async (pg, n) => { if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, n + '.png') }).catch(() => {}); } };
// L'écran SERVI d'Achats : les six onglets, un par un, comme lui. Chaque achat : son onglet, son texte, la marque de l'outil. { tx: [rangées] }
const lire = async (pg) => { const o = {};
  for (const c of ['route', 'confirmer', 'termines', 'annules', 'retirer']) {
    const la = await pg.evaluate((c) => { const b = [...document.querySelectorAll(`[data-av3-tuile="${c}"]`)].find((x) => x.getClientRects().length); if (!b) return false; b.click(); return true; }, c); if (!la) continue;
    await attendre(350);
    for (const r of await pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile],[data-av-rangee-tx]')].filter((e) => e.getClientRects().length).map((e) => ({ tx: (e.getAttribute('data-av-rangee-tx') || e.getAttribute('data-av-tuile') || '').split(':').pop(), via: e.querySelector('[data-ra-outil]') ? 'kops' : '', t: (e.innerText.trim() || e.textContent).replace(/\s+/g, ' ') })))) (o[r.tx] = o[r.tx] || []).push({ statut: c, via: r.via, t: r.t });
    // Un achat annulé et remboursé est une ligne de « Remboursements », sans n° : son titre, unique dans ce monde.
    if (c === 'annules') for (const t of await pg.evaluate(() => [...document.querySelectorAll('.vrm-main *')].filter((e) => !e.children.length && e.getClientRects().length && e.textContent.trim() === 'Banc Samba verte').map((e) => e.textContent))) (o[TX + 4] = o[TX + 4] || []).push({ statut: 'annules', via: '', t });
  } return o; };
const point = (pg) => pg.evaluate(() => [...document.querySelectorAll('.apt-point, [data-av-lieu]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '));
const auRetrait = (pg) => pg.evaluate(() => { const b = document.querySelector('[data-av3-tuile="retirer"]'); return { n: b ? b.innerText.replace(/\D/g, '') : '', t: document.querySelector('.vrm-main').innerText.replace(/\s+/g, ' ') }; });
const carte = (pg) => pg.evaluate(() => { const h = document.querySelector('vrm-bilan'); return h ? { n: h.getAttribute('data-vrm-bilan-arrivees'), cartes: h.getAttribute('data-vrm-bilan-cartes'), place: h.getAttribute('data-vrm-bilan-arrivees-place') } : null; });

(async () => {
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log('❌ pas de build : npm run build'); process.exit(1); }
  const { ext, dist } = preparer(), ID = extId(ext);
  const M = monde({ tls: certificat(TMP), port: PORT, dist, comptes: { 111: { login: 'vendeur_a', annonces: [], ventes: [], achats: [] } }, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  const T = M.st.tables; const ligne = (id, data) => T.app_data.push({ id, owner: U.id, updated_at: new Date().toISOString(), data });
  T.app_data = T.app_data || []; T.vinted_accounts = [{ id: 1, vinted_user_id: '111', login: 'vendeur_a', domain: 'www.vinted.fr', owner: U.id }];
  // L'achat n° 2, DÉJÀ lu chez Vinted (le même n° de transaction), et un article en ligne à la photo de l'achat n° 5.
  ligne('harvest_111_orders_purchased', { capturedAt: iso(-60000), nItems: 1, payload: { my_orders: [{ transaction_id: TX + 2, conversation_id: 'c2', title: 'Banc Gazelle bleue', price: { amount: '22.5', currency_code: 'EUR' }, status: "Commande expédiée et en cours d'acheminement", transaction_user_status: 'waiting', date: iso(-3 * J), photo: { url: photo(2) } }] } });
  ligne('harvest_111_listings', { capturedAt: iso(-60000), nItems: 1, payload: { items: [{ id: 91220001, title: 'Banc Forum rose', price: { amount: '55.0', currency_code: 'EUR' }, user: { id: 111, login: 'vendeur_a' }, created_at_ts: Math.floor(Date.now() / 1000) - 3600, photo: { url: 'https://images1.vinted.net/t/autre/f800/99.jpeg' }, is_closed: false, is_hidden: false }] } });
  ligne('harvest_111_orders_sold', { capturedAt: iso(-60000), nItems: 0, payload: { my_orders: [] } });
  // La VRAIE route du serveur, ses dépendances (session, offre, registre, base) servies par le monde du banc.
  const { routeLignesTiers } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/tiers-comptes.js')).href);
  let ecritures = 0;
  M.st.compte = (req, res, url, corps, { u, rep }) => {
    if (url.searchParams.get('mode') === 'ailleurs') { rep(res, 404, { ok: false }); return true; }
    if (url.searchParams.get('mode') !== 'lignes-tiers') return false;
    let code = 200; const r = { status: (c) => { code = c; return r; }, setHeader() {}, json: (c) => rep(res, code, c) };
    routeLignesTiers(req, r, JSON.parse(corps || '{}'), { utilisateurDe: async () => (u ? { id: u.sub } : null), accesDe: async () => ({ acces: true, plan: 'pro' }), decision: async () => ({ ok: true, plan: 'pro' }), idsDeLogin: async () => [], compterEcritures: async () => 1,
      ecrire: async (rangs) => { ecritures++; for (const x of rangs) { const i = T.app_data.findIndex((y) => y.id === x.id && y.owner === x.owner); const l = { ...x, updated_at: new Date().toISOString() }; if (i >= 0) T.app_data[i] = l; else T.app_data.push(l); } return true; } })
      .catch((e) => rep(res, 500, { e: String(e && e.stack) }));
    return true;
  };
  M.st.kops = fauxKops;
  await M.ecouter();
  const regles = HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
  const ctx = await pw.chromium.launchPersistentContext(path.join(TMP, 'profil'), { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 950 }, locale: 'fr-FR', timezoneId: 'Europe/Paris',
    args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles}`, '--use-angle=swiftshader', '--enable-unsafe-extension-debugging', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
  const erreurs = [];
  try {
    ctx.on('page', (p) => p.on('pageerror', (e) => erreurs.push(p.url().slice(0, 40) + ' ' + String(e.message).slice(0, 160))));
    const s = M.ouvrir(M.USERS.get(U.email)), sx = M.ouvrir(M.USERS.get(U.email));
    await ctx.addInitScript(({ s, uid }) => { if (location.origin !== 'https://vrm.center') return; try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.removeItem('vrm_banc_dom_ancien');   // l'écran SERVI, pas le DOM d'avant que la porte des bancs pose

      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {} }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id });
    const w = await sw(ctx, ID); dit(!!w, 'E0 : la vraie extension démarre'); if (!w) throw new Error('pas de service worker');
    const al = await w.evaluate(async ({ s }) => { await chrome.storage.local.set({ vrmSession: s }); await tiersAllumer(); return { scripts: (await chrome.scripting.getRegisteredContentScripts()).map((x) => x.id) }; }, { s: { access_token: sx.access_token, refresh_token: sx.refresh_token, expires_at: Date.now() + 3600e3, user_id: U.id, email: U.email } });
    dit(al.scripts.includes('vrm-tiers-forme') && al.scripts.includes('vrm-tiers-bilan'), 'E0 : la lecture de Kops est allumée', al);

    // L'app d'abord, ouverte sur Achats ; elle n'est PLUS JAMAIS rechargée.
    const app = await ctx.newPage(); await app.goto('https://vrm.center/?tab=achats', { waitUntil: 'domcontentloaded' });
    const avant = await attendreQue(async () => { const l = await lire(app); return l[TX + 2] ? l : null; }, 45000);
    dit(!!avant && avant[TX + 2].length === 1 && !avant[TX + 1], 'E0 : l’app ouverte sur Achats montre l’achat de Vinted, rien de Kops encore', avant); await shot(app, '0-app-avant');
    await app.evaluate(() => { window.__memePage = 1; });

    console.log('\n── une page Kops ouverte, aucun onglet touché');
    const kp = await ctx.newPage(); await kp.goto('https://kops.gg/home');
    const L = () => T.app_data.find((r) => r.id === `harvest_${U.id}_achats_tiers_t3`);
    const range = await attendreQue(async () => { const l = L(); return l && Object.keys(l.data.achats || {}).length === 5 ? l : null; }, 45000);
    dit(!!range && range.owner === U.id, 'E1 : les 5 commandes, jusqu’à la dernière page, rangées chez CE vendeur', { n: L() && Object.keys(L().data.achats), dem: K.demandes });
    dit(!!range && Object.values(range.data.comptes || {}).length === 2, 'E1 : ses 2 comptes d’achat', range && range.data.comptes);
    const conv = await attendreQue(async () => T.app_data.find((r) => r.id === `harvest_${U.id}_messages_tiers_t3`), 15000);
    dit(!!conv, 'E1 : ses conversations', T.app_data.map((r) => r.id));
    const ca = await attendreQue(async () => { const c = await carte(kp); return c && c.n === '5 achats dans VRM' && c.cartes === '1' ? c : null; }, 15000, 150); await shot(kp, '1-kops-premiere');
    dit(!!ca, 'E4 : la première lecture finie, la page Kops dit le total, une fois', { c: await carte(kp) });
    const dansApp = await attendreQue(async () => { const l = await lire(app); return [1, 2, 3, 5].every((i) => l[TX + i]) ? l : null; }, 60000) || await lire(app).catch(() => ({}));
    await app.bringToFront(); await attendre(800); await shot(app, '2-app-apres');
    const A = (i) => ((dansApp || {})[TX + i] || [])[0] || {};
    dit([1, 2, 3, 4, 5].every((i) => (dansApp[TX + i] || []).length === 1), 'E2 : l’app ouverte montre les 5 achats sans être rechargée, un par rangée (Vinted + Kops = une seule)', Object.fromEntries(Object.entries(dansApp).map(([k, v]) => [k, v.length])));
    dit(A(1).statut === 'retirer' && A(2).statut === 'route' && A(5).statut === 'route' && A(4).statut === 'annules' && A(3).statut === 'termines', 'E2 : chacun dans sa case (à retirer, en route, terminée, annulée)', [1, 2, 3, 4, 5].map((i) => A(i).statut));
    dit([3, 5].every((i) => A(i).via === 'kops'), 'E2 : marqués Kops', [1, 2, 3, 4, 5].map((i) => A(i).via));
    dit(/31,00/.test(A(1).t) && /kops_a/.test(A(1).t) && /kops_a/.test(A(5).t) && !/import|autre outil/.test(A(1).t), 'E2 : le prix, le compte d’achat, aucun « importé »', [A(1).t, A(2).t]);
    const r1 = await auRetrait(app); await shot(app, '2b-app-retirer');
    dit(r1.n === '1' && /Relais du Banc/i.test(r1.t) && /Code pas encore reçu/.test(r1.t), 'E2 : « À retirer » le compte, à son point relais, et dit que le code n’est pas reçu', r1);
    if (process.env.BANC_HTML) fs.writeFileSync(process.env.BANC_HTML, await app.evaluate(() => document.querySelector('.vrm-main').outerHTML));
    const sort = await app.evaluate(() => [...document.querySelectorAll('.apt-point-sous a, .apt-point-sous button')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > e.closest('.apt-point-sous').parentElement.getBoundingClientRect().right + 1).map((e) => e.innerText));
    dit(!sort.length, 'E2 : rien ne sort de la carte du point', sort);
    dit(!T.app_data.some((r) => /achats_liens$/.test(r.id) && JSON.stringify(r.data).includes('91220001')), 'E3 : même titre, mais aucune identité commune ⇒ rien n’est relié tout seul');
    dit(await app.evaluate(() => window.__memePage === 1), 'E2 : c’est bien la même page, jamais rechargée');

    console.log('\n── un achat neuf, un colis qui arrive');
    K.cmds = [cmd(6, { titre: 'Banc Campus beige', prix: '20.00', etat: 'Colis en route' }), ...K.cmds.map((c) => (c.transaction_id === TX + 5 ? cmd(5, { titre: 'Banc Forum rose', prix: '24.00', etat: AU_POINT, point: 'TABAC DU BANC' }) : c))];
    await w.evaluate(async () => { const t = await chrome.storage.local.get(null); for (const [k, v] of Object.entries(t)) if (/^vrmTiers.*(Tour|Battement)/.test(k)) await chrome.storage.local.remove(k); void 0; }).catch(() => {});
    await kp.bringToFront(); await kp.goto('https://kops.gg/home');
    // Une lecture avance page par page (une requête à la fois, 1,5 à 4 s au hasard) : l'achat neuf et le colis arrivé sont dits ensemble s'ils
    // sont lus ensemble, sinon l'un puis l'autre — chacun UNE fois.
    const vus = []; const t0 = Date.now();
    while (Date.now() - t0 < 45000) { const c = await carte(kp).catch(() => null); if (c && c.n && vus[vus.length - 1] !== c.n) { vus.push(c.n); await attendre(500); await shot(kp, '3-kops-arrivees-' + vus.length); } if (/colis/.test(vus.join()) && /nouvel achat/.test(vus.join())) break; await attendre(150); }
    await attendre(9000); const c2 = await carte(kp);
    dit(vus.some((x) => /^1 nouvel achat/.test(x)) && vus.some((x) => /1 colis arrivé/.test(x)) && c2 && Number(c2.cartes) <= 2 && Number(c2.cartes) <= vus.length, 'E4 : la page Kops montre 1 nouvel achat et 1 colis arrivé, chacun une fois', { vus, c2 });
    const neuf = await attendreQue(async () => { const l = await lire(app); return l[TX + 6] && l[TX + 5] && l[TX + 5][0].statut === 'retirer' ? l : null; }, 75000);
    await app.bringToFront(); await attendre(600); await shot(app, '4-app-neuf');
    const deux = await attendreQue(async () => { const r = await auRetrait(app); return r.n === '2' && /Relais du Banc/i.test(r.t) && /Tabac du Banc/i.test(r.t) ? r : null; }, 12000);
    dit(!!deux, 'E5 : « À retirer » passe à 2, chacun à son point', await auRetrait(app));
    dit(!!neuf && neuf[TX + 6].length === 1 && /24,00/.test(neuf[TX + 5][0].t) && await app.evaluate(() => window.__memePage === 1), 'E5 : l’achat neuf et le colis à retirer entrent dans l’app ouverte', { l: await lire(app).then((l) => [l[TX + 5], l[TX + 6]]) });
    await kp.bringToFront(); await kp.goto('https://kops.gg/home'); await attendre(9000);
    const c3 = await carte(kp); dit(!c3 || !c3.n, 'E4 : rouverte sans nouveauté, la page ne redit rien', c3);
    dit(K.ecritures.length === 0, 'E1 : aucune écriture chez Kops', K.ecritures); dit(K.maxEnVol <= 1, 'E1 : jamais deux requêtes à la fois chez Kops', K.maxEnVol);
    dit(ecritures <= 30, 'E1 : peu d’écritures chez VRM', ecritures); dit(!erreurs.length, 'aucune erreur de page', erreurs);
  } catch (e) { dit(false, 'le banc va au bout', e && e.stack); }
  await ctx.close().catch(() => {}); await M.fermer(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\ne2e-kops : ${ok} ✅, ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
