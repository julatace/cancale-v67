// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'APP SUR L'IPHONE » (12 déc. 2026, lot iphone — la plupart des vendeurs vivent sur leur iPhone).
//  390 px tactile (Playwright : iPhone, échelle 3 sous WebKit), sombre ET clair, base INVENTÉE (_base-demo-v4), rien ne sort.
//  Sur chaque onglet du bas (Aujourd'hui, Annonces, Ventes, Achats, Argent) et sur Messages :
//    I1 · la barre d'état (`theme-color`) = le fond PEINT de la page — avant : `#18181B` posé en dur sur une page `#0B0B0D`
//         (une bande plus claire au-dessus du titre, à chaque ouverture) ;
//    I2 · aucun champ de saisie visible (input, textarea, select, contenteditable) sous 16 px : Safari ZOOME la page au
//         toucher d'un champ plus petit, et ne dézoome pas ;
//    I3 · rien ne déborde en largeur (pas de défilement de côté) ;
//    I4 · la barre d'onglets du bas laisse la place de l'indicateur d'accueil (zone sûre du bas, 34 px sous Chromium par
//         CDP ; WebKit n'émule pas d'encoche : la règle est lue dans le style, `env(safe-area-inset-bottom)`) ;
//    I5 · aucune erreur JS.
//  Le manifeste (I6) : nom, `display: standalone`, `start_url`, icônes 192 et 512, une `maskable`, et `theme_color` /
//  `background_color` = le fond de nuit de la page v4 (l'app s'ouvre en sombre par défaut).
//
//    node scripts/bancs/iphone-natif.cjs      (NAVIGATEUR=webkit · ONGLETS=journee,… · SHOTS=<dossier>)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
if (!process.env.LARGEURS) process.env.LARGEURS = '390';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer, estWebkit, NAVIGATEUR } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const ONGLETS = String(process.env.ONGLETS || 'journee,annonces,ventes,achats,compta,messages').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };

// I6 : le manifeste, tel qu'il est servi (dist/ sinon public/).
function manifeste() {
  const f = [path.join(RACINE, 'dist', 'manifest.webmanifest'), path.join(RACINE, 'public', 'manifest.webmanifest')].find((x) => fs.existsSync(x));
  const m = JSON.parse(fs.readFileSync(f, 'utf8'));
  const icones = Array.isArray(m.icons) ? m.icons : [];
  const taille = (s) => icones.some((i) => String(i.sizes || '').split(/\s+/).includes(s) && fs.existsSync(path.join(RACINE, 'public', String(i.src).replace(/^\//, ''))));
  dit(!!m.name && !!m.short_name && m.display === 'standalone' && m.start_url && m.scope, 'I6 manifeste : nom, standalone, start_url, scope', JSON.stringify({ name: m.name, display: m.display, start_url: m.start_url }));
  dit(taille('192x192') && taille('512x512'), 'I6 manifeste : icônes 192 et 512 présentes sur le disque');
  dit(icones.some((i) => /maskable/.test(String(i.purpose || '')) && fs.existsSync(path.join(RACINE, 'public', String(i.src).replace(/^\//, '')))), 'I6 manifeste : une icône « maskable » (Android, écran d\'accueil)');
  dit(String(m.theme_color).toUpperCase() === '#0B0B0D' && String(m.background_color).toUpperCase() === '#0B0B0D', 'I6 manifeste : theme_color et background_color = le fond de nuit v4 (#0B0B0D)', `${m.theme_color} / ${m.background_color}`);
}

(async () => {
  manifeste();
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const sombre of [true, false]) {
      const theme = sombre ? 'sombre' : 'clair';
      const o = await P.ouvrir(nav, { W: 390, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: estWebkit ? 3 : 2,
        contexte: estWebkit ? { userAgent: IPHONE.userAgent } : { userAgent: IPHONE.userAgent },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      const s = estWebkit ? null : await o.ctx.newCDPSession(o.pg).catch(() => null);
      if (s) await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }).catch(() => {});
      try {
        for (const onglet of ONGLETS) {
          const T = `${onglet} · ${theme} · ${NAVIGATEUR}`;
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
          await o.pg.waitForSelector('.vrm-app-shell', { timeout: 20000 }).catch(() => {});
          await o.pg.waitForTimeout(4500);
          if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `iphone-natif-${onglet}-${theme}.png`) }).catch(() => {});
          const m = await o.pg.evaluate(() => {
            const hex = (c) => { const x = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?/.exec(c || ''); if (!x || (x[4] != null && +x[4] < 0.99)) return null; return '#' + [x[1], x[2], x[3]].map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('').toUpperCase(); };
            const shell = document.querySelector('.vrm-app-shell');
            const fond = hex(getComputedStyle(shell || document.body).backgroundColor) || hex(getComputedStyle(document.body).backgroundColor);
            // le fond juste sous la barre d'état : le point (195, 2) de la page
            const sous = document.elementFromPoint(195, 2); let haut = null; for (let q = sous; q && !haut; q = q.parentElement) haut = hex(getComputedStyle(q).backgroundColor);
            const meta = (document.querySelector('meta[name="theme-color"]') || {}).content || '';
            const champs = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=file]):not([type=color]), textarea, select, [contenteditable="true"]')]
              .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden],.vrm-attente-cache,[aria-hidden="true"]'))
              .map((e) => ({ f: parseFloat(getComputedStyle(e).fontSize), q: (e.getAttribute('placeholder') || e.getAttribute('aria-label') || e.name || e.className || e.tagName).toString().slice(0, 40) }));
            const tous = champs.length; window.__tousDetail = champs; const petits = champs.filter((x) => x.f < 16);
            const de = document.documentElement;
            const barre = document.querySelector('.n-onglets, [data-n-onglets], nav[role="tablist"]');
            let bas = null; if (barre) { const r = barre.getBoundingClientRect(); const cs = getComputedStyle(barre); bas = { pb: parseFloat(cs.paddingBottom), bottom: Math.round(r.bottom), h: innerHeight, rule: [...document.styleSheets].some((sh) => { try { return [...sh.cssRules].some((r) => /safe-area-inset-bottom/.test(r.cssText) && /onglets/.test(r.cssText)); } catch (_) { return false; } }) }; }
            return { fond, haut, meta: meta.toUpperCase(), champs: petits, tous, tousDetail: window.__tousDetail, deborde: Math.max(de.scrollWidth, document.body.scrollWidth) - innerWidth, bas };
          });
          dit(!!m.fond && m.meta === m.fond, `I1 ${T} : la barre d'état (theme-color) = le fond de la page`, `theme-color ${m.meta} · page ${m.fond} · haut ${m.haut}`);
          dit(!m.champs.length, `I2 ${T} : aucun champ sous 16 px (Safari zoomerait) — ${m.tous} champ(s) vu(s) ${process.env.DETAIL_CHAMPS ? JSON.stringify(m.tousDetail) : ''}`, JSON.stringify(m.champs.slice(0, 5)));
          dit(m.deborde <= 1, `I3 ${T} : rien ne déborde en largeur`, `${m.deborde} px`);
          dit(!!m.bas && (estWebkit ? m.bas.rule : m.bas.pb >= 34), `I4 ${T} : la barre du bas laisse la place de l'indicateur d'accueil`, JSON.stringify(m.bas));
        }
        dit(!o.erreurs.length, `I5 ${theme} · ${NAVIGATEUR} : aucune erreur JS`, o.erreurs.slice(0, 3).join(' | '));
      } finally { await o.ctx.close().catch(() => {}); }
    }
  } catch (e) { dit(false, 'le banc a échoué : ' + String(e && e.message || e).slice(0, 300)); }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} iphone-natif (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
