// ════════════════════════════════════════════════════════════════════════════
//  BANC « premiers-pas » (15 déc.) — le premier jour guidé (récit : docs/passation/2026-12-15-premier-jour.md).
//  Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort). Il MESURE (data-*, nombres) :
//   R  RIEN REÇU — un compte neuf, base vide, aucune extension : la page dit « 0 sur N », AUCUNE case cochée.
//   P  PAS SU — la route des preuves d'adresse et celle de l'abonnement répondent 500 : ces deux étapes disent « pas su »,
//      jamais cochées.
//   D  DONNÉES REÇUES — l'extension (faux pont, à jour, connectée à CE compte VRM), un compte Vinted relié ET lu (une ligne
//      `harvest_*`), l'essai en cours : ces cases-là cochées, les autres non ; UN seul bouton plein ; toucher une étape
//      ne coche rien (le nombre ne bouge pas).
//   C  LA CARTE d'Aujourd'hui (« Bien démarrer » fini) : visible, son « × » la ferme, rechargée elle ne revient pas.
//   M  LE MENU DU COMPTE porte « Premiers pas » (ordinateur : la carte du compte ; téléphone : la photo).
//   T  L'ÉTAPE CHANGE SOUS SES YEUX (l'extension arrive pendant que la page est ouverte) : CLS 0 depuis son arrivée.
//   S  (exigence de Julien, 15 déc.) AUCUN BOUTON NE BOUGE pendant un swipe ou un défilement (vertical et horizontal ; écart
//      de chaque bouton à la page mesuré à chaque image), et AUCUN DÉCALAGE à l'arrivée ou au départ d'une étape : CLS de la
//      page « Premiers pas » = 0 depuis son montage (PerformanceObserver `layout-shift`, hors geste récent) pendant que
//      l'extension arrive et que les cases se cochent ; la carte d'Aujourd'hui tient UNE hauteur de sa place à son contenu.
//      Cibles : chaque touchable de la page et de la carte ≥ 44 px.
//  `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures à REGARDER), `PARTIES=R,P,D,C,M`.
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5190 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'R,P,D,T,C,M');
const SRC_APP = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8');
const VERSION = (SRC_APP.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || '5.655.0';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await Promise.race([f(), new Promise((_, ko) => setTimeout(() => ko(new Error('partie trop longue (' + Math.round(LIMITE / 1000) + ' s) : page bloquée')), LIMITE))]); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const LIMITE = Number(process.env.BANC_LIMITE_PARTIE) || 300000;   // une partie qui ne rend pas la main (page plantée) rapporte, sans bloquer le banc
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const NEUF = () => new Date(Date.now() - 3600e3).toISOString();
const PLATEFORMES = { sites: ['vinted', 'leboncoin', 'ebay'], at: iso(0) };
const main = (extra = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: PLATEFORMES, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...extra });
const ABO_ESSAI = { ok: true, statut: 'trialing', finPeriode: new Date(Date.now() + 3 * 864e5).toISOString(), acces: true, configure: true };
const api = ({ preuves = 200, abo = 200 } = {}) => (u) => {
  if (/email-rattacher/.test(u) && /mode=preuves/.test(u)) return preuves === 200 ? { body: { ok: true, cloisonnee: true, adresses: { 'vendeuse.ux@exemple.test': { etat: 'envoye', retenue: false } } } } : { status: preuves, body: { ok: false } };
  if (/\/api\/compte/.test(u) && /mode=abonnement/.test(u)) return abo === 200 ? { body: ABO_ESSAI } : { status: abo, body: { ok: false } };
  return null;
};
// Le faux pont de l'extension (comme bridge.js) : à jour, connectée à CE compte VRM.
// `differe` : le pont se tait jusqu'à `window.__ppPont = true` (l'extension ARRIVE pendant que la page est ouverte : partie T).
const pont = (pg, differe = false) => pg.addInitScript(([uid, v, differe]) => {
  const post = (m) => window.postMessage(m, '*');
  if (differe) window.__ppPont = false;
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (differe && !window.__ppPont) return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: v });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: v, code: v, vrm: { ok: true, connecte: true, user_id: uid }, vinted: { uid: '9001', login: 'compte_essai' }, cmds: {} } });
  });
  if (!differe) post({ __vmr: 'ready', version: v });
}, [H.UID, VERSION, differe]);
const sonde = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-premiers-pas]');
  if (!p) return null;
  const etapes = Object.fromEntries([...p.querySelectorAll('[data-pp-etape]')].map((r) => [r.getAttribute('data-pp-etape'), r.getAttribute('data-pp-etat')]));
  const pleins = [...p.querySelectorAll('[data-n-variante="plein"], .sb-btn-plein')].filter((b) => b.getBoundingClientRect().height > 0).length;
  return { n: p.getAttribute('data-premiers-pas'), fini: p.getAttribute('data-pp-fini'), etapes, courante: (document.querySelector('[data-pp-courante]') || {}).getAttribute ? document.querySelector('[data-pp-courante]').getAttribute('data-pp-courante') : null, pleins,
    texte: (p.innerText || '').slice(0, 1200) };
});
const attendreLu = (pg) => H.attendre(pg, async () => { const s = await sonde(pg); return !!s && !Object.values(s.etapes).includes('lecture'); }, 15000);
// LES DÉCALAGES (layout-shift) : notés dès le chargement ; l'heure où la page ou la carte apparaît d'abord.
// MUTATIONS (preuve que les mesures S savent échouer) : `BANC_MUTATION=hauteur` rend au bloc de l'étape en cours une hauteur
// selon son contenu (S7 doit rougir) ; `BANC_MUTATION=colle` fixe le bouton du geste à l'écran (S3 doit rougir).
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUTATION = { hauteur: '.pp-courante,.pp-bulle,.pp-conseil{height:auto!important}.pp-courante{grid-template-rows:auto auto!important}.pp-geste-place{height:0!important}',
  colle: '.pp-courante .n-actions{position:fixed!important;left:60px!important;bottom:110px!important;z-index:50!important}' }[MUTATION] || '';
const instrumenter = (pg) => pg.addInitScript((css) => {
  if (css) { const pose = () => { const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pose); else pose(); }
  window.__pp = { shifts: [], vuPage: null, vuCarte: null, hCarte: [] };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) {
      const carte = document.querySelector('[data-pp-carte],[data-pp-carte-place]');
      const srcs = (e.sources || []).map((x) => x.node).filter(Boolean);
      window.__pp.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput,
        carte: !!carte && srcs.some((n) => n.isConnected && (carte.contains(n) || (carte.compareDocumentPosition(n) & 4))),
        page: srcs.some((n) => n.isConnected && n.closest && n.closest('[data-premiers-pas]')),
        quoi: (e.sources || []).map((x) => { const n = x.node; const nom = n && n.getAttribute ? ((n.closest && n.closest('[data-pp-etape]') ? n.closest('[data-pp-etape]').getAttribute('data-pp-etape') + ':' : '') + (n.getAttribute('class') || n.tagName)) : String(n && n.nodeName);
          return nom + ' ' + Math.round(x.previousRect.y) + '→' + Math.round(x.currentRect.y) + ' h' + Math.round(x.previousRect.height) + '→' + Math.round(x.currentRect.height); }).join(' | ').slice(0, 300) });
    } }).observe({ type: 'layout-shift', buffered: true });
  } catch (_) {}
  const voir = () => {
    const P = window.__pp;
    const pg = document.querySelector('[data-premiers-pas]');
    if (P.vuPage == null && pg && !pg.closest('.vrm-attente-cache') && pg.getBoundingClientRect().height > 0) P.vuPage = performance.now();
    const c = document.querySelector('[data-pp-carte],[data-pp-carte-place]');
    if (c) { if (P.vuCarte == null) P.vuCarte = performance.now(); const h = Math.round(c.getBoundingClientRect().height); if (P.hCarte[P.hCarte.length - 1] !== h) P.hCarte.push(h); }
    requestAnimationFrame(voir);
  };
  requestAnimationFrame(voir);
}, CSS_MUTATION);
// Le CLS DE LA PAGE : les décalages dont un élément déplacé est DANS « Premiers pas », depuis qu'elle est visible (la brique
// d'attente de la coque, commune à tous les écrans, est rapportée à part : `coque`, pour information).
const clsPage = (pg) => pg.evaluate(() => { const P = window.__pp; if (!P || P.vuPage == null) return null;
  const apres = P.shifts.filter((x) => !x.input && x.t >= P.vuPage - 1), l = apres.filter((x) => x.page);
  return { cls: +l.reduce((a, x) => a + x.v, 0).toFixed(4), l: l.map((x) => x.quoi + ' ' + x.v.toFixed(4)), coque: +apres.filter((x) => !x.page).reduce((a, x) => a + x.v, 0).toFixed(4) }; });
const clsCarte = (pg) => pg.evaluate(() => { const P = window.__pp; if (!P || P.vuCarte == null) return null;
  const l = P.shifts.filter((x) => !x.input && x.t >= P.vuCarte - 1 && x.carte); return { cls: +l.reduce((a, x) => a + x.v, 0).toFixed(4), hauteurs: P.hCarte.slice(), l: l.map((x) => x.quoi + ' ' + x.v.toFixed(4)) }; });
// Les touchables d'un bloc : chacun ≥ 44 px (ce qui est affiché ; un élément caché ne compte pas).
const cibles = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].flatMap((r) => [...r.querySelectorAll('button, a[href], [role="button"], summary, input')])
  .filter((b) => { const z = b.getBoundingClientRect(); return z.width > 0 && z.height > 0 && getComputedStyle(b).visibility !== 'hidden'; })
  .map((b) => { const z = b.getBoundingClientRect(); return { q: (b.getAttribute('aria-label') || b.textContent || b.tagName).trim().slice(0, 40), w: Math.round(z.width), h: Math.round(z.height) }; })
  .filter((x) => x.w < 44 || x.h < 44), sel);
// AUCUN BOUTON NE BOUGE : pendant le geste, à chaque image, l'écart de chaque touchable au coin de la page est comparé à celui
// d'avant ; la page ne glisse jamais de côté (ni scrollX, ni son bord gauche).
const immobiles = async (pg, W) => {
  await pg.evaluate(() => {
    const root = document.querySelector('[data-premiers-pas]');
    const els = [...root.querySelectorAll('button, a[href], [role="button"], summary')].filter((b) => b.getBoundingClientRect().height > 0);
    const pos = () => { const R = root.getBoundingClientRect(); return els.map((b) => { const z = b.getBoundingClientRect(); return [z.left - R.left, z.top - R.top, z.width, z.height]; }); };
    const r0 = root.getBoundingClientRect().left, p0 = pos();
    const M = window.__ppImmo = { n: els.length, max: 0, cote: 0, images: 0, fin: false };
    const tour = () => {
      if (M.fin) return;
      const p = pos(); M.images++;
      p.forEach((q, i) => { for (let k = 0; k < 4; k++) M.max = Math.max(M.max, Math.abs(q[k] - p0[i][k])); });
      M.cote = Math.max(M.cote, Math.abs(root.getBoundingClientRect().left - r0), Math.abs(window.scrollX || 0), Math.abs((document.scrollingElement || document.documentElement).scrollLeft || 0));
      requestAnimationFrame(tour);
    };
    requestAnimationFrame(tour);
  });
  if (W < 600) {
    const cdp = await pg.context().newCDPSession(pg);
    const glisse = async (x0, y0, x1, y1) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12 }] }); await pg.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await pg.waitForTimeout(500);
    };
    await glisse(200, 640, 200, 220);     // défilement vers le bas
    await glisse(330, 420, 40, 430);      // swipe vers la gauche
    await glisse(60, 420, 350, 410);      // swipe vers la droite
    await glisse(200, 240, 200, 660);     // retour en haut
  } else {
    await pg.mouse.move(700, 500);
    for (const d of [300, 300, -200, -400]) { await pg.mouse.wheel(0, d); await pg.waitForTimeout(250); }
    await pg.mouse.wheel(400, 0); await pg.waitForTimeout(250);
  }
  await pg.waitForTimeout(300);
  return pg.evaluate(() => { const M = window.__ppImmo; M.fin = true; return { n: M.n, max: +M.max.toFixed(2), cote: +M.cote.toFixed(2), images: M.images }; });
};
const cochees = (s) => Object.entries((s && s.etapes) || {}).filter(([, e]) => e === 'fait').map(([k]) => k);

async function partieR(nav, W, th) {
  const T = `[R ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api() });
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  const cl = await clsPage(o.pg);
  dit(!!cl && cl.cls === 0, `${T} S1 CLS 0 de la page, de son montage à la fin des lectures`, cl);
  const pt = await cibles(o.pg, '[data-premiers-pas]');
  dit(!pt.length, `${T} S2 chaque touchable de la page ≥ 44 px`, pt);
  const im = await immobiles(o.pg, W);
  dit(im.n > 0 && im.images > 5 && im.max <= 0.5 && im.cote <= 0.5, `${T} S3 aucun bouton ne bouge pendant le swipe / le défilement (${im.n} boutons, ${im.images} images)`, im);
  dit(!!s, `${T} R0 la page « Premiers pas » est montée`, s);
  // L'essai en cours est une donnée REÇUE (le serveur le dit) : c'est la seule case permise ici.
  dit(!!s && cochees(s).every((k) => k === 'abonnement'), `${T} R1 rien reçu ⇒ aucune case cochée (sauf l'essai, lu du serveur)`, s && s.etapes);
  dit(!!s && s.etapes.extension !== 'fait' && s.etapes.vinted !== 'fait' && s.etapes.emails !== 'fait', `${T} R2 extension, Vinted, e-mails : pas cochés`, s && s.etapes);
  dit(!!s && s.pleins <= 1, `${T} R3 un seul bouton plein`, s && s.pleins);
  dit(!o.journal.ecritures.some((e) => /vrm_premiers|premiers_pas/.test(e)), `${T} R4 l'écran n'écrit aucune case`, o.journal.ecritures);
  dit(!o.journal.erreurs.length, `${T} R5 aucune erreur de page`, o.journal.erreurs);
  await capture(o.pg, `pp-rien-${W}-${th}`);
  await o.ctx.close();
}

async function partieP(nav, W, th) {
  const T = `[P ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api({ preuves: 500, abo: 500 }) });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  dit(!!s && s.etapes.emails === 'passu' && s.etapes.abonnement === 'passu', `${T} P1 preuves et abonnement pas lus ⇒ « pas su »`, s && s.etapes);
  dit(!!s && !cochees(s).length, `${T} P2 « pas su » n'est jamais coché`, s && s.etapes);
  dit(!!s && /Pas pu vérifier|Could not check/.test(s.texte), `${T} P3 l'écran le DIT`, s && s.texte);
  await o.ctx.close();
}

async function partieD(nav, W, th) {
  const T = `[D ${W} ${th}]`;
  const lignes = [main(), { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } }];
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes, comptes: H.COMPTE, panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api() });
  await pont(o.pg);
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  const courante0 = await o.pg.evaluate(() => { const c = document.querySelector('[data-pp-courante]'); return c ? c.getAttribute('data-pp-courante') : null; });
  await attendreLu(o.pg);
  await H.attendre(o.pg, async () => { const s = await sonde(o.pg); return !!s && s.etapes.extension === 'fait'; }, 8000);
  await o.pg.waitForTimeout(800);
  const s = await sonde(o.pg);
  const cl = await clsPage(o.pg);
  dit(!!cl && cl.cls === 0, `${T} S4 CLS 0 pendant que les étapes arrivent et partent (étape en cours ${courante0 || '—'} → ${s && s.courante})`, cl);
  dit(!!s && s.etapes.vinted === 'fait', `${T} D1 un compte Vinted relié ET lu ⇒ « Un onglet vinted.fr » coché`, s && s.etapes);
  dit(!!s && s.etapes.abonnement === 'fait', `${T} D2 l'essai lu du serveur ⇒ coché`, s && s.etapes);
  dit(!!s && s.etapes.emails === 'afaire' && s.etapes.leboncoin !== 'fait' && s.etapes.ebay !== 'fait', `${T} D3 adresse pas prouvée, Leboncoin et eBay sans donnée ⇒ pas cochés`, s && s.etapes);
  dit(!!s && s.etapes.extension === 'fait' && s.etapes.brancher === 'fait', `${T} D4 l'extension à jour, connectée à CE compte ⇒ installer et brancher cochés`, s && s.etapes);
  dit(!!s && s.pleins === 1 && !!s.courante, `${T} D5 l'étape en cours a UN bouton plein`, s && { p: s.pleins, c: s.courante });
  // La feuille « compte_essai est relié à VRM » (de l'app, à l'arrivée d'un compte) se ferme d'abord pour la capture.
  await o.pg.getByRole('button', { name: /^Fermer$/ }).first().click({ timeout: 3000 }).catch(() => {});
  await o.pg.waitForTimeout(600);
  await capture(o.pg, `pp-page-${W}-${th}`);
  // Toucher une étape pas faite OUVRE son geste ; elle ne se coche pas.
  const avant = s && s.n;
  await o.pg.evaluate(() => { window.open = () => null; });
  await o.pg.locator('[data-pp-etape="leboncoin"]').first().click().catch(() => {});
  await o.pg.waitForTimeout(400);
  await o.pg.goto(`http://localhost:${PORT}/?tab=premierspas`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(800);
  const s2 = await sonde(o.pg);
  dit(!!s2 && s2.n === avant && s2.etapes.leboncoin !== 'fait', `${T} D6 un toucher ne coche rien (le compte ne bouge pas)`, [avant, s2 && s2.n]);
  await o.ctx.close();
}

// T  L'ÉTAPE CHANGE SOUS SES YEUX : la page est ouverte, lue, l'étape en cours est « Installer l'extension » ; l'extension
//    ARRIVE (le pont se réveille) : les cases se cochent, l'étape en cours devient une autre. CLS 0 mesuré depuis son arrivée.
async function partieT(nav, W, th) {
  const T = `[T ${W} ${th}]`;
  const lignes = [main(), { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } }];
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes, comptes: H.COMPTE, panne: null }, tab: 'premierspas', creeLe: NEUF(), api: api() });
  await pont(o.pg, true);
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
  await attendreLu(o.pg);
  await o.pg.waitForTimeout(1500);
  const avant = await sonde(o.pg);
  // Le compte commence MAINTENANT : seuls les décalages après l'arrivée de l'extension comptent.
  await o.pg.evaluate((v) => { window.__pp.vuPage = performance.now(); window.__ppPont = true; window.postMessage({ __vmr: 'ready', version: v }, '*'); }, VERSION);
  await H.attendre(o.pg, async () => { const s = await sonde(o.pg); return !!s && s.etapes.extension === 'fait' && s.courante !== (avant && avant.courante); }, 20000);
  await o.pg.waitForTimeout(1500);
  const apres = await sonde(o.pg);
  dit(!!avant && avant.courante === 'extension' && !!apres && apres.courante && apres.courante !== 'extension', `${T} T1 l'étape en cours change sous ses yeux (${avant && avant.courante} → ${apres && apres.courante})`, { avant: avant && avant.etapes, apres: apres && apres.etapes });
  const cl = await clsPage(o.pg);
  dit(!!cl && cl.cls === 0, `${T} S7 CLS 0 quand une étape part et qu'une autre arrive`, cl);
  await o.ctx.close();
}

async function partieC(nav, W, th) {
  const T = `[C ${W} ${th}]`;
  const lignes = [main(), { id: 'harvest_9001_listings', data: { capturedAt: iso(0.01), nItems: 3, items: [] } }];
  const base = { lignes, comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'journee', creeLe: NEUF(), api: api() });
  await pont(o.pg);
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  const vue = await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-pp-carte]')), 20000);
  await o.pg.waitForTimeout(1500);
  const cc = await clsCarte(o.pg);
  dit(!!cc && cc.hauteurs.length === 1 && cc.cls === 0, `${T} S5 la carte tient UNE hauteur (de sa place à son contenu), aucun décalage sous elle`, cc);
  const ct = await cibles(o.pg, '[data-pp-carte]');
  dit(!ct.length, `${T} S6 chaque touchable de la carte ≥ 44 px`, ct);
  const c = await o.pg.evaluate(() => { const x = document.querySelector('[data-pp-carte]'); return x ? { n: x.getAttribute('data-pp-carte'), bd: !!document.querySelector('[data-ux-bien-demarrer]'), suivante: (x.querySelector('[data-pp-carte-suivante]') || { getAttribute: () => '' }).getAttribute('data-pp-carte-suivante') } : null; });
  dit(vue && !!c && !c.bd && !!c.suivante, `${T} C1 « Bien démarrer » fini ⇒ la carte « Premiers pas », seule, avec l'étape suivante`, c);
  if (c) {
    await o.pg.getByRole('button', { name: /^Fermer$/ }).first().click({ timeout: 3000 }).catch(() => {});
    await o.pg.waitForTimeout(600);
    await o.pg.locator('[data-pp-carte]').first().scrollIntoViewIfNeeded().catch(() => {});
    await capture(o.pg, `pp-carte-${W}-${th}`);
  }
  await o.pg.locator('[data-pp-masquer]').first().click().catch(() => {});
  await o.pg.waitForTimeout(500);
  dit(await o.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C2 son « × » la ferme`);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(6000);
  dit(await o.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C3 rechargée, elle ne revient pas (fermée pour de bon)`);
  await o.ctx.close();
  // Un compte d'avant ne la voit jamais.
  const o2 = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main(), lignes[1]], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: iso(60), api: api() });
  await o2.pg.waitForTimeout(7000);
  dit(await o2.pg.evaluate(() => !document.querySelector('[data-pp-carte]')), `${T} C4 un compte d'avant ne la voit pas`);
  await o2.ctx.close();
}

async function partieM(nav, W, th) {
  const T = `[M ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'journee', creeLe: iso(60), api: api() });
  await o.pg.waitForTimeout(4000);
  if (W >= 1000) await o.pg.locator('[data-nav-compte]').first().click().catch(() => {});
  else await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm:profil-ouvrir')));   // la photo du compte ouvre ce menu (App.jsx)
  const vu = await H.attendre(o.pg, () => o.pg.evaluate(() => [...document.querySelectorAll('[data-pp-menu]')].some((e) => e.getBoundingClientRect().height > 0)), 5000);
  dit(vu, `${T} M1 « Premiers pas » est dans le menu du compte`);
  await capture(o.pg, `pp-menu-${W}-${th}`);
  if (vu) {
    await o.pg.locator('[data-pp-menu]').first().click().catch(() => {});
    dit(await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-premiers-pas]')), 10000), `${T} M2 il ouvre la page`);
  }
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist absent : npm run build'); process.exit(1); }
  const srv = H.serveur(DIST).listen(PORT);
  const nav = await nav0();
  try {
    for (const W of LARGEURS) for (const th of THEMES) {
      if (PARTIES.includes('R')) await essaie(`[R ${W} ${th}]`, () => partieR(nav, W, th));
      if (PARTIES.includes('D')) await essaie(`[D ${W} ${th}]`, () => partieD(nav, W, th));
      if (PARTIES.includes('T')) await essaie(`[T ${W} ${th}]`, () => partieT(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('P')) await essaie(`[P ${W} ${th}]`, () => partieP(nav, W, th));
      if (PARTIES.includes('C')) await essaie(`[C ${W} ${th}]`, () => partieC(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('M')) await essaie(`[M ${W} ${th}]`, () => partieM(nav, W, th));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
