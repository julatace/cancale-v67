#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES JUSTES » (12 déc., lot messages) — la vraie app (dist/), le monde et la base INVENTÉE du banc
//  messages-parfaits (deux comptes Vinted, une offre, un fil Leboncoin ; extension à jour). Il mesure ce que les captures
//  du 12 déc. ont montré :
//    1. SA bulle (« moi ») se LIT : contraste réel texte / fond ≥ 4,5 (opacités des parents comprises), à 390 tactile et
//       1512, clair et sombre — en clair elle sortait gris pâle, texte blanc (≈ 1,2:1) ;
//    2. les filtres de la liste disent LA MÊME CHOSE au téléphone et à l'ordinateur (« Tous · Offres · Non lus » à 390
//       contre « Toutes · Offres · Non lues » à 1512).
//  Jugé sur les data-* et les couleurs CALCULÉES, jamais sur un libellé attendu.
//    node scripts/bancs/messages-justes.cjs            (après npm run build ; BANC_DIST=… pour un autre build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/messages-justes.cjs   ·   --forme 390-clair
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4864;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.BANC_CAPTURE || '';
const COURT = process.argv.includes('--court');
// (2 déc.) « à jour » = la version que l'app attend, lue dans src/App.jsx (un numéro figé vieillissait à chaque extension :
// 5.463.0 était devenue « différente » et rougissait tout le cas « à jour »).
const EXT_ATTENDUE = (/const EXT_ATTENDUE = '([0-9.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8')) || [])[1];
if (!EXT_ATTENDUE) { console.log('❌ EXT_ATTENDUE introuvable dans src/App.jsx'); process.exit(1); }
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mjust-'));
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
  const item = (id, title, prix) => ({ id: Number(id), title, size: '42', price: { amount: String(prix), currency_code: 'EUR' }, is_hidden: false, is_closed: false, is_draft: false, is_reserved: false, photo: { url: 'https://images1.vinted.net/t/' + id + '/f800/photo.jpeg' } });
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
  const V = { 'a-jour': { version: EXT_ATTENDUE, uid: A, login: 'boutique_a' }, ancienne: { version: '5.430.0', uid: A, login: 'boutique_a' }, absente: { version: '' } }[ext];
  await ctx.addInitScript(PONT, { ...V, convs });
  return ctx;
}
const photo = async (pg, nom) => { if (!CAPT) return; try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); } catch (_) {} };
const attendreQue = async (pg, f, arg, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, arg).catch(() => null); if (v) return v; await attendre(300); } return null; };

function lireListe() {
  const rows = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')];
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return {
    rows: rows.filter(vis).map((b) => ({ fil: b.getAttribute('data-fil'), tuile: (b.querySelector('[data-fil-tuile]') || {}).getAttribute ? b.querySelector('[data-fil-tuile]').getAttribute('data-fil-tuile') : null,
      img: !!b.querySelector('.vrm-av img'), ini: ((b.querySelector('.vrm-av-ini') || {}).textContent || '').trim(), bulle: !!b.querySelector('[data-n-glyphe="chat"], .n-tuile-paire') })),
    selects: document.querySelectorAll('select[data-msg-action], select[data-msg-site], [data-fils-tous] select').length,
    puces: [...document.querySelectorAll('[data-fp="messages"] [data-fp-site]')].map((x) => x.getAttribute('data-fp-site')),
    compte: !!document.querySelector('[data-fsc="messages"] [data-fsc-ouvrir="comptes"]'),   // (5 déc.) « Comptes » de la rangée du haut
    statut: (() => { const s = document.querySelector('[data-msg-statut]'); return s ? { etat: s.getAttribute('data-msg-statut'), code: s.getAttribute('data-msg-statut-code'), compte: s.getAttribute('data-msg-statut-compte'), at: s.getAttribute('data-msg-statut-at'), texte: s.innerText } : null; })(),
    onglet: [...document.querySelectorAll('[data-msg-groupe-onglet="1"]')].map((g) => g.getAttribute('data-msg-groupe')),
    groupes: [...document.querySelectorAll('[data-msg-groupe]')].map((g) => g.getAttribute('data-msg-groupe')),
    libelleOnglet: [...document.querySelectorAll('[data-msg-groupe]')].filter((g) => g.querySelector('.vg-ms-onglet')).map((g) => g.getAttribute('data-msg-groupe')),
    pageDeb: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}
async function ouvrirFil(pg, conv) {
  await pg.evaluate((c) => { window.__t.clic = Math.round(performance.now()); window.__t.apercu = null; window.__t.bulle = null; const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, conv);
  return attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
}


// Le contraste RÉEL d'un texte : sa couleur (ou -webkit-text-fill-color) sur le premier fond opaque en remontant, le tout
// multiplié par les opacités des parents (une bulle à opacité .3 se lit mal même si ses deux couleurs contrastent).
function contrasteBulles() {
  const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const melange = (h, b, a) => ({ r: h.r * a + b.r * (1 - a), g: h.g * a + b.g * (1 - a), b: h.b * a + b.b * (1 - a), a: 1 });
  const fondDe = (el) => { const pile = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c.a > 0) pile.push(c); if (c && c.a >= 1) break; }
    let f = { r: 255, g: 255, b: 255, a: 1 }; for (let i = pile.length - 1; i >= 0; i--) f = melange(pile[i], f, pile[i].a); return f; };
  const opac = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= Number(getComputedStyle(e).opacity || 1); return o; };
  return [...document.querySelectorAll('.vrm-chat-panel .vrm-bulle[data-bulle="moi"] .vrm-bulle-t')].filter((t) => t.getBoundingClientRect().height > 0).map((t) => {
    const cs = getComputedStyle(t); const remp = rgba(cs.webkitTextFillColor) || rgba(cs.color); const bulle = t.closest('.vrm-bulle');
    const fond = fondDe(bulle), fondPage = fondDe(bulle.parentElement), o = opac(bulle);
    const texte = melange(melange(remp, fond, remp.a), fond, 1);
    // l'opacité de la bulle mélange texte ET fond avec ce qui est derrière
    const tv = melange(texte, fondPage, o), fv = melange(fond, fondPage, o);
    const L1 = lum(tv), L2 = lum(fv); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    return { ratio: Math.round(ratio * 100) / 100, opacite: Math.round(o * 100) / 100, texte: cs.webkitTextFillColor || cs.color, fond: getComputedStyle(bulle).backgroundColor };
  });
}

// La carte d'une offre : ses gestes éteints par la porte DISENT pourquoi SUR la carte (une ligne visible, non vide).
const raisonCarte = () => { const c = document.querySelector('.vrm-chat-panel [data-agir-offre]'); if (!c) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.3; };
  const eteints = [...c.querySelectorAll('[data-agir="lecture"]')].filter(vis).length;
  const lignes = [...c.querySelectorAll('.vrm-agir-pc')].filter((e) => vis(e) && (e.querySelector('.vrm-agir-pc-t') || e).innerText.trim()).map((e) => e.innerText.trim());
  return { eteints, lignes }; };
// Le titre de l'écran et ce qui est posé dessous ne se touchent pas (≥ 8 px d'air).
const airTitre = () => { const t = [...document.querySelectorAll('h1')].find((h) => /Messages/.test(h.innerText) && h.getBoundingClientRect().height > 0); if (!t) return null;
  const bt = t.getBoundingClientRect(); let min = null, quoi = '';
  for (const e of document.querySelectorAll('.vrm-main *')) { if (e === t || t.contains(e) || e.contains(t)) continue; const r = e.getBoundingClientRect(); if (r.height < 20 || r.width < 200) continue;
    if (r.top >= bt.top + 4 && r.left < bt.right && r.right > bt.left) { const d = r.top - bt.bottom; if (min == null || d < min) { min = d; quoi = (e.className && String(e.className).slice(0, 60)) || e.tagName; } } }
  return { air: min == null ? null : Math.round(min), quoi }; };
const vues = () => [...document.querySelectorAll('[data-msg-vue]')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => ({ k: b.getAttribute('data-msg-vue'), t: (b.innerText || '').replace(/\d+/g, '').replace(/\s+/g, ' ').trim() }));

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  const libelles = {};
  try {
    const FORME = (() => { const i = process.argv.indexOf('--forme'); return i > 0 ? process.argv[i + 1] : ''; })();
    const formes = [[true, false], [false, false], [true, true], [false, true]].filter(([m, s]) => !FORME || FORME === `${m ? '390' : '1512'}-${s ? 'sombre' : 'clair'}`);
    for (const [mobile, sombre] of formes) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, ext: 'a-jour' }); const pg = await ctx.newPage();
      // (12 déc., suite) la place du titre, à l'ordinateur
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 4 ? true : null);
      await attendreQue(pg, () => document.querySelectorAll('[data-msg-vue]').length >= 3 ? true : null, null, 15000);
      await attendre(1200);
      const V = await pg.evaluate(vues);
      libelles[nom] = V;
      dit(V.length === 3 && V.every((v) => v.t), `${nom} : les trois filtres de la liste sont là`, JSON.stringify(V));
      await photo(pg, `liste-${nom}`);
      if (!mobile) { const A2 = await pg.evaluate(airTitre); dit(A2 && A2.air != null && A2.air >= 8, `${nom} : le titre « Messages » ne touche pas ce qui est dessous (≥ 8 px)`, JSON.stringify(A2)); }
      const lu = await ouvrirFil(pg, C1);
      await attendre(1800);
      const B = await pg.evaluate(contrasteBulles);
      dit(lu && B.length >= 1, `${nom} : le fil s'ouvre, SA bulle est rendue`, JSON.stringify(B));
      dit(B.length >= 1 && B.every((b) => b.ratio >= 4.5), `${nom} : SA bulle se lit (contraste ≥ 4,5)`, JSON.stringify(B));
      await photo(pg, `fil-${nom}`);
      // Les réponses rapides : un toucher REMPLIT le champ, rien ne part ; « Envoyer » ensuite dépose UNE commande, CE texte.
      const n0 = commandes().length;
      const puce = await pg.evaluate(() => { const b = [...document.querySelectorAll('.vrm-chat-panel [data-rr-app-remplir]')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return null; b.click(); return b.getAttribute('data-rr-app-cat') || b.innerText.trim(); });
      await attendre(600);
      const champ = await pg.evaluate(() => { const t = document.querySelector('[data-agir-composer="vinted"] textarea'); return t ? t.value : null; });
      dit(puce && champ && champ.trim().length > 3 && commandes().length === n0, `${nom} : réponse rapide « ${puce || '—'} » ⇒ le champ est rempli, rien n'est parti`, JSON.stringify({ puce, champ, n: commandes().length - n0 }));
      await pg.click('[data-agir-composer="vinted"] [data-agir-envoyer]').catch(() => {});
      await attendre(4000);
      const rep = commandes().filter((c) => c.geste === 'repondre');
      dit(rep.length === 1 && rep[0].compte === A && String(rep[0].args.conv) === C1 && JSON.stringify(rep[0].args).includes(JSON.stringify((champ || '').trim()).slice(1, -1).slice(0, 20)), `${nom} : Envoyer ⇒ UNE commande repondre, CE texte, au nom de boutique_a`, JSON.stringify(rep));
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
      // Extension pas à jour (5.430) : la carte de l'offre dit pourquoi ses gestes sont éteints.
      semer();
      const ctx2 = await contexte(nav, { mobile, sombre, ext: 'ancienne' }); const pg2 = await ctx2.newPage();
      await pg2.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg2, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 4 ? true : null);
      await attendreQue(pg2, () => { const s = document.querySelector('[data-msg-statut]'); return s && s.getAttribute('data-msg-statut') === 'ecart' ? true : null; }, null, 25000);
      await pg2.evaluate(() => { window.__t = window.__t || {}; });
      await ouvrirFil(pg2, C1); await attendre(1800);
      const RC = await pg2.evaluate(raisonCarte);
      dit(RC && RC.eteints >= 1 && RC.lignes.length >= 1, `${nom} : extension pas à jour ⇒ la carte de l'offre dit pourquoi (${RC ? RC.lignes.join(' / ') : '—'})`, JSON.stringify(RC));
      await photo(pg2, `offre-ancienne-${nom}`);
      await ctx2.close();
    }
    // Les filtres : même phrase au téléphone et à l'ordinateur, dans chaque apparence.
    for (const s of ['clair', 'sombre']) {
      const a = libelles['390-' + s], b = libelles['1512-' + s];
      if (!a || !b) continue;
      const txt = (l) => l.map((v) => v.k + '=' + v.t).join(' | ');
      dit(txt(a) === txt(b), `${s} : les filtres disent la même chose à 390 et à 1512`, `390 « ${txt(a)} » · 1512 « ${txt(b)} »`);
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
