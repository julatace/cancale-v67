// BANC — ACHATS → RETIRÉS → « ARRIVÉS ET RETIRÉS » (30 déc. 2026, lot colisstats), base INVENTÉE (_base-achats-tel.cjs + une histoire
// de quatre mois : étapes Vinted « available_for_pickup » datées, frises Mondial Relay « disponible » puis « livré »), réseau fermé.
// 390 × 844 tactile et 1512 × 950, clair et sombre. On lit les NOMBRES rendus (data-cst-*), jamais un libellé :
//   S1 l'entrée est sous les cartes d’« À retirer » (l’onglet « Retirés » n’existe plus, 30 déc.) ; la feuille s'ouvre, lit les frises, montre aujourd'hui et la semaine ;
//   S2 les barres : 14 jours, 8 semaines, 12 mois ; la somme des cases = la fenêtre ; l'histoire de 4 mois est dans les mois ;
//   S3 filtres : choisir un point réduit les nombres ; le détail se trie (aria-sort) ;
//   S4 rien ne déborde, aucune erreur de page ; captures (PHOTOS=<dossier>).
//   BANC_PORT=… : une app déjà servie ; sinon le dist (BANC_DIST).
'use strict';
require('./_porte-banc.cjs'); require('../_horloge-notif.cjs');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright'); const { fabriquer } = require('./_base-volume.cjs'), { servir } = require('./_minipgrest.cjs'), { metaVersData } = require('./_meta.cjs'), enrichir = require('./_base-achats-tel.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), EXT = Number(process.env.BANC_PORT) || 0, PORT = EXT || 10561, PHOTOS = process.env.PHOTOS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000f1', J = (o, h = {}) => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(o) });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + String(JSON.stringify(d)).slice(0, 700))); };
const POINTS = [
  { transporteur: 'mondialrelay', relaisNom: 'TABAC DU BANC', relaisRue: '12 rue des Essais', relaisCp: '35000', relaisVille: 'RENNES', relaisPointId: '000123', relaisSorte: 'relais', livraison: 'point' },
  { transporteur: 'chronopost', relaisNom: 'Maison de la presse du Test', relaisRue: '4 place du Modele', relaisCp: '22100', relaisVille: 'DINAN', relaisSorte: 'relais', livraison: 'point' },
  { transporteur: 'mondialrelay', relaisNom: 'Épicerie de la Maquette', relaisRue: '3 rue Fictive', relaisCp: '35400', relaisVille: 'SAINT-MALO', relaisPointId: '000456', relaisSorte: 'relais', livraison: 'point' },
];
function histoire(b) {
  const uids = b.accounts.map((a) => String(a.vinted_user_id)), now = Date.now(), iso = (j) => new Date(now - j * 864e5).toISOString();
  let tx = 89500000;
  // 46 colis sur 4 mois, plus serrés ces derniers jours : arrivée au point (étape Vinted datée), retrait 0 à 3 jours plus tard.
  const jours = [0, 0, 0.2, 0.4, 1, 1, 1.3, 2, 2, 2.5, 3, 3, 4, 5, 5, 6, 7, 8, 9, 9, 11, 12, 13, 15, 17, 19, 22, 26, 29, 33, 37, 41, 45, 52, 58, 61, 66, 71, 78, 84, 90, 97, 103, 110, 116, 120];
  jours.forEach((j, i) => {
    const t = ++tx, c = i % uids.length, uid = uids[c], P = POINTS[i % 3], suivi = P.transporteur === 'chronopost' ? `XW56${String(100000 + i)}TS` : String(56100000 + i);
    const retireDans = i % 7 === 3 ? null : (i % 4) * 0.6;   // un sur sept pas encore retiré
    const arr = j + (retireDans == null ? 0 : retireDans), ret = retireDans == null ? null : j;
    const l = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`).data.payload.my_orders;
    l.push({ transaction_id: t, conversation_id: 78000000 + i, title: `Article du banc n° ${i + 1}`, price: { amount: String(20 + i), currency_code: 'EUR' },
      status: ret == null ? 'Le colis est prêt à être retiré au point relais' : 'Commande finalisée', transaction_user_status: ret == null ? 'needs_action' : 'completed', date: iso(arr + 4) });
    const etapes = [{ t: 'Commande expédiée', code: 'shipped', at: iso(arr + 2) }, { t: 'Ton colis est disponible au point relais', code: 'available_for_pickup', at: iso(arr) }];
    if (ret != null) etapes.push({ t: 'Ton colis a été récupéré', code: 'delivered', at: iso(ret) });
    const dernier = etapes[etapes.length - 1];
    b.rows.push({ id: `harvest_${uid}_suivi_${t}`, data: { n: 1, v: 1, tx: String(t), source: 'journey', capturedAt: iso(0), lieuLuAt: iso(0), suivi, suivisVinted: [suivi], suivisLusAt: iso(0), ...P, etapes, dernier, transporteur: P.transporteur === 'chronopost' ? 'Chronopost' : 'Mondial Relay' } });
    if (ret != null && P.transporteur === 'mondialrelay') b.rows.push({ id: `transp_mondialrelay_${suivi}`, data: { suivi, carrier: 'mondialrelay', etat: 'retire', etatAt: iso(ret), lu: iso(0), libelle: 'Colis livré au destinataire',
      evenements: [{ at: iso(arr + 1), code: '', libelle: 'Colis en route vers le point de livraison' }, { at: iso(arr), code: '', libelle: 'Colis disponible au point de retrait' }, { at: iso(ret), code: '', libelle: 'Colis livré' }] } });
  });
  uids.forEach((u) => { const r = b.rows.find((x) => x.id === `harvest_${u}_orders_purchased`); r.data.nItems = r.data.payload.my_orders.length; });
}
async function ouvrir(nav, { largeur, sombre }) {
  const b = fabriquer({ comptes: 3 }), at = '2026-11-01T10:00:00.000Z'; enrichir(b); histoire(b);
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at }, vrm_parcours: { etat: 'fini', at } });
  const tel = largeur < 900;
  const ctx = await nav.newContext({ serviceWorkers: 'block', viewport: { width: largeur, height: tel ? 844 : 950 }, isMobile: tel, hasTouch: tel, deviceScaleFactor: PHOTOS ? 2 : 1, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage(), err = []; pg.on('pageerror', (e) => err.push(String(e.message).slice(0, 200)));
  await pg.addInitScript(([uid, dark]) => { const s = { access_token: 'j', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: uid, email: 'v@exemple.test' } }; for (const [k, v] of Object.entries({ vrm_session: JSON.stringify(s), vrm_local_owner: uid, vinted_dark: dark ? 'true' : 'false', vrm_design_v2: '1', vrm_banc_vends: '1', vrm_bienvenue_vue: '{"at":"b"}', vrm_visite_vue: '{"at":"b"}' })) localStorage.setItem(k, v); localStorage.removeItem('vrm_banc_dom_ancien'); }, [UID, sombre]);
  const lus = [];
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), u = q.url();
    if (/\/auth\/v1\//.test(u)) return r.fulfill(J({ access_token: 'j', refresh_token: 'r', expires_in: 3600, user: { id: UID } }));
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#8a94a3"/></svg>' });
    if (!/\/rest\/v1\//.test(u)) return r.abort(); if (/\/rpc\//.test(u)) return r.fulfill(J(null)); if (!['GET', 'HEAD'].includes(q.method())) return r.fulfill(J([]));
    if (/vinted_accounts/.test(u)) return r.fulfill(J(b.accounts.map((a) => ({ ...a, owner: UID })))); if (!/app_data/.test(u)) return r.fulfill(J([]));
    const d = decodeURIComponent(metaVersData(u)); if (/e:data->(?:etapes|evenements)/.test(d)) lus.push(d);
    const x = servir([...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l })), d, q.headers()); return r.fulfill(J(x.body, { 'content-range': x.range || '0-0/0' })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : r.fulfill(J(/abonnement/.test(r.request().url()) ? { ok: true, proprietaire: true, acces: true } : {}))));
  await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForSelector('[data-av3-tuile="retirer"], [data-av-pastille="retirer"]', { timeout: 120000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await pg.evaluate(() => { const e = document.querySelector('[data-av3-tuile="retirer"], [data-av-pastille="retirer"]'); if (e) e.click(); });
  await pg.waitForSelector('[data-cst-entree]', { timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(800);
  return { ctx, pg, err, lus };
}
const lire = (pg) => pg.evaluate(() => {
  const s = document.querySelector('[data-cst]'); if (!s) return null;
  const g = s.querySelector('[data-cst-graphe]');
  const cases = g ? g.getAttribute('data-cst-cases').split(',').map((x) => { const [k, v] = x.split(':'); const [a, r] = v.split('/').map(Number); return { k, a, r }; }) : [];
  const duo = (n) => { const d = s.querySelector(`[data-cst-duo="${n}"]`); return d ? { a: d.querySelector('[data-cst-n-arrives]').getAttribute('data-cst-n-arrives'), r: d.querySelector('[data-cst-n-retires]').getAttribute('data-cst-n-retires') } : null; };
  const feuille = s.closest('[role="dialog"]') || document.body;
  const rects = [...s.querySelectorAll('.cst-duo, .cst-filtres, .cst-cadre, .cst-detail, .cst-table td')].map((e) => e.getBoundingClientRect());
  const fr = (s.closest('[role="dialog"]') || s).getBoundingClientRect();
  const coupes = [...s.querySelectorAll('.cst-duo-c b, .cst-duo-t, .gx-titre, .gx-val b')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
  return { etat: s.getAttribute('data-cst'), total: +s.getAttribute('data-cst-total'), grain: g && g.getAttribute('data-cst-graphe'), cases, auj: duo('auj'), sem: duo('semaine') || duo('sept'),
    lignes: [...s.querySelectorAll('[data-cst-ligne]')].map((e) => ({ k: e.getAttribute('data-cst-ligne'), a: +e.getAttribute('data-cst-a'), r: +e.getAttribute('data-cst-r') })),
    tri: [...s.querySelectorAll('th[aria-sort]')].map((e) => e.getAttribute('aria-sort')),
    filtres: [...s.querySelectorAll('[data-cst-filtre]')].map((e) => [e.getAttribute('data-cst-filtre'), e.options.length]),
    deborde: rects.some((r) => r.right > fr.right + 1 || r.left < fr.left - 1) || document.documentElement.scrollWidth > window.innerWidth + 1, coupes, points: [...s.querySelectorAll('[data-cst-ligne]')].map((e) => e.getAttribute('data-cst-ligne')), dialogue: feuille !== document.body };
});
(async () => {
  const srv = EXT ? null : http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(PORT);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      const { ctx, pg, err, lus } = await ouvrir(nav, { largeur, sombre }); const tel = largeur < 900;
      const entree = await pg.evaluate(() => { const e = document.querySelector('[data-cst-entree]'); if (!e) return null; const carte = document.querySelector('[data-av-rangee], [data-av-carte], .av3-carte'); return { avant: !carte || !!(e.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_PRECEDING), h: e.getBoundingClientRect().height }; });
      dit(!!entree && entree.avant && entree.h >= 44, `${nom} · S1 l’entrée « Arrivés et retirés » sous les cartes d’À retirer (≥ 44 px)`, entree);
      if (PHOTOS) await pg.screenshot({ path: path.join(PHOTOS, `colis-stats-entree-${nom}.png`) });
      await pg.click('[data-cst-entree]').catch(() => {});
      await pg.waitForSelector('[data-cst="lu"]', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(900);
      const m = await lire(pg);
      dit(!!m && m.etat === 'lu' && m.dialogue, `${nom} · S1 la feuille s’ouvre et compte`, m && m.etat);
      if (m) {
        dit(lus.length >= 2, `${nom} · S1 les frises (étapes Vinted, évènements du transporteur) lues à l’ouverture, par projection`, lus.slice(0, 2));
        const somme = (k) => m.cases.reduce((s, c) => s + c[k], 0);
        dit(m.grain === 'jour' && m.cases.length === 14 && +m.auj.a === m.cases[13].a && +m.auj.r === m.cases[13].r && +m.auj.a >= 1 && +m.sem.a >= +m.auj.a, `${nom} · S1 aujourd’hui (${m.auj.a} arrivés · ${m.auj.r} retirés) = la dernière barre ; semaine ${m.sem.a} ≥ aujourd’hui`, m);
        dit(somme('a') >= 10 && somme('r') >= 8, `${nom} · S2 14 jours : ${somme('a')} arrivés, ${somme('r')} retirés`, m.cases);
        await pg.click('[data-cst-choix="mois"]'); await pg.waitForTimeout(500);
        const mm = await lire(pg);
        const nonVides = mm.cases.filter((c) => c.a + c.r > 0).length;
        dit(mm.grain === 'mois' && mm.cases.length === 12 && nonVides >= 4, `${nom} · S2 12 mois, l’histoire sur ${nonVides} mois`, mm.cases);
        await pg.click('[data-cst-choix="semaine"]'); await pg.waitForTimeout(400);
        const ms = await lire(pg);
        dit(ms.grain === 'semaine' && ms.cases.length === 8, `${nom} · S2 8 semaines`, ms.cases);
        // Un point : les nombres baissent, la somme reste celle des barres.
        const opt = await pg.evaluate(() => { const s = document.querySelector('[data-cst-filtre="point"]'); const o = [...s.options].find((x) => x.value && x.value !== '?'); return o ? o.value : ''; });
        await pg.selectOption('[data-cst-filtre="point"]', opt); await pg.waitForTimeout(400);
        const mf = await lire(pg);
        const sf = mf.cases.reduce((s, c) => s + c.a, 0), s0 = ms.cases.reduce((s, c) => s + c.a, 0);
        dit(!!opt && sf > 0 && sf < s0, `${nom} · S3 filtre « point » : ${sf} arrivés sur ${s0}`, { opt, sf, s0 });
        await pg.click('[data-cst-effacer]').catch(() => {}); await pg.waitForTimeout(300);
        await pg.click('[data-cst-choix="transporteur"]'); await pg.waitForTimeout(300);
        await pg.click('[data-cst-tri="nom"]'); await pg.waitForTimeout(300);
        const mt = await lire(pg);
        dit(mt.lignes.length >= 2 && mt.tri[0] === 'ascending', `${nom} · S3 détail par transporteur trié par nom (aria-sort)`, { l: mt.lignes, t: mt.tri });
        await pg.click('[data-cst-choix="point"]'); await pg.click('[data-cst-choix="jour"]'); await pg.waitForTimeout(700);
        const mfin = await lire(pg);
        dit(new Set(mfin.points.map((k) => k.split('|')[0])).size === mfin.points.length, `${nom} · S3 un point = une ligne du détail`, mfin.points);
        dit(!mfin.deborde && !mfin.coupes.length, `${nom} · S4 rien ne déborde, aucun chiffre coupé`, mfin);
        // S5 le dessin : contrôles segmentés (UNE piste, le curseur SOUS le choix), nombres arrivés au bout de leur montée, la feuille
        // défile jusqu'au bout (rien de coupé), son titre et sa croix visibles en haut.
        await pg.click('[data-cst-rail="grain"] [data-cst-choix="semaine"]'); await pg.waitForTimeout(450);
        const seg = await pg.evaluate(() => [...document.querySelectorAll('[data-cst-rail]')].map((r) => { const th = r.querySelector('.cst-seg-th'), b = r.querySelector('[aria-checked="true"]'); const a = th && th.getBoundingClientRect(), c = b && b.getBoundingClientRect();
          return { pistes: r.querySelectorAll('.cst-seg-th').length, ecart: a && c ? Math.abs(a.left - c.left) + Math.abs(a.width - c.width) : 99, h: r.getBoundingClientRect().height, cibles: [...r.querySelectorAll('button')].every((x) => x.getBoundingClientRect().height >= 38) }; }));
        dit(seg.length === 2 && seg.every((x) => x.pistes === 1 && x.ecart < 2 && x.h >= 44 && x.cibles), `${nom} · S5 deux contrôles segmentés, le curseur glissé sous le choix, 44 px`, seg);
        await pg.click('[data-cst-rail="grain"] [data-cst-choix="jour"]'); await pg.waitForTimeout(900);
        const nb = await pg.evaluate(() => [...document.querySelectorAll('[data-cst-duo] [data-cst-n-arrives], [data-cst-duo] [data-cst-n-retires]')].map((e) => [e.getAttribute('data-cst-n-arrives') || e.getAttribute('data-cst-n-retires'), e.querySelector('b').textContent.trim()]));
        dit(nb.length === 4 && nb.every(([v, t]) => v === t), `${nom} · S5 les nombres du haut montent jusqu’à LEUR valeur`, nb);
        // Toucher une case : ses deux valeurs s'écrivent, les autres s'éteignent.
        const bx = await pg.evaluate(() => { const s = document.querySelector('.cst-barres svg'); const r = s.getBoundingClientRect(); return { x: r.right - 12, y: r.top + r.height / 2 }; });
        if (tel) await pg.touchscreen.tap(bx.x, bx.y); else await pg.mouse.move(bx.x, bx.y);
        await pg.waitForTimeout(300);
        const tou = await pg.evaluate(() => ({ choisi: document.querySelector('.cst-barres svg').getAttribute('data-cst-choisi'), v: [...document.querySelectorAll('.cst-barres .cst-v')].map((e) => e.textContent), eteints: document.querySelectorAll('.cst-g.is-eteint').length }));
        dit(!!tou.choisi && (tou.v.length === 2 || (tou.v.length === 1 && /\d+ · \d+/.test(tou.v[0]))) && tou.eteints === 13, `${nom} · S5 survol / toucher : la case du ${tou.choisi} écrit ses deux valeurs`, tou);
        if (PHOTOS) await pg.screenshot({ path: path.join(PHOTOS, `colis-stats-touche-${nom}.png`) });
        if (tel) await pg.touchscreen.tap(bx.x, bx.y); else await pg.mouse.move(2, 2);
        await pg.waitForTimeout(200);
        const corps = await pg.evaluate(() => { const c = document.querySelector('[data-cst]').closest('.n-feuille-corps'); if (!c) return null; c.scrollTop = 0; const t = document.querySelector('.n-feuille-titre'), x = document.querySelector('.n-feuille-croix');
          const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0; };
          return { haut: vis(t) && vis(x), defile: c.scrollHeight > c.clientHeight + 4 || c.scrollHeight <= c.clientHeight }; });
        dit(!!corps && corps.haut && corps.defile, `${nom} · S5 titre et croix de la feuille visibles en haut`, corps);
        if (PHOTOS) await pg.screenshot({ path: path.join(PHOTOS, `colis-stats-${nom}.png`) });
        const bas = await pg.evaluate(() => { const c = document.querySelector('[data-cst]').closest('.n-feuille-corps'); c.scrollTop = c.scrollHeight; return new Promise((ok) => setTimeout(() => {
          const cr = c.getBoundingClientRect(), p = document.querySelector('.cst-pourquoi').getBoundingClientRect(), l = [...document.querySelectorAll('[data-cst-ligne]')].pop().getBoundingClientRect();
          ok({ pourquoi: p.bottom <= Math.min(cr.bottom, window.innerHeight) + 1 && p.top >= cr.top, derniere: l.bottom <= Math.min(cr.bottom, window.innerHeight) + 1, vide: Math.round(Math.min(cr.bottom, window.innerHeight) - p.bottom) }); }, 250)); });
        dit(bas.pourquoi && bas.derniere && bas.vide < 120, `${nom} · S5 la feuille défile jusqu’au bout : tout le détail et « Pourquoi ? » visibles, pas de grand vide`, bas);
        if (PHOTOS) await pg.screenshot({ path: path.join(PHOTOS, `colis-stats-bas-${nom}.png`) });
      }
      dit(!err.length, `${nom} · S4 aucune erreur de page`, err);
      await ctx.close();
    }
  } finally { await nav.close(); if (srv) srv.close(); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a planté — ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
