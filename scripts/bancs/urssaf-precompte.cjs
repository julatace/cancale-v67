// ═══════════════════════════════════════════════════════════════════════════
// BANC : « DÉJÀ PAYÉ PAR eBAY · RESTE À DÉCLARER » (22 déc., précompte URSSAF, comptes PRO)
//        (BANC_PORT=6351 node scripts/bancs/urssaf-precompte.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js ; les faits : docs/passation/2026-12-22-urssaf-precompte.md.
// L'app ENTIÈRE (dist/), horloge au 10 février 2027, données INVENTÉES (dépôt public), base à la forme réelle :
// `main.vinted_urssaf_mois` (la ligne publiée, avec le CA eBay PAR COMPTE), `main.vrm_urssaf_precompte` (ce qu'il a
// recopié de son espace URSSAF), le registre `ebay_comptes` (projection `comptes:data->comptes`, type LU par compte).
// Il MESURE (data-*, nombres en centimes, jamais un libellé) :
// (31 déc. au soir, décision de Julien : « c'est automatique par Vinted donc rien à déclarer pour les comptes pro »)
//   A   seulement des comptes Vinted PRO ⇒ « Rien à déclarer », le taux LU, le cumul ; aucune question, aucun bouton ;
//   B   des comptes non Pro ⇒ leurs ventes en grand, une ligne par compte, « Fait par Vinted », UN bouton ⇒ le pas-à-pas ;
//   P1  eBay pro au prélèvement recopié ⇒ couvert ; sans lui ⇒ à déclarer ;  P6  type « pas su » ⇒ dit sur sa ligne, avec le geste ;
//   S   « Aucun taux de prélèvement », ou une vente Pro lue sans retenue ⇒ à déclarer, et dit ;
//   C   l'horloge : 31 déc., 1er janv. (2026 pour TOUS les comptes), 7 févr. (« Tout est en règle »), virement, 1er avr. (trimestre).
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
const mainDe = (extra = {}) => ({ vrm_questions_posees: { q: { 'comptePro:222': { at: 1 } } }, vinted_regime: 'micro', vinted_urssaf_taux: 12.3, vinted_urssaf_freq: 'mensuel', ...extra });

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
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (31 déc.) Argent attend l'offre LUE : le propriétaire abonné, comme declare-urssaf
  return { ctx, pg, errs };
}
const ouvrirDeclarer = async (pg) => {
  await pg.goto(`http://localhost:${PORT}/?tab=argent_declarer`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-cot]')].some((x) => x.getClientRects().length) || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {});
  await pg.waitForTimeout(3500);   // les types des comptes, la publication ; « Bravo, compte Pro » (une feuille à part) se ferme comme lui
  for (let k = 0; k < 4 && await pg.locator('.n-feuille-couche:visible').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(700); }
};
// L'écran « Cotisations » tel que rendu : son état, ses nombres (centimes), une ligne par compte, son bouton.
const vue = (pg) => pg.evaluate(() => {
  const vus = (s, r = document) => [...r.querySelectorAll(s)].filter((x) => x.getClientRects().length), e = vus('[data-cot]')[0]; if (!e) return { etat: null };
  const a = (n) => e.getAttribute(n), g = vus('[data-cot-geste]', e)[0], h = (x) => (x ? Math.round(x.getBoundingClientRect().height) : 0), c = vus('.cot-centre', e)[0];
  return { etat: a('data-cot'), periode: a('data-cot-periode-vue'), ventes: a('data-cot-ventes'), couvert: a('data-cot-couvert'), moins: a('data-cot-moins') === '1', zero: a('data-cot-zero') === '1' && vus('[data-cot-zero-geste]', e).length === 1,
    comptes: Object.fromEntries(vus('[data-cot-compte]', e).map((x) => [x.closest('[data-cot-groupe]').getAttribute('data-cot-groupe') + ' ' + x.getAttribute('data-cot-compte'), [x.getAttribute('data-cot-etat'), x.getAttribute('data-cot-ca') || x.getAttribute('data-cot-pris') || '', x.getAttribute('data-cot-taux') || '', x.getAttribute('data-cot-approx') ? '≈' : ''].join('|')])),
    toi: vus('[data-cot-toi="fait"]', e).length, geste: g ? g.getAttribute('data-cot-geste') : null, cumul: vus('[data-cot-cumul]', e).map((x) => x.getAttribute('data-cot-cumul'))[0], part: Number(e.querySelector('[data-cot-part]').getAttribute('data-cot-part')), suivante: vus('[data-cot-suivante]', e).map((x) => x.getAttribute('data-cot-suivante'))[0] || null,
    pleins: vus('.cot-b.is-plein', e).length, hG: h(g), hR: vus('.cot-r', e).map(h), centre: c ? c.innerText : '', question: !!document.querySelector('[data-cot="question"]'), coupes: vus('.cot-r-nom', e).filter((x) => x.scrollWidth > x.clientWidth + 1 || getComputedStyle(x).textOverflow === 'ellipsis').length, liens: vus('a.cot-r', e).map((x) => x.getAttribute('href')) };
});
// Une écriture part au nuage après un court regroupement : on attend l'effet (20 s au plus), jamais un délai fixe (§6.5).
const jusqua = async (pg, f) => { let x = null; for (let i = 0; i < 50; i++) { x = await f(); if (x) return x; await pg.waitForTimeout(400); } return x; };
const toucher = async (pg, s) => { const l = pg.locator(s).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 25000, noWaitAfter: true }); await pg.waitForTimeout(900); };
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
      const J_ = (x) => JSON.stringify(x), PART = PROFIL('111', 'atelier_test', false), PRO = PROFIL('222', 'atelier_boutique', true), PROS = [PART, PRO];
      const M27 = (ym, pro, part, plus) => ({ ym, ca: pro + part, n: 3, par: { Vinted: { n: 3, ca: pro + part } }, vinted: { ...(pro ? { 222: { n: 2, ca: pro, ...plus } } : {}), ...(part ? { 111: { n: 1, ca: part } } : {}) } });
      const L27 = (at, ...mois) => ({ at: Date.parse(at), mois, aDater: { n: 0, ca: 0, par: {} }, sources: { Vinted: 'lu', Leboncoin: 'nonRelie', eBay: 'nonRelie', Vestiaire: 'nonRelie' } });
      const NOV = M27('2026-11', 300, 60), DEC = M27('2026-12', 400, 100), JAN = M27('2027-01', 600, 150), FEV = M27('2027-02', 300, 0), MAR = M27('2027-03', 200, 40);
      const FAITE = (ym, ca, at) => ({ [ym]: { ids: ['x'], n: 3, ca, regle: 'versement', at: Date.parse(at) } }), TX = { t: 21.337, ca: 60000, c: 12802 };   // taux et montants INVENTÉS
      const ouvrir = async (nom, o, juge) => essaie(`${nom} ${T}`, async () => { const { ctx, pg, errs } = await rendre(b, vp, { registre: [], profils: PROS, ...o }); await ouvrirDeclarer(pg); const c = await vue(pg); await capture(pg, `${nom.replace(/[^a-z0-9]+/gi, '-')}-${vp.width}`); await juge(c, pg); dit(!c.question && !c.coupes, `${nom} ${T} : aucune question, aucun nom de compte coupé`, J_(c.coupes)); await sain(pg, `${nom} ${T}`, errs); await ctx.close(); });
      const f1 = '2027-02-01T09:00:00+01:00', main = (li, plus) => mainDe({ vinted_urssaf_mois: li, vrm_urssaf_declare: FAITE('2026-12', 500, '2027-01-10T10:00:00Z'), ...plus });
      for (const clair of [false, true]) await ouvrir(`A pro${clair ? ' clair' : ''}`, { clair, maintenant: f1, profils: [PRO], main: main({ ...L27(f1, M27('2027-01', 600, 0)), cotMois: { 222: { '2027-01': TX } } }) }, async (c, pg) => {
        dit(c.etat === 'rien' && c.part === 1 && c.geste === null && !c.zero && c.comptes['pros Vinted:222'] === 'fait|12802|21.337|', `A ${T} : seulement un compte Pro ⇒ « Rien à déclarer », 128,02 € LUS à 21,337 %, aucun bouton`, J_(c));
        dit(c.cumul === '12802' && c.hR.every((h) => h >= 66), `A ${T} : le cumul depuis janvier, des rangées au dessin`, J_([c.cumul, c.hR]));
        await toucher(pg, '[data-cot-compte="Vinted:222"]'); dit(await pg.locator('[data-cot-detail="Vinted"] [data-retenue-changer]').filter({ visible: true }).count() === 1, `A ${T} : la ligne du compte Pro ouvre ses réglages (réponse, montant de l'URSSAF)`); await capture(pg, `A-detail-${vp.width}`);
      });
      for (const clair of [false, true]) await ouvrir(`B mixte${clair ? ' clair' : ''}`, { clair, maintenant: f1, main: main(L27(f1, JAN)) }, async (c, pg) => {
        dit(c.etat === 'reste' && c.ventes === '15000' && c.couvert === '60000' && Math.abs(c.part - 0.8) < 0.002 && !c.moins, `B ${T} : 150 € de ventes à déclarer, 600 € faits par Vinted, l'anneau à 80 %`, J_(c));
        dit(J_(Object.keys(c.comptes)) === J_(['autres Vinted:111', 'pros Vinted:222']) && c.comptes['autres Vinted:111'] === 'a-declarer|15000||' && c.comptes['pros Vinted:222'] === 'fait|7380||≈', `B ${T} : le compte particulier à déclarer, le compte Pro fait par Vinted (73,80 € ESTIMÉS)`, J_(c.comptes));
        dit(c.geste === 'declarer' && c.pleins === 1 && c.hG >= 48, `B ${T} : UN seul bouton`, J_([c.geste, c.pleins, c.hG])); if (clair) return;
        await toucher(pg, '[data-cot-geste="declarer"]'); const p = await pg.evaluate(() => { const v = (s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).length; return [v('[data-dg-copier="150"]'), v('[data-dg-lien]'), v('[data-dg-declare="2027-01"]'), v('[data-dg-cotis="1845"]'), v('[data-cot]')]; });
        dit(p.join() === '1,1,1,1,0', `B ${T} : « Déclarer » ouvre le pas-à-pas (copier 150, 18,45 € à payer, le site officiel, « J'ai déclaré »)`, J_(p)); await capture(pg, `B-pas-${vp.width}`);
        await toucher(pg, '[data-cot-retour]'); dit((await vue(pg)).etat === 'reste', `B ${T} : le retour ramène à l'écran`);
      });
      await essaie(`B réglages ${T}`, async () => {
        const opts = { maintenant: f1, registre: [], profils: PROS, main: main(L27(f1, JAN)) }, { ctx, pg, errs } = await rendre(b, vp, opts); await ouvrirDeclarer(pg); await toucher(pg, '[data-cot-compte="Vinted:222"]');
        const tx = pg.locator('[data-retenue-taux]').filter({ visible: true }).first(); dit((await tx.inputValue()) === '', `B réglages ${T} : le taux de secours reste vide tant qu'il ne l'a pas tapé`); await tx.fill('13,4'); await tx.press('Enter');
        const ecrit = (k, a, b2) => ((((opts.main || {})[k] || {})[a] || {})[b2]), ligneV = async () => (await vue(pg)).comptes['pros Vinted:222'];
        let r = await jusqua(pg, async () => { const x = ecrit('vrm_urssaf_retenues', 'Vinted:222', '2027-01'); return x && x.e === 'oui' && x.taux === 13.4 && (await ligneV()) === 'fait|8040||≈' ? x : null; }); dit(!!r, `B réglages ${T} : SON taux ⇒ 80,40 €, écrit dans son compte`, J_([ecrit('vrm_urssaf_retenues', 'Vinted:222', '2027-01'), await ligneV()]));
        await pg.locator('[data-precompte-champ-cot]').filter({ visible: true }).first().fill('81,30'); await toucher(pg, '[data-precompte-enregistrer]');
        r = await jusqua(pg, async () => { const x = ecrit('vrm_urssaf_precompte', '2027-01', 'Vinted'); return x && x.cot === 81.3 && (await ligneV()) === 'fait|8130||' ? x : null; }); dit(!!r, `B réglages ${T} : le montant de son espace URSSAF remplace l'estimation`, J_([ecrit('vrm_urssaf_precompte', '2027-01', 'Vinted'), await ligneV()]));
        await toucher(pg, '[data-retenue-changer]'); await toucher(pg, '[data-cot-choix="sans"]'); const c = await jusqua(pg, async () => { const x = await vue(pg); return x.ventes === '75000' ? x : null; }) || await vue(pg); dit(c.ventes === '75000' && c.couvert === '0', `B réglages ${T} : « aucun taux ce mois-ci » ⇒ les 750 € sont à déclarer`, J_(c)); await sain(pg, `B réglages ${T}`, errs); await ctx.close();
      });
      await ouvrir('Z autre activité', { maintenant: f1, main: main(L27(f1, M27('2027-01', 600, 0))) }, async (c) => dit(c.etat === 'rien' && c.zero, `Z ${T} : rien à déclarer, mais un autre compte existe ⇒ « Valide quand même 0 € » est dit`, J_(c)));
      await ouvrir('Z mois vide', { maintenant: f1, profils: [PRO], main: main(L27(f1, DEC, { ym: '2027-01', n: 0, ca: 0, par: {} })) }, async (c) => dit(c.etat !== 'rien', `Z ${T} : un mois sans aucune vente payée ne dit jamais « Rien à déclarer »`, J_(c)));
      await ouvrir('S sans taux', { maintenant: f1, main: main({ ...L27(f1, JAN), cotMois: { 222: { '2027-01': { sans: true } } } }) }, async (c) => dit(c.ventes === '75000' && c.comptes['autres Vinted:222'] === 'a-declarer|60000||' && !c.comptes['pros Vinted:222'], `S ${T} : « Aucun taux de prélèvement » lu chez Vinted ⇒ le mois est à déclarer`, J_(c)));
      await ouvrir('S rien pris', { maintenant: f1, main: main(L27(f1, M27('2027-01', 600, 150, { nul: { n: 1, ca: 300 } }))) }, async (c) => dit(c.ventes === '75000' && c.comptes['autres Vinted:222'] === 'rien-pris|60000||', `S ${T} : une vente Pro lue sans retenue ⇒ « Vinted n'a rien prélevé », à déclarer`, J_(c)));
      await ouvrir('P6 pas su', { maintenant: f1, profils: [PART, PROFIL('222', 'atelier_boutique', undefined)], main: main(L27(f1, JAN)) }, async (c) => dit(c.moins && c.ventes === '15000' && c.comptes['autres Vinted:222'] === 'pas-su|60000||' && c.liens.length === 1 && /vinted\.fr\/member\/222$/.test(c.liens[0]), `P6 ${T} : type pas lu ⇒ dit sur sa ligne, avec le compte à ouvrir ; jamais supposé Pro`, J_(c)));
      await ouvrir('P1 eBay recopié', { maintenant: MAINTENANT, registre: REG_DEUX, profils: PROFILS_PART, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX), vrm_urssaf_precompte: { '2027-01': { eBay: { ca: 410, cot: 49.2, at: Date.parse('2027-02-05T10:00:00Z') } } } }) }, async (c) => dit(c.ventes === '60000' && c.comptes['pros eBay:principal'] === 'fait|4920||' && c.comptes[`autres eBay:${CLE_PERSO}`] === 'a-declarer|10000||' && c.comptes['autres Vinted:111'] === 'a-declarer|50000||', `P1 ${T} : eBay pro au prélèvement recopié ⇒ fait (49,20 €) ; 600 € restent, compte par compte`, J_(c)));
      await ouvrir('P2 eBay seul', { maintenant: MAINTENANT, registre: REG_DEUX, profils: PROFILS_PART, main: mainDe({ vinted_urssaf_mois: ligne(DETAIL_DEUX) }) }, async (c) => dit(c.ventes === '100000' && c.part === 0 && c.comptes['autres eBay:principal'] === 'peut-etre|40000||' && c.comptes[`autres eBay:${CLE_PERSO}`] === 'a-declarer|10000||', `P2 ${T} : eBay sans prélèvement lu ⇒ tout se déclare, et la ligne du compte pro prévient (jamais deux fois sans le dire)`, J_(c)));
      for (const [nom, at] of [['C 31 décembre', '2026-12-31T18:00:00+01:00'], ['C 1er janvier', '2027-01-01T09:00:00+01:00']]) await ouvrir(nom, { maintenant: at, main: mainDe({ vinted_urssaf_mois: { ...L27(at, NOV, DEC), cotMois: { 222: { '2027-01': { t: 21.337, ca: 0, c: 0 }, '2026-12': { sans: true } } } } }) }, async (c, pg) => {
        const due = nom[2] === '3' ? ['2026-11', '36000', '30000', '6000'] : ['2026-12', '50000', '40000', '10000'];
        dit(c.etat === 'reste' && c.periode === due[0] && c.ventes === due[1] && c.couvert === '0' && c.comptes['autres Vinted:222'] === `a-declarer|${due[2]}||` && c.comptes['autres Vinted:111'] === `a-declarer|${due[3]}||` && c.geste === 'declarer', `${nom} ${T} : 2026 se déclare pour TOUS les comptes, Pro compris`, J_(c));
        const per = await pg.evaluate(() => [...(document.querySelector('[data-cot-periode]') || { options: [] }).options].map((o) => o.value)); dit(per.includes('2026-11') && per.includes('2026-12'), `${nom} ${T} : novembre et décembre se choisissent en haut`, J_(per));
      });
      const f7 = '2027-02-07T09:00:00+01:00';
      await ouvrir('C 7 février', { maintenant: f7, main: mainDe({ vinted_urssaf_mois: L27(f7, DEC, JAN), vrm_urssaf_declare: { ...FAITE('2026-12', 500, '2027-01-10T10:00:00Z'), ...FAITE('2027-01', 150, '2027-02-06T10:00:00Z') } }) }, async (c, pg) => {
        dit(c.etat === 'regle' && c.periode === '2027-01' && c.toi === 1 && c.part === 1 && c.suivante === '2027-02' && c.geste === null, `C 7 février ${T} : déclarée et notée ⇒ « Tout est en règle », la prochaine dessous`, J_(c));
        await toucher(pg, '[data-cot-suivante]'); const d = await vue(pg); dit(d.periode === '2027-02' && d.etat !== 'regle', `C 7 février ${T} : la prochaine s'ouvre, elle n'est pas « en règle »`, J_(d));
      });
      const m1 = '2027-03-01T09:00:00+01:00';
      await ouvrir('C virement', { maintenant: m1, main: mainDe({ vinted_urssaf_mois: { ...L27(m1, JAN, M27('2027-02', 300, 20)), retVir: { 222: { '2027-02': 8040 } } }, vrm_urssaf_declare: FAITE('2027-01', 150, '2027-02-06T10:00:00Z') }) }, async (c, pg) => {
        dit(c.periode === '2027-02' && c.comptes['pros Vinted:222'] === 'fait|8040||' && c.ventes === '2000', `C virement ${T} : prise sur un virement de février ⇒ février, telle quelle, rien d'estimé en plus`, J_(c));
        await pg.locator('[data-cot-periode]').filter({ visible: true }).first().selectOption('2027-01'); await pg.waitForTimeout(700); const d = await vue(pg); dit(d.comptes['pros Vinted:222'] === 'fait|||', `C virement ${T} : janvier ne compte pas le montant une seconde fois`, J_(d));
      });
      const a1 = '2027-04-01T09:00:00+02:00';
      await ouvrir('C 1er avril', { maintenant: a1, main: { ...mainDe({ vinted_urssaf_mois: L27(a1, JAN, FEV, MAR) }), vinted_urssaf_freq: 'trimestriel' } }, async (c) => dit(c.periode === '2027-01,2027-02,2027-03' && c.ventes === '19000' && c.couvert === '110000' && c.comptes['autres Vinted:111'] === 'a-declarer|19000||', `C 1er avril ${T} : le trimestre, une ligne par compte : 190 € à déclarer sur 1 290 €`, J_(c)));
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ urssaf-precompte : ${ko} rouge(s)` : '\n✅ urssaf-precompte : tout est vert');
  process.exit(ko ? 1 : 0);
})();
