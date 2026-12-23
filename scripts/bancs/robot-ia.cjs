#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
//  banc robot-ia — LA ZONE DU ROBOT ET « DEMANDER AU ROBOT » RENDUES (22 déc. 2026)
// ══════════════════════════════════════════════════════════════════════════════
//  La VRAIE zone (src/robot/assistant/ZoneRobot.jsx) et la VRAIE feuille (DemanderRobot.jsx) sur des données INVENTÉES,
//  à 390 px tactile et 1512 px, clair et sombre :
//   R1 la zone : le robot + « Demander au robot », 44 px, rien ne déborde ;
//   R2 le conseil du jour (colis avant demain) : UN, avec son geste, « Plus tard », « Ne plus me le dire » ; « Plus tard »
//      le retire et la mémoire le note ;
//   R3 la feuille : une question connue ⇒ le chiffre posé (« 1 234,50 € »), UN bouton plein « Ouvrir » qui mène à l'écran ;
//   R4 une question inconnue ⇒ « Je ne sais pas encore répondre à ça », AUCUN chiffre, des questions possibles ;
//   R5 pas su ⇒ « — » ; R6 le journal de l'IA montre ce que robotDit a écrit ;
//   R7 le lundi : la carte du bilan (ventes, vendu, qui dorment, UNE action), « Fermer » la retire.
//  Captures : $SHOTS (par défaut /tmp/banc-robot-ia) — À REGARDER.
// ══════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules')) ? path.join(RACINE, 'node_modules') : '/home/user/cancale-v67/node_modules';
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8987;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-robot-ia');
const DOSSIER = path.join(os.tmpdir(), 'banc-robot-ia-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const O = path.join(RACINE, 'outils', 'robot-ia');
  return esbuild.build({ entryPoints: [path.join(O, 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /(^|\/)App\.jsx$/ }, () => ({ path: path.join(O, 'app-banc.js') }));
      b.onResolve({ filter: /carteChiffres\.js$/ }, () => ({ path: path.join(O, 'chiffres-banc.js') }));
      b.onResolve({ filter: /ecrans\/MaSemaine\.jsx$/ }, () => ({ path: path.join(O, 'semaine-banc.js') }));
    } }] })
    .then(() => fs.copyFileSync(path.join(O, 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const JEUDI = Date.parse('2026-12-17T13:00:00Z');
const LUNDI = Date.parse('2026-12-21T09:00:00Z');
const donnees = (t) => ({
  local: { vrm_robot_conseil_jour: {}, vrm_colis_aposter: { at: t - 3600e3, liste: [
    { nom: 'Veste en jean', num: '12', jour: new Date(t + 86400e3).toISOString().slice(0, 10), estimee: false },
    { nom: 'Nike Dunk Low', num: '13', jour: new Date(t + 86400e3).toISOString().slice(0, 10), estimee: false }] }, vrm_robot_guide: {} },
  chiffres: { vendu: { valeur: 1234.5 }, ventes: { valeur: 18 }, recu: { valeur: null, raison: 'encours' }, aposter: { valeur: 2 }, urssafapayer: { valeur: 153 } },
  semaine: { lundi: '2026-12-14', chiffres: { ventes: { valeur: 6 }, vendu: { valeur: 312 }, brut: { n: 6, nCout: 6 } }, dorment: { etat: 'su', n: 9, auMoins: false } },
});

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const nom = `R${largeur}-${theme}`;
  const ouvrir = async (t) => {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
    const page = await ctx.newPage();
    const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
    await page.clock.setFixedTime(new Date(t));
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    const D = donnees(t);
    await page.evaluate((d) => { window.__local = d.local; window.__chiffres = d.chiffres; window.__semaine = d.semaine; window.__colisSemaine = { n: 2, auMoins: false }; window.__monter(); }, D);
    await page.waitForSelector('[data-banc-pret]', { state: 'attached' });
    await page.waitForSelector('[data-robot-ia-zone]', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400);
    return { ctx, page, erreurs };
  };
  // ── Un jeudi : la zone, le conseil, la feuille ───────────────────────────────────────────────────────────────────
  {
    const { ctx, page, erreurs } = await ouvrir(JEUDI);
    const z = await page.evaluate(() => { const b = document.querySelector('[data-robot-ia-ouvrir]'); const r = b && b.getBoundingClientRect();
      const c = document.querySelector('[data-robot-ia-conseil]');
      return { h: r ? Math.round(r.height) : 0, robot: !!(b && b.querySelector('.vrm-robot')), conseil: c ? c.getAttribute('data-robot-ia-conseil') : null, phrase: c ? c.querySelector('[data-mentor-phrase]').textContent : '',
        boutons: c ? [...c.querySelectorAll('button')].map((x) => ({ t: x.textContent.trim(), h: Math.round(x.getBoundingClientRect().height) })) : [],
        deb: document.scrollingElement.scrollWidth - innerWidth, n: document.querySelectorAll('[data-robot-ia-conseil]').length };
    });
    await page.screenshot({ path: path.join(SHOTS, `${nom}-1-zone.png`), fullPage: true });
    dit(z.h >= 44 && z.robot && z.deb <= 0, `${nom} R1 la zone : le robot, « Demander au robot » (${z.h} px), rien ne déborde`, z);
    dit(z.n === 1 && z.conseil === 'colis-demain' && /2 colis/.test(z.phrase) && z.boutons.length === 3 && z.boutons.every((x) => x.h >= 44),
      `${nom} R2 UN conseil : « ${z.phrase} » + geste, Plus tard, Ne plus me le dire (44 px)`, z);
    await page.click('[data-robot-ia-plustard]');
    await page.waitForTimeout(200);
    const r2 = await page.evaluate(() => ({ reste: !!document.querySelector('[data-robot-ia-conseil]'), m: (window.__local.vrm_robot_conseil_jour || {}).m || {} }));
    dit(!r2.reste && r2.m['colis-demain'] && r2.m['colis-demain'].etat === 'plustard', `${nom} R2 « Plus tard » : le conseil part, SA réponse est notée`, r2);
    await page.click('[data-robot-ia-ouvrir]');
    await page.waitForSelector('[data-robot-ia-feuille]', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-2-feuille.png`) });
    const f0 = await page.evaluate(() => ({ q: document.querySelectorAll('[data-robot-ia-question]').length, moteur: (document.querySelector('[data-robot-ia-moteur]') || { getAttribute: () => '' }).getAttribute('data-robot-ia-moteur'), texte: document.querySelector('[data-robot-ia-feuille]') ? document.querySelector('[data-robot-ia-feuille]').innerText : '',
      journal: document.querySelector('[data-robot-ia-journal]') ? document.querySelector('[data-robot-ia-journal]').getAttribute('data-robot-ia-journal') : null }));
    dit(f0.q === 6 && f0.moteur === 'regles' && !/IA de Chrome|IA en ligne|Mots-clés, sans IA/.test(f0.texte), `${nom} R3 la feuille : 6 questions proposées, moteur « ${f0.moteur} » choisi sans être nommé à l’écran`, f0);
    dit(f0.journal === '2', `${nom} R6 le journal de l’IA : les 2 faits de robotDit`, f0);
    await page.fill('[data-robot-ia-champ]', 'combien j’ai vendu ce mois ?');
    await page.click('[data-robot-ia-envoyer]');
    await page.waitForSelector('[data-robot-ia-reponse]', { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(350);
    const r3 = await page.evaluate(() => { const r = document.querySelector('[data-robot-ia-reponse]'); if (!r) return null;
      const pleins = [...document.querySelectorAll('[data-robot-ia-feuille] [data-n-variante="plein"]')];
      return { outil: r.getAttribute('data-robot-ia-outil'), valeur: r.getAttribute('data-robot-ia-valeur'), chiffre: (r.querySelector('[data-robot-ia-chiffre]') || {}).textContent || '', phrase: (r.querySelector('.rbia-phrase') || {}).textContent || '', pleins: pleins.length, h: pleins[0] ? Math.round(pleins[0].getBoundingClientRect().height) : 0 }; });
    await page.screenshot({ path: path.join(SHOTS, `${nom}-3-reponse.png`) });
    dit(r3 && r3.outil === 'vendu' && r3.valeur === '123450' && /1\s?234,50/.test(r3.chiffre.replace(/\u202f|\u00a0/g, ' ')) && r3.pleins === 1 && r3.h >= 44,
      `${nom} R3 « ${r3 && r3.phrase} » : ${r3 && r3.chiffre}, UN bouton plein « Ouvrir »`, r3);
    await page.click('[data-robot-ia-aller]');
    await page.waitForTimeout(400);
    const a3 = await page.evaluate(() => window.__allers.slice(-1)[0] || null);
    dit(a3 === 'cat_ventes', `${nom} R3 « Ouvrir » mène à Ventes`, a3);
    // R4 / R5
    await page.click('[data-robot-ia-ouvrir]');
    await page.waitForSelector('[data-robot-ia-feuille]', { timeout: 5000 }).catch(() => {});
    await page.fill('[data-robot-ia-champ]', 'qui a gagné le match hier ?');
    await page.click('[data-robot-ia-envoyer]');
    await page.waitForSelector('[data-robot-ia-inconnu]', { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(300);
    const r4 = await page.evaluate(() => ({ inconnu: (document.querySelector('[data-robot-ia-inconnu]') || {}).textContent || '', chiffre: !!document.querySelector('[data-robot-ia-chiffre]'), q: document.querySelectorAll('[data-robot-ia-question]').length }));
    await page.screenshot({ path: path.join(SHOTS, `${nom}-4-inconnu.png`) });
    dit(/ne sais pas encore/.test(r4.inconnu) && !r4.chiffre && r4.q === 6, `${nom} R4 inconnue : « ${r4.inconnu} », aucun chiffre, des questions possibles`, r4);
    await page.fill('[data-robot-ia-champ]', 'combien j’ai reçu ce mois ?');
    await page.click('[data-robot-ia-envoyer]');
    await page.waitForTimeout(500);
    const r5 = await page.evaluate(() => { const r = document.querySelector('[data-robot-ia-reponse]'); return r ? { outil: r.getAttribute('data-robot-ia-outil'), chiffre: (r.querySelector('[data-robot-ia-chiffre]') || {}).textContent || '', raison: !!r.querySelector('[data-robot-ia-raison]') } : null; });
    dit(r5 && r5.outil === 'recu' && r5.chiffre.trim() === '—' && r5.raison, `${nom} R5 pas su ⇒ « — » et la raison`, r5);
    const deb = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
    dit(deb <= 0, `${nom} rien ne déborde`, deb);
    dit(!erreurs.length, `${nom} aucune erreur de page (jeudi)`, erreurs);
    await ctx.close();
  }
  // ── Un lundi : le bilan ──────────────────────────────────────────────────────────────────────────────────────────
  {
    const { ctx, page, erreurs } = await ouvrir(LUNDI);
    const l = await page.evaluate(() => { const c = document.querySelector('[data-robot-ia-lundi]'); if (!c) return null;
      return { ventes: c.querySelector('[data-robot-ia-lundi-ventes]').getAttribute('data-robot-ia-lundi-ventes'), vendu: c.querySelector('[data-robot-ia-lundi-vendu]').getAttribute('data-robot-ia-lundi-vendu'),
        dorment: c.querySelector('[data-robot-ia-lundi-dorment]').getAttribute('data-robot-ia-lundi-dorment'), action: (c.querySelector('button[data-robot-ia-lundi-action]') || {}).textContent || '',
        conseils: document.querySelectorAll('[data-robot-ia-conseil]').length }; });
    await page.screenshot({ path: path.join(SHOTS, `${nom}-5-lundi.png`), fullPage: true });
    dit(l && l.ventes === '6' && l.vendu === '31200' && l.dorment === '9' && /2 colis/.test(l.action) && l.conseils === 0,
      `${nom} R7 le lundi : 6 ventes, 312 €, 9 qui dorment, action « ${l && l.action} », aucun autre conseil`, l);
    await page.click('[data-robot-ia-lundi-lu]');
    await page.waitForTimeout(200);
    const lu = await page.evaluate(() => !!document.querySelector('[data-robot-ia-lundi]'));
    dit(!lu, `${nom} R7 « Fermer » : la carte part (lue)`);
    dit(!erreurs.length, `${nom} aucune erreur de page (lundi)`, erreurs);
    await ctx.close();
  }
}

(async () => {
  try { await construire(); } catch (e) { dit(false, 'la page du banc se construit (outils/robot-ia/banc.jsx)', String(e.message || e).slice(0, 600)); console.log(`${verts} vert(s), ${rouges} rouge(s)`); process.exit(1); }
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const theme of ['light', 'dark']) {
      await passe(nav, { largeur: 390, hauteur: 844, tactile: true, theme });
      await passe(nav, { largeur: 1512, hauteur: 900, tactile: false, theme });
    }
  } catch (e) { dit(false, 'le banc va au bout', String(e.stack || e).slice(0, 600)); }
  await nav.close(); serveur.close();
  fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(`\n${rouges ? '❌' : '✅'} banc robot-ia : ${verts} vert(s), ${rouges} rouge(s) — captures dans ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
