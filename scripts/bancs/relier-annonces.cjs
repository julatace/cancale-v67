// ════════════════════════════════════════════════════════════════════════════
// BANC : « RELIER UN ACHAT » DEPUIS ANNONCES (28 nov., lot relier-annonces-bug)
//        node scripts/bancs/relier-annonces.cjs     (PASSES=390-clair,1512-sombre… ; SHOTS= ; BANC_DIST= ; BANC_PORT=)
// ════════════════════════════════════════════════════════════════════════════
// Julien (28 nov.) : « le bouton pour relier les achats lorsqu'on est dans les Annonces bug, corrige-le ».
// Récit : docs/passation/2026-11-28-relier-annonces-bug.md.
// Base de VOLUME INVENTÉE (dépôt PUBLIC) : 2 comptes Vinted, 300 annonces Vinted en ligne numérotées (40 déjà reliées à
// leur achat), 400 achats (330 reçus, 40 en route, 30 au point relais), 30 annonces Leboncoin de SES comptes (jamais
// reliées à Vinted). Jugé sur l'app RENDUE, 390 tactile et 1512, clair et sombre, chaque chemin d'Annonces :
//   bouton   « Relier un achat » est dans le ⋯ de la rangée (390 : feuille des gestes ; 1512 : menu de la ligne), ≥ 44 px au doigt ;
//   ouvre    il ouvre LA feuille « Relier achats et ventes » sur CETTE annonce (sa carte choisie, `aria-pressed`), et elle le
//            reste 2 s plus tard (rien ne la remplace, rien ne se ferme seul) — Vinted ET Leboncoin ;
//   relie    un achat reçu touché ⇒ la question nomme CETTE annonce ; « Oui » (double toucher) ⇒ UNE liaison, sur l'identité de
//            CETTE annonce (fiche Vinted `buyFromId`, ou `vrm_articles_sites` sous l'identifiant de l'annonce Leboncoin) ;
//   retour   fermer la feuille ramène à Annonces (l'écran d'où il vient), la rangée dit le prix d'achat relié ;
//   annuler  ouvrir puis fermer sans rien choisir n'écrit RIEN et ramène à Annonces ;
//   double   deux touchers sur « Relier un achat » ⇒ une feuille, toujours sur CETTE annonce ;
//   propre   aucune erreur de page, rien sous la barre d'onglets (390), pas d'écran blanc.
// Un banc ne meurt pas, il rapporte.
'use strict';
const { decouvrirGestes } = require('./_gestes-rangee.cjs');
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const sc = require('./_scenario-colis.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 18000));
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-relier-annonces');
const PASSES = String(process.env.PASSES || '390-clair,390-sombre,1512-clair,1512-sombre').split(',').map((x) => x.trim()).filter(Boolean);
fs.mkdirSync(SHOTS, { recursive: true });
const J = 86400e3, NOW = sc.NOW, [U0, U1] = sc.UID;
const iso = (ms) => new Date(ms).toISOString();
const MARQUES = ['Nike', 'Adidas', 'Asics', 'New Balance', 'Salomon', 'Puma'];
const MODELES = { Nike: 'Air Max 90', Adidas: 'Samba OG', Asics: 'Gel 1130', 'New Balance': '550', Salomon: 'XT-6', Puma: 'Suede' };
const TAILLES = ['38', '39', '40', '41', '42', '43', '44', '45'];
const titreDe = (i) => { const m = MARQUES[i % MARQUES.length], t = TAILLES[(i * 3) % TAILLES.length]; return { m, t, titre: `${m} ${MODELES[m]} modèle ${i} taille ${t}` }; };
const photo = (k) => `https://images1.vinted.net/t/${k}/f800/${k}.jpeg`;

// ── Achats : 330 reçus, 40 en route, 30 au point relais ──
const STATUT_ROUTE = "Commande expédiée et en cours d'acheminement";
const achats = { [U0]: [], [U1]: [] }, txRecus = [];
for (let i = 0; i < 400; i++) {
  const { titre } = titreDe(i + 3), u = i % 3 ? U0 : U1, tx = String(7400000 + i);
  let statut = sc.STATUT_FINAL, jours = 10 + i;
  if (i < 40) { statut = STATUT_ROUTE; jours = 1 + (i % 4); } else if (i < 70) { statut = sc.STATUT_RELAIS; jours = 2 + (i % 5); } else txRecus.push(tx);
  achats[u].push({ ...sc.ordre({ tx, titre, prix: 20 + (i % 50), statut, dateMs: NOW - jours * J }), photo: { url: photo('ac' + i) } });
}
// ── Annonces Vinted : 300 en ligne numérotées ; les 40 dernières déjà reliées à un achat reçu (les 40 derniers reçus) ──
const annonces = { [U0]: [], [U1]: [] }, fiches = {};
const DEJA = txRecus.slice(-40);
for (let i = 0; i < 300; i++) {
  const u = i % 5 < 3 ? U0 : U1, { m, t, titre } = titreDe(i), id = String(9200000 + i);
  annonces[u].push({ ...sc.annonce({ id, titre, prix: 40 + (i % 60), taille: t, marque: m }), created_at_ts: Math.floor((NOW - (1 + i) * J) / 1000), photo: { url: photo('an' + i) } });
  const f = { numero: String(i + 1), title: titre, price: 40 + (i % 60), accountId: u, numberedAt: iso(NOW - (2 + i) * J) };
  if (i >= 260) { f.buyFromId = DEJA[i - 260]; f.buyPrice = 25; f.buyFrom = 'vinted'; }
  fiches[id] = f;
}
// La cible Vinted : une annonce en ligne SANS achat, au milieu de la liste (pas la première : la bonne doit être désignée).
const CIBLE_V = String(9200000 + 7);
// ── Leboncoin : 30 annonces de SES comptes, sans achat, jamais reliées à Vinted ──
const LBC = 'lbc-banc-1', lbcItems = {};
for (let i = 0; i < 30; i++) { const { titre } = titreDe(i + 500); lbcItems[String(3950000 + i)] = { id: String(3950000 + i), subject: titre, price: 70 + i, status: 'active', account: LBC, accountName: 'atelier_lbc', publieeLe: iso(NOW - (1 + i) * J), url: `https://www.leboncoin.fr/ad/chaussures/${3950000 + i}`, images: [photo('lbc' + i)] }; }
const CIBLE_L = String(3950000 + 4);
const rows = [
  ...[U0, U1].map((u) => ({ id: `harvest_${u}_listings`, data: { capturedAt: iso(NOW - 60e3), nItems: annonces[u].length, payload: { items: annonces[u], pagination: { total_entries: annonces[u].length } } } })),
  ...[U0, U1].map((u) => ({ id: `harvest_${u}_orders_purchased`, data: { capturedAt: iso(NOW - 60e3), payload: { my_orders: achats[u] } } })),
  ...[U0, U1].map((u) => ({ id: `harvest_${u}_orders_sold`, data: { capturedAt: iso(NOW - 60e3), payload: { my_orders: [] } } })),
  { id: 'lbc_listings', data: { items: lbcItems, lectures: { [LBC]: { at: iso(NOW - 3600e3), complet: true, n: 30 } } } },
  { id: 'lbc_ventes', data: { ventes: {} } },
  { id: 'lbc_accounts', data: { accounts: { [LBC]: { id: LBC, name: 'atelier_lbc', type: 'particulier', seenAt: iso(NOW - 3600e3), sessionAt: iso(NOW - 3600e3) } } } },
];
const main = (sombre) => sc.ligneMain({ vinted_dark: sombre, vinted_annonce_numeros: fiches, vinted_used_numeros: Object.values(fiches).map((f) => Number(f.numero)) });

const projette = (row, sel) => {
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(NOW); continue; }
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8+P9/PQAJYwPNzpZQkwAAAABJRU5ErkJggg==', 'base64');
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d == null ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400))); return c; };

async function servir(pg, sombre) {
  await pg.route('**/images1.vinted.net/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(sc.comptes());
    if (/id=eq\.main/.test(u)) return j(main(sombre));
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const forme = (r) => (sel && sel !== 'data' ? projette(r, sel) : r);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u); if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const m = /[?&]id=like\.([^&]*)/.exec(u); if (m) { const re = new RegExp('^' + m[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
}

// Les LIENS d'achat seulement (l'app enrichit les fiches en passant — photo, taille… — ce n'est pas une liaison).
const liensDe = async (pg) => { const pr = (m) => Object.fromEntries(Object.entries(m || {}).filter(([, v]) => v && (v.buyFromId != null || v.buyPrice != null)).map(([k, v]) => [k, [v.buyFromId ?? null, v.buyPrice ?? null]]));
  return JSON.stringify({ f: pr(await lireLS(pg, 'vinted_annonce_numeros')), s: pr(await lireLS(pg, 'vrm_articles_sites')) }); };
const lireLS = (pg, k) => pg.evaluate((c) => { try { return JSON.parse(localStorage.getItem(c) || 'null'); } catch (_) { return null; } }, k);
// L'écran montré : un écran gardé (src/ecransGardes.jsx) a son DOM DÉTACHÉ — `[data-eg-ecran]` dans la page = Annonces est à l'écran.
const surAnnonces = (pg) => pg.waitForFunction(() => { const e = document.querySelector('[data-eg-ecran]'); return !!(e && e.getBoundingClientRect().width > 0); }, null, { timeout: 4000 }).then(() => true, () => false);

// Ouvre Annonces et attend la rangée de l'article.
async function allerAnnonces(pg, cleArt, titre = '') {
  for (let i = 0; i < 3; i++) { try { await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); break; } catch (e) { if (i === 2) console.log('⚠️  ' + String(e.message).split('\n')[0]); await pg.waitForTimeout(1000); } }
  await pg.locator('[data-eg-ecran]').first().waitFor({ timeout: 40000 }).catch(() => {});
  await pg.locator(`[data-eg-article="${cleArt}"]`).first().waitFor({ timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(500);
  await assurerRangee(pg, cleArt, titre);
}
async function assurerRangee(pg, cleArt, titre) {
  // Hors des premières rangées (une annonce Leboncoin, sous les comptes Vinted) : la recherche de l'écran, par son titre.
  if (!(await pg.locator(`[data-eg-article="${cleArt}"]`).count()) && titre) {
    const champ = pg.locator('input[placeholder]').filter({ visible: true });
    for (let i = 0; i < await champ.count(); i++) { const ph = (await champ.nth(i).getAttribute('placeholder')) || ''; if (/cherch|titre/i.test(ph)) { await champ.nth(i).fill(titre); break; } }
    await pg.locator(`[data-eg-article="${cleArt}"]`).first().waitFor({ timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(400);
  }
}
// Le bouton « Relier un achat » de CETTE rangée (le ⋯ puis le geste). Rend le locator du geste (ou null).
async function boutonRelier(pg, cleArt, tel) {
  const tap = async (l) => { if (tel) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); };
  if (tel) {
    const plus = pg.locator(`[data-ad-gestes="${cleArt}"]`).first();
    await plus.scrollIntoViewIfNeeded().catch(() => {});
    if (!(await plus.count())) return null;
    await decouvrirGestes(pg, `[data-ad-gestes="${cleArt}"]`); await tap(plus).catch(() => {});
    const g = pg.locator('[data-ad-geste="relierAchat"]').first();
    await g.waitFor({ timeout: 5000 }).catch(() => {});
    return (await g.count()) ? g : null;
  }
  // 1512 : la vue tableau (le ⋯ de la ligne).
  const vueListe = pg.locator('[data-tt-vue="liste"], [data-tt-vue-choix="liste"]').first();
  if (!(await pg.locator(`[data-tt-plus^="${cleArt}|"]`).count()) && (await vueListe.count())) await vueListe.click().catch(() => {});
  const plus = pg.locator(`[data-tt-plus^="${cleArt}|"]`).first();
  await plus.waitFor({ timeout: 8000 }).catch(() => {});
  if (!(await plus.count())) return null;
  await plus.scrollIntoViewIfNeeded().catch(() => {});
  await tap(plus).catch(() => {});
  const g = pg.locator('[data-tt-plus-choix="relierAchat"]').first();
  await g.waitFor({ timeout: 5000 }).catch(() => {});
  return (await g.count()) ? g : null;
}
// Attend la feuille ouverte et ses achats lus.
async function attendreFeuille(pg) {
  await pg.locator('[data-glisser-cibles]').first().waitFor({ timeout: 20000 }).catch(() => {});
  await pg.waitForFunction(() => { const e = document.querySelector('[data-glisser-achats]'); return e && e.getAttribute('data-glisser-achats') !== ''; }, null, { timeout: 30000 }).catch(() => {});
}
const cibleChoisie = (pg) => pg.$$eval('[data-glisser-cible][aria-pressed="true"]', (els) => els.map((e) => e.getAttribute('data-glisser-cible'))).catch(() => []);

async function chemin(b, nom, { site, cleArt, cleCible, ecrit, titre = '' }) {
  const [w, theme] = nom.split('-'); const W = Number(w), sombre = theme === 'sombre', tel = W < 900;
  const tag = `${nom} · ${site}`;
  const ctx = await b.newContext({ locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light', viewport: { width: W, height: tel ? 844 : 900 }, ...(tel ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); } catch (_) {} }, sombre);
  await servir(pg, sombre);
  const tap = async (l) => { try { if (tel) await l.tap({ timeout: 8000 }); else await l.click({ timeout: 8000 }); } catch (_) {} };
  try {
    // ── A. « Annuler » : ouvrir puis fermer sans rien choisir ──
    await allerAnnonces(pg, cleArt, titre);
    if (!dit(await pg.locator(`[data-eg-article="${cleArt}"]`).count() > 0, `${tag} · l'annonce est dans Annonces`, await pg.$$eval('[data-eg-article]', (els) => [els.length, ...els.map((e) => e.getAttribute('data-eg-article')).filter((k) => !/^vinted#/.test(k)).slice(0, 5)]).catch(() => null))) { await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-ko.png`) }); return; }
    const avant = await liensDe(pg);
    let g = await boutonRelier(pg, cleArt, tel);
    if (!dit(!!g, `${tag} · « Relier un achat » est dans le ⋯ de SA rangée`)) { await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-ko.png`) }); return; }
    const bx = await g.boundingBox();
    dit(bx && bx.height >= (tel ? 44 : 28), `${tag} · le geste se touche (${tel ? 44 : 28} px)`, bx);
    await tap(g);
    await attendreFeuille(pg);
    dit(await pg.locator('[data-glisser-cibles]').count() > 0, `${tag} · la feuille « Relier achats et ventes » s'ouvre`);
    await pg.waitForTimeout(2200);   // rien ne la remplace ni ne la ferme (l'ouverture différée, la lecture des autres sites)
    dit(await pg.locator('[data-glisser-cibles]').count() > 0, `${tag} · elle reste ouverte 2 s plus tard (rien ne se ferme seul)`);
    // Rien n'est posé par-dessus : le point au milieu de la feuille lui appartient (une couche morte prenait chaque toucher).
    const dessus = await pg.evaluate(() => { const f = document.querySelector('[data-relier-glisser]'); if (!f) return 'absente'; const r = f.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && f.contains(e) ? '' : (e ? e.className || e.tagName : 'rien'); });
    dit(dessus === '', `${tag} · rien ne recouvre la feuille (le milieu lui répond)`, dessus);
    const ch = await cibleChoisie(pg);
    dit(ch.length === 1 && ch[0] === cleCible, `${tag} · elle est ouverte sur CETTE annonce (${cleCible})`, { ch, la: await pg.locator(`[data-glisser-cible="${cleCible}"]`).count(), s: await pg.$$eval('[data-glisser-cible^="s:"]', (els) => els.slice(0, 3).map((e) => e.getAttribute('data-glisser-cible'))).catch(() => []) });
    await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-feuille.png`) });
    if (process.env.SONDE) console.log(await pg.evaluate(([x, y]) => { const out = []; for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) out.push(e.tagName + ' ' + [...e.attributes].filter((a) => a.name !== 'style' && a.name !== 'd').map((a) => a.name + '=' + String(a.value).slice(0, 40)).join(' ')); return out.slice(0, 14).join('\n') + '\nURL ' + location.href; }, [W / 2, (tel ? 844 : 900) - 60]));
    if (process.env.SONDE) console.log('FERMER', await pg.evaluate(() => { const b = document.querySelector('[data-glisser-fermer]'); if (!b) return 'absent'; const r = b.getBoundingClientRect(); const out = []; for (let e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); e; e = e.parentElement) out.push(e.tagName + ' ' + [...e.attributes].filter((a) => a.name !== 'style' && a.name !== 'd').map((a) => a.name + '=' + String(a.value).slice(0, 40)).join(' ')); return JSON.stringify(r) + '\n' + out.slice(0, 8).join('\n') + '\nN feuilles ' + document.querySelectorAll('[data-glisser-cibles]').length; }));
    if (tel) { const bas = await pg.evaluate(() => { const f = document.querySelector('[data-glisser-cibles]'); const o = document.querySelector('.n-barre-onglets, [data-n-onglets]'); if (!f || !o) return null; const zf = Number(getComputedStyle(f.closest('[style*="z-index"]') || f).zIndex) || 0; const zo = Number(getComputedStyle(o).zIndex) || 0; return { zf, zo }; }); dit(!bas || bas.zf >= bas.zo, `${tag} · la feuille passe au-dessus de la barre d'onglets`, bas); }
    await tap(pg.locator('[data-glisser-fermer]').first());
    await pg.waitForTimeout(900);
    dit(await pg.locator('[data-glisser-cibles]').count() === 0, `${tag} · « Fermer » ferme la feuille`);
    const apresA = await liensDe(pg);
    const diff = (() => { try { const x = JSON.parse(avant), y = JSON.parse(apresA); const out = []; for (const g of ['f', 's']) { const A = x[g] || {}, B = y[g] || {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) out.push(g + ':' + k + ' ' + JSON.stringify(A[k]).slice(0, 80) + ' → ' + JSON.stringify(B[k]).slice(0, 80)); } return out.slice(0, 3); } catch (_) { return '?'; } })();
    dit(apresA === avant, `${tag} · fermer sans choisir n'écrit RIEN`, diff);
    dit(await surAnnonces(pg), `${tag} · fermer ramène à Annonces (l'écran d'où il vient)`, await pg.evaluate(() => document.title));
    // ── B. Relier : double toucher sur le geste, un achat reçu, double toucher sur « Oui » ──
    if (!(await surAnnonces(pg))) await allerAnnonces(pg, cleArt, titre); else await assurerRangee(pg, cleArt, titre);
    g = await boutonRelier(pg, cleArt, tel);
    if (!g) { dit(false, `${tag} · « Relier un achat » (2ᵉ fois)`); return; }
    await g.dblclick({ timeout: 5000 }).catch(async () => { await tap(g); });
    await attendreFeuille(pg);
    await pg.waitForTimeout(1500);
    dit(await pg.locator('[data-glisser-cibles]').count() === 1, `${tag} · deux touchers ⇒ UNE feuille`);
    const ch2 = await cibleChoisie(pg);
    dit(ch2.length === 1 && ch2[0] === cleCible, `${tag} · toujours sur CETTE annonce après deux touchers`, ch2);
    const tx = await pg.locator('[data-glisser-achat]').first().getAttribute('data-glisser-achat').catch(() => null);
    dit(!!tx && txRecus.includes(tx), `${tag} · un achat REÇU est proposé`, tx);
    if (!tx) return;
    await tap(pg.locator(`[data-glisser-achat="${tx}"]`).first());
    const q = pg.locator('[data-glisser-question]').first();
    await q.waitFor({ timeout: 5000 }).catch(() => {});
    const qv = await q.getAttribute('data-glisser-question').catch(() => null);
    dit(qv === `${tx}>${cleCible}`, `${tag} · la question nomme CET achat et CETTE annonce`, qv);
    await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-question.png`) });
    const oui = pg.locator('[data-glisser-oui]').first();
    await oui.dblclick({ timeout: 5000 }).catch(async () => { await tap(oui); });
    await pg.waitForTimeout(1500);
    if (process.env.SONDE) await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-apres-oui.png`) });
    const r = await ecrit(pg, tx);
    dit(r.ok, `${tag} · « Oui » ⇒ UNE liaison, sur l'identité de CETTE annonce`, r);
    // La feuille fermée (Fermer), on revient à Annonces et la rangée dit l'achat.
    if (await pg.locator('[data-glisser-fermer]').count()) await tap(pg.locator('[data-glisser-fermer]').first());
    await pg.waitForTimeout(1200);
    if (process.env.SONDE) await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-apres-fermer.png`) });
    dit(await surAnnonces(pg), `${tag} · après la liaison, fermer ramène à Annonces`, await pg.evaluate(() => document.title));
    const pousse = await pg.$$eval('.n-poussee[data-n-etat="ouverte"]', (els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.textContent || '').slice(0, 60))).catch(() => []);
    dit(!pousse.length, `${tag} · aucune page ouverte par un toucher de trop (double toucher)`, pousse);
    if (await surAnnonces(pg)) {
      await assurerRangee(pg, cleArt, titre);
      await pg.locator(`[data-eg-article="${cleArt}"]`).first().scrollIntoViewIfNeeded().catch(() => {});
      await pg.waitForTimeout(600);
      if (tel) {
        const p = pg.locator(`[data-ad-gestes="${cleArt}"]`).first(); await tap(p); await pg.waitForTimeout(500);
        const lib = await pg.locator('[data-ad-geste="relierAchat"]').first().textContent().catch(() => '');
        dit(!/^Relier un achat/.test(String(lib || '').trim()), `${tag} · la rangée sait l'achat relié (le geste devient « Achat relié »)`, lib);
        await pg.keyboard.press('Escape').catch(() => {});
      } else {
        const cell = await pg.locator(`tr[data-eg-article="${cleArt}"] [data-tt-col="achat"]`).first().textContent().catch(() => '');
        dit(/€/.test(String(cell || '')), `${tag} · la ligne dit le prix d'achat relié`, cell);
      }
      await pg.screenshot({ path: path.join(SHOTS, `relier-annonces-${nom}-${site}-apres.png`) });
    }
    dit(!errs.length, `${tag} · aucune erreur de page`, errs.slice(0, 2));
  } finally { await ctx.close(); }
}

const ecritVinted = async (pg, tx) => {
  const f = await lireLS(pg, 'vinted_annonce_numeros') || {};
  const avec = Object.entries(f).filter(([, v]) => v && String(v.buyFromId || '') === String(tx));
  return { ok: avec.length === 1 && avec[0][0] === CIBLE_V, avec: avec.map(([k]) => k) };
};
const ecritLbc = async (pg, tx) => {
  const s = await lireLS(pg, 'vrm_articles_sites') || {};
  const avec = Object.entries(s).filter(([, v]) => v && String(v.buyFromId || '') === String(tx));
  const f = await lireLS(pg, 'vinted_annonce_numeros') || {};
  const fv = Object.entries(f).filter(([, v]) => v && String(v.buyFromId || '') === String(tx));
  return { ok: avec.length === 1 && avec[0][0] === 'Leboncoin:' + CIBLE_L && fv.length === 0, avec: avec.map(([k]) => k), fiches: fv.map(([k]) => k) };
};

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const p of PASSES) {
      console.log(`\n── ${p}`);
      await chemin(b, p, { site: 'vinted', cleArt: 'vinted#' + CIBLE_V, cleCible: 'a:' + CIBLE_V, ecrit: ecritVinted });
      if (!process.env.SANS_LBC) await chemin(b, p, { site: 'leboncoin', cleArt: 'leboncoin#' + CIBLE_L, cleCible: 's:Leboncoin:' + CIBLE_L, ecrit: ecritLbc, titre: lbcItems[CIBLE_L].subject });
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌   (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})();
