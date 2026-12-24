#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES PARTOUT » (23 déc. — Julien : « les messages apparaissent que dans Ma journée, sinon ils apparaissent pas…
//  un onglet qui reste tout le temps en haut, avec les messages »). La vraie app (dist/), le faux Supabase, la base inventée
//  de messages-parfaits (deux conversations à répondre).
//    · 390 tactile : sur CHACUN des 5 écrans de la barre du bas (Aujourd'hui, Annonces, Ventes, Achats, Argent), le rond
//      Messages est dans la tête (44 px), au même endroit, avec la même pastille ; aucun rond de la tête hors de l'écran ;
//      UN toucher ouvre Messages, le retour ramène à l'écran d'avant.
//    · 1512 : « Messages » est une entrée fixe de la tête de la colonne de gauche, visible ; un clic l'ouvre.
//    ⚠️ 23 déc. (navigation « comme Boursorama », décision de Julien) : dans l'espace d'un site dont la barre porte un onglet
//      Messages (Vinted : Annonces, Ventes, Achats), le rond est RETIRÉ — l'onglet Messages le remplace : visible, ≥ 44 px, LA même
//      pastille (une source), un toucher ouvre Messages ; c'est un ONGLET : l'entrée de l'historique est remplacée (règle des
//      onglets d'un espace, src/navigation/espaces.js `entreeEspace`) et toucher l'onglet d'avant y ramène. Jamais les deux, jamais aucun.
//  Clair et sombre. ROUGE sur origin/main (le rond n'était rendu que sur Aujourd'hui) et par mutation (le rond redevenu
//  limité à `journee`).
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
const C1 = '7300001', C2 = '7300002', C3 = '7300003', CB = '7300101', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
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
    { id: Number(C3), unread: false, updated_at: iso(t - 300 * 60000), description: 'Vous faites un prix pour deux ?', opposite_user: { id: 5003, login: 'zoe.k' }, item_photos: [] },
  ]);
  inbox(B, [{ id: Number(CB), unread: true, updated_at: iso(t - 2 * 60000), description: 'Toujours dispo ?', opposite_user: { id: 5004, login: 'hugo_sneak', photo: { url: AV('hugo') } }, item_photos: [] }]);
  const fil = (u, conv, opp, messages, tx, item) => app.push({ id: `harvest_${u}_conv_${conv}`, owner: U.id, updated_at: iso(t), data: { uid: u, type: 'conv', capturedAt: iso(t - 60000),
    payload: { conversation: { id: Number(conv), allow_reply: true, opposite_user: opp, transaction: tx ? { id: Number(tx), item_id: item } : null, messages } } } });
  fil(A, C1, { id: 5001, login: 'acheteuse_lea', photo: { url: AV('lea') } }, [
    { entity_type: 'message', created_at_ts: ts(30), entity: { id: 1, body: 'Bonjour, la Nike P-6000 est toujours dispo ?', user_id: 5001 } },
    { entity_type: 'message', created_at_ts: ts(26), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponible.', user_id: Number(A) } },
    { entity_type: 'offer_request_message', created_at_ts: ts(5), entity: { offer_request_id: Number(OID1), transaction_id: Number(TX1), status: 10, current: true, price: { amount: '70.0', currency_code: 'EUR' }, user_id: 5001, status_title: 'En attente' } },
    { entity_type: 'message', created_at_ts: ts(4), entity: { id: 3, body: 'Elle taille grand ? Je fais du 42', user_id: 5001 } },
  ], TX1, ITEM1);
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
  const ctx = await nav.newContext(Object.assign({ viewport: mobile ? { width: 390, height: 844 } : { width: 1512, height: 950 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', ignoreHTTPSErrors: true, serviceWorkers: 'block', colorScheme: sombre ? 'dark' : 'light' },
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

const ECRANS = ['journee', 'annonces', 'ventes', 'achats', 'argent'];
const lireTete = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const m = [...document.querySelectorAll('[data-n-coque-messages]')].filter(vis)[0];
  const ronds = [...document.querySelectorAll('.n-tete button, [class*="n-tete"] button')].filter(vis).filter((b) => b.getBoundingClientRect().top < 140);
  const r = m ? m.getBoundingClientRect() : null;
  const p = m ? m.querySelector('.n-coin-pastille') : null;
  return { m: !!m, x: r ? Math.round(r.right) : null, y: r ? Math.round(r.top) : null, w: r ? Math.round(r.width) : 0, pastille: p ? p.textContent.trim() : '', dehors: ronds.filter((b) => { const q = b.getBoundingClientRect(); return q.right > window.innerWidth + 0.5 || q.left < -0.5; }).length, nRonds: ronds.length };
};
const lireRail = () => {
  const e = [...document.querySelectorAll('[data-rail-natif] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree'));
  const m = document.querySelector('[data-rail-natif] [data-nav-entree="messages"]');
  const r = m ? m.getBoundingClientRect() : null;
  return { i: e.indexOf('messages'), top: r ? Math.round(r.top) : null, visible: !!(r && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight), texte: m ? m.textContent.replace(/\s+/g, ' ').trim() : '' };
};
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
      const ctx = await contexte(nav, { mobile, sombre, ext: 'photo' }); const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      const places = [], pastilles = [];
      for (const ecran of ECRANS) {
        await pg.goto(`https://vrm.center/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
        if (mobile) {
          await attendreQue(pg, () => document.querySelector('[data-n-onglets]') ? true : null, null, 25000);
          const O = await attendreQue(pg, () => { const o = [...document.querySelectorAll('[data-n-onglets] [data-n-onglet="messages"]')].find((x) => x.getClientRects().length);
            if (!o) return null; const p = o.querySelector('.n-onglet-pastille'); const r = o.getBoundingClientRect(); return p ? { w: Math.round(r.width), h: Math.round(r.height), pastille: p.textContent.trim() } : null; }, null, 6000);
          if (O) {
            const rond = await pg.evaluate(() => [...document.querySelectorAll('[data-n-coque-messages]')].some((x) => x.getClientRects().length));
            pastilles.push(O.pastille);
            dit(!rond && O.h >= 44 && O.w >= 44, `${nom} ${ecran} : l’onglet Messages de l’espace remplace le rond (≥ 44 px, plus de rond)`, JSON.stringify({ O, rond }));
            const actifAvant = await pg.evaluate(() => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b ? b.getAttribute('data-n-onglet') : ''; });
            const histAvant = await pg.evaluate(() => history.length);
            await pg.click('[data-n-onglets] [data-n-onglet="messages"]').catch(() => {});
            const ouvert = await attendreQue(pg, () => /tab=messages/.test(location.search) || document.querySelector('[data-fils-tous]') ? true : null, null, 15000);
            dit(!!ouvert, `${nom} ${ecran} : UN toucher ouvre Messages`);
            // (24 déc.) Dans un espace, Messages est un ONGLET de sa barre : passer d'un onglet à l'autre REMPLACE l'entrée de l'historique
            // (src/navigation/espaces.js `entreeEspace`, spéc. docs/passation/2026-12-23-vinted-ebay-archi.md §6 — comme entre deux onglets du
            // niveau 1) ; le retour à l'écran d'avant est l'onglet d'avant, touché une fois. Le retour du navigateur, lui, quitte l'espace.
            const apresM = await attendreQue(pg, () => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b && b.getAttribute('data-n-onglet') === 'messages' ? { h: history.length } : null; }, null, 8000);
            await pg.click(`[data-n-onglets] [data-n-onglet="${actifAvant}"]`).catch(() => {});
            const retour = await attendreQue(pg, (e) => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b && b.getAttribute('data-n-onglet') === e && !/tab=messages/.test(location.search) ? true : null; }, actifAvant, 8000);
            const etat = await pg.evaluate(() => ({ url: location.search, h: history.length, actif: (document.querySelector('[data-n-onglet][aria-current="page"]') || { getAttribute: () => '' }).getAttribute('data-n-onglet') }));
            dit(!!actifAvant && !!apresM && apresM.h === histAvant && !!retour && etat.h === histAvant, `${nom} ${ecran} : onglet Messages de l’espace : l’entrée est remplacée, toucher l’onglet d’avant y ramène (${actifAvant})`, JSON.stringify({ histAvant, apresM, etat }));
            continue;
          }
          const T = await attendreQue(pg, (f) => { const t = (new Function('return ' + f))()(); return t.m && t.pastille ? t : null; }, lireTete.toString(), 25000) || await pg.evaluate(lireTete);
          places.push(T.x + ':' + T.y); pastilles.push(T.pastille);
          dit(T.m && T.w >= 44, `${nom} ${ecran} : le rond Messages est dans la tête (44 px)`, JSON.stringify(T));
          dit(T.dehors === 0, `${nom} ${ecran} : aucun rond de la tête hors de l’écran (${T.nRonds} ronds)`, JSON.stringify(T));
          if (ecran === 'annonces' || ecran === 'journee') await photo(pg, `tete-${ecran}-${nom}`);
          const actifAvant = await pg.evaluate(() => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b ? b.getAttribute('data-n-onglet') : ''; });
          await pg.click('[data-n-coque-messages]').catch(() => {});
          const ouvert = await attendreQue(pg, () => /tab=messages/.test(location.search) || document.querySelector('[data-fils-tous]') ? true : null, null, 15000);
          dit(!!ouvert, `${nom} ${ecran} : UN toucher ouvre Messages`);
          // Le rond de retour de Messages (la tête v4) : il ramène à l'écran d'avant (l'onglet allumé de la barre du bas).
          await attendreQue(pg, () => document.querySelector('[data-v4-retour="messages"], [data-v3-retour]') ? true : null, null, 8000);
          const vers = await pg.evaluate(() => { const b = document.querySelector('[data-v4-retour="messages"]'); return b ? b.getAttribute('data-v4-retour-vers') : ''; });
          await pg.click('[data-v4-retour="messages"], [data-v3-retour]').catch(async () => { await pg.goBack().catch(() => {}); });
          const retour = await attendreQue(pg, (e) => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b && b.getAttribute('data-n-onglet') === e && !document.querySelector('[data-v4-retour="messages"]') ? true : null; }, actifAvant, 8000);
          dit(!!actifAvant && !!retour, `${nom} ${ecran} : le retour ramène à l’écran d’avant (${actifAvant})`, JSON.stringify({ vers, actifAvant, apres: await pg.evaluate(() => { const b = document.querySelector('[data-n-onglet][aria-current="page"]'); return b ? b.getAttribute('data-n-onglet') : ''; }) }));
        } else {
          const R = await attendreQue(pg, () => { const m = document.querySelector('[data-rail-natif] [data-nav-entree="messages"]'); return m ? true : null; }, null, 25000) && await pg.evaluate(lireRail);
          dit(R && R.i >= 0 && R.i <= 6 && R.visible, `${nom} ${ecran} : « Messages » en haut de la colonne (1re entrée de Gestion depuis le 24 déc.), visible`, JSON.stringify(R));
          if (ecran === 'annonces') await photo(pg, `colonne-${ecran}-${nom}`);
          await pg.click('[data-rail-natif] [data-nav-entree="messages"]').catch(() => {});
          const ouvert = await attendreQue(pg, () => /tab=messages/.test(location.search) || document.querySelector('[data-fils-tous]') ? true : null, null, 15000);
          dit(!!ouvert, `${nom} ${ecran} : UN clic ouvre Messages`);
        }
      }
      if (mobile) {
        dit(places.length >= 1 && (new Set(places).size === 1 || new Set(places.slice(1)).size === 1), `${nom} : le rond est au même endroit sur les écrans qui le portent`, JSON.stringify(places));
        dit(pastilles.every((p) => p && p === pastilles[0]), `${nom} : la même pastille partout (une seule source)`, JSON.stringify(pastilles));
      }
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
