#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  BANC « PHOTO DANS UNE CONVERSATION » (23 déc., ext. 5.784 `photomessage` — Julien : « envoyer une photo, absolument tout »)
//  La vraie app (dist/), le faux Supabase à état (_e2e-monde.cjs), une fausse extension au pont, la base inventée de
//  messages-parfaits (boutique_a dans l'onglet, une conversation avec offre sur une Nike P-6000 qui a 3 photos).
//    · « photo »    l'extension qui sait `photomessage` ⇒ le « + » allumé ; la feuille (Photothèque, Appareil photo, photos
//                   de l'article) ; une photo de l'article + une GRANDE photo (3000 × 2250) ⇒ la bande ; « Envoyer » ⇒ UNE
//                   commande `photo` (conversation, texte, 2 photos), la grande compressée à 1600 px ≤ 1,2 Mo, rangée à
//                   part (`cmd_photo_*`, empreinte SHA-256 juste), jamais dans la commande ni `main` ; la bulle « envoi… ».
//    · « ancienne » une extension à jour du reste mais sans la photo ⇒ « + » éteint, son toucher dit « Mets à jour
//                   l’extension », rien de rangé ni de déposé.
//  À 390 (tactile) et 1512, clair et sombre. ROUGE sur un build dont la table EXT_CAPACITES n'a pas `photomessage` (le « + »
//  reste éteint) et sur le code d'avant (aucun « + »).
//    npm run build && BANC_CAPTURE=/tmp/x node scripts/bancs/messages-photo.cjs [--forme 390-clair]
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4866;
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

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mphoto-'));
const regles = () => HOTES.map((h) => `MAP ${h} 127.0.0.1:${PORT}`).concat(['MAP * ~NOTFOUND']).join(', ');
const U = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'vendeur@exemple.test', mdp: 'bon-mot-de-passe' };
const A = '41000001', B = '41000002';
const C1 = '7300001', C2 = '7300002', C3 = '7300003', CB = '7300101', TX1 = '8800001', OID1 = '9900001', ITEM1 = 91010001;
const AV = (n) => `https://images1.vinted.net/t/av-${n}/f800/profil.jpeg?s=banc`;
const NUMEROS = { [String(ITEM1)]: { numero: '124', min: '80', buyPrice: '40' } };
let M;

function semer() {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString(), ts = (min) => Math.round((t - min * 60000) / 1000);
  const app = M.st.tables.app_data = (M.st.tables.app_data || []).filter((r) => !/^(presence_|cmd_dist_|cmd_photo_|harvest_|ext_appareil_|lbc_)/.test(r.id));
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

const photosRangees = () => (M.st.tables.app_data || []).filter((r) => /^cmd_photo_/.test(r.id));
const etatPlus = () => { const b = document.querySelector('[data-agir-composer="vinted"] [data-mph-plus]'); if (!b) return null; const r = b.getBoundingClientRect(); const l = b.closest('[data-mph-porte]');
  return { porte: l && l.getAttribute('data-mph-porte'), eteint: b.getAttribute('aria-disabled') === 'true', w: Math.round(r.width), h: Math.round(r.height) }; };
// Une GRANDE photo d'appareil (3000 × 2250, JPEG très peu compressé, bruit) : la compression doit la ramener à 1 600 px et sous 1,2 Mo.
const grandePhoto = () => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2250; const g = c.getContext('2d');
  const d = g.createImageData(3000, 2250); for (let i = 0; i < d.data.length; i += 4) { const x = (i / 4) % 3000; d.data[i] = (x * 7 + Math.random() * 90) & 255; d.data[i + 1] = (Math.random() * 255) | 0; d.data[i + 2] = 120; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.98).split(',')[1]; };
const dimensions = (b64) => new Promise((ok) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok(null); i.src = 'data:image/jpeg;base64,' + b64; });

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST} · extension « photo » ${VERSION_PHOTO} · « avant » ${VERSION_AVANT}`);
  const crypto = require('crypto');
  try {
    const FORME = (() => { const i = process.argv.indexOf('--forme'); return i > 0 ? process.argv[i + 1] : ''; })();
    const formes = [[true, false], [true, true], [false, false], [false, true]].filter(([m, s]) => !FORME || FORME === `${m ? '390' : '1512'}-${s ? 'sombre' : 'clair'}`);
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      for (const ext of ['photo', 'ancienne']) {
        console.log(`\n── ${nom} · extension ${ext}`);
        semer();
        const ctx = await contexte(nav, { mobile, sombre, ext }); const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
        await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 5 ? true : null);
        await attendre(1500);
        const lu = await ouvrirFil(pg, C1);
        await attendreQue(pg, () => document.querySelector('[data-agir-composer="vinted"] [data-mph-plus]') ? true : null, null, 15000);
        await attendre(1200);
        const P = await pg.evaluate(etatPlus);
        dit(lu && P && P.w >= 44 && P.h >= 44, `${nom} ${ext} : le rond « + photo » est à gauche du champ, 44 px au doigt`, JSON.stringify(P));
        if (ext === 'ancienne') {
          dit(P && P.porte === 'non' && P.eteint, `${nom} : extension ${VERSION_AVANT} (sans la photo) ⇒ « + » éteint`, JSON.stringify(P));
          await pg.click('[data-mph-plus]', { force: true }).catch(() => {});   // aria-disabled : Playwright n'y clique pas sans « force » ; le doigt, si
          const note = await attendreQue(pg, () => { const n = document.querySelector('[data-mph-note]'); return n ? { code: n.getAttribute('data-mph-note'), t: n.textContent.trim() } : null; }, null, 4000);
          dit(note && /extension/i.test(note.t), `${nom} : son toucher dit « Mets à jour l’extension »`, JSON.stringify(note));
          const feuille = await pg.$('[data-mph-feuille]');
          dit(!feuille && commandes().length === 0 && photosRangees().length === 0, `${nom} : aucune feuille, rien de rangé, rien de déposé`, JSON.stringify({ f: !!feuille, c: commandes().length, p: photosRangees().length }));
          await photo(pg, `photo-maj-${nom}`);
        } else {
          dit(P && P.porte === 'ok' && !P.eteint, `${nom} : extension ${VERSION_PHOTO} ⇒ « + » allumé`, JSON.stringify(P));
          await pg.click('[data-mph-plus]', { force: true }).catch(() => {});   // aria-disabled : Playwright n'y clique pas sans « force » ; le doigt, si
          const F = await attendreQue(pg, () => { const f = document.querySelector('[data-mph-feuille]'); if (!f) return null;
            return { sources: [...f.querySelectorAll('[data-mph-source]')].map((x) => x.getAttribute('data-mph-source')), annonce: Number((f.querySelector('[data-mph-annonce]') || { getAttribute: () => 0 }).getAttribute('data-mph-annonce')) }; }, null, 6000);
          dit(F && F.sources.join() === 'galerie,camera' && F.annonce === 3, `${nom} : la feuille offre Photothèque, Appareil photo et les 3 photos de l’article`, JSON.stringify(F));
          await attendre(500);
          await photo(pg, `photo-feuille-${nom}`);
          // Une photo de l'article, puis « Ajouter (1) ».
          await pg.click('[data-mph-feuille] .vrm-mph-vignette >> nth=1').catch(() => {});
          await attendre(300);
          await pg.click('[data-mph-ajouter]').catch(() => {});
          await attendre(700);
          // Une grande photo de la photothèque (l'entrée « galerie »).
          const b64 = await pg.evaluate(grandePhoto);
          await pg.setInputFiles('[data-mph-input="galerie"]', { name: 'IMG_0420.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
          const bande = await attendreQue(pg, () => { const b = document.querySelector('[data-mph-bande]'); return b && Number(b.getAttribute('data-mph-bande')) === 2 ? 2 : null; }, null, 6000);
          dit(bande === 2 && commandes().length === 0 && photosRangees().length === 0, `${nom} : 2 photos dans la bande au-dessus du champ, rien n’est encore parti`, JSON.stringify({ bande, c: commandes().length }));
          await pg.fill('[data-agir-composer="vinted"] textarea', 'Voici la semelle de près.').catch(() => {});
          await attendre(300);
          await photo(pg, `photo-bande-${nom}`);
          await pg.click('[data-agir-composer="vinted"] [data-agir-envoyer]').catch(() => {});
          const cmd = await attendreQue(pg, () => true, null, 1).then(async () => { const t0 = Date.now(); while (Date.now() - t0 < 15000) { const c = commandes().filter((x) => x.geste === 'photo'); if (c.length) return c; await attendre(300); } return []; });
          const c = cmd[0] || {};
          const args = c.args || {};
          const rang = photosRangees();
          const ref = (args.photos || []).find((p) => p.ref), url = (args.photos || []).find((p) => p.url);
          const ligne = ref ? rang.find((r) => r.id === ref.ref) : null;
          const buf = ligne ? Buffer.from(String(ligne.data.b64 || ''), 'base64') : Buffer.alloc(0);
          const h = buf.length ? crypto.createHash('sha256').update(buf).digest('hex') : '';
          dit(cmd.length === 1 && c.compte === A && String(args.conv) === C1 && args.texte === 'Voici la semelle de près.' && (args.photos || []).length === 2, `${nom} : Envoyer ⇒ UNE commande photo au nom de boutique_a, pour CETTE conversation, son texte et 2 photos`, JSON.stringify({ n: cmd.length, compte: c.compte, args: { ...args, photos: (args.photos || []).map((p) => ({ ...p })) } }));
          dit(url && /^https:\/\/images1\.vinted\.net\/t\/91010001-2\//.test(url.url), `${nom} : la photo de l’article part par son adresse vinted.net (l’extension la lit)`, JSON.stringify(url));
          dit(ligne && ligne.owner === U.id && h === ref.h && buf.length === ref.n && buf.length <= 1200000 && !/b64/.test(JSON.stringify(c)), `${nom} : la photo du téléphone est rangée à part (cmd_photo_*, à lui), empreinte et taille justes, ≤ 1,2 Mo, jamais dans la commande`, JSON.stringify({ id: ligne && ligne.id, n: buf.length, ok: h === (ref && ref.h) }));
          const dim = buf.length ? await pg.evaluate(dimensions, buf.toString('base64')) : null;
          dit(dim && Math.max(dim.w, dim.h) === 1600 && Math.abs(dim.w / dim.h - 3000 / 2250) < 0.01, `${nom} : 3000 × 2250 ramenée à 1600 px de côté, proportions gardées`, JSON.stringify(dim));
          dit(!(M.st.tables.app_data || []).some((r) => r.id === 'main' && /cmd_photo_|b64/.test(JSON.stringify(r.data || {}))), `${nom} : rien dans « main »`);
          const bulle = await attendreQue(pg, () => { const b = document.querySelector('[data-mph-envoi]'); return b ? { n: Number(b.getAttribute('data-mph-envoi')), ton: b.getAttribute('data-mb-ton'), imgs: b.querySelectorAll('img').length, bande: !!document.querySelector('[data-mph-bande]') } : null; }, null, 6000);
          dit(bulle && bulle.n === 2 && bulle.imgs === 2 && bulle.ton === 'file' && !bulle.bande, `${nom} : la bulle montre les 2 photos « envoi… » (en file), la bande se vide`, JSON.stringify(bulle));
          await attendre(600);
          await photo(pg, `photo-envoi-${nom}`);
          const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          dit(deb <= 0, `${nom} : aucun débordement`, deb);
        }
        dit(erreurs.length === 0, `${nom} ${ext} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
