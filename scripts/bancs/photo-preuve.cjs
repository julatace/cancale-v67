require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « PHOTO DU COLIS » — la preuve à l'emballage (9 déc., lot photo-preuve), l'écran Ventes RENDU sur la base INVENTÉE de
//  design-passe (aucune donnée réelle). Les lignes `colis_photo_*` / `colis_photo2_*` sont servies et reçues ici, en mémoire,
//  à la forme de PostgREST (GET `id=eq.` projeté `data->>`, POST `on_conflict`).
//  390 × 844 tactile (clair, sombre) et 1512 (clair) :
//    L  la ligne d'une vente à expédier porte le geste « Photo du colis » (balayage), aucune ligne ne porte une photo ni un
//       reproche (« pas de photo ») ;
//    F  la fiche (à côté d'« Imprimer ») : DEUX cases carrées, la 1re photo (déjà rangée) datée, la 2e vide « 2ᵉ photo » ;
//       « Imprimer » est toujours là (jamais bloquant) ; cases ≥ 44 px, dans leur carte, rien ne déborde ;
//    P  toucher la case vide ⇒ l'appareil photo ⇒ UNE écriture `colis_photo2_v_{tx}` (owner, JPEG, n° de CETTE vente) et la case
//       se remplit, datée ;
//    G  le geste de la ligne (balayage) sur une AUTRE vente ⇒ SA ligne `colis_photo_v_{son tx}` (jamais celle d'une autre).
//  `SHOTS=dossier` garde les captures (dsf 2). `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-photo-preuve');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const VUES = String(process.env.VUES || '390:clair,390:sombre,1512:clair').split(',').map((x) => { const [w, t] = x.split(':'); return { W: Number(w), th: t || 'clair' }; });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(250); } return false; };

// Une image inventée (un carré gris en JPEG valide, fabriqué par le navigateur du banc).
async function jpegInvente(nav) {
  const pg = await nav.newPage();
  const b64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const x = c.getContext('2d');
    x.fillStyle = '#c8b59a'; x.fillRect(0, 0, 900, 700); x.fillStyle = '#f4f1ea'; x.fillRect(220, 220, 460, 260); x.strokeStyle = '#6b5a45'; x.lineWidth = 12; x.strokeRect(40, 40, 820, 620);
    return c.toDataURL('image/jpeg', 0.8).split(',')[1]; });
  await pg.close();
  return Buffer.from(b64, 'base64');
}

async function brancherPhotos(pg, store, ecrits) {
  await pg.route('**/rest/v1/app_data**', async (route) => {
    const req = route.request(); const u = decodeURIComponent(req.url());
    if (req.method() === 'POST') {
      let rows = null; try { rows = JSON.parse(req.postData() || 'null'); } catch (_) { rows = null; }
      if (Array.isArray(rows) && rows.length && rows.every((r) => r && /^colis_photo2?_/.test(r.id))) {
        for (const r of rows) { ecrits.push(r); store.set(r.id, r.data); }
        return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      }
      return route.fallback();
    }
    const m = /[?&]id=eq\.(colis_photo2?_[\w-]+)/.exec(u);
    if (!m) return route.fallback();
    const d = store.get(m[1]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    if (!d) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    const o = {}; for (const part of sel.split(',')) { const k = /^(\w+):data->>(\w+)$/.exec(part); if (k) o[k[1]] = d[k[2]] == null ? null : String(d[k[2]]); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([o]) });
  });
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const JPEG = await jpegInvente(nav);
  const PHOTO1 = 'data:image/jpeg;base64,' + JPEG.toString('base64');
  try {
    for (const { W, th } of VUES) {
      const tel = W < 600;
      console.log(`\n── Ventes · À envoyer · Photo du colis · ${W} · ${th}`);
      const store = new Map(); const ecrits = [];
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: th === 'sombre', b: base(), url: '/?tab=ventes', dsf: DSF });
      await brancherPhotos(pg, store, ecrits);
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => !!document.querySelector('[data-vn="ventes"]'), 40000);
      await pg.evaluate(() => { const b = document.querySelector('[data-colis-onglet-choix="envoyer"]'); if (b) b.click(); });
      await attendre(pg, (tel) => !!document.querySelector(tel ? '[data-vn-rang^="v:"]' : '[data-tt-plus^="v:"]'), 30000, tel);
      await pg.waitForTimeout(1500);
      // L — les lignes (téléphone : le balayage ; ordinateur : le « ⋯ » de la ligne du tableau)
      const L = await pg.evaluate((tel) => {
        const rangs = tel ? [...document.querySelectorAll('.n-rangee[data-vn-rang^="v:"]')] : [...document.querySelectorAll('[data-tt-plus^="v:"]')].map((b) => b.closest('tr'));
        return { n: rangs.length, cles: rangs.map((r) => tel ? r.getAttribute('data-vn-rang') : r.querySelector('[data-tt-plus]').getAttribute('data-tt-plus')),
          avecGeste: tel ? rangs.filter((r) => [...r.querySelectorAll('.n-rangee-action')].some((a) => /Photo du colis/.test(a.textContent))).length : null,
          surLigne: rangs.filter((r) => r.querySelector('[data-preuve-colis], [data-preuve-case]')).length,
          reproche: /pas de photo|photo manquante|sans photo du colis/i.test(document.querySelector('.vrm-main').innerText) };
      }, tel);
      if (!dit(L.n >= 2, `les ventes Vinted à expédier sont rendues (${L.n})`)) { await ctx.close(); continue; }
      const menuDe = async (cle, choix) => { await pg.locator(`[data-tt-plus="${cle}"]`).first().click(); await attendre(pg, (c) => !!document.querySelector(`[data-tt-plus-choix="${c}"]`), 4000, choix); };
      if (!tel) {
        let n = 0; for (const cle of L.cles.slice(0, 3)) { await menuDe(cle, 'photo-colis'); if (await pg.evaluate(() => [...document.querySelectorAll('[data-tt-plus-choix="photo-colis"]')].some((e) => /Photo du colis/.test(e.textContent)))) n++; await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); }
        L.avecGeste = n; L.n = Math.min(3, L.n);
      }
      dit(L.avecGeste === L.n, `L chaque ligne porte « Photo du colis » (${tel ? 'balayage' : 'menu ⋯'} : ${L.avecGeste}/${L.n})`);
      dit(!L.surLigne && !L.reproche, 'L aucune photo ni reproche posés sur les lignes (geste facultatif)', L);
      const tx1 = L.cles[0].slice(2), tx2 = L.cles[1].slice(2);
      // Une 1re photo déjà rangée pour la vente 1 (hier soir).
      store.set('colis_photo_v_' + tx1, { b64: PHOTO1, at: '2026-12-08T19:42:00.000Z', site: 'v', tx: tx1, num: '', rang: 1 });
      await pg.screenshot({ path: path.join(SHOTS, `preuve-liste-${W}-${th}.png`) });
      // F — la fiche
      if (tel) await pg.locator(`[data-vn-rang="v:${tx1}"] .n-rangee-corps`).first().click();
      else { await menuDe('v:' + tx1, 'ouvrir'); await pg.locator('[data-tt-plus-choix="ouvrir"]').first().click(); }
      const vu = await attendre(pg, () => { const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); return !!(g && g.querySelector('[data-preuve-case="1"][data-preuve-at]')); }, 12000);
      const F = await pg.evaluate(() => {
        const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); if (!g) return null;
        g.scrollIntoView({ block: 'center' });
        const R = (e) => e.getBoundingClientRect(); const carte = g.getBoundingClientRect();
        const cases = [...g.querySelectorAll('[data-preuve-case]')];
        const boutons = [...g.querySelectorAll('button')].filter((b) => b.getClientRects().length);
        const fiche = g.closest('[role="dialog"], .n-feuille, .n-volet, [data-vn-detail], .vrm-main') || document.body;
        return { cases: cases.length, c1: cases[0] ? { at: cases[0].getAttribute('data-preuve-at'), date: (cases[0].querySelector('.vrm-ppc-date') || {}).textContent || '', img: !!cases[0].querySelector('img') } : null,
          c2: cases[1] ? { vide: cases[1].classList.contains('is-vide'), txt: cases[1].textContent.trim() } : null,
          carres: cases.map((c) => { const b = c.querySelector('.vrm-ppc-img, .vrm-ppc-prendre'); const r = b ? R(b) : null; return r ? [Math.round(r.width), Math.round(r.height)] : null; }),
          petits: boutons.filter((b) => R(b).height < 43.5 || R(b).width < 43.5).map((b) => b.textContent.trim() + ':' + Math.round(R(b).width) + 'x' + Math.round(R(b).height)),
          dehors: cases.filter((c) => { const r = R(c); return r.left < carte.left - 0.5 || r.right > carte.right + 0.5; }).length,
          imprimer: !!fiche.querySelector('[data-vn-geste="imprimer"], [data-vn-geste="lien"], [data-vn-generer]'), deb: document.documentElement.scrollWidth - innerWidth };
      });
      if (dit(vu && F && F.cases === 2, 'F la fiche montre DEUX cases « Photo du colis »', F)) {
        dit(F.c1 && F.c1.img && F.c1.at && /\d/.test(F.c1.date), `F la 1re photo est là, datée (« ${F.c1 && F.c1.date} »)`, F.c1);
        dit(F.c2 && F.c2.vide && /2ᵉ photo/.test(F.c2.txt), 'F la 2e case est vide : « 2ᵉ photo », un toucher', F.c2);
        dit(F.carres.every((x) => x && Math.abs(x[0] - x[1]) <= 1 && x[0] >= 44), `F cases carrées et ≥ 44 px (${JSON.stringify(F.carres)})`);
        dit(!F.petits.length && !F.dehors && F.deb <= 1, 'F aucune cible < 44 px, rien ne sort de la carte ni de l’écran', F);
        dit(F.imprimer, 'F « Imprimer » (ou son lien) reste dans la fiche : la photo ne bloque rien');
      }
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOTS, `preuve-fiche-${W}-${th}.png`) });
      // P — toucher la case vide
      const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null),
        pg.evaluate(() => { const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); const b = g && g.querySelector('[data-preuve-prendre="2"]'); if (b) b.click(); })]);
      if (dit(!!fc, 'P la case vide ouvre l’appareil photo (sélecteur de fichier, capture)')) {
        await fc.setFiles({ name: 'colis.jpg', mimeType: 'image/jpeg', buffer: JPEG });
        await attendre(pg, () => { const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); return !!(g && g.querySelector('[data-preuve-case="2"][data-preuve-at]')); }, 10000);
        const e2 = ecrits.filter((x) => x.id === 'colis_photo2_v_' + tx1);
        dit(ecrits.length === 1 && e2.length === 1 && e2[0].owner === UID && /^data:image\/jpeg;base64,/.test(e2[0].data.b64) && e2[0].data.tx === tx1 && e2[0].data.b64.length <= 480 * 1024,
          `P UNE écriture, SA ligne colis_photo2_v_${tx1} (owner, JPEG ≤ 480 Ko, n° de CETTE vente)`, ecrits.map((x) => ({ id: x.id, o: x.owner, t: x.data && x.data.tx })));
        const rempli = await pg.evaluate(() => { const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); const p = g && g.querySelector('[data-preuve-etat]'); return p ? p.getAttribute('data-preuve-etat') : ''; });
        dit(rempli === '2', `P les deux cases sont pleines, datées (état ${rempli})`);
        await pg.waitForTimeout(400);
        await pg.screenshot({ path: path.join(SHOTS, `preuve-fiche-2-${W}-${th}.png`) });
        // R — « Retirer » ne se rattrape pas : le 1er toucher demande « Oui, retirer », rien n'est écrit ; le 2e vide SA ligne.
        const nR = ecrits.length;
        const clic = () => pg.evaluate(() => { const g = [...document.querySelectorAll('[data-vn-preuve]')].find((e) => e.getClientRects().length); const b = g && g.querySelector('[data-preuve-retirer="2"]'); if (b) b.click(); return b ? b.textContent.trim() : ''; });
        await clic(); await pg.waitForTimeout(300);
        const demande = await pg.evaluate(() => { const b = document.querySelector('[data-preuve-retirer="2"][data-preuve-sur="1"]'); return b ? b.textContent.trim() : ''; });
        dit(/Oui, retirer/.test(demande) && ecrits.length === nR, `R 1er toucher : « ${demande} », rien écrit`);
        await clic(); await attendre(pg, () => !!document.querySelector('[data-preuve-case="2"].is-vide'), 6000);
        const vid = ecrits.slice(nR);
        dit(vid.length === 1 && vid[0].id === 'colis_photo2_v_' + tx1 && vid[0].data.b64 === null, 'R 2e toucher : SA ligne vidée, la 1re photo reste', vid.map((x) => x.id));
      }
      // G — le geste de la LIGNE d'une autre vente
      if (tel) {
        await pg.keyboard.press('Escape').catch(() => {});
        await pg.goBack().catch(() => {});
        await attendre(pg, () => !!document.querySelector(`.n-rangee[data-vn-rang^="v:"]`), 10000);
      }
      const n0 = ecrits.length;
      if (!tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300); await menuDe('v:' + tx2, 'photo-colis'); }
      const [fc2] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null),
        tel ? pg.evaluate((tx) => { const r = document.querySelector(`.n-rangee[data-vn-rang="v:${tx}"]`); const a = r && [...r.querySelectorAll('.n-rangee-action')].find((x) => /Photo du colis/.test(x.textContent)); if (a) a.click(); }, tx2)
          : pg.locator('[data-tt-plus-choix="photo-colis"]').first().click()]);
      if (dit(!!fc2, `G « Photo du colis » d’une autre vente (${tel ? 'balayage' : 'menu ⋯'}) ouvre l’appareil photo`)) {
        await fc2.setFiles({ name: 'colis2.jpg', mimeType: 'image/jpeg', buffer: JPEG });
        await attendre(pg, () => false, 2500).catch(() => {});
        const nv = ecrits.slice(n0);
        dit(nv.length === 1 && nv[0].id === 'colis_photo_v_' + tx2 && nv[0].data.tx === tx2, `G SA ligne colis_photo_v_${tx2}, jamais celle d’une autre vente`, nv.map((x) => x.id));
      }
      dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
