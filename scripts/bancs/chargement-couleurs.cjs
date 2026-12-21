// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE CHARGEMENT A LES COULEURS DE L'ÉCRAN QU'IL PRÉCÈDE » (19 déc., chargement-noir)
//
//  Julien (19 déc., photo de son Mac, Chrome, vrm.center, sombre) : pendant le chargement, l'écran est GRIS — la page
//  ardoise bleutée, la barre latérale et les os gris clair, un bloc de carte gris clair — puis il passe au NOIR de la v4
//  (src/natif/v4-ordinateur.css, décision du 10 déc. : page #0B0B0D, cartes #17171A). « C'est encore gris. »
//
//  Comme il le voit : une session sur l'appareil (la forme d'attente peinte avant tout JavaScript), Aujourd'hui. Trois étapes,
//  chacune TENUE par une route retenue (jamais un délai fixe, CLAUDE.md §6) :
//    1 · avant JS   — les modules de l'app (/assets/*.js) retenus : seule la forme d'index.html est peinte ;
//    2 · squelette  — les modules lâchés, la base (/rest/v1/) retenue : la coque React et ses squelettes ;
//    3 · écran      — la base lâchée : l'écran vrai, sa feuille d'écran large comprise.
//  Et, de la première image à la fin, une sonde à CHAQUE image (requestAnimationFrame) : la couleur de la page et celle de la
//  barre latérale (ordinateur) telles qu'elles se montrent (démarrage visible ⇒ ses couleurs ; sinon la coque).
//
//  Jugé, pour 1512 sombre, 1512 clair, 390 sombre, 390 clair :
//    C1 · le fond de la page, à chaque étape (pixel dominant de la capture) = celui de l'écran vrai (± 3 par canal) ;
//    C2 · la barre latérale (ordinateur), à chaque étape = celle de l'écran vrai ;
//    C3 · à CHAQUE image (sonde), page et barre latérale ont la couleur de l'écran vrai : aucun gris → noir, ni avant JS,
//         ni pendant le squelette, ni à la bascule ;
//    C4 · la carte peinte par la forme d'attente (`.bs-carte`, `.vrm-sq-carte`) = la carte de l'écran vrai (`--n-carte` lu sur
//         la coque de l'écran vrai) ; et en sombre, aucune « dalle claire » : moins de 3 % des pixels plus clairs que la carte
//         vraie (+ 0,05 de luminance), les os restent pâles (contraste os/page ≤ 1,35).
//  Les valeurs CALCULÉES (html, body, #vrm-demarrage, un os) sont rapportées à chaque étape.
//
//    node scripts/bancs/chargement-couleurs.cjs   (BANC_DIST=<dist> · CAS=1512-sombre,1512-clair,390-sombre,390-clair · SHOTS=<dossier>)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { PNG } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
const CAS = String(process.env.CAS || '1512-sombre,1512-clair,390-sombre,390-clair').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-chargement-couleurs');
fs.mkdirSync(SHOTS, { recursive: true });

// La sonde, à chaque image : la couleur montrée de la page et de la barre latérale.
function sonde() {
  const t0 = performance.now();
  const S = window.__cc = { images: [] };
  const fondDe = (e) => { if (!e) return null; const c = getComputedStyle(e).backgroundColor; const m = c.match(/[\d.]+/g); if (!m) return null; const a = m.length > 3 ? +m[3] : 1; return a < 0.9 ? null : `${Math.round(+m[0])},${Math.round(+m[1])},${Math.round(+m[2])}`; };
  const premier = (...l) => { for (const e of l) { const f = fondDe(e); if (f) return f; } return null; };
  const tour = () => {
    const t = Math.round(performance.now() - t0);
    try {
      const dem = document.getElementById('vrm-demarrage');
      const cs = dem && dem.isConnected ? getComputedStyle(dem) : null;
      const demVu = cs && cs.display !== 'none' && parseFloat(cs.opacity) > 0.5;
      let page, lat = null;
      if (demVu) { page = premier(dem, document.body, document.documentElement); const bl = dem.querySelector('.bs-lat'); if (bl && bl.getClientRects().length) lat = fondDe(bl) || page; }
      else if (document.body) {
        page = premier(document.querySelector('.vrm-main'), document.querySelector('.vrm-app-shell'), document.body, document.documentElement);
        const nl = document.querySelector('.n-laterale'); if (nl && nl.getClientRects().length) lat = premier(nl, nl.parentElement, document.querySelector('.vrm-app-shell'), document.body);
      }
      const k = `${demVu ? 'demarrage' : 'coque'}|${page}|${lat}`;
      const der = S.images[S.images.length - 1];
      if (!der || der.k !== k) S.images.push({ t, k, demVu: !!demVu, page: page && `rgb(${page})`, lat: lat && `rgb(${lat})` });
    } catch (_) {}
    if (t < 30000) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
// Une couleur calculée ⇒ [r, g, b, a] : rgb()/rgba(), color(srgb r g b / a) (0–1), #RRGGBB.
const lireCouleur = (s) => { s = String(s || '').trim(); let m;
  if ((m = s.match(/^#([0-9a-f]{6})$/i))) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  if ((m = s.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/))) return [1, 2, 3].map((i) => Math.round(+m[i] * 255)).concat(m[4] != null ? +m[4] : 1);
  if ((m = s.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/))) return [1, 2, 3].map((i) => Math.round(+m[i])).concat(m[4] != null ? +m[4] : 1);
  return null; };
const parse = (s) => { const c = lireCouleur(s); return c ? c.slice(0, 3) : null; };
// La couleur montrée d'un fond translucide posé sur la page.
const surPage = (s, page) => { const c = lireCouleur(s); if (!c || !page) return null; return c.slice(0, 3).map((v, i) => Math.round(v * c[3] + page[i] * (1 - c[3]))); };
const proche = (a, b, tol = 3) => !!(a && b) && a.every((v, i) => Math.abs(v - b[i]) <= tol);
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Le pixel dominant d'une zone de la capture (quantifiée à 2 près pour absorber le lissage).
function dominant(img, x0, y0, x1, y1) {
  const h = new Map();
  for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const i = (y * img.width + x) * 4; const k = (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]; h.set(k, (h.get(k) || 0) + 1); }
  let best = 0, n = 0; for (const [k, c] of h) if (c > n) { n = c; best = k; }
  return [best >> 16 & 255, best >> 8 & 255, best & 255];
}
function partPlusClaire(img, x0, seuil) {
  let n = 0, tot = 0;
  for (let y = 0; y < img.height; y += 2) for (let x = x0; x < img.width; x += 2) { const i = (y * img.width + x) * 4; tot++; if (lum([img.data[i], img.data[i + 1], img.data[i + 2]]) > seuil) n++; }
  return n / tot;
}

async function mesurerEtape(pg, nom, W, sombre, cas) {
  const fichier = path.join(SHOTS, `${cas}-${nom}.png`);
  // La capture par CDP : celle de Playwright attend les polices, donc la fin du chargement que l'étape retient.
  const cdp = await pg.context().newCDPSession(pg);
  const buf = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
  await cdp.detach().catch(() => {});
  fs.writeFileSync(fichier, buf);
  const img = PNG.sync.read(buf);
  const ordi = W >= 760;
  const x0 = ordi ? Math.round(260 * img.width / W) : 0;
  const calc = await pg.evaluate(() => {
    const f = (e) => (e ? getComputedStyle(e).backgroundColor : null);
    const dem = document.getElementById('vrm-demarrage');
    const demVu = !!(dem && dem.isConnected && getComputedStyle(dem).display !== 'none' && parseFloat(getComputedStyle(dem).opacity) > 0.5);
    const os = demVu ? dem.querySelector('.vrm-boot-sq i') : document.querySelector('.vrm-main .n-os, .vrm-main .vrm-sq-barre');
    const carte = [...document.querySelectorAll(demVu ? '#vrm-demarrage .bs-carte' : '.vrm-main .vrm-sq-carte:not(.is-sombre)')].find((e) => e.getClientRects().length && e.getBoundingClientRect().height > 20);
    const main = document.querySelector('.vrm-main');
    return { demVu, html: f(document.documentElement), body: f(document.body), demarrage: demVu ? f(dem) : null, os: f(os), carte: f(carte),
      nCarte: main ? getComputedStyle(main).getPropertyValue('--n-carte').trim() : null };
  });
  return { nom, fichier, img, page: dominant(img, x0, 0, img.width, img.height),
    lat: ordi ? dominant(img, 0, Math.round(img.height * 0.55), Math.round(200 * img.width / W), img.height) : null, calc, x0 };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  try {
    for (const cas of CAS) {
      const [w, theme] = cas.split('-'); const W = Number(w), sombre = theme === 'sombre', ordi = W >= 760;
      // Sans service worker : chaque demande passe par les routes de la page (le service worker de l'app servait la feuille
      // de l'écran large lui-même, hors des portes).
      const o = await P.ouvrir(nav, { W, sombre, b: P.base(), url: '/manifest.webmanifest', contexte: { serviceWorkers: 'block' }, ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      try {
        // Les deux portes : les modules de l'app, puis la base. (Playwright prend la DERNIÈRE route enregistrée en premier.)
        let lacherJs, lacherBase; const porteJs = new Promise((r) => { lacherJs = r; }), porteBase = new Promise((r) => { lacherBase = r; });
        let jsTenus = 0, baseTenue = 0;
        await o.pg.route(/\/rest\/v1\//, async (r) => { baseTenue++; await porteBase; return r.fallback(); });
        await o.pg.route(/\/assets\/.*\.js(\?|$)/, async (r) => { jsTenus++; await porteJs; return r.fallback(); });
        // La feuille de l'écran large (v4-ordinateur), retenue à part : en production elle arrive APRÈS l'app (un aller-retour de
        // plus) ; ce qui se montre pendant qu'elle manque doit déjà être noir.
        let lacherFeuille; const porteFeuille = new Promise((r) => { lacherFeuille = r; }); let feuilleTenue = 0;
        await o.pg.route(/\/assets\/v4-ordinateur[^/]*\.css(\?|$)/, async (r) => { feuilleTenue++; await porteFeuille; return r.fallback(); });
        if (process.env.BANC_TRACE) o.ctx.on('request', (q) => { if (/v4-ordinateur/.test(q.url())) console.log('   (trace) demande', q.url(), q.serviceWorker() ? 'par le service worker' : ''); });
        await o.pg.addInitScript(sonde);
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'commit' });   // un module retenu retient aussi DOMContentLoaded
        await o.pg.waitForFunction(() => { const s = document.querySelector('#vrm-demarrage .vrm-boot-sq'); return s && s.getClientRects().length && getComputedStyle(s).visibility !== 'hidden'; }, null, { timeout: 15000 });
        await o.pg.waitForFunction(() => document.fonts ? document.fonts.status === 'loaded' : true).catch(() => {});
        const e1 = await mesurerEtape(o.pg, '1-avant-js', W, sombre, cas);
        const avantJs = await o.pg.evaluate(() => !document.querySelector('.vrm-main'));
        lacherJs();
        let e2a = null;
        if (ordi) {
          // La feuille demandée et retenue (ou la coque déjà montée sans elle) : ce qui se montre à cet instant.
          const t0 = Date.now(); while (!feuilleTenue && Date.now() - t0 < 25000) await new Promise((r) => setTimeout(r, 50));
          // Ce que la page montre tant qu'elle manque : l'écran de démarrage parti et la coque montée (le code d'avant), ou le
          // démarrage qui attend la feuille (au plus 8 s : la feuille reste retenue, c'est elle qui tient l'étape).
          await o.pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return (!d || !d.isConnected || getComputedStyle(d).display === 'none' || parseFloat(getComputedStyle(d).opacity) <= 0.05) && document.querySelector('.vrm-main'); }, null, { timeout: 8000 }).catch(() => {});
          e2a = await mesurerEtape(o.pg, '2a-feuille-retenue', W, sombre, cas);
          dire(feuilleTenue > 0, `${cas} · la feuille de l'écran large est bien retenue pendant l'étape 2a (${feuilleTenue})`);
        }
        lacherFeuille();
        // La coque montée, le démarrage parti, la base toujours retenue (au moins une lecture en attente).
        await o.pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); const parti = !d || !d.isConnected || getComputedStyle(d).display === 'none' || parseFloat(getComputedStyle(d).opacity) <= 0.05; return parti && document.querySelector('.vrm-main'); }, null, { timeout: 25000 });
        await o.pg.waitForFunction(() => document.querySelector('.vrm-main .n-os, .vrm-main .vrm-sq-barre, .vrm-main [data-squelette]'), null, { timeout: 8000 }).catch(() => {});
        const e2 = await mesurerEtape(o.pg, '2-squelette', W, sombre, cas);
        const tenueAuSquelette = baseTenue;
        lacherBase();
        await o.pg.waitForFunction(() => !document.querySelector('.vrm-main .n-os, .vrm-main .vrm-sq-barre') && document.querySelector('.vrm-main'), null, { timeout: 25000 }).catch(() => {});
        await o.pg.waitForLoadState('networkidle').catch(() => {});
        await o.pg.waitForTimeout(600);   // la fin d'un fondu de sortie éventuel (l'écran vrai est déjà là : rien à tenir)
        const e3 = await mesurerEtape(o.pg, '3-ecran', W, sombre, cas);
        const images = await o.pg.evaluate(() => window.__cc.images);
        const vrai = e3.page, vraiLat = e3.lat, vraieCarte = parse(e3.calc.nCarte);
        if (sombre && ordi) dire(proche(vrai, [11, 11, 13], 2), `${cas} · l'écran vrai est bien le noir v4 (#0B0B0D)`);
        console.log(`\n── ${cas} · écran vrai : page ${hex(vrai)}${ordi ? ` · barre latérale ${hex(vraiLat)}` : ''} · carte ${vraieCarte ? hex(vraieCarte) : '—'}`);
        dire(avantJs && jsTenus > 0, `${cas} · l'étape « avant JS » est bien avant JS (${jsTenus} module(s) retenu(s))`);
        dire(tenueAuSquelette > 0, `${cas} · l'étape « squelette » est bien pendant une lecture retenue (${tenueAuSquelette} requête(s))`);
        for (const e of [e1, e2a, e2].filter(Boolean)) {
          console.log(`   ${e.nom} : html ${e.calc.html} · body ${e.calc.body} · démarrage ${e.calc.demarrage || '—'} · os ${e.calc.os || '—'} · carte ${e.calc.carte || '—'}`);
          dire(proche(e.page, vrai), `${cas} · ${e.nom} · C1 fond de page ${hex(e.page)} = écran vrai ${hex(vrai)}`);
          if (ordi) dire(proche(e.lat, vraiLat), `${cas} · ${e.nom} · C2 barre latérale ${hex(e.lat)} = écran vrai ${hex(vraiLat)}`);
          // La carte d'attente : la couleur de la carte vraie (C4a) ; et la carte peinte avant JS = celle du squelette React qui
          // la remplace (C4b : rien ne change de teinte à la bascule ; le squelette React la pose à demi-teinte, 13 déc.).
          const carte = parse(e.calc.carte);
          if (carte && vraieCarte) dire(proche(carte, vraieCarte, 2), `${cas} · ${e.nom} · C4a carte d'attente ${hex(carte)} = carte vraie ${hex(vraieCarte)}`);
          if (e === e1 && e1.calc.carte && e2.calc.carte) { const a = surPage(e1.calc.carte, e1.page), b = surPage(e2.calc.carte, e2.page);
            dire(proche(a, b, 3), `${cas} · C4b carte avant JS ${hex(a)} = carte du squelette React ${hex(b)} (telles que montrées)`); }
          if (sombre && vraieCarte) {
            const part = partPlusClaire(e.img, e.x0, lum(vraieCarte) + 0.05);
            dire(part < 0.03, `${cas} · ${e.nom} · C4 aucune dalle claire sur le sombre (${(part * 100).toFixed(1)} % de pixels plus clairs que la carte)`);
            const os = parse(e.calc.os), aOs = String(e.calc.os || '').match(/[\d.]+/g);
            if (os && aOs) { const a = aOs.length > 3 ? +aOs[3] : 1; const comp = os.map((v, i) => Math.round(v * a + e.page[i] * (1 - a)));
              const c = contraste(comp, e.page); dire(c <= 1.35, `${cas} · ${e.nom} · C4 os pâle (${hex(comp)} sur ${hex(e.page)}, contraste ${c.toFixed(2)})`); }
          }
        }
        const fausses = images.filter((i) => i.page && !proche(parse(i.page), vrai) || (ordi && i.lat && vraiLat && !proche(parse(i.lat), vraiLat)));
        dire(images.length > 0 && !fausses.length, `${cas} · C3 à chaque image (${images.length} états vus), la page et la barre latérale ont la couleur de l'écran vrai${fausses.length ? ' — ' + fausses.slice(0, 4).map((i) => `${i.t} ms ${i.demVu ? 'démarrage' : 'coque'} page ${hex(parse(i.page) || [0, 0, 0])}${i.lat ? ' latérale ' + hex(parse(i.lat)) : ''}`).join(' ; ') : ''}`);
        if (o.erreurs.length) dire(false, `${cas} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        console.log(`   captures : ${[e1, e2a, e2, e3].filter(Boolean).map((e) => e.fichier).join(' · ')}`);
      } catch (e) { dire(false, `${cas} · le banc a échoué : ${String(e && e.message || e).slice(0, 200)}`); }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} chargement-couleurs : ${CAS.length} cas, ${defauts} défaut(s)`);
  process.exit(defauts ? 1 : 0);
})();
