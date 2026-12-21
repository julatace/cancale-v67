process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  OÙ DANS LE STOCK, COPIER LE CODE, L'AIDE « UN ORDINATEUR TOUJOURS ALLUMÉ » (20 déc., décision de Julien)
//
//  Réglage « comme Julien » (_comme-julien.cjs : sa barre, sombre, trois comptes, photos dessinées), données INVENTÉES. Un
//  meuble inventé (« Étagère A ») range chaque N° de la base : la place de chaque article vient du Stock, par son N°.
//
//   S1 (390) « À envoyer » : chaque rangée d'un article rangé dit SA place (`data-vn-ou` = le Stock par son N°), sur la ligne du
//      transport, en gris (jamais la couleur du titre), sans rien couper ; sur la ligne du transport qui existait (aucune ligne de plus).
//   S2 (1512) le tableau « À envoyer » : la colonne « où dans le stock » (en-tête `ou`), une case par article rangé, la place
//      égale à celle du volet.
//   C1 (390) le comptoir (Achats → À retirer → une rangée avec un code) : « Copier » (sb-touche, l'icône, 44 px).
//   H1 (390, 1512) Paramètres → Aide → « Un ordinateur toujours allumé » (`?tab=settings&reglage=ordinateur-allume`) : EXACTEMENT
//      ses cinq étapes, dans l'ordre, mot pour mot, numérotées 1 à 5 ; aucun bouton ; rien de coupé ni qui déborde ; la rangée
//      est dans la page Aide.
//
//  Doit être ROUGE sur le code d'avant (BANC_DIST=<dist d'avant>) et vert après. SHOTS=<dossier> : les captures.
//  LARGEURS=390 ou 1512.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0, ok = 0;
const dit = (vrai, quoi, detail = '') => { if (vrai) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (detail ? '  — ' + String(detail).slice(0, 500) : '')); } };
const shot = async (pg, W, nom, plein = false) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${W}-${nom}.png`), fullPage: plein }).catch(() => {}); };
const aller = async (o, q, attente = 6000) => { await o.pg.goto(`${URL()}/?${q}`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(attente); };
const SES_ETAPES = [
  "Un mini-PC ou un vieux portable, branché sur ta box, jamais en veille.",
  "Chrome + l'extension VRM, lancé au démarrage.",
  "Un profil Chrome par compte Vinted, chacun avec son onglet vinted.fr ouvert.",
  "Un bureau à distance, seulement pour un captcha.",
  "Ton iPhone pilote le reste.",
];

// La base « comme Julien » + un meuble qui range chaque N° (12 colonnes, autant de rangées qu'il faut), dans l'ordre des N°.
function baseRangee() {
  const b = J.base();
  const m = b.main[0].data;
  const nums = [...new Set(Object.values(m.vinted_annonce_numeros || {}).map((x) => String((x && (x.numero || x.num)) || '')).filter(Boolean))];
  const COLS = 12, ROWS = Math.max(1, Math.ceil(nums.length / COLS));
  m.vrm_meubles = [{ id: 'mA', name: 'Étagère A', cols: COLS, rows: ROWS }];
  m.vrm_slots = Object.fromEntries(nums.map((n, i) => [n, { m: 'mA', i }]));
  const attendu = Object.fromEntries(nums.map((n, i) => [n, `Étagère A|${Math.floor(i / COLS) + 1}|${(i % COLS) + 1}`]));
  return { b, attendu, ls: J.ls({ vrm_meubles: JSON.stringify(m.vrm_meubles), vrm_slots: JSON.stringify(m.vrm_slots) }) };
}

async function aide(o, W) {
  await aller(o, 'tab=settings&reglage=ordinateur-allume', 5000);
  await o.pg.waitForSelector('[data-ordinateur-allume]', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(600);
  await shot(o.pg, W, 'aide-ordinateur-allume');
  const a = await o.pg.evaluate(() => {
    const r = [...document.querySelectorAll('[data-ordinateur-allume]')].find((x) => x.getClientRects().length); if (!r) return null;
    const et = [...r.querySelectorAll('[data-oaa-etape]')];
    return { n: et.map((e) => e.getAttribute('data-oaa-etape')).join(), num: et.map((e) => (e.querySelector('.n-oaa-n') || {}).textContent).join(),
      textes: et.map((e) => (e.querySelector('.n-oaa-t') || {}).textContent || ''), ol: !!r.querySelector('ol'), boutons: r.querySelectorAll('button, [role="button"]').length,
      coupes: [...r.querySelectorAll('.n-oaa-t')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).length,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
  });
  const apos = (s) => String(s || '').replace(/’/g, "'");
  dit(!!a && a.n === '1,2,3,4,5' && a.num === '1,2,3,4,5' && a.ol && a.textes.map(apos).join('|') === SES_ETAPES.join('|'), `${W} : H1 l'aide dit EXACTEMENT ses cinq étapes, numérotées, dans l'ordre`, JSON.stringify(a && { n: a.n, t: a.textes }));
  dit(!!a && a.boutons === 0 && !a.coupes && a.sw <= a.cw + 1, `${W} : H1 aucun bouton, rien de coupé, rien ne déborde`, JSON.stringify(a && { b: a.boutons, c: a.coupes, sw: a.sw, cw: a.cw }));
}

async function telephone(nav) {
  const W = 390; console.log('\n── 390 (iPhone, sombre, comme Julien) ──');
  const B = require('./_base-messages-stock.cjs');
  const { b, attendu, ls } = baseRangee();
  const o = await P.ouvrir(nav, { W, sombre: true, dsf: 2, b, url: '/manifest.webmanifest', api: B.apiVolume, ls, vignette: J.vignette, contexte: J.contexte(W) });
  try {
    await aller(o, 'tab=ventes', 8000);
    await o.pg.waitForSelector('[data-vn-rang]', { timeout: 20000 }).catch(() => {});
    await o.pg.waitForTimeout(800);
    await shot(o.pg, W, 'ventes-a-envoyer');
    const r = await o.pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang]')].filter((c) => c.getClientRects().length).map((c) => {
      const ou = c.querySelector('[data-vn-ou]'); const t = c.querySelector('.n-ligne-titre, [class*="titre"]');
      return { num: c.getAttribute('data-vn-num'), ou: ou ? ou.getAttribute('data-vn-ou') : null, texte: ou ? ou.textContent.trim() : '', ligne: !!(ou && ou.closest('.n-v4-transport')),
        coupe: ou ? ou.scrollWidth > ou.clientWidth + 1 : false, droite: ou ? Math.round(ou.getBoundingClientRect().right) : 0, c: ou ? getComputedStyle(ou).color : '', ct: t ? getComputedStyle(t).color : '' }; }));
    const ranges = r.filter((x) => x.num && attendu[x.num]);
    dit(ranges.length > 0 && ranges.every((x) => x.ou === attendu[x.num] && x.texte && !x.coupe && x.droite <= W && x.c !== x.ct && x.ligne),
      `390 : S1 chaque rangée « À envoyer » d'un article rangé dit SA place, discrète, sans rien couper (${ranges.length} rangées)`, JSON.stringify(r.slice(0, 4)));
    // C1 · le comptoir
    await aller(o, 'tab=retraits', 7000);
    const code = await o.pg.evaluate(() => { const r = [...document.querySelectorAll('[data-av-rangee-code]')].find((x) => x.getClientRects().length); return r ? r.getAttribute('data-av-rangee-code') : null; });
    if (code) {
      await o.pg.locator(`[data-av-rangee-code="${code}"] .n-v3-ligne-corps`).first().click({ timeout: 5000 }).catch(() => {});
      await o.pg.waitForSelector('[data-gc-code-grand]', { timeout: 8000 }).catch(() => {});
      await o.pg.waitForTimeout(600);
      await shot(o.pg, W, 'comptoir');
      const c = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('[data-gc-copier]')].find((x) => x.getClientRects().length); if (!b) return null; const q = b.getBoundingClientRect();
        return { touche: b.classList.contains('sb-touche'), icone: !!b.querySelector('svg'), w: Math.round(q.width), h: Math.round(q.height), code: b.getAttribute('data-gc-copier') }; });
      dit(!!c && c.touche && c.icone && c.w >= 44 && c.h >= 44, '390 : C1 le comptoir : « Copier » le code (une touche, l’icône, 44 px)', JSON.stringify(c));
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
    } else console.log('  (390 : aucune rangée « À retirer » avec un code dans la base comme Julien — C1 jugé par ventes-verre)');
    await aide(o, W);
  } finally { await o.ctx.close().catch(() => {}); }
}

async function ordinateur(nav) {
  const W = 1512; console.log('\n── 1512 (ordinateur, sombre, comme Julien) ──');
  const B = require('./_base-messages-stock.cjs');
  const { b, attendu, ls } = baseRangee();
  const o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b, url: '/manifest.webmanifest', api: B.apiVolume, ls, vignette: J.vignette });
  try {
    await aller(o, 'tab=ventes', 8000);
    await o.pg.waitForSelector('[data-tt="ventes-envoyer"] tr[data-tt-ligne]', { timeout: 20000 }).catch(() => {});
    await o.pg.waitForTimeout(800);
    await shot(o.pg, W, 'ventes-a-envoyer');
    const t = await o.pg.evaluate(() => {
      const vu = (x) => x.getBoundingClientRect().height > 0;
      const th = [...document.querySelectorAll('[data-tt="ventes-envoyer"] thead th[data-tt-th="ou"]')].filter(vu);
      const lignes = [...document.querySelectorAll('[data-tt="ventes-envoyer"] tr[data-tt-ligne]')].filter(vu).map((l) => { const c = l.querySelector('[data-vv-col="ou"]');
        return { num: l.getAttribute('data-vn-num'), ou: c ? c.getAttribute('data-vn-ou') : null, coupe: c ? c.scrollWidth > c.clientWidth + 1 : false }; });
      return { th: th.length, titre: th[0] ? th[0].textContent.trim() : '', lignes, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    });
    const rangees = t.lignes.filter((l) => l.num && attendu[l.num]);
    dit(t.th === 1 && rangees.length > 0 && rangees.every((l) => l.ou === attendu[l.num] && !l.coupe) && t.sw <= t.cw + 1,
      `1512 : S2 la colonne « où dans le stock » du tableau, la place de chaque article rangé (${rangees.length})`, JSON.stringify({ th: t.th, titre: t.titre, l: t.lignes.slice(0, 4), sw: t.sw, cw: t.cw }));
    await aide(o, W);
    // la rangée est dans la page Aide de Paramètres
    await aller(o, 'tab=settings', 5000);
    // Paramètres → Aide → « Obtenir de l’aide » (la sous-page du groupe, categoriesV4.js `obtenir-aide`) : la rangée y est.
    await o.pg.locator('.vrm-main :text-is("Aide")').first().click({ timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
    await o.pg.locator('.vrm-main :text-is("Obtenir de l’aide")').first().click({ timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
    const vu2 = await o.pg.evaluate(() => !!document.querySelector('[data-reglage-ordinateur-allume]'));
    await shot(o.pg, W, 'parametres-aide');
    dit(vu2, '1512 : H1 la rangée « Un ordinateur toujours allumé » est dans Paramètres → Aide');
  } finally { await o.ctx.close().catch(() => {}); }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const L = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
    if (L.includes(390)) await telephone(nav).catch((e) => dit(false, '390 : le banc a planté', e.message));
    if (L.includes(1512)) await ordinateur(nav).catch((e) => dit(false, '1512 : le banc a planté', e.message));
  } finally {
    await nav.close(); P.srv.close();
    console.log(`\n${ko ? '❌' : '✅'} remettre-stock-copier : ${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
