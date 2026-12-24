// Banc : eBay → Annonces, la carte « Pas publiées » (23 déc., lot finitions-ebay — src/ecrans/Ebay.jsx `PrevuesEchouees`).
// Rendu réel (dist/, ou BANC_DIST), base et route eBay FAUSSES, données INVENTÉES (aucune donnée réelle, aucun appel à eBay).
// 390 px tactile clair et sombre, Samsung 360×780, 1512 px ; captures dans BANC_CAPT — à REGARDER (§6.2).
//   flock /tmp/claude-0/verrous/banc.lock env BANC_PROPRIETAIRE=1 NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-prevues-echouees.cjs
// On exige :
//   P1. deux annonces « Prévues » que le serveur n'a pas pu publier (frais, refus d'eBay) sont listées, avec leur raison ;
//       une prévue en attente (sans erreur) et une prévue déjà partie (programme.itemId) n'y sont PAS ;
//   P2. « Réessayer » et « Annuler » sur chaque ligne, ≥ 44 px, un seul bouton plein dans la carte ;
//   P3. « Annuler » retire l'heure (la ligne `ebay_brouillons` réécrite sans `prevu`), rien n'est envoyé à eBay ;
//   M. aucun défilement horizontal, aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7993;
const MAINTENANT = Date.parse('2026-12-23T09:00:00.000Z');
const iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const MAINTENANT_B = MAINTENANT;
const BROUILLONS = () => ({
  'b-frais': { id: 'b-frais', numero: '12', titre: 'Veste en laine bleu marine, taille M', prix: '89', etatBrouillon: 'brouillon', item: { title: 'Veste en laine bleu marine, taille M' },
    prevu: { ms: MAINTENANT_B + 2 * 86400e3, at: MAINTENANT_B - 3600e3, compte: 'principal', item: { title: 'Veste en laine bleu marine, taille M' }, err: 'frais · 0,35 €', errAt: MAINTENANT_B - 600e3, errNotifie: true } },
  'b-refus': { id: 'b-refus', numero: '31', titre: 'Appareil photo argentique avec objectif 50 mm et sacoche d’origine en cuir', prix: '40', etatBrouillon: 'brouillon',
    prevu: { ms: MAINTENANT_B - 120e3, at: MAINTENANT_B - 7200e3, compte: 'principal', item: { title: 'Appareil photo argentique' }, err: 'refus · La catégorie choisie n’accepte pas cet état.', errAt: MAINTENANT_B - 60e3, errNotifie: true } },
  'b-attente': { id: 'b-attente', numero: '40', titre: 'Lampe de bureau', prix: '25', etatBrouillon: 'brouillon', prevu: { ms: MAINTENANT_B + 86400e3, at: MAINTENANT_B - 3600e3, compte: 'principal', item: { title: 'Lampe de bureau' } } },
  'b-partie': { id: 'b-partie', numero: '41', titre: 'Chaise en rotin', prix: '45', etatBrouillon: 'programmee', prevu: { ms: MAINTENANT_B, err: 'incertain' }, programme: { itemId: '110000000041', at: MAINTENANT_B - 600e3 } },
});
let BASE = null;
const rows = () => [
  { id: 'ebay_brouillons', data: { items: BASE, majAt: MAINTENANT_B } },
  // Un compte relié qui a déjà une annonce en ligne (sinon l'écran dit « Aucun compte eBay relié »).
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] } },
  { id: 'ebay_listings', data: { items: [{ itemId: '110000000077', title: 'Pull en laine gris', price: '30.0', sku: 'VRM-77', depuis: iso(MAINTENANT_B - 5 * 86400e3), observateurs: 0, photo: 'https://img.test/e77.jpg' }], capturedAt: MAINTENANT_B } },
  { id: 'ebay_programmees', data: { items: [], capturedAt: MAINTENANT_B } },
];
const ECRITURES = [];
const ENVOIS = [];
const REP = {};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (er) { dit(false, quoi, 'a levé : ' + String((er && er.message) || er).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (er) => { console.log('KO  le port ' + PORT + ' est pris (' + er.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (er) => errs.push(er.message));
  const appels = [];
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, rel]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert' }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1');
  } catch (_) {} }, [!!sombre, null]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') { let b = null; try { b = JSON.parse(route.request().postData() || 'null'); } catch (_) {} ECRITURES.push({ m: route.request().method(), u, b }); const ligne = Array.isArray(b) ? b[0] : b; if (ligne && ligne.id === 'ebay_brouillons' && ligne.data && ligne.data.items) BASE = ligne.data.items; else if (/id=eq\.ebay_brouillons/.test(u) && ligne && ligne.data && ligne.data.items) BASE = ligne.data.items; return j(Array.isArray(b) ? b : b ? [b] : []); }
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const R = rows();
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(R.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(R.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(R.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const q = route.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (_) {}
    appels.push(b.action || '');
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (q.method() !== 'POST') return j({ ready: true, canConsent: true, ...({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] }) });
    if (REP[b.action]) { const r = REP[b.action](b); return j(r, r && r.ok === false ? 409 : 200); }
    return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
  });
  return { ctx, pg, errs, appels };
}
const capt = async (pg, nom) => { try { await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-prevues-echouees-${nom}.png`), fullPage: false }); } catch (_) {} };
const aller = async (pg) => {
  const u = `http://localhost:${PORT}/?tab=plat_ebay&section=annonces`;
  try { await pg.goto(u, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(u, { waitUntil: 'domcontentloaded' }); }
  const okb = await pg.waitForSelector('[data-eba-bulle-ok]', { timeout: 6000 }).catch(() => null); if (okb) { await okb.click(); await pg.waitForTimeout(300); }
  try { await pg.waitForSelector('[data-efin-prevues]', { timeout: 30000 }); }
  catch (e) { await capt(pg, 'echec-' + pg.viewportSize().width); console.log('    url : ' + pg.url() + ' · écran : ' + (await pg.evaluate(() => document.body.innerText.slice(0, 300).replace(/\n+/g, ' | ')))); throw e; }
};

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build (ou BANC_DIST)'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 360, height: 780 }, false, '360-samsung'], [{ width: 1512, height: 982 }, false, '1512-clair']]) {
      BASE = BROUILLONS(); ECRITURES.length = 0;
      const { ctx, pg, errs, appels } = await ouvrir(b, vp, sombre);
      await essaie(nom, async () => {
        await aller(pg);
        await pg.locator('[data-efin-prevues]').first().scrollIntoViewIfNeeded();
        const r = await pg.evaluate(() => {
          const g = document.querySelector('[data-efin-prevues]');
          const lignes = [...g.querySelectorAll('[data-efin-prevue]')].map((x) => ({ id: x.getAttribute('data-efin-prevue'), code: x.getAttribute('data-efin-code'), t: x.textContent }));
          const boutons = [...g.querySelectorAll('[data-efin-reessayer], [data-efin-annuler]')].map((x) => Math.round(x.getBoundingClientRect().height));
          const pleins = [...g.querySelectorAll('[data-efin-reessayer], [data-efin-annuler]')].filter((x) => /plein/.test(x.className) || x.getAttribute('data-variante') === 'plein').length;
          // (bouton coupé : « Rée », « Ann ») le texte entier tient dans le bouton, le bouton fait au moins 44 px de large
          const coupes = [...g.querySelectorAll('[data-efin-reessayer], [data-efin-annuler]')].filter((x) => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().width < 44).map((x) => x.textContent + ':' + x.clientWidth + '/' + x.scrollWidth);
          return { n: g.getAttribute('data-efin-prevues'), lignes, boutons, pleins, coupes, horiz: document.documentElement.scrollWidth - window.innerWidth };
        });
        const ids = r.lignes.map((l) => l.id).sort().join(',');
        dit(r.n === '2' && ids === 'b-frais,b-refus', `P1. ${nom} : les deux prévues pas publiées, ni l’attente ni celle déjà partie`, JSON.stringify(r.lignes.map((l) => l.id)));
        const fr = r.lignes.find((l) => l.id === 'b-frais'), rf = r.lignes.find((l) => l.id === 'b-refus');
        dit(fr && fr.code === 'frais' && rf && rf.code === 'refus' && /catégorie choisie/.test(rf.t), `P1. ${nom} : la raison de chacune (frais ; la phrase d’eBay)`, JSON.stringify(r.lignes));
        dit(r.boutons.length === 4 && r.boutons.every((h) => h >= 44) && r.pleins <= 1, `P2. ${nom} : Réessayer / Annuler sur chaque ligne, ≥ 44 px, un seul plein`, JSON.stringify({ b: r.boutons, p: r.pleins }));
        dit(r.horiz <= 0, `M1. ${nom} : aucun défilement horizontal`, String(r.horiz));
        dit(!r.coupes.length, `M3. ${nom} : Réessayer et Annuler lisibles en entier (rien de coupé)`, JSON.stringify(r.coupes));
        await capt(pg, nom);
        await pg.click('[data-efin-annuler="b-frais"]');
        await pg.waitForFunction(() => document.querySelector('[data-efin-prevues]') && document.querySelector('[data-efin-prevues]').getAttribute('data-efin-prevues') === '1', null, { timeout: 8000 }).catch(() => null);
        const reste = await pg.evaluate(() => [...document.querySelectorAll('[data-efin-prevue]')].map((x) => x.getAttribute('data-efin-prevue')).join(','));
        dit(BASE && BASE['b-frais'] && !BASE['b-frais'].prevu && reste === 'b-refus' && !appels.some((a) => /^(pubverify|programmer)$/.test(a)), `P3. ${nom} : « Annuler » retire l’heure (rien envoyé à eBay), la ligne disparaît`, JSON.stringify({ reste, prevu: BASE && BASE['b-frais'] && BASE['b-frais'].prevu, appels }));
        await capt(pg, nom + '-apres-annuler');
        dit(!errs.length, `M2. ${nom} : aucune erreur de page`, errs.join(' | '));
      });
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-prevues-echouees : ${okc} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
