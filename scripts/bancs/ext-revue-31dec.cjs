// ════════════════════════════════════════════════════════════════════════
//  BANC « REVUE CRITIQUE, EXTENSION » (31 déc.) — constats 3, 4 et 10 de docs/passation/2026-12-31-revue-critique.md
//  Le VRAI panneau (harnais de grand-panneau.cjs), données INVENTÉES. On juge des data-* et des comptes, jamais un libellé seul.
//   O  l'offre pas lue sur Statistiques, Comptabilité, Stock : un geste « Réessayer » ≥ 44 px, qui REDEMANDE l'état et ouvre la page dès que l'offre arrive ;
//   C  le nombre d'automatismes est LE MÊME dans Paramètres, sur la page des automatisations et à l'Accueil (zéro allumé, puis plusieurs) ;
//   F  un site fermé : jamais « réessaie » à côté de « bientôt », et le geste « Ouvrir Vinted ».
//  Mutations / code d'avant : BANC_EXT=<arbre>/vinted-sync-extension ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const B = __dirname, EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const UIS = ['vrm-ui.js', 'vrm-mots.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-relier.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-offres.js', 'vrm-accueil.js', 'vrm-pilule.js', 'vrm-fav-auto.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(
  require('module').createRequire(path.join(B, 'x.cjs')), require('./_badge-source.cjs')(EXT),
  "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + UIS.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); } };

// L'offre servie change en cours de route (`window.__offre`) ; les demandes d'état sont comptées ; `plateforme` : le site de l'onglet.
function fauxFond({ plateforme }) {
  const a = window.chrome.runtime.sendMessage; window.__etats = 0; window.__offre = { etat: 'pas-su', plan: null };
  window.chrome.runtime.sendMessage = (m, cb) => a(m, cb ? (r) => {
    if (m.action === 'etat' && r) { window.__etats++; r.offre = window.__offre; if (plateforme) r.plateforme = plateforme; }
    cb(r);
  } : undefined);
}
const LU = { etat: 'lu', plan: 'pro', comptes: null, quotas: null, droits: { plateformes: ['vinted'], stock: true, compta: true, ia: true }, prix: { pro: '19,99 €' } };
// Tout éteint : chaque `actif` et chaque `auto` lu à faux (seul « Retirer partout », sans interrupteur, tourne encore).
const eteindre = (L, oui) => { const f = (o) => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (o[k] === true && /^(?:actif|auto|on)$/.test(k)) o[k] = false; else f(o[k]); } }; if (oui) f(L.automatisations); return L; };
async function panneau(nav, opts = {}) {
  const largeur = opts.largeur || 1440, tel = largeur < 600;
  const t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur: 900, mobile: tel, apparence: 'sombre', L: eteindre(JSON.parse(JSON.stringify(LISTES)), opts.eteint) });
  await t.pg.evaluate(fauxFond, opts);
  const b = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  if (tel) await t.pg.touchscreen.tap(...b); else await t.pg.mouse.click(...b);
  await t.pg.waitForTimeout(1200);
  const R = (f, x) => t.pg.evaluate(f, x);
  const aller = async (k) => { await R((k) => { const r = document.getElementById('vrm-badge').shadowRoot; const e = r.querySelector(`.side6 [data-onglet-b="${k}"]`) || r.querySelector(`[data-nav9="${k}"], [data-onglet-b="${k}"]`); if (e) e.click(); }, k); await t.pg.waitForTimeout(700); };
  const capt = async (n) => { if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); } };
  return { t, R, aller, capt };
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  try {
    console.log('O — l’offre pas encore lue');
    { const { t, R, aller, capt } = await panneau(nav);
      const vue = () => R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of9-attente]'), b = s && s.querySelector('[data-of9-relire]'); return { etat: s && s.getAttribute('data-of9-attente'), h: b ? Math.round(b.getBoundingClientRect().height) : 0, n: window.__etats }; });
      for (const p of ['statistiques', 'comptabilite', 'stock']) { await aller(p); const v = await vue(); dit(v.etat && v.h >= 44, `O1 ${p} : la page porte « Réessayer » (${v.h} px)`, v); }
      await capt('offre-pas-lue');
      const avant = await vue(); await R((o) => { window.__offre = o; }, LU);
      await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of9-relire]'); if (b) b.click(); }); await t.pg.waitForTimeout(1400);
      const apres = await vue(); dit(apres.n > avant.n && !apres.etat, 'O2 « Réessayer » redemande l’état, et la page s’ouvre dès que l’offre arrive', { avant, apres });
      await t.ctx.close(); }
    { const { t, R, aller } = await panneau(nav);
      await aller('stock'); await R((o) => { window.__offre = o; }, LU); const n0 = await R(() => window.__etats); await t.pg.waitForTimeout(11500);
      const v = await R(() => ({ n: window.__etats, att: !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-of9-attente]') }));
      dit(v.n > n0 && !v.att, 'O3 sans aucun toucher, la page redemande seule en 10 s', { n0, v }); await t.ctx.close(); }
    console.log('C — un seul nombre d’automatismes');
    for (const eteint of [true, false]) { const { t, R, aller, capt } = await panneau(nav, { eteint }); await R((o) => { window.__offre = o; }, LU);
      await aller('automatisations'); const page = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-tu17-allumees]'); return e && e.textContent.trim(); });
      await aller('parametres'); const par = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.pm17-a small'); return e && e.textContent.trim(); });
      await aller('accueil'); const acc = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, e = r.querySelector('[data-mz-automatismes]') || [...r.querySelectorAll('.mz-vide')].find((x) => /automat/i.test(x.textContent)); return e ? e.textContent.trim() : null; });
      // (1er janv. 2027, v25) Dès qu'un automatisme tourne, l'Accueil les LISTE (un « Retirer partout » sans interrupteur compris : il tourne encore
      // quand tout le reste est éteint). C'est donc le NOMBRE qu'on compare : la liste montrée = le nombre dit par la page.
      const liste = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { allumes: [...r.querySelectorAll('[data-mz-auto]')].filter((x) => x.getAttribute('data-on') !== 'offre').map((x) => [x.getAttribute('data-mz-auto'), x.getAttribute('data-on')]), bloc: !!r.querySelector('.mz-o, [data-mz-automatismes]') }; });
      if (eteint) await capt('accueil-automatismes');
      dit(page && page === par, `C1 ${eteint ? 'rien d’allumé' : 'plusieurs allumés'} : Paramètres dit comme la page (« ${page} »)`, { page, par });
      const nPage = Number((/\d+/.exec(page || '') || ['0'])[0]);
      dit(acc !== null ? acc === page : liste.bloc && liste.allumes.length === nPage, `C2 ${eteint ? 'presque tout éteint' : 'plusieurs allumés'} : l’Accueil dit la même phrase, ou liste ce même nombre (${nPage})`, { page, acc, liste });
      await t.ctx.close(); }
    console.log('F — un site fermé');
    { const { t, R, capt } = await panneau(nav, { plateforme: 'leboncoin' });
      const v = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-offre-site]'); return s && { txt: s.innerText, raison: s.getAttribute('data-offre-raison'), lien: (s.querySelector('[data-of6-vinted]') || {}).href || '' }; });
      await capt('site-ferme');
      dit(v && v.raison === 'pas-su' && !/réessaie/i.test(v.txt), 'F1 jamais « réessaie » sous « bientôt »', v);
      dit(v && /^https:\/\/www\.vinted\.fr\//.test(v.lien), 'F2 le geste : ouvrir Vinted', v); await t.ctx.close(); }
  } catch (e) { ko++; console.log('  ❌ le banc a levé — ' + String(e && e.stack).slice(0, 500)); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} ext-revue-31dec : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0);
})();
