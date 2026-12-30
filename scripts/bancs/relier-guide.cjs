// ════════════════════════════════════════════════════════════════════════════
//  Banc de rendu — LE GUIDE « Relier ma boîte » par messagerie (30 déc., lot v18-mails).
//  Julien : « on ne comprend rien au tuto » ; ses amis n'arrivent pas à relier leur boîte.
//  Le banc monte le VRAI src/RelierMaBoite.jsx seul (esbuild, sans l'app : un banc léger), sert la VRAIE forme de
//  `/api/email-rattacher?mode=adresse-unique` (api/email-rattacher.js : { ok, pret, adresse, actif, dernier, essai, code })
//  avec des données INVENTÉES (dépôt public), et joue un NOUVEAU vendeur, à 390 px tactile et 1512 px, clair et sombre :
//   G  Gmail : chaque étape montre l'écran de Gmail REDESSINÉ (`data-gm-maquette`), ses cibles cerclées et numérotées
//      (autant de pastilles que de cibles), un titre de 8 mots au plus ; « sur ordinateur », l'aide officielle
//      (support.google.com) et « Voir en vidéo » (youtube.com) ; au pas du code, « Où tu en es » BLOQUE sur le code ;
//      le code ARRIVE (la route le rend) ⇒ affiché en grand, la preuve « code » faite, le bandeau du code sur l'étape
//      suivante ; l'essai bloque sur « adresse » ; l'essai reçu ⇒ « Reçu », bloque sur « transfert » ; un vrai e-mail
//      Vinted reçu ⇒ tout fait.
//   P  Proton : « impossible », l'autre chemin (créer un Gmail, guide Gmail) ; Yahoo : « payant » ; SFR : « mots pas vérifiés ».
//   M  Mouvement réduit : la pastille ne bat pas ; sinon elle bat.
//   T  Rien ne déborde en largeur ; chaque lien/bouton du guide fait 44 px au moins.
//  `BANC_PORT` (défaut 10771), `CAPTURE_DIR` (les captures à REGARDER). Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const R = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PORT = Number(process.env.BANC_PORT || 10771);
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'banc-relier-guide');
fs.mkdirSync(CAPT, { recursive: true });
let ok = 0, ko = 0;
// À 1512 px, une capture « page entière » fait tomber le Chromium logiciel (mesuré : Target crashed) : la fenêtre suffit.
let PLEINE = true;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Le paquet : RelierMaBoite seul, ses textes, une icône minimale ──────────
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'banc-relier-guide-'));
const ENTREE = path.join(TMP, 'entree.jsx');
fs.writeFileSync(ENTREE, `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import fr from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
import { poserIcone } from ${JSON.stringify(path.join(R, 'src/natif/index.js'))};
import RelierMaBoite from ${JSON.stringify(path.join(R, 'src/RelierMaBoite.jsx'))};
ajouterSourceApp(fr);
poserIcone(({ name, size = 20 }) => React.createElement('svg', { width: size, height: size, viewBox: '0 0 24 24', 'data-icone': name }, React.createElement('circle', { cx: 12, cy: 12, r: 8, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 })));
createRoot(document.getElementById('app')).render(React.createElement('div', { className: 'vrm-main', style: { maxWidth: 760, margin: '0 auto', padding: 16 } }, React.createElement(RelierMaBoite, { headers: {} })));
`);
async function paquet() {
  await esbuild.build({ entryPoints: [ENTREE], bundle: true, nodePaths: [path.join(R, 'node_modules')], preserveSymlinks: false, outdir: TMP, format: 'esm', jsx: 'automatic', loader: { '.js': 'jsx', '.png': 'dataurl', '.svg': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl', '.woff': 'dataurl', '.mp3': 'dataurl', '.webp': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"' }, logLevel: 'error', minify: false });
  fs.writeFileSync(path.join(TMP, 'index.html'), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/entree.css"></head><body style="margin:0;background:var(--n-fond,#eee)"><div id="app"></div><script>document.documentElement.setAttribute('data-theme', new URLSearchParams(location.search).get('theme') || 'light')</script><script type="module" src="/entree.js"></script></body></html>`);
}

// ── La route, dans SA forme ─────────────────────────────────────────────────
const ADRESSE = 'k7p2m9x4q8w3e6r5t2y7u9a3@recu-banc.test';
const etat = { essai: null, code: null, dernier: null };
const reponse = () => ({ ok: true, pret: true, adresse: ADRESSE, actif: true, creeLe: '2026-12-30T08:00:00.000Z', remplaceLe: null, dernier: etat.dernier, essai: etat.essai, code: etat.code });
const serveur = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(reponse())); return; }
  const f = path.join(TMP, u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\/+/, ''));
  if (!f.startsWith(TMP) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f));
});

const mots = (t) => String(t || '').split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
async function ecranId(pg) { return pg.getAttribute('[data-relier-ma-boite]', 'data-ecran'); }
async function suivant(pg) { await pg.click('[data-suivant]'); await pg.waitForTimeout(120); }
async function mesureEtape(pg, nom) {
  return pg.evaluate(() => {
    const m = document.querySelector('[data-gm-maquette]');
    const t = document.querySelector('[data-gm-titre]');
    return { maquette: m ? m.getAttribute('data-gm-maquette') : '', cibles: m ? Number(m.getAttribute('data-gm-cibles')) : 0,
      cerclees: document.querySelectorAll('[data-gm-maquette] [data-gm-cible]').length, pins: document.querySelectorAll('[data-gm-maquette] .n-gm-pin').length,
      titre: t ? t.textContent : '', bloque: (document.querySelector('[data-gm-avancement]') || {}).getAttribute?.call(document.querySelector('[data-gm-avancement]'), 'data-gm-bloque') || '' };
  });
}
async function largeurEtCibles(pg) {
  return pg.evaluate(() => {
    const deborde = document.documentElement.scrollWidth > window.innerWidth + 1;
    const petits = [...document.querySelectorAll('.n-gm-lien-btn, [data-suivant], [data-copier-code], [data-gm-copier-code], [data-copier-adresse], [data-ouvrir-messagerie]')]
      .filter((e) => e.offsetParent).map((e) => ({ t: e.textContent.trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44);
    return { deborde, petits };
  });
}

async function scenario(nav, { W, theme }) {
  const tag = `${W}-${theme}`;
  const mobile = W < 600;
  PLEINE = mobile;
  Object.assign(etat, { essai: null, code: null, dernier: null });
  const ctx = await nav.newContext({ viewport: { width: W, height: mobile ? 844 : 1400 }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile, reducedMotion: 'no-preference' });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e && e.message || e)));
  await pg.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await pg.waitForSelector('[data-relier-ma-boite][data-ecran="messagerie"]', { timeout: 15000 });
  await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-0-messagerie.png`), fullPage: PLEINE });
  console.log(`\n── ${tag} : Gmail, nouveau vendeur`);
  await essaie(`${tag} G Gmail`, async () => {
    await pg.click('[data-fournisseur="gmail"]'); await pg.waitForTimeout(120);
    dit(await ecranId(pg) === 'adresse', `${tag} G1 l'adresse VRM d'abord`);
    await suivant(pg);
    let n = 0;
    while ((await ecranId(pg) || '').startsWith('gmail.') && n < 9) {
      n++;
      const id = await ecranId(pg);
      const x = await mesureEtape(pg);
      dit(!!x.maquette && x.cibles >= 1 && x.cerclees === x.cibles && x.pins === x.cibles, `${tag} G ${id} : l'écran de Gmail redessiné, ${x.cibles} cible(s) cerclée(s) et numérotée(s)`, JSON.stringify(x));
      dit(mots(x.titre) <= 8 && mots(x.titre) >= 2, `${tag} G ${id} : un titre court (${mots(x.titre)} mots)`, x.titre);
      if (id === 'gmail.1') {
        const info = await pg.evaluate(() => ({ ordi: !!document.querySelector('[data-gm-info="ordinateur"]'), aide: (document.querySelector('[data-gm-aide]') || {}).href || '', video: (document.querySelector('[data-gm-video]') || {}).href || '' }));
        dit(info.ordi && /^https:\/\/support\.google\.com\//.test(info.aide) && /^https:\/\/www\.youtube\.com\/watch\?v=/.test(info.video), `${tag} G1 « sur ordinateur », l'aide officielle de Google, « Voir en vidéo »`, JSON.stringify(info));
        const pin = await pg.evaluate(() => getComputedStyle(document.querySelector('.n-gm-pin')).animationName);
        dit(pin && pin !== 'none', `${tag} M la pastille bat (mouvement permis)`, pin);
      }
      await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-${String(n).padStart(2, '0')}-${id}.png`), fullPage: PLEINE });
      if (id === 'gmail.3') {
        const geste = await pg.getAttribute('[data-gm-geste]', 'data-gm-geste').catch(() => '');
        dit(x.bloque === 'code' && geste === 'code', `${tag} G3 « Où tu en es » bloque sur le code, et dit le geste`, `${x.bloque} ${geste}`);
        etat.code = { fournisseur: 'gmail', code: '482913765', lien: '', source: 'exemple.vendeur@gmail.com', signe: true, recuLe: new Date().toISOString() };
        await pg.waitForSelector('[data-code-valeur="482913765"]', { timeout: 9000 });
        await pg.waitForTimeout(150);
        const y = await mesureEtape(pg);
        const preuve = await pg.getAttribute('[data-gm-preuve="code"]', 'data-gm-etat');
        dit(preuve === 'fait' && y.bloque === 'adresse', `${tag} G3 le code ARRIVE : affiché, preuve « code » faite, la suite nommée`, `${preuve} ${y.bloque}`);
        await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-${String(n).padStart(2, '0')}-${id}-code-recu.png`), fullPage: PLEINE });
        await suivant(pg);
        dit(await pg.$('[data-gm-bandeau-code]') === null, `${tag} G3 le code collé : plus de bandeau aux étapes suivantes`);
        continue;
      }
      await suivant(pg);
    }
    dit(n === 7, `${tag} G les 7 étapes de Gmail (filtre)`, n);
    dit(await ecranId(pg) === 'essai', `${tag} G l'essai après les étapes`);
    const b = await mesureEtape(pg);
    dit(b.bloque === 'adresse', `${tag} G l'essai : bloque sur l'e-mail d'essai`, b.bloque);
    const lt = await largeurEtCibles(pg);
    dit(!lt.deborde && !lt.petits.length, `${tag} T rien ne déborde, cibles ≥ 44 px`, JSON.stringify(lt));
    await pg.click('[data-copier-objet]').catch(() => {});
    const code = await pg.getAttribute('[data-essai-code]', 'data-essai-code');
    etat.essai = { code, at: new Date().toISOString() };
    await pg.waitForSelector('[data-relier-ma-boite][data-ecran="recu"]', { timeout: 9000 });
    await pg.waitForTimeout(150);
    const r = await mesureEtape(pg);
    dit(r.bloque === 'transfert', `${tag} G reçu : reste le premier e-mail transféré`, r.bloque);
    await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-20-recu.png`), fullPage: PLEINE });
    etat.dernier = { at: new Date().toISOString(), sujet: 'Commande vendue', de: 'Vinted <no-reply@vinted.fr>' };
    await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await pg.waitForSelector('[data-gm-avancement][data-gm-fini="1"]', { timeout: 9000 }).catch(() => {});
    dit(await pg.$('[data-gm-avancement][data-gm-fini="1"]') !== null, `${tag} G un vrai e-mail Vinted arrivé ⇒ tout est fait`);
    await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-21-fini.png`), fullPage: PLEINE });
  });
  // Les messageries qui ne font pas suivre (ou pas gratuitement), et celles dont VRM n'a pas vu les menus.
  for (const [m, attendu] of [['proton', 'impossible'], ['yahoo', 'payant'], ['sfr', 'a-verifier'], ['icloud', 'gratuit'], ['outlook', 'gratuit']]) {
    await essaie(`${tag} P ${m}`, async () => {
      await pg.evaluate(() => { localStorage.clear(); });
      Object.assign(etat, { essai: null, code: null, dernier: null });
      await pg.reload(); await pg.waitForSelector('[data-relier-ma-boite][data-ecran="messagerie"]');
      if (!['icloud', 'outlook'].includes(m)) { await pg.click('[data-fournisseur="autre"]'); await pg.waitForTimeout(80); }
      await pg.click(`[data-fournisseur="${m}"]`); await pg.waitForTimeout(80); await suivant(pg);
      const x = await pg.evaluate(() => ({ acces: (document.querySelector('[data-gm-acces]') || { getAttribute: () => '' }).getAttribute('data-gm-acces'), autre: !!document.querySelector('[data-gm-autre-chemin]'), gmail: !!document.querySelector('[data-gm-vers-gmail]'),
        nonVerifie: !!document.querySelector('[data-gm-non-verifie]'), maquette: !!document.querySelector('[data-gm-maquette]') }));
      const bon = x.acces === attendu && x.maquette && (attendu === 'gratuit' ? !x.autre : (x.autre && x.gmail)) && (attendu === 'a-verifier' ? x.nonVerifie : true);
      dit(bon, `${tag} P ${m} : « ${attendu} » dit d'emblée${attendu === 'gratuit' ? '' : ', avec l\'autre chemin'}`, JSON.stringify(x));
      await pg.screenshot({ path: path.join(CAPT, `mails-tuto-${tag}-3-${m}.png`), fullPage: PLEINE });
      if (m === 'proton') { await pg.click('[data-gm-vers-gmail]'); await pg.waitForTimeout(100); dit(await ecranId(pg) === 'adresse' && await pg.getAttribute('[data-relier-ma-boite]', 'data-messagerie') === 'gmail', `${tag} P « Guide Gmail » passe au guide Gmail`); }
    });
  }
  if (W === 390 && theme === 'clair') {
    await essaie(`${tag} M réduit`, async () => {
      const c2 = await nav.newContext({ viewport: { width: W, height: 844 }, reducedMotion: 'reduce' });
      const p2 = await c2.newPage(); await p2.goto(`http://127.0.0.1:${PORT}/`);
      await p2.waitForSelector('[data-fournisseur="gmail"]'); await p2.click('[data-fournisseur="gmail"]'); await p2.waitForTimeout(80); await p2.click('[data-suivant]'); await p2.waitForSelector('.n-gm-pin');
      const a = await p2.evaluate(() => getComputedStyle(document.querySelector('.n-gm-pin')).animationName);
      dit(a === 'none', `${tag} M mouvement réduit : la pastille ne bat pas`, a);
      await c2.close();
    });
  }
  dit(!erreurs.length, `${tag} aucune erreur dans la page`, erreurs.join(' | '));
  await ctx.close();
}

(async () => {
  try { await paquet(); } catch (e) { dit(false, 'le paquet du banc se construit', String(e && e.message || e).slice(0, 600)); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  await new Promise((r) => serveur.listen(PORT, '127.0.0.1', r));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  for (const W of [390, 1512]) for (const theme of ['clair', 'dark']) await scenario(nav, { W, theme });
  await nav.close(); serveur.close();
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} ✅ · ${ko} ❌   (captures : ${CAPT})`);
  process.exit(ko ? 1 : 0);
})();
