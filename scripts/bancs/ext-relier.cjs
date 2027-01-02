// « RELIER » DEPUIS LE PANNEAU (2 janv. ; remplace le banc du tableau du 31 déc.) — Julien : « enlève le bouton Relier dans l'extension […]
//  quand on appuie sur relier ça emmène dans l'application avec toutes les données regroupées ». Le vrai panneau, un fond INVENTÉ :
//   · plus de bouton « Relier » dans la ligne du titre, plus de tableau dans l'extension ;
//   · la fiche ouverte mène à vrm.center/?relier=<cet article>, et dit l'achat déjà relié ; 44 px au doigt ; rien ne déborde ; rien n'est écrit.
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
  await Promise.all((process.env.VUES || '1440-sombre,1440-clair,390-sombre,390-clair').split(',').map(async (vue) => {
    const [Ls, theme] = vue.split('-'), L = Number(Ls), tel = L < 600;
    const t = await ouvrir(nav, { scheme: theme === 'sombre' ? 'dark' : 'light', largeur: L, hauteur: tel ? 844 : 900, mobile: tel, apparence: theme, L: JSON.parse(JSON.stringify(LISTES)) }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = [];
    t.pg.on('pageerror', (e) => err.push(String(e && e.message)));
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#8a8f98"/></svg>' }));
    const v = LISTES.ventes.liste[0], tx = String(v.tx || v.transaction_id || v.id);
    await R((tx) => { window.__env = []; const a = window.chrome.runtime.sendMessage;
      window.chrome.runtime.sendMessage = (m, cb) => { window.__env.push(JSON.parse(JSON.stringify(m)));
        if (m.action === 'relierTableau') { setTimeout(() => cb && cb({ ok: true, connecte: true, compte: { id: '111', nom: 'shop_sophie' }, lu: 0, achats: [], enligne: [], preparees: [], ventes: [{ cle: 'v:' + tx, titre: 'x', compte: '111', lien: { achat: '5000000009', titre: 'Achat relié du banc' } }] }), 30); return; }
        return a(m, cb); }; }, tx);
    const O = 'document.getElementById("vrm-badge").shadowRoot', clic = (s) => R(([s, o]) => { const e = eval(o).querySelector(s); if (e) e.click(); return !!e; }, [s, O]);
    const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await w(700);
    for (const k of ['annonces', 'achats', 'ventes']) {
      if (tel) { await clic('[data-vx-plus]'); await w(250); }
      await clic(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(500);
      ok(await R((o) => !eval(o).querySelector('[data-rl31-ouvrir], [data-rl31]'), O), `${vue} · ${k} : ni bouton « Relier » au titre, ni tableau`);
    }
    ok(await clic(`[data-fiche-b="v:${tx}"]`), `${vue} : la fiche d'une vente s'ouvre`); await w(700);
    const f = await R((o) => { const a = eval(o).querySelector('li[data-ouverte] [data-rl31-app]'); if (!a) return null; a.scrollIntoView({ block: 'center' }); const q = a.getBoundingClientRect(), l = a.closest('[data-rl31-ligne]'); return { href: a.href, cible: a.target, h: Math.round(q.height), droite: q.right <= innerWidth + 1, t: l.innerText }; }, O);
    ok(f && f.href === `https://vrm.center/?relier=v%3A${tx}` && f.cible === '_blank', `${vue} : la fiche mène à l'app, sur CETTE vente`, f);
    ok(f && /Relié · Achat relié du banc/.test(f.t) && /Changer dans VRM/.test(f.t), `${vue} : l'achat déjà relié est dit`, f && f.t);
    ok(f && f.h >= 44 && f.droite, `${vue} : 44 px, rien ne déborde`, f);
    ok(await R(() => !window.__env.some((m) => m.action === 'relierPoser')), `${vue} : rien n'est écrit depuis le panneau`); ok(!err.length, `${vue} : aucune erreur`, err);
    if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ path: path.join(process.env.SHOTS, `ext-relier-${vue}.png`) }); }
    await t.pg.close();
  }));
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ relier depuis le panneau : tout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
