// ── BANC : « BILAN DU DIMANCHE » — les gestes de la semaine dans Ma semaine (15 déc.) ──────────────────────────
//        npm run build && node scripts/bancs/bilan-dimanche.cjs [dist]      SHOTS=dossier  BANC_PORT=4531
// Le décor de scripts/bancs/ma-semaine.cjs (données INVENTÉES, horloge figée au dimanche 8 nov. 2026, 19 h à Paris),
// plus la publication de Colis (`vrm_colis_aposter` : 1 à expédier). Attendus faits À LA MAIN :
//  G  « Pour la semaine » : 2 rangées, dans l'ordre colis (1) · qui dorment (4), icônes de l'app (box, sleep) ; le prix
//     d'achat à noter (1 : la vente du 8 nov. sans prix) reste à la tuile « Bénéfice brut » ;
//  U  §7 : chaque fait une seule fois (la tuile « qui dorment » s'efface derrière la rangée), aucun nombre répété ;
//  V  390 px tactile et 1512 px, clair et sombre : chaque rangée ≥ 44 px, aucun débordement, aucune erreur de page ;
//     captures dans SHOTS (à REGARDER) ;
//  T  toucher « qui dorment » ouvre Annonces (l'écran Ma semaine se ferme) ;
//  P  la semaine d'avant-avant (26 oct. depuis le 8 nov. ⇒ semaine passée) : gestes montrés ; deux semaines avant : aucun.
require('./_porte-banc.cjs');
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const DIST = process.argv[2] || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4531);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-bilan-dimanche');
try { fs.mkdirSync(SHOTS, { recursive: true }); } catch (_) {}

// Le dimanche 8 nov. 2026, 19 h à Paris (UTC+1 en hiver).
const MAINTENANT = Date.parse('2026-11-08T18:00:00Z');
const P = (j, h, mi = 0) => new Date(Date.parse(`2026-${j}T00:00:00Z`) + ((h - 1) * 60 + mi) * 60000).toISOString();   // heure de Paris (hiver)
const vente = (tx, titre, prix, date) => ({ transaction_id: tx, conversation_id: tx + 1000, title: titre, price: { amount: prix.toFixed(2), currency_code: 'EUR' }, status: 'Commande finalisée', date });
const VENTES = [
  vente(9201, 'Nike Air Max 90 taille 42', 60, P('11-02', 10)),
  vente(9202, 'Adidas Samba OG taille 41', 45, P('11-04', 15)),
  vente(9203, 'Nike Dunk Low taille 44', 30, P('11-08', 18, 30)),
  vente(9204, 'Jordan 1 taille 43', 777, P('11-08', 21)),
  vente(9205, 'New Balance 550 taille 42', 50, P('10-27', 10)),
  vente(9206, 'Asics Gel taille 40', 20, P('10-30', 9)),
  vente(9207, 'Puma Suede taille 41', 40, P('11-01', 20)),
];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() }];
// La publication du bénéfice (forme de `jourBeneficeEnTableau` : n, ca, frais, nCout, cout, caCouvert, … en centimes).
const jb = (eur, achat) => [1, eur * 100, 0, achat == null ? 0 : 1, achat == null ? 0 : achat * 100, achat == null ? 0 : eur * 100, 0, 0, 0, 0, 0, 0];
const BENEF = { at: MAINTENANT - 3600e3, jours: { '2026-11-02': jb(60, 20), '2026-11-04': jb(45, 15), '2026-11-08': jb(30, null), '2026-10-27': jb(50, 30), '2026-10-30': jb(20, 5) } };
const SHIP = { 9201: P('11-03', 10), 9202: P('11-05', 10), 9205: P('10-28', 10) };
const DORMENT = { n: 4, total: 20, datesKnown: 20, at: MAINTENANT - 3600e3 };
// (15 déc.) La publication de Colis : 1 colis à expédier (≠ des 2 colis envoyés : aucun nombre deux fois), lue il y a 10 min, tous les sites lus.
const COLIS = { total: 1, at: MAINTENANT - 600e3, ebay: 0, leboncoin: 0, vestiaire: 0 };
const ROWS = [
  { id: 'harvest_111_listings', data: { capturedAt: new Date(MAINTENANT - 60000).toISOString(), payload: { items: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: new Date(MAINTENANT - 60000).toISOString(), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: new Date(MAINTENANT - 60000).toISOString(), payload: { my_orders: VENTES } } },
];
// Les attendus, À LA MAIN.
const ATTENDU = { vendu: '13500', ventes: '3', ecartVendu: '6500', ecartVentes: '100', brut: '7000', colis: '2', dorment: '4',
  jours: { '2026-11-02': '6000', '2026-11-03': '0', '2026-11-04': '4500', '2026-11-05': '0', '2026-11-06': '0', '2026-11-07': '0', '2026-11-08': '3000' },
  avant: { lundi: '2026-10-26', vendu: '11000', ventes: '3' } };

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 200)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = new Date(MAINTENANT).toISOString(); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
async function preparer(b, vp, { theme = 'light' } = {}) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: theme, timezoneId: 'Europe/Paris', locale: 'fr-FR', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const MAIN = { vinted_dark: theme === 'dark', vinted_ship_done: SHIP, vrm_benefice_jours: BENEF, vrm_paires_dorment: DORMENT, vrm_colis_aposter: COLIS };
  await pg.addInitScript(([sombre, benef, dorment, ship, colis]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    localStorage.setItem('vinted_dark', JSON.stringify(sombre)); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair'));
    localStorage.setItem('vrm_benefice_jours', JSON.stringify(benef)); localStorage.setItem('vrm_paires_dorment', JSON.stringify(dorment)); localStorage.setItem('vinted_ship_done', JSON.stringify(ship)); localStorage.setItem('vrm_colis_aposter', JSON.stringify(colis));
  } catch (_) {} }, [theme === 'dark', BENEF, DORMENT, SHIP, COLIS]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: MAIN }, sel)]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true }).catch(() => {});
const attendre = async (pg) => {
  await pg.waitForSelector('[data-ma-semaine]', { timeout: 30000 });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-ms-chiffre="vendu"] [data-ms-valeur]'); return e && e.getAttribute('data-ms-valeur') !== ''; }, null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(800);
};
const lire = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-ma-semaine]');
  const ch = (k) => { const w = document.querySelector(`[data-ms-chiffre="${k}"]`); if (!w) return null; const v = w.querySelector('[data-ms-valeur]'); const e = w.querySelector('[data-ms-ecart]');
    return { v: v ? v.getAttribute('data-ms-valeur') : null, partiel: v ? v.getAttribute('data-partiel') : null, ecart: e ? e.getAttribute('data-ms-ecart') : null, sens: e ? e.getAttribute('data-sens') : null, h: Math.round(w.getBoundingClientRect().height), tag: w.tagName }; };
  return { lundi: r && r.getAttribute('data-ma-semaine'), enCours: r && r.getAttribute('data-ms-en-cours'),
    vendu: ch('vendu'), ventes: ch('ventes'), brut: ch('brut'), recu: ch('recu'), colis: ch('colis'), dorment: ch('dorment'),
    jours: Object.fromEntries([...document.querySelectorAll('[data-ms-jour]')].map((l) => [l.getAttribute('data-ms-jour'), l.getAttribute('data-ms-jour-valeur')])),
    prec: (document.querySelector('[data-ms-prec]') || {}).disabled, suiv: (document.querySelector('[data-ms-suiv]') || {}).disabled };
});
const lireGestes = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-ms-gestes]');
  if (!s) return null;
  return { n: s.getAttribute('data-ms-gestes'), lignes: [...s.querySelectorAll('[data-ms-geste]')].map((b) => ({ id: b.getAttribute('data-ms-geste'), n: b.getAttribute('data-ms-geste-n'), h: Math.round(b.getBoundingClientRect().height), t: (b.innerText || '').trim(),
    icone: (b.querySelector('[data-ms-geste-icone]') || { getAttribute: () => null }).getAttribute('data-ms-geste-icone'), dessinee: !!b.querySelector('[data-ms-geste-icone] svg[data-icone]') })),
    deborde: document.scrollingElement.scrollWidth - window.innerWidth };
});
// §7 « le même nombre ne s'écrit jamais deux fois sur un écran » : (1) par FAIT — « qui dorment » (tuile + rangée) et
// « prix d'achat à noter » (porte de la tuile Bénéfice + rangée) n'ont qu'une place ; (2) parmi les CHIFFRES de l'écran
// (valeur de chaque tuile de compte, nombre de chaque rangée), aucun nombre répété.
const uneFois = (pg) => pg.evaluate(() => {
  const n = (sel) => document.querySelectorAll(sel).length;
  const nombres = [];
  for (const k of ['ventes', 'colis', 'dorment']) { const v = document.querySelector(`[data-ms-chiffre="${k}"] [data-ms-valeur]`); if (v && v.getAttribute('data-ms-valeur') !== '') nombres.push([k, v.getAttribute('data-ms-valeur')]); }
  for (const b of document.querySelectorAll('[data-ms-geste]')) nombres.push(['geste:' + b.getAttribute('data-ms-geste'), b.getAttribute('data-ms-geste-n')]);
  const vus = {}; for (const [k, v] of nombres) (vus[v] = vus[v] || []).push(k);
  return { dorment: n('[data-ms-chiffre="dorment"]') + n('[data-ms-geste="dorment"]'), prix: n('[data-ms-porte="brut"]') + n('[data-ms-geste="prix"]'),
    doubles: Object.entries(vus).filter(([, ks]) => ks.length > 1) };
});
async function main() {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const theme of ['light', 'dark']) {
      const T = `${vp.width}px ${theme === 'dark' ? 'sombre' : 'clair'}`;
      await essaie('G ' + T, async () => {
        const { ctx, pg, errs } = await preparer(b, vp, { theme });
        await pg.goto(`http://localhost:${PORT}/?tab=semaine&lundi=2026-11-02`, { waitUntil: 'domcontentloaded' });
        await attendre(pg);
        await pg.waitForSelector('[data-ms-gestes]', { timeout: 15000 }).catch(() => {});
        const g = await lireGestes(pg);
        dit(g && g.lignes.map((x) => `${x.id}:${x.n}`).join(',') === 'colis:1,dorment:4', `G ${T} : colis 1 · qui dorment 4, dans cet ordre (le prix d’achat reste à la tuile Bénéfice)`, JSON.stringify(g && g.lignes));
        dit(g && g.lignes.map((x) => x.icone).join(',') === 'box,sleep' && g.lignes.every((x) => x.dessinee), `G ${T} : icônes de l’app (ICON_PATHS) dessinées`, JSON.stringify(g && g.lignes.map((x) => [x.icone, x.dessinee])));
        const u = await uneFois(pg);
        dit(u.dorment === 1 && u.prix === 1, `U ${T} : chaque fait une seule fois (qui dorment, prix d’achat à noter)`, JSON.stringify(u));
        dit(u.doubles.length === 0, `U ${T} : aucun nombre deux fois parmi les chiffres de l’écran`, JSON.stringify(u));
        dit(g && g.lignes.every((x) => x.h >= 44), `V ${T} : chaque rangée fait au moins 44 px`, g && g.lignes.map((x) => x.h).join(','));
        dit(g && g.deborde <= 0, `V ${T} : aucun débordement horizontal`, g && String(g.deborde));
        const el = await pg.$('[data-ms-gestes]');
        if (el) await el.scrollIntoViewIfNeeded().catch(() => {});
        await shot(pg, `bilan-dimanche-${vp.width}-${theme}`);
        if (el) await el.screenshot({ path: path.join(SHOTS, `bilan-dimanche-${vp.width}-${theme}-gestes.png`) }).catch(() => {});
        if (vp.width === 390 && theme === 'light') {
          await pg.click('[data-ms-geste="dorment"]'); await pg.waitForTimeout(1200);
          const ouvert = await pg.evaluate(() => ({ ms: !!document.querySelector('[data-ma-semaine]'), url: location.search }));
          dit(!ouvert.ms, `T ${T} : toucher « qui dorment » quitte Ma semaine pour Annonces`, JSON.stringify(ouvert));
        }
        dit(!errs.length, `G ${T} : aucune erreur de page`, errs.join(' | ').slice(0, 200));
        await ctx.close();
      });
    }
    await essaie('P', async () => {
      const { ctx, pg } = await preparer(b, { width: 390, height: 844 });
      await pg.goto(`http://localhost:${PORT}/?tab=semaine&lundi=2026-10-26`, { waitUntil: 'domcontentloaded' });
      await attendre(pg); await pg.waitForTimeout(600);
      const g = await lireGestes(pg);
      dit(!!g, 'P : la semaine qui vient de finir (le rattrapage du lundi) montre les gestes', JSON.stringify(g && g.n));
      await pg.click('[data-ms-prec]'); await pg.waitForTimeout(600);
      const g2 = await lireGestes(pg);
      dit(!g2, 'P : deux semaines avant, aucun geste (ce sont des gestes d’aujourd’hui)', JSON.stringify(g2));
      await ctx.close();
    });
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('KO  ' + e.message); process.exit(1); });
