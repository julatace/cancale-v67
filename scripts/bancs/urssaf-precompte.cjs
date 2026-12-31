// ═══════════════════════════════════════════════════════════════════════════
// BANC : « DÉJÀ PAYÉ PAR eBAY · RESTE À DÉCLARER » (22 déc., précompte URSSAF, comptes PRO)
//        (BANC_PORT=6351 node scripts/bancs/urssaf-precompte.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js ; les faits : docs/passation/2026-12-22-urssaf-precompte.md.
// L'app ENTIÈRE (dist/), horloge au 10 février 2027, données INVENTÉES (dépôt public), base à la forme réelle :
// `main.vinted_urssaf_mois` (la ligne publiée, avec le CA eBay PAR COMPTE), `main.vrm_urssaf_precompte` (ce qu'il a
// recopié de son espace URSSAF), le registre `ebay_comptes` (projection `comptes:data->comptes`, type LU par compte).
// Il MESURE (data-*, nombres en centimes, jamais un libellé) :
//   P1  compte eBay PRO + compte eBay PARTICULIER, prélèvement de janvier recopié (49,20 €) :
//       « déjà payé » = 4920 (LU, recopié), reste = total − CA du compte pro = 100000 − 40000 = 60000, rien « à vérifier » ;
//   P2  même chose SANS rien recopié : « déjà payé » vide (« — », jamais 0), le CA du compte pro « à vérifier »,
//       reste « au moins » 60000 ;
//   P3  compte eBay PARTICULIER seul : la carte ne s'affiche pas (rien ne change pour les particuliers) ;
//   P5  Vinted PRO (profil `business` LU) + Vinted particulier + eBay particulier, prélèvement Vinted recopié : déjà payé 3720,
//       reste 70000 ; P6  le même profil SANS le champ (« pas su ») : 30000 « à vérifier », déjà payé « — ».
//   P4  le geste « Recopier depuis mon espace URSSAF » écrit `vrm_urssaf_precompte` dans `main` (son toucher), et le
//       montant écrit est celui tapé, jamais un calcul.
// Aux deux tailles (390 tactile, 1512). `SHOTS=dossier` : captures à REGARDER (§6.2).
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { allerSegment } = require('./_compta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6351;
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = '2027-02-10T10:00:00+01:00';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'atelier_test', domain: 'www.vinted.fr', updated_at: '2027-02-10T08:00:00Z' }];
const CLE_PERSO = 'a1b2c3d4e5f60718';
// Janvier 2027 : 1 000 € reçus — Vinted 500, eBay 500 (compte pro « principal » 400, compte particulier 100).
// (22 déc., Vinted comme eBay) le CA Vinted PAR COMPTE (`vinted`), comme eBay ; par défaut le compte 111, particulier.
const ligne = (ebayDetail, vintedDetail = { '111': { n: 3, ca: 500 } }) => ({ at: Date.parse('2027-02-10T07:00:00Z'), mois: [
  { ym: '2027-01', ca: 1000, n: 6, par: { Vinted: { n: 3, ca: 500 }, eBay: { n: 3, ca: 500 } }, ebay: ebayDetail, vinted: vintedDetail },
], aDater: { n: 0, ca: 0, par: {} }, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'nonRelie' } });
const DETAIL_DEUX = { principal: { n: 2, ca: 400 }, [CLE_PERSO]: { n: 1, ca: 100 } };
const REG_DEUX = [{ principal: true, pseudo: 'atelier_pro', type: 'pro' }, { cle: CLE_PERSO, pseudo: 'atelier_perso', type: 'particulier' }];
const REG_PARTICULIER = [{ principal: true, pseudo: 'atelier_perso', type: 'particulier' }];
// Les profils Vinted (la forme réelle : `payload.user.business`, mesurée le 22 déc. — 17 false, 3 true, 2 sans le champ).
const PROFIL = (uid, login, business) => ({ id: `harvest_${uid}_profile`, data: { uid, payload: { user: { login, ...(business === undefined ? {} : { business, business_account: business ? { id: 9 } : null, business_account_id: business ? 9 : null }) } } } });
const PROFILS_PART = [PROFIL('111', 'atelier_test', false)];
const mainDe = (extra = {}) => ({ vinted_regime: 'micro', vinted_urssaf_taux: 12.3, vinted_urssaf_freq: 'mensuel', ...extra });

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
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
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  if (opts.clair) await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} });   // sinon : sombre (le défaut)
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const ROWS = [{ id: 'ebay_comptes', data: { comptes: opts.registre } }, { id: 'ebay_orders', data: { orders: [] } }, { id: 'lbc_ventes', data: { ventes: {} } }, ...(opts.profils || PROFILS_PART)];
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
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs };
}
const ouvrirDeclarer = async (pg) => {
  await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('[data-compta-urssaf],[data-arg-pilules]') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  await allerSegment(pg, 'declarer', { attendre: 8000 });
  await pg.waitForSelector('[data-precompte]', { timeout: 9000 }).catch(() => {});
  await pg.waitForTimeout(800);
};
const carte = (pg) => pg.evaluate(() => {
  const e = [...document.querySelectorAll('[data-precompte]')].find((x) => x.checkVisibility ? x.checkVisibility() : true) || document.querySelector('[data-precompte]');
  if (!e) return null;
  const a = (s, n) => { const x = e.querySelector(s); return x ? x.getAttribute(n) : null; };
  return { etat: e.getAttribute('data-precompte-etat'), deja: a('[data-precompte-deja]', 'data-precompte-deja'), reste: a('[data-precompte-reste]', 'data-precompte-reste'),
    partiel: a('[data-precompte-reste]', 'data-precompte-partiel'), aVerifier: a('[data-precompte-averifier]', 'data-precompte-averifier'),
    cumul: a('[data-precompte-cumul]', 'data-precompte-cumul'), moisCot: a('[data-precompte-mois="2027-01"]', 'data-precompte-mois-cot') };
});
// (31 déc., cotisations 2027) Le montant À DÉCLARER du guide, l'estimé, et l'état de chaque compte.
const guide = (pg) => pg.evaluate(() => { const vis = (s) => [...document.querySelectorAll(s)].find((x) => (x.checkVisibility ? x.checkVisibility() : true)) || document.querySelector(s); const g = vis('[data-dg-ca]'), e = vis('[data-precompte]'), d = e && e.querySelector('[data-precompte-estime]');
  return { ca: g && g.getAttribute('data-dg-ca'), rien: e && !e.querySelector('[data-retenue-choix]') && e.querySelector('[data-precompte-rien]') ? e.querySelector('[data-precompte-rien]').getAttribute('data-precompte-rien') : '', dues: e ? [...e.querySelectorAll('[data-precompte-due]')].map((x) => x.getAttribute('data-precompte-due')) : [], ouvert: !!(e && e.querySelector('[data-precompte-ouvert] .upc-moins')), copier: !!vis('[data-dg-copier]'), taux: e && e.querySelector('[data-retenue-taux]') ? e.querySelector('[data-retenue-taux]').value + '|' + e.querySelector('[data-retenue-taux]').placeholder : null, tete: e ? (e.querySelector('header .gx-couv') || {}).textContent : '', grands: e ? [...e.querySelectorAll('[data-precompte-grand] b')].map((x) => getComputedStyle(x).fontSize) : [], cotis: (vis('[data-dg-cotis]') || { getAttribute: () => null }).getAttribute('data-dg-cotis'), ym: e && e.getAttribute('data-precompte-ym'), estime: d && d.getAttribute('data-precompte-estime'), deja: d && d.getAttribute('data-precompte-deja'),
    comptes: e ? Object.fromEntries([...e.querySelectorAll('[data-retenue-compte]')].map((x) => [x.getAttribute('data-retenue-compte'), x.getAttribute('data-retenue-etat')])) : null, chips: e ? [...e.querySelectorAll('[data-precompte-choix-mois]')].map((x) => x.getAttribute('data-precompte-choix-mois')) : [] }; });
const sain = async (pg, quoi, errs) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${quoi} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m && !errs.length, `${quoi} : l'écran n'est pas tombé sur le garde-fou, aucune erreur de page`, (m && m[0]) || errs.join(' | ').slice(0, 200));
  dit(!/encaiss/i.test(r.t), `${quoi} : jamais « encaissé » à l'écran`);
};
const capture = async (pg, nom) => {
  if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
  const el = pg.locator('[data-precompte]').filter({ visible: true }).first();
  if (await el.count()) { await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); }
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {});
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const T = `${vp.width} px`;
      console.log(`── ${T}`);
      await essaie(`P1 ${T}`, async () => {
        const opts = { registre: REG_DEUX, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX), vrm_urssaf_precompte: { '2027-01': { eBay: { ca: 410, cot: 49.2, at: Date.parse('2027-02-05T10:00:00Z') } } } }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg);
        const c = await carte(pg);
        dit(c && c.deja === '4920', `P1 ${T} : « déjà payé par eBay » = les cotisations RECOPIÉES (49,20 €)`, JSON.stringify(c));
        dit(c && c.reste === '60000' && !c.partiel && !c.aVerifier, `P1 ${T} : reste à déclarer = 1 000 − 400 (compte pro) = 600 €, rien « à vérifier » (le compte particulier reste à déclarer)`, JSON.stringify(c));
        // (29 déc., revue argent n° 9) un seul mois recopié : le cumul (= le « déjà payé ») ne s'écrit pas une seconde fois ; janvier garde SA valeur.
        dit(c && c.cumul === null && c.deja === '4920' && c.moisCot === '4920', `P1 ${T} : statistiques : janvier = 49,20 €, le cumul égal au « déjà payé » n'est pas répété`, JSON.stringify(c));
        await sain(pg, `P1 ${T}`, errs);
        await capture(pg, `p1-pro-et-particulier-${vp.width}`);
        await ctx.close();
      });
      await essaie(`P2 ${T}`, async () => {
        const opts = { registre: REG_DEUX, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX) }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg);
        const c = await carte(pg);
        dit(c && c.deja === '', `P2 ${T} : rien recopié ⇒ « déjà payé » = « — » (jamais 0)`, JSON.stringify(c));
        dit(c && c.aVerifier === '40000' && c.reste === '60000' && c.partiel === '1', `P2 ${T} : le CA du compte pro « à vérifier » (400 €), reste « au moins » 600 €`, JSON.stringify(c));
        await sain(pg, `P2 ${T}`, errs);
        await capture(pg, `p2-rien-recopie-${vp.width}`);
        // P4 : le geste « Recopier » écrit ce qu'il tape, dans `main`.
        const bouton = pg.locator('[data-precompte-recopier]').filter({ visible: true }).first();
        dit(await bouton.count() > 0, `P4 ${T} : le geste « Recopier depuis mon espace URSSAF » est là`);
        if (await bouton.count()) {
          if (vp.width < 600) await bouton.tap(); else await bouton.click();
          await pg.locator('[data-precompte-champ-cot]').first().fill('51,30');
          await pg.locator('[data-precompte-champ-ca]').first().fill('415');
          await capture(pg, `p4-formulaire-${vp.width}`);
          const ok = pg.locator('[data-precompte-enregistrer]').first();
          if (vp.width < 600) await ok.tap(); else await ok.click();
          await pg.waitForFunction(() => { const e = document.querySelector('[data-precompte-deja]'); return e && e.getAttribute('data-precompte-deja') === '5130'; }, null, { timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(1500);
          const c2 = await carte(pg);
          dit(c2 && c2.deja === '5130' && c2.reste === '60000' && !c2.aVerifier, `P4 ${T} : après le geste, « déjà payé » = 51,30 € TAPÉ, reste 600 €, plus rien à vérifier`, JSON.stringify(c2));
          const r = opts.main && opts.main.vrm_urssaf_precompte && opts.main.vrm_urssaf_precompte['2027-01'] && opts.main.vrm_urssaf_precompte['2027-01'].eBay;
          dit(r && r.cot === 51.3 && r.ca === 415, `P4 ${T} : écrit dans son compte (main.vrm_urssaf_precompte), les montants tapés`, JSON.stringify(r || null));
          await capture(pg, `p4-apres-${vp.width}`);
        }
        await ctx.close();
      });
      await essaie(`P3 ${T}`, async () => {
        const opts = { registre: REG_PARTICULIER, main: mainDe({ vinted_urssaf_mois: ligne({ principal: { n: 3, ca: 500 } }) }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg);
        await pg.waitForTimeout(2500);
        const c = await carte(pg);
        const urssaf = await pg.evaluate(() => !!document.querySelector('[data-compta-urssaf]'));
        dit(urssaf && c === null, `P3 ${T} : compte eBay particulier seul ⇒ aucune carte précompte (la carte URSSAF est là, témoin)`, JSON.stringify({ urssaf, c }));
        await sain(pg, `P3 ${T}`, errs);
        await capture(pg, `p3-particulier-${vp.width}`);
        await ctx.close();
      });
      // ── VINTED PRO, comme eBay : eBay particulier (500) ; Vinted pro 222 (300) + Vinted particulier 111 (200).
      const LIGNE_V = ligne({ principal: { n: 3, ca: 500 } }, { '222': { n: 2, ca: 300 }, '111': { n: 1, ca: 200 } });
      for (const clair of [false, true]) await essaie(`P5 ${T}${clair ? ' clair' : ''}`, async () => {
        const opts = { clair, registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)],
          main: mainDe({ vinted_urssaf_mois: LIGNE_V, vrm_urssaf_precompte: { '2027-01': { Vinted: { ca: 305, cot: 37.2, at: Date.parse('2027-02-05T10:00:00Z') } } } }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg);
        const c = await carte(pg);
        dit(c && c.deja === '3720' && c.reste === '70000' && !c.partiel && !c.aVerifier, `P5 ${T} : Vinted PRO (profil business LU) : déjà payé 37,20 € recopié, reste 700 € (eBay particulier 500 + Vinted particulier 200)`, JSON.stringify(c));
        await sain(pg, `P5 ${T}`, errs);
        await capture(pg, `p5-vinted-pro-${vp.width}-${clair ? 'clair' : 'sombre'}`);
        await ctx.close();
      });
      await essaie(`P6 ${T}`, async () => {
        const opts = { registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', undefined)], main: mainDe({ vinted_urssaf_mois: LIGNE_V }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg);
        const c = await carte(pg);
        dit(c && c.deja === '' && c.aVerifier === '30000' && c.reste === '70000' && c.partiel === '1', `P6 ${T} : Vinted « pas su » (profil sans le champ) ⇒ ni pro ni particulier : 300 € « à vérifier », reste « au moins » 700 €, déjà payé « — »`, JSON.stringify(c));
        await sain(pg, `P6 ${T}`, errs);
        await capture(pg, `p6-vinted-pas-su-${vp.width}`);
        await ctx.close();
      });
      // ── (31 déc.) L'HORLOGE DE 2027 : 31 déc., 1er janv., 1er févr., 1er avr. Vinted pro 222, Vinted particulier 111.
      const PROS = [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)];
      const M27 = (ym, pro, part) => ({ ym, ca: pro + part, n: 3, par: { Vinted: { n: 3, ca: pro + part } }, vinted: { 222: { n: 2, ca: pro }, 111: { n: 1, ca: part } } });
      const L27 = (at, ...mois) => ({ at: Date.parse(at), mois, aDater: { n: 0, ca: 0, par: {} }, sources: { Vinted: 'lu', Leboncoin: 'nonRelie', eBay: 'nonRelie', Vestiaire: 'nonRelie' } });
      const NOV = M27('2026-11', 300, 60), DEC = M27('2026-12', 400, 100), JAN = M27('2027-01', 600, 150), FEV = M27('2027-02', 300, 0), MAR = M27('2027-03', 200, 40);
      const OUI = { 'Vinted:222': { '2027-01': { e: 'oui', taux: 13.4, at: 1 } } };
      for (const [nom, at, attendu] of [['31 décembre', '2026-12-31T18:00:00+01:00', null], ['1er janvier', '2027-01-01T09:00:00+01:00', '2027-01']]) await essaie(`C ${nom} ${T}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: L27(at, NOV, DEC), ...(attendu ? {} : { vrm_urssaf_retenues: OUI }) }) });
        await ouvrirDeclarer(pg); const g = await guide(pg);
        dit(g.ca === '50000', `C ${nom} ${T} : décembre se déclare en entier (500 €), réponse posée ou non`, JSON.stringify(g));
        dit(attendu ? g.ym === attendu && g.rien && !('Vinted:111' in g.comptes) : g.ym == null, `C ${nom} ${T} : ${attendu ? '« Rien à faire aujourd’hui », aucune question' : 'aucune carte avant le 1er janvier 2027'}`, JSON.stringify(g));
        if (attendu) dit(g.rien === 'due' && g.dues.join() === 'en_retard,a_declarer', `C ${nom} ${T} : novembre pas noté et décembre dû passent avant « rien à faire pour 2027 »`, JSON.stringify(g));
        if (attendu) { const h = await pg.evaluate(() => [...document.querySelectorAll('[data-precompte-due]')].map((x) => x.getBoundingClientRect().height)); dit(h.length === 2 && h.every((x) => x >= 44 && x <= 60), `C ${nom} ${T} : une ligne par mois dû, qui se touche`, JSON.stringify(h)); }
        await sain(pg, `C ${nom} ${T}`, errs); await capture(pg, `c-${attendu ? '01-janv' : '31-dec'}-${vp.width}`); await ctx.close();
      });
      await essaie(`C 1er février ${T}`, async () => {
        const at = '2027-02-01T09:00:00+01:00', opts = { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: L27(at, DEC, JAN), vrm_urssaf_declare: { '2026-12': { ids: ['x'], n: 3, ca: 500, regle: 'versement', at: Date.parse('2027-01-10T10:00:00Z') } } }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg); let g = await guide(pg);
        dit(g.ca === '15000' && g.deja === '' && g.comptes['Vinted:222'] === '', `C 1er février ${T} : sans réponse, 150 € sûrs, le compte pro attend sa réponse`, JSON.stringify(g));
        dit(g.ouvert && !g.copier, `C 1er février ${T} : la question ouverte, 150 € n'est qu'un minimum : « au moins », rien à copier`, JSON.stringify(g));
        dit(g.grands.length === 2 && g.grands[0] === g.grands[1], `C 1er février ${T} : « reste à déclarer » et « déjà prélevé », deux chiffres de même taille`, JSON.stringify(g.grands));
        await capture(pg, `c-01-fevr-question-${vp.width}`);
        await pg.locator('[data-retenue-compte="Vinted:222"] [data-retenue-choix="oui"]').filter({ visible: true }).first().click(); await pg.waitForTimeout(900);
        g = await guide(pg); dit(g.ca === '15000' && g.estime === '7380' && g.deja === '' && g.cotis === '1845', `C 1er février ${T} : « il prélève » ⇒ reste 150 €, 73,80 € ESTIMÉS (jamais « lus »), 18,45 € à payer`, JSON.stringify(g));
        dit(g.taux === '|—' && !g.ouvert && g.copier, `C 1er février ${T} : le taux reste vide tant qu'il ne l'a pas tapé, « au moins » est parti`, JSON.stringify(g));
        const tx = pg.locator('[data-retenue-taux]').filter({ visible: true }).first(); await tx.fill('13,4'); await tx.press('Enter'); await pg.waitForTimeout(1500);
        g = await guide(pg); dit(g.estime === '8040' && g.ca === '15000', `C 1er février ${T} : SON taux (13,4 %) ⇒ 80,40 €`, JSON.stringify(g));
        const r = opts.main.vrm_urssaf_retenues && opts.main.vrm_urssaf_retenues['Vinted:222'] && opts.main.vrm_urssaf_retenues['Vinted:222']['2027-01']; dit(r && r.e === 'oui' && r.taux === 13.4, `C 1er février ${T} : la réponse est écrite dans SON compte`, JSON.stringify(r || null));
        await sain(pg, `C 1er février ${T}`, errs); await capture(pg, `c-01-fevr-${vp.width}`);
        await pg.locator('[data-retenue-changer]').filter({ visible: true }).first().click(); await pg.locator('[data-retenue-compte="Vinted:222"] [data-retenue-choix="sans"]').filter({ visible: true }).first().click(); await pg.waitForTimeout(900);
        g = await guide(pg); dit(g.ca === '75000' && g.estime === '0', `C 1er février ${T} : « aucun taux ce mois-ci » ⇒ les 750 € sont à déclarer`, JSON.stringify(g)); await ctx.close();
      });
      await essaie(`C 1er avril ${T}`, async () => {
        const at = '2027-04-01T09:00:00+02:00', J = { ...JAN, vinted: { ...JAN.vinted, 222: { n: 2, ca: 600, ret: { n: 1, ca: 400, c: 5360 } } } };
        const { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: { ...mainDe({ vinted_urssaf_mois: L27(at, J, FEV, MAR), vrm_urssaf_retenues: OUI }), vinted_urssaf_freq: 'trimestriel' } });
        await ouvrirDeclarer(pg); let g = await guide(pg);
        dit(g.ca === '19000' && g.chips.length === 3, `C 1er avril ${T} : trimestre, 190 € à déclarer sur 1 290 € reçus, trois mois à voir`, JSON.stringify(g));
        await pg.locator('[data-precompte-choix-mois="2027-01"]').filter({ visible: true }).first().click(); await pg.waitForTimeout(500);
        g = await guide(pg); dit(g.deja === '5360' && g.estime === '2680' && g.comptes['Vinted:222'] === 'lu' && /2027/.test(g.tete) && /janv/i.test(g.tete), `C 1er avril ${T} : janvier choisi ⇒ l'en-tête et les deux chiffres sont ceux de janvier : 53,60 € LUS, 26,80 € estimés à part`, JSON.stringify(g));
        await sain(pg, `C 1er avril ${T}`, errs); await capture(pg, `c-01-avr-${vp.width}`); await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ urssaf-precompte : ${ko} rouge(s)` : '\n✅ urssaf-precompte : tout est vert');
  process.exit(ko ? 1 : 0);
})();
