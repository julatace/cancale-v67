require('./_reglages-compat.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ESSENTIEL LÉGER » (23 déc.) — à 9,99 €, le Stock fermé (carte « Disponible avec Tout VRM », gabarit flouté inerte),
//  ouvert à 19,99 € ; SA règle « où est mon numéro » avec l'APERÇU avant de l'activer (« après le dernier tiret » : 4 lus,
//  un prix jamais pris, le doublon N°216 dit, rien enregistré avant « Utiliser cette règle »). 390 px tactile clair et
//  1512 px sombre. Aucune fixture, tout est inventé. BANC_PORT (7983 par défaut), BANC_DIST, BANC_CAPTURES.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const { routeMain, ecritesMain, attendre } = require('./_base-ecritures.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7983;
const CAPTURES = process.env.BANC_CAPTURES || path.join(require('os').tmpdir(), 'banc-essentiel-leger');
try { fs.mkdirSync(CAPTURES, { recursive: true }); } catch (_) {}
const auj = new Date();
const ilYa = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const ann = (id, title, heures) => ({ id, title, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor((Date.now() - heures * 3600e3) / 1000) });
const ITEMS = [
  ann(9201, 'Nike Air Max 90 blanc taille 42 - 214', 3),
  ann(9202, 'Salomon XT-6 noir taille 41 - 215', 40),
  ann(9203, 'Adidas Samba vert taille 40 - 216', 72),
  ann(9204, 'Asics Gel 1130 argent taille 43 - 216', 5),
  ann(9205, 'Nike Air Max 90 blanc taille 42 - 45 €', 2),
  ann(9206, 'New Balance 550 gris taille 44', 2),
];
// La description lue sur la page (`vinted_item_details`) : seule 9204 porte son N° à la fin.
const DETAILS = { 9204: { description: 'Très bon état, pointure 43.\nEnvoi rapide.', photos: [] }, 9205: { description: 'Très bon état, pointure 42.', photos: [] } };
const MAIN = (extra = {}) => ({
  vinted_annonce_numeros: {
  },
  vinted_used_numeros: [], ...extra,
});
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log(`  ❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=… ou relance le banc seul`); process.exit(1); });
// La projection PostgREST (`a:data->x`, `data->"9204"` : la clé entre guillemets).
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop().replace(/"/g, '');
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/"/g, '')];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function ouvrir(b, { main, url, largeur, sombre, plan }) {
  const base = { main, maj: new Date(Date.now() - 86400e3).toISOString(), ecritures: [] };
  const rows = [
    { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items: ITEMS } } },
    { id: 'vinted_item_details', data: DETAILS },
  ];
  const mobile = largeur < 700;
  const ctx = await b.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof d === 'string' ? d : JSON.stringify(d) });
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'banc' }]);
    const mm = routeMain(req, base); if (mm) return j(mm.body, mm.status);
    if (req.method() !== 'GET') return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  // Le serveur dit l'offre : `droits` = droitsDuPlan(plan), la même règle que api/compte.js.
  const abo = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, plan, statut: 'active', actif: true, peutGerer: true,
    finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), droits: PR.droitsDuPlan(plan) };
  await pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) })
    : r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' })));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(5500);
  return { pg, ctx, errs, base };
}
const local = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const toucher = async (pg, sel, mobile) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (mobile) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
const pasDeCote = (pg) => pg.evaluate(() => (document.scrollingElement || document.documentElement).scrollWidth <= window.innerWidth + 1);
const capture = async (pg, nom) => { try { await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: false }); } catch (_) {} };
const ouvrirNumeros = async (pg, mobile) => {
  await pg.waitForSelector('[data-sous-ouvrir="numeros"]', { timeout: 20000 });
  await toucher(pg, '[data-sous-ouvrir="numeros"]', mobile);
  return pg.waitForSelector('[data-numero-ecrit]', { timeout: 8000 }).then(() => true).catch(() => false);
};
const fiches = async (pg) => (await local(pg, 'vinted_annonce_numeros')) || {};


let PR;
async function stock(b, largeur, sombre) {
  const mobile = largeur < 700, tag = `${largeur}${sombre ? ' sombre' : ' clair'}`, nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\n── S. Stock à 9,99 € puis à 19,99 € (${tag})`);
  for (const plan of ['extension', 'pro']) {
    const { pg, ctx, errs } = await ouvrir(b, { main: MAIN(), url: '/?tab=garage', largeur, sombre, plan });
    try {
      const ferme = await pg.waitForSelector(plan === 'extension' ? '[data-offre-app-ferme]' : '[data-stock-ferme], [data-offre-app-ferme]', { timeout: 12000 }).then(() => true).catch(() => false);
      if (plan === 'extension') {
        // (24 déc., Julien : « on priverait pas d'accès les personnes à l'application VRM pour 9,99 ? » — « on va partir là-dessus »)
        // 9,99 € Vinted = l'extension seule : l'écran entier est remplacé par la carte de l'offre (src/abonnement/OffreExtensionSeule.jsx).
        dit(ferme, `${tag} 9,99 € : l'écran Stock n'est pas ouvert, la carte de l'offre le remplace`);
        const carte = await pg.locator('[data-offre-app-ferme]').first().textContent().catch(() => '');
        dit(/19,99/.test(carte), `${tag} 9,99 € : la carte dit le prix de l'offre qui l'ouvre`, carte.slice(0, 160));
        const monte = await pg.evaluate(() => document.querySelectorAll('.vrm-main [data-stock-gabarit], .vrm-main [data-stock-ferme], .vrm-main .vrm-stock3d, .vrm-main canvas').length);
        dit(monte === 0, `${tag} 9,99 € : rien du Stock n'est monté derrière`, String(monte));
        dit(await pasDeCote(pg), `${tag} 9,99 € : aucune page qui défile de côté`);
        await capture(pg, `S-${nom}-ferme`);
      } else {
        await pg.waitForTimeout(1500);
        dit(!(await pg.locator('[data-stock-ferme], [data-offre-app-ferme]').count()), `${tag} 19,99 € : le Stock est ouvert (aucune carte)`);
        await capture(pg, `S-${nom}-ouvert`);
      }
      dit(errs.length === 0, `${tag} ${plan} : aucune erreur d'app`, errs.join(' | ').slice(0, 200));
    } catch (e) { dit(false, `${tag} ${plan} : le scénario S a tourné jusqu'au bout`, String(e && e.message).slice(0, 200)); }
    finally { await ctx.close(); }
  }
}

async function motif(b, largeur, sombre) {
  const mobile = largeur < 700, tag = `${largeur}${sombre ? ' sombre' : ' clair'}`, nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\n── M. SA règle, avec l'aperçu avant (${tag})`);
  const { pg, ctx, errs, base } = await ouvrir(b, { main: MAIN({ vrm_numero_ecrit: { actif: true, depuis: ilYa(1), ou: ['titre', 'description'], choisi: ilYa(2) } }), url: '/?tab=cat_annonces', largeur, sombre, plan: 'extension' });
  try {
    await pg.waitForTimeout(2500);
    await pg.evaluate(() => { history.pushState({ vrmTab: 'settings' }, '', '/?tab=settings'); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: 'settings' } })); });
    const vu = await ouvrirNumeros(pg, mobile);
    dit(vu, `${tag} : Réglages → Numéros s'ouvre`);
    const m = await pg.waitForSelector('[data-motif-numero]', { timeout: 8000 }).then(() => true).catch(() => false);
    dit(m, `${tag} : « Comment VRM lit ton numéro » est là (réglage allumé)`);
    if (!m) { await capture(pg, `M-${nom}-absent`); return; }
    const lus0 = await pg.getAttribute('[data-motif-apercu]', 'data-motif-lus');
    await pg.waitForSelector('[data-motif-apercu="lu"]', { timeout: 8000 }).catch(() => {});
    await toucher(pg, '[data-motif-choix="apresTiret"]', mobile);
    await pg.waitForTimeout(400);
    const a = await pg.evaluate(() => { const e = document.querySelector('[data-motif-apercu]'); return e ? ['apercu', 'lus', 'ambigus', 'doublons'].map((k) => e.getAttribute('data-motif-' + k)) : null; });
    dit(a && a[0] === 'lu' && a[1] === '4' && a[3] === '1', `${tag} : l'aperçu AVANT d'activer : 4 lus (214, 215, 216 ×2), « - 45 € » jamais pris, 1 doublon (N°216 : rien posé)`, JSON.stringify({ lus0, a }));
    dit(!(base.main && base.main.vrm_numero_ecrit && base.main.vrm_numero_ecrit.motif), `${tag} : rien n'est enregistré par l'aperçu seul`);
    await pg.locator('[data-motif-numero]').scrollIntoViewIfNeeded().catch(() => {});
    await capture(pg, `M-${nom}-apercu`);
    await toucher(pg, '[data-motif-utiliser]', mobile);
    await attendre(() => !!(base.main && base.main.vrm_numero_ecrit && base.main.vrm_numero_ecrit.motif), 10000);
    const mo = base.main && base.main.vrm_numero_ecrit && base.main.vrm_numero_ecrit.motif;
    dit(mo && mo.type === 'apresTiret' && base.main.vrm_numero_ecrit.actif === true, `${tag} : « Utiliser cette règle » l'enregistre au nuage (vrm_numero_ecrit.motif)`, JSON.stringify(mo || null));
    const cadre = await pg.evaluate(() => { const e = document.querySelector('[data-motif-numero]'); if (!e) return null; const r = e.getBoundingClientRect(); const d = [...e.querySelectorAll('[data-motif-choix]')].map((x) => x.getBoundingClientRect()); return { g: r.left, dr: r.right, w: window.innerWidth, choix: d.every((x) => x.left >= r.left - 1 && x.right <= r.right + 1) }; });
    dit(cadre && cadre.g >= 0 && cadre.dr <= cadre.w + 1 && cadre.choix, `${tag} : la règle tient dans l'écran (rien décalé de côté, les trois choix visibles)`, JSON.stringify(cadre));
    const h = await pg.evaluate(() => { const e = document.querySelector('[data-motif-choix="prefixe"]'); return e ? e.getBoundingClientRect().height : 0; });
    dit(h >= (mobile ? 43.5 : 31.5), `${tag} : chaque choix fait au moins ${mobile ? '44 px au doigt' : '32 px à la souris'}`, String(h));
    dit(await pasDeCote(pg), `${tag} : aucune page qui défile de côté`);
    dit(errs.length === 0, `${tag} : aucune erreur d'app`, errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${tag} : le scénario M a tourné jusqu'au bout`, String(e && e.message).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 400)); await capture(pg, `M-${nom}-erreur`); }
  finally { await ctx.close(); }
}

(async () => {
  let b;
  PR = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js')).href);
  await new Promise((res) => srv.listen(PORT, res));
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [largeur, sombre] of [[390, false], [1512, true]]) {
      await stock(b, largeur, sombre);
      await motif(b, largeur, sombre);
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu\'au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}`);
  console.log(ko ? `\n❌ Essentiel léger : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ Essentiel léger : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
