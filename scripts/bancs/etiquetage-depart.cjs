// Banc : « COMMENCER AVEC L'ÉTIQUETAGE VRM ? » ET L'EMPLACEMENT N° (24 déc. 2026, lot etiquetage-depart)
// Julien : « Tu veux commencer avec l'étiquetage VRM ? Oui / Non » ; « un emplacement dédié pour chaque article, même sans
// numéro ; modifiable en cliquant dessus » ; « une énorme panoplie d'étiquetages différents ». Données INVENTÉES (dépôt public).
//   D1  une vendeuse neuve (aucun N°, 12 articles en ligne) : la question est dans Aujourd'hui, avec les neuf modèles et leur aperçu ;
//   D2  AVANT sa réponse : aucun N° n'est donné aux articles déjà là (retenue) ;
//   D3  « Plus tard » : rien n'est écrit dans les fiches, la question ne revient pas ;
//   D4  « Oui » (modèle « Par lettre de rangement », lettre A) : chaque article reçoit un N° distinct A1…A12, du plus ancien au plus récent ;
//   D5  Annonces : chaque rangée montre l'emplacement N° (« N° — » ou le N°) ;
//   (24 déc., lot etiquetage-design — Julien : « directement cliquer dessus et modifier… il faut pas que ça zoome »)
//   N1  toucher l'emplacement ⇒ un <input> apparaît AU MÊME ENDROIT (boîte de la plaque), AUCUNE feuille ;
//   N2  sa police calculée fait 16 px au moins (sous 16 px, Safari iOS zoome) ; `visualViewport.scale` reste 1 ; la page ne saute pas ;
//   N3  un doublon tapé ⇒ refus EN LIGNE sous le champ, le champ reste ouvert, RIEN n'est écrit ;
//   N4  Échap ⇒ rien n'est écrit, la plaque revient ;
//   N5  un N° valide + Entrée ⇒ écrit UNE fois (fiche de CETTE annonce, N° au pool) ;
//   R   « Tout sur le N° » trouve un N° à préfixe (A7, Y26-001 posés) ;
//   P   Paramètres → Étiquetage : la même grille, le champ de la lettre ≥ 16 px ;
//   `SEUL=N|R|P` : un seul bloc ; `CLAIR=1` : l'apparence claire.
//   C   la question de départ : grandes cartes, trois N° chacune, le modèle conseillé pré-choisi, UN bouton plein « Numéroter mes 12 articles » ;
//   Q   aucune erreur de page, aucun défilement de côté.
// `BANC_DIST=<dist>` l'arbre jugé ; `SHOT=prefixe` les captures (à REGARDER, jamais commitées) ; `LARGEURS=390,1512`.
//   node scripts/bancs/etiquetage-depart.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now();
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const PHOTOS = fs.readdirSync(path.join(__dirname, '..', '..', 'public', 'exemple')).filter((x) => /-400\.webp$/.test(x)).sort();
const ph = (k) => '/exemple/' + PHOTOS[k % PHOTOS.length];
const MODELES = ['Nike Air Max 90 noire', 'Adidas Samba OG blanche', 'Salomon XT-6 grise', 'New Balance 550 crème', 'Asics Gel-Kayano 14', 'Nike Dunk Low panda',
  'Adidas Campus 00s', 'Nike Air Force 1', 'New Balance 2002R', 'Adidas Gazelle bleue', 'Puma Speedcat rouge', 'Nike Vomero 5 beige'];
function base() {
  const items = MODELES.map((t, k) => ({ id: 8100000 + k, title: t + ' ' + (38 + (k % 8)), is_closed: false, is_hidden: false, is_draft: false, size_title: String(38 + (k % 8)),
    price: { amount: String(60 + k * 5) + '.0', currency_code: 'EUR' }, photo: { url: ph(k), high_resolution: { timestamp: Math.floor((AUJ - (30 - k) * 86400000) / 1000) } }, created_at_ts: Math.floor((AUJ - (30 - k) * 86400000) / 1000) }));
  return { main: { vinted_annonce_numeros: {}, vinted_used_numeros: [], vrm_je_vends: { choix: 'sneakers' }, vrm_numero_ecrit: { actif: false, choisi: new Date(AUJ - 86400000).toISOString(), depuis: new Date(AUJ - 86400000).toISOString() } },
    listings: [{ id: 'harvest_111_listings', data: { uid: '111', capturedAt: new Date(AUJ - 600000).toISOString(), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } }] };
}
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
function serveur() {
  return new Promise((res) => {
    const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; let f = path.join(DIST, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    s.listen(0, () => res(s));
  });
}
async function rendre(b, port, { tel, url, ls = {} }) {
  const B = base();
  const ctx = await b.newContext({ viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: 'fr-FR', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
    if (/id=eq\.main/.test(u)) return j([{ id: 'main', data: B.main }]);
    if (/id=like\.harvest_\*_listings/.test(u) || /id=eq\.harvest_111_listings/.test(u)) return j(B.listings);
    if (/id=like\.harvest_\*/.test(u)) return j(B.listings.map((r) => ({ ...r, captured: r.data.capturedAt, meta: { capturedAt: r.data.capturedAt } })));   // les captures (« rien lu » ne vaut pas « rien »)
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.addInitScript(({ m }) => { try { if (sessionStorage.getItem('banc_init')) return; sessionStorage.setItem('banc_init', '1'); localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k])); localStorage.setItem('vrm_design_v2', '1'); if (m.__clair) localStorage.setItem('vinted_dark', 'false'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} }, { m: { ...B.main, ...ls, ...(process.env.CLAIR ? { __clair: 1 } : {}) } });
  await pg.goto(`http://localhost:${port}/${url}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (process.env.SHOT) await pg.screenshot({ path: `${process.env.SHOT}-${nom}.png`, fullPage: false }).catch(() => {}); };
const fiches = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); } catch (_) { return {}; } });
const toucher = async (pg, tel, sel) => { const el = pg.locator(sel).locator('visible=true').first(); await el.waitFor({ state: 'visible', timeout: 15000 }); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300); if (tel) await el.tap(); else await el.click(); await pg.waitForTimeout(400); };   // au centre : jamais sous la barre du bas

// P : Paramètres → Stock → Étiquetage — la même grille de cartes ; « Par lettre » ⇒ le champ de la lettre fait 16 px au moins.
async function blocP(b, port, nom, tel) {
  const r = await rendre(b, port, { tel, url: '?tab=settings&reglage=etiquetage' });
  await r.pg.waitForSelector('[data-etiquetage-reglage] [data-choix-modele]', { timeout: 60000 }).catch(() => {});
  const grille = r.pg.locator('[data-etiquetage-reglage] [data-choix-modele]').first();
  if (await grille.count()) { await grille.evaluate((e) => e.scrollIntoView({ block: 'start' })); await r.pg.waitForTimeout(500); }
  const n = await r.pg.$$eval('[data-etiquetage-reglage] button[data-modele]', (l) => l.length).catch(() => 0);
  await toucher(r.pg, tel, '[data-etiquetage-reglage] button[data-modele="lettre"]').catch(() => {});
  await r.pg.waitForTimeout(800);
  const fs = await r.pg.evaluate(() => { const i = document.querySelector('[data-modele-lettre-champ]'); return i ? parseFloat(getComputedStyle(i).fontSize) : 0; }).catch(() => 0);
  await shot(r.pg, nom + '-parametres');
  dit(n === 9 && (!tel || fs >= 16), `${nom} : P — Paramètres → Étiquetage : neuf cartes, champ de la lettre ${fs} px (≥ 16 au doigt : Safari iOS ne zoome pas)`, JSON.stringify({ n, fs, errs: r.errs.slice(0, 2) }));
  await r.ctx.close();
}
// R : la recherche « Tout sur le N° » (écran des ventes, comme le banc recherche-en-place).
async function blocR(b, port, nom, tel) {
  // R : « Tout sur le N° » trouve un N° à préfixe (A7, Y26-001), par identité (jamais A70).
  const r = await rendre(b, port, { tel, url: '?tab=journee', ls: { vrm_etiquetage_depart: { choix: 'oui', at: new Date(AUJ).toISOString(), arrivee: new Date(AUJ).toISOString() },
    vinted_annonce_numeros: { 8100003: { numero: 'A7', auto: true }, 8100004: { numero: 'A70', auto: true }, 8100005: { numero: 'Y26-001', auto: true } }, vinted_used_numeros: ['A7', 'A70', 'Y26001'] } });
  await r.pg.waitForSelector('[data-vrm-onglet], .vrm-main', { timeout: 60000 }).catch(() => {}); await r.pg.waitForTimeout(3000);
  for (const [q, k] of [['a7', 'A7'], ['y26001', 'Y26001']]) {
    try {
      const champ = await r.pg.$('[data-recherche-champ]');
      if (!champ || !(await champ.isVisible())) { await r.pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir'))); await r.pg.waitForSelector('[data-recherche-champ]', { state: 'visible', timeout: 15000 }); }   // la recherche du menu (« Rechercher »)
      await r.pg.fill('[data-recherche-champ]', q);
      await r.pg.waitForSelector(`[data-tout-num="${k}"][data-tout-etat="trouve"]`, { timeout: 15000 });
      dit(true, `${nom} : R — « Tout sur le N° » : « ${q} » trouve ${k}`);
    } catch (e) { dit(false, `${nom} : R — « Tout sur le N° » : « ${q} » trouve ${k}`, String(e.message || e).slice(0, 160)); }
  }
  await shot(r.pg, nom + '-recherche-a7');
  await r.ctx.close();
}

(async () => {
  const s = await serveur(); const port = s.address().port;
  const b = await chromium.launch({ executablePath: fs.existsSync(CHROMIUM) ? CHROMIUM : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const w of LARGEURS) {
      const tel = w < 800, nom = String(w);
      if (process.env.SEUL === 'R') { await blocR(b, port, nom, tel); continue; }
      if (process.env.SEUL === 'P') { await blocP(b, port, nom, tel); continue; }
      let r;
      if (process.env.SEUL !== 'N') {
      // D1–D3 : la question, rien de donné avant, « Plus tard ».
      r = await rendre(b, port, { tel, url: '?tab=journee' });
      await r.pg.waitForSelector('[data-depart-etiquetage]', { timeout: 60000 }).catch(() => {});
      const carte = await r.pg.$('[data-depart-etiquetage]');
      if (carte) await carte.scrollIntoViewIfNeeded();
      await r.pg.waitForTimeout(800);
      await shot(r.pg, nom + '-depart');
      const ex = await r.pg.$$eval('[data-depart-etiquetage] [data-modele]', (l) => l.map((x) => [x.getAttribute('data-modele'), x.getAttribute('data-modele-exemple') || ''])).catch(() => []);
      dit(!!carte && ex.length === 9 && ex.every(([, e]) => e), `${nom} : D1 — « Commencer avec l’étiquetage VRM ? » dans Aujourd’hui, neuf modèles et leur aperçu`, JSON.stringify(ex));
      const c = await r.pg.evaluate(() => {
        const q = (s) => [...document.querySelectorAll('[data-depart-etiquetage] ' + s)];
        const cartes = q('button[data-modele]');
        const pl = cartes.map((b) => b.querySelectorAll('.etq-pl').length);
        const h = cartes.map((b) => Math.round(b.getBoundingClientRect().height));
        const choisie = cartes.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-modele'));
        const conseil = q('[data-modele-conseille]').map((x) => x.closest('[data-modele]').getAttribute('data-modele'));
        const oui = q('[data-depart-oui]')[0];
        const pleins = q('[data-vrm-variante="primaire"]').length;
        return { n: cartes.length, pl, h, choisie, conseil, oui: oui ? oui.textContent.trim() : '', second: !!oui && oui.getAttribute('data-vrm-variante') === 'secondaire', pleins, rangees: q('.n-rangee, [data-n-rangee]').length };
      }).catch(() => null);
      dit(c && c.n === 9 && c.pl.every((x) => x === 3) && c.h.every((x) => x >= 44) && c.choisie.join() === 'simple' && c.conseil.join() === 'simple' && /12/.test(c.oui) && c.second && c.pleins <= 1,   // (26 déc., un seul plein par écran) dans Aujourd’hui ce bouton est bordé : le plein appartient au geste du jour
      
        `${nom} : C — grandes cartes à trois N°, « Conseillé » pré-choisi, UN bouton plein « ${c && c.oui} »`, JSON.stringify(c));
      let f = await fiches(r.pg);
      dit(!Object.values(f).some((e) => e && e.numero), `${nom} : D2 — avant sa réponse, aucun N° donné aux articles déjà là`, JSON.stringify(Object.values(f).map((e) => e.numero)));
      if (carte) await toucher(r.pg, tel, '[data-depart-plus-tard]');
      await r.pg.waitForTimeout(2500);
      f = await fiches(r.pg);
      const plusTard = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_etiquetage_depart') || 'null'); } catch (_) { return null; } });
      dit(plusTard && plusTard.choix === 'plus-tard' && !Object.values(f).some((e) => e && e.numero) && !(await r.pg.$('[data-depart-etiquetage]')), `${nom} : D3 — « Plus tard » : aucun N°, la question ne revient pas`, JSON.stringify(plusTard));
      dit(!r.errs.length, `${nom} : Q — aucune erreur (Aujourd’hui)`, r.errs.slice(0, 2).join(' | '));
      await r.ctx.close();
      // D4 : « Oui » avec la lettre A.
      r = await rendre(b, port, { tel, url: '?tab=journee' });
      await r.pg.waitForSelector('[data-depart-etiquetage]', { timeout: 60000 }).catch(() => {});
      if (await r.pg.$('[data-depart-etiquetage]')) {
        await toucher(r.pg, tel, '[data-depart-etiquetage] [data-modele="lettre"]');
        await shot(r.pg, nom + '-depart-lettre');
        await toucher(r.pg, tel, '[data-depart-oui]');
        await r.pg.waitForTimeout(1500);
        const dOui = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_etiquetage_depart') || 'null'); } catch (_) { return null; } });
        dit(dOui && dOui.choix === 'oui', `${nom} : D4 — « Oui » est rangé (vrm_etiquetage_depart)`, JSON.stringify(dOui));
        await r.pg.goto(`http://localhost:${port}/?tab=annonces`, { waitUntil: 'domcontentloaded' });   // la numérotation des annonces (même session)
      }
      // Une navigation de l'app peut détruire le contexte pendant l'attente : on relit jusqu'à 90 s, chaque lecture ratée réessaie.
      for (let t0 = Date.now(); Date.now() - t0 < 90000;) {
        const nOk = await r.pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return Object.values(f).filter((e) => e && e.numero).length; } catch (_) { return 0; } }).catch(() => 0);
        if (nOk >= 12) break; await new Promise((x) => setTimeout(x, 1000));
      }
      f = await fiches(r.pg);
      const parId = Object.entries(f).filter(([, e]) => e && e.numero).sort((a, b) => Number(a[0]) - Number(b[0])).map(([, e]) => String(e.numero));
      dit(parId.length === 12 && new Set(parId).size === 12 && parId.join(',') === 'A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12', `${nom} : D4 — « Oui » : 12 N° distincts A1…A12, du plus ancien au plus récent`, parId.join(','));
      await r.pg.waitForTimeout(1200); await shot(r.pg, nom + '-apres-oui');
      await r.ctx.close();
      }
      // D5 : l'emplacement N° sur Annonces (une vendeuse qui a dit « Plus tard » : des articles sans N° ⇒ « N° — »).
      r = await rendre(b, port, { tel, url: '?tab=annonces', ls: { vrm_etiquetage_depart: { choix: 'plus-tard', at: new Date(AUJ).toISOString(), arrivee: new Date(AUJ).toISOString() },
        vinted_annonce_numeros: { 8100000: { numero: '777', auto: false, manuelAt: new Date(AUJ - 86400000).toISOString() } }, vinted_used_numeros: [777] } });
      await r.pg.waitForSelector('[data-ar-emplacement], [data-eg-modifier="numero"]', { timeout: 60000 }).catch(() => {});
      await r.pg.waitForTimeout(800);
      await shot(r.pg, nom + '-annonces-emplacement');
      const n = await r.pg.$$eval('[data-ar-emplacement], [data-eg-modifier="numero"]', (l) => l.filter((x) => x.getClientRects().length).length).catch(() => 0);
      dit(n > 0, `${nom} : D5 — l’emplacement N° est sur les rangées (${n})`);
      if (n) {
        const sel = tel ? '[data-ar-emplacement]' : '[data-eg-modifier="numero"]';
        const cible = r.pg.locator(sel).locator('visible=true').first();
        await cible.evaluate((e) => e.scrollIntoView({ block: 'center' })); await r.pg.waitForTimeout(400);
        const avant = await cible.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, sy: document.scrollingElement.scrollTop, mains: [...document.querySelectorAll('main, .vrm-main')].map((m) => m.scrollTop) }; });
        if (tel) await cible.tap(); else await cible.click();
        await r.pg.waitForTimeout(500);
        await shot(r.pg, nom + '-annonces-saisie');
        const apres = await r.pg.evaluate(() => {
          const i = document.querySelector('input[data-nep-champ]');
          const b = i ? i.getBoundingClientRect() : null;
          return { champ: !!i, x: b ? b.left : null, y: b ? b.top + b.height / 2 : null, fs: i ? parseFloat(getComputedStyle(i).fontSize) : 0, focus: document.activeElement === i,
            selection: i ? [i.selectionStart, i.selectionEnd, i.value.length] : null, scale: window.visualViewport ? window.visualViewport.scale : 1,
            feuille: !!document.querySelector('[data-ask-champ="numero-manuel"]:not([data-nep-champ]), [role="dialog"] input, .vrm-sheet input'),
            sy: document.scrollingElement.scrollTop, mains: [...document.querySelectorAll('main, .vrm-main')].map((m) => m.scrollTop), mode: i ? i.inputMode : '' };
        });
        dit(apres.champ && !apres.feuille && Math.abs(apres.x - avant.x) <= 8 && Math.abs(apres.y - avant.y) <= 8, `${nom} : N1 — toucher l’emplacement ⇒ un champ AU MÊME ENDROIT, aucune feuille`, JSON.stringify({ avant, apres }));
        dit(apres.fs >= 16 && apres.scale === 1 && apres.focus && apres.sy === avant.sy && JSON.stringify(apres.mains) === JSON.stringify(avant.mains), `${nom} : N2 — police ${apres.fs} px (≥ 16), zoom ${apres.scale}, focus, la page ne bouge pas`, JSON.stringify(apres));
        // N3 : un doublon (le N° d'un autre article posé pour le banc : 777 sur la 1ʳᵉ annonce).
        const f0 = await fiches(r.pg);
        await r.pg.keyboard.press('Control+A').catch(() => {}); await r.pg.keyboard.type('777'); await r.pg.keyboard.press('Enter');
        await r.pg.waitForSelector('[data-nep-refus]', { timeout: 8000 }).catch(() => {});
        const ref = await r.pg.evaluate(() => { const x = document.querySelector('[data-nep-refus]'); const i = document.querySelector('input[data-nep-champ]'); if (!x || !i) return null;
          const bx = x.getBoundingClientRect(), bi = i.getBoundingClientRect(); return { refus: x.getAttribute('data-nep-refus'), texte: x.textContent, mots: x.textContent.trim().split(/\s+/).length, sous: bx.top >= bi.bottom - 1 && Math.abs(bx.left - bi.left) <= 2, champ: true }; });
        await shot(r.pg, nom + '-annonces-refus');
        const f1 = await fiches(r.pg);
        dit(ref && ref.refus === 'doublon' && ref.sous && ref.mots <= 8 && JSON.stringify(f0) === JSON.stringify(f1), `${nom} : N3 — doublon ⇒ « ${ref && ref.texte} » sous le champ, champ ouvert, rien écrit`, JSON.stringify(ref));
        // N4 : Échap.
        await r.pg.keyboard.press('Escape'); await r.pg.waitForTimeout(400);
        const f2 = await fiches(r.pg);
        const ferme = await r.pg.evaluate(() => !document.querySelector('input[data-nep-champ]'));
        dit(ferme && JSON.stringify(f0) === JSON.stringify(f2), `${nom} : N4 — Échap ⇒ rien écrit, la plaque revient`);
        // N5 : un N° valide.
        const cible2 = r.pg.locator(sel).locator('visible=true').first();
        if (tel) await cible2.tap(); else await cible2.click();
        await r.pg.waitForSelector('input[data-nep-champ]', { timeout: 5000 }).catch(() => {});
        await r.pg.keyboard.press('Control+A').catch(() => {}); await r.pg.keyboard.type('950'); await r.pg.keyboard.press('Enter');
        await r.pg.waitForTimeout(1500);
        const f3 = await fiches(r.pg);
        const pool = await r.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_used_numeros') || '[]'); } catch (_) { return []; } });
        const avec950 = Object.values(f3).filter((e) => e && String(e.numero) === '950');
        dit(avec950.length === 1 && avec950[0].auto === false && pool.map(String).includes('950') && !(await r.pg.$('input[data-nep-champ]')), `${nom} : N5 — N° valide + Entrée ⇒ écrit une fois (fiche, pool)`, JSON.stringify({ n: avec950.length, pool }));
        await shot(r.pg, nom + '-annonces-apres');
      }
      const g = await r.pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      dit(g.sw <= g.iw + 1 && !r.errs.length, `${nom} : Q — Annonces : pas de défilement de côté, aucune erreur`, JSON.stringify({ ...g, errs: r.errs.slice(0, 2) }));
      await r.ctx.close();
      if (process.env.SEUL !== 'N') { await blocR(b, port, nom, tel); await blocP(b, port, nom, tel); }
    }
  } finally { await b.close(); s.close(); }
  console.log(`\n${ko ? '❌' : '✅'} etiquetage-depart : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
