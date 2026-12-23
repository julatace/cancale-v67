require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « MAINTENANT » DANS L'APP (16 déc., ext. 5.670 `robotjournal`) — src/robot/RobotMaintenant.jsx en tête de « Mes comptes » et sous « Ton ordinateur »
//
//  Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
//  L'app RENDUE (dist/), base INVENTÉE (dépôt public) : un ordinateur ALLUMÉ dont la présence porte `data.robot` tel que
//  l'extension le pose (`robotPourPresence`). Il juge (data-* et nombres rendus) :
//    A1  la phrase la plus urgente : un compte EN PAUSE l'emporte sur « rien en cours » ⇒ « shop_sophie · En pause jusqu’à
//        HH:MM · trop de requêtes · rien à faire, ça reprend seul » (l'heure = `v.h` posé, en heure de Paris) ; data-rj-app-ton = attente ;
//    A2  « Pourquoi ? » : les chiffres (« Actions cette heure : 3/50 », « Pause Vinted (trop de requêtes) jusqu’à HH:MM »),
//        « Vu à HH:MM », et « Ce qu’il a fait » : les faits avec LEUR heure (« Refusé : Republier · N° B12 · limite de l’heure »)
//    A3  une phrase inconnue de la règle (forme d'une autre version) ⇒ « Ce que je fais : pas su », jamais « tout va bien » ;
//    A4  aucune présence ne porte de robot (extension < 5.670) ⇒ RIEN n'est montré (pas une carte de reproche) ;
//    A5  la lecture de la base échoue ⇒ « Ce que je fais : pas su » ;
//    A7  Aujourd'hui : un geste à faire (« Tout est arrêté : touche Reprendre ») compte parmi les « choses à régler » et s'y voit ;
//        une pause (rien à faire) n'en fabrique pas ;
//    A6  la lecture est projetée : `select=id,robot:data->robot` des présences allumées seulement (jamais `select=data`).
//  `SHOTS=<dossier>` : captures 1512 clair, 390 clair, 390 sombre à REGARDER. `BANC_DIST` : un autre build (l'AVANT : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
process.env.BANC_DESIGN_V2 = 'defaut';   // le design de production (sinon le DOM d'avant le 17 nov., sans la rangée de l'ordinateur)
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrirAlertesJournee } = require('./_alertes-journee.cjs');
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'robot-maintenant-app');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const APPAREIL = '0123456789abcdef';
const VERSION_EXT = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.670.0';
// L'heure dite à Paris : « HH:MM » le même jour, « jeu. 00:10 » un autre jour (jamais rouge à minuit).
const { heureAttendue } = require('../_heure-attendue.cjs');
const hParis = (ms) => heureAttendue(ms, Date.now(), 'Europe/Paris');

function baseAvec(robot) {
  const b = P.base({ comptes: 1 });
  const a = b.accounts[0], uid = String(a.vinted_user_id);
  for (const r of b.rows) if (r.id.startsWith('ext_appareil_')) { r.data.ver = VERSION_EXT; r.data.code = VERSION_EXT; }
  const t = Date.now() - 30000;
  b.rows.push({ id: 'presence_' + APPAREIL, data: { v: 1, at: new Date(t).toISOString(), atMs: t, ver: VERSION_EXT, code: VERSION_EXT, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
    comptes: [{ site: 'vinted', id: uid, nom: 'shop_sophie' }], retenues: [], enCours: '', rt: 'joint', lus: {}, ...(robot ? { robot: robot(uid, t) } : {}),
    // (23 déc., ext. 5.775) ce qu'il reste pour l'heure (`heurePourPresence`) et une seconde copie de VRM en retrait.
    heure: { [uid]: { r: 47, m: 50, z: 5, f: 2, p: HEURE_P } }, copie: { retrait: true } } });
  b.uid = uid; b.t = t;
  return b;
}
const PAUSE_H = Date.now() + 14 * 60000;
const HEURE_P = Date.now() + 9 * 60000;
const ROBOT = (uid, t) => ({ v: 1, at: t,
  g: { m: { cle: 'm_repos', v: {}, ton: 'repos' }, d: [{ cle: 'd_file_vide', v: {} }, { cle: 'd_version_ok', v: { v: VERSION_EXT } }] },
  comptes: [{ p: 'vinted', c: uid, nom: 'shop_sophie', m: { cle: 'm_pause_429', v: { h: PAUSE_H }, ton: 'attente' },
    d: [{ cle: 'd_actions', v: { a: 3, b: 50 } }, { cle: 'd_pause_429', v: { h: PAUSE_H } }, { cle: 'd_dressing', v: { h: t - 25 * 60000 } }] }],
  j: [
    { id: 'a1', at: t - 60000, k: 'pause', v: { st: 429, h: PAUSE_H }, p: 'vinted', c: uid, x: 1 },
    { id: 'a2', at: t - 120000, k: 'action', v: { s: 'republier', i: 'refusee', n: 'B12', r: 'plafond' }, p: 'vinted', c: uid, x: 2 },
    { id: 'a3', at: t - 30 * 60000, k: 'envoi', v: { s: 'ventes', q: 3 }, p: 'vinted', c: uid, x: 1 },
  ] });
const ROBOT_GESTE = (uid, t) => ({ v: 1, at: t, g: { m: { cle: 'm_arrete', v: {}, ton: 'geste' }, d: [] }, comptes: [], j: [] });
const ROBOT_INCONNU = (uid, t) => ({ v: 1, at: t, g: { m: { cle: 'm_futur_inconnu', v: {}, ton: 'travail' }, d: [] }, comptes: [], j: [] });

const LIRE = () => {
  const vu = (e) => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().width > 1;
  const r = [...document.querySelectorAll('[data-rj-app]')].find(vu) || null;
  const p = document.querySelector('[data-rj-app-pourquoi]');
  return { la: !!r, ecran: !!r && !!r.closest('[data-rj-ecran]'), ton: r ? r.getAttribute('data-rj-app-ton') : '', cle: r ? r.getAttribute('data-rj-app-cle') : '', compte: r ? r.getAttribute('data-rj-app-compte') : '', coupe: !!r && [...r.querySelectorAll('.n-rangee-titre')].some((t) => t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1), titre: r ? (r.querySelector('.n-rangee-titre') || r).innerText.trim() : '',
    details: [...document.querySelectorAll('[data-rj-app-detail]')].map((e) => e.innerText.trim()), vu: (document.querySelector('[data-rj-app-vu]') || {}).innerText || '',
    faits: [...document.querySelectorAll('[data-rj-app-fait]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), pourquoi: !!p, ordi: !!document.querySelector('[data-adist-jour="allume"]') || !!document.querySelector('[data-ecran-adistance]'),
    debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
async function ouvrir(nav, { W, sombre, b, lectures, url = '/?tab=adistance' }) {
  const o = await P.ouvrir(nav, { W, sombre, b, url });
  if (lectures) o.pg.on('request', (q) => { const u = decodeURIComponent(q.url()); if (/\/rest\/v1\/app_data/.test(u) && /presence_/.test(u)) lectures.push(u); });
  await o.pg.waitForSelector(url.includes('journee') ? '[data-v2-ecran="aujourdhui"]' : '[data-ecran-adistance]', { timeout: 45000 }).catch(() => {});
  await o.pg.waitForTimeout(3500);
  if (url.includes('journee')) await ouvrirAlertesJournee(o.pg);
  await o.pg.waitForSelector('[data-rj-app]', { state: 'visible', timeout: 12000 }).catch(() => {});
  await o.pg.waitForTimeout(500);
  return o;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const [W, sombre] of [[1512, false], [390, false], [390, true]]) {
      const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n▶ ${nom}`);
      const lectures = [];
      const b = baseAvec(ROBOT);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, lectures });
      try {
        let e = await pg.evaluate(LIRE);
        const attendu = `En pause jusqu’à ${hParis(PAUSE_H)} · trop de requêtes · rien à faire, ça reprend seul`;
        dit(e.la && e.ecran && e.titre === attendu && e.compte === 'shop_sophie' && e.ton === 'attente', `A1 ${nom} : Mes comptes, en tête, VISIBLE : « ${attendu} » · shop_sophie (le plus urgent, l’heure posée)`, e);
        dit(e.la && !e.coupe, `A1 ${nom} : la phrase n’est pas coupée (l’heure se lit)`, e);
        await pg.screenshot({ path: path.join(SHOTS, `a1-${nom}.png`) });
        // A7 (23 déc., ext. 5.775) : « Encore 47 actions cette heure · 2 en file, prochaine vers HH:MM » et la copie en retrait.
        const h7 = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-extp-heure]')].find((e) => e.getClientRects().length); return r ? { reste: r.getAttribute('data-extp-reste'), file: r.getAttribute('data-extp-file'), t: r.innerText.replace(/\s+/g, ' ').trim(), copie: !!document.querySelector('[data-extp-copie="retrait"]') } : null; });
        dit(h7 && h7.reste === '47' && h7.file === '2' && h7.t.includes(`Encore 47 actions cette heure · 2 en file, prochaine vers ${hParis(HEURE_P)}`) && h7.copie, `A7 ${nom} : ce qu’il reste pour l’heure et la copie en retrait, lus dans la présence`, h7);
        await pg.locator('[data-rj-app-pourquoi] summary').first().click().catch(() => {});
        await pg.waitForTimeout(400);
        await pg.locator('[data-rj-app-pourquoi]').first().scrollIntoViewIfNeeded().catch(() => {});
        e = await pg.evaluate(LIRE);
        dit(e.details.includes('Actions cette heure : 3/50') && e.details.includes(`Pause Vinted (trop de requêtes) jusqu’à ${hParis(PAUSE_H)}`), `A2 ${nom} : « Pourquoi ? » ⇒ les chiffres du compte`, e.details);
        dit(e.vu === `Vu à ${hParis(b.t)}`, `A2 ${nom} : « Vu à HH:MM » (l’heure de la présence)`, e.vu);
        dit(e.faits.includes(`${hParis(b.t - 120000)} Refusé : Republier · N° B12 · limite de l’heure ×2`) && e.faits.includes(`${hParis(b.t - 30 * 60000)} Envoyé à VRM · Ventes : 3`) && e.faits.length === 3, `A2 ${nom} : « Ce qu’il a fait » avec l’heure de chaque fait (×2 compté)`, e.faits);
        dit(!erreurs.length && !e.debord, `${nom} : aucune erreur, aucun défilement de côté`, erreurs);
        await pg.screenshot({ path: path.join(SHOTS, `a2-${nom}-pourquoi.png`) });
        const proj = lectures.filter((u) => /robot/.test(u));
        dit(proj.length > 0 && proj.every((u) => /select=id,robot:data->robot/.test(u) && /id=in\.\(presence_0123456789abcdef\)/.test(u)), `A6 ${nom} : lecture projetée (data->robot des présences allumées)`, proj.slice(0, 2));
        dit(!lectures.some((u) => /select=data(&|$)/.test(u)), `A6 ${nom} : jamais select=data sur une présence`, lectures.filter((u) => /select=data(&|$)/.test(u)).slice(0, 2));
      } catch (x) { dit(false, 'mesure ' + nom, String(x && x.stack || x).slice(0, 400)); }
      await ctx.close();
    }
    console.log('\n▶ Aujourd’hui : un geste à faire compte parmi les choses à régler');
    // (Au téléphone, la ligne « choses à régler » n'est pas sur Aujourd'hui : « Maintenant » s'y lit en tête de Mes comptes, A1 390.)
    for (const [W, sombre] of [[1512, false]]) {
      const { ctx, pg } = await ouvrir(nav, { W, sombre, b: baseAvec(ROBOT_GESTE), url: '/?tab=journee' });
      const e = await pg.evaluate(LIRE);
      dit(e.la && e.titre === 'Tout est arrêté : touche Reprendre' && e.ton === 'geste', `A7 ${W}${sombre ? ' sombre' : ''} : « Tout est arrêté : touche Reprendre » VISIBLE dans « choses à régler »`, e);
      await pg.screenshot({ path: path.join(SHOTS, `a7-${W}-${sombre ? 'sombre' : 'clair'}-aujourdhui.png`) });
      await ctx.close();
    }
    { const { ctx, pg } = await ouvrir(nav, { W: 1512, sombre: false, b: baseAvec(ROBOT), url: '/?tab=journee' });
      const e = await pg.evaluate(LIRE);
      dit(!e.la || e.ton !== 'geste', 'A7 une pause (rien à faire) ne fabrique pas une « chose à régler »', e);
      await ctx.close(); }
    console.log('\n▶ pas su, absent');
    { const { ctx, pg } = await ouvrir(nav, { W: 1512, sombre: false, b: baseAvec(ROBOT_INCONNU) });
      const e = await pg.evaluate(LIRE);
      dit(e.la && e.titre === 'Ce que je fais : pas su' && e.ton === 'passu', 'A3 phrase inconnue ⇒ « Ce que je fais : pas su »', e);
      await ctx.close(); }
    { const { ctx, pg } = await ouvrir(nav, { W: 1512, sombre: false, b: baseAvec(null) });
      const e = await pg.evaluate(LIRE);
      dit(e.ordi && !e.la, 'A4 aucune présence avec robot (extension < 5.670) ⇒ rien de montré, la rangée de l’ordinateur reste', e);
      await ctx.close(); }
    { const b = baseAvec(ROBOT);
      const o = await P.ouvrir(nav, { W: 1512, sombre: false, b, url: '/?tab=adistance' });
      await o.pg.route(/\/rest\/v1\/app_data.*robot/, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await o.pg.waitForSelector('[data-ecran-adistance]', { timeout: 45000 }).catch(() => {});
      await o.pg.waitForTimeout(3500);
      await o.pg.waitForSelector('[data-rj-app]', { state: 'visible', timeout: 12000 }).catch(() => {});
      const e = await o.pg.evaluate(LIRE);
      dit(e.la && e.titre === 'Ce que je fais : pas su' && e.ton === 'passu' && !e.pourquoi, 'A5 lecture ratée ⇒ « Ce que je fais : pas su », rien d’inventé', e);
      await o.ctx.close(); }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-maintenant-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
