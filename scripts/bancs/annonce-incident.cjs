process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════
//  LE BANDEAU D'INCIDENT DE JULIEN (18 déc., idée 3) — réglage « comme Julien » (_comme-julien.cjs),
//  données inventées, vrai `dist/`, 390 tactile sombre et 1512 sombre.
//    B1 une annonce servie par `/api/compte?mode=annonce` ⇒ le bandeau en haut de l'app : SA phrase, rien ne déborde,
//       la croix fait ≥ 44 px ; à l'ordinateur il ne passe pas sous l'île du haut ;
//    B2 la croix le ferme ; rechargé, il ne revient pas ; une NOUVELLE annonce (autre id) revient ;
//    B3 aucune annonce (null), ou la route en panne (503) ⇒ aucun bandeau ;
//    B4 Réglages → « Bandeau d'incident » (propriétaire) : écrire, 6 h, « Publier pour tous » ⇒ le POST part avec
//       { texte, heures: 6 } et « Publié » ne se dit qu'après la réponse du serveur.
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
const PHRASE = 'Vinted a changé quelque chose, on corrige.';
const annonce = (id) => ({ ok: true, annonce: { id, texte: PHRASE, at: new Date(Date.now() - 60e3).toISOString(), fin: new Date(Date.now() + 6 * 3600e3).toISOString() } });

// La route /api du banc : l'annonce servie selon `etat.servie` (objet, null, ou 'panne'), le reste comme d'habitude.
function apiAvec(etat) {
  return (u, req) => {
    if (/mode=annonce/.test(u)) {
      if (req.method() === 'POST') { etat.postes.push(JSON.parse(req.postData() || '{}')); return { ok: true, annonce: annonce('a-neuve').annonce }; }
      if (etat.servie === 'panne') return null;   // ⇒ « {} » : ok absent, rien à dire
      return etat.servie === null ? { ok: true, annonce: null } : etat.servie;
    }
    return B.apiVolume(u, req);
  };
}
const lireBandeau = (o) => o.pg.evaluate(() => {
  const b = [...document.querySelectorAll('[data-bandeau-annonce]')].find((e) => e.getClientRects().length);
  if (!b) return null;
  const r = b.getBoundingClientRect(), x = b.querySelector('[data-bandeau-annonce-fermer]'), rx = x ? x.getBoundingClientRect() : null;
  const ile = [...document.querySelectorAll('.vrm-barre-haut button, .vrm-barre-haut a[href]')].map((e) => e.getBoundingClientRect()).filter((z) => z.width > 0);
  const sous = ile.some((z) => !(z.right <= r.left || z.left >= r.right || z.bottom <= r.top || z.top >= r.bottom));
  return { id: b.getAttribute('data-bandeau-annonce'), txt: b.innerText.replace(/\s+/g, ' ').trim(), gauche: Math.round(r.left), droite: Math.round(r.right), largeurPage: document.documentElement.clientWidth,
    croix: rx ? { l: Math.round(rx.width), h: Math.round(rx.height) } : null, sousIle: sous, haut: Math.round(r.top) };
});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`, tel = W < 600;
      // ── B1 / B2
      {
        const etat = { servie: annonce('a1'), postes: [] };
        const o = await J.ouvrir(P, nav, { W, api: apiAvec(etat) });
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        await o.pg.waitForSelector('[data-bandeau-annonce]', { timeout: 15000 }).catch(() => {});
        const b = await lireBandeau(o);
        dire(!!b && b.id === 'a1' && b.txt.includes(PHRASE), `${v} · B1 le bandeau dit SA phrase (${b ? b.txt : 'absent'})`);
        dire(!!b && b.gauche >= 0 && b.droite <= b.largeurPage, `${v} · B1 rien ne déborde (${b ? b.gauche + '…' + b.droite + ' / ' + b.largeurPage : '—'})`);
        dire(!!b && !!b.croix && b.croix.l >= 44 && b.croix.h >= 44, `${v} · B1 la croix fait ≥ 44 px (${b && b.croix ? b.croix.l + '×' + b.croix.h : '—'})`);
        if (!tel) dire(!!b && !b.sousIle, `${v} · B1 le bandeau ne passe pas sous l'île du haut`);
        await cap(o, `bandeau-${W}-sombre`);
        if (b) {
          const x = o.pg.locator('[data-bandeau-annonce-fermer]').first();
          if (tel) await x.tap(); else await x.click();
          await o.pg.waitForTimeout(400);
          dire(!(await lireBandeau(o)), `${v} · B2 la croix le ferme`);
          await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1500);
          dire(!(await lireBandeau(o)), `${v} · B2 rechargé : il ne revient pas`);
          etat.servie = annonce('a2');
          await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
          await o.pg.waitForSelector('[data-bandeau-annonce="a2"]', { timeout: 10000 }).catch(() => {});
          const b2 = await lireBandeau(o);
          dire(!!b2 && b2.id === 'a2', `${v} · B2 une NOUVELLE annonce revient`);
        } else { dire(false, `${v} · B2 (pas de bandeau à fermer)`); }
        await o.ctx.close();
      }
      // ── B3
      for (const servie of [null, 'panne']) {
        const etat = { servie, postes: [] };
        const o = await J.ouvrir(P, nav, { W, api: apiAvec(etat) });
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg); await o.pg.waitForTimeout(1500);
        dire(!(await lireBandeau(o)), `${v} · B3 ${servie === null ? 'aucune annonce' : 'route en panne'} ⇒ aucun bandeau`);
        await o.ctx.close();
      }
      // ── B4 le panneau du propriétaire
      {
        const etat = { servie: null, postes: [] };
        const o = await J.ouvrir(P, nav, { W, api: apiAvec(etat), ls: { vrm_reglages_vue: 'reglages' } });
        // Le propriétaire de l'installation : la même réponse que lot5355 (`rpc/vrm_acces`), posée en dernier (servie la première).
        await o.pg.route('**/rest/v1/rpc/vrm_acces*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: false, proprietaire: true, acces: true, lecture: true }) }));
        await o.pg.goto(`${URL()}/?tab=settings`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        // Paramètres s'ouvre sur ses catégories : la rangée vit dans Aide → Propriétaire (src/parametres/categories.js).
        const cat = o.pg.locator('[data-categorie-ouvrir="aide"]').first();
        if (await cat.waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) { if (tel) await cat.tap(); else await cat.click(); await o.pg.waitForTimeout(600); }
        const entree = o.pg.locator('[data-reglage-annonce]').first();
        const vue = await entree.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
        dire(vue, `${v} · B4 Réglages : l'entrée « Bandeau d'incident » (propriétaire)`);
        if (vue) {
          await entree.scrollIntoViewIfNeeded().catch(() => {});
          if (tel) await entree.tap(); else await entree.click();
          const ok = await o.pg.locator('[data-annonce-texte]').first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
          dire(ok, `${v} · B4 le panneau s'ouvre`);
          if (ok) {
            await o.pg.locator('[data-annonce-texte]').first().fill(PHRASE);
            const six = o.pg.locator('[data-annonce-proprio] button', { hasText: /^6 h$/ }).first();
            if (await six.count()) { if (tel) await six.tap(); else await six.click(); }
            await cap(o, `reglage-${W}-sombre`);
            const pub = o.pg.locator('[data-annonce-publier]').first();
            await pub.scrollIntoViewIfNeeded().catch(() => {});
            if (tel) await pub.tap(); else await pub.click();
            await o.pg.locator('[data-annonce-active]').first().waitFor({ timeout: 8000 }).catch(() => {});
            const post = etat.postes[0] || {};
            dire(post.texte === PHRASE && post.heures === 6, `${v} · B4 le POST part avec { texte, heures: 6 } (${JSON.stringify(post)})`);
            const msg = await o.pg.locator('[data-annonce-msg]').first().innerText().catch(() => '');
            dire(/Publié/.test(msg), `${v} · B4 « Publié » après la réponse du serveur (« ${msg} »)`);
            await cap(o, `reglage-publie-${W}-sombre`);
          }
        }
        await o.ctx.close();
      }
    }
  } catch (e) { ko++; console.log('❌ banc : ' + String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})();
