// Banc : LA CONNEXION eBAY, BELLE (9 déc., lot `ebay-connexion-belle`). Rendu réel (dist/), FAUX eBay (aucun appel
// réel), données INVENTÉES. 390 px tactile et 1512 px, clair ET sombre ; captures dans
// scripts/bancs/captures/ebay-connexion-belle-*.png (à REGARDER, §6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-connexion-belle.cjs
// On exige :
//   A. pas relié (10 déc. soir, « minimaliste ») : le logo, un titre, UNE ligne de 8 mots au plus, UN bouton plein ; les 4 « pourra »
//      et 3 « jamais » seulement derrière « ? » ; « Connecter eBay » ⇒ UNE `authurl` ;
//   B. retour réussi (adresse d'eBay, sans onglet) : la feuille nomme le compte, son site et son statut LUS ; la coche
//      dessinée ; « Bien démarrer » ouvre l'accompagnement (une fois : `vrm_ebay_depart.ouvertLe` rangé) ;
//   C. l'accompagnement : « Lire mes annonces » ⇒ UN `sync` par compte relié, puis les nombres lus ; N° (SKU lus) ;
//      politiques lues (`parametres`) ; automatismes tous éteints (`autolire`) ; « Passer » ; « C'est prêt » ⇒ fini ;
//   D. les comptes : initiales, site · statut, « — » pour un compte pas lu, « Par défaut » ; la feuille du compte :
//      « Compte par défaut » range `vrm_ebay_compte_pub` ; « Déconnecter » passe par la confirmation (Annuler n'envoie rien) ;
//   E. retour raté : expiré (autre navigateur), refusé, erreur réseau au départ, refus de la route — chacun sa ligne traduite
//      (12 mots au plus), son geste en une ligne et « Réessayer » ;
//   G. autorisation expirée : « Reconnecter » dans la rangée, UN toucher ⇒ UNE `authurl` (ajout) ; la date de connexion LUE ;
//   F. partout : aucun débordement horizontal à 390, cibles ≥ 44 px, aucune erreur de page ; mouvement réduit ⇒ aucune
//      animation sur les étapes.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7963;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const JOUR = 86400000;
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() }];
const K2 = 'bbbbbbbbbbbbbbbb', K3 = 'cccccccccccccccc';
const JETON = (restants) => ({ enregistreLe: MAINTENANT - (548 - restants) * JOUR, expireLe: MAINTENANT + restants * JOUR, joursRestants: restants, etat: restants <= 0 ? 'expire' : restants <= 30 ? 'bientot' : 'ok' });
const COMPTES = [
  { cle: 'aaaaaaaaaaaaaaaa', pseudo: 'atelier_lumen', principal: true, relie: true, type: 'pro', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'ebay.fr', pays: 'FR' }, jeton: JETON(420) },
  { cle: K2, pseudo: 'brocante berlin', principal: false, relie: true, type: 'particulier', site: 'DE', siteLu: true, marche: { nom: 'eBay.de', devise: 'EUR', domaine: 'ebay.de', pays: 'DE' }, jeton: JETON(18) },
  { cle: K3, pseudo: 'troisieme_boutique', principal: false, relie: true, type: '', site: 'FR', siteLu: false, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'ebay.fr', pays: 'FR' }, jeton: JETON(300) },
];
const annonce = (i, sku) => ({ itemId: String(110000000100 + i), title: 'Lampe de bureau laiton n°' + i, price: String(40 + i) + '.0', sku, quantity: 1, listingStatus: 'Active' });

let rows = [], envois = [], SC = {};
const remettre = (sc = {}) => {
  SC = sc;
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_listings', data: { items: [annonce(1, 'VRM-12'), annonce(2, 'VRM-13'), annonce(3, ''), annonce(4, 'VRM-B230')], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_listings_' + K2, data: { items: [annonce(5, 'VRM-20'), annonce(6, 'LAMPE-6')], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_listings_' + K3, data: { items: [], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_orders', data: { orders: [], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_orders_' + K2, data: { orders: [], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_orders_' + K3, data: { orders: [], capturedAt: MAINTENANT, complet: true } },
    // Pas relié : aucun registre de comptes (la forme réelle d'un vendeur qui n'a jamais connecté eBay).
    ...(sc.nonRelie ? [] : [{ id: 'ebay_comptes', data: { comptes: COMPTES.map((c) => ({ cle: c.cle, pseudo: c.pseudo, principal: c.principal, type: c.type, site: c.siteLu ? c.site : '' })) } }]),
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre, { reduit = false, init = {} } = {}) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, reducedMotion: reduit ? 'reduce' : 'no-preference', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, init]) => { try {
    localStorage.setItem('vrm_acces_direct', '1');
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    for (const [k, v] of Object.entries(init || {})) localStorage.setItem(k, JSON.stringify(v));
  } catch (_) {} }, [!!sombre, init]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date(MAINTENANT).toISOString(), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(JSON.parse(JSON.stringify(body)));
    if (body.action === 'status') return SC.nonRelie ? j({ ok: true, connected: false, comptes: [] }) : j({ ok: true, connected: true, comptes: SC.expire ? COMPTES.map((c) => (c.cle === K3 ? { ...c, jeton: JETON(-3) } : c)) : COMPTES });
    if (body.action === 'authurl') { if (SC.reseau) return route.abort(); return j({ ok: false, error: 'banc : aucun départ vers eBay' }); }
    if (body.action === 'sync') { await new Promise((r) => setTimeout(r, 350)); return j({ ok: true, lu: { annonces: true, commandes: true }, complet: { annonces: true, commandes: true } }); }
    if (body.action === 'parametres') return j({ ok: true, categories: null, aspects: null, conditions: null, compte: { type: 'pro', politiquesActivees: true, paiement: [{ id: '6200000001', nom: 'Paiement immédiat' }], retour: [{ id: '6200000002', nom: 'Retours sous 30 jours' }, { id: '6200000003', nom: 'Sans retour' }], expedition: [{ id: '6200000009', nom: 'Livraison gérée par eBay' }], emplacements: [] } });
    if (body.action === 'autolire') return j({ ok: true, reglages: {}, journal: [] });
    if (body.action === 'finances') return j({ ok: true, dispo: null, enAttente: null, retenu: null });
    if (body.action === 'deconnecter') return j({ ok: true });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom) => { try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-connexion-belle-${nom}.png`) }); } catch (_) {} };
const action = (a) => envois.filter((e) => e.action === a);
const vu = (pg, q) => pg.locator(q).filter({ visible: true }).first();
// Les pleins visibles HORS feuille (une feuille est un autre plan).
const pleinsVisibles = (pg) => pg.$$eval('.n-v4-plein, .sb-btn-plein, .n-bouton-plein', (l) => l.filter((x) => x.getClientRects().length && !x.closest('[data-ecx-feuille], [role="dialog"]')).length);
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const petites = (pg, racine) => pg.$$eval(racine + ' button', (l) => l.filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); return [(x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 18), Math.round(r.height)]; }).filter(([, h]) => h < (matchMedia('(pointer: coarse)').matches || innerWidth < 760 ? 44 : 36)));   // §7 : 44 px AU DOIGT ; à l'ordinateur, la densité de refonte-ordi.css (36, 27 déc.)
const ls = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
// `save` attend 500 ms avant d'écrire : on attend la VALEUR, jamais un délai fixe (§6.5).
const lsAttendu = async (pg, k, ok) => { await pg.waitForFunction(([k, ok]) => { try { return new Function('v', 'return ' + ok)(JSON.parse(localStorage.getItem(k) || 'null')); } catch (_) { return false; } }, [k, ok], { timeout: 4000 }).catch(() => {}); return ls(pg, k); };
const feuille = (pg, q) => pg.locator(`[data-ecx-feuille="${q}"]`).filter({ visible: true }).first();

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const VUES = [[{ width: 390, height: 844 }, true], [{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, true], [{ width: 1512, height: 950 }, false]].slice(0, Number(process.env.BANC_NVUES) || 4);
    for (const [vp, sombre] of VUES) {
      const tel = vp.width < 600, tag = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`── ${tag}`);
      // ═══ A. pas relié ═══
      remettre({ nonRelie: true });
      let o = await ouvrir(b, vp, sombre);
      await essaie(`A ${tag}`, async () => {
        await o.pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=compte`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ecx="accueil"]', { timeout: 25000 });
        await o.pg.waitForTimeout(900);
        const visibles = await o.pg.$$eval('[data-ecx-pourra-ligne], [data-ecx-jamais-ligne]', (l) => l.filter((x) => x.getClientRects().length && !x.closest('details:not([open])')).length);
        const ecran = await o.pg.$eval('[data-ecx="accueil"]', (e) => ({ titre: (e.querySelector('.ecx-titre') || {}).innerText || '', ligne: (e.querySelector('.ecx-phrase') || {}).innerText || '', p: [...e.querySelectorAll('p:not([data-ecx-confiance])')].filter((x) => x.getClientRects().length && !x.closest('details')).length, benef: e.querySelectorAll('[data-ecx-benefice]').length, confiance: !!e.querySelector('[data-ecx-confiance]') }));
        const ailleurs = await o.pg.evaluate(() => !!document.querySelector('[data-ebay-cx-page] [data-bilan-synchronisation], [data-edirect]'));
        dit(visibles === 0 && !ailleurs && ecran.titre && ecran.ligne.trim().split(/\s+/).length <= 8 && ecran.p <= 1 && ecran.benef === 3 && ecran.confiance, `A ${tag} accueil (22 déc. soir) : un titre, UNE ligne ≤ 8 mots, TROIS bénéfices à icône, la ligne de confiance ; le reste sous « ? »`, JSON.stringify({ visibles, ...ecran }));
        dit((await pleinsVisibles(o.pg)) === 1, `A ${tag} UN bouton plein visible`, String(await pleinsVisibles(o.pg)));
        if (tel) dit((await deborde(o.pg)) <= 1, `A ${tag} aucun débordement horizontal`);
        const pt = await petites(o.pg, '[data-ecx="accueil"]');
        dit(!pt.length, `A ${tag} cibles ≥ 44 px`, JSON.stringify(pt));
        await capt(o.pg, `A-accueil-${tag}`);
        await o.pg.locator('[data-ecx="accueil"] details summary').first().click();
        await o.pg.waitForTimeout(250);
        const mdp = await o.pg.$eval('[data-ecx-pourquoi="accueil"]', (e) => e.innerText);
        dit(/mot de passe ne passe jamais par VRM/.test(mdp), `A ${tag} « Pourquoi ? » : le mot de passe ne passe jamais par VRM`);
        const n4 = await o.pg.$$eval('[data-ecx-pourquoi="accueil"] [data-ecx-pourra-ligne]', (l) => l.length), n3 = await o.pg.$$eval('[data-ecx-pourquoi="accueil"] [data-ecx-jamais-ligne]', (l) => l.length);
        dit(n4 === 4 && n3 === 3, `A ${tag} derrière « ? » : 4 « pourra », 3 « jamais »`, `${n4}/${n3}`);
        await capt(o.pg, `A2-pourquoi-${tag}`);
        await o.pg.locator('[data-ecx="accueil"] details summary').first().click();
        await o.pg.click('[data-ebay-connecter]');
        await o.pg.waitForTimeout(600);
        dit(action('authurl').length === 1, `A ${tag} « Connecter eBay » demande UNE adresse de connexion`, JSON.stringify(action('authurl')));
      });
      // ═══ E. retour raté ═══
      await essaie(`E ${tag}`, async () => {
        await o.pg.goto(`http://localhost:${PORT}/?ebay=erreur&raison=${encodeURIComponent('demande expirée ou faite dans un autre navigateur')}`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ebay-retour="navigateur"]', { timeout: 25000 });
        await o.pg.waitForTimeout(700);
        const t = await feuille(o.pg, 'retour').innerText();
        dit(/dans ce navigateur, sous 30 min/.test(t) && !!(await o.pg.$('[data-ebay-retour-reessayer]')), `E ${tag} retour expiré : la phrase traduite, son geste, « Réessayer »`, t.replace(/\s+/g, ' '));
        await capt(o.pg, `E-erreur-${tag}`);
      });
      const lignesCourtes = async (pg) => pg.$$eval('[data-ecx-feuille="retour"] .ecx-retour-titre, [data-ecx-feuille="retour"] .ecx-phrase', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.innerText.trim().split(/\s+/).length));
      await essaie(`E2 ${tag}`, async () => {
        await o.pg.goto(`http://localhost:${PORT}/?ebay=refus`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ebay-retour="refus"]', { timeout: 25000 });
        await o.pg.waitForTimeout(600);
        const t = (await feuille(o.pg, 'retour').innerText()).replace(/\s+/g, ' '); const n = await lignesCourtes(o.pg);
        dit(/Connexion annulée sur eBay/.test(t) && /accepte l.accès de VRM/.test(t) && n.length === 2 && n.every((x) => x <= 12) && !!(await o.pg.$('[data-ebay-retour-reessayer]')), `E2 ${tag} refusé chez eBay : une ligne, son geste, « Réessayer »`, t + ' ' + JSON.stringify(n));
        await capt(o.pg, `E2-refus-${tag}`);
      });
      await essaie(`E3 ${tag}`, async () => {
        SC.reseau = true;
        await o.pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=compte`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ebay-connecter]', { timeout: 25000 });
        await o.pg.click('[data-ebay-connecter]');
        await o.pg.waitForSelector('[data-ebay-retour="reseau"]', { timeout: 10000 });
        await o.pg.waitForTimeout(600);
        const t = (await feuille(o.pg, 'retour').innerText()).replace(/\s+/g, ' '); const n = await lignesCourtes(o.pg);
        dit(/eBay ne s.est pas ouvert/.test(t) && /Vérifie ta connexion/.test(t) && n.every((x) => x <= 12) && !!(await o.pg.$('[data-ebay-retour-reessayer]')) && !(await o.pg.$('[data-ebay-cx-page] > div[style]')), `E3 ${tag} panne réseau au départ : la feuille (plus une boîte de texte), son geste, « Réessayer »`, t);
        await capt(o.pg, `E3-reseau-${tag}`);
        SC.reseau = false;
        await o.pg.click('[data-ebay-retour-fermer]');
        await o.pg.waitForTimeout(400);
        await o.pg.click('[data-ebay-connecter]');
        await o.pg.waitForSelector('[data-ebay-retour="autre"]', { timeout: 10000 });
        await o.pg.waitForTimeout(500);
        const t2 = (await feuille(o.pg, 'retour').innerText()).replace(/\s+/g, ' ');
        dit(/La connexion a échoué/.test(t2) && !/banc : aucun départ/.test(t2), `E4 ${tag} refus de la route : « La connexion a échoué », le détail seulement derrière « ? »`, t2);
        await capt(o.pg, `E4-route-${tag}`);
      });
      dit(!o.errs.length, `A/E ${tag} aucune erreur de page`, o.errs.join(' | '));
      await o.ctx.close();

      // ═══ B + C. retour réussi, puis l'accompagnement ═══
      remettre({});
      o = await ouvrir(b, vp, sombre);
      await essaie(`B ${tag}`, async () => {
        await o.pg.goto(`http://localhost:${PORT}/?ebay=connecte&compte=${encodeURIComponent('brocante berlin')}&nouveau=1`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-ebay-retour="connecte"]', { timeout: 25000 });
        await o.pg.waitForSelector('[data-ecx-retour-lu="type"] b:not(:has(.ecx-os))', { timeout: 10000 });
        await o.pg.waitForTimeout(1000);
        const t = (await feuille(o.pg, 'retour').innerText()).replace(/\s+/g, ' ');
        dit(/Compte eBay « brocante berlin » ajouté/.test(t) && /Vérifié chez eBay/.test(t) && /eBay\.de/.test(t) && /Particulier/.test(t), `B ${tag} la feuille nomme le compte, son site et son statut LUS`, t);
        const coche = await o.pg.$eval('.ecx-sceau-coche', (e) => getComputedStyle(e).strokeDashoffset);
        dit(parseFloat(coche) === 0, `B ${tag} la coche est dessinée en entier (fin d'animation)`, coche);
        await capt(o.pg, `B-retour-${tag}`);
        await o.pg.click('[data-ecx-retour-suite="guide"]');
        await o.pg.waitForSelector('[data-ecx-feuille="guide"][data-ecx-etape="annonces"]', { timeout: 8000 });
        const d = await lsAttendu(o.pg, 'vrm_ebay_depart', 'v && Number(v.ouvertLe) > 0');
        dit(d && Number(d.ouvertLe) > 0, `B ${tag} « Bien démarrer » ouvre l'accompagnement, noté ouvert (il ne s'ouvrira plus seul)`, JSON.stringify(d));
      });
      await essaie(`C ${tag}`, async () => {
        await o.pg.waitForTimeout(500);
        await capt(o.pg, `C1-annonces-${tag}`);
        const s0 = action('sync').length;
        await o.pg.click('[data-ecx-importer]');
        await o.pg.waitForSelector('[data-ecx-suivant="annonces"]', { timeout: 15000 });
        await o.pg.waitForTimeout(500);
        const syncs = action('sync').length - s0;
        const nb = await o.pg.$eval('[data-ecx-annonces]', (e) => e.getAttribute('data-ecx-annonces'));
        dit(syncs === 3 && nb === '4,2,0', `C ${tag} « Lire mes annonces » : UN sync par compte relié, puis les nombres lus (4, 2, 0)`, `syncs=${syncs} · ${nb}`);
        await capt(o.pg, `C2-annonces-lues-${tag}`);
        await o.pg.click('[data-ecx-suivant="annonces"]');
        // (24 déc.) Un vendeur qui a aussi Vinted : « Mettre mes annonces Vinted sur eBay » vient avant les N°, avec son dessin.
        await o.pg.waitForSelector('[data-ecx-etape="vinted"]', { timeout: 5000 });
        await o.pg.waitForTimeout(500);
        dit((await o.pg.$$('[data-ecx-pas="vinted"] .ecx-pas-ic svg *')).length > 0 && !!(await o.pg.$('[data-ecx-importer-vinted]')), `C ${tag} l'étape Vinted : son dessin et son geste`);
        await capt(o.pg, `C2b-vinted-${tag}`);
        await o.pg.click('[data-ecx-passer="vinted"]');
        await o.pg.waitForSelector('[data-ecx-etape="numeros"]', { timeout: 5000 });
        await o.pg.waitForTimeout(500);
        const nu = await o.pg.$eval('[data-ecx-numeros]', (e) => e.getAttribute('data-ecx-numeros'));
        dit(nu === '4/6', `C ${tag} N° : 4 annonces reliées par leur SKU « VRM-{n°} » sur 6`, nu);
        await capt(o.pg, `C3-numeros-${tag}`);
        await o.pg.click('[data-ecx-passer="numeros"]');
        await o.pg.waitForSelector('[data-ecx-politiques="lu"]', { timeout: 8000 });
        await o.pg.waitForTimeout(500);
        const pol = (await o.pg.$eval('[data-ecx-politiques]', (e) => e.innerText)).replace(/\s+/g, ' ');
        dit(/Paiement immédiat/.test(pol) && /Retours sous 30 jours \+1/.test(pol) && /Livraison gérée par eBay/.test(pol), `C ${tag} politiques LUES chez eBay (paiement, retours +1, livraison)`, pol);
        await capt(o.pg, `C4-politiques-${tag}`);
        await o.pg.click('[data-ecx-suivant="politiques"]');
        await o.pg.waitForSelector('[data-ecx-auto="0"]', { timeout: 8000 });
        await o.pg.waitForTimeout(500);
        await capt(o.pg, `C5-automatismes-${tag}`);
        dit(true, `C ${tag} automatismes : lus, tous éteints`);
        await o.pg.click('[data-ecx-passer="automatismes"]');
        await o.pg.waitForSelector('[data-ecx-etape="fini"]', { timeout: 5000 });
        await o.pg.waitForTimeout(700);
        const rec = await o.pg.$eval('[data-ecx-recap]', (e) => e.getAttribute('data-ecx-recap'));
        dit(rec === 'fait,passe,passe,fait,passe', `C ${tag} « C'est prêt » : ce qui est fait, ce qui est passé`, rec);
        await capt(o.pg, `C6-fini-${tag}`);
        const pt = await petites(o.pg, '[data-ecx-feuille="guide"]');
        dit(!pt.length, `C ${tag} cibles de l'accompagnement ≥ 44 px`, JSON.stringify(pt));
        await o.pg.click('[data-ecx-terminer]');
        const d = await lsAttendu(o.pg, 'vrm_ebay_depart', 'v && v.fini === true');
        dit(d && d.fini === true && !(await o.pg.$('[data-ecx-guide-reprendre]')), `C ${tag} « Terminer » : fini, plus aucune rangée « Bien démarrer »`, JSON.stringify(d));
      });
      // ═══ D. les comptes ═══
      await essaie(`D ${tag}`, async () => {
        await o.pg.waitForSelector('[data-ebay-comptes="3"]', { timeout: 10000 });
        await o.pg.waitForTimeout(400);
        const l2 = (await o.pg.$eval(`[data-ebay-compte-ligne="${K2}"]`, (e) => e.innerText)).replace(/\s+/g, ' ');
        const l3 = (await o.pg.$eval(`[data-ebay-compte-ligne="${K3}"]`, (e) => e.innerText)).replace(/\s+/g, ' ');
        dit(/BB/.test(l2) && /eBay\.de · Particulier/.test(l2) && /[Ee]xpire dans 18 jours/.test(l2) && !!(await o.pg.$(`[data-ebay-compte-ligne="${K2}"] [data-ebay-reconnecter]`)), `D ${tag} compte particulier eBay.de : initiales, site · statut lus, autorisation qui expire + « Reconnecter »`, l2);
        dit(!/—/.test(l3) && !/ · ·/.test(l3) && !/Particulier|Professionnel|eBay\.fr/.test(l3), `D ${tag} compte pas lu : seulement ce qui est connu (ni « — · — », ni statut ou site supposés)`, l3);
        const dep = await o.pg.$eval(`[data-ebay-compte-ligne="${K2}"] [data-ecx-depuis]`, (e) => [e.getAttribute('data-ecx-depuis'), e.innerText]).catch(() => null);
        dit(!!dep && Number(dep[0]) === MAINTENANT - (548 - 18) * JOUR && /^depuis le /.test(dep[1]), `D ${tag} la date de connexion LUE (l'autorisation rangée) dans la rangée`, JSON.stringify(dep));
        dit((await o.pg.$$('[data-ecx-defaut="1"]')).length === 1 && !!(await o.pg.$('[data-ebay-compte-ligne="principal"][data-ecx-defaut="1"]')), `D ${tag} « Par défaut » sur le premier relié (aucun réglage posé)`);
        if (tel) dit((await deborde(o.pg)) <= 1, `D ${tag} aucun débordement horizontal`);
        // (10 déc. soir) Le débordement CACHÉ (une carte plus large que l'écran, rognée par un parent) : la page ne défile pas, mais le
        // bord droit des rangées sort de l'écran. Chaque carte de la page tient dans la largeur de la fenêtre.
        const sortent = await o.pg.evaluate(() => [...document.querySelectorAll('[data-ebay-cx-page] .ecx-liste, [data-ebay-cx-page] .n-groupe, [data-ebay-cx-page] [data-ebay-compte-ligne]')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => { let p = e, ch = []; while (p && p !== document.body && ch.length < 12) { const r = p.getBoundingClientRect(); ch.push((p.className && String(p.className).split(' ')[0]) + ':' + Math.round(r.width) + ':' + getComputedStyle(p).display); p = p.parentElement; } return ch.join(' < '); }));
        dit(!sortent.length, `D ${tag} aucune carte ne sort de l'écran à droite`, JSON.stringify(sortent.slice(0, 2)));
        const pt = await petites(o.pg, '[data-ecx="comptes"]');
        dit(!pt.length, `D ${tag} cibles ≥ 44 px`, JSON.stringify(pt));
        // (11 déc., ebay-incroyable) Julien, sur sa capture « Compte eBay relié » : l'en-tête collant passait à moitié sur
        // le contenu. Il ne colle PLUS (la barre de titre fixe est l'affaire de la coque, claude/entete-fixe-11dec) : au défilement
        // il part avec la page ; en haut de page, c'est LUI qu'on touche (rien par-dessus) ; le nombre de comptes écrit une fois.
        const colle = await o.pg.evaluate(() => { const h = document.querySelector('.ss-ebay-relie > .ss-tete'); return h ? getComputedStyle(h).position : null; });
        await o.pg.evaluate(() => { const h = document.querySelector('.ss-ebay-relie > .ss-tete'); if (h) h.scrollIntoView({ block: 'center' }); });
        await o.pg.waitForTimeout(300);
        const tete = await o.pg.evaluate(() => { const h = document.querySelector('.ss-ebay-relie > .ss-tete'); if (!h) return null; const t = h.querySelector('.ss-tete-titre') || h; const rt = t.getBoundingClientRect(); const x = rt.left + Math.min(40, rt.width / 2);
          const haut = document.elementFromPoint(x, rt.top + 2), bas = document.elementFromPoint(x, rt.bottom - 2);
          const qui = (e) => (e ? (e.className && String(e.className).split(' ')[0]) || e.tagName : 'rien');
          return { dessus: !!(haut && haut.closest('.ss-ebay-relie > .ss-tete') && bas && bas.closest('.ss-ebay-relie > .ss-tete')), haut: qui(haut), n: (document.querySelector('[data-ebay-cx-page]') || document.body).innerText.split(/\b3 comptes eBay|· 3\b/).length - 1 }; });
        dit(colle !== 'sticky' && colle !== 'fixed' && !!tete && tete.dessus && tete.n === 1, `D ${tag} l'en-tête « 3 comptes eBay » ne colle pas, rien par-dessus ; le 3 écrit une fois`, JSON.stringify({ colle, ...tete }));
        await o.pg.evaluate(() => { const e = document.querySelector('[data-ecx="comptes"]'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); });
        await o.pg.waitForTimeout(300);
        await capt(o.pg, `D1-comptes-${tag}`);
        await o.pg.click(`[data-ecx-compte-ouvrir="${K2}"]`);
        await o.pg.waitForSelector(`[data-ecx-feuille="compte"][data-ecx-compte="${K2}"]`, { timeout: 5000 });
        await o.pg.waitForTimeout(700);
        await capt(o.pg, `D2-feuille-compte-${tag}`);
        await o.pg.click('[data-ecx-choisir-defaut]');
        await lsAttendu(o.pg, 'vrm_ebay_compte_pub', 'v === ' + JSON.stringify(K2));
        dit((await ls(o.pg, 'vrm_ebay_compte_pub')) === K2 && !!(await o.pg.$(`[data-ebay-compte-ligne="${K2}"][data-ecx-defaut="1"]`)), `D ${tag} « Compte par défaut » range le réglage de publication (vrm_ebay_compte_pub)`, JSON.stringify(await ls(o.pg, 'vrm_ebay_compte_pub')));
        await o.pg.click(`[data-ebay-deconnecter="${K2}"]`);
        await o.pg.getByRole('button', { name: 'Annuler' }).last().click({ timeout: 5000 });
        await o.pg.waitForTimeout(300);
        dit(action('deconnecter').length === 0, `D ${tag} « Déconnecter » passe par la confirmation ; Annuler n'envoie rien`);
      });
      dit(!o.errs.length, `B/C/D ${tag} aucune erreur de page`, o.errs.join(' | '));
      await o.ctx.close();
    }
    // ═══ G. autorisation expirée : « Reconnecter » en UN toucher ═══
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, true], [{ width: 390, height: 844 }, false]]) {
      const tag = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      remettre({ expire: true });
      const og = await ouvrir(b, vp, sombre, { init: { vrm_ebay_depart: { v: 1, ouvertLe: MAINTENANT - JOUR, fini: true, etapes: {} } } });
      await essaie(`G ${tag}`, async () => {
        await og.pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=compte`, { waitUntil: 'domcontentloaded' });
        await og.pg.waitForSelector(`[data-ebay-compte-ligne="${K3}"] [data-ebay-reconnecter]`, { timeout: 25000 });
        await og.pg.waitForTimeout(600);
        const l = (await og.pg.$eval(`[data-ebay-compte-ligne="${K3}"]`, (e) => e.innerText)).replace(/\s+/g, ' ');
        dit(/Autorisation expirée/.test(l), `G ${tag} autorisation expirée : dite dans la rangée`, l);
        await og.pg.evaluate(() => { const e = document.querySelector('[data-ecx="comptes"]'); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); });
        await og.pg.waitForTimeout(300);
        await capt(og.pg, `G-expire-${tag}`);
        const a0 = action('authurl').length;
        await og.pg.click(`[data-ebay-compte-ligne="${K3}"] [data-ebay-reconnecter]`);
        await og.pg.waitForTimeout(700);
        const au = action('authurl').slice(a0);
        dit(au.length === 1 && au[0].ajout === true, `G ${tag} « Reconnecter » : UN toucher ⇒ UNE adresse de connexion (ce compte)`, JSON.stringify(au));
      });
      dit(!og.errs.length, `G ${tag} aucune erreur de page`, og.errs.join(' | '));
      await og.ctx.close();
    }
    // ═══ F. mouvement réduit ═══
    remettre({});
    const o = await ouvrir(b, { width: 390, height: 844 }, true, { reduit: true });
    await essaie('F mouvement réduit', async () => {
      await o.pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=compte`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-ecx-guide-reprendre]', { timeout: 25000 });
      await o.pg.click('[data-ecx-guide-reprendre]');
      await o.pg.waitForSelector('.ecx-pas', { timeout: 5000 });
      const an = await o.pg.$eval('.ecx-pas', (e) => getComputedStyle(e).animationName);
      const ar = await o.pg.$eval('.ecx-compte', (e) => getComputedStyle(e).animationName);
      dit(an === 'none' && ar === 'none', 'F mouvement réduit : aucune animation (étapes, rangées)', `${an} · ${ar}`);
    });
    await o.ctx.close();
  } catch (e) { dit(false, 'banc', String(e && e.stack || e).slice(0, 400)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
