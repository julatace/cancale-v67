// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHARGEMENT SANS ÉCRAN VIDE » (1er déc. — Julien : « jamais d'écran blanc ni de Chargement… nu ; des squelettes
//  à la forme exacte ; les chiffres à leur place réservée ; zéro saut ; la copie locale tout de suite, avec Vu à hh:mm »).
//  Récit : docs/passation/2026-12-01-chargement-sans-vide.md
//
//    node scripts/bancs/chargement-sans-vide.cjs <dist> [port]
//    LARGEURS=390,1512 · SCENARIOS=froid,jour,chaud,feuille · ECRANS=journee,annonces,… · DUREE=9000 · FILM=<dossier>
//    (planches : une image toutes les 100 ms — PAS_FILM —, de DEBUT_FILM à FIN_FILM ms) · JSON=<fichier>
//
//  Base INVENTÉE au volume de Julien (`_base-volume`), jamais une ligne réelle. 390 × 844 @3 tactile, processeur ×4 ;
//  1512 × 900, processeur ×2. Réseau lent (150 ms + débit 9 Mb/s par lecture).
//    froid  : contexte neuf par écran (ni service worker, ni copie) ;
//    jour   : la 1re ouverture du jour — app et session sur l'appareil, copies d'hier effacées (elles ne se montrent pas) ;
//    chaud  : chaque écran déjà vu une fois dans ce contexte, puis rouvert de page (le retour : copie de l'appareil) ;
//    feuille: la fiche d'un article touchée dans Annonces et Ventes (feuille ouverte au doigt).
//
//  Relevé DANS LA PAGE à chaque image (requestAnimationFrame), sans aucun libellé jugé (§6.4 : la règle, pas l'orthographe) :
//    C1 · « vide » : une image où la zone de l'écran (hors barre d'onglets) ne montre NI contenu, NI squelette, NI copie,
//         NI l'écran de démarrage (le mot VRM et sa barre, 8 déc.) — un écran blanc. Compté en ms et en nombre d'images ;
//    C2 · « attente nue » : un texte d'attente posé SEUL (un élément `[role=status]`/`[aria-busy=true]` visible SANS brique
//         de squelette, ou la pastille d'un morceau `[data-morceau-attente]`) — le « Chargement… » nu ;
//    C3 · premier contenu utile : la première image où l'écran montre ≥ 3 blocs de données (texte hors titre/barre, image)
//         hors squelette — la copie de l'appareil compte (ce sont les données de la dernière fois) ;
//    C4 · CLS (layout-shift de Chrome, hors geste) et « sauts » : images où un bloc déjà affiché change de place ou de taille
//         (> 2 px) sans défilement, après le premier contenu (même relevé que `ecran-immobile`) ;
//    C5 · la copie montrée porte son heure (`data-copie-heure`, « Vu à hh:mm »).
//  Juge : C1 = 0 image, C2 = 0, CLS ≤ SEUIL_CLS (0,02), sauts ≤ SEUIL_SAUTS (2), C5 vrai dès qu'une copie est montrée.
//  Un banc ne meurt pas : il rapporte tout, puis sort en erreur (1) si une règle tombe.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 600, achats: 300, annonces: 500 });
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const RTT = 150, DEBIT = 9e6 / 8;
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,compta,garage,messages').split(',');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const SCENARIOS = String(process.env.SCENARIOS || 'froid,jour,chaud,feuille').split(',');
const DUREE = +(process.env.DUREE || 9000);
const FILM = process.env.FILM || '';
const FIN_FILM = +(process.env.FIN_FILM || 4000);
const SEUIL_CLS = +(process.env.SEUIL_CLS || 0.02);
const SEUIL_SAUTS = +(process.env.SEUIL_SAUTS || 2);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  const cache = /^\/assets\//.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (/javascript|css|html|json|svg/.test(t)) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': cache }); return r.end(gz.get(p));
  }
  r.writeHead(200, { 'content-type': t, 'cache-control': cache }); r.end(fs.readFileSync(p));
}).listen(PORT);

// ── Dans la page, avant tout script ──
function sondes() {
  const M = { t0: performance.now(), shifts: [], sauts: [], vides: [], nues: [], premierContenu: null, premierePeinture: null, logoMs: 0, copieVue: null, copieHeure: null, squeletteVu: null, echantillons: 0, dernierT: 0 };
  window.__vrmCsv = M;
  M.depuis = 0; // remis à l'instant d'un geste (feuille) : on ne juge que ce qui suit
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) M.shifts.push({ t: Math.round(e.startTime - M.t0), v: e.value, src: (e.sources || []).slice(0, 2).map((s) => { const n = s.node; const r = (q) => q ? `${Math.round(q.y)}+${Math.round(q.height)}` : ''; const nm = (e) => e.localName + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') + ([...e.attributes].find((a) => /^data-/.test(a.name)) ? '[' + [...e.attributes].find((a) => /^data-/.test(a.name)).name + ']' : ''); return (n && n.nodeType === 1 ? nm(n) + (n.parentElement ? '<' + nm(n.parentElement) + (n.parentElement.parentElement ? '<' + nm(n.parentElement.parentElement) : '') : '') : '?') + `[${r(s.previousRect)}→${r(s.currentRect)}]`; }).join(' ') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const BLOCS = 'i,h2,h3,p,button,a[href],li,img,span,b,strong,small,div,[data-fiche-ligne],.n-rangee,.n-tuile,td,th';
  const BRIQUES = '.n-os, .vrm-sq-barre, .vrm-skeleton, .vrm-sq-carte, [data-squelette]';
  const CHROME = 'nav, [data-n-onglets], [data-n-onglet], h1, .vrm-tache-tete, .n-grand-titre, .n-titre-barre, header';
  const nom = (el) => { const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40); return el.localName + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '') + (txt ? ' « ' + txt + ' »' : ''); };
  const visible = (el) => { const r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return null; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null; return r; };
  // (un squelette est `aria-hidden` pour le lecteur d'écran, mais il se VOIT : seul ce qui est caché à l'œil est écarté)
  const cache = (el) => !!el.closest('.vrm-attente-cache, [hidden]');
  let prec = new Map(); let contenuMontre = false; let videDepuis = null;
  const echantillon = () => {
    const t = Math.round(performance.now() - M.t0);
    M.echantillons++;
    const dt = M.dernierT ? t - M.dernierT : 0; M.dernierT = t;
    if (!document.body) return;
    if (M.premierePeinture == null) M.premierePeinture = t;
    // une feuille ouverte au doigt : on juge SA zone (la dernière feuille posée)
    let racine = document.body;
    if (M.feuille) { const fs = [...document.querySelectorAll('[role="dialog"]')].filter((d) => visible(d)); if (!fs.length) { M.sansFeuille = (M.sansFeuille || 0) + 1; return; } racine = fs[fs.length - 1]; if (M.feuilleVue == null) M.feuilleVue = t; }
    // le logo de démarrage SANS copie ni squelette : il ne montre rien de l'écran (compté comme vide)
    const demarrage = document.getElementById('vrm-demarrage');
    const couvre = !!(demarrage && !demarrage.hasAttribute('data-sortie') && visible(demarrage));
    const logo = !!(demarrage && !demarrage.hasAttribute('data-sortie') && visible(demarrage) && !demarrage.querySelector('#vrm-apercu'));
    // (8 déc., décision de Julien : « on fait une barre de progression ») l'écran de démarrage est le mot VRM, sa barre et son
    // pourcentage (`data-boot-chargement`), pour tous — plus le squelette de la coque. Il n'est pas un écran blanc : c'est
    // l'attente VOULUE (rien les 300 premières ms, puis la barre ; scripts/audit-chargement-barre.cjs). Le temps passé
    // dessus reste mesuré (`logoMs`), il n'est plus compté « vide ».
    const attenteVoulue = couvre && !M.feuille && !!demarrage.querySelector('[data-boot-chargement]');
    let blocs = 0, briques = 0; const vu = new Map(); let n = 0;
    for (const el of racine.querySelectorAll(BLOCS)) {
      if (n > 900) break;
      if (cache(el) || el.closest(CHROME)) continue;
      if (el.closest('#vrm-demarrage') && !el.closest('#vrm-apercu')) continue;
      if (couvre && !M.feuille && !el.closest('#vrm-demarrage')) continue;   // sous l'écran de démarrage : invisible
      const r = visible(el); if (!r) continue;
      n++;
      const brique = !!el.closest(BRIQUES);
      if (brique) { briques++; continue; }
      // un bloc de données : une image chargée, ou un texte propre (pas seulement ses enfants)
      const propre = [...el.childNodes].some((c) => c.nodeType === 3 && /\S/.test(c.nodeValue));
      if ((el.localName === 'img' && el.complete && el.naturalWidth > 0) || propre) { blocs++; vu.set(el, [r.left, r.top + scrollY, r.width, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)]); }
    }
    const copie = document.querySelector('[data-copie-contenu], [data-copie-ecran], #vrm-apercu');
    const copieVisible = !!(copie && visible(copie) && (!couvre || copie.closest('#vrm-demarrage')));
    if (copieVisible && M.copieVue == null) M.copieVue = t;
    if (copieVisible && M.copieHeure == null) { const h = document.querySelector('[data-copie-heure]'); if (h && visible(h)) M.copieHeure = t; }
    if (briques && M.squeletteVu == null) M.squeletteVu = t;
    // C2 : une attente NUE — un état « en cours » visible sans brique de squelette, ou la pastille d'un morceau
    // (l'écran de démarrage COUVRE la page : ce qui est dessous ne se voit pas)
    if (!couvre || M.feuille) for (const el of racine.querySelectorAll('[role="status"], [aria-busy="true"], [data-morceau-attente]')) {
      if (cache(el) || el.closest('#vrm-demarrage') || el.classList.contains('vrm-sr-seul')) continue;
      const r = visible(el); if (!r || r.height < 12) continue;
      if (el.querySelector(BRIQUES) || el.closest(BRIQUES)) continue;
      if (el.closest('[data-copie-contenu], [data-copie-ecran]')) continue;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      // le texte d'une attente se termine par « … » (convention de l'app) ; un bandeau d'information n'en est pas une
      if (!txt || (!/…$|\.\.\.$/.test(txt) && !el.hasAttribute('data-morceau-attente'))) continue;
      if (t < M.depuis) continue;
      const k = txt.slice(0, 50);
      const deja = M.nues.find((x) => x.txt === k); if (deja) { deja.fin = t; continue; }
      M.nues.push({ t, fin: t, txt: k, el: nom(el).slice(0, 70) + ' ' + [...el.attributes].map((a) => a.name).filter((n) => n.startsWith('data-') || n === 'role' || n === 'aria-busy').join(',') + ' < ' + [el.parentElement, el.parentElement && el.parentElement.parentElement].filter(Boolean).map((c) => c.localName + (typeof c.className === 'string' && c.className.trim() ? '.' + c.className.trim().split(/\s+/)[0] : '') + [...c.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => '[' + a.name + ']').join('')).join(' < ') });
    }
    const contenu = blocs >= 3 || copieVisible;
    if (contenu && M.premierContenu == null && t >= M.depuis) M.premierContenu = t;
    if (logo) M.logoMs += dt;
    // C1 : rien de l'écran (ni contenu, ni squelette, ni copie) — un fond nu ou le logo seul
    // (avant la PREMIÈRE peinture du navigateur, rien n'est encore à l'écran — ni blanc, ni rien : on ne compte qu'après)
    const peint = (() => { try { return performance.getEntriesByType('paint').length > 0; } catch (_) { return true; } })();
    const vide = peint && !contenu && !briques && blocs === 0 && !attenteVoulue;
    if (vide && t >= M.depuis) { if (videDepuis == null) videDepuis = t; M.vides.push(t); }
    else videDepuis = null;
    // C4 : un bloc déjà affiché qui bouge (après le premier contenu)
    if (contenu) contenuMontre = true;
    // (une feuille qui MONTE au doigt glisse 300 ms : son entrée n'est pas un saut)
    if (contenuMontre && t >= M.depuis && !(M.feuille && M.feuilleVue != null && t < M.feuilleVue + 450)) {
      let bouge = null;
      for (const [el, r] of vu) {
        const p = prec.get(el); if (!p) continue;
        if (Math.abs(r[0] - p[0]) > 2 || Math.abs(r[1] - p[1]) > 2 || Math.abs(r[2] - p[2]) > 2 || Math.abs(r[3] - p[3]) > 2) {
          let parent = el.parentElement, couvert = false;
          while (parent && parent !== racine) { const pp = prec.get(parent), pr = vu.get(parent); if (pp && pr && (Math.abs(pr[1] - pp[1]) > 2 || Math.abs(pr[0] - pp[0]) > 2)) { couvert = true; break; } parent = parent.parentElement; }
          if (couvert) continue;
          bouge = { t, el: nom(el).slice(0, 70), dy: Math.round(r[1] - p[1]), dh: Math.round(r[3] - p[3]) }; break;
        }
      }
      if (bouge) M.sauts.push(bouge);
    }
    prec = vu;
  };
  // (CAUSE=1) les blocs AJOUTÉS dans la page : la cause d'un saut
  M.ajouts = [];
  try { new MutationObserver((ms) => { const t = Math.round(performance.now() - M.t0); for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || M.ajouts.length > 600) continue; requestAnimationFrame(() => { try { if (!n.isConnected) return; const r = n.getBoundingClientRect(); if (r.height < 8 || r.top >= innerHeight || r.bottom <= 0) return; const ch = []; let c = n; while (c && c !== document.body && ch.length < 4) { ch.push(c.localName + (typeof c.className === 'string' && c.className.trim() ? '.' + c.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); c = c.parentElement; } M.ajouts.push({ t, h: Math.round(r.height), y: Math.round(r.top), txt: (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40), ch: ch.join(' < ') }); } catch (_) {} }); } }).observe(document, { childList: true, subtree: true }); } catch (_) {}
  const boucle = () => { try { echantillon(); } catch (_) {} requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
}

async function preparer(ctx) {
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await ctx.addInitScript(sondes);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (rq.method() !== 'GET') { await attendre(RTT); return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); }
    const h = await rq.allHeaders();
    const rep = repondre(rq.url(), h.range, base);
    const body = JSON.stringify(rep.body);
    await attendre(RTT + Math.round(body.length / DEBIT * 1000));
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
}

const pret = (pg, id, ms = 60000) => pg.waitForSelector(`[data-attente-ecran="${id}"][data-attente="pret"], [data-attente-ecran="${id}"][data-attente="plafond"]`, { timeout: ms }).catch(() => {});
const aller = (pg, id) => pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: e })), id).catch(() => {});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT] });
  const rapport = {}; const fautes = [];
  const contexte = async (L) => {
    const tel = L < 700;
    const ctx = await nav.newContext(tel
      ? { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', serviceWorkers: 'allow' }
      : { viewport: { width: L, height: 900 }, deviceScaleFactor: 1, locale: 'fr-FR', serviceWorkers: 'allow' });
    await preparer(ctx); return ctx;
  };
  const filmer = async (ctx, pg, L) => {
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: L < 700 ? 4 : 2 });
    const images = [];
    if (FILM) {
      cdp.on('Page.screencastFrame', (f) => { images.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 40, maxWidth: L < 700 ? 390 : 756, maxHeight: L < 700 ? 844 : 450, everyNthFrame: 1 });
    }
    return { cdp, images };
  };
  const planche = async (ctx, nomF, images, tDebut, L) => {
    if (!FILM || !images.length) return;
    const cases = [];
    for (let t = +(process.env.DEBUT_FILM || 0); t <= FIN_FILM; t += +(process.env.PAS_FILM || 100)) { const lim = tDebut + t / 1000; let im = null; for (const x of images) if (x.t <= lim) im = x; if (im) cases.push({ t, data: im.data }); }
    const w = L < 700 ? 120 : 240;
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 1400, height: 900 });
    await p.setContent(`<body style="margin:0;background:#111;font:10px sans-serif;color:#eee;display:grid;grid-template-columns:repeat(${Math.floor(1400 / (w + 2))},${w}px);gap:2px">${cases.map((c) => `<div><img src="data:image/jpeg;base64,${c.data}" style="width:${w}px;display:block"><div>${(c.t / 1000).toFixed(1)} s</div></div>`).join('')}</body>`);
    await attendre(300);
    await p.screenshot({ path: path.join(FILM, `${nomF}.png`), fullPage: true });
    await p.close();
  };
  const relever = async (pg) => pg.evaluate(() => { const M = window.__vrmCsv; const sh = M.shifts.filter((s) => s.t >= M.depuis); return { ...M, ajouts: (M.ajouts || []).slice(0, 600), cls: sh.reduce((s, x) => s + x.v, 0), shifts: sh.slice(0, 12) }; }).catch(() => null);
  const noter = (nomR, M, erreurs, debut = 0) => {
    if (!M) { console.log(`  ${nomR}: pas de relevé`); fautes.push(`${nomR} : pas de relevé`); return; }
    const pas = M.echantillons ? 1 : 0;
    const vides = M.vides.length;
    const r = { premierContenu: M.premierContenu != null ? M.premierContenu - debut : null, squelette: M.squeletteVu != null ? Math.max(0, M.squeletteVu - debut) : null, copie: M.copieVue != null ? M.copieVue - debut : null, copieHeure: M.copieVue != null ? M.copieHeure != null : null,
      vides, videMs: vides ? M.vides[vides - 1] - M.vides[0] : 0, nues: M.nues.map((x) => ({ ...x, t: x.t - debut, fin: x.fin - debut })), cls: +M.cls.toFixed(4), sauts: M.sauts.length, saut1: M.sauts.slice(0, 6), shifts: M.shifts, logoMs: Math.round(M.logoMs), erreurs };
    rapport[nomR] = r; void pas;
    console.log(`  ${nomR.padEnd(22)} contenu ${String(r.premierContenu ?? '—').padStart(5)} ms · squelette ${String(r.squelette ?? '—').padStart(5)} · copie ${r.copie ?? '—'}${r.copie != null ? (r.copieHeure ? ' (heure)' : ' (SANS heure)') : ''} · vide ${r.vides} img${r.vides ? ' (' + (M.vides[0] - debut) + '→' + (M.vides[r.vides - 1] - debut) + ' ms)' : ''} · nues ${r.nues.length} · CLS ${r.cls} · sauts ${r.sauts} · logo ${r.logoMs} ms`);
    for (const x of r.nues.slice(0, 4)) console.log(`      nue ${x.t}→${x.fin} ms « ${x.txt} » ${x.el}`);
    for (const s of r.saut1.slice(0, 4)) console.log(`      saut ${s.t - debut} ms ${s.el} dy ${s.dy} dh ${s.dh}`);
    for (const s of r.shifts.slice(0, 3)) console.log(`      cls ${s.t - debut} ms ${s.v.toFixed(4)} ${s.src}`);
    if (process.env.CAUSE) for (const s of [...r.saut1, ...r.shifts].slice(0, 6)) for (const a of (M.ajouts || []).filter((a) => Math.abs(a.t - s.t) < 250 && a.h >= 12).slice(0, 4)) console.log(`        + ${a.t - debut} ms ${a.h} px à y=${a.y} ${a.ch} « ${a.txt} »`);
    for (const e of erreurs.slice(0, 2)) console.log('      ✗ ' + e);
    if (r.vides) fautes.push(`${nomR} : écran vide ${r.vides} image(s)`);
    if (r.nues.length) fautes.push(`${nomR} : ${r.nues.length} attente(s) nue(s) (« ${r.nues[0].txt} »)`);
    if (r.cls > SEUIL_CLS) fautes.push(`${nomR} : CLS ${r.cls}`);
    if (r.sauts > SEUIL_SAUTS) fautes.push(`${nomR} : ${r.sauts} saut(s)`);
    if (r.copie != null && !r.copieHeure) fautes.push(`${nomR} : copie montrée sans son heure`);
    if (r.premierContenu == null) fautes.push(`${nomR} : aucun contenu`);
  };
  const surveiller = (pg) => { const e = []; pg.on('pageerror', (x) => e.push(x.message.slice(0, 140))); return e; };
  const cle = (id) => ({ garage: 'stock' }[id] || id);
  try {
    if (FILM) fs.mkdirSync(FILM, { recursive: true });
    for (const L of LARGEURS) {
      console.log(`— ${L} px · CPU ×${L < 700 ? 4 : 2} · ${path.relative(process.cwd(), DIST) || DIST}`);
      const ouvrir = async (ctx, id, nomR) => {
        const pg = await ctx.newPage(); const err = surveiller(pg);
        const f = await filmer(ctx, pg, L);
        const t0 = Date.now() / 1000;
        await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'commit', timeout: 120000 }).catch(() => {});
        if (process.env.FORME) {
          // OUTIL (pas un juge) : la géométrie du squelette de la coque, pour dessiner celui de l'écran de démarrage
          await pg.waitForFunction(() => !document.getElementById('vrm-demarrage') && document.querySelector('.vrm-squelette'), null, { timeout: 30000, polling: 50 }).catch(() => {});
          const geo = await pg.evaluate(() => [...document.querySelectorAll('.vrm-main h1, header, .vrm-squelette, .vrm-squelette *, [data-n-onglets], [data-n-onglets] > *, .vrm-main, aside, .n-barre-haut, .n-barre-haut *')].slice(0, 160).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.localName}.${String(e.className).split(' ').slice(0, 3).join('.')} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} r=${c.borderRadius} bg=${c.backgroundColor} pad=${c.padding} mar=${c.margin}`; })).catch((e) => ['ERR ' + e.message]);
          fs.writeFileSync(`${process.env.FORME}-${L}-${cle(id)}.txt`, geo.join('\n'));
          await pg.screenshot({ path: `${process.env.FORME}-${L}-${cle(id)}.png` }).catch(() => {});
        }
        await attendre(DUREE);
        noter(nomR, await relever(pg), err);
        await f.cdp.send('Page.stopScreencast').catch(() => {});
        await planche(ctx, nomR, f.images, t0, L);
        await f.cdp.detach().catch(() => {}); await pg.close();
      };
      if (SCENARIOS.includes('froid')) for (const id of ECRANS) { const ctx = await contexte(L); await ouvrir(ctx, id, `${L}-froid-${cle(id)}`); await ctx.close(); }
      if (SCENARIOS.some((x) => ['chaud', 'jour', 'feuille'].includes(x))) {
        const ctx = await contexte(L);
        { const pg = await ctx.newPage();
          await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
          await pret(pg, 'journee', 90000);
          for (const id of ECRANS) { await aller(pg, id); await attendre(6000); }
          await attendre(2000); await pg.close(); }
        if (SCENARIOS.includes('chaud')) for (const id of ECRANS) await ouvrir(ctx, id, `${L}-chaud-${cle(id)}`);
        // « jour » : la 1re ouverture d'un jour — l'app est sur l'appareil (service worker), la session aussi, mais les copies
        // d'écran sont d'hier (elles ne se montrent que le jour de leur capture) : on les efface avant chaque ouverture.
        if (SCENARIOS.includes('jour')) for (const id of ECRANS) {
          const pg = await ctx.newPage();
          await pg.goto(`http://localhost:${PORT}/vrm-icon-v5-32.png`).catch(() => {});
          await pg.evaluate(async () => { try { for (const k of Object.keys(localStorage)) if (/^vrm_copie_index:|_instantane:/.test(k)) localStorage.removeItem(k); } catch (_) {} await new Promise((r) => { try { const q = indexedDB.deleteDatabase('vrm-copies-ecrans'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (_) { r(); } }); }).catch(() => {});
          await pg.close();
          await ouvrir(ctx, id, `${L}-jour-${cle(id)}`);
        }
        if (SCENARIOS.includes('feuille')) for (const id of ['annonces', 'ventes']) {
          const pg = await ctx.newPage(); const err = surveiller(pg);
          await pg.goto(`http://localhost:${PORT}/?tab=${id}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
          await pret(pg, id); await attendre(5000);
          const f = await filmer(ctx, pg, L);
          const ligne = await pg.$('.vrm-main [data-attente="pret"] [data-eg-article], .vrm-main [data-attente="pret"] [data-vn-rang], .vrm-main [data-attente="pret"] [data-fiche-ligne], .vrm-main [data-attente="pret"] .n-rangee[role="button"], .vrm-main [data-attente="pret"] button.n-rangee');
          const debut = await pg.evaluate(() => { const M = window.__vrmCsv; const t = Math.round(performance.now() - M.t0); M.depuis = t; M.premierContenu = null; M.sauts = []; M.vides = []; M.nues = []; return t; });
          const t0 = Date.now() / 1000;
          // la feuille : on juge ce qui apparaît PAR-DESSUS (la feuille elle-même), le contenu se lit dans sa zone
          await pg.evaluate(() => { const M = window.__vrmCsv; M.feuille = true; });
          if (ligne) await ligne.tap().catch(() => ligne.click().catch(() => {}));
          await attendre(4000);
          const M = await relever(pg);
          if (M && !ligne) M.premierContenu = null;
          if (M && M.feuilleVue != null) console.log(`      feuille posée à ${M.feuilleVue - debut} ms`);
          noter(`${L}-feuille-${id}`, M, err, debut);
          await f.cdp.send('Page.stopScreencast').catch(() => {});
          await planche(ctx, `${L}-feuille-${id}`, f.images, t0, L);
          await f.cdp.detach().catch(() => {}); await pg.close();
        }
        await ctx.close();
      }
    }
  } finally { await nav.close(); srv.close(); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rapport, null, 1));
  const R = Object.values(rapport);
  console.log(`\nTotal : ${R.reduce((s, r) => s + r.vides, 0)} image(s) vide(s) · ${R.reduce((s, r) => s + r.nues.length, 0)} attente(s) nue(s) · ${R.reduce((s, r) => s + r.sauts, 0)} saut(s) · CLS max ${Math.max(0, ...R.map((r) => r.cls))} sur ${R.length} ouvertures`);
  for (const f of fautes) console.log('  ✗ ' + f);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
