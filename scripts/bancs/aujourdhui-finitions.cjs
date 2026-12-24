process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  AUJOURD'HUI — FINITIONS (24 déc.) — capture d'iPhone de Julien (sombre, 14 h 32) : « 6 ventes · −59 % » (−59 % par rapport à
//  quoi ?), « 2 447 € » à côté de « 0,00 € » (deux formats), « 0,00 € Disponible » sans dire d'où vient le 0, la courbe des 7 jours
//  sans aucune valeur lisible, « Vu à 14:32 » (l'heure qu'affiche déjà le téléphone) à côté de la roue.
//  Réglage « comme Julien » (_comme-julien.cjs), DONNÉES INVENTÉES (aucun montant réel : le dépôt est public) — sauf les
//  porte-monnaie, refaits ici : un « en attente » au-dessus de 1 000 €, un disponible à 0 LU (la vraie forme `balance`).
//
//    F1 l'écart du grand chiffre DIT à quoi il se compare (`.n-v4-sous-suite` non vide à côté du « ±N % ») ;
//    F2 les deux cases du porte-monnaie s'écrivent dans le MÊME format (les deux avec centimes, ou les deux sans) ;
//    F3 un disponible à 0 LU dit d'où vient le 0 (sa ligne `.n-v4-case-s` non vide) ; les deux cases gardent la même hauteur ;
//    F4 la courbe dit au repos la valeur du dernier jour connu (`[data-v4-val-defaut]` : un montant en €, à droite) ;
//    F5 une copie de l'écran prise dans la MINUTE même ne dit pas « Vu à <l'heure du téléphone> » (« Mise à jour… ») ;
//    F6 « Créer une nouvelle annonce » (sous LE bouton) a la largeur du bouton.
//  F1 se juge sur UN compte tout lu : un total partiel (« il manque 2 comptes ») n'a pas d'écart, par règle.
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `THEMES=sombre,clair`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
const URL = () => process.env.BANC_URL || `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

// Les porte-monnaie inventés : en attente 1 210,50 + 640 + 95 = 1 945,50 € ; disponible 0 partout (lu, pas absent).
const PM = [['1210.5', '0.0'], ['640.0', '0.0'], ['95.0', '0.0']];
function base() {
  const b = J.base();
  J.COMPTES.forEach((c, i) => {
    const r = b.rows.find((x) => x.id === `harvest_${c.uid}_billing`);
    if (r) { r.data.payload.pending_balance.amount = PM[i][0]; r.data.payload.balance.amount = PM[i][1]; }
  });
  b.garderEcritures = true;
  return b;
}
const ouvrir = (nav, W, sombre) => P.ouvrir(nav, { W, sombre, dsf: 2, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });

const lire = (o) => o.pg.evaluate(() => {
  const R = document.querySelector('[data-v4-journee]');
  if (!R) return null;
  const g = R.querySelector('[data-v2-bloc="chiffres"]');
  const suite = g ? g.querySelector('.n-v4-sous-suite') : null;
  const cases = [...R.querySelectorAll('[data-pm-case]')].map((c) => { const v = c.querySelector('.n-v4-case-v'), s = c.querySelector('.n-v4-case-s'); const r = c.getBoundingClientRect();
    return { cle: c.getAttribute('data-pm-case'), v: v ? v.textContent.replace(/\s+/g, ' ').trim() : '', s: s ? s.textContent.replace(/\u00a0/g, ' ').trim() : null, h: Math.round(r.height) }; });
  const fig = R.querySelector('.n-v4-graphe');
  const d = fig ? fig.querySelector('[data-v4-val-defaut]') : null;
  // le bord droit du TEXTE (l'emplacement lui-même est pleine largeur)
  const fr = fig ? fig.getBoundingClientRect() : null; let dr = null;
  if (d) { const rg = document.createRange(); rg.selectNodeContents(d); dr = rg.getBoundingClientRect(); }
  return {
    ecart: g ? g.getAttribute('data-v4-ecart') : null, sous: g ? (g.querySelector('.n-v4-sous') || {}).textContent : '',
    suite: suite ? suite.textContent.replace(/\s+/g, ' ').trim() : '',
    cases,
    creer: (() => { const c = R.querySelector('[data-na-creer]'), b = R.querySelector('.n-v4-plein'); if (!c || !b) return null; const g = c.closest('.n-groupe') || c; const x = g.getBoundingClientRect(), y = b.getBoundingClientRect(); return { g: [Math.round(x.left), Math.round(x.right)], b: [Math.round(y.left), Math.round(y.right)] }; })(),
    defaut: d ? { txt: d.textContent.replace(/\s+/g, ' ').trim(), aDroite: !!(fr && dr && fr.right - dr.right < 60) } : null,
  };
});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const T of THEMES) {
      const v = `${W} ${T}`;
      const o = await ouvrir(nav, W, T === 'sombre');
      await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg);
      await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].length === 2 && [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].every((e) => !e.querySelector('.n-v4-os') && /€|—/.test(e.textContent)), null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForFunction(() => { const f = document.querySelector('[data-v4-journee] .n-v4-graphe'); return f && /\d/.test(f.getAttribute('data-v4-courbe') || ''); }, null, { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await lire(o);
      if (!e) { dire(false, `${v} · l'écran Aujourd'hui v4 n'est pas monté`); await cap(o, `${W}-${T}-aujourdhui-ko`); await o.ctx.close(); continue; }
      // F1
      if (e.ecart) dire(!!e.suite && /\p{L}/u.test(e.suite), `${v} · F1 l'écart (${e.ecart} %) dit à quoi il se compare (« ${String(e.sous || '').trim()} »)`);
      else console.log(`ℹ️  ${v} · F1 pas d'écart ici (un total partiel n'en a pas : « ${String(e.sous || '').trim()} ») — jugé sur « un compte »`);
      // F2
      const dec = e.cases.map((c) => /\d[,.]\d{2}\s*€/.test(c.v));
      dire(e.cases.length === 2 && e.cases.every((c) => /\d/.test(c.v)) && dec[0] === dec[1], `${v} · F2 En attente · Disponible dans le même format (${JSON.stringify(e.cases.map((c) => c.v))})`);
      // F3
      const dispo = e.cases.find((c) => c.cle === 'dispo'), att = e.cases.find((c) => c.cle === 'attente');
      dire(!!dispo && !!dispo.s && /\p{L}/u.test(dispo.s) && !!att && att.h === dispo.h, `${v} · F3 le disponible à 0 dit d'où il vient, cases à la même hauteur (${JSON.stringify(e.cases)})`);
      // F4
      dire(!!e.defaut && /\d/.test(e.defaut.txt) && /€/.test(e.defaut.txt) && e.defaut.aDroite, `${v} · F4 la courbe dit au repos la valeur du dernier jour connu, à droite (${JSON.stringify(e.defaut)})`);
      // F6
      dire(!!e.creer && Math.abs(e.creer.g[0] - e.creer.b[0]) <= 1 && Math.abs(e.creer.g[1] - e.creer.b[1]) <= 1, `${v} · F6 « Créer une nouvelle annonce » à la largeur du bouton (${JSON.stringify(e.creer)})`);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `${W}-${T}-aujourdhui`);
      if (W < 600) { await o.pg.evaluate(() => window.scrollTo(0, 560)); await o.pg.waitForTimeout(400); await cap(o, `${W}-${T}-aujourdhui-bas`); }
      // F5 : la copie de l'écran (rangée par l'app) remontrée dans la même minute, pendant une relecture TENUE (la base retient ses réponses).
      if (T === 'sombre') {
        await o.pg.waitForTimeout(2500);
        let lacher = null; const tenue = new Promise((r) => { lacher = r; });
        await o.pg.route('**/rest/v1/**', async (r) => { await tenue; return r.fallback(); });
        await o.pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        const m = await o.pg.waitForFunction(() => { const h = document.querySelector('[data-copie-heure]'); return h && h.getClientRects().length ? { txt: h.textContent.trim(), heure: h.getAttribute('data-copie-heure'), maintenant: new Date().toTimeString().slice(0, 5) } : null; }, null, { timeout: 15000 }).then((x) => x.jsonValue()).catch(() => null);
        lacher();
        if (!m) console.log(`ℹ️  ${v} · F5 aucune copie montrée à la relecture (rien à juger ici)`);
        else dire(m.heure !== m.maintenant || !m.txt.includes(m.heure), `${v} · F5 copie de la minute même : pas « Vu à ${m.maintenant} » (${JSON.stringify(m)})`);
      }
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
    // F1 sur UN compte (la base v4 seule, tout lu : aucun « il manque », l'écart à la semaine passée existe).
    {
      const { fabriquerDemo } = require('./_base-demo-v4.cjs');
      const o = await P.ouvrir(nav, { W: 390, sombre: true, dsf: 2, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg);
      await o.pg.waitForFunction(() => { const g = document.querySelector('[data-v4-journee] [data-v2-bloc="chiffres"]'); return g && g.getAttribute('data-v2-chiffres') === 'lu'; }, null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await lire(o);
      if (e && e.ecart) dire(!!e.suite && /\p{L}/u.test(e.suite), `390 sombre, un compte · F1 l'écart (${e.ecart} %) dit à quoi il se compare (« ${String(e.sous || '').trim()} »)`);
      else dire(false, `390 sombre, un compte · F1 aucun écart rendu (« ${e ? String(e.sous || '').trim() : 'écran absent'} »)`);
      await cap(o, '390-sombre-un-compte');
      await o.ctx.close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ aujourdhui-finitions : ${ko} rouge(s)` : '\n✅ aujourdhui-finitions : tout est vert');
  process.exit(ko ? 1 : 0);
})();
