// ════════════════════════════════════════════════════════════════════════════
//  BANC « NUMÉROS À LETTRES » — B125, C123… (Julien, 2 octobre : « toutes les
//  personnes n'utilisent pas les mêmes numéros, rends la chose adaptable »).
//
//  Ce qui doit tenir, rendu pour de vrai sur l'écran Annonces :
//   1. un numéro à lettres BRÛLÉ reste dans le pool quand la numérotation
//      automatique le réécrit (avant : `parseInt` le jetait → « B125 » pouvait
//      redevenir libre, le seul risque irréversible de l'app, §5) ;
//   2. « b125 » tapé sur une paire alors qu'une AUTRE paire en ligne porte
//      « B125 » est REFUSÉ (avant : chaînes exactes → deux paires, un carton) ;
//   3. sans réglage, la nouvelle paire reçoit le prochain ENTIER (rien ne change
//      pour qui numérote en chiffres) ; avec la série « B », elle reçoit le suivant
//      APRÈS le plus haut de SA série (B126 : B125 est servi — §5, « jamais
//      dans un trou », 18 octobre), jamais un numéro en chiffres.
//  Aucune fixture : tout est synthétique.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { routeMain, ecritesMain, attendre } = require('./_base-ecritures.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // jamais un chemin absolu (§6.1)
const PORT = Number(process.env.BANC_PORT) || 4504;
const auj = new Date();
const ann = (id, title) => ({ id, title, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor(Date.now() / 1000) - 86400 });
const ITEMS = [ann(9201, 'Nike Air Max 90 blanc taille 42'), ann(9202, 'Salomon XT-6 noir taille 41'), ann(9203, 'Adidas Samba vert taille 40')];
const POOL = [1, 2, 3, 4, 5, 6, 7, 'B125'];
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log(`  ❌ le port ${PORT} est pris (${e.code}) — relance le banc seul`); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function rendre(b, main, largeur = 1512, items = ITEMS) {
  // (5 nov.) `main` à la VRAIE forme (`routeMain`) sur une base CLOISONNÉE (la
  // production) : avant, la sonde répondait 400 (base non cloisonnée) — l'app
  // n'écrit alors jamais `main`, et « B125 reste dans le pool de ce qui repart
  // au nuage » ne jugeait aucune écriture.
  const base = { main, maj: new Date(Date.now() - 86400e3).toISOString(), ecritures: [] };
  const rows = [
    { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), payload: { items } } },
  ];
  const ctx = await b.newContext(largeur < 700 ? { viewport: { width: largeur, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: largeur, height: 950 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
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
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' });
  // Attendre la CONDITION, pas un délai (§6.5) : la fiche neuve 9203 numérotée,
  // puis son écriture au nuage (sur une base cloisonnée, plus de lectures
  // précèdent la numérotation qu'avec l'ancienne base non cloisonnée).
  await pg.waitForFunction(() => { try { const n = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return !!(n['9203'] && n['9203'].numero); } catch (_) { return false; } }, null, { timeout: 20000 }).catch(() => {});
  await attendre(() => ecritesMain(base).some((d) => d.vinted_annonce_numeros && d.vinted_annonce_numeros['9203']), 10000);
  await pg.waitForTimeout(1000);
  return { pg, ctx, errs, base };
}
const local = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);

// « b125 » TAPÉ sur 9202 (N°7) alors que 9201, en ligne, porte « B125 » : la même boîte (§5, `cleNum`).
// (24 déc., etiquetage-design — Julien : « il faut directement cliquer dessus et tu peux directement modifier ») Plus de carte
// `data-edition="numero"` ni de fenêtre « déjà pris » : la plaque du N° devient un champ SUR PLACE (src/etiquetage/NumeroEnPlace.jsx),
// le refus se dit juste dessous (`data-nep-refus`), et RIEN n'est écrit. Le même geste, avec un N° libre, écrit : le refus vient
// donc bien de la règle, pas d'un champ qui n'écrit jamais.
// « B » est aussi la lettre de l'ARCHIVE (11 oct., migration 013) : « b125 » est refusé avant même de chercher son porteur
// (`numeroManuel`, src/etiquetage/modeles.js). Le doublon écrit dans une autre CASSE se prouve donc avec C125 (article 9204).
async function numeroTape(b, largeur) {
  console.log(`\n── « b125 » tapé sur la plaque du N°7, B125 étant en ligne (${largeur})`);
  const main = { vinted_annonce_numeros: { '9201': { numero: 'B125' }, '9202': { numero: '7' }, '9204': { numero: 'C125' } }, vinted_used_numeros: [...POOL, 'C125'] };
  const { pg, ctx, errs, base } = await rendre(b, main, largeur, [...ITEMS, ann(9204, 'Puma Suede rouge taille 43')]);
  const tel = largeur < 700;
  const un = (f, id) => String(((f || {})[id] || {}).numero || '');
  const taper = async (texte) => {
    if (!(await pg.locator('input[data-nep-champ]').count())) {
      // (31 déc.) À l'ordinateur Annonces s'ouvre en grille ; le N° se change dans la vue liste.
      const enListe = pg.locator('[data-tt-vue="liste"]:visible').first();
      if (!tel && await enListe.count()) { await enListe.click(); await pg.waitForTimeout(600); }
      const plaque = pg.locator('[data-tt-ligne]:visible, [data-eg-article]:visible').filter({ hasText: /XT-6/ }).locator('[data-ar-emplacement]:visible, [data-eg-modifier="numero"]:visible').first();
      await plaque.waitFor({ state: 'visible', timeout: 15000 });
      if (tel) await plaque.tap(); else await plaque.click();
      await pg.waitForSelector('input[data-nep-champ]', { timeout: 5000 });
    }
    await pg.keyboard.press('Control+A'); await pg.keyboard.type(texte); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => document.querySelector('[data-nep-refus]') || !document.querySelector('input[data-nep-champ]'), null, { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    return pg.evaluate(() => { const r = document.querySelector('[data-nep-refus]'); return { refus: r ? r.getAttribute('data-nep-refus') : '', texte: r && r.getClientRects().length ? r.innerText : '', champ: !!document.querySelector('input[data-nep-champ]') }; });
  };
  const portent = (f, n = 'B125') => Object.keys(f || {}).filter((k) => String(f[k] && f[k].numero || '').toUpperCase() === n).join();
  const juste = (f) => portent(f) === '9201' && portent(f, 'C125') === '9204';
  try {
    const r1 = await taper('b125');
    if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, `numeros-lettres-${largeur}-refus.png`) });
    dit(['archive', 'doublon'].includes(r1.refus) && !!r1.texte.trim(), '« b125 » est REFUSÉ quand un autre article présent porte « B125 » (même carton), et le refus se lit', JSON.stringify(r1));
    const rc = await taper('c125');
    dit(rc.refus === 'doublon' && !!rc.texte.trim(), '« c125 » est REFUSÉ comme doublon quand un autre article présent porte « C125 » (la casse ne change pas le carton)', JSON.stringify(rc));
    const ici = await local(pg, 'vinted_annonce_numeros'), nuage = (base.main && base.main.vinted_annonce_numeros) || {};
    dit(un(ici, '9202') === '7' && un(nuage, '9202') === '7' && juste(ici) && juste(nuage) && !ecritesMain(base).some((d) => d.vinted_annonce_numeros && !juste(d.vinted_annonce_numeros)), 'rien n\'est écrit : 9202 garde le N°7, B125 n\'est qu\'à 9201 et C125 à 9204 (appareil, nuage, chaque écriture)', `9202 = ${un(ici, '9202')} / ${un(nuage, '9202')} · B125 : ${portent(ici)} / ${portent(nuage)} · C125 : ${portent(ici, 'C125')} / ${portent(nuage, 'C125')}`);
    const r2 = await taper('5');
    dit(r2.refus === 'servi' && un(await local(pg, 'vinted_annonce_numeros'), '9202') === '7', 'un N° déjà servi (5, brûlé, sans porteur) est refusé aussi : jamais redonné', JSON.stringify(r2));
    const r3 = await taper('c41');
    const f3 = await local(pg, 'vinted_annonce_numeros');
    await attendre(() => un((base.main || {}).vinted_annonce_numeros, '9202') === 'C41', 10000);
    const pool = ((base.main || {}).vinted_used_numeros || []).map(String);
    dit(!r3.champ && un(f3, '9202') === 'C41' && un(base.main.vinted_annonce_numeros, '9202') === 'C41' && ['7', 'B125', 'C41'].every((x) => pool.includes(x)), 'le MÊME geste avec un N° libre (c41) écrit : C41 sur 9202, au nuage ; 7 et B125 restent brûlés', `${un(f3, '9202')} · pool ${pool.join(',')} · ${JSON.stringify(r3)}`);
  } catch (e) { if (process.env.SHOTS) { await pg.screenshot({ path: path.join(process.env.SHOTS, `numeros-lettres-${largeur}-erreur.png`) }); } dit(false, 'le geste a pu être joué', String(e && e.message).split('\n')[0].slice(0, 160)); }
  dit(errs.length === 0, 'aucune erreur d\'app', errs.join(' | '));
  await ctx.close();
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    console.log('\n── Numérotation en chiffres (aucun réglage) : B125 est déjà pris par 9201');
    {
      const main = { vinted_annonce_numeros: { '9201': { numero: 'B125' }, '9202': { numero: '7' } }, vinted_used_numeros: POOL };
      const { pg, ctx, errs, base } = await rendre(b, main);
      const ecrits = ecritesMain(base);
      dit(ecrits.length > 0, 'des écritures de `main` partent au nuage et sont jugées', `${ecrits.length} : ${base.ecritures.map((e) => e.meth + ' ' + e.resultat).join(', ')}`);
      const nums = (await local(pg, 'vinted_annonce_numeros')) || {};
      dit(String((nums['9203'] || {}).numero) === '8', 'la nouvelle paire reçoit le prochain ENTIER libre (8) — rien ne change en chiffres', JSON.stringify(nums['9203'] || null));
      const pools = [await local(pg, 'vinted_used_numeros'), ...ecrits.map((d) => d.vinted_used_numeros).filter(Array.isArray)];
      const perdu = pools.filter((p) => Array.isArray(p) && !p.map(String).includes('B125'));
      dit(perdu.length === 0, 'B125 reste dans le pool quand la numérotation automatique le réécrit', `${perdu.length} pool(s) sans B125 : ${JSON.stringify(perdu[0] || null)}`);
      await ctx.close();
      dit(errs.length === 0, 'aucune erreur d\'app', errs.join(' | '));
    }
    for (const largeur of [1512, 390]) await numeroTape(b, largeur);
    console.log('\n── Série « B » choisie dans Réglages');
    {
      const main = { vinted_annonce_numeros: { '9201': { numero: 'B125' }, '9202': { numero: '7' } }, vinted_used_numeros: POOL, vrm_num_prefixe: 'B' };
      const { pg, ctx, errs, base } = await rendre(b, main);
      const nums = (await local(pg, 'vinted_annonce_numeros')) || {};
      dit(String((nums['9203'] || {}).numero) === 'B126', 'la nouvelle paire reçoit B126 (après le plus haut de SA série, jamais un trou ni un chiffre)', JSON.stringify(nums['9203'] || null));
      dit(String((nums['9201'] || {}).numero) === 'B125' && String((nums['9202'] || {}).numero) === '7', 'les numéros déjà donnés ne bougent pas (B125, 7)');
      const ecrits = ecritesMain(base);
      const nuage = (base.main && base.main.vinted_annonce_numeros) || {};
      dit(ecrits.length > 0 && String((nuage['9203'] || {}).numero) === 'B126' && String((nuage['9201'] || {}).numero) === 'B125' && String((nuage['9202'] || {}).numero) === '7', 'le nuage porte B126 pour la nouvelle, B125 et 7 inchangés', `${ecrits.length} écriture(s) · ${JSON.stringify(Object.fromEntries(Object.entries(nuage).map(([k, e]) => [k, e && e.numero])))}`);
      dit(errs.length === 0, 'aucune erreur d\'app', errs.join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu\'au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ numéros à lettres : ${ko} rouge(s)` : '\n✅ numéros à lettres : tout est vert');
  process.exit(ko ? 1 : 0);
})();
