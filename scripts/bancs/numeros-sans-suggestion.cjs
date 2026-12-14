// Banc : « LES N° EXISTENT, PAS LA SUGGESTION DE LES ÉCRIRE » (11 déc. 2026, décision de Julien : « je ne veux plus que tu
// proposes de numéros des articles […] on ne doit pas avoir des suggestions pour écrire les numéros, c'est bête » ; puis
// « les numéros existent toujours bien sûr mais pas la suggestion de les écrire »). Données INVENTÉES (dépôt public), vrai `dist/`.
//
// Base : 9301 N°7 (ancienne) ; 9310 N°8 donné par VRM (`nouveau`, dans `vrm_numeros_a_ecrire`) ; 9312 N°9 donné par VRM puis
// VENDU (plus dans le dressing, toujours dans `vrm_numeros_a_ecrire` — le cas mesuré chez Julien : 11 des 44 lignes de sa carte
// n'étaient plus en ligne) ; 9313 N°10 après un doublon réglé (`reattribue` 5 → 10, jamais « écrit ») ; 9314 en ligne SANS N°.
//   S1  Stock (1512 puis 390) : aucune carte « N° à écrire », aucune rangée « Écris N° … », aucun « C'est fait » / « Tout est fait »,
//       aucun compteur « à écrire » ; le N°9 vendu n'apparaît dans AUCUNE liste « à faire » ;
//   S2  Ma journée : aucune ligne « nouveaux N° » (data-job="numeros-nouveaux"), aucun « à écrire » ;
//   S3  l'attribution continue : 9314 reçoit le N°11 seul (le plus haut + 1), les N° 7, 8, 10 ne bougent pas ;
//   Q   aucune erreur d'app.
// Rouge sur le build d'avant (la carte « 2 N° à écrire » du Stock). Captures : SHOT=dossier (jamais commitées).
// Lancer : npm run build && SHOT=/tmp/x node scripts/bancs/numeros-sans-suggestion.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const AUJ = Date.now(), J = 86400000;
const iso = (t) => new Date(t).toISOString();

const MAIN = {
  vinted_annonce_numeros: {
    9301: { numero: '7', title: 'Salomon XT-6 noire 41', accountId: '111', numberedAt: iso(AUJ - 30 * J) },
    9310: { numero: '8', title: 'Adidas Samba noire 40', accountId: '111', numberedAt: iso(AUJ - 2 * J), auto: true, nouveau: { at: iso(AUJ - 2 * J) } },
    9312: { numero: '9', title: 'Nike Dunk Low panda 42', accountId: '111', numberedAt: iso(AUJ - 2 * J), auto: true, nouveau: { at: iso(AUJ - 2 * J) } },
    9313: { numero: '10', title: 'New Balance 550 blanche 43', accountId: '111', numberedAt: iso(AUJ - 9 * J), reattribue: { de: '5', vers: '10', at: iso(AUJ - 1 * J) } },
  },
  vinted_used_numeros: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  vrm_numeros_a_ecrire: { v: 1, items: [{ numero: '8', id: '9310', at: AUJ - 2 * J }, { numero: '9', id: '9312', at: AUJ - 2 * J }] },
  vrm_numero_ecrit: { actif: false, depuis: iso(AUJ - 40 * J), choisi: iso(AUJ - 40 * J) },
  vrm_je_vends: { choix: 'sneakers', categories: ['sneakers'], at: iso(AUJ - 40 * J) },
  vrm_numerotation: { archive: 'B', version: 2, coupure: '2026-10-09T00:00:00Z' },
};
const ann = (id, title, h) => ({ id, title, is_closed: false, is_hidden: false, is_draft: false, price: { amount: '60.0', currency_code: 'EUR' }, photo: null, description: '', created_at_ts: Math.floor((AUJ - h * 3600e3) / 1000) });
const EN_LIGNE = [ann(9301, 'Salomon XT-6 noire 41', 700), ann(9310, 'Adidas Samba noire 40', 48), ann(9313, 'New Balance 550 blanche 43', 200), ann(9314, 'Asics Gel-Kayano 14 argent 44', 3)];
const ROWS = [
  { id: 'main', data: MAIN },
  { id: 'harvest_111_listings', data: { capturedAt: iso(AUJ - 60e3), nItems: EN_LIGNE.length, payload: { items: EN_LIGNE, pagination: { total_entries: EN_LIGNE.length, total_pages: 1, current_page: 1 } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(AUJ - 60e3), payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(AUJ - 60e3), payload: { my_orders: [] } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' && !c ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const serveur = (dist) => http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>[^>]*$/.test(src) ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};

async function rendre(b, port, { largeur, url }) {
  const mobile = largeur < 700;
  const ctx = await b.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, locale: 'fr-FR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', created_at: iso(AUJ), updated_at: iso(AUJ) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data$|^data$/.test(sel) ? projette(r, sel) : { ...r, updated_at: iso(AUJ) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\/g, '').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? JSON.stringify({ ok: true, actif: true, acces: true, statut: 'active', configure: false, obligatoire: false }) : '{"pret":true}' }));
  await pg.addInitScript(({ m }) => { try {
    if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1');
    localStorage.setItem('vrm_acces_direct', '1'); for (const k in m) localStorage.setItem(k, JSON.stringify(m[k]));
    localStorage.setItem('vrm_stock_bulles_vues', '1'); localStorage.setItem('vrm_stock_installation_vue', '1');
  } catch (_) {} }, { m: MAIN });
  await pg.goto(`http://localhost:${port}${url}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(9000);
  await pg.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' }).catch(() => {});
  return { ctx, pg, errs };
}
const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
// Ce qui INVITE à écrire un N° (attributs de la carte, du job et du compteur ; les mots, en dernier recours).
const invitations = (pg) => pg.evaluate(() => {
  const sel = '[data-numero-a-ecrire], [data-numeros-a-ecrire], [data-numeros-fait], [data-numeros-ecrits], [data-job="numeros-nouveaux"], [data-stock-afaire-numeros], [data-nn-feuille], [data-adr-numeros], [data-stock-a-ecrire]';
  const el = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => e.outerHTML.slice(0, 90));
  const txt = (document.body.innerText || '').replace(/\s+/g, ' ');
  const mots = (txt.match(/[^.·]{0,30}(N° à écrire|Écris N°|à écrire|C’est écrit|Tout est fait|N° à réécrire)[^.·]{0,30}/g) || []);
  return { el, mots };
});

(async () => {
  const srv = serveur(DIST); const port = await new Promise((ok) => srv.listen(Number(process.env.BANC_PORT) || 0, () => ok(srv.address().port)));
  const b = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const SHOT = process.env.SHOT || '';
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  try {
    for (const largeur of (process.env.LARGEURS || '1512,390').split(',').map(Number)) {
      for (const [ecran, url] of [['stock', '/?tab=garage'], ['journee', '/']]) {
        const T = `${largeur} ${ecran}`;
        const { ctx, pg, errs } = await rendre(b, port, { largeur, url });
        try {
          if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${largeur}-${ecran}.png`) }).catch(() => {});
          if (SHOT && ecran === 'stock') await pg.screenshot({ path: path.join(SHOT, `${largeur}-${ecran}-page.png`), fullPage: true }).catch(() => {});
          if (ecran === 'stock') {   // « À faire » ouvert : c'est là que vivait la liste « N° à écrire » (et ses articles vendus)
            const af = pg.locator('button[data-ui-afaire]').first();
            if (await af.count()) { await af.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(1200); }
            if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${largeur}-${ecran}-afaire.png`) }).catch(() => {});
          }
          const inv = await invitations(pg);
          dit(inv.el.length === 0, `${T} : aucune carte, rangée, bouton ou compteur qui invite à écrire un N°`, inv.el.join(' | '));
          dit(inv.mots.length === 0, `${T} : aucun « N° à écrire » / « Écris N° » / « C’est écrit » à l'écran`, inv.mots.join(' | '));
          const txt = await pg.evaluate(() => document.body.innerText || '');
          dit(!/Dunk Low panda/.test(txt), `${T} : l'article VENDU (N°9) n'est dans aucune liste`);
          const f = (await ls(pg, 'vinted_annonce_numeros')) || {};
          dit((f['9301'] || {}).numero === '7' && (f['9310'] || {}).numero === '8' && (f['9313'] || {}).numero === '10', `${T} : les N° 7, 8, 10 ne bougent pas`, JSON.stringify(f).slice(0, 200));
          if (ecran === 'journee') dit((f['9314'] || {}).numero === '11', `${T} : l'annonce sans N° reçoit le N°11 seule (l'app numérote toujours)`, JSON.stringify(f['9314']));
          if (ecran === 'stock') {   // la fiche de N°10 (doublon réglé 5 → 10, présent) : UNE ligne passive « N° changé … : 5 → 10 », aucun bouton
            await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
            await pg.locator('text=New Balance 550 blanche 43').first().click({ timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(1500);
            if (largeur < 700) {   // au téléphone, l'histoire est derrière « ⋯ » → Histoire
              await pg.locator('[data-fd-v4-plus]').first().click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(800);
              await pg.locator('[data-fd-v4-histoire]').first().click({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(1200);
            }
            // La fiche de l'article (frise « Histoire ») ou l'ancienne fiche du Stock (`data-fiche-numero-change`) : la même information.
            const ch = await pg.evaluate(() => { const e = document.querySelector('[data-fiche-numero-change]'); const t = (document.body.innerText || '').replace(/\s+/g, ' ');
              return { attr: e ? e.getAttribute('data-fiche-numero-change') : null, frise: /N° changé[^·]{0,20}5 → 10/.test(t), ecrire: (t.match(/.{0,40}(écris|à écrire|C’est écrit).{0,40}/gi) || []).join(' | ') }; });
            dit((ch.attr === '5>10' || ch.frise) && !ch.ecrire, `${T} : la fiche de N°10 dit « N° changé : 5 → 10 », sans « écris »`, JSON.stringify(ch));
            if (SHOT) await pg.screenshot({ path: path.join(SHOT, `${largeur}-${ecran}-fiche.png`) }).catch(() => {});
          }
          dit(errs.length === 0, `${T} : aucune erreur d'app`, errs.join(' | ').slice(0, 200));
        } finally { await ctx.close(); }
      }
    }
  } finally { await b.close(); srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();
