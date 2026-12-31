// ═══════════════════════════════════════════════════════════════════════════
// BANC : « PHOTO DU TICKET » ⇒ PRIX D'ACHAT PROPOSÉS (22 déc. 2026, lot ticket-achat)
// ═══════════════════════════════════════════════════════════════════════════
// Données INVENTÉES (dépôt public) : 7 fiches, un faux ticket de friperie dessiné ICI en image (PNG fait par le navigateur
// du banc, jamais monté dans le dépôt). Horloge au 22 déc. 2026, 390 px tactile et 1512 px, clair et sombre.
// Chromium sous Linux n'a ni l'IA de Chrome ni `TextDetector` : le banc pose un FAUX détecteur (390) et une FAUSSE IA sur
// image (1512) qui rendent ce que porte l'image ; une vue sans aucun des deux juge « Lecture impossible ici ».
//   A. Ventes → « Coût d'achat » → saisie en série → « Photo du ticket » : la feuille s'ouvre ;
//   B. la photo choisie ⇒ les lignes lues, chacune avec SA proposition ; le total ≠ la somme ⇒ « Le total ne correspond
//      pas : vérifie » ; N°6 (numérotée avant le ticket) et N°7 (déjà 50 €) ne sont jamais proposées ;
//   C. RIEN n'est écrit avant SON « Enregistrer » (ni la fiche locale, ni la base) ; aucune requête pendant la lecture ;
//   D. « Relier » ×2 + le lot relié à 3 articles ⇒ « Enregistrer 3 lignes » ⇒ 2 prix posés (source « ticket »), le lot
//      SANS prix sur ses 3 articles (jamais 15 ÷ 3), N°7 garde 50 € ; parti au nuage ;
//   E. sans IA ni détecteur : « Lecture impossible ici, saisis les prix » et « Saisir les prix » ramène à la saisie.
// (23 déc.) « aucune requête » = ni la photo (> 20 ko), ni l'IA en ligne, ni un hôte tiers ; les petites écritures de l'app dans
// sa propre base (app_data) ne portent pas la photo — les prix, eux, sont comptés par `prixDe`.
// Lancer : npm run build && BANC_PORT=47xx node scripts/bancs/ticket-prix-achat.cjs  (SHOTS=<dossier>, VUES=390-clair,…)
require('./_porte-banc.cjs');
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4793);
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });   // le dossier des captures peut ne pas exister encore
const VUES = process.env.VUES ? process.env.VUES.split(',') : null;
const MAINTENANT = '2026-12-22T10:00:00+01:00';
const A = '111';
const ACCOUNTS = [{ id: 1, vinted_user_id: A, login: 'friperie_inventee', domain: 'www.vinted.fr', updated_at: '2026-12-22T08:00:00Z' }];

// Les fiches : N°1 jean, N°2 Nike, N°3-5 t-shirts (le lot), N°6 robe numérotée AVANT le ticket, N°7 jean DÉJÀ à 50 €.
const F = (n, titre, quand, x = {}) => [String(900000 + n), { numero: String(n), title: titre, numberedAt: quand, accountId: A, ...x }];
const FICHES = Object.fromEntries([
  F(1, 'Jean Levis 501 bleu inventé', '2026-12-13T10:00:00Z'),
  F(2, 'Nike Air Max 90 inventée', '2026-12-13T11:00:00Z'),
  F(3, 'T-shirt rayé inventé', '2026-12-14T10:00:00Z'),
  F(4, 'T-shirt blanc inventé', '2026-12-14T10:05:00Z'),
  F(5, 'T-shirt noir inventé', '2026-12-14T10:10:00Z'),
  F(6, 'Robe fleurie inventée', '2026-11-01T10:00:00Z'),
  F(7, 'Jean Levis 501 déjà saisi inventé', '2026-12-13T09:00:00Z', { buyPrice: '50' }),
]);
// Le faux ticket : ce que l'image porte (dessinée plus bas), et ce que les faux lecteurs en rendent.
const TICKET = [['FRIPERIE INVENTÉE DU PORT', ''], ['12/12/2026  10:41', ''], ['JEAN LEVIS 501', '12,50'], ['NIKE AIR MAX 90', '25,00'], ['LOT 3 PIECES TSHIRT', '15,00'], ['TOTAL', '56,50'], ['ESPECES', '60,00'], ['RENDU', '3,50']];
const BLOCS = TICKET.flatMap(([g, d], i) => [{ rawValue: g, boundingBox: { x: 20, y: 40 + i * 34, width: 220, height: 24 } }, ...(d ? [{ rawValue: d, boundingBox: { x: 300, y: 42 + i * 34, width: 70, height: 24 } }] : [])]);
const IA = { lignes: [{ libelle: 'JEAN LEVIS 501', prix: '12,50' }, { libelle: 'NIKE AIR MAX 90', prix: '25,00' }, { libelle: 'LOT 3 PIECES TSHIRT', prix: '15,00' }], total: '56,50', date: '12/12/2026', magasin: 'Friperie inventée du port' };
const mainDe = () => ({ vinted_annonce_numeros: FICHES, vrm_visite_vue: true, vinted_buyprice_by_num: { 7: '50' } });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 180)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = '2026-12-22T08:00:00Z'; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};

// (23 déc.) Une écriture qui compte = une écriture qui CHANGE un prix d'achat (`vinted_buyprice_by_num`, `buyPrice` d'une fiche,
// la trace `buyTicket` d'un lot). L'app de main publie d'autres lignes dans `main` (bénéfice, colis…) : elles ne posent aucun prix.
const prixDe = (m) => { m = m || {}; const f = m.vinted_annonce_numeros || {}; return JSON.stringify([m.vinted_buyprice_by_num || null, Object.keys(f).sort().map((k) => [k, f[k] && f[k].buyPrice || null, f[k] && f[k].buyTicket || null])]); };
async function contexte(b, vp, sombre, opts) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript(({ s, mode, blocs, ia }) => {
    try { if (!sessionStorage.getItem('banc_deja')) { sessionStorage.setItem('banc_deja', '1'); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); } } catch (_) {}
    // Les lecteurs du navigateur : absents de Chromium sous Linux — le banc pose les siens (aucun réseau).
    try { delete window.LanguageModel; delete window.TextDetector; } catch (_) {}
    window.__lectures = 0;
    if (mode === 'texte') window.TextDetector = function () { this.detect = async (img) => { window.__lectures++; window.__imageVue = !!img; return blocs; }; };
    if (mode === 'ia') window.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: async (msgs, o) => { window.__lectures++; window.__contrainte = !!(o && o.responseConstraint); window.__imageVue = !!(msgs && msgs[0] && msgs[0].content && msgs[0].content.some((c) => c.type === 'image' && c.value)); return JSON.stringify(ia); }, destroy() {} }) };
  }, { s: !!sombre, mode: opts.mode, blocs: BLOCS, ia: IA });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  opts.requetes = [];
  pg.on('request', (q) => opts.requetes.push({ u: q.url(), m: q.method(), n: (q.postData() || '').length, t: Date.now() }));
  await pg.clock.install({ time: new Date(MAINTENANT) });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      let rendu = '[]';
      try {
        const corps = JSON.parse(route.request().postData() || 'null');
        const surMain = /id=eq\.main/.test(u) && corps && !Array.isArray(corps) && corps.data && typeof corps.data === 'object';
        if (surMain) { const av = prixDe(opts.main); opts.main = { ...opts.main, ...corps.data }; if (prixDe(opts.main) !== av) opts.ecrits = (opts.ecrits || 0) + 1; rendu = JSON.stringify([{ id: 'main', data: opts.main }]); }
        for (const x of [].concat(corps || [])) if (x && x.id === 'main' && x.data && typeof x.data === 'object') { const av = prixDe(opts.main); opts.main = x.data; if (prixDe(opts.main) !== av) opts.ecrits = (opts.ecrits || 0) + 1; }
      } catch (_) {}
      return route.fulfill({ status: route.request().method() === 'PATCH' ? 200 : 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: rendu });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2026-12-22T08:00:00Z', cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: opts.main })]);
    return j([]);
  });
  // (23 déc., train app 6) L'IA de Chrome n'est ouverte qu'aux offres qui la portent (`iaPermise`) : l'abonnement servi est
  // l'offre à 19,99 € (sans plan, « pas su » ⇒ IA fermée). La porte elle-même est jugée par audit-ia-offre-extension.
  await pg.route('**/api/**', (r) => (/\/api\/compte\b/.test(r.request().url()) && /[?&]mode=abonnement\b/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, acces: true, actif: true, statut: 'active', plan: 'pro', configure: true }) })
    : r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' })));
  return { ctx, pg, errs };
}
const touche = async (pg, sel, vp) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (vp.width < 600) await l.tap(); else await l.click(); };
const attrs = (pg, sel, pref) => pg.evaluate(([s, p]) => { const e = document.querySelector(s); if (!e) return null; const o = {}; for (const a of e.getAttributeNames()) if (a.startsWith(p)) o[a.slice(p.length)] = e.getAttribute(a); return o; }, [sel, pref]);
const localFiches = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_annonce_numeros')); } catch (_) { return null; } });
const ouvrirSaisie = async (pg, vp) => {
  await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('[data-nav-entree]') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(3500);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button, summary')].find((x) => /Analyse de tes ventes/.test(x.textContent) && /voir/i.test(x.textContent)); if (b) b.click(); });
  await pg.waitForTimeout(500);
  const sel = await pg.evaluate(() => {
    const vis = (e) => e && e.getBoundingClientRect().height > 0;
    for (const s of ['[data-saisie-serie-ouvrir="ventes"]', '[data-ventes-achats-completer]', '[data-ann-achats-completer]', '[data-ar-serie]']) if (vis(document.querySelector(s))) return s;
    const b = [...document.querySelectorAll('button')].find((x) => /prix d'achat/i.test(x.title || '') && /Coût d'achat|Bénéfice/.test(x.textContent) && vis(x));
    if (b) { b.setAttribute('data-banc-cout', ''); return '[data-banc-cout]'; }
    return null;
  });
  if (sel) await touche(pg, sel, vp);
  else {
    // (22 déc., reprise) Ventes natif : « Coût d'achat · N/M » (claude/saisie-serie-prix-22dec) ; sinon
    // Paramètres → « Argent et factures » → « Prix d'achat » (src/ecrans/Reglages.jsx, `prixachat` : DEMANDE_SAISIE_PRIX puis Annonces).
    await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(3000);
    { const t = pg.getByText('Argent et factures', { exact: true }).first(); await t.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (vp.width < 600) await t.tap({ timeout: 8000 }).catch(() => {}); else await t.click({ timeout: 8000 }).catch(() => {}); }
    await pg.waitForSelector('[data-reglage-id="prixachat"]', { timeout: 30000 }).catch(() => {});
    if (!(await pg.$('[data-reglage-id="prixachat"]'))) return false;
    await touche(pg, '[data-reglage-id="prixachat"]', vp);
  }
  await pg.waitForSelector('[data-fillbuy-feuille]', { timeout: 20000 }).catch(() => {});
  return !!(await pg.$('[data-fillbuy-feuille]'));
};

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch());
  // Le faux ticket, DESSINÉ par le navigateur du banc (une image inventée, jamais dans le dépôt).
  const IMG = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-')), 'ticket-invente.png');
  try {
    const p0 = await b.newPage({ viewport: { width: 400, height: 340 } });
    await p0.setContent(`<body style="margin:0;background:#fff;font:600 18px/1 monospace;color:#111"><div style="padding:24px 20px">${TICKET.map(([g, d]) => `<div style="display:flex;justify-content:space-between;height:34px"><span>${g}</span><span>${d}</span></div>`).join('')}</div></body>`);
    await p0.screenshot({ path: IMG }); await p0.close();
    if (SHOTS) fs.copyFileSync(IMG, path.join(SHOTS, 'ticket-invente.png'));
    const vues = [[{ width: 390, height: 844 }, false, '390-clair', 'texte'], [{ width: 390, height: 844 }, true, '390-sombre', 'texte'], [{ width: 1512, height: 982 }, false, '1512-clair', 'ia'], [{ width: 1512, height: 982 }, true, '1512-sombre', 'ia'], [{ width: 390, height: 844 }, false, '390-aucun', 'aucun']];
    for (const [vp, sombre, nom, mode] of vues) {
      if (VUES && !VUES.includes(nom)) continue;
      console.log(`\n══ ${nom} (lecteur : ${mode})`);
      const opts = { main: mainDe(), mode };
      const { ctx, pg, errs } = await contexte(b, vp, sombre, opts);
      const shot = async (sel, f) => { if (!SHOTS) return; const l = pg.locator(sel).first(); if (await l.count()) { await pg.waitForTimeout(250); await l.screenshot({ path: path.join(SHOTS, `${f}-${nom}.png`) }).catch(() => {}); } };
      const page = async (f) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${f}-${nom}.png`) }).catch(() => {}); };

      await essaie('A. ouvrir', async () => {
        const o = await ouvrirSaisie(pg, vp);
        dit(o, 'la saisie en série s’ouvre (« Coût d’achat », sinon Paramètres → Prix d’achat)');
        dit(!!(await pg.$('[data-ticket-ouvrir]')), '« Photo du ticket » est dans la saisie en série');
        await page('saisie');
        await touche(pg, '[data-ticket-ouvrir]', vp);
        await pg.waitForSelector('[data-ticket-feuille="photo"]', { timeout: 10000 });
        dit(!!(await pg.$('[data-ticket-garde]')), 'la feuille dit que la photo reste sur l’appareil');
        await shot('[data-ticket-feuille]', 'feuille-photo');
      });

      if (mode === 'aucun') {
        await essaie('E. impossible', async () => {
          await pg.setInputFiles('[data-ticket-fichier]', IMG);
          await pg.waitForSelector('[data-ticket-impossible]', { timeout: 10000 });
          const t = await pg.evaluate(() => document.querySelector('[data-ticket-impossible]').textContent);
          dit(/Lecture impossible ici, saisis les prix/.test(t), '« Lecture impossible ici, saisis les prix »', t);
          await shot('[data-ticket-feuille]', 'impossible');
          await touche(pg, '[data-ticket-saisir]', vp);
          await pg.waitForTimeout(600);
          dit(!(await pg.$('[data-ticket-feuille]')) && !!(await pg.$('[data-fillbuy-feuille]')), '« Saisir les prix » ramène à la saisie en série');
          dit(!opts.ecrits, 'aucune écriture', String(opts.ecrits || 0));
        });
      } else {
        await essaie('B-C. lecture', async () => {
          const t0 = Date.now();
          await pg.setInputFiles('[data-ticket-fichier]', IMG);
          await pg.waitForSelector('[data-ticket-feuille="lu"]', { timeout: 15000 });
          const t1 = Date.now();
          const lu = await pg.evaluate(() => ({ n: window.__lectures, image: window.__imageVue, c: window.__contrainte, moteur: document.querySelector('[data-ticket-feuille]').getAttribute('data-ticket-moteur') }));
          dit(lu.n === 1 && lu.image === true && lu.moteur === mode && (mode !== 'ia' || lu.c === true), `l’image est lue par le lecteur du navigateur (${mode})`, JSON.stringify(lu));
          const reseau = opts.requetes.filter((q) => q.t >= t0 && q.t <= t1 && (/\/api\/ai/.test(q.u) || q.n > 20000 || (!/^http:\/\/localhost/.test(q.u) && !/\/rest\/v1\/app_data/.test(q.u)) || (q.m !== 'GET' && !/\/rest\/v1\/app_data/.test(q.u))));
          dit(!reseau.length, 'aucune requête pendant la lecture (ni envoi de la photo, ni IA en ligne)', JSON.stringify(reseau.slice(0, 3)));
          const lignes = await pg.evaluate(() => [...document.querySelectorAll('[data-ticket-ligne]')].map((e) => `${e.getAttribute('data-ticket-prix')}|${e.getAttribute('data-ticket-lot')}|${e.getAttribute('data-ticket-suggere')}`).join(','));
          dit(lignes === '1250||900001,2500||900002,1500|3|', 'trois lignes lues : jean ⇒ N°1 proposée, Nike ⇒ N°2, le lot de 3 sans proposition unique', lignes);
          const tot = await attrs(pg, '[data-ticket-total]', 'data-ticket-');
          const txt = await pg.evaluate(() => document.querySelector('[data-ticket-total]').textContent);
          dit(tot && tot.total === 'ecart' && tot.somme === '5250' && tot['total-lu'] === '5650' && /Le total ne correspond pas : vérifie/.test(txt), 'somme 52,50 € ≠ total 56,50 € ⇒ « Le total ne correspond pas : vérifie »', JSON.stringify({ tot, txt }));
          const ent = await attrs(pg, '[data-ticket-date]', 'data-ticket-');
          dit(ent && ent.date === '2026-12-12', 'la date du ticket est lue (12 déc.)', JSON.stringify(ent));
          await shot('[data-ticket-feuille]', 'lu');
          const f0 = await localFiches(pg);
          dit(f0 && !f0['900001'].buyPrice && f0['900007'].buyPrice === '50' && !opts.ecrits, 'rien n’est écrit avant SON « Enregistrer »', JSON.stringify({ e: opts.ecrits }));
        });
        await essaie('D. relier et enregistrer', async () => {
          await touche(pg, '[data-ticket-relier="0"]', vp);
          await touche(pg, '[data-ticket-relier="1"]', vp);
          await touche(pg, '[data-ticket-choisir="2"]', vp);
          await pg.waitForSelector('[data-ticket-choix="2"]', { timeout: 5000 });
          const proposes = await pg.evaluate(() => [...document.querySelectorAll('[data-ticket-choix="2"] [data-ticket-article]')].map((e) => e.getAttribute('data-ticket-article')).join(','));
          dit(proposes === '900003,900004,900005,900006', 'pour le lot : les articles sans prix restants (jamais N°7 à 50 €, ni N°1/N°2 déjà reliés)', proposes);
          for (const k of ['900003', '900004', '900005']) await touche(pg, `[data-ticket-choix="2"] [data-ticket-article="${k}"] input`, vp);
          await shot('[data-ticket-feuille]', 'lot-choix');
          await touche(pg, '[data-ticket-relier-lot="2"]', vp);
          await pg.waitForTimeout(300);
          const rel = await pg.evaluate(() => [...document.querySelectorAll('[data-ticket-ligne]')].map((e) => e.getAttribute('data-ticket-relie')).join('|'));
          dit(rel === '900001|900002|900003,900004,900005', 'SES touchers relient chaque ligne', rel);
          const n = await attrs(pg, '[data-ticket-enregistrer]', 'data-ticket-');
          dit(n && n.enregistrer === '3', '« Enregistrer 3 lignes »', JSON.stringify(n));
          dit(!opts.ecrits && !(await localFiches(pg))['900001'].buyPrice, 'toujours rien d’écrit après « Relier »');
          await shot('[data-ticket-feuille]', 'relie');
          await touche(pg, '[data-ticket-enregistrer]', vp);
          await pg.waitForSelector('[data-ticket-fait]', { timeout: 8000 });
          const fait = await attrs(pg, '[data-ticket-fait]', 'data-ticket-');
          dit(fait && fait.ecrits === '2' && fait.lots === '3' && fait.refus === '0', '2 prix enregistrés, 3 articles de lot notés', JSON.stringify(fait));
          await shot('[data-ticket-feuille]', 'fait');
          await pg.waitForTimeout(1500);
          const L = await localFiches(pg);
          const p = (k) => L && L[k] ? L[k] : {};
          dit(p('900001').buyPrice === '12,50' && p('900002').buyPrice === '25,00', 'N°1 = 12,50 €, N°2 = 25,00 €', JSON.stringify([p('900001').buyPrice, p('900002').buyPrice]));
          dit(p('900001').buyPriceSource === 'ticket' && p('900001').buyTicket && p('900001').buyTicket.date === '2026-12-12', 'la source est notée : ticket du 12 déc.', JSON.stringify(p('900001').buyTicket));
          dit(['900003', '900004', '900005'].every((k) => !p(k).buyPrice && p(k).buyTicket && p(k).buyTicket.lot && p(k).buyTicket.centimesLot === 1500), 'le lot : AUCUN prix posé sur ses 3 articles (jamais 15 ÷ 3), la trace garde 15,00 €', JSON.stringify(['900003', '900004', '900005'].map((k) => [p(k).buyPrice, p(k).buyTicket])));
          dit(p('900007').buyPrice === '50' && !p('900006').buyPrice && !p('900006').buyTicket, 'N°7 garde 50 € ; N°6 intouchée');
          for (let i = 0; i < 40 && !(opts.main && opts.main.vinted_annonce_numeros && opts.main.vinted_annonce_numeros['900001'] && opts.main.vinted_annonce_numeros['900001'].buyPrice); i++) await pg.waitForTimeout(250);
          const nu = opts.main && opts.main.vinted_annonce_numeros;
          dit(nu && nu['900001'] && nu['900001'].buyPrice === '12,50' && opts.main.vinted_buyprice_by_num && opts.main.vinted_buyprice_by_num['2'] === '25,00' && opts.main.vinted_buyprice_by_num['7'] === '50', 'parti au nuage (fiches, prix par N°, N°7 intact)', JSON.stringify(opts.main && opts.main.vinted_buyprice_by_num));
          await touche(pg, '[data-ticket-fermer]', vp);
          await pg.waitForTimeout(800);
          const lotSaisie = await pg.evaluate(() => [...document.querySelectorAll('[data-fillbuy-ticket-lot]')].map((e) => e.textContent).length);
          dit(lotSaisie === 3, 'dans la saisie en série, les 3 articles du lot restent à saisir avec la trace « Lot du ticket… »', String(lotSaisie));
          await page('saisie-apres');
        });
      }
      const geo = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
      dit(geo.sw <= geo.cw + 1, 'aucun débordement horizontal', `${geo.sw} > ${geo.cw}`);
      dit(!/n'a pas pu s'afficher|n’a pas pu s’afficher/.test(geo.t), 'l’écran n’est pas tombé sur le garde-fou');
      dit(!errs.length, 'aucune erreur d’app', errs.join(' | ').slice(0, 300));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); try { fs.rmSync(path.dirname(IMG), { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} ticket-prix-achat : ${ko} rouge(s), ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
