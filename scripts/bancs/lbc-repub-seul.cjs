// Banc : LEBONCOIN — REPUBLIER SANS SOURCE VINTED (12 déc., ext. 5.642.0 `lbcrepubseul`).
// Un vendeur qui ne vend QUE sur Leboncoin (aucun compte Vinted) : la porte « Republier » lui propose ses annonces
// quand l'extension sait le faire (5.642.0) ; une extension plus ancienne ne le promet pas (comme avant).
// Données INVENTÉES, 390 et 1512 px (sombre, l'apparence par défaut), port 6341 (`BANC_PORT`). Captures dans
// BANC_CAPTURES (sinon le dossier temporaire).
// --- (infrastructure reprise de lbc-supprimer.cjs) ---
//
// Julien : « je veux pouvoir sur VRM supprimer une annonce de Leboncoin ».
// Données INVENTÉES (il vit dans le dépôt), 390 et 1512 px, port 6332
// (`BANC_PORT`). Il exige :
//   · la N°18 vendue sur Vinted ⇒ « Supprimer de Leboncoin » à côté de la pause,
//     quand l'extension d'ici SAIT supprimer (`lbcSupprime` dans son état) ;
//   · dans « Mes annonces », un « Supprimer » sur une annonce en ligne, jamais
//     sur une annonce vendue ;
//   · le clic CONFIRME (« sans retour », titre, N°) ; Annuler n'envoie RIEN ;
//     Confirmer envoie UNE commande : l'identifiant et la confirmation ;
//   · la réponse de Leboncoin est écrite (200 ⇒ supprimée ; 403 ⇒ « pas fait ») ;
//   · une extension qui sait seulement mettre en pause ⇒ aucun « Supprimer » ;
//     pas d'extension ici ⇒ aucun bouton ;
//   · aucun débordement, aucune erreur.
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6341;

const auj = new Date();
const ilYa = (j) => new Date(Date.now() - j * 864e5).toISOString();
const MON = '8442aaaa-0000-4000-8000-000000000001';
const ACCS = [];
const annonce = (id, titre, prix, ferme) => ({ id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, brand_title: require('./_marque-banc.cjs')(titre), size_title: (/taille (\d+)/.exec(titre) || [])[1] || '', is_closed: !!ferme, is_hidden: false, is_draft: false, photo: { url: 'https://img.test/v' + id + '.jpg' } });
const MAIN = {};
const ITEMS = {
  '3290000101': { id: '3290000101', subject: 'Veste en jean brut taille M', price: 35, account: MON, lbcUser: MON, platform: 'leboncoin', status: 'active', seenAt: auj.toISOString(), url: 'https://www.leboncoin.fr/ad/vetements/3290000101', images: ['https://img.test/l101.jpg'] },
  '3290000102': { id: '3290000102', subject: 'Lampe de bureau laiton', price: 28, ref: '7', account: MON, lbcUser: MON, platform: 'leboncoin', status: 'active', seenAt: auj.toISOString(), url: 'https://www.leboncoin.fr/ad/decoration/3290000102', images: ['https://img.test/l102.jpg'] },
};
const construire = (o = {}) => [
  { id: 'main', data: Object.assign({}, MAIN, o.main || {}) },
  { id: 'vinted_lbc_posted', data: { ids: [], updatedAt: ilYa(3) } },
  { id: 'lbc_listings', data: { items: Object.assign({}, ITEMS, o.items || {}), lectures: { [MON]: { at: ilYa(0.05), total: 2, n: 2 } } } },
  { id: 'lbc_accounts', data: { accounts: { [MON]: { id: MON, name: 'Compte test', sessionAt: auj.toISOString(), source: 'session:messagerie' } } } },
  { id: 'lbc_ventes', data: { ventes: {} } },
];
const ECRITS = [];
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);
// Projection PostgREST : `alias:data->champ` / `alias:data->>champ` (§6.3).
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : v;
  }
  return out;
};
// Le pont simulé : ce que dit l'état (`lbcSupprime` seulement en mode « ok ») et ce que répond la commande.
const PONT = ({ mode, suite }) => {
  window.__cmds = [];
  if (mode === 'absente') return;
  const version = mode === 'ancienne' ? '5.624.0' : '5.642.0';
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: 'ext-banc' });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: Object.assign({ ok: true, version, code: version, ext: 'ext-banc', vrm: { ok: true, connecte: true, email: '' }, vinted: null, cmds: {} }, mode === 'ok' || mode === 'pause' ? { lbcPause: true } : {}, mode === 'ok' ? { lbcSupprime: true } : {}) });
    if (d.__vmr === 'cmd') {
      window.__cmds.push(JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => !['__vmr', 'reqId'].includes(k)))));
      if (d.cmd !== 'lbcPause' && d.cmd !== 'lbcSupprime') { post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false, code: 'inconnue', raison: 'commande inconnue' } }); return; }
      const resp = suite === 'refuse'
        ? { accepte: true, etape: 'refuse', statut: 403, reponse: '{"error":"forbidden"}' }
        : { accepte: true, etape: 'fait', statut: 200, reponse: '{"ok":true}', note: true };
      setTimeout(() => post({ __vmr: 'cmd:result', reqId: d.reqId, resp }), 150);
    }
  });
  post({ __vmr: 'ready', version, id: 'ext-banc' });
};

async function ouvrir(b, vp, pont, o = {}) {
  const rows = construire(o);
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await pg.addInitScript(PONT, pont);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') { try { ECRITS.push({ u, corps: route.request().postData() || '' }); } catch (_) {} return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: (r.data || {}).capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${o.tab || 'leboncoin'}${o.query || ''}`, { waitUntil: 'domcontentloaded' });
  if (o.tab && o.tab !== 'leboncoin') { await pg.waitForTimeout(2500); return { ctx, pg, errs }; }
  await pg.waitForTimeout(2500);
  // « Tout l'écran Leboncoin » : l'écran du site, où vit la porte « Republier ».
  // Au téléphone : le rond « ⋯ » du haut (l'événement `vrm:v4-plus` qu'il lance) ouvre la feuille où vit « Leboncoin ».
  if (!(await pg.$('[data-eg-ecran-site="leboncoin"]'))) { await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'annonces' }, cancelable: true }))); await pg.waitForTimeout(700); }
  if (!(await pg.$('[data-eg-ecran-site="leboncoin"]'))) { await pg.click('[data-eg-actions]').catch(() => {}); await pg.waitForTimeout(600); }
  await pg.click('[data-eg-ecran-site="leboncoin"]').catch(() => {});
  await pg.waitForSelector('[data-repub-lbc-porte]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
}

const CAP = process.env.BANC_CAPTURES || require('os').tmpdir();
(async () => {
  let b;
  try {
    fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px · extension 5.642.0 (sait republier sans Vinted)`);
      const { ctx, pg, errs } = await ouvrir(b, vp, { mode: 'ok' });
      await pg.waitForSelector('[data-repub-lbc-porte]', { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(800);
      const porte = await pg.evaluate(() => { const p = document.querySelector('[data-repub-lbc-porte]'); return p ? { n: p.getAttribute('data-repub-lbc-porte'), t: p.innerText } : null; });
      dit(porte && porte.n === '2', 'la porte « Republier » propose ses 2 annonces Leboncoin (sans Vinted)', JSON.stringify(porte));
      // La porte vit dans « À faire · N » (une feuille) : on l'ouvre.
      await pg.click('[data-pf-afaire="leboncoin"]').catch(() => {});
      await pg.waitForTimeout(700);
      await pg.evaluate(() => { const p = document.querySelector('[data-repub-lbc-porte]'); if (p) p.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(CAP, `lbc-repub-seul-porte-${vp.width}.png`) });
      await pg.click('[data-repub-lbc-ouvrir]').catch(() => {});
      await pg.waitForTimeout(900);
      const feuille = await pg.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], .n-feuille, [data-feuille-extension]')].map((x) => x.innerText).join(' '); return d.includes('Veste en jean brut taille M') && d.includes('Lampe de bureau laiton'); });
      dit(feuille, 'la feuille nomme les deux annonces (titre, N° 7 par sa référence)');
      await pg.screenshot({ path: path.join(CAP, `lbc-repub-seul-feuille-${vp.width}.png`) });
      const sw = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(sw <= 1, 'aucun débordement horizontal', String(sw));
      dit(!errs.length, 'aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
      console.log(`── ${vp.width} px · extension 5.624.0 (ne sait pas)`);
      const a = await ouvrir(b, vp, { mode: 'ancienne' });
      await a.pg.waitForTimeout(800);
      const p2 = await a.pg.evaluate(() => { const p = document.querySelector('[data-repub-lbc-porte]'); return p ? p.getAttribute('data-repub-lbc-porte') : 'absente'; });
      dit(p2 === 'absente' || p2 === '0', 'une extension plus ancienne : aucune annonce sans Vinted promise', p2);
      await a.ctx.close();
    }
  } catch (e) { ko++; console.log('KO  ' + (e && e.stack || e)); }
  finally { try { await b.close(); } catch (_) {} srv.close(); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ lbc-repub-seul : tout est vert');
  process.exit(ko ? 1 : 0);
})();
