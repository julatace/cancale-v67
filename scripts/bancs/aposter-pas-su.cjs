process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  « À ENVOYER » : RIEN LU NE VAUT PAS RIEN (21 déc., lot aposter-pas-su)
//  Mesuré : la base refusait toutes les lignes de ventes ⇒ Colis publiait « 0 à envoyer » (`vrm_colis_aposter`) et l'onglet
//  Vinted écrivait « 0 ». Réglage « comme Julien » (_comme-julien.cjs : trois comptes), vrai `dist/`, 390 tactile et 1512.
//    A1 la base refuse TOUTES les lignes de commandes (`harvest_*_orders_*`, lues ensemble) et de transactions : la publication ne porte aucun nombre (`total` et `vinted` à null,
//       ou rien publié) — jamais 0 ;
//    A2 … Aujourd'hui ne dit pas « 0 » à envoyer : sa case « À envoyer » (si elle est là) dit « — » ;
//    A3 … l'onglet Vinted : la case Ventes dit « — » (`data-esc-etat="passu"`) ;
//    B1 la base refuse les ventes d'UN compte : la publication garde le total connu et NOMME le compte manquant (`vintedManque`) ;
//    B2 … l'onglet Vinted : la case Ventes porte « au moins » (`data-esc-au-moins`) et le nom du compte ;
//    B3 tout lu : aucune marque « au moins » (le contrôle peut échouer dans les deux sens).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const DELAI = Number(process.env.DELAI || 25);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d).slice(0, 600) : ''}`); };
const cap = async (pg, nom) => { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
const REFUSE_UN = J.COMPTES[1];
// La base « comme Julien » ne porte la liste des ventes que du 1er compte : les deux autres n'ont JAMAIS été lus (la règle dit
// alors « au moins », à raison). Ici chaque compte a sa liste, lue (vide pour les deux autres) — « tout lu » existe vraiment.
function baseLue() {
  const b = J.base();
  const r0 = b.rows.find((r) => r.id === `harvest_${J.COMPTES[0].uid}_orders_sold`);
  for (const c of J.COMPTES.slice(1)) {
    const id = `harvest_${c.uid}_orders_sold`;
    if (r0 && !b.rows.some((r) => r.id === id)) b.rows.push({ ...r0, id, data: { ...r0.data, nItems: 0, payload: { ...r0.data.payload, my_orders: [] } } });
  }
  return b;
}

// `refus` : (uid) => vrai si les ventes de ce compte sont refusées par la base (503).
async function refuser(pg, refus) {
  await pg.route(/\/rest\/v1\/app_data/, (route) => {
    const req = route.request(), u = decodeURIComponent(req.url());
    if (req.method() === 'GET') {
      const ids = [...u.matchAll(/harvest_(\d+)_(?:orders_|txn_)/g)].map((m) => m[1]);
      if (ids.length && ids.some(refus)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"indisponible"}' });
    }
    return route.fallback();
  });
}
const lirePub = (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); } catch (_) { return null; } });
async function attendrePub(pg, ok) {
  const t0 = Date.now(); let p = null;
  while (Date.now() - t0 < DELAI * 1000) { p = await lirePub(pg).catch(() => null); if (ok(p)) break; await pg.waitForTimeout(500); }
  return p;
}
const caseVentes = (pg) => pg.evaluate(() => { const t = document.querySelector('[data-espace-site-rubrique="ventes"]'); return t ? { etat: t.getAttribute('data-esc-etat'), n: t.getAttribute('data-esc-n'), auMoins: t.getAttribute('data-esc-au-moins'), aria: t.getAttribute('aria-label') || '' } : null; });
async function ongletVinted(pg) {
  await pg.goto(`${URL()}/?tab=espace_vinted`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(pg);
  let c = null; const t0 = Date.now();
  while (Date.now() - t0 < 10000) { c = await caseVentes(pg).catch(() => null); if (c && c.etat !== 'lecture') break; await pg.waitForTimeout(400); }
  return c;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      // ── A : tout refusé ──
      {
        const o = await J.ouvrir(P, nav, { W, b: baseLue() });
        await refuser(o.pg, () => true);
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const pub = await attendrePub(o.pg, (p) => !!p);
        await o.pg.waitForTimeout(1500);
        const p2 = await lirePub(o.pg);
        dire(!p2 || (p2.total === null && p2.vinted === null), `${v} · A1 ventes toutes refusées : aucun nombre publié (jamais 0)`, p2 && { total: p2.total, vinted: p2.vinted, manque: p2.vintedManque, ebay: p2.ebay });
        const aujourdhui = await o.pg.evaluate(() => {
          const c = document.querySelector('[data-carte-chiffre="aposter"]');
          return { carte: c ? (c.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) : null, zero: /(^|\s)0\s*(colis\s+)?à envoyer/i.test(document.body.innerText) };
        });
        dire(!aujourdhui.zero && (aujourdhui.carte == null || !/(^|\s)0(\s|$)/.test(aujourdhui.carte)), `${v} · A2 Aujourd'hui ne dit pas « 0 à envoyer »`, aujourdhui);
        await cap(o.pg, `${W}-sombre-tout-refuse-aujourdhui`);
        const c = await ongletVinted(o.pg);
        dire(!!c && c.etat === 'passu', `${v} · A3 onglet Vinted : la case Ventes dit « — »`, c);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-tout-refuse-vinted`);
        void pub;
        await o.ctx.close().catch(() => {});
      }
      // ── B : un compte refusé ──
      {
        const o = await J.ouvrir(P, nav, { W, b: baseLue() });
        await refuser(o.pg, (u) => u === REFUSE_UN.uid);
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const pub = await attendrePub(o.pg, (p) => !!p && Array.isArray(p.vintedManque) && p.vintedManque.length > 0);
        const m = pub && Array.isArray(pub.vintedManque) ? pub.vintedManque : [];
        dire(!!pub && Number.isFinite(pub.total) && Number.isFinite(pub.vinted) && m.length === 1 && m[0].uid === REFUSE_UN.uid && m[0].nom === REFUSE_UN.login,
          `${v} · B1 un compte refusé : le total connu, le compte manquant nommé`, pub && { total: pub.total, vinted: pub.vinted, manque: m });
        const c = await ongletVinted(o.pg);
        dire(!!c && c.etat === 'lu' && c.auMoins === '1' && c.aria.includes(REFUSE_UN.login), `${v} · B2 onglet Vinted : « au moins » et le nom du compte sur la case Ventes`, c);
        const coupe = await o.pg.evaluate(() => { const i = document.querySelector('[data-espace-site-rubrique="ventes"] .vrm-esc-info'); return i ? { texte: i.textContent, coupe: i.scrollWidth > i.clientWidth + 1 || i.scrollHeight > i.clientHeight + 1 } : null; });
        dire(!!coupe && !coupe.coupe && coupe.texte.includes(REFUSE_UN.login), `${v} · B2 le nom du compte manquant se lit en entier sur la case (rien de coupé)`, coupe);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-un-refuse-vinted`);
        await o.ctx.close().catch(() => {});
      }
      // ── B3 : tout lu ──
      {
        const o = await J.ouvrir(P, nav, { W, b: baseLue() });
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const pub = await attendrePub(o.pg, (p) => !!p && Number.isFinite(p.total));
        const c = await ongletVinted(o.pg);
        dire(!!pub && Number.isFinite(pub.total) && !(Array.isArray(pub.vintedManque) && pub.vintedManque.length) && !!c && c.etat === 'lu' && !c.auMoins,
          `${v} · B3 tout lu : le nombre, sans « au moins »`, { total: pub && pub.total, manque: pub && pub.vintedManque, c });
        await o.ctx.close().catch(() => {});
      }
    }
  } catch (e) { ko++; console.log('❌ exception', String((e && e.stack) || e).slice(0, 600)); }
  await nav.close().catch(() => {});
  P.srv.close();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ aposter-pas-su : tout est vert');
  process.exit(ko ? 1 : 0);
})();
