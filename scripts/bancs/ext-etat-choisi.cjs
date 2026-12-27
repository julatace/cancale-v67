// (27 déc., 5.817 `etatchoisi`) « L'ÉTAT DE L'ARTICLE, C'EST LUI QUI DÉCIDE » dans le panneau : Normal · Critique · Toujours, pour le
//  lot puis pour un article ; le repère « À regarder · photo 3 » ; un défaut vu proposé, écrit seulement sur SON toucher. Les VRAIS
//  fichiers de l'extension, le faux fond de ext-publier-vrac.cjs (données INVENTÉES).
//  node scripts/bancs/ext-etat-choisi.cjs [dossier de captures]     CLAIR=1 · W=1440
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const SRC = fs.readFileSync(path.join(__dirname, 'ext-publier-vrac.cjs'), 'utf8');
const { ouvrir, LISTES, fauxFond, photosInventees } = new Function('require', '__dirname', 'process', SRC.slice(SRC.indexOf('const path ='), SRC.indexOf('\n(async () => {')) + '\nreturn { ouvrir, LISTES, fauxFond, photosInventees };')(require, __dirname, { env: process.env, argv: [] });
const DOS = process.argv[2] || '', W = Number(process.env.W) || 1440; if (DOS) fs.mkdirSync(DOS, { recursive: true });
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const t = await ouvrir(nav, { scheme: process.env.CLAIR ? 'light' : 'dark', largeur: W, hauteur: 900, L: LISTES, apparence: process.env.CLAIR ? 'clair' : null }), pg = t.pg, err = []; pg.on('pageerror', (e) => err.push(e.message));
  await pg.evaluate(fauxFond);
  // Le fond d'aujourd'hui : le défaut rangé, et l'IA qui a VU une tache nette sur la 3e photo (elle lit « Bon état »).
  await pg.evaluate(() => { const a = window.chrome.runtime.sendMessage, S = window.__S; S.etat = { mode: 'normal', etat: 'Très bon état' };
    window.chrome.runtime.sendMessage = (m, cb) => { if (m && m.action === 'vracEtatIa') { S.recu.push(m); S.etat = m.etatIA; return setTimeout(() => cb({ ok: true, etatIA: m.etatIA }), 30); }
      if (m && m.action === 'vracRanger' && m.etatIA !== undefined && S.lot) S.lot.etatIA = m.etatIA;
      return a(m, cb && ((r) => { if (m && m.action === 'vracEtat' && r) r.etatIA = S.etat;
        if (m && m.action === 'vracIa' && r && r.champs) { const x = S.lot.articles.find((y) => y.id === m.id), e = x.etatIA || S.lot.etatIA || S.etat; r.etatLu = 'Bon état'; r.champs.etat = e.mode === 'toujours' ? e.etat : 'Bon état'; r.sur.etat = e.mode === 'toujours';
          r.defautsVus = [{ id: 'tache:2', type: 'tache', phrase: 'Tache nette sur le talon', pid: x.photos[2], statut: 'propose' }].concat(e.mode === 'critique' ? [{ id: 'trace:1', type: 'trace', phrase: 'Traces légères sur la semelle', pid: x.photos[1], statut: 'propose' }] : []); }
        cb(r); })); }; });
  const R = (f, a) => pg.evaluate(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s), qq = (s) => [...r.querySelectorAll(s)]; return (${f})(a);`), a);
  const clic = (s) => R("(s) => { const e = q(s); if (!e) return false; e.click(); return !e.disabled; }", s), att = (n) => pg.waitForTimeout(n);
  const cap = async (n) => { if (DOS) await pg.screenshot({ path: path.join(DOS, n + '.png'), timeout: 90000 }).catch(() => console.log('ℹ️  capture pas prise : ' + n)); };
  const dernier = (a) => pg.evaluate((a) => window.__S.recu.filter((m) => m.action === a).pop(), a);
  const b = await R("() => { const x = q('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; }"); await pg.mouse.move(...b); await pg.mouse.click(...b); await att(800);
  if (!(await clic('[data-onglet-b="publier"]'))) { await clic('[data-onglet-b="annonces"]'); await att(500); await clic('[data-onglet-b="publier"]'); } await att(400);
  ok(await R("() => q('[data-et9=\"lot\"]') && q('[data-et9=\"lot\"]').getAttribute('data-et9-mode') === 'normal'"), 'E1 le choix est là AVANT les photos, « Normal » par défaut'); await cap('01-photos-normal');
  await clic('[data-et9="lot"] [data-et9-m="toujours"]'); await att(150);
  ok(await R("() => q('[data-et9-e][aria-checked=\"true\"]').innerText.trim() === 'Très bon état' && qq('[data-et9-e]').length === 5"), 'E2 « Toujours » : ses cinq états, « Très bon état » choisi'); await cap('02-photos-toujours');
  ok(await R("() => qq('.et9 button').every((x) => x.getBoundingClientRect().height >= 44)"), 'E2 cibles de 44 px'); ok(await R("() => q('.et9 small').innerText.trim().split(/\\s+/).length <= 8"), 'E2 une phrase de 8 mots au plus');
  const ph = await photosInventees(pg, 2, 4);
  await pg.evaluate(async (l) => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vc9]'); const dt = new DataTransfer(); for (const x of l) dt.items.add(new File([Uint8Array.from(atob(x.b), (c) => c.charCodeAt(0))], x.n, { type: 'image/jpeg', lastModified: x.t })); z.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); }, ph.map((p) => ({ b: p.buffer.toString('base64'), n: p.name, t: p.t })));
  for (let i = 0; i < 60 && !(await R("() => !!q('[data-vc9=\"tri\"]')")); i++) await att(250);
  await R("() => qq('[data-vc9-g=\"ok\"]').forEach((x) => x.click())"); await att(150); await clic('[data-vc9-valider]'); await att(400); await clic('[data-vc9-art]'); await att(300);
  ok(((await dernier('vracRanger')) || {}).etatIA.mode === 'toujours', 'E3 le choix du lot est gardé avec la série');
  const etat = () => R("() => (q('[data-fo9-case=\"etat\"][aria-pressed=\"true\"]') || { getAttribute: () => null }).getAttribute('data-v')");
  await clic('[data-vc9-ia]'); await att(500); await cap('03-article-toujours');
  ok((await etat()) === 'Très bon état', 'E4 « Toujours » ⇒ SON état posé tel quel, malgré la tache vue', await etat());
  ok(await R("() => q('[data-et9-regarder]') && q('[data-et9-regarder]').innerText.trim() === 'À regarder · photo 3' && !q('[data-et9-defauts]')"), 'E4 un petit repère « À regarder · photo 3 », aucune carte');
  ok(await R("() => !/tache/i.test(q('[data-fo9=\"description\"]').value)"), 'E4 la description ne parle d’aucun défaut');
  await clic('[data-et9-ouvrir]'); await att(120); await clic('[data-et9="article"] [data-et9-m="critique"]'); await att(250); await cap('04-article-critique');
  ok((await etat()) === 'Bon état' && await R("() => q('[data-et9-defauts=\"1\"]') && !q('[data-et9-regarder]')"), 'E5 CET article en « Critique » : le défaut est proposé, l’état suit, sans nouvel appel', await etat());
  ok(await R("() => q('[data-et9=\"lot\"]').getAttribute('data-et9-mode') === 'toujours'"), 'E5 le lot garde son choix');
  ok(await R("() => !/tache/i.test(q('[data-fo9=\"description\"]').value)"), 'E5 rien n’est écrit sans son accord');
  await clic('[data-et9-ignorer]'); await att(200); ok((await etat()) !== 'Satisfaisant' && await R("() => !q('[data-et9-defauts]')"), 'E6 « Ignorer » : la carte part', await etat());
  await R("() => qq('[data-vc9-art]')[1].click()"); await att(250); await clic('[data-et9-ouvrir]'); await att(120); await clic('[data-et9="article"] [data-et9-m="critique"]'); await att(150); await clic('[data-vc9-ia]'); await att(500); await cap('05-article2-critique');
  ok(await R("() => q('[data-et9-defauts=\"2\"]')") !== null, 'E7 « Critique » avant l’IA : les défauts légers sont proposés aussi'); await clic('[data-et9-ecrire]'); await att(200);
  ok(await R("() => /Tache nette sur le talon\\./.test(q('[data-fo9=\"description\"]').value)"), 'E7 « Écrire » : SA phrase entre dans l’annonce'); await cap('06-ecrit');
  await clic('[data-et9-comme]'); await att(150); ok((await etat()) === 'Très bon état' && await R("() => !q('[data-et9=\"article\"]')"), 'E7 « Comme le lot » : l’article reprend le choix du lot', await etat());
  await clic('[data-et9="lot"] [data-et9-m="critique"]'); await att(150); await clic('[data-et9-garder]'); await att(200);
  ok(((await dernier('vracEtatIa')) || {}).etatIA.mode === 'critique' && await R("() => q('[data-et9-garder]').innerText.trim() === 'Gardé'"), 'E8 « Garder pour la suite » : écrit dans la ligne partagée avec l’app'); await cap('07-garde');
  ok(!err.length, 'aucune erreur de page', err);
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ ext-etat-choisi'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
