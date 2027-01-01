#!/usr/bin/env node
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA FEUILLE L'EXTENSION, ONZE COMPTES » (31 déc. 2026, v19-extfeuille)
//  Julien, capture de l'iPhone : une carte énorme par compte (11 comptes = 8 écrans), six dates grises et six cadenas répétés par
//  compte, « Ouvre Vinted » tout en bas, « éteinte » alors qu'elle tournait sous un autre compte VRM. La vraie app (dist/), le faux
//  Supabase à état, onze comptes INVENTÉS.
//    F1 la situation et SON geste au premier écran ; F2 une rangée de 56 px par compte ; F3 l'ordre (ouvert, puis le plus d'annonces) et
//    les comptes en sommeil repliés ; F4 le nombre d'annonces = celles en ligne, jamais les vendues ; F5 le détail garde chaque date et
//    chaque nombre d'avant ; F6 les gestes possibles dits UNE fois ; F7 les gestes gardés, une fois ; F8 aucune phrase répétée par
//    compte ; F9 aucun nœud ne bouge une fois la liste posée ; F10 l'autre compte VRM dit SANS le nommer.
//    BANC_DIST=… BANC_CAPTURE=/dossier SCENARIOS=eteint,marche… FORMES=390,1440 node scripts/bancs/voyant-comptes.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4897;
const DIST0 = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-voyant-c-'));
const preparerDist = () => DIST0;
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const VER = JSON.parse(fs.readFileSync(path.join(RACINE, 'public', 'extension-version.json'), 'utf8')).version;
const APP = 'aaaaaaaaaaaaaaaa', APP2 = 'bbbbbbbbbbbbbbbb', J = 86400000, H = 3600000, MIN = 60000;
// [uid, nom, en ligne, vendues au dressing, âge de lecture (ms), jours depuis la dernière vente, ventes, conversations]
const C11 = [
  ['51000001', 'friperie_oubliee', 0, 12, 96 * J, 125, 12, 0],
  ['51000002', 'boutique_lina', 1, 36, 15 * J, 20, 115, 300],
  ['51000003', 'atelier_nord', 84, 90, 12 * MIN, 1, 2073, 412],
  ['51000004', 'dressing_vide', 0, 0, 60 * J, null, 0, 0],
  ['51000005', 'sneakers_du_parc', 23, 41, 50 * MIN, 3, 208, 96],
  ['51000006', 'cave_a_jeans', 0, 47, 18 * J, 74, 51, 22],
  ['51000007', 'petit_vestiaire_de_camille_et_jo', 6, 9, 2 * J, 9, 54, 31],
  ['51000008', 'retro_sport', 0, 68, 43 * J, 52, 125, 18],
  ['51000009', 'marche_aux_puces', 2, 4, 5 * J, 28, 39, 40],
  ['51000010', 'collection_archive', 0, 3, 30 * J, 61, 3, 1],
  ['51000011', 'studio_rivoli', 11, 20, 7 * H, 6, 86, 57],
];
const ACTIF = '51000003';
const ANNONCES_VRAIES = Object.fromEntries(C11.map((c) => [c[0], c[2]]));
const SOMMEIL = ['51000001', '51000004', '51000006', '51000008', '51000010'];
let M;

function semer(sc) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(main$|presence_|cmd_|harvest_|ext_appareil_)/.test(r.id));
  const app = M.st.tables.app_data;
  const pose = (id, data) => app.push({ id, owner: U.id, updated_at: iso(t), data });
  M.st.tables.vinted_accounts = C11.map(([u, login]) => ({ vinted_user_id: u, login, domain: 'www.vinted.fr', owner: U.id }));
  C11.forEach(([u, , nl, vendues, age, jv, nv, conv], k) => {
    const cap = iso(t - age), it = (i, ferme) => ({ id: 60000000 + k * 10000 + i, title: 'Article ' + i, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: ferme, is_hidden: false, is_draft: false, is_reserved: false, ...(ferme ? { item_closing_action: 'sold' } : {}) });
    const items = [...Array.from({ length: nl }, (_, i) => it(i, false)), ...Array.from({ length: vendues }, (_, i) => it(5000 + i, true))];
    pose(`harvest_${u}_listings`, { uid: u, type: 'listings', nItems: items.length, capturedAt: cap, payload: { code: 0, pagination: {}, items } });
    const o = (i) => ({ transaction_id: 80000000 + k * 10000 + i, title: 'Article vendu ' + i, status: 'Commande finalisée', transaction_user_status: 'completed', price: { amount: '40.0', currency_code: 'EUR' }, date: iso(t - (jv + i) * J), conversation_id: 70000000 + k * 10000 + i });
    pose(`harvest_${u}_orders_sold`, { uid: u, type: 'orders_sold', nItems: nv, capturedAt: iso(t - age - 4 * MIN), payload: { my_orders: jv == null ? [] : Array.from({ length: Math.min(nv, 6) }, (_, i) => o(i)) } });
    pose(`harvest_${u}_inbox`, { uid: u, type: 'inbox', nItems: conv, capturedAt: iso(t - age - 6 * MIN), payload: { conversations: [], pagination: {} } });
    pose(`harvest_${u}_orders_purchased`, { uid: u, type: 'orders', nItems: 0, capturedAt: iso(t - age - 3 * H), payload: { orders: [] } });
    if (k % 2 === 1) pose(`harvest_${u}_feedbacks`, { uid: u, type: 'feedbacks', nItems: 4, capturedAt: iso(t - age - J), payload: {} });
    pose(`harvest_${u}_notifications`, { uid: u, type: 'notifications', nItems: 9, capturedAt: cap, payload: {} });
  });
  if (sc === 'jamais') return;
  const allume = ['marche', 'retard', 'navigateurs', 'arret'].includes(sc), vu = allume ? t : t - 6 * H;
  const presence = (id, nav, systeme, ver, atMs, comptes, plus = {}) => pose('presence_' + id, { v: 1, at: iso(atMs), atMs, ver, code: ver, appareil: { paquet: 'zip', nav, systeme }, comptes, retenues: [], enCours: '', rt: 'joint', lus: {},
    relecture: { v: 1, s: Object.fromEntries(C11.map((c) => ['vinted:' + c[0], c[0] === ACTIF ? { lu: atMs - 12 * MIN, prochain: atMs + 9 * MIN, code: '', jusqua: 0 } : { lu: 0, prochain: 0, code: 'autre-compte', jusqua: 0 }])), g: { vinted: { code: '', at: atMs } } }, ...plus });
  const CMD = 'cmd_dist_' + 'abcd1234ef01';
  presence(APP, 'chrome', 'mac', sc === 'retard' ? '5.700.0' : VER, vu, [{ site: 'vinted', id: ACTIF, nom: 'atelier_nord' }], sc === 'marche' ? { enCours: CMD } : {});
  if (sc === 'eteint') ['5.700.3', '5.700.2', '5.700.1', '5.700.0', '5.699.0'].forEach((v, i) => presence('feedfeedfeed000' + i, 'chrome', 'mac', v, t - (30 + i) * H, [{ site: 'vinted', id: ACTIF, nom: 'atelier_nord' }]));   // cinq dossiers d'avant
  if (sc === 'navigateurs') presence(APP2, 'opera', 'windows', VER, t - 27 * H, [{ site: 'vinted', id: '51000005', nom: 'sneakers_du_parc' }]);
  if (sc === 'marche') pose(CMD, { v: 1, etat: 'pris', geste: 'republier', site: 'vinted', compte: ACTIF, demandeLe: t - 2 * MIN, prisLe: t - MIN, expire: t + 20 * H });
  if (sc === 'eteint') [['republier', 1], ['republier', 2], ['prix', 3], ['repondre', 4]].forEach(([geste, n]) => pose('cmd_dist_' + 'gardee000' + n, { v: 1, etat: 'attente', geste, site: 'vinted', compte: ACTIF, demandeLe: t - n * H, expire: t + (24 - n) * H }));
}
const tenir = (sc) => { if (!['marche', 'retard', 'navigateurs', 'arret'].includes(sc)) return; const r = (M.st.tables.app_data || []).find((x) => x.id === 'presence_' + APP); if (r) { r.data.atMs = Date.now(); r.data.at = new Date().toISOString(); } };
// Le pont de l'extension de CE navigateur (la forme de tableau-comptes.cjs). `autre` : elle est sous un AUTRE compte VRM.
const AUTRE = { id: 'cccccccc-0000-4000-8000-000000000003', mail: 'autre-personne@exemple.test' };
const pont = (sc) => (sc === 'autre' ? { ok: true, version: VER, code: VER, codeVersion: VER, ext: 'banc', vrm: { connecte: true, user_id: AUTRE.id, email: AUTRE.mail }, vinted: { uid: ACTIF, login: 'atelier_nord' }, ici: { appareil: APP } } : null);

async function contexte(nav, sc, { mobile }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const s = M.ouvrir(M.USERS.get(U.email));
  await ctx.addInitScript(({ s, uid, etat, arret, clair }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { for (const [k, v] of [['schema_cloisonne', '1'], ['vrm_ext_separee_' + uid, '1'], ['vrm_visite_vue', '1'], ['vrm_visite_bulles_vue', '1'], ['vinted_dark', clair ? 'false' : 'true'], ['vrm_apparence', JSON.stringify(clair ? 'clair' : 'sombre')]]) localStorage.setItem(k, v);
      if (arret) localStorage.setItem('vinted_discretion', JSON.stringify({ tout: { on: true, at: Date.now() - 3600000 } }));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } } catch (_) {}
    if (!etat) return;
    window.addEventListener('message', (e) => { const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return;
      if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: etat.version, id: etat.ext }, '*');
      else if (d.__vmr === 'etat' && d.reqId) window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat }, '*');
      else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: null }, '*'); });
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, etat: pont(sc), arret: sc === 'arret', clair: process.env.CLAIR === '1' });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (_) {} };
const attendreQue = async (pg, sc, f, a, ms = 45000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { tenir(sc); const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(400); } return null; };
const defile = (pg, y) => pg.evaluate((y) => { const f = document.querySelector('[data-voyant-feuille]'); const s = [f, ...f.querySelectorAll('*')].find((x) => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY)); if (s) s.scrollTop = y; return s ? { h: s.scrollHeight, v: s.clientHeight } : { h: f.scrollHeight, v: f.clientHeight }; }, y);

// Ce que la feuille montre, lu sur elle (avant comme après la refonte).
const lire = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-voyant-feuille]'); if (!f) return null;
  const vis = (x) => x.getClientRects().length > 0;
  const L = [...f.querySelectorAll('[data-voyant-ligne]')].filter(vis).map((x) => { const r = x.getBoundingClientRect(); return { k: x.getAttribute('data-voyant-ligne').replace('vinted:', ''), h: Math.round(r.height), y: Math.round(r.top), t: x.innerText.replace(/\s+/g, ' ').trim() }; });
  const g = [...f.querySelectorAll('[data-voyant-geste]')].filter(vis)[0];
  const s = f.querySelector('[data-fv-situation]');
  return { L, sit: s && s.getAttribute('data-fv-situation'), sitT: s && s.innerText.replace(/\s+/g, ' ').trim(), geste: g && g.getAttribute('data-voyant-geste'), gesteY: g ? Math.round(g.getBoundingClientRect().bottom) : null,
    tuiles: [...f.querySelectorAll('[data-voyant-tuile]')].filter(vis).map((x) => x.getAttribute('data-voyant-tuile') + ':' + x.getAttribute('data-voyant-ok')), gardes: (f.querySelector('[data-fv-gardes]') || { getAttribute: () => null }).getAttribute('data-fv-gardes'),
    gardesT: ((f.querySelector('[data-fv-gardes]') || {}).innerText || '').replace(/\s+/g, ' '), texte: f.innerText, replies: f.querySelector('[data-rc-replies]') && f.querySelector('[data-rc-replies]').getAttribute('data-rc-replies'),
    navs: (f.querySelector('[data-fv-navigateurs]') || { getAttribute: () => null }).getAttribute('data-fv-navigateurs'), large: document.documentElement.scrollWidth - innerWidth };
});

// Le monde et le navigateur, partagés avec voyant-gestes.cjs.
async function ouvrirMonde() {
  if (!pw || !fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ Playwright ou build absent (${DIST0})`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  await M.ecouter();
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  return { M, nav, fermer: async () => { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} } };
}

const ATTENDU = { eteint: ['eteint', 'ordinateur'], marche: ['marche', null], autre: ['autre-vrm', 'brancher'], retard: ['retard', 'maj'], jamais: ['jamais', null], arret: ['arret', 'reprendre'], navigateurs: ['marche', null] };
const FORMES = (process.env.FORMES || '390,1440').split(','), SCEN = (process.env.SCENARIOS || Object.keys(ATTENDU).join(',')).split(',');
if (require.main !== module) module.exports = { fs, path, C11, ACTIF, AUTRE, APP, VER, U, CAPT, semer, contexte, attendreQue, photo, defile, attendre, ouvrirMonde };
else (async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST0, 'index.html'))) { console.log(`❌ pas de build dans ${DIST0}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST0, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  try {
    for (const forme of FORMES) for (const sc of SCEN) {
      const mobile = forme === '390', nom = `${sc}-${forme}`;
      console.log(`\n── ${nom}`);
      semer(sc);
      const ctx = await contexte(nav, sc, { mobile }), pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, sc, () => { const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length); return b && String(b.getAttribute('data-voyant-comptes') || '').split(',').length >= 11 && b.getAttribute('data-voyant') !== 'passu' ? true : null; });
      await attendre(sc === 'autre' ? 3000 : 1200);
      const phrase = await pg.evaluate(() => { const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length); if (b) b.click(); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; });
      await attendreQue(pg, sc, () => { const f = document.querySelector('[data-voyant-feuille]'); return f && f.getAttribute('data-fv-pret') !== '0' && f.querySelectorAll('[data-voyant-ligne]').length ? true : null; }, undefined, 20000);
      await attendre(900);
      const v = await lire(pg), haut = await defile(pg, 0);
      await photo(pg, nom);
      console.log(`   hauteur ${haut.h} px (${(haut.h / haut.v).toFixed(1)} écrans) · ${v ? v.L.length : 0} comptes visibles · ${v ? v.tuiles.length : 0} gestes dessinés · geste utile à ${v && v.gesteY} px`);
      if (!v) { dit(false, 'la feuille s’ouvre'); await ctx.close(); continue; }
      const [sit, geste] = ATTENDU[sc];
      dit(v.sit === sit && !!v.sitT, `F1 la situation : « ${v.sitT || '—'} »`, JSON.stringify([v.sit, sit]));
      const g = sc === 'jamais' ? (['installer', 'ordinateur'].includes(v.geste) ? v.geste : '?') : geste;
      if (g) dit(v.geste === g && v.gesteY <= (mobile ? 420 : 520), `F1 SON geste (${g}) en tête`, JSON.stringify([v.geste, v.gesteY]));
      dit(v.L.length > 0 && v.L.every((x) => x.h >= 56 && x.h <= 60), 'F2 une rangée de 56 px par compte', JSON.stringify(v.L.map((x) => x.h)));
      const ordre = v.L.map((x) => x.k), voulu = ['51000003', '51000005', '51000011', '51000007', '51000009', '51000002'];
      dit(JSON.stringify(ordre) === JSON.stringify(voulu) && v.replies === '5', 'F3 le plus actif d’abord, cinq comptes en sommeil repliés', JSON.stringify([ordre, v.replies]));
      dit(v.L.length > 0 && v.L.every((x) => new RegExp(`(^|\\D)${ANNONCES_VRAIES[x.k]} annonces?($|\\D)`).test(x.t)), 'F4 le nombre d’annonces : en ligne, jamais les vendues', JSON.stringify(v.L.map((x) => x.t)));
      dit(v.tuiles.length === 6 && new Set(v.tuiles).size === 6, 'F6 les six gestes, dits une fois', v.tuiles.length);
      if (sc === 'marche') dit(/1 action en cours/.test(v.sitT || '') && v.tuiles.includes('republier:oui'), 'F1 « 1 action en cours », Republier possible', v.sitT);
      if (sc === 'eteint') dit(v.gardes === '4' && /Republier × 2/.test(v.gardesT) && /aujourd’hui à|hier à/.test(v.sitT) && /Chrome \(Mac\)/.test(v.sitT), 'F7 quatre gestes gardés dits une fois ; vue à quelle heure, sur quoi', v.gardesT + ' | ' + v.sitT);
      if (sc === 'navigateurs') dit(v.navs === '2' && /Opera \(Windows\)/.test(v.texte), 'F1 ses deux navigateurs, une fois', v.navs);
      if (sc === 'eteint') {
        const nv = () => pg.evaluate(() => { const g = document.querySelector('[data-fv-navigateurs]'); return g && [g.querySelectorAll('[data-fv-nav]').length, g.getAttribute('data-fv-nav-anciens'), /atelier_nord/.test(g.innerText)]; });
        const n1 = await nv(); await pg.evaluate(() => { const x = document.querySelector('[data-fv-nav-deplier]'), b = x && (x.matches('button') ? x : x.querySelector('button') || x); if (b) b.click(); }); await attendre(300); const n2 = await nv();
        dit(JSON.stringify([n1, n2]) === '[[1,"5",true],[6,"5",true]]', 'F11 six installations du même Chrome : un navigateur, cinq repliées, toutes au toucher', JSON.stringify([n1, n2]));
      }
      if (sc === 'marche') dit(await pg.evaluate(() => { const o = document.querySelector('[data-fv-ouverts]'); return !!o && o.getAttribute('data-fv-ouverts') === '1' && /atelier_nord/.test(o.innerText); }), 'F12 en marche : le compte ouvert est nommé en tête');
      if (sc === 'autre') { const page = await pg.evaluate(() => document.body.innerText); dit(!page.includes(AUTRE.mail) && !page.includes(AUTRE.id) && /autre compte VRM/.test(v.sitT || '') && (mobile || /autre compte VRM/i.test(phrase)), 'F10 l’autre compte VRM : dit, jamais nommé', phrase); }
      const phrases = v.texte.split('\n').map((x) => x.trim()).filter((x) => x.length > 24), rep = phrases.filter((x, i) => phrases.indexOf(x) !== i);
      dit(!rep.length, 'F8 aucune phrase longue répétée', JSON.stringify([...new Set(rep)].slice(0, 3)));
      dit(v.large <= 0, 'rien ne déborde', v.large);
      dit(await pg.evaluate(() => [...document.querySelectorAll('.is-tuiles [data-voyant-tuile]')].every((x) => { const t = [...x.childNodes].find((n) => n.nodeType === 3), r = document.createRange(); r.selectNodeContents(t); return r.getClientRects().length === 1; })), 'F13 aucun geste coupé en deux lignes');
      // F5 · le détail : boutique_lina, chaque nombre et chaque date d'avant (37 lignes lues dont 1 en ligne, 115 ventes, 300 conversations…).
      await pg.evaluate(() => { const x = document.querySelector('[data-voyant-ligne="vinted:51000002"]'); const b = x && (x.matches('button,[role="button"]') ? x : x.querySelector('button,[role="button"]')); if (b) b.click(); });
      await attendre(500);
      const d = await pg.evaluate(() => { const x = document.querySelector('[data-rc-detail="vinted:51000002"]'); if (!x) return null; x.scrollIntoView({ block: 'center' }); return { f: Object.fromEntries([...x.querySelectorAll('[data-rc-fait]')].map((r) => [r.getAttribute('data-rc-fait'), r.innerText.replace(/\s+/g, ' ').trim()])), t: x.innerText.replace(/\s+/g, ' '), ouvrir: !!x.querySelector('[data-rc-ouvrir]') }; });
      await attendre(300);
      if (['eteint', 'marche'].includes(sc)) await photo(pg, nom + '-detail');
      dit(!!d && d.ouvrir && /37.*15 j/.test(d.f.annonces || '') && /115.*15 j/.test(d.f.ventes || '') && /300.*15 j/.test(d.f.messages || '') && /il y a/.test(d.f.achats || '') && /il y a/.test(d.f.avis || '') && /il y a/.test(d.f.notifications || '') && /le \d+ \S+ \d+ h \d+/.test(d.t), 'F5 le détail : tous les nombres, toutes les dates, « Ouvrir ce compte »', JSON.stringify(d));
      // F9 · la liste ne change plus de place : mêmes positions 3 s plus tard (détail refermé).
      await pg.evaluate(() => { const x = document.querySelector('[data-voyant-ligne="vinted:51000002"]'); const b = x && x.querySelector('[aria-expanded="true"]'); if (b) b.click(); else if (x && x.getAttribute('aria-expanded') === 'true') x.click(); });
      await defile(pg, 0); await attendre(400);
      const p1 = await lire(pg); tenir(sc); await attendre(3000); const p2 = await lire(pg);
      dit(JSON.stringify(p1.L.map((x) => [x.k, x.y])) === JSON.stringify(p2.L.map((x) => [x.k, x.y])), 'F9 rien ne bouge une fois posé');
      await pg.evaluate(() => { const x = document.querySelector('[data-rc-deplier]'); const b = x && (x.matches('button') ? x : x.querySelector('button,[role="button"]') || x); if (b) b.click(); });
      await attendre(500); const p3 = await lire(pg);
      dit(p3.L.length === 11 && SOMMEIL.every((u) => p3.L.some((x) => x.k === u)), 'F3 replié, jamais perdu : les onze comptes au toucher', p3.L.length);
      await defile(pg, 99999); await attendre(400);
      if (['eteint', 'marche', 'navigateurs'].includes(sc)) await photo(pg, nom + '-bas');
      dit(!erreurs.length, 'aucune erreur', erreurs[0]);
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
