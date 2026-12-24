// ═══════════════════════════════════════════════════════════════════════════
// BANC : LA RECHERCHE UNIQUE OUVRE AUSSI LES ÉCRANS ET LES RÉGLAGES (22 déc., recherche-unique)
//        (node scripts/bancs/recherche-reglages.cjs — après le build)
//        BANC_PORT=… · BANC_DIST=… (l'arbre d'avant : il doit rougir) · SHOTS=dossier des captures (à REGARDER)
// ═══════════════════════════════════════════════════════════════════════════
// L'app ENTIÈRE (dist/), une base INVENTÉE (la forme d'`app_data`, servie comme recherche-partout) : 5 000 fiches N°, 2 000
// ventes, 1 500 achats, 300 colis. À 390 px tactile et 1512 px, clair et sombre :
//   R1 « imprimante » ⇒ une ligne « Écrans et réglages » ; AU CLAVIER (↓ puis Entrée, ordinateur) ou au doigt, Paramètres
//      s'ouvre SUR le panneau de l'imprimante (`data-sous-ecran-ouvert`) et la loupe se ferme ;
//   R2 « notifications » ⇒ le panneau des notifications ;
//   R3 « messages » ⇒ l'écran Messages (la loupe se ferme, Messages est rendu) ;
//   R4 « 7 » (un N°) ne propose AUCUN écran ni réglage ; « nike » non plus (les articles, pas les réglages) ;
//   V  la frappe sur 5 000 articles : le groupe paraît en moins de 1,5 s ;
//   D  lignes ≥ 44 px, aucun débordement, intertitre sans capitales, aucune erreur de page ; ⌘K à l'ordinateur ; au téléphone, depuis
//      Aujourd'hui (aucune loupe dans sa tête : 3 ronds au plus), le Menu porte « Chercher dans VRM » en tête.
// Sur le build d'avant (origin/main, sans ce lot) il ROUGIT : aucune ligne de réglage, « imprimante » ne mène nulle part.
'use strict';
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, metaDe, filtreData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4797;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-recherche-reglages');
fs.mkdirSync(SHOTS, { recursive: true });

const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const MARQUES = ['Nike', 'Adidas', 'Salomon', 'Asics', 'New Balance', 'Puma'];
const MODELES = ['Dunk Low', 'Samba OG', 'XT-6', 'Gel-Kayano 14', '550', 'Speedcat'];
const prix = (i) => ({ amount: String(60 + (i % 90)) + '.0', currency_code: 'EUR' });
const T = 'Nike Air Force 1 blanche taille 42';
const VENTES = Array.from({ length: 2000 }, (_, i) => ({ transaction_id: 22000000000 + i, title: `${MARQUES[i % 6]} ${MODELES[i % 6]} taille ${36 + (i % 10)}`, status: 'Commande finalisée', transaction_user_status: 'completed', date: ilYaH(200 + i), price: prix(i) }));
const ACHATS = Array.from({ length: 1500 }, (_, i) => ({ transaction_id: 23000000000 + i, title: `Achat ${MARQUES[(i + 2) % 6]} ${MODELES[(i + 1) % 6]}`, status: 'Commande finalisée', transaction_user_status: 'completed', date: ilYaH(300 + i), price: prix(i + 7) }));
const NUMEROS = {};
// Les N° 1 à 1 200 ; les N° 101 à 150 portent le MÊME titre (50 paires identiques).
for (let i = 1; i <= 5000; i++) NUMEROS['it' + i] = { numero: String(i), title: i > 100 && i <= 150 ? T : `${MARQUES[i % 6]} ${MODELES[i % 6]} taille ${36 + (i % 10)}`, price: String(30 + (i % 50)), accountId: '111' };
const ITEMS = [];
for (let i = 1; i <= 300; i++) ITEMS.push({ id: 'it' + i, title: NUMEROS['it' + i].title, brand: MARQUES[i % 6], size: String(36 + (i % 10)), price: { amount: String(30 + (i % 50)) + '.0' }, is_closed: false, is_hidden: false, is_draft: false });
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const EMAILS = [
  ...Array.from({ length: 300 }, (_, i) => ({ id: 'email_track_' + i, data: { type: 'suivi', suivi: 'MR' + (7000000 + i), code: String(500000 + i), status: i === 123 ? 'available' : 'delivered', sens: 'entrant', artTitle: `Colis ${MARQUES[i % 6]}`, carrier: 'mondialrelay', lieu: 'Tabac du port, 1 rue du Port, 35990 Cancale', receivedAt: ilYaH(i === 123 ? 3 : 100 + i) } })),
];
const ROWS = [
  { id: 'main', data: { vinted_annonce_numeros: NUMEROS, vinted_used_numeros: Array.from({ length: 5000 }, (_, i) => i + 1), vinted_dark: false } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), nItems: VENTES.length, payload: { my_orders: VENTES } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: ilYaH(0.2), nItems: ACHATS.length, payload: { my_orders: ACHATS } } },
  { id: 'harvest_111_listings', data: { capturedAt: ilYaH(0.2), payload: { items: ITEMS, pagination: { total_entries: ITEMS.length } } } },
  ...EMAILS,
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (!c) ko++; else ok++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).replace(/\s+/g, ' ').slice(0, 1500)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'meta') { out[alias] = metaDe(row.data); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
const motif = (p) => new RegExp('^' + p.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');

async function preparer(b, vp, { sombre = false } = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : {}) });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ s }) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (s) localStorage.setItem('vinted_dark', 'true'); } catch (_) {} }, { s: sombre });
  // (23 déc., train 5) Rien ne sort du banc (garde réseau) : tout hôte réel est refusé (avant : continué).
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  // (23 déc., train 5) La Base Adresse Nationale (carte des retraits) : servie vide, jamais jointe (garde réseau). Enregistrée APRÈS : Playwright essaie la dernière route d'abord.
  await pg.route(/^https?:\/\/nominatim\.openstreetmap\.org\//i, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await pg.route(/^https?:\/\/api-adresse\.data\.gouv\.fr\//i, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"features":[]}' }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = motif(lk[1]), garde = filtreData(u); let l = ROWS.filter((r) => re.test(r.id) && garde(r)); const rg = req.headers()['range']; if (rg) { const m = /(\d+)-(\d+)/.exec(rg); if (m) l = l.slice(+m[1], +m[2] + 1); } return j(l.map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/email-rattacher\?mode=journal/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, page: 0, parPage: 20, suite: false, emails: [], compteurs: { sur: 0, plus: false, integre: 0, aVerifier: 0, erreur: 0, incompris: 0, parRubrique: {} }, adresses: [], cherche: '' }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  return { ctx, pg, errs };
}
// La frappe, posée comme React la lit, puis l'attente du groupe voulu (ou 2,5 s).
const taper = async (pg, q, sel) => {
  await pg.evaluate((q) => { const el = document.querySelector('[data-recherche-champ]'); const poser = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; poser.call(el, q); el.dispatchEvent(new Event('input', { bubbles: true })); }, q);
  try { await pg.waitForSelector(`[data-recherche-q="${q.trim().toLowerCase()}"] ${sel || ''}`.trim(), { timeout: 4000 }); } catch (_) {}
  await pg.waitForTimeout(450);
};
const lire = (pg) => pg.evaluate(() => {
  const L = [...document.querySelectorAll('[data-recherche-resultat]')].filter((x) => x.getClientRects().length);
  const cs = (e) => getComputedStyle(e);
  return {
    r: L.map((x) => ({ type: x.getAttribute('data-recherche-resultat'), par: x.getAttribute('data-recherche-par'), num: x.getAttribute('data-recherche-num'), cle: x.getAttribute('data-recherche-cle'),
      logo: (x.querySelector('[data-recherche-logo]') || {}).getAttribute ? x.querySelector('[data-recherche-logo]').getAttribute('data-recherche-logo') : null,
      approx: !!x.querySelector('[data-recherche-approx]'), h: Math.round(x.getBoundingClientRect().height), rayon: parseFloat(cs(x).borderTopLeftRadius) || 0, bord: parseFloat(cs(x).borderTopWidth) || 0 })),
    tout: document.querySelector('[data-tout-num]') ? document.querySelector('[data-tout-num]').getAttribute('data-tout-num') : null,
    capitales: [...document.querySelectorAll('[data-recherche-entete]')].filter((e) => cs(e).textTransform === 'uppercase').length,
    entetes: document.querySelectorAll('[data-recherche-entete]').length,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  };
});
// (24 déc., train ext 18) Le CHEMIN vers la loupe (rond du Menu, « Chercher dans VRM ») n'est pas ce que ce banc mesure (la vitesse
// mesurée est V, plus bas, inchangée). MESURÉ : sur 5 000 articles, Aujourd'hui enchaîne ~10 s de tâches longues entre 10 et 15 s
// après l'ouverture — le même profil sur ce train et sur main (8ea1d7d3). En CI (trois bancs à la fois), le geste de R2 tombait
// dedans : le rond de la grille, rendu et visible (capture), n'était pas « actionnable » pour Playwright en 8 s (CI 51617263056 et
// 51633963554, [390 sombre] R2). Reproduit ici processeur ralenti ×3 : 8 rouges avec 8 s. On laisse 25 s au geste ; un rond
// absent ou qui ne répond pas reste rouge.
const ATTENTE_GESTE = 25000;
const ouvrirLoupe = async (pg, tel) => {
  // Au téléphone : la loupe de la tête (Aujourd'hui : `data-tete-chercher`, src/aujourdhui/TeteDroite.jsx ; ailleurs `data-recherche-loupe`).
  if (tel) {
    // Au téléphone : la loupe de la tête quand l'écran en a une ; sinon (Aujourd'hui : 3 ronds au plus) le rond du Menu, puis
    // « Chercher dans VRM » en tête du Menu (22 déc.) — la même loupe que ⌘K.
    const loupe = pg.locator('button[data-recherche-loupe]:visible, [data-tete-chercher]:visible').first();
    if (await loupe.count()) await loupe.tap({ timeout: ATTENTE_GESTE });
    else {
      await pg.locator('[data-v4-grille-menu]:visible').first().tap({ timeout: ATTENTE_GESTE });
      const menu = pg.locator('[data-n-menu-recherche] [data-recherche-loupe]').first();
      await menu.waitFor({ state: 'visible', timeout: ATTENTE_GESTE });
      await pg.screenshot({ path: path.join(SHOTS, `menu-chercher-390.png`) });
      await menu.tap();
    }
  }
  else { await pg.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {}); await pg.keyboard.press('Meta+k'); }
  for (let i = 0; i < 60; i++) { if (await pg.evaluate(() => { const p = document.querySelector('[data-recherche-panneau]'); return !!(p && p.getAttribute('data-recherche-pret') === '1'); })) break; await pg.waitForTimeout(250); }
};


const lignesEcrans = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-recherche-groupe="ecran"] [data-recherche-resultat]')].filter((x) => x.getClientRects().length)
  .map((x) => ({ type: x.getAttribute('data-recherche-resultat'), reglage: x.getAttribute('data-recherche-reglage'), ecran: x.getAttribute('data-recherche-ecran'), h: Math.round(x.getBoundingClientRect().height), texte: x.textContent.trim().slice(0, 60) })));
const attendre = async (pg, f, arg, ms = 8000) => { try { await pg.waitForFunction(f, arg, { timeout: ms }); return true; } catch (_) { return false; } };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const tours = [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false], [{ width: 1512, height: 950 }, true]].filter(([vp]) => !process.env.BANC_LARGEURS || process.env.BANC_LARGEURS.split(',').includes(String(vp.width)));
    for (const [vp, sombre] of tours) {
      const tel = vp.width < 600; const TT = `[${vp.width}${sombre ? ' sombre' : ''}]`; const suf = `${vp.width}${sombre ? '-sombre' : ''}`;
      console.log(`── ${vp.width} px${sombre ? ' · sombre' : ''}`);
      const { ctx, pg, errs } = await preparer(b, vp, { sombre });
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(3000);
      await essaie('R1', async () => {
        await ouvrirLoupe(pg, tel);
        dit(await pg.evaluate(() => !!document.querySelector('[data-recherche-panneau][data-recherche-pret="1"]')), `${TT} D la recherche s’ouvre (${tel ? 'la loupe du haut' : '⌘K'})`);
        const t0 = Date.now();
        await taper(pg, 'imprimante', '[data-recherche-groupe="ecran"]');
        const dt = Date.now() - t0 - 450;
        const l = await lignesEcrans(pg);
        dit(l.length > 0 && l[0].reglage === 'imprimante', `${TT} R1 « imprimante » ⇒ « Écrans et réglages » : l’imprimante en tête`, JSON.stringify(l));
        dit(dt < 1500, `${TT} V le groupe paraît en ${dt} ms sur 5 000 articles (< 1 500)`);
        const x = await lire(pg);
        dit(l.every((r) => r.h >= 43.5) && x.sw <= x.cw + 1 && x.capitales === 0, `${TT} D lignes ≥ 44 px, aucun débordement, intertitres sans capitales`, JSON.stringify({ h: l.map((r) => r.h), sw: x.sw, cw: x.cw, cap: x.capitales }));
        await pg.screenshot({ path: path.join(SHOTS, `reglages-imprimante-${suf}.png`) });
        if (tel) await pg.locator('[data-recherche-reglage="imprimante"]').first().tap();
        else {
          // AU CLAVIER : ↓ depuis le champ jusqu'à la ligne, puis Entrée.
          await pg.locator('[data-recherche-champ]').first().focus();
          for (let i = 0; i < 12; i++) { await pg.keyboard.press('ArrowDown'); if (await pg.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-recherche-reglage') === 'imprimante')) break; }
          dit(await pg.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-recherche-reglage') === 'imprimante'), `${TT} R1 ↓ atteint la ligne du réglage (anneau de focus)`);
          await pg.screenshot({ path: path.join(SHOTS, `reglages-clavier-${suf}.png`) });
          await pg.keyboard.press('Enter');
        }
        const ok1 = await attendre(pg, () => !document.querySelector('[data-recherche-panneau]') && !!document.querySelector('[data-parametres][data-sous-ecran-ouvert="imprimante"]'), null, 15000);
        dit(ok1, `${TT} R1 la loupe se ferme, Paramètres s’ouvre SUR le panneau de l’imprimante`, JSON.stringify(await pg.evaluate(() => ({ p: !!document.querySelector('[data-recherche-panneau]'), s: (document.querySelector('[data-parametres]') || { getAttribute: () => null }).getAttribute('data-sous-ecran-ouvert') }))));
        await pg.screenshot({ path: path.join(SHOTS, `reglages-ouvert-${suf}.png`) });
      });
      await essaie('R2', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
        await ouvrirLoupe(pg, tel);
        await taper(pg, 'notifications', '[data-recherche-groupe="ecran"]');
        const l = await lignesEcrans(pg);
        dit(l.length > 0 && l[0].reglage === 'push', `${TT} R2 « notifications » ⇒ le réglage des notifications en tête`, JSON.stringify(l));
        await pg.locator('[data-recherche-reglage="push"]').first().click();
        dit(await attendre(pg, () => !!document.querySelector('[data-parametres][data-sous-ecran-ouvert="push"]'), null, 15000), `${TT} R2 Paramètres s’ouvre sur les notifications`);
      });
      await essaie('R3', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
        await ouvrirLoupe(pg, tel);
        await taper(pg, 'messages', '[data-recherche-groupe="ecran"]');
        const l = await lignesEcrans(pg);
        dit(l.some((r) => r.ecran === 'messages'), `${TT} R3 « messages » ⇒ l’écran Messages proposé`, JSON.stringify(l));
        await pg.locator('[data-recherche-ecran="messages"]').first().click();
        dit(await attendre(pg, () => !document.querySelector('[data-recherche-panneau]') && /messages/i.test(location.search + ' ' + [...document.querySelectorAll('h1')].map((h) => h.textContent).join(' ')), null, 15000), `${TT} R3 la loupe se ferme, Messages s’ouvre`, JSON.stringify(await pg.evaluate(() => ({ url: location.search, h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()).slice(0, 3) }))));
      });
      await essaie('R4', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500);
        await ouvrirLoupe(pg, tel);
        await taper(pg, '7', '[data-tout-num]');
        dit((await lignesEcrans(pg)).length === 0, `${TT} R4 « 7 » (un N°) ne propose aucun écran ni réglage`);
        await taper(pg, 'nike', '[data-recherche-resultat]');
        const x = await lire(pg);
        dit((await lignesEcrans(pg)).length === 0 && x.r.some((r) => r.type === 'paire' || r.type === 'vente'), `${TT} R4 « nike » : les articles, aucun réglage`);
      });
      dit(errs.length === 0, `${TT} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 300)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\n${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
