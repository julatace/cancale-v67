// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE STUDIO PHOTO (fonction n°33 — cadre guide + détourage local)
//        node scripts/bancs/studio-photo.cjs        (port 4991, aucune fixture)
// ═══════════════════════════════════════════════════════════════════════════
// Données INVENTÉES (il vit dans le dépôt), une FAUSSE CAMÉRA (Chromium
// --use-fake-device-for-media-stream), aux deux tailles (390, 1512). (12 déc. soir) La caméra EN DIRECT ne vit plus qu'à
// l'ordinateur : ses scènes à 390 se jouent à la souris ; au téléphone (tactile, agent iPhone), l'appareil photo DU TÉLÉPHONE.
// Il exige :
//   1. le studio s'ouvre depuis Annonces → la fiche → Photos, et le CADRE est affiché
//      par-dessus l'image de la caméra ;
//   2. la photo prise est rangée pour la BONNE paire (`studio_photos_42`, et
//      rien sous un autre numéro), au format du cadre (3:4) ;
//   3. « Détourer ici » produit une image AVEC transparence (des pixels
//      transparents ET des pixels opaques), rangée à côté de l'originale ;
//   4. aucune requête vers un service payant (Photoroom, /api/ai, /api/detourage…)
//      et rien de ce moteur n'est chargé avant le clic (ni le modèle, ni le CDN) ;
//   5. l'autre sens : caméra REFUSÉE ⇒ repli fichier + la phrase qui le dit, et
//      la photo choisie est rangée pour sa paire, recadrée au même format ;
//   6. (29 oct.) sans clé Photoroom à LUI, aucun bouton « Détourer avec
//      Photoroom » ; avec SA clé rangée (session, /api/compte?mode=photoroom
//      « posee »), le bouton existe, la photo part à /api/ai?mode=detourage
//      AVEC sa session et l'empreinte de SES octets, et la détourée est rangée
//      pour la bonne paire (`detourePar: 'photoroom'`) — jamais d'appel direct
//      à Photoroom depuis le navigateur ;
//   7. (29 oct., revue) CHANGER DE PAIRE pendant un détourage Photoroom : la
//      réponse (tenue par le banc jusqu'à ce que la N°43 soit affichée — un
//      ÉTAT observé, jamais un délai) est rangée avec la N°42, et l'écran de la
//      N°43 ne montre NI la photo de la 42, NI un « Enregistrer » nommé VRM-43 ;
//   8. (revue) une clé connue « sans formule API » : pas de bouton Photoroom
//      (le clic reviendrait en 402), la raison dite une fois.
//   9. (12 déc., studio-ouverture) LE STUDIO EN DEUX TOUCHERS : au téléphone (390), Menu (grille) → « Photos » ouvre le
//      viseur du studio (`[data-stu-viseur]`, src/atelier/Studio.jsx) ; à l'ordinateur, « Nouveau » → « Photos ». Rouge sur
//      le code d'avant : la tuile « Photos » du Menu ouvrait la feuille « Préparer mes photos », et le « + » n'est plus dans
//      la tête des onglets v4 au téléphone — le studio n'avait aucune entrée à 390.
//  10. (12 déc.) la TÊTE de la feuille (titre, ✕) reste visible caméra ouverte et après le détourage (rouge avant à 1512) ;
//      l'explication « sans envoi » du détourage local n'est écrite qu'une fois (l'autre sous « Pourquoi ? »).
// Le moteur (onnxruntime-web 1.22.0, MIT) est servi au banc depuis une copie
// locale à la place de cdn.jsdelivr.net (déterminisme) : BANC_ORT_DIR, sinon
// téléchargé une fois dans le dossier temporaire du système (curl).
const path = require('path');
const { cspBanc, bilanCsp } = require('./_vercel.cjs');   // CSP de vercel.json servie et observée (21 oct.)
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), os = require('os');
const { execFileSync } = require('child_process');

const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // ⚠️ jamais un chemin absolu (§6.1)
const PORT = Number(process.env.PORT || 4991);
const ORT_V = '1.22.0';

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

function dossierOrt() {
  if (process.env.BANC_ORT_DIR && fs.existsSync(path.join(process.env.BANC_ORT_DIR, 'ort.wasm.min.js'))) return process.env.BANC_ORT_DIR;
  const base = path.join(os.tmpdir(), 'vrm-banc-ort-' + ORT_V);
  const dist = path.join(base, 'package', 'dist');
  if (fs.existsSync(path.join(dist, 'ort.wasm.min.js'))) return dist;
  fs.mkdirSync(base, { recursive: true });
  const tgz = path.join(base, 'ort.tgz');
  execFileSync('curl', ['-sSL', '-m', '180', '-o', tgz, `https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-${ORT_V}.tgz`]);
  execFileSync('tar', ['-xzf', tgz, '-C', base]);
  return dist;
}

const ilYa = (j) => Math.floor((Date.now() - j * 86400000) / 1000);
// Une session INVENTÉE (scénario « clé Photoroom rangée »).
const UID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const JWT = `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: UID, email: 'studio@exemple.test', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const SESSION = { access_token: JWT, refresh_token: 'r-s', expires_at: Date.now() + 3600e3, totp: [], user: { id: UID, email: 'studio@exemple.test', totp: [] } };
const ann = (id, o) => Object.assign({ id, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 4, favourite_count: 1, nPhotos: 3, created_at_ts: ilYa(3) }, o);
const ITEMS = [
  ann(9101, { title: 'Nike Air Max 1 obsidian taille 42' }),
  ann(9102, { title: 'Salomon XT-6 blanc taille 40', brand_title: 'Salomon' }),
  ann(9103, { title: 'Adidas Spezial noir taille 38', brand_title: 'Adidas' }),
];
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];
const departRows = () => new Map([
  ['main', { vinted_annonce_numeros: { '9101': { numero: '41' }, '9102': { numero: '42' }, '9103': { numero: '43' } } }],
  ['harvest_111_listings', { capturedAt: new Date().toISOString(), payload: { items: ITEMS } }],
]);

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

async function preparer(ctx, rows, ort, journal, opts = {}) {
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('request', (q) => journal.push({ url: q.url(), m: q.method(), t: Date.now() }));
  if (opts.session) {
    await pg.addInitScript((sess) => { try { localStorage.setItem('vrm_session', JSON.stringify(sess)); localStorage.setItem('vrm_local_owner', sess.user.id); } catch (_) {} }, SESSION);
    await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/\/user/.test(r.request().url()) ? SESSION.user : { access_token: JWT, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  } else {
    await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
    // (4 déc.) Sans session, l'app demande quand même les réglages d'auth : répondus ici (la garde réseau refuse toute sortie).
    await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: /\/settings/.test(r.request().url()) ? 200 : 401, contentType: 'application/json', body: /\/settings/.test(r.request().url()) ? '{}' : '{"msg":"no session"}' }));
  }
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : /\/auth\/v1\//.test(r.request().url()) ? r.fallback() : r.continue()));   // (4 déc.) auth : la route posée plus haut répond (Playwright essaie la DERNIÈRE route d'abord)
  await pg.route('**/rest/v1/**', async (route) => {
    const q = route.request();
    const u = decodeURIComponent(metaVersData(q.url()));
    const j = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if (q.method() === 'POST' && /\/rest\/v1\/app_data/.test(u)) {
      let b = null; try { b = JSON.parse(q.postData() || 'null'); } catch (_) {}
      for (const row of (Array.isArray(b) ? b : [b])) if (row && row.id) rows.set(row.id, row.data);
      return route.fulfill({ status: 201, body: '' });
    }
    // (4 déc.) La 2ᵉ écriture d'une ligne est un PATCH gardé par `data->>rev` (src/ligneCas.js, comparer-et-échanger) : servi pour
    // de vrai (la ligne change, la ligne écrite revient), sinon le banc jugeait une photo « rangée » que la base n'avait jamais reçue.
    if (q.method() === 'PATCH' && /\/rest\/v1\/app_data/.test(u)) {
      const id = (/id=eq\.([^&]*)/.exec(u) || [])[1]; let b = null; try { b = JSON.parse(q.postData() || 'null'); } catch (_) {}
      const cur = id ? rows.get(id) : null; const rv = /data->>rev=(eq\.(\d+)|is\.null)/.exec(u);
      const ok = cur && b && b.data && (!rv || (rv[1] === 'is.null' ? cur.rev == null : Number(cur.rev) === Number(rv[2])));
      if (ok) rows.set(id, b.data);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ok ? [{ id }] : []) });
    }
    if (q.method() !== 'GET') return route.fulfill({ status: 204, body: '' });
    if (opts.studioKO && /id=eq\.studio_photos_/.test(u)) return route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    const eq = /id=eq\.([^&]*)/.exec(u);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const forme = (id, data) => (sel === 'data' || /^id,data|^data,/.test(sel) || !sel) ? { id, data, updated_at: new Date().toISOString() }
      : Object.fromEntries(sel.split(',').map((part) => { const m = /^(?:([^:]+):)?(.+)$/.exec(part); const src = m[2]; const al = m[1] || src.split(/->>|->/).pop();
        if (src === 'id') return [al, id]; let v = data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s];
        return [al, v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v)]; }));
    if (eq) return j(rows.has(eq[1]) ? [forme(eq[1], rows.get(eq[1]))] : []);
    // (7 déc.) `or=(id.eq.X,id.like.Y*)` : la ligne exacte + ses pages (src/studioPhoto.js) ; `\_` = « _ » au sens propre.
    const ou = /[?&]or=\(id\.eq\.([^,]*),id\.like\.([^)]*)\)/.exec(u);
    if (ou) { const re = new RegExp('^' + ou[2].replace(/\\_/g, '_').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j([...rows].filter(([id]) => id === ou[1] || re.test(id)).map(([id, d]) => forme(id, d))); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j([...rows].filter(([id]) => re.test(id)).map(([id, d]) => forme(id, d))); }
    return j([]);
  });
  await pg.route('**/api/**', async (r) => {
    const q = r.request(), u = new URL(q.url()), mode = u.searchParams.get('mode');
    if (opts.photoroom && u.pathname === '/api/compte' && mode === 'photoroom' && q.method() === 'GET') {
      const auth = !!q.headers().authorization;
      const verif = opts.photoroom.verif || 'ok';
      return r.fulfill({ status: auth ? 200 : 401, contentType: 'application/json', body: JSON.stringify(auth ? { ok: true, etat: 'posee', coffre: true, fin: 'K9QZ', at: new Date().toISOString(), verif, verifAt: new Date().toISOString(), restant: verif === 'ok' ? 41 : null } : { ok: false, erreur: 'session' }) });
    }
    if (opts.photoroom && u.pathname === '/api/ai' && mode === 'detourage' && q.method() === 'POST') {
      // La forme de la vraie route : session exigée, l'empreinte DOIT être celle des octets reçus.
      let b = null; try { b = JSON.parse(q.postData() || 'null'); } catch (_) {}
      const auth = String(q.headers().authorization || '');
      const buf = b && typeof b.b64 === 'string' ? Buffer.from(b.b64, 'base64') : null;
      const shaOk = !!(buf && buf.length && require('crypto').createHash('sha256').update(buf).digest('hex') === String(b.sha || ''));
      opts.photoroom.appels.push({ auth: /^Bearer /.test(auth), shaOk, jpeg: !!(buf && buf[0] === 0xff && buf[1] === 0xd8), octets: buf ? buf.length : 0 });
      if (opts.photoroom.tenir) { const t = opts.photoroom.tenir; opts.photoroom.tenir = null; await t.attente; }
      if (!/^Bearer /.test(auth)) return r.fulfill({ status: 401, contentType: 'application/json', body: '{"ok":false,"reason":"session"}' });
      if (!shaOk) return r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"reason":"sha"}' });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, hit: false, b64: opts.photoroom.blanc, type: 'image/jpeg', bytes: 1000, clePropre: true }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  await pg.route(`**/cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_V}/dist/**`, (r) => {
    const f = path.join(ort, path.basename(new URL(r.request().url()).pathname));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  return { pg, errs };
}

// (4 déc., audit-site-2) Le chemin RÉEL d'aujourd'hui : « ⋯ Outils → Studio photo » n'existe plus dans Annonces (ce banc
// restait rouge sur main) ; le studio s'ouvre de la FICHE d'une paire (Annonces → la rangée de la N°42 → fiche → « Photos »,
// `data-atelier-studio`, src/AtelierPaire.jsx). Le banc touche ce chemin, comme lui.
async function ouvrirStudio(pg) {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  // (12 déc., studio-ouverture) Au téléphone, la rangée v4 d'Annonces écrit « Modèle · taille » (maquette v4 02, `titreTaille`) :
  // « Salomon XT-6 blanc taille 40 · 42 ». Le texte EXACT d'avant ne la trouvait plus à 390 (les 5 KO de #1984/#2002 : le banc
  // ne touchait même pas la rangée — capture `studio-sans-rangee.png`). Le titre, puis au plus « · <taille> ».
  const rangee = pg.getByText(/^Salomon XT-6 blanc taille 40( · \S+)?$/).first();
  try { await rangee.waitFor({ state: 'visible', timeout: 20000 }); } catch (_) { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, 'studio-sans-rangee.png') }).catch(() => {}); return false; }
  await pg.waitForTimeout(1200);
  // La fiche s'ouvre d'un toucher sur la rangée ; « Photos » est un geste de la fiche (rangée visible, sinon sous « Actions ») ;
  // il ouvre l'atelier de la paire, dont la rangée « studio » (`data-atelier-studio`) ouvre le studio.
  await rangee.click({ timeout: 6000 }).catch(() => {});
  for (let essai = 0; essai < 3; essai++) {
    if (await pg.locator('[data-studio]').count()) return true;
    const entree = pg.locator('[data-atelier-studio]').first();
    if (!(await entree.isVisible().catch(() => false))) {
      const photos = pg.getByRole('button', { name: 'Photos', exact: true }).first();
      if (!(await photos.isVisible().catch(() => false))) { await pg.locator('[data-fd-actions-ouvrir]').first().click({ timeout: 6000 }).catch((e) => console.log('   (actions) ' + String(e).slice(0, 160))); await pg.waitForTimeout(800); }
      if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, 'studio-actions-' + essai + '.png') }).catch(() => {});
      await photos.click({ timeout: 6000 }).catch(() => {});
    }
    try { await entree.waitFor({ state: 'visible', timeout: 8000 }); } catch (_) { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, 'studio-fiche-' + essai + '.png') }).catch(() => {}); continue; }
    await entree.click({ timeout: 8000 }).catch(() => {});
    try { await pg.waitForSelector('[data-studio]', { timeout: 6000 }); return true; } catch (_) {}
  }
  return false;
}

// (4 déc.) Ouvert depuis la fiche, le studio est DÉJÀ sur sa paire (`initiale`) : on ne touche la liste que pour une AUTRE
// paire (« Changer de paire », `data-studio-changer`, puis la rangée de la paire voulue).
async function choisirPaire(pg, n) {
  const sur = await pg.evaluate((x) => new RegExp('N°' + x + '\\b').test(document.querySelector('[data-studio] span')?.textContent || ''), n);
  if (sur && !(await pg.locator('[data-studio-paire]').count())) return;
  if (!(await pg.locator(`[data-studio-paire="${n}"]`).count())) await pg.locator('[data-studio-changer]').click();
  await pg.locator(`[data-studio-paire="${n}"]`).click();
}

// (12 déc., studio-ouverture) LA TÊTE DE LA FEUILLE RESTE VISIBLE : son titre (« Studio photo · N°… », le 1er texte de la feuille)
// et son ✕ sont DANS l'écran et VRAIMENT au-dessus (le point de leur centre les touche), caméra ouverte et après le détourage.
// Rouge sur le code d'avant à 1512 : la feuille défilait jusqu'à la caméra, titre et ✕ sortis par le haut (capture du 12 déc.).
// Lu sur la forme (le ✕ est le bouton « ✕ » de la feuille, le titre son 1er span), pas sur un attribut ajouté par la correction.
const teteVisible = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-studio]'); if (!f) return { ok: false, raison: 'pas de feuille' };
  const x = [...f.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === '✕');
  const t = f.querySelector('span');
  const voit = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (r.width < 1 || r.top < -1 || r.bottom > innerHeight + 1) return false;
    const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === el || el.contains(h)); };
  return { ok: voit(x) && voit(t), x: voit(x), titre: voit(t), texte: t ? t.textContent : '', haut: t ? Math.round(t.getBoundingClientRect().top) : null };
});
// (12 déc.) UNE explication du détourage local à l'écran (texte visible, `innerText` : ce qui est replié sous « Pourquoi ? » n'y est pas).
const explicationsIci = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-studio]'); return f ? (f.innerText.match(/sans (rien )?envoi|sans rien envoyer/gi) || []).length : -1; });
// Lit une image (data URL) dans la page : dimensions + part de pixels transparents/opaques.
const lireImage = (pg, url) => pg.evaluate(async (src) => {
  const im = new Image(); await new Promise((ok, ko) => { im.onload = ok; im.onerror = ko; im.src = src; });
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
  let tr = 0, op = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] < 32) tr++; else if (d[i] > 223) op++; }
  const n = d.length / 4; return { w: c.width, h: c.height, transparent: tr / n, opaque: op / n };
}, url).catch((e) => ({ erreur: String(e) }));

// Payant : Photoroom et consorts, le mode `detourage` de /api/ai (sa clé), et tout
// POST à /api/ai (l'IA facturée). Le GET nu de /api/ai ne fait que demander si
// l'IA est branchée (gratuit) : l'app le fait déjà au chargement, hors studio.
const PAYANT_HOTE = /photoroom|remove\.bg|clipdrop|anthropic|openai|replicate\.com/i;
const hoteDe = (u) => { try { return new URL(u).hostname; } catch (_) { return ''; } };
const estPayant = (r) => PAYANT_HOTE.test(hoteDe(r.url)) || /\/api\/detourage|\/api\/ai\?[^#]*mode=detourage/.test(r.url) || (/\/api\/ai(\?|$)/.test(r.url) && r.m !== 'GET');

(async () => {
  try { await new Promise((ok, ko) => { srv.once('error', ko); srv.listen(PORT, ok); }); }
  catch (e) { console.log(`KO  le port ${PORT} est pris (${e.code}) — relance le banc seul`); process.exit(1); }
  let ort;
  try { ort = dossierOrt(); } catch (e) { console.log('KO  moteur onnxruntime-web introuvable (BANC_ORT_DIR ?) — ' + e.message); srv.close(); process.exit(1); }
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium',
      args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — caméra accordée`);
      const ctx = await b.newContext({ locale: 'fr-FR', viewport: vp, permissions: ['camera'], /* (12 déc. soir) caméra EN DIRECT = ordinateur seulement : 390 se joue à la souris (fenêtre étroite) */ });
      await cspBanc(ctx, `http://localhost:${PORT}`, 'studio '+vp.width);
      const rows = departRows(), journal = [];
      try {
        const { pg, errs } = await preparer(ctx, rows, ort, journal);
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre depuis Annonces → la fiche N°42 → Photos');
        // (4 déc., audit-site-2) `vrm:atelier` ouvrait AUSSI l'« Écran d'atelier » plein écran par-dessus le studio (src/ConfortCoque.jsx) :
        // plus aucun bouton du studio ne répondait. Rouge sur main.
        if (ouvert) { await pg.waitForTimeout(1200); dit(await pg.locator('[data-atelier]').count() === 0, 'aucun « Écran d’atelier » ne s’ouvre par-dessus le studio'); }
        if (!ouvert) { if (process.env.BANC_CAPTURES) await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `studio-ko-${vp.width}.png`) }); continue; }
        const avantClic = journal.length;
        dit(!journal.some((r) => /u2netp|onnxruntime/.test(r.url)), 'rien du moteur de détourage n’est chargé à l’ouverture (ni modèle, ni CDN)');
        await choisirPaire(pg, '42');
        await pg.locator('[data-studio-ouvrir]').click();
        const video = await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).then(() => true).catch(() => false);
        dit(video, 'la (fausse) caméra envoie son image');
        { const t = await teteVisible(pg); dit(t.ok, 'caméra ouverte : le titre et le ✕ de la feuille sont visibles en haut', JSON.stringify(t)); }
        const cadre = await pg.evaluate(() => {
          const c = document.querySelector('[data-studio-cadre]'), v = document.querySelector('[data-studio-video]');
          if (!c || !v) return null; const a = c.getBoundingClientRect(), z = v.getBoundingClientRect();
          return { visible: a.width > 50 && a.height > 50, dessus: Math.abs(a.left - z.left) < 2 && Math.abs(a.top - z.top) < 2 && Math.abs(a.width - z.width) < 2, ratio: z.width / z.height };
        });
        dit(cadre && cadre.visible && cadre.dessus, 'le CADRE est affiché par-dessus l’image de la caméra', JSON.stringify(cadre));
        dit(cadre && Math.abs(cadre.ratio - 0.75) < 0.02, 'la zone de prise de vue est au format des annonces (3:4)', cadre && cadre.ratio.toFixed(3));
        await pg.locator('[data-studio-declencher]').click();
        await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
        const ligne = rows.get('studio_photos_42');
        const autres = [...rows.keys()].filter((k) => /^studio_photos_/.test(k) && k !== 'studio_photos_42');
        dit(!!ligne && ligne.numero === '42' && Array.isArray(ligne.photos) && ligne.photos.length === 1 && /^data:image\/jpeg/.test(ligne.photos[0].img),
          'la photo est rangée pour la BONNE paire (studio_photos_42, N°42, un JPEG)', ligne ? `${ligne.photos && ligne.photos.length} photo(s), n° ${ligne.numero}` : '(aucune ligne)');
        dit(autres.length === 0, 'rien n’est rangé sous un autre numéro', autres.join(','));
        if (ligne && ligne.photos && ligne.photos[0]) {
          const im = await lireImage(pg, ligne.photos[0].img);
          dit(im.w > 0 && Math.abs(im.w / im.h - 0.75) < 0.01, 'la photo rangée est recadrée au format du cadre (3:4)', `${im.w}×${im.h}`);
        }
        const msg = await pg.locator('[data-studio-msg]').innerText().catch(() => '');
        dit(/N°42/.test(msg), 'l’écran dit pour quelle paire la photo est rangée', msg);
        if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, `studio-${vp.width}.png`) }).catch(() => {});
        dit(await pg.locator('[data-studio-photoroom]').count() === 0, 'sans clé Photoroom à lui : aucun bouton « Détourer avec Photoroom »');

        // Détourage local.
        console.log(`── ${vp.width} px — détourage local`);
        await pg.locator('[data-studio-detourer]').first().click();
        const det = await pg.waitForSelector('[data-studio-detoure]', { timeout: 120000 }).then(() => true).catch(() => false);
        const msg2 = await pg.locator('[data-studio-msg]').innerText().catch(() => '');
        dit(det, 'la photo détourée apparaît à côté de l’originale', det ? '' : msg2);
        const l2 = rows.get('studio_photos_42');
        const ph = l2 && l2.photos && l2.photos[0];
        dit(!!(ph && ph.img && ph.detoure), 'la détourée est RANGÉE avec la paire, l’originale gardée');
        if (ph && ph.detoure) {
          const im = await lireImage(pg, ph.detoure);
          dit(/^data:image\/(webp|png)/.test(ph.detoure) && im.transparent > 0.01 && im.opaque > 0.01,
            'l’image détourée porte de la TRANSPARENCE (pixels transparents ET opaques)', `transparent ${(im.transparent * 100).toFixed(1)} % · opaque ${(im.opaque * 100).toFixed(1)} %`);
        }
        const payants = journal.filter(estPayant).map((r) => r.m + ' ' + r.url);
        dit(payants.length === 0, 'aucune requête vers un service payant', payants.slice(0, 3).join(' '));
        const externes = [...new Set(journal.slice(avantClic).map((r) => { try { return new URL(r.url).host; } catch (_) { return ''; } }))]
          .filter((h) => h && !/^localhost|^127\./.test(h) && !/supabase\.co$/.test(h));
        dit(externes.every((h) => h === 'cdn.jsdelivr.net'), 'le seul hôte extérieur contacté est le CDN du moteur (cdn.jsdelivr.net)', externes.join(', '));
        dit(journal.some((r) => /\/modeles\/u2netp\.onnx/.test(r.url)), 'le modèle vient de VRM lui-même (/modeles/u2netp.onnx)');
        dit(!errs.length, 'aucune erreur de page', errs[0]);
        const sw = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        dit(sw[0] <= sw[1] + 1, 'aucun débordement horizontal', sw.join(' > '));
        { const t = await teteVisible(pg); dit(t.ok, 'après le détourage : le titre et le ✕ de la feuille sont toujours visibles', JSON.stringify(t)); }
        { const n = await explicationsIci(pg); dit(n === 1, 'l’explication « sans envoi » n’est écrite qu’UNE fois à l’écran', String(n)); }
        if (process.env.BANC_CAPTURES) { fs.mkdirSync(process.env.BANC_CAPTURES, { recursive: true }); await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `studio-${vp.width}.png`) }); }
      } finally { await ctx.close(); }

      console.log(`── ${vp.width} px — caméra REFUSÉE`);
      const ctx2 = await b.newContext({ locale: 'fr-FR', viewport: vp, /* (12 déc. soir) caméra EN DIRECT = ordinateur seulement : 390 se joue à la souris (fenêtre étroite) */ });
      await cspBanc(ctx2, `http://localhost:${PORT}`, 'studio refusé '+vp.width);
      const rows2 = departRows(), journal2 = [];
      try {
        const { pg, errs } = await preparer(ctx2, rows2, ort, journal2);
        await pg.addInitScript(() => {
          if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('refusée', 'NotAllowedError'));
        });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (caméra refusée)');
        if (!ouvert) { await ctx2.close(); continue; }
        await choisirPaire(pg, '43');
        await pg.locator('[data-studio-ouvrir]').click();
        const repli = await pg.waitForSelector('[data-studio-repli]', { timeout: 5000 }).then((h) => h.evaluate((e) => ({ r: e.getAttribute('data-studio-repli'), t: e.innerText }))).catch(() => null);
        dit(repli && repli.r === 'refusee' && /refus/i.test(repli.t) && /appareil photo/i.test(repli.t), 'caméra refusée ⇒ la phrase le dit et donne le repli', repli ? repli.t : '(rien)');
        dit(await pg.locator('[data-studio-cadre]').count() === 0, 'pas de cadre promis sans caméra');
        const champ = pg.locator('[data-studio-fichier]');
        dit(await champ.count() === 1 && (await champ.getAttribute('capture')) === 'environment', 'repli : le champ fichier ouvre l’appareil photo (capture)');
        await champ.setInputFiles(path.join(__dirname, '..', '..', 'public', 'icon-512.png'));
        await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
        const l = rows2.get('studio_photos_43');
        dit(!!l && l.photos && l.photos.length === 1 && l.photos[0].cadre === 'fichier', 'la photo choisie est rangée pour SA paire (studio_photos_43)', l ? JSON.stringify({ n: l.photos.length, c: l.photos[0] && l.photos[0].cadre }) : '(aucune)');
        if (l && l.photos && l.photos[0]) { const im = await lireImage(pg, l.photos[0].img); dit(Math.abs(im.w / im.h - 0.75) < 0.01, 'recadrée au même format que le cadre (3:4)', `${im.w}×${im.h}`); }
        dit(!rows2.has('studio_photos_42'), 'rien sous une autre paire');
        dit(!journal2.some(estPayant), 'aucune requête vers un service payant');
        dit(!errs.length, 'aucune erreur de page', errs[0]);
      } finally { await ctx2.close(); }
    }
    // Avec SA clé Photoroom rangée : le bouton, la photo envoyée à la route de
    // détourage avec SA session et l'empreinte de SES octets, la détourée rangée.
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — clé Photoroom rangée (session)`);
      const ctx4 = await b.newContext({ locale: 'fr-FR', viewport: vp, permissions: ['camera'], /* (12 déc. soir) caméra EN DIRECT = ordinateur seulement : 390 se joue à la souris (fenêtre étroite) */ });
      await cspBanc(ctx4, `http://localhost:${PORT}`, 'studio photoroom ' + vp.width);
      const rows4 = departRows(), journal4 = [];
      const pr = { appels: [], blanc: '' };
      try {
        const { pg, errs } = await preparer(ctx4, rows4, ort, journal4, { session: true, photoroom: pr });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (session, clé Photoroom rangée)');
        if (!ouvert) continue;
        pr.blanc = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 30; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 30, 40); x.fillStyle = '#222'; x.fillRect(8, 22, 14, 10); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
        await choisirPaire(pg, '42');
        await pg.locator('[data-studio-ouvrir]').click();
        await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).catch(() => {});
        await pg.locator('[data-studio-declencher]').click();
        await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
        const bouton = pg.locator('[data-studio-photoroom]').first();
        const vu = await bouton.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
        dit(vu, 'avec SA clé rangée : le bouton « Détourer avec Photoroom » est là');
        dit(await pg.locator('[data-studio-detourer]').count() > 0, 'le détourage local reste proposé à côté');
        const note = await pg.locator('[data-studio-photoroom-note]').innerText().catch(() => '');
        dit(/K9QZ/.test(note) && /ton compte Photoroom qui paie/.test(note), 'l’écran dit que c’est SA clé (…K9QZ) et SON compte qui paie', note);
        if (vu) {
          const h = await bouton.evaluate((e) => e.getBoundingClientRect().height);
          if (vp.width < 600) dit(h >= 43.5, 'au doigt, le bouton fait au moins 44 px affichés', h.toFixed(1) + ' px');
          await bouton.click();
          const fait = await pg.waitForSelector('[data-studio-detoure]', { timeout: 15000 }).then(() => true).catch(() => false);
          const m = await pg.locator('[data-studio-msg]').innerText().catch(() => '');
          dit(fait, 'la détourée par Photoroom apparaît à côté de l’originale', fait ? m : m);
          const a = pr.appels[0];
          dit(pr.appels.length === 1 && a.auth && a.shaOk && a.jpeg, 'UNE requête à /api/ai?mode=detourage, avec SA session et l’empreinte de SES octets (JPEG)', JSON.stringify(pr.appels));
          const l = rows4.get('studio_photos_42');
          const ph = l && l.photos && l.photos[0];
          dit(!!(ph && ph.img && ph.detoure && ph.detourePar === 'photoroom' && /^data:image\/jpeg/.test(ph.detoure)), 'la détourée est RANGÉE pour la bonne paire (N°42), marquée Photoroom, l’originale gardée', ph ? JSON.stringify({ par: ph.detourePar, d: (ph.detoure || '').slice(0, 24) }) : '(rien)');
          dit(![...rows4.keys()].some((k) => /^studio_photos_/.test(k) && k !== 'studio_photos_42'), 'rien sous une autre paire');
        }
        const directs = journal4.filter((r) => PAYANT_HOTE.test(hoteDe(r.url))).map((r) => r.url);
        dit(directs.length === 0, 'le navigateur n’appelle JAMAIS Photoroom lui-même (la clé reste au serveur)', directs.slice(0, 2).join(' '));
        dit(!journal4.some((r) => /u2netp|onnxruntime/.test(r.url)), 'le moteur local n’est pas chargé pour rien');
        dit(!errs.length, 'aucune erreur de page', errs[0]);
        const sw = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        dit(sw[0] <= sw[1] + 1, 'aucun débordement horizontal', sw.join(' > '));
        if (process.env.BANC_CAPTURES) { fs.mkdirSync(process.env.BANC_CAPTURES, { recursive: true }); await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `studio-photoroom-${vp.width}.png`) }); }
      } finally { await ctx4.close(); }
    }
    // (revue) Changer de paire PENDANT un détourage Photoroom.
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — changer de paire pendant un détourage Photoroom`);
      const ctx5 = await b.newContext({ locale: 'fr-FR', viewport: vp, permissions: ['camera'], /* (12 déc. soir) caméra EN DIRECT = ordinateur seulement : 390 se joue à la souris (fenêtre étroite) */ });
      await cspBanc(ctx5, `http://localhost:${PORT}`, 'studio course ' + vp.width);
      const rows5 = departRows(), journal5 = [];
      let lacher; const tenir = { attente: new Promise((ok) => { lacher = ok; }) };
      const pr = { appels: [], blanc: '', tenir };
      try {
        const { pg, errs } = await preparer(ctx5, rows5, ort, journal5, { session: true, photoroom: pr });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (course)');
        if (!ouvert) { lacher(); continue; }
        pr.blanc = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 30; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 30, 40); return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
        await choisirPaire(pg, '42');
        await pg.locator('[data-studio-ouvrir]').click();
        await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).catch(() => {});
        await pg.locator('[data-studio-declencher]').click();
        await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
        const id42 = await pg.locator('[data-studio-photo]').first().getAttribute('data-studio-photo').catch(() => null);
        const bouton = pg.locator('[data-studio-photoroom]').first();
        const vu = await bouton.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false);
        if (!vu) { dit(false, 'le bouton « Détourer avec Photoroom » est là (préalable)'); lacher(); continue; }
        await bouton.click();
        // ÉTAT observé : la requête est partie (et le banc la tient).
        for (let i = 0; i < 200 && !pr.appels.length; i++) await pg.waitForTimeout(25);
        await choisirPaire(pg, '43');
        await pg.waitForFunction(() => /N°43/.test(document.querySelector('[data-studio] span')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
        const sur43 = await pg.evaluate(() => /N°43/.test(document.querySelector('[data-studio] span')?.textContent || ''));
        lacher();
        // La réponse arrive : attendre qu'elle soit RANGÉE (avec la 42).
        for (let i = 0; i < 200; i++) { const l = rows5.get('studio_photos_42'); if (l && l.photos && l.photos[0] && l.photos[0].detourePar === 'photoroom') break; await pg.waitForTimeout(25); }
        await pg.waitForTimeout(400);
        const ecran = await pg.evaluate(() => ({ titre: document.querySelector('[data-studio] span')?.textContent || '', ids: [...document.querySelectorAll('[data-studio-photo]')].map((e) => e.getAttribute('data-studio-photo')), dl: [...document.querySelectorAll('[data-studio] a[download]')].map((a) => a.getAttribute('download')), msg: document.querySelector('[data-studio-msg]')?.textContent || '' }));
        const l42 = rows5.get('studio_photos_42'), l43 = rows5.get('studio_photos_43');
        dit(sur43 && /N°43/.test(ecran.titre), '(la N°43 est affichée pendant que Photoroom répond)', ecran.titre);
        dit(!ecran.ids.includes(id42) && !ecran.dl.some((n) => /^VRM-43-/.test(n)), 'l’écran de la N°43 ne montre PAS la photo de la N°42, ni un « Enregistrer » VRM-43', JSON.stringify(ecran).slice(0, 200));
        dit(!!(l42 && l42.photos && l42.photos[0] && l42.photos[0].detourePar === 'photoroom') && !l43, 'la détourée est rangée avec la N°42 ; rien sous la N°43', JSON.stringify({ p42: l42 && l42.photos && l42.photos[0] && l42.photos[0].detourePar, l43: !!l43 }));
        dit(/N°42/.test(ecran.msg), 'l’écran dit que la photo de la N°42 a été rangée avec SA paire', ecran.msg);
        dit(!errs.length, 'aucune erreur de page', errs[0]);
      } finally { await ctx5.close(); }
    }
    // (12 déc., studio-ouverture) Le studio en DEUX touchers, depuis n'importe quel onglet (ici Annonces) : 390 = grille → Photos,
    // 1512 = « Nouveau » de la barre latérale → Photos. Chaque toucher est compté ; le viseur doit être là, caméra prête.
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — le studio en deux touchers`);
      const ctx7 = await b.newContext({ locale: 'fr-FR', viewport: vp, permissions: ['camera'], ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      await cspBanc(ctx7, `http://localhost:${PORT}`, 'studio deux touchers ' + vp.width);
      try {
        const { pg, errs } = await preparer(ctx7, departRows(), ort, []);
        await pg.addInitScript(() => { try { const md = navigator.mediaDevices; if (md && md.getUserMedia) { const vrai = md.getUserMedia.bind(md); md.getUserMedia = (c) => { window.__gum = (window.__gum || 0) + 1; return vrai(c); }; } } catch (_) {} });
        await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
        await pg.getByText(/^Salomon XT-6 blanc taille 40( · \S+)?$/).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const touchers = [];
        const toucher = async (sel, nom) => { const el = pg.locator(sel).first(); if (!(await el.isVisible().catch(() => false))) { touchers.push(nom + ' absent'); return false; } await el.click({ timeout: 6000 }); touchers.push(nom); await pg.waitForTimeout(900); return true; };
        const entree = vp.width < 600 ? '[data-v4-grille-menu]' : '.n-laterale-plus[data-nav-plus]';
        if (await toucher(entree, vp.width < 600 ? 'grille' : 'Nouveau')) await toucher('[data-preparer-photos]:visible', 'Photos');
        const viseur = await pg.waitForSelector('[data-stu-viseur]', { timeout: 10000 }).then(() => true).catch(() => false);
        if (process.env.BANC_CAPTURES) await pg.screenshot({ path: path.join(process.env.BANC_CAPTURES, `studio-deux-touchers-${vp.width}.png`) }).catch(() => {});
        dit(viseur && touchers.length === 2 && !touchers.some((t) => / absent$/.test(t)), `le studio (viseur) s’ouvre en deux touchers (${vp.width < 600 ? 'Menu → Photos' : 'Nouveau → Photos'})`, touchers.join(' → '));
        if (vp.width < 600) {
          // (12 déc. soir — Julien, iPhone : la pastille rouge) au téléphone, le viseur = l'appareil photo DU TÉLÉPHONE, jamais de flux.
          await pg.waitForTimeout(1200);
          const v = viseur ? await pg.evaluate(() => { const x = document.querySelector('[data-stu-viseur]'); const i = x && x.querySelector('[data-stu-declencheur] input[type="file"]');
            return { mode: x && x.getAttribute('data-stu-mode'), video: !!(x && x.querySelector('video')), capture: i ? i.getAttribute('capture') : null, gum: window.__gum || 0 }; }) : null;
          dit(!!v && v.mode === 'natif' && !v.video && v.capture === 'environment' && v.gum === 0, 'au téléphone : l’appareil photo du téléphone (input capture), getUserMedia jamais appelé', JSON.stringify(v));
        } else {
          const prete = viseur && await pg.waitForFunction(() => { const v = document.querySelector('[data-stu-viseur] video'); return !!v && v.videoWidth > 0; }, null, { timeout: 10000 }).then(() => true).catch(() => false);
          dit(prete, 'son viseur reçoit l’image de la (fausse) caméra');
        }
        dit(!errs.length, 'aucune erreur de page', errs[0]);
      } finally { await ctx7.close(); }
    }
    // (revue) Une clé connue sans formule API : pas de bouton, la raison dite.
    {
      console.log('── 390 px — clé Photoroom « sans formule API »');
      const ctx6 = await b.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 }, permissions: ['camera'] });   // (12 déc. soir) le direct : ordinateur seulement
      await cspBanc(ctx6, `http://localhost:${PORT}`, 'studio sans forfait');
      const rows6 = departRows(), journal6 = [];
      const pr = { appels: [], blanc: '', verif: 'sans-forfait' };
      try {
        const { pg, errs } = await preparer(ctx6, rows6, ort, journal6, { session: true, photoroom: pr });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (sans formule API)');
        if (ouvert) {
          await choisirPaire(pg, '42');
          await pg.locator('[data-studio-ouvrir]').click();
          await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).catch(() => {});
          await pg.locator('[data-studio-declencher]').click();
          await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(800);
          dit(await pg.locator('[data-studio-photoroom]').count() === 0, 'clé « sans formule API » : PAS de bouton « Détourer avec Photoroom » (il reviendrait en 402)');
          const r = await pg.locator('[data-studio-photoroom-indispo]').innerText().catch(() => '');
          dit(/formule API/.test(r) && await pg.locator('[data-studio-photoroom-indispo]').count() === 1, 'la raison est dite, UNE fois', r);
          dit(await pg.locator('[data-studio-detourer]').count() > 0, 'le détourage local reste proposé');
          dit(!journal6.some(estPayant), 'aucune requête payante');
          dit(!errs.length, 'aucune erreur de page', errs[0]);
        }
      } finally { await ctx6.close(); }
    }
    // (12 déc. soir — Julien, sur son iPhone : « Toujours le même pb de merde », la pastille ROUGE de la caméra en direct) Un
    // iPhone (agent Safari, tactile, caméra AUTORISÉE) : « Ouvrir la caméra » ouvre l'appareil photo DU TÉLÉPHONE (le sélecteur
    // de fichier, `capture="environment"`), getUserMedia n'est JAMAIS appelé, la photo est rangée pour SA paire.
    {
      console.log('── 390 px — iPhone : l’appareil photo du téléphone');
      const ctx8 = await b.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 }, permissions: ['camera'], isMobile: true, hasTouch: true,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
      await cspBanc(ctx8, `http://localhost:${PORT}`, 'studio iphone');
      const rows8 = departRows();
      try {
        const { pg, errs } = await preparer(ctx8, rows8, ort, []);
        await pg.addInitScript(() => { try { const md = navigator.mediaDevices; if (md && md.getUserMedia) { const vrai = md.getUserMedia.bind(md); md.getUserMedia = (c) => { window.__gum = (window.__gum || 0) + 1; return vrai(c); }; } } catch (_) {} });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (iPhone)');
        if (ouvert) {
          await choisirPaire(pg, '42');
          const choix = pg.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null);
          await pg.locator('[data-studio-ouvrir]').click();
          const fc = await choix;
          const e = await pg.evaluate(() => ({ gum: window.__gum || 0, video: !!document.querySelector('[data-studio-video]') }));
          dit(!!fc && e.gum === 0 && !e.video, 'iPhone : « Ouvrir la caméra » ouvre l’appareil photo du téléphone, getUserMedia jamais appelé', JSON.stringify({ chooser: !!fc, ...e }));
          const cap = fc ? await fc.element().getAttribute('capture').catch(() => null) : null;
          dit(cap === 'environment', 'iPhone : le champ porte capture="environment"', cap);
          if (fc) await fc.setFiles(path.join(__dirname, '..', '..', 'public', 'icon-512.png'));
          await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
          const l = rows8.get('studio_photos_42');
          dit(!!l && l.photos && l.photos.length >= 1 && l.photos[l.photos.length - 1].cadre === 'fichier', 'iPhone : la photo est rangée pour SA paire (studio_photos_42)', l ? JSON.stringify(l.photos.map((x) => x.cadre)) : '(aucune)');
          dit(!errs.length, 'aucune erreur de page (iPhone)', errs[0]);
        }
      } finally { await ctx8.close(); }
    }
    // Lecture KO, écriture OK (le cas qui détruit, §5) : la ligne de la paire
    // ne se lit pas ⇒ on ne range RIEN (sinon elle repartirait avec la seule
    // photo du moment) — et l'écran le dit.
    console.log('── 390 px — la ligne de la paire ne se lit pas (522)');
    const ctx3 = await b.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 }, permissions: ['camera'] });   // (12 déc. soir) le direct : ordinateur seulement
    await cspBanc(ctx3, `http://localhost:${PORT}`, 'studio 522');
    const rows3 = departRows(); rows3.set('studio_photos_42', { numero: '42', photos: [{ id: 'ancienne', img: 'data:image/jpeg;base64,AAAA' }] });
    try {
      const { pg } = await preparer(ctx3, rows3, ort, [], { studioKO: true });
      if (await ouvrirStudio(pg)) {
        await choisirPaire(pg, '42');
        const passu = await pg.waitForSelector('[data-studio-passu]', { timeout: 6000 }).then(() => true).catch(() => false);
        dit(passu, 'lecture ratée ⇒ « je ne sais pas encore », jamais « aucune photo »');
        await pg.locator('[data-studio-ouvrir]').click();
        await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).catch(() => {});
        await pg.locator('[data-studio-declencher]').click();
        await pg.waitForTimeout(1500);
        const l = rows3.get('studio_photos_42');
        dit(l && l.photos.length === 1 && l.photos[0].id === 'ancienne', 'lecture ratée ⇒ rien n’est écrit, la photo déjà rangée reste', JSON.stringify(l && l.photos.map((x) => x.id)));
        const m = await pg.locator('[data-studio-msg]').innerText().catch(() => '');
        dit(/n.a pas répondu/.test(m) && /rien rangé/.test(m), 'et l’écran le dit', m);
      } else dit(false, 'le studio s’ouvre (lecture ratée)');
    } finally { await ctx3.close(); }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e).slice(0, 2500)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} échec(s)` : '\nTout est vert.');
  ko += bilanCsp();
  process.exit(ko ? 1 : 0);
})();
