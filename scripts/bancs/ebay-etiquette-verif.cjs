// BANC — L'ÉTIQUETTE eBAY « INCERTAINE » SE DÉBLOQUE DEPUIS SA FEUILLE (1er janv. 2027).
// Monte la vraie feuille `AchatEtiquetteEbay` sur la vraie route (creerAchatEtiquette) et un faux eBay : réponse d'achat perdue ⇒ deux
// rangées (« existe » / « n'existe pas »). Aucun nouvel achat possible avant SA réponse ; « n'existe pas » rend un nouveau prix ;
// « existe » ferme l'achat. 390 tactile et 1512, clair et sombre. Données inventées. SHOTS : le dossier des captures.
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..', '..');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(R, 'node_modules', 'playwright')), esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-etiquette-verif'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0; const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); };
const O = '11-00000-00003', eur = (v) => ({ value: v, currency: 'EUR' });
(async () => {
  const A = await import(pathToFileURL(path.join(R, 'api/_lib/ebay-etiquette-achat.js')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-etq-'));
  const feuilles = [...(fs.readFileSync(path.join(R, 'src/main.jsx'), 'utf8') + fs.readFileSync(path.join(R, 'src/stylesApp.js'), 'utf8')).matchAll(/^import\s+'\.\/([^']+\.css)';/gm)].map((m) => `import ${JSON.stringify(path.join(R, 'src', m[1]))};`).join('\n');
  await esbuild.build({ stdin: { contents: `${feuilles}
    import React from 'react'; import { createRoot } from 'react-dom/client'; import { AchatEtiquetteEbay } from ${JSON.stringify(path.join(R, 'src/ebay/EtiquettesEbay.jsx'))};
    import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))}; import textes from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr/ebayFini22.js'))}; ajouterSourceApp(textes);
    createRoot(document.getElementById('root')).render(<AchatEtiquetteEbay orderId="${O}" headers={() => ({})} confirm={async () => true} onFermer={() => { window.__ferme = (window.__ferme || 0) + 1; }}/>);`, resolveDir: R, loader: 'jsx' },
    bundle: true, outfile: path.join(dir, 'b.js'), jsx: 'automatic', format: 'esm', splitting: false, logLevel: 'error', external: ['/marques/*', '/fonts/*'], define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' }, loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.png': 'dataurl', '.svg': 'dataurl', '.webp': 'dataurl', '.jpg': 'dataurl' } });
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const [l, tactile, theme] of [[390, true, 'light'], [390, true, 'dark'], [1512, false, 'light'], [1512, false, 'dark']]) for (const existe of [false, true]) {
    const nom = `${l} ${theme} · « ${existe ? 'existe' : 'n’existe pas'} »`;
    const base = new Map([[A.LIGNE_REGLAGE, { actif: true, depart: { nom: 'Banc', ligne1: '1 rue Inventée', codePostal: '75001', ville: 'Paris', pays: 'FR' }, colis: { kg: 1, longueur: 35, largeur: 25, hauteur: 15 } }]]);
    let achats = 0, perdu = true;
    const E = A.creerAchatEtiquette({
      lireDonnee: async (id) => (base.has(id) ? structuredClone(base.get(id)) : null), storeData: async (id, v) => { base.set(id, v); return true; },
      modifierDonnee: async (id, _o, f) => { const n = f(base.has(id) ? structuredClone(base.get(id)) : null); if (n !== undefined) base.set(id, n); return true; },
      accessToken: async () => ({ ok: true, token: 't' }), marche: () => ({ marketplace: 'EBAY_FR' }),
      lireCommande: async () => ({ orderId: O, fulfillmentStartInstructions: [{ shippingStep: { shipTo: { fullName: 'Acheteur Banc', contactAddress: { addressLine1: '2 rue Inventée', postalCode: '69001', city: 'Lyon', countryCode: 'FR' } } } }] }),
      fetcher: async (u) => {
        const rend = (status, o) => new Response(JSON.stringify(o), { status });
        if (/shipping_quote$/.test(u) && !/create_from/.test(u)) return rend(201, { shippingQuoteId: 'Q1', expirationDate: new Date(Date.now() + 36e5).toISOString(), rates: [{ rateId: 'R1', shippingCarrierName: 'Transporteur Banc', shippingServiceName: 'Point relais', totalShippingCost: eur('4.95'), baseShippingCost: eur('4.95') }] });
        if (!/create_from_shipping_quote$/.test(u)) return rend(404, {});   // le PDF n'est pas un achat
        achats++; if (perdu) throw new TypeError('coupé'); return rend(201, { shipmentId: 'S1', rate: {} });
      },
    });
    const ctx = { owner: 'v', compte: { suffixe: '' } }, actions = { etiqdevis: E.devis, etiqacheter: E.acheter, etiqverifie: E.verifie }, inconnues = [];
    const srv = http.createServer((q, s) => {
      if (q.method === 'POST') { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', async () => { const b = JSON.parse(t); const f = actions[b.action]; if (!f) inconnues.push(b.action); const r = f ? await f(b, ctx) : { status: 400, body: { ok: false } }; s.writeHead(r.status, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(r.body)); }); return; }
      if (q.url === '/b.js' || q.url === '/b.css') { s.writeHead(200, { 'Content-Type': q.url.endsWith('js') ? 'text/javascript' : 'text/css' }); s.end(fs.readFileSync(path.join(dir, q.url.slice(1)))); return; }
      s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); s.end(`<!doctype html><html lang="fr" data-theme="${theme}"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/b.css"><body><div id="root"></div><script type="module" src="/b.js"></script></body></html>`);
    });
    await new Promise((f) => srv.listen(0, '127.0.0.1', f));
    const cx = await nav.newContext({ viewport: { width: l, height: 844 }, hasTouch: tactile, isMobile: tactile, colorScheme: theme, deviceScaleFactor: 2 }), p = await cx.newPage(), err = [];
    p.on('pageerror', (e) => err.push(e.message));
    try {
      await p.goto(`http://127.0.0.1:${srv.address().port}/`);
      const fait = (s) => (tactile ? p.locator(s).tap() : p.locator(s).click());
      await fait('[data-efi-achat-voir]'); await p.waitForSelector('[data-efi-achat-acheter]'); await fait('[data-efi-achat-acheter]');
      await p.waitForSelector('[data-efi-verif]');
      const h = await p.locator('[data-efi-verif-existe]').evaluateAll((x) => x.map((y) => y.getBoundingClientRect().height));
      dit(h.length === 2 && h.every((x) => x >= 44) && await p.locator('[data-efi-achat-acheter]').count() === 0, `${nom} : deux réponses à toucher (44 px), plus aucun bouton d'achat`, h);
      const vu = await p.locator('body').innerText(); dit(!/efi\.etq/.test(vu), `${nom} : chaque texte existe`, vu);
      dit(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : rien ne déborde`);
      await p.waitForTimeout(450); await p.mouse.move(2, 2); if (!existe) await p.screenshot({ path: path.join(SHOTS, `verif-${l}-${theme}.png`) });
      perdu = false; await fait(`[data-efi-verif-existe="${existe ? 1 : 0}"]`);
      if (existe) {
        await p.waitForSelector('[data-efi-achat-message="deja-ailleurs"]');
        dit(await p.locator('[data-efi-achat-acheter],[data-efi-achat-voir],[data-efi-verif]').count() === 0 && achats === 1 && await p.locator('[data-efi-achat-surebay]').count() === 1, `${nom} : plus rien à acheter, la commande s'ouvre chez eBay`, achats);
        await p.screenshot({ path: path.join(SHOTS, `existe-${l}-${theme}.png`) });
      } else {
        await p.waitForSelector('[data-efi-achat-acheter]'); dit(achats === 1, `${nom} : un nouveau prix, rien racheté seul`, achats);
        await fait('[data-efi-achat-acheter]'); await p.waitForFunction(() => window.__ferme > 0); dit(achats === 2, `${nom} : SON second achat part`, achats);
      }
      dit(!err.length && !inconnues.length, `${nom} : aucune erreur`, [err, inconnues]);
    } catch (e) { dit(false, `${nom} : va au bout`, e.message); await p.screenshot({ path: path.join(SHOTS, `rate-${l}-${theme}-${existe}.png`) }).catch(() => {}); }
    await cx.close(); srv.close();
  }
  await nav.close(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
