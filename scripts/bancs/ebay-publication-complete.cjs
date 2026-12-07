// BANC de rendu — eBay : publication complète, livraison dite, retraits visibles (30 nov., ebay-publication-complete).
//   node scripts/bancs/ebay-publication-complete.cjs   (après `npm run build` ; captures dans SHOTS, sinon le dossier temporaire)
// Le vrai `dist/` dans Chromium, à 390 px tactile et 1512 px, clair ET sombre. Données inventées, eBay simulé :
//   · « Vendre sur eBay » → l'article N°401 → eBay propose « T-shirts » (une catégorie qui n'est PAS des baskets) avec
//     ses obligatoires, ses conseillées (montrées d'emblée) et le reste (sous « Plus ») ;
//   · une valeur hors de la liste fermée d'eBay ⇒ la phrase sous le champ, et « Vérifier » n'envoie RIEN à eBay ;
//   · la livraison dite : l'acheteur paie le port à eBay, d'après le colis — jamais « gratuit » ;
//   · eBay → Annonces : « Vendues ailleurs, retirées d'eBay » — un retrait fait par le serveur (✓) et un échec avec son geste.
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const DIST = path.join(__dirname, '..', '..', 'dist');
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ebpub-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
const PORT = Number(process.env.PORT) || 4347;
srv.listen(PORT);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const NUMS = { '111': { numero: '401', title: 'T-shirt Carhartt noir taille M', photo: 'https://img.example/cover.jpg', numberedAt: Date.now() } };
const DETAILS = { '111': { description: 'T-shirt', photos: ['https://img.example/1.jpg', 'https://img.example/2.jpg'] } };
const ACCOUNTS = [{ vinted_user_id: 'u1', login: 'moi' }];
const LISTINGS = { data: { capturedAt: new Date().toISOString(), payload: { items: [{ id: '111', is_closed: false, nPhotos: 2, status: 'Très bon état', price: { amount: '25.0', currency_code: 'EUR' } }] } } };
const COFFRE = [{ id: 'coffre_u1_111', brand: 'Carhartt', etat: 'Très bon état', size: 'M', desc: '' }];
const MAINTENANT = Date.now();
const EBAY_ANNONCES = [{ itemId: '146000000060', title: 'Veste Patagonia bleue M', sku: 'VRM-60', price: '89.00', currency: 'EUR', depuis: new Date(Date.now() - 5 * 86400e3).toISOString(), photo: 'https://img.example/e.jpg' }];
const JOURNAL = [{ itemId: '146000000037', sku: 'VRM-37', titre: 'Nike Air Force 1 blanche 42', at: MAINTENANT - 3600e3, ou: 'Vinted', par: 'serveur' }];
const LIGNES = {
  ebay_comptes: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] },
  ebay_listings: null, ebay_retraits_auto: null, ebay_retraits_echecs: null,
};
const ECHECS = [{ numero: '52', itemId: '146000000052', raison: 'jeton', ou: 'Vinted', at: MAINTENANT - 1800e3 }];
LIGNES.ebay_listings = { items: EBAY_ANNONCES, capturedAt: new Date().toISOString(), complet: true };
LIGNES.ebay_retraits_auto = { items: JOURNAL };
LIGNES.ebay_retraits_echecs = { items: ECHECS };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const envois = [];

async function page(b, largeur, sombre) {
  const pg = await b.newPage({ viewport: { width: largeur, height: largeur < 500 ? 1600 : 1100 }, locale: 'fr-FR', hasTouch: largeur < 500, isMobile: largeur < 500, colorScheme: sombre ? 'dark' : 'light' });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([nums, sombre]) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['401'])); localStorage.setItem('vinted_dark', JSON.stringify(sombre)); localStorage.setItem('vrm_ebay_retrait_auto', 'true'); } catch (_) {} }, [NUMS, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const t = r.request().resourceType(); if (t === 'image') return r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); if (t === 'media' || t === 'font') return r.abort(); return r.continue(); });
  await pg.route('**/rest/v1/**', (route) => { const u = metaVersData(route.request().url()); const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(u, DETAILS));
    if (/id=eq\.harvest_u1_listings/.test(u)) return j([LISTINGS]);
    if (/id=like\.coffre\\?_/.test(u)) return j(COFFRE);
    // Les lignes eBay du banc, servies dans la FORME demandée (projection `alias:data->clé`, filtres `eq.` / `in.(…)` /
    // `like.`) : la lecture large du magasin (`d_items:data->items`, 30 nov.) comme les lectures projetées d'avant.
    const ids = Object.keys(LIGNES).filter((id) => { const m = /[?&]id=([^&]+)/.exec(u); if (!m) return false; const f = decodeURIComponent(m[1]);
      return f.startsWith('eq.') ? f.slice(3) === id : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(id) : f.startsWith('like.') ? new RegExp('^' + f.slice(5).replace(/[%*]/g, '.*') + '$').test(id) : false; });
    if (ids.length) {
      const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1]; const cols = sel ? decodeURIComponent(sel).split(',') : ['data'];
      return j(ids.map((id) => { const o = {}; for (const c of cols) { const [al, ex] = c.includes(':') ? c.split(':') : [c, c];
        if (ex === 'id') o[al] = id; else if (ex === 'owner') o[al] = null; else if (ex === 'data') o[al] = LIGNES[id];
        else { const k = ex.replace(/^data->>?/, ''); o[al] = LIGNES[id][k] === undefined ? null : LIGNES[id][k]; } } return o; }));
    }
    return j([]); });
  // La lecture groupée du démarrage (S4) : « tout raté » ⇒ 503 ⇒ le navigateur relit chaque groupe (le chemin d'avant).
  await pg.route('**/api/**', (r2) => /mode=demarrage/.test(r2.request().url()) ? r2.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }) : r2.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await pg.route('**/api/ebay**', (route) => { const req = route.request(); const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true });
    if (body.action === 'pubverify') return j({ ok: true, fees: '0.00', frais: { total: 0, parNom: { ListingFee: 0 } }, avertissements: [] });
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: '15687', suggeree: { categoryId: '15687', categoryName: 'T-shirts' } },
      categories: [{ categoryId: '15687', categoryName: 'T-shirts' }], conditions: [{ id: '1000', label: 'Neuf' }, { id: '3000', label: "D'occasion" }],
      // La forme de `lireAspects` (api/_lib/ebay-parametres.js) : obligatoire, conseillée, MULTI, liste entière.
      attributs: [
        { nom: 'Taille', requis: true, recommande: false, multi: false, mode: 'SELECTION_ONLY', longueurMax: 65, valeurs: ['XS', 'S', 'M', 'L', 'XL'], complete: true },
        { nom: 'Marque', requis: true, recommande: false, multi: false, mode: 'FREE_TEXT', longueurMax: 65, valeurs: [], complete: true },
        { nom: 'Couleur', requis: false, recommande: true, multi: false, mode: 'SELECTION_ONLY', longueurMax: 65, valeurs: ['Noir', 'Blanc', 'Gris'], complete: true },
        { nom: 'Département', requis: false, recommande: true, multi: false, mode: 'SELECTION_ONLY', longueurMax: 65, valeurs: ['Homme', 'Femme', 'Unisexe'], complete: true },
        { nom: 'Matière', requis: false, recommande: false, multi: true, mode: 'FREE_TEXT', longueurMax: 65, valeurs: [], complete: true },
      ], attributsObligatoires: ['Taille', 'Marque'] });
    return j({ ok: true }); });
  return { pg, errs };
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const LARGEURS = process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 1512];
  for (const largeur of LARGEURS) for (const sombre of [false, true]) {
    const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
    const { pg, errs } = await page(b, largeur, sombre);
    // ── 1. LE FORMULAIRE ──
    // (19 nov., Annonces natif) L'écran d'un SITE s'ouvre comme Julien : Annonces → filtre « eBay » → « ⋯ » → « Écran eBay ».
    await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-eg-ecran]', { timeout: 60000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const puce = await pg.$('[data-fp-site="ebay"]');
    const filtreTt = await pg.$('[data-tt-filtre="site"]');   // l'ordinateur : le tableau de travail, filtre « Site »
    if (filtreTt) { await filtreTt.click(); await pg.waitForTimeout(400); await pg.getByText('eBay', { exact: true }).last().click().catch(() => {}); }
    else if (puce) await puce.click();
    else { const f = await pg.$('[data-eg-filtre]'); if (f) { await f.click(); await pg.waitForTimeout(400); await pg.getByText('eBay', { exact: true }).last().click().catch(() => {}); } }
    await pg.waitForTimeout(600);
    const act = await pg.$('[data-eg-actions]'); if (act && !(await pg.$('[data-eg-ecran-site="ebay"]'))) { await act.click(); await pg.waitForTimeout(600); const av = await pg.$('[data-eg-avance]'); if (av) { await av.click(); await pg.waitForTimeout(600); } }
    const ecran = await pg.waitForSelector('[data-eg-ecran-site="ebay"]', { timeout: 8000 }).catch(() => null);
    if (ecran) await ecran.click();
    await pg.waitForSelector('[data-poster="ebay"]', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: path.join(SHOTS, `ecran-${nom}.png`) });
    // ── 2. LES RETRAITS VISIBLES (eBay → Annonces) ──
    const rv = await pg.waitForSelector('[data-ebay-retraits-visibles]', { timeout: 15000 }).catch(() => null);
    if (rv) { await rv.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(300); await rv.screenshot({ path: path.join(SHOTS, `retraits-${nom}.png`) }); }
    const t = rv ? await rv.innerText() : '';
    dit(!!rv && /N°37 retirée d'eBay ✓/.test(t) && /retirée app fermée/.test(t) && /N°52 : eBay n'a pas accepté la connexion/.test(t) && /Reconnecte eBay/.test(t), `${nom} · « retirée d'eBay ✓ » (serveur) et l'échec avec son geste`, t.replace(/\s+/g, ' ').slice(0, 200));
    const ouvrir = await pg.$('[data-poster="ebay"]');
    if (ouvrir) await ouvrir.click();
    await pg.waitForTimeout(500);
    const paire = await pg.$('text=N°401');
    if (paire) await paire.click();
    await pg.waitForSelector('[data-ebay-aspect="conseille"]', { timeout: 15000 }).catch(() => {});
    const requis = await pg.$$eval('[data-ebay-aspect="requis"] label', (l) => l.map((x) => x.textContent.trim()));
    const conseilles = await pg.$$eval('[data-ebay-aspect="conseille"] label', (l) => l.map((x) => x.textContent.trim()));
    dit(requis.length === 2 && conseilles.length === 2 && conseilles.every((x) => /conseillée/.test(x)) && !conseilles.some((x) => /Matière/.test(x)), `${nom} · T-shirts : 2 obligatoires (✳) + 2 conseillées visibles, « Matière » sous « Plus »`, JSON.stringify([requis, conseilles]));
    // Une valeur hors de la liste fermée : la phrase sous le champ, et « Vérifier » n'envoie rien.
    const tailleSel = await pg.$('[data-ebay-aspect="requis"]:has(label:text("Taille")) select');
    if (tailleSel) await tailleSel.selectOption('M');
    const couleur = await pg.$('[data-ebay-aspect="conseille"]:has(label:text("Couleur")) select');
    // Le menu ne propose que la liste d'eBay : on pose une valeur d'un ANCIEN brouillon (hors liste) par le champ lui-même.
    if (couleur) await couleur.evaluate((s) => { const o = document.createElement('option'); o.value = 'noir'; o.textContent = 'noir'; s.appendChild(o); s.value = 'noir'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(300);
    const pb = await pg.$('[data-ebay-aspect-probleme="horsListe"]');
    const pbT = pb ? await pb.innerText() : '';
    dit(!!pb && /eBay écrit « Noir »/.test(pbT), `${nom} · « noir » hors liste : la phrase sous le champ propose « Noir »`, pbT);
    const avant = envois.filter((x) => x.action === 'pubverify').length;
    const verif = pg.getByRole('button', { name: /^Vérifier/ }).first();
    if (await verif.count()) { await verif.click().catch(() => {}); await pg.waitForTimeout(600); }
    dit(envois.filter((x) => x.action === 'pubverify').length === avant, `${nom} · « Vérifier » avec une valeur hors liste : RIEN envoyé à eBay`);
    // §7 : une phrase courte visible (« Tu ne paies jamais le port. »), le détail sous « Pourquoi ? » — on l'ouvre, comme lui.
    const ete = await pg.$('details[data-pourquoi]:has([data-ebay-livraison-publication]) > summary');
    if (ete) { await ete.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await ete.click().catch(() => {}); }
    const liv = await pg.waitForSelector('[data-pourquoi-feuille] [data-ebay-livraison-publication]', { timeout: 8000 }).catch(() => null);
    const livT = liv ? await liv.innerText() : '';
    dit(!!liv && (await liv.isVisible()) && /L'acheteur paie le port à eBay/.test(livT) && !/gratuit/i.test(livT), `${nom} · livraison : l'acheteur paie le port à eBay, jamais « gratuit »`, livT);
    const visibleCourt = await pg.evaluate(() => { const d = [...document.querySelectorAll('.vrm-aide')].find((x) => /Tu ne paies jamais le port/.test(x.textContent)); return !!d; });
    dit(visibleCourt, `${nom} · la phrase courte « Tu ne paies jamais le port. » reste posée (hors repli)`);
    if (liv) { await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `livraison-${nom}.png`) }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); }
    const bloc = await pg.$('[data-ebay-aspect="requis"]');
    if (bloc) { await bloc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(200); }
    await pg.screenshot({ path: path.join(SHOTS, `formulaire-${nom}.png`), fullPage: false });
    dit(errs.length === 0, `${nom} · aucune erreur d'app`, errs.slice(0, 1).join(''));
    await pg.close();
  }
  console.log('\nCaptures : ' + SHOTS);
  console.log(ko ? `\n${ko} contrôle(s) non conforme(s).` : '\n✅ ebay-publication-complete : tout est vert.');
  await b.close(); srv.close();
  process.exit(ko ? 1 : 0);
})();
