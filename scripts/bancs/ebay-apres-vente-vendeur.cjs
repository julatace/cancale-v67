// Banc (1er janv. 2027) : LE VENDEUR eBAY INVENTÉ, APRÈS LA VENTE, dans la vraie app (dist/), horloge au 10 février 2027, à 390 et 1512 px :
// les colis à poster, les retours, les litiges, la TVA sur marge. Commandes inventées (scripts/_vendeur-ebay-invente.cjs), totaux comptés à la main :
//   TVA sur marge, décembre 2026 : n°1 100 − 40 = 60 ⇒ 10,00 ; n°6 (remise de 20, vendue 80) 80 − 50 = 30 ⇒ 5,00 ; n°2 100 − 120 : à perte ⇒ 0.
//   Dû : 15,00 € (et jamais 18,33 : ce serait le prix d'avant la remise), « au moins » tant que les autres n'ont pas leur prix d'achat.
//   Retours : l'un est REVENU chez lui (ITEM_DELIVERED) ⇒ « arrivé », pas compté en route ; l'autre est en route.
//   BANC_PORT=6353 SHOTS=<dossier> node scripts/bancs/ebay-apres-vente-vendeur.cjs
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const { JEU, cmd } = require('../_vendeur-ebay-invente.cjs');
const PORT = Number(process.env.BANC_PORT) || 6353, SHOTS = process.env.SHOTS || '', MAINTENANT = '2027-02-10T10:00:00+01:00', ACCOUNTS = [];
const argent = (v) => ({ value: String(v), currency: 'EUR' });
// Chaque article a SON annonce et SON N° (le SKU) : 1 ⇒ VRM-41, 2 ⇒ VRM-42, 6 ⇒ VRM-46.
const NUMS = { 1: ['41', '40'], 2: ['42', '120'], 6: ['46', '50'], 21: ['61', '30'], 22: ['62', '35'] };
const nDe = (o) => Number(o.orderId.slice(12));
const relier = (o) => { const n = nDe(o), l = o.lineItems[0]; l.lineItemId = 'L' + n; l.legacyItemId = '3300000' + String(n).padStart(3, '0'); if (NUMS[n]) l.sku = 'VRM-' + NUMS[n][0]; o.buyer = { username: 'acheteur_' + n }; return o; };
const aPoster = (n, limite, x = {}) => { const o = cmd(n, '2027-02-09T09:00:00Z', 100, { plus: { orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }], ...x } }); o.lineItems[0].lineItemFulfillmentInstructions = { shipByDate: limite }; return o; };
const COMMANDES = [...JEU(), aPoster(21, '2027-02-09T22:59:59Z'), aPoster(22, '2027-02-12T22:59:59Z', { fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shipTo: { fullName: 'Acheteur Inventé', contactAddress: { city: 'Londres', countryCode: 'GB' } } } }] }), aPoster(23, '2027-02-12T22:59:59Z', { cancelStatus: { cancelState: 'CANCEL_REQUESTED' } })].map(relier);
const FICHES = Object.fromEntries(Object.entries(NUMS).map(([n, [num, achat]]) => ['e' + n, { numero: num, title: 'Article ' + n, buyPrice: achat }]));
const SIRET = (() => { const l = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; }; for (let a = 0; a < 10; a++) { const s = '90012345' + a; if (!l(s)) continue; for (let k = 0; k < 99999; k++) { const e = s + String(k).padStart(5, '0'); if (l(e)) return e; } } })();
const TVA = 'FR' + String((12 + 3 * (Number(SIRET.slice(0, 9)) % 97)) % 97).padStart(2, '0') + SIRET.slice(0, 9);
const LIGNES = [
  { id: 'vrm_pro_facture', data: { nom: 'Boutique Banc', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'marge', tva: TVA, prefixe: 'FA', couleur: '#0071e3', email: 'boutique@banc.test' } },
  { id: 'ebay_marques', data: { marques: {}, depuis: Object.fromEntries(Object.keys(NUMS).map((n) => ['3300000' + String(n).padStart(3, '0'), '2026-11-01T10:00:00Z'])) } },
];
const id = (n) => `00-00000-0000${n}`;
const RETOURS = [
  { returnId: '5000000001', orderId: id(2), itemId: '3300000002', titre: 'Article 2', acheteur: 'acheteur_2', etat: 'ITEM_DELIVERED', motif: 'DOES_NOT_FIT', commentaire: '', remboursementPrevu: argent(100), rembourse: null },
  { returnId: '5000000002', orderId: id(3), itemId: '3300000003', titre: 'Article 3', acheteur: 'acheteur_3', etat: 'ITEM_SHIPPED', motif: 'DOES_NOT_FIT', commentaire: '', remboursementPrevu: argent(100), rembourse: null },
];
const LITIGE = { sorte: 'paiement', id: 'PD-000001', orderId: id(4), etat: 'ACTION_NEEDED', ouvert: true, limite: '2027-02-12T22:00:00Z', montant: argent(105), titre: 'Article 4' };
const COMPTE = { cle: 'principal', pseudo: 'atelier', principal: true, relie: true, type: 'pro', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null };
const actions = [];
const repondre = (q) => ({
  status: { ok: true, connected: true, comptes: [COMPTE] }, retours: { ok: true, retours: RETOURS }, annulations: { ok: true, annulations: [] },
  litiges: { ok: true, paiement: [{ id: LITIGE.id, etat: LITIGE.etat, repondreAvant: LITIGE.limite, orderId: LITIGE.orderId }], reclamations: [], cas: [] },
  crmlitiges: { ok: true, manque: [], scopePaiement: false, litiges: [LITIGE, ...RETOURS.map((r) => ({ sorte: 'retour', id: r.returnId, orderId: r.orderId, etat: r.etat, ouvert: true, montant: r.remboursementPrevu, rembourse: false, titre: r.titre }))] },
  crmlitige: { ok: true, litige: { id: LITIGE.id, etat: LITIGE.etat, choix: ['ACCEPT', 'CONTEST'], pieces: 0, revision: 4, montant: LITIGE.montant, acceptable: true, raison: '' } },
  crmavis: { ok: true, avis: [] }, crmreglages: { ok: true, reglages: { auto: {}, modeles: [] } }, taches: { ok: true, tasks: [] }, evaluations: { ok: true, evaluations: [] },
}[q.action] || { ok: true });
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const SEUL = process.env.CAS ? new RegExp(process.env.CAS) : null;   // CAS='^B' : quelques scénarios seulement (mise au point)
const essaie = async (nom, f) => { if (SEUL && !SEUL.test(nom)) return; try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT)'); process.exit(1); });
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
    if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
async function rendre(b, vp, opts) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(opts.maintenant || MAINTENANT));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });   // l'écran SERVI, jamais le DOM d'avant que la porte des bancs pose
  if (opts.clair) await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} });   // sinon : sombre (le défaut)
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());   // rien ne sort d'ici : les routes servies sont posées ensuite
  const ROWS = [{ id: 'ebay_comptes', data: { comptes: opts.registre } }, { id: 'ebay_orders', data: { orders: COMMANDES, capturedAt: Date.parse(opts.maintenant || MAINTENANT) } }, { id: 'lbc_ventes', data: { ventes: {} } }, ...LIGNES];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); const versMain = /[?&]id=eq\.main(&|$)/.test(decodeURIComponent(route.request().url())); for (const x of [].concat(corps || [])) if (x && (x.id === 'main' || (versMain && route.request().method() === 'PATCH')) && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: route.request().method() === 'PATCH' ? 200 : 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(route.request()) });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2027-02-10T08:00:00Z', cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: opts.main || {} })]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    if (/id=like\.harvest_\*_profile/.test(u)) return j(ROWS.filter((r) => /^harvest_\d+_profile$/.test(r.id)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    const dans = /id=in\.\(([^)]*)\)/.exec(u); if (dans) { const l = dans[1].split(',').map((x) => x.replace(/"/g, '')); return j(ROWS.filter((r) => l.includes(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (r) => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (_) {} if (q.action) actions.push(q); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repondre(q)) }); });
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (31 déc.) Argent attend l'offre LUE : le propriétaire abonné, comme declare-urssaf
  return { ctx, pg, errs };
}
const sain = async (pg, quoi, errs) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${quoi} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m && !errs.length, `${quoi} : l'écran n'est pas tombé sur le garde-fou, aucune erreur de page`, (m && m[0]) || errs.join(' | ').slice(0, 200));
  dit(!/encaiss/i.test(r.t), `${quoi} : jamais « encaissé » à l'écran`);
};
const capture = async (pg, nom) => {
  if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
  await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {});
};


const sansFeuille = async (pg) => { for (let k = 0; k < 4 && await pg.locator('.n-feuille-couche:visible').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(700); } };   // « Compte pro détecté » s'ouvre une fois, à son heure
const aller = async (pg, q, sel) => { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); await pg.locator(sel).filter({ visible: true }).first().waitFor({ timeout: 60000 }).catch(() => {}); await pg.waitForTimeout(2500); for (let k = 0; k < 4 && await pg.locator('.n-feuille-couche:visible').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(700); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
    const W = vp.width, { ctx, pg, errs } = await rendre(b, vp, { registre: [{ principal: true, cle: 'principal', pseudo: 'atelier', type: 'pro' }], main: { vrm_questions_posees: { q: {} }, vinted_regime: 'micro', vinted_annonce_numeros: FICHES, vrm_visite_vue: true } });
    const tel = W < 600, T = `${W} px`, lire = (sel, attrs) => pg.evaluate(([x, l]) => [...document.querySelectorAll(x)].filter((e) => e.getClientRects().length).map((e) => l.map((a) => e.getAttribute(a)).join('|')), [sel, attrs]);
    await essaie(`colis ${T}`, async () => {
      await aller(pg, 'tab=cat_bord', '[data-vn-rang]');
      const l = await lire('[data-vn-rang^="e:"]', ['data-vn-rang', 'data-vn-num']);
      dit(l.sort().join() === `e:principal:${id(21)}|61,e:principal:${id(22)}|62`, `E ${T} : deux colis à poster, chacun son N° ; celui dont l'annulation est demandée n'y est pas`, l.join());
      const ne = await lire('[data-ebay-ne-pas-poster-cmd]', ['data-ebay-ne-pas-poster-cmd']); dit(ne.join() === id(23), `E ${T} : « Ne poste pas » nomme la commande à annuler`, ne.join());
      // (2 janv. 2027) UN SEUL NOMBRE : l'onglet = la liste = Aujourd'hui ; l'annulation demandée a SA ligne, son geste, et n'est pas comptée.
      const onglet = (await lire('[data-vq-case="envoyer"]', ['data-colis-onglet-n']))[0], autres = (await lire('[data-vq-autres]', ['data-vq-autres'])).join();
      dit(onglet === '2' && l.length === 2, `N ${T} : l'onglet « À expédier » dit 2, comme sa liste`, `${onglet} · liste ${l.length}`);
      dit(autres === '' && await pg.locator('[data-vn-liste="annulation"]').filter({ visible: true }).count() === 1, `N ${T} : l'annulation demandée a sa propre ligne, jamais redite sous « Autres en cours »`, autres);
      if (!tel) { const h = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-px-heros-de^="ventes-"]')].find((x) => x.getClientRects().length); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); dit(/1 en retard/.test(h) && !/Le premier part/.test(h), `E ${T} : la tête dit d'abord le colis en retard`, h.slice(0, 120)); }
      await sain(pg, `E ${T}`, errs); await capture(pg, `colis-${W}`);
      await pg.waitForTimeout(2500); await sansFeuille(pg);
      if (SHOTS) { await pg.locator('[data-vn-liste="annulation"]').scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `annulation-${W}.png`) }); }
      // (2 janv. 2027) LES BORDS : chaque bloc sous la liste (annulation, impayés) a les bords de la liste au-dessus (ordinateur : le tableau ;
      // téléphone : 16 px de chaque côté), les titres ont UN seul retrait, et le bouton garde 16 px du bord de sa carte.
      const bords = await pg.evaluate((tel) => { const vis = (e) => e && e.getClientRects().length > 0, q = (s, d = document) => [...d.querySelectorAll(s)].find(vis) || null, bo = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; };
        const gauche = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().left); } return null; };
        const tab = tel ? null : q('.vrm-main .n-tt-cadre, .vrm-main table'), an = q('[data-vn-liste="annulation"]'), im = q('[data-eif-impayes]'), imC = im && q('.n-groupe-carte', im), rep = q('[data-ebay-annul-repondre]'), ann = im && q('button', im);
        return { ref: tab ? bo(tab) : [16, innerWidth - 16], an: an && bo(an), im: imC && bo(imC), tAn: an && gauche(an.parentElement.querySelector('.n-v4-lab')), tIm: im && gauche(im), mRep: an && rep ? bo(an)[1] - bo(rep)[1] : null, mAnn: imC && ann ? bo(imC)[1] - bo(ann)[1] : null }; }, tel);
      const pr = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1;
      dit(pr(bords.an, bords.ref) && pr(bords.im, bords.ref) && bords.tAn != null && Math.abs(bords.tAn - bords.tIm) <= 1 && bords.mRep >= 15 && Math.abs(bords.mRep - bords.mAnn) <= 1, `N ${T} : les blocs sous la liste ont SES bords, un seul retrait de titre, le bouton loin du bord`, JSON.stringify(bords));
      const rep = pg.locator('[data-ebay-annul-repondre]').filter({ visible: true }).first(), hr = Math.round((await rep.boundingBox({ timeout: 5000 })).height); dit(!tel || hr >= 44, `N ${T} : « Répondre » fait 44 px au doigt`, String(hr));
      await rep.click(); await pg.locator('[data-ebay-retours]').filter({ visible: true }).first().waitFor({ timeout: 20000 }).catch(() => {}); dit(await pg.locator('[data-ebay-retours]').filter({ visible: true }).count() > 0, `N ${T} : « Répondre » ouvre l'endroit où répondre à eBay`);
      await aller(pg, 'tab=journee', '[data-vn-coeur], [data-tuile="envoyer"], .vrm-main'); await pg.waitForTimeout(2500);
      const j = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_colis_aposter')); } catch (_) { return null; } }); dit(j && j.total === 2 && j.nePasPoster === 1, `N ${T} : Aujourd'hui et la cloche comptent 2, et 1 à ne pas poster`, JSON.stringify(j && { total: j.total, ne: j.nePasPoster }));
    });
    await essaie(`retours ${T}`, async () => {
      await aller(pg, 'tab=plat_ebay&section=agent', '[data-vr-groupe]');
      if (await pg.locator('[data-vr-groupe="replie"]').filter({ visible: true }).count()) { await pg.locator('[data-vr-groupe="replie"] button, button[data-vr-groupe="replie"]').filter({ visible: true }).first().click(); await pg.waitForTimeout(900); }
      const l = await lire('[data-vr-rang]', ['data-vr-rang', 'data-vr-etape']), et = tel ? l : (await pg.evaluate(() => [...document.querySelectorAll('[data-vr-rang]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-vr-rang') + '|' + (e.querySelector('[data-vr-etape]') || e).getAttribute('data-vr-etape'))));
      dit(et.sort().join() === 'ebay:5000000001|arrive,ebay:5000000002|enroute', `R ${T} : le retour livré est « arrivé », l'autre en route`, et.join());
      const r = await lire('[data-vr-enroute]', ['data-vr-enroute']); dit(r[0] === '1', `R ${T} : UN retour en route, jamais deux`, r.join());
      await sain(pg, `R ${T}`, errs); await capture(pg, `retours-${W}`);
      const rep = pg.locator('[data-ebay-retour="5000000001"]').filter({ visible: true }).first(); await rep.scrollIntoViewIfNeeded();
      dit(/100,00\s*€/.test(await rep.innerText()), `R ${T} : répondre au retour nomme le montant à rembourser`);
    });
    await essaie(`litiges ${T}`, async () => {
      await aller(pg, 'tab=plat_ebay&section=clients&cvue=suivi', '[data-crm-litige],[role="tab"]');
      if (!(await pg.locator('[data-crm-litige]').filter({ visible: true }).count())) { await pg.getByText('Suivi', { exact: true }).filter({ visible: true }).first().click(); await pg.waitForTimeout(2000); }
      const l = await lire('[data-crm-litige]', ['data-crm-litige']); dit(l.includes('paiement:PD-000001') && l.includes('retour:5000000001'), `L ${T} : le litige de paiement et les retours sont dans « Suivi »`, l.join());
      await capture(pg, `litiges-${W}`); await pg.locator('[data-crm-litige="paiement:PD-000001"]').filter({ visible: true }).first().click(); await pg.locator('[data-crm-geste="accepter-litige"]').waitFor({ timeout: 15000 });
      const f = await pg.locator('[data-crm-feuille-litige]').first().innerText(); dit(/105,00\s*€/.test(f), `L ${T} : sa feuille dit 105,00 € et propose d'accepter`, f.replace(/\s+/g, ' ').slice(0, 200));
      dit(!actions.some((a) => a.action === 'crmaccepter'), `L ${T} : ouvrir n'envoie rien à eBay`); await capture(pg, `litige-feuille-${W}`);
    });
    await essaie(`TVA ${T}`, async () => {
      await aller(pg, 'tab=invoices', '[data-tva-marge]'); const s = pg.locator('[data-tva-marge]').filter({ visible: true }).first();
      const v = async () => s.evaluate((e) => ['', '-periode', '-tva', '-base', '-complet'].map((a) => e.getAttribute('data-tva-marge' + a)).join('|'));
      dit(await v() === 'calcule|2027-02|2250|11250|1', `T ${T} : février, 70 + 65 de marge ⇒ 22,50 € de TVA, 112,50 € hors taxe`, await v());
      await s.locator('[data-tva-marge-prec]').click(); await s.locator('[data-tva-marge-prec]').click(); await pg.waitForTimeout(600);
      dit(await v() === 'calcule|2026-12|1500|7500|0', `T ${T} : décembre 15,00 € (la remise de 20 € retirée), la vente à perte ne compense rien, pas complet`, await v());
      const ex = await s.locator('[data-tva-marge-exclue]').count(); dit(/au moins 15,00/.test((await s.innerText()).replace(/\s+/g, ' ')) && ex >= 1, `T ${T} : « au moins », et les ventes sans prix d'achat sont nommées`, String(ex));
      await s.scrollIntoViewIfNeeded(); await sain(pg, `T ${T}`, errs); if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `tva-${W}.png`) });
    });
    dit(!errs.length, `${W} aucune erreur de page`, errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(ko ? `\n❌ ebay-apres-vente-vendeur : ${ko} rouge(s)` : '\n✅ ebay-apres-vente-vendeur'); process.exit(ko ? 1 : 0);
})();
