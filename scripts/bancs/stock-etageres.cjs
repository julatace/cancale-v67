// Banc : LE STOCK EN ÉTAGÈRES (15 nov. 2026 ; récit : docs/passation/2026-11-15-stock-etageres.md)
//
// Julien : « le nombre de cases que l'on veut, des couleurs aux cases pour faire des
// étagères ; une pile de boîtes : si on enlève celle tout en bas, celles du dessus
// descendent toutes seules ; que les numéros soient bien attribués ».
// Données INVENTÉES (le dépôt est public) à la FORME mesurée en base (15 nov., lecture
// seule) : deux meubles d'hier (4×8 sans gravité ; 7×10 `gravite: false`, `planches: []`),
// une case prise ; + une pile d'hier (`gravite: true`) dont la case du bas porte un N° PAS
// MONTRÉ (aucune fiche : compte écarté), + 1 000 paires en ligne, + un N° en doublon.
// Il exige, au téléphone (390, tactile) et à l'ordinateur (1512), clair et sombre :
//   A l'ancien rangement repris tel quel (mêmes cases, même ordre), AUCUNE écriture au montage ;
//   B la case d'un N° pas montré est PRISE (jamais « + ») ; le doublon de N° est le seul rouge ;
//   C créer une étagère 4×3 couleur « sauge », sa rangée 1 peinte « ciel » (12 cases, 4 peintes) ;
//   D créer une pile de 5 ; y poser 3 paires (touchées en haut, elles tombent en bas) ;
//   E sortir celle du bas ⇒ les deux du dessus descendent d'un cran, c'est DIT, les N° restent ;
//   F dans la pile d'hier, retirer le haut ⇒ le N° pas montré garde sa case, personne ne passe au travers ;
//   G chercher un N° ⇒ sa case s'allume ; monter / descendre un meuble ;
//   H 44 px au doigt (36 à la souris : `--n-h-controle`), aucune page plus large que l'écran, aucune erreur ; la dernière écriture
//     de `vrm_meubles` garde les champs d'origine des meubles d'hier ;
//   K les sites et le compte d'une case, par identité (Vinted + eBay) ; et, dans LE DESIGN SERVI (les autres contrôles lisent le DOM
//     d'échafaudage des bancs, src/designV2/reglage.js), AUCUNE trace de Leboncoin ni de Vestiaire au Stock ni sur la fiche, alors
//     qu'une annonce Leboncoin de N°20 est servie (30 déc., Julien : « rien de visuellement présent », src/plateformesVisibles.js).
//   BANC_PORT (6493), BANC_DIST (dist/), CAPTURES=dossier (captures à regarder), VARIANTES=390c,390s,1512c,1512s
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6493;
const CAPT = process.env.CAPTURES || '';
const VARIANTES = (process.env.VARIANTES || '390c,1512s,390s,1512c').split(',');

const N = 1000;
const fiches = {}, enLigne = [];
for (let k = 1; k <= N; k++) {
  const id = String(900000 + k);
  // Une PHOTO par paire (inventée, servie par le banc : une basket dessinée, couleur selon le N°) — la case montre la photo.
  const photo = `http://localhost:${PORT}/banc-photo/${k}.svg`;
  fiches[id] = { numero: String(k), title: `Basket inventée ${k} taille ${36 + (k % 10)}`, accountId: '111', photo };
  enLigne.push({ id, title: fiches[id].title, is_closed: false, is_hidden: false, is_draft: false, price: { amount: String(30 + (k % 50)) + '.0' }, photo: { url: photo }, photos: [{ url: photo }] });
}
// N°9999 : la fiche d'un compte MASQUÉ (222) — sa paire n'est pas montrée dans le Stock, son carton est dans la pile d'hier.
fiches['8009999'] = { numero: '9999', title: 'Basket d’un compte masqué', accountId: '222' };
const MAIN = {
  vinted_annonce_numeros: fiches,
  vinted_accounts_hidden: ['222'],
  vinted_used_numeros: Array.from({ length: N }, (_, k) => String(k + 1)),
  // La forme MESURÉE : deux meubles d'hier, une case prise (rangée 4, colonne 2 du 7×10).
  vrm_meubles: [{ id: 'mA', name: 'Garage', cols: 4, rows: 8 }, { id: 'mB', name: 'Bureau', cols: 7, rows: 10, gravite: false, planches: [] },
    { id: 'mQ', name: 'Pile hier', cols: 1, rows: 4, gravite: true }],
  vrm_slots: Object.assign({ '12': { m: 'mB', i: 22 }, '9999': { m: 'mQ', i: 3 }, '61': { m: 'mQ', i: 2 }, '62': { m: 'mQ', i: 1 } },
    Object.fromEntries(Array.from({ length: 30 }, (_, k) => [String(k + 20), { m: 'mA', i: k }]))),
  vrm_num_doublons: { nums: ['21'], at: Date.now() },
};
// (15 nov., sites sur la case ; 1er janv. : eBay est le second site) Par IDENTITÉ : N°23 vit sur un 2e compte Vinted SANS login connu (aucun pseudo ne doit
// s'écrire, jamais l'identifiant « 333 ») ; N°20 est aussi sur Leboncoin par SA référence « VRM-20 » (compte « nord_lbc ») ;
// une annonce Leboncoin au MÊME titre que N°21 porte la référence d'une autre paire (« VRM-999 ») : N°21 n'en reçoit rien.
const i23 = enLigne.findIndex((x) => x.id === '900023');
const enLigne333 = enLigne.splice(i23, 1);
fiches['900023'].accountId = '333';
const LIGNES = {
  harvest_111_listings: { id: 'harvest_111_listings', data: { capturedAt: new Date().toISOString(), complet: true, payload: { items: enLigne } } },
  harvest_333_listings: { id: 'harvest_333_listings', data: { capturedAt: new Date().toISOString(), complet: true, payload: { items: enLigne333 } } },
  lbc_listings: { id: 'lbc_listings', data: { items: {
    L20: { id: 'L20', account: 'lbc1', customRef: 'VRM-20', subject: 'Basket Leboncoin vingt', status: 'active', price: [95] },
    L99: { id: 'L99', account: 'lbc1', customRef: 'VRM-999', subject: fiches['900021'].title, status: 'active', price: [70] },
  }, lectures: { lbc1: { at: new Date(Date.now() - 3600000).toISOString(), total: 2, n: 2 } } } },
  // (1er janv. 2027) Le SECOND site visible est eBay (référence « VRM-20 », compte « boutique_ebay ») : Leboncoin est caché depuis le 30 déc.
  ebay_listings: { id: 'ebay_listings', data: { capturedAt: Date.now() - 3600000, complet: true, items: [{ itemId: '300000000020', sku: 'VRM-20', title: 'Basket eBay vingt', price: 92, depuis: new Date(Date.now() - 86400000).toISOString() },
    { itemId: '300000000099', sku: 'VRM-999999', title: fiches['900021'].title, price: 71, depuis: new Date(Date.now() - 86400000).toISOString() }] } },
  ebay_orders: { id: 'ebay_orders', data: { capturedAt: Date.now() - 3600000, orders: [] } },
  ebay_comptes: { id: 'ebay_comptes', data: { comptes: [{ cle: 'principal', pseudo: 'boutique_ebay', principal: true }] } },
  lbc_ventes: { id: 'lbc_ventes', data: { ventes: {} } },
  lbc_accounts: { id: 'lbc_accounts', data: { accounts: { lbc1: { id: 'lbc1', name: 'nord_lbc' } } } },
};
// La VRAIE forme : projection `select=` (alias:data->x->>y), comme scripts/bancs/stock-annonces.cjs.
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
// La basket dessinée (aucune vraie photo : le dépôt est public).
const TEINTES = ['#E8EEF5', '#F3E7DA', '#E3EFE6', '#ECECEA', '#F6EED8', '#E6ECEF'];
const COULS = ['#2E5E9E', '#B4532A', '#3E7D55', '#5B5F66', '#C08A1E', '#1F2A36'];
const basket = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${TEINTES[k % 6]}"/><path d="M14 78c0-6 4-10 10-11l22-4 14-16c3-3 8-4 12-1l10 8c4 3 9 5 14 5h4c6 0 10 5 10 11v8H14z" fill="${COULS[k % 6]}"/><rect x="12" y="86" width="98" height="9" rx="4" fill="#FFFFFF" stroke="#C9D2DC"/><path d="M52 62l6-7M60 64l6-7M68 66l6-7" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/></svg>`;
const srv = http.createServer((q, r) => {
  const bp = /^\/banc-photo\/(\d+)\.svg/.exec(q.url);
  if (bp) { r.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=3600' }); return r.end(basket(Number(bp[1]))); }
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);

async function rendre(b, tel, sombre, servi = false) {
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = [], ecrits = []; const r = { lbcServi: false };
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') {
      if (/app_data/.test(u) && (/id=eq\.main/.test(u) || /"id":"main"/.test(req.postData() || ''))) ecrits.push({ at: Date.now(), corps: req.postData() || '' });
      return j([]);
    }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 2, vinted_user_id: '333', login: null, domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { id: 1, vinted_user_id: '111', login: 'compte_invente', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (/id=eq\.main/.test(u)) return j([{ id: 'main', data: MAIN }]);
    const eq = /id=eq\.([^&]*)/.exec(u);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (eq && LIGNES[eq[1]]) return j([sel && !/^id,data$|^data$/.test(sel) ? projette(LIGNES[eq[1]], sel) : LIGNES[eq[1]]]);
    // (1er janv. 2027) Les lectures GROUPÉES (`id=in.(lbc_listings,lbc_publiees)`, `lbcListingsLire`) : le banc rendait `[]`, donc AUCUNE
    // annonce Leboncoin n'arrivait au Stock — un contrôle « rien de Leboncoin » n'aurait rien prouvé.
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); if (ids.includes('lbc_listings')) r.lbcServi = true; return j(ids.filter((x) => LIGNES[x]).map((x) => (sel && !/^id,data$|^data$/.test(sel) ? projette(LIGNES[x], sel) : LIGNES[x]))); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(Object.values(LIGNES).filter((x) => re.test(x.id)).map((x) => (sel && !/^id,data$|^data$/.test(sel) ? projette(x, sel) : x))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(([m, sombre, servi]) => { try { localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_meubles_zoom', 'loin');
    if (servi) { localStorage.setItem('vrm_banc_dom_ancien', ''); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1'); } } catch (_) {} }, [MAIN, sombre, servi]);
  const t0 = Date.now();
  await pg.goto(`http://localhost:${PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector(servi ? (tel ? '.ro-ep [data-v4st-case]' : '[data-et-etagere] [data-case-num]') : '[data-meuble="mB"] [data-case-ici="mB:22"]', { timeout: 60000 }).catch(() => {});
  const tGrille = Date.now() - t0;
  await pg.waitForTimeout(1500);
  return Object.assign(r, { ctx, pg, errs, ecrits, tGrille });
}
const ou = (pg, n) => pg.evaluate((n) => { const el = document.querySelector(`[data-case-num="${n}"]`); return el ? el.getAttribute('data-case-ici') : null; }, n);
const bloque = (pg, sel) => pg.evaluate((sel) => { const b = document.querySelector(sel); if (!b) return 'absent'; b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); const e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return e ? (e.closest(sel) ? '' : (e.className || e.tagName) + '') : 'rien'; }, sel);
let nBloque = 0;
async function toucher(pg, sel) {
  try { await pg.click(sel, { timeout: 8000 }); return true; } catch (e) { console.log('    (toucher ' + sel + ' : ' + (await bloque(pg, sel)) + ')'); if (CAPT) await pg.screenshot({ path: path.join(CAPT, 'etag-bloque-' + (++nBloque) + '.png') }).catch(() => {}); return false; }
}
// La fiche de la paire (ouverte par une case) : refermée pour revenir au Stock.
async function fermerFiche(pg) {
  for (let k = 0; k < 3; k++) {
    const f = await pg.$('[data-fiche-fermer]'); if (!f) return;
    try { await f.click({ timeout: 3000 }); } catch (_) { await pg.keyboard.press('Escape').catch(() => {}); }
    await pg.waitForTimeout(400);
  }
}
// (16 nov., fiche D) Les gestes et les places de la case (`DansFiche` : Déplacer, Retirer, les sites de la case) vivent
// derrière « ⋯ » de la fiche (feuille de tuiles, « Tout voir ») : un toucher les montre, comme lui.
async function ouvrirPlus(pg) {
  await pg.evaluate(() => { const b = document.querySelector('.vrm-fp [data-fd-plus-ouvrir]'); if (b) b.click(); });
  await pg.waitForTimeout(300);
  await pg.evaluate(() => { const d = document.querySelector('.vrm-fp [data-fiche-plus]'); if (d) d.open = true; });
  await pg.waitForTimeout(300);
}
// (16 nov., lot retirer-case-compact — Julien : « dans l'onglet Stock, la case doit être en surbrillance si l'article n'est
// pas rangé/retiré ») « Retirer de la case » n'est plus dans la fiche : une paire sort de sa case quand elle est VENDUE, par
// le toucher de sa case allumée. Le banc la dit vendue (la preuve publiée, `vrm_stock_vendus`), attend la surbrillance,
// puis touche la case — le même geste de case (la pile tassée, le N° jamais touché).
const direVendue = (pg, n) => pg.evaluate((n) => { let v = null; try { v = JSON.parse(localStorage.getItem('vrm_stock_vendus') || 'null'); } catch (_) {}
  const nums = new Set(((v && Array.isArray(v.nums)) ? v.nums : []).map(String)); nums.add(String(n));
  localStorage.setItem('vrm_stock_vendus', JSON.stringify({ nums: [...nums], at: Date.now() })); window.dispatchEvent(new Event('vrm:stock-slots')); }, n);
async function retirerCase(pg, n) {
  await direVendue(pg, n);
  await pg.waitForSelector(`[data-case-num="${n}"].is-vendue`, { timeout: 8000 }).catch(() => {});
  if (!(await toucher(pg, `[data-case-num="${n}"]`))) return false;
  await pg.waitForTimeout(700);
  return (await ou(pg, n)) === null;   // jugé sur la case
}

(async () => {
  let b;
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : le scénario a tourné jusqu’au bout', String(e && e.message).slice(0, 300)); } };
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VARIANTES) {
      const tel = v.startsWith('390'), sombre = v.endsWith('s'); const complet = v === '390c' || v === '1512s';
      const t = `${tel ? '390' : '1512'} ${sombre ? 'sombre' : 'clair'}`;
      await essaie(t, async () => {
        const r = await rendre(b, tel, sombre); const pg = r.pg;
        // ── A ──
        dit(await ou(pg, '12') === 'mB:22', `${t} · A : N°12 est dans SA case d'hier (Bureau, rangée 4, colonne 2)`, await ou(pg, '12'));
        const ordre = await pg.evaluate(() => [...document.querySelectorAll('[data-meuble]')].map((x) => x.getAttribute('data-meuble')).join(','));
        dit(ordre === 'mA,mB,mQ', `${t} · A : les meubles d'hier dans leur ordre`, ordre);
        const nCases = await pg.evaluate(() => document.querySelectorAll('.vrm-s2d-case').length);
        dit(nCases === 32 + 70 + 4, `${t} · A : toutes leurs cases dessinées (106)`, nCases);
        dit(r.ecrits.length === 0, `${t} · A : AUCUNE écriture de la ligne main au montage (reprise sans migration)`, r.ecrits.length);
        console.log(`    (1 000 paires : la grille est là en ${r.tGrille} ms)`);
        // ── B ──
        const notee = await pg.evaluate(() => { const c = document.querySelector('[data-case-notee="9999"]'); return c ? c.getAttribute('data-case-ici') + '|' + c.getAttribute('data-case-etat') + '|' + (c.textContent || '').trim() : null; });
        dit(notee === 'mQ:3|notee|N°9999', `${t} · B : la case d'un N° pas montré est PRISE (« N°9999 », jamais « + »)`, notee);
        const rouge = await pg.evaluate(() => { const c = document.querySelector('[data-case-num="21"]'); if (!c) return null; return { dbl: c.classList.contains('is-double'), sh: getComputedStyle(c).boxShadow }; });
        const estRouge = rouge && /rgb\((\d+), (\d+), (\d+)\)/.exec(rouge.sh); const rr = estRouge ? estRouge.slice(1).map(Number) : null;
        dit(!!(rouge && rouge.dbl && rr && rr[0] > 150 && rr[1] < 120 && rr[2] < 110), `${t} · B : la case du N° en doublon est rouge (le seul rouge)`, rouge);
        const autresRouges = await pg.evaluate(() => [...document.querySelectorAll('.vrm-s2d-case')].filter((c) => !c.classList.contains('is-double')).filter((c) => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(getComputedStyle(c).boxShadow + ' ' + getComputedStyle(c).backgroundColor); if (!m) return false; const [x, y, z] = m.slice(1).map(Number); return x > 170 && y < 90 && z < 90; }).length);
        dit(autresRouges === 0, `${t} · B : aucune autre case rouge`, autresRouges);
        if (CAPT) { await pg.evaluate(() => { const m = document.querySelector('[data-meuble="mA"]'); if (m) m.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-1-repris.png`), fullPage: false }); }
        // ── K : les sites et le compte sur la case (par identité) ──
        const K = await pg.evaluate(() => { const c = (n) => { const e = document.querySelector(`[data-case-num="${n}"]`); if (!e) return null; const b = e.querySelector('.vrm-etag-sites'); const t = b && b.querySelector('.vrm-etag-compte'); const sv = b ? [...b.querySelectorAll('[data-marque-site]')] : []; return { sites: b ? b.getAttribute('data-case-sites') : null, compte: b ? b.getAttribute('data-case-compte') : null, texte: t ? t.textContent : '', logos: sv.map((x) => Math.round(x.getBoundingClientRect().height)), police: t ? parseFloat(getComputedStyle(t).fontSize) : 0, coupe: t ? t.scrollWidth > t.clientWidth + 1 : false, dedans: b ? b.getBoundingClientRect().right <= e.getBoundingClientRect().right + 0.5 : true }; }; return { n20: c('20'), n21: c('21'), n23: c('23') }; });
        dit(!!K.n20 && /vinted:enligne/.test(K.n20.sites || '') && /ebay:enligne/.test(K.n20.sites || '') && K.n20.compte === 'compte_invente', `${t} · K1 : N°20 montre Vinted ET eBay (sa référence VRM-20) et son compte « compte_invente »`, K.n20);
        dit(!!K.n21 && K.n21.sites === 'vinted:enligne', `${t} · K2 : N°21 — des annonces eBay et Leboncoin au MÊME titre (autres articles) ne lui donnent aucun logo`, K.n21);
        dit(!!K.n23 && K.n23.sites === 'vinted:enligne' && !K.n23.compte && K.n23.texte === '', `${t} · K3 : N°23, compte sans pseudo connu ⇒ aucun nom (jamais l'identifiant « 333 »)`, K.n23);
        dit(!!K.n20 && K.n20.logos.length >= 2 && K.n20.logos.length === K.n20.sites.split(',').length && K.n20.logos.every((h) => h >= 13 && h <= 16) && (K.n20.texte === '' || (K.n20.police >= 10 && !K.n20.coupe)) && K.n20.dedans, `${t} · K4 : logos 14 px, tenus dans la case ; le pseudo jamais coupé (de loin il n'est pas écrit — fiche et aide vocale le disent, lot stock-mieux)`, K.n20);
        if (CAPT) { await pg.evaluate(() => document.querySelector('[data-case-num="20"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-0-sites.png`) }); }
        if (complet) {
          await toucher(pg, '[data-case-num="20"]');
          await pg.waitForSelector('.vrm-etag-fiche-sites[data-fiche-sites]', { state: 'attached', timeout: 8000 }).catch(() => {});
          await ouvrirPlus(pg);
          // les rangées du STOCK (src/stockAnnonces.js, par identité) ; la vue « Sites » de la fiche D a sa propre règle (Prix partout)
          const fs2 = await pg.evaluate(() => { const l = [...document.querySelectorAll('.vrm-etag-fiche-site[data-fiche-site]')]; return l.map((x) => x.getAttribute('data-fiche-site') + ':' + (x.getAttribute('data-compte') || '') + ':' + x.textContent.replace(/\s+/g, ' ').trim()); });
          dit(fs2.filter((x) => /^vinted:/.test(x)).length === 1 && /^vinted:compte_invente:.*50/.test(fs2[0]) && fs2.filter((x) => /^ebay:/.test(x)).length === 1 && fs2.some((x) => /^ebay:boutique_ebay:.*92/.test(x)), `${t} · K5 : la fiche de N°20 dit une ligne par site (logo · compte · prix · depuis)`, fs2);
          if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-0b-fiche-sites.png`) });
          await fermerFiche(pg); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
        }
        if (!complet) {
          const x = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
          dit(x.sw <= x.cw + 1, `${t} · H : aucune page plus large que l'écran`, x);
          await pg.evaluate(() => { const s = document.querySelector('[data-meuble="mQ"]'); if (s) s.scrollIntoView({ block: 'center' }); });
          if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-2-meubles.png`) });
          dit(r.errs.length === 0, `${t} · H : aucune erreur d'app`, r.errs.join(' | '));
          await r.ctx.close(); return;
        }
        // ── F : la pile d'hier, le haut retiré : le N° pas montré garde sa case ──
        await retirerCase(pg, '62');
        const hier = [await ou(pg, '61'), await pg.evaluate(() => { const c = document.querySelector('[data-case-notee="9999"]'); return c ? c.getAttribute('data-case-ici') : null; })];
        dit(hier[0] === 'mQ:2' && hier[1] === 'mQ:3', `${t} · F : N°61 reste posé sur le carton N°9999 (pas montré) : personne ne passe au travers`, hier);
        // ── V : le visuel (revue du 15 nov.) ──
        await pg.evaluate(() => { const m = document.querySelector('[data-meuble="mA"]'); if (m) m.scrollIntoView({ block: 'center' }); });
        await pg.waitForTimeout(1500);
        const barre = await pg.evaluate(() => { const b = document.querySelector('[data-stock-recherche]'); if (!b) return null; const cs = getComputedStyle(b); const c = cs.backgroundColor; const m = /rgba?\(([^)]+)\)/.exec(c) || /color\(srgb ([^)]+)\)/.exec(c); let a = 1; if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean); if (p.length >= 4) a = Number(p[3]); } if (/transparent/.test(c)) a = 0; const q = b.getBoundingClientRect(); const vue = q.bottom > 0 && q.top < innerHeight; const e = vue ? document.elementFromPoint(q.left + q.width - 70, q.top + q.height / 2) : null; const img = (() => { const c = document.querySelector('[data-meuble="mA"] .vrm-s2d-case[data-case-num] img'); if (!c) return null; const r = c.getBoundingClientRect(), k = getComputedStyle(c); return { vu: c.hasAttribute('data-vu'), pv: c.getAttribute('data-photo-vinted'), anim: k.animationName + ' ' + k.animationPlayState + ' ' + k.animationDelay, tr: k.transition.slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), op: k.opacity, vis: k.visibility, src: (c.currentSrc || c.src || '').slice(-22), nat: c.naturalWidth, z: k.zIndex, pos: k.position, sous: (() => { const el = document.elementFromPoint(r.left + r.width / 2, r.top + 8); return el ? (el.tagName + '.' + String(el.className).slice(0, 40)) : null; })() }; })(); return { a, z: cs.zIndex, vue, top: Math.round(q.top), dessus: vue ? !!(e && b.contains(e)) : null, par: e ? (e.tagName + '.' + String(e.className).slice(0, 40)) : null, pos: cs.position, img }; });
        if (process.env.BANC_DEBUG) console.log('    (barre ' + JSON.stringify(barre) + ')');
        dit(!!barre && barre.a >= 0.9 && barre.dessus !== false, `${t} · V1 : la recherche collée est opaque et passe AU-DESSUS des cases`, barre);
        const vig = await pg.evaluate(() => { const cs = [...document.querySelectorAll('[data-meuble="mA"] .vrm-s2d-case[data-case-num]')].filter((c) => { const q = c.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight; }); const im = cs.filter((c) => { const i = c.querySelector('img'); return i && i.complete && i.naturalWidth > 0; }).length; const lettres = cs.filter((c) => { const t = [...c.childNodes].filter((n) => !(n.classList && (n.classList.contains('vrm-s2d-num') || n.classList.contains('vrm-etag-sites')))).map((n) => n.textContent || '').join('').trim(); return t.length > 0; }).length; const pl = cs[0] && cs[0].querySelector('.vrm-s2d-num'); return { n: cs.length, im, lettres, plaque: pl ? parseFloat(getComputedStyle(pl).fontSize) : 0 }; });
        dit(vig.n > 0 && vig.im === vig.n && vig.lettres === 0 && vig.plaque >= 11, `${t} · V2 : chaque case montre la PHOTO de sa paire, aucune lettre, le N° en plaque (≥ 11 px)`, vig);
        const pied = await pg.evaluate(() => { const a = document.querySelector('[data-creer-meuble]'), b = document.querySelector('[data-stock-explication-ouvrir]'); if (!a || !b) return null; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); const recouvre = !(p.right <= q.left || q.right <= p.left || p.bottom <= q.top || q.bottom <= p.top); return { recouvre, ligne: Math.abs((p.top + p.bottom) / 2 - (q.top + q.bottom) / 2) < 4, h: [Math.round(p.height), Math.round(q.height)] }; });
        dit(!!pied && !pied.recouvre && pied.h[0] >= (tel ? 44 : 36) && pied.h[1] >= (tel ? 44 : 36), `${t} · V3 : « Ajouter un meuble » et « Comment ça marche ? » (dans la barre du plan depuis le lot stock-mieux) sans se chevaucher, ${tel ? 44 : 36} px`, pied);
        const pq = await pg.evaluate(() => { const s = document.querySelector('[data-meuble="mQ"]'); if (!s) return null; const c = s.querySelector('.vrm-s2d-case').getBoundingClientRect(); const coupees = [...s.querySelectorAll('.vrm-s2d-num')].filter((x) => x.scrollWidth > x.clientWidth + 1).length; return { w: Math.round(s.querySelector('.vrm-s2d-etagere').getBoundingClientRect().width), ch: Math.round(c.height), cw: Math.round(c.width), coupees }; });
        dit(!!pq && pq.w <= 200 && pq.ch <= 56 && pq.cw <= 64 && pq.coupees === 0, `${t} · V4 : une pile est compacte (colonne de cartons ≤ 200 px, cartons ≤ 64 × 56), ses N° entiers (« N°9999 » pas coupé)`, pq);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-1b-piece.png`) });
        // ── C : une étagère 4×3, « sauge », rangée 1 « ciel » ──
        await toucher(pg, '[data-creer-meuble]');
        await pg.waitForSelector('[data-editeur-meuble]', { timeout: 8000 });
        const presse = await pg.getAttribute('[data-type-choix="etagere"]', 'aria-pressed');
        const dims = await pg.evaluate(() => [...document.querySelectorAll('[data-editeur-dim]')].map((x) => x.value).join('×'));
        dit(presse === 'true' && dims === '4×3', `${t} · C : un meuble neuf part d'une étagère 4×3`, `${presse} ${dims}`);
        await pg.fill('[data-editeur-nom]', 'Étagère test');
        await toucher(pg, '[data-couleur-choix="sauge"]');
        await pg.click('[data-editeur-peindre] > summary');
        await toucher(pg, '[data-pinceau="ciel"]');
        await toucher(pg, '[data-peindre-rang="1"]');
        if (CAPT) { await pg.evaluate(() => document.querySelector('[data-editeur-peindre]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-3-editeur.png`) }); }
        // 44 px au doigt (390 tactile) ; à la souris 36, la hauteur d'un contrôle du « VRM natif » (19 nov., `--n-h-controle` et `--n-h-plein`,
        // src/natif/jetons.css ; refonte-ordi.css) — 40 était le contrat du studio, le design d'avant. Planches comprises.
        const mini = tel ? 43.5 : 35.5;
        const petits = await pg.evaluate((mini) => [...document.querySelectorAll('[data-editeur-meuble] button')].filter((x) => x.offsetParent).map((x) => [x.getAttribute('aria-label') || x.textContent.trim().slice(0, 12), Math.round(x.getBoundingClientRect().width), Math.round(x.getBoundingClientRect().height)]).filter((q) => q[1] < mini || q[2] < mini), mini);
        dit(petits.length === 0, `${t} · H : chaque bouton de l'éditeur fait ${tel ? '44 px au doigt' : '36 px (souris)'} au moins`, petits);
        await toucher(pg, '[data-meuble-enregistrer]');
        await pg.waitForTimeout(900);
        const nouv = await pg.evaluate(() => { const s = [...document.querySelectorAll('[data-meuble]')].find((x) => x.querySelector('.vrm-s2d-nom') && x.querySelector('.vrm-s2d-nom').textContent === 'Étagère test'); if (!s) return null; const cs = [...s.querySelectorAll('.vrm-s2d-case')]; return { id: s.getAttribute('data-meuble'), coul: s.getAttribute('data-couleur'), type: s.getAttribute('data-meuble-type'), n: cs.length, ciel: cs.filter((c) => c.getAttribute('data-couleur') === 'ciel' && c.hasAttribute('data-couleur-propre')).map((c) => c.getAttribute('data-case-ici').split(':')[1]).join(','), sauge: cs.filter((c) => c.getAttribute('data-couleur') === 'sauge').length }; });
        if (CAPT && nouv) { await pg.evaluate((id) => document.querySelector(`[data-meuble="${id}"]`).scrollIntoView({ block: 'center' }), nouv.id); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-3b-etagere.png`) }); }
        dit(!!nouv && nouv.coul === 'sauge' && nouv.type === 'etagere' && nouv.n === 12 && nouv.ciel === '0,1,2,3' && nouv.sauge === 8, `${t} · C : l'étagère 4×3 « sauge » est dessinée, sa rangée 1 en « ciel »`, nouv);
        // ── D : une pile de 5 ──
        await toucher(pg, '[data-creer-meuble]');
        await pg.waitForSelector('[data-editeur-meuble]', { timeout: 8000 });
        await toucher(pg, '[data-type-choix="pile"]');
        const dimsP = await pg.evaluate(() => [...document.querySelectorAll('[data-editeur-dim]')].map((x) => x.value).join('×'));
        dit(dimsP === '1×5', `${t} · D : « Pile » propose 1 × 5`, dimsP);
        await pg.fill('[data-editeur-nom]', 'Pile test');
        await toucher(pg, '[data-meuble-enregistrer]');
        await pg.waitForTimeout(900);
        const pid = await pg.evaluate(() => { const s = [...document.querySelectorAll('[data-meuble]')].find((x) => x.querySelector('.vrm-s2d-nom') && x.querySelector('.vrm-s2d-nom').textContent === 'Pile test'); return s ? s.getAttribute('data-meuble') + '|' + s.getAttribute('data-meuble-type') + '|' + s.querySelectorAll('.vrm-s2d-case').length : null; });
        dit(pid && /\|pile\|5$/.test(pid), `${t} · D : la pile de 5 est dessinée`, pid);
        const P = pid ? pid.split('|')[0] : 'x';
        const aRanger = await pg.evaluate(() => [...document.querySelectorAll('[data-a-ranger]')].slice(0, 3).map((x) => x.getAttribute('data-a-ranger')));
        for (const n of aRanger) {
          await toucher(pg, `[data-a-ranger="${n}"]`);
          await toucher(pg, `[data-case-ici="${P}:0"]`);   // touchée EN HAUT
          await pg.waitForTimeout(500);
        }
        const places = []; for (const n of aRanger) places.push(await ou(pg, n));
        dit(aRanger.length === 3 && places.join(',') === `${P}:4,${P}:3,${P}:2`, `${t} · D : trois paires touchées en haut de la pile tombent l'une sur l'autre (bas, puis dessus)`, { aRanger, places });
        if (CAPT) { await pg.evaluate((P) => document.querySelector(`[data-meuble="${P}"]`).scrollIntoView({ block: 'center' }), P); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-4-pile.png`) }); }
        // ── E : sortir celle du bas ──
        const ok = await retirerCase(pg, aRanger[0]);
        await pg.waitForTimeout(600);
        const apres = [await ou(pg, aRanger[0]), await ou(pg, aRanger[1]), await ou(pg, aRanger[2])];
        dit(ok && apres[0] === null && apres[1] === `${P}:4` && apres[2] === `${P}:3`, `${t} · E : celle du bas sort ⇒ les deux du dessus descendent d'un cran`, apres);
        const desc = await pg.evaluate((P) => { const d = document.querySelector(`[data-meuble="${P}"] [data-descente]`); return d ? { cles: d.getAttribute('data-descente'), texte: d.textContent } : null; }, P);
        dit(!!desc && desc.cles === `${aRanger[1]},${aRanger[2]}` && desc.texte.includes('N°' + aRanger[1]) && desc.texte.includes('N°' + aRanger[2]), `${t} · E : c'est DIT sur la pile (« N°… et N°… sont descendus d'un cran »)`, desc);
        await pg.waitForTimeout(2500);
        const fois = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /descendus? d/.test(e.textContent || '') && !e.closest('[data-descente]')).length);
        const reste = await pg.evaluate(() => !!document.querySelector('[data-descente]'));
        dit(fois === 0 && reste, `${t} · V5 : la descente est dite UNE fois (le bandeau du meuble, qui reste jusqu'à « Compris »), aucun message par-dessus`, { fois, reste });
        const cote = await pg.evaluate(() => { const ss = [...document.querySelectorAll('[data-meuble]')]; const e = ss.find((x) => x.querySelector('.vrm-s2d-nom') && x.querySelector('.vrm-s2d-nom').textContent === 'Étagère test'); const p = ss.find((x) => x.querySelector('.vrm-s2d-nom') && x.querySelector('.vrm-s2d-nom').textContent === 'Pile test'); if (!e || !p) return null; const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); const g = p.querySelector('.vrm-s2d-etagere').getBoundingClientRect(), tt = p.querySelector('.vrm-s2d-tete').getBoundingClientRect(); return { memeLigne: Math.abs(a.bottom - b.bottom) < 3 && b.left > a.right - 1, ew: Math.round(a.width), pw: Math.round(g.width), teteADroite: tt.left >= g.right - 1 }; });
        dit(!!cote && (tel ? cote.pw <= 200 && cote.teteADroite : cote.memeLigne), `${t} · V4 : ${tel ? 'la pile garde la largeur de ses cartons, son nom et ses gestes à côté (pas de grand vide)' : 'l’étagère et la pile côte à côte, posées au même sol'}`, cote);
        const fichesApres = await pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros')); return Object.values(f).filter((x) => x && x.numero).length; } catch (_) { return -1; } });
        dit(fichesApres === N + 1, `${t} · E : aucun N° touché (1 001 fiches, mêmes numéros)`, fichesApres);
        if (CAPT) { await pg.evaluate((P) => document.querySelector(`[data-meuble="${P}"]`).scrollIntoView({ block: 'center' }), P); await pg.screenshot({ path: path.join(CAPT, `etag-${v}-5-descente.png`) }); }
        const fondu = await pg.evaluate(() => { const l = [...document.querySelectorAll('.vrm-s2d-case img')].filter((x) => x.complete && x.naturalWidth > 0); return { n: l.length, invisibles: l.filter((x) => Number(getComputedStyle(x).opacity) < 0.9).length }; });
        dit(fondu.n > 0 && fondu.invisibles === 0, `${t} · V2 : après les gestes, les photos des cases restent VISIBLES (aucune recréée à chaque rendu)`, fondu);
        // ── G : chercher un N°, réordonner ──
        await pg.fill('[data-stock-recherche] input', '12');
        await pg.waitForSelector('[data-stock-res="12"]', { timeout: 8000 }).catch(() => {});
        await toucher(pg, '[data-stock-res="12"]');
        await pg.waitForTimeout(500);
        const allume = await pg.evaluate(() => { const c = document.querySelector('[data-case-num="12"]'); return c ? (c.classList.contains('vrm-case-flash') || c.hasAttribute('data-case-vise')) : null; });
        dit(allume === true, `${t} · G : chercher « 12 » allume la case du N°12`, allume);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-6-recherche.png`) });
        await pg.waitForTimeout(4200);
        // (16 nov., lot stock-mieux) Monter / Descendre sont dans le menu « Modifier » du meuble (un mot, plus une flèche seule).
        await toucher(pg, '[data-meuble-menu="mA"]');
        const menuMots = await pg.evaluate(() => [...document.querySelectorAll('[data-meuble-menu-liste="mA"] [role="menuitem"]')].map((x) => x.innerText.trim()).join('|'));
        dit(/Modifier/.test(menuMots) && /Monter/.test(menuMots) && /Descendre/.test(menuMots), `${t} · G : le menu du meuble dit Modifier / Monter / Descendre en mots`, menuMots);
        await toucher(pg, '[data-meuble-descendre="mA"]');
        await pg.waitForTimeout(500);
        const ordre2 = await pg.evaluate(() => [...document.querySelectorAll('[data-meuble]')].map((x) => x.getAttribute('data-meuble')).slice(0, 2).join(','));
        dit(ordre2 === 'mB,mA', `${t} · G : « Descendre » le Garage le met après le Bureau`, ordre2);
        const rondPetit = await pg.evaluate((mini) => [...document.querySelectorAll('[data-meuble-menu],[data-meuble-glisser],[data-meuble-monter],[data-meuble-descendre],[data-meuble-modifier]')].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect()).filter((q) => q.width < mini || q.height < mini).length, tel ? 43.5 : 35.5);
        dit(rondPetit === 0, `${t} · H : les gestes du meuble (menu, poignée) font ${tel ? 44 : 36} px au moins`, rondPetit);
        // ── H ──
        await pg.waitForTimeout(1500);
        const garde = await pg.evaluate(() => { try { const l = JSON.parse(localStorage.getItem('vrm_meubles')); const b = l.find((m) => m.id === 'mB'); return b && b.gravite === false && Array.isArray(b.planches) && b.cols === 7 && b.rows === 10 && b.name === 'Bureau' && l.length === 5; } catch (_) { return false; } });
        dit(garde, `${t} · H : les meubles d'hier gardent leurs champs d'origine (Bureau 7×10, gravite:false, planches)`);
        const x = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        dit(x.sw <= x.cw + 1, `${t} · H : aucune page plus large que l'écran`, x);
        dit(r.errs.length === 0, `${t} · H : aucune erreur d'app`, r.errs.join(' | '));
        await r.ctx.close();
      });
      // ── K, LE DESIGN SERVI : rien d'une plateforme cachée, au Stock puis sur la fiche de N°20 (en vente aussi sur Leboncoin) ──
      if (complet) await essaie(t + ' · design servi', async () => {
        const r = await rendre(b, tel, sombre, true); const pg = r.pg;
        const traces = () => pg.evaluate(() => { const vu = (x) => x.getClientRects().length > 0; const L = [];
          for (const a of ['data-marque-site', 'data-site', 'data-fsc-site', 'data-fiche-site']) for (const x of document.querySelectorAll(`[${a}="leboncoin"],[${a}="vestiaire"]`)) if (vu(x)) L.push(a + '=' + x.getAttribute(a));
          return [...new Set([...L, ...((document.body.innerText || '').match(/[^\n]{0,30}(?:le ?bon ?coin|vestiaire collective)[^\n]{0,20}/gi) || [])])]; });
        const CASE20 = tel ? '[data-v4st-nums="20"]' : '[data-et-etagere] [data-case-num="20"]';
        dit(r.lbcServi && !!(await pg.$(CASE20)), `${t} · K6 : le Stock servi montre N°20, l'annonce Leboncoin est bien lue (sinon K6 ne prouverait rien)`, { lu: r.lbcServi });
        const t1 = await traces();
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-7-servi.png`) });
        dit(!t1.length, `${t} · K6 : aucune trace de Leboncoin ni de Vestiaire au Stock (design servi)`, t1);
        await toucher(pg, CASE20); await pg.waitForSelector('[data-fiche-site="vinted"]', { state: 'attached', timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(1200);
        const f = await pg.evaluate(() => [...document.querySelectorAll('[data-fiche-site]')].map((x) => x.getAttribute('data-fiche-site')));
        const t2 = (await traces()).filter((x) => !t1.includes(x));
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `etag-${v}-8-servi-fiche.png`) });
        dit(f.includes('vinted') && f.includes('ebay'), `${t} · K7 : la fiche servie de N°20 dit ses sites visibles (Vinted, eBay)`, f);
        dit(!t2.length && !f.includes('leboncoin'), `${t} · K7 : aucune trace de Leboncoin sur la fiche de N°20 (design servi)`, t2);
        dit(r.errs.length === 0, `${t} · K : aucune erreur d'app (design servi)`, r.errs.join(' | '));
        await r.ctx.close();
      });
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} échec(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();
