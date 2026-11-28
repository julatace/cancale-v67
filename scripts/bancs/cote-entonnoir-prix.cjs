// Banc : COTE TOUS SITES, ENTONNOIR TOUS SITES, PRIX eBAY AJUSTÉ (28 nov. 2026, lot cote-entonnoir-prix).
// Récit : docs/passation/2026-11-28-cote-entonnoir-prix.md. Données INVENTÉES (dépôt public), rien ne sort de localhost.
// Le vrai build (dist) sur une base fabriquée À LA FORME de la vraie (lignes `app_data`, projections `select=`) :
//   V  Sneakers · Valeur : « Ventes lues » DITE PAR SITE (Vinted 2, Leboncoin 1, Vestiaire 1 ; eBay lu ou « pas lu »,
//      jamais un 0 inventé) ;
//   K  la calculette : DD1391-100 en 42,5 ⇒ la cote mêle Vinted ET Leboncoin (3 ventes, médiane 100 €, « dont Vinted 2,
//      Leboncoin 1 ») ;
//   E  Sneakers · Entonnoir : les quatre sites ; Vestiaire ne donne pas les vues ⇒ « — », dit en pied ; la vente
//      Vestiaire comptée par SON produit ;
//   P  « Changer le prix » du N° 1 : la rangée eBay propose +8 % (SON réglage) ⇒ 100 € tapés deviennent 108 € sur eBay
//      seulement ; « Appliquer » envoie 108 € à la route eBay ; coupé ⇒ 100 € ;
//   A  « Publier sur… » (outils/publier-agent, ?maj=8) : la rangée « +8 % sur eBay » allumée, la fiche dit le prix eBay
//      ajusté (80 € ⇒ 87 €) ;
//   Q  pas de défilement de côté, un plein au plus, aucune erreur de page.
// 390 tactile et 1512, clair et sombre. `SHOT=prefixe` : les captures (jamais commitées).
//   BANC_PORT=4961 SHOT=/tmp/cep node scripts/bancs/cote-entonnoir-prix.cjs
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const PORT = Number(process.env.BANC_PORT) || 4961;
const M = Date.now(), J = 86400000, iso = (t) => new Date(t).toISOString();

const FICHES = {
  8001: { numero: '1', title: 'Nike Dunk Low Panda DD1391-100 taille 42,5', accountId: '111', price: '120', photo: '', numberedAt: iso(M - 30 * J) },
  8002: { numero: '2', title: 'Jordan 1 Mid 554724-092 taille 43', accountId: '111', price: '130', photo: '', numberedAt: iso(M - 30 * J) },
};
const annV = (id, prix, vues, fav) => ({ id, title: FICHES[id].title, price: { amount: prix, currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photo: null, size_title: '', view_count: vues, favourite_count: fav, created_at_ts: Math.floor((M - 30 * J) / 1000) });
const MAJ = { v: 1, comptes: { principal: 8 } };
const ROWS = [
  { id: 'main', data: { vinted_annonce_numeros: FICHES, vinted_used_numeros: ['1', '2'], vinted_nums_physiques: { nums: ['1', '2'], at: M }, vrm_je_vends: { choix: 'sneakers' }, vrm_ebay_majoration: MAJ } },
  { id: 'harvest_111_listings', data: { capturedAt: iso(M - 3600e3), nItems: 2, payload: { items: [annV(8001, '120.0', 40, 4), annV(8002, '130.0', 30, 3)], pagination: { total_entries: 2 } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(M), payload: { my_orders: [
    { transaction_id: 1, item_id: 7001, title: 'Nike Dunk Low Panda DD1391-100 taille 42,5', price: { amount: '95.0', currency_code: 'EUR' }, date: iso(M - 10 * J), status: 'Commande finalisée' },
    { transaction_id: 2, item_id: 7002, title: 'Dunk Panda DD1391-100 taille 42,5', price: { amount: '105.0', currency_code: 'EUR' }, date: iso(M - 40 * J), status: 'Commande finalisée' },
  ] } } },
  // Leboncoin : UNE vente PROUVÉE (isSeller), reliée à SON annonce par la référence VRM ; un achat (isSeller false) qui ne compte pas.
  { id: 'lbc_ventes', data: { ventes: {
    L1: { txId: 'L1', isSeller: true, price: 10000, dateVente: iso(M - 15 * J), title: 'Dunk Panda DD1391-100 taille 42,5', itemId: '2890011001', stepStatus: 'done', at: iso(M) },
    L2: { txId: 'L2', isSeller: false, price: 50000, dateVente: iso(M - 5 * J), title: 'DD1391-100 achat', itemId: '2890019999', at: iso(M) },
  } } },
  { id: 'lbc_listings', data: { updatedAt: iso(M), items: { 2890011001: { id: '2890011001', subject: 'Dunk Panda DD1391-100 taille 42,5', customRef: 'VRM-1', price: 11000, status: 'active', account: 'lbc-account:77', stats: { vues: 25, favoris: 2, at: iso(M) }, url: 'https://www.leboncoin.fr/ad/chaussures/2890011001' } } } },
  // Vestiaire : UNE vente (prix de vente `sellerPrice`) de l'annonce 55012002, reliée au N° 2 ; l'annonce dit ses favoris, pas ses vues.
  { id: 'vc_ventes', data: { capturedAt: iso(M), ventes: { S1: { productId: '55012002', titre: 'Jordan 1 Mid 554724-092 EU 43', prixVente: { valeur: 120, cle: 'sellerPrice', devise: 'EUR' }, montant: { valeur: 100, cle: 'sellerEarning', devise: 'EUR' }, date: iso(M - 20 * J) } } } },
  { id: 'vc_listings', data: { updatedAt: iso(M), items: { 55012002: { titre: 'Jordan 1 Mid 554724-092 EU 43', statut: 'published', prix: { valeur: 125, cle: 'price', devise: 'EUR' }, compte: 'vc1', favoris: 6 } }, liens: { 55012002: '2' } } },
  { id: 'ebay_listings', data: { capturedAt: iso(M), items: [{ itemId: '55201', sku: 'VRM-1', title: 'Nike Dunk Low Panda DD1391-100 EU 42.5', price: '120.00', currency: 'EUR', vues: 30, observateurs: 3, depuis: iso(M - 4 * J) }] } },
];
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = row.data.capturedAt || iso(M); continue; }
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg.replace(/^"|"$/g, '')];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 200)); } };
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = (dossier, port) => new Promise((ok) => { const s = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dossier, f);
  if (!p.startsWith(dossier) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}); s.on('error', (e) => { console.log('KO  le port ' + port + ' est pris (' + e.code + ')'); process.exit(1); }); s.listen(port, () => ok(s)); });

async function rendre(b, { tel, sombre, tab = 'annonces' }) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const corpsEbay = [], ecrits = [];
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const rq = route.request(), u = decodeURIComponent(metaVersData(rq.url()));
    const j = (d, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (rq.method() !== 'GET') { ecrits.push(u.slice(0, 120)); return j([], 201); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(M), updated_at: iso(M) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data' && !/^id,data$/.test(sel) && sel !== 'data,updated_at,cap:data->>capturedAt' ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(M), cap: r.data.capturedAt }));
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (dans) { const ids = dans[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url(); let bd = null; try { bd = JSON.parse(r.request().postData() || 'null'); } catch (_) {}
    if (/\/api\/ebay/.test(u) && bd && bd.action === 'revise') { corpsEbay.push(bd); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, regle: { lecture: { prix: Number(bd.price) } } }) }); }
    if (/\/api\/ebay/.test(u) && bd && bd.action === 'comptes') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, comptes: [{ id: 'principal' }] }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  await pg.addInitScript(({ m, sombre }) => { try { localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); } catch (_) {} }, { m: ROWS[0].data, sombre });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(3500);
  return { ctx, pg, errs, corpsEbay, ecrits };
}
const shot = async (pg, nom) => { if (process.env.SHOT) await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png`, fullPage: false }).catch(() => {}); };
const toucher = async (pg, tel, sel) => { const el = pg.locator(sel).locator('visible=true').first(); await el.waitFor({ state: 'visible', timeout: 10000 }); await el.scrollIntoViewIfNeeded(); if (tel) await el.tap(); else await el.click(); await pg.waitForTimeout(300); };
const regles = (pg, racine) => pg.evaluate((rs) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
  const f = document.querySelector(rs) || document;
  return { pleins: [...f.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length, sw: document.documentElement.scrollWidth, iw: innerWidth };
}, racine);
const verifQ = async (pg, t, quoi, racine) => { const g = await regles(pg, racine); dit(g.sw <= g.iw && g.pleins <= 1, `${t} : Q — ${quoi} : pas de défilement de côté, un plein au plus`, g); };
const ouvrirSneakers = async (pg, vue) => {
  for (let i = 0; i < 10 && !(await pg.locator('[data-snk-feuille]').count()); i++) {
    await pg.evaluate((v) => window.dispatchEvent(new CustomEvent('vrm:sneakers', { detail: v })), vue);
    await pg.waitForSelector('[data-snk-feuille]', { timeout: 3000 }).catch(() => {});
  }
};

async function scenarioVE(b, o) {
  const t = o.nom + ' VE';
  const r = await rendre(b, o); const { pg } = r;
  await ouvrirSneakers(pg, 'valeur');
  await pg.waitForSelector('[data-snk-couverture]', { timeout: 15000 }).catch(() => {});
  const c = await pg.evaluate(() => [...document.querySelectorAll('[data-snk-couv-site]')].map((e) => e.getAttribute('data-snk-couv-site') + ':' + e.getAttribute('data-snk-couv-etat') + ':' + e.getAttribute('data-snk-couv-n')));
  const de = (s) => (c.find((x) => x.startsWith(s + ':')) || '');
  dit(de('vinted') === 'vinted:lu:2' && de('leboncoin') === 'leboncoin:lu:1' && de('vestiaire') === 'vestiaire:lu:1' && /^ebay:(lu:0|passu:)$/.test(de('ebay')), `${t} : V « Ventes lues » par site — Vinted 2, Leboncoin 1 (l'achat écarté), Vestiaire 1 ; eBay lu 0 ou « pas lu »`, c);
  await shot(pg, o.nom + '-V-valeur');
  await verifQ(pg, t, 'la valeur', '[data-snk-feuille]');
  // Les articles de l'écran Annonces (tous sites) arrivent après son premier rendu : la feuille rouverte les prend.
  for (let i = 0; i < 4; i++) {
    await toucher(pg, o.tel, '[data-snk-feuille] [role="radio"]:nth-of-type(2)');
    await pg.waitForSelector('[data-snk-entonnoir]', { timeout: 8000 }).catch(() => {});
    if (await pg.locator('[data-snk-ent-site="vestiaire"]').count()) break;
    const partiel = await pg.evaluate(() => /ouvre Annonces/.test((document.querySelector('[data-snk-feuille]') || {}).textContent || ''));
    dit(partiel, `${t} : E avant les articles d'Annonces, le pied DIT que Leboncoin et Vestiaire manquent (jamais 0)`, '');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(2500); await ouvrirSneakers(pg, 'valeur');
  }
  const e = await pg.evaluate(() => { const g = document.querySelector('[data-snk-entonnoir]'); const l = (ref) => { const x = document.querySelector(`[data-snk-ent-ref="${ref}"]`); return x ? { sites: x.getAttribute('data-snk-ent-sites'), vues: x.getAttribute('data-snk-ent-vues'), nv: x.getAttribute('data-snk-ent-nvues'), fav: x.getAttribute('data-snk-ent-favoris'), ventes: x.getAttribute('data-snk-ent-ventes'), taux: x.getAttribute('data-snk-ent-taux'), txt: x.textContent } : null; };
    return { pied: g ? g.closest('section, .n-groupe, [data-snk-entonnoir]').parentElement.textContent : '', dd: l('DD1391-100'), jo: l('554724-092'), filtres: [...document.querySelectorAll('[data-snk-ent-site]')].map((x) => x.getAttribute('data-snk-ent-site')) }; });
  dit(e.dd && /vinted/.test(e.dd.sites) && /leboncoin/.test(e.dd.sites) && /ebay/.test(e.dd.sites) && e.dd.vues === String(40 + 25 + 30) && e.dd.fav === String(4 + 2 + 3), `${t} : E DD1391-100 sur Vinted, Leboncoin et eBay — vues 95, favoris 9 (observateurs eBay compris)`, e.dd && { ...e.dd, txt: undefined });
  dit(e.jo && /vestiaire/.test(e.jo.sites) && e.jo.nv === '1' && e.jo.vues === '30' && e.jo.taux === '' && e.jo.ventes === '1' && /— vues|vues —|, — vues/.test(e.jo.txt), `${t} : E 554724-092 : Vestiaire « — » pour les vues (hors somme, taux « — »), SA vente comptée par son produit`, e.jo);
  dit(/Vestiaire ne donne pas les vues/.test(e.pied) && /observateurs/.test(e.pied) && e.filtres.includes('vestiaire') && e.filtres.includes('leboncoin'), `${t} : E le pied dit ce que chaque site ne fournit pas ; un filtre par site`, e.filtres);
  await shot(pg, o.nom + '-E-entonnoir');
  await verifQ(pg, t, 'l’entonnoir', '[data-snk-feuille]');
  dit(!r.errs.length, `${t} : aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
  await r.ctx.close();
}

async function scenarioK(b, o) {
  const t = o.nom + ' K';
  const r = await rendre(b, { ...o, tab: 'achats' }); const { pg } = r;
  for (let i = 0; i < 8 && !(await pg.locator('[data-calculette]').count()); i++) { await pg.evaluate(() => window.dispatchEvent(new Event('vrm:calculette'))); await pg.waitForSelector('[data-calculette]', { timeout: 3000 }).catch(() => {}); }
  await pg.fill('#calc-ref', 'DD1391-100'); await pg.fill('#calc-pointure', '42,5');
  await pg.waitForSelector('[data-snk-cote-achat="pointure"]', { timeout: 12000 }).catch(() => {});
  const c = await pg.evaluate(() => { const e = document.querySelector('[data-snk-cote-achat]'); return e ? { niv: e.getAttribute('data-snk-cote-achat'), med: e.getAttribute('data-snk-cote-mediane'), n: e.getAttribute('data-snk-cote-n'), txt: e.textContent } : null; });
  dit(c && c.niv === 'pointure' && c.n === '3' && c.med === '10000' && /dont Vinted 2, Leboncoin 1/.test(c.txt) && /Ventes lues/.test(c.txt), `${t} : la cote mêle Vinted et Leboncoin (3 ventes, médiane 100 €), « dont Vinted 2, Leboncoin 1 », couverture dite`, c && { ...c, txt: c.txt.slice(0, 260) });
  await shot(pg, o.nom + '-K-calculette');
  dit(!r.errs.length, `${t} : aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
  await r.ctx.close();
}

async function scenarioP(b, o) {
  const t = o.nom + ' P';
  const r = await rendre(b, { ...o, tab: 'journee' }); const { pg } = r;
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:prix-partout', { detail: '1' })));
  await pg.waitForSelector('[data-prix-partout]', { timeout: 15000 }).catch(() => {});
  for (let i = 0; i < 60; i++) { if (await pg.locator('[data-prix-site="ebay"]').count()) break; await pg.waitForTimeout(250); }
  await pg.fill('[data-prix-champ]', '100');
  await pg.waitForTimeout(300);
  const p1 = await pg.evaluate(() => { const g = document.querySelector('[data-prix-ebay-ajuste]'); const e = document.querySelector('[data-prix-site="ebay"] [data-prix-cible]');
    return { aj: g && g.getAttribute('data-prix-ebay-ajuste'), pct: g && g.getAttribute('data-prix-ebay-pct'), cible: e && e.getAttribute('data-prix-cible'), sites: [...document.querySelectorAll('[data-prix-site]')].map((x) => x.getAttribute('data-prix-site')), txt: g ? g.textContent : '' }; });
  dit(p1.aj === '1' && p1.pct === '8' && p1.cible === '108' && /100\s€ → 108\s€/.test(p1.txt.replace(/\u00a0/g, ' ')), `${t} : « +8 % sur eBay » proposé (allumé), 100 € ⇒ 108 € sur la SEULE rangée eBay`, p1);
  await shot(pg, o.nom + '-P-prix-partout');
  await verifQ(pg, t, 'Changer le prix', '[data-prix-partout]');
  await toucher(pg, o.tel, '[data-prix-ebay-ajuste-rangee]');
  const p2 = await pg.evaluate(() => { const g = document.querySelector('[data-prix-ebay-ajuste]'); const e = document.querySelector('[data-prix-site="ebay"] [data-prix-cible]'); return { aj: g && g.getAttribute('data-prix-ebay-ajuste'), cible: e && e.getAttribute('data-prix-cible') }; });
  dit(p2.aj === '0' && p2.cible === '100', `${t} : coupé par lui ⇒ 100 € sur eBay aussi`, p2);
  await toucher(pg, o.tel, '[data-prix-ebay-ajuste-rangee]');
  await toucher(pg, o.tel, '[data-prix-appliquer]');
  for (let i = 0; i < 40 && !r.corpsEbay.length; i++) await pg.waitForTimeout(250);
  dit(r.corpsEbay.length === 1 && r.corpsEbay[0].price === '108' && r.corpsEbay[0].itemId === '55201', `${t} : « Appliquer » ⇒ la route eBay reçoit 108 € (prix vu 120 €), rien d'autre`, r.corpsEbay.map((x) => ({ itemId: x.itemId, price: x.price, prixVu: x.prixVu })));
  dit(!r.errs.length, `${t} : aucune erreur de page`, r.errs.slice(0, 2).join(' | '));
  await r.ctx.close();
}

// « Publier sur… » : le banc de l'écran (outils/publier-agent), construit ici avec esbuild (hors paquet de prod).
async function construireAgent() {
  const esbuild = require(path.join(NM, 'esbuild'));
  const D = path.join(os.tmpdir(), 'banc-cep-agent-' + process.pid); fs.mkdirSync(D, { recursive: true });
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const gen = path.join(D, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/)[0] + '\n');
  const ebay = path.join(D, 'ebay-stub.js');
  fs.writeFileSync(ebay, "export async function preparerBrouillonPartout(p, o) { (window.__banc.brouillons = window.__banc.brouillons || []).push({ p, o }); return { accepte: true, etape: 'brouillon', brouillonId: 'b' + p.num }; }\n");
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'publier-agent', 'banc.jsx')], bundle: true, outfile: path.join(D, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'],
    plugins: [{ name: 'faux-app', setup(bb) { bb.onResolve({ filter: /(^|\/)App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'publier-agent', 'app-stub.js') })); bb.onResolve({ filter: /\/Ebay\.jsx$/ }, () => ({ path: ebay })); } }] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'publier-agent', 'index.html'), path.join(D, 'index.html'));
  return D;
}
async function scenarioA(b, o, port) {
  const t = o.nom + ' A';
  const ctx = await b.newContext({ viewport: o.tel ? { width: 390, height: 844 } : { width: 1512, height: 900 }, ...(o.tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message || e)));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.goto(`http://127.0.0.1:${port}/?v=melange&maj=8&ebaycat=1${o.sombre ? '&theme=dark' : ''}`);
  await pg.waitForSelector('[data-pa-ecran]', { timeout: 15000 }).catch(() => {});
  await pg.waitForFunction(() => document.querySelector('[data-pa-n]') || document.querySelector('.n-vide'), null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(300);
  const a1 = await pg.evaluate(() => { const g = document.querySelector('[data-pa-ebay-ajuste]'); return g ? { aj: g.getAttribute('data-pa-ebay-ajuste'), pct: g.getAttribute('data-pa-ebay-pct'), txt: g.textContent } : null; });
  dit(a1 && a1.aj === '1' && a1.pct === '8' && /\+8 % sur eBay/.test(a1.txt.replace(/\u00a0/g, ' ')), `${t} : « +8 % sur eBay » proposé dans Publier sur… (allumé)`, a1);
  await shot(pg, o.nom + '-A-publier-sur');
  await verifQ(pg, t, 'Publier sur…', '[data-pa-ecran]');
  // Un article SANS question ouvre sa fiche (ce qui est lu, l'état de chaque site) : on prend le premier.
  const cles = await pg.evaluate(() => [...document.querySelectorAll('[data-pa-article]')].filter((e) => e.getAttribute('data-pa-questions') === '0').map((e) => e.getAttribute('data-pa-article')));
  for (const c of cles) {
    await toucher(pg, o.tel, `[data-pa-article="${c}"]`);
    await pg.waitForSelector('[data-pa-fiche], [data-pa-question]', { timeout: 5000 }).catch(() => {});
    if (await pg.locator('[data-pa-fiche] [data-pa-plan="ebay"]').count()) break;
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  }
  const a2 = await pg.evaluate(() => { const e = document.querySelector('[data-pa-plan="ebay"]'); const v = document.querySelector('[data-pa-plan="leboncoin"]'); return { ebay: e && e.getAttribute('data-pa-prix-ebay'), lbc: v && v.getAttribute('data-pa-prix-ebay'), fiche: !!document.querySelector('[data-pa-fiche]') }; });
  dit(a2.fiche && a2.ebay === '87' && a2.lbc == null, `${t} : la fiche dit le prix eBay ajusté (80 € ⇒ 87 €), Leboncoin sans changement`, { ...a2, cles });
  if (a2.fiche) await shot(pg, o.nom + '-A-fiche');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  // « Publier N » (eBay seul part d'ici) : chaque brouillon eBay au prix AJUSTÉ ; la fiche garde 80 €.
  if (await pg.locator('[data-pa-publier]').count()) {
    await toucher(pg, o.tel, '[data-pa-publier]');
    await pg.waitForFunction(() => !document.querySelector('[data-pa-arreter]'), null, { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(300);
  }
  const a3 = await pg.evaluate(() => (window.__banc.brouillons || []).map((x) => ({ num: x.p && x.p.num, prix: x.o && x.o.prix, prixFiche: x.p && x.p.prix })));
  dit(a3.length > 0 && a3.every((x) => x.prix === 87), `${t} : « Publier » ⇒ chaque brouillon eBay part à 87 € (80 € + 8 %, à l'euro supérieur)`, a3);
  const autres = await pg.evaluate(() => (window.__banc.cmds || []).map((c) => ({ cmd: c.cmd, prix: c.fiche && c.fiche.prix })));
  dit(autres.every((c) => c.prix == null || c.prix === 80), `${t} : aucun autre site ne reçoit le prix eBay`, autres);
  dit(!errs.length, `${t} : aucune erreur de page`, errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist absent : npm run build d’abord'); process.exit(1); }
  const s1 = await servir(DIST, PORT);
  const dA = await construireAgent();
  const s2 = await servir(dA, PORT + 1);
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const o of [{ nom: '390-clair', tel: true, sombre: false }, { nom: '390-sombre', tel: true, sombre: true }, { nom: '1512-clair', tel: false, sombre: false }, { nom: '1512-sombre', tel: false, sombre: true }]) {
      const seul = process.env.SEUL || '';   // SEUL=A : un seul scénario (mise au point)
      if (!seul || seul === 'VE') await essaie(o.nom + ' VE', () => scenarioVE(b, o));
      if (!seul || seul === 'K') await essaie(o.nom + ' K', () => scenarioK(b, o));
      if (!seul || seul === 'P') await essaie(o.nom + ' P', () => scenarioP(b, o));
      if (!seul || seul === 'A') await essaie(o.nom + ' A', () => scenarioA(b, o, PORT + 1));
    }
  } finally { await b.close(); s1.close(); s2.close(); fs.rmSync(dA, { recursive: true, force: true }); }
  console.log(ko ? `ROUGE : ${ko} contrôle(s)` : 'VERT');
  process.exit(ko ? 1 : 0);
})();
