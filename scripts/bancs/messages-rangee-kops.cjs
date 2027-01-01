#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « RANGÉE FAÇON KOPS » (18 déc.) — d'après messages-parfaits.cjs (même monde inventé, même fausse extension).
//  Julien (18 déc.) : « le même visuel que Kops pour les cases avec les articles, pas le reste ». Jugé à 1512 sombre et clair
//  et à 390 sombre (non-régression du téléphone), sur les data-* et la géométrie rendue :
//    · chaque rangée : la PERSONNE à gauche, l'ARTICLE (vignette) à droite, le milieu entre les deux ;
//    · l'étiquette du compte VRM concerné sur la ligne du pseudo (son nom, celui de son groupe) ;
//    · l'heure dite « il y a N min / h » depuis l'horodatage lu (4 min, 2 min, 5 h) ;
//    · le N° de l'article (par identité) sous SA vignette ; une rangée sans article connu : le carré neutre, pas de N° ;
//    · le point « non lu » sur les seules rangées non lues ; une personne pas nommée (Leboncoin) : le logo du site ;
//    · les comptes restent SÉPARÉS (§3 du 12 nov.) : boutique_a (onglet) d'abord, du plus récent au plus ancien dans le groupe ;
//    · rien ne passe à la ligne, rien ne déborde ; toucher la rangée ouvre la conversation, les gestes restent à droite.
//  Doit échouer sur le code d'avant (aucune de ces marques). Capture : BANC_CAPTURE=/tmp/x
//    node scripts/bancs/messages-rangee-kops.cjs
// ════════════════════════════════════════════════════════════════════════════
//  (en-tête d'origine) BANC « MESSAGES PARFAITS » (28 nov.) — la vraie app (dist/), un faux Supabase à état (_e2e-monde.cjs), une FAUSSE
//  extension qui répond au pont (postMessage `__vmr`), une base INVENTÉE : deux comptes Vinted (boutique_a dans l'onglet,
//  atelier_b), des conversations avec et sans photo de profil (et l'image « pas de photo » de Vinted), une offre de 70 € sur
//  une paire affichée 85 € (prix mini 80 €), un fil Leboncoin. Trois extensions :
//    · « a-jour »   5.455.7, boutique_a dans l'onglet      ⇒ statut « ok » ; gestes ALLUMÉS (Accepter confirmé, Autre prix
//                   sous le plancher seulement forcé + confirmé, Envoyer) ⇒ des commandes `cmd_dist_*` au nom de boutique_a ;
//    · « ancienne » 5.430.0 (sait le panneau, pas la file)  ⇒ statut « différente » ; les gestes mènent au PANNEAU de
//                   l'extension sur CETTE conversation (`?vrm=panneau&page=messages&ids=…`), rien n'est déposé ;
//    · « absente »  aucune                                  ⇒ statut « pas joignable » ; lecture seule, rien ne part.
//  À 390 (tactile) et 1512, clair et sombre. Jugé sur les data-* et la BASE ; temps mesurés DANS la page (MutationObserver) :
//  la liste (1re visite, puis la copie instantanée au retour), l'aperçu du fil, le fil lisible (1re bulle).
//    node scripts/bancs/messages-parfaits.cjs              (après npm run build ; BANC_DIST=… pour un autre build)
//    BANC_CAPTURE=/tmp/x node scripts/bancs/messages-parfaits.cjs
//    BANC_PORT=4861 …   (4860–4869)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { monde, certificat, HOTES } = require('./_e2e-monde.cjs');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4871;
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

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-kops-r-'));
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


function lireRangees() {
  const W = document.documentElement.clientWidth;
  const rows = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const bx = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const uneLigne = (e) => { if (!e) return true; const lh = parseFloat(getComputedStyle(e).lineHeight) || 20; return e.getBoundingClientRect().height <= lh * 1.5; };
  return {
    W, deb: document.documentElement.scrollWidth - W,
    groupes: [...document.querySelectorAll('[data-msg-groupe]')].map((g) => ({ g: g.getAttribute('data-msg-groupe'), fils: [...g.querySelectorAll('button[data-fil]')].map((b) => b.getAttribute('data-fil')) })),
    rows: rows.map((b) => {
      const av = b.querySelector('[data-fil-tuile]'), art = b.querySelector('[data-fil-article]'), mid = b.querySelector('.vrm-kr-mid');
      const compte = b.querySelector('[data-fil-compte]'), quand = b.querySelector('[data-fil-quand]'), nom = b.querySelector('.vrm-kr-nom');
      return { fil: b.getAttribute('data-fil'), nonlu: b.getAttribute('data-nonlu') === '1', h: Math.round(b.getBoundingClientRect().height),
        tuile: av && av.getAttribute('data-fil-tuile'), av: bx(av), art: bx(art), mid: bx(mid), row: bx(b),
        article: art && art.getAttribute('data-fil-article'), plaque: (b.querySelector('[data-fil-plaque]') || { getAttribute: () => null }).getAttribute('data-fil-plaque'),
        artImg: !!(art && art.querySelector('img')), logo: !!(av && av.querySelector('[data-logo-site]')),
        compte: compte ? compte.innerText.trim() : null, compteBx: bx(compte), quand: quand ? quand.textContent.trim() : null, quandBx: bx(quand), nomBx: bx(nom),
        // (22 déc., nouveau-fin) « non lu » = le nom en GRAS ; aucun point dessiné pour lui (le seul point de l'app est « Nouveau »)
        // (v25) l'aperçu : sa couleur et sa graisse disent « non lu » ; le compte est sur la rangée, sinon en tête du groupe (téléphone).
        ap: (() => { const t = [...b.querySelectorAll('.vrm-kr-mid *')].filter((x) => !x.children.length && x.getClientRects().length && x.textContent.trim().length > 8 && x !== nom && !x.closest('[data-fil-quand],[data-fil-compte],[data-fil-badge-offre]') && x.textContent.trim() !== 'À répondre')[0]; if (!t) return null; const c = getComputedStyle(t), n = (/(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)[ ,]+(\d+(?:\.\d+)?)/.exec(c.color) || []).slice(1).map(Number); return { t: t.textContent.trim().slice(0, 40), c: c.color, g: Number(c.fontWeight), n }; })(),
        groupeNom: (() => { const g = b.closest('[data-msg-groupe]'); return g ? g.innerText.split('\n').slice(0, 4).join(' ') : ''; })(),
        point: !!b.querySelector('[data-fil-nl], .vrm-kr-nl'), gras: nom ? Number(getComputedStyle(nom).fontWeight) : 0, lignes: [b.querySelector('.vrm-kr-1'), b.querySelector('.vrm-kr-2'), b.querySelector('.vrm-kr-3')].every(uneLigne),
        nomTxt: nom ? nom.textContent.trim() : '',
        // (18 déc., suite) Le badge de l'offre se lit EN ENTIER (au téléphone, il était rogné par l'étiquette du compte : « Offre de 70,0 »).
        offreCoupee: (() => { const o = b.querySelector('[data-fil-badge-offre]'); if (!o) return null; const r = o.getBoundingClientRect(), z = o.parentElement.getBoundingClientRect(); return r.right > z.right + 1 || r.left < z.left - 1 || o.scrollWidth > o.clientWidth + 1; })() };
    }),
  };
}

(async () => {
  if (!pw) { console.log('❌ Playwright introuvable'); process.exit(1); }
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log(`❌ pas de build dans ${DIST}`); process.exit(1); }
  M = monde({ tls: certificat(TMP), port: PORT, dist: DIST, comptes: {}, journal: [] });
  M.USERS.set(U.email, { id: U.id, email: U.email, mdp: U.mdp });
  try { await M.ecouter(); } catch (e) { console.log(`❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=${regles()}`, '--use-angle=swiftshader'] });
  console.log(`app ${DIST}`);
  try {
    for (const [mobile, sombre] of [[false, true], [false, false], [true, true]]) {
      const nom = `${mobile ? '390' : '1512'}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── ${nom}`);
      semer();
      const ctx = await contexte(nav, { mobile, sombre, ext: 'a-jour' }); const pg = await ctx.newPage();
      // L'article (photo de l'annonce) : une image de couleur, comme une vraie vignette.
      await ctx.route(/images1\.vinted\.net\/t\/\d+\/f800\/photo/, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#D9D4CC"/><path d="M14 62 Q30 40 52 46 L80 52 Q86 60 80 66 L18 68 Z" fill="#2B2B2E"/><rect x="14" y="66" width="68" height="6" rx="3" fill="#F4F4F5"/></svg>' }));
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
      await pg.goto('https://vrm.center/?tab=messages', { waitUntil: 'domcontentloaded' });
      await attendreQue(pg, () => document.querySelectorAll('[data-fils-tous] button[data-fil]').length >= 4 ? true : null);
      await attendreQue(pg, () => { const s = document.querySelector('[data-msg-statut]'); return !s || s.getAttribute('data-msg-statut') === 'ok' ? true : null; }, null, 20000);
      await attendreQue(pg, () => document.querySelector('[data-fil-article="photo"] img') ? true : null, null, 15000);
      await attendre(1500);
      const L = await pg.evaluate(lireRangees);
      await photo(pg, `rangees-${nom}`);
      const par = Object.fromEntries(L.rows.map((r) => [r.fil, r]));
      const r1 = par[`vinted:${A}:${C1}`], r2 = par[`vinted:${A}:${C2}`], r3 = par[`vinted:${A}:${C3}`], rb = par[`vinted:${B}:${CB}`];
      const rl = L.rows.find((r) => /^leboncoin:/.test(r.fil));
      // (v25) Décision du 30 déc. (« rien de visuellement présent […] hormis le fait que ça arrive », src/plateformesVisibles.js) : Leboncoin fermé, son fil
      // est GARDÉ dans la base mais jamais montré, propriétaire compris. Il est semé exprès : il ne doit pas sortir.
      dit(L.rows.length === 4 && r1 && r2 && r3 && rb && !rl, `${nom} : les quatre conversations Vinted sont là, celle de Leboncoin (fermé) n'est pas montrée`, JSON.stringify(L.rows.map((r) => r.fil)));
      if (!(r1 && r2 && r3 && rb)) { await ctx.close(); continue; }
      const geo = L.rows.filter((r) => !(r.av && r.art && r.mid && r.av.r <= r.mid.l + 1 && r.mid.r <= r.art.l + 1 && r.art.r <= r.row.r + 1));
      dit(!geo.length, `${nom} : chaque rangée = la personne à gauche, le texte, l'article en vignette à DROITE`, JSON.stringify(geo.map((r) => ({ f: r.fil, av: r.av, mid: r.mid, art: r.art }))));
      dit(r1.article === 'photo' && r1.artImg && r1.plaque === '124', `${nom} : l'article de Léa (par sa transaction) en vignette, son N°124 dessous`, JSON.stringify(r1));
      dit([r2, r3, rb].every((r) => r.article === 'aucune' && !r.plaque), `${nom} : sans article relié ⇒ le carré neutre, aucun N° deviné`, JSON.stringify([r2, r3, rb].map((r) => [r.article, r.plaque])));
      dit(r1.offreCoupee === false, `${nom} : l'offre de Léa se lit en entier (badge pas rogné)`, JSON.stringify(r1.offreCoupee));
      dit(r1.tuile === 'avatar' && r2.tuile === 'initiale' && r3.tuile === 'initiale', `${nom} : la personne (photo, sinon initiales)`, JSON.stringify([r1.tuile, r2.tuile, r3.tuile]));
      dit(/boutique_a/.test(r1.compte || r1.groupeNom) && /boutique_a/.test(r3.compte || r3.groupeNom) && /atelier_b/.test(rb.compte || rb.groupeNom), `${nom} : le compte VRM concerné, sur la rangée ou en tête de son groupe`, JSON.stringify([r1.compte, rb.compte]));
      // (v25) À l'ordinateur : le pseudo SEUL en haut (lu en entier), puis l'heure et le compte ensemble en bas de la rangée. Au téléphone : pseudo · heure
      // en haut, le compte en tête du groupe (il ne se répète pas à chaque rangée).
      if (!mobile) dit([r1, rb].every((r) => r.compteBx && r.nomBx && r.quandBx && Math.abs(r.compteBx.t - r.quandBx.t) < 4 && r.compteBx.l >= r.quandBx.r && r.quandBx.t > r.nomBx.b && r.compteBx.b <= r.row.b),
        `${nom} : le pseudo en haut, l'heure puis le compte sur UNE même ligne en bas`, JSON.stringify([r1, rb].map((r) => [r.nomBx, r.compteBx, r.quandBx])));
      else dit([r1, rb].every((r) => r.nomBx && r.quandBx && Math.abs(r.quandBx.t - r.nomBx.t) < 12 && r.quandBx.l >= r.nomBx.r - 1 && r.nomTxt && r.nomBx.w >= 60),
        `${nom} : pseudo · heure en haut (pseudo lisible), sans se toucher`, JSON.stringify([r1, rb].map((r) => [r.nomBx, r.quandBx])));
      dit(/^il y a 4\s?min/.test(r1.quand || '') && /^il y a 2\s?min/.test(rb.quand || '') && /^il y a 5\s?h/.test(r3.quand || '') && /^il y a 50\s?min/.test(r2.quand || ''),
        `${nom} : l'heure dite « il y a … » depuis l'horodatage (4 min, 2 min, 50 min, 5 h)`, JSON.stringify([r1.quand, rb.quand, r2.quand, r3.quand]));
      // « non lu » : l'aperçu en encre pleine, celui d'un fil lu en gris — un vrai écart de contraste, jamais un point.
      const ecart = (x, y) => Math.abs((x[0] + x[1] + x[2]) - (y[0] + y[1] + y[2])) / 3;
      dit(![r1, rb, r2, r3].some((r) => r.point) && [r1, rb, r2, r3].every((r) => r.ap) && [r1, rb].every((n) => [r2, r3].every((l) => ecart(n.ap.n, l.ap.n) >= 60 && n.ap.g >= l.ap.g)), `${nom} : « non lu » = l'aperçu en encre pleine, le lu en gris, aucun point`, JSON.stringify([r1, rb, r2, r3].map((r) => r.ap)));
      const gA = L.groupes.find((g) => g.g === `vinted:${A}`), iA = L.groupes.findIndex((g) => g.g === `vinted:${A}`), iB = L.groupes.findIndex((g) => g.g === `vinted:${B}`);
      dit(gA && iA === 0 && iB > iA && gA.fils.join() === [C1, C2, C3].map((c) => `vinted:${A}:${c}`).join(), `${nom} : comptes séparés — boutique_a (onglet) d'abord malgré la plus récente d'atelier_b, puis du plus récent au plus ancien`, JSON.stringify(L.groupes));
      dit(L.rows.every((r) => r.lignes), `${nom} : rien ne passe à la ligne dans une rangée`, JSON.stringify(L.rows.filter((r) => !r.lignes).map((r) => r.fil)));
      dit(L.rows.every((r) => r.h >= 44 && r.h <= 104), `${nom} : rangées denses (44 à 104 px)`, JSON.stringify(L.rows.map((r) => r.h)));
      dit(L.deb <= 0 && L.rows.every((r) => r.row.r <= L.W + 1), `${nom} : aucun débordement`, L.deb);
      if (!mobile) {
        const largeur = await pg.evaluate(() => { const c = document.querySelector('[data-fils-tous] .vrm-inbox-column'); return c ? Math.round(c.getBoundingClientRect().width) : 0; });
        dit(largeur >= 340 && largeur <= 461, `${nom} : le volet de liste à 340–460 px (${largeur})`, largeur);
      }
      // Toucher la rangée ouvre la conversation ; les gestes restent dans la colonne de droite (ou le fil, au téléphone).
      await pg.evaluate((c) => { const b = [...document.querySelectorAll('[data-fils-tous] button[data-fil]')].find((x) => x.getAttribute('data-fil').endsWith(':' + c)); if (b) b.click(); }, C1);
      const ouvert = await attendreQue(pg, () => document.querySelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle') ? true : null, null, 20000);
      const gestes = await attendreQue(pg, () => document.querySelector('[data-agir-accepter]') ? true : null, null, 15000);
      dit(ouvert && gestes, `${nom} : toucher la rangée ouvre la conversation, Accepter y est`, JSON.stringify({ ouvert, gestes }));
      await attendre(800);
      await photo(pg, `ouverte-${nom}`);
      dit(erreurs.length === 0, `${nom} : aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); try { M.fermer && M.fermer(); } catch (_) {} try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
