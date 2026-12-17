// ════════════════════════════════════════════════════════════════════════════
//  BANC achats-comptes-tot (17 déc. — Julien : « les choses qui sont là d'office »)
//
//  Achats cachait toute sa rangée Sites · Comptes (`data-fsc-attente`) jusqu'à 20 s, le temps de lire les achats. « Comptes » est
//  une partie FIXE (sa place, sa largeur, sa feuille) : il doit être montré et touchable dès la première image ; seuls les
//  nombres des sites attendent, à leur place, et rien ne bouge quand ils arrivent.
//  Base inventée au volume (9 comptes Vinted), achats lus en RETARD (`LECTURE_LENTE` ms, 15 000 par défaut : un runner chargé).
//  À 1512 (sombre) et à 390 tactile (sombre, la rangée est dans la feuille du « ⋯ » de la tête) :
//    T0 · au téléphone, le « ⋯ » touché dès l'ouverture ouvre la feuille d'Achats (pas le Menu) ;
//    T1 · « Comptes » montré et touchable (visible, pointer-events, au-dessus à son centre) moins d'1 s après l'OUVERTURE de l'écran
//         (1512) ou de la feuille du « ⋯ » (390), achats encore en lecture (avant : caché jusqu'à la fin de la lecture, 20 s au plus) ;
//    T2 · le toucher ouvre sa feuille pendant la lecture : « Tous les comptes », et « Lecture en cours » (jamais « aucun compte ») ;
//    T3 · les achats arrivent : la feuille liste les comptes ;
//    T5 · (390) « Comptes » est une rangée de la feuille, en tête du groupe Chercher · Trier ; pas de rangée « Menu » en double ;
//    T4 · « Comptes » n'a pas bougé d'un pixel entre l'attente et l'arrivée ; CLS de la page < 0,02 (rien ne bouge).
//  Rouge sur origin/main (T1 : la rangée reste cachée tant que la lecture n'est pas finie). `BANC_DIST=…` pour un autre build ;
//  captures 0,5 s après l'ouverture dans CAPTURE_DIR.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'banc-achats-comptes-tot');
const LENTE = Number(process.env.LECTURE_LENTE || 15000);
fs.mkdirSync(CAPT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 24 * 3600e3, user: { id: '22222222-2222-2222-2222-222222222222', email: 'vendeuse@exemple.test' } };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// L'état du bouton « Comptes » montré (le premier qui a des rectangles), lu dans la page.
const ETAT = () => {
  const b = [...document.querySelectorAll('[data-fsc="achats"] [data-fsc-ouvrir="comptes"], [data-fsc-rangee="achats"]')].find((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0);
  if (!b) return { la: false };
  const cs = getComputedStyle(b), r = b.getBoundingClientRect();
  const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const dessus = !!h && (h === b || b.contains(h));
  return { la: true, vis: cs.visibility, pe: cs.pointerEvents, dessus, pret: cs.visibility === 'visible' && cs.pointerEvents !== 'none' && dessus && !b.closest('[inert]'),
    attente: !!b.closest('[data-fsc-attente]'), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
};

(async () => {
  const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
  const base = fabriquer({ comptes: 9 });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const [w, tactile] of [[1512, false], [390, true]]) {
    const nom = `achats ${w}-sombre`;
    const ctx = await nav.newContext({ viewport: { width: w, height: tactile ? 844 : 945 }, hasTouch: tactile, isMobile: tactile, colorScheme: 'dark', timezoneId: 'Europe/Paris', locale: 'fr-FR' });
    try {
      await ctx.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_bienvenue_vue', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vinted_dark', 'true'); } catch (_) {}
        // Le CLS de la page, depuis le début (les décalages sans geste de l'utilisateur).
        window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
      }, SESSION);
      await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
      await ctx.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
      let achatsLus = 0;
      await ctx.route('**/rest/v1/**', async (route) => {
        const rq = route.request();
        if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
        const lent = /orders_purchased/.test(decodeURIComponent(rq.url()));
        if (lent) await new Promise((r) => setTimeout(r, LENTE));
        let h; try { h = await rq.allHeaders(); } catch (_) { return; }   // page déjà fermée (la lecture lente survit au cas)
        const rep = repondre(rq.url(), h.range, base);
        if (lent) achatsLus++;
        return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
      });
      await ctx.route('**/api/**', (r) => { const u = r.request().url();
        const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true } : /mode=confidentialite/.test(u) ? { ok: true, uid: SESSION.user.id } : { ok: true };
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }); });
      const pg = await ctx.newPage(); pg.setDefaultTimeout(10000);
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
      await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
      // L'écran (sa tête) est là ; puis l'écran Achats OUVERT (l'attente d'écran, src/AttenteEcran.jsx, tient son squelette au plus
      // ~2,5 s : c'est la règle commune à tous les écrans, hors de ce lot). t0 = l'écran ouvert (1512) ou la feuille du « ⋯ » ouverte (390).
      await pg.waitForSelector('.vrm-main', { timeout: 30000 });
      const tMain = Date.now();
      await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(CAPT, `achats-${w}-sombre-page-t05.png`) });
      await pg.waitForSelector('[data-attente-ecran="achats"]:is([data-attente="pret"], [data-attente="plafond"])', { state: 'attached', timeout: 30000 }).catch(() => {});
      const tEcran = Date.now() - tMain;
      // Au téléphone, la rangée est dans la feuille du « ⋯ » de la tête (partie fixe, elle aussi) : on l'ouvre.
      if (tactile) {
        const plus = pg.locator('[data-n-coque-plus]:visible').first();
        await plus.waitFor({ state: 'visible', timeout: 10000 });
        await plus.click();
        const feuille = await pg.waitForSelector('[data-ach-plus-feuille]', { state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
        dit(feuille, `T0 ${nom} : le « ⋯ » touché dès l'ouverture ouvre la feuille d'Achats (pas le Menu)`, await pg.evaluate(() => (document.querySelector('h1') || {}).textContent || ''));
      }
      const t0 = Date.now();
      console.log(`  · ${nom} : écran Achats ouvert ${tEcran} ms après sa tête (achats lus : ${achatsLus})`);
      // Au téléphone, la feuille s'ouvre à mi-hauteur : la rangée est plus bas, on la fait défiler jusqu'à elle (le geste du doigt).
      if (tactile) await pg.locator('[data-fsc="achats"] [data-fsc-ouvrir="comptes"], [data-fsc-rangee="achats"]').first().scrollIntoViewIfNeeded({ timeout: 1000 }).catch(() => {});
      // T1 · prêt en moins d'1 s (l'état, sondé à chaque image).
      const prets = await pg.waitForFunction((src) => (new Function('return ' + src)())().pret, ETAT.toString(), { timeout: 1000, polling: 'raf' }).then(() => true).catch(() => false);
      const dt = Date.now() - t0;
      const e1 = await pg.evaluate((src) => (new Function('return ' + src)())(), ETAT.toString());
      // Capture à t = 0,5 s (ou tout de suite si on y est déjà).
      const reste = 500 - (Date.now() - t0); if (reste > 0) await pg.waitForTimeout(reste);
      await pg.screenshot({ path: path.join(CAPT, `achats-${w}-sombre-ouvert-t05.png`) });
      dit(prets && achatsLus === 0, `T1 ${nom} : « Comptes » montré et touchable ${prets ? 'en ' + dt + ' ms' : 'pas avant 1 s'}, achats pas encore lus`, { e1, achatsLus });
      if (!prets) { await pg.screenshot({ path: path.join(CAPT, `sans-${w}.png`) }); continue; }
      // T5 · au téléphone, « Comptes » est une RANGÉE de la feuille du « ⋯ », en tête du groupe Chercher · Trier (plus une pilule seule
      // entre deux groupes), et la rangée « Menu » (le ⊞ de la tête l'ouvre déjà) n'y est plus.
      if (tactile) {
        const f5 = await pg.evaluate(() => { const r = document.querySelector('[data-ach-plus-feuille] [data-fsc-rangee="achats"]');
          let grp = r && r.parentElement; while (grp && !grp.querySelector('[data-av4-chercher]') && grp !== document.body) grp = grp.parentElement;
          const lignes = grp ? [...grp.querySelectorAll('[data-fsc-rangee], [data-ach-geste]')] : [];
          return { rangee: !!r, premier: !!r && lignes[0] === r, avecChercher: !!grp && grp !== document.body && !grp.querySelector('[data-ach-geste="ajouter"]'), menu: document.querySelectorAll('[data-ach-plus-feuille] [data-av4-menu]').length,
            pilule: [...document.querySelectorAll('[data-ach-plus-feuille] .n-fsc-b')].filter((x) => x.getClientRects().length).length,
            ecart: (() => { const a = document.querySelector('[data-ach-plus-feuille] [data-av3-section="hors"]'); if (!a || !r) return null;
              // les deux groupes : les enfants de leur ancêtre commun qui portent chacun l'une des deux rangées
              let c = a.parentElement; while (c && !c.contains(r)) c = c.parentElement; if (!c) return null;
              const ga = [...c.children].find((x) => x.contains(a)), gb = [...c.children].find((x) => x.contains(r));
              if (!ga || !gb || ga === gb) return null;
              const premier = [...c.children].find((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0);
              const entre = [...c.children].slice([...c.children].indexOf(ga) + 1, [...c.children].indexOf(gb)).filter((x) => x.getClientRects().length && x.getBoundingClientRect().height > 0).length;
              return { px: Math.round(gb.getBoundingClientRect().top - ga.getBoundingClientRect().bottom), entre }; })() }; });
        dit(f5.rangee && f5.premier && f5.avecChercher && !f5.pilule, `T5 ${nom} : « Comptes » est la 1re rangée du groupe Chercher · Trier (aucune pilule seule)`, f5);
        dit(!!f5.ecart && f5.ecart.entre === 0 && f5.ecart.px <= 40, `T5 ${nom} : rien entre les deux groupes, écart ordinaire (${f5.ecart && f5.ecart.px} px ≤ 40)`, f5.ecart);
        dit(f5.menu === 0, `T5 ${nom} : pas de rangée « Menu » en double du ⊞ de la tête`, f5);
      }
      // T2 · toucher pendant la lecture.
      await pg.locator('[data-fsc="achats"] [data-fsc-ouvrir="comptes"]:visible, [data-fsc-rangee="achats"]:visible').first().click();
      await pg.waitForSelector('[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]', { state: 'visible', timeout: 5000 }).catch(() => {});
      const f1 = await pg.evaluate(() => ({ tous: !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]'), lecture: !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-lecture]'),
        aucun: !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-aucun]'), n: document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]').length }));
      dit(f1.tous && (f1.lecture || f1.n > 0) && !f1.aucun && achatsLus === 0, `T2 ${nom} : la feuille s'ouvre pendant la lecture (« Tous les comptes », « Lecture en cours », jamais « aucun »)`, { f1, achatsLus });
      // T3 · les achats arrivent : la feuille se remplit.
      const remplie = await pg.waitForFunction(() => document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]').length >= 2, null, { timeout: LENTE + 30000 }).then(() => true).catch(() => false);
      const f2 = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-fsc-feuille="comptes"] [data-fsc-compte]').length, lecture: !!document.querySelector('[data-fsc-feuille="comptes"] [data-fsc-lecture]') }));
      dit(remplie && !f2.lecture, `T3 ${nom} : les achats lus, la feuille liste les comptes (${f2.n})`, f2);
      // (la feuille reste ouverte : la place du bouton dessous se mesure quand même)
      await pg.waitForFunction(() => !document.querySelector('[data-fsc="achats"][data-fsc-attente]'), null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(400);
      // T4 · rien n'a bougé. Au téléphone, la feuille « Comptes » se pose SUR celle du « ⋯ » (qui se range) : la place du bouton se
      // juge sur une seconde ouverture, sans toucher « Comptes » — feuille du « ⋯ » ouverte pendant la lecture, puis à son arrivée.
      let a1 = { ...e1, enLecture: e1.attente }, e2;
      if (tactile) {
        const lusAvant = achatsLus;
        const p2 = await ctx.newPage(); p2.setDefaultTimeout(10000);
        await p2.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await p2.waitForSelector('[data-attente-ecran="achats"]:is([data-attente="pret"], [data-attente="plafond"])', { state: 'attached', timeout: 30000 }).catch(() => {});
        await p2.locator('[data-n-coque-plus]:visible').first().click();
        await p2.waitForSelector('[data-ach-plus-feuille]', { state: 'visible', timeout: 5000 }).catch(() => {});
        await p2.locator('[data-fsc="achats"] [data-fsc-ouvrir="comptes"], [data-fsc-rangee="achats"]').first().scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
        await p2.waitForTimeout(400);
        a1 = await p2.evaluate((src) => (new Function('return ' + src)())(), ETAT.toString());
        a1.enLecture = achatsLus === lusAvant;   // la rangée de la feuille n'a pas d'attente à elle : la lecture se juge au serveur du banc
        await p2.waitForFunction(() => !document.querySelector('[data-fsc="achats"][data-fsc-attente]'), null, { timeout: LENTE + 30000 }).catch(() => {});
        await p2.waitForTimeout(400);
        e2 = await p2.evaluate((src) => (new Function('return ' + src)())(), ETAT.toString());
        await p2.screenshot({ path: path.join(CAPT, `achats-${w}-sombre-feuille-lue.png`) });
        await p2.close().catch(() => {});
      } else e2 = await pg.evaluate((src) => (new Function('return ' + src)())(), ETAT.toString());
      const cls = await pg.evaluate(() => Math.round((window.__cls || 0) * 1000) / 1000);
      dit(a1.la && a1.enLecture && e2.la && e2.x === a1.x && e2.y === a1.y && e2.w === a1.w && e2.h === a1.h, `T4 ${nom} : « Comptes » à la même place et de la même taille après la lecture`, { avant: a1, apres: e2 });
      dit(cls < 0.02, `T4 ${nom} : CLS de la page ${cls} (< 0,02)`, cls);
      dit(!erreurs.length, `${nom} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
    } catch (e) { dit(false, `${nom} : le banc a tourné`, String(e && e.message || e).slice(0, 240)); }
    finally { await ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-comptes-tot : ${ok} vert(s), ${ko} rouge(s) — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
