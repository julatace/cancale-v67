// (1er janv. 2027) « TOUS TES COMPTES » N'EST PLUS DANS LE PANNEAU (<un-compte-regle>, Julien : « Pas les autres. ») : les six chiffres du 31 déc.
//  vivent dans l'app (bancs/coup-doeil-app.cjs, audit-coup-doeil R6) ; ici, même si `vrm_gestion.cg` est publié, aucune tuile, et UNE rangée tout en
//  bas de Statistiques ouvre celles de VRM. Base INVENTÉE, harnais de grand-panneau.cjs.
//  node scripts/bancs/coup-doeil-ext.cjs   VUES=1440:dark,1440:light,390:dark   SHOTS=<dossier>
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const { chromium } = require('playwright'), { base } = require('./_gestion-donnees.cjs');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), lire('vrm-badge.js'), "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-accueil.js'].filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const CG = (() => { const o = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '..', '..', 'src/coupDoeil.js')], bundle: true, write: false, format: 'cjs', platform: 'node' }).outputFiles[0].text, m = { exports: {} }; new Function('module', 'exports', 'require', o)(m, m.exports, require); return m.exports; })();
const D = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '..', '..', 'src/gestionExt/deltas.js')], bundle: true, write: false, format: 'iife', globalName: 'GD' }).outputFiles[0].text;
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600)}`); };
const J = 864e5;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const vs of (process.env.VUES || '1440:dark,1440:light,390:dark,390:vide').split(',')) {
    const [lg, sch] = vs.split(':'), vide = sch === 'vide', vue = `${lg}-${vide ? 'dark-vide' : sch}`, L = Number(lg) || 1440, tel = L < 600, B = base('moyen', {});
    // Des achats, un stock, des colis INVENTÉS sur trois comptes ; « compte_ecarte » est hors des totaux (Statistiques → Comptes).
    const now = Date.now(), A = (j, c, cent, et, n = 1) => [now - j * J, 'vinted', c, cent, 'EUR', '', 0, 0, 0, et, n];
    const comptes = [{ uid: '111', login: 'shop_sophie' }, { uid: '222', login: 'les_sneakers_de_marc' }, { uid: '333', login: 'compte_ecarte' }];
    B.cg = vide ? null : { ...CG.publicationCoupDoeil({ achats: { depuis: 0, L: [A(1, 'shop_sophie', 4500, 'a'), A(2, 'shop_sophie', null, 'a'), A(3, 'les_sneakers_de_marc', 12000, 'a', 4), A(2, 'les_sneakers_de_marc', 3800, 'r'), A(1, 'shop_sophie', null, 'r'), A(4, 'shop_sophie', 2600, 'p'), A(2, 'compte_ecarte', 9900, 'a'), [now - 3 * J, 'leboncoin', 'lbc_paris', 1800, 'EUR', '', 0, 0, 0, '', 1]] },
      retirer: { total: 3 }, aVenir: { lignes: [], parCompte: [{ plateforme: 'Vinted', compte: 'shop_sophie', n: 3, eur: 142.5 }, { plateforme: 'Vinted', compte: 'les_sneakers_de_marc', n: 2, eur: 88 }, { plateforme: 'Vinted', compte: 'compte_ecarte', n: 1, eur: 50 }, { plateforme: 'eBay', compte: 'ebay_sophie', n: 1, eur: 61.2 }], manque: [{ k: 'ebay', n: 1 }], nonComptees: [], bloquees: { n: 0 } },
      stock: { enVente: { n: 0, prix: 0, nPrix: 0, cout: 0, nCout: 0, parCompte: { shop_sophie: [24, 186000, 24, 61000, 19], les_sneakers_de_marc: [17, 121500, 17, 52000, 17], compte_ecarte: [5, 30000, 5, 9000, 5] } } },
      garde: (s, c) => c !== 'compte_ecarte', comptes: comptes.filter((c) => c.login !== 'compte_ecarte') }), at: now - 6 * 60000 };
    // Le solde Vinted relu il y a 41 jours (la photo de Julien, « Lu le 18 nov. ») : il ne se dit plus jamais comme le chiffre d'aujourd'hui.
    B.pm = { lignes: [{ id: 'harvest_111_billing', main: { amount: '70.00', currency_code: 'EUR' }, escrow: { amount: '2538.90', currency_code: 'EUR' }, cap: new Date(Date.now() - 41 * J).toISOString() }], comptes: [{ uid: '111', login: 'shop_sophie' }] };
    const LI = JSON.parse(JSON.stringify(LISTES));
    const t = await ouvrir(nav, { scheme: sch === 'light' ? 'light' : 'dark', apparence: sch === 'light' ? 'clair' : 'sombre', largeur: L, hauteur: tel ? 844 : 900, mobile: tel, L: LI }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = []; t.pg.on('pageerror', (e) => err.push(e.message)); t.pg.on('console', (m) => { if (/\[VRM/.test(m.text())) err.push('console: ' + m.text().slice(0, 300)); });
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#445"/></svg>' }));
    await R(([b, D]) => {
      window.__b = b; const GD = new Function(D + ';return GD')(), a = window.chrome.runtime.sendMessage;
      const offre = { etat: 'lu', plan: 'pro', comptes: null, quotas: null, droits: { plateformes: ['vinted'], stock: true, compta: true, numerosVrm: true, kops: true }, prix: {}, at: Date.now() };
      window.chrome.runtime.sendMessage = (m, cb) => a(m, cb ? (r) => {
        if (m.action === 'etat') r.offre = offre;
        if (m.action === 'offresCompte') r = { ok: true, connecte: true, plan: 'pro', actif: true, statut: 'active', droits: offre.droits, grille: {} };
        if (m.action === 'gestionLire') r = m.quoi === 'mois' ? { ok: true, m: b.pub ? b.pub.m : {} } : m.quoi === 'stats' ? { ok: true, s: b.s, cg: b.cg } : { ok: true, main: b.main, pub: b.pub ? { ...b.pub, m: undefined } : null, ext: b.ext, pm: b.pm };
        if (m.action === 'gestionPoser') { b.ext = GD.ligneAvecGeste(b.ext, { declare: m.declare || null, annuler: m.annuler || null, reglage: m.reglage || null }); r = { ok: true, ext: b.ext }; }
        cb(r); } : undefined);
    }, [JSON.parse(JSON.stringify(B)), D]);
    const clicJs = (s) => R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, s);
    const appui = async (s) => {
      const p = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); return true; }, s);
      if (!p) return false; await w(80);
      const q = await R((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, s);
      if (tel) await t.pg.touchscreen.tap(q[0], q[1]); else await t.pg.mouse.click(q[0], q[1]);
      return true;
    };
    const onglet = async (k) => { if (tel) { await clicJs('[data-vx-plus]'); await w(250); } await clicJs(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(500); };
    const b0 = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b0); await t.pg.mouse.click(...b0); await w(700); await clicJs('[data-vx-maj]'); await w(400);
    await onglet('statistiques'); await w(400);
    if (!vide) { await clicJs('[data-ge-p="tout"]'); await w(300); }   // (1er janv.) jamais « cette année » : les achats d'il y a deux jours peuvent être de l'an dernier
    const shot = async (nom) => { if (!process.env.SHOTS) return; fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ timeout: 120000, animations: 'disabled', path: path.join(process.env.SHOTS, `stats-simples-ext-${vue}${nom ? '-' + nom : ''}.png`) }); };
    const x = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, g = r.querySelector('.ge9[data-ge9="statistiques"]'); if (!g) return null;
      const B = [...g.querySelectorAll('.ge-b')], a = g.querySelector('[data-ge-app="dashboard"]'), q = a && a.getBoundingClientRect(), s = a && a.querySelector('svg').getBoundingClientRect();
      return { tuiles: g.querySelectorAll('[data-ge-cg], [data-ge-cg-t]').length, n: g.querySelectorAll('[data-ge-app="dashboard"]').length, dernier: !!a && B.every((b) => b === a || b.getBoundingClientRect().bottom <= q.top + 1), href: a && a.href, mot: a && a.textContent.trim(), h: q && q.height, ligne: s && Math.abs((s.top + s.bottom) / 2 - (q.top + q.bottom) / 2) <= 2, txt: g.innerText }; });
    ok(x && x.tuiles === 0 && !/Ouvre VRM une fois|compte_ecarte/.test(x.txt), `${vue} : plus aucun chiffre « Tous tes comptes » dans le panneau`, x && x.tuiles);
    ok(x && x.n === 1 && x.dernier && /vrm\.center\/\?tab=dashboard$/.test(x.href) && x.mot === 'Tous tes comptes dans VRM', `${vue} : UNE rangée, tout en bas, ouvre Statistiques dans VRM`, x);
    ok(x && x.h >= 44 && x.h <= 60 && x.ligne, `${vue} : une seule ligne, cible ≥ 44 px`, x && [x.h, x.ligne]);
    await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-app="dashboard"]').scrollIntoView({ block: 'end' })); await shot('');
    ok(!err.length, `${vue} : aucune erreur de page`, err); await t.pg.close();
  }
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ coup d’œil du panneau : tout est vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
