// (31 déc., v18-relier-ext) « RELIER » DANS LE PANNEAU : LE tableau à deux colonnes, à 1440 et 390, sombre et clair.
//  Le vrai panneau (harnais de grand-panneau.cjs) avec vrm-relier.js et vrm-pages.js (css31), un fond INVENTÉ (le compte 111 seul) :
//   · « Relier » dans la ligne du titre de Ventes, Achats, Annonces ; il ouvre le tableau : Achats | Ventes · En ligne · Préparées ;
//   · un achat puis un article ⇒ la question, UN bouton plein ; « Oui » ⇒ UN envoi `relierPoser` (geste oui) ; « Relié · … » ; « Annuler » ;
//   · noir #0B0B0D la nuit ; 44 px au doigt ; rien ne déborde ; jamais « paire » ; le lien « Les autres comptes » vers vrm.center.
//  node scripts/bancs/ext-relier.cjs   VUES=1440-sombre,1440-clair,390-sombre,390-clair   SHOTS=<dossier>
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const { chromium } = require('playwright');
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const PANNEAU = ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-relier.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-mails.js', 'vrm-accueil.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + PANNEAU.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const T0 = Date.now(), J = 86400000, ph = (k) => `https://images1.vinted.net/banc/r${k}.jpg`;
const TABLEAU = { ok: true, connecte: true, compte: { id: '111', nom: 'shop_sophie' }, lu: 0,
  achats: [{ tx: '5000000001', titre: 'Lot de 2 Nike Air Max 90', photo: ph(1), date: T0 - 3 * J, lot: true, compte: '111' }, { tx: '5000000002', titre: 'Adidas Samba OG noires 41', photo: ph(2), date: T0 - 5 * J, lot: false, compte: '111' },
    { tx: '5000000003', titre: 'New Balance 550 crème 42', photo: ph(3), date: T0 - 9 * J, lot: false, compte: '111' }, { tx: '5000000004', titre: 'Asics Gel-Kayano 14 argent 43 — un titre très long pour voir la coupe', photo: ph(4), date: T0 - 12 * J, lot: false, compte: '111' }],
  ventes: [{ cle: 'v:9100000001', item: '7101', titre: 'Nike Dunk Low Panda 43', photo: ph(5), compte: '111', lien: { achat: '5000000009', titre: 'Dunk Panda (Vinted)', attente: false } }, { cle: 'v:9100000002', item: '7102', titre: 'Puma Suede bleues 40', photo: ph(6), compte: '111', lien: null }],
  enligne: [{ cle: 'a:7001', titre: 'Nike Air Max 90 blanches 42', photo: ph(7), compte: '111', lien: null }, { cle: 'a:7002', titre: 'Nike Air Max 90 blanches 43', photo: ph(8), compte: '111', lien: null }, { cle: 'a:7003', titre: 'Adidas Samba OG noires 41', photo: ph(9), compte: '111', lien: null }],
  preparees: [{ cle: 'ea:f1', titre: 'New Balance 550 crème 42', photo: '', num: '40', compte: '111', lien: null }] };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const vue of (process.env.VUES || '1440-sombre,1440-clair,390-sombre,390-clair').split(',')) {
    const [Ls, theme] = vue.split('-'), L = Number(Ls), tel = L < 600, scheme = theme === 'sombre' ? 'dark' : 'light';
    const t = await ouvrir(nav, { scheme, largeur: L, hauteur: tel ? 844 : 900, mobile: tel, apparence: theme, L: JSON.parse(JSON.stringify(LISTES)) }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = []; t.pg.on('pageerror', (e) => err.push(e.message));
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#8a8f98"/></svg>' }));
    await R((tb) => {
      window.__env = []; window.__tb = tb; const a = window.chrome.runtime.sendMessage;
      window.chrome.runtime.sendMessage = (m, cb) => { window.__env.push(JSON.parse(JSON.stringify(m)));
        if (m.action === 'relierTableau') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(window.__tb))), 30); return; }
        if (m.action === 'relierPoser') { const tb = window.__tb, x = [...tb.ventes, ...tb.enligne, ...tb.preparees].find((y) => y.cle === m.cible), ach = tb.achats.find((y) => y.tx === m.achat);
          if (x) x.lien = m.geste === 'delier' || m.op === 'delier' ? null : { achat: m.achat, titre: ach ? ach.titre : m.achat, attente: true };
          setTimeout(() => cb && cb({ ok: true, at: Date.now() }), 30); return; }
        return a(m, cb); };
    }, TABLEAU);
    const ombre = 'document.getElementById("vrm-badge").shadowRoot';
    const clic = (s) => R(([s, o]) => { const e = eval(o).querySelector(s); if (e) e.click(); return !!e; }, [s, ombre]);
    const shot = async (nom) => { if (!process.env.SHOTS) return; fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ path: path.join(process.env.SHOTS, `ext-relier-${vue}-${nom}.png`) }); };
    const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await w(700);
    for (const k of ['annonces', 'achats', 'ventes']) {
      if (tel) { await clic('[data-vx-plus]'); await w(250); }
      await clic(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(500);
      ok(await R((o) => !!eval(o).querySelector('.tete6 [data-rl31-ouvrir]'), ombre), `${vue} · ${k} : « Relier » dans la ligne du titre`);
    }
    await shot('0-ventes');
    await clic('.tete6 [data-rl31-ouvrir]'); await w(500);
    const forme = () => R((o) => { const r = eval(o), s = r.querySelector('[data-rl31]'); if (!s) return null; const c = s.getBoundingClientRect(), vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const cibles = [...s.querySelectorAll('button, a')].filter(vis).map((e) => [e.textContent.trim().slice(0, 20), Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 44);
      const deborde = [...s.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return vis(e) && (b.right > c.right + 1 || b.left < c.left - 1); }).map((e) => e.className).slice(0, 5);
      return { cols: s.querySelectorAll('[data-rl31-col]').length, achats: s.querySelectorAll('[data-rl31-achat]').length, arts: s.querySelectorAll('[data-rl31-art]').length, sections: [...s.querySelectorAll('.ux-titre')].map((h) => h.firstChild.textContent.trim()),
        pleins: [...s.querySelectorAll('.vu-plein')].filter(vis).length, fond: getComputedStyle(s).backgroundColor, cibles, deborde, large: c.width <= innerWidth, texte: s.innerText, qH: Math.round(((s.querySelector('.rl31-q') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect()).height), autres: (s.querySelector('[data-rl31-app]') || {}).href || '' }; }, ombre);
    let f = await forme();
    ok(f && f.cols === 2 && f.achats === 4 && f.arts === 6 && f.sections.join('|') === 'Achats|Ventes|En ligne|Préparées', `${vue} : le tableau — Achats | Ventes · En ligne · Préparées`, f && { cols: f.cols, s: f.sections, a: f.achats, r: f.arts });
    ok(f && (theme === 'sombre' ? f.fond === 'rgb(11, 11, 13)' : f.fond === 'rgb(255, 255, 255)'), `${vue} : fond ${theme === 'sombre' ? 'noir #0B0B0D' : 'blanc'}`, f && f.fond);
    ok(f && !f.cibles.length && !f.deborde.length && f.large, `${vue} : 44 px au doigt, rien ne déborde`, f && { c: f.cibles, d: f.deborde });
    ok(f && !/\bpaires?\b/i.test(f.texte) && /Relié · Dunk Panda/.test(f.texte) && /^https:\/\/vrm\.center\/\?relier=/.test(f.autres), `${vue} : « article », « Relié · … » sur une vente reliée, le lien « Les autres comptes » vers l’app`, f && f.autres);
    await shot('1-ouvert');
    await clic('[data-rl31-achat="5000000001"]'); await w(120); await clic('[data-rl31-art="a:7001"]'); await w(200);
    f = await forme(); const env0 = await R(() => window.__env.filter((m) => m.action === 'relierPoser').length);
    ok(f && env0 === 0 && f.pleins === 1 && /Relier « Lot de 2/.test(f.texte) && f.qH <= (tel ? 80 : 40), `${vue} : un achat puis un article ⇒ la question, UN bouton plein, rien envoyé`, f && { p: f.pleins, env0, qH: f.qH });
    await shot('2-question');
    await clic('[data-rl31-oui]'); await w(500);
    const env = await R(() => window.__env.filter((m) => m.action === 'relierPoser')); f = await forme();
    ok(env.length === 1 && env[0].geste === 'oui' && env[0].cible === 'a:7001' && env[0].achat === '5000000001' && /Relié · Lot de 2/.test(f.texte) && f.pleins === 0, `${vue} : « Oui » ⇒ UN envoi (a:7001 → 5000000001), « Relié · Lot de 2… »`, env);
    ok(await R((o) => !!eval(o).querySelector('[data-rl31-annuler]'), ombre), `${vue} : « Annuler » proposé`);
    await shot('3-relie');
    await clic('[data-rl31-annuler]'); await w(500);
    const env2 = await R(() => window.__env.filter((m) => m.action === 'relierPoser')); f = await forme();
    ok(env2.length === 2 && env2[1].geste === 'annuler' && env2[1].op === 'delier' && !/Relié · Lot de 2/.test(f.texte), `${vue} : « Annuler » défait le lien`, env2[1]);
    await clic('[data-rl31-fermer].rl31-x'); await w(200);
    ok(!(await R((o) => !!eval(o).querySelector('[data-rl31]'), ombre)), `${vue} : × ferme le tableau`);
    // Compte de l'onglet inconnu : le tableau le dit, aucune colonne.
    await R(() => { window.__tb = { ok: true, connecte: true, compte: null }; }); await clic('.tete6 [data-rl31-ouvrir]'); await w(400);
    f = await forme(); ok(f && f.cols === 0 && /inconnu/.test(f.texte), `${vue} : compte de l’onglet inconnu ⇒ dit, rien à relier`, f && f.texte.slice(0, 120)); await shot('4-sans-compte');
    ok(!err.length, `${vue} : aucune erreur`, err); await t.pg.close();
  }
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ relier dans le panneau : tout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
