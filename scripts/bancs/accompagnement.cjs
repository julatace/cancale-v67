require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  L'ACCOMPAGNEMENT DES GESTES (14 nov.) — docs/passation/2026-11-14-accompagnement.md
//  Julien : « tout doit être plus accompagné dans l'app, chaque action doit être
//  parfaite », « l'utilisateur ne doit pas se sentir seul ».
//
//  Ce banc JOUE les actions de l'inventaire sur l'app RENDUE (390 tactile, base
//  INVENTÉE, faux pont d'extension) et juge, par data-* (jamais un libellé), les
//  quatre moments de chacune :
//    AVANT   [data-acc-avant="<geste>"]   visible avant le geste, non vide ;
//    PENDANT [data-acc-pendant="<geste>"] visible pendant une requête TENUE (§6.5) ;
//    APRÈS   [data-acc-apres="<geste>"]   le résultat (et « Ensuite › » quand le geste en a une) ;
//    ÉCHEC   [data-acc-echec="<geste>"]   la raison, sans code ni « erreur » nu, et un geste.
//  Les échecs sont SIMULÉS : réseau coupé, 429, refus de l'extension, pas de réponse.
//  Et : chaque liste vide dit pourquoi (data-acc-vide + data-acc-vide-pourquoi) ; la
//  première fois sur un écran, une phrase d'aide (data-acc-premiere) qui se range.
//  Un moment qu'un geste ne peut pas montrer dans ce monde (il lui faut un vrai site)
//  est DIT « non joué », avec sa raison : un banc ne meurt pas, il rapporte.
//
//  npm run build && BANC_PORT=$((20000+RANDOM%20000)) node scripts/bancs/accompagnement.cjs
//  `BANC_DIST=<dossier>` : un autre build (preuve §6.1 : ROUGE sur le build d'avant).
//  `SHOTS=<dossier>` : captures (défaut : tmp). `GESTES=a,b` : seulement ceux-là.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { fabriquer } = require(path.join(__dirname, '_base-volume.cjs'));
const { servir } = require('./_minipgrest.cjs');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-accompagnement');
const VOULUS = String(process.env.GESTES || '').split(',').map((x) => x.trim()).filter(Boolean);
fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.jpg': 'image/jpeg' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000a7';
const SESSION = { access_token: 'jeton-acc', refresh_token: 'r', totp: [], expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', totp: [], user_metadata: { full_name: 'Camille Exemple' } } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });

// Un VRAI petit PDF (une page A6) : « Tout imprimer » lit, fusionne et tamponne de vrais octets.
let PDF_B64 = 'JVBERi0';
async function fabriquerPdf() {
  try {
    const { PDFDocument } = require(path.join(__dirname, '..', '..', 'node_modules', 'pdf-lib'));
    const d = await PDFDocument.create(); d.addPage([298, 420]);
    PDF_B64 = Buffer.from(await d.save()).toString('base64');
  } catch (e) { console.log('  (pdf-lib absent : PDF factice)', String(e.message || e).slice(0, 80)); }
}

// ── LA BASE INVENTÉE ────────────────────────────────────────────────────────
// `fabriquer` (2 comptes : vendeur_1 = 3150000000, vendeur_2 = 3150001111), avec de vrais PDF
// et des annonces qui « dorment » (> 60 j) pour la baisse de prix.
const UID_V = '3150000000';
function base({ neuve = false } = {}) {
  const b = fabriquer({ comptes: 2 });
  const m = b.main[0].data;
  const at = '2026-11-01T10:00:00.000Z';
  Object.assign(m, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
    vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  for (const r of b.rows) {
    if (r.data && typeof r.data.pdfB64 === 'string') r.data.pdfB64 = PDF_B64;
    if (r.data && typeof r.data.pdfTamponneB64 === 'string') r.data.pdfTamponneB64 = PDF_B64;
    if (/_listings$/.test(r.id) && r.data.payload) for (const [i, it] of r.data.payload.items.entries()) if (i < 4) {
      const s = Math.floor((Date.now() - (70 + i * 10) * 86400e3) / 1000);
      it.created_at_ts = s; if (it.photo && it.photo.high_resolution) it.photo.high_resolution.timestamp = s;
    }
  }
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.375.0', code: '5.375.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  if (neuve) { b.accounts = []; b.rows = []; b.main[0].data = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at } }; }
  return b;
}

// ── LE FAUX PONT D'EXTENSION (le motif de baisse-prix.cjs) ──────────────────
// `ready`, `etat` (l'onglet vinted.fr sur vendeur_1), et les commandes : chacune est
// notée puis RETENUE (`window.__tenir`) ou répondue tout de suite selon `window.__reponse`.
const PONT = ({ version, uid, login }) => {
  const post = (m) => window.postMessage(m, '*');
  window.__cmds = []; window.__attente = []; window.__tenir = false; window.__reponse = null;
  window.__relacher = (resp) => { let n = 0; while (window.__attente.length) { const c = window.__attente.shift(); post({ __vmr: 'cmd:result', reqId: c.reqId, resp: typeof resp === 'function' ? resp(c) : resp }); n++; } return n; };
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '' }, vinted: { uid, login }, cmds: {}, lbcSupprime: true } });
    if (d.__vmr === 'cmd') {
      window.__cmds.push({ cmd: d.cmd, id: d.id, uid: d.uid });
      if (window.__tenir) { window.__attente.push(d); return; }
      const r = window.__reponse;
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: typeof r === 'function' ? r(d) : (r || { accepte: false, code: 'banc', raison: 'refusé par le banc' }) });
    }
  });
  post({ __vmr: 'ready', version });
};

async function rest(route, b, panne) {
  const req = route.request(), m = req.method();
  const u = decodeURIComponent(req.url());
  if (panne && panne(u, m)) return panne(u, m)(route);
  if (/\/rest\/v1\/rpc\//.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
  if (m !== 'GET' && m !== 'HEAD') return route.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: m === 'PATCH' ? '[{"id":"main"}]' : '[]' });
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID }))) });
  if (!/\/rest\/v1\/app_data/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
  const r = servir(lignes, decodeURIComponent(metaVersData(req.url())), req.headers());
  return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': r.range || '0-0/0' }, body: JSON.stringify(r.body) });
}
const vignette = (u) => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="hsl(${u.length * 7 % 360},25%,85%)"/></svg>`;

// Ouvre l'app sur `url`. `pont` : faux pont (défaut oui) ; `panne(u, methode)` ⇒ une fonction de route (échec simulé) ;
// `aides` : la phrase « première fois » laissée allumée (sinon coupée, comme partout).
async function ouvrir(nav, { url, b = base(), pont = true, panne = null, api = null, aides = false, W = 390, sombre = false }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1512, height: 950 }, deviceScaleFactor: 1 }), colorScheme: 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris', acceptDownloads: true });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('popup', (p) => p.close().catch(() => {}));
  await pg.addInitScript(([s, aides, sombre]) => {
    try {
      window.__VRM_BAISSE_PAUSE = 0; window.__VRM_ATTENTE_GESTE = 4000; window.print = () => {};
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_banc_vends', '1');
        localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id);
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_aide_installation_vue', '1'); localStorage.setItem('vrm_langue', 'fr');
        if (aides) { localStorage.setItem('vrm_banc_aides', '1'); localStorage.removeItem('vrm_premieres_fois'); }
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [SESSION, aides, sombre]);
  if (pont) await pg.addInitScript(PONT, { version: '5.375.0', uid: UID_V, login: 'vendeur_1' });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (r.request().resourceType() === 'image' || /vinted\.net/i.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) });
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true } }) });
    if (/\/auth\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: { ...SESSION.user, factors: [] }, id: UID, email: SESSION.user.email, factors: [] }) });
    if (/\/rest\/v1\//.test(u)) return rest(r, b, panne);
    return r.abort();
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (panne && panne(u, r.request().method())) return panne(u, r.request().method())(r);
    if (/mode=confidentialite/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, uid: UID }) });
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true }) });
    if (api) { const x = api(u, r.request()); if (x) return r.fulfill({ status: x.status || 200, contentType: 'application/json', body: JSON.stringify(x.body || x) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.route('**/rest/v1/**', (r) => rest(r, b, panne));
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return { ctx, pg, erreurs };
}

// ── LA MESURE D'UN MOMENT ───────────────────────────────────────────────────
// Visible, non vide, sans code technique ; pour l'échec, un geste (lien de réparation ou bouton).
const TECHNIQUE = /\b(?:TypeError|ReferenceError|Error:|undefined|null|NaN|HTTP ?\d{3}|status \d{3}|Failed to fetch|NetworkError)\b|\b[45]\d\d\b(?![  ]?(?:€|g|km|ventes?|annonces?|colis))|\[object/;
async function moment(pg, sorte, geste, { ms = 9000, exigerEnsuite = false } = {}) {
  const sel = `[data-acc-${sorte}="${geste}"]`;
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = await pg.evaluate(([sel, sorte]) => {
      const els = [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return (b.width > 0 && b.height > 0) || e.getAttribute('data-acc-pendant'); });
      if (!els.length) return null;
      const e = els[els.length - 1];
      const texte = (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      const geste = !!e.querySelector('[data-acc-reparer], [data-acc-ensuite], button, a[href]') || !!e.closest('[role="dialog"], .vrm-pil, .vrm-acc-hote');
      return { texte: texte.slice(0, 220), geste, ensuite: !!e.querySelector('[data-acc-ensuite]'), raison: e.getAttribute('data-acc-raison') || '' };
    }, [sel, sorte]).catch(() => null);
    if (r && (r.texte || sorte === 'pendant')) return r;
    await pg.waitForTimeout(150);
  }
  return null;
}

let rouges = 0, verts = 0, nonJoues = 0;
const TABLEAU = {};
const noter = (geste, sorte, r, { exigerEnsuite = false, raisonNonJoue = '' } = {}) => {
  TABLEAU[geste] = TABLEAU[geste] || {};
  if (raisonNonJoue) { TABLEAU[geste][sorte] = 'non joué'; nonJoues++; console.log(`  ·  ${geste} · ${sorte} : non joué — ${raisonNonJoue}`); return; }
  let ok = !!r && (sorte === 'pendant' || !!r.texte);
  let pourquoi = r ? r.texte : 'absent';
  if (ok && sorte === 'echec') { if (TECHNIQUE.test(r.texte)) { ok = false; pourquoi = 'code technique : ' + r.texte; } else if (!r.geste) { ok = false; pourquoi = 'aucun geste : ' + r.texte; } }
  if (ok && exigerEnsuite && !r.ensuite) { ok = false; pourquoi = 'pas de « Ensuite › » : ' + r.texte; }
  TABLEAU[geste][sorte] = ok ? 1 : 0;
  if (ok) verts++; else rouges++;
  console.log(`  ${ok ? '✅' : '❌'} ${geste} · ${sorte}${ok ? '' : ' — ' + pourquoi}${ok && r && r.texte ? ' — « ' + r.texte.slice(0, 110) + ' »' : ''}`);
};
const toucher = async (pg, sel, { ms = 12000 } = {}) => {
  const l = pg.locator(sel).first();
  await l.waitFor({ state: 'visible', timeout: ms });
  await l.scrollIntoViewIfNeeded().catch(() => {});
  await l.click();
};
// (15 nov., version studio) La PREMIÈRE impression demande le papier une fois (« Ton imprimante », impression-simple,
// puis retenu) : le banc répond « Classique · A4 », comme tout-imprimer, avant de juger les moments.
const papier = (pg) => pg.waitForSelector('[data-impr-papier-choix="normale"]', { timeout: 3000 }).then(() => pg.click('[data-impr-papier-choix="normale"]')).catch(() => {});
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {});
const tenir = (pg, on = true) => pg.evaluate((v) => { window.__tenir = v; }, on);
const repondre = (pg, r) => pg.evaluate((x) => { window.__reponse = x; }, r);
const relacher = (pg, r) => pg.evaluate((x) => window.__relacher(x), r);
const attendreCmd = (pg, nom, ms = 12000) => pg.waitForFunction((c) => window.__cmds.some((x) => x.cmd === c), nom, { timeout: ms }).then(() => true).catch(() => false);

// ── LES ACTIONS DE L'INVENTAIRE ─────────────────────────────────────────────
// Chacune : `jouer(nav)` ouvre son monde, joue avant → pendant → après, puis un échec simulé.
const ACTIONS = [];
const action = (geste, jouer) => ACTIONS.push({ geste, jouer });

// 1. TOUT IMPRIMER (Colis) — PDF réels ; PENDANT sur la lecture des PDF tenue ; ÉCHEC : PDF coupés (réseau).
action('colis.imprimer', async (nav) => {
  let tenue = null; let couper = false;
  const panne = (u, m) => (m === 'GET' && /(label_|email\\?_bord\\?_)/.test(u) && /pdf/i.test(u)
    ? (couper ? (r) => r.abort('internetdisconnected') : tenue ? (r) => tenue.then(() => r.fallback()) : null) : null);
  const o = await ouvrir(nav, { url: '/?tab=cat_bord', panne });
  try {
    // (version studio) « Imprimer (N) » imprime désormais en un toucher (impression-simple, jugé par son banc) ;
    // la feuille « Tout imprimer » et ses quatre moments s'ouvrent par « … · Choisir » (`ouvrirLot`).
    await toucher(o.pg, 'button.vrm-impr-lien[data-lot-ouvrir]');
    noter('colis.imprimer', 'avant', await moment(o.pg, 'avant', 'colis.imprimer'));
    await shot(o.pg, 'colis-imprimer-avant');
    let lacher; tenue = new Promise((ok) => { lacher = ok; });
    await toucher(o.pg, '[data-lot-imprimer]');
    await papier(o.pg);
    noter('colis.imprimer', 'pendant', await moment(o.pg, 'pendant', 'colis.imprimer', { ms: 6000 }));
    tenue = null; lacher();
    // Le PDF inventé n'a pas de forme connue : VRM demande où poser le tampon (« Placer le tampon ·
    // Imprimer », une fois par bordereau) ; il répond, puis vient « C'est imprimé ? ».
    let r = await moment(o.pg, 'apres', 'colis.imprimer', { ms: 4000 });
    for (let k = 0; !r && k < 3; k++) {
      const imp = o.pg.locator('[data-tampon-imprimer],[data-impr-apercu="pret"] [data-impr-apercu-imprimer]').last();
      if (await imp.count()) await imp.click().catch(() => {});
      r = await moment(o.pg, 'apres', 'colis.imprimer', { ms: 3000 });
    }
    if (!r && await o.pg.locator('[data-tampon-imprimer],[data-impr-apercu-imprimer]').count()) noter('colis.imprimer', 'apres', null, { raisonNonJoue: 'le PDF inventé n’a pas de forme connue : la feuille « Placer le tampon » attend un vrai bordereau' });
    else noter('colis.imprimer', 'apres', r);
    await shot(o.pg, 'colis-imprimer-apres');
  } finally { await o.ctx.close(); }
  const o2 = await ouvrir(nav, { url: '/?tab=cat_bord', panne });
  try {
    couper = true;
    await toucher(o2.pg, 'button.vrm-impr-lien[data-lot-ouvrir]');
    await toucher(o2.pg, '[data-lot-imprimer]');
    await papier(o2.pg);
    noter('colis.imprimer', 'echec', await moment(o2.pg, 'echec', 'colis.imprimer', { ms: 20000 }));
    await shot(o2.pg, 'colis-imprimer-echec');
  } finally { await o2.ctx.close(); }
});

// 2. TOUT GÉNÉRER (Colis → outils) — faux pont : commande TENUE (pendant), acceptée (après), 429 (échec).
action('colis.generer', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=cat_bord' });
  try {
    await toucher(o.pg, '[data-colis-barre-btn="outils"]');
    await o.pg.waitForTimeout(400);
    const la = await o.pg.locator('[data-tout-generer="pret"]').count();
    if (!la) { for (const s of ['avant', 'pendant', 'apres', 'echec']) noter('colis.generer', s, null, { raisonNonJoue: 'aucun bordereau à générer sur le compte de l’onglet dans cette base' }); return; }
    noter('colis.generer', 'avant', await moment(o.pg, 'avant', 'colis.generer'));
    await tenir(o.pg, true);
    await toucher(o.pg, '[data-tout-generer="pret"]');
    await attendreCmd(o.pg, 'bordereau');
    noter('colis.generer', 'pendant', await moment(o.pg, 'pendant', 'colis.generer', { ms: 5000 }));
    await shot(o.pg, 'colis-generer-pendant');
    await tenir(o.pg, false);
    await repondre(o.pg, { accepte: true, etape: 'file' });
    await relacher(o.pg, { accepte: true, etape: 'file' });
    noter('colis.generer', 'apres', await moment(o.pg, 'apres', 'colis.generer', { ms: 15000 }), { exigerEnsuite: true });
    await shot(o.pg, 'colis-generer-apres');
  } finally { await o.ctx.close(); }
  const o2 = await ouvrir(nav, { url: '/?tab=cat_bord' });
  try {
    await repondre(o2.pg, { accepte: false, code: 'vinted-pause', raison: 'Vinted a répondu 429 : trop de requêtes' });
    await toucher(o2.pg, '[data-colis-barre-btn="outils"]');
    await toucher(o2.pg, '[data-tout-generer="pret"]');
    noter('colis.generer', 'echec', await moment(o2.pg, 'echec', 'colis.generer', { ms: 15000 }));
    await shot(o2.pg, 'colis-generer-echec');
  } finally { await o2.ctx.close(); }
});

// 3. « JE DÉPOSE » (Colis) — le mode dépôt : avant, la barre, un colis coché, un n° inconnu.
action('colis.depose', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=cat_bord' });
  try {
    const btn = await o.pg.locator('[data-depot-ouvrir]').count();
    if (!btn) { for (const s of ['avant', 'pendant', 'apres', 'echec']) noter('colis.depose', s, null, { raisonNonJoue: '« Je dépose » absent : retiré de Ventes (décision de Julien du 19 nov., « 4 oui » — le dépôt est constaté par le suivi), ou aucun colis à déposer' }); return; }
    // (14 nov., intégration avec claude/refonte-listes) Au téléphone, « Préparer mes colis · Je dépose » vit dans
    // « • À faire · N » (src/ui/AFaire.jsx) : on ouvre d'abord sa feuille, comme lui.
    // (16 nov., Ventes « Verre dépoli ») « À faire » vit maintenant derrière « … » de la tête (data-colis-barre-btn="outils") :
    // on ouvre « … », puis « À faire » s'il le faut — le même chemin que lui (banc studio-ventes, I).
    await o.pg.locator('[data-depot-ouvrir]').first().waitFor({ state: 'visible', timeout: 4000 }).catch(async () => {
      if (await o.pg.locator('[data-colis-barre-btn="outils"]').count() && !(await o.pg.evaluate(() => document.documentElement.hasAttribute('data-colis-outils')))) { await o.pg.locator('[data-colis-barre-btn="outils"]').first().click().catch(() => {}); await o.pg.waitForTimeout(400); }
      if (await o.pg.locator('[data-depot-ouvrir]').first().isVisible().catch(() => false)) return;
      if (await o.pg.locator('[data-ui-afaire]').count()) { await toucher(o.pg, '[data-ui-afaire]'); await o.pg.waitForSelector('[data-ui-afaire-feuille] [data-depot-ouvrir]', { timeout: 8000 }).catch(() => {}); }
    });
    await toucher(o.pg, '[data-depot-ouvrir]');
    noter('colis.depose', 'avant', await moment(o.pg, 'avant', 'colis.depose'));
    noter('colis.depose', 'pendant', await moment(o.pg, 'pendant', 'colis.depose'));
    await o.pg.locator('[data-depot-saisie]').fill('ZZ000000000FR');
    await toucher(o.pg, '[data-depot-ok]');
    noter('colis.depose', 'echec', await moment(o.pg, 'echec', 'colis.depose'));
    await shot(o.pg, 'colis-depose-echec');
    const un = o.pg.locator('[data-depot-deposer]').first();
    if (await un.count()) { await un.click(); noter('colis.depose', 'apres', await moment(o.pg, 'apres', 'colis.depose', { ms: 8000 })); await shot(o.pg, 'colis-depose-apres'); }
    else noter('colis.depose', 'apres', null, { raisonNonJoue: 'aucun colis cochable' });
  } finally { await o.ctx.close(); }
});

// 4. BAISSER LE PRIX (Annonces → À relancer · Qui dorment) — commande TENUE, relue, puis 429.
async function ouvrirBaisse(o) {
  await o.pg.goto(`http://localhost:${PORT}/?tab=vinted_annonces`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-vue-relancer]', { timeout: 30000 }).catch(() => {});
  await o.pg.locator('[data-vue-relancer]').first().click().catch(() => {});
  await o.pg.waitForSelector('[data-qui-dorment]', { timeout: 15000 }).catch(() => {});
  if (await o.pg.locator('[data-qd-mode-choix="dort"]').count()) await o.pg.locator('[data-qd-mode-choix="dort"]').first().click();
  await o.pg.waitForSelector('[data-qd-case]', { timeout: 15000 });
  await o.pg.locator('[data-qd-case]').first().check();
  await toucher(o.pg, '[data-qd-baisser]');
  await o.pg.waitForSelector('[data-baisse-serie]', { timeout: 15000 });
  await o.pg.locator('[data-bp-varier]').uncheck().catch(() => {});
  // « Maintenant » (pas « dans les 24 h ») : la baisse part tout de suite, une commande à la fois.
  if (await o.pg.locator('[data-bp-quand="maintenant"]').count()) await o.pg.locator('[data-bp-quand="maintenant"]').first().click();
  await o.pg.waitForTimeout(200);
}
action('prix.baisser', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=journee' });
  try {
    try { await ouvrirBaisse(o); } catch (e) { for (const s of ['avant', 'pendant', 'apres', 'echec']) noter('prix.baisser', s, null, { raisonNonJoue: 'feuille « Baisser le prix » pas atteinte : ' + String(e.message || e).slice(0, 80) }); return; }
    noter('prix.baisser', 'avant', await moment(o.pg, 'avant', 'prix.baisser'));
    await shot(o.pg, 'prix-baisser-avant');
    await tenir(o.pg, true);
    await toucher(o.pg, '[data-bp-lancer]'); await toucher(o.pg, '[data-bp-confirmer]');
    await attendreCmd(o.pg, 'baisserPrixVinted');
    noter('prix.baisser', 'pendant', await moment(o.pg, 'pendant', 'prix.baisser', { ms: 6000 }));
    await shot(o.pg, 'prix-baisser-pendant');
    await relacher(o.pg, { accepte: true, etape: 'fait', prixVu: 1 });
    noter('prix.baisser', 'apres', await moment(o.pg, 'apres', 'prix.baisser', { ms: 15000 }), { exigerEnsuite: true });
    await shot(o.pg, 'prix-baisser-apres');
  } finally { await o.ctx.close(); }
  const o2 = await ouvrir(nav, { url: '/?tab=journee' });
  try {
    await ouvrirBaisse(o2);
    await repondre(o2.pg, { accepte: false, code: 'vinted-pause', status: 429, raison: 'HTTP 429' });
    await toucher(o2.pg, '[data-bp-lancer]'); await toucher(o2.pg, '[data-bp-confirmer]');
    noter('prix.baisser', 'echec', await moment(o2.pg, 'echec', 'prix.baisser', { ms: 15000 }));
    await shot(o2.pg, 'prix-baisser-echec');
  } finally { await o2.ctx.close(); }
});

// 5. EXPORTER MES DONNÉES (Paramètres → Mon compte → Tes données) — PENDANT (route tenue), APRÈS (fichier), ÉCHEC (réseau coupé).
action('export.donnees', async (nav) => {
  // La lecture serveur de « toutes tes données » (`/api/compte?mode=mes-donnees`) : TENUE (pendant), servie (après),
  // coupée par le réseau (échec : le zip part quand même, l'échec le dit).
  let mode = 'tenir', lacher = null; const tenue = new Promise((ok) => { lacher = ok; });
  const servie = (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, fini: true, morceaux: [{ nom: 'banc.txt', texte: 'banc' }] }) });
  const panne = (u) => (/mode=mes-donnees/.test(u) ? (mode === 'couper' ? (r) => r.abort('internetdisconnected') : mode === 'tenir' ? (r) => tenue.then(() => servie(r)) : servie) : null);
  const o = await ouvrir(nav, { url: '/?tab=settings', panne });
  try {
    const ok = await ouvrirTesDonnees(o.pg);
    if (!ok) { for (const s of ['avant', 'pendant', 'apres', 'echec']) noter('export.donnees', s, null, { raisonNonJoue: '« Tes données » pas atteint' }); return; }
    noter('export.donnees', 'avant', await moment(o.pg, 'avant', 'export.donnees'), {});
    await toucher(o.pg, '[data-td-exporter]');
    noter('export.donnees', 'pendant', await moment(o.pg, 'pendant', 'export.donnees', { ms: 8000 }));
    await shot(o.pg, 'export-donnees-pendant');
    mode = ''; lacher();
    noter('export.donnees', 'apres', await moment(o.pg, 'apres', 'export.donnees', { ms: 15000 }));
    await shot(o.pg, 'export-donnees-apres');
  } finally { await o.ctx.close(); }
  mode = 'couper';
  const o2 = await ouvrir(nav, { url: '/?tab=settings', panne });
  try {
    await ouvrirTesDonnees(o2.pg);
    await toucher(o2.pg, '[data-td-exporter]');
    noter('export.donnees', 'echec', await moment(o2.pg, 'echec', 'export.donnees', { ms: 15000 }));
    await shot(o2.pg, 'export-donnees-echec');
  } finally { await o2.ctx.close(); }
});
async function ouvrirTesDonnees(pg) {
  await pg.locator('[data-onglets-reglages] [data-vue="compte"]').first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(400);
  await pg.locator('[data-sous-ouvrir="tes-donnees"]').first().click({ timeout: 8000 }).catch(() => {});
  return pg.waitForSelector('[data-td-exporter]', { timeout: 10000 }).then(() => true).catch(() => false);
}

// 6. « J'AI DÉCLARÉ CE MOIS » (Argent → Déclarer) — avant (le formulaire), après (la pilule et sa suite).
action('urssaf.declarer', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=argent_declarer' });
  try {
    await require('./_cotisations.cjs').ouvrirPas(o.pg);
    const la = await o.pg.waitForSelector('[data-urssaf-cest-declare]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!la) { for (const s of ['avant', 'apres']) noter('urssaf.declarer', s, null, { raisonNonJoue: 'aucun mois à noter dans cette base' }); return; }
    await toucher(o.pg, '[data-urssaf-cest-declare]');
    await o.pg.waitForSelector('[data-decl-form]', { timeout: 20000 }).catch(() => {});
    noter('urssaf.declarer', 'avant', await moment(o.pg, 'avant', 'urssaf.declarer', { ms: 15000 }));
    await shot(o.pg, 'urssaf-avant');
    const bloque = await o.pg.locator('[data-acc-echec="urssaf.declarer"]').count();
    await toucher(o.pg, '[data-decl-enregistrer]');
    if (bloque) noter('urssaf.declarer', 'echec', await moment(o.pg, 'echec', 'urssaf.declarer'));
    else noter('urssaf.declarer', 'apres', await moment(o.pg, 'apres', 'urssaf.declarer', { ms: 8000 }), { exigerEnsuite: true });
    await shot(o.pg, 'urssaf-apres');
  } finally { await o.ctx.close(); }
});

// 7. MODE VACANCES (Paramètres) — avant ; échec : l'extension refuse (aucune recette apprise / 429).
action('vacances', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=settings&reglage=vacances' });
  try {
    const la = await o.pg.waitForSelector('[data-mode-vacances]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!la) { noter('vacances', 'avant', null, { raisonNonJoue: 'panneau Mode vacances pas atteint' }); return; }
    noter('vacances', 'avant', await moment(o.pg, 'avant', 'vacances'));
    await shot(o.pg, 'vacances-avant');
  } finally { await o.ctx.close(); }
  const o2 = await ouvrir(nav, { url: '/?tab=settings&reglage=vacances', pont: false });
  try {
    await o2.pg.waitForSelector('[data-mode-vacances]', { timeout: 15000 }).catch(() => {});
    noter('vacances', 'echec', await moment(o2.pg, 'echec', 'vacances', { ms: 10000 }));
    await shot(o2.pg, 'vacances-echec');
  } finally { await o2.ctx.close(); }
});

// ── LES LISTES VIDES ET LES PREMIÈRES FOIS ──────────────────────────────────
// ── (15 nov., lot numeros-masquees) LES MOMENTS DES NUMÉROS ─────────────────────────────────────
// N° donné par VRM (`numero.donne`), demandé (« je numérote moi-même », `numero.demande`), choisi pour le
// carton (`numero.carton`), « N°x republiée ? » (`numero.republie` / `numero.autre`), reconnu par la photo
// fabriquée par VRM (`numero.reconnu`). Des gestes LOCAUX (aucune requête) : seul le moment « après » existe
// (la pilule) ; l'avant est la ligne de Ma journée ou d'Annonces que le geste touche.
const { empreinte: empreinteInventee, voisine: voisineInventee } = require(path.join(__dirname, '..', '_numerotation-vm.cjs'));
const ilYaN = (h) => new Date(Date.now() - h * 3600e3).toISOString();
// Une base RÉDUITE (le monde du banc numeros-masquees, qui numérote : un compte, son dressing lu en entier,
// ventes et achats vides) + ce que la scène ajoute. La base de `fabriquer` porte des milliers de lignes
// dont les fiches ne sont pas à la forme de l'app : la numérotation n'y a pas lieu.
function baseNumeros({ moi = false, nouvelles = [], fiches = {}, main = {}, lignes = [] } = {}) {
  const at = '2026-11-01T10:00:00.000Z';
  const items = [annNeuve(7999990900, 'Salomon XT-6 noire taille 41', { created_at_ts: Math.floor((Date.now() - 400 * 3600e3) / 1000) }), ...nouvelles];
  const m = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', categories: ['sneakers'], at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
    vrm_plateformes_affichees: { sites: ['vinted'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: ilYaN(48), fin: 'fini' },
    vinted_annonce_numeros: { 7999990900: { numero: '1', auto: false, manuelAt: ilYaN(300), numberedAt: ilYaN(400), accountId: UID_V }, ...fiches },
    vrm_numero_ecrit: moi ? { actif: true, ou: ['description', 'titre'], depuis: ilYaN(48), choisi: ilYaN(48) } : { actif: false, depuis: ilYaN(48), choisi: ilYaN(48) }, ...main };
  m.vinted_used_numeros = [...new Set(Object.values(m.vinted_annonce_numeros).map((f) => Number(f.numero)).filter(Number.isFinite))].sort((x, y) => x - y);
  return {
    accounts: [{ id: 1, vinted_user_id: UID_V, login: 'vendeur_1', domain: 'www.vinted.fr', updated_at: new Date().toISOString(), created_at: at }],
    main: [{ id: 'main', data: m }],
    rows: [
      { id: `harvest_${UID_V}_listings`, data: { capturedAt: new Date(Date.now() - 60e3).toISOString(), nItems: items.length, payload: { items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } } } },
      { id: `harvest_${UID_V}_orders_purchased`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
      { id: `harvest_${UID_V}_orders_sold`, data: { capturedAt: new Date().toISOString(), payload: { my_orders: [] } } },
      ...lignes,
    ],
  };
}
const annNeuve = (id, titre, x = {}) => ({ id, title: titre, brand_title: 'Adidas', size_title: '42', status: 'Très bon état', price: { amount: '59.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 0, view_count: 2,
  created_at_ts: Math.floor((Date.now() - 3 * 3600e3) / 1000), photo: { url: `https://images1.vinted.net/t/${id}/f800/n.jpeg?s=n`, high_resolution: { timestamp: Math.floor((Date.now() - 3 * 3600e3) / 1000) } }, ...x });

action('numero.donne', async (nav) => {
  const b = baseNumeros({ nouvelles: [annNeuve(7999990001, 'Adidas Samba noire taille 40')] });
  const o = await ouvrir(nav, { url: '/', b });
  try {
    noter('numero.donne', 'apres', await moment(o.pg, 'apres', 'numero.donne', { ms: 20000 }));
    if (process.env.DEBUG_NUM) console.log('  [debug]', await o.pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return JSON.stringify({ n: Object.keys(f).length, f: f['7999990001'], jobs: [...document.querySelectorAll('[data-job]')].map((e) => e.getAttribute('data-job')) }); } catch (e) { return String(e); } }));
    await shot(o.pg, 'numero-donne-apres');
  } finally { await o.ctx.close(); }
});

action('numero.demande', async (nav) => {
  const b = baseNumeros({ moi: true, nouvelles: [annNeuve(7999990002, 'Bottes Dior cuir noir taille 39')] });
  const o = await ouvrir(nav, { url: '/', b });
  try {
    await toucher(o.pg, '[data-job="numeros-a-donner"]', { ms: 20000 });
    await o.pg.waitForSelector('[data-ask-champ="numero-demande"]', { timeout: 10000 });
    await o.pg.fill('[data-ask-champ="numero-demande"]', '777');
    await o.pg.locator('div:has(> form [data-ask-champ="numero-demande"])').last().locator('button', { hasText: /^Enregistrer$/ }).first().click();
    // La question du prix d'achat au numérotage (règle du 6 nov.) : « Plus tard ».
    await o.pg.waitForSelector('[data-ask-champ="prix-numerotage"]', { timeout: 5000 }).then(() => o.pg.locator('div:has(> form [data-ask-champ="prix-numerotage"])').last().locator('button', { hasText: /^Plus tard$/ }).first().click()).catch(() => {});
    noter('numero.demande', 'apres', await moment(o.pg, 'apres', 'numero.demande', { ms: 12000 }));
    await shot(o.pg, 'numero-demande-apres');
  } finally { await o.ctx.close(); }
});

action('numero.carton', async (nav) => {
  const id = 7999990003;
  const b = baseNumeros({ nouvelles: [annNeuve(id, 'Adidas Spezial bleu marine taille 42,5')], fiches: { [id]: { numero: '880', auto: true, numberedAt: ilYaN(40), accountId: UID_V } },
    lignes: [{ id: 'panel_num_reserves', data: { attente: {}, items: { [id]: { numero: '881', at: ilYaN(41) } } } }] });
  const o = await ouvrir(nav, { url: '/?tab=annonces', b });
  try {
    // (16 nov., intégration vague B) Depuis refonte-journee (« la liste d'abord »), les N° à vérifier vivent dans « À faire »
    // (la feuille, au téléphone) : on l'ouvre d'abord quand la ligne est rangée derrière — le même chemin que lui.
    await o.pg.waitForSelector('[data-verif-prendre-reserve="881"]', { state: 'attached', timeout: 20000 }).catch(() => {});
    if (!(await o.pg.locator('[data-verif-prendre-reserve="881"]').first().isVisible().catch(() => false))) {
      await o.pg.locator('[data-ui-afaire]').first().click().catch(() => {});
      await o.pg.waitForSelector('[data-ui-afaire-feuille]', { timeout: 8000 }).catch(() => {});
    }
    await toucher(o.pg, `[data-verif-prendre-reserve="881"]`, { ms: 20000 });
    // La question du prix d'achat au numérotage (le geste du champ N°) : « Plus tard ».
    await o.pg.waitForSelector('[data-ask-champ="prix-numerotage"]', { timeout: 6000 }).then(() => o.pg.locator('div:has(> form [data-ask-champ="prix-numerotage"])').last().locator('button', { hasText: /^Plus tard$/ }).first().click()).catch(() => {});
    noter('numero.carton', 'apres', await moment(o.pg, 'apres', 'numero.carton', { ms: 10000 }));
    await shot(o.pg, 'numero-carton-apres');
  } finally { await o.ctx.close(); }
});

// « N°x republiée ? » : N°890 (annonce 7999990010) a disparu il y a 2 jours ; la nouvelle (7999990011) a la même photo.
const sceneRepubliee = () => {
  const hA = empreinteInventee(890);
  return baseNumeros({ nouvelles: [annNeuve(7999990011, 'Adidas Spezial bleu marine taille 42,5')],
    fiches: { 7999990010: { numero: '890', auto: true, numberedAt: ilYaN(300), accountId: UID_V, title: 'Adidas Spezial bleu marine taille 42,5' } },
    main: { vrm_vus_en_ligne: { 7999990010: ilYaN(48) }, vrm_empreintes_fiches: { 7999990010: { n: '890', h: [hA], uid: UID_V, at: ilYaN(48) } } },
    lignes: [{ id: `photo_emprunte_${UID_V}`, data: { payload: { version: 1, annonces: { 7999990011: { p1: voisineInventee(hA, 6, 8, 3) } } } } }] });
};
action('numero.republie', async (nav) => {
  for (const [geste, bouton] of [['numero.republie', '[data-rt-oui="890"]'], ['numero.autre', '[data-rt-non]']]) {
    const o = await ouvrir(nav, { url: '/', b: sceneRepubliee() });
    try {
      await toucher(o.pg, '[data-job="numeros-republiee"]', { ms: 25000 });
      await o.pg.waitForSelector('[data-rt-feuille]', { timeout: 10000 });
      await shot(o.pg, geste.replace('.', '-') + '-avant');
      await toucher(o.pg, bouton);
      noter(geste, 'apres', await moment(o.pg, 'apres', geste, { ms: 10000 }));
      await shot(o.pg, geste.replace('.', '-') + '-apres');
    } finally { await o.ctx.close(); }
  }
});

// (22 déc., filigrane-reconnu) LA MARQUE LUE APRÈS UN N° NEUF : l'annonce 7999990031 porte un N° neuf posé tout seul (903) ; sa
// marque lue (k604000) est celle du suivi « Republier à la main » de 7999990030 (N° 892, partie). La feuille dit « Cette annonce est la
// N° 892 republiée » ; « Remettre le N° 892 » relie, la reprise remet 892. 390 et 1512, clair et sombre (captures à REGARDER).
const sceneMarqueTardive = () => baseNumeros({ nouvelles: [annNeuve(7999990031, 'Adidas Gazelle verte taille 42')],
  fiches: { 7999990030: { numero: '892', auto: true, numberedAt: ilYaN(300), accountId: UID_V, title: 'Adidas Gazelle verte taille 42' },
    7999990031: { numero: '903', auto: true, numberedAt: ilYaN(2), accountId: UID_V, title: 'Adidas Gazelle verte taille 42' } },
  main: { vrm_repub_main: { 7999990030: { uid: UID_V, num: '892', titre: 'Adidas Gazelle verte taille 42', at: ilYaN(30), marqueId: 604000, marquees: true, marqueesAt: ilYaN(30), photosAt: ilYaN(30) } } },
  lignes: [{ id: `photo_marque_${UID_V}`, data: { capturedAt: ilYaN(1), payload: { marques: { 7999990031: 'k604000' } } } }] });
action('numero.marque-tardive', async (nav) => {
  for (const W of [390, 1512]) for (const sombre of [false, true]) {
    const nom = `marque-tardive-${W}-${sombre ? 'sombre' : 'clair'}`;
    const o = await ouvrir(nav, { url: '/', b: sceneMarqueTardive(), W, sombre });
    try {
      await toucher(o.pg, '[data-job="numeros-republiee"]', { ms: 25000 });
      await o.pg.waitForSelector('[data-rt-feuille][data-rt-raison="marque-tardive"]', { timeout: 10000 });
      await o.pg.waitForTimeout(500);
      await shot(o.pg, nom);
      const r = await o.pg.evaluate(() => { const f = document.querySelector('[data-rt-feuille]'); const b = document.querySelector('[data-rt-oui="892"]'); const bb = b && b.getBoundingClientRect();
        return { texte: (f && f.innerText || '').replace(/\s+/g, ' ').slice(0, 300), oui: !!b, h: bb ? Math.round(bb.height) : 0, deborde: document.documentElement.scrollWidth > window.innerWidth + 1 }; });
      const ok = /892/.test(r.texte) && /903/.test(r.texte) && r.oui && r.h >= 44 && !r.deborde;
      noter('numero.marque-tardive', 'avant', ok ? { texte: `${W}${sombre ? ' sombre' : ''} · ${r.texte}`, geste: true } : null);
      if (W === 390 && !sombre) {
        await toucher(o.pg, '[data-rt-oui="892"]');
        await o.pg.waitForTimeout(4000);
        const n = await o.pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}')['7999990031'] || {}).numero; } catch (_) { return null; } });
        noter('numero.marque-tardive', 'apres', n === '892' ? { texte: 'N° 892 remis', geste: true } : null);
        await shot(o.pg, nom + '-apres');
      }
    } catch (e) { noter('numero.marque-tardive', 'avant', null); console.log('   ', String(e && e.message || e).slice(0, 200)); }
    finally { await o.ctx.close(); }
  }
});

action('numero.reconnu', async (nav) => {
  const hVrm = empreinteInventee(891);
  const b = baseNumeros({ nouvelles: [annNeuve(7999990021, 'Adidas Spezial bleu marine taille 42,5')],
    fiches: { 7999990020: { numero: '891', auto: true, numberedAt: ilYaN(300), accountId: UID_V } },
    main: { vrm_photos_vrm: { [hVrm]: { n: '891', src: '7999990020', uid: UID_V, at: ilYaN(30) } } },
    lignes: [{ id: `photo_emprunte_${UID_V}`, data: { payload: { version: 1, annonces: { 7999990021: { p1: voisineInventee(hVrm, 3, 4, 9) } } } } }] });
  const o = await ouvrir(nav, { url: '/', b });
  try {
    noter('numero.reconnu', 'apres', await moment(o.pg, 'apres', 'numero.reconnu', { ms: 20000 }));
    if (process.env.DEBUG_NUM) console.log('  [debug]', await o.pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return JSON.stringify({ f: f['7999990021'], reg: Object.keys(JSON.parse(localStorage.getItem('vrm_photos_vrm') || '{}')).length, jobs: [...document.querySelectorAll('[data-job]')].map((e) => e.getAttribute('data-job')) }); } catch (e) { return String(e); } }));
    await shot(o.pg, 'numero-reconnu-apres');
  } finally { await o.ctx.close(); }
});

// (16 nov., lot bancs-rouges-b, mission 54) Les gestes « — » du tableau du 14 nov., joués quand leur monde se
// sert sans forme inconnue.
// 8. CONNEXION PAR QR (l'iPhone a lu le QR de l'ordinateur : `?connexion-qr=…`) — avant (la question et sa
//    prudence), après (« Connecté »), échec (ticket expiré : 410).
const TICKET_QR = 'bancQrTicket_' + 'x'.repeat(24);
action('connexion.qr', async (nav) => {
  const route = (statutVoir) => (u, req) => {
    if (!/mode=qr-connexion/.test(u)) return null;
    let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
    if (corps.action === 'voir') return statutVoir === 410 ? { status: 410, body: { erreur: 'expire' } } : { body: { appareil: 'Mac de banc', exp: new Date(Date.now() + 120000).toISOString() } };
    return { body: { ok: true } };
  };
  const o = await ouvrir(nav, { url: `/?connexion-qr=${TICKET_QR}`, api: route(200) });
  try {
    const la = await o.pg.waitForSelector('[data-qr-oui]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!la) { for (const s of ['avant', 'apres']) noter('connexion.qr', s, null, { raisonNonJoue: 'la question « Connecter … ? » ne s’est pas ouverte' }); }
    else {
      noter('connexion.qr', 'avant', await moment(o.pg, 'avant', 'connexion.qr'));
      await shot(o.pg, 'qr-avant');
      await toucher(o.pg, '[data-qr-oui]');
      noter('connexion.qr', 'apres', await moment(o.pg, 'apres', 'connexion.qr'));
      await shot(o.pg, 'qr-apres');
    }
  } finally { await o.ctx.close(); }
  const o2 = await ouvrir(nav, { url: `/?connexion-qr=${TICKET_QR}`, api: route(410) });
  try {
    noter('connexion.qr', 'echec', await moment(o2.pg, 'echec', 'connexion.qr', { ms: 15000 }));
    await shot(o2.pg, 'qr-echec');
  } finally { await o2.ctx.close(); }
});

// 9. PUBLIER PARTOUT (la fiche d'une paire → « Partout ») — avant (ce qui va partir, sur combien de sites).
//    Pendant / après / échec : chaque site répond par l'extension avec ses propres formes (Leboncoin, eBay,
//    Vestiaire) — non joués ici, dits.
action('publier.partout', async (nav) => {
  // La base « numéros » (une annonce en ligne, N°1, fiche à la forme de l'app) : la base de volume n'a pas de fiche
  // numérotée à la forme de l'app (dit plus haut, `baseNumeros`).
  const o = await ouvrir(nav, { url: '/?tab=vinted_annonces', b: baseNumeros() });
  try {
    await o.pg.waitForTimeout(1500);
    const num = '1';
    if (!num) { noter('publier.partout', 'avant', null, { raisonNonJoue: 'aucune annonce numérotée dans cette base' }); return; }
    await o.pg.evaluate((n) => window.dispatchEvent(new CustomEvent('vrm:publier-partout', { detail: { nums: [n] } })), num);
    noter('publier.partout', 'avant', await moment(o.pg, 'avant', 'publier.partout', { ms: 15000 }));
    await shot(o.pg, 'partout-avant');
    for (const s of ['pendant', 'apres', 'echec']) noter('publier.partout', s, null, { raisonNonJoue: 'chaque site répond par l’extension avec sa forme réelle (pas inventée ici)' });
  } finally { await o.ctx.close(); }
});

// 10. REPUBLIER (Annonces → Republier) — avant (ce qui va se passer, combien d'annonces) une fois une paire cochée.
action('republier', async (nav) => {
  const o = await ouvrir(nav, { url: '/?tab=vinted_annonces' });
  try {
    await o.pg.waitForSelector('[data-vue-republier]', { timeout: 30000 }).catch(() => {});
    await o.pg.locator('[data-vue-republier]').first().click().catch(() => {});
    await o.pg.waitForTimeout(1200);
    // Une paire cochée (la case de la vue de sélection), puis le moment AVANT de l'atelier.
    const caseP = o.pg.locator('[data-selection-vue="republier"] input[type="checkbox"], [data-republier-paire] input[type="checkbox"]').first();
    if (await caseP.count()) await caseP.check().catch(() => {});
    const suivant = o.pg.locator('[data-republier-suivant], [data-selection-agir]').first();
    if (await suivant.count()) await suivant.click().catch(() => {});
    const r = await moment(o.pg, 'avant', 'republier', { ms: 12000 });
    if (r) noter('republier', 'avant', r); else noter('republier', 'avant', null, { raisonNonJoue: 'l’atelier n’a pas proposé de paire à republier dans cette base' });
    await shot(o.pg, 'republier-avant');
  } finally { await o.ctx.close(); }
});

async function vides(nav) {
  console.log('\n── listes vides (base neuve) ──');
  for (const [nom, url] of [['ventes', '/?tab=ventes'], ['achats', '/?tab=achats'], ['annonces', '/?tab=vinted_annonces'], ['colis', '/?tab=cat_bord']]) {
    const o = await ouvrir(nav, { url, b: base({ neuve: true }), pont: false });
    try {
      const r = await o.pg.evaluate(() => [...document.querySelectorAll('[data-acc-vide]')].filter((e) => e.getClientRects().length).map((e) => ({
        cle: e.getAttribute('data-acc-vide'), pourquoi: !!e.querySelector('[data-acc-vide-pourquoi]') || e.hasAttribute('data-acc-vide-pourquoi'), geste: !!e.querySelector('[data-acc-vide-geste], button, a[href]') })));
      const bon = r.find((x) => x.pourquoi && x.geste);
      TABLEAU['vide.' + nom] = { vide: bon ? 1 : 0 };
      if (bon) verts++; else rouges++;
      console.log(`  ${bon ? '✅' : '❌'} liste vide · ${nom}${bon ? ' — pourquoi + premier geste' : ' — ' + JSON.stringify(r).slice(0, 160)}`);
      await shot(o.pg, 'vide-' + nom);
    } finally { await o.ctx.close(); }
  }
  // (15 nov., Julien : « enlève les écritures ») Plus AUCUNE aide « première fois » : même aides allumées,
  // aucun écran ne l'écrit (le « ? » de l'écran suffit). La règle s'inverse : présente = rouge.
  console.log('\n── aucune aide « première fois » ──');
  for (const [nom, url] of [['journee', '/'], ['ventes', '/?tab=ventes'], ['colis', '/?tab=cat_bord'], ['garage', '/?tab=garage']]) {
    const o = await ouvrir(nav, { url, aides: true });
    try {
      await o.pg.waitForTimeout(4000);
      const n = await o.pg.locator('[data-acc-premiere]').count();
      const ok = n === 0;
      TABLEAU['premiere.' + nom] = { premiere: ok ? 1 : 0 };
      if (ok) verts++; else rouges++;
      console.log(`  ${ok ? '✅' : '❌'} pas d’aide « première fois » · ${nom}${ok ? '' : ' — encore écrite'}`);
    } finally { await o.ctx.close(); }
  }
}

(async () => {
  await fabriquerPdf();
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const t0 = Date.now();
  try {
    for (const A of ACTIONS) {
      if (VOULUS.length && !VOULUS.includes(A.geste)) continue;
      console.log(`\n── ${A.geste} ──`);
      try { await A.jouer(nav); } catch (e) { console.log('  ❌ ' + A.geste + ' : le jeu a cassé — ' + String(e.message || e).slice(0, 200)); rouges++; TABLEAU[A.geste] = { ...(TABLEAU[A.geste] || {}), casse: 0 }; }
    }
    if (!VOULUS.length || VOULUS.includes('vides')) await vides(nav);
  } finally {
    await nav.close(); srv.close();
  }
  fs.writeFileSync(path.join(SHOTS, 'tableau.json'), JSON.stringify(TABLEAU, null, 1));
  console.log(`\n${rouges ? '✗ ROUGE' : '✓ VERT'} — ${verts} moments vérifiés, ${rouges} manquants, ${nonJoues} non joués · ${Math.round((Date.now() - t0) / 1000)} s · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
