// ════════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE COMME VINTED » (11 déc., lot vestiaire-egalite-11dec, ext. 5.610.0)
//  Julien : « Vestiaire Collective doit être traité comme Vinted ». Deux moitiés, données INVENTÉES (dépôt public) :
//   N  L'APP ENTIÈRE (dist/, harnais `nouveau-vendeur`) sur une base servie à la forme réelle : cinq annonces Vestiaire
//      au MÊME titre — F (photo au filigrane du dossier 37), W (pas encore lue, un dossier filigrané l'attend), S et T
//      (lues sans filigrane), I (référence VRM-12) :
//        N1 F prend le N° 37 du dossier (`par: 'filigrane'`), jamais un N° neuf ;
//        N2 W n'a AUCUN N° à ce passage (pas su) ;
//        N3 S et T : deux N° neufs, distincts, au-dessus de tout N° servi ;
//        N4 I garde 12 (identité) — rien n'est écrit pour elle ;
//        N5 Annonces : les rangées Vestiaire portent 37 et 12 (data-eg-numero) ; aucune erreur JS.
//   P  LA PAGE VESTIAIRE (une fausse page vestiairecollective.com, le VRAI vc-infos.js + vrm-ui.js, le VRAI fond dans un vm
//      relié par `chrome.runtime.sendMessage`) :
//        P1 la vignette de SON article 37 porte la plaque « N° 37 » ; P2 celle de son article 41 aussi (et son mini) ;
//        P3 l'article d'un autre vendeur au même titre : aucune plaque ; P4 la page d'UN article : la plaque fixe ;
//        P5 aucune requête vers Vestiaire, aucune écriture.
//  390 px tactile et 1512 px, clair et sombre. `SHOTS=dossier` : une capture par temps (à REGARDER, §6.2).
//  `LARGEURS`, `THEMES` restreignent. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9600 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { faireFond } = require(path.join(__dirname, '..', '_fond-vm.cjs'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SHOTS = process.env.SHOTS || '';
const EXT = path.join(__dirname, '..', '..', 'vinted-sync-extension');
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };
const now = Date.now(), h = (n) => new Date(now - n * 3600e3).toISOString();
const MOI = '70000001';
const TITRE = 'Baskets cuir blanc inventées';
const IMG = (n) => `https://images.vestiairecollective.com/produit/${n}-1_1.jpg`;
const it = (id, o = {}) => ({ titre: TITRE, statut: 'on_sale', misEnLigne: h(4), vueDepuis: h(4), compte: MOI, photo: IMG(id), prix: { valeur: 120, devise: 'EUR', cle: 'price' }, ...o });
const F = '85000001', W = '85000002', S = '85000003', T = '85000004', I = '85000005';
const jeu = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: h(0) }, vrm_visite_vue: { at: h(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' },
    vinted_used_numeros: [1, 2, 3, 4, 5, 12, 37, 38],
    vrm_fiches_neuves: {
      f37: { id: 'f37', numero: '37', marquees: true, marqueId: 4242, creeAt: h(30), titre: 'Dossier inventé 37' },
      f38: { id: 'f38', numero: '38', marquees: true, marqueId: 4243, creeAt: h(30), titre: 'Dossier inventé 38' },
    } } },
  { id: 'vc_session', data: { capturedAt: h(0.01), id: MOI, at: h(0.01), comptes: { [MOI]: h(0.01) }, source: 'page' } },
  { id: 'vc_listings', data: { capturedAt: h(0.02), complet: true, total: 5, liens: {}, items: { [F]: it(F), [W]: it(W, { misEnLigne: h(2), vueDepuis: h(2) }), [S]: it(S), [T]: it(T), [I]: it(I, { ref: '12' }) } } },
  { id: 'vc_ventes', data: { capturedAt: h(0.02), ventes: {}, lectures: { ventes: { at: h(0.02), complet: true } } } },
  { id: 'photo_marque_vc', data: { type: 'photo_marques', capturedAt: h(0.1), payload: { version: 1, marques: { [F]: 'k4242' }, sans: { [S]: now, [T]: now } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: h(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: h(0.02), payload: { my_orders: [] } } },
];
const SVG_ART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#EDEBE7"/><path d="M14 78c10-2 22-10 30-22 4-6 12-8 18-4l10 7c8 5 18 8 30 8 6 0 8 4 8 9v6H14z" fill="#3A3A40"/></svg>';
async function capture(pg, nom) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); }
const numDe = (x) => String(x && typeof x === 'object' ? x.numero : x || '');

async function passeApp(nav, { W: L, theme }) {
  const sombre = theme === 'sombre', Tg = `[${L}px ${theme}]`, k = `${L}-${theme}`;
  const base = { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(nav, { W: L, sombre, base, tab: 'annonces' });
  const pg = o.pg;
  await pg.route(/images\.vestiairecollective\.com\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_ART }));
  // La numérotation part seule (coque) ; on attend qu'elle ait écrit la carte Vestiaire.
  let carte = {};
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    try { carte = JSON.parse(await pg.evaluate(() => localStorage.getItem('vrm_vc_numeros') || '{}')) || {}; } catch (_) { carte = {}; }
    if (numDe(carte[F]) && numDe(carte[S]) && numDe(carte[T])) break;
    await pg.waitForTimeout(500);
  }
  await pg.waitForTimeout(1500);
  try { carte = JSON.parse(await pg.evaluate(() => localStorage.getItem('vrm_vc_numeros') || '{}')) || {}; } catch (_) {}
  dit(numDe(carte[F]) === '37' && carte[F] && carte[F].par === 'filigrane', `${Tg} N1 l’annonce au filigrane du dossier 37 prend 37 (par filigrane)`, JSON.stringify(carte[F]));
  dit(!numDe(carte[W]), `${Tg} N2 pas encore lue, un dossier filigrané l’attend : aucun N° à ce passage`, JSON.stringify(carte[W]));
  const s = Number(numDe(carte[S])), t = Number(numDe(carte[T]));
  dit(s > 38 && t > 38 && s !== t, `${Tg} N3 lues sans filigrane : deux N° neufs distincts au-dessus de tout N° servi`, `${s}, ${t}`);
  dit(!carte[I], `${Tg} N4 la référence VRM-12 garde son N° : rien n’est écrit pour elle`, JSON.stringify(carte[I]));
  // L'écran Annonces : les rangées Vestiaire et leur N°.
  await pg.waitForSelector('[data-eg-numero]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  const choix = pg.locator('[data-eg-site-choix="vestiaire"]').first();
  if (await choix.isVisible().catch(() => false)) { await choix.click().catch(() => {}); await pg.waitForTimeout(800); }
  const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-eg-numero]')].map((e) => ({ n: e.getAttribute('data-eg-numero'), s: e.getAttribute('data-eg-sites') || '' })));
  const vc = rangs.filter((r) => /vestiaire/i.test(r.s));
  dit(vc.some((r) => r.n === '37') && vc.some((r) => r.n === '12'), `${Tg} N5 Annonces : les rangées Vestiaire portent 37 et 12`, JSON.stringify(vc));
  dit(!o.journal.erreurs.length, `${Tg} N6 aucune erreur JS`, o.journal.erreurs.join(' | '));
  await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await capture(pg, `${k}-1-annonces-vestiaire`);
  await o.ctx.close();
}

// ── LA PAGE VESTIAIRE ───────────────────────────────────────────────────────
const pageVc = (sombre, article) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;font:15px/1.4 -apple-system,system-ui,sans-serif;background:${sombre ? '#121214' : '#fff'};color:${sombre ? '#eee' : '#111'}}
header{padding:14px 16px;font-weight:700;letter-spacing:.08em;border-bottom:1px solid ${sombre ? '#333' : '#e5e5e5'}}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px;padding:16px}.c a{display:block;color:inherit;text-decoration:none}
.c img{width:100%;aspect-ratio:1;object-fit:cover;background:#EDEBE7;border-radius:6px}.c p{margin:6px 0 0;font-size:13px}
.art{padding:16px;display:flex;gap:16px;flex-wrap:wrap}.art img{width:min(100%,420px);aspect-ratio:1;background:#EDEBE7}</style></head><body>
<header>VESTIAIRE (page inventée du banc)</header>
${article ? `<div class="art"><img alt="" src="${IMG('85000001')}"><div><h1 style="font-size:20px">${TITRE}</h1><p>120 €</p></div></div>` : ''}
<div class="g">
 <div class="c"><a href="/women-shoes/sneakers/marque/baskets-cuir-85000001.shtml"><img alt="" src="${IMG('85000001')}"><p>${TITRE}</p><p>120 €</p></a></div>
 <div class="c"><a href="/women-shoes/sneakers/marque/baskets-cuir-85000006.shtml"><img alt="" src="${IMG('85000006')}"><p>${TITRE}</p><p>140 €</p></a></div>
 <div class="c"><a href="/women-shoes/sneakers/marque/baskets-cuir-85000099.shtml"><img alt="" src="${IMG('85000099')}"><p>${TITRE} (autre vendeur)</p><p>110 €</p></a></div>
</div></body></html>`;
async function passePage(nav, { W: L, theme }) {
  const sombre = theme === 'sombre', Tg = `[${L}px ${theme}]`, k = `${L}-${theme}`;
  const lignes = {
    main: { vinted_annonce_numeros: {}, vrm_vc_numeros: { 85000001: { numero: '37', par: 'filigrane' }, 85000006: { numero: '41', auto: true } }, vrm_vc_liens: {}, vrm_articles_sites: { 'Vestiaire:85000006': { min: '95' } } },
    vc_listings: { items: { 85000001: { titre: TITRE, compte: MOI }, 85000006: { titre: TITRE, compte: MOI } }, liens: {} },
    vc_ventes: { ventes: {} },
  };
  for (const article of [false, true]) {
    const url = article ? 'https://fr.vestiairecollective.com/women-shoes/sneakers/marque/baskets-cuir-85000001.shtml' : 'https://fr.vestiairecollective.com/members/profile-70000001.shtml?tab=items';
    const fond = faireFond({ lignes, store: { vrmVcOnglets: { 8: { compte: MOI, at: Date.now() } } }, onglets: [{ id: 8, url, status: 'complete' }] });
    const tel = L < 600;
    const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light' });
    const pg = await ctx.newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
    const vers = [];
    await pg.route('**/*', (r) => {
      const u = r.request().url();
      if (/images\.vestiairecollective\.com\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_ART });
      if (u.split('#')[0] === url) return r.fulfill({ status: 200, contentType: 'text/html', body: pageVc(sombre, article) });
      vers.push(u); return r.fulfill({ status: 404, body: '' });
    });
    await pg.exposeFunction('__vrmFond', (msg) => fond.envoyer(msg, { tab: { id: 8, url }, frameId: 0, url }));
    await pg.addInitScript(() => {
      window.chrome = { runtime: { id: 'banc', lastError: undefined, sendMessage: (msg, cb) => { window.__vrmFond(msg).then((r) => cb && cb(r)); }, onMessage: { addListener() {} }, getURL: (p) => p },
        i18n: { getUILanguage: () => 'fr' }, storage: { local: { get: (k, cb) => { const r = {}; if (cb) cb(r); return Promise.resolve(r); }, set: (o, cb) => { if (cb) cb(); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    });
    await pg.goto(url, { waitUntil: 'domcontentloaded' });
    for (const f of ['vrm-ui.js', 'vrm-mots.js', 'vc-infos.js']) await pg.addScriptTag({ content: fs.readFileSync(path.join(EXT, f), 'utf8') }).catch((e) => erreurs.push(f + ' : ' + e.message));
    await pg.waitForSelector('[data-vrm-vcn]', { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => {
      const de = (id) => { const a = document.querySelector(`a[href*="-${id}.shtml"]`); const c = a && a.closest('.c'); const p = c && c.querySelector('[data-vrm-vcn]'); return p ? p.getAttribute('data-vrm-vcn') : ''; };
      const fixe = document.querySelector('[data-vrm-vcn-page]');
      return { a37: de('85000001'), a41: de('85000006'), autre: de('85000099'), page: fixe ? fixe.getAttribute('data-vrm-vcn') : '', n: document.querySelectorAll('[data-vrm-vcn]').length };
    });
    const T2 = `${Tg} ${article ? 'page d’un article' : 'liste'}`;
    dit(r.a37 === '37', `${T2} P1 sa vignette 37 porte la plaque « N° 37 »`, JSON.stringify(r));
    dit(r.a41 === '41', `${T2} P2 sa vignette 41 porte la plaque « N° 41 » (prix mini dans la plaque)`, JSON.stringify(r));
    dit(!r.autre, `${T2} P3 l’article d’un autre vendeur au même titre : aucune plaque`, JSON.stringify(r));
    if (article) dit(r.page === '37', `${T2} P4 la page de l’article : plaque fixe « N° 37 »`, JSON.stringify(r));
    dit(!erreurs.length && !vers.filter((u) => /vestiairecollective\.com/.test(u) && !/\.shtml|favicon/.test(u)).length && !(fond.j.posts || []).length, `${T2} P5 aucune erreur, aucune requête vers Vestiaire, aucune écriture`, JSON.stringify({ erreurs, vers: vers.slice(0, 5) }));
    await capture(pg, `${k}-2-page-vestiaire${article ? '-article' : ''}`);
    await ctx.close();
  }
}

(async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const L of LARGEURS) for (const theme of THEMES) {
      try { await passeApp(nav, { W: L, theme }); } catch (e) { dit(false, `[${L}px ${theme}] l’app a levé`, e && e.message); }
      try { await passePage(nav, { W: L, theme }); } catch (e) { dit(false, `[${L}px ${theme}] la page a levé`, e && e.message); }
    }
  } finally { await nav.close().catch(() => {}); try { NV.srv.close(); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} banc vestiaire-egalite : ${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
