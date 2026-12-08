// Banc : « VENDU, PAYÉ, PAS À ENVOYER » (8 déc.) — api/_lib/depart-vente.js `douteEnvoi`.
// Julien : « j'en peux plus d'avoir une paire marquée à envoyer alors que j'ai reçu l'argent ». Vinted a retiré
// `my_orders` le 23 nov. : ses listes de ventes sont figées ; une vente lue « Bordereau envoyé » (ou connue par son
// seul bordereau) restait « à envoyer », « en retard » de plusieurs jours, sans aucune lecture depuis.
// Données INVENTÉES (dépôt public), formes réelles (mesurées le 8 déc.) — horloge figée au 8 déc. 2026, 15 h :
//   9601 : liste du compte A figée (21 nov.) « à expédier » + e-mail « La transaction est finalisée » de SON n° ⇒ sortie ;
//   9602 : liste figée « à expédier », bordereau à limite du 25 nov., aucune preuve ⇒ « À vérifier » ;
//   9604 : connue par son SEUL bordereau (reçu le 26 nov., limite 3 déc. 17 h 23), compte figé ⇒ « À vérifier »
//          (la forme exacte de ses 3 ventes du widget) ;
//   9603 : compte B relu ce jour, limite le 10 déc. ⇒ À ENVOYER (aucun faux négatif).
//  J. Ma journée : « à envoyer » = 1, la phrase dit « 2 ventes à vérifier sur Vinted » ; C. `vrm_colis_aposter` : 1, aVerifier 2 ;
//  A. Colis → « À envoyer » : v:9603 seule ; V. Ventes : « À vérifier » sur 9602 ; Z. aucune erreur, rien ne déborde.
// Lancer : construire dist/, puis node scripts/bancs/envoi-perime.cjs   (BANC_PORT 9071, SHOTS=dossier)
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
// BANC_APPARENCE=clair|sombre : l'apparence posée (sans : le défaut, sombre) ; les captures portent son nom.
const APPARENCE = process.env.BANC_APPARENCE || '';
const SUF = APPARENCE ? '-' + APPARENCE : '';
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 9071);
const SHOTS = process.env.SHOTS || '';
const LARGEURS = (process.env.BANC_LARGEUR || '390,1512').split(',').map(Number);
const maintenant = new Date(Date.UTC(2026, 11, 8, 14, 0, 0));
const MS = maintenant.getTime(), J = 864e5, H = 36e5;
const iso = (t) => new Date(t).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) }, { id: 2, vinted_user_id: '222', login: 'compte_b', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const TITRE = 'Nike Air Max 90 Infrared 42';
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const LU_A = Date.UTC(2026, 10, 21, 12, 53, 45), LU_B = MS - H;
const vente = (tx, date) => ({ transaction_id: tx, title: TITRE, price: { amount: '60.0', currency_code: 'EUR' }, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: iso(date) });
const bord = (tx, uid, recu, limite) => ({ id: 'email_bord_' + tx, data: { type: 'bordereau', transaction: String(tx), uid, filename: `Bordereau-${tx}.pdf`, modele: TITRE, article: TITRE, receivedAt: iso(recu), dateLimite: limite, pdfB64: PDF_B64, suivi: '' } });
const lignes = () => [
  { id: 'main', data: {} },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(LU_A), payload: { my_orders: [vente(9601, LU_A - 3 * J), vente(9602, LU_A - 2 * J)] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(LU_A), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(LU_B), payload: { my_orders: [vente(9603, MS - 20 * H)] } } },
  { id: 'harvest_222_orders_purchased', data: { capturedAt: iso(LU_B), payload: { my_orders: [] } } },
  bord(9601, '111', LU_A - 3 * J, '22/11/2026 10 h 00'),
  bord(9602, '111', LU_A - 2 * J, '25/11/2026 18 h 05'),
  bord(9604, '111', Date.UTC(2026, 10, 26, 16, 24, 39), '03/12/2026 17 h 23'),
  bord(9603, '222', MS - 20 * H, '10/12/2026 12 h 00'),
  { id: 'email_final_9601', data: { type: 'finalisation', subject: 'La transaction est finalisée', transaction: '9601', uid: '111', montant: '56,70', receivedAt: iso(Date.UTC(2026, 11, 2, 9, 0, 0)) } },
];
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, { tab = 'cat_bord' } = {}) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const ecrits = [];
  const LIGNES = lignes();
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(({ m, app }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', JSON.stringify(true));
      if (app) { localStorage.setItem('vrm_apparence', JSON.stringify(app)); localStorage.setItem('vinted_dark', JSON.stringify(app === 'sombre')); }
    } catch (_) {}
  }, { m: LIGNES[0].data, app: APPARENCE });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { ecrits.push(String(req.postData() || '')); return route.fulfill({ status: 201, contentType: 'application/json', headers: h, body: '[]' }); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(MS), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tel, ecrits };
}
// Colis vit dans Ventes (segment « À envoyer » / « En route » / « Toutes » / « Annulées », repères `data-colis-onglet-choix`).
const onglet = async (pg, v) => {
  await pg.click(`[data-colis-onglet-choix="${v}"]`).catch(() => {});
  await pg.waitForFunction((x) => { const e = document.querySelector('[data-vn-onglet]'); return e && e.getAttribute('data-vn-onglet') === x; }, v, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(900);
};
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true }); };
// Les rangées « À envoyer » : leur clé (`data-vn-rang`) ramenée au n° de transaction qu'elle porte.
const lireEnvoyer = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang]')].map((x) => { const c = x.getAttribute('data-vn-rang') || ''; const m = c.match(/96\d\d/); return m ? m[0] : c; }).filter(Boolean).sort());
const sain = async (pg, ecran) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${ecran} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m, `${ecran} : l'écran n'est pas tombé sur le garde-fou`, m && m[0]);
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const k of LARGEURS) {
      const vp = { width: k, height: k < 600 ? 844 : 950 };
      console.log(`── ${k} px`);
      { const { ctx, pg, errs } = await ouvrir(b, vp, { tab: 'journee' });
        await essaie('Ma journée', async () => {
          try { await pg.waitForSelector('[data-tuile="envoyer"]', { timeout: 90000, state: 'attached' }); }
          catch (e) { await shot(pg, `envoi-perime-journee-echec-${k}`); throw e; }
          await pg.waitForFunction(() => /à vérifier/i.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
          await pg.waitForTimeout(3000);
          const t = await pg.evaluate(() => { const e = document.querySelector('[data-tuile="envoyer"]'); return e ? { n: e.getAttribute('data-n'), t: e.innerText.replace(/\n/g, ' ') } : null; });
          dit(t && t.n === '1', 'J. Ma journée : « à envoyer » = 1 (la vente relue ce jour) — ni la finalisée, ni les 2 périmées', JSON.stringify(t));
          const txt = await pg.evaluate(() => document.body.innerText);
          dit(/2 ventes à vérifier sur Vinted/.test(txt), 'J. Ma journée dit « 2 ventes à vérifier sur Vinted »', (txt.match(/.{0,40}vérifier.{0,40}/) || [''])[0]);
          const pub = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); } catch (_) { return null; } });
          dit(pub && pub.vinted === 1 && pub.aVerifier === 2, 'C. publié (`vrm_colis_aposter`, cloche et widget) : 1 à envoyer, 2 à vérifier', JSON.stringify(pub && { vinted: pub.vinted, aVerifier: pub.aVerifier }));
          const fig = await pg.evaluate(() => { const t = document.querySelector('[data-tuile="envoyer"]'); if (!t) return null;
            const g = t.querySelector('.sj-n-grand'), p = t.querySelector('.sj-pile');
            const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).display !== 'none');
            const r = (e) => e.getBoundingClientRect(); let chevauche = false;
            if (vis(g) && vis(p)) { const a = r(g), b = r(p); chevauche = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
            return { grand: vis(g), chevauche, uns: (t.innerText.match(/(^|\s)1(\s|$)/g) || []).length }; });
          dit(fig && !fig.grand && !fig.chevauche && fig.uns <= 1, 'J. « À envoyer · 1 » : le nombre écrit une fois, rien ne chevauche la pile', JSON.stringify(fig));
          await shot(pg, `envoi-perime-journee-${k}${SUF}`);
          const lien = await pg.$('[data-sj-a-verifier]');
          dit(!!lien && (await lien.getAttribute('data-sj-a-verifier')) === '2', 'J. « 2 ventes à vérifier sur Vinted » est une rangée touchable');
          if (lien) {
            await lien.click();
            await pg.waitForFunction(() => { const e = document.querySelector('[data-vn-onglet]'); return e && e.getAttribute('data-vn-onglet') === 'toutes'; }, null, { timeout: 30000 }).catch(() => {});
            await pg.waitForFunction(() => document.querySelectorAll('[data-toutes-id]').length >= 1, null, { timeout: 30000 }).catch(() => {});
            await pg.waitForTimeout(1500);
            const ids = await pg.evaluate(() => [...document.querySelectorAll('[data-toutes-id]')].map((e) => e.getAttribute('data-toutes-id')).sort());
            dit(ids.join() === '9601,9602' || ids.join() === '9602', 'J. le toucher ouvre Ventes · Toutes filtrée sur les ventes à vérifier', ids.join());
            await shot(pg, `envoi-perime-averifier-${k}${SUF}`);
          }
          await sain(pg, 'Ma journée');
        });
        dit(errs.length === 0, 'Z. aucune erreur de page (Ma journée)', errs.join(' | ').slice(0, 200));
        await ctx.close(); }
      { const { ctx, pg, errs } = await ouvrir(b, vp, { tab: 'cat_ventes' });
        await essaie('Ventes', async () => {
          // « À envoyer » (Colis vit dans Ventes depuis le 24 nov.) : la vente relue ce jour seule.
          await pg.waitForFunction((t) => document.body.innerText.includes(t), TITRE, { timeout: 90000 });
          await pg.waitForSelector('[data-colis-onglet-choix="toutes"]', { timeout: 30000, state: 'attached' });
          await onglet(pg, 'envoyer');
          await pg.waitForFunction(() => document.querySelectorAll('[data-vn-rang]').length >= 1, null, { timeout: 20000 }).catch(() => {});
          await pg.waitForTimeout(2500);
          const A = await lireEnvoyer(pg);
          dit(A.join() === '9603', 'A. « À envoyer » : 9603 seule — 9601 (finalisée), 9602 et 9604 (périmées) n’y sont pas', A.join());
          await shot(pg, `envoi-perime-colis-${k}${SUF}`);
          await onglet(pg, 'toutes');
          await pg.waitForFunction(() => /À vérifier/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
          await pg.waitForTimeout(2500);
          const t = await pg.evaluate(() => document.body.innerText);
          const av = (t.match(/À vérifier/g) || []).length;
          dit(av >= 1, 'V. Ventes : la vente périmée dit « À vérifier » (plus « À expédier »)', `« À vérifier » ×${av}`);
          await shot(pg, `envoi-perime-ventes-${k}${SUF}`);
          await sain(pg, 'Ventes');
        });
        dit(errs.length === 0, 'Z. aucune erreur de page (Ventes)', errs.join(' | ').slice(0, 200));
        await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ envoi périmé : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ envoi périmé : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
srv.listen(PORT);
