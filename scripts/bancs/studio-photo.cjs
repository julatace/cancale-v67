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
//   6. (18 déc., sans-cle-detourage) PLUS AUCUN Photoroom : aucun bouton, aucune requête à /api/compte?mode=photoroom
//      ni à /api/ai?mode=detourage, rien vers un service tiers ; le détourage LOCAL pose l'article sur SON fond
//      (réglage `vrm_studio_detourage`), en JPEG, original gardé ; « Garder les originales » le dit à l'extension
//      (`detoureChoisi: false`), rien n'est effacé ;
//   7. CHANGER DE PAIRE pendant un détourage local : le modèle (tenu par le banc jusqu'à ce que la N°43 soit
//      affichée — un ÉTAT observé, jamais un délai) finit, la détourée est rangée avec la N°42, l'écran de la N°43
//      ne montre NI la photo de la 42, NI un « Enregistrer » nommé VRM-43 ;
//   8. (18 déc.) LE TUTO : la 1re fois (réglage jamais vu), il s'ouvre seul ; chaque étape a UN titre (≤ 8 mots),
//      le reste sous « Pourquoi ? » ; « Passer » mène au choix ; pas de « Suivant » sans choix ; « Oui » ⇒ l'écran du
//      fond (couleurs prêtes, couleur libre, SON image importée et réduite ici, ombre), aperçu en direct ; le choix
//      est RANGÉ (`vrm_studio_detourage`), rien ne sort vers un tiers ; « Revoir le tuto » et « Changer » le rouvrent.
//   9. (12 déc., studio-ouverture) LE STUDIO EN DEUX TOUCHERS : au téléphone (390), Menu (grille) → « Photos » ouvre le
//      viseur du studio (`[data-stu-viseur]`, src/atelier/Studio.jsx) ; à l'ordinateur, « Nouveau » → « Photos ». Rouge sur
//      le code d'avant : la tuile « Photos » du Menu ouvrait la feuille « Préparer mes photos », et le « + » n'est plus dans
//      la tête des onglets v4 au téléphone — le studio n'avait aucune entrée à 390.
//      (30 déc.) Depuis le 23 déc., « Photos » ouvre le STUDIO, et le viseur s'ouvre sur SON geste « Prendre des photos » ;
//      au téléphone, la grille est celle d'Aujourd'hui (Annonces vit dans l'espace Vinted depuis le 24 déc.).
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
// Une session INVENTÉE.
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
// (18 déc.) Le réglage de détourage, tuto déjà vu : « oui », sur l'ardoise (une couleur qu'on reconnaît dans l'image rendue).
const REGLAGE_VU = { choix: 'oui', fond: { type: 'couleur', couleur: '#3D4B5B' }, image: null, ombre: true, tutoVu: '2026-12-01T10:00:00.000Z', rev: 1 };
const departRows = (o = {}) => new Map([
  ...(o.sansReglage ? [] : [['vrm_studio_detourage', REGLAGE_VU]]),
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
  pg.on('request', (q) => { let corps = ''; try { corps = q.postData() || ''; } catch (_) {} journal.push({ url: q.url(), m: q.method(), t: Date.now(), corps }); });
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
    if (u.pathname === '/api/compte' && mode === 'photoroom') opts.journalInterdit && opts.journalInterdit.push(q.url());
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' });
  });
  if (opts.tenirModele) await pg.route('**/modeles/u2netp.onnx', async (r) => { const t = opts.tenirModele; t.appels++; await t.attente; return r.continue(); });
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
  // (30 déc.) Au téléphone, la fiche s'ouvre par le bouton qui COUVRE la rangée (`n-ar-ouvrir`, nommé par le titre : la plaque N°
  // qui se touche vit à côté, 4891f08299) : un doigt posé sur le titre touche CE bouton. Playwright refusait le clic sur le texte
  // (« <button class="n-ar-ouvrir"> intercepts pointer events ») et la fiche ne s'ouvrait jamais. Le banc touche le bouton que le
  // titre nomme ; sans lui (ordinateur), le titre.
  const idTitre = await rangee.getAttribute('id').catch(() => null);
  const ouvrir = idTitre ? pg.locator(`button[aria-labelledby~="${idTitre}"]`).first() : null;
  await ((ouvrir && await ouvrir.count()) ? ouvrir : rangee).click({ timeout: 6000 }).catch(() => {});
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

// Payant ou tiers : Photoroom et consorts, le mode `detourage` de /api/ai (retiré le 18 déc.), et tout
// POST à /api/ai (l'IA facturée). Le GET nu de /api/ai ne fait que demander si
// l'IA est branchée (gratuit) : l'app le fait déjà au chargement, hors studio.
const PAYANT_HOTE = /photoroom|remove\.bg|clipdrop|anthropic|openai|replicate\.com/i;
const hoteDe = (u) => { try { return new URL(u).hostname; } catch (_) { return ''; } };
const estPayant = (r) => PAYANT_HOTE.test(hoteDe(r.url)) || /\/api\/detourage|\/api\/ai\?[^#]*mode=detourage|\/api\/compte\?[^#]*mode=photoroom/.test(r.url) || (/\/api\/ai(\?|$)/.test(r.url) && r.m !== 'GET');

const CAPT = process.env.BANC_CAPTURES || '';
const capture = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }).catch(() => {}); };
// Part des pixels proches d'une couleur (le fond choisi) dans une image rangée.
const partCouleur = (pg, url, rgb) => pg.evaluate(async ([src, c]) => {
  const im = new Image(); await new Promise((ok, ko) => { im.onload = ok; im.onerror = ko; im.src = src; });
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height).data;
  let pres = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) < 36) pres++;
  return { w: cv.width, h: cv.height, fond: pres / (d.length / 4) };
}, [url, rgb]).catch((e) => ({ erreur: String(e) }));
const mots = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

(async () => {
  try { await new Promise((ok, ko) => { srv.once('error', ko); srv.listen(PORT, ok); }); }
  catch (e) { console.log(`KO  le port ${PORT} est pris (${e.code}) — relance le banc seul`); process.exit(1); }
  let ort;
  try { ort = dossierOrt(); } catch (e) { console.log('KO  moteur onnxruntime-web introuvable (BANC_ORT_DIR ?) — ' + e.message); srv.close(); process.exit(1); }
  let b;
  const ctxDe = (vp, o = {}) => b.newContext({ locale: 'fr-FR', viewport: vp, colorScheme: 'dark', ...(o.sansSw ? { serviceWorkers: 'block' } : {}), ...(o.camera === false ? {} : { permissions: ['camera'] }), ...(vp.width < 600 && !o.souris ? { isMobile: true, hasTouch: true } : {}) });
  // (12 déc. soir, studio-qualite) la caméra EN DIRECT = ordinateur seulement (src/atelier/camera.js) : à 390, le direct se joue à la souris (`souris`).
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium',
      args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });

    // ── 8. LE TUTO, la première fois (aucun réglage rangé) ─────────────────────────────────────────────
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — le tuto la première fois, le choix, le fond`);
      const ctx = await ctxDe(vp);
      await cspBanc(ctx, `http://localhost:${PORT}`, 'studio tuto ' + vp.width);
      const rows = departRows({ sansReglage: true }), journal = [], interdits = [];
      try {
        const { pg, errs } = await preparer(ctx, rows, ort, journal, { journalInterdit: interdits });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (tuto jamais vu)');
        if (!ouvert) continue;
        await choisirPaire(pg, '42');
        const tuto = await pg.waitForSelector('[data-tuto="fond"]', { timeout: 8000 }).then(() => true).catch(() => false);
        dit(tuto, 'la 1re fois, le tuto s’ouvre SEUL sur l’article (étape « fond »)');
        dit(await pg.locator('[data-studio-ouvrir]').count() === 0, 'pendant le tuto, rien d’autre du studio n’est à toucher');
        const vus = [];
        for (const etape of ['fond', 'lumiere', 'cadre', 'angles', 'defauts']) {
          const la = await pg.waitForSelector(`[data-tuto="${etape}"]`, { timeout: 5000 }).then(() => true).catch(() => false);
          const t = await pg.locator('[data-tuto-titre]').innerText().catch(() => '');
          const pq = await pg.locator(`[data-tuto-pourquoi="${etape}"]`).count();
          vus.push({ etape, la, t, n: mots(t), pq });
          if (vp.width < 600) await capture(pg, `tuto-${vus.length}-${etape}-390`);
          if (etape === 'angles') {
            const avant = await pg.locator('[data-tuto-angles]').getAttribute('data-tuto-angles').catch(() => '');
            await pg.locator('[data-tuto-famille="sacs"]').click().catch(() => {});
            const sacs = await pg.evaluate(() => [...document.querySelectorAll('[data-tuto-angle]')].map((e) => e.getAttribute('data-tuto-angle')));
            dit(avant === 'chaussures' || avant === 'vetements' || avant === 'sacs' || avant === 'bijoux' || avant === 'accessoires', 'les angles suivent la famille devinée du titre', avant);
            dit(sacs.includes('dessous') && sacs.includes('interieur') && sacs.includes('serie'), 'sac : dessous, intérieur, n° de série parmi les angles', sacs.join(','));
            if (vp.width < 600) await capture(pg, `tuto-${vus.length}-angles-sacs-390`);
          }
          await pg.locator('[data-tuto-suivant]').click();
        }
        dit(vus.every((v) => v.la && v.n > 0 && v.n <= 8 && v.pq === 1), 'cinq étapes, UN titre de 8 mots au plus chacune, le reste sous « Pourquoi ? »', JSON.stringify(vus.map((v) => [v.etape, v.n])));
        // Le choix : pas de « Suivant » sans choix.
        await pg.waitForSelector('[data-tuto="choix"]', { timeout: 5000 }).catch(() => {});
        const bloque = await pg.locator('[data-tuto-suivant]').evaluate((e) => e.disabled || e.getAttribute('aria-disabled') === 'true').catch(() => null);
        dit(bloque === true, 'au choix : « Suivant » éteint tant que rien n’est choisi', String(bloque));
        if (vp.width < 600) await capture(pg, 'tuto-6-choix-390');
        await pg.locator('[data-tuto-choix="oui"]').click();
        if (vp.width < 600) await capture(pg, 'tuto-7-choix-oui-390');
        await pg.locator('[data-tuto-suivant]').click();
        const fond2 = await pg.waitForSelector('[data-tuto="fondChoix"]', { timeout: 5000 }).then(() => true).catch(() => false);
        dit(fond2, '« Oui » ⇒ l’écran du fond');
        const apercu = () => pg.locator('[data-tuto-apercu]').getAttribute('data-tuto-apercu').catch(() => '');
        dit(String(await apercu()).toUpperCase() === '#FFFFFF', 'aperçu en direct : blanc par défaut', await apercu());
        if (vp.width < 600) await capture(pg, 'fond-1-blanc-390');
        await pg.locator('[data-tuto-fond="perle"]').click();
        dit(String(await apercu()).toUpperCase() === '#DADCE0', 'une couleur prête change l’aperçu', await apercu());
        await pg.locator('[data-tuto-fond="libre"] input[type=color]').evaluate((e) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, '#7a2e3b'); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); });
        await pg.waitForTimeout(200);
        dit(String(await apercu()).toUpperCase() === '#7A2E3B', 'la couleur LIBRE change l’aperçu', await apercu());
        if (vp.width < 600) await capture(pg, 'fond-2-couleur-libre-390');
        const avantImport = journal.length;
        await pg.locator('[data-tuto-fond-fichier]').setInputFiles(path.join(__dirname, '..', '..', 'public', 'icon-512.png'));
        const img = await pg.waitForSelector('[data-tuto-fond="image"]', { timeout: 6000 }).then(() => true).catch(() => false);
        dit(img && (await apercu()) === 'image', 'SON image importée devient le fond, aperçu compris', await apercu());
        // Rien n'est ÉCRIT nulle part et aucun hôte hors de VRM n'est contacté (les lectures de fond de l'app vers sa base restent permises).
        // (19 déc.) La veille eBay en direct (allumée par défaut le 18 déc.) interroge SA route `/api/ebay` à son heure : un appel de
        // fond qui ne porte aucune image. Il est mis à part seulement s'il ne contient RIEN de l'image (ni `data:image`, ni base64, ni
        // un corps de plus de 4 Ko) ; toute autre requête, et toute requête qui porterait l'image, reste rouge.
        const fondEbay = (r) => r.m === 'POST' && /^https?:\/\/(localhost|127\.)[^/]*\/api\/ebay(\?|$)/.test(r.url) && !/data:image|base64|iVBORw0KGgo/i.test(r.corps || '') && String(r.corps || '').length < 4096;
        // (22 déc.) Le lot ANONYME des mesures d'usage (src/mesuresCollecte.js, une fois par minute, des comptes dans des cases
        // fermées) part vers SA route : ni image ni base64, court — comme la veille eBay, il ne porte rien de la photo.
        const lotMesures = (r) => r.m === 'POST' && /^https?:\/\/(localhost|127\.)[^/]*\/api\/compte\?mode=mesures(&|$)/.test(r.url) && !/data:image|base64|iVBORw0KGgo|blob:/i.test(r.corps || '') && String(r.corps || '').length < 4096;
        const sortis = journal.slice(avantImport).filter((r) => (r.m !== 'GET' || !/^https?:\/\/(localhost|127\.|[a-z0-9]+\.supabase\.co\/)/.test(r.url)) && !fondEbay(r) && !lotMesures(r));
        dit(sortis.length === 0, 'l’image importée ne part NULLE PART pendant l’aperçu', sortis.map((r) => r.m + ' ' + r.url).slice(0, 3).join(' '));
        const ombre0 = await pg.locator('[data-tuto-ombre]').getAttribute('data-tuto-ombre');
        await pg.locator('[data-tuto-ombre]').click();
        const ombre1 = await pg.locator('[data-tuto-ombre]').getAttribute('data-tuto-ombre');
        dit(ombre0 === '1' && ombre1 === '0', 'l’ombre douce se coupe d’un toucher', ombre0 + '→' + ombre1);
        if (vp.width < 600) await capture(pg, 'fond-3-image-sans-ombre-390');
        // Retour toujours possible : un pas en arrière garde le choix.
        await pg.locator('[data-tuto-retour]').click();
        const garde = await pg.locator('[data-tuto-choix="oui"]').getAttribute('aria-checked').catch(() => '');
        dit(garde === 'true', '« Retour » revient au choix, le choix gardé', garde);
        await pg.locator('[data-tuto-suivant]').click();
        await pg.waitForSelector('[data-tuto="fondChoix"]', { timeout: 5000 }).catch(() => {});
        await pg.locator('[data-tuto-suivant="fin"]').click();
        await pg.waitForSelector('[data-studio-reglage="oui"]', { timeout: 8000 }).catch(() => {});
        const reg = rows.get('vrm_studio_detourage');
        dit(!!reg && reg.choix === 'oui' && reg.fond && reg.fond.type === 'image' && /^data:image\/jpeg/.test(reg.image || '') && reg.ombre === false && !!reg.tutoVu,
          'le choix est RANGÉ (oui, SON image en JPEG, sans ombre, tuto vu)', reg ? JSON.stringify({ c: reg.choix, f: reg.fond, o: reg.ombre, v: !!reg.tutoVu, i: (reg.image || '').slice(0, 20) }) : '(rien)');
        if (reg && reg.image) { const im = await lireImage(pg, reg.image); dit(Math.max(im.w, im.h) <= 1600 && im.w > 0, 'l’image du fond est réduite dans le navigateur (1600 px au plus)', `${im.w}×${im.h}`); }
        dit(await pg.locator('[data-tuto]').count() === 0 && await pg.locator('[data-studio-reglage="oui"]').count() === 1, 'le tuto fermé, le studio dit le choix en une ligne');
        if (vp.width < 600) await capture(pg, 'studio-apres-tuto-390');
        // « Revoir le tuto » rouvre le début ; « Changer » ouvre directement le choix.
        await pg.locator('[data-studio-revoir-tuto]').click();
        dit(await pg.waitForSelector('[data-tuto="fond"]', { timeout: 4000 }).then(() => true).catch(() => false), '« Revoir le tuto » le rouvre au début');
        await pg.locator('[data-tuto-retour]').click();
        await pg.waitForTimeout(300);
        await pg.locator('[data-studio-changer-reglage]').click();
        dit(await pg.waitForSelector('[data-tuto="choix"]', { timeout: 4000 }).then(() => true).catch(() => false), '« Changer » ouvre directement le choix');
        await pg.locator('[data-tuto-choix="non"]').click();
        await pg.locator('[data-tuto-suivant="fin"]').click();
        await pg.waitForSelector('[data-studio-reglage="non"]', { timeout: 8000 }).catch(() => {});
        const reg2 = rows.get('vrm_studio_detourage');
        dit(!!reg2 && reg2.choix === 'non' && reg2.image && reg2.fond.type === 'image', '« Non » est rangé, SON fond gardé pour plus tard', reg2 ? reg2.choix : '(rien)');
        dit(await pg.locator('[data-studio-detourer-toutes]').count() === 0, '« Non » : pas de « Détourer les N photos »');
        dit(!journal.some((r) => /u2netp|onnxruntime/.test(r.url)), 'le tuto ne charge rien du moteur de détourage');
        dit(!journal.some(estPayant) && !interdits.length, 'aucune requête payante ni à une route Photoroom', interdits.join(' '));
        dit(!errs.length, 'aucune erreur de page', errs[0]);
        const sw = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        dit(sw[0] <= sw[1] + 1, 'aucun débordement horizontal', sw.join(' > '));
      } finally { await ctx.close(); }
    }

    // ── 1-6. Caméra accordée, détourage local sur SON fond ─────────────────────────────────────────────
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — caméra accordée`);
      const ctx = await ctxDe(vp, { souris: true });
      await cspBanc(ctx, `http://localhost:${PORT}`, 'studio ' + vp.width);
      const rows = departRows(), journal = [], interdits = [];
      try {
        const { pg, errs } = await preparer(ctx, rows, ort, journal, { journalInterdit: interdits });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre depuis Annonces → la fiche N°42 → Photos');
        if (ouvert) { await pg.waitForTimeout(1200); dit(await pg.locator('[data-atelier]').count() === 0, 'aucun « Écran d’atelier » ne s’ouvre par-dessus le studio'); }
        if (!ouvert) { await capture(pg, `studio-ko-${vp.width}`); continue; }
        const avantClic = journal.length;
        dit(!journal.some((r) => /u2netp|onnxruntime/.test(r.url)), 'rien du moteur de détourage n’est chargé à l’ouverture (ni modèle, ni CDN)');
        await choisirPaire(pg, '42');
        dit(await pg.locator('[data-tuto]').count() === 0, 'tuto déjà vu : il ne s’ouvre plus tout seul');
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
        const texte = await pg.evaluate(() => document.querySelector('[data-studio]').innerText);
        dit(!/photoroom/i.test(texte) && await pg.locator('[data-studio-photoroom]').count() === 0, 'aucun bouton ni mot « Photoroom » dans le studio');
        // Détourage local : TOUTES les photos de l'article, un toucher, sur SON fond (ardoise).
        console.log(`── ${vp.width} px — détourage local sur son fond`);
        const tout = pg.locator('[data-studio-detourer-toutes]');
        dit(await tout.count() === 1, '« Oui » rangé : « Détourer les N photos » est là');
        await tout.click();
        const det = await pg.waitForSelector('[data-studio-detoure="choisie"]', { timeout: 180000 }).then(() => true).catch(() => false);
        const msg2 = await pg.locator('[data-studio-msg]').innerText().catch(() => '');
        dit(det, 'la photo détourée apparaît à côté de l’originale', det ? '' : msg2);
        const l2 = rows.get('studio_photos_42');
        const ph = l2 && l2.photos && l2.photos[0];
        dit(!!(ph && ph.img && ph.detoure && ph.detoureChoisi === true), 'la détourée est RANGÉE avec la paire, choisie, l’originale gardée');
        if (ph && ph.detoure) {
          const im = await partCouleur(pg, ph.detoure, [0x3D, 0x4B, 0x5B]);
          dit(/^data:image\/jpeg/.test(ph.detoure) && Math.abs(im.w / im.h - 0.75) < 0.01 && im.fond > 0.05 && im.fond < 0.97,
            'l’article est posé sur SON fond (ardoise) : un JPEG 3:4 où l’on voit le fond ET l’article', `fond ${(im.fond * 100).toFixed(1)} % · ${im.w}×${im.h}`);
          dit(ph.detoureFond && ph.detoureFond.couleur === '#3D4B5B' && ph.detoureFond.ombre === true && ph.detoureModele === 'rapide', 'la fiche dit le fond, l’ombre et le modèle', JSON.stringify({ f: ph.detoureFond, m: ph.detoureModele }));
        }
        { const n = await explicationsIci(pg); dit(n === 1, 'l’explication « sans envoi » n’est écrite qu’UNE fois à l’écran', String(n)); }
        await capture(pg, `studio-detoure-${vp.width}`);
        // Garder les originales : rien n'est effacé, l'extension le lit.
        await pg.locator('[data-studio-version="originales"]').click();
        await pg.waitForSelector('[data-studio-detoure="pas-choisie"]', { timeout: 6000 }).catch(() => {});
        const l3 = rows.get('studio_photos_42'); const p3 = l3 && l3.photos && l3.photos[0];
        dit(!!(p3 && p3.detoure && p3.detoureChoisi === false && p3.img), '« Garder les originales » : la détourée reste, marquée non choisie', p3 ? String(p3.detoureChoisi) : '(rien)');
        const payants = journal.filter(estPayant).map((r) => r.m + ' ' + r.url);
        dit(payants.length === 0 && !interdits.length, 'aucune requête vers un service payant ni une route Photoroom', payants.concat(interdits).slice(0, 3).join(' '));
        const externes = [...new Set(journal.slice(avantClic).map((r) => { try { return new URL(r.url).host; } catch (_) { return ''; } }))]
          .filter((h) => h && !/^localhost|^127\./.test(h) && !/supabase\.co$/.test(h));
        dit(externes.every((h) => h === 'cdn.jsdelivr.net'), 'le seul hôte extérieur contacté est le CDN du moteur (cdn.jsdelivr.net)', externes.join(', '));
        dit(journal.some((r) => /\/modeles\/u2netp\.onnx/.test(r.url)), 'le modèle vient de VRM lui-même (/modeles/u2netp.onnx)');
        dit(!errs.length, 'aucune erreur de page', errs[0]);
        const sw = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        dit(sw[0] <= sw[1] + 1, 'aucun débordement horizontal', sw.join(' > '));
        { const t = await teteVisible(pg); dit(t.ok, 'après le détourage : le titre et le ✕ de la feuille sont toujours visibles', JSON.stringify(t)); }
      } finally { await ctx.close(); }

      console.log(`── ${vp.width} px — caméra REFUSÉE`);
      const ctx2 = await ctxDe(vp, { camera: false, souris: true });
      await cspBanc(ctx2, `http://localhost:${PORT}`, 'studio refusé ' + vp.width);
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

    // ── 7. Changer de paire PENDANT un détourage local (le modèle tenu par le banc) ─────────────────────
    {
      const vp = { width: 390, height: 844 };
      console.log('── 390 px — changer de paire pendant un détourage');
      const ctx5 = await ctxDe(vp, { sansSw: true, souris: true });   // le service worker servirait le modèle sans passer par la route du banc
      await cspBanc(ctx5, `http://localhost:${PORT}`, 'studio course');
      const rows5 = departRows(), journal5 = [];
      let lacher; const tenir = { appels: 0, attente: new Promise((ok) => { lacher = ok; }) };
      try {
        const { pg, errs } = await preparer(ctx5, rows5, ort, journal5, { tenirModele: tenir });
        const ouvert = await ouvrirStudio(pg);
        dit(ouvert, 'le studio s’ouvre (course)');
        if (ouvert) {
          await choisirPaire(pg, '42');
          await pg.locator('[data-studio-ouvrir]').click();
          await pg.waitForFunction(() => { const v = document.querySelector('[data-studio-video]'); return v && v.videoWidth > 0; }, null, { timeout: 10000 }).catch(() => {});
          await pg.locator('[data-studio-declencher]').click();
          await pg.waitForSelector('[data-studio-photo]', { timeout: 8000 }).catch(() => {});
          const id42 = await pg.locator('[data-studio-photo]').first().getAttribute('data-studio-photo').catch(() => null);
          await pg.locator('[data-studio-detourer-toutes]').click();
          for (let i = 0; i < 1200 && !tenir.appels; i++) await pg.waitForTimeout(50);   // ÉTAT : le modèle est demandé (et tenu)
          await choisirPaire(pg, '43');
          await pg.waitForFunction(() => /N°43/.test(document.querySelector('[data-studio] span')?.textContent || ''), null, { timeout: 5000 }).catch(() => {});
          const sur43 = await pg.evaluate(() => /N°43/.test(document.querySelector('[data-studio] span')?.textContent || ''));
          lacher();
          for (let i = 0; i < 1800; i++) { const l = rows5.get('studio_photos_42'); if (l && l.photos && l.photos[0] && l.photos[0].detoure) break; await pg.waitForTimeout(100); }
          await pg.waitForTimeout(400);
          const ecran = await pg.evaluate(() => ({ titre: document.querySelector('[data-studio] span')?.textContent || '', ids: [...document.querySelectorAll('[data-studio-photo]')].map((e) => e.getAttribute('data-studio-photo')), dl: [...document.querySelectorAll('[data-studio] a[download]')].map((a) => a.getAttribute('download')), msg: document.querySelector('[data-studio-msg]')?.textContent || '' }));
          const l42 = rows5.get('studio_photos_42'), l43 = rows5.get('studio_photos_43');
          dit(tenir.appels > 0 && sur43 && /N°43/.test(ecran.titre), '(la N°43 est affichée pendant que le modèle charge)', ecran.titre);
          dit(!ecran.ids.includes(id42) && !ecran.dl.some((n) => /^VRM-43-/.test(n)), 'l’écran de la N°43 ne montre PAS la photo de la N°42, ni un « Enregistrer » VRM-43', JSON.stringify(ecran).slice(0, 200));
          dit(!!(l42 && l42.photos && l42.photos[0] && l42.photos[0].detoure) && !l43, 'la détourée est rangée avec la N°42 ; rien sous la N°43', JSON.stringify({ d42: !!(l42 && l42.photos && l42.photos[0] && l42.photos[0].detoure), l43: !!l43 }));
          dit(/N°42/.test(ecran.msg), 'l’écran dit que la photo de la N°42 a été rangée avec SA paire', ecran.msg);
          dit(!errs.length, 'aucune erreur de page', errs[0]);
        } else lacher();
      } finally { await ctx5.close(); }
    }

    // ── 9. Le studio en DEUX touchers ───────────────────────────────────────────────────────────────────
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px — le studio en deux touchers`);
      const ctx7 = await ctxDe(vp);
      await cspBanc(ctx7, `http://localhost:${PORT}`, 'studio deux touchers ' + vp.width);
      try {
        const { pg, errs } = await preparer(ctx7, departRows(), ort, []);
        await pg.addInitScript(() => { try { const md = navigator.mediaDevices; if (md && md.getUserMedia) { const vrai = md.getUserMedia.bind(md); md.getUserMedia = (c) => { window.__gum = (window.__gum || 0) + 1; return vrai(c); }; } } catch (_) {} });
        // (30 déc.) Deux décisions depuis le 12 déc. : (a) le 23 déc. (Julien : « Studio n'apparaît que quand je fais Annuler ») « Photos »
        // ouvre le STUDIO (`data-atv-ecran="photos"`), jamais l'appareil photo tout seul : il s'ouvre sur SON geste « Prendre des
        // photos » (`data-stu-geste="prendre"`, src/App.jsx `actionsNouveau`, src/atelier/Atelier.jsx) ; (b) le 24 déc., Annonces vit
        // dans l'espace Vinted au téléphone, sans rond grille (la grille reste sur les onglets hors espace : Aujourd'hui). Le banc
        // touche donc, au téléphone, la grille d'Aujourd'hui. Toujours DEUX touchers jusqu'au studio, puis le sien jusqu'au viseur.
        const entree = vp.width < 600 ? '[data-v4-grille-menu]' : '.n-laterale-plus[data-nav-plus]';
        await pg.goto(`http://localhost:${PORT}/?tab=${vp.width < 600 ? 'journee' : 'annonces'}`, { waitUntil: 'domcontentloaded' });
        await pg.locator(entree).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const touchers = [];
        const toucher = async (sel, nom) => { const el = pg.locator(sel).first(); if (!(await el.isVisible().catch(() => false))) { touchers.push(nom + ' absent'); return false; } await el.click({ timeout: 6000 }); touchers.push(nom); await pg.waitForTimeout(900); return true; };
        if (await toucher(entree, vp.width < 600 ? 'grille' : 'Nouveau')) await toucher('[data-preparer-photos]:visible', 'Photos');
        const studio = await pg.waitForSelector('[data-atv-ecran="photos"]', { timeout: 10000 }).then(() => true).catch(() => false);
        dit(studio && touchers.length === 2 && !touchers.some((t) => / absent$/.test(t)), `le studio s’ouvre en deux touchers (${vp.width < 600 ? 'Menu → Photos' : 'Nouveau → Photos'})`, touchers.join(' → '));
        const prendre = pg.locator('[data-stu-geste="prendre"]:visible').first();
        const geste = studio && await prendre.waitFor({ state: 'visible', timeout: 6000 }).then(() => true).catch(() => false);
        if (geste) { await prendre.click({ timeout: 6000 }); touchers.push('Prendre des photos'); }
        const viseur = geste && await pg.waitForSelector('[data-stu-viseur]', { timeout: 10000 }).then(() => true).catch(() => false);
        await capture(pg, `studio-deux-touchers-${vp.width}`);
        dit(viseur && touchers.length === 3 && !touchers.some((t) => / absent$/.test(t)), `puis SON geste « Prendre des photos » ouvre le viseur (${vp.width < 600 ? 'Menu → Photos → Prendre' : 'Nouveau → Photos → Prendre'})`, touchers.join(' → '));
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

    // Lecture KO, écriture OK (le cas qui détruit, §5) : la ligne de la paire ne se lit pas ⇒ on ne range RIEN.
    console.log('── 390 px — la ligne de la paire ne se lit pas (522)');
    const ctx3 = await ctxDe({ width: 390, height: 844 }, { souris: true });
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
