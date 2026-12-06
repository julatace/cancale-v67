require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS PLUS C+D » (29 nov., lot achats-plus) — src/achatsAVerifier.js, src/justificatifsAchat.js.
//  Données INVENTÉES : 50 achats au MÊME titre (novembre), 48 reçus Vinted reliés par LEUR n°, 1 reçu au même titre SANS n°,
//  1 achat remboursé ; deux achats livrés (suivi Vinted « delivered » il y a 10 h et 47 h), un livré il y a 3 jours.
//   J 390 clair / K 1512 sombre · Argent → Déclarer → « Pour mon comptable » (mois) : « 48 reçus sur 50 achats »,
//     le manque nommé, « PDF des justificatifs » ⇒ un PDF de 1 + 50 pages (téléchargement intercepté, relu par pdf-lib) ;
//   L 390 sombre / M 1512 clair · Achats : « À vérifier avant la date limite » = les DEUX livrés dont le délai court
//     (le plus proche d'abord), « Signaler un problème » = un lien vers la conversation Vinted de CET achat.
//  Lancer : BANC_DIST=<dist> BANC_PORT=4743 node scripts/bancs/achats-plus-cd.cjs ; SHOTS=<dossier> ; SCAN_LETTRES=JK…
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs'), http = require('http'), os = require('os');
let PW;
try { PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright')); }
catch (_) { PW = require('playwright'); }
const { lancer } = require('./_navigateur.cjs');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4743);
const SHOTS = process.env.SHOTS || '';
const LETTRES = process.env.SCAN_LETTRES || '';
const MS = Date.now(), J = 864e5, H = 3600e3;
const iso = (t) => new Date(t).toISOString();
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 240)); } };

// ── Les données (INVENTÉES) ──────────────────────────────────────────────────
const N = 50, TITRE = 'Nike Air Force 1 blanche';
const ICI = new Date(MS);
const YM = `${ICI.getFullYear()}-${String(ICI.getMonth() + 1).padStart(2, '0')}`;
// Les achats sont du MOIS COURANT (le 1er à 12 h + k minutes) ; la carte propose le dernier mois bouclé : le banc choisit le mois.
const debutMois = Date.UTC(ICI.getUTCFullYear(), ICI.getUTCMonth(), 1, 11, 0, 0);
const TX = (k) => String(18290000000 + k);
const url = (k) => `https://images1.vinted.net/t/b${k}/f800/x${k}.jpeg?s=x`;
const achat = (k, extra = {}) => ({ transaction_id: Number(TX(k)), conversation_id: 9000 + k, title: TITRE, size_title: '42', user_login: `vendeur_${k}`, price: { amount: '40.00', currency_code: 'EUR' },
  status: 'Transaction finalisée - L\'acheteur a validé la commande', transaction_user_status: 'completed', date: iso(Math.min(MS - H, debutMois + k * 60000)), photo: { url: url(k + 1) }, ...extra });
const ACHATS = [...Array.from({ length: N }, (_, k) => achat(k)),
  achat(60, { transaction_user_status: 'failed', status: 'Remboursement validé' }),
  achat(70, { status: 'Commande livrée ! ', transaction_user_status: 'needs_action', date: iso(MS - 3 * J) }),
  achat(71, { status: 'Commande livrée ! ', transaction_user_status: 'needs_action', date: iso(MS - 4 * J) }),
  achat(72, { status: 'Commande livrée ! ', transaction_user_status: 'needs_action', date: iso(MS - 6 * J) })];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const recu = (k, tx) => ({ id: `email_achat_r${k}`, data: { subject: 'Ton reçu pour la commande', article: TITRE, prix: '42,30', transaction: tx, account: 'compte_test', uid: '111', receivedAt: iso(MS - 2 * H), type: 'achat',
  texte: `Montant payé : 42,30 €\nArticle : 38,00 €\nProtection acheteurs : 2,80 €\nFrais de port : 1,50 €\nN° de transaction : ${tx}` } });
const LIGNES = [
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS), payload: { my_orders: ACHATS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(MS), payload: { my_orders: [] } } },
  ...Array.from({ length: 48 }, (_, k) => recu(k, TX(k))),
  { id: 'email_achat_sansnum', data: { subject: 'Ton reçu pour la commande', article: TITRE, prix: '42,30', transaction: '', receivedAt: iso(MS - 2 * H), type: 'achat', texte: 'Montant payé : 42,30 €' } },
  { id: 'harvest_111_suivi_' + TX(70), data: { tx: TX(70), suivi: '29112026', dernier: { code: 'delivered', at: iso(MS - 10 * H), t: 'Livré' }, etapes: [], capturedAt: iso(MS) } },
  { id: 'harvest_111_suivi_' + TX(71), data: { tx: TX(71), suivi: '29112027', dernier: { code: 'delivered', at: iso(MS - 47 * H), t: 'Livré' }, etapes: [], capturedAt: iso(MS) } },
  { id: 'harvest_111_suivi_' + TX(72), data: { tx: TX(72), suivi: '29112028', dernier: { code: 'delivered', at: iso(MS - 72 * H), t: 'Livré' }, etapes: [], capturedAt: iso(MS) } },
  { id: 'vrm_pro_facture', data: { nom: 'Boutique inventée', siret: '00000000000000' } },
];
const NUMS = {}, FICHES = {};
// ── Le serveur de l'app et de la base ────────────────────────────────────────
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const TEINTES = ['#dfe3e8', '#e8e1d8', '#dfe5dd', '#e6dcdc', '#e2dfe8', '#e8e4d6'];
const photoSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="${TEINTES[k % 6]}"/><path d="M60 250 C80 190 150 175 190 200 C230 222 285 205 330 232 C352 246 346 282 306 284 L84 284 C62 284 52 268 60 250 Z" fill="rgba(30,34,40,.62)"/><text x="200" y="120" font-size="90" text-anchor="middle" fill="rgba(0,0,0,.35)" font-family="sans-serif">${k}</text></svg>`;

async function ouvrir(b, vp, sombre, debut) {
  const ctx = await b.newContext({ acceptDownloads: true, viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.grantPermissions(['camera'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  pg.on('request', (q) => { const d = q.postData() || ''; if (/data:image|image\/(jpeg|png|webp)|\bblob:/i.test(d) || /multipart\/form-data/i.test(q.headers()['content-type'] || '')) envois.push(q.url()); });
  await pg.addInitScript(({ sombre: s, nums, fiches }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', JSON.stringify(s)); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_sale_overrides', JSON.stringify(nums));
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches));
        localStorage.setItem('vinted_used_numeros', JSON.stringify([...Object.values(fiches).map((f) => (/^\d+$/.test(f.numero) ? Number(f.numero) : f.numero))]));
        localStorage.setItem('vrm_numerotation', JSON.stringify({ archive: 'B', coupure: '2026-10-09T00:00:00Z' }));
        localStorage.removeItem('vrm_scan_rafale');
      }
    } catch (_) {}
    window.__pistes = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) { const g0 = md.getUserMedia.bind(md); md.getUserMedia = async (c) => { const st = await g0(c); window.__pistes.push(...st.getTracks()); return st; }; }
    // Le retour au toucher : chaque vibration demandée est notée (Chromium de bureau n'en fait rien).
    window.__vibre = []; try { navigator.vibrate = (m) => { window.__vibre.push(m); return true; }; } catch (_) {}
  }, { sombre: !!sombre, nums: NUMS, fiches: FICHES });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    const m = /images1\.vinted\.net\/t\/b(\d+)\//.exec(u);
    if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(Number(m[1])) });
    if (/api-adresse\.data\.gouv\.fr/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ features: [] }) });
    return ['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue();
  });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    if (route.request().method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MS), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)];
    const passe = (r) => filtres.every(([, k, non]) => (r.data[k] == null) === !non);
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${debut}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, envois };
}


async function scene(lettre, nom, vp, sombre, debut, fn) {
  if (LETTRES && !LETTRES.includes(lettre)) return;
  console.log(`\n— ${lettre} · ${nom}`);
  const b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const shot = async (pg, q) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-plus-${lettre}-${nom}-${q}.png`) }).catch(() => {}); };
  try {
    const o = await ouvrir(b, vp, sombre, debut);
    await essaie(`${lettre} ${nom}`, () => fn(o, shot));
    dit(o.errs.length === 0, `${lettre} : aucune erreur d’app`, o.errs.join(' | ').slice(0, 300));
    await o.ctx.close();
  } finally { await b.close(); }
}
const justif = async ({ pg }, shot, L) => {
  await pg.waitForSelector('[data-export-preparer]', { timeout: 40000 });
  await pg.click('[data-export-preparer]');
  await pg.waitForSelector('[data-export-choix]', { timeout: 20000 });
  await pg.selectOption('[data-export-choix]', YM).catch(() => {});
  const lu = await pg.waitForFunction(() => { const e = document.querySelector('[data-justificatifs-mois]'); return e && e.getAttribute('data-justificatifs-etat') === 'lu'; }, null, { timeout: 40000 }).then(() => true, () => false);
  const a = await pg.evaluate(() => { const e = document.querySelector('[data-justificatifs-mois]'); return e ? { ym: e.getAttribute('data-justificatifs-mois'), n: e.getAttribute('data-justificatifs-n'), m: e.getAttribute('data-justificatifs-m'), manque: (document.querySelector('[data-justificatifs-manque]') || {}).textContent || '', texte: e.textContent } : null; });
  dit(lu && a && a.ym === YM && a.n === '48' && a.m === '53', `${L} : « 48 reçus sur 53 achats du mois » (50 + 3 livrés ; le remboursé exclu, le reçu sans n° ne relie rien)`, JSON.stringify(a));
  dit(!!a && /48/.test(a.texte) && /53/.test(a.texte) && /n° 18290000048/.test(a.manque), `${L} : la couverture et le manque sont DITS à l’écran`, JSON.stringify(a && a.texte).slice(0, 200));
  await pg.evaluate(() => { const e = document.querySelector('[data-justificatifs-mois]'); if (e) e.scrollIntoView({ block: 'center' }); });
  await shot(pg, '1-justificatifs');
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }).catch(() => null), pg.click('[data-justificatifs-pdf]')]);
  let pages = 0;
  if (dl) { const f = await dl.path().catch(() => null); if (f) { const { PDFDocument } = require(path.join(__dirname, '..', '..', 'node_modules', 'pdf-lib')); const d = await PDFDocument.load(fs.readFileSync(f)); pages = d.getPageCount(); } }
  dit(pages === 54, `${L} : « PDF des justificatifs » ⇒ un PDF de 54 pages (couverture + une par achat)`, pages);
};
const verifier = async ({ pg }, shot, L) => {
  const vu = await pg.waitForSelector('[data-achats-a-verifier]', { timeout: 40000 }).then(() => true, () => false);
  const a = await pg.evaluate(() => [...document.querySelectorAll('[data-achat-a-verifier]')].map((e) => ({ tx: e.getAttribute('data-achat-a-verifier'), lien: (e.querySelector('a[data-signaler]') || {}).href || '' })));
  dit(vu && a.length === 2 && a[0].tx === '18290000071' && a[1].tx === '18290000070', `${L} : « À vérifier » = les deux livrés dont le délai court, le plus proche d’abord (pas celui d’il y a 3 jours)`, JSON.stringify(a));
  dit(a.length === 2 && a.every((x, i) => /vinted\.fr\/inbox\/90(71|70)$/.test(x.lien)), `${L} : « Signaler un problème » = la conversation Vinted de CET achat (un lien)`, JSON.stringify(a.map((x) => x.lien)));
  const lo = await pg.evaluate(() => { const g = document.querySelector('[data-achats-a-verifier]'); if (!g) return null; const w = window.innerWidth; const hors = [...g.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1); }).length;
    const petits = [...g.querySelectorAll('a,button')].filter((e) => e.getBoundingClientRect().height < 44).length; const y = g.getBoundingClientRect().top; return { hors, petits, y }; });
  dit(!!lo && lo.hors === 0 && lo.petits === 0, `${L} : rien ne déborde, cibles ≥ 44 px`, JSON.stringify(lo));
  // (29 nov., finitions-29) La date limite est un GESTE À FAIRE (« ambre » : depuis le 23–24 nov., l'encre FRANCHE + le gras, plus
  // d'orange) : elle se DISTINGUE d'un sous-titre ordinaire — couleur différente du gris secondaire, OU graisse ≥ 600 —, la nuit
  // comme le jour. Avant : la nuit, `--n-ambre` = l'encre du titre, en 400 : la date ne se voyait pas comme un geste.
  const amb = await pg.evaluate(() => { const e = document.querySelector('[data-achat-a-verifier] .n-rangee-sous-texte'); const t = document.querySelector('[data-achat-a-verifier] .n-rangee-titre'); if (!e || !t) return null;
    const p = document.createElement('span'); p.style.color = 'var(--n-encre-2)'; e.parentElement.append(p); const gris = getComputedStyle(p).color; p.remove();
    const c = getComputedStyle(e); return { couleur: c.color, gris, titre: getComputedStyle(t).color, graisse: Number(c.fontWeight) }; });
  dit(!!amb && amb.couleur !== amb.gris && (amb.couleur !== amb.titre || amb.graisse >= 600) && amb.graisse >= 600, `${L} : la date limite se voit comme un geste (encre franche ET gras), jour et nuit`, JSON.stringify(amb));
  await pg.evaluate(() => { const e = document.querySelector('[data-achats-a-verifier]'); if (e) e.scrollIntoView({ block: 'center' }); });
  await shot(pg, '1-a-verifier');
};

(async () => {
  try {
    if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ absent : npm run build');
    const TEL = { width: 390, height: 844 }, ORDI = { width: 1512, height: 900 };
    await scene('J', '390-clair', TEL, false, 'compta&section=declarer', (o, s) => justif(o, s, 'J'));
    await scene('K', '1512-sombre', ORDI, true, 'compta&section=declarer', (o, s) => justif(o, s, 'K'));
    await scene('L', '390-sombre', TEL, true, 'achats', (o, s) => verifier(o, s, 'L'));
    await scene('M', '1512-clair', ORDI, false, 'achats', (o, s) => verifier(o, s, 'M'));
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    srv.close();
    console.log(ko ? `\nKO achats-plus-cd : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK achats-plus-cd : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
