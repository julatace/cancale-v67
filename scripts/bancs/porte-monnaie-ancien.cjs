// UN VIEUX SOLDE N'ENTRE PLUS DANS LE TOTAL (31 déc., v19-vrai) — capture de Julien : « 3 102 € En attente · Solde lu il y a 43 j »,
// « — Disponible » sur Aujourd'hui et « 0,00 € Disponible » sur Argent au même moment.
// Données INVENTÉES (la base de design-passe), vrai rendu, aucun réseau. Trois comptes : 1 210,50 € et 640 € lus à l'instant, 95 € lus il y a
// 43 jours, disponible 0 partout. Attendu, sur Aujourd'hui ET sur Argent : En attente 1 850,50 € (jamais 1 945,50) · « 2 comptes sur 3 » ·
// Disponible « — » avec un geste ; aucun « 43 j » dans les tuiles ; le détail d'Argent nomme l'ancien compte et date son solde.
//   node scripts/bancs/porte-monnaie-ancien.cjs      BANC_DIST=… LARGEURS=390,1512 SHOTS=<dossier>
'use strict';
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';   // l'écran que le vendeur voit, pas le DOM d'avant le 17 nov.
require('./_porte-banc.cjs');
const path = require('path');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number), PM = [['1210.5', 0], ['640.0', 0], ['95.0', 43]];
let ko = 0; const dire = (ok, t) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${t}`); };
const chiffres = (s) => String(s || '').replace(/[\s\u202f\u00a0]/g, '');
function base() {
  const b = J.base();
  J.COMPTES.forEach((c, i) => { const r = b.rows.find((x) => x.id === `harvest_${c.uid}_billing`); if (!r || !PM[i]) return;
    r.data.payload.pending_balance.amount = PM[i][0]; r.data.payload.balance.amount = '0.0'; if (PM[i][1]) r.data.capturedAt = new Date(Date.now() - PM[i][1] * 864e5).toISOString(); });
  b.garderEcritures = true; return b;
}
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const o = await P.ouvrir(nav, { W, sombre: true, dsf: W < 600 ? 2 : 1, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      const cap = async (n) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, `pm-${n}-${W}.png`) }).catch(() => {}); };
      const lire = (sel, v, s) => o.pg.evaluate(([sel, v, s]) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => ({ coupe: ((x) => !!x && x.scrollWidth > x.clientWidth)(e.querySelector(s)), v: (e.querySelector(v) || {}).textContent || '', s: (e.querySelector(s) || {}).textContent || '' })), [sel, v, s]);
      const url = `http://localhost:${P.PORT}`;
      await o.pg.goto(url + '/?tab=journee', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(o.pg);
      await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-pm-case="attente"]')].some((e) => /\d/.test(e.textContent)), null, { timeout: 150000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const [a] = await lire('[data-pm-case="attente"]', '.n-v4-case-v', '.n-v4-case-s'), [d] = await lire('[data-pm-case="dispo"]', '.n-v4-case-v', '.n-v4-case-s'); await cap('aujourdhui');
      dire(!!a && /^1851€|^1850,50€/.test(chiffres(a.v)), `${W} Aujourd'hui · En attente sans l'ancien compte (${a && a.v})`);
      dire(!!a && /2.*3/.test(a.s) && !/43/.test(a.s), `${W} Aujourd'hui · la couverture, pas l'âge du plus vieux (${a && a.s})`);
      dire(!!d && d.v.trim() === '—' && /\p{L}/u.test(d.s) && !/43/.test(d.s), `${W} Aujourd'hui · Disponible : « — » et le geste (${d && d.v} · ${d && d.s})`);
      const place = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-pm-case="dispo"]')].find((e) => e.getClientRects().length), v = c && c.querySelector('.n-v4-case-v'), s = c && c.querySelector('.n-v4-case-s'); return v && s ? { sous: s.getBoundingClientRect().top >= v.getBoundingClientRect().bottom - 2, coupe: s.scrollWidth > s.clientWidth } : null; });
      dire(!!place && place.sous && !place.coupe, `${W} Aujourd'hui · la ligne est sous le montant, en entier (${JSON.stringify(place)})`);
      if (W < 600) { const c = await o.pg.evaluate(() => { const r = (s) => { const e = document.querySelector('[data-v4-journee] ' + s); return e ? e.getBoundingClientRect() : null; }; const j = r('.n-v4-jours'), l = r('.n-v4-a-envoyer-l'), s = r('.n-v4-sous'), t = r('.n-v4-touche-val'); return { jours: j && l ? Math.round(l.top - j.bottom) : null, sous: s && t ? Math.round(t.top - s.bottom) : null }; });
        console.log('   écarts (px) :', JSON.stringify(c)); }
      await o.pg.goto(url + '/?tab=compta', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(o.pg);
      await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-q4-cle="attente"]')].some((e) => /\d/.test(e.textContent)), null, { timeout: 150000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const [qa] = await lire('[data-q4-cle="attente"]', '.q4-n', '.q4-s'), [qd] = await lire('[data-q4-cle="dispo"]', '.q4-n', '.q4-s'); await cap('argent');
      dire(!!qa && chiffres(qa.v) === '1850,50€' && /2.*3/.test(qa.s) && !qa.coupe, `${W} Argent · la même somme, la même couverture, en entier (${qa && qa.v} · ${qa && qa.s})`);
      dire(!!qd && !!d && qd.v.trim() === d.v.trim(), `${W} Argent · Disponible comme sur Aujourd'hui (${qd && qd.v})`);
      dire(!!qd && !!d && qd.s.trim() === d.s.trim(), `${W} Argent · le même geste sous « — » (${qd && qd.s})`);
      const det = await o.pg.evaluate(() => [...document.querySelectorAll('[data-pm-ancien]')].map((e) => e.textContent));
      if (det.length) dire(det.length === 1 && /43/.test(det[0]) && /95/.test(det[0]), `${W} Porte-monnaie · l'ancien compte nommé, daté (${det[0]})`); else console.log('   (détail pas monté ici)');
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `${ko} rouge(s)` : 'tout est vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + String(e.message).slice(0, 200)); process.exit(2); });
