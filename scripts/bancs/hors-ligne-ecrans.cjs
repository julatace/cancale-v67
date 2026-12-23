process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE ÉCRAN DE LECTURE, SANS RÉSEAU » (22 déc. 2026, lot hors-ligne-22dec)
//  Julien (conversation B, 22 déc.) : VRM utilisable SANS réseau sur tous les écrans de lecture, avec les dernières données
//  lues sur l'appareil ; « Hors ligne · données de <heure> », une fois ; jamais « tout est à jour » ; « pas su » = « — ».
//
//  Une ouverture COMPLÈTE en ligne visite chaque écran (Aujourd'hui, Stock, Ventes, Colis, Achats, codes de retrait, fiche
//  article) et note ce qu'il montre des données inventées ci-dessous (titres, codes, lieux, prix, N°). Puis : réseau coupé
//  (`context.setOffline(true)`), jeton expiré, rechargement. Juge, à 390 (tactile) et 1512 :
//   H1 chaque écran montre AU MOINS ce qu'il montrait en ligne (les mêmes repères), sans squelette 5 s après, sans
//      « pas pu lire », sans erreur d'app ;
//   H2 le badge dit l'HEURE des données, à l'écran (« Hors ligne · données de hh:mm »), et une seule fois (un badge) ;
//   H3 aucune phrase « à jour » / « synchronisé » nulle part hors ligne ;
//   H4 aucune écriture vers la base ne part tant que le réseau est coupé (la garde ; les gestes attendent sur l'appareil) ;
//   H5 un geste fait hors ligne (« Retiré » d'un code) attend sur l'appareil, puis repart au retour du réseau par
//      comparer-et-échanger (`rev` de la ligne lue dans la requête d'écriture) — une seule fois.
//  Aucune fixture réelle : tout est inventé (le banc vit dans le dépôt, PUBLIC).
//  Lancer : node scripts/bancs/hors-ligne-ecrans.cjs  (BANC_PORT, BANC_TAILLES=390, BANC_THEME=clair, BANC_DIST=<dist d'avant>, SHOTS=<dossier>)
// ════════════════════════════════════════════════════════════════════════════
const http = require('http'), fs = require('fs'), path = require('path');
const { servir } = require('./_minipgrest.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lireCoffrePage } = require('./_coffre.cjs');

const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4967;
// (23 déc.) `BANC_THEME=clair` (ou sombre) : l'apparence choisie (`vrm_apparence`) ; sans rien, le défaut de l'app (sombre).
const THEME = /^(clair|sombre)$/.test(process.env.BANC_THEME || '') ? process.env.BANC_THEME : '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };

const UID = '11111111-2222-3333-4444-555555555555';
const JETON = (() => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256' }) + '.' + b({ sub: UID, aal: 'aal1', role: 'authenticated' }) + '.sig'; })();
// Le jeton RENOUVELÉ : un autre jeton du même vendeur (le vrai serveur en rend toujours un neuf ; rendre le même empêchait la porte
// de refaire sa vérification au retour du réseau — elle attend que la session CHANGE).
let _renouvellements = 0;
const jetonNeuf = () => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'); return b({ alg: 'HS256' }) + '.' + b({ sub: UID, aal: 'aal1', role: 'authenticated', iat: ++_renouvellements }) + '.sig'; };
// Un jeton du banc : signé « sig », le vendeur UID (le premier, ou un renouvelé).
const jetonDuBanc = (a) => { const m = /Bearer\s+([^.\s]+)\.([^.\s]+)\.sig$/.exec(String(a || '')); if (!m) return false; try { return JSON.parse(Buffer.from(m[2], 'base64url').toString()).sub === UID; } catch (_) { return false; } };
const SESSION = { access_token: JETON, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeuse@exemple.fr' }, totp: [] };
const VID = '900000001';
const COMPTE = { vinted_user_id: VID, login: 'compte-de-banc', owner: UID, access_token: 'x', refresh_token: 'x', csrf_token: 'x', updated_at: new Date().toISOString(), created_at: new Date().toISOString() };
const iso = (ms) => new Date(ms).toISOString();
const jour = (d) => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const meta = (data) => { const m = {}; for (const [k, v] of Object.entries(data || {})) if (v == null || typeof v !== 'object') { if (String(v).length <= 600) m[k] = v; } return m; };
const ligne = (id, data) => ({ id, owner: UID, data, meta: meta(data), updated_at: iso(Date.now()) });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNoaGhgwA6Yh5QEAN5ZA/UFPq9aAAAAAElFTkSuQmCC', 'base64');

const VENTE = { transaction_id: 70001, title: 'Nike Air Max 1 banc', status: 'Le paiement a été validé', transaction_user_status: 'needs_action',
  price: { amount: '60.0', currency_code: 'EUR' }, date: iso(Date.now() - 864e5), item_id: 8100009 };
const VENTE_FAITE = { transaction_id: 70003, title: 'Reebok Club C banc', status: 'Commande finalisée', transaction_user_status: 'completed',
  price: { amount: '45.0', currency_code: 'EUR' }, date: iso(Date.now() - 3 * 864e5), item_id: 8100010 };
const ACHAT = { transaction_id: 80001, title: 'Puma Suede achat banc', status: 'Le colis est arrivé au point relais', transaction_user_status: 'needs_action',
  price: { amount: '38.0', currency_code: 'EUR' }, date: iso(Date.now() - 4 * 864e5) };
const TRACK = { status: 'available', statusLabel: 'Arrivé au point de retrait', code: '4321', lieu: 'Tabac du Port Cancale', carrier: 'mondial_relay',
  suivi: 'MR999000111', artTitle: '', receivedAt: iso(Date.now() - 3600e3), limite: jour(5) };
const ROWS = [
  ligne('main', {}),
  ligne(`harvest_${VID}_orders_sold`, { capturedAt: iso(Date.now()), payload: { my_orders: [VENTE, VENTE_FAITE] } }),
  ligne(`harvest_${VID}_orders_purchased`, { capturedAt: iso(Date.now()), payload: { my_orders: [ACHAT] } }),
  ligne('email_track_mondial_relay_MR999000111', TRACK),
  ligne('panel_colis_relais', {}),
  ligne(`harvest_${VID}_listings`, { capturedAt: iso(Date.now()), complet: true, payload: { items: [
    { id: 8100001, title: 'Asics Gel Kayano banc', price: { amount: '70.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: { id: 1, url: 'https://images1.vinted.net/t/banc/f800/1.jpeg?s=a' }, brand_title: 'Asics', size_title: '42', created_at_ts: Math.floor(Date.now() / 1000) - 86400 },
    { id: 8100002, title: 'New Balance 550 banc', price: { amount: '85.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: { id: 2, url: 'https://images1.vinted.net/t/banc/f800/2.jpeg?s=b' }, brand_title: 'New Balance', size_title: '43', created_at_ts: Math.floor(Date.now() / 1000) - 2 * 86400 },
  ], pagination: { total_entries: 2 } } }),
];
// Les repères cherchés sur chaque écran : ce que l'écran montrait EN LIGNE doit rester HORS LIGNE.
const REPERES = ['Nike Air Max 1 banc', 'Reebok Club C banc', 'Puma Suede achat banc', 'Asics Gel Kayano banc', 'New Balance 550 banc',
  '4321', 'Tabac du Port Cancale', 'MR999000111', '60,00', '45,00', '38,00', '70,00', '85,00'];
const ECRANS = [
  { nom: 'aujourdhui', aller: '?tab=journee' },
  { nom: 'stock', aller: '?tab=garage' },
  { nom: 'ventes', aller: '?tab=ventes' },
  { nom: 'colis', aller: '?tab=colis' },
  { nom: 'achats', aller: '?tab=achats' },
  { nom: 'retraits', aller: '?tab=retraits' },
  { nom: 'fiche', aller: '?tab=annonces', fiche: true },
].filter((e) => !process.env.BANC_ECRANS || process.env.BANC_ECRANS.split(',').includes(e.nom));

const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

async function brancher(ctx, etat) {
  const json = (route, d, extra) => route.fulfill({ status: 200, contentType: 'application/json', headers: Object.assign({ 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' }, extra || {}), body: JSON.stringify(d) });
  await ctx.route(/supabase\.co\/rest\/v1\//, (route) => {
    const req = route.request(); const u = decodeURIComponent(req.url()); const h = req.headers();
    if (etat.hors) { if (req.method() !== 'GET' && req.method() !== 'OPTIONS') (etat.ecritsHors = etat.ecritsHors || []).push(req.method() + ' ' + u.slice(0, 120)); return route.abort('internetdisconnected'); }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (/select=owner/.test(u) && !/rpc/.test(u)) return json(route, []);
    if (req.method() !== 'GET') {
      (etat.ecrits = etat.ecrits || []).push({ m: req.method(), u, corps: req.postData() || '' });
      return json(route, []);
    }
    if (!jetonDuBanc(h.authorization)) return json(route, []);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return json(route, [COMPTE]);
    if (/\/rest\/v1\/rpc\//.test(u)) return json(route, null);
    if (!/\/rest\/v1\/app_data/.test(u)) return json(route, [], { 'content-range': '*/0' });
    const r = servir(etat.rows, req.url(), h);
    return json(route, r.body, { 'content-range': r.range });
  });
  await ctx.route(/supabase\.co\/auth\/v1\//, (route) => {
    if (etat.retour) etat.retour.push('auth ' + (etat.hors ? 'coupé' : 'servi'));
    if (etat.hors) return route.abort('internetdisconnected');
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ access_token: jetonNeuf(), refresh_token: 'r', expires_in: 3600, user: SESSION.user }) });
  });
  await ctx.route(/\/api\//, (route) => {
    const u = route.request().url();
    if (etat.retour) etat.retour.push(u.replace(/^https?:\/\/[^/]+/, '').slice(0, 50) + ' ' + (etat.hors ? 'coupé' : 'servi'));
    if (etat.hors) return route.abort('internetdisconnected');
    return route.fulfill({ status: 200, contentType: 'application/json',
      body: /mode=abonnement/.test(u) ? JSON.stringify({ ok: true, acces: true, statut: 'active', configure: true }) : /mode=confidentialite/.test(u) ? JSON.stringify({ ok: true, uid: UID }) : '{}' }).catch(() => {});
  });
  await ctx.route(/vinted\.net|fonts\.(googleapis|gstatic)\.com|jsdelivr|cdnjs/, (route) => route.abort());
  await ctx.route(/images\d*\.vinted\.net\//, (route) => (etat.hors ? route.abort('internetdisconnected') : route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG })));
}

const aller = (pg, cible) => pg.evaluate((c) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: c })), cible);
// Ce que l'écran montre : les repères présents (texte de la page, feuilles comprises), squelettes, phrases interdites.
const lireEcran = (pg, reperes, fiche = false) => pg.evaluate(([R, fiche]) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.opacity !== '0'; };
  const txt = document.body.innerText || '';
  const main = document.querySelector('.vrm-main') || document.body;
  const b = document.querySelector('[data-hors-ligne-badge]');
  return {
    ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'),
    reperes: R.filter((x) => txt.includes(x)),
    squelettes: [...(fiche ? document.body : main).querySelectorAll('.n-os, .n-v4-os, .vrm-sq-barre, [data-demarrage-attente], [data-squelette], [data-v2-bloc-attente]')].filter((e) => vis(e) && !(fiche && main.contains(e))).length,
    pasLu: (txt.match(/(n.a pas pu lire[^.\n]{0,40}|pas pu lire[^.\n]{0,40}|Je n.arrive pas à joindre)/i) || [null])[0],
    aJour: (txt.match(/(tout est à jour|à jour ✓|tout est synchronisé|données à jour)/i) || [null])[0],
    badges: [...document.querySelectorAll('[data-hors-ligne-badge]')].filter(vis).length,
    badgeTexte: b ? b.innerText.replace(/\s+/g, ' ').trim() : '',
    badgeVu: b ? b.getAttribute('data-hors-ligne-vu') : null,
    debordement: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
}, [reperes, fiche]);

async function visiter(pg, e, enLigne) {
  if (e.fiche) {
    await aller(pg, e.aller); await pg.waitForTimeout(1200);
    await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '1' })));
  } else await aller(pg, e.aller);
  await pg.waitForTimeout(enLigne ? 4500 : 5500);
}

async function main() {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const SHOTS = process.env.SHOTS || require('os').tmpdir();
  // H0 — chaque morceau du build tient sous la borne du réchauffage du service worker (public/sw.js `MAX_MORCEAUX_HL`) : au-delà,
  // les derniers ne sont JAMAIS rangés et leur écran, rouvert sans réseau, dit « Mettre à jour VRM ».
  try {
    const borne = Number((/const MAX_MORCEAUX_HL = (\d+)/.exec(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8')) || [])[1]);
    const n = JSON.parse(fs.readFileSync(path.join(DIST, 'hors-ligne-assets.json'), 'utf8')).fichiers.length;
    dit(Number.isFinite(borne) && n <= borne, `H0 les ${n} morceaux du build tiennent sous la borne du service worker (${borne})`);
  } catch (e) { dit(false, 'H0 la borne du service worker et la liste des morceaux se lisent', String(e && e.message).slice(0, 120)); }
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }].filter((v) => !process.env.BANC_TAILLES || process.env.BANC_TAILLES.split(',').includes(String(v.width)))) {
      const T = vp.width < 600 ? '📱 390' : '🖥️ 1512';
      console.log(`\n── ${T}`);
      const ctx = await nav.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const etat = { hors: false, rows: JSON.parse(JSON.stringify(ROWS)) };
      try {
        await brancher(ctx, etat);
        await ctx.addInitScript(([s, uid, th]) => { try { if (!localStorage.getItem('vrm_session')) localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', uid); if (th) localStorage.setItem('vrm_apparence', JSON.stringify(th)); } catch (_) {} }, [SESSION, UID, THEME]);
        const pg = await ctx.newPage();
        const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 140))); pg.on('crash', () => console.log('  (la page a planté — mémoire de la machine ?)')); pg.on('close', () => console.log('  (page fermée)'));
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        await pg.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready).catch(() => {});
        if (!(await pg.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)))) await pg.reload({ waitUntil: 'domcontentloaded' });
        // Une ouverture COMPLÈTE en ligne : la porte vérifiée (laissez-passer), la photo de Ma journée écrite (chiffrée).
        for (let i = 0; i < 40 && !(await lireCoffrePage(pg, UID, 'vrm_hl_photo_' + UID)); i++) await pg.waitForTimeout(500);
        await pg.waitForTimeout(1500);
        // EN LIGNE : chaque écran, ses repères.
        const vu = {};
        for (const e of ECRANS) {
          await visiter(pg, e, true);
          vu[e.nom] = await lireEcran(pg, REPERES);
          await pg.screenshot({ path: path.join(SHOTS, `hle-${vp.width}-1-${e.nom}-en-ligne.png`) }).catch(() => {});
          await pg.keyboard.press('Escape').catch(() => {});
        }
        console.log('  en ligne :', JSON.stringify(Object.fromEntries(Object.entries(vu).map(([k, v]) => [k, v.reperes.length]))));
        const vides = Object.entries(vu).filter(([, v]) => !v.reperes.length).map(([k]) => k);
        dit(!vides.length, `${T} en ligne : chaque écran montre des données du banc`, vides.join(', '));
        await aller(pg, '?tab=journee'); await pg.waitForTimeout(2500);

        // La coquille de l'app rangée par le service worker (sa page ET chacun de ses fichiers) : sans elle, une ouverture sans
        // réseau ne peut pas démarrer — l'état, jamais un délai fixe.
        const coquille = async () => pg.evaluate(async () => { try { const c = await caches.open('vrm-shell-v6'); const r = await c.match('/'); if (!r) return false;
          const h = await r.text(); const noms = h.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || []; if (!noms.length) return false;
          for (const n of noms) if (!(await c.match(n))) return false; return true; } catch (_) { return false; } }).catch(() => false);
        let pret = false; for (let i = 0; i < 60 && !(pret = await coquille()); i++) await pg.waitForTimeout(500);
        if (!pret) console.log('  (coquille pas encore rangée par le service worker)');
        // HORS LIGNE : réseau coupé, jeton expiré, rechargement.
        await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('vrm_session')); s.expires_at = Date.now() - 3600e3; localStorage.setItem('vrm_session', JSON.stringify(s)); });
        etat.hors = true; await ctx.setOffline(true);
        await pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        await pg.waitForFunction(() => document.querySelector('[data-hors-ligne-badge]'), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(3000);
        for (const e of ECRANS) {
          await visiter(pg, e, false);
          const h = await lireEcran(pg, REPERES, !!e.fiche);
          await pg.screenshot({ path: path.join(SHOTS, `hle-${vp.width}-2-${e.nom}-hors-ligne.png`) }).catch(() => {});
          const manque = vu[e.nom].reperes.filter((x) => !h.reperes.includes(x));
          if (process.env.SONDE_HL && manque.length) console.log('SONDE', e.nom, JSON.stringify(await pg.evaluate(() => (async () => ({ manquees: (window.__vrmLecturesManquees || []).filter((u) => !/select=owner|meta->>majAt/.test(decodeURIComponent(u))).map((u) => decodeURIComponent(u).replace(/^https?:\/\/[^/]+/, '').slice(0, 220)),
            lect: await new Promise((res) => { const o = indexedDB.open('vrm-lectures'); o.onsuccess = () => { try { const r = o.result.transaction('r', 'readonly').objectStore('r').getAllKeys(); r.onsuccess = () => res(r.result.map((k) => decodeURIComponent(String(k)).replace(/^[^|]*\|https?:\/\/[^/]+/, '').slice(0, 160)).filter((k) => /orders|email_track|harvest_\*/.test(k))); r.onerror = () => res([]); } catch (_) { res(['x']); } }; o.onerror = () => res([]); }),
            copies: await new Promise((res) => { const o = indexedDB.open('vrm_copies'); o.onsuccess = () => { try { const r = o.result.transaction('lignes', 'readonly').objectStore('lignes').getAllKeys(); r.onsuccess = () => res(r.result.map(String).map((k) => k.replace(/^[^|]*\|/, '')).slice(0, 30)); r.onerror = () => res([]); } catch (_) { res(['x']); } }; o.onerror = () => res([]); }) }))())));
          dit(!manque.length && h.squelettes === 0 && !h.pasLu, `${T} H1 ${e.nom} hors ligne : ce qu'il montrait en ligne (${vu[e.nom].reperes.length} repères), sans squelette ni « pas pu lire »`,
            JSON.stringify({ manque, squelettes: h.squelettes, pasLu: h.pasLu, ecran: h.ecran }));
          const heure = h.badgeVu && /^\d\d:\d\d$/.test(h.badgeVu) ? h.badgeVu : null;
          dit(h.badges === 1 && !!heure && h.badgeTexte.includes(heure), `${T} H2 ${e.nom} : UN badge qui dit l'heure des données à l'écran`, JSON.stringify({ badges: h.badges, texte: h.badgeTexte, vu: h.badgeVu }));
          dit(!h.aJour, `${T} H3 ${e.nom} : jamais « à jour » hors ligne`, h.aJour || '');
          dit(!h.debordement, `${T} ${e.nom} : aucun débordement`);
          await pg.keyboard.press('Escape').catch(() => {});
        }

        // H5 — un geste hors ligne : « Retiré » sur le code 4321 (Achats → à retirer).
        await aller(pg, '?tab=retraits'); await pg.waitForTimeout(3500);
        // (reprise du 22 déc. soir) Le geste « Retiré » selon le design servi : le bouton de la carte d'avant, la rangée longue, la
        // ligne d'Achats, ou le guichet ouvert par le billet (le code) — toujours SON toucher, jamais un geste simulé.
        const SEL_RETIRE = '[data-gc-retirer]:visible, [data-colis-retire]:visible, [data-rp-longue-retire]:visible, [data-av-retire]:visible, [data-rp-verif-geste="retire"]:visible, [data-qr-plein-retirer]:visible, [role="dialog"] button:has-text("Retiré"), [role="dialog"] button:has-text("retiré")';
        const bouton = pg.locator(SEL_RETIRE).first();
        // Sans bouton sur la carte : le comptoir (design d'avant), puis le billet du code (il ouvre le code en grand, qui porte « Retiré »).
        // (23 déc.) Au téléphone, la carte d'Achats n'a PAS de bouton « Retiré » (Julien, 19 déc. : « Retiré » est le bouton du
        // comptoir, la rangée l'ouvre) : le banc touche la carte d'un colis COMPTÉ (`data-av-compte="1"`), comme lui, puis « Retiré »
        // dans le comptoir (`data-gc-retirer`). Le bouton « Codes » de la tête ouvre le même comptoir.
        for (const ouvre of ['[data-rp-comptoir]:visible', '[data-rp-billet]:visible', '[data-av-rangee][data-av-compte="1"]:visible', '[data-achats-tete-codes]:visible']) {
          if (await bouton.count().catch(() => 0)) break;
          await pg.locator(ouvre).first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(1500);
        }
        const aBouton = await bouton.count().catch(() => 0);
        let fait = false;
        if (aBouton) { await bouton.click({ timeout: 4000 }).then(() => { fait = true; }).catch(() => {}); await pg.waitForTimeout(800);
          const conf = pg.locator('[role="dialog"] button:has-text("Retiré"), [role="dialog"] button:has-text("Oui")').first(); if (await conf.count().catch(() => 0)) await conf.click({ timeout: 3000 }).catch(() => {});
          await pg.waitForTimeout(1500); }
        await pg.screenshot({ path: path.join(SHOTS, `hle-${vp.width}-3-retire-hors-ligne.png`) }).catch(() => {});
        const attente = await pg.evaluate(async () => { const b = document.querySelector('[data-hors-ligne-badge]'); return b ? Number(b.getAttribute('data-gestes-attente') || 0) : -1; });
        dit((etat.ecritsHors || []).length === 0, `${T} H4 aucune écriture n'est partie vers la base hors ligne`, JSON.stringify((etat.ecritsHors || []).slice(0, 3)));
        dit(fait && attente >= 1, `${T} H5 « Retiré » hors ligne : le geste attend sur l'appareil`, JSON.stringify({ bouton: aBouton, fait, attente }));
        // Retour du réseau : le geste repart, une fois, comparer-et-échanger sur `rev`.
        const avant = (etat.ecrits || []).length;
        etat.retour = []; etat.hors = false; await ctx.setOffline(false);
        await pg.evaluate(() => { window.dispatchEvent(new Event('online')); window.dispatchEvent(new Event('vrm:sonde-reseau')); });
        let parti = false;
        for (let i = 0; i < 80 && !parti; i++) { await pg.waitForTimeout(500); parti = await pg.evaluate(() => !document.querySelector('[data-hors-ligne-badge]')).catch(() => false); }
        await pg.waitForTimeout(6000);
        const apres = (etat.ecrits || []).slice(avant).filter((w) => /app_data/.test(w.u) && /main/.test(w.u + w.corps));
        // (23 déc.) LE geste, pas la ligne entière : `main` porte toujours les clés `vrm_colis_collected` / `vinted_pickup_done`
        // (même vides) et le code 4321 ailleurs — l'ancienne règle passait verte SANS geste fait (390, « bouton: 0 »). Ici : une
        // écriture dont `vrm_colis_collected` (ou `vinted_pickup_done`) contient CE colis (son n° de suivi, ou SA transaction).
        const porteRetrait = (corps) => { try { const d = JSON.parse(corps); const o = (d && d.data) || d || {};
          return ['vrm_colis_collected', 'vinted_pickup_done'].some((k) => o[k] != null && /MR999000111|80001/.test(JSON.stringify(o[k]))); } catch (_) { return false; } };
        const avecRetrait = fait ? apres.filter((w) => porteRetrait(w.corps)) : [];
        const cas = avecRetrait.filter((w) => /rev=eq\.|data->>rev|"rev"/.test(w.u + w.corps));
        dit(parti, `${T} le réseau revient : le badge part`, parti ? '' : JSON.stringify({ requetes: (etat.retour || []).slice(0, 12), onLine: await pg.evaluate(() => navigator.onLine).catch(() => null) }));
        dit(avecRetrait.length >= 1 && cas.length === avecRetrait.length, `${T} H5 au retour, le geste repart par comparer-et-échanger (rev)`, JSON.stringify({ fait, avecRetrait: avecRetrait.length, cas: cas.length, ecrits: apres.map((w) => w.m + ' ' + w.u.slice(0, 90)) }).slice(0, 400));
        dit(erreurs.length === 0, `${T} aucune erreur d'app`, erreurs.join(' | '));
      } catch (e) { dit(false, `${T} le banc a pu s'exécuter`, String(e && e.message).split('\n')[0].slice(0, 200)); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ hors-ligne-ecrans : ${ko} rouge(s)` : '\n✅ hors-ligne-ecrans : tout est vert');
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
