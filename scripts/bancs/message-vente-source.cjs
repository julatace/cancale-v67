// Banc : « Message après la vente » (eBay › Automatismes) et « Bénéfice par source » (Argent) — 9 déc. 2026,
// lot message-vente-source. Vrai dist/, données INVENTÉES (dépôt public), 390 px tactile et 1512 px, clair et sombre.
// Il juge la RÈGLE (data-* et requêtes envoyées), pas l'orthographe :
//   A  eBay › Automatismes : le bloc est rendu, ÉTEINT et VIDE par défaut ; allumer sans texte n'envoie rien et le dit ;
//      un texte avec un lien ne s'allume pas ; son texte ⇒ la confirmation de l'app : « Annuler » ⇒ rien ;
//      « Allumer » ⇒ UNE requête `crmregler` (apresVente, confirme:true, SON texte) ; le journal montre la ligne envoyée ;
//   B  Argent : la carte « Bénéfice par source » est calculée de bout en bout (ventes et achats inventés lus, Ventes
//      publie, la carte lit) : un compte Vinted d'ACHAT par ligne (deux comptes), la somme connue, la couverture
//      (« 1 au prix connu sur 2 »), « — » sans prix d'achat, boutique, la vente sans achat relié dite à part ;
//   aucun débordement, cibles ≥ 44 px au doigt, aucune erreur de page ; captures (SHOTS=<dossier>) À REGARDER.
// Lancer : npm run build && BANC_PORT=4917 node scripts/bancs/message-vente-source.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4917);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-message-vente-source');
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}

const maintenant = new Date(2026, 11, 9, 15, 30, 0);
const il = (n, h = 12) => { const d = new Date(maintenant); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const A = '111', B = '222';
const vente = (id, titre, prix, statut, d, tus) => ({ transaction_id: id, conversation_id: 60000 + id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: d.toISOString() });
const T = 'Nike Dunk Low Retro Panda 42';
const VENTES = [
  vente(8101, T, 90, 'Commande finalisée', il(5), 'completed'),   // achat 7001 (compte A), 40 € ⇒ +50 €
  vente(8102, T, 80, 'Commande finalisée', il(3), 'completed'),   // achat 7002 (compte B), 40 € ⇒ +40 €
  vente(8103, T, 85, 'Commande finalisée', il(4), 'completed'),   // achat 7003 (compte A), prix pas saisi ⇒ « — »
  vente(8104, 'Nike Air Force 1 blanche 41', 60, 'Commande finalisée', il(8), 'completed'),   // N° H1 « Magasin » ⇒ boutique
  vente(8105, 'Adidas Samba OG noir 40', 70, 'Commande finalisée', il(6), 'completed'),        // reliée à rien
];
const LIGNES = [
  { id: `harvest_${A}_orders_sold`, data: { capturedAt: maintenant.toISOString(), payload: { my_orders: VENTES } } },
  { id: `harvest_${A}_orders_purchased`, data: { capturedAt: maintenant.toISOString(), payload: { my_orders: [vente(7001, T, 40, 'Commande finalisée', il(30), 'completed'), vente(7003, T, 40, 'Commande finalisée', il(30), 'completed')] } } },
  { id: `harvest_${B}_orders_sold`, data: { capturedAt: maintenant.toISOString(), payload: { my_orders: [] } } },
  { id: `harvest_${B}_orders_purchased`, data: { capturedAt: maintenant.toISOString(), payload: { my_orders: [vente(7002, T, 40, 'Commande finalisée', il(30), 'completed')] } } },
];
const ACCOUNTS = [
  { id: 1, vinted_user_id: A, login: 'achat_un', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
  { id: 2, vinted_user_id: B, login: 'achat_deux', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
];
const autoVide = () => ({ actif: false, depuis: null, textes: [], delaiJ: 0, sujet: '' });
const CRM0 = () => ({ version: 1, auto: { apresVente: autoVide(), expedition: autoVide(), livraison: { ...autoVide(), delaiJ: 1 }, demandeEval: { ...autoVide(), delaiJ: 3 }, evalAuto: { actif: false, depuis: null, textes: [], delaiJ: 0 } }, modeles: [] });
const JOURNAL = [{ le: maintenant.getTime() - 3600000, quoi: 'apresVente', orderId: '27-00000001-0000', acheteur: 'acheteur_banc', itemId: '110000000001', version: 1, etat: 'envoye' }];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  OK  ' : '  KO  ') + m + (d && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).split('\n')[0].slice(0, 300)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const cap = maintenant.toISOString();
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = cap; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};

const ouvrir = async (b, vp, sombre) => {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  let crm = CRM0();
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((s) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', JSON.stringify(s));
    localStorage.setItem('vinted_sale_overrides', JSON.stringify({
      '8101': { buyFromId: '7001', buyPrice: '40', fraisComplets: true },
      '8102': { buyFromId: '7002', buyPrice: '40', fraisComplets: true },
      '8103': { buyFromId: '7003', fraisComplets: true },
      '8104': { numero: 'H1', buyPrice: '20', fraisComplets: true },
    }));
    localStorage.setItem('vinted_offvinted_buys', JSON.stringify([{ id: 'ob_h1', title: 'Air Force 1 blanche', price: '20', date: '2026-11-01', source: 'Magasin', numero: 'H1' }]));
  } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: cap, cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: '', pseudo: 'banc_ebay', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'autolire') return j({ ok: true, reglages: { baisse: { actif: false, pct: 5, jours: 14 }, offres: { actif: false, pct: 10, heures: 48, periode: 7 }, paliers: { actif: false, preset: 'standard' }, relance: { actif: false, parJour: 3, gratuitSeul: true } }, dernier: null, journal: [], planchers: { etat: 'ok', at: Date.now(), n: 3 }, majoration: 0, annonces: [] });
    if (body.action === 'crmreglages') return j({ ok: true, reglages: crm, journal: JOURNAL, dernierPassage: null });
    if (body.action === 'crmregler') {
      const t = Array.isArray(body.textes) ? body.textes : [];
      if (body.actif === true && !t.length) return j({ ok: false, reason: 'texte', error: 'Écris au moins un texte avant d’allumer.' }, 400);
      if (body.actif === true && body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'Confirme.' }, 400);
      crm = { ...crm, auto: { ...crm.auto, [body.quoi]: { ...crm.auto[body.quoi], textes: t, actif: body.actif === true, depuis: body.actif === true ? Date.now() : null } } };
      return j({ ok: true, reglages: crm });
    }
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
};
const petites = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s + ' button, ' + s + ' input, ' + s + ' textarea, ' + s + ' [role=switch]')]
  .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const x = (e.tagName === 'INPUT' && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44), sel);

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, true], [{ width: 1512, height: 982 }, true], [{ width: 390, height: 844 }, false], [{ width: 1512, height: 982 }, false]]) {
      const nom = vp.width + (sombre ? '-sombre' : '-clair');
      console.log('\n— ' + nom);
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await essaie(nom + ' A', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(2500);
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-automatismes')));
        await pg.waitForSelector('[data-mv="pret"]', { timeout: 30000 });
        const bloc = pg.locator('[data-mv="pret"]');
        await bloc.scrollIntoViewIfNeeded(); await pg.waitForTimeout(500);
        const lire = () => pg.evaluate(() => ({ actif: document.querySelector('[data-mv]').getAttribute('data-mv-actif'), zone: (document.querySelector('[data-mv-zone]') || {}).value, msg: (document.querySelector('[data-mv-message]') || {}).textContent || '',
          journal: document.querySelectorAll('[data-mv-ligne="envoye"]').length, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        let s = await lire();
        dit(s.actif === '0' && s.zone === '' && s.journal === 1, 'A1 éteint et VIDE par défaut ; le journal montre la ligne envoyée', JSON.stringify(s));
        dit(s.sw <= s.cw + 1, 'A2 aucun débordement horizontal', s.sw + ' > ' + s.cw);
        await bloc.screenshot({ path: path.join(SHOTS, nom + '-bloc.png') });
        if (vp.width < 600) { const p = await petites(pg, '[data-mv="pret"]'); dit(!p.length, 'A3 cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }
        const n = () => envois.filter((x) => x.action === 'crmregler').length;
        const n0 = n();
        await pg.click('[data-mv-moteur] [role="switch"], [data-mv-moteur] input', { force: true });
        await pg.waitForTimeout(600);
        s = await lire();
        dit(n() === n0 && s.actif === '0' && s.msg.length > 0 && !(await pg.$('.vrm-confirmation')), 'A4 allumer sans texte : rien n’est envoyé, la raison est dite', JSON.stringify(s));
        await pg.fill('[data-mv-zone]', 'Merci ! Mes autres paires sur www.exemple.test');
        await pg.click('[data-mv-moteur] [role="switch"], [data-mv-moteur] input', { force: true });
        await pg.waitForTimeout(600);
        dit(n() === n0 && (await lire()).actif === '0' && !(await pg.$('.vrm-confirmation')), 'A5 un texte avec un lien ne s’allume pas', '');
        await pg.fill('[data-mv-zone]', 'Bonjour {prenom}, merci pour {article} !');
        await pg.click('[data-mv-moteur] [role="switch"], [data-mv-moteur] input', { force: true });
        await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
        await pg.screenshot({ path: path.join(SHOTS, nom + '-confirmation.png') });
        await pg.locator('.vrm-confirmation button', { hasText: /Annuler|Cancel/ }).first().click();
        await pg.waitForTimeout(600);
        dit(n() === n0 && (await lire()).actif === '0', 'A6 « Annuler » ⇒ rien n’est envoyé', '');
        await pg.click('[data-mv-moteur] [role="switch"], [data-mv-moteur] input', { force: true });
        await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
        await pg.locator('.vrm-confirmation button', { hasText: /Allumer|Turn on/ }).first().click();
        await pg.waitForTimeout(1200);
        const r = envois.filter((x) => x.action === 'crmregler');
        const der = r[r.length - 1] || {};
        dit(r.length === n0 + 1 && der.quoi === 'apresVente' && der.confirme === true && der.actif === true && JSON.stringify(der.textes) === JSON.stringify(['Bonjour {prenom}, merci pour {article} !']) && (await lire()).actif === '1', 'A7 « Allumer » ⇒ UNE requête : apresVente, confirme, SON texte', JSON.stringify(der));
        await bloc.screenshot({ path: path.join(SHOTS, nom + '-bloc-allume.png') });
      });
      await essaie(nom + ' B', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await pg.waitForFunction(() => { try { const p = JSON.parse(localStorage.getItem('vrm_sources_ventes') || 'null'); return !!(p && p.l && p.l.some((x) => x[6])); } catch (_) { return false; } }, null, { timeout: 45000 });
        await pg.goto(`http://localhost:${PORT}/?tab=dashboard`, { waitUntil: 'domcontentloaded' });
        const carte = pg.locator('[data-stats-carte="rentabilite-sources"]');
        await carte.waitFor({ timeout: 30000 });
        await carte.scrollIntoViewIfNeeded(); await pg.waitForTimeout(700);
        const r = await carte.evaluate((c) => ({ lignes: [...c.querySelectorAll('[data-rs-source]')].map((l) => ({ k: l.getAttribute('data-rs-source'), s: l.getAttribute('data-rs-somme'), n: l.getAttribute('data-rs-n'), m: l.getAttribute('data-rs-connu'), txt: l.innerText.replace(/\s+/g, ' ') })),
          sans: (c.querySelector('[data-rs-sans-source]') || { getAttribute: () => null }).getAttribute('data-rs-sans-source'), txt: c.innerText, total: c.getAttribute('data-rs-total'),
          deb: Math.max(document.documentElement.scrollWidth - window.innerWidth, 0) }));
        const L = (k) => r.lignes.find((l) => l.k === k) || {};
        dit(L('vinted:' + A).s === '5000' && L('vinted:' + A).n === '2' && L('vinted:' + A).m === '1' && /achat_un/.test(L('vinted:' + A).txt), 'B1 compte d’achat « achat_un » : +50 € sur 2 articles, 1 au prix connu', JSON.stringify(L('vinted:' + A)));
        dit(L('vinted:' + B).s === '4000' && /achat_deux/.test(L('vinted:' + B).txt), 'B2 compte d’achat « achat_deux » : sa ligne à lui (+40 €)', JSON.stringify(L('vinted:' + B)));
        dit(L('boutique').s === '4000' && L('boutique').m === '1', 'B3 boutique (N° écrit sur un achat « Magasin ») : +40 €', JSON.stringify(L('boutique')));
        dit(r.sans === '1' && r.total === '13000', 'B4 la vente sans achat relié : à part ; total connu 130 €', JSON.stringify({ sans: r.sans, total: r.total }));
        dit(!/NaN|undefined|null|encaiss/i.test(r.txt) && r.deb <= 1, 'B5 ni NaN, ni null, jamais « encaissé », rien ne déborde', r.txt.slice(0, 200));
        await carte.screenshot({ path: path.join(SHOTS, nom + '-argent.png') });
      });
      dit(!errs.length, 'aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
