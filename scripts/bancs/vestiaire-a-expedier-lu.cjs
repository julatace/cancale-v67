// ═══════════════════════════════════════════════════════════════════════════
// BANC : LA VENTE VESTIAIRE « À ENVOYER » LUE SUR « MES VENTES » (11 déc., ext. 5.600.0)
//        node scripts/bancs/vestiaire-a-expedier-lu.cjs — après `npm run build`
//        BANC_PORT (8093 par défaut) · BANC_DIST (un autre dist/, le code d'AVANT, §6.1) · BANC_CAPTURES (dossier des captures)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « l'extension capte pas bien le statut à expédier des ventes Vestiaire et les bordereaux » ; sa vente
// Vestiaire était sous « Autres en cours », « Pas su · Vendue », sans photo, sans bordereau, hors du filtre des sites.
// Mesuré (formes seulement) : la page « Mes ventes » ne demande plus `awaiting-shipping-items` ; la vente porte
// `etat: 'ACTION_NEEDED'` (lu sur `/ots/sales`), `sources: ['ventes']`, `aExpedier: false`, la frise `sellerShipment: 'pending'`,
// `statutVc: 'shipmentInProgress'`, et son bordereau RANGÉ (`bordereau: { id: 'vc_label_…' }`).
// Données INVENTÉES à cette forme (dépôt public). Exigé à 390 et 1512 px :
//   1. Ventes → À envoyer : la rangée `vc:900101` (bordereau « prêt », prix de vente lu, photo de l'article) ;
//      PAS la vente annulée (900102), ni la terminée (900103), ni celle dont la frise prouve l'envoi (900104, encore
//      ACTION_NEEDED : une autre action) ;
//   2. elle n'est plus sous « Autres en cours » ;
//   3. le filtre des sites propose « Vestiaire » ;
//   4. Ma journée : la tuile « envoyer » existe (la vente est comptée).
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 8093;
const CAPT = process.env.BANC_CAPTURES ? path.resolve(process.env.BANC_CAPTURES) : '';
const NOM = process.env.BANC_NOM || 'apres';
const MAINTENANT = Date.now(), H = 3600000, J = 24 * H;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const PHOTO = 'https://images.vestiairecollective.com/produit/900101-1_1.jpg';
// Un PDF minimal (une page vide) : le bordereau rangé.
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 283 425]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n').toString('base64');
const etapes = (s, sh, d, c, p) => ({ sellerSale: s, sellerShipment: sh, sellerDelivery: d, sellerConformity: c, sellerPayment: p });
const vente = (id, o) => ({ productId: id, ref: '', compte: '7000001', titre: 'Sac test ' + id, photo: 'https://images.vestiairecollective.com/produit/' + id + '-1_1.jpg',
  montant: { valeur: 90.5, devise: 'EUR', cle: 'sellerEarning' }, prixVente: { valeur: 110, devise: 'EUR', cle: 'sellerPrice' }, dateDe: 'ventes', limite: '', suivi: '', transporteur: '', etiquette: null, ...o });
const VC_VENTES = { id: 'vc_ventes', data: {
  capturedAt: ilYaH(0.1),
  lectures: { ventes: { at: ilYaH(0.1), total: 4, complet: true }, 'a-expedier': { at: ilYaH(13 * 24), total: null, complet: false } },
  ventes: {
    900101: vente('900101', { etat: 'ACTION_NEEDED', sources: ['ventes'], aExpedier: false, date: ilYaH(4 * 24), statutVc: 'shipmentInProgress', etapesAt: ilYaH(0.1),
      etapesVc: etapes('done', 'pending', 'upcoming', 'upcoming', 'upcoming'), transporteur: 'Chronopost', suivi: 'XV000000101FR', bordereau: { id: 'vc_label_900101', at: ilYaH(0.1) }, vuAt: ilYaH(0.1), premiereVue: ilYaH(0.2) }),
    900102: vente('900102', { etat: 'CANCELLED', sources: ['ventes'], aExpedier: false, date: ilYaH(20 * 24), statutVc: 'shipmentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' } }),
    900103: vente('900103', { etat: 'COMPLETED', sources: ['ventes'], aExpedier: false, date: ilYaH(25 * 24), statutVc: 'paymentComplete', etapesVc: etapes('done', 'done', 'done', 'done', 'done') }),
    900104: vente('900104', { etat: 'ACTION_NEEDED', sources: ['ventes'], aExpedier: false, date: ilYaH(9 * 24), statutVc: 'conformityInProgress', etapesAt: ilYaH(1),
      etapesVc: etapes('done', 'done', 'done', 'ongoing', 'upcoming'), transporteur: 'Chronopost', suivi: 'XV000000104FR' }),
  } } };
const ROWS = [
  { id: 'main', data: { vinted_ship_done: {}, vrm_vc_numeros: { 900101: { numero: '12' } }, vrm_ventes_montrees: { 'vestiaire:900101': MAINTENANT - H, 'vestiaire:900104': MAINTENANT - H, _anim: MAINTENANT - H } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: [] } } },
  VC_VENTES,
  { id: 'vc_label_900101', data: { productId: '900101', at: ilYaH(0.1), taille: 400, suivi: 'XV000000101FR', transporteur: 'Chronopost', compte: '7000001', b64: PDF } },
  { id: 'vc_listings', data: { liens: {} } },
  { id: 'vc_session', data: { comptes: { 7000001: { at: ilYaH(0.1) } } } },
];
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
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
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v);
  }
  return out;
};
async function preparer(b, vp) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: 'dark', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#6b5b4b"/></svg>' }) : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const capture = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png'), fullPage: false }); };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }].filter((x) => !process.env.BANC_LARGEURS || process.env.BANC_LARGEURS.split(',').includes(String(x.width)))) {
      console.log(`── ${vp.width} px`);
      const { ctx, pg, errs } = await preparer(b, vp);
      await essaie('Ventes', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-vn-rang], [data-vq-autre]', { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(5000);
        const r = await pg.evaluate(() => {
          const rangs = [...document.querySelectorAll('[data-vn-rang]')].map((x) => ({ cle: x.getAttribute('data-vn-rang'), num: x.getAttribute('data-vn-num'), bord: x.getAttribute('data-vn-bordereau'), prix: x.getAttribute('data-vn-prix'),
            photo: [...x.querySelectorAll('img')].map((i) => i.getAttribute('src') || '').find((s) => /vestiairecollective/.test(s)) || '', t: x.innerText.replace(/\s+/g, ' ').slice(0, 160) }));
          const autres = [...document.querySelectorAll('[data-vq-autre]')].map((x) => ({ cle: x.getAttribute('data-vq-autre'), t: x.innerText.replace(/\s+/g, ' ').slice(0, 120) }));
          return { rangs, autres, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, garde: /n.a pas pu s.afficher|is not defined/.test(document.body.innerText) };
        });
        await capture(pg, `${NOM}-ventes-${vp.width}`);
        const v1 = r.rangs.find((x) => /900101/.test(x.cle || ''));
        dit(!!v1, 'À envoyer : la vente Vestiaire ACTION_NEEDED (900101) a sa rangée', JSON.stringify(r.rangs.map((x) => x.cle)));
        dit(!!v1 && v1.bord === 'pret', 'son bordereau rangé est « prêt » (imprimable comme Vinted)', v1 && v1.bord);
        dit(!!v1 && v1.num === '12', 'son N° (celui que VRM a donné à SON article, `vrm_vc_numeros[productId]`)', v1 && v1.num);
        dit(!!v1 && !!v1.prix, 'son prix de vente lu est écrit', v1 && v1.prix);
        dit(!!v1 && !!v1.photo, 'sa photo d’article (identité : son productId)', v1 && v1.photo);
        dit(!r.rangs.some((x) => /90010[234]/.test(x.cle || '')), 'ni l’annulée, ni la terminée, ni celle dont la frise prouve l’envoi', JSON.stringify(r.rangs.map((x) => x.cle)));
        dit(!r.autres.some((x) => /900101/.test(x.cle || '') || /900101/.test(x.t)), 'elle n’est plus sous « Autres en cours » (« Pas su · Vendue »)', JSON.stringify(r.autres));
        dit(r.sw <= r.cw + 1 && !r.garde, 'aucun débordement, pas de garde-fou', `${r.sw}/${r.cw}`);
        // Le filtre des sites (la rangée de puces, `FiltrePlateformes`) : « Vestiaire » avec SON nombre. Au téléphone la rangée
        // n'est pas dessinée pour un seul site : exigé à l'ordinateur (la capture de Julien), dit au téléphone.
        const fsc = await pg.evaluate(() => { const p = document.querySelector('[data-fsc-site="vestiaire"]'); return p ? (p.getAttribute('data-fsc-n') || p.getAttribute('data-fsc-paslu') || '?') : null; });
        if (vp.width > 600) dit(fsc === '1', 'le filtre des sites propose « Vestiaire · 1 »', String(fsc));
        else console.log('    (téléphone) puce Vestiaire : ' + fsc);
      });
      await essaie('Ma journée', async () => {
        await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-tuile="envoyer"]', { timeout: 25000, state: 'attached' }).catch(() => {});
        await pg.waitForTimeout(2000);
        // La carte « À envoyer » d'Aujourd'hui (v2 : `data-v2-envoyer`, v4 : un attribut `data-*envoyer*` qui porte le nombre).
        const n = await pg.evaluate(() => { const t = document.querySelector('[data-tuile="envoyer"]'); return t ? t.getAttribute('data-n') + '|vc=' + t.getAttribute('data-vestiaire') : null; });
        dit(n === '1|vc=1', 'Ma journée : la tuile « À envoyer » compte la vente Vestiaire (1, dont Vestiaire 1)', String(n));
        await capture(pg, `${NOM}-journee-${vp.width}`);
      });
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ vente Vestiaire « à envoyer » lue : ${ko} rouge(s)` : '\n✅ vente Vestiaire « à envoyer » lue : tout est vert');
  process.exit(ko ? 1 : 0);
})();
