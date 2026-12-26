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
//    A3 … l'espace Vinted, onglet Ventes : « À envoyer » ne porte aucun nombre (`data-vq-envoyer-n` vide), jamais « 0 » ;
//    B1 la base refuse les ventes d'UN compte : la publication garde le total connu et NOMME le compte manquant (`vintedManque`) ;
//    B2 … l'espace Vinted, onglet Ventes : la liste « À envoyer » dit « au moins » (`data-vn-au-moins`) et NOMME le compte pas lu ;
//  ⚠️ (24 déc., Julien : « quand je clique sur l'onglet Vinted, ça me met les 11 articles, Vinted, compte, extension… Ça, tu dégages »)
//  La page de l'onglet Vinted (ses cases) est retirée : A3 et B2 jugent la MÊME intention (« rien lu » n'est pas « 0 », un total
//  partiel se dit « au moins » et nomme le compte) là où le nombre vit désormais : l'onglet Ventes de l'espace Vinted.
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
let dernierDelaiPub = null;   // (24 déc.) le temps MESURÉ jusqu'à la publication lisible (ms), null = pas arrivée dans DELAI
async function attendrePub(pg, ok) {
  const t0 = Date.now(); let p = null; dernierDelaiPub = null;
  while (Date.now() - t0 < DELAI * 1000) { p = await lirePub(pg).catch(() => null); if (ok(p)) { dernierDelaiPub = Date.now() - t0; break; } await pg.waitForTimeout(500); }
  return p;
}
const caseVentes = (pg) => pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
  const seg = [...document.querySelectorAll('[data-vq-sous="envoyer"]')].find(vis) || null; const l = [...document.querySelectorAll('[data-vn-liste="envoyer"]')].find(vis) || null;
  // « au moins » et le compte nommé : sur l'en-tête de la liste « À envoyer » (téléphone v4 : la section `data-vn-v4-section`), ou sur la liste
  const am = [...document.querySelectorAll('[data-vn-au-moins]')].find(vis) || null;
  const tete = am ? (am.textContent || '') : l ? ((l.querySelector('.n-groupe-titre, .n-groupe-tete, h2, h3') || l).textContent || '') : '';
  // tous les nombres « à envoyer » montrés (segment, en-tête de section, liste) : aucun ne doit valoir « 0 » quand rien n'est lu
  const nombres = [...document.querySelectorAll('[data-vq-envoyer-n], [data-vn-affiche]')].filter(vis).map((x) => x.getAttribute('data-vq-envoyer-n') ?? x.getAttribute('data-vn-affiche'));
  const corps = (document.querySelector('.vrm-main') || document.body).innerText || '';
  return { seg: seg ? { n: seg.getAttribute('data-vq-envoyer-n'), texte: (seg.textContent || '').trim() } : null, nombres, zeroDit: /(À envoyer|à envoyer)\s*·?\s*0(\D|$)|(^|\D)0\s+à envoyer/.test(corps),
    auMoins: am ? am.getAttribute('data-vn-au-moins') : null, manque: am ? am.getAttribute('data-vn-manque') : null, auMoinsTexte: /au moins/i.test(corps),
    tete: tete.replace(/\s+/g, ' ').trim().slice(0, 160), espace: (document.querySelector('[data-n-onglets]') || document.querySelector('[data-rail-natif]') || { getAttribute: () => '' }).getAttribute(document.querySelector('[data-n-onglets]') ? 'data-barre-espace' : 'data-lat-espace'),
    ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') }; });
// L'espace Vinted, onglet Ventes : toucher Vinted (barre du bas, colonne), puis Ventes.
async function ongletVinted(pg) {
  await pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(pg); await pg.waitForTimeout(1500);
  const tel = !!(await pg.$('[data-n-onglets] [data-n-onglet="vinted"]'));
  await pg.click(tel ? '[data-n-onglets] [data-n-onglet="vinted"]' : '[data-rail-natif] [data-n1-site="vinted"]').catch(() => {}); await pg.waitForTimeout(2000);
  await pg.click(tel ? '[data-n-onglets] [data-n-onglet="ventes"]' : '[data-rail-natif] [data-espace-onglet="ventes"]').catch(() => {});
  let c = null; const t0 = Date.now();
  while (Date.now() - t0 < 15000) { c = await caseVentes(pg).catch(() => null); if (c && c.ecran === 'ventes' && (c.seg || c.tete || c.nombres.length)) break; await pg.waitForTimeout(400); }
  await pg.waitForTimeout(1500);
  return await caseVentes(pg).catch(() => c);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      // ── A : tout refusé ──
      if (!process.env.SCENARIOS || process.env.SCENARIOS.split(',').includes('A')) {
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
        dire(!!c && c.espace === 'vinted' && c.ecran === 'ventes' && !c.nombres.includes('0') && !c.zeroDit && (!c.seg || c.seg.n === ''), `${v} · A3 espace Vinted · Ventes : « À envoyer » sans nombre (jamais 0)`, c);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-tout-refuse-vinted`);
        void pub;
        await o.ctx.close().catch(() => {});
      }
      // ── B : un compte refusé ──
      if (!process.env.SCENARIOS || process.env.SCENARIOS.split(',').includes('B')) {
        const o = await J.ouvrir(P, nav, { W, b: baseLue() });
        await refuser(o.pg, (u) => u === REFUSE_UN.uid);
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const pub = await attendrePub(o.pg, (p) => !!p && Array.isArray(p.vintedManque) && p.vintedManque.length > 0);
        const m = pub && Array.isArray(pub.vintedManque) ? pub.vintedManque : [];
        dire(!!pub && Number.isFinite(pub.total) && Number.isFinite(pub.vinted) && m.length === 1 && m[0].uid === REFUSE_UN.uid && m[0].nom === REFUSE_UN.login,
          `${v} · B1 un compte refusé : le total connu, le compte manquant nommé`, pub && { total: pub.total, vinted: pub.vinted, manque: m });
        const c = await ongletVinted(o.pg);
        if (process.env.DEBUG_B2) console.log(JSON.stringify(await o.pg.evaluate(() => { const l = document.querySelector('[data-vn-liste="envoyer"]'); let p = null; try { p = JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); } catch (_) {}
          return { attrs: l ? Object.fromEntries([...l.attributes].filter((a) => a.name.startsWith('data-')).map((a) => [a.name, a.value])) : null, pub: p && { total: p.total, vinted: p.vinted, manque: p.vintedManque, at: p.at } }; })));
        // Au téléphone la liste « À envoyer » NOMME le compte ; à l'ordinateur l'écran Ventes dit « au moins » et « Pas encore lu » (sa règle d'avant).
        dire(!!c && c.espace === 'vinted' && (W < 600 ? (c.auMoins === '1' && String(c.manque || '').split(',').includes(REFUSE_UN.login) && c.tete.includes(REFUSE_UN.login)) : c.auMoinsTexte), `${v} · B2 espace Vinted · Ventes : « au moins »${W < 600 ? ' et le nom du compte pas lu, lisible' : ''}`, c);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-un-refuse-vinted`);
        await o.ctx.close().catch(() => {});
      }
      // ── B3 : tout lu ──
      if (!process.env.SCENARIOS || process.env.SCENARIOS.split(',').includes('B3')) {
        const o = await J.ouvrir(P, nav, { W, b: baseLue() });
        // MESURE (pas de délai allongé) : chaque écriture de `vrm_colis_aposter` est notée avec son heure et l'écran montré.
        await o.pg.addInitScript(() => { const T0 = performance.now(); window.__pubs = []; const s = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) { if (String(k).endsWith('vrm_colis_aposter')) { let t = null; try { t = JSON.parse(v).total; } catch (_) {} window.__pubs.push({ ms: Math.round(performance.now() - T0), total: t, ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran') }); } return s.apply(this, arguments); }; });
        await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const pubAujourdhui = await attendrePub(o.pg, (p) => !!p && Number.isFinite(p.total));
        const delaiAujourdhui = dernierDelaiPub;
        const c = await ongletVinted(o.pg);
        // La publication appartient à l'écran qui compte les colis (Ventes) : relue APRÈS son passage.
        const pub = Number.isFinite(pubAujourdhui && pubAujourdhui.total) ? pubAujourdhui : await attendrePub(o.pg, (p) => !!p && Number.isFinite(p.total));
        const pubs = await o.pg.evaluate(() => window.__pubs || []);
        console.log(`   (mesure ${v} · B3) publication lisible sur Aujourd'hui après ${delaiAujourdhui == null ? '> ' + DELAI * 1000 : delaiAujourdhui} ms (après « prêt ») ; écritures vues pendant la page : ${JSON.stringify(pubs)}`);
        dire(!!pub && Number.isFinite(pub.total) && !(Array.isArray(pub.vintedManque) && pub.vintedManque.length) && !!c && c.nombres.some((x) => /^\d+$/.test(String(x))) && !c.auMoins,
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
