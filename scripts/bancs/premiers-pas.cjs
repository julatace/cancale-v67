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
//   G  (16 déc.) À L'ORDINATEUR, rien ne passe sous l'île (loupe, cloche) : le bandeau d'essai de la coque, sur « Premiers pas »,
//      Brancher VRM et Paramètres ; « Premiers pas » a son grand titre.
//  `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures à REGARDER), `PARTIES=R,P,D,T,G,C,M`.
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
const PARTIES = liste('PARTIES', 'R,P,D,T,G,C,M,F');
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
  return { n: p.getAttribute('data-premiers-pas'), fini: p.getAttribute('data-pp-fini'), posee: p.getAttribute('data-pp-posee') === '1', etapes, courante: (document.querySelector('[data-pp-courante]') || {}).getAttribute ? document.querySelector('[data-pp-courante]').getAttribute('data-pp-courante') : null, pleins,
    texte: (p.innerText || '').slice(0, 1200) };
});
const attendreLu = (pg) => H.attendre(pg, async () => { const s = await sonde(pg); return !!s && s.posee && !Object.values(s.etapes).includes('lecture'); }, 15000);
// (31 déc., constat 22) Les étapes déjà faites tiennent sur « N faites » : un toucher les montre. Les coches se jugent LÀ, après la mesure des décalages.
const montrerFaites = async (pg) => { const b = pg.locator('[data-pp-voir-faites="0"]'); if (await b.count()) { await b.first().click(); await pg.waitForSelector('[data-pp-voir-faites="1"]', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(300); } };
// LES DÉCALAGES (layout-shift) : notés dès le chargement ; l'heure où la page ou la carte apparaît d'abord.
// MUTATIONS (preuve que les mesures S savent échouer) : `BANC_MUTATION=hauteur` rend au bloc de l'étape en cours une hauteur
// selon son contenu (S7 doit rougir) ; `BANC_MUTATION=colle` fixe le bouton du geste à l'écran (S3 doit rougir) ;
// `BANC_MUTATION=ecart` pousse la carte d'Aujourd'hui de 60 px (S9 doit rougir).
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUTATION = { hauteur: '.pp-courante,.pp-bulle,.pp-conseil{height:auto!important}.pp-courante{grid-template-rows:auto auto!important}.pp-geste-place{height:0!important}',
  colle: '.pp-courante .n-actions{position:fixed!important;left:60px!important;bottom:110px!important;z-index:50!important}',
  grise: '[data-pp-autres] [data-pp-etape="achats"] .n-rangee-corps{opacity:.45!important}',
  ecart: ':root:root:root:root body .vrm-main.vrm-main .n-v4-journee > .n-v4-pp{margin-top:100px!important}@media(min-width:1024px){:root:root body .vrm-main .n-v4-journee > .n-v4-pp{translate:0 60px!important}}' }[MUTATION] || '';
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
  .filter((x) => { const min = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches ? 36 : 44; return x.w < min || x.h < min; }), sel);   // 44 px au doigt ; à la souris 36 px, la cible du design (comme le banc carte-stats)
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
  dit(!pt.length, `${T} S2 chaque touchable de la page ≥ 44 px au doigt (36 à la souris)`, pt);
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

// F · (1er janv. 2027) L'ESSAI N'EST PROPOSÉ QUE SI UNE OFFRE EST OUVERTE : un compte sans abonnement, offres ouvertes puis toutes fermées.
async function partieF(nav, W, th) {
  for (const ouvert of [true, false]) {
    const T = `[F ${W} ${th} offres ${ouvert ? 'ouvertes' : 'fermées'}]`;
    const sans = { ok: true, statut: '', plan: 'gratuit', acces: true, configure: true, essaiDispo: true, offres: { extension: { ouvert }, pro: { ouvert }, illimite: { ouvert: false } } };
    const a = api();
    const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab: 'premierspas', creeLe: NEUF(), api: (u) => (/mode=abonnement/.test(u) ? { body: sans } : a(u)) });
    await o.pg.waitForSelector('[data-premiers-pas]', { timeout: 20000 }).catch(() => {});
    await attendreLu(o.pg); await o.pg.waitForTimeout(800);
    const s = await sonde(o.pg);
    dit(!!s && (ouvert ? s.etapes.abonnement === 'afaire' : !('abonnement' in s.etapes) || s.etapes.abonnement === 'inutile'), `${T} « Commence ton essai gratuit » ${ouvert ? 'proposé' : 'pas proposé'}`, s && s.etapes);
    await capture(o.pg, `pp-offres-${ouvert ? 'ouvertes' : 'fermees'}-${W}-${th}`);
    await o.ctx.close();
  }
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
  await o.pg.waitForTimeout(2500);   // le pont répond, les lectures finissent : ce qui bouge pendant ce temps est compté
  const cl = await clsPage(o.pg);
  const rang = await o.pg.evaluate(() => { const f = document.querySelector('[data-pp-faites]'); return f ? { n: Number(f.getAttribute('data-pp-faites')), ouvert: f.querySelectorAll('[data-pp-etape]').length, dehors: [...document.querySelectorAll('[data-pp-liste] [data-pp-etape][data-pp-etat="fait"]')].length } : null; });
  // La feuille « compte_essai est relié à VRM » (de l'app) couvre la page : il la ferme, puis il touche.
  await o.pg.getByRole('button', { name: /^Fermer$/ }).first().click({ timeout: 3000 }).catch(() => {});
  await o.pg.waitForTimeout(600);
  await montrerFaites(o.pg);
  const s = await sonde(o.pg);
  const dedans = await o.pg.evaluate(() => document.querySelectorAll('[data-pp-faites] [data-pp-etape][data-pp-etat="fait"]').length);
  dit(!!rang && rang.n > 0 && rang.ouvert === 0 && dedans === rang.n && rang.n + rang.dehors === cochees(s).length, `${T} D0 « ${rang && rang.n} faites » sur une rangée fermée ; un toucher montre exactement celles-là`, { rang, dedans, coches: cochees(s) });
  dit(!!cl && cl.cls === 0, `${T} S4 CLS 0 pendant que les étapes arrivent et partent (étape en cours ${courante0 || '—'} → ${s && s.courante})`, cl);
  dit(!!s && s.etapes.vinted === 'fait', `${T} D1 un compte Vinted relié ET lu ⇒ « Un onglet vinted.fr » coché`, s && s.etapes);
  dit(!!s && s.etapes.abonnement === 'fait', `${T} D2 l'essai lu du serveur ⇒ coché`, s && s.etapes);
  dit(!!s && s.etapes.emails === 'afaire' && s.etapes.leboncoin !== 'fait' && s.etapes.ebay !== 'fait', `${T} D3 adresse pas prouvée, Leboncoin et eBay sans donnée ⇒ pas cochés`, s && s.etapes);
  dit(!!s && s.etapes.extension === 'fait' && s.etapes.brancher === 'fait', `${T} D4 l'extension à jour, connectée à CE compte ⇒ installer et brancher cochés`, s && s.etapes);
  dit(!!s && s.pleins === 1 && !!s.courante, `${T} D5 l'étape en cours a UN bouton plein`, s && { p: s.pleins, c: s.courante });
  // (16 déc., revue de #2117) L'étape en cours dite UNE fois ; aucune coche d'une autre couleur ; aucune rangée éteinte sans geste.
  // La souris hors de la liste d'abord : le survol d'une rangée (voile d'appui) n'est pas son état.
  await o.pg.mouse.move(2, 2); await o.pg.waitForTimeout(400);
  const v = await o.pg.evaluate(() => {
    const p = document.querySelector('[data-premiers-pas]'); if (!p) return null;
    const cour = (document.querySelector('[data-pp-courante]') || {}).getAttribute ? document.querySelector('[data-pp-courante]').getAttribute('data-pp-courante') : '';
    const bulle = (p.querySelector('.pp-courante-phrase') || {}).textContent || '';
    const m = [...p.querySelectorAll('[data-pp-maintenant]')];
    const sous = m[0] ? ((m[0].querySelector('.n-rangee-sous') || {}).textContent || '') : '';
    const couleurs = [...new Set([...p.querySelectorAll('.n-rangee-coche')].filter((c) => c.getBoundingClientRect().height > 0).map((c) => getComputedStyle(c).color))];
    // Le fond d'appui : la rangée « Maintenant » n'a pas le fond des autres ; son titre garde l'encre des autres (pas éteinte).
    const corps = (r) => r && r.querySelector('.n-rangee-corps'), titre = (r) => r && r.querySelector('.n-rangee-titre');
    const autre = [...p.querySelectorAll('[data-pp-etape]')].find((r) => !r.hasAttribute('data-pp-maintenant') && r.getAttribute('data-pp-etat') === 'afaire');
    const fond = m[0] && autre ? getComputedStyle(corps(m[0])).backgroundColor !== getComputedStyle(corps(autre)).backgroundColor
      && getComputedStyle(titre(m[0])).color === getComputedStyle(titre(autre)).color : null;
    const eteintes = [...p.querySelectorAll('[data-pp-etape]')].filter((r) => !r.querySelector('button, a[href], [role="button"]') && r.getAttribute('data-pp-etat') !== 'fait').map((r) => r.getAttribute('data-pp-etape') + ':' + r.getAttribute('data-pp-etat'));
    // Chaque rangée de « Si tu les utilises » a l'air d'une rangée vivante : touchable, et titre, sous-titre, icône, opacité et
    // voile d'appui IDENTIQUES à ceux d'une étape « à faire » de la liste principale (aucune grisée avec un chevron).
    const air = (r) => { const q = (sel) => r.querySelector(sel); const c = q('.n-rangee-corps');
      let op = 1; for (let e = q('.n-rangee-titre'); e && e !== p; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      return [getComputedStyle(q('.n-rangee-titre')).color, q('.n-rangee-sous') ? getComputedStyle(q('.n-rangee-sous')).color : '', q('.n-rangee-icone') ? getComputedStyle(q('.n-rangee-icone')).color : '',
        op.toFixed(2), c ? getComputedStyle(c, '::after').opacity : '', c ? getComputedStyle(c).filter : ''].join(' / '); };
    const ref = [...p.querySelectorAll('[data-pp-liste] [data-pp-etat="afaire"]')].find((r) => !r.hasAttribute('data-pp-maintenant'));
    const grises = ref ? [...p.querySelectorAll('[data-pp-autres] [data-pp-etape]')].filter((r) => !r.querySelector('button, a[href], [role="button"]') || air(r) !== air(ref))
      .map((r) => r.getAttribute('data-pp-etape') + ' « ' + air(r) + ' » ≠ « ' + air(ref) + ' »') : ['pas de rangée de référence'];
    return { cour, n: m.length, cle: m[0] && m[0].getAttribute('data-pp-etape'), sous, bulle, couleurs, fond, eteintes, grises, nAutres: p.querySelectorAll('[data-pp-autres] [data-pp-etape]').length, vestiaire: !!p.querySelector('[data-pp-etape="vestiaire"]') };
  });
  dit(!!v && v.n === 1 && v.cle === v.cour && !!v.bulle && !v.sous.includes(v.bulle) && v.fond === true, `${T} D7 l'étape en cours : sa phrase dans la bulle SEULEMENT, sa rangée marquée « Maintenant » (fond d'appui)`, v);
  dit(!!v && v.couleurs.length === 1, `${T} D8 toutes les coches de la même encre (aucune verte)`, v && v.couleurs);
  dit(!!v && !v.eteintes.length && !v.vestiaire, `${T} D9 aucune rangée éteinte sans geste (Vestiaire, pas dans ses sites, n'y est pas)`, v && v.eteintes);
  dit(!!v && v.nAutres > 0 && !v.grises.length, `${T} D9b « Si tu les utilises » : chaque rangée (${v && v.nAutres}) touchable et aux couleurs d'une étape à faire (aucune grisée)`, v && v.grises);
  // La capture se prend souris hors de la liste (le survol n'est pas un état).
  await o.pg.mouse.move(2, 2);
  // La feuille « compte_essai est relié à VRM » (de l'app, à l'arrivée d'un compte) se ferme d'abord pour la capture.
  await o.pg.getByRole('button', { name: /^Fermer$/ }).first().click({ timeout: 3000 }).catch(() => {});
  await o.pg.mouse.move(2, 2);   // le bouton « Fermer » était au-dessus d'une rangée : son survol grisait la capture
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

// G  (16 déc., revue de #2117) À L'ORDINATEUR, RIEN NE PASSE SOUS L'ÎLE (loupe, cloche) : le bandeau d'essai de la coque laisse sa
//    place sur « Premiers pas » ET sur un autre écran (Brancher VRM, Paramètres) ; « Premiers pas » a son grand titre (h1).
const ILE_SOUS = (pg) => pg.evaluate(() => {
  const vis = (e) => { const z = e.getBoundingClientRect(); return z.width > 0 && z.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const ile = [...document.querySelectorAll('.vrm-barre-haut button, .vrm-barre-haut a[href]')].filter(vis).map((b) => b.getBoundingClientRect());
  const b = document.querySelector('[data-bandeau-abonnement]');
  const coupe = (a, z) => Math.max(0, Math.min(a.right, z.right) - Math.max(a.left, z.left)) * Math.max(0, Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top));
  const rb = b && vis(b) ? b.getBoundingClientRect() : null;
  const gerer = b && b.querySelector('.vrm-bandeau-abo-geste');
  let gererVu = null;
  if (gerer) { const z = gerer.getBoundingClientRect(); const e = document.elementFromPoint(z.left + z.width / 2, z.top + z.height / 2); gererVu = !!e && (e === gerer || gerer.contains(e)); }
  const h1 = [...document.querySelectorAll('h1')].filter(vis).map((h) => h.textContent.trim());
  return { bandeau: !!rb, ile: ile.length, chevauche: rb ? Math.round(ile.reduce((a, z) => a + coupe(rb, z), 0)) : null, gererVu, h1 };
});
async function partieG(nav, W, th) {
  if (W < 1000) return;
  for (const tab of ['premierspas', 'extension', 'settings']) {
    const T = `[G ${W} ${th} ${tab}]`;
    const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [main()], comptes: [], panne: null }, tab, creeLe: NEUF(), api: api() });
    await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-bandeau-abonnement]') && !!document.querySelector('.vrm-barre-haut button')), 20000);
    await o.pg.getByRole('button', { name: /^Fermer$/ }).first().click({ timeout: 2000 }).catch(() => {});
    await o.pg.waitForTimeout(1200);
    const m = await ILE_SOUS(o.pg);
    dit(!!m && m.bandeau && m.ile > 0 && m.chevauche === 0 && m.gererVu === true, `${T} G2 le bandeau d'essai ne passe pas sous la loupe ni la cloche (« Gérer » entier, touchable)`, m);
    if (tab === 'premierspas') {
      dit(!!m && m.h1.some((t) => /Premiers pas|First steps/.test(t)), `${T} G1 « Premiers pas » a son grand titre à l'ordinateur`, m && m.h1);
      await capture(o.pg, `pp-haut-${W}-${th}`);
    }
    await o.ctx.close();
  }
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
  dit(!ct.length, `${T} S6 chaque touchable de la carte ≥ 44 px au doigt (36 à la souris)`, ct);
  // (16 déc., revue de #2117) Le titre et le « × » DANS la carte ; l'écart au bloc d'avant = l'écart entre les blocs d'avant.
  const g = await o.pg.evaluate(() => {
    const x = document.querySelector('[data-pp-carte]'); if (!x) return null;
    const surf = x.querySelector('.n-groupe-carte') || x, S = surf.getBoundingClientRect();
    const dans = (e) => { if (!e) return false; const z = e.getBoundingClientRect(); return z.top >= S.top - 0.5 && z.bottom <= S.bottom + 0.5 && z.left >= S.left - 0.5 && z.right <= S.right + 0.5; };
    // Les blocs de la page : les éléments visibles, de fond opaque ou de titre, qui précèdent la carte dans la colonne pleine.
    const hote = x.closest('.n-v4-pp') || x;
    const blocs = [];
    const fondOpaque = (e) => { const c = getComputedStyle(e).backgroundColor; return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); };
    // (26 déc., refonte ordinateur) Un bloc peut être un CADRE (trait tout autour, sans fond) : c'est un bloc de la page comme un autre.
    const cadre = (e) => { const s = getComputedStyle(e); return ['Top', 'Right', 'Bottom', 'Left'].every((c) => parseFloat(s['border' + c + 'Width']) >= 1 && s['border' + c + 'Style'] !== 'none'); };
    for (const e of document.querySelectorAll('.n-v4-journee *')) {
      if (hote.contains(e) || e.contains(hote)) continue;
      const z = e.getBoundingClientRect();
      if (z.height < 40 || z.width < S.width * 0.6 || !(fondOpaque(e) || cadre(e)) || z.bottom > S.top) continue;
      if (blocs.some((b) => b.e.contains(e))) continue;
      blocs.push({ e, top: z.top, bottom: z.bottom });
    }
    blocs.sort((a, b) => a.bottom - b.bottom);
    // (16 déc., fusion de main) La référence = l'écart entre deux blocs d'avant QU'AUCUN titre de section ne sépare : la section
    // « Achats » de Ma journée (stats-achats-2) pose son titre de groupe (`.n-v4-lab`) entre deux blocs — cet écart-là est celui
    // d'un titre (30 + 10 px + le titre), pas celui de la page entre deux blocs. La carte n'a pas de titre au-dessus d'elle.
    const titres = [...document.querySelectorAll('.n-v4-journee .n-v4-lab')].map((t) => t.getBoundingClientRect()).filter((z) => z.height > 0);
    const titreEntre = (haut, bas) => titres.some((z) => z.top >= haut - 0.5 && z.bottom <= bas + 0.5);
    const n = blocs.length, d1 = n ? S.top - blocs[n - 1].bottom : null;
    let d0 = null;
    for (let i = n - 1; i > 0 && d0 == null; i--) if (!titreEntre(blocs[i - 1].bottom, blocs[i].top)) d0 = blocs[i].top - blocs[i - 1].bottom;
    // (26 déc., refonte ordinateur) À l'ordinateur la page est une GRILLE de blocs directs : l'écart de la page = celui qui revient le plus
    // entre deux blocs qui se suivent, la carte et le grand titre à part (sous le titre : 24, ce n'est pas un écart entre deux blocs).
    if (innerWidth >= 1024) {
      const B = [...document.querySelectorAll('.n-v4-journee > *')].filter((e) => !hote.contains(e) && !e.contains(hote) && !e.matches('.n-tb-tete')).map((e) => e.getBoundingClientRect()).filter((z) => z.height > 1).sort((a, b) => a.top - b.top);
      const ec = []; for (let i = 1; i < B.length; i++) { const d = Math.round(B[i].top - Math.max(...B.slice(0, i).map((z) => z.bottom))); if (d > 0) ec.push(d); }
      const fois = (v) => ec.filter((x) => x === v).length, sûr = [...new Set(ec)].sort((a, b) => fois(b) - fois(a))[0];
      d0 = sûr != null && fois(sûr) >= 2 ? sûr : null;   // un seul écart mesuré n'est pas « celui de la page »
    }
    return { titreDans: dans(x.querySelector('.pp-carte-titre')), croixDans: dans(x.querySelector('[data-pp-masquer]')), ecart: d1 == null ? null : Math.round(d1), ecartAvant: d0 == null ? null : Math.round(d0) };
  });
  dit(!!g && g.titreDans && g.croixDans, `${T} S8 le titre « Premiers pas · n sur N » et son « × » sont DANS la carte`, g);
  dit(!!g && g.ecart != null && g.ecartAvant != null && Math.abs(g.ecart - g.ecartAvant) <= 2, `${T} S9 l'écart au bloc d'avant = celui de la page (${g && g.ecart} px / ${g && g.ecartAvant} px)`, g);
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
      if (PARTIES.includes('F')) await essaie(`[F ${W} ${th}]`, () => partieF(nav, W, th));
      if (PARTIES.includes('D')) await essaie(`[D ${W} ${th}]`, () => partieD(nav, W, th));
      if (PARTIES.includes('T')) await essaie(`[T ${W} ${th}]`, () => partieT(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('P')) await essaie(`[P ${W} ${th}]`, () => partieP(nav, W, th));
      if (PARTIES.includes('G')) await essaie(`[G ${W} ${th}]`, () => partieG(nav, W, th));
      if (PARTIES.includes('C')) await essaie(`[C ${W} ${th}]`, () => partieC(nav, W, th));
      if (th === THEMES[0] && PARTIES.includes('M')) await essaie(`[M ${W} ${th}]`, () => partieM(nav, W, th));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
