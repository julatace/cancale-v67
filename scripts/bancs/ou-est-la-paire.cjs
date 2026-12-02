// ════════════════════════════════════════════════════════════════════════════
//  BANC — « OÙ EST LA PAIRE ? » (1er déc., lot ou-est-la-paire)
//  Sur l'app RENDUE (base inventée de design-passe, un meuble 4 × 3 posé dans `main`) :
//   O1 une vente arrive (bus `vrm:evenement`, N°12) : la pop-up porte « Où est-elle ? » ; un toucher ouvre la feuille
//      du N°12 avec SA case (rangée 2, case 3), le N° en très grand (≥ 60 px), le mini-plan à UNE case allumée ;
//   O2 « Voir dans le Stock » ferme la feuille et ouvre le Stock ;
//   O3 un N° sans case (99) : « Pas rangée », sa raison, « Ranger dans le Stock » ; jamais une case ;
//   O4 un N° porté par deux paires (991, la liste `vrm_num_doublons` posée sur l'appareil) : aucune case, aucun geste vers le Stock ;
//   O5 Échap ferme ; cibles ≥ 44 px ; rien ne déborde ; aucune erreur JS ; rien d'écrit en base.
//  Jugé sur data-* et nombres (jamais un libellé). 390 tactile ET 1512, clair ET sombre. `SHOTS=dossier` (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(200); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const lire = (pg) => pg.evaluate(() => { const d = document.querySelector('[data-oe]'); if (!d) return null;
  const g = d.querySelector('[data-oe-grand]'); const cibles = d.querySelectorAll('[data-oe-case="cible"]');
  const petitsL = [...d.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44); }); const petits = petitsL.length; const quiPetit = petitsL.map((b) => [...b.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',') + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)).join(' ; ');
  return { num: d.getAttribute('data-oe-num'), etat: d.getAttribute('data-oe-etat'), rangee: d.getAttribute('data-oe-rangee'), colonne: d.getAttribute('data-oe-colonne'),
    haut: g ? Math.round(g.getBoundingClientRect().height) : 0, cibles: cibles.length, cibleR: cibles[0] ? cibles[0].getAttribute('data-r') : '', cibleC: cibles[0] ? cibles[0].getAttribute('data-c') : '',
    stock: !!d.querySelector('[data-oe-stock]'), petits, quiPetit }; });

function baseOuEst() {
  const b = base();
  const m = b.main[0].data;
  m.vrm_meubles = [{ id: 'mA', name: 'Étagère A', type: 'etagere', cols: 4, rows: 3 }];
  // N°12 est une vente à expédier de la base ; N°991 n'est porté par aucune vente (la sortie automatique ne libère pas sa case).
  m.vrm_slots = { 12: { m: 'mA', i: 6 }, 991: { m: 'mA', i: 1 } };
  return b;
}

async function passe(nav, W, sombre, b) {
  const T = `[${W}px ${sombre ? 'sombre' : 'clair'}]`;
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=ventes' });
  // Une écriture qui CHANGE les cases ou les meubles (la synchronisation de `main` qui les renvoie tels quels n'en est pas une).
  const ecrits = []; const m0 = b.main[0].data; const meme = (a, x) => JSON.stringify(a) === JSON.stringify(x);
  o.pg.on('request', (r) => { const u = decodeURIComponent(r.url()); if (!/\/rest\/v1\/app_data/.test(u) || !/POST|PATCH|DELETE/.test(r.method())) return;
    try { const x = JSON.parse(r.postData() || 'null'); for (const l of (Array.isArray(x) ? x : [x])) { const d = l && (l.data || l); if (!d || typeof d !== 'object') continue;
      if (('vrm_slots' in d && !meme(d.vrm_slots, m0.vrm_slots)) || ('vrm_meubles' in d && !meme(d.vrm_meubles, m0.vrm_meubles))) ecrits.push(u.slice(0, 120)); } } catch (_) {} });
  await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  await attendre(o.pg, () => o.pg.evaluate(() => { try { return !!JSON.parse(localStorage.getItem('vrm_slots') || 'null'); } catch (_) { return false; } }), 15000);
  await o.pg.waitForSelector('[data-vn-rang], [data-vn-route], .vrm-main [data-ps-bloc], [data-vv-rang]', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(2500); o.erreurs.length = 0;
  // O1 — la pop-up d'une vente
  await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:evenement', { detail: { title: 'Vendu ! Nike Air Max 90', body: 'N°12 · 75 €', tag: 'sale-banc-1', numero: '12', url: '/?tab=ventes' } })));
  const pop = await attendre(o.pg, () => visible(o.pg, '[data-n-pop-ou-est="12"]'), 8000);
  dit(pop, `${T} O1 la pop-up d'une vente porte « Où est-elle ? » (N°12)`);
  if (pop) {
    if (!sombre) await capture(o.pg, `ou-est-pop-${W}`);
    await o.pg.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 3000 }).catch(() => {});   // (2 déc., fusion #1605) mesurer l'écran posé, pas une entrée en cours (échelle < 1)
    const hPop = await o.pg.evaluate(() => { const b = document.querySelector('[data-n-pop-ou-est="12"]'); const r = b.getBoundingClientRect(); const a = getComputedStyle(b, '::after'); return Math.round(r.height + 2 * Math.abs(parseFloat(a.top) || 0)); });
    dit(hPop >= 44, `${T} O1 « Où est-elle ? » de la pop-up : cible au doigt ≥ 44 px`, String(hPop));
    await o.pg.click('[data-n-pop-ou-est="12"]');
  }
  const ouvert = await attendre(o.pg, () => visible(o.pg, '[data-oe]'), 8000);
  if (ouvert) await o.pg.waitForTimeout(350);   // l'entrée (120 ms, légère mise à l'échelle) finie : on mesure la feuille posée
  if (ouvert) await o.pg.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 3000 }).catch(() => {});   // (2 déc., fusion #1605) mesurer l'écran posé, pas une entrée en cours (échelle < 1)
  const r1 = ouvert ? await lire(o.pg) : null;
  dit(!!r1 && r1.num === '12' && r1.etat === 'range' && r1.rangee === '2' && r1.colonne === '3', `${T} O1 la feuille dit la case du N°12 : rangée 2, case 3`, JSON.stringify(r1));
  dit(!!r1 && r1.haut >= 60, `${T} O1 le N° en très grand (≥ 60 px)`, r1 && r1.haut);
  dit(!!r1 && r1.cibles === 1 && r1.cibleR === '2' && r1.cibleC === '3', `${T} O1 le mini-plan allume UNE case, la bonne`, r1 && `${r1.cibles} ${r1.cibleR}/${r1.cibleC}`);
  dit(!!r1 && r1.petits === 0, `${T} O5 cibles ≥ 44 px dans la feuille`, r1 && r1.quiPetit);
  dit(!(await deborde(o.pg)), `${T} O5 rien ne déborde (feuille ouverte)`);
  await capture(o.pg, `ou-est-feuille-${W}-${sombre ? 'sombre' : 'clair'}`);
  // O2 — « Voir dans le Stock »
  if (r1 && r1.stock) {
    await o.pg.click('[data-oe-stock]');
    await o.pg.waitForTimeout(1200);
    const ferme = !(await visible(o.pg, '[data-oe]'));
    const stock = await o.pg.evaluate(() => /tab=garage/.test(location.search) || !!document.querySelector('[data-tab-actif="garage"], [data-ecran="garage"], .vrm-stock, [data-stock-meubles], [data-etag]'));
    dit(ferme && stock, `${T} O2 « Voir dans le Stock » ferme la feuille et ouvre le Stock`, `fermée ${ferme} · stock ${stock}`);
  } else dit(false, `${T} O2 « Voir dans le Stock » présent`);
  // O3 — pas rangée
  await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ou-est', { detail: { num: '99' } })));
  await attendre(o.pg, () => visible(o.pg, '[data-oe]'), 6000); await o.pg.waitForTimeout(350);
  const r3 = await lire(o.pg);
  dit(!!r3 && r3.etat === 'pasRange' && r3.cibles === 0 && r3.rangee === '' && r3.stock, `${T} O3 N° sans case : « Pas rangée », aucune case, « Ranger dans le Stock »`, JSON.stringify(r3));
  if (!sombre) await capture(o.pg, `ou-est-pas-rangee-${W}`);
  // O5 — Échap ferme
  await o.pg.keyboard.press('Escape'); await o.pg.waitForTimeout(400);
  dit(!(await visible(o.pg, '[data-oe]')), `${T} O5 Échap ferme la feuille`);
  // O4 — N° en double
  await o.pg.evaluate(() => { localStorage.setItem('vrm_num_doublons', JSON.stringify({ nums: ['991'], at: Date.now() })); window.dispatchEvent(new CustomEvent('vrm:ou-est', { detail: { num: '991' } })); });
  await attendre(o.pg, () => visible(o.pg, '[data-oe]'), 6000);
  const r4 = await lire(o.pg);
  dit(!!r4 && r4.etat === 'doublon' && r4.cibles === 0 && !r4.stock, `${T} O4 N° porté par deux paires : aucune case, aucun geste vers le Stock`, JSON.stringify(r4));
  await o.pg.click('[data-oe-fermer]').catch(() => {}); await o.pg.waitForTimeout(300);
  dit(!(await visible(o.pg, '[data-oe]')), `${T} O5 × ferme la feuille`);
  dit(!ecrits.length, `${T} O5 rien d'écrit (cases, meubles)`, ecrits.join(' ¦ '));
  dit(!o.erreurs.length, `${T} O5 aucune erreur JS`, o.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const W of LARGEURS) for (const sombre of [false, true]) await passe(nav, W, sombre, baseOuEst());
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ où est la paire : ${ko} défaut(s)` : '\n✅ où est la paire : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
