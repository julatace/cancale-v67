// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE PANNEAU À LA DEMANDE » (28 déc., `panneaudemande`)
//
//  Constat du 27 déc. (audit du panneau) : 4,2 Mo de scripts injectés dans CHAQUE page Vinted, panneau ouvert ou non.
//  Un VRAI Chromium, la VRAIE extension (`--load-extension`), des pages vinted.fr INVENTÉES (servies par le banc, rien ne sort :
//  `--host-resolver-rules` + `route`), et la trace de Chromium (`EvaluateScript` : compilation + exécution de chaque script).
//  Pour chaque type de page (accueil, catalogue, article, dressing, messages, dépôt) :
//    D1 aucun fichier du panneau (FICHIERS_PANNEAU, background.js) n'est évalué au chargement, ni après, sans geste ;
//    D2 le petit chargeur (vrm-panneau-charge.js) est là ;
//  Puis, sur une page :
//    D3 ouvrir le panneau (toucher le logo) ⇒ chaque fichier du panneau évalué UNE fois, le panneau ouvert et complet ;
//    D4 le fermer et le rouvrir ⇒ aucun fichier rechargé ;
//    D5 recharger la page ⇒ de nouveau rien tant qu'il n'est pas rouvert.
//  Chiffres rapportés (médianes) : octets injectés par page, temps d'évaluation des scripts de l'extension au chargement,
//  temps jusqu'au panneau prêt à la 1re et à la 2e ouverture.
//  §6.1 : `BANC_EXT=<dossier>` (l'extension d'avant) ⇒ D1 rouge (elle injecte tout) ; les chiffres d'avant sont rapportés.
//  Usage : node scripts/bancs/panneau-a-la-demande.cjs [--tours 3] [--json sortie.json]
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const chargerPw = () => { for (const p of [__dirname, process.cwd(), path.join(__dirname, '..', '..')]) { try { return require(require.resolve('playwright', { paths: [p] })); } catch (_) {} } return null; };
const pw = chargerPw();
const RACINE = path.join(__dirname, '..', '..');
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const EXT = path.resolve(process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension'));
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const TOURS = Math.max(1, Number(arg('--tours')) || 3);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 400) : ''}`); } };
const T0 = Date.now(); const pas = (q) => { if (process.env.BANC_PAS) console.log(`    · ${((Date.now() - T0) / 1000).toFixed(1)} s ${q}`); };
const med = (l) => { const s = l.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };

// La liste du panneau, lue dans l'extension MESURÉE (l'arbre d'avant n'en a pas : on prend celle de l'extension d'aujourd'hui).
const lireListe = (dir) => { try { const m = /^const FICHIERS_PANNEAU = (\[[^\n]*?\]); *\/\/ <fichiers-panneau>/m.exec(fs.readFileSync(path.join(dir, 'background.js'), 'utf8')); return m ? JSON.parse(m[1]) : null; } catch (_) { return null; } };
const PANNEAU = lireListe(EXT) || lireListe(path.join(RACINE, 'vinted-sync-extension')) || [];
const AVEC_CHARGEUR = fs.existsSync(path.join(EXT, 'vrm-panneau-charge.js'));
const taille = (f) => { try { return fs.statSync(path.join(EXT, f)).size; } catch (_) { return 0; } };

const PAGES = { accueil: '/', catalogue: '/catalog?search_text=baskets', article: '/items/4242424242-baskets-banc', dressing: '/member/424242-banc', messages: '/inbox/4242', depot: '/items/new' };
const HTML = (titre) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre} — banc</title></head><body><header><a href="/">Vinted (banc)</a></header><main><h1>${titre}</h1>${Array.from({ length: 24 }, (_, i) => `<article class="feed-grid__item"><a href="/items/${4242000 + i}-banc">Article inventé ${i + 1}</a><span>${10 + i},00 €</span></article>`).join('')}</main></body></html>`;

async function tracer(page, fn) {
  const c = await page.context().newCDPSession(page);
  const ev = []; c.on('Tracing.dataCollected', (d) => { for (const e of d.value) if (e.ph === 'X' && (e.name === 'EvaluateScript' || e.name === 'FunctionCall')) ev.push(e); });
  const fin = new Promise((r) => c.once('Tracing.tracingComplete', r));
  await c.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline'] }, transferMode: 'ReportEvents' });
  await fn();
  await Promise.race([c.send('Tracing.end').then(() => fin), attendre(45000)]); await c.detach().catch(() => {});
  const ext = (e) => { const u = String((e.args && e.args.data && e.args.data.url) || ''); return /^chrome-extension:\/\//.test(u) ? u.split('/').pop().split('?')[0] : null; };
  const evals = ev.filter((e) => e.name === 'EvaluateScript' && ext(e)).map((e) => ({ f: ext(e), ms: e.dur / 1000 }));
  const appels = ev.filter((e) => e.name === 'FunctionCall' && ext(e)).reduce((s, e) => s + e.dur / 1000, 0);
  return { evals, appels };
}
// Le monde isolé de l'extension dans CETTE page (là où vivent ses scripts de contenu).
async function mondeExt(page) {
  const c = await page.context().newCDPSession(page);
  const ctxs = []; c.on('Runtime.executionContextCreated', (e) => ctxs.push(e.context));
  await c.send('Runtime.enable'); await attendre(150);
  let id = null;
  for (const x of ctxs) {
    if (!x.auxData || x.auxData.isDefault) continue;
    const r = await c.send('Runtime.evaluate', { expression: "typeof VRM_UI !== 'undefined'", contextId: x.id, returnByValue: true }).catch(() => null);
    if (r && r.result && r.result.value === true) { id = x.id; break; }
  }
  const ev = async (expr, promesse) => { const r = await c.send('Runtime.evaluate', { expression: expr, contextId: id, returnByValue: true, awaitPromise: !!promesse }).catch((e) => ({ erreur: String(e) })); return r && r.result ? r.result.value : r; };
  return { id, ev, c };
}
const PRET_JS = `new Promise((ok) => { const t0 = performance.now(); const h = document.getElementById('vrm-badge');
  const pret = () => !!h && h.hasAttribute('data-carte') && (!globalThis.VRM_PANNEAU_CHARGE || globalThis.VRM_PANNEAU_CHARGE.pret());
  const tour = () => { if (pret()) requestAnimationFrame(() => requestAnimationFrame(() => ok(Math.round((performance.now() - t0 + (globalThis.__bancAvant || 0)) * 10) / 10))); else if (performance.now() - t0 > 15000) ok(null); else requestAnimationFrame(tour); };
  tour(); })`;

(async () => {
  if (!pw) { console.log('❌ playwright introuvable'); process.exit(1); }
  console.log(`Extension mesurée : ${path.relative(RACINE, EXT) || EXT}${AVEC_CHARGEUR ? '' : ' (sans chargeur : l’extension d’avant)'} · ${PANNEAU.length} fichiers du panneau · ${TOURS} tour(s)`);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-panneau-demande-'));
  const ctx = await pw.chromium.launchPersistentContext(udd, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1512, height: 950 },
    args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND', '--use-angle=swiftshader', `--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  const res = { ext: path.relative(RACINE, EXT) || EXT, chargeur: AVEC_CHARGEUR, pages: {}, ouverture: {} };
  try {
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'www.vinted.fr' && r.request().resourceType() === 'document') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML(decodeURIComponent(u.pathname)) });
      return r.abort();
    });
    await attendre(2500);
    { const p = await ctx.newPage(); await p.goto('https://www.vinted.fr/', { waitUntil: 'load' }).catch(() => {}); await attendre(2500); await p.close(); }   // le fond réveillé, une première page
    console.log('— Au chargement, sans geste —');
    for (const [nom, chemin] of Object.entries(PAGES)) {
      const octets = [], evalMs = [], apresMs = [], panneauVu = new Set(); let chargeur = true, n = 0;
      for (let t = 0; t < TOURS; t++) {
        // Une page tuée par la machine (mémoire) n'est pas une mesure : elle est refaite, trois fois au plus.
        let p = null, lu = null;
        for (let essai = 0; essai < 3 && !lu; essai++) {
          p = await ctx.newPage(); pas(nom + ' page ouverte');
          try { lu = await tracer(p, async () => { await p.goto('https://www.vinted.fr' + chemin, { waitUntil: 'load', timeout: 60000 }); pas(nom + ' chargée'); await attendre(3000); }); }
          catch (e) { console.log(`    (page refaite : ${String(e && e.message).split('\n')[0].slice(0, 80)})`); await p.close().catch(() => {}); p = null; await attendre(3000); }
        }
        if (!lu) throw new Error(nom + ' : trois pages tuées de suite');
        const { evals, appels } = lu;
        pas(nom + ' trace lue (' + evals.length + ' évaluations)');
        const vus = [...new Set(evals.map((e) => e.f))];
        n = vus.length;
        octets.push(vus.reduce((s, f) => s + taille(f), 0));
        evalMs.push(evals.reduce((s, e) => s + e.ms, 0));
        apresMs.push(appels);
        for (const f of vus) if (PANNEAU.includes(f)) panneauVu.add(f);
        if (AVEC_CHARGEUR && !vus.includes('vrm-panneau-charge.js')) chargeur = false;
        await p.close();
      }
      res.pages[nom] = { fichiers: n, octets: med(octets), evaluationMs: med(evalMs), appelsApresMs: Math.round(med(apresMs) * 10) / 10 };
      console.log(`  ${nom.padEnd(10)} ${String(n).padStart(2)} fichiers · ${(med(octets) / 1e6).toFixed(3)} Mo · évaluation ${med(evalMs).toFixed(1)} ms · appels ensuite ${med(apresMs).toFixed(1)} ms`);
      dit(panneauVu.size === 0, `D1 ${nom} : aucun fichier du panneau évalué sans geste`, [...panneauVu].join(', '));
      if (AVEC_CHARGEUR) dit(chargeur, `D2 ${nom} : le chargeur est injecté`);
    }
    console.log('— Le panneau ouvert —');
    const prem = [], deux = [];
    for (let t = 0; t < TOURS; t++) {
      const p = await ctx.newPage();
      await p.goto('https://www.vinted.fr' + PAGES.article, { waitUntil: 'load' }); await attendre(2500);
      const m = await mondeExt(p);
      if (!m.id) { dit(false, 'le monde de l’extension est trouvé dans la page'); await p.close(); break; }
      const r = await p.evaluate(() => { const h = document.getElementById('vrm-badge'); if (!h) return null; const b = h.getBoundingClientRect(); return { x: b.right - 22, y: b.bottom - 22 }; });
      if (!r) { dit(false, 'le logo VRM est posé dans la page'); await p.close(); break; }
      const vus = []; await m.c.send('Debugger.enable'); m.c.on('Debugger.scriptParsed', (e) => { const f = String(e.url || '').split('/').pop(); if (PANNEAU.includes(f)) vus.push(f); });
      const avant = vus.length;
      const attente1 = m.ev(PRET_JS, true);
      await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.up();
      const t1 = await attente1; prem.push(t1);
      await attendre(400);
      const apres1 = vus.slice(avant);
      if (t === 0) {
        const fois = PANNEAU.map((f) => apres1.filter((x) => x === f).length);
        if (AVEC_CHARGEUR) dit(PANNEAU.every((f, i) => fois[i] === 1), 'D3 1re ouverture : chaque fichier du panneau évalué une fois', PANNEAU.filter((f, i) => fois[i] !== 1).join(', '));
        dit(t1 != null, 'D3 1re ouverture : le panneau est ouvert et complet', String(t1));
        const complet = await m.ev("!!(globalThis.VRM_GESTION && globalThis.VRM_MAILS && globalThis.VRM_VRAC && globalThis.VRM_DEPOT && globalThis.vrmTuto)");
        dit(complet === true, 'D3 les vues du panneau sont là (Gestion, E-mails, vrac, dépôt, tuto)');
      }
      // fermer, rouvrir
      await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.up(); await attendre(500);
      const n2 = vus.length;
      const attente2 = m.ev(PRET_JS, true);
      await p.mouse.move(r.x - 2, r.y - 2); await p.mouse.down(); await p.mouse.up();
      const t2 = await attente2; deux.push(t2);
      await attendre(300);
      if (t === 0) dit(vus.length === n2, 'D4 2e ouverture : aucun fichier rechargé', vus.slice(n2).join(', '));
      if (t === 0) {
        // D5 : recharger ⇒ rien de nouveau sans geste
        vus.length = 0;
        await p.reload({ waitUntil: 'load' }); await attendre(3000);
        dit(vus.length === 0, 'D5 page rechargée : rien du panneau tant qu’il n’est pas rouvert', vus.join(', '));
      }
      await m.c.detach().catch(() => {});
      await p.close();
    }
    res.ouverture = { premiereMs: med(prem), deuxiemeMs: med(deux), mesures: { prem, deux } };
    console.log(`  1re ouverture : ${med(prem)} ms · 2e : ${med(deux)} ms (du toucher au panneau prêt, deux images comprises ; médianes de ${prem.join(' / ')} et ${deux.join(' / ')})`);
  } catch (e) { dit(false, 'le banc va au bout', e && e.stack); }
  finally { await ctx.close().catch(() => {}); fs.rmSync(udd, { recursive: true, force: true }); }
  const j = arg('--json'); if (j) fs.writeFileSync(j, JSON.stringify(res, null, 2));
  console.log(`\n${ko ? '❌' : '✅'} panneau à la demande : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
