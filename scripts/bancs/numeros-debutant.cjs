require('./_reglages-compat.cjs');   // (15 nov.) Paramètres en catégories : la catégorie d'une rangée touchée avant elle
// ════════════════════════════════════════════════════════════════════════════
//  BANC « NUMÉROS DE RANGEMENT POUR UN DÉBUTANT » (1er déc., lot debutant-5).
//  Julien : « une app compréhensible par un débutant en 3 secondes ». La revue :
//  Paramètres → Numéros de rangement expliquait la notion la plus importante de
//  VRM en ~200 mots, avec « Essaie : colle une description » et « Ce que VRM lit »
//  dépliés d'office.
//
//  On juge la RÈGLE (data-*, nombres rendus), jamais un libellé :
//   1. un schéma dessiné (SVG role=img, nom accessible) : carton → annonce →
//      bordereau, LE MÊME N° sur les trois (data-schema-etape × 3, même data-schema-num) ;
//   2. « Qui numérote ? » en DEUX grosses options (radio, ≥ 44 px, ≥ 64 px de haut au
//      doigt), chacune avec SA conséquence en une ligne visible ;
//   3. à l'ouverture, au plus 90 mots visibles dans le réglage (ce qui est replié
//      ne compte pas) — et le schéma + les deux choix tiennent sur le 1er écran ;
//   4. l'essai (« colle une description ») et « Ce que VRM lit » sont dans le DOM
//      mais repliés ; un toucher sur « Voir un exemple » montre l'essai, qui lit encore
//      « N° 125 » ;
//   5. aucune couleur orange, ambre, bleue ni violette dans le réglage ; le rouge
//      seulement sur un doublon de N° ;
//   6. aucune page qui défile de côté, le schéma ne déborde pas ; aucune erreur d'app.
//  Clair et sombre, 390 px tactile et 1512 px. Rien de réel : tout est inventé.
//  BANC_PORT (au hasard par défaut), BANC_DIST (dist), BANC_CAPTURES.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const { routeMain } = require('./_base-ecritures.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (7000 + Math.floor(Math.random() * 900));
const CAPTURES = process.env.BANC_CAPTURES || path.join(require('os').tmpdir(), 'banc-numeros-debutant');
const MOTS_MAX = 90;
try { fs.mkdirSync(CAPTURES, { recursive: true }); } catch (_) {}
const auj = new Date();
const ann = (id, title, heures) => ({ id, title, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor((Date.now() - heures * 3600e3) / 1000) });
const ITEMS = [ann(9301, 'Nike Air Max 90 blanc taille 42', 3), ann(9302, 'Salomon XT-6 noir taille 41', 40)];
const MAIN = () => ({ vinted_annonce_numeros: { '9302': { numero: '5', auto: true, numberedAt: auj.toISOString() } }, vinted_used_numeros: [1, 2, 3, 4, 5] });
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
srv.on('error', (e) => { console.log(`  ❌ le port ${PORT} est pris (${e.code}) — BANC_PORT=…`); process.exit(1); });

async function ouvrir(b, { largeur, sombre }) {
  const base = { main: MAIN(), maj: new Date(Date.now() - 86400e3).toISOString(), ecritures: [] };
  const rows = [{ id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items: ITEMS } } }];
  const mobile = largeur < 700;
  const ctx = await b.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, locale: 'fr-FR', deviceScaleFactor: mobile ? 2 : 1 });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_langue', JSON.stringify('fr')); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof d === 'string' ? d : JSON.stringify(d) });
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'banc' }]);
    const mm = routeMain(req, base); if (mm) return j(mm.body, mm.status);
    if (req.method() !== 'GET') return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt })));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(5500);
  return { pg, ctx, errs };
}
const toucher = async (pg, sel, mobile) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (mobile) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };

// Les couleurs interdites (src/CLAUDE.md « On ne livre pas si ») : orange/ambre, bleu, violet ; le rouge hors doublon.
const MESURE_COULEURS = () => {
  const R = document.querySelector('[data-numeros-reglage]'); if (!R) return null;
  const hsl = (txt) => {
    const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/.exec(txt || ''); if (!m) return null;
    if (m[4] != null && Number(m[4]) < 0.25) return null;
    const [r, g, b] = [m[1], m[2], m[3]].map((x) => Number(x) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (d < 0.0001) return { h: 0, s: 0, l };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360;
    return { h, s, l };
  };
  const fautes = [];
  for (const e of [R, ...R.querySelectorAll('*')]) {
    if (!e.getClientRects().length) continue;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden') continue;
    const props = [['color', cs.color], ['background-color', cs.backgroundColor], ['fill', e instanceof SVGElement ? cs.fill : ''], ['stroke', e instanceof SVGElement ? cs.stroke : '']];
    if (parseFloat(cs.borderTopWidth) > 0) props.push(['border', cs.borderTopColor]);
    for (const [p, v] of props) {
      const c = hsl(v); if (!c || c.s < 0.35 || c.l < 0.12 || c.l > 0.9) continue;
      const rouge = c.h < 15 || c.h >= 345, orange = c.h >= 15 && c.h < 65, bleuViolet = c.h >= 190 && c.h < 345;
      if (rouge && e.closest('[data-numero-ecrit-doublons]')) continue;
      if (rouge || orange || bleuViolet) fautes.push(`${e.tagName.toLowerCase()}${e.getAttribute('class') ? '.' + String(e.getAttribute('class')).split(' ')[0] : ''} ${p} ${v}`);
    }
  }
  return fautes;
};

async function scenario(b, largeur, sombre) {
  const mobile = largeur < 700, tag = `${largeur}${sombre ? ' sombre' : ' clair'}`, nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  console.log(`\n── Paramètres → Numéros de rangement (${tag})`);
  const { pg, ctx, errs } = await ouvrir(b, { largeur, sombre });
  try {
    await pg.waitForSelector('[data-sous-ouvrir="numeros"]', { timeout: 20000 });
    await toucher(pg, '[data-sous-ouvrir="numeros"]', mobile);
    const vu = await pg.waitForSelector('[data-numeros-reglage]', { timeout: 8000 }).then(() => true).catch(() => false);
    dit(vu, `${tag} : le réglage des numéros s'ouvre`);
    if (!vu) return;
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(CAPTURES, `${nom}-ecran.png`) });
    await pg.locator('[data-numeros-reglage]').screenshot({ path: path.join(CAPTURES, `${nom}-reglage.png`) }).catch(() => {});

    // 1. Le schéma.
    const s = await pg.evaluate(() => {
      const f = document.querySelector('[data-numeros-schema]'); if (!f) return null;
      const svg = f.querySelector('svg[role="img"]');
      const etapes = [...f.querySelectorAll('[data-schema-etape]')].map((e) => [e.getAttribute('data-schema-etape'), e.getAttribute('data-schema-num')]);
      const r = svg ? svg.getBoundingClientRect() : null;
      return { nom: svg ? (svg.getAttribute('aria-label') || '').trim().length : 0, etapes, larg: r ? r.right : 0, haut: r ? r.bottom : 0, vw: innerWidth, phrase: !!f.querySelector('figcaption') && f.querySelector('figcaption').innerText.trim().length > 0 };
    });
    dit(!!s && s.nom > 0, `${tag} : un schéma dessiné (SVG role=img avec un nom accessible)`, JSON.stringify(s));
    dit(!!s && s.etapes.map((e) => e[0]).join(',') === 'carton,annonce,bordereau' && new Set(s.etapes.map((e) => e[1])).size === 1 && !!s.etapes[0][1], `${tag} : carton → annonce → bordereau, le MÊME N° sur les trois`, s && JSON.stringify(s.etapes));
    dit(!!s && s.phrase, `${tag} : une phrase sous le schéma`);
    dit(!!s && s.larg <= s.vw + 0.5, `${tag} : le schéma ne déborde pas`, s && `${s.larg} > ${s.vw}`);

    // 2. Deux grosses options.
    const o = await pg.evaluate(() => [...document.querySelectorAll('[data-qui-numerote-choix]')].map((e) => {
      const r = e.getBoundingClientRect(); const c = e.querySelector('[data-qui-numerote-consequence]');
      const cr = c ? c.getBoundingClientRect() : null; const lh = c ? parseFloat(getComputedStyle(c).lineHeight) || 18 : 0;
      return { cle: e.getAttribute('data-qui-numerote-choix'), role: e.getAttribute('role'), h: Math.round(r.height), bas: Math.round(r.bottom), cons: c && cr.height > 0 ? Math.round(cr.height / lh) : 0 };
    }));
    dit(o.length === 2 && o.every((x) => x.role === 'radio'), `${tag} : « Qui numérote ? » = deux choix (radio)`, JSON.stringify(o));
    dit(o.length === 2 && o.every((x) => x.h >= 64), `${tag} : deux GROSSES options (≥ 64 px)`, JSON.stringify(o.map((x) => x.h)));
    dit(o.length === 2 && o.every((x) => x.cons >= 1 && x.cons <= 2), `${tag} : chaque option dit sa conséquence (une ligne, deux au plus à 390)`, JSON.stringify(o.map((x) => x.cons)));
    dit(o.length === 2 && o.every((x) => x.bas <= (mobile ? 844 : 950)), `${tag} : schéma et deux choix sur le premier écran`, JSON.stringify(o.map((x) => x.bas)));

    // 3. Mots visibles à l'ouverture.
    const mots = await pg.evaluate(() => ((document.querySelector('[data-numeros-reglage]') || {}).innerText || '').match(/[\p{L}\p{N}]+/gu) || []).then((m) => m.length);
    dit(mots <= MOTS_MAX, `${tag} : au plus ${MOTS_MAX} mots visibles à l'ouverture (${mots})`, String(mots));

    // 4. Replié, pas perdu.
    const rep = await pg.evaluate(() => { const vu = (e) => !!e && (e.checkVisibility ? e.checkVisibility() : !!e.offsetParent); return {
      essai: document.querySelectorAll('#vrm-numero-essai').length, essaiVu: vu(document.querySelector('#vrm-numero-essai')),
      lit: document.querySelectorAll('[data-numero-ecrit-apercu]').length, litVu: vu(document.querySelector('[data-numero-ecrit-apercu]')),
    }; });
    dit(rep.essai === 1 && !rep.essaiVu, `${tag} : l'essai existe, replié`, JSON.stringify(rep));
    dit(rep.lit === 1 && !rep.litVu, `${tag} : « Ce que VRM lit » existe, replié`, JSON.stringify(rep));
    await toucher(pg, '[data-numeros-demo] > summary', mobile);
    await pg.locator('#vrm-numero-essai').fill('Très bon état, pointure 42, 45 €.\nN° 125');
    dit(await pg.getAttribute('[data-numero-essai]', 'data-numero-essai') === 'lu' && await pg.getAttribute('[data-numero-essai-cle]', 'data-numero-essai-cle') === '125', `${tag} : déplié, l'essai lit N°125 (ni la pointure, ni le prix)`);
    await pg.locator('[data-numeros-demo]').screenshot({ path: path.join(CAPTURES, `${nom}-demo.png`) }).catch(() => {});

    // 5. Couleurs.
    const c = await pg.evaluate(MESURE_COULEURS);
    dit(Array.isArray(c) && c.length === 0, `${tag} : ni orange, ni ambre, ni bleu, ni violet ; rouge seulement sur un doublon`, (c || []).slice(0, 6).join(' | '));

    // 6. Côté, erreurs.
    dit(await pg.evaluate(() => (document.scrollingElement || document.documentElement).scrollWidth <= window.innerWidth + 1), `${tag} : aucune page qui défile de côté`);
    dit(errs.length === 0, `${tag} : aucune erreur d'app`, errs.join(' | ').slice(0, 200));
  } catch (e) { dit(false, `${tag} : le scénario a tourné jusqu'au bout`, String(e && e.message).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 300)); await pg.screenshot({ path: path.join(CAPTURES, `${nom}-erreur.png`) }).catch(() => {}); }
  finally { await ctx.close(); }
}

(async () => {
  let b;
  await new Promise((res) => srv.listen(PORT, res));
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [largeur, sombre] of [[390, false], [390, true], [1512, false], [1512, true]]) await scenario(b, largeur, sombre);
  } catch (e) { dit(false, 'le banc a tourné jusqu\'au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}`);
  console.log(ko ? `\n❌ Numéros débutant : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ Numéros débutant : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
