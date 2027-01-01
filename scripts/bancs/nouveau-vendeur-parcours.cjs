// ════════════════════════════════════════════════════════════════════════════
//  BANC « NOUVEAU VENDEUR, DE BOUT EN BOUT » (10 déc. 2026, lot nouveau-vendeur-parfait).
//  Julien : « Je dois pouvoir accueillir des milliers d'utilisateurs sans qu'il y ait aucun souci »,
//  « on comprend à quoi sert l'application », « tout le monde doit pouvoir comprendre »,
//  « des personnes qui prennent VRM juste pour eBay ».
//
//  Un INCONNU joue tout, sur une base et un serveur d'authentification INVENTÉS (aucune donnée réelle,
//  aucune requête hors de la machine), pour TROIS profils :
//    vinted — Vinted seul, avec l'extension ; ebay — eBay seul, SANS extension ; tout — les quatre sites.
//  V  la vitrine (déconnecté) : en un écran, à quoi sert VRM (le titre), pour qui (les sites, dont eBay),
//     combien (le prix des CGV), comment commencer (« Essayer ») ; cinq langues sans clé brute.
//  I  l'inscription : mot de passe faible, e-mail déjà pris ⇒ une phrase dans la langue (jamais l'anglais
//     du serveur) ; compte créé ⇒ « vérifie ta boîte » ; aucune erreur JS.
//  P  les premiers pas (« Bien démarrer ») d'un compte NEUF : QUATRE étapes au plus, seulement celles
//     qui servent (eBay seul : 3, AUCUNE page « extension » ni « premier import ») ; « 1 sur N » juste ;
//     eBay seul : la page des comptes dit « Relie ton compte eBay » et son plein « Relier mon compte
//     eBay » ; un plein par page, rien ne déborde, 44 px au doigt ; on finit par « Ouvrir VRM ».
//  E  les écrans VIDES (Aujourd'hui, Ventes, Achats, Annonces, Argent) : jamais un écran blanc, jamais
//     « undefined/NaN », et pour eBay seul aucun ordre « installe l'extension / ouvre vinted.fr ».
//  A  (11 déc., accueil-vendeurs) sans extension : « Sans l'extension, déjà » ; « Plus tard » écarte pour de bon
//     (jamais relancé, plus de carte) ; Réglages → Bien démarrer dit où il en est.
//  `SHOTS=<dossier>` (défaut : scripts/bancs/captures/nouveau-vendeur-parcours, jamais commité) ;
//  `PROFILS=vinted,ebay,tout` `VUES=390-sombre,390-clair,1512-clair,1512-sombre` `PARTIES=V,I,P,E` ;
//  `BANC_DIST=<dist>` pour juger un autre arbre (origin/main du 10 déc. : ROUGE sur P).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const RAC = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4995;
const ORIGINE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'nouveau-vendeur-parcours');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PROFILS = liste('PROFILS', 'vinted,ebay,tout');
const VUES = liste('VUES', '390-sombre,390-clair,1512-clair,1512-sombre');
const PARTIES = liste('PARTIES', 'V,I,A,P,E');
const VERSION_EXT = JSON.parse(fs.readFileSync(path.join(RAC, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;
const REG = fs.readFileSync(path.join(RAC, 'src', 'accueil-reglages.js'), 'utf8');
const R = { PRIX_MOIS: (/export const PRIX_MOIS = '([^']+)'/.exec(REG) || [])[1] || '16,99', PRIX_PRO_MOIS: (/export const PRIX_PRO_MOIS = '([^']+)'/.exec(REG) || [])[1] || '19,99' };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

let ko = 0, nOk = 0; const defauts = [];
const dit = (bon, quoi, det) => { if (bon) nOk++; else { ko++; defauts.push(quoi + (det !== undefined ? ' — ' + String(det).slice(0, 200) : '')); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(det).slice(0, 300) : ''}`); };
// (20 déc., premiers-pas-sites) Un compte NEUF voit d'abord, une fois, la bienvenue du robot (les sites ouverts) : elle DOIT
// être là, puis « Passer » mène au sommaire de « Bien démarrer » (banc premiers-pas-sites pour la bienvenue elle-même).
const passerBienvenueRobot = async (pg, dit, etq) => {
  const vue = await pg.waitForSelector('[data-pps-accueil]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(vue, `${etq} un compte neuf : la bienvenue du robot (les sites ouverts) s'ouvre d'abord`);
  if (vue) await pg.click('[data-pps-passer]');
  return vue;
};

const UID = '0e0e0e0e-5555-4000-8000-00000000eeee';
const EMAIL = 'inconnu.vendeur@exemple.invalid';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, role: 'authenticated', aud: 'authenticated' })}.banc`;
const session = () => ({ access_token: jeton(UID), refresh_token: 'r', totp: [], expires_at: Date.now() + 864e5, user: { id: UID, email: EMAIL, totp: [], created_at: new Date(Date.now() - 60000).toISOString() } });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.zip': 'application/zip', '.xpi': 'application/x-xpinstall' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// ── La base (PostgREST inventé) ──
const proj = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], al = m[1] || src.split(/->>|->/).pop();
    if (src === 'id' || src === 'owner') { out[al] = row[src]; continue; }
    if (src === 'data') { out[al] = row.data; continue; }
    if (!/^data/.test(src)) { out[al] = row[src] === undefined ? null : row[src]; continue; }
    let v = row.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s];
    out[al] = v == null ? null : (src.includes('->>') ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
const comme = (motif) => new RegExp('^' + String(motif).replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
function filtrer(rows, q) {
  let r = rows;
  for (const [k, v] of q.entries()) {
    if (['select', 'order', 'limit', 'on_conflict', 'offset'].includes(k)) continue;
    if (k === 'or') {
      const alts = v.replace(/^\(|\)$/g, '').match(/id\.(like|in|eq)\.(\([^)]*\)|[^,]+)/g) || [];
      r = r.filter((x) => alts.some((a) => { const m = /^id\.(like|in|eq)\.(.*)$/.exec(a); if (m[1] === 'like') return comme(m[2]).test(x.id); if (m[1] === 'in') return m[2].replace(/^\(|\)$/g, '').split(',').includes(x.id); return x.id === m[2]; }));
      continue;
    }
    const m = /^(eq|like|gte|in)\.(.*)$/.exec(v); if (!m) continue;
    const lire = (x) => { if (!k.startsWith('data')) return x[k]; let o = x.data; for (const s of k.replace(/^data(->>|->)/, '').split(/->>|->/)) o = o == null ? null : o[s]; return o == null ? null : String(o); };
    r = r.filter((x) => { const a = lire(x); if (m[1] === 'eq') return String(a) === m[2]; if (m[1] === 'like') return comme(m[2]).test(String(a)); if (m[1] === 'gte') return String(a) >= decodeURIComponent(m[2]); if (m[1] === 'in') return m[2].replace(/^\(|\)$/g, '').split(',').includes(String(a)); return true; });
  }
  return r;
}
const nouvelleBase = () => ({ lignes: [], comptes: [], ecritures: 0, signup: null });
// `base.signup` : 'faible' | 'pris' | 'ok' — la réponse de GoTrue à l'inscription (forme réelle, en anglais).
async function brancher(pg, base) {
  await pg.route('**/auth/v1/**', (route) => {
    const u = new URL(route.request().url());
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) {
      if (base.signup === 'faible') return j(422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 8 characters.', weak_password: { reasons: ['length'] } });
      if (base.signup === 'pris') return j(422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
      return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: {} });
    }
    if (/\/user$/.test(u.pathname)) return j(200, { id: UID, email: EMAIL });
    return j(200, { access_token: jeton(UID), refresh_token: 'r', expires_in: 3600, user: { id: UID, email: EMAIL } });
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), m = req.method();
    const u = new URL(req.url());
    const json = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, (Array.isArray(d) ? d.length : 1) - 1)}/${Array.isArray(d) ? d.length : 1}` }, body: JSON.stringify(d) });
    if (/\/rpc\//.test(u.pathname)) return json(null);
    if (/vinted_accounts/.test(u.pathname)) return json(m === 'GET' ? base.comptes : []);
    if (!/app_data/.test(u.pathname)) return json([]);
    if (m !== 'GET') {
      base.ecritures++;
      try {
        const b = JSON.parse(req.postData() || 'null');
        const rows = Array.isArray(b) ? b : b && b.id ? [b] : [];
        const eq = /(?:^|&)id=eq\.([^&]*)/.exec(decodeURIComponent(u.search.slice(1)));
        if (m === 'PATCH' && eq && b && b.data) rows.push({ id: eq[1], data: b.data });
        for (const r of rows) { if (!r || !r.id) continue; const i = base.lignes.findIndex((x) => x.id === r.id); const data = r.id === 'main' && i >= 0 ? { ...base.lignes[i].data, ...r.data } : r.data; if (i >= 0) base.lignes[i] = { id: r.id, data }; else base.lignes.push({ id: r.id, data }); }
      } catch (_) {}
      return json(m === 'PATCH' ? [{ id: 'main', owner: UID }] : [], m === 'POST' ? 201 : 200);
    }
    const q = new URLSearchParams(u.search);
    let rows = filtrer(base.lignes.map((x) => ({ ...x, owner: UID })), q);
    if (q.get('limit')) rows = rows.slice(0, Number(q.get('limit')));
    return json(rows.map((x) => proj(x, q.get('select'))));
  });
  await pg.route('**/api/**', (route) => {
    const u = new URL(route.request().url()); const mode = u.searchParams.get('mode') || '';
    const j = (c, b) => route.fulfill({ status: c, contentType: 'application/json', body: JSON.stringify(b) });
    if (mode === 'abonnement') return j(200, { ok: true, proprietaire: false, acces: true, etat: 'essai', jours: 7 });
    if (mode === 'proprietaire') return j(200, { ok: true, proprietaire: false });
    if (mode === 'confidentialite') return j(200, { ok: true, uid: UID });
    return j(200, {});
  });
}
const main = (base) => (base.lignes.find((l) => l.id === 'main') || {}).data || {};

// L'extension simulée (profil vinted / tout) : un pont qui répond, branché à CE compte.
const PONT = ([email, uid, version]) => {
  const etat = () => { try { return localStorage.getItem('banc_ext') || ''; } catch (_) { return ''; } };
  const post = (m) => window.postMessage(m, '*');
  window.__bancExt = (e) => { try { localStorage.setItem('banc_ext', e); } catch (_) {} post({ __vmr: 'ready', version }); };
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (ev.source !== window || !d || typeof d !== 'object' || !etat()) return;
    const connecte = etat() === 'connectee';
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte, expiree: false, email: connecte ? email : '', user_id: connecte ? uid : '', cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte, email: connecte ? email : '', user_id: connecte ? uid : '' }, vinted: null, cmds: {} } });
  });
};

async function ouvrir(nav, { W, sombre, base, connecte = true, langue = 'fr', ext = '' }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 945 } }), userAgent: tel ? UA_IPHONE : UA_CHROME, colorScheme: sombre ? 'dark' : 'light', locale: langue === 'fr' ? 'fr-FR' : langue, timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  const journal = { erreurs: [], horsMachine: [] };
  pg.on('pageerror', (e) => journal.erreurs.push(String(e.message || e).slice(0, 200)));
  pg.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGINE) && !/^(data|blob):/.test(u)) journal.horsMachine.push(r.method() + ' ' + u.slice(0, 120)); });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { const u = r.request().url(); if (/supabase\.co|\/api\//.test(u)) return r.fallback(); return r.fulfill({ status: 204, body: '' }); });
  await pg.addInitScript(([s, sombre, connecte, langue, ext]) => {
    try {
      if (window.top !== window) return;
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.clear();
        if (connecte) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('schema_cloisonne', '1'); }
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        if (langue !== 'fr') localStorage.setItem('vrm_langue', langue);
        if (ext) localStorage.setItem('banc_ext', ext);
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [session(), sombre, connecte, langue, ext]);
  await pg.addInitScript(PONT, [EMAIL, UID, VERSION_EXT]);
  await brancher(pg, base);
  return { ctx, pg, journal, tel };
}
const attendre = async (pg, fn, ms = 20000, pas = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch (_) {} await pg.waitForTimeout(pas); } return false; };
const shot = (pg, nom) => pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {});
const RAW = /\b(dm|pn|tvb|oanv|accueil|auth|cx|v2v)\.[a-z][a-zA-Z]*\.[a-zA-Z.]+|undefined|NaN|\[object|Invalid Date/;

// Le parcours vu : pleins visibles, débordement, cibles.
const MESURE = (pg) => pg.evaluate(() => {
  const Rr = document.querySelector('[data-parcours-nouveau]');
  if (!Rr) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const pleins = [...Rr.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const deborde = document.documentElement.scrollWidth > innerWidth + 1;
  const petits = [...Rr.querySelectorAll('button, a[href], [role="switch"]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 24) || e.getAttribute('aria-label') || '?', Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => Math.min(w, h) < 43.5);
  // LE plein de la page : 54 px ; (21 déc., décisions du 21 déc.) rayon 12, jamais une pilule ni le blanc v4 (le bouton plein de l'app).
  const pl = Rr.querySelector('[data-pn-plein]'); const ps = pl ? getComputedStyle(pl) : null; const pr = pl ? pl.getBoundingClientRect() : null;
  const plein = pl ? { h: Math.round(pr.height), rayon: parseFloat(ps.borderTopLeftRadius) || 0, fond: ps.backgroundColor, variante: pl.getAttribute('data-n-variante') } : null;
  // (10 déc., revue du coordinateur — « trop d'écriture ») Les blocs de texte VISIBLES de plus de 12 mots (une feuille « ? » ouverte exceptée).
  const longs = [...Rr.querySelectorAll('p, li, h1, h2, h3, span, div, label')].filter((e) => vis(e) && ![...e.children].some((c) => /^(P|DIV|LI|UL|OL)$/.test(c.tagName)) && !e.closest('[data-feuille-aide], [role="dialog"]'))
    .map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t.split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)).length > 12);
  return { pleins, deborde, petits, plein, texte: Rr.innerText, longs: [...new Set(longs)] };
});
const etapeVue = (pg) => pg.getAttribute('[data-parcours-nouveau]', 'data-pn-etape').catch(() => null);
const rangVu = (pg) => pg.getAttribute('[data-parcours-nouveau]', 'data-pn-rang').catch(() => null);
async function juger(pg, etq, nom, tel) {
  await pg.waitForTimeout(400);
  const me = await MESURE(pg);
  dit(me && me.pleins === 1, `${etq} ${nom} : un plein, un seul`, me && me.pleins);
  dit(me && !me.deborde, `${etq} ${nom} : rien ne déborde`);
  if (tel) dit(me && me.petits.length === 0, `${etq} ${nom} : chaque cible fait 44 px`, me && JSON.stringify(me.petits));
  dit(me && !RAW.test(me.texte), `${etq} ${nom} : aucune clé de traduction ni « undefined »`, me && (me.texte.match(RAW) || [''])[0]);
  dit(me && me.plein && Math.abs(me.plein.h - 54) <= 1 && me.plein.rayon <= 12 && me.plein.variante === 'plein' && me.plein.fond !== 'rgb(255, 255, 255)' && me.plein.fond !== 'rgb(245, 245, 247)', `${etq} ${nom} : le plein est LE bouton plein de l'app (54 px, rayon ≤ 12, jamais une pilule blanche)`, me && JSON.stringify(me.plein));
  dit(me && me.longs.length === 0, `${etq} ${nom} : aucun texte visible de plus de 12 mots`, me && me.longs.slice(0, 3).join(' | '));
  return me;
}

// ════════════════════════════════════════════════════════════════════════════
//  V — LA VITRINE
async function partieVitrine(nav, W, sombre) {
  const etq = `[V ${W} ${sombre ? 'sombre' : 'clair'}]`;
  const base = nouvelleBase();
  const { ctx, pg, journal } = await ouvrir(nav, { W, sombre, base, connecte: false });
  await pg.goto(ORIGINE + '/', { waitUntil: 'domcontentloaded' });
  const ok = await pg.waitForSelector('[data-section="hero"] h1', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ok, `${etq} la page publique s'ouvre`);
  if (!ok) { await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-01-vitrine-RATE`); await ctx.close(); return; }
  await pg.waitForTimeout(700);
  const vu = await pg.evaluate(() => {
    const dansEcran = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1; };
    const hero = document.querySelector('[data-section="hero"]');
    const cta = [...document.querySelectorAll('[data-cta="inscription"], [data-cta-nav="inscription"]')].find(dansEcran);
    const prix = document.querySelector('[data-prix-ligne]');
    // Le texte du PREMIER écran seulement (ce qu'on lit en 5 secondes).
    const t = [...hero.querySelectorAll('h1, p, span, a, li, div')].filter((e) => e.children.length === 0 && dansEcran(e)).map((e) => e.textContent).concat([...hero.querySelectorAll('.av-marque-site')].filter(dansEcran).map((e) => e.textContent)).concat([...hero.querySelectorAll('[role="img"][aria-label]')].filter(dansEcran).map((e) => e.getAttribute('aria-label'))).join(' ');   // un logo (eBay) se lit par son nom
    // (v4) Les quatre sites sur UNE ligne (même haut, à 2 px près) ; le fond de page noir v4 (#0B0B0D).
    const sites = [...document.querySelectorAll('.av-marque-site')].map((e) => Math.round(e.getBoundingClientRect().top));
    const uneLigne = sites.length >= 4 && Math.max(...sites) - Math.min(...sites) <= 2;
    const fond = getComputedStyle(document.querySelector('.av') || document.body).backgroundColor;
    return { uneLigne, fond, h1: dansEcran(hero.querySelector('h1')), cta: !!cta, prix: dansEcran(prix), prixTxt: prix ? prix.textContent : '', t, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  dit(vu.h1, `${etq} À QUOI SERT VRM : le titre est dans le premier écran`);
  dit(/eBay/.test(vu.t) && /Vinted/.test(vu.t), `${etq} POUR QUI : les sites (dont eBay) se lisent sans défiler`, vu.t.slice(-200));
  dit(vu.prix && vu.prixTxt.includes(R.PRIX_MOIS), `${etq} COMBIEN : « ${R.PRIX_MOIS} € » dans le premier écran`, vu.prixTxt);
  dit(vu.cta, `${etq} COMMENT COMMENCER : « Essayer » visible sans défiler`);
  dit(!vu.deborde, `${etq} rien ne déborde`);
  dit(vu.uneLigne, `${etq} les quatre sites sur une seule ligne`);
  dit(vu.fond === 'rgb(11, 11, 13)', `${etq} le noir v4 (#0B0B0D), plus l'ardoise`, vu.fond);
  dit(!RAW.test(vu.t), `${etq} aucune clé brute`, (vu.t.match(RAW) || [''])[0]);
  // (10 déc., revue du coordinateur) La vitrine SOBRE : aucun paragraphe, l'aperçu droit, deux lignes de prix, 3 · 3 · 3, pied légal.
  await pg.waitForFunction(() => { const e = document.querySelector('[data-scene-haut] [data-ecran]'); return e && e.getAttribute('data-ecran') !== 'attente'; }, null, { timeout: 15000 }).catch(() => {});
  const v4 = await pg.evaluate(() => {
    const rendu = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden'; };
    // Un texte LU : chaque bloc de texte rendu (un <details> fermé ne rend pas sa réponse : c'est le « ? »).
    // Un bloc de texte = un élément dont les enfants sont tous en ligne (un conteneur de blocs n'est pas un paragraphe).
    const enLigne = (e) => [...e.children].every((c) => /^inline/.test(getComputedStyle(c).display) && !/^(P|DIV|UL|OL|LI|H[1-6])$/.test(c.tagName));
    const longs = [...document.querySelectorAll('.av p, .av li, .av h1, .av h2, .av h3, .av figcaption, .av summary, .av .av-prereq, .av [data-prix-ligne-offre]')].filter(enLigne)
      .filter(rendu).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t.split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)).length > 12);
    const tel = document.querySelector('[data-scene-haut] .av-tel-haut'); const ts = tel && getComputedStyle(tel); const tr = tel && tel.getBoundingClientRect();
    const ecran = document.querySelector('[data-scene-haut] [data-ecran]');
    const img = document.querySelector('[data-scene-haut] img');
    const lignes = [...document.querySelectorAll('[data-prix-ligne-offre]')].map((e) => ({ o: e.getAttribute('data-prix-ligne-offre'), t: e.textContent, top: Math.round(e.getBoundingClientRect().top) }));
    const benefs = [...document.querySelectorAll('[data-idee]')].filter(rendu).map((e) => !!e.querySelector('svg'));
    const etapes = document.querySelectorAll('.av-etapes > li').length;
    const questions = document.querySelectorAll('[data-question]').length;
    const pied = [...document.querySelectorAll('.av-pied a')].map((a) => a.getAttribute('href'));
    const texte = document.querySelector('.av-hero-texte').getBoundingClientRect(), scene = document.querySelector('[data-scene-haut]').getBoundingClientRect();
    const b = document.querySelector('[data-section="hero"] [data-cta="inscription"]'); const bs = getComputedStyle(b); const bx = document.querySelector('[data-section="hero"] [data-cta="exemple"]'); const bxs = getComputedStyle(bx);
    return {
      longs, bureau: !!document.querySelector('.av-ecran-bureau'),
      tel: tel ? { transform: ts.transform, w: Math.round(tr.width), gauche: Math.round(tr.left), droite: Math.round(tr.right) } : null,
      ecran: ecran && ecran.getAttribute('data-ecran'), img: img ? img.naturalWidth : 0, lignes, benefs, etapes, questions, pied,
      cote: { texteDroite: Math.round(texte.right), sceneGauche: Math.round(scene.left), sceneHaut: Math.round(scene.top), texteHaut: Math.round(texte.top) },
      plein: { fond: bs.backgroundColor, rayon: parseFloat(bs.borderTopLeftRadius), h: Math.round(b.getBoundingClientRect().height) }, second: { fond: bxs.backgroundColor, rayon: parseFloat(bxs.borderTopLeftRadius) },
    };
  });
  dit(v4.longs.length === 0, `${etq} AUCUN paragraphe : pas un texte visible de plus de 12 mots (hors « ? » replié)`, v4.longs.slice(0, 3).join(' | '));
  dit(!v4.bureau && v4.tel && v4.tel.transform === 'none' && v4.tel.gauche >= 0 && v4.tel.droite <= W, `${etq} l'aperçu : UN téléphone droit, entier, sans ordinateur derrière`, JSON.stringify(v4.tel));
  dit(v4.ecran === 'ok' && v4.img >= 700, `${etq} l'aperçu : la capture de l'app est chargée (jamais un cadre vide)`, `${v4.ecran} · ${v4.img}`);
  const [ls, lp] = [v4.lignes.find((l) => l.o === 'solo'), v4.lignes.find((l) => l.o === 'pro')];
  dit(ls && lp && ls.t.includes(R.PRIX_MOIS) && lp.t.includes(R.PRIX_PRO_MOIS) && /Solo/.test(ls.t) && /Pro/.test(lp.t) && lp.top > ls.top, `${etq} les prix : Solo ${R.PRIX_MOIS} € puis Pro ${R.PRIX_PRO_MOIS} €, deux lignes`, JSON.stringify(v4.lignes));
  dit(v4.benefs.length === 3 && v4.benefs.every(Boolean), `${etq} trois bénéfices, chacun avec son icône`, JSON.stringify(v4.benefs));
  dit(v4.etapes === 3, `${etq} « Comment ça marche » : trois étapes`, v4.etapes);
  dit(v4.questions === 3, `${etq} trois questions (risque, eBay seul, arrêt)`, v4.questions);
  dit(['/legal/cgv.html', '/legal/cgu.html', '/legal/confidentialite.html', '/legal/mentions-legales.html'].every((h) => v4.pied.includes(h)), `${etq} le pied légal (CGV, CGU, confidentialité, mentions)`, v4.pied.join(' '));
  if (W > 1000) dit(v4.cote.texteDroite <= v4.cote.sceneGauche, `${etq} 1512 : le texte à gauche, l'aperçu à droite`, JSON.stringify(v4.cote));
  dit(v4.plein.h >= 52 && v4.plein.rayon >= 24 && (sombre ? v4.plein.fond === 'rgb(245, 245, 247)' : true) && v4.second.rayon >= 24 && v4.second.fond !== v4.plein.fond,
    `${etq} bouton principal = pilule ${sombre ? 'blanche' : 'pleine'}, secondaire = pilule sombre`, JSON.stringify([v4.plein, v4.second]));
  await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-01-vitrine`);
  await pg.screenshot({ path: path.join(SHOTS, `${W}-${sombre ? 'sombre' : 'clair'}-01-vitrine-entiere.png`), fullPage: true }).catch(() => {});
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}
async function partieLangues(nav) {
  const vus = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const base = nouvelleBase();
    const { ctx, pg } = await ouvrir(nav, { W: 390, sombre: true, base, connecte: false, langue: l });
    await pg.goto(ORIGINE + '/', { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-section="hero"] h1', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(900);
    const h1 = await pg.locator('[data-section="hero"] h1').innerText().catch(() => '');
    const tout = await pg.locator('[data-section="hero"]').innerText().catch(() => '');
    vus[l] = h1;
    dit(h1.trim().length > 8 && !RAW.test(tout), `[V langue ${l}] le premier écran est écrit, sans clé brute`, h1 || tout.match(RAW));
    if (l !== 'fr') await shot(pg, `390-sombre-01-vitrine-${l}`);
    await ctx.close();
  }
  dit(new Set(Object.values(vus)).size === 5, '[V langues] cinq titres différents (rien ne reste en français)', JSON.stringify(vus));
}

// ════════════════════════════════════════════════════════════════════════════
//  I — L'INSCRIPTION
async function partieInscription(nav, W, sombre) {
  const etq = `[I ${W} ${sombre ? 'sombre' : 'clair'}]`;
  const base = nouvelleBase();
  const { ctx, pg, journal } = await ouvrir(nav, { W, sombre, base, connecte: false });
  await pg.goto(ORIGINE + '/', { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-cta="inscription"]', { timeout: 30000 }).catch(() => {});
  await pg.click('[data-cta="inscription"]').catch(() => {});
  const form = await pg.waitForSelector('#vrm-cx-password', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(form, `${etq} « Essayer » ouvre l'inscription`);
  if (!form) { await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-02-inscription-RATE`); await ctx.close(); return; }
  await pg.waitForTimeout(500);
  await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-02-inscription`);
  const essayer = async (cas, mdp) => {
    base.signup = cas;
    await pg.fill('input[type="email"]', EMAIL);
    await pg.fill('#vrm-cx-password', mdp);
    await pg.click('[data-auth-valider]');
    await pg.waitForTimeout(1200);
    return pg.evaluate(() => { const e = document.querySelector('#vrm-cx-erreur'); const s = [...document.querySelectorAll('[role="status"], [role="alert"]')].map((x) => x.innerText).join(' | '); return { err: e ? e.innerText : '', tout: s, corps: document.body.innerText.slice(0, 3000) }; });
  };
  const anglais = /already registered|Password should|weak_password|user_already_exists/i;
  const f = await essayer('faible', 'Abcdefgh1!');
  dit((f.err || f.tout).trim().length > 5 && !anglais.test(f.corps), `${etq} mot de passe refusé : une phrase en français, jamais l'anglais du serveur`, f.err || f.tout);
  await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-03-inscription-faible`);
  const p = await essayer('pris', 'Un-mot-de-passe-solide-42');
  dit((p.err || p.tout).trim().length > 5 && !anglais.test(p.corps), `${etq} e-mail déjà pris : une phrase claire, jamais l'anglais du serveur`, p.err || p.tout);
  await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-04-inscription-pris`);
  const o = await essayer('ok', 'Un-mot-de-passe-solide-42');
  dit(/confirm/i.test(o.tout) && o.corps.includes(EMAIL), `${etq} compte créé : « confirme ton e-mail », SON adresse écrite`, (o.tout || o.corps).slice(0, 200));
  // Un inconnu qui vient de créer son compte ne lit pas « Content de te revoir » (mesuré : c'était le titre avant le 10 déc.).
  const titre = await pg.locator('.vrm-cx-titre').innerText().catch(() => '');
  dit(!/revoir/i.test(titre) && (await pg.getAttribute('.vrm-cx-titre', 'data-cx-titre').catch(() => '')) === 'presque', `${etq} compte créé : le titre dit « Plus qu'une étape », jamais « Content de te revoir »`, titre);
  await shot(pg, `${W}-${sombre ? 'sombre' : 'clair'}-05-inscription-mail`);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
//  P + E — PREMIERS PAS ET ÉCRANS VIDES, PAR PROFIL
const SITES_PROFIL = { vinted: ['vinted'], ebay: ['ebay'], tout: ['vinted', 'ebay'] };   // (27 déc.) les sites ouverts aux clients
const ATTENDU = { vinted: ['plateformes', 'extension', 'comptes', 'etiquetage'], ebay: ['plateformes', 'comptes', 'etiquetage'], tout: ['plateformes', 'extension', 'comptes', 'etiquetage'] };
async function partieProfil(nav, profil, W, sombre) {
  const nomVue = `${W}-${sombre ? 'sombre' : 'clair'}`;
  const etq = `[P ${profil} ${nomVue}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  const { ctx, pg, journal } = await ouvrir(nav, { W, sombre, base, ext: profil === 'ebay' ? '' : 'connectee' });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  await passerBienvenueRobot(pg, dit, etq);
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="sommaire"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} un compte neuf : « Bien démarrer » s'ouvre seul`);
  if (!ouvert) { await shot(pg, `${nomVue}-${profil}-10-RATE`); await ctx.close(); return; }
  const m0 = await juger(pg, etq, 'sommaire', tel);
  dit(m0 && /VRM/.test(m0.texte) && /(ventes|colis|compta)/i.test(m0.texte), `${etq} le sommaire dit À QUOI SERT VRM (ventes, colis, compta)`, m0 && m0.texte.slice(0, 160));
  await shot(pg, `${nomVue}-${profil}-10-sommaire`);

  // 1. Tes sites
  await pg.click('[data-pn-plein]');
  await attendre(pg, async () => (await etapeVue(pg)) === 'plateformes', 6000);
  const voulus = SITES_PROFIL[profil];
  await pg.waitForSelector('[data-pn-site="vinted"]', { timeout: 10000 }).catch(() => {});
  await pg.waitForTimeout(300);
  // D'abord cocher ce qu'il veut, ensuite décocher le reste (un choix vide est refusé : jamais zéro site entre deux touchers).
  // Coché = la coche dessinée de la rangée (`.n-rangee-coche`).
  const estCoche = (s) => pg.$eval(`[data-pn-site="${s}"]`, (e) => !!e.querySelector('.n-rangee-coche, [data-dm-coche="1"]')).catch(() => false);
  for (const s of voulus) if (!(await estCoche(s))) { await pg.click(`[data-pn-site="${s}"]`); await pg.waitForTimeout(150); }
  for (const s of ['vinted', 'leboncoin', 'ebay', 'vestiaire']) if (!voulus.includes(s) && (await estCoche(s))) { await pg.click(`[data-pn-site="${s}"]`); await pg.waitForTimeout(150); }
  const coches = await pg.$$eval('[data-pn-site]', (l) => l.filter((x) => x.querySelector('.n-rangee-coche, [data-dm-coche="1"]')).map((x) => x.getAttribute('data-pn-site')));
  dit(coches.join() === voulus.join(), `${etq} ses sites cochés à l'écran`, coches.join());
  await juger(pg, etq, 'tes sites', tel); await shot(pg, `${nomVue}-${profil}-11-sites`);
  const rangSites = await rangVu(pg);
  await pg.click('[data-pn-plein]');
  await attendre(pg, async () => !!main(base).vrm_plateformes_affichees, 8000);
  dit(JSON.stringify((main(base).vrm_plateformes_affichees || {}).sites) === JSON.stringify(voulus), `${etq} ses sites ÉCRITS dans SA base`, JSON.stringify(main(base).vrm_plateformes_affichees));
  await pg.waitForTimeout(1500);

  // Les pages traversées jusqu'à « Tout est prêt » (sans jamais boucler).
  const vues = ['plateformes'], rangs = [rangSites];
  for (let k = 0; k < 8; k++) {
    const e = await etapeVue(pg);
    if (!e || e === 'pret' || e === 'sommaire') break;
    // (24 déc.) « VRM sur ton écran d'accueil » n'est pas une étape comptée : traversée, jamais listée (banc accueil-installation).
    if (vues[vues.length - 1] !== e && e !== 'ecran') { vues.push(e); rangs.push(await rangVu(pg)); }
    const me = await juger(pg, etq, `page « ${e} »`, tel);
    await shot(pg, `${nomVue}-${profil}-12-${vues.length}-${e}`);
    if (e === 'comptes' && profil === 'ebay') {
      const plein = await pg.locator('[data-pn-plein]').innerText().catch(() => '');
      dit(/eBay/.test(plein), `${etq} eBay seul : le plein de la page des comptes relie eBay`, plein);
      dit(me && /eBay/.test(me.texte.split('\n').slice(0, 4).join(' ')) && !/Ouvre chaque site/.test(me.texte), `${etq} eBay seul : la page dit « Relie ton compte eBay » (pas « Ouvre tes sites »)`, me && me.texte.slice(0, 160));
    }
    if (profil === 'ebay') dit(me && !/install\w*\s+(l[’']|une |ton |ta )?extension|ouvr(e|ir) vinted/i.test(me.texte), `${etq} eBay seul : la page « ${e} » ne parle pas d'extension`, me && (me.texte.match(/.{0,40}extension.{0,40}/i) || [''])[0]);
    if (e === 'etiquetage') {
      await pg.waitForSelector('[data-etiquetage-choix="qui:vrm"]', { timeout: 10000 }).catch(() => {});
      await pg.click('[data-etiquetage-choix="qui:vrm"]').catch(() => {});
      await pg.click('[data-etiquetage-choix="support:main"]').catch(() => {});
      await pg.waitForTimeout(600);
      await pg.click('[data-pn-plein]');
    } else if (await pg.locator('[data-dm-passer]').count()) await pg.click('[data-dm-passer]');
    else await pg.click('[data-pn-plein]');
    await attendre(pg, async () => (await etapeVue(pg)) !== e, 6000);
  }
  dit(JSON.stringify(vues) === JSON.stringify(ATTENDU[profil]), `${etq} les étapes traversées : SEULEMENT celles qui servent (${ATTENDU[profil].length})`, vues.join(' → '));
  const totaux = [...new Set(rangs.map((r) => String(r || '').split('/')[1]))];
  dit(totaux.length === 1 && Number(totaux[0]) === ATTENDU[profil].length && Number(totaux[0]) <= 4, `${etq} « Étape n sur N » : N = ${ATTENDU[profil].length}, 4 au plus`, rangs.join(' '));
  dit((await etapeVue(pg)) === 'pret', `${etq} on arrive à « Tout est prêt »`, await etapeVue(pg));
  const mp = await juger(pg, etq, 'tout est prêt', tel);
  if (profil === 'ebay') dit(mp && !/import|extension/i.test(mp.texte), `${etq} eBay seul : « Tout est prêt » sans extension ni import Vinted`, mp && mp.texte.slice(0, 200));
  await shot(pg, `${nomVue}-${profil}-13-pret`);
  await pg.click('[data-pn-plein]');
  dit(await pg.waitForSelector('[data-parcours-nouveau]', { state: 'detached', timeout: 8000 }).then(() => true).catch(() => false), `${etq} « Ouvrir VRM » ferme le parcours`);
  await pg.waitForTimeout(1500);
  dit(main(base).vrm_parcours_nouveau && main(base).vrm_parcours_nouveau.fini === true, `${etq} le parcours est noté fini`);

  // E — les écrans vides
  if (PARTIES.includes('E')) {
    for (const [tab, nom] of [['journee', 'aujourdhui'], ['ventes', 'ventes'], ['achats', 'achats'], ['annonces', 'annonces'], ['compta', 'argent']]) {
      await pg.goto(ORIGINE + `/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(4500);
      const v = await pg.evaluate(() => {
        const zone = document.querySelector('.vrm-main, main') || document.body;
        const t = zone.innerText || '';
        // Le texte du CORPS seulement : ni la barre d'onglets, ni le titre, ni les ronds du haut (un squelette sans fin n'a pas de texte).
        const hors = (el) => !!el.closest('nav, header, [role="tablist"], [role="navigation"], h1, button[aria-label]');
        const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
        let corps = '';
        for (let x = w.nextNode(); x; x = w.nextNode()) { const el = x.parentElement; if (!el || hors(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) continue; corps += ' ' + x.textContent; }
        return { t, n: corps.replace(/\s+/g, ' ').trim().length, parcours: !!document.querySelector('[data-parcours-nouveau]'), deborde: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      dit(v.n >= 20, `${etq} ${nom} vide : jamais un écran blanc ni un squelette sans fin (du texte dans le corps)`, v.n);
      dit(!RAW.test(v.t), `${etq} ${nom} vide : ni « undefined », ni clé brute`, (v.t.match(RAW) || [''])[0]);
      dit(!v.deborde, `${etq} ${nom} vide : rien ne déborde`);
      if (profil === 'ebay') dit(!/installe[rz]? (l[’']|ton |ta )?extension|avec l[’']extension|ouvr(e|ir) vinted|vinted\.fr/i.test(v.t), `${etq} ${nom} vide : n'exige ni l'extension ni Vinted d'un vendeur eBay`, (v.t.match(/.{0,50}(extension|vinted\.fr|ouvr(e|ir) vinted).{0,50}/i) || [''])[0]);
      // (10 déc., revue du coordinateur) Ventes vide : UNE phrase courte, UNE action, le plein blanc v4 (pilule de 54) ;
      // eBay sans Vinted ⇒ « Publier ma première annonce », sinon « Relier un compte » (12 déc. : le même mot partout). Aucun texte de plus de 12 mots.
      if (nom === 'ventes') {
        await pg.waitForSelector('[data-ux-vide-ecran="ventes"] .n-v4-plein', { timeout: 10000 }).catch(() => {});
        const vv = await pg.evaluate(() => {
          const h = document.querySelector('[data-ux-vide-ecran="ventes"]');
          if (!h) return null;
          const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
          const pleins = [...h.querySelectorAll('.n-v4-plein')].filter(vis);
          const boutons = [...h.querySelectorAll('button')].filter(vis);
          const longs = [...h.querySelectorAll('p, span, div')].filter((e) => vis(e) && e.children.length === 0).map((e) => e.textContent.trim()).filter((t) => t.split(/\s+/).length > 12);
          const p = pleins[0]; const r = p && p.getBoundingClientRect(); const s = p && getComputedStyle(p);
          return { pleins: pleins.length, boutons: boutons.length, texte: p ? p.textContent.trim() : '', w: r ? Math.round(r.width) : 0, lisible: p ? p.querySelector('.n-v4-plein-txt').getBoundingClientRect().width > 40 : false, h: r ? Math.round(r.height) : 0, rayon: s ? parseFloat(s.borderTopLeftRadius) : 0, longs };
        });
        const attendu = profil === 'ebay' ? /Publier ma première annonce/ : /Relier un (site|compte)/;
        dit(vv && vv.pleins === 1 && vv.boutons === 1 && attendu.test(vv.texte) && vv.w >= 200 && vv.lisible && vv.h >= 53 && vv.rayon >= 26, `${etq} ventes vide : UNE action, la pilule blanche « ${profil === 'ebay' ? 'Publier ma première annonce' : 'Relier un site'} »`, JSON.stringify(vv));
        dit(vv && vv.longs.length === 0, `${etq} ventes vide : aucun texte de plus de 12 mots`, vv && vv.longs.join(' | '));
      }
      await shot(pg, `${nomVue}-${profil}-2-${nom}-vide`);
    }
  }
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  dit(journal.horsMachine.filter((x) => !/supabase\.co|\/api\//.test(x)).every((x) => /^GET /.test(x)), `${etq} rien n'est ENVOYÉ hors de la machine`);
  await ctx.close();
}

// ════════════════════════════════════════════════════════════════════════════
//  A — ACCUEILLIR (11 déc., accueil-vendeurs — Julien : « jamais relancé une fois écarté », « l'état où j'en suis
//  visible dans Réglages », « dire clairement ce qui marche sans l'extension »). Un vendeur Vinted SANS extension :
//  A1 la page de l'extension dit ce qui marche déjà sans elle (eBay, Importer mon stock) ;
//  A2 « Plus tard » : noté écarté dans SA base ; rechargé, le parcours ne se rouvre PAS et Ma journée n'a plus sa carte ;
//  A3 Réglages → Bien démarrer dit « Mis de côté : L'extension ».
async function partieAccueil(nav, W, sombre) {
  const nomVue = `${W}-${sombre ? 'sombre' : 'clair'}`;
  const etq = `[A ${nomVue}]`;
  const tel = W < 600;
  const base = nouvelleBase();
  const { ctx, pg, journal } = await ouvrir(nav, { W, sombre, base, ext: '' });
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  await passerBienvenueRobot(pg, dit, etq);
  const ouvert = await pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="sommaire"]', { timeout: 40000 }).then(() => true).catch(() => false);
  dit(ouvert, `${etq} un compte neuf : « Bien démarrer » s'ouvre seul`);
  if (!ouvert) { await shot(pg, `${nomVue}-A-RATE`); await ctx.close(); return; }
  await pg.click('[data-pn-plein]');
  await attendre(pg, async () => (await etapeVue(pg)) === 'plateformes', 6000);
  await pg.waitForSelector('[data-pn-site="vinted"]', { timeout: 10000 }).catch(() => {});
  const estCoche = (s) => pg.$eval(`[data-pn-site="${s}"]`, (e) => !!e.querySelector('.n-rangee-coche, [data-dm-coche="1"]')).catch(() => false);
  if (!(await estCoche('vinted'))) await pg.click('[data-pn-site="vinted"]');
  for (const x of ['leboncoin', 'ebay', 'vestiaire']) if (await estCoche(x)) await pg.click(`[data-pn-site="${x}"]`);
  await pg.click('[data-pn-plein]');
  const surExt = await attendre(pg, async () => (await etapeVue(pg)) === 'extension', 10000);
  dit(surExt, `${etq} Vinted ⇒ la page de l'extension`, await etapeVue(pg));
  await pg.waitForTimeout(800);
  const sans = await pg.evaluate(() => {
    const g = document.querySelector('[data-dm-sans-ext]');
    if (!g) return null;
    const r = g.getBoundingClientRect();
    return { rangs: [...g.querySelectorAll('[data-dm-sans]')].map((e) => e.getAttribute('data-dm-sans')), texte: g.innerText, h: Math.round(r.height) };
  });
  // (30 déc., Julien) Vinted seul coché : eBay n'est PAS proposé (un site qu'il n'a pas choisi n'apparaît nulle part).
  dit(sans && sans.rangs.join() === 'importer', `${etq} A1 « Sans l'extension, déjà » : Importer mon stock, jamais eBay (pas coché)`, sans && JSON.stringify(sans));
  await juger(pg, etq, 'extension (sans elle)', tel);
  await pg.$eval('[data-dm-sans-ext]', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
  await pg.waitForTimeout(300);
  await shot(pg, `${nomVue}-A1-extension-sans`);
  // A2 — « Plus tard » écarte pour de bon.
  await pg.click('[data-pn-plus-tard]');
  dit(await pg.waitForSelector('[data-parcours-nouveau]', { state: 'detached', timeout: 8000 }).then(() => true).catch(() => false), `${etq} A2 « Plus tard » ferme le parcours`);
  dit(await attendre(pg, async () => !!(main(base).vrm_parcours_nouveau && main(base).vrm_parcours_nouveau.plusTard), 8000), `${etq} A2 écarté : noté dans SA base`, JSON.stringify(main(base).vrm_parcours_nouveau));
  await pg.goto(ORIGINE + '/?tab=journee', { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(9000);
  const apres = await pg.evaluate(() => ({ parcours: !!document.querySelector('[data-parcours-nouveau]'), carte: !!document.querySelector('[data-pn-carte]'), bulle: [...document.querySelectorAll('[data-visite]')].some((e) => e.getClientRects().length), corps: (document.querySelector('.vrm-main, main') || document.body).innerText.length }));
  dit(apres.corps > 20 && !apres.parcours, `${etq} A2 rechargé : le parcours ne se rouvre PAS`, JSON.stringify(apres));
  dit(!apres.carte, `${etq} A2 rechargé : plus de carte « Continuer » sur Ma journée`, JSON.stringify(apres));
  dit(!apres.bulle, `${etq} A2 écarté : aucune bulle de visite ne surgit derrière`, JSON.stringify(apres));
  await shot(pg, `${nomVue}-A2-journee-apres-ecarte`);
  // A3 — Réglages dit où il en est.
  await pg.goto(ORIGINE + '/?tab=settings', { waitUntil: 'domcontentloaded' }).catch(() => {});
  // Une page qui ne répond plus ne doit pas figer le banc : chaque lecture a sa limite (rouge, jamais suspendu).
  const borne = (p, ms = 8000) => Promise.race([p, new Promise((r) => setTimeout(() => r('__fige'), ms))]);
  let ou = null, fige = 0;
  for (let k = 0; k < 12 && !ou; k++) {
    await pg.waitForTimeout(900);
    ou = await borne(pg.evaluate(() => { const e = [...document.querySelectorAll('[data-pn-ou]')].find((x) => x.getClientRects().length); return e ? { cle: e.getAttribute('data-pn-ou'), etape: e.getAttribute('data-pn-ou-etape'), texte: e.innerText } : null; }));
    if (ou === '__fige') { ou = null; fige++; continue; }
    // La sous-page glisse : pendant son entrée, le texte peut se lire vide. On relit, sans recliquer.
    if (ou && !String(ou.texte || '').trim() && k < 11) { ou = null; continue; }
    if (ou) break;
    const cle = await borne(pg.evaluate(() => {
      const vis = (x) => x.getClientRects().length;
      const sous = [...document.querySelectorAll('[data-sous-ouvrir="aide-revoir"]')].find(vis);
      if (sous) { sous.click(); return 'sous'; }
      const cat = [...document.querySelectorAll('[data-categorie-ouvrir]')].find((x) => vis(x) && / (bien-demarrer|aide-revoir) /.test(x.getAttribute('data-categorie-contient') || ''));
      if (cat) { cat.click(); return 'cat'; }
      return '';
    }));
    if (cle === '__fige') fige++;
  }
  dit(fige === 0, `${etq} A3 Réglages répond (aucune lecture figée)`, fige);
  dit(ou && ou.cle === 'ecarte' && ou.etape === 'extension' && /extension/i.test(ou.texte), `${etq} A3 Réglages → Bien démarrer : « Mis de côté : L'extension »`, JSON.stringify(ou));
  if (ou) { await borne(pg.$eval('[data-pn-ou]', (e) => e.scrollIntoView({ block: 'center' })).catch(() => {})); await pg.waitForTimeout(300); }
  await borne(shot(pg, `${nomVue}-A3-reglages-ou`), 15000);
  dit(journal.erreurs.length === 0, `${etq} aucune erreur JS`, journal.erreurs.join(' | '));
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const vues = VUES.map((v) => { const [w, t] = v.split('-'); return { W: Number(w), sombre: t === 'sombre' }; });
    if (PARTIES.includes('V')) { for (const v of vues) await partieVitrine(nav, v.W, v.sombre); await partieLangues(nav); }
    if (PARTIES.includes('I')) { for (const v of vues.filter((x) => !x.sombre || x.W < 600)) await partieInscription(nav, v.W, v.sombre); }
    if (PARTIES.includes('A')) { for (const v of vues) await partieAccueil(nav, v.W, v.sombre); }
    if (PARTIES.includes('P')) {
      for (const profil of PROFILS) for (const v of vues) {
        // Le profil complet à 390 sombre et 1512 clair ; les autres vues pour Vinted seul (le plus fréquent).
        if (profil !== 'vinted' && !((v.W < 600 && v.sombre) || (v.W >= 600 && !v.sombre))) continue;
        await partieProfil(nav, profil, v.W, v.sombre);
      }
    }
  } catch (e) { dit(false, 'le banc a planté', e && e.stack); }
  await nav.close(); srv.close();
  console.log(`\n${nOk} vert(s), ${ko} rouge(s). Captures : ${SHOTS}`);
  if (ko) { console.log('ROUGES :\n - ' + defauts.join('\n - ')); process.exit(1); }
})();
