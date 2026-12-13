// Banc : eBay › ANNONCES QUI DORMENT et MODIFIER PLUSIEURS (9 déc., lot ebay-dormantes-groupe) — les pages RENDUES
// (vrai dist/), données INVENTÉES, 390 px tactile et 1512 px, clair et sombre. Ce qui doit rester vrai (jugé sur les data-*) :
//   · « Annonces qui dorment » : la liste (N°, jours en ligne, observateurs, vues lues à côté) ; une annonce SANS N° n'a
//     pas de case ; cocher deux annonces ⇒ « Recréer 2 » DEMANDE : « Annuler » ⇒ rien envoyé ; « Recréer » ⇒ UNE requête
//     `recreer` PAR annonce (confirme:true, le N° et le prix vus) ; la 2e refusée est dite sur SA ligne, la 1re faite ;
//   · « Modifier plusieurs » : cocher deux annonces, −10 % et délai 1 j ⇒ « Voir l'aperçu » ⇒ la feuille dit avant → après
//     par annonce (la ligne sous le plancher refusée et dite) ; « Appliquer » DEMANDE, puis n'envoie QUE la ligne permise,
//     avec ce qui a été vu (prix, quantité, délai) ;
//   · aucun débordement horizontal, cibles ≥ 44 px au doigt, un seul bouton plein, aucune erreur ; captures à regarder.
// Lancer : npm run build, puis BANC_PORT=4891 node scripts/bancs/ebay-dormantes-groupe.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4891;
const CAPT = process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-ebay-dormantes-groupe');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}

const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {} } }, { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } }];
const A = (itemId, titre, prixC, num, jours, obs, plancherC) => ({ itemId, titre, prixC, devise: 'EUR', num, observateurs: obs, photo: '', debut: new Date(Date.now() - jours * 864e5).toISOString(), jours, vendus: 0, dort: true, raisonDort: '', plancherC, url: 'https://www.ebay.fr/itm/' + itemId });
const ANNONCES = [
  A('140000000001', 'Veste en jean Levi’s Trucker taille M', 6500, '41', 74, 3, 5000),
  A('140000000002', 'Sac à main cuir cognac, très bon état — un titre long pour voir la coupe', 8500, '43', 46, 0, 8000),
  A('140000000003', 'Lampe de bureau vintage laiton', 4000, '', 38, 1, null),
];

let ko = 0, ok = 0;
let TRAFIC = 'normal';   // (11 déc., ebay-apres-vente) 'zero' : la 2e annonce sans vue ; 'ko' : eBay ne rend pas le rapport
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);

async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ ...r, updated_at: auj.toISOString() })));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: '', pseudo: 'banc_ebay', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'dormantes') return j({ ok: true, jours: body.jours, annonces: ANNONCES, enLigne: 3, complet: true, planchers: 'ok', numerotation: 'ok' });
    if (body.action === 'trafic') return TRAFIC === 'ko' ? j({ ok: false, reason: 'scope', error: 'pas de droit' }, 403) : j({ ok: true, annonces: [{ itemId: '140000000001', vues: 12, affichages: 300 }, { itemId: '140000000002', vues: TRAFIC === 'zero' ? 0 : 4, affichages: 80 }] });
    if (body.action === 'recreer') return body.itemId === '140000000001' ? j({ ok: true, ancien: body.itemId, itemId: '140000000901', num: body.numero, verifie: true, observateursPerdus: 3 }) : j({ ok: false, reason: 'prix-change', error: 'Le prix a changé' }, 409);
    if (body.action === 'groupelire') {
      const a = ANNONCES.find((x) => x.itemId === body.itemId);
      const vue = { itemId: a.itemId, titre: a.titre, num: a.num, prixC: a.prixC, devise: 'EUR', quantite: 1, delai: 3, finDescription: 'Très bon état.', descriptionLue: true, plancherC: a.plancherC, plancherEtat: 'ok' };
      const apresC = Math.round(a.prixC * 0.9);
      const ligne = a.plancherC && apresC < a.plancherC ? { ok: false, aConfirmer: false, refus: [{ champ: 'prix', raison: 'sous-plancher', apresC, plancherC: a.plancherC }], apres: {}, champs: [] } : { ok: true, aConfirmer: false, refus: [], apres: { prixC: apresC, delai: 1 }, champs: ['prix', 'delai'] };
      return j({ ok: true, annonce: vue, ligne });
    }
    if (body.action === 'groupe') return j({ ok: true, itemId: body.itemId, champs: ['prix', 'delai'], verifie: true, fait: { prix: 'fait', reste: 'fait' } });
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
const etatPage = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-dorm]');
  return { etat: r ? r.getAttribute('data-dorm') : null, vue: r ? r.getAttribute('data-dorm-vue') : null,
    lignes: [...document.querySelectorAll('[data-dorm-annonce]')].map((e) => [e.getAttribute('data-dorm-annonce'), e.getAttribute('data-dorm-choix'), e.getAttribute('data-dorm-resultat') || '']),
    texte: (r && r.innerText) || '', pleins: [...document.querySelectorAll('[data-dorm] .n-bouton--plein, [data-dorm] [data-n-variante="plein"]')].filter((e) => e.offsetParent !== null).length,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('[data-dorm] *')].filter((e) => e.offsetParent !== null).map((e) => Math.ceil(e.getBoundingClientRect().right))), cw: document.documentElement.clientWidth };
});
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-dorm] button, [data-dorm] a, [data-dorm] input, [data-dorm] textarea, [data-dorm] select, [data-dorm] [role=radio]')]
  .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const x = ((e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT') && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44));
// (11 déc.) Le signal est REPOSÉ toutes les 2 s tant que la page n'est pas ouverte : sur une machine chargée, l'app pose son écouteur
// après les 2,5 s d'attente et le signal unique se perdait (12 KO sans aucun défaut de l'écran).
const ouvrirVue = async (pg, vue) => { for (let k = 0; k < 20; k++) { await pg.evaluate((v) => window.dispatchEvent(new CustomEvent('vrm:ebay-dormantes', { detail: { vue: v } })), vue); if (await pg.waitForSelector(`[data-dorm-vue="${vue}"]`, { timeout: 2000 }).then(() => true, () => false)) return; } };
const cocher = async (pg, id) => pg.click(`[data-dorm-annonce="${id}"] input[type=checkbox], [data-dorm-annonce="${id}"] .n-rangee-case`, { force: true });

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, true], [{ width: 390, height: 844 }, false], [{ width: 1512, height: 900 }, true], [{ width: 1512, height: 900 }, false]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom + ' qui dorment', async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await ouvrirVue(pg, 'dormantes');
      await pg.waitForSelector('[data-dorm="pret"]', { timeout: 30000 });
      await pg.waitForTimeout(800);
      const s = await etatPage(pg);
      dit(s.etat === 'pret' && s.vue === 'dormantes' && !s.mort, nom + ' : « Annonces qui dorment » est rendue', JSON.stringify({ etat: s.etat, vue: s.vue }));
      dit(JSON.stringify(s.lignes.map((l) => l.slice(0, 2))) === JSON.stringify([['140000000001', '1'], ['140000000002', '1'], ['140000000003', '0']]), nom + ' : 3 annonces ; celle SANS N° n’a pas de case', JSON.stringify(s.lignes));
      dit(/74 j/.test(s.texte) && /12 (vues|views)/.test(s.texte) && /3 (observateurs|watchers)/.test(s.texte), nom + ' : jours en ligne, observateurs et vues lues à côté', s.texte.slice(0, 300).replace(/\n/g, ' | '));
      dit(s.sw <= s.cw + 1, nom + ' : aucun débordement horizontal', s.sw + ' > ' + s.cw);
      dit(s.pleins <= 1, nom + ' : un seul bouton plein', String(s.pleins));
      if (vp.width < 600 && sombre) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt', JSON.stringify(p.slice(0, 6))); }
      await pg.screenshot({ path: path.join(CAPT, nom + '-dormantes.png'), fullPage: true });
      await cocher(pg, '140000000001'); await cocher(pg, '140000000002');
      await pg.waitForTimeout(300);
      await pg.click('[data-dorm-recreer="2"]');
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      const conf = await pg.evaluate(() => document.querySelector('.vrm-confirmation').innerText);
      dit(/3/.test(conf) && /(observateurs|watchers)/i.test(conf), nom + ' : la confirmation dit les observateurs perdus (3)', conf.replace(/\n/g, ' | ').slice(0, 260));
      await pg.screenshot({ path: path.join(CAPT, nom + '-confirmation.png') });
      await pg.locator('.vrm-confirmation button', { hasText: /Annuler|Cancel/ }).first().click();
      await pg.waitForTimeout(600);
      dit(!envois.some((x) => x.action === 'recreer'), nom + ' : « Annuler » ⇒ rien n’est envoyé', '');
      await pg.click('[data-dorm-recreer="2"]');
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      await pg.locator('.vrm-confirmation button', { hasText: /^(Recréer|Recreate)$/ }).first().click();
      await pg.waitForFunction(() => document.querySelectorAll('[data-dorm-resultat="refuse"]').length === 1, null, { timeout: 10000 });
      const rc = envois.filter((x) => x.action === 'recreer');
      dit(rc.length === 2 && rc.every((x) => x.confirme === true) && rc[0].itemId === '140000000001' && rc[0].numero === '41' && rc[0].prixVu === '65.00' && rc[1].numero === '43', nom + ' : UNE requête par annonce, confirmée, avec le N° et le prix vus', JSON.stringify(rc));
      const s2 = await etatPage(pg);
      dit(s2.lignes.find((l) => l[0] === '140000000002')[2] === 'refuse' && /\d sur 2|\d of 2/.test(s2.texte), nom + ' : la 2e refusée est dite sur SA ligne ; le bilan « 1 sur 2 »', JSON.stringify(s2.lignes));
      await pg.screenshot({ path: path.join(CAPT, nom + '-dormantes-apres.png'), fullPage: true });
      dit(!errs.length, nom + ' : aucune erreur de page (qui dorment)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
    // (11 déc., lot ebay-apres-vente) « Sans vue ni observateur depuis 30 jours » : seulement les vues ET les observateurs LUS à 0 ;
    // rapport de vues absent ⇒ « Vues pas lues · — », jamais une liste « sans vue ».
    await essaie(nom + ' sans vue', async () => {
      for (const m of ['zero', 'ko']) {
        TRAFIC = m;
        const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
        try {
          await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(2500);
          await ouvrirVue(pg, 'dormantes');
          await pg.waitForSelector('[data-dorm="pret"]', { timeout: 30000 });
          await pg.click('[data-dorm-c="vues"]');
          await pg.waitForFunction(() => { const e = document.querySelector('[data-dorm-critere="vues"]'); return !!e && e.getAttribute('data-sv-etat') !== 'lecture'; }, null, { timeout: 15000 });
          await pg.waitForTimeout(500);
          const e = await pg.evaluate(() => { const r = document.querySelector('[data-dorm-critere="vues"]'); return { etat: r && r.getAttribute('data-sv-etat'), passu: r && r.getAttribute('data-sv-passu'), ids: [...document.querySelectorAll('[data-dorm-annonce]')].map((x) => x.getAttribute('data-dorm-annonce')), pasLues: !!document.querySelector('[data-sv-vues-pas-lues]') }; });
          if (m === 'zero') dit(e.etat === 'lu' && e.ids.join(',') === '140000000002', nom + ' : « sans vue ni observateur » = la seule annonce aux vues ET observateurs lus à 0', JSON.stringify(e));
          else dit(e.etat === 'pas-su' && e.pasLues && e.ids.length === 0, nom + ' : vues pas rendues par eBay ⇒ « — », aucune annonce dite « sans vue »', JSON.stringify(e));
          const s3 = await etatPage(pg);
          dit(s3.sw <= s3.cw + 1, nom + ' : sans vue : aucun débordement', s3.sw + '/' + s3.cw);
          await pg.screenshot({ path: path.join(CAPT, nom + '-sans-vue-' + m + '.png'), fullPage: true });
          dit(!errs.length, nom + ' : aucune erreur de page (sans vue)', errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); TRAFIC = 'normal'; }
      }
    });
    await essaie(nom + ' plusieurs', async () => {
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await ouvrirVue(pg, 'groupe');
      await pg.waitForSelector('[data-dorm="pret"][data-dorm-vue="groupe"]', { timeout: 30000 });
      await pg.waitForTimeout(600);
      const s = await etatPage(pg);
      dit(s.lignes.length === 3 && s.lignes.every((l) => l[1] === '1') && envois.some((x) => x.action === 'dormantes' && x.jours === 0), nom + ' : « Modifier plusieurs » : toutes les annonces en ligne, chacune cochable', JSON.stringify(s.lignes));
      dit(s.sw <= s.cw + 1 && s.pleins <= 1, nom + ' : aucun débordement, un seul plein', s.sw + '/' + s.cw + ' · ' + s.pleins);
      if (vp.width < 600 && sombre) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px au doigt (formulaire)', JSON.stringify(p.slice(0, 6))); }
      await cocher(pg, '140000000001'); await cocher(pg, '140000000002');
      await pg.click('[data-grp-prix="pct"]');
      await pg.fill('[data-grp-valeur]', '-10');
      await pg.selectOption('[data-grp-delai]', '1');
      await pg.screenshot({ path: path.join(CAPT, nom + '-groupe.png'), fullPage: true });
      await pg.click('[data-grp-apercu="2"]');
      await pg.waitForSelector('[data-grp-feuille]', { timeout: 10000 });
      await pg.waitForTimeout(600);
      const lig = await pg.evaluate(() => [...document.querySelectorAll('[data-grp-ligne]')].map((e) => [e.getAttribute('data-grp-ligne'), e.getAttribute('data-grp-ok'), e.getAttribute('data-grp-apres-c'), e.innerText.replace(/\n/g, ' | ')]));
      dit(lig.length === 2 && lig[0][1] === '1' && lig[0][2] === '5850' && /→/.test(lig[0][3]) && lig[1][1] === '0' && /(plancher|floor)/i.test(lig[1][3]), nom + ' : aperçu : 65 → 58,50 € (avant → après) ; la 2e sous le plancher, refusée et dite', JSON.stringify(lig));
      dit(!envois.some((x) => x.action === 'groupe'), nom + ' : l’aperçu n’écrit rien', '');
      await pg.screenshot({ path: path.join(CAPT, nom + '-apercu.png') });
      await pg.click('[data-grp-appliquer="1"]');
      await pg.waitForSelector('.vrm-confirmation', { timeout: 8000 });
      await pg.locator('.vrm-confirmation button', { hasText: /^(Appliquer|Apply)$/ }).first().click();
      await pg.waitForFunction(() => document.querySelectorAll('[data-grp-resultat="fait"]').length === 1, null, { timeout: 10000 });
      const g = envois.filter((x) => x.action === 'groupe');
      dit(g.length === 1 && g[0].itemId === '140000000001' && g[0].confirme === true && g[0].vu && g[0].vu.prixC === 6500 && g[0].vu.delai === 3 && g[0].changes.prix.mode === 'pct' && g[0].changes.delai === '1', nom + ' : « Appliquer » n’envoie QUE la ligne permise, avec ce qui a été vu', JSON.stringify(g));
      await pg.screenshot({ path: path.join(CAPT, nom + '-apercu-apres.png') });
      dit(!errs.length, nom + ' : aucune erreur de page (plusieurs)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await b.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
