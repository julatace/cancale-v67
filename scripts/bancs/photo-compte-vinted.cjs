process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ═══════════════════════════════════════════════════════════════════════════════
//  LA PHOTO DE PROFIL D'UN COMPTE VINTED, PARTOUT OÙ LE COMPTE EST DESSINÉ (20 déc. — Julien : « j'ai pas ma photo de profil
//  sur le logo de mon compte Vinted shop_cancale »). Mesuré en lecture sur la vraie base : la ligne `harvest_{uid}_profile` de
//  son compte porte bien `payload.user.photo.thumbnails` (5 vignettes https, captées le jour même) ; le rond du compte
//  (`AvatarCompte`, src/natif/CompteV4.jsx) la mettait dans une <img> NUE, partie avec le référent de vrm.center — le CDN de
//  Vinted refuse une photo demandée hors de son site, l'<img> tombait en erreur, le rond montrait l'initiale.
//  Réglage « comme Julien » (_comme-julien.cjs : trois comptes Vinted, sombre), données inventées, vrai `dist/`, 390 tactile et 1512.
//  Le CDN du banc fait comme celui de Vinted : une photo demandée AVEC un référent ⇒ 403 ; sans référent ⇒ l'image.
//    F1 « Mes comptes » : le compte dont le profil capté porte une photo montre SA photo (le rond `data-v4-av="photo"` contient
//       une image CHARGÉE — naturalWidth > 0 —, jamais l'initiale) ;
//    F2 le compte sans photo captée montre son initiale (jamais un trou, jamais la photo d'un autre) ;
//    F3 aucune photo de profil Vinted n'a été demandée avec un référent ;
//    F4 l'onglet Vinted : la rangée du compte sous les cases (« Mes comptes ») et l'enseigne montrent SA photo.
//       ⚠️ (24 déc., Julien : « ça, tu dégages ») la page intermédiaire de l'onglet n'existe plus ; ses comptes sont dans le « ⋯ » de
//       l'ESPACE Vinted (« Comptes »). F4 juge donc : toucher Vinted, « ⋯ » → Comptes ⇒ le compte montre SA photo, chargée, et la barre
//       reste celle de Vinted.
//  `BANC_DIST=<dist d'avant>` ⇒ F1 et F3 rouges sur origin/main. `SHOTS=<dossier>` les captures. `LARGEURS=390,1512`.
// ═══════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d) : ''}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
// Une image PNG de 1 px (le visage d'un profil inventé) : ce que le faux CDN rend sans référent.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const AVEC = J.COMPTES[0], SANS = J.COMPTES[1];
const VIGNETTE = (uid, t) => `https://images1.vinted.net/t/pp_${uid}/${t}/profil.jpeg?s=demo`;

function base() {
  const b = J.base();
  const prof = (uid) => b.rows.find((r) => r.id === `harvest_${uid}_profile`);
  // Le compte AVEC : la VRAIE forme captée (url f800 + vignettes typées), comme la ligne de son compte.
  const pa = prof(AVEC.uid);
  if (pa) pa.data.payload.user.photo = { url: VIGNETTE(AVEC.uid, 'f800'), thumbnails: ['thumb310', 'thumb150', 'thumb100', 'thumb50', 'thumb20'].map((type) => ({ type, url: VIGNETTE(AVEC.uid, type.replace('thumb', '') + 'x' + type.replace('thumb', '')) })) };
  // Le compte SANS : aucune photo captée.
  const ps = prof(SANS.uid);
  if (ps) delete ps.data.payload.user.photo;
  return b;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      const o = await J.ouvrir(P, nav, { W, b: base() });
      const avecReferent = [];
      // Le faux CDN de Vinted pour les photos de PROFIL (la dernière route posée passe la première) : référent ⇒ 403.
      const cdn = (r) => {
        const ref = r.request().headers().referer || '';
        if (ref) { avecReferent.push(r.request().url().replace(/\?.*$/, '')); return r.fulfill({ status: 403, contentType: 'text/plain', body: 'refuse' }); }
        return r.fulfill({ status: 200, contentType: 'image/png', body: PNG });
      };
      await o.ctx.route(/images1\.vinted\.net\/t\/pp_/, cdn);
      await o.pg.route(/images1\.vinted\.net\/t\/pp_/, cdn);
      await o.pg.goto(`${URL()}/?tab=vintedaccounts`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg);
      await o.pg.waitForSelector('[data-v4-compte], .n-v4-av', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(4000);
      const m = await o.pg.evaluate(({ avec, sans }) => {
        const ronds = [...document.querySelectorAll('.n-v4-av')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
        // le rond d'un compte : celui dont la rangée (ou le CompteV4) porte son pseudo
        const de = (login) => ronds.filter((e) => { const h = e.closest('[data-v4-compte], li, [role="listitem"], .n-rangee, button, a, div'); return h && h.textContent.includes(login); });
        const etat = (e) => { const im = e.querySelector('img'); return { av: e.getAttribute('data-v4-av'), img: !!im, charge: !!(im && im.complete && im.naturalWidth > 0), lettre: (e.querySelector('b') || {}).textContent || '' }; };
        return { n: ronds.length, avec: de(avec).map(etat), sans: de(sans).map(etat) };
      }, { avec: AVEC.login, sans: SANS.login });
      dire(m.avec.length > 0 && m.avec.every((x) => x.av === 'photo' && x.charge), `${v} · F1 le compte au profil capté avec photo montre SA photo, chargée`, m.avec);
      dire(m.sans.length > 0 && m.sans.every((x) => x.av === 'initiale' && !x.img && x.lettre === SANS.login.charAt(0).toUpperCase()), `${v} · F2 le compte sans photo captée montre son initiale`, m.sans);
      dire(avecReferent.length === 0, `${v} · F3 aucune photo de profil Vinted demandée avec un référent`, avecReferent.slice(0, 3));
      await cap(o, `mes-comptes-${W}-sombre`);
      // F4 (24 déc.) l'espace Vinted : « ⋯ » → Comptes ⇒ SA photo, et la barre de Vinted gardée (la page de l'onglet est retirée).
      await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg); await o.pg.waitForTimeout(2500);
      if (W < 600) {
        await o.pg.click('[data-n-onglets] [data-n-onglet="vinted"]').catch(() => {}); await o.pg.waitForTimeout(2500);
        await o.pg.click('[data-esp-plus]').catch(() => {}); await o.pg.waitForTimeout(900);
        await o.pg.click('[data-esp-plus-entree="comptes"]').catch(() => {});
      } else {
        await o.pg.click('[data-rail-natif] [data-n1-site="vinted"]').catch(() => {}); await o.pg.waitForTimeout(2500);
        await o.pg.click('[data-rail-natif] [data-espace-onglet="comptes"]').catch(() => {});
      }
      await o.pg.waitForSelector('.n-v4-av', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(4000);
      const t = await o.pg.evaluate((login) => {
        const ronds = [...document.querySelectorAll('.vrm-main .n-v4-av')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
        const de = ronds.filter((e) => { const h = e.closest('[data-v4-compte], li, [role="listitem"], .n-rangee, button, a, div'); return h && h.textContent.includes(login); });
        const etat = (e) => { const im = e.querySelector('img'); return { av: e.getAttribute('data-v4-av'), charge: !!(im && im.complete && im.naturalWidth > 0) }; };
        const bar = document.querySelector('[data-n-onglets]'); const lat = document.querySelector('[data-rail-natif]');
        return { comptes: de.map(etat), ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), espace: (bar && bar.getAttribute('data-barre-espace')) || (lat && lat.getAttribute('data-lat-espace')) || '' };
      }, AVEC.login);
      dire(t.ecran === 'vintedaccounts' && t.espace === 'vinted' && t.comptes.length > 0 && t.comptes.every((x) => x.av === 'photo' && x.charge), `${v} · F4 l'espace Vinted, « ⋯ » → Comptes : le compte montre SA photo, la barre de Vinted gardée`, t);
      dire(avecReferent.length === 0, `${v} · F3 (onglet Vinted) aucune photo de profil demandée avec un référent`, avecReferent.slice(0, 3));
      await cap(o, `onglet-vinted-${W}-sombre`);
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { ko++; console.log('❌ banc : ' + (e && e.stack || e)); }
  await nav.close().catch(() => {});
  P.srv.close();
  console.log(ko ? `\n❌ photo-compte-vinted : ${ko} rouge(s)` : '\n✅ photo-compte-vinted : tout est vert');
  process.exit(ko ? 1 : 0);
})();
