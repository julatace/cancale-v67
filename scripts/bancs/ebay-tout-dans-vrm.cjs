// Banc : eBay « RIEN À FAIRE SUR eBay » (11 déc., lot ebay-tout-dans-vrm) — données INVENTÉES.
// Rend l'onglet eBay à 390 et 1512 px, en clair et en sombre, et juge ce qui PART vers `/api/ebay` :
//   · « Objet non reçu » : la réclamation s'affiche (montant, suivi de la commande) ; « Annuler » dans la
//     confirmation n'envoie RIEN ; « Envoyer le suivi » part confirmé avec le suivi VU ; la ligne dit
//     « envoyé, pas encore vu » quand la route n'a pas relu, « reçu par eBay » quand elle a relu ;
//   · la réclamation sans suivi ne propose pas d'envoyer un suivi (aucun champ à taper) ;
//   · « Article reçu » sur un retour accepté, confirmé ;
//   · « Annuler la commande » : vérifiée d'abord, motif choisi, le total dit, confirmation irréversible ;
//   · règles d'expédition (Réglages → eBay → Réglages de vente) : lues, la feuille d'une règle ; sur le compte du
//     propriétaire aucun « offrir le port » (§2.8) ; « Enregistrer » part confirmé avec la règle VUE et SES changements ;
//   · aucun débordement, aucune erreur de page, cibles ≥ 44 px.
//        BANC_PORT=6803 BANC_CAPTURES=dossier node scripts/bancs/ebay-tout-dans-vrm.cjs
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 6803;
const CAPT = process.env.BANC_CAPTURES || '';
const auj = new Date();
const CA = '12-77777-88888';
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const COMMANDE = { orderId: CA, legacyOrderId: CA, creationDate: new Date(Date.now() - 86400000).toISOString(), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  buyer: { username: 'acheteur_c' }, pricingSummary: { total: { value: '98.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '98.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '12.60', currency: 'EUR' },
  lineItems: [{ lineItemId: 'L1', title: 'Nike Air Max 90 blanche', sku: 'VRM-12', legacyItemId: '3001', quantity: 1, lineItemCost: { value: '98.00', currency: 'EUR' } }] };
const rows = [
  { id: 'main', data: {} },
  { id: 'ebay_comptes', data: { comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'vendeur_fr', principal: true }] } },
  { id: 'ebay_listings', data: { items: [{ itemId: '3001', title: 'Nike Air Max 90 blanche', price: '98.0' }], capturedAt: Date.now() } },
  { id: 'ebay_orders', data: { orders: [COMMANDE], capturedAt: Date.now() } },
];
const RETOUR_ACCEPTE = { returnId: '5000777', orderId: '12-11111-22222', acheteur: 'acheteur_a', etat: 'ITEM_SHIPPED', itemId: '3002', titre: 'Asics Gel 1130 argent', motif: 'DOES_NOT_FIT', commentaire: '', remboursementPrevu: null, rembourse: null };
const RECLAMATIONS = [
  { sorte: 'reclamation', id: '5100000001', orderId: '12-11111-22222', itemId: '3002', etat: 'WAITING_SELLER_RESPONSE', ouvert: true, limite: '2026-12-14T10:00:00.000Z', montant: { value: '98.00', currency: 'EUR' }, suivi: { transporteur: 'COLISSIMO', numero: '6A12345678901' } },
  { sorte: 'reclamation', id: '5100000002', orderId: '12-33333-44444', itemId: '3003', etat: 'WAITING_SELLER_RESPONSE', ouvert: true, limite: null, montant: { value: '50.00', currency: 'EUR' }, suivi: 'aucun' },
];
const svc = (code, prix) => ({ code, nom: code.replace(/^FR_/, '').replace(/([a-z])([A-Z])/g, '$1 $2'), international: false, prixC: prix, offert: false, relais: /PointRetrait/.test(code) });
const REGLES = [
  { id: '6100000001', nom: 'Colissimo', delai: 2, services: [svc('FR_ColissimoLabelPointRetrait', 550), svc('FR_Colissimo', 790)], international: false, relais: true, portOffert: false, calcule: false, retraitMain: false },
  { id: '6100000002', nom: 'Mondial Relay — point relais seulement', delai: 3, services: [svc('FR_MondialRelay', 450)], international: false, relais: false, portOffert: false, calcule: false, retraitMain: false },
];
let envois = [], recus = [], ko = 0, relu = false;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 160)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', colorScheme: sombre ? 'dark' : 'light', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? '1' : '0'); localStorage.setItem('vrm_apparence', s ? 'sombre' : 'clair'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString() });
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    const a = body.action;
    recus.push(body);
    if (a === 'expeditionlire') return j({ ok: true, regles: REGLES, offertPermis: false });
    if (a === 'ventelire') return j({ ok: true, international: { etat: 'absent', site: 'EBAY_FR', verifieLe: '2026-12-09' }, exigences: { pays: false, impayes: { actif: false, nombre: null, periode: null } }, retours: { politiquesActives: true, politiques: [] }, annonces: [], nAnnonces: 0, enEuros: true, planchers: 'ok' });
    if (['reclamationsuivi', 'reclamationrembourser', 'retourrecu', 'annulervendeur', 'expeditionmodifier', 'expeditioncreer'].includes(a)) { envois.push(body); return j({ ok: true, fait: relu, envoye: true }); }
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'vendeur_fr', principal: true, relie: true }] });
    if (a === 'retours') return j({ ok: true, retours: [RETOUR_ACCEPTE] });
    if (a === 'annulations') return j({ ok: true, annulations: [] });
    if (a === 'reclamations') return j({ ok: true, reclamations: RECLAMATIONS });
    if (a === 'commande') return j({ ok: true, order: COMMANDE, fulfillments: [] });
    if (a === 'annulerverif') return j({ ok: true, annulable: true, raison: '', total: { value: '98.00', currency: 'EUR' }, motifs: ['OUT_OF_STOCK_OR_CANNOT_FULFILL', 'BUYER_ASKED_CANCEL', 'ADDRESS_ISSUES'] });
    if (a === 'agent') return j({ ok: false, reason: 'agent-arrete', error: 'L\'agent eBay est arrêté.' }, 410);
    if (a === 'taches') return j({ ok: true, tasks: [] });
    if (a === 'evaluations') return j({ ok: true, evaluations: [] });
    if (a === 'offreinfo') return j({ ok: true, eligibles: [], complet: true });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const feuille = (pg) => pg.locator('div[style*="z-index: 2000"]');
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const petits = (pg, sel) => pg.$$eval(sel, (l) => l.filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 43.5).length);
const SEUL = process.env.BANC_SEUL || '';
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const sombre of [false, true]) {
      const nom = `${vp.width}-${sombre ? 'sombre' : 'clair'}`;
      if (SEUL && !SEUL.split(',').includes(nom)) continue;
      console.log(`── ${nom}`);
      envois = []; recus = []; relu = false;
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie(nom + ' : objet non reçu', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=agent`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-etv-reclamation="5100000001"]', { timeout: 15000 });
        const n = await pg.$eval('[data-etv-reclamations]', (e) => e.getAttribute('data-etv-reclamations'));
        dit(n === '2', nom + ' : les 2 réclamations ouvertes s’affichent', n);
        const t1 = await pg.$eval('[data-etv-reclamation="5100000001"]', (e) => e.innerText.replace(/\s+/g, ' '));
        dit(/98,00\s*€/.test(t1) && /6A12345678901/.test(t1), nom + ' : la réclamation dit le montant et le suivi de la commande', t1.slice(0, 160));
        const sansSuivi = await pg.$eval('[data-etv-reclamation="5100000002"]', (e) => [!!e.querySelector('[data-etv-geste="suivi"]'), !!e.querySelector('input'), e.innerText.replace(/\s+/g, ' ')]);
        dit(!sansSuivi[0] && !sansSuivi[1] && /Aucun suivi/.test(sansSuivi[2]), nom + ' : sans suivi sur la commande ⇒ pas de bouton, aucun champ à taper, dit', sansSuivi[2].slice(0, 120));
        const page = await pg.$eval('[data-tache-section="agent"]', (e) => e.innerText);
        dit(!/\b[A-Z]{3,}_[A-Z_]{3,}\b/.test(page), nom + ' : aucun code brut d’eBay à l’écran (ITEM_SHIPPED…)', (page.match(/\b[A-Z]{3,}_[A-Z_]{3,}\b/) || [''])[0]);
        dit(!/Comment faire/.test(page) && !/Réponds d’ici/.test(page) && !/Retours et annulations/.test(page), nom + ' : ni « Comment faire ? », ni phrase de pied, ni titre répété');
        dit((await pg.$$('[data-tache-tete="ventes"] [data-aide-ouvrir]')).length === 0, nom + ' : pas de « ? » seul au-dessus des onglets');
        const g = await pg.$eval('[data-ebay-retour="5000777"]', (e) => [...e.querySelectorAll('[data-geste="retour-controler"], [data-etv-geste="recu"]')].map((b) => b.getAttribute('data-geste') || b.getAttribute('data-etv-geste')).join(','));
        dit(g === 'recu,retour-controler', nom + ' : le retour : « Article reçu » d’abord, « Contrôler à l’arrivée » ensuite', g);
        if (CAPT) { await pg.locator('[data-etv-reclamations]').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(CAPT, `ebay-tout-reclamations-${nom}.png`) }); }
        await pg.click('[data-etv-reclamation="5100000001"] [data-etv-geste="suivi"]');
        await feuille(pg).getByRole('button', { name: 'Envoyer le suivi' }).waitFor({ timeout: 5000 });
        await feuille(pg).getByRole('button', { name: 'Annuler' }).click(); await pg.waitForTimeout(400);
        dit(envois.length === 0, nom + ' : « Annuler » dans la confirmation : rien n’est envoyé');
        await pg.click('[data-etv-reclamation="5100000001"] [data-etv-geste="suivi"]');
        await feuille(pg).getByRole('button', { name: 'Envoyer le suivi' }).click({ timeout: 5000 }); await pg.waitForTimeout(700);
        const e1 = envois[0] || {};
        dit(e1.action === 'reclamationsuivi' && e1.inquiryId === '5100000001' && e1.numeroVu === '6A12345678901' && e1.confirme === true && !('suivi' in e1), nom + ' : le suivi VU part, confirmé, jamais un suivi tapé', JSON.stringify(e1));
        const dit1 = await pg.$eval('[data-etv-reclamation="5100000001"]', (e) => [e.getAttribute('data-etv-issue'), e.innerText.replace(/\s+/g, ' ')]);
        dit(dit1[0] === 'envoye' && /pas encore vu/.test(dit1[1]), nom + ' : pas relu chez eBay ⇒ « envoyé, pas encore vu », jamais « fait »', dit1.join(' | ').slice(0, 160));
        relu = true;
        await pg.click('[data-etv-reclamation="5100000002"] [data-etv-geste="rembourser"]');
        const fb = feuille(pg); await fb.getByRole('button', { name: /^Rembourser 50,00/ }).waitFor({ timeout: 5000 });
        dit(/Irréversible/.test(await fb.innerText()), nom + ' : la confirmation du remboursement dit qu’il est irréversible');
        await fb.getByRole('button', { name: /^Rembourser 50,00/ }).click(); await pg.waitForTimeout(700);
        const e2 = envois[envois.length - 1] || {};
        dit(e2.action === 'reclamationrembourser' && e2.montantVu === '50.00' && e2.devise === 'EUR' && e2.confirme === true, nom + ' : rembourser : le montant VU part', JSON.stringify(e2));
        dit(/Remboursé, vu chez eBay/.test(await pg.$eval('[data-etv-reclamation="5100000002"]', (e) => e.innerText)), nom + ' : relu ⇒ « Remboursé, vu chez eBay »');
      });
      await essaie(nom + ' : retour reçu', async () => {
        relu = true;
        await pg.waitForSelector('[data-etv-retour="5000777"]', { timeout: 8000 });
        await pg.click('[data-etv-retour="5000777"]');
        await feuille(pg).getByRole('button', { name: 'Oui, il est arrivé' }).click({ timeout: 5000 }); await pg.waitForTimeout(600);
        const e = envois[envois.length - 1] || {};
        dit(e.action === 'retourrecu' && e.returnId === '5000777' && e.confirme === true, nom + ' : « Article reçu » part confirmé', JSON.stringify(e));
        dit(/Réception vue chez eBay/.test(await pg.$eval('[data-ebay-retour="5000777"]', (x) => x.innerText)), nom + ' : la ligne dit « Réception vue chez eBay »');
      });
      dit((await petits(pg, '[data-etv-geste]')) === 0, nom + ' : chaque geste fait au moins 44 px');
      await essaie(nom + ' : annuler la commande', async () => {
        relu = true;
        // La vente eBay à envoyer, ouverte dans Ventes (v4) : « Annuler la commande » est dans SA fiche.
        await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector(`[data-vn-rang="e:principal:${CA}"]`, { timeout: 30000 });
        await pg.locator(`[data-vn-rang="e:principal:${CA}"]`).filter({ visible: true }).first().click();
        // Fiche v4 : un geste rare et irréversible vit sous « ⋯ » (la feuille « plus »).
        await pg.waitForTimeout(800);
        const plus = pg.locator('[data-vn-v4-plus-fiche]').filter({ visible: true });
        if (await plus.count()) await plus.first().click();
        await pg.waitForSelector(`[data-etv-annuler="${CA}"] [data-etv-ann-ouvrir]`, { timeout: 15000 });
        await pg.click(`[data-etv-annuler="${CA}"] [data-etv-ann-ouvrir]`);
        await pg.waitForSelector('[data-etv-motif="BUYER_ASKED_CANCEL"]', { timeout: 8000 });
        dit(recus.some((x) => x.action === 'annulerverif' && x.orderId === CA) && !envois.some((x) => x.action === 'annulervendeur'), nom + ' : la vérification part d’abord, rien n’est annulé');
        const dis = await pg.$eval('[data-etv-geste="annuler"]', (x) => x.disabled || x.getAttribute('aria-disabled') === 'true');
        dit(dis, nom + ' : sans motif choisi, « Annuler » est éteint');
        await pg.click('[data-etv-motif="BUYER_ASKED_CANCEL"]');
        if (CAPT) { await pg.locator(`[data-etv-annuler="${CA}"]`).scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(CAPT, `ebay-tout-annuler-${nom}.png`) }); }
        await pg.click('[data-etv-geste="annuler"]');
        const fb = feuille(pg); await fb.getByRole('button', { name: 'Annuler la commande' }).waitFor({ timeout: 5000 });
        dit(/98,00\s*€/.test(await fb.innerText()), nom + ' : la confirmation dit le montant remboursé');
        await fb.getByRole('button', { name: 'Annuler la commande' }).click(); await pg.waitForTimeout(700);
        const e = envois[envois.length - 1] || {};
        dit(e.action === 'annulervendeur' && e.orderId === CA && e.motif === 'BUYER_ASKED_CANCEL' && e.totalVu === '98.00' && e.confirme === true, nom + ' : l’annulation part confirmée, avec le motif et le total VUS', JSON.stringify(e));
      });
      dit((await deborde(pg)) <= 1, nom + ' : aucun débordement horizontal');
      await essaie(nom + ' : règles d’expédition', async () => {
        relu = true;
        await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
        await pg.waitForTimeout(2500);
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-vente')));
        await pg.waitForSelector('[data-eexp="2"]', { timeout: 30000 });
        const t = await pg.$eval('[data-eexp-regle="6100000001"]', (e) => e.innerText.replace(/\s+/g, ' '));
        dit(/Livraison · Colissimo/.test(t) && /Colissimo point relais 5,50\s*€/.test(t) && /Colissimo à domicile 7,90\s*€/.test(t) && /2 j/.test(t) && !/Label|FR_/.test(t),
          nom + ' : la liste dit chaque livraison en clair (« Colissimo point relais 5,50 € »), jamais le libellé brut', t.slice(0, 160));
        if (CAPT) { await pg.locator('[data-eexp]').scrollIntoViewIfNeeded(); await pg.screenshot({ path: path.join(CAPT, `ebay-tout-expedition-${nom}.png`) }); }
        await pg.click('[data-eexp-regle="6100000001"]');
        await pg.waitForSelector('[data-eexp-feuille="6100000001"] [data-eexp-jours="2"]', { timeout: 8000 });
        const f = await pg.$eval('[data-eexp-feuille="6100000001"]', (e) => e.innerText.replace(/\s+/g, ' '));
        dit(/Livraison · Colissimo/.test(f) && /Colissimo point relais/.test(f) && /6,20|5,50\s*€/.test(f) && !/Label|Nouvelle règle|Créer la copie|Nom de la copie/.test(f), nom + ' : la feuille : titre vu par l’acheteur, modes en clair, plus de bloc « copie »', f.slice(0, 200));
        const eteint = await pg.$eval('[data-eexp-enregistrer]', (e) => e.getAttribute('data-eexp-enregistrer') === '0' && (e.disabled || e.getAttribute('aria-disabled') === 'true') && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor));
        dit(eteint, nom + ' : « Enregistrer » éteint tant que rien n’a changé, et il SE LIT éteint (contour, pas d’aplat)');
        await pg.waitForTimeout(700);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `ebay-tout-expedition-feuille-${nom}.png`) });
        await pg.click('[data-eexp-service="D:FR_ColissimoLabelPointRetrait"]');
        await pg.waitForSelector('[data-eexp-prix="D:FR_ColissimoLabelPointRetrait"]', { timeout: 8000 });
        dit((await pg.$$('[data-eexp-offrir]')).length === 0, nom + ' : compte du propriétaire ⇒ aucun « Offrir le port » (§2.8)');
        await pg.fill('[data-eexp-prix="D:FR_ColissimoLabelPointRetrait"]', '6,20');
        const cadre = await pg.$eval('[data-eexp-prix="D:FR_ColissimoLabelPointRetrait"]', (x) => { const c = getComputedStyle(x); return [(c.outlineStyle === 'none' || parseFloat(c.outlineWidth) === 0) && !/inset 0px 0px 0px [1-9]/.test(c.boxShadow), ['Top', 'Right', 'Left'].every((k) => parseFloat(c['border' + k + 'Width']) === 0 || c['border' + k + 'Color'] === 'rgba(0, 0, 0, 0)'), c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.borderTopWidth + ' ' + c.borderTopColor + ' ' + c.boxShadow]; });
        dit(cadre[0] && cadre[1], nom + ' : le prix posé sur la rangée, sans cadre flottant (un trait dessous)', cadre[2]);
        await pg.waitForTimeout(700);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `ebay-tout-expedition-prix-${nom}.png`) });
        await pg.click('[data-eexp-prix-ok]'); await pg.waitForTimeout(500);
        const r1 = await pg.$eval('[data-eexp-service="D:FR_ColissimoLabelPointRetrait"]', (e) => e.innerText.replace(/\s+/g, ' '));
        dit(/6,20\s*€/.test(r1) && (await pg.getAttribute('[data-eexp-enregistrer]', 'data-eexp-enregistrer')) === '1', nom + ' : le nouveau prix s’affiche, « Enregistrer » s’allume', r1);
        await pg.click('[data-eexp-enregistrer]');
        const fb = feuille(pg); await fb.getByRole('button', { name: 'Enregistrer' }).waitFor({ timeout: 5000 });
        await fb.getByRole('button', { name: 'Annuler' }).click(); await pg.waitForTimeout(400);
        dit(!envois.some((x) => /^expedition/.test(x.action)), nom + ' : « Annuler » dans la confirmation ⇒ rien n’est envoyé');
        await pg.click('[data-eexp-enregistrer]');
        await feuille(pg).getByRole('button', { name: 'Enregistrer' }).click({ timeout: 5000 }); await pg.waitForTimeout(800);
        const e = envois.filter((x) => x.action === 'expeditionmodifier').pop() || {};
        const ch = e.changements || {};
        dit(e.politiqueId === '6100000001' && e.confirme === true && ch.prix && ch.prix['D:FR_ColissimoLabelPointRetrait'] === 620 && Object.keys(ch.prix).length === 1 && ch.delai == null && ch.nom == null && !Object.keys(ch.offert || {}).length && e.avantVu && e.avantVu.nom === 'Colissimo' && !e.offertConfirme,
          nom + ' : « Enregistrer » part confirmé : la livraison VUE, SON prix seulement, jamais « offert »', JSON.stringify(e).slice(0, 220));
        dit(/vu chez eBay/.test(await pg.evaluate(() => document.body.innerText)), nom + ' : relue ⇒ « Enregistré, vu chez eBay »');
        // « + Nouvelle » : un geste à part, le nom en clair au-dessus du champ, la livraison de départ choisie.
        await pg.waitForSelector('[data-eexp="2"]', { timeout: 10000 });
        await pg.click('[data-eexp-nouvelle]');
        await pg.waitForSelector('[data-eexp-copie-nom]', { timeout: 8000 });
        const w = await pg.$eval('[data-eexp-copie-nom]', (x) => [x.getBoundingClientRect().width, x.closest('.n-feuille, [data-eexp-nouvelle-feuille]').getBoundingClientRect().width]);
        dit(w[0] >= w[1] - 72, nom + ' : le champ du nom prend toute la largeur de son groupe (marges de la feuille comprises) (libellé au-dessus)', w.join(' / '));
        await pg.fill('[data-eexp-copie-nom]', 'Point relais seulement');
        await pg.click('[data-eexp-depuis="6100000002"]');
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `ebay-tout-expedition-nouvelle-${nom}.png`) });
        await pg.click('[data-eexp-creer]');
        await feuille(pg).getByRole('button', { name: 'Créer' }).click({ timeout: 5000 }); await pg.waitForTimeout(800);
        const c = envois.filter((x) => x.action === 'expeditioncreer').pop() || {};
        dit(c.depuisId === '6100000002' && c.changements && c.changements.nom === 'Point relais seulement' && c.confirme === true && !c.offertConfirme, nom + ' : « Créer » part confirmé : SON nom, la livraison de départ choisie', JSON.stringify(c).slice(0, 200));
      });
      dit(errs.length === 0, nom + ' : aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ eBay tout dans VRM : ${ko} rouge(s)` : '\n✅ eBay tout dans VRM : réclamations, retour reçu, annulation, règles d’expédition — chaque geste confirmé');
  process.exit(ko ? 1 : 0);
})();
