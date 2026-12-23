#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES, UN ÉCRAN PLUS CLAIR » (23 déc. — Julien : « les messages, c'est pas ouf, il faut un écran plus clair »)
//  La vraie app (dist/), le faux Supabase à état (_e2e-monde.cjs), une fausse extension au pont, une base INVENTÉE
//  (la forme de messages-photo : harvest_{uid}_inbox / _conv_ / _listings, deux comptes, une offre en attente).
//  Juge le DESSIN (jamais un libellé) :
//    L  liste : chaque rangée = vignette (article ou avatar) + pseudo + aperçu sur UNE ligne + heure ; pastille non-lu ;
//       pastille de site ; offre en attente repérable (data-fil-offre) ; filtres et recherche collants (sticky) ;
//       la 1re rangée dans la moitié haute à 390 ; ≥ 6 rangées visibles à 390 ; aucune rangée > 84 px.
//    C  conversation : article en tête (photo + titre + prix) ; bulles moi / acheteur alignées de part et d'autre, largeur
//       ≤ 80 % ; l'offre en carte avec ses gestes ; champ de réponse en bas, « + photo » à 44 px, au plus 2 puces ;
//       le champ reste visible quand le clavier réduit la fenêtre (visualViewport simulé).
//    O  ordinateur : deux volets (liste | conversation) côte à côte, liste entre 320 et 440 px, fil ≤ 820 px de texte.
//    T  aucun titre d'en-tête coupé à 375 et 390 (scrollWidth ≤ clientWidth) sur les 5 écrans de la barre.
//    S  monté avec un site imposé (?msgsite=) : le filtre des sites caché, les conversations d'un autre site absentes.
//  390 tactile et 1512, clair et sombre. SHOTS=<dossier> écrit les captures.
//    npm run build && SHOTS=/tmp/x node scripts/bancs/messages-design.cjs [--forme 390-clair]
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4937;
const DIST = path.resolve(process.env.BANC_DIST || path.join(RACINE, 'dist'));
const CAPT = process.env.SHOTS || process.env.BANC_CAPTURE || '';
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

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mdesign-'));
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
    // (banc design) d'autres fils, à la forme de l'inbox : un pseudo très long, un aperçu très long, hier, la semaine dernière.
    { id: 7300004, unread: true, updated_at: iso(t - 26 * 60000), description: 'Bonjour, est-ce que vous pourriez m’envoyer une photo de la semelle et de l’étiquette intérieure avant que je me décide ?', opposite_user: { id: 5005, login: 'un_pseudo_vraiment_tres_long_2026' }, item_photos: [{ url: 'https://images1.vinted.net/t/91010004/f800/photo.jpeg' }] },
    { id: 7300005, unread: false, updated_at: iso(t - 26 * 3600000), description: 'Parfait, je valide l’achat ce soir.', opposite_user: { id: 5006, login: 'camille_r', photo: { url: AV('cam') } }, item_photos: [{ url: 'https://images1.vinted.net/t/91010005/f800/photo.jpeg' }] },
    { id: 7300006, unread: false, updated_at: iso(t - 4 * 86400000), description: 'D’accord, merci quand même.', opposite_user: { id: 5007, login: 'sneakers.tom' }, item_photos: [{ url: 'https://images1.vinted.net/t/91010006/f800/photo.jpeg' }] },
    { id: 7300007, unread: false, updated_at: iso(t - 9 * 86400000), description: 'Vous l’avez en 43 ?', opposite_user: { id: 5008, login: 'ines_b' }, item_photos: [] },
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
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${lea ? '#7FA7C9' : '#C9A27F'}"/><circle cx="48" cy="38" r="18" fill="#fff" opacity=".85"/><rect x="18" y="62" width="60" height="34" rx="17" fill="#fff" opacity=".85"/></svg>` }); });
  await ctx.route(/images1\.vinted\.net\/t\/9\d+/, (r) => { const n = Number((/\/t\/(\d+)/.exec(r.request().url()) || [])[1] || 0) % 4; const fond = ['#D9D4CC', '#CFD6DC', '#DCD2D6', '#D3D8CF'][n], tige = ['#1F1F22', '#F2F2F2', '#7A4B3A', '#2E4A6B'][n];
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${fond}"/><path d="M28 128c8-22 30-40 52-42l18-18c10 8 22 12 36 12l14 22c14 4 26 12 26 26H28z" fill="${tige}"/><rect x="24" y="128" width="154" height="16" rx="7" fill="#fafafa" stroke="#bbb"/><path d="M92 92l30 0M86 100l34 0" stroke="#fff" stroke-width="3" opacity=".7"/></svg>` }); });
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


// ── Mesures (le dessin, jamais un libellé) ──
const mesureListe = () => {
  const hote = document.querySelector('[data-fils-tous]'); if (!hote) return null;
  const rangs = [...hote.querySelectorAll('button[data-fil]')].filter((b) => b.offsetParent);
  const vh = window.innerHeight;
  const r0 = rangs[0] ? rangs[0].getBoundingClientRect() : null;
  const ligne = (el) => { if (!el) return null; const cs = getComputedStyle(el); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3; return Math.round(el.getBoundingClientRect().height / lh); };
  const R = rangs.slice(0, 8).map((b) => { const r = b.getBoundingClientRect(); const ap = b.querySelector('.vrm-kr-apercu');
    const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden';
    const offreEl = b.querySelector('[data-fil-badge-offre]');
    return { h: Math.round(r.height), vignette: vis(b.querySelector('[data-fil-tuile] [data-avatar], [data-fil-tuile="site"]')), apercuLignes: ligne(ap), heure: vis(b.querySelector('[data-fil-quand]')),
      site: vis(b.querySelector('[data-fil-site-pastille] [data-logo-site], [data-fil-tuile="site"] [data-logo-site]')), nonLu: b.getAttribute('data-nonlu') === '1' ? vis(b.querySelector('[data-fil-nl]')) : null,
      offre: b.getAttribute('data-fil-offre'), offreVue: offreEl ? (() => { const c = getComputedStyle(offreEl); return vis(offreEl) && c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== 'transparent'; })() : null }; });
  const visibles = rangs.filter((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= vh; }).length;
  const outils = document.querySelector('[data-fils-tous] .vg-ms-vues');
  return { n: rangs.length, top0: r0 ? Math.round(r0.top) : null, vh, visibles, R, outilsSticky: outils ? getComputedStyle(outils).position : null,
    recherche: !!document.querySelector('[data-fils-tous] [data-msg-recherche], [data-v4-chercher="messages"]') };
};
const mesureConv = () => {
  const p = document.querySelector('.vrm-chat-panel'); if (!p) return null;
  const tete = p.querySelector('[data-conv-article]');
  const bulles = [...p.querySelectorAll('.vrm-chat-history .vrm-bulle')].filter((b) => b.offsetParent);
  const pr = p.getBoundingClientRect();
  const B = bulles.map((b) => { const r = b.getBoundingClientRect(); const moi = !!b.closest('[data-moi="1"], .is-moi, .vrm-bulle-moi') || b.classList.contains('is-moi'); return { moi, gauche: Math.round(r.left - pr.left), droite: Math.round(pr.right - r.right), w: Math.round(r.width), pw: Math.round(pr.width) }; });
  const champ = p.querySelector('[data-agir-composer] textarea');
  const cr = champ ? champ.getBoundingClientRect() : null;
  return { tete: tete ? { photo: !!tete.querySelector('img'), prix: !!tete.querySelector('[data-conv-prix]'), titre: !!tete.querySelector('[data-conv-titre]') } : null,
    B, offre: !!p.querySelector('[data-conv-offre-carte]'), puces: p.querySelectorAll('[data-agir-composer] [data-rr-puce], [data-agir-composer] .vrm-rr-puce').length,
    champ: cr ? { bas: Math.round(cr.bottom), vh: window.innerHeight, vvh: Math.round((window.visualViewport || { height: innerHeight }).height) } : null };
};
const titresCoupes = () => [...document.querySelectorAll('h1, .n-titre, [data-titre-ecran], .n-v3-titre, .n-v4-titre')].filter((h) => h.offsetParent && h.textContent.trim())
  .map((h) => ({ t: h.textContent.trim().slice(0, 30), coupe: h.scrollWidth > h.clientWidth + 1 })).filter((x) => x.coupe);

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
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 8 ? true : null);
      await attendre(2500);
      await photo(pg, `liste-${nom}`);
      if (process.env.PROBE_LISTE) console.log('PROBE_LISTE', await pg.evaluate(process.env.PROBE_LISTE).catch((e) => String(e)));
      const L = await pg.evaluate(mesureListe);
      console.log('   liste', JSON.stringify(L));
      if (L) {
        dit(L.R.every((r) => r.vignette), `${nom} L1 : chaque rangée a sa vignette (article ou avatar)`, JSON.stringify(L.R.map((r) => r.vignette)));
        dit(L.R.every((r) => r.apercuLignes === 1), `${nom} L2 : l’aperçu tient sur UNE ligne`, JSON.stringify(L.R.map((r) => r.apercuLignes)));
        dit(L.R.every((r) => r.heure && r.site), `${nom} L3 : heure et pastille de site sur chaque rangée`, JSON.stringify(L.R.map((r) => [r.heure, r.site])));
        dit(L.R.every((r) => r.nonLu !== false), `${nom} L4 : un fil non lu porte sa pastille`, JSON.stringify(L.R.map((r) => r.nonLu)));
        dit(L.R.some((r) => r.offre && r.offreVue), `${nom} L5 : l’offre en attente est repérable sur sa rangée (étiquette teintée)`, JSON.stringify(L.R.map((r) => [r.offre, r.offreVue])));
        dit(L.R.every((r) => r.h <= 84), `${nom} L6 : rangées ≤ 84 px`, JSON.stringify(L.R.map((r) => r.h)));
        dit(L.outilsSticky === 'sticky' && L.recherche, `${nom} L7 : recherche et filtres collants`, JSON.stringify([L.outilsSticky, L.recherche]));
        if (mobile) dit(L.top0 != null && L.top0 <= L.vh / 2 && L.visibles >= 6, `${nom} L8 : 1re rangée dans la moitié haute, ≥ 6 rangées visibles`, JSON.stringify([L.top0, L.visibles]));
      } else dit(false, `${nom} : la liste est rendue`);
      const lu = await ouvrirFil(pg, C1);
      await attendreQue(pg, () => document.querySelector('[data-agir-composer="vinted"] textarea') ? true : null, null, 15000);
      await attendre(1500);
      await photo(pg, `conv-${nom}`);
      if (process.env.PROBE) console.log('PROBE', await pg.evaluate(process.env.PROBE).catch((e) => String(e)));
      if (process.env.PROBE_LISTE_FAIT) { await ctx.close(); continue; }
      if (process.env.DUMP) { fs.writeFileSync(path.join(process.env.DUMP, `conv-${nom}.html`), await pg.evaluate(() => (document.querySelector('.vrm-chat-panel') || document.body).outerHTML)); fs.writeFileSync(path.join(process.env.DUMP, `liste-${nom}.html`), await pg.evaluate(() => (document.querySelector('[data-fils-tous]') || document.body).outerHTML)); fs.writeFileSync(path.join(process.env.DUMP, `page-${nom}.html`), await pg.evaluate(() => document.body.outerHTML)); }
      const Cv = await pg.evaluate(mesureConv);
      console.log('   conv', JSON.stringify(Cv));
      dit(lu && Cv && Cv.tete && Cv.tete.photo && Cv.tete.prix && Cv.tete.titre, `${nom} C1 : l’article en tête (photo, titre, prix)`, JSON.stringify(Cv && Cv.tete));
      dit(Cv && Cv.B.length >= 2 && Cv.B.every((b) => b.w <= b.pw * 0.82 && (b.moi ? b.droite < b.gauche : b.gauche < b.droite)), `${nom} C2 : bulles moi à droite, acheteur à gauche, ≤ 80 %`, JSON.stringify(Cv && Cv.B));
      dit(Cv && Cv.offre, `${nom} C3 : l’offre en carte`);
      dit(Cv && Cv.puces <= 2, `${nom} C4 : au plus 2 puces`, Cv && Cv.puces);
      if (!mobile) {
        const O = await pg.evaluate(() => { const l = document.querySelector('[data-fils-tous] .vrm-inbox-column'); const c = document.querySelector('.vrm-chat-panel'); if (!l || !c) return null; const a = l.getBoundingClientRect(), b = c.getBoundingClientRect(); return { lw: Math.round(a.width), cote: b.left >= a.right - 2, cw: Math.round(b.width) }; });
        dit(O && O.cote && O.lw >= 300 && O.lw <= 460, `${nom} O1 : deux volets côte à côte, liste 300–460 px`, JSON.stringify(O));
      } else {
        // Le clavier : la fenêtre visible se réduit (Chrome sur Android : resizes-content) ⇒ le champ reste au-dessus.
        await pg.setViewportSize({ width: 390, height: 844 - 336 }); await attendre(800);
        const K = await pg.evaluate(mesureConv);
        dit(K && K.champ && K.champ.bas <= K.champ.vvh, `${nom} C5 : clavier ouvert, le champ reste visible`, JSON.stringify(K && K.champ));
        await photo(pg, `conv-clavier-${nom}`);
        await pg.setViewportSize({ width: 390, height: 844 }); await attendre(400);
      }
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
    // T : les titres d'en-tête, 375 et 390, les 5 écrans de la barre.
    for (const W of [375, 390]) {
      semer();
      const ctx = await contexte(nav, { mobile: true, sombre: true, ext: 'photo' }); const pg = await ctx.newPage();
      await pg.setViewportSize({ width: W, height: 812 });
      for (const tab of ['journee', 'annonces', 'ventes', 'achats', 'argent']) {
        await pg.goto('https://vrm.center/?tab=' + tab, { waitUntil: 'domcontentloaded' }); await attendre(3500);
        const c = await pg.evaluate(titresCoupes);
        dit(c.length === 0, `T ${W} ${tab} : aucun titre d’en-tête coupé`, JSON.stringify(c));
        if (tab === 'annonces' && W === 375) await photo(pg, `titre-annonces-${W}`);
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
