// (31 déc., stats-simples) « TOUS TES COMPTES — EN UN COUP D'ŒIL » DANS LE PANNEAU, AU VRAI CLIC. Julien : « des statistiques simples…
// la valeur du stock que j'ai retiré, combien ça a coûté, combien d'argent arrive » ; « bien mettre en avant que c'est global ».
//  Le vrai panneau (harnais de grand-panneau.cjs), une base INVENTÉE (_gestion-donnees.cjs + des achats et un stock inventés, rien de réel),
//  la publication `vrm_gestion.cg` bâtie par la fonction même de l'app (src/coupDoeil.js `publicationCoupDoeil`) :
//   · le bloc est le PREMIER de la page, titre « Tous tes comptes », N comptes (le compte écarté n'y est pas) ;
//   · chaque tuile = la règle (la copie recopiée), « au moins » + « k/m avec prix » quand un prix manque, « — » quand rien n'est lu ;
//   · toucher une tuile ouvre la part de CHAQUE compte, et la somme des parts = la tuile ; sans publication ⇒ une phrase et un bouton, jamais un 0.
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
    const lu = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot, g = r.querySelector('.ge9[data-ge9="statistiques"]'); if (!g) return null;
      const s = g.querySelector('[data-ge-cg]'), premier = g.querySelector('.ge-b'); const T = [...(s ? s.querySelectorAll('[data-ge-cg-t]') : [])].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-ge-cg-t'), etat: e.getAttribute('data-ge-cg-etat'), c: e.getAttribute('data-ge-cg-c'), n: e.getAttribute('data-ge-cg-n'), am: e.getAttribute('data-ge-cg-au-moins'), t: e.innerText.replace(/\s+/g, ' '), w: b.width, h: b.height, x: b.left, y: b.top }; });
      const d = s && s.querySelector('[data-ge-cg-detail]');
      return { s: !!s, premier: premier === s, titre: s ? s.querySelector('h2').textContent : '', comptes: s && s.querySelector('[data-ge-cg-comptes]') ? Number(s.querySelector('[data-ge-cg-comptes]').getAttribute('data-ge-cg-comptes')) : null, texte: s ? s.innerText.replace(/\s+/g, ' ') : '', T,
        det: d ? { k: d.getAttribute('data-ge-cg-detail'), parts: [...d.querySelectorAll('[data-ge-cg-part]')].map((p) => ({ k: p.getAttribute('data-ge-cg-part'), c: p.getAttribute('data-ge-cg-part-c'), t: p.innerText.replace(/\s+/g, ' ') })) } : null }; });
    let x = await lu();
    ok(x && x.s && x.premier, `${vue} : « Tous tes comptes » est le PREMIER bloc de Statistiques`, x && { s: x.s, premier: x.premier });
    ok(x && x.titre === 'Tous tes comptes', `${vue} : le titre dit « Tous tes comptes »`, x && x.titre);
    if (vide) {
      // (1er janv., décision : « une phrase et un bouton ») Rien de publié : ni case, ni « — » répété, ni 0 — « pas su » n'est jamais un chiffre.
      ok(x.T.length === 0, `${vue} : rien de publié ⇒ aucune case vide`, x.T.map((q) => q.t));
      ok(!/\d+\s*€|(^|\s)0(\s|$)/.test(x.texte), `${vue} : « pas su » n'est jamais écrit 0 ni en euros`, x.texte.slice(0, 300));
      ok((x.texte.match(/VRM s’ouvre dans un onglet/g) || []).length === 1, `${vue} : UNE phrase, qui dit ce que fait le bouton`, x.texte.slice(0, 300));
      const bo = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, l = [...r.querySelectorAll('[data-ge-cg] button[data-ge-calculer]')].filter((e) => e.getClientRects().length); return l.map((e) => Math.round(e.getBoundingClientRect().height)); });
      ok(bo.length === 1 && bo[0] >= (tel ? 44 : 32), `${vue} : UN bouton, qui calcule`, bo);
      ok(x.comptes === null || x.comptes === 0, `${vue} : aucun compte compté sans publication`);
    } else {
    ok(x && x.T.length >= 6 && x.T.every((q) => q.w >= 44 && q.h >= 44), `${vue} : six tuiles, cibles ≥ 44 px`, x && x.T.map((q) => [q.k, Math.round(q.w), Math.round(q.h)]));
    const col = x ? new Set(x.T.map((q) => Math.round(q.x))).size : 0;
    ok(tel ? col === 2 : col >= 3 && col <= 4, `${vue} : la grille a ${col} colonnes (${tel ? '2 au téléphone' : '3–4 à l’ordinateur'})`);
      ok(x.comptes === 2 && !/compte_ecarte/.test(x.texte) && /2 comptes Vinted/.test(x.texte), `${vue} : 2 comptes Vinted comptés (l'écarté n'y est pas)`, [x.comptes, x.texte.slice(0, 200)]);
      const t = (k) => x.T.find((q) => q.k === k) || {};
      ok(t('recupere').c === '16500' && t('recupere').am === '1' && /2\/3 avec prix/.test(t('recupere').t) && t('recupere').n === '6', `${vue} : récupéré = au moins 165 € · 6 articles · 2/3 avec prix (le lot de 4 entier)`, t('recupere'));
      ok(t('retirer').n === '3' && t('retirer').c === '2600' && /1\/3 avec prix/.test(t('retirer').t), `${vue} : à retirer = les 3 colis de Colis, au moins 26 € · 1/3 avec prix`, t('retirer'));
      ok(t('route').c === '3800' && t('route').am === '1', `${vue} : en route = au moins 38 € (un prix manque)`, t('route'));
      ok(t('aVenir').c === '29170' && t('aVenir').am === '1', `${vue} : argent qui arrive = au moins 291,70 € (sans le compte écarté, eBay incomplet)`, t('aVenir'));
      ok(t('stock').n === '41' && t('stock').c === '113000' && t('stock').am === '1' && /affiché/.test(t('stock').t), `${vue} : stock en vente 41 articles · au moins 1 130 € · affiché`, t('stock'));
      await shot('');
      for (const k of ['recupere', 'aVenir', 'stock']) {
        await appui(`[data-ge-cg-t="${k}"]`); await w(300); const y = await lu();
        const somme = y.det ? y.det.parts.reduce((s, p) => s + (Number(p.c) || 0), 0) : -1, tuile = Number((y.T.find((q) => q.k === k) || {}).c);
        ok(y.det && y.det.k === k && y.det.parts.length >= 2 && somme === tuile && !y.det.parts.some((p) => /compte_ecarte/.test(p.t)), `${vue} : « ${k} » touchée ⇒ la part de chaque compte, Σ ${somme} = ${tuile}`, y.det);
        if (k === 'recupere') await shot('detail');
      }
      await appui('[data-ge-cg-t="stock"]'); await w(250); x = await lu();
      ok(!x.det, `${vue} : un second appui referme`);
    }
    if (vide) await shot('');
    ok(!err.length, `${vue} : aucune erreur de page`, err); await t.pg.close();
  }
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ coup d’œil du panneau : tout est vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
