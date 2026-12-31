#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES PARTOUT » (23 déc. — Julien : « les messages apparaissent que dans Ma journée, sinon ils apparaissent pas…
//  un onglet qui reste tout le temps en haut, avec les messages »). La vraie app (dist/), le faux Supabase, la base inventée
//  de messages-parfaits (deux conversations à répondre).
//  ⚠️⚠️ 31 déc. (v19) — Julien : « enlève le logo avec les messages en haut, ça n'a rien à voir ici, on a déjà nos messages dans
//  chaque plateforme ». Remplace la règle du 23 déc. (le rond Messages dans chaque tête) :
//    · P1 aucun rond Messages en tête, nulle part, 390 et 1512 ; aucun rond de la tête hors de l'écran ;
//    · P2 390 : du niveau 1, Messages est à DEUX touchers (l'onglet du site, puis Messages) ; dans l'espace, à un ;
//    · P3 l'onglet Messages du site porte le nombre À LIRE — le MÊME que la vue « Non lues » de l'écran ;
//    · P4 1512 : « Messages » est une ligne du site dans la colonne, visible, un clic l'ouvre, le même nombre ;
//    · P5 la liste ne dit jamais « pas encore lu » : une offre, une étape de commande, un message, sinon l'article ; les vues sont
//      Toutes · À répondre · Non lues ;
//    · P6 une notification touchée ouvre SA conversation : app fermée (adresse), app rechargée (adresse rangée par le service worker),
//      app déjà ouverte sur une autre vue, conversation au-delà des 60 premières ; une conversation pas lue ⇒ on le dit, avec le geste.
//  ROUGE sur le code d'avant (rond présent, phrase, 61e conversation introuvable).
//    npm run build && BANC_CAPTURE=/tmp/x node scripts/bancs/messages-partout.cjs [--forme 390-clair]
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4867;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
// (2 déc.) « à jour » = la version que l'app attend, lue dans src/App.jsx (un numéro figé vieillissait à chaque extension :
// 5.463.0 était devenue « différente » et rougissait tout le cas « à jour »).
const EXT_ATTENDUE = (/const EXT_ATTENDUE = '([0-9.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8')) || [])[1];
if (!EXT_ATTENDUE) { console.log('❌ EXT_ATTENDUE introuvable dans src/App.jsx'); process.exit(1); }
// La version qui sait `photomessage` : celle de la table EXT_CAPACITES du BUILD servi (BANC_VERSION_PHOTO pour la forcer) ;
// « avant » : une version à jour de tout le reste mais sous ce seuil (la dernière servie sans la photo, 5.783.0).
const capPhoto = (() => { try { const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8'); return (/photomessage: '([0-9.]+)'/.exec(app) || [])[1] || ''; } catch (_) { return ''; } })();
const VERSION_PHOTO = process.env.BANC_VERSION_PHOTO || capPhoto || '5.784.0';
const VERSION_AVANT = process.env.BANC_VERSION_AVANT || '5.783.0';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mpartout-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002';
const C1 = '7300001', C2 = '7300002', C3 = '7300003', CB = '7300101', C4 = '7300004', C5 = '7300005', C6 = '7300006', UU = '0b7c1f9e-0000-7a2b-9c3d-000000000001', LOIN = '7400070', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
const AV = (n) => `https://images1.vinted.net/t/av-${n}/f800/profil.jpeg?s=banc`;
const NUMEROS = { [String(ITEM1)]: { numero: '124', min: '80', buyPrice: '40' } };
let M;

function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|harvest_|ext_appareil_|lbc_)/.test(r.id));
  M.st.tables.vinted_accounts = [{ vinted_user_id: A, login: 'boutique_a', domain: 'www.vinted.fr', owner: U.id }, { vinted_user_id: B, login: 'atelier_b', domain: 'www.vinted.fr', owner: U.id }];
  const inbox = (u, convs) => app.push({ id: `harvest_${u}_inbox`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'inbox', domain: 'www.vinted.fr', nItems: convs.length, capturedAt: iso(t - 60000), payload: { conversations: convs, pagination: {} } } });
  inbox(A, [
    { id: Number(C1), unread: true, updated_at: iso(t - 4 * 60000), description: 'Elle taille grand ? Je fais du 42', opposite_user: { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, item_photos: [] },
    { id: Number(C2), unread: false, updated_at: iso(t - 50 * 60000), description: 'Merci, bien reçu !', opposite_user: { id: 5002, login: 'marc_92', photo: { url: 'https://static.vinted.com/assets/no-photo/user-clothing/system-photo/default.png', width: 100, height: 100, thumbnails: [] } }, item_photos: [] },
    { id: Number(C4), unread: false, updated_at: iso(t - 20 * 60000), opposite_user: { id: 5010, login: 'ines_v' }, item_photos: [] },
    { id: Number(C5), unread: false, updated_at: iso(t - 30 * 60000), opposite_user: { id: 5011, login: 'paul_r' }, item_photos: [] },
    { id: UU, uuid: UU, unread: false, updated_at: iso(t - 35 * 60000), titre: 'Sac bandoulière marron', dm: { dt: 'offer_request_message', der: 5012, dp: '22.0', dst: 30 }, opposite_user: { id: 5012, login: 'mia_store' }, item_photos: [] },
    { id: Number(C6), unread: false, updated_at: iso(t - 40 * 60000), opposite_user: { id: 5013, login: 'nora_p' }, item_photos: [] },
    { id: Number(C3), unread: false, updated_at: iso(t - 300 * 60000), description: 'Vous faites un prix pour deux ?', opposite_user: { id: 5003, login: 'zoe.k' }, item_photos: [] },
  ]);
  inbox(B, [{ id: Number(CB), unread: true, updated_at: iso(t - 2 * 60000), description: 'Toujours dispo ?', opposite_user: { id: 5004, login: 'hugo_sneak', photo: { url: AV('hugo') } }, item_photos: [] }, ...Array.from({ length: 75 }, (_, k) => ({ id: 7400000 + k, unread: false, updated_at: iso(t - (600 + k * 30) * 60000), description: 'Article ancien ' + (k + 1), opposite_user: { id: 6000 + k, login: 'client_' + (k + 1) }, item_photos: [] }))]);
  const fil = (u, conv, opp, messages, tx, item) => app.push({ id: `harvest_${u}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'conv', capturedAt: iso(t - 60000),
    payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: opp, transaction: tx ? { id: Number(tx), item_id: item } : null, messages } } } });
  fil(A, C1, { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, [
    { entity_type: 'message', created_at_ts: ts(30), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
    { entity_type: 'message', created_at_ts: ts(26), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponible.', user_id: Number(A) } },
    { entity_type: 'offer_request_message', created_at_ts: ts(5), entity: { offer_request_id: Number(OID1), transaction_id: Number(TX1), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
    { entity_type: 'message', created_at_ts: ts(4), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
  ], TX1, ITEM1);
  fil(A, C4, { id: 5010, login: 'ines_v' }, [{ entity_type: 'offer_request_message', created_at_ts: ts(20), entity: { offer_request_id: 991, transaction_id: 881, status: 20, price: { amount: '38.0', currency_code: 'EUR' }, user_id: 5010, status_title: 'Acceptée' } }]);
  fil(A, C5, { id: 5011, login: 'paul_r' }, [{ entity_type: 'action_message', created_at_ts: ts(30), entity: { title: 'Commande expédiée' } }]);
  fil(A, C2, { id: 5002, login: 'marc_92' }, [{ entity_type: 'message', created_at_ts: ts(50), entity: { id: 4, body: 'Merci, bien reçu !', user_id: 5002 } }]);
  fil(A, C3, { id: 5003, login: 'zoe.k' }, [{ entity_type: 'message', created_at_ts: ts(300), entity: { id: 5, body: 'Vous faites un prix pour deux ?', user_id: 5003 } }]);
  fil(B, CB, { id: 5004, login: 'hugo_sneak', photo: { url: AV('hugo') } }, [{ entity_type: 'message', created_at_ts: ts(2), entity: { id: 6, body: 'Toujours dispo ?', user_id: 5004 } }]);
  const item = (id, title, prix) => ({ id: Number(id), title, size: '42', price: { amount: String(prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + id + '/f800/photo.jpeg' }, photos: [1, 2, 3].map((k) => ({ id: k, url: 'https://images1.vinted.net/t/' + id + '-' + k + '/f800/photo.jpeg', full_size_url: 'https://images1.vinted.net/t/' + id + '-' + k + '/f800/photo.jpeg' })) });
  for (const u of [A, B]) app.push({ id: `harvest_${u}_listings`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'listings', nItems: 1, capturedAt: iso(t - 2 * 60000), payload: { code: 0, pagination: {}, items: u === A ? [item(ITEM1, 'Nike P-6000 noire', 85)] : [item(91020002, 'Adidas Samba blanche', 60)] } } });
  // Leboncoin : un fil (scalaires `meta->>`), son compte nommé.
  app.push({ id: 'lbc_fil_lbc-conv-1', owner: U.id, updated_at: iso(t), data: { n: 2, dernierAt: iso(t - 90 * 60000), apercu: 'Bonjour, encore disponible ?', dernierDeMoi: false, compte: 'lbc-account:7771', messages: [{ t: 'Bonjour, encore disponible ?', at: iso(t - 90 * 60000), deMoi: false }] } });
  app.push({ id: 'lbc_messages', owner: U.id, updated_at: iso(t), data: { comptes: { 7771: { name: 'Julie (Leboncoin)' } } } });
}
const commandes = () => (M.st.tables.app_data || []).filter((r) => /^cmd_dist_/.test(r.id)).map((r) => r.data || {});

// La fausse extension : `ping` ⇒ ready, `etat` ⇒ son état (compte de l'onglet), `exec GET` d'une conversation ⇒ la conversation
// (600 ms : l'aller-retour à vinted.fr), toute écriture refusée (l'app n'en envoie aucune : elle dépose des commandes).
const PONT = ({ version, uid, login, convs }) => {
  window.__pont = { exec: [], etats: 0 };
  if (!version) return;
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') { window.__pont.etats++; post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: uid ? { uid, login } : null, cmds: {} } }); }
    if (d.__vmr === 'exec') {
      window.__pont.exec.push(d.method + ' ' + d.endpoint);
      const m = /^\/api\/v2\/conversations\/(\d+)$/.exec(String(d.endpoint || ''));
      const c = d.method === 'GET' && m ? convs[m[1]] : null;
      setTimeout(() => post(c ? { __vmr: 'result', reqId: d.reqId, ok: true, status: 200, data: { conversation: c } } : { __vmr: 'result', reqId: d.reqId, ok: false, status: 0, data: null }), 600);
    }
  });
  post({ __vmr: 'ready', version });
};
// Les temps, mesurés DANS la page depuis le début de la navigation.
const TEMPS = () => {
  window.__t = {};
  const voir = () => {
    const t = Math.round(performance.now()), T = window.__t;
    if (T.copie == null && document.querySelector('[data-copie-ecran="messages"]')) T.copie = t;
    if (T.liste == null && document.querySelector('[data-fils-tous] button[data-fil]')) T.liste = t;
    if (T.clic != null && T.apercu == null && document.querySelector('.vrm-chat-panel [data-fil-apercu], .vrm-chat-panel .vrm-bulle')) T.apercu = t;
    if (T.clic != null && T.bulle == null && document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle')) T.bulle = t;
  };
  new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true });
};

async function contexte(nav, { mobile, sombre, ext }) {
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: Number(process.env.BANC_LARGEUR) || 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
    mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  // Les photos de profil : deux images de couleur (la photo de Léa, celle d'Hugo) ; le reste, le gris du monde.
  await ctx.route(/images1\.vinted\.net\/t\/av-/, (r) => { const lea = /av-lea/.test(r.request().url());
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${lea ? '#7FA7C9' : '#9DBF8E'}"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/><rect x="18" y="62" width="60" height="34" rx="17" fill="#fff" opacity=".85"/></svg>` }); });
  const s = M.ouvrir(M.USERS.get(U.email));
  const convs = {};
  for (const r of M.st.tables.app_data) { const m = /^harvest_(\d+)_conv_(\d+)$/.exec(r.id); if (m) convs[m[2]] = r.data.payload.conversation; }
  await ctx.addInitScript(({ s, uid, sombre, numeros }) => {
    if (location.origin !== 'https://vrm.center') return;
    try { localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_ext_separee_' + uid, '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
      if (!localStorage.getItem('__banc_pose')) { localStorage.setItem('__banc_pose', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(numeros)); } } catch (_) {}
  }, { s: { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: Date.now() + 3600e3, user: s.user }, uid: U.id, sombre, numeros: NUMEROS });
  await ctx.addInitScript(TEMPS);
  const V = { photo: { version: VERSION_PHOTO, uid: A, login: 'boutique_a' }, ancienne: { version: VERSION_AVANT, uid: A, login: 'boutique_a' } }[ext];
  await ctx.addInitScript(PONT, { ...V, convs });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };

async function ouvrirFil(pg, conv) {
  await pg.evaluate((c) => { window.__t.clic = Math.round(performance.now()); window.__t.apercu = null; window.__t.bulle = null; const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}

const ECRANS = process.env.BANC_ECRANS ? process.env.BANC_ECRANS.split(',') : ['journee', 'argent', 'garage', 'ventes', 'achats'];
const lireTete = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const ronds = [...document.querySelectorAll('[data-n-tete] button, [data-tete-native] button')].filter(vis).filter((b) => b.getBoundingClientRect().top < 140);
  return { rond: [...document.querySelectorAll('[data-n-coque-messages]')].some(vis), dehors: ronds.filter((b) => { const q = b.getBoundingClientRect(); return q.right > window.innerWidth + 0.5 || q.left < -0.5; }).length, nRonds: ronds.length };
};
const nombre = (sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); return e ? Number(e.getAttribute('data-n')) : 0; };
const lireListe = () => ({ vues: [...document.querySelectorAll('[data-msg-vue]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-msg-vue')),
  lignes: Object.fromEntries([...document.querySelectorAll('[data-fils-tous] button[data-fil]')].map((b) => { const a = b.querySelector('[data-fil-apercu]'); return [b.getAttribute('data-fil').split(':').pop(), { t: a ? a.textContent.trim() : '', e: a ? a.getAttribute('data-fil-apercu') : '', nl: b.getAttribute('data-nonlu') === '1' }]; })) });
const ouverte = (conv) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + conv)); return !!(b && b.classList.contains('is-current') && b.hasAttribute('data-cible-notif')) || null; };
const pourquoi = (conv) => { const L = [...document.querySelectorAll('button[data-fil]')].filter((x) => x.getAttribute('data-fil').endsWith(':' + conv)).map((b) => ({ copie: !!b.closest('[data-copie-ecran]'), vu: b.getClientRects().length > 0, courant: b.classList.contains('is-current'), marque: b.hasAttribute('data-cible-notif'), cible: b.getAttribute('data-cible') }));
  return JSON.stringify({ L, ouvert: !!document.querySelector('[data-fils-espace][data-fil-ouvert]'), absente: (document.querySelector('[data-cible-absente]') || { textContent: '' }).textContent, url: location.search, fils: (document.querySelector('[data-fils-tous]') || { getAttribute: () => '' }).getAttribute('data-fils-tous'), panneau: (document.querySelector('.vrm-chat-column') || { innerText: '' }).innerText.slice(0, 80) }); };
(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    const FORME = (() => { const i = process.argv.indexOf('--forme'); return i > 0 ? process.argv[i + 1] : ''; })();
    const formes = [[true, false], [true, true], [false, false], [false, true]].filter(([m, s]) => !FORME || FORME === `${m ? '390' : '1512'}-${s ? 'sombre' : 'clair'}`);
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, ext: 'photo' }); const pg = await ctx.newPage(); pg.setDefaultTimeout(90000); pg.setDefaultNavigationTimeout(120000);   // machine chargée : lent n'est pas rouge
      pg.on('crash', () => { console.log('❌ la page du navigateur est tombée (mémoire de la machine) : rien n’est conclu'); process.exit(3); });
      const lireA = pg.evaluate.bind(pg); pg.evaluate = (f, a) => Promise.race([lireA(f, a), attendre(60000).then(() => { throw new Error('page muette 60 s'); })]);
      const allerA = pg.goto.bind(pg); pg.goto = (u, o) => allerA(u, o).catch((e) => { dit(false, `${nom} : ${u} ne s’ouvre pas`, String(e).slice(0, 120)); });
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      const nombres = [];
      for (const ecran of ECRANS) {
        await pg.goto(`https://vrm.center/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, (m) => document.querySelector(m ? '[data-n-onglets]' : '[data-rail-natif] [data-nav-entree]') ? true : null, mobile, 25000);
        const N = await attendreQue(pg, (f) => { const n = (new Function('s', 'return (' + f + ')(s)'))('[data-nav-nouveaux="vinted"], [data-nav-nouveaux="vinted:messages"]'); return n > 0 ? n : null; }, nombre.toString(), 25000);
        const T = await pg.evaluate(lireTete);
        dit(!T.rond && T.dehors === 0 && (!mobile || T.nRonds > 0), `P1 ${nom} ${ecran} : aucun rond Messages en tête, aucun rond hors de l’écran (${T.nRonds})`, JSON.stringify(T));
        if (['journee', 'argent'].includes(ecran)) await photo(pg, `tete-${ecran}-${nom}`);
        if (mobile) {
          let touchers = 0;
          const dans = () => pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] [data-n-onglet="messages"]')].some((x) => x.getClientRects().length));
          if (!(await dans())) { await pg.click('[data-n-onglets] [data-n-onglet="vinted"]').catch(() => {}); touchers++; await attendreQue(pg, () => [...document.querySelectorAll('[data-n-onglets] [data-n-onglet="messages"]')].some((x) => x.getClientRects().length) || null, null, 15000); }
          nombres.push(await attendreQue(pg, (f) => (new Function('s', 'return (' + f + ')(s)'))('[data-nav-nouveaux="vinted:messages"]') || null, nombre.toString(), 15000));
          await pg.click('[data-n-onglets] [data-n-onglet="messages"]').catch(() => {}); touchers++;
          const ouvert = await attendreQue(pg, () => document.querySelector('[data-fils-tous] button[data-fil]') ? true : null, null, 25000);
          dit(!!ouvert && touchers <= 2, `P2 ${nom} ${ecran} : Messages en ${touchers} toucher(s)`);
        } else {
          const R = await pg.evaluate(() => { const m = document.querySelector('[data-rail-natif] [data-espace-site="vinted"][data-nav-entree="messages"]'); const r = m ? m.getBoundingClientRect() : null; return { la: !!m, visible: !!(r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight), n: Number((m && m.querySelector('[data-nav-nouveaux]') || { getAttribute: () => 0 }).getAttribute('data-n')) }; });
          nombres.push(R.n);
          dit(R.la && R.visible, `P4 ${nom} ${ecran} : « Messages » sous Vinted dans la colonne, visible`, JSON.stringify(R));
          await pg.click('[data-rail-natif] [data-espace-site="vinted"][data-nav-entree="messages"]').catch(() => {});
          dit(!!(await attendreQue(pg, () => document.querySelector('[data-fils-tous] button[data-fil]') ? true : null, null, 25000)), `P4 ${nom} ${ecran} : UN clic ouvre Messages`);
        }
      }
      await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((b) => /:7300005$/.test(b.getAttribute('data-fil'))); return x && /exp/.test(x.textContent) ? true : null; }, null, 20000);
      const L = await pg.evaluate(lireListe); const nl = Object.values(L.lignes).filter((x) => x.nl).length;
      dit(nl > 0 && nombres.length === ECRANS.length && nombres.every((n) => n === nl), `P3 ${nom} : l’onglet Messages dit partout le nombre de conversations non lues (${nl})`, JSON.stringify(nombres));
      dit(L.vues.join() === 'toutes,arepondre,nonlues', `P5 ${nom} : les vues sont Toutes · À répondre · Non lues`, L.vues.join());
      const l = L.lignes, P = [l[C4], l[C5], l[UU], l[C6]];
      dit(!Object.values(l).some((x) => /pas encore lu/i.test(x.t)) && P[0] && P[0].e === 'lu' && /38/.test(P[0].t) && P[1] && P[1].t === 'Commande expédiée' && P[2] && P[2].e === 'lu' && /22/.test(P[2].t) && P[3] && P[3].e === 'rien', `P5 ${nom} : chaque rangée dit son dernier message, une offre ou une étape comprise ; rien de su ⇒ rien d’écrit`, JSON.stringify(P));
      const haut = await pg.evaluate(() => [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].slice(0, 12).map((b) => { const n = b.querySelector('.vrm-kr-nom'); return n ? Math.round(n.getBoundingClientRect().height) : 0; }));
      dit(haut.length > 5 && haut.every((h) => h > 0 && h <= 26), `P5 ${nom} : chaque pseudo tient sur une ligne, offre comprise`, haut.join(' '));
      await photo(pg, `messages-${nom}`);
      // P6 · les notifications. (a) app fermée : l'adresse elle-même.
      const lien = (conv, compte) => `/?tab=messages&site=vinted&cible=conv&conv=${conv}${compte ? '&compte=' + compte : ''}`;
      await pg.goto('https://vrm.center' + lien(C2, A), { waitUntil: 'domcontentloaded' });
      dit(!!(await attendreQue(pg, ouverte, C2, 70000)), `P6 ${nom} : app fermée ⇒ la conversation est ouverte`, await pg.evaluate(pourquoi, C2));
      await photo(pg, `notif-${nom}`);
      // (b) l'app se recharge au retour de l'arrière-plan : le service worker a rangé l'adresse, la page repart de l'écran d'avant.
      const ranger = (u) => pg.evaluate(async (url) => { const c = await caches.open('vrm-hl-notif'); await c.put('/__vrm_notif_attente__', new Response(JSON.stringify({ url, jeton: 'j' + Math.random(), at: Date.now() }))); }, u);
      await ranger(lien(CB, B)); await pg.goto('https://vrm.center/?tab=journee', { waitUntil: 'domcontentloaded' });
      dit(!!(await attendreQue(pg, ouverte, CB, 70000)), `P6 ${nom} : app rechargée au retour ⇒ la conversation est ouverte (l’adresse rangée)`, await pg.evaluate(pourquoi, CB));
      // (c) app déjà ouverte, sur une autre vue, la conversation au-delà des 60 premières de son compte.
      await pg.goto('https://vrm.center/?tab=messages&site=vinted', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelector('[data-fils-tous] button[data-fil]') ? true : null, null, 25000);
      await pg.evaluate(() => { const b = document.querySelector('[data-msg-vue="nonlues"]'); if (b) b.click(); }); await attendre(600);
      await ranger(lien(LOIN, B)); await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      dit(!!(await attendreQue(pg, ouverte, LOIN, 45000)), `P6 ${nom} : app ouverte sur « Non lues » ⇒ la 72e conversation du compte est montrée et ouverte`, await pg.evaluate(pourquoi, LOIN));
      // (d) les offres au-dessus du prix mini : « À répondre ».
      await pg.goto('https://vrm.center/?tab=messages&site=vinted&cible=offres', { waitUntil: 'domcontentloaded' });
      dit(!!(await attendreQue(pg, () => { const b = [...document.querySelectorAll('[data-msg-vue="arepondre"]')].find((x) => x.getClientRects().length); return b && b.getAttribute('aria-checked') === 'true' ? true : null; }, null, 20000)), `P6 ${nom} : la notification des offres ouvre « À répondre »`);
      // (e) une conversation que VRM n'a pas lue.
      await pg.goto('https://vrm.center' + lien('7999999', A), { waitUntil: 'domcontentloaded' });
      const abs = await attendreQue(pg, () => { const p = document.querySelector('[data-cible-absente="conv"]'), a = p && p.querySelector('[data-cible-ouvrir-vinted]'); return a ? { h: a.getAttribute('href'), haut: Math.round(a.getBoundingClientRect().height) } : null; }, null, 70000);
      dit(!!abs && abs.h === 'https://www.vinted.fr/inbox/7999999' && abs.haut >= 44, `P6 ${nom} : conversation pas lue ⇒ on le dit, avec « Ouvrir Vinted »`, abs ? JSON.stringify(abs) : await pg.evaluate(pourquoi, '7999999'));
      await photo(pg, `notif-absente-${nom}`);
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
