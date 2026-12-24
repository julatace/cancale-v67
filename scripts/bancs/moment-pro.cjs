// ═══════════════════════════════════════════════════════════════════════════
// BANC : « COMPTE PRO DÉTECTÉ » — LE MOMENT, LE BADGE, LA LIAISON À L'ENTREPRISE (22 déc.)
//        (BANC_PORT=6352 node scripts/bancs/moment-pro.cjs — après `npm run build`)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/comptesEntreprise.js ; l'écran : src/vu/MomentPro.jsx ; le badge : src/natif/CompteV4.jsx.
// L'app ENTIÈRE (dist/), données INVENTÉES (dépôt public), base à la forme réelle (profils `harvest_{uid}_profile` avec
// `payload.user.business`, registre `ebay_comptes`, « Ma facture » `vrm_pro_facture`, `main`). Il MESURE (data-*) :
//   M1  Vinted PRO (business LU) + entreprise déjà saisie ⇒ le moment s'ouvre (captures à 3 instants de l'animation),
//       le badge « Pro » posé ; « Relier » écrit `main.vrm_comptes_pro.liens['vinted:222'].par = 'toucher'` ; rechargé ⇒
//       ne revient pas (vu) ;
//   M2  Vinted particulier + profil « pas su » ⇒ aucun moment, aucun badge ;
//   M3  mouvement réduit ⇒ le moment en fondus (l'animation de l'avatar est `vrm-mpro-fondu`) ;
//   M4  Vinted pro SANS entreprise ⇒ la feuille « Bravo » seule, jamais le moment en même temps ;
//   M5  eBay PRO (registre, type de l'API) + entreprise ⇒ le moment pour ce compte eBay, son PSEUDO écrit sous l'avatar ;
//   M6  (24 déc., Julien en prod) LE NOM et LA DATE : le login Vinted lu écrit sous l'avatar (`data-mpro-nom="lu"`), sans
//       login « ce compte Vinted » et jamais l'identifiant brut ; le précompte au FUTUR (« Dès janvier ») le 31 déc. à 23 h 30
//       heure de Paris, au PRÉSENT le 1er janv. 2027 à 0 h 30 (horloge simulée).
// Aux deux tailles (390 tactile, 1512), sombre (défaut) et clair. `SHOTS=dossier` : captures à REGARDER (§6.2).
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { allerSegment } = require('./_compta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6352;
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
const SEUL = process.env.MPRO_SEUL || '';   // ex. MPRO_SEUL=M6 : un seul scénario (machine chargée)
const essaie = async (nom, f) => { if (SEUL && !nom.startsWith(SEUL)) return; try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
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
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(opts.reduit ? { reducedMotion: 'reduce' } : {}), ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(opts.maintenant || MAINTENANT));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  if (opts.clair) await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} });   // sinon : sombre (le défaut)
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  const ROWS = [{ id: 'ebay_comptes', data: { comptes: opts.registre } }, { id: 'ebay_orders', data: { orders: [] } }, { id: 'lbc_ventes', data: { ventes: {} } }, ...(opts.profils || PROFILS_PART), ...(opts.lignes || [])];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); const versMain = /[?&]id=eq\.main(&|$)/.test(decodeURIComponent(route.request().url())); for (const x of [].concat(corps || [])) if (x && (x.id === 'main' || (versMain && route.request().method() === 'PATCH')) && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: route.request().method() === 'PATCH' ? 200 : 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(route.request()) });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(opts.accounts || ACCOUNTS);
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

// Un SIRET valide (clé de Luhn), inventé.
const luhn = (base13) => { for (let d = 0; d < 10; d++) { const s = base13 + d; let t = 0; for (let i = 0; i < 14; i++) { let x = Number(s[13 - i]); if (i % 2) { x *= 2; if (x > 9) x -= 9; } t += x; } if (t % 10 === 0) return s; } return null; };
const FICHE = { id: 'vrm_pro_facture', data: { nom: 'Atelier Banc SAS', siret: luhn('9876543210001'), adresse: '1 rue du Banc', codePostal: '75001', ville: 'Paris' } };
const moment = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-mpro]'); if (!e) return null;
  const av = e.querySelector('.vrm-mpro-av'); return { n: e.getAttribute('data-mpro'),
    noms: [...e.querySelectorAll('[data-mpro-nom]')].map((x) => x.getAttribute('data-mpro-nom') + ':' + x.textContent), lignes: [...e.querySelectorAll('[data-mpro-ligne]')].map((x) => x.getAttribute('data-mpro-ligne')), texte: e.innerText, badges: e.querySelectorAll('[data-mpro-badge]').length, comptes: [...e.querySelectorAll('[data-mpro-compte]')].map((x) => x.getAttribute('data-mpro-compte')),
    anim: av ? getComputedStyle(av).animationName : null, relier: !!e.querySelector('[data-mpro-relier]'), saisir: !!e.querySelector('[data-mpro-saisir]'), bravo: !!document.querySelector('[data-cps-feuille]') }; });
const attendreMoment = (pg, ms = Number(process.env.MPRO_ATTENTE) || 14000) => pg.waitForSelector('[data-mpro]', { timeout: ms }).catch(() => null);
const shot = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const sain = async (pg, quoi, errs) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${quoi} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m && !errs.length, `${quoi} : aucune erreur de page`, (m && m[0]) || errs.join(' | ').slice(0, 200));
};
const ouvrir = async (pg) => { await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const clair of [false, true]) {
      const T = `${vp.width} ${clair ? 'clair' : 'sombre'}`, S = `${vp.width}-${clair ? 'clair' : 'sombre'}`;
      console.log(`── ${T}`);
      await essaie(`M1 ${T}`, async () => {
        const opts = { clair, registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)], lignes: [FICHE], main: mainDe() };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrir(pg);
        const h = await attendreMoment(pg);
        if (h) { await pg.waitForTimeout(60); await shot(pg, `m1-${S}-a-entree`); await pg.waitForTimeout(400); await shot(pg, `m1-${S}-b-badge`); await pg.waitForTimeout(700); await shot(pg, `m1-${S}-c-fin`); }
        const m = await moment(pg);
        dit(m && m.comptes.join() === 'vinted:222' && m.badges === 1 && m.relier && !m.bravo, `M1 ${T} : Vinted PRO LU + entreprise saisie ⇒ le moment, badge « Pro », « Relier » (jamais avec la feuille Bravo)`, JSON.stringify(m));
        dit(m && m.anim === 'vrm-mpro-entre', `M1 ${T} : l'avatar entre animé (transform/opacité)`, JSON.stringify(m));
        await sain(pg, `M1 ${T}`, errs);
        const bt = pg.locator('[data-mpro-relier]').first();
        if (await bt.count()) { if (vp.width < 600) await bt.tap(); else await bt.click(); }
        await pg.waitForSelector('[data-mpro-relie]', { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        await shot(pg, `m1-${S}-d-relie`);
        const reg = opts.main && opts.main.vrm_comptes_pro;
        dit(!!(reg && reg.liens && reg.liens['vinted:222'] && reg.liens['vinted:222'].par === 'toucher') && !(reg.liens['vinted:111']), `M1 ${T} : « Relier » écrit le lien du compte pro dans SON compte (main), jamais le particulier`, JSON.stringify(reg || null));
        const f = pg.locator('[data-mpro-fermer]').first();
        if (await f.count()) { if (vp.width < 600) await f.tap(); else await f.click(); }
        await pg.waitForTimeout(2500);
        dit(!!(opts.main.vrm_comptes_pro && opts.main.vrm_comptes_pro.vus && opts.main.vrm_comptes_pro.vus['vinted:222']), `M1 ${T} : fermé ⇒ « vu » écrit dans SON compte`, JSON.stringify(opts.main.vrm_comptes_pro || null));
        await ctx.close();
        const o2 = await rendre(b, vp, opts);
        await ouvrir(o2.pg);
        const h2 = await attendreMoment(o2.pg, 11000);
        dit(!h2, `M1 ${T} : un autre appareil (même compte) ⇒ le moment ne revient jamais`);
        await o2.ctx.close();
      });
      // M6 — le nom et la date (compte 222 Vinted.fr, pro, entreprise saisie).
      const ACC_222 = (login) => [ACCOUNTS[0], { id: 2, vinted_user_id: '222', ...(login ? { login } : {}), domain: 'www.vinted.fr', updated_at: '2027-02-10T08:00:00Z' }];
      for (const [cas, maintenant, login, futur] of [['avant', '2026-12-31T23:30:00+01:00', 'atelier_boutique', true], ['apres', '2027-01-01T00:30:00+01:00', 'atelier_boutique', false], ['sansnom', '2027-01-01T00:30:00+01:00', null, false]]) {
        await essaie(`M6 ${cas} ${T}`, async () => {
          const opts = { maintenant, accounts: ACC_222(login), registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('222', 'atelier_boutique', true)], lignes: [FICHE], main: mainDe() };
          const { ctx, pg, errs } = await rendre(b, vp, opts);
          await ouvrir(pg);
          await attendreMoment(pg, 30000);
          await pg.waitForTimeout(1200);
          const m = await moment(pg);
          const coupe = await pg.evaluate(() => [...document.querySelectorAll('[data-mpro-nom]')].some((x) => x.scrollWidth > x.clientWidth + 1));
          dit(!coupe, `M6 ${cas} ${T} : le nom d'un compte seul n'est jamais coupé`);
          if (login) dit(m && m.noms.join() === 'lu:' + login, `M6 ${cas} ${T} : le login du compte pro est ÉCRIT sous l'avatar`, JSON.stringify(m && m.noms));
          else dit(m && m.noms.join() === 'passu:ce compte Vinted' && !/\b222\b/.test(m.texte), `M6 ${cas} ${T} : sans login lu ⇒ « ce compte Vinted », jamais l'identifiant brut`, JSON.stringify(m && { noms: m.noms, t: m.texte }));
          const attendu = futur ? 'cpro.c1Bientot,cpro.c2Bientot,cpro.c3' : 'cpro.c1,cpro.c2,cpro.c3';
          dit(m && m.lignes.join() === attendu, `M6 ${cas} ${T} : précompte ${futur ? 'au FUTUR avant le 1er janv. 2027 (Paris)' : 'au PRÉSENT à partir du 1er janv. 2027 (Paris)'}`, JSON.stringify(m && m.lignes));
          dit(m && (futur ? /Dès janvier, la plateforme prélève/.test(m.texte) && !/^La plateforme prélève/m.test(m.texte) : /^La plateforme prélève/m.test(m.texte) && !/Dès janvier/.test(m.texte)), `M6 ${cas} ${T} : la phrase rendue dit ${futur ? '« Dès janvier… »' : 'le présent'}`, JSON.stringify(m && m.texte));
          const theme = await pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
          // ⚠️ (24 déc.) MESURÉ : en « clair », le choix posé dans le localStorage est effacé au montage (vrm_apparence et
          // vinted_dark relus null) et l'app reste en sombre — défaut du banc d'avant ce lot (captures « clair » de la base
          // aussi sombres), pas de la feuille. Rapporté, pas jugé ici.
          console.log(`    (mesure) M6 ${cas} ${T} : data-theme=${theme}`);
          await shot(pg, `m6-${S}-${cas}`);
          await sain(pg, `M6 ${cas} ${T}`, errs);
          await ctx.close();
        });
      }
      if (clair) continue;   // M2–M5 : en sombre (le défaut) seulement
      await essaie(`M2 ${T}`, async () => {
        const opts = { registre: REG_PARTICULIER, profils: [PROFIL('111', 'atelier_test', false), PROFIL('333', 'atelier_doute', undefined)], lignes: [FICHE], main: mainDe() };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrir(pg);
        const h = await attendreMoment(pg, 11000);
        dit(!h, `M2 ${T} : particulier et « pas su » ⇒ aucun moment (jamais deviné)`);
        await pg.goto(`http://localhost:${PORT}/?tab=vintedaccounts`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000);
        const n = await pg.evaluate(() => document.querySelectorAll('[data-v4-av-pro]').length);
        dit(n === 0, `M2 ${T} : aucun badge « Pro » sur un avatar particulier ou « pas su »`, String(n));
        await shot(pg, `m2-${S}-comptes`);
        await sain(pg, `M2 ${T}`, errs);
        await ctx.close();
      });
      await essaie(`M3 ${T}`, async () => {
        const opts = { reduit: true, registre: REG_PARTICULIER, profils: [PROFIL('222', 'atelier_boutique', true)], lignes: [FICHE], main: mainDe() };
        const { ctx, pg } = await rendre(b, vp, opts);
        await ouvrir(pg);
        await attendreMoment(pg);
        const m = await moment(pg);
        dit(m && m.anim === 'vrm-mpro-fondu', `M3 ${T} : mouvement réduit ⇒ fondu seul`, JSON.stringify(m));
        await pg.waitForTimeout(300); await shot(pg, `m3-${S}-reduit`);
        await pg.goto(`http://localhost:${PORT}/?tab=vintedaccounts`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000);
        const n = await pg.evaluate(() => document.querySelectorAll('[data-v4-av-pro]').length);
        console.log(`    (mesure) badges « Pro » visibles sur Mes comptes : ${n}`);
        await shot(pg, `m3-${S}-comptes-badge`);
        await ctx.close();
      });
      await essaie(`M4 ${T}`, async () => {
        const opts = { registre: REG_PARTICULIER, profils: [PROFIL('222', 'atelier_boutique', true)], lignes: [{ id: 'vrm_pro_bravo', data: {} }], main: mainDe() };
        const { ctx, pg } = await rendre(b, vp, opts);
        await ouvrir(pg);
        await pg.waitForTimeout(10000);
        const r = await pg.evaluate(() => ({ bravo: !!document.querySelector('[data-cps-feuille]'), moment: !!document.querySelector('[data-mpro]') }));
        dit(!r.moment, `M4 ${T} : Vinted pro SANS entreprise ⇒ jamais le moment (la feuille « Bravo » la fait saisir une fois)`, JSON.stringify(r));
        await shot(pg, `m4-${S}-sans-entreprise`);
        await ctx.close();
      });
      await essaie(`M5 ${T}`, async () => {
        const opts = { registre: [{ principal: true, pseudo: 'atelier_ebay', type: 'pro' }], profils: [PROFIL('111', 'atelier_test', false)], lignes: [FICHE], main: mainDe() };
        const { ctx, pg, errs } = await rendre(b, vp, opts);
        await ouvrir(pg);
        await attendreMoment(pg);
        await pg.waitForTimeout(1200);
        const m = await moment(pg);
        dit(m && m.comptes.join() === 'ebay:principal' && m.relier, `M5 ${T} : eBay PRO (type de l'API) ⇒ le même moment, « Relier »`, JSON.stringify(m));
        dit(m && m.noms.join() === 'lu:atelier_ebay', `M5 ${T} : le pseudo eBay LU est écrit sous l'avatar`, JSON.stringify(m && m.noms));
        await shot(pg, `m5-${S}-ebay-pro`);
        await sain(pg, `M5 ${T}`, errs);
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(ko ? `\n❌ moment-pro : ${ko} rouge(s)` : '\n✅ moment-pro : tout est vert');
  process.exit(ko ? 1 : 0);
})();
