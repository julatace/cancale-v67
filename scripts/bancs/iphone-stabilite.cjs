// ════════════════════════════════════════════════════════════════════════════
// BANC : L'IPHONE NE BUGUE PLUS (30 déc., iphone-stabilite)
//        npm run build && node scripts/bancs/iphone-stabilite.cjs
//        NAVIGATEUR=webkit … (le moteur de Safari : job bloquant « Bancs sous WebKit (Safari, bloquant) »)
// ════════════════════════════════════════════════════════════════════════════
// Julien (30 déc., l'app installée sur son iPhone) : « l'application VRM, elle bug beaucoup trop… ça bug énormément sur
// iPhone ». Balayage « touche à tout » de l'app installée (display-mode standalone, 390 × 844 tactile, échelle 2, agent
// d'iPhone, réglage « comme Julien », données INVENTÉES) ; récit : docs/passation/2026-12-30-iphone-stabilite.md.
// Jugé sur la RÈGLE (positions, styles calculés, compteurs — jamais un libellé) :
//  C1 la carte « Être prévenu de chaque vente » (app installée, 8 s après l'ouverture) ne passe JAMAIS au-dessus d'une
//     feuille : feuille ouverte ⇒ aucun `.vrm-inst` visible, le point au centre de la carte désigne la feuille
//     (avant : z 2147481000, elle couvrait le scanner plein écran et toute feuille, et prenait leurs touchers) ;
//  C2 feuille fermée ⇒ la carte revient (rien n'est perdu) ;
//  K1 clavier ouvert (`--vrm-clavier`, posé par la coque depuis `visualViewport`) : le bas d'une feuille SheetShell est
//     AU-DESSUS du clavier (avant : derrière lui, le champ touché caché) ;
//  K2 pareil pour une feuille native (`.n-feuille`) ;
//  K3 clavier refermé ⇒ les feuilles reviennent en bas de l'écran ;
//  P1 `navigator.storage.persist()` demandé UNE fois par lancement (Safari peut sinon vider les photos du studio pas
//     envoyées) ; P2 déjà gardé (`persisted()` vrai) ⇒ pas redemandé ;
//  V1 le verrou de défilement COMPTÉ (src/verrouDefilement.js) : deux verrous rendus dans le désordre ⇒ le style d'origine
//     revient (avant : chaque fenêtre remettait SA copie, la page restait bloquée) — module compilé et exécuté dans la page ;
//  S  chaque écran principal (Aujourd'hui, Annonces, Ventes, Achats, Colis, Messages, Favoris, Argent, Stock,
//     Paramètres) : S1 aucune erreur de page, S2 pas de garde-fou, S3 rien ne déborde à 390, S4 sa feuille d'aide
//     s'ouvre et se FERME par sa croix, S5 après fermeture : la coque n'est plus inerte, aucun `overflow` laissé sur
//     body ni sur l'écran qui défile, l'écran défile, aucune couche fixe invisible ne prend le toucher au centre,
//     S6 aucun champ visible sous 16 px (Safari zoome la page au toucher).
// `SHOTS=<dossier>` : une capture par épreuve (à REGARDER). `ECRANS=journee,ventes` restreint S. `BANC_DIST` : un autre build.
// L'arbre d'avant (origin/main du 30 déc.) : C1, K1, K2, P1, V1 rouges.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'journee,annonces,ventes,achats,cat_bord,messages,favoris,compta,garage,settings');
const URL0 = () => process.env.BANC_URL || `http://localhost:${P.PORT}`;
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `iphone-${nom}.png`) }).catch(() => {}); };

// L'app INSTALLÉE sur l'écran d'accueil : `display-mode: standalone`, `navigator.standalone`, les notifications encore à
// demander ; `persist()` compté (et « déjà gardé » sur demande).
const initIphone = ([deja]) => {
  try { Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true }); } catch (_) {}
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } } : mm(q));
  // WebKit de Linux (CI) n'a ni `Notification` ni `PushManager` : ceux de Safari sur l'écran d'accueil (iOS 16.4+) sont simulés.
  try { if (typeof Notification === 'undefined') { window.Notification = function Notification() {}; window.Notification.requestPermission = () => Promise.resolve('default'); } } catch (_) {}
  try { Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'default' }); } catch (_) {}
  try { if (!('PushManager' in window)) window.PushManager = function PushManager() {}; } catch (_) {}
  try { if (!('serviceWorker' in navigator)) Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { controller: null, ready: new Promise(() => {}), register: () => Promise.reject(new Error('banc')), getRegistration: () => Promise.resolve(undefined), getRegistrations: () => Promise.resolve([]), addEventListener() {}, removeEventListener() {} } }); } catch (_) {}
  window.__persist = 0;
  try {
    const st = navigator.storage || {};
    const faux = { persist: () => { window.__persist++; return Promise.resolve(true); }, persisted: () => Promise.resolve(!!deja), estimate: st.estimate ? st.estimate.bind(st) : () => Promise.resolve({}) };
    Object.defineProperty(navigator, 'storage', { configurable: true, get: () => faux });
  } catch (_) {}
};

async function ouvrirIphone(nav, { deja = false, url = '/?tab=journee' } = {}) {
  const o = await J.ouvrir(P, nav, { W: 390 });
  await o.pg.addInitScript(initIphone, [deja]);
  await o.pg.goto(`${URL0()}${url}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  return o;
}
const toucher = async (pg, sel) => {
  const b = await pg.evaluate((s) => {
    const e = [...document.querySelectorAll(s.q)].find((x) => (!s.re || new RegExp(s.re, 'i').test(x.getAttribute('aria-label') || x.textContent || '')) && x.getClientRects().length);
    if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, sel);
  if (!b) return false;
  await pg.touchscreen.tap(b.x, b.y); return true;
};
const feuilleOuverte = (pg) => pg.waitForFunction(() => [...document.querySelectorAll('[data-feuille]')].some((f) => f.getClientRects().length), null, { timeout: 8000 }).then(() => true, () => false);
const AIDE = { q: 'button[aria-label]', re: '^(Aide|Help|Ayuda|Aiuto|Hilfe)\\b' };

async function epreuveCarteEtClavier(nav) {
  const { ctx, pg, erreurs } = await ouvrirIphone(nav);
  // C : la carte des notifications arrive (8 s), puis une feuille s'ouvre par-dessus.
  const carte = await pg.waitForFunction(() => { const c = document.querySelector('.vrm-push-inst'); return !!(c && c.getClientRects().length); }, null, { timeout: 16000 }).then(() => true, () => false);
  dit(carte, 'C0 la carte « Être prévenu de chaque vente » s’affiche (app installée)', 'jamais montrée en 16 s : le banc ne juge rien');
  await shot(pg, 'carte-seule');
  const rc = await pg.evaluate(() => { const c = document.querySelector('.vrm-push-inst'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await toucher(pg, AIDE);
  const f1 = await feuilleOuverte(pg);
  await pg.waitForTimeout(500);
  await shot(pg, 'carte-sous-feuille');
  if (f1 && carte) {
    const j = await pg.evaluate((pt) => {
      const vis = [...document.querySelectorAll('.vrm-inst')].filter((c) => c.getClientRects().length && getComputedStyle(c).visibility !== 'hidden').length;
      const h = pt && document.elementFromPoint(pt.x, pt.y);
      return { vis, prend: !!(h && h.closest('.vrm-inst')), sous: h ? (h.closest('[data-feuille-cadre],[data-feuille]') ? 'feuille' : String(h.className).slice(0, 40)) : 'rien' };
    }, rc);
    dit(j.vis === 0 && !j.prend, 'C1 feuille ouverte : la carte ne passe pas au-dessus (ni visible, ni prise au toucher)', JSON.stringify(j));
  } else dit(false, 'C1 feuille ouverte : la carte ne passe pas au-dessus', `feuille ${f1} carte ${carte}`);

  // K1 : clavier de 320 px (la hauteur d'un clavier d'iPhone) pendant que la feuille est ouverte.
  const CLAVIER = 320;
  await pg.evaluate((h) => document.documentElement.style.setProperty('--vrm-clavier', h + 'px'), CLAVIER);
  await pg.waitForTimeout(400);
  const k1 = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-feuille]')].filter((x) => x.getClientRects().length).pop(); if (!f) return null; const r = f.getBoundingClientRect(); return { bas: Math.round(r.bottom), haut: Math.round(r.top), cls: String(f.className).slice(0, 40) }; });
  await shot(pg, 'clavier-feuille');
  dit(!!k1 && k1.bas <= 844 - CLAVIER + 1 && k1.haut >= 0, `K1 clavier ouvert : la feuille (SheetShell) tient au-dessus du clavier (bas ≤ ${844 - CLAVIER})`, JSON.stringify(k1));
  await pg.evaluate(() => document.documentElement.style.setProperty('--vrm-clavier', '0px'));
  await pg.waitForTimeout(400);
  const k3 = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-feuille]')].filter((x) => x.getClientRects().length).pop(); return f ? Math.round(f.getBoundingClientRect().bottom) : null; });
  dit(k3 != null && Math.abs(k3 - 844) <= 1, 'K3 clavier refermé : la feuille revient en bas de l’écran', String(k3));
  // ferme par la croix ⇒ C2 la carte revient
  await toucher(pg, { q: '[data-feuille] [data-feuille-croix]' });
  await pg.waitForFunction(() => ![...document.querySelectorAll('[data-feuille]')].some((f) => f.getClientRects().length), null, { timeout: 6000 }).catch(() => {});
  await pg.waitForTimeout(400);
  if (carte) dit(await pg.evaluate(() => { const c = document.querySelector('.vrm-push-inst'); return !!(c && c.getClientRects().length); }), 'C2 feuille fermée : la carte revient');

  // K2 : une feuille native (`.n-feuille`) — « Mes alertes » d'Aujourd'hui, ou à défaut la première qu'un toucher ouvre.
  await pg.evaluate(() => { const c = document.querySelector('.vrm-push-inst [data-inst-geste="fermer"]'); if (c) c.click(); });
  const n = await toucher(pg, { q: 'button,[role=button]', re: 'alerte' });
  const okN = n && await pg.waitForFunction(() => { const f = document.querySelector('.n-feuille-couche[data-n-etat="ouverte"] .n-feuille'); return !!(f && f.getClientRects().length); }, null, { timeout: 8000 }).then(() => true, () => false);
  if (okN) {
    await pg.waitForTimeout(700);
    await pg.evaluate((h) => document.documentElement.style.setProperty('--vrm-clavier', h + 'px'), CLAVIER);
    await pg.waitForTimeout(700);
    const k2 = await pg.evaluate(() => { const f = document.querySelector('.n-feuille-couche[data-n-etat="ouverte"] .n-feuille'); const r = f.getBoundingClientRect(); return { bas: Math.round(r.bottom), haut: Math.round(r.top) }; });
    await shot(pg, 'clavier-feuille-native');
    dit(k2.bas <= 844 - CLAVIER + 1 && k2.haut >= 0, `K2 clavier ouvert : la feuille native tient au-dessus du clavier (bas ≤ ${844 - CLAVIER})`, JSON.stringify(k2));
    await pg.evaluate(() => document.documentElement.style.setProperty('--vrm-clavier', '0px'));
  } else dit(false, 'K2 une feuille native s’ouvre (« alertes » d’Aujourd’hui)', 'aucune .n-feuille ouverte');

  // P1 : persist() demandé une fois (4 s après l'ouverture ; on est à plus de 16 s).
  const n1 = await pg.evaluate(() => window.__persist);
  dit(n1 === 1, 'P1 le stockage persistant est demandé une fois par lancement', `persist() appelé ${n1} fois`);
  dit(erreurs.length === 0, 'S1 aucune erreur de page (carte, feuilles, clavier)', erreurs.slice(0, 3).join(' | '));
  await ctx.close();
  // P2 : déjà gardé ⇒ pas redemandé.
  const b = await ouvrirIphone(nav, { deja: true });
  await b.pg.waitForTimeout(6000);
  const n2 = await b.pg.evaluate(() => window.__persist);
  dit(n2 === 0, 'P2 déjà gardé : persist() n’est pas redemandé', `persist() appelé ${n2} fois`);
  await b.ctx.close();
}

// V1 : le verrou compté, compilé depuis src/ (esbuild) et exécuté dans la page de l'app.
async function epreuveVerrou(nav) {
  const src = path.join(__dirname, '..', '..', 'src', 'verrouDefilement.js');
  let code = '';
  try {
    const esb = require(path.join(__dirname, '..', '..', 'node_modules', 'esbuild'));
    code = esb.buildSync({ entryPoints: [src], bundle: true, write: false, format: 'iife', globalName: '__VD' }).outputFiles[0].text;
  } catch (e) { dit(false, 'V1 le verrou de défilement compté existe (src/verrouDefilement.js)', e.message.split('\n')[0]); return; }
  const { ctx, pg } = await ouvrirIphone(nav);
  await pg.addScriptTag({ content: code });
  const r = await pg.evaluate(() => {
    const el = document.createElement('div'); el.style.overflow = 'auto'; document.body.appendChild(el);
    const { verrouillerDefilement } = window.__VD;
    const a = verrouillerDefilement(el), b = verrouillerDefilement(el);   // la fenêtre B s'ouvre dans la fenêtre A
    const pendant = el.style.overflow;
    a(); const apresA = el.style.overflow;                                // React rend le parent d'abord
    b(); const fin = el.style.overflow;
    const c = verrouillerDefilement(el); c(); c(); const deuxFois = el.style.overflow;   // rendre deux fois ne défait rien d'autre
    el.remove();
    return { pendant, apresA, fin, deuxFois };
  });
  dit(r.pendant === 'hidden' && r.apresA === 'hidden' && r.fin === 'auto' && r.deuxFois === 'auto', 'V1 deux verrous rendus dans le désordre : le défilement d’origine revient', JSON.stringify(r));
  await ctx.close();
}

// S : chaque écran principal, sa feuille d'aide ouverte et fermée, ce qui reste après.
async function epreuveEcrans(nav) {
  for (const e of ECRANS) {
    const { ctx, pg, erreurs } = await ouvrirIphone(nav, { url: `/?tab=${e}` });
    // la carte des notifications vue (elle n'est pas jugée ici)
    await pg.evaluate(() => { try { localStorage.setItem('vrm_push_installee', JSON.stringify({ vue: true, at: Date.now() })); } catch (_) {} });
    await pg.waitForTimeout(800);
    const m = await pg.evaluate(() => {
      const els = [document.documentElement, document.body, document.querySelector('.vrm-main')].filter(Boolean);
      const garde = !!document.querySelector('[data-garde-ecran],[data-garde-morceau]');
      const debord = Math.max(...els.map((x) => x.scrollWidth - x.clientWidth));
      const champs = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=hidden]), textarea, select')]
        .filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[inert]'))
        .map((x) => ({ fs: parseFloat(getComputedStyle(x).fontSize), n: x.name || x.type || x.tagName, c: String(x.className).slice(0, 40), l: x.getAttribute('aria-label') || x.placeholder || '' }))
        .filter((x) => x.fs < 16);
      return { garde, debord, champs };
    });
    dit(!m.garde, `S2 ${e} : l’écran n’est pas sur le garde-fou`);
    dit(m.debord <= 1, `S3 ${e} : rien ne déborde à 390 px`, `+${m.debord} px`);
    dit(!m.champs.length, `S6 ${e} : aucun champ sous 16 px (Safari zoomerait)`, JSON.stringify(m.champs.slice(0, 4)));
    await shot(pg, `${e}`);
    const a = await toucher(pg, AIDE);
    if (a && await feuilleOuverte(pg)) {
      await pg.waitForTimeout(500);
      await toucher(pg, { q: '[data-feuille] [data-feuille-croix]' });
      const ferme = await pg.waitForFunction(() => ![...document.querySelectorAll('[data-feuille]')].some((f) => f.getClientRects().length), null, { timeout: 6000 }).then(() => true, () => false);
      dit(ferme, `S4 ${e} : sa feuille d’aide se ferme par la croix`);
      await pg.waitForTimeout(600);
      const apres = await pg.evaluate(() => {
        const coque = document.querySelector('.vrm-app-shell');
        const ecran = document.querySelector('.vrm-main');
        const avant = ecran ? ecran.scrollTop : 0;
        if (ecran) ecran.scrollTop = avant + 200;
        const defile = !ecran || ecran.scrollHeight <= ecran.clientHeight + 4 || ecran.scrollTop !== avant;
        if (ecran) ecran.scrollTop = avant;
        const h = document.elementFromPoint(195, 420);
        let couche = '';
        for (let k = h; k && k !== document.body; k = k.parentElement) { const s = getComputedStyle(k); if (s.position === 'fixed') { const r = k.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * 0.4 && !k.closest('.vrm-app-shell')) couche = `${k.tagName}.${String(k.className).slice(0, 50)}`; break; } }
        return { inerte: !!(coque && coque.hasAttribute('inert')), body: /hidden/.test(document.body.style.overflow + ' ' + document.body.style.overflowY) ? document.body.style.overflow : '', ecran: ecran && (ecran.style.overflow === 'hidden' || ecran.style.overflowY === 'hidden') ? 'hidden' : '', defile, couche };
      });
      dit(!apres.inerte && !apres.body && !apres.ecran && apres.defile && !apres.couche, `S5 ${e} : feuille fermée, l’écran revit (ni inerte, ni bloqué, ni couche invisible)`, JSON.stringify(apres));
    }
    dit(erreurs.length === 0, `S1 ${e} : aucune erreur de page`, erreurs.slice(0, 3).join(' | '));
    await ctx.close();
  }
}

(async () => {
  const nav = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  if (!process.env.BANC_URL) await new Promise((r) => P.srv.listen(P.PORT, r));
  const PARTIES = liste('PARTIES', 'carte,verrou,ecrans');
  try {
    if (PARTIES.includes('carte')) await epreuveCarteEtClavier(nav);
    if (PARTIES.includes('verrou')) await epreuveVerrou(nav);
    if (PARTIES.includes('ecrans')) await epreuveEcrans(nav);
  } catch (e) { dit(false, 'le banc a fini sans exception', e.stack || e.message); }
  console.log(`\n${ko ? '❌' : '✅'} banc iphone-stabilite (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)${SHOTS ? ' — captures : ' + SHOTS : ''}`);
  await nav.close(); try { P.srv.close(); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
