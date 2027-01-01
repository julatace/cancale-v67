// ════════════════════════════════════════════════════════════════════════════
//  BANC : LE BORDEREAU eBAY RÉCUPÉRÉ PAR L'EXTENSION, DANS COLIS (4 déc., chantier F3 `bordereau-ebay`, ext. 5.538)
//         node scripts/bancs/ebay-bordereau-extension.cjs   (après `npm run build` ; BANC_PORT, BANC_DIST, SHOTS)
//  §2.8 : l'acheteur a payé le port à eBay, eBay fournit l'étiquette ; VRM la RÉCUPÈRE, ne l'achète jamais.
//  Base INVENTÉE (design-passe) + trois commandes eBay inventées, à poster :
//    A  12-34567-89001  étiquette rangée par l'EXTENSION (`ebay_label_…`)      ⇒ cochable, « Imprimer » lit CETTE ligne
//    B  12-34567-89002  aucune étiquette                                       ⇒ grisée ; « Récupérer le bordereau »
//    C  12-34567-89003  e-mail ET extension                                    ⇒ l'e-mail d'abord
//  Le pont de l'extension est simulé dans la page (version 5.538.0, ou 5.521.0 « sans la capacité »).
//  Il exige, à 390 tactile et 1512 :
//    1. A et C cochables (l'étiquette de l'extension compte comme celle de l'e-mail), B grisée ;
//    2. « Imprimer » sur A lit `ebay_label_12-34567-89001`, sur C `email_bordebay_12-34567-89003` ;
//    3. B : (10 déc. soir, eBay sans extension) AUCUN « Récupérer le bordereau », même avec l'extension 5.538 ; le lien reste ;
//    4. extension 5.521 (sans `etiquetteebay`) : aucun bouton « Récupérer » (le lien vers eBay reste) ;
//    5. aucun débordement, aucune erreur de page. Captures dans SHOTS.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-bordereau-extension');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, maint = Date.now();
const iso = (dj) => new Date(maint + dj * J).toISOString();
const PDFJS = fs.existsSync(path.join(__dirname, '..', '..', 'node_modules', 'pdfjs-dist')) ? path.join(__dirname, '..', '..', 'node_modules', 'pdfjs-dist') : '/opt/npm-tools/node_modules/pdfjs-dist';
let PDF = '';   // (1er janv. 2027) un VRAI petit PDF, fabriqué au départ : sans lui, « Imprimer » ne pouvait pas aller au bout
const A = '12-34567-89001', B = '12-34567-89002', C = '12-34567-89003';
const cle = (o) => 'e:principal:' + o;
const cmd = (id, dj) => ({
  orderId: id, creationDate: iso(-1), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shippingCarrierCode: 'MONDIAL_RELAY', shipTo: { contactAddress: { countryCode: 'FR' } } } }],
  pricingSummary: { priceSubtotal: { value: '80.00', currency: 'EUR' }, deliveryCost: { value: '6.50', currency: 'EUR' }, total: { value: '86.50', currency: 'EUR' } },
  paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' }, buyer: { username: 'acheteur_' + id.slice(-1) },
  lineItems: [{ lineItemId: 'L' + id, title: 'eBay Nike Air Max 1 bleu 44', sku: '', legacyItemId: '55' + id.slice(-1), quantity: 1, lineItemCost: { value: '80.00', currency: 'EUR' },
    lineItemFulfillmentInstructions: { shipByDate: iso(dj) } }],
});
function baseEbay() {
  const b = base();
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: maint - 60000, orders: [cmd(A, 3), cmd(B, 4), cmd(C, 5)] } });
  b.rows.push({ id: 'ebay_label_' + A, data: { type: 'etiquette-ebay', source: 'extension', orderId: A, pdfB64: PDF, filename: 'a.pdf', capturedAt: maint } });
  b.rows.push({ id: 'email_bordebay_' + C, data: { type: 'etiquette-ebay', orderId: C, pdfB64: PDF, filename: 'c.pdf', receivedAt: iso(0) } });
  b.rows.push({ id: 'ebay_label_' + C, data: { type: 'etiquette-ebay', source: 'extension', orderId: C, pdfB64: PDF, filename: 'c2.pdf', capturedAt: maint } });
  return b;
}
// Le pont de l'extension, simulé. `etiquetteEbay` : accepté, puis l'extension « range » la ligne (dans la base du banc,
// `__bancRanger`) et dit « fait » par un évènement `cmd` (comme `majCmd`).
const PONT = ({ version }) => {
  window.__cmds = [];
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: 'ext-banc' });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, ext: 'ext-banc', vrm: { ok: true, connecte: true, email: '' }, vinted: null, cmds: {} } });
    if (d.__vmr === 'cmd') {
      const c = Object.fromEntries(Object.entries(d).filter(([k]) => !['__vmr', 'reqId'].includes(k)));
      window.__cmds.push(c);
      if (d.cmd !== 'etiquetteEbay') { post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false, code: 'inconnue', raison: 'commande inconnue' } }); return; }
      const jobId = 'etiqebay:' + d.orderId;
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, jobId, etape: 'file', apprendre: false } });
      setTimeout(() => Promise.resolve(window.__bancRanger && window.__bancRanger(String(d.orderId))).then(() =>
        post({ __vmr: 'evt', evt: { type: 'cmd', jobId, etape: 'fait', at: Date.now() } })), 700);
    }
  });
  post({ __vmr: 'ready', version, id: 'ext-banc' });
};
const lire = (pg, cles) => pg.evaluate((cles) => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
  const de = (id) => { const e = [...document.querySelectorAll(`[data-vn-rang="${id}"], [data-tt-ligne="${id}"]`)].filter(vis)[0]; if (!e) return null;
    // (10 déc. soir, train v4) au téléphone la rangée n'a plus de case : « dans le lot d'Imprimer N » se lit sur `data-vn-coche-on`.
    const c = e.querySelector('input'); return { coche: c ? !c.disabled : e.hasAttribute('data-vn-coche-on') ? e.getAttribute('data-vn-coche-on') === '1' : null }; };
  return { r: Object.fromEntries(cles.map((k) => [k, de(k)])), deb: document.documentElement.scrollWidth - innerWidth };
}, cles);
const ouvrirDetail = async (pg, k) => {
  await pg.locator(`[data-vn-rang="${k}"], [data-tt-ligne="${k}"] [data-tt-col="article"]`).first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1200);
};
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); };
const visible = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length > 0), sel);

(async () => {
  const suite = srv.listeners('request').slice(); srv.removeAllListeners('request');
  srv.on('request', (q, r) => { if (q.url.startsWith('/__pdfjs/')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(path.join(PDFJS, 'build', path.basename(q.url)))); } suite.forEach((f) => f(q, r)); });
  await new Promise((r) => srv.listen(PORT, r));
  { const L = require('pdf-lib'), d = await L.PDFDocument.create(), pg = d.addPage([298, 420]), f = await d.embedFont(L.StandardFonts.Helvetica); pg.drawText('ETIQUETTE INVENTEE', { x: 40, y: 360, size: 14, font: f }); PDF = Buffer.from(await d.save()).toString('base64'); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const [W, version] of [[390, '5.538.0'], [1512, '5.538.0'], [1512, '5.521.0']]) {
      const sansCap = version !== '5.538.0';
      console.log(`\n── Colis · ${W} · extension ${version}`);
      const b = baseEbay();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=ventes' });
      const lus = [];
      pg.on('request', (q) => { const u = decodeURIComponent(q.url()); const m = /id=eq\.((?:email_bordebay_|ebay_label_)[0-9-]+)/.exec(u); if (m && /pdfB64|data/.test(u)) lus.push(m[1]); });
      await pg.exposeFunction('__bancRanger', (o) => { b.rows.push({ id: 'ebay_label_' + o, data: { type: 'etiquette-ebay', source: 'extension', orderId: o, pdfB64: PDF, filename: 'b.pdf', capturedAt: Date.now() } }); return true; });
      await pg.addInitScript(PONT, { version });
      // La bibliothèque qui dessine l'aperçu (la même version que l'app), servie ici : sinon l'aperçu reste blanc.
      await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => { const f = path.join(PDFJS, 'build', path.basename(new URL(r.request().url()).pathname).replace(/\.js$/, '.mjs'));
        return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
      await pg.addInitScript((port) => {
        import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `http://localhost:${port}/__pdfjs/pdf.worker.min.mjs`; window.pdfjsLib = { ...m, GlobalWorkerOptions: { workerSrc: '' }, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {});
        window.__pdfs = []; window.open = () => null; window.print = () => {};
        try { navigator.canShare = () => true; navigator.share = async (d) => { if (d && d.files && d.files[0]) window.__pdfs.push(d.files[0]); }; } catch (_) {}
        const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { try { if (b && b.type === 'application/pdf') window.__pdfs.push(b); } catch (_) {} return o(b); };
      }, PORT);
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, (k) => !!document.querySelector(`[data-vn-rang="${k}"], [data-tt-ligne="${k}"]`), 40000, cle(A));
      await attendre(pg, (k) => { const e = document.querySelector(`[data-vn-rang="${k}"] input, [data-tt-ligne="${k}"] input, [data-vn-rang="${k}"][data-vn-coche-on="1"]`); return !!e && !e.disabled; }, 15000, cle(A));
      await pg.waitForTimeout(1000);
      const m = await lire(pg, [cle(A), cle(B), cle(C)]);
      await pg.screenshot({ path: path.join(SHOTS, `colis-${W}-${version}.png`) });
      dit(m.r[cle(A)] && m.r[cle(A)].coche === true, 'A (étiquette rangée par l’extension) : cochable pour « Imprimer N »', m.r);
      dit(m.r[cle(C)] && m.r[cle(C)].coche === true, 'C (e-mail et extension) : cochable', m.r);
      dit(m.r[cle(B)] && m.r[cle(B)].coche !== true, 'B (aucune étiquette) : grisée', m.r);
      dit(m.deb <= 1, 'aucun débordement horizontal', m.deb);
      if (!sansCap) {
        // 2. « Imprimer » lit LA ligne qui porte le PDF.
        for (const [o, id] of [[A, 'ebay_label_' + A], [C, 'email_bordebay_' + C]]) {
          await ouvrirDetail(pg, cle(o));
          lus.length = 0;
          await pg.locator('[data-vn-geste="imprimer"]').first().click({ timeout: 6000 }).catch(() => {});
          // Ce que l'écran demande d'abord : l'imprimante (une seule fois), puis un N° pas posé (jamais imprimé au hasard).
          const poses = [];
          for (let i = 0; i < 12 && !lus.length; i++) { await pg.waitForTimeout(500); const q = await pg.evaluate(() => { const v = (e) => e && e.getClientRects().length; const b = [...document.querySelectorAll('[role="dialog"] button, [role="alertdialog"] button')].filter(v).find((x) => /^Classique/.test(x.innerText.trim()) || /sans N°|Imprimer quand même|sans numéro/i.test(x.innerText)); if (!b) return ''; const t = b.innerText.trim().split('\n')[0]; b.click(); return t; }).catch(() => ''); if (q) poses.push(q); }
          const dessin = await attendre(pg, () => [...document.querySelectorAll('[data-impr-apercu-item] canvas, [data-impr-apercu] canvas')].some((c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 200 && d[i + 1] < 200) n++; return n > 40; } catch (_) { return false; } }), 20000);
          // « Appliquer à tous » déjà choisi pour A : VRM peut ouvrir tout de suite le PDF prêt à imprimer, sans repasser par l'aperçu.
          const direct = !dessin && await pg.evaluate(() => window.__pdfs.length > 0 && !!document.querySelector('iframe, embed')).catch(() => false);
          dit(dessin || direct, `aperçu de ${o === A ? 'A' : 'C'} : l'étiquette est dessinée${direct ? ' (PDF prêt, sans repasser par l’aperçu)' : ''}`, await pg.evaluate(() => [...document.querySelectorAll('[data-impr-apercu] canvas, [data-impr-apercu] img')].map((c) => c.tagName + c.width + 'x' + c.height)).catch(() => ''));
          await pg.screenshot({ path: path.join(SHOTS, `imprimer-${o === A ? 'A' : 'C'}-${W}.png`) });
          const pret = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 200))).catch(() => []);
          // Le PDF FINAL : ce qui part à l'imprimante, relu (une page, l'étiquette dedans).

          await pg.locator('button:has-text("Imprimer 1 bordereau")').last().click({ timeout: 6000 }).catch(() => {});
          for (let i = 0; i < 20 && !(await pg.evaluate(() => window.__pdfs.length).catch(() => 0)); i++) await pg.waitForTimeout(500);
          const b64 = await pg.evaluate(async () => { const b = window.__pdfs.slice(-1)[0]; if (!b) return ''; const u = new Uint8Array(await b.arrayBuffer()); let t = ''; for (const c of u) t += String.fromCharCode(c); return btoa(t); }).catch(() => '');
          const fini = b64 ? await require('pdf-lib').PDFDocument.load(Buffer.from(b64, 'base64')).catch(() => null) : null;
          if (b64) fs.writeFileSync(path.join(SHOTS, `final-${o === A ? 'A' : 'C'}-${W}.pdf`), Buffer.from(b64, 'base64'));
          await pg.screenshot({ path: path.join(SHOTS, `fini-${o === A ? 'A' : 'C'}-${W}.png`) });
          dit(!!fini && fini.getPageCount() >= 1 && b64.length > PDF.length / 2, `« Imprimer 1 bordereau » sur ${o === A ? 'A' : 'C'} : le PDF de l'étiquette part`, { octets: b64.length, demande: poses });
          dit(lus.includes(id) && lus.every((x) => x === id), `« Imprimer » sur ${o === A ? 'A' : 'C'} lit ${id}`, lus);
          dit(!(await visible(pg, '[data-vn-geste="recuperer-ebay"]')), `${o === A ? 'A' : 'C'} : pas de « Récupérer le bordereau » (il est déjà là)`);
          for (const p of pg.context().pages()) if (p !== pg) await p.close().catch(() => {});
          // une page neuve entre deux impressions : la suivante ne dépend pas de l'aperçu resté ouvert
          await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
          await attendre(pg, (k) => !!document.querySelector(`[data-vn-rang="${k}"], [data-tt-ligne="${k}"]`), 40000, cle(B));
          await pg.waitForTimeout(1500);
        }
      }
      // 3. / 4. B
      await ouvrirDetail(pg, cle(B));
      if (!(await pg.evaluate(() => !!document.querySelector('[data-vn-bordereau-manque]')))) { await pg.locator('[data-vn-v4-plus-fiche]').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(900); }
      dit(await visible(pg, '[data-vn-bordereau-manque]'), 'B : « Pas reçu : imprime-le sur eBay. », écrit dans la fiche');
      const aBouton = await visible(pg, '[data-vn-geste="recuperer-ebay"]');
      const lien = await pg.evaluate(() => { const a = document.querySelector('[data-vn-geste="lien"]'); return a ? (a.getAttribute('href') || a.getAttribute('data-href') || (a.querySelector('a') || { getAttribute: () => '' }).getAttribute('href')) : null; });
      await pg.screenshot({ path: path.join(SHOTS, `detail-B-${W}-${version}.png`) });
      if (sansCap) {
        dit(!aBouton, 'extension 5.521 (sans la capacité) : aucun « Récupérer le bordereau »');
        dit(lien && /ebay\.fr\/ship\/single\/12-34567-89002$/.test(lien), 'le lien vers la page d’expédition eBay reste', lien);
      } else {
        // (10 déc. soir, Julien : « eBay est directement connecté dans l'application, donc ne mets pas d'extension pour eBay »)
        // Même avec une extension qui sait le faire, plus de « Récupérer le bordereau » : rien d'eBay ne passe par l'extension.
        dit(!aBouton, 'B : aucun « Récupérer le bordereau », même avec l’extension 5.538 (eBay sans extension, 10 déc.)');
        dit(lien && /ebay\.fr\/ship\/single\/12-34567-89002$/.test(lien), 'B : le lien vers la page d’expédition eBay reste', lien);
        await attendre(pg, () => false, 1500);
        const cmds = await pg.evaluate(() => (window.__cmds || []).filter((c) => c.cmd === 'etiquetteEbay'));
        dit(cmds.length === 0, 'aucune commande `etiquetteEbay` n’est envoyée à l’extension', cmds);
      }
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 300)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} banc ebay-bordereau-extension : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
