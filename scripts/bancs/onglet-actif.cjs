// BANC — L'ONGLET ACTIF SE VOIT D'UN COUP D'ŒIL (24 déc., lot onglet-actif)
// Julien, capture iPhone en sombre : « il y a encore la barre des onglets en bas sans distinction » — l'onglet actif ne
// se distinguait que par un blanc un peu plus vif que le gris des autres.
//
// Données INVENTÉES (le dépôt est public). Juge des COULEURS CALCULÉES et des boîtes, jamais un libellé.
// T. LA BARRE DU BAS (390 × 844 tactile, sombre et clair), chaque onglet rendu actif tour à tour :
//   T1. l'actif a un FOND (capsule) qui diffère de celui des inactifs : rapport de contraste fond actif / fond inactif ≥ 1,15 ;
//   T2. son icône ≥ 3:1 et son libellé ≥ 4,5:1 sur ce fond ; son libellé plus gras que celui des inactifs ;
//   T3. un seul onglet actif ; aucun décalage : chaque onglet garde la même boîte, actif ou non ;
//   T4. la capsule tient dans la barre et sa cible fait ≥ 44 px ; aucune couleur saturée (ni orange, ni violet, ni rouge).
// O. LA BARRE LATÉRALE (1512 × 950, sombre et clair) : l'entrée active a un fond ≥ 1,15:1 face à la barre ; son libellé ≥ 4,5:1.
//
// `BANC_PORT` (défaut 7981), `CAPTURES=<dossier>`, `BANC_DIST=<dossier dist>` (pour juger un arbre d'avant).
'use strict';
require('./_porte-banc.cjs');
const path = require('path');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const fs = require('fs'), http = require('http');
const { metaVersData } = require('./_meta.cjs');
const { getPath } = require('./_minipgrest.cjs');
// Un vendeur INVENTÉ : deux comptes, des annonces, des ventes, un achat — de quoi monter les cinq onglets.
const maintenant = new Date();
const cap = maintenant.toISOString();
const il = (n) => { const d = new Date(maintenant); d.setDate(d.getDate() - n); return d.toISOString(); };
const MODELES = ['Nike Dunk Low panda', 'Adidas Gazelle bleu', 'Salomon XT-4 noir', 'Asics Gel-1130 blanc'];
const vente = (id, k, statut, us) => ({ transaction_id: id, title: `${MODELES[k % 4]} taille ${39 + (k % 5)}`, price: { amount: String(40 + k * 4), currency_code: 'EUR' }, status: statut, date: il(k), transaction_user_status: us });
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'boutique_demo', domain: 'www.vinted.fr', updated_at: cap }, { id: 2, vinted_user_id: '222', login: 'atelier_test', domain: 'www.vinted.fr', updated_at: cap }];
const LIGNES = [
  { id: 'harvest_111_orders_sold', data: { capturedAt: cap, payload: { my_orders: Array.from({ length: 8 }, (_, k) => vente(7000 + k, k, k < 2 ? 'Le paiement a été validé' : 'Commande finalisée', k < 2 ? 'needs_action' : 'completed')) } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: cap, payload: { my_orders: [vente(8002, 1, 'Le colis a été déposé au point relais', 'needs_action')] } } },
  { id: 'harvest_111_listings', data: { capturedAt: cap, payload: { items: Array.from({ length: 12 }, (_, k) => ({ id: 6000 + k, title: `${MODELES[k % 4]} taille ${38 + (k % 7)}`, price: { amount: String(35 + k * 3), currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: il(10 + k) })), pagination: { total_entries: 12 } } } },
  { id: 'harvest_222_listings', data: { capturedAt: cap, payload: { items: [], pagination: { total_entries: 0 } } } },
];
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7981;
const CAPTURES = process.env.CAPTURES || '';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });

const appareil = async (b, tel, sombre) => {
  const ctx = await b.newContext(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } });
  await ctx.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(s ? 'sombre' : 'clair'));
    localStorage.setItem('vrm_prenom', JSON.stringify('Julien')); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: '2026-10-01T00:00:00Z' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' })); } catch (_) {} }, sombre);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const forme = (r) => {
      if (/(^|,)[a-z_]+:data->/i.test(sel)) {
        const o = {};
        for (const champ of sel.split(',')) {
          if (champ === 'id') { o.id = r.id; continue; }
          if (champ === 'data') { o.data = r.data; continue; }
          if (champ === 'updated_at') { o.updated_at = cap; continue; }
          const m = /^([a-z_]+):(data->.+)$/i.exec(champ); if (!m) continue;
          o[m[1]] = getPath(r, m[2]);
        }
        return o;
      }
      if (sel === 'id') return { id: r.id };
      return { ...r, updated_at: cap, cap: r.data.capturedAt };
    };
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const dans = /id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return ctx;
};

// Dans la page : couleurs effectives (fond composé sur la page), contrastes, graisses, boîtes.
const MESURE = () => {
  const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) { const c = /color\(srgb ([^)]+)\)/.exec(s || ''); if (!c) return null; const v = c[1].replace('/', ' ').split(/\s+/).filter(Boolean).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] == null ? 1 : v[3]]; }
    const v = m[1].replace(/\//, ',').split(/[,\s]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; };
  const sur = (h, b) => [0, 1, 2].map((i) => h[i] * h[3] + b[i] * (1 - h[3])).concat(1);
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const rapport = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const fondDe = (el) => { const pile = []; for (let n = el; n; n = n.parentElement) pile.push(getComputedStyle(n).backgroundColor); let c = [255, 255, 255, 1];
    const html = getComputedStyle(document.documentElement).backgroundColor; const b = getComputedStyle(document.body).backgroundColor;
    for (const s of [html, b]) { const v = rgba(s); if (v && v[3] > 0) c = sur(v, c); }
    for (const s of pile.reverse()) { const v = rgba(s); if (v && v[3] > 0) c = sur(v, c); } return c; };
  const pseudo = (el, p) => { const cs = getComputedStyle(el, p); if (!cs || cs.content === 'none' || cs.display === 'none') return null; const v = rgba(cs.backgroundColor); return v && v[3] > 0.01 ? { c: v, o: Number(cs.opacity) } : null; };
  // Le fond VU sous l'icône d'un onglet : le fond de la barre, puis le bouton, ses pseudos et l'icône (et ses pseudos), dans l'ordre.
  const fondOnglet = (bt) => { let c = fondDe(bt); const ic = bt.querySelector('.n-onglet-icone');
    for (const p of [pseudo(bt, '::before'), pseudo(bt, '::after'), ic && { c: rgba(getComputedStyle(ic).backgroundColor), o: 1 }, ic && pseudo(ic, '::before'), ic && pseudo(ic, '::after')]) {
      if (p && p.c && p.c[3] > 0.01) c = sur([p.c[0], p.c[1], p.c[2], p.c[3] * (isNaN(p.o) ? 1 : p.o)], c); }
    return c; };
  const sat = (c) => { const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; };
  return { rgba: rgba.toString(), sur: sur.toString(), lum: lum.toString(), rapport: rapport.toString(), fondDe: fondDe.toString(), pseudo: pseudo.toString(), fondOnglet: fondOnglet.toString(), sat: sat.toString() };
};

const mesureBarre = (pg) => pg.evaluate((F) => {
  // eslint-disable-next-line no-new-func
  const f = {}; for (const [k, v] of Object.entries(F)) f[k] = new Function('return ' + v)(); const { rgba, sur, rapport, fondOnglet, sat } = f;
  globalThis.rgba = rgba; globalThis.sur = sur; globalThis.lum = f.lum; globalThis.fondDe = f.fondDe; globalThis.pseudo = f.pseudo;
  const nav = document.querySelector('nav[data-n-onglets]'); if (!nav) return null;
  const bts = [...nav.querySelectorAll('button.n-onglet')];
  const navR = nav.getBoundingClientRect();
  return bts.map((bt) => {
    const ic = bt.querySelector('.n-onglet-icone'), lib = bt.querySelector('.n-onglet-libelle'), svg = bt.querySelector('.n-onglet-icone svg');
    const fond = fondOnglet(bt);
    const cIc = rgba(getComputedStyle(svg || ic).color), cLib = rgba(getComputedStyle(lib).color);
    const r = bt.getBoundingClientRect(), b4 = getComputedStyle(bt, '::before');
    let cap = null; if (b4 && b4.content !== 'none' && b4.display !== 'none') { const t = bt.getBoundingClientRect(); cap = { h: parseFloat(b4.height), w: parseFloat(b4.width), haut: t.top + parseFloat(b4.top || 0), bas: t.top + parseFloat(b4.top || 0) + parseFloat(b4.height) }; }
    return { cle: bt.getAttribute('data-n-onglet'), actif: bt.getAttribute('aria-current') === 'page', fond, ic: rapport(sur(cIc, fond), fond), lib: rapport(sur(cLib, fond), fond),
      graisse: Number(getComputedStyle(lib).fontWeight), boite: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      icBoite: ic ? [Math.round(ic.getBoundingClientRect().left), Math.round(ic.getBoundingClientRect().top)] : null, libBoite: [Math.round(lib.getBoundingClientRect().left), Math.round(lib.getBoundingClientRect().top), Math.round(lib.getBoundingClientRect().width)],
      sat: Math.max(sat(fond), sat(cIc)), cap, nav: [Math.round(navR.top), Math.round(navR.bottom)] };
  });
}, MESURE());

const mesureLaterale = (pg) => pg.evaluate((F) => {
  const f = {}; for (const [k, v] of Object.entries(F)) f[k] = new Function('return ' + v)(); globalThis.rgba = f.rgba; globalThis.sur = f.sur; globalThis.lum = f.lum;
  const nav = document.querySelector('nav.n-laterale'); if (!nav) return null;
  const act = nav.querySelector('.n-laterale-entree[aria-current="page"]'); const autre = nav.querySelector('.n-laterale-entree:not([aria-current="page"])');
  if (!act || !autre) return { manque: true };
  const fA = f.fondDe(act), fI = f.fondDe(autre);
  const lib = f.rgba(getComputedStyle(act).color);
  return { fond: f.rapport(fA, fI), lib: f.rapport(f.sur(lib, fA), fA), sat: f.sat(fA) };
}, MESURE());

const capture = async (pg, nom, clip) => { if (!CAPTURES) return; fs.mkdirSync(CAPTURES, { recursive: true }); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), clip }).catch(() => {}); };
const attendreApp = async (pg) => { await pg.waitForFunction(() => document.querySelector('.vrm-main'), null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(2500); };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b = await lancer(PW, { executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const sombre of [true, false]) {
      const nomT = sombre ? 'sombre' : 'clair';
      console.log(`\nT — la barre du bas, 390 px, ${nomT}`);
      const ctx = await appareil(b, true, sombre); const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' }); await attendreApp(pg);
      const cles = await pg.$$eval('nav[data-n-onglets] button.n-onglet', (l) => l.map((x) => x.getAttribute('data-n-onglet')));
      dit(cles.length >= 4, `T0 la barre porte ses onglets (${cles.join(', ')})`, cles.length);
      // La barre peut changer d'onglets selon l'écran (Annonces · Ventes · Achats · Messages · Favoris) : on touche l'onglet de
      // RANG i de la barre servie, puis on juge celle qui est rendue. Le décalage se compare entre barres aux mêmes onglets.
      const boitesRef = {};
      for (let i = 0; i < cles.length; i++) {
        const avant = await pg.$$eval('nav[data-n-onglets] button.n-onglet', (l) => l.map((x) => x.getAttribute('data-n-onglet')));
        const cle = avant[i]; if (!cle) continue;
        await pg.locator(`nav[data-n-onglets] button.n-onglet[data-n-onglet="${cle}"]`).first().tap({ timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const m = await mesureBarre(pg); if (!m) { dit(false, `T ${cle} : barre absente`); continue; }
        const act = m.filter((x) => x.actif), ina = m.filter((x) => !x.actif);
        dit(act.length === 1, `T3 ${cle} : un seul actif (${act.map((x) => x.cle).join(',')})`, act.length);
        if (act.length !== 1) continue;
        const a = act[0];
        const r = globalThisRapport(a.fond, ina[0].fond);
        dit(r >= 1.15, `T1 ${cle} : fond actif ≠ fond inactif (${r.toFixed(2)}:1 ≥ 1,15)`, r.toFixed(2));
        dit(a.ic >= 3, `T2 ${cle} : icône active ${a.ic.toFixed(1)}:1 ≥ 3`, a.ic.toFixed(2));
        dit(a.lib >= 4.5, `T2 ${cle} : libellé actif ${a.lib.toFixed(1)}:1 ≥ 4,5`, a.lib.toFixed(2));
        dit(ina.every((x) => x.lib >= 4.5), `T2 ${cle} : libellés inactifs ≥ 4,5:1`, ina.map((x) => x.lib.toFixed(2)).join(' '));
        dit(a.graisse > Math.max(...ina.map((x) => x.graisse)), `T2 ${cle} : libellé actif plus gras (${a.graisse} > ${Math.max(...ina.map((x) => x.graisse))})`);
        dit(a.sat < 0.25, `T4 ${cle} : aucune couleur saturée sur l'actif`, a.sat.toFixed(2));
        dit(a.boite[2] >= 44 && a.boite[3] >= 44, `T4 ${cle} : cible ${a.boite[2]} × ${a.boite[3]} ≥ 44`);
        if (a.cap) dit(a.cap.haut >= a.nav[0] && a.cap.bas <= a.nav[1] + 0.5, `T4 ${cle} : la capsule tient dans la barre (${Math.round(a.cap.haut)}–${Math.round(a.cap.bas)} dans ${a.nav[0]}–${a.nav[1]})`);
        const sig = m.map((x) => x.cle).join(','), boites = JSON.stringify(m.map((x) => [x.boite, x.icBoite]));
        if (!boitesRef[sig]) boitesRef[sig] = boites; else dit(boites === boitesRef[sig], `T3 ${cle} : aucun décalage entre onglets (boîtes et icônes)`, boites + ' ≠ ' + boitesRef[sig]);
        await capture(pg, `onglet-390-${nomT}-${cle}`, { x: 0, y: 844 - 110, width: 390, height: 110 });
        if (i === 0) await capture(pg, `onglet-390-${nomT}-page`);
      }
      dit(!errs.length, `T ${nomT} : aucune erreur de page`, errs.join(' | '));
      await ctx.close();

      console.log(`\nO — la barre latérale, 1512 px, ${nomT}`);
      const ctxO = await appareil(b, false, sombre); const po = await ctxO.newPage();
      await po.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' }); await attendreApp(po);
      const lo = await mesureLaterale(po);
      if (!lo || lo.manque) dit(false, 'O la barre latérale et son entrée active', JSON.stringify(lo));
      else {
        dit(lo.fond >= 1.15, `O1 entrée active ≠ inactive (${lo.fond.toFixed(2)}:1 ≥ 1,15)`, lo.fond.toFixed(2));
        dit(lo.lib >= 4.5, `O1 libellé actif ${lo.lib.toFixed(1)}:1 ≥ 4,5`, lo.lib.toFixed(2));
        dit(lo.sat < 0.25, 'O1 aucune couleur saturée', lo.sat.toFixed(2));
      }
      await capture(po, `onglet-1512-${nomT}`);
      await ctxO.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e.stack || e)); process.exit(1); });

function globalThisRapport(a, b) {
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
