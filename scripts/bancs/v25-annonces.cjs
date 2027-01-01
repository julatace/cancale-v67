// ════════════════════════════════════════════════════════════════════════════
//  BANC : L'ÉTAT DE CHAQUE ANNONCE ET LE COMPTE CHOISI (1er janv. 2027)
//    BANC_DIST=<dossier construit> BANC_PORT=7210 SORTIE=<captures> L=390n,1512n,390j,1512j node scripts/bancs/v25-annonces.cjs
//  Julien : « voir en vérification ou masquées, d'un seul coup d'œil » · « voir le compte qui est sélectionné, avec sa photo de profil ».
//  Base INVENTÉE (_base-neuf-comptes) : 3 annonces en vérification, 1 réservée, les masquées de la base. Réseau fermé.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), N = require('./_base-neuf-comptes.cjs');
const SORTIE = process.env.SORTIE || '', FORMATS = (process.env.L || '390n,1512n').split(',');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 420) : '')); };
const N_VERIF = 3;
const base = () => { const b = N.base(); const l = b.rows.find((r) => r.id === 'harvest_901000001_listings').data.payload.items; l.slice(3, 3 + N_VERIF).forEach((i) => { i.is_processing = true; }); l[1].is_reserved = true; l[7].is_hidden = true; return b; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const f of FORMATS) {
    const W = parseInt(f, 10), tel = W < 900;
    console.log(f);
    const { pg, ctx } = await J.ouvrir(P, nav, { W, b: base(), sombre: !f.endsWith('j'), ls: f.endsWith('j') ? { vinted_dark: 'false' } : {} });
    const vue = async (n) => { if (!SORTIE) return; fs.mkdirSync(SORTIE, { recursive: true }); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(SORTIE, n + '-' + f + '.png') }); };
    const etape = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom, String((e && e.message) || e).split('\n')[0]); await vue('ECHEC-' + nom.replace(/\W+/g, '-').slice(0, 30)); } };
    // Chaque article visible de la liste : son état (modèle) et ce que l'écran en montre.
    const lire = () => pg.evaluate(() => [...document.querySelectorAll('.vrm-main [data-ad-etat]')].filter((e) => e.getClientRects().length).map((e) => ({ etat: e.getAttribute('data-ad-etat'),
      mot: [...e.querySelectorAll('[data-ad-bandeau]')].filter((x) => x.getClientRects().length).map((x) => [x.getAttribute('data-ad-bandeau'), x.innerText.trim(), x.scrollWidth <= x.clientWidth + 1]), signe: (e.querySelector('[data-etat-signe]') || { getAttribute: () => '' }).getAttribute('data-etat-signe') })));
    // Descendre jusqu'à une annonce qui passe `filtre` (la liste se dessine au fil du défilement), puis rendre les lignes lues en chemin.
    const chercher = async (filtre) => { for (let i = 0; i < 40; i++) { const l = (await lire()).filter(filtre); if (l.length) return l; await pg.mouse.move(W / 2, 600); await pg.evaluate(() => { const m = [document.scrollingElement, ...document.querySelectorAll('.vrm-main, .vrm-main *')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) || e === document.scrollingElement); for (const e of m) e.scrollTop += 500; }); await pg.waitForTimeout(250); } return []; };
    const haut = () => pg.evaluate(() => { scrollTo(0, 0); for (const e of document.querySelectorAll('.vrm-main, .vrm-main *')) if (e.scrollTop > 0) e.scrollTop = 0; });
    const choisir = async (cle, nomOnglet) => { const l = tel ? pg.locator(`.vrm-main [data-eg-segment="${cle}"]`) : pg.locator('[data-px-onglets] [role=tab]', { hasText: nomOnglet }); await l.filter({ visible: true }).first().click({ timeout: 8000 }); await pg.waitForTimeout(1200); return l.filter({ visible: true }).first(); };
    await pg.goto('http://localhost:' + P.PORT + '/?tab=annonces', { waitUntil: 'domcontentloaded' }); await P.pret(pg); await pg.waitForTimeout(5000);
    await vue('enligne');
    await etape('en ligne', async () => {
      const l = await lire();
      dit(l.length > 2 && !l.some((x) => ['masquee', 'verification'].includes(x.etat)), 'E1 « En ligne » : ni masquée ni en vérification dedans', l.filter((x) => x.etat !== 'enligne'));
      const r = await chercher((x) => x.mot.some((m) => m[0] === 'reservee' && m[2])); dit(r.length >= 1, 'E2 l’annonce réservée par un acheteur le dit sur sa rangée', l.slice(0, 4)); await vue('reservee'); await haut(); await pg.waitForTimeout(500);
    });
    await etape('filtre en vérification', async () => {
      const b = await choisir('verification', /En vérification/);
      const n = Number(((await b.innerText()).match(/\d+/) || [])[0]);
      const l = await lire();
      dit(n === N_VERIF && l.length === N_VERIF && l.every((x) => x.etat === 'verification'), `F1 « En vérification » : ${N_VERIF} écrit, ${N_VERIF} montrées`, { n, l });
      dit(l.every((x) => x.signe === 'verification'), 'F2 chacune porte le signe', l); await vue('verification');
    });
    await etape('filtre masquées', async () => {
      const b = await choisir('masquees', /Masquées/); const n = Number(((await b.innerText()).match(/\d+/) || [])[0]); const l = await lire();
      dit(n > 0 && l.length > 0 && l.length <= n && l.every((x) => ['masquee', 'pause'].includes(x.etat) && x.signe), 'F3 « Masquées » : que des masquées, chacune avec le signe', { n, l: l.slice(0, 3) });
    });
    await etape('toutes', async () => {
      await choisir('toutes', /Toutes/); await haut();
      const l = await chercher((x) => ['masquee', 'verification', 'pause'].includes(x.etat)); await pg.evaluate(() => { const e = [...document.querySelectorAll('.vrm-main [data-ad-etat="masquee"], .vrm-main [data-ad-etat="verification"]')].find((x) => x.getClientRects().length); if (e) e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(500);
      dit(l.length > 0 && l.every((x) => x.signe === x.etat && x.mot.some((m) => m[0] === x.etat && m[1] && m[2])), 'T1 « Toutes » : chaque annonce masquée ou en vérification le dit, en entier', l.filter((x) => !x.mot.length).concat(l.slice(0, 2)));
      await vue('toutes');
    });
    await etape('compte choisi', async () => {
      await haut(); await pg.waitForTimeout(400);
      if (tel) await pg.locator('[data-af-filtrer]').filter({ visible: true }).first().click(); else await pg.evaluate((e) => window.dispatchEvent(new CustomEvent('vrm:fsc-ouvrir', { detail: e })), { ecran: 'annonces', quoi: 'comptes' });
      const c = pg.locator(tel ? '[data-af-feuille] [data-af-compte]' : '[data-fsc-compte]').filter({ visible: true }); await c.first().waitFor({ timeout: 8000 });
      const nom = (await c.first().innerText()).split('\n').map((x) => x.trim()).find((x) => /[a-z]/i.test(x) && x.length > 3);
      await c.first().click(); await vue('comptes-feuille'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(1500);
      const b = await pg.evaluate(() => [...document.querySelectorAll('.vrm-main [data-badge-compte]')].filter((x) => x.getClientRects().length && !x.closest('[data-ad-etat]')).map((x) => { const p = x.closest('button') || x; const a = x.querySelector('.n-v4-av'), r = a && a.getBoundingClientRect(); return { t: p.innerText.trim(), av: !!r && r.width >= 16 && Math.abs(r.width - r.height) < 1.5, y: p.getBoundingClientRect().top }; }));
      dit(b.length >= 1 && b.some((x) => x.av && x.t.includes(nom)), 'C1 le compte choisi se voit : sa photo (ou son initiale) et son nom', { nom, b });
      const d = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); dit(d <= 1, 'C2 rien ne déborde', d); await vue('compte');
    });
    await ctx.close();
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} v25-annonces : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0);
})();
