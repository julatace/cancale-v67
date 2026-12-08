require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PRIX MINI : EN LIGNE ET INVENDUES SEULEMENT » (8 déc.)
//  Julien : « On ne met pas de prix mini sur des articles vendus. »
//  390 px tactile (et 1512 px), clair ET sombre. Données INVENTÉES (le jeu de
//  `nouveau-vendeur.cjs`, comptes 111 et 222) + un 3e compte relu il y a 3 jours :
//   · 51000 N°1 : prix mini posé (réglée)          · 51001 N°2 : VENDUE (transaction → annonce),
//     Vinted la laisse ouverte                       · 51002 N°3 : masquée (`is_hidden`)
//   · 51003 N°4 : « vendue » à la main               · 51011 (compte 222) : la MÊME paire N°2,
//     publiée sur l'autre compte — son N° est vendu  · 52000, 52001 (compte 333) : « à confirmer »
//   L. Offres auto → « Prix mini manquants » : exactement les 7 annonces en ligne et invendues
//      (51004-51007, 51010, 51012, 51013), le nombre = la liste ; aucune vendue / masquée ;
//   A. « 2 à confirmer : lues il y a plus de 24 h » dit sous le titre ;
//   S. « Un par un » (pilule) ouvre l'atelier sur le prix mini : il compte les MÊMES 7 ;
//   F. pilules 44 px, aucun débordement, aucune erreur. Captures SHOTS — à REGARDER (§6.2).
//  §6.1 : sur origin/main, la paire N°2 du compte 222 (vendue) est listée ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-prix-mini-en-ligne');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const VERSION = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.342.0';
const PONT = (o) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, ext: 'banc-ext', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: '111', login: 'vendeuse_a' }, cmds: {} } });
    if (d.__vmr === 'cmd' || d.__vmr === 'exec') post({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: { ok: false } });
  });
  post({ __vmr: 'ready', version: o.version });
};
const ATTENDUS = ['51004', '51005', '51006', '51007', '51010', '51012', '51013'];
const JAMAIS = ['51000', '51001', '51002', '51003', '51011', '52000', '52001'];

(async () => {
  const NV = require('./nouveau-vendeur.cjs');
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const tag = `${W}-${theme}`, sombre = theme === 'sombre';
      const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
      const main = lignes.find((l) => l.id === 'main').data;
      main.vinted_offres_auto = true;
      const N = main.vinted_annonce_numeros;
      N['51000'].min = '45';
      N['51011'] = { numero: '2' };                                                    // la même paire, sur l'autre compte
      main.vinted_annonces_vendues = ['51003'];                                       // « vendue » à la main
      const l111 = lignes.find((l) => l.id === 'harvest_111_listings').data.payload.items;
      l111.find((a) => a.id === 51002).is_hidden = true;                              // masquée par Vinted
      const v = lignes.find((l) => l.id === 'harvest_111_orders_sold').data.payload.my_orders[1];   // 62001, « en cours d'acheminement »
      lignes.push({ id: 'harvest_111_txn_62001', data: { capturedAt: iso(0.01), payload: { transaction: { id: 62001, item_id: 51001, status: 230, status_title: v.status, status_updated_at: iso(2) } } } });
      // Le 3e compte : son dressing date de 3 jours ⇒ « à confirmer ».
      const vieux = (i) => ({ id: 52000 + i, title: `Asics Gel-Lyte III taille ${40 + i}`, price: { amount: '70.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, brand_title: 'Asics', size_title: String(40 + i), status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor(Date.now() / 1000) - 864000 });
      lignes.push({ id: 'harvest_333_listings', data: { capturedAt: iso(3), payload: { items: [vieux(0), vieux(1)] } } });
      const comptes = [...NV.JEU_COMPTES, { id: 3, vinted_user_id: '333', login: 'vendeuse_c', domain: 'www.vinted.fr', owner: NV.JEU_COMPTES[0].owner, updated_at: iso(0), created_at: iso(10) }];
      const base = { lignes, comptes, ecritures: 0 };
      const { ctx, pg, journal, tel } = await NV.ouvrir(nav, { W, sombre, base, tab: 'cat_annonces' });
      await pg.route('**/api/compte?mode=favoris*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, vue: {} }) }));
      await pg.addInitScript(PONT, { version: VERSION });
      try {
        await pg.goto(`http://localhost:${NV.PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' }); await attendre(1500);
        await pg.waitForSelector('[aria-label="Outils des annonces"]', { timeout: 20000 }).catch(() => {});
        await pg.click('[aria-label="Outils des annonces"]').catch(() => {});
        await pg.waitForSelector('[data-offres-auto-regler]', { timeout: 8000 }).catch(() => {});
        await pg.click('[data-offres-auto-regler]').catch((e) => dit(false, `O ${tag} : « Régler par paire » dans Outils`, e.message.split('\n')[0]));
        const ouvert = await pg.waitForSelector('[data-offres-auto-ecran] [data-pmm]', { timeout: 20000 }).then(() => true, () => false);
        dit(ouvert, `O ${tag} : Offres auto montre « Prix mini manquants »`);
        // Attendre que la liste soit décidée (ventes lues : pas « pas-su »).
        await pg.waitForFunction(() => { const s = document.querySelector('[data-pmm]'); return s && s.getAttribute('data-pmm') !== 'pas-su' && document.querySelectorAll('[data-pmm-ligne]').length > 0; }, null, { timeout: 20000 }).catch(() => {});
        await attendre(1500);
        const L = await pg.evaluate(() => ({ ids: [...document.querySelectorAll('[data-pmm-ligne]')].map((e) => e.getAttribute('data-pmm-ligne')).sort(),
          n: (document.querySelector('[data-pmm-nombre]') || { getAttribute: () => null }).getAttribute('data-pmm-nombre'),
          pilule: (document.querySelector('[data-pmm-mode="liste"] [data-pmm-n]') || { getAttribute: () => null }).getAttribute('data-pmm-n'),
          ac: (document.querySelector('[data-pmm-a-confirmer]') || { getAttribute: () => null }).getAttribute('data-pmm-a-confirmer'),
          acTxt: ((document.querySelector('[data-pmm-a-confirmer]') || {}).innerText || '').trim() }));
        dit(JSON.stringify(L.ids) === JSON.stringify(ATTENDUS), `L ${tag} : exactement les 7 annonces en ligne et invendues`, L.ids);
        dit(!JAMAIS.some((id) => L.ids.includes(id)), `L ${tag} : ni vendue (Vinted, à la main, même N° sur l’autre compte), ni masquée, ni réglée, ni « à confirmer »`, L.ids.filter((id) => JAMAIS.includes(id)));
        dit(L.n === String(L.ids.length) && L.pilule === L.n, `L ${tag} : le nombre (en-tête, pilule) = la liste`, L);
        dit(L.ac === '2' && /2 à confirmer/.test(L.acTxt) && /24 h/.test(L.acTxt), `A ${tag} : « 2 à confirmer : lues il y a plus de 24 h »`, L);
        await pg.locator('[data-pmm]').scrollIntoViewIfNeeded().catch(() => {}); await attendre(300);
        await pg.evaluate(() => { const s = document.querySelector('[data-pmm]'); if (s) window.scrollBy(0, s.getBoundingClientRect().top - 70); }); await attendre(400);
        await pg.screenshot({ path: path.join(SHOTS, `prix-mini-${tag}-1-liste.png`) });
        // 44 px, aucun débordement.
        const petits = await pg.evaluate(() => [...document.querySelectorAll('[data-pmm-modes] button')].filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.innerText));
        dit(!petits.length, `F ${tag} : pilules ≥ 44 px`, petits);
        const deb = await pg.evaluate(() => { const el = document.querySelector('[data-pmm]'); const r = el.getBoundingClientRect(); return { page: document.documentElement.scrollWidth - innerWidth, trop: [...el.querySelectorAll('*')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).map((x) => String(x.className || x.tagName)).slice(0, 5) }; });
        dit(deb.page <= 0 && !deb.trop.length, `F ${tag} : aucun débordement`, deb);
        const pil = await pg.evaluate(() => [...document.querySelectorAll('[data-pmm-modes] button')].map((b) => ({ m: b.getAttribute('data-pmm-mode'), p: b.getAttribute('aria-pressed'), bg: getComputedStyle(b).backgroundColor, bord: getComputedStyle(b).borderTopWidth })));
        dit(pil.length === 2 && pil[0].p === 'true' && pil[1].p === 'false' && pil[0].bg !== pil[1].bg && pil[1].bord === '1px', `F ${tag} : pilules v3 — l’active à l’encre, l’autre au contour`, pil);
        // ── S : « Un par un » ⇒ l'atelier sur le prix mini, les MÊMES 7 ──
        await pg.click('[data-pmm-mode="serie"]');
        await pg.waitForSelector('[data-completer]', { timeout: 15000 }).catch(() => {});
        await pg.waitForFunction(() => { const c = document.querySelector('[data-completer]'); return c && (document.querySelectorAll('[data-cp-lot-ligne]').length > 0 || /\/\d+$/.test(c.getAttribute('data-cp-progres') || '')); }, null, { timeout: 20000 }).catch(() => {});
        await attendre(800);
        const S = await pg.evaluate(() => { const c = document.querySelector('[data-completer]'); return c ? { sujet: c.getAttribute('data-completer'), vue: c.getAttribute('data-cp-vue'), progres: c.getAttribute('data-cp-progres'),
          lot: [...document.querySelectorAll('[data-cp-lot-ligne]')].map((e) => e.getAttribute('data-cp-lot-ligne')) } : null; });
        const nS = S ? (S.lot.length || Number((/\/(\d+)$/.exec(S.progres || '') || [])[1]) || 0) : 0;
        dit(S && S.sujet === 'mini' && nS === ATTENDUS.length, `S ${tag} : « Un par un » ouvre l’atelier sur le prix mini — le même nombre (${ATTENDUS.length})`, S);
        await pg.screenshot({ path: path.join(SHOTS, `prix-mini-${tag}-2-un-par-un.png`) });
        const errs = journal.erreurs.concat(journal.console.filter((c) => !/Failed to load|ERR_|favicon|net::/.test(c)));
        dit(!errs.length, `F ${tag} : aucune erreur de page`, errs);
      } catch (e) { dit(false, `${tag} : le banc a levé`, e.message.split('\n')[0]); }
      await ctx.close();
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\nKO  prix mini en ligne : ${ko} rouge(s) — captures : ${SHOTS}` : `\nOK  prix mini en ligne : la liste, son nombre et « Un par un » — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
