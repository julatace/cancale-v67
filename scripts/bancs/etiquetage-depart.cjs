// Banc : « COMMENCER AVEC L'ÉTIQUETAGE VRM ? » ET L'EMPLACEMENT N° (24 déc. 2026, lot etiquetage-depart)
// Julien : « Tu veux commencer avec l'étiquetage VRM ? Oui / Non » ; « un emplacement dédié pour chaque article, même sans
// numéro ; modifiable en cliquant dessus » ; « une énorme panoplie d'étiquetages différents ». Données INVENTÉES (dépôt public).
//   D1  une vendeuse neuve (aucun N°, 12 articles en ligne) : la question est dans Aujourd'hui, avec les neuf modèles et leur aperçu ;
//   D2  AVANT sa réponse : aucun N° n'est donné aux articles déjà là (retenue) ;
//   D3  « Plus tard » : rien n'est écrit dans les fiches, la question ne revient pas ;
//   D4  « Oui » (modèle « Par lettre de rangement », lettre A) : chaque article reçoit un N° distinct A1…A12, du plus ancien au plus récent ;
//   D5  Annonces : chaque rangée montre l'emplacement N° (« N° — » ou le N°) ; le toucher ouvre la saisie ;
//   Q   aucune erreur de page, aucun défilement de côté.
// `BANC_DIST=<dist>` l'arbre jugé ; `SHOT=prefixe` les captures (à REGARDER, jamais commitées) ; `LARGEURS=390,1512`.
//   node scripts/bancs/etiquetage-depart.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const PHOTOS = fs.readdirSync(path.join(__dirname, '..', '..', 'public', 'exemple')).filter((x) => /-400\.webp$/.test(x)).sort();
const ph = (k) => '/exemple/' + PHOTOS[k % PHOTOS.length];
const MODELES = ['Nike Air Max 90 noire', 'Adidas Samba OG blanche', 'Salomon XT-6 grise', 'New Balance 550 crème', 'Asics Gel-Kayano 14', 'Nike Dunk Low panda',
  'Adidas Campus 00s', 'Nike Air Force 1', 'New Balance 2002R', 'Adidas Gazelle bleue', 'Puma Speedcat rouge', 'Nike Vomero 5 beige'];
function base() {
  const items = MODELES.map((t, k) => ({ id: 8100000 + k, title: t + ' ' + (38 + (k % 8)), is_closed: false, is_hidden: false, is_draft: false, size_title: String(38 + (k % 8)),
    price: { amount: String(60 + k * 5) + '.0', currency_code: 'EUR' }, photo: { url: ph(k), high_resolution: { timestamp: Math.floor((AUJ - (30 - k) * 86400000) / 1000) } }, created_at_ts: Math.floor((AUJ - (30 - k) * 86400000) / 1000) }));
  return { main: { vinted_annonce_numeros: {}, vinted_used_numeros: [], vrm_je_vends: { choix: 'sneakers' }, vrm_numero_ecrit: { actif: false, choisi: new Date(AUJ - 86400000).toISOString(), depuis: new Date(AUJ - 86400000).toISOString() } },
    listings: [{ id: 'harvest_111_listings', data: { uid: '111', capturedAt: new Date(AUJ - 600000).toISOString(), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } }] };
}
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
function serveur() {
  return new Promise((res) => {
    const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; let f = path.join(DIST, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    s.listen(0, () => res(s));
  });
}
async function rendre(b, port, { tel, url, ls = {} }) {
  const B = base();
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: 'fr-FR', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (/id=eq\.main/.test(u)) return j([{ id: 'main', data: B.main }]);
    if (/id=like\.harvest_\*_listings/.test(u) || /id=eq\.harvest_111_listings/.test(u)) return j(B.listings);
    if (/id=like\.harvest_\*/.test(u)) return j(B.listings.map((r) => ({ ...r, captured: r.data.capturedAt, meta: { capturedAt: r.data.capturedAt } })));   // les captures (« rien lu » ne vaut pas « rien »)
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(({ m }) => { try { if (sessionStorage.getItem('banc_init')) return; sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} }, { m: { ...B.main, ...ls } });
  await pg.goto(`http://localhost:${port}/${url}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (process.env.SHOT) await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png`, fullPage: false }).catch(() => {}); };
const fiches = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); } catch (_) { return {}; } });
const toucher = async (pg, tel, sel) => { const el = pg.locator(sel).locator('visible=true').first(); await el.waitFor({ state: 'visible', timeout: 15000 }); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300); if (tel) await el.tap(); else await el.click(); await pg.waitForTimeout(400); };   // au centre : jamais sous la barre du bas

(async () => {
  const s = await serveur(); const port = s.address().port;
  const b = await chromium.launch({ executablePath: fs.existsSync(CHROMIUM) ? CHROMIUM : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const w of LARGEURS) {
      const tel = w < 800, nom = String(w);
      // D1–D3 : la question, rien de donné avant, « Plus tard ».
      let r = await rendre(b, port, { tel, url: '?tab=journee' });
      await r.pg.waitForSelector('[data-depart-etiquetage]', { timeout: 60000 }).catch(() => {});
      const carte = await r.pg.$('[data-depart-etiquetage]');
      if (carte) await carte.scrollIntoViewIfNeeded();
      await r.pg.waitForTimeout(800);
      await shot(r.pg, nom + '-depart');
      const ex = await r.pg.$$eval('[data-depart-etiquetage] [data-modele]', (l) => l.map((x) => [x.getAttribute('data-modele'), x.getAttribute('data-modele-exemple') || ''])).catch(() => []);
      dit(!!carte && ex.length === 9 && ex.every(([, e]) => e), `${nom} : D1 — « Commencer avec l’étiquetage VRM ? » dans Aujourd’hui, neuf modèles et leur aperçu`, JSON.stringify(ex));
      let f = await fiches(r.pg);
      dit(!Object.values(f).some((e) => e && e.numero), `${nom} : D2 — avant sa réponse, aucun N° donné aux articles déjà là`, JSON.stringify(Object.values(f).map((e) => e.numero)));
      if (carte) await toucher(r.pg, tel, '[data-depart-plus-tard]');
      await r.pg.waitForTimeout(2500);
      f = await fiches(r.pg);
      const plusTard = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_etiquetage_depart') || 'null'); } catch (_) { return null; } });
      dit(plusTard && plusTard.choix === 'plus-tard' && !Object.values(f).some((e) => e && e.numero) && !(await r.pg.$('[data-depart-etiquetage]')), `${nom} : D3 — « Plus tard » : aucun N°, la question ne revient pas`, JSON.stringify(plusTard));
      dit(!r.errs.length, `${nom} : Q — aucune erreur (Aujourd’hui)`, r.errs.slice(0, 2).join(' | '));
      await r.ctx.close();
      // D4 : « Oui » avec la lettre A.
      r = await rendre(b, port, { tel, url: '?tab=journee' });
      await r.pg.waitForSelector('[data-depart-etiquetage]', { timeout: 60000 }).catch(() => {});
      if (await r.pg.$('[data-depart-etiquetage]')) {
        await toucher(r.pg, tel, '[data-depart-etiquetage] [data-modele="lettre"]');
        await shot(r.pg, nom + '-depart-lettre');
        await toucher(r.pg, tel, '[data-depart-oui]');
        await r.pg.waitForTimeout(1500);
        const dOui = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_etiquetage_depart') || 'null'); } catch (_) { return null; } });
        dit(dOui && dOui.choix === 'oui', `${nom} : D4 — « Oui » est rangé (vrm_etiquetage_depart)`, JSON.stringify(dOui));
        await r.pg.goto(`http://localhost:${port}/?tab=annonces`, { waitUntil: 'domcontentloaded' });   // la numérotation des annonces (même session)
      }
      // Une navigation de l'app peut détruire le contexte pendant l'attente : on relit jusqu'à 90 s, chaque lecture ratée réessaie.
      for (let t0 = Date.now(); Date.now() - t0 < 90000;) {
        const nOk = await r.pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return Object.values(f).filter((e) => e && e.numero).length; } catch (_) { return 0; } }).catch(() => 0);
        if (nOk >= 12) break; await new Promise((x) => setTimeout(x, 1000));
      }
      f = await fiches(r.pg);
      const parId = Object.entries(f).filter(([, e]) => e && e.numero).sort((a, b) => Number(a[0]) - Number(b[0])).map(([, e]) => String(e.numero));
      dit(parId.length === 12 && new Set(parId).size === 12 && parId.join(',') === 'A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12', `${nom} : D4 — « Oui » : 12 N° distincts A1…A12, du plus ancien au plus récent`, parId.join(','));
      await r.pg.waitForTimeout(1200); await shot(r.pg, nom + '-apres-oui');
      await r.ctx.close();
      // D5 : l'emplacement N° sur Annonces (une vendeuse qui a dit « Plus tard » : des articles sans N° ⇒ « N° — »).
      r = await rendre(b, port, { tel, url: '?tab=annonces', ls: { vrm_etiquetage_depart: { choix: 'plus-tard', at: new Date(AUJ).toISOString(), arrivee: new Date(AUJ).toISOString() } } });
      await r.pg.waitForSelector('[data-ar-emplacement], [data-eg-modifier="numero"]', { timeout: 60000 }).catch(() => {});
      await r.pg.waitForTimeout(800);
      await shot(r.pg, nom + '-annonces-emplacement');
      const n = await r.pg.$$eval('[data-ar-emplacement], [data-eg-modifier="numero"]', (l) => l.filter((x) => x.getClientRects().length).length).catch(() => 0);
      dit(n > 0, `${nom} : D5 — l’emplacement N° est sur les rangées (${n})`);
      if (n) {
        await toucher(r.pg, tel, tel ? '[data-ar-emplacement]' : '[data-eg-modifier="numero"]');
        const champ = await r.pg.$('[data-ask-champ="numero-manuel"]');
        dit(!!champ, `${nom} : D5 — toucher l’emplacement ouvre la saisie du N° (champ visible)`);
        await r.pg.waitForTimeout(800);
        await shot(r.pg, nom + '-annonces-saisie');
      }
      const g = await r.pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(g.sw <= g.iw + 1 && !r.errs.length, `${nom} : Q — Annonces : pas de défilement de côté, aucune erreur`, JSON.stringify({ ...g, errs: r.errs.slice(0, 2) }));
      await r.ctx.close();
    }
  } finally { await b.close(); s.close(); }
  console.log(`\n${ko ? '❌' : '✅'} etiquetage-depart : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
