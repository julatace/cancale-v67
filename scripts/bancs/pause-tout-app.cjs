require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « TOUT METTRE EN PAUSE » DANS L'APP (23 déc., ext. 5.778 `pausetout`) — src/agir/PauseTout.jsx sous « Maintenant » de Mes comptes
//
//  L'app RENDUE (dist/), base INVENTÉE (dépôt public) : un ordinateur ALLUMÉ dont la présence porte `data.pt` tel que l'extension
//  le pose (`publierPresence`). Il juge (data-* et nombres rendus) :
//    B1  en marche : la rangée « Tout mettre en pause » et SON bouton, permis par la porte (`data-agir="ok"`) ;
//    B2  un toucher ⇒ UNE commande `pauseTout` { on: true } déposée pour CE compte, sans confirmation ; rien d'autre n'est écrit ;
//    B3  en pause (3 choses sautées) : « Tout est en pause depuis HH:MM », « 3 choses sautées pendant la pause », « Reprendre » ;
//        « Reprendre » ⇒ UNE commande { on: false } ;
//    B4  une extension plus ancienne (5.700) ⇒ le bouton visible mais ÉTEINT (porte « retard »), rien n'est déposé ;
//    B5  la présence ne dit rien (`pt` absent) ⇒ « pas su » : jamais « en pause », le bouton reste offert ;
//    B6  la lecture est projetée : `select=id,pt:data->pt` des présences allumées (jamais `select=data`).
//  Captures 1512 et 390, clair et sombre, à REGARDER (`SHOTS=<dossier>`). `BANC_DIST` : un autre build (l'AVANT : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'pause-tout-app');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const APPAREIL = '0123456789abcdef';
const VERSION_EXT = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.778.0';
const { heureAttendue } = require('../_heure-attendue.cjs');
const hParis = (ms) => heureAttendue(ms, Date.now(), 'Europe/Paris');
const DEPUIS = Date.now() - 20 * 60000;

function baseAvec(pt, ver = VERSION_EXT) {
  const b = P.base({ comptes: 1 });
  const a = b.accounts[0], uid = String(a.vinted_user_id);
  for (const r of b.rows) if (r.id.startsWith('ext_appareil_')) { r.data.ver = ver; r.data.code = ver; }
  const t = Date.now() - 30000;
  b.rows.push({ id: 'presence_' + APPAREIL, data: { v: 1, at: new Date(t).toISOString(), atMs: t, ver, code: ver, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: uid, nom: 'shop_sophie' }], retenues: [], enCours: '', rt: 'joint', lus: {}, ...(pt ? { pt } : {}) } });
  b.uid = uid;
  return b;
}
const LIRE = () => {
  const vu = (e) => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().width > 1;
  const r = [...document.querySelectorAll('[data-pt-app]')].find(vu) || null;
  const bt = r ? r.querySelector('[data-pt-app-geste]') : null;
  const rb = bt ? bt.getBoundingClientRect() : null;
  return { la: !!r, etat: r ? r.getAttribute('data-pt-app') : '', n: r ? r.getAttribute('data-pt-app-n') : null, titre: r ? ((r.querySelector('.n-rangee-titre') || r).innerText || '').trim() : '',
    texte: r ? r.innerText.replace(/\s+/g, ' ').trim() : '', geste: bt ? bt.getAttribute('data-pt-app-geste') : '', agir: bt ? bt.getAttribute('data-agir') : '', raison: bt ? bt.getAttribute('data-agir-raison') : '',
    haut: rb ? Math.round(rb.height) : 0, larTitre: r && r.querySelector('.n-rangee-titre') ? Math.round(r.querySelector('.n-rangee-titre').getBoundingClientRect().width) : 0, debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
async function ouvrir(nav, { W, sombre, b, journal }) {
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=adistance' });
  o.pg.on('request', (q) => {
    const u = decodeURIComponent(q.url());
    if (/\/rest\/v1\/app_data/.test(u) && /presence_/.test(u) && q.method() === 'GET') journal.lectures.push(u);
    if (/\/rest\/v1\/app_data/.test(u) && q.method() !== 'GET' && q.method() !== 'HEAD') { let corps = null; try { corps = JSON.parse(q.postData() || 'null'); } catch (_) {} journal.ecritures.push({ m: q.method(), u, corps }); }
  });
  await o.pg.waitForSelector('[data-ecran-adistance]', { timeout: 45000 }).catch(() => {});
  await o.pg.waitForTimeout(3500);
  await o.pg.waitForSelector('[data-pt-app]', { state: 'visible', timeout: 12000 }).catch(() => {});
  await o.pg.waitForTimeout(400);
  return o;
}
const commandes = (j) => j.ecritures.flatMap((e) => (Array.isArray(e.corps) ? e.corps : [e.corps])).filter((x) => x && /^cmd_dist_/.test(String(x.id || '')));

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [W, sombre] of [[1512, false], [1512, true], [390, false], [390, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n▶ ${nom}`);
      { const journal = { lectures: [], ecritures: [] };
        const b = baseAvec({ on: false });
        const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, journal });
        try {
          const e = await pg.evaluate(LIRE);
          dit(e.la && e.etat === 'off' && e.titre === 'Tout mettre en pause' && e.geste === 'pause' && e.agir === 'ok', `B1 ${nom} : « Tout mettre en pause », bouton permis`, e);
          dit((W > 500 || e.haut >= 44) && !e.debord && !erreurs.length, `${nom} : bouton ≥ 44 px au doigt (390 tactile, comme chaque-bouton), aucun débord, aucune erreur`, { h: e.haut, erreurs });
          await pg.locator('[data-pt-app]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.screenshot({ path: path.join(SHOTS, `b1-${nom}.png`) });
          await pg.locator('[data-pt-app-geste="pause"]').first().click();
          await pg.waitForTimeout(2500);
          const c = commandes(journal);
          dit(c.length === 1 && c[0].data && c[0].data.geste === 'pauseTout' && c[0].data.args && c[0].data.args.on === true && c[0].data.compte === b.uid && c[0].data.site === 'vinted', `B2 ${nom} : un toucher ⇒ UNE commande pauseTout { on: true } pour CE compte`, c.map((x) => x.data));
          const proj = journal.lectures.filter((u) => /pt:data->pt/.test(u));
          dit(proj.length > 0 && proj.every((u) => /select=id,pt:data->pt/.test(u) && /id=in\.\(presence_0123456789abcdef\)/.test(u)) && !journal.lectures.some((u) => /select=data(&|$)/.test(u)), `B6 ${nom} : lecture projetée (data->pt), jamais select=data`, proj.slice(0, 2));
        } catch (x) { dit(false, 'mesure ' + nom, String(x && x.stack || x).slice(0, 400)); }
        await ctx.close(); }
      { const journal = { lectures: [], ecritures: [] };
        const { ctx, pg } = await ouvrir(nav, { W, sombre, b: baseAvec({ on: true, depuis: DEPUIS, n: 3 }), journal });
        try {
          const e = await pg.evaluate(LIRE);
          dit(e.la && e.etat === 'on' && e.n === '3' && e.titre === `Tout est en pause depuis ${hParis(DEPUIS)}` && e.texte.includes('3 choses sautées pendant la pause') && e.geste === 'reprendre' && e.agir === 'ok', `B3 ${nom} : « Tout est en pause depuis HH:MM », 3 sautées, « Reprendre »`, e);
          await pg.locator('[data-pt-app]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.screenshot({ path: path.join(SHOTS, `b3-${nom}.png`) });
          await pg.locator('[data-pt-app-geste="reprendre"]').first().click();
          await pg.waitForTimeout(2500);
          const c = commandes(journal);
          dit(c.length === 1 && c[0].data.geste === 'pauseTout' && c[0].data.args.on === false, `B3 ${nom} : « Reprendre » ⇒ UNE commande { on: false }`, c.map((x) => x.data));
        } catch (x) { dit(false, 'mesure pause ' + nom, String(x && x.stack || x).slice(0, 400)); }
        await ctx.close(); }
    }
    console.log('\n▶ ancienne extension, pas su');
    { const journal = { lectures: [], ecritures: [] };
      const { ctx, pg } = await ouvrir(nav, { W: 1512, sombre: false, b: baseAvec({ on: false }, '5.700.0'), journal });
      const e = await pg.evaluate(LIRE);
      await pg.locator('[data-pt-app-geste]').first().click({ force: true }).catch(() => {});
      await pg.waitForTimeout(1500);
      dit(e.la && e.agir === 'lecture' && !commandes(journal).length, 'B4 une extension 5.700 : bouton éteint, rien déposé', { e, n: commandes(journal).length });
      await pg.screenshot({ path: path.join(SHOTS, 'b4-1512-ancienne.png') });
      await ctx.close(); }
    // (29 déc., capture iPhone de Julien : « Tout mettre en pause » écrit lettre par lettre) Bouton éteint + SA raison à 390 :
    // le titre garde sa largeur (jamais écrasé à une colonne par le bouton et sa raison).
    for (const W of [390, 1512]) { const journal = { lectures: [], ecritures: [] };
      const { ctx, pg } = await ouvrir(nav, { W, sombre: true, b: baseAvec({ on: false }, '5.700.0'), journal });
      const e = await pg.evaluate(LIRE);
      dit(e.la && e.larTitre >= 150 && !e.debord, `B7 ${W} : bouton éteint + raison, le titre garde sa largeur (≥ 150 px)`, { lar: e.larTitre, raison: e.raison });
      await pg.screenshot({ path: path.join(SHOTS, `b7-${W}-eteint.png`) });
      await ctx.close(); }
    { const journal = { lectures: [], ecritures: [] };
      const { ctx, pg } = await ouvrir(nav, { W: 1512, sombre: false, b: baseAvec(null), journal });
      const e = await pg.evaluate(LIRE);
      dit(e.la && e.etat === 'passu' && e.geste === 'pause', 'B5 `pt` absent ⇒ « pas su », jamais « en pause » ; le bouton reste', e);
      await ctx.close(); }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} pause-tout-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
