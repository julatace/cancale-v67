// ════════════════════════════════════════════════════════════════════════════
// BANC : RELIER UN ACHAT — SUGGESTIONS ET « VOIR TOUS LES ACHATS » (3 nov.)
//        node scripts/bancs/relier-achat-suggestions.cjs
// ════════════════════════════════════════════════════════════════════════════
// Ventes · Terminées · la fiche d'une vente sans prix d'achat · « Relier un achat » (les DEUX largeurs) ⇒ LE tableau « Relier » (30 déc.,
// Julien : « pas qu'il y ait 50 000 manières de relier ») posé sur CETTE vente : LA suggestion juste (même marque, taille, couleur,
// achat antérieur, libre) et aucune autre ; les achats libres (pas celui déjà relié ailleurs) ; le LOT dit « lot », sans montant à
// prendre pour celui d'un article ; rien n'est écrit avant SON « Oui » ; un lot DEMANDE le prix de cet article, champ vide ; « Oui »
// relie et la fiche le dit. Le N° de la fiche est celui de la rangée. 390 tactile clair + 1512 sombre. Données inventées
// (`_scenario-colis.cjs`). BANC_DIST : la construction servie ; SHOTS : dossier des captures.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { creerBase, brancher } = require('./_base-ecritures.cjs');
const sc = require('./_scenario-colis.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), SC = process.env.SHOTS || '';
if (SC) fs.mkdirSync(SC, { recursive: true });
const PORT = Number(process.env.BANC_PORT) || 4391;
const J = 86400e3, U = sc.UID[0];
const listing = { ...sc.annonce({ id: '6100000001', titre: 'Adidas Spezial noir 42', prix: 70, taille: 42, marque: 'Adidas' }), created_at_ts: Math.floor((sc.NOW - 60 * J) / 1000) };
const autre = sc.annonce({ id: '6100000002', titre: 'Adidas Spezial noir 42', prix: 70, taille: 42, marque: 'Adidas' });
const achat = (tx, titre, jours, prix = 40) => sc.ordre({ tx, titre, prix, statut: sc.STATUT_FINAL, dateMs: sc.NOW - jours * J });
const achats = [
  achat('7100000001', 'Adidas Spezial noire 42', 30),         // LA bonne
  achat('7100000002', 'Adidas Spezial bleue 42', 30),         // couleur différente
  achat('7100000003', 'Nike Air Force 1 noir 42', 30),        // marque différente
  achat('7100000004', 'Adidas Spezial noire 42', 2),          // POSTÉRIEUR à la vente (−10 j)
  achat('7100000005', 'Lot 3 articles', 40, 90),              // un lot
  achat('7100000006', 'Adidas Spezial noire 42', 35),         // déjà relié à pa1
];
const vente = sc.ordre({ tx: '8100000001', titre: 'Adidas Spezial noir 42', prix: 70, statut: sc.STATUT_FINAL, dateMs: sc.NOW - 10 * J, item: '6100000001' });
const main = (sombre) => sc.ligneMain({ vinted_dark: sombre, vinted_annonce_numeros: { 6100000001: { numero: '1', title: 'Adidas Spezial noir 42', price: 70 }, 6100000002: { numero: '2', title: 'Adidas Spezial noir 42', price: 70, buyFromId: '7100000006', buyPrice: '40' } } });
const rows = [sc.ligneListings(U, [listing, autre]), sc.lignePurch(U, achats), sc.ligneSold(U, [vente])].map((r) => (r.id.endsWith('_listings') ? { ...r, data: { ...r.data, capturedAt: new Date(sc.NOW - 60e3).toISOString() } } : r));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.listen(PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

async function passe(b, nom, ctxOpts, sombre) {
  console.log(`\n── ${nom}`);
  const ctx = await b.newContext(ctxOpts);
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (sb) localStorage.setItem('vinted_dark', 'true'); } catch (_) {} }, sombre);
  // Une base À ÉTAT (`_base-ecritures.cjs`) : elle garde ce que l'app écrit — « rien écrit » et « relié » se jugent sur la ligne `main`.
  const base = creerBase({ accounts: sc.comptes ? sc.comptes() : [], lignes: [...[].concat(main(sombre)), ...rows] });
  await brancher(pg, base);
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: require('./_offre-servie.cjs').corpsApi(r.request().url(), '{"pret":true,"devices":1}') }));
  await pg.goto('http://localhost:' + PORT + '/?tab=ventes&site=vinted', { waitUntil: 'domcontentloaded' });
  const tel = nom === '390', capture = async (x) => { if (SC) await pg.screenshot({ path: path.join(SC, `relier-${nom}-${x}.png`) }); };
  const RANG = '[data-vt-rang="vinted:8100000001"], [data-tt-ligne="vinted:8100000001"]', ACHAT = '[data-vl-ligne="achat"][data-vl-achat]', TAB = '[data-relier-glisser]';
  const lienEnBase = () => { const o = ((base.lignes.get('main') || {}).data || {}).vinted_sale_overrides || {}; return o[8100000001] && o[8100000001].buyFromId != null ? String(o[8100000001].buyFromId) : ''; };
  const fiche = async () => {
    await pg.locator(RANG).filter({ visible: true }).first().locator(tel ? 'button' : '[data-tt-col="article"]').first().click({ timeout: 20000 });
    await pg.locator('[data-fiche-paire]').first().waitFor({ timeout: 20000 });
    await pg.locator(ACHAT).filter({ visible: true }).first().waitFor({ timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(600);
  };
  try {
    await pg.locator('[data-colis-onglet-choix="terminees"]').first().click({ timeout: 40000 });
    await pg.locator(RANG).filter({ visible: true }).first().waitFor({ timeout: 40000 });
    await fiche();
    await capture('fiche');
    const f = await pg.evaluate((q) => { const r = document.querySelector('[data-fiche-paire]'); const b = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length);
      return { txt: r.innerText.replace(/\s+/g, ' ').slice(0, 400), etat: b ? b.getAttribute('data-vl-achat') : '', h: b ? Math.round(b.getBoundingClientRect().height) : 0, dans: !!(b && r.contains(b)) }; }, ACHAT);
    dit(/Spezial noir 42/.test(f.txt) && /70(,00)? €/.test(f.txt) && !/Pas en vente|Sans titre/.test(f.txt), `${nom} · la fiche est celle de CETTE vente (son titre, son prix vendu)`, f.txt.slice(0, 140));
    dit(f.etat === 'arelier' && f.dans, `${nom} · « Relier un achat » est dans la fiche de la vente sans prix`, JSON.stringify(f));
    if (!f.etat) { await ctx.close(); return; }
    dit(f.h >= (tel ? 44 : 36), `${nom} · ce geste fait ${tel ? '44 px au doigt' : '36 px à la souris'}`, String(f.h));
    await pg.locator(ACHAT).filter({ visible: true }).first().click();
    await pg.locator(`${TAB} [data-glisser-achat]`).first().waitFor({ timeout: 20000 });
    await pg.locator('[data-glisser-sugg]').first().waitFor({ timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    await capture('tableau');
    const t = await pg.evaluate((q) => { const r = document.querySelector(q), vus = (x) => [...r.querySelectorAll(x)];
      const sommet = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      return { sur: r.getAttribute('data-glisser-ouvert-sur'), n: document.querySelectorAll(q).length, devant: !!sommet && r.contains(sommet),
        sugg: vus('[data-glisser-sugg] [data-glisser-achat]').map((e) => e.getAttribute('data-glisser-achat')),
        tous: vus('[data-glisser-achat]').map((e) => e.getAttribute('data-glisser-achat')), lot: (r.querySelector('[data-glisser-achat="7100000005"]') || {}).innerText || '',
        hauteurs: vus('[data-glisser-achat]').map((e) => Math.round(e.getBoundingClientRect().height)), deborde: document.documentElement.scrollWidth > window.innerWidth + 1 }; }, TAB);
    dit(t.sur === 'v:8100000001' && t.n === 1 && t.devant, `${nom} · LE tableau, un seul, devant tout le reste, posé sur CETTE vente`, JSON.stringify([t.sur, t.n, t.devant]));
    dit(t.sugg.join() === '7100000001', `${nom} · une seule suggestion, la bonne (marque, taille, couleur, antérieure, libre)`, JSON.stringify(t.sugg));
    dit(!t.tous.includes('7100000006') && ['7100000001', '7100000002', '7100000003', '7100000004', '7100000005'].every((x) => t.tous.includes(x)), `${nom} · tous les achats libres, pas celui déjà relié`, JSON.stringify(t.tous));
    dit(/\blot\b/.test(t.lot) && !/90/.test(t.lot), `${nom} · le lot dit « lot », jamais son montant comme celui d'un article`, JSON.stringify(t.lot));
    dit(t.hauteurs.every((h) => h >= 44), `${nom} · chaque achat se touche (≥ 44 px)`, JSON.stringify(t.hauteurs));
    dit(!t.deborde, `${nom} · aucun défilement horizontal`);
    const rien = async (quand) => { await pg.waitForTimeout(900); dit(!lienEnBase(), `${nom} · rien n'est écrit ${quand}`, lienEnBase()); };
    await rien("avant son tap");
    // Toucher un achat DEMANDE ; « Annuler » n'écrit rien.
    await pg.locator('[data-glisser-achat="7100000001"]').first().click(); await pg.locator('[data-glisser-oui]').waitFor({ timeout: 8000 });
    await rien('sur la question, avant « Oui »');
    await pg.locator('[data-glisser-non]').click(); await pg.waitForTimeout(400);
    // Un lot : le prix de CET article est demandé, champ vide ; Annuler n'écrit rien.
    await pg.locator('[data-glisser-achat="7100000005"]').first().click(); await pg.locator('[data-glisser-oui]').waitFor({ timeout: 8000 });
    await pg.locator('[data-glisser-oui]').click(); await pg.waitForTimeout(1200);
    await capture('lot');
    const champ = await pg.evaluate(() => { const i = document.activeElement && document.activeElement.tagName === 'INPUT' ? document.activeElement : [...document.querySelectorAll('input')].filter((x) => x.getClientRects().length && /decimal|numeric/.test(x.inputMode || '')).pop(); return i ? { v: i.value, mode: i.inputMode, type: i.type } : null; });
    dit(champ && champ.v === '' && /decimal|numeric/.test(champ.mode + champ.type), `${nom} · lot : le prix est DEMANDÉ, champ vide (jamais pré-rempli)`, JSON.stringify(champ));
    await pg.locator('button', { hasText: /^Annuler$/ }).filter({ visible: true }).last().click({ timeout: 5000 }).catch(() => pg.keyboard.press('Escape'));
    await pg.waitForTimeout(600);
    await rien('quand le prix du lot est annulé');
    // SON « Oui » sur la bonne suggestion : le lien est écrit, le tableau le montre, la fiche le dit.
    if (!(await pg.locator(TAB).count())) { if (!(await pg.locator(ACHAT).filter({ visible: true }).count())) await fiche(); await pg.locator(ACHAT).filter({ visible: true }).first().click(); await pg.locator('[data-glisser-achat="7100000001"]').first().waitFor({ timeout: 15000 }); await pg.waitForTimeout(600); }
    await pg.locator('[data-glisser-achat="7100000001"]').first().click(); await pg.locator('[data-glisser-oui]').click({ timeout: 8000 }); for (let k = 0; k < 40 && !lienEnBase(); k++) await pg.waitForTimeout(250);
    await pg.waitForTimeout(1200);
    await capture('relie');
    dit(lienEnBase() === '7100000001', `${nom} · « Oui » écrit en base le lien de CETTE vente avec CET achat`, lienEnBase());
    dit(!(await pg.locator('[data-glisser-question]').filter({ visible: true }).count()), `${nom} · la question se ferme après le lien`);
    await pg.goto('http://localhost:' + PORT + '/?tab=ventes&site=vinted', { waitUntil: 'domcontentloaded' });
    await pg.locator('[data-colis-onglet-choix="terminees"]').first().click({ timeout: 40000 });
    await fiche(); await capture('fiche-reliee');
    const apres = await pg.locator(ACHAT).filter({ visible: true }).first().getAttribute('data-vl-achat', { timeout: 8000 }).catch(() => '');
    dit(apres === 'relie', `${nom} · rouverte, la fiche dit l'achat relié (plus « Relier un achat »)`, String(apres));
  } catch (e) { await capture('echec'); dit(false, `${nom} · le parcours se déroule jusqu'au bout`, String(e.message).slice(0, 300)); }
  dit(!errs.length, `${nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await passe(b, '390', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, false);
  await passe(b, '1512-sombre', { viewport: { width: 1512, height: 950 }, colorScheme: 'dark' }, true);
  await b.close(); srv.close();
  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
