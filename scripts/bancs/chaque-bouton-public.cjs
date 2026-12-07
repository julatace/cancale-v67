// ═════════════════════════════════════════════════════════════════════════════
//  BANC ROBOT « CHAQUE BOUTON MARCHE » — LES PAGES SANS CONNEXION (4 déc., chantier A4 audit-site-4).
//  Le robot `chaque-bouton.cjs` vit DANS l'app connectée ; celui-ci parcourt ce que voit un visiteur : la page d'accueil
//  publique, l'écran de connexion, l'inscription, le mot de passe oublié, les pages légales, l'aide, l'état du service.
//  Faux service d'authentification (aucun compte réel), Internet coupé, rien n'écrit nulle part.
//
//  Chaque page (et chaque état ouvert par un toucher, jusqu'à PROFONDEUR) : il recense ce qui se touche (button, a[href],
//  [role=button|tab|link|switch|checkbox], summary, input, select), touche chaque élément à son centre et constate UN effet :
//    · lien : la page visée EXISTE (réponse 200 du serveur du build, réécritures de vercel.json comprises), ou lien externe
//      / mailto / tel noté sans être suivi ;
//    · bouton : la page change (adresse, contenu, focus, attribut aria-*, fenêtre, téléchargement, requête) ;
//    · aucun : « aucun-effet » = défaut ; erreur JS / promesse rejetée / 404 d'une ressource = défaut ;
//    · au téléphone (390) : ≥ 44 px au doigt (sauf un lien dans une phrase) ; recouvert par autre chose = défaut.
//  VUES=tel,ordi   PAGES=/,/legal/cgv.html…   PROFONDEUR=2   SORTIE=<dossier : rapport + captures>
//  AUTOTEST=1 : des fautifs posés dans la page (mort, petit, lien cassé, erreur) doivent TOUS être attrapés.
//  BANC_DIST=<dist d'avant> pour prouver le rouge.   Sortie ≠ 0 s'il reste un défaut.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const pw = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { lancer } = require('./_navigateur.cjs');

const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'chaque-bouton-public');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const AUTOTEST = process.env.AUTOTEST === '1';
const PROFONDEUR = AUTOTEST ? 0 : Number(process.env.PROFONDEUR || 2);
const MAX_ETATS = Number(process.env.MAX_ETATS || 120);
// Les pages servies telles quelles (hors app) : chacune est une racine. L'app sans session (« / ») mène au reste
// (connexion, inscription, mot de passe oublié) par ses propres boutons.
const PAGES_DEFAUT = ['/', '/?connexion', '/?inscription', '/legal/cgu.html', '/legal/cgv.html', '/legal/confidentialite.html', '/legal/cookies.html', '/legal/mentions-legales.html', '/legal/retractation.html', '/legal/extension.html', '/aide', '/etat', '/confiance.html', '/recuperation.html'];
const PAGES = AUTOTEST ? ['/legal/cgu.html'] : process.env.PAGES ? String(process.env.PAGES).split(',').map((x) => x.trim()).filter(Boolean) : PAGES_DEFAUT;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.txt': 'text/plain', '.zip': 'application/zip', '.xpi': 'application/zip', '.sql': 'text/plain', '.gs': 'text/plain', '.pdf': 'application/pdf' };
const VJ = (() => { try { return JSON.parse(fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8')); } catch (_) { return {}; } })();
// Les réécritures et redirections de vercel.json, en expressions (« /r/:code([A-Za-z0-9]{8}) » ⇒ ^/r/([A-Za-z0-9]{8})$).
const enRegle = (src) => new RegExp('^' + src.replace(/:(\w+)(\([^)]*\))?/g, (_, n, g) => g || '([^/]+)').replace(/\*/g, '.*') + '$');
const REECRIT = (VJ.rewrites || []).filter((r) => !/^\/api\//.test(r.destination)).map((r) => ({ re: enRegle(r.source), dest: r.destination }));
const REDIRIGE = (VJ.redirects || []).map((r) => ({ re: enRegle(r.source) }));
const fichierDe = (u) => {
  const p = decodeURIComponent(u.split('?')[0].split('#')[0]);
  for (const r of REECRIT) { const m = r.re.exec(p); if (m) return r.dest.split('?')[0].replace(/\$(\d)/g, (_, i) => m[Number(i)] || ''); }
  return p;
};
const servi = (u) => {   // le fichier que le serveur du build rend pour cette adresse (null = 404)
  let f = fichierDe(u);
  if (REDIRIGE.some((r) => r.re.test(f))) return 'redirection';
  if (/^\/api\//.test(f)) return 'api';
  const essais = [f, f + '.html', path.posix.join(f, 'index.html')];
  if (f === '/' || !path.extname(f)) essais.push('/index.html');   // l'app : toute adresse sans extension la sert
  for (const e of essais) { const p = path.join(DIST, e); if (p.startsWith(DIST) && fs.existsSync(p) && fs.statSync(p).isFile()) return p; }
  return null;
};
const srv = http.createServer((q, r) => {
  const p = servi(q.url || '/');
  if (!p || p === 'api' || p === 'redirection') { r.writeHead(404); return r.end('introuvable'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

const POSER_FAUTIFS = () => {
  if (document.getElementById('cbp-fautifs')) return;
  const d = document.createElement('div'); d.id = 'cbp-fautifs'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483000;background:#fff;padding:8px;display:grid;gap:8px;width:260px';
  const b = (nom, css) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = nom; x.style.cssText = 'min-height:44px;' + (css || ''); d.appendChild(x); return x; };
  b('cbp-test mort');
  b('cbp-test petit', 'min-height:0;height:18px;width:50px;font-size:8px;padding:0;justify-self:start').onclick = function () { this.dataset.t = String(Date.now()); this.setAttribute('aria-pressed', 'true'); };
  b('cbp-test erreur').onclick = () => { setTimeout(() => { throw new Error('cbp-test : exception voulue'); }, 0); document.title = 'x' + Date.now(); };
  const a = document.createElement('a'); a.href = '/legal/page-qui-n-existe-pas.html'; a.textContent = 'cbp-test lien'; a.style.cssText = 'display:block;min-height:44px;line-height:44px'; d.appendChild(a);
  const s = b('cbp-test sain'); s.setAttribute('aria-pressed', 'false'); s.onclick = () => s.setAttribute('aria-pressed', s.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  document.body.appendChild(d);
};
const FAUTIFS = { 'cbp-test mort': 'aucun-effet', 'cbp-test petit': 'petit', 'cbp-test erreur': 'erreur', 'cbp-test lien': 'lien-mort', 'cbp-test sain': '' };

// ── Dans la page ─────────────────────────────────────────────────────────────────────────────────────────────────
const DANS_LA_PAGE = () => {
  if (window.__cbp) return;
  const C = (window.__cbp = { evts: [], n: 0 });
  const note = (t, d) => C.evts.push(t + ':' + String(d == null ? '' : d).slice(0, 160));
  try { window.open = (u) => { note('ouvrir', u); return { close() {}, focus() {}, closed: false, document: { write() {}, close() {} }, location: { href: '' } }; }; } catch (_) {}
  try { window.print = () => note('imprimer', ''); } catch (_) {}
  try { if (navigator.clipboard) navigator.clipboard.writeText = (t) => { note('copier', t); return Promise.resolve(); }; } catch (_) {}
  try { Object.defineProperty(navigator, 'share', { configurable: true, value: (x) => { note('partager', x && x.url); return Promise.resolve(); } }); } catch (_) {}
  // Les liens : jamais suivis (le robot vérifie leur cible lui-même) — sauf une ancre de la page, qui défile.
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const h = a.getAttribute('href') || '';
    if (/^#/.test(h)) { note('ancre', h); return; }
    if (e.defaultPrevented) { note('lien-pris', h); return; }   // l'app le prend elle-même (navigation interne)
    note('lien', a.href); e.preventDefault();
  }, false);
  const Q = 'button,a[href],[role=button],[role=tab],[role=link],[role=switch],[role=checkbox],[role=radio],[role=menuitem],summary,input:not([type=hidden]),select,textarea';
  const visible = (e) => { if (!e || !e.isConnected) return false; const b = e.getBoundingClientRect(); const s = getComputedStyle(e); if (!(b.width > 0 && b.height > 0) || s.visibility === 'hidden' || s.display === 'none' || e.closest('[hidden],[inert],[aria-hidden=true]')) return false; for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).opacity === '0') return false; for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const sm = d.querySelector(':scope > summary'); if (!(sm && sm.contains(e))) return false; } return true; };
  const texte = (e) => String(e.getAttribute('aria-label') || e.innerText || e.textContent || e.getAttribute('placeholder') || e.getAttribute('title') || e.getAttribute('value') || (e.labels && e.labels[0] && e.labels[0].innerText) || (e.querySelector && e.querySelector('img[alt]') && e.querySelector('img[alt]').alt) || '').replace(/\s+/g, ' ').trim();
  const sig = (e, i) => e.tagName + '|' + (e.getAttribute('type') || '') + '|' + (e.getAttribute('role') || '') + '|' + texte(e).replace(/\d+/g, '#').slice(0, 50) + '|' + i;
  const tous = () => { const vus = new Map(); const l = []; for (const e of document.querySelectorAll(Q)) { if (!visible(e) || e.closest('.vrm-aller-contenu')) continue; const b = sig(e, 0).slice(0, -2); const k = vus.get(b) || 0; vus.set(b, k + 1); l.push([e, b + '|' + k]); } return l; };
  C.recenser = () => tous().map(([e, s]) => ({ sig: s, lib: texte(e).slice(0, 70) || '(sans nom)', tag: e.tagName, type: (e.getAttribute('type') || '').toLowerCase(), href: e.tagName === 'A' ? e.getAttribute('href') : null, grise: e.disabled === true || e.getAttribute('aria-disabled') === 'true' }));
  C.viser = (s) => { document.querySelectorAll('[data-cbp]').forEach((x) => x.removeAttribute('data-cbp')); const t = tous().find(([, k]) => k === s); if (!t) return null; const e = t[0]; e.setAttribute('data-cbp', '1');
    try { e.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    let b = e.getBoundingClientRect();
    // Un lien qui passe à la ligne : son centre tombe ENTRE ses deux morceaux ; on vise le plus grand morceau.
    if (e.tagName === 'A') { const rs = [...e.getClientRects()].filter((r) => r.width > 0); if (rs.length > 1) b = rs.reduce((m, r) => (r.width > m.width ? r : m)); }
    const cache = /^(checkbox|radio|file)$/.test((e.getAttribute('type') || '').toLowerCase());
    const habit = cache ? (e.closest('label') || (e.labels && e.labels[0]) || e.parentElement) : null;
    if (habit && (b.width < 24 || getComputedStyle(e).opacity === '0')) b = habit.getBoundingClientRect();
    const x = Math.min(Math.max(b.left + b.width / 2, 1), innerWidth - 1), y = b.top + b.height / 2;
    const p = document.elementFromPoint(x, y);
    const lie = !!p && (p === e || e.contains(p) || (habit && habit.contains(p)) || (p.closest && p.closest('label') && (p.closest('label').control === e)));
    const enLigne = e.tagName === 'A' && getComputedStyle(e).display.startsWith('inline') && e.parentElement && (e.parentElement.innerText || '').trim().length > (e.innerText || '').trim().length + 12;
    const zone = (dx, dy) => { const q = document.elementFromPoint(x + dx, y + dy); return !!q && (q === e || e.contains(q) || (habit && habit.contains(q))); };
    const ok44 = enLigne || ((b.width >= 43.5 || (zone(-21, 0) && zone(21, 0))) && (b.height >= 43.5 || (zone(0, -21) && zone(0, 21))));
    return { x, y, l: Math.round(b.width), h: Math.round(b.height), recouvert: !lie, par: p ? p.tagName + '.' + String(p.className || '').slice(0, 30) : '', petit: !ok44, champ: /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) };
  };
  C.armer = () => { C.evts = []; C.n = 0; if (C.mo) C.mo.disconnect(); const cible = document.querySelector('[data-cbp]');
    C.mo = new MutationObserver((rs) => { for (const r of rs) { const t = r.target.nodeType === 1 ? r.target : r.target.parentElement; if (!t || t.closest('head')) continue; if (r.type === 'attributes' && (/^data-cbp/.test(r.attributeName) || (t === cible && /^(class|style)$/.test(r.attributeName)))) continue; C.n++; } });
    C.mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); };
  C.etat = () => { const a = document.activeElement; const c = document.querySelector('[data-cbp]'); return { url: location.pathname + location.search + location.hash, mut: C.n, evts: C.evts.slice(), focus: a && a !== document.body && !a.hasAttribute('data-cbp') ? a.tagName + ':' + (a.getAttribute('aria-label') || a.name || a.id || '') : '', defile: Math.round(scrollY), titre: document.title, val: c && 'value' in c ? String(c.value) : '', coche: c ? !!c.checked : false, deborde: document.documentElement.scrollWidth > innerWidth + 2 }; };
  // La clé d'un état : l'adresse, le titre visible (celui d'une feuille d'abord), et les champs visibles (connexion,
  // inscription, mot de passe oublié se distinguent par leurs champs, pas toujours par leur adresse).
  C.cle = () => { const dlg = [...document.querySelectorAll('[role=dialog],[aria-modal=true]')].filter(visible); const r = dlg[dlg.length - 1] || document; const h = [...r.querySelectorAll('h1,h2,[role=heading]')].find(visible); const ch = [...document.querySelectorAll('input:not([type=hidden]),textarea')].filter(visible).map((i) => i.type || 'text').join(','); return location.pathname + location.search + ' | ' + (h ? h.textContent.replace(/\s+/g, ' ').trim().replace(/\d+/g, '#').slice(0, 50) : '') + ' | ' + dlg.length + (ch ? ' | ' + ch : ''); };
};

const VUE = { tel: { width: 390, height: 844, mobile: true }, ordi: { width: 1512, height: 900, mobile: false } };
const ERREUR_BRUIT = /Failed to load resource: net::ERR_FAILED|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|net::ERR_BLOCKED|Service Worker|ResizeObserver loop|Permissions policy|play\(\) request|AbortError|NotAllowedError|status of 50[23]/;

(async () => {
  await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, ok));
  const ICI = `http://localhost:${srv.address().port}`;
  const nav = await lancer(pw, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const defauts = [], verts = []; let nCap = 0;
  const lienOk = (href, depuis) => {
    if (!href) return 'vide';
    if (/^(mailto|tel|sms):/i.test(href)) return '';
    let u; try { u = new URL(href, depuis); } catch (_) { return 'adresse illisible'; }
    if (u.origin !== new URL(ICI).origin) return '';   // externe : noté, pas suivi (Internet coupé)
    const s = servi(u.pathname);
    if (!s) return '404 ' + u.pathname;
    if (/#./.test(href) && s.endsWith('.html') && !/\/index\.html$/.test(s)) {   // une ancre dans une page statique : la cible existe
      const id = decodeURIComponent(u.hash.slice(1)); const h = fs.readFileSync(s, 'utf8');
      if (!new RegExp(`(id|name)=["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`).test(h)) return 'ancre absente ' + u.pathname + u.hash;
    }
    return '';
  };
  for (const vue of VUES) {
    const V = VUE[vue]; const tactile = V.mobile;
    const ctx = await nav.newContext({ viewport: { width: V.width, height: V.height }, isMobile: V.mobile, hasTouch: V.mobile, deviceScaleFactor: 1, locale: 'fr-FR', reducedMotion: 'reduce', serviceWorkers: 'block' });
    const J = { erreurs: [], reqs: 0 };
    await ctx.route(/^https?:\/\/(?!localhost)/, (rt) => (/supabase\.co/.test(rt.request().url()) ? rt.fallback() : rt.abort()));
    // Le faux service d'authentification : aucun fournisseur activé, chaque demande répond une erreur lisible (aucun compte).
    await ctx.route(/supabase\.co|\/api\//, (rt) => {
      const u = rt.request().url(); J.reqs++;
      if (/\/auth\/v1\/settings/.test(u)) return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: false, discord: false }, disable_signup: false }) });
      if (/\/auth\/v1\//.test(u)) return rt.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' }) });
      return rt.fulfill({ status: 200, contentType: 'application/json', body: /\/api\//.test(u) ? '{}' : '[]' });
    });
    const pg = await ctx.newPage();
    ctx.on('page', (p) => { if (p !== pg) { J.evtPage = (J.evtPage || 0) + 1; p.close().catch(() => {}); } });
    pg.on('dialog', (d) => { J.dialogue = d.message().slice(0, 80); d.dismiss().catch(() => {}); });
    pg.on('download', (d) => { J.telech = (J.telech || 0) + 1; d.cancel().catch(() => {}); });
    pg.on('pageerror', (e) => J.erreurs.push('pageerror ' + String(e.message || e).slice(0, 200)));
    pg.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!ERREUR_BRUIT.test(t)) J.erreurs.push('console ' + t.slice(0, 200)); } });
    pg.on('response', (r) => { const u = r.url(); if (u.startsWith(ICI) && r.status() === 404) J.erreurs.push('404 ' + u.replace(ICI, '')); });
    await pg.addInitScript(DANS_LA_PAGE);
    await pg.addInitScript(() => { try { localStorage.clear(); } catch (_) {} window.addEventListener('unhandledrejection', (e) => { try { console.error('unhandledrejection ' + String((e.reason && (e.reason.message || e.reason)) || '').slice(0, 200)); } catch (_) {} }); });
    const P = (f, a) => pg.evaluate(f, a).catch(() => null);
    const toucher = async (x, y) => { if (tactile) await pg.touchscreen.tap(x, y).catch(() => {}); else await pg.mouse.click(x, y).catch(() => {}); };
    const charger = async (url) => {
      await pg.goto(ICI + url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await pg.waitForFunction(() => document.body && document.body.innerText.trim().length > 30, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(url === '/' || !/\.html$/.test(url) ? 1800 : 400);
      if (AUTOTEST) { await P(POSER_FAUTIFS); await pg.waitForTimeout(100); }
    };
    const jouer = async (sig) => { const v = await P((s) => window.__cbp.viser(s), sig); if (!v) return false; await toucher(v.x, v.y); await pg.waitForTimeout(700); return true; };
    const etablir = async (S) => { await charger(S.url); for (const s of S.chemin) if (!(await jouer(s))) return null; return P(() => window.__cbp.cle()); };
    const capture = async (n) => { const f = `${vue}-${String(++nCap).padStart(3, '0')}-${n.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.png`; await pg.screenshot({ path: path.join(SORTIE, f) }).catch(() => {}); return f; };
    const file = PAGES.map((u) => ({ url: u, chemin: [], prof: 0 }));
    const vusEtats = new Set(), vusElts = new Set(); let nEtats = 0;
    while (file.length && nEtats < MAX_ETATS) {
      const S = file.shift();
      J.erreurs = [];
      const cle = await etablir(S);
      if (!cle) { defauts.push({ vue, ou: S.url + ' › ' + S.chemin.join(' › '), lib: '(état)', type: 'etat-perdu', detail: 'impossible de revenir à cet état' }); continue; }
      if (vusEtats.has(cle)) continue; vusEtats.add(cle); nEtats++;
      if (J.erreurs.length) defauts.push({ vue, ou: cle, lib: '(chargement)', type: 'erreur', detail: J.erreurs.join(' ¦ ').slice(0, 300) });
      const deb = await P(() => document.documentElement.scrollWidth > innerWidth + 2);
      if (deb) defauts.push({ vue, ou: cle, lib: '(page)', type: 'deborde', detail: 'la page défile de côté', capture: await capture('deborde') });
      const liste = (await P(() => window.__cbp.recenser())) || [];
      console.log(`── [${vue}] ${cle} — ${liste.length} éléments`);
      for (const o of liste) {
        if (AUTOTEST && !/cbp-test/.test(o.lib)) continue;
        // Un même lien (pied de page, en-tête) répété sur chaque page : une fois par cible suffit.
        const k = o.tag === 'A' ? 'A|' + o.href : cle.split(' | ')[0].split('?')[0] + '|' + o.sig;
        if (vusElts.has(vue + k)) continue; vusElts.add(vue + k);
        if (o.grise) continue;
        if (o.tag === 'A' && o.href && !/^#/.test(o.href)) {
          const depuis = await P(() => location.href);
          const m = lienOk(o.href, depuis || ICI + S.url);
          if (m) { defauts.push({ vue, ou: cle, lib: o.lib, type: 'lien-mort', detail: o.href + ' — ' + m }); console.log(`  ❌ lien « ${o.lib} » → ${o.href} — ${m}`); }
          else verts.push(o.lib);
        }
        // Se remettre dans l'état (le toucher d'avant a pu l'avoir changé), viser, toucher, constater.
        if (!(await etablir(S))) continue;
        const v = await P((s) => window.__cbp.viser(s), o.sig);
        if (!v) continue;
        if (v.recouvert) { defauts.push({ vue, ou: cle, lib: o.lib, type: 'recouvert', detail: 'par ' + v.par, capture: await capture('recouvert') }); console.log(`  ❌ « ${o.lib} » recouvert par ${v.par}`); continue; }
        if (tactile && v.petit) { defauts.push({ vue, ou: cle, lib: o.lib, type: 'petit', detail: v.l + ' × ' + v.h + ' px' }); console.log(`  ❌ « ${o.lib} » ${v.l}×${v.h} px au doigt`); }
        J.erreurs = []; J.evtPage = 0; J.telech = 0; J.dialogue = ''; const r0 = J.reqs;
        const avant = await P(() => window.__cbp.etat());
        await P(() => window.__cbp.armer());
        if (o.tag === 'SELECT') {   // une liste native : on CHOISIT une autre option (le toucher seul ouvre la liste du système)
          await pg.evaluate(() => { const e = document.querySelector('[data-cbp]'); const i = [...e.options].findIndex((x, k) => k !== e.selectedIndex && !x.disabled); if (i >= 0) { e.selectedIndex = i; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }).catch(() => {});
        } else await toucher(v.x, v.y);
        if (v.champ && /^(text|email|password|search|tel|url|)$/.test(o.type)) await pg.keyboard.type('Bonjour 👟', { delay: 5 }).catch(() => {});
        await pg.waitForTimeout(900);
        const apres = (await P(() => window.__cbp.etat())) || { url: '(page quittée)', mut: 1, evts: [] };
        const effet = (avant && apres.url !== avant.url) || apres.mut > 0 || (apres.evts && apres.evts.length) || J.evtPage || J.telech || J.dialogue || J.reqs > r0 || (avant && (apres.focus !== avant.focus || apres.defile !== avant.defile || apres.val !== avant.val || apres.coche !== avant.coche));
        if (J.erreurs.length) { defauts.push({ vue, ou: cle, lib: o.lib, type: 'erreur', detail: J.erreurs.join(' ¦ ').slice(0, 300), capture: await capture('erreur') }); console.log(`  ❌ « ${o.lib} » erreur : ${J.erreurs[0]}`); }
        if (!effet) { defauts.push({ vue, ou: cle, lib: o.lib, type: 'aucun-effet', detail: '', capture: await capture('mort') }); console.log(`  ❌ « ${o.lib} » aucun effet`); continue; }
        if (apres.deborde && !(avant && avant.deborde)) defauts.push({ vue, ou: cle, lib: o.lib, type: 'deborde', detail: 'la page défile de côté après le toucher', capture: await capture('deborde') });
        verts.push(o.lib);
        // Ce toucher a ouvert un nouvel état (feuille, autre écran de l'app) : exploré à son tour.
        if (S.prof < PROFONDEUR && o.tag !== 'A' && !v.champ) {
          const c2 = await P(() => window.__cbp.cle());
          if (c2 && c2 !== cle && !vusEtats.has(c2) && apres.url.split('#')[0] === (avant ? avant.url.split('#')[0] : apres.url)) file.push({ url: S.url, chemin: [...S.chemin, o.sig], prof: S.prof + 1 });
          else if (c2 && apres.url !== (avant && avant.url) && !/\.html/.test(apres.url) && !vusEtats.has(c2)) file.push({ url: apres.url, chemin: [], prof: S.prof + 1 });
        }
      }
    }
    await ctx.close();
  }
  await nav.close().catch(() => {}); srv.close();
  fs.writeFileSync(path.join(SORTIE, 'chaque-bouton-public.json'), JSON.stringify({ defauts, verts: verts.length }, null, 1));
  if (AUTOTEST) {
    let ko = 0;
    for (const [nom, attendu] of Object.entries(FAUTIFS)) {
      const vus = defauts.filter((d) => d.lib === nom).map((d) => d.type);
      const bon = attendu ? vus.includes(attendu) : vus.length === 0;
      if (!bon) ko++;
      console.log(`${bon ? '✅' : '❌'} autotest « ${nom} » ⇒ ${attendu || 'aucun défaut'} (vu : ${vus.join(', ') || 'rien'})`);
    }
    console.log(ko ? 'AUTOTEST ROUGE' : 'AUTOTEST VERT : le robot attrape chaque fautif et laisse passer le bouton sain');
    process.exit(ko ? 1 : 0);
  }
  console.log(`\nchaque-bouton-public : ${verts.length} éléments vérifiés, ${defauts.length} défaut(s)`);
  for (const d of defauts) console.log(`  ❌ [${d.vue}] ${d.ou} — « ${d.lib} » ${d.type}${d.detail ? ' : ' + d.detail : ''}${d.capture ? ' (' + d.capture + ')' : ''}`);
  process.exit(defauts.length ? 1 : 0);
})().catch((e) => { console.error('❌ le robot a levé : ' + (e && e.stack || e)); process.exit(1); });
process.on('unhandledRejection', () => {});
