require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  RELIER — DE VRAIES SUGGESTIONS, LES PLUS RÉCENTES D'ABORD (18 déc. 2026, lot relier-achat-suggestions)
//  Julien : « il faut que ça propose des vraies annonces qui ont un rapport avec l'article […] publiée pour la première fois
//  aujourd'hui ». Base INVENTÉE (design-passe, 3 comptes) + un achat « Puma Suede Classic noir 42 » arrivé, et en ligne :
//  une Puma Suede mise en ligne AUJOURD'HUI, une Puma Suede d'il y a 5 jours (achetée il y a 9 jours), une « Nike x Sacai » et une « Sacai » d'aujourd'hui.
//  390 × 844 tactile, sombre (THEMES=clair,sombre ; VUES=390,1512). Mesures data-* :
//    S  Achats ▸ « Relier à… » de l'achat Puma : la feuille montre des « Suggestions » ; la 1re est la Puma d'AUJOURD'HUI ;
//       aucune Sacai / Nike en suggestion ; 5 au plus ; « Voir tout » (≥ 44 px) ouvre la liste et sa recherche ;
//    N  ouvrir la feuille ne relie RIEN ; T  relier = 1 toucher dans la feuille (« Relier » de la suggestion).
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-proches');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390').map(Number);
const THEMES = liste('THEMES', 'sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const svg = (h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(${h},40%,62%)"/><path d="M14 52c10-2 18-10 26-14 6 6 16 8 26 8v8H14z" fill="hsl(${h},30%,30%)"/></svg>`);
const J = 86400e3;

function baseProches() {
  // La forme RÉELLE des fiches (`vinted_annonce_numeros` avec `numero`, `vinted_used_numeros`) : celle que l'app lit.
  const b = base({ comptes: 3, formeReelle: true });
  const uid = b.accounts[0].vinted_user_id;
  const L = b.rows.find((r) => r.id === `harvest_${uid}_listings`);
  const A = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  const iso = (ms) => new Date(ms).toISOString();
  const now = Date.now();
  const ann = (id, title, brand, size, ago, h) => ({ id, title, brand_title: brand, size_title: size, status: 'Très bon état', price: { amount: '79.0', currency_code: 'EUR' },
    is_closed: false, is_hidden: false, is_draft: false, favourite_count: 1, view_count: 4, created_at_ts: iso(now - ago), photo: { url: svg(h) } });
  L.data.payload.items.unshift(
    ann(7700000001, 'Nike x Sacai LDWaffle noir', 'Nike', '42', 1 * 3600e3, 200),
    ann(7700000002, 'Sacai Blazer Mid noir', 'Sacai', '42', 1.5 * 3600e3, 260),
    ann(7700000003, 'Puma Suede Classic noir', 'Puma', '42', 2 * 3600e3, 20),
    ann(7700000004, 'Puma Suede Classic noir', 'Puma', '42', 5 * J, 30),
  );
  // Les quatre annonces sont NUMÉROTÉES (une fiche, comme une vraie mise en ligne) : seules les annonces numérotées sans achat sont à relier.
  const m = b.main[0].data; const fiches = m.vinted_annonce_numeros || (m.vinted_annonce_numeros = {});
  const used = m.vinted_used_numeros || (m.vinted_used_numeros = []);
  const haut = Math.max(0, ...used.map(Number).filter(Number.isFinite));
  L.data.payload.items.slice(0, 4).forEach((it, k) => { const n = haut + 1 + k; fiches[String(it.id)] = { numero: String(n), numberedAt: it.created_at_ts, title: it.title, size: it.size_title, photo: it.photo.url, accountId: uid }; used.push(n); });
  // La lecture PUBLIQUE complète du compte (`harvest_{uid}_enligne`, plus fraîche) doit les porter aussi : sinon la règle « en ligne »
  // (<enligne-regle>) les dit absentes d'une lecture plus récente — et elles ne sont plus en ligne (juste).
  const E = b.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (E) { const neuves = L.data.payload.items.slice(0, 4); E.data.ids = [...neuves.map((x) => x.id), ...E.data.ids]; E.data.items = [...neuves.map((x) => ({ id: x.id, title: x.title })), ...E.data.items]; E.data.n = E.data.ids.length; }
  L.data.nItems = L.data.payload.items.length; if (L.data.payload.pagination) L.data.payload.pagination.total_entries = L.data.nItems;
  A.data.payload.my_orders.unshift({ transaction_id: 99700000001, conversation_id: 99700000001, title: 'Puma Suede Classic noir 42', price: { amount: '35.0', currency_code: 'EUR' },
    status: 'Commande finalisée', date: iso(now - 9 * J), transaction_user_status: 'completed', photo: { url: svg(25) } });
  A.data.nItems = A.data.payload.my_orders.length;
  return b;
}

const mesure = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const R = (e) => e.getBoundingClientRect();
  const f = document.querySelector('[data-fr-feuille]');
  const sug = f ? [...f.querySelectorAll('[data-fr-suggestions] .n-fr-rangee')].filter(vis) : [];
  const titres = sug.map((r) => ((r.querySelector('.n-fr-titre') || { textContent: '' }).textContent || '').trim());
  const metas = sug.map((r) => ((r.querySelector('.n-fr-meta') || { textContent: '' }).textContent || '').trim());
  const tous = f ? [...f.querySelectorAll('[data-fr-tous] .n-fr-rangee')].filter(vis).map((r) => ((r.querySelector('.n-fr-titre') || { textContent: '' }).textContent || '').trim()) : [];
  const vt = f && f.querySelector('[data-fr-voir-tout]');
  const petits = f ? [...f.querySelectorAll('button')].filter(vis).filter((b) => R(b).height < 43.5 || R(b).width < 43.5).map((b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30)) : [];
  return { ouverte: !!f, sens: f ? f.getAttribute('data-fr-feuille') : '', cible: ((f && f.querySelector('[data-relier-cible-titre]')) || { textContent: '' }).textContent.trim(),
    titres, metas, tous: tous.slice(0, 4), voirTout: vt ? Math.round(R(vt).height) : 0, recherche: !!(f && f.querySelector('[data-fr-recherche]')), petits,
    debordePage: document.documentElement.scrollWidth - innerWidth };
};
const liensLocaux = (pg) => pg.evaluate(() => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let m = null; try { m = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { m = null; } for (const [c, e] of Object.entries(m || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()); });

// Ouvrir « Relier à… » de l'achat Puma. Téléphone : « N achats arrivés sans vente » (la série), puis « Passer » jusqu'à la Puma ;
// sinon le « ⋯ » d'une rangée. Ordinateur : le « ⋯ » (`data-tt-plus`) ▸ « Relier à » de la rangée Puma.
async function ouvrirPuma(pg) {
  const estPuma = () => /Puma Suede Classic noir 42/.test(((document.querySelector('[data-fr-feuille] [data-relier-cible-titre]')) || { textContent: '' }).textContent);
  if (await pg.evaluate(() => !!document.querySelector('[data-achats-serie]'))) {
    await pg.evaluate(() => { const x = document.querySelector('[data-achats-serie]'); x.scrollIntoView({ block: 'center' }); x.click(); });
    await attendre(pg, () => !!document.querySelector('[data-fr-feuille="article"][data-fr-charge="1"]'), 15000);
    for (let k = 0; k < 40 && !await pg.evaluate(estPuma); k++) {
      if (!await pg.evaluate(() => !!document.querySelector('[data-la-passer]'))) break;
      await pg.locator('[data-la-passer]').click(); await pg.waitForTimeout(450);
    }
    if (await pg.evaluate(estPuma)) return true;
    await pg.locator('[data-relier-fermer]').first().click().catch(() => {}); await pg.waitForTimeout(400);
  }
  const sel = await pg.evaluate(() => (document.querySelector('[data-achats-tableau] [data-tt-plus]') ? 'tt' : 'more'));
  if (sel === 'tt') await pg.evaluate(() => { const o = document.querySelector('[data-ak-onglet="terminees"]'); if (o) o.click(); });
  await pg.waitForTimeout(600);
  const idx = await pg.evaluate((sel) => { const out = []; const bs = document.querySelectorAll(sel === 'tt' ? '[data-achats-tableau] [data-tt-plus]' : '.vrm-buy-more');
    bs.forEach((x, i) => { const r = x.closest('[data-tt-ligne], [data-buy-row], .vrm-buy-row, li') || x.parentElement.parentElement; if (r && /Puma Suede/.test(r.textContent)) out.push(i); }); return out; }, sel);
  for (const i of idx) {
    await pg.evaluate(([sel, i]) => { const x = document.querySelectorAll(sel === 'tt' ? '[data-achats-tableau] [data-tt-plus]' : '.vrm-buy-more')[i]; if (x) { x.scrollIntoView({ block: 'center' }); x.click(); } }, [sel, i]);
    await pg.waitForTimeout(300);
    const it = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-tt-plus-choix="relier"], [data-achat-relier]')].find((y) => y.getClientRects().length); if (x) { x.click(); return true; } return false; });
    if (!it) { await pg.keyboard.press('Escape').catch(() => {}); continue; }
    await attendre(pg, () => !!document.querySelector('[data-fr-feuille="article"][data-fr-charge="1"]'), 15000);
    if (await pg.evaluate(estPuma)) return true;
  }
  return false;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseProches();
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Relier : les articles proches · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: DSF });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => !!document.querySelector('[data-achats-serie], .vrm-buy-more, [data-achats-tableau] [data-tt-plus]'), 60000);
      await pg.waitForTimeout(2500);
      const L0 = await liensLocaux(pg);
      const ouvert = await ouvrirPuma(pg);
      if (!dit(ouvert, 'S « Relier à… » de l’achat Puma ouvre la feuille')) { await pg.screenshot({ path: path.join(SHOTS, `echec-${W}-${th}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(800);
      const m = await pg.evaluate(mesure);
      await pg.screenshot({ path: path.join(SHOTS, `feuille-${W}-${th}.png`) });
      console.log('    feuille : ' + JSON.stringify(await pg.evaluate(() => { const f = document.querySelector('[data-fr-feuille]'); return f ? [...f.querySelectorAll('.n-fr-rangee')].map((r) => r.textContent).filter((t) => /puma|sacai/i.test(t)).slice(0, 6) : []; })));
      if (process.env.DEBUG_BANC && await pg.evaluate(() => !!document.querySelector('[data-fr-recherche]'))) {
        await pg.locator('[data-fr-recherche]').fill('puma'); await pg.waitForTimeout(500);
        console.log('    debug recherche « puma » : ' + JSON.stringify(await pg.evaluate(() => ({ n: document.querySelector('[data-fr-tous]') && document.querySelector('[data-fr-tous]').getAttribute('data-fr-tous'), rangs: [...document.querySelectorAll('[data-fr-tous] .n-fr-rangee')].map((r) => r.textContent).slice(0, 6) }))));
        await pg.locator('[data-fr-recherche]').fill('a'); await pg.waitForTimeout(400);
        console.log('    debug genres : ' + JSON.stringify(await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-fr-tous] .n-fr-meta')].map((r) => r.textContent.split(' · ')[0]); const c = {}; for (const x of t) c[x] = (c[x] || 0) + 1; return { c, n: document.querySelector('[data-fr-tous]').getAttribute('data-fr-tous') }; })));
        console.log('    debug fiches : ' + JSON.stringify(await pg.evaluate(() => { let n = null; try { n = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || 'null'); } catch (_) {} return n ? { nb: Object.keys(n).length, puma: ['7700000001', '7700000003'].map((k) => n[k] || null) } : 'aucune'; })));
        await pg.locator('[data-fr-recherche]').fill(''); await pg.waitForTimeout(300);
      }
      console.log('    suggestions : ' + JSON.stringify(m.titres) + ' · ' + JSON.stringify(m.metas) + ' · tous : ' + JSON.stringify(m.tous));
      dit(m.titres.length >= 1 && /Puma Suede Classic/.test(m.titres[0]) && /aujourd/i.test(m.metas[0] || ''), 'S la 1re suggestion est la Puma Suede mise en ligne AUJOURD’HUI', m);
      dit(m.titres.length >= 2 && /Puma Suede Classic/.test(m.titres[1]), 'S … la Puma Suede plus ancienne la suit', m.titres);
      dit(!m.titres.some((t) => /sacai|nike/i.test(t)), 'S aucune Sacai ni Nike en suggestion', m.titres);
      dit(m.titres.length <= 5, `S peu de choix : ${m.titres.length} suggestion(s) au plus 5`);
      dit(m.voirTout >= 44 && !m.recherche, `S « Voir tout » (${m.voirTout} px) cache la longue liste`);
      dit(!m.petits.length && m.debordePage <= 1, 'S cibles ≥ 44 px, rien ne déborde', m.petits);
      dit((await liensLocaux(pg)) === L0, 'N ouvrir la feuille ne relie rien');
      // « Voir tout » : la liste et sa recherche ; « sacai » la trouve.
      await pg.locator('[data-fr-voir-tout]').click().catch(() => {});
      await pg.waitForTimeout(400);
      const r1 = await pg.evaluate(() => ({ champ: !!document.querySelector('[data-fr-recherche]'), focus: document.activeElement && document.activeElement.hasAttribute('data-fr-recherche') }));
      await pg.locator('[data-fr-recherche]').fill('sacai').catch(() => {});
      await pg.waitForTimeout(400);
      const r2 = await pg.evaluate(mesure);
      await pg.screenshot({ path: path.join(SHOTS, `voir-tout-${W}-${th}.png`) });
      dit(r1.champ && r2.tous.some((t) => /sacai/i.test(t)), '« Voir tout » ouvre la recherche ; « sacai » trouve la Sacai (elle reste reliable à la main)', r2.tous);
      // T — un toucher relie la suggestion.
      await pg.locator('[data-fr-recherche]').fill('').catch(() => {});
      await pg.locator('[data-fr-suggestions] [data-fr-relier]').first().click().catch(() => {});
      const enr = await attendre(pg, (l0) => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let mm = null; try { mm = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(mm || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()) !== l0; }, 15000, L0);
      const lie = JSON.parse(await liensLocaux(pg)).find(([k, v]) => v === '99700000001');
      dit(enr && lie && /7700000003/.test(lie[0]), 'T 1 toucher sur « Relier » : l’achat Puma est relié à la Puma d’AUJOURD’HUI', lie);
      await pg.screenshot({ path: path.join(SHOTS, `relie-${W}-${th}.png`) });
      dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
