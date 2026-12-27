require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  L'APP DIT LES MÊMES PHRASES QUE LE ROBOT (20 déc., `robotdiff`) — « Maintenant » (src/robot/RobotMaintenant.jsx) et l'île
//
//  Julien (20 déc.) : le robot nomme chaque changement (« 1 nouvelle vente : Nike Air Max 90, 45 € »). L'app RENDUE (dist/),
//  base INVENTÉE (dépôt public) :
//    M1  la présence d'un ordinateur allumé porte, dans son journal, deux faits `change` tels que le fond les pose ⇒ sous
//        « Maintenant », les deux phrases (« 1 nouvelle vente : Nike Air Max 90, 45 € », « Achat arrivé au point relais :
//        Veste Nike ») avec « Changé à HH:MM · Vinted » ; un titre inconnu ⇒ « — » ; un changement de plus de 30 min n'y est pas ;
//    I1  l'extension annonce un lot qui NOMME ses changements (`ph`, `tx`) ⇒ l'île dit la phrase telle quelle
//        (« 2 annonces passées en pause : Asics Gel-Kayano 14, Vans Old Skool »), et ne la redit pas en nombres.
//  `SHOTS=<dossier>` : captures 1512 clair, 390 clair, 390 sombre. `BANC_DIST` : un autre build (l'AVANT : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'robot-differences');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const net = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const APPAREIL = '0123456789abcdef';
const VERSION_EXT = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.670.0';
const { heureAttendue } = require('../_heure-attendue.cjs');
const hParis = (ms) => heureAttendue(ms, Date.now(), 'Europe/Paris');

function baseAvec(robot) {
  const b = P.base({ comptes: 1 });
  const a = b.accounts[0], uid = String(a.vinted_user_id);
  for (const r of b.rows) if (r.id.startsWith('ext_appareil_')) { r.data.ver = VERSION_EXT; r.data.code = VERSION_EXT; }
  const t = Date.now() - 30000;
  b.rows.push({ id: 'presence_' + APPAREIL, data: { v: 1, at: new Date(t).toISOString(), atMs: t, ver: VERSION_EXT, code: VERSION_EXT, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: uid, nom: 'shop_sophie' }], retenues: [], enCours: '', rt: 'joint', lus: {}, robot: robot(uid, t) } });
  b.uid = uid; b.t = t;
  return b;
}
const ROBOT = (uid, t) => ({ v: 1, at: t,
  g: { m: { cle: 'm_repos', v: {}, ton: 'repos' }, d: [{ cle: 'd_file_vide', v: {} }] },
  comptes: [{ p: 'vinted', c: uid, nom: 'shop_sophie', m: { cle: 'm_repos', v: {}, ton: 'repos' }, d: [{ cle: 'd_actions', v: { a: 3, b: 50 } }] }],
  j: [
    { id: 'c1', at: t - 60000, k: 'change', v: { ph: { s: 'ventes', g: 'nouv', n: 1, it: [{ m: 'Nike Air Max 90', p: 45 }], r: 0 } }, p: 'vinted', c: uid, x: 1 },
    { id: 'c2', at: t - 5 * 60000, k: 'change', v: { ph: { s: 'achats', g: 'relais', n: 1, it: [{ m: 'Veste Nike' }], r: 0 } }, p: 'vinted', c: uid, x: 1 },
    { id: 'c3', at: t - 8 * 60000, k: 'change', v: { ph: { s: 'annonces', g: 'reservee', n: 1, it: [{}], r: 0 } }, p: 'vinted', c: uid, x: 1 },
    { id: 'c4', at: t - 50 * 60000, k: 'change', v: { ph: { s: 'annonces', g: 'pause', n: 1, it: [{ m: 'Ancienne' }], r: 0 } }, p: 'vinted', c: uid, x: 1 },
  ] });
const LIRE = () => ({
  changes: [...document.querySelectorAll('[data-rj-app-change]')].filter((e) => e.getClientRects().length).map((e) => ({ t: (e.querySelector('.n-rangee-titre') || e).innerText.trim(), s: (e.querySelector('.n-rangee-sous, .n-rangee-sous-titre') || { innerText: '' }).innerText.trim(), tout: e.innerText.replace(/\s+/g, ' ').trim() })),
  ile: [...document.querySelectorAll('[data-capte-phrase]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
  ileNombres: [...document.querySelectorAll('[data-capte-toast]:not([data-capte-phrase])')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
  debord: document.documentElement.scrollWidth > window.innerWidth + 1,
});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [W, sombre] of [[1512, false], [390, false], [390, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n▶ ${nom}`);
      const b = baseAvec(ROBOT);
      const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=adistance' });
      const { ctx, pg, erreurs } = o;
      try {
        await pg.waitForSelector('[data-ecran-adistance]', { timeout: 45000 }).catch(() => {});
        await pg.waitForTimeout(3500);
        await pg.waitForSelector('[data-rj-app-change]', { state: 'visible', timeout: 12000 }).catch(() => {});
        await pg.waitForTimeout(400);
        let e = await pg.evaluate(LIRE);
        const titres = e.changes.map((x) => net(x.t));
        dit(titres.length === 3 && titres[0] === '1 nouvelle vente : Nike Air Max 90, 45 €' && titres[1] === 'Achat arrivé au point relais : Veste Nike' && titres[2] === '1 annonce réservée',
          `M1 ${nom} : sous « Maintenant », les phrases du robot (la plus récente d'abord, titre inconnu ⇒ « 1 annonce réservée », ni « : » ni « — », rien de plus de 30 min)`, e.changes);
        dit(e.changes.length > 0 && net(e.changes[0].tout).includes(`Changé à ${hParis(b.t - 60000)} · Vinted`), `M1 ${nom} : « Changé à HH:MM · Vinted »`, e.changes[0]);
        await pg.locator('[data-rj-app-change]').first().scrollIntoViewIfNeeded().catch(() => {});
        await pg.screenshot({ path: path.join(SHOTS, `m1-${nom}-maintenant.png`) });
        // I1 l'île : un lot qui nomme ses changements
        const lot = { lot: 'banc' + W + (sombre ? 's' : 'c'), p: 'vinted', compte: b.uid, nom: 'shop_sophie', relie: false, n: { annonces: 2, ventes: 1 }, at: Date.now(), maj: Date.now(),
          ph: [{ s: 'annonces', g: 'pause', n: 2, it: [{ m: 'Asics Gel-Kayano 14' }, { m: 'Vans Old Skool' }], r: 0 }, { s: 'ventes', g: 'nouv', n: 1, it: [{ m: 'Nike Air Max 90', p: 45 }], r: 0 }],
          tx: { fr: ['2 annonces passées en pause : Asics Gel-Kayano 14, Vans Old Skool', '1 nouvelle vente : Nike Air Max 90, 45 €'], en: ['2 listings paused: Asics Gel-Kayano 14, Vans Old Skool', '1 new sale: Nike Air Max 90, €45'] } };
        await pg.evaluate((l) => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'capte', lot: l } })), lot);
        await pg.waitForSelector('[data-capte-phrase]', { timeout: 6000 }).catch(() => {});
        await pg.waitForTimeout(500);
        e = await pg.evaluate(LIRE);
        // 26 déc. (<robot-parle-vrai>) : une vente fait une île ; ses propres pauses, non (même nommées par une extension d'avant).
        dit(e.ile.some((x) => net(x).includes('1 nouvelle vente : Nike Air Max 90, 45 €')) && !e.ile.some((x) => /en pause/.test(x)), `I1 ${nom} : l'île dit la vente, pas les 2 annonces qu'il vient de mettre en pause`, e.ile);
        dit(!e.ileNombres.some((x) => /annonces? lues?|nouvelles? annonces?/.test(x)), `I1 ${nom} : pas redite en nombres`, e.ileNombres);
        await pg.screenshot({ path: path.join(SHOTS, `i1-${nom}-ile.png`) });
        dit(!erreurs.length && !e.debord, `${nom} : aucune erreur, aucun défilement de côté`, erreurs);
      } catch (x) { dit(false, 'mesure ' + nom, String(x && x.stack || x).slice(0, 400)); }
      await ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-differences-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
