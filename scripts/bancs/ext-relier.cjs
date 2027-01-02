// « RELIER » DEPUIS LE PANNEAU (2 janv. ; remplace le banc du tableau du 31 déc.) — Julien : « enlève le bouton Relier dans l'extension […]
//  quand on appuie sur relier ça emmène dans l'application avec toutes les données regroupées ». Le vrai panneau, un fond INVENTÉ :
//   · plus de bouton « Relier » dans la ligne du titre, plus de tableau dans l'extension ;
//   · la fiche ouverte mène à vrm.center/?relier=<cet article>, et dit l'achat déjà relié ; 44 px au doigt ; rien ne déborde ; rien n'est écrit.
//   · (2 janv., « on verra bien la facture d'achat ») une vente reliée à un achat Kops : « Acheté 12,00 € · Kops · 3 déc. », sans bouton mort ; une annonce
//     reliée à l'achat d'un AUTRE de ses comptes : son pseudo, et « Voir le reçu » qui s'ouvre au clic ; une lecture ratée : « — ».
//  node scripts/bancs/ext-relier.cjs   VUES=1440-sombre,1440-clair,390-sombre,390-clair   SHOTS=<dossier>
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const { chromium } = require('playwright');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const PANNEAU = ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-relier.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-accueil.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + PANNEAU.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  await Promise.all((process.env.VUES || '1512-sombre,1512-clair,390-sombre,390-clair').split(',').map(async (vue) => {
    const [Ls, theme] = vue.split('-'), L = Number(Ls), tel = L < 600;
    const t = await ouvrir(nav, { scheme: theme === 'sombre' ? 'dark' : 'light', largeur: L, hauteur: tel ? 844 : 900, mobile: tel, apparence: theme, L: JSON.parse(JSON.stringify(LISTES)) }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = [];
    t.pg.on('pageerror', (e) => err.push(String(e && e.message)));
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#8a8f98"/></svg>' }));
    const v = LISTES.ventes.liste[0], tx = String(v.tx || v.transaction_id || v.id);
    const a1 = LISTES.annonces.liste.slice(0, 2).map((x) => String(x.id)), an = new Date().getFullYear(), A0 = { achat: '5000000009', titre: 'Achat relié du banc', date: Date.parse(`${an - 1}-12-03T12:00:00Z`), prix: 12, compte: '' };
    await R(({ tx, a1, A0 }) => { window.__env = []; window.__ouvert = []; const a = window.chrome.runtime.sendMessage; window.open = (u) => { window.__ouvert.push(String(u)); return { document, close() {}, location: { set href(x) { window.__ouvert.push(String(x)); } } }; };
      const REP = { ['v:' + tx]: { ok: true, compte: '111', achats: [{ ...A0, source: 'kops', piece: '' }] }, ['a:' + a1[0]]: { ok: true, compte: '111', achats: [{ ...A0, source: 'vinted', compte: 'shop_achats', prix: 1234.5, piece: 'recu' }] }, ['a:' + a1[1]]: { ok: false, code: 'lecture' } };
      window.chrome.runtime.sendMessage = (m, cb) => { window.__env.push(JSON.parse(JSON.stringify(m)));
        if (m.action === 'achatRelie') { setTimeout(() => cb && cb(REP[m.cle] || { ok: true, achats: [] }), 30); return; }
        if (m.action === 'recuAchat') { cb({ ok: true, tx: m.tx, pdf: btoa('%PDF-1.4') }); return; }
        return a(m, cb); }; }, { tx, a1, A0 });
    const O = 'document.getElementById("vrm-badge").shadowRoot', clic = (s) => R(([s, o]) => { const e = eval(o).querySelector(s); if (e) e.click(); return !!e; }, [s, O]);
    const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await w(700);
    for (const k of ['annonces', 'achats', 'ventes']) {
      if (tel) { await clic('[data-vx-plus]'); await w(250); }
      await clic(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(500);
      ok(await R((o) => !eval(o).querySelector('[data-rl31-ouvrir], [data-rl31]'), O), `${vue} · ${k} : ni bouton « Relier » au titre, ni tableau`);
    }
    ok(await clic(`[data-fiche-b="v:${tx}"]`), `${vue} : la fiche d'une vente s'ouvre`); await w(700);
    const f = await R((o) => { const a = eval(o).querySelector('li[data-ouverte] [data-rl31-app]'); if (!a) return null; a.scrollIntoView({ block: 'center' }); const q = a.getBoundingClientRect(), l = a.closest('[data-rl31-ligne]'); return { achat: !!l.querySelector('[data-rl31-achat]'), piece: !!l.querySelector('[data-rl31-piece]'), href: a.href, cible: a.target, h: Math.round(q.height), droite: q.right <= innerWidth + 1, t: l.innerText }; }, O);
    ok(f && f.href === `https://vrm.center/?relier=v%3A${tx}` && f.cible === '_blank', `${vue} : la fiche mène à l'app, sur CETTE vente`, f);
    const sp = (x) => String(x || '').replace(/\s+/g, ' ');
    ok(f && new RegExp(`Acheté 12,00 € · Kops · 3 déc\\. ${an - 1} Achat relié du banc`).test(sp(f.t)) && /Changer dans VRM/.test(f.t) && !f.piece, `${vue} : l'achat Kops relié est dit, sans bouton mort`, f);
    const photo = async (n) => { if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ path: path.join(process.env.SHOTS, `ext-relier-${n}-${vue}.png`) }); } };
    await photo('kops');
    if (tel) { await clic('[data-vx-plus]'); await w(250); } await clic('.side6 .nav6:not(.tel7)[data-onglet-b="annonces"]'); await w(500);
    const fiche = async (id) => { await clic(`[data-fiche-b="a:${id}"]`); await w(500); return R((o) => { const l = eval(o).querySelector('[data-fiche] [data-rl31-ligne]'); if (!l) return null; l.scrollIntoView({ block: 'center' }); const q = [...l.querySelectorAll('button, a')].map((x) => x.getBoundingClientRect()), d = l.getBoundingClientRect(), tu = eval(o).querySelector('[data-fiche] [data-fait="achat"]'); return { t: l.innerText, h: Math.min(...q.map((x) => Math.round(x.height))), ok: q.every((x) => x.right <= innerWidth + 1) && d.right <= innerWidth + 1, deux: !!(tu && tu.offsetParent) }; }, O); };
    const g = await fiche(a1[0]); await photo('recu');
    ok(g && new RegExp(`Acheté 1 234,50 € · Vinted \\(shop_achats\\) · 3 déc\\. ${an - 1} Achat relié du banc`).test(sp(g.t)) && /Voir le reçu/.test(g.t), `${vue} : l'achat d'un autre de ses comptes, son pseudo, son reçu`, g);
    ok(g && g.h >= 44 && g.ok && !g.deux, `${vue} : 44 px, rien ne déborde, le prix d'achat une seule fois`, g);
    await clic('[data-rl31-piece="recu"]'); await w(150); const ou = await R(() => [window.__env.filter((m) => m.action === 'recuAchat').map((m) => m.tx), window.__ouvert]);
    ok(ou[0].join() === '5000000009' && ou[1].some((x) => /^blob:/.test(x)), `${vue} : « Voir le reçu » ouvre le PDF de CET achat`, ou);
    await clic(`[data-fiche-b="a:${a1[0]}"]`); await w(200); const h = await fiche(a1[1]); await photo('pas-lu');
    ok(h && /Achat : —/.test(h.t) && !/Voir/.test(h.t), `${vue} : lecture ratée ⇒ « — », aucun bouton mort`, h);
    ok(await R(() => { const n = {}; for (const m of window.__env) if (m.action === 'achatRelie') n[m.cle] = (n[m.cle] || 0) + 1; return Object.keys(n).length === 3 && Object.values(n).every((x) => x === 1); }), `${vue} : une lecture par fiche ouverte, pas une par ligne`);
    ok(f && f.h >= 44 && f.droite, `${vue} : 44 px, rien ne déborde`, f);
    ok(await R(() => !window.__env.some((m) => m.action === 'relierPoser')), `${vue} : rien n'est écrit depuis le panneau`); ok(!err.length, `${vue} : aucune erreur`, err);
    await t.pg.close();
  }));
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ relier depuis le panneau : tout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
