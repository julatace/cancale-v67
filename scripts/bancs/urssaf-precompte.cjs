// ═══════════════════════════════════════════════════════════════════════════
// BANC : « DÉJÀ PAYÉ PAR eBAY · RESTE À DÉCLARER » (22 déc., précompte URSSAF, comptes PRO)
//        (BANC_PORT=6351 node scripts/bancs/urssaf-precompte.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js ; les faits : docs/passation/2026-12-22-urssaf-precompte.md.
// L'app ENTIÈRE (dist/), horloge au 10 février 2027, données INVENTÉES (dépôt public), base à la forme réelle :
// `main.vinted_urssaf_mois` (la ligne publiée, avec le CA eBay PAR COMPTE), `main.vrm_urssaf_precompte` (ce qu'il a
// recopié de son espace URSSAF), le registre `ebay_comptes` (projection `comptes:data->comptes`, type LU par compte).
// Il MESURE (data-*, nombres en centimes, jamais un libellé) :
//   P1  eBay PRO + eBay particulier, prélèvement recopié (49,20 €) : payé 4920 LU, 600 € de ventes restent ;
//   P2  rien recopié : la question ; « Je ne sais pas » ⇒ « au moins », eBay « à vérifier », jamais un montant ; P4 « Oui », puis le montant
//       de son espace URSSAF tapé ⇒ LU, écrit dans `main` ;   P3  particulier seul : ni question ni rangée de site ;
//   P5  Vinted PRO recopié (37,20 €), clair et sombre ; P6  type « pas su » : la question, jamais un compte supposé ;
//   C   l'horloge : 31 déc., 1er janv. (décembre 2026 en entier), 1er févr. (question, oui, taux, changer, non ; déclaré ⇒ « Tout est en
//       règle » ; retenue sur un virement), 1er avr. (trimestre).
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
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-cot]')].some((x) => x.getClientRects().length), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(900);
};
// L'écran « Cotisations » tel que rendu : son état, ses nombres (centimes), ses rangées, son bouton.
const vue = (pg) => pg.evaluate(() => {
  const vus = (s, r = document) => [...r.querySelectorAll(s)].filter((x) => x.getClientRects().length), e = vus('[data-cot]')[0]; if (!e) return { etat: null };
  const a = (n) => e.getAttribute(n), g = vus('[data-cot-geste]', e)[0], t = vus('[data-cot-toi]', e)[0], h = (x) => (x ? Math.round(x.getBoundingClientRect().height) : 0), c = vus('.cot-centre', e)[0];
  return { etat: a('data-cot'), compte: a('data-cot-compte'), ym: a('data-cot-ym'), non: a('data-cot-non') === '1', periode: a('data-cot-periode-vue'), reste: a('data-cot-reste'), ventes: a('data-cot-ventes'), moins: a('data-cot-moins') === '1', paye: a('data-cot-paye'), approx: a('data-cot-approx') === '1',
    sites: Object.fromEntries(vus('[data-cot-site]', e).map((x) => [x.getAttribute('data-cot-site'), [x.getAttribute('data-cot-source'), x.getAttribute('data-cot-lu') || '', x.getAttribute('data-cot-estime') || ''].join('|')])), toi: t ? t.getAttribute('data-cot-toi') : null, geste: g ? g.getAttribute('data-cot-geste') : null,
    part: e.querySelector('[data-cot-part]') ? Number(e.querySelector('[data-cot-part]').getAttribute('data-cot-part')) : null, suivante: vus('[data-cot-suivante]', e).map((x) => x.getAttribute('data-cot-suivante'))[0] || null, pleins: vus('.cot-b.is-plein', e).length, hG: h(g), hR: vus('.cot-r', e).map(h), centre: c ? c.innerText : '', choix: vus('[data-cot-choix]', e).map((x) => h(x)) };
});
const toucher = async (pg, s) => { const l = pg.locator(s).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 8000 }); await pg.waitForTimeout(700); };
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

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const T = `${vp.width} px`;
      console.log(`── ${T}`);
      const tel = vp.width < 600, J_ = (x) => JSON.stringify(x);
      await essaie(`P1 ${T}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { registre: REG_DEUX, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX), vrm_urssaf_precompte: { '2027-01': { eBay: { ca: 410, cot: 49.2, at: Date.parse('2027-02-05T10:00:00Z') } } } }) });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.etat === 'reste' && c.sites.eBay === 'lu|4920|0' && c.paye === '4920' && !c.approx, `P1 ${T} : payé par eBay = les cotisations RECOPIÉES (49,20 €), lues`, J_(c));
        dit(c.ventes === '60000' && c.reste === '7380' && !c.moins && c.geste === 'declarer' && !c.sites.Vinted, `P1 ${T} : 600 € de ventes à déclarer (1 000 − 400), 73,80 € à payer ; le compte particulier n'a pas de rangée`, J_(c));
        dit(Math.abs(c.part - 0.4) < 0.002, `P1 ${T} : l'anneau montre la part payée (49,20 sur 123,00)`, String(c.part));
        dit(c.pleins === 1 && c.hG >= 48 && c.hR.every((h) => h >= 76), `P1 ${T} : UN bouton, des rangées au dessin (78 px)`, J_([c.pleins, c.hG, c.hR]));
        await toucher(pg, '[data-cot-site="eBay"]'); dit(await pg.locator('[data-cot-detail="eBay"] [data-precompte-note="4920"]').count() === 1, `P1 ${T} : toucher la rangée montre le montant noté, et de quoi le retirer`); await capture(pg, `p1-detail-${vp.width}`);
        await sain(pg, `P1 ${T}`, errs); await ctx.close();
      });
      await essaie(`P2 ${T}`, async () => {
        const opts = { registre: REG_DEUX, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX) }) }, { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg); let c = await vue(pg);
        dit(c.etat === 'question' && c.compte === 'eBay:principal' && c.ym === '2027-01' && c.choix.length === 3 && c.choix.every((h) => h >= 44), `P2 ${T} : rien de lu ⇒ la question, pour le compte pro seul, trois réponses`, J_(c));
        await toucher(pg, '[data-cot-choix="nsp"]'); c = await vue(pg);
        dit(c.etat === 'reste' && c.moins && c.ventes === '60000' && c.sites.eBay === 'averifier||' && c.paye === '' && c.geste === 'repondre', `P2 ${T} : « Je ne sais pas » ⇒ « au moins », eBay à vérifier, rien de payé supposé ; le bouton propose de répondre`, J_(c));
        await capture(pg, `p2-pas-su-${vp.width}`);
        await toucher(pg, '[data-cot-geste="repondre"]'); await toucher(pg, '[data-cot-choix="oui"]'); c = await vue(pg);
        dit(c.sites.eBay === 'estime||4920' && c.approx && !c.moins && /7\s?3,80/.test(c.centre), `P2 ${T} : « Oui » ⇒ 49,20 € ESTIMÉS, jamais dits lus`, J_(c));
        await toucher(pg, '[data-cot-site="eBay"]'); await pg.locator('[data-precompte-champ-cot]').filter({ visible: true }).first().fill('51,30'); await pg.locator('[data-precompte-champ-ca]').filter({ visible: true }).first().fill('415');
        await capture(pg, `p4-formulaire-${vp.width}`); await toucher(pg, '[data-precompte-enregistrer]'); await pg.waitForTimeout(1500); c = await vue(pg);
        dit(c.sites.eBay === 'lu|5130|0' && c.ventes === '60000', `P4 ${T} : le montant TAPÉ remplace l'estimation (51,30 €), 600 € restent`, J_(c));
        const r = opts.main && opts.main.vrm_urssaf_precompte && opts.main.vrm_urssaf_precompte['2027-01'] && opts.main.vrm_urssaf_precompte['2027-01'].eBay;
        dit(r && r.cot === 51.3 && r.ca === 415, `P4 ${T} : écrit dans son compte (main.vrm_urssaf_precompte), les montants tapés`, J_(r || null));
        await sain(pg, `P2 ${T}`, errs); await ctx.close();
      });
      await essaie(`P3 ${T}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { registre: REG_PARTICULIER, main: mainDe({ vinted_urssaf_mois: ligne({ principal: { n: 3, ca: 500 } }) }) });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.etat === 'reste' && c.ventes === '100000' && !Object.keys(c.sites).length && c.part === 0, `P3 ${T} : comptes particuliers ⇒ aucune question, tout reste à déclarer`, J_(c));
        await sain(pg, `P3 ${T}`, errs); await ctx.close();
      });
      // ── VINTED PRO, comme eBay : eBay particulier (500) ; Vinted pro 222 (300) + Vinted particulier 111 (200).
      const LIGNE_V = ligne({ principal: { n: 3, ca: 500 } }, { '222': { n: 2, ca: 300 }, '111': { n: 1, ca: 200 } });
      for (const clair of [false, true]) await essaie(`P5 ${T}${clair ? ' clair' : ''}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { clair, registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)],
          main: mainDe({ vinted_urssaf_mois: LIGNE_V, vrm_urssaf_precompte: { '2027-01': { Vinted: { ca: 305, cot: 37.2, at: Date.parse('2027-02-05T10:00:00Z') } } } }) });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.sites.Vinted === 'lu|3720|0' && c.ventes === '70000' && !c.moins, `P5 ${T} : Vinted PRO : 37,20 € recopiés, 700 € restent (eBay particulier 500 + Vinted particulier 200)`, J_(c));
        await sain(pg, `P5 ${T}`, errs); await capture(pg, `p5-vinted-pro-${vp.width}-${clair ? 'clair' : 'sombre'}`); await ctx.close();
      });
      await essaie(`P6 ${T}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', undefined)], main: mainDe({ vinted_urssaf_mois: LIGNE_V }) });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.etat === 'question' && c.compte === 'Vinted:222', `P6 ${T} : type « pas su » (profil sans le champ) ⇒ la question, ni pro ni particulier supposé`, J_(c));
        await sain(pg, `P6 ${T}`, errs); await ctx.close();
      });
      // ── (31 déc.) L'HORLOGE DE 2027. Vinted pro 222, Vinted particulier 111.
      const PROS = [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)];
      const M27 = (ym, pro, part) => ({ ym, ca: pro + part, n: 3, par: { Vinted: { n: 3, ca: pro + part } }, vinted: { 222: { n: 2, ca: pro }, 111: { n: 1, ca: part } } });
      const L27 = (at, ...mois) => ({ at: Date.parse(at), mois, aDater: { n: 0, ca: 0, par: {} }, sources: { Vinted: 'lu', Leboncoin: 'nonRelie', eBay: 'nonRelie', Vestiaire: 'nonRelie' } });
      const NOV = M27('2026-11', 300, 60), DEC = M27('2026-12', 400, 100), JAN = M27('2027-01', 600, 150), FEV = M27('2027-02', 300, 0), MAR = M27('2027-03', 200, 40);
      const OUI = { 'Vinted:222': { '2027-01': { e: 'oui', taux: 13.4, at: 1 } } }, FAITE = (ym, ca, at) => ({ [ym]: { ids: ['x'], n: 3, ca, regle: 'versement', at: Date.parse(at) } });
      for (const [nom, at] of [['31 décembre', '2026-12-31T18:00:00+01:00'], ['1er janvier', '2027-01-01T09:00:00+01:00']]) await essaie(`C ${nom} ${T}`, async () => {
        const { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: L27(at, NOV, DEC), vrm_urssaf_retenues: OUI }) });
        await ouvrirDeclarer(pg); let c = await vue(pg); const due = nom[0] === '3' ? ['2026-11', '36000', '4428'] : ['2026-12', '50000', '6150'];
        dit(c.etat === 'reste' && c.periode === due[0] && c.ventes === due[1] && c.reste === due[2] && !Object.keys(c.sites).length && c.geste === 'declarer', `C ${nom} ${T} : la déclaration de 2026 en entier (${due[1]} c), sans prélèvement ni question, réponse posée ou non`, J_(c));
        const per = await pg.evaluate(() => [...(document.querySelector('[data-cot-periode]') || { options: [] }).options].map((o) => o.value)); dit(per.includes('2026-11') && per.includes('2026-12'), `C ${nom} ${T} : novembre et décembre se choisissent en haut`, J_(per));
        await sain(pg, `C ${nom} ${T}`, errs); await capture(pg, `c-${due[0]}-${vp.width}`); await ctx.close();
      });
      await essaie(`C 1er février ${T}`, async () => {
        const at = '2027-02-01T09:00:00+01:00', opts = { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: L27(at, DEC, JAN), vrm_urssaf_declare: FAITE('2026-12', 500, '2027-01-10T10:00:00Z') }) };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrirDeclarer(pg); let c = await vue(pg);
        dit(c.etat === 'question' && c.compte === 'Vinted:222' && !/\d+,\d\d/.test(c.centre), `C 1er février ${T} : la question d'abord, aucun montant`, J_(c)); await capture(pg, `c-01-fevr-question-${vp.width}`);
        await toucher(pg, '[data-cot-choix="oui"]'); c = await vue(pg);
        dit(c.ventes === '15000' && c.reste === '1845' && c.sites.Vinted === 'estime||7380' && c.approx && !c.moins, `C 1er février ${T} : « Oui » ⇒ 150 € à déclarer, 18,45 € à payer, 73,80 € ESTIMÉS (jamais lus)`, J_(c)); await capture(pg, `c-01-fevr-${vp.width}`);
        await toucher(pg, '[data-cot-site="Vinted"]'); const tx = pg.locator('[data-retenue-taux]').filter({ visible: true }).first(); dit((await tx.inputValue()) === '', `C 1er février ${T} : le taux reste vide tant qu'il ne l'a pas tapé`);
        await tx.fill('13,4'); await tx.press('Enter'); await pg.waitForTimeout(1500); c = await vue(pg); dit(c.sites.Vinted === 'estime||8040' && c.ventes === '15000', `C 1er février ${T} : SON taux (13,4 %) ⇒ 80,40 €`, J_(c));
        const r = opts.main.vrm_urssaf_retenues && opts.main.vrm_urssaf_retenues['Vinted:222'] && opts.main.vrm_urssaf_retenues['Vinted:222']['2027-01']; dit(r && r.e === 'oui' && r.taux === 13.4, `C 1er février ${T} : la réponse est écrite dans SON compte`, J_(r || null));
        await toucher(pg, '[data-retenue-changer]'); await toucher(pg, '[data-cot-choix="non-pourquoi"]'); c = await vue(pg); dit(c.etat === 'question' && c.non, `C 1er février ${T} : « Changer », puis « Non » demande pourquoi`, J_(c));
        await toucher(pg, '[data-cot-choix="sans"]'); c = await vue(pg); dit(c.ventes === '75000' && c.sites.Vinted === 'rien||' && c.part === 0, `C 1er février ${T} : « aucun taux ce mois-ci » ⇒ les 750 € sont à déclarer`, J_(c));
        // Le bouton ouvre le pas-à-pas : copier, où, « J'ai déclaré » ; le retour ramène à l'anneau.
        await toucher(pg, '[data-cot-geste="declarer"]'); const p = await pg.evaluate(() => { const v = (s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).length; return [v('[data-dg-copier="750"]'), v('[data-dg-lien]'), v('[data-dg-declare="2027-01"]'), v('[data-cot]')]; });
        dit(p.join() === '1,1,1,0', `C 1er février ${T} : « Déclarer » ouvre le pas-à-pas (copier 750, le site officiel, « J'ai déclaré »)`, J_(p)); await capture(pg, `c-01-fevr-pas-${vp.width}`);
        await toucher(pg, '[data-cot-retour]'); c = await vue(pg); dit(c.etat === 'reste', `C 1er février ${T} : le retour ramène à l'écran`, J_(c));
        await sain(pg, `C 1er février ${T}`, errs); await ctx.close();
      });
      await essaie(`C 7 février ${T}`, async () => {
        const at = '2027-02-07T09:00:00+01:00', { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: L27(at, DEC, JAN), vrm_urssaf_retenues: OUI, vrm_urssaf_declare: { ...FAITE('2026-12', 500, '2027-01-10T10:00:00Z'), ...FAITE('2027-01', 150, '2027-02-06T10:00:00Z') } }) });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.etat === 'regle' && c.periode === '2027-01' && c.toi === 'fait' && c.part === 1 && c.suivante === '2027-02' && c.geste === null, `C 7 février ${T} : déclarée et notée ⇒ « Tout est en règle », la prochaine dessous, aucun bouton`, J_(c));
        await capture(pg, `c-07-fevr-${vp.width}`); await toucher(pg, '[data-cot-suivante]'); const d = await vue(pg); dit(d.periode === '2027-02' && d.etat !== 'regle', `C 7 février ${T} : la prochaine s'ouvre, elle n'est pas « en règle »`, J_(d));
        await sain(pg, `C 7 février ${T}`, errs); await ctx.close();
      });
      await essaie(`C virement ${T}`, async () => {
        const at = '2027-03-01T09:00:00+01:00', li = { ...L27(at, JAN, FEV), retVir: { 222: { '2027-02': 8040 } } }, { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: mainDe({ vinted_urssaf_mois: li, vrm_urssaf_retenues: OUI, vrm_urssaf_declare: FAITE('2027-01', 150, '2027-02-06T10:00:00Z') }) });
        await ouvrirDeclarer(pg); let c = await vue(pg);
        dit(c.periode === '2027-02' && c.sites.Vinted === 'lu|8040|0' && c.ventes === '0', `C virement ${T} : prise sur un virement de février ⇒ février, telle quelle, rien d'estimé en plus`, J_(c));
        await pg.locator('[data-cot-periode]').filter({ visible: true }).first().selectOption('2027-01'); await pg.waitForTimeout(700); c = await vue(pg);
        dit(c.etat === 'regle' && c.sites.Vinted === '||0' && !c.approx, `C virement ${T} : janvier dit qu'elle est prise plus tard, sans montant compté deux fois`, J_(c)); await capture(pg, `c-virement-${vp.width}`);
        await sain(pg, `C virement ${T}`, errs); await ctx.close();
      });
      await essaie(`C 1er avril ${T}`, async () => {
        const at = '2027-04-01T09:00:00+02:00', J = { ...JAN, vinted: { ...JAN.vinted, 222: { n: 2, ca: 600, ret: { n: 1, ca: 400, c: 5360 } } } };
        const { ctx, pg, errs } = await rendre(b, vp, { maintenant: at, registre: [], profils: PROS, main: { ...mainDe({ vinted_urssaf_mois: L27(at, J, FEV, MAR), vrm_urssaf_retenues: OUI }), vinted_urssaf_freq: 'trimestriel' } });
        await ouvrirDeclarer(pg); const c = await vue(pg);
        dit(c.periode === '2027-01,2027-02,2027-03' && c.ventes === '19000' && c.sites.Vinted === 'estime|5360|9380' && c.approx, `C 1er avril ${T} : le trimestre : 190 € à déclarer sur 1 290 € ; 53,60 € LUS et 93,80 € estimés, gardés à part`, J_(c));
        await sain(pg, `C 1er avril ${T}`, errs); await capture(pg, `c-01-avr-${vp.width}`); await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ urssaf-precompte : ${ko} rouge(s)` : '\n✅ urssaf-precompte : tout est vert');
  process.exit(ko ? 1 : 0);
})();
