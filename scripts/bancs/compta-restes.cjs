// ═══════════════════════════════════════════════════════════════════════════
// BANC : COMPTA RESTES (24 déc. 2026, lot compta-restes) — Argent › Constats (argent qui attend, offres refusées) et Déclarer
// (ligne ACRE, pertes de l'année).   npm run build && node scripts/bancs/compta-restes.cjs   (SHOTS=dossier ; BANC_DIST ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Base de démonstration v4 INVENTÉE (`_base-demo-v4.cjs`, dépôt public) + : la publication d'Achats « argent qui attend »
// (`vrm_attente_vente`), SA réponse ACRE et SA date de début, deux sorties sans vente (une sans prix), une conversation à offre
// refusée. On juge la RÈGLE (data-* et nombres) :
//   R1 Constats : « l'argent qui attend » = la publication : au moins 120 € sur 3 articles (2 prix sur 3) ;
//   R2 Constats : la carte des offres refusées est lue (pas « en cours » au bout de 20 s) ;
//   R3 Déclarer : la ligne ACRE (dite, début 10 mars 2026 ⇒ jusqu'au 31 décembre 2026), téléphone ET ordinateur ;
//   R4 Déclarer (ordinateur) : les pertes de l'année (2 sorties sans vente, 1 sans prix ⇒ « au moins 45 € ») ;
//   R5 aucun débordement, aucune erreur d'app, ni « paire » ni « versement » ni NaN.
// Modes : 390 tactile et 1512, sombre et clair.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
// (1er janv.) La base inventée vit en décembre 2026 (ACRE « jusqu'au 31 décembre 2026 », pertes de 2026) : le banc et la page aussi.
const H = require('./_horloge.cjs')('2026-12-20T10:00:00+01:00');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'compta-restes-banc');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };
const UIDV = '3150000000';
const SORTIES = { 31: { motif: 'perdu', at: '2026-12-01T10:00:00Z', num: '31' }, 99: { motif: 'donne', at: '2026-11-15T10:00:00Z', num: '99' } };
const OPTIONS = { liberatoire: 'non', acre: 'avant', at: 1766000000000 };

function base() {
  const b = fabriquerDemo();
  Object.assign(b.main[0].data, { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_micro_options: OPTIONS, vrm_debut_activite: '2026-03-10',
    vrm_sorties_sans_vente: SORTIES, vinted_buyprice_by_num: { ...(b.main[0].data.vinted_buyprice_by_num || {}), 31: '45' } });
  b.rows.push({ id: `harvest_${UIDV}_conv_501`, data: { capturedAt: '2026-12-20T08:00:00Z', payload: { conversation: { opposite_user: { id: 77 }, transaction: { current_user_side: 'seller', item_id: 4401 },
    messages: [{ entity_type: 'offer_request_message', created_at_ts: '2026-12-01T10:00:00+01:00', entity: { user_id: 77, status: 30, price: { amount: '130.0', currency_code: 'EUR' } } }] } } } });
  return b;
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const a = document.querySelector('[data-argcd-attente]');
  const r = document.querySelector('[data-argan-carte="cd-refusees"]');
  const rn = r && r.querySelector('[data-argcd-refusees]');
  const acre = [...document.querySelectorAll('[data-arg-v4-acre], [data-urssaf-ligne="acre"]')].filter(vis);
  const pertes = document.querySelector('[data-pertes-sorties]');
  const txt = document.body.innerText;
  return {
    constats: !!document.querySelector('[data-argcd]'),
    attente: a ? { v: a.getAttribute('data-argcd-attente'), n: a.getAttribute('data-argcd-attente-n'), auMoins: a.getAttribute('data-argcd-au-moins'), t: a.textContent.trim() } : null,
    refusees: r ? { busy: r.getAttribute('aria-busy'), n: rn ? rn.getAttribute('data-argcd-refusees') : null, t: r.innerText.slice(0, 120) } : null,
    acre: acre.map((e) => ({ etat: e.getAttribute('data-arg-v4-acre') || e.getAttribute('data-acre-declarer'), t: e.textContent.trim().slice(0, 80) })),
    pertes: pertes ? { c: pertes.getAttribute('data-pertes-sorties'), n: pertes.getAttribute('data-pertes-n'), s: pertes.getAttribute('data-pertes-sans-prix'), t: pertes.innerText.slice(0, 160) } : null,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    interdits: (txt.match(/\bpaires?\b|\bversement|NaN|undefined|Infinity/gi) || []),
  };
});
const capEl = async (pg, sel, fichier) => { const l = pg.locator(sel).first(); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400); await l.screenshot({ path: fichier }).catch(() => {}); return true; };
const aller = async (pg, url, attente) => { await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(attente, null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(1500); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  { const nc = nav.newContext.bind(nav); nav.newContext = async (o) => { const c = await nc(o); await c.addInitScript(H.source); return c; }; }
  try {
    for (const [W, sombre] of [[390, true], [390, false], [1512, true], [1512, false]]) {
      const mode = `${W}-${sombre ? 'sombre' : 'clair'}`;
      if (process.env.MODES && !process.env.MODES.split(',').includes(mode)) continue;
      console.log(`── ${mode}`);
      const ls = { vrm_attente_vente: JSON.stringify({ v: 1, n: 3, cent: 12000, nPrix: 2, doute: false, seuil: 14, at: Date.now() }), vrm_micro_options: JSON.stringify(OPTIONS), vrm_debut_activite: JSON.stringify('2026-03-10'),
        vrm_sorties_sans_vente: JSON.stringify(SORTIES), vinted_regime: JSON.stringify('micro'), vinted_urssaf_freq: JSON.stringify('mensuel'),
        // Le relevé de Ventes tel que Ventes le publie (`vrm_stats_ventes`) : sans lui, Analyses et Constats disent « pas su ».
        vrm_stats_ventes: JSON.stringify({ v: 1, at: Date.now(), l: [
          ['Vinted', 'atelier_sneakers', '81001', Date.now() - 2 * 86400000, 120, 45, null, 'Nike Dunk Low inventée taille 42', '31', null],
          ['Vinted', 'atelier_sneakers', '81002', Date.now() - 5 * 86400000, 85, null, null, 'Adidas Samba inventée taille 40', '32', null],
          ['Vinted', 'atelier_sneakers', '81003', Date.now() - 9 * 86400000, 95, 40, null, 'Asics Gel-1130 inventée taille 43', '33', null],
        ] }) };
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b: base(), url: '/?tab=journee', ls });
      try {
        await P.pret(pg);
        // (27 déc., Julien : « beaucoup plus simple ») Les analyses sont derrière « Plus d'analyses » : le doigt l'ouvre d'abord.
        await aller(pg, '/?tab=compta', () => !!document.querySelector('[data-q4-plus="analyses"], [data-argcd-attente]'));
        // (l'écran rangé laisse place à l'écran vrai pendant le passage : le bouton se retouche tant que les constats ne sont pas là)
        for (let k = 0; k < 40 && !(await pg.$('[data-argcd-attente]')); k++) { const plusA = pg.locator('[data-q4-plus="analyses"][aria-expanded="false"]').filter({ visible: true }).first(); if (await plusA.count()) await plusA.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(500); }
        await pg.waitForFunction(() => { const r = document.querySelector('[data-argan-carte="cd-refusees"]'); return r && r.getAttribute('aria-busy') !== 'true'; }, null, { timeout: 20000 }).catch(() => {});
        let L = await lire(pg);
        if (process.env.DIAG) console.log(await pg.evaluate(() => ({ argan: (document.querySelector('[data-argan]') || {}).getAttribute ? document.querySelector('[data-argan]').getAttribute('data-argan') : null, garde: [...document.querySelectorAll('[data-garde-ecran], [data-garde-erreur], .vrm-garde')].map((e) => e.outerHTML.slice(0, 200)) })));
        dit(L.constats, 'R0 la section « Constats » est rendue', await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText.slice(0, 200)));
        dit(L.attente && L.attente.v === '120' && L.attente.n === '3' && L.attente.auMoins === '1', 'R1 l’argent qui attend : au moins 120 € sur 3 articles', L.attente);
        dit(L.refusees && L.refusees.busy !== 'true' && L.refusees.n != null, 'R2 la carte des offres refusées est lue', L.refusees);
        dit(L.sw <= L.cw + 1 && !L.interdits.length, 'R5 Argent : aucun débordement ni mot interdit', [L.sw, L.cw, L.interdits]);
        await capEl(pg, '[data-argan-carte="cd-attente"]', path.join(SHOTS, `cr-attente-${mode}.png`));
        await capEl(pg, '[data-argan-carte="cd-refusees"]', path.join(SHOTS, `cr-refusees-${mode}.png`));
        await capEl(pg, '[data-argan-carte="cd-lents"]', path.join(SHOTS, `cr-lents-${mode}.png`));
        await capEl(pg, '[data-argan-carte="cd-de-cote"]', path.join(SHOTS, `cr-decote-${mode}.png`));
        await capEl(pg, '[data-argcd]', path.join(SHOTS, `cr-constats-${mode}.png`));
        await aller(pg, '/?tab=argent_declarer', () => !!document.querySelector('[data-arg-v4-acre], [data-urssaf-ligne="acre"]'));
        L = await lire(pg);
        dit(L.acre.length >= 1 && L.acre.every((x) => x.etat === 'encours') && L.acre.some((x) => /31/.test(x.t) && /2026/.test(x.t)), 'R3 Déclarer : la ligne ACRE, jusqu’au 31 décembre 2026', L.acre);
        await pg.screenshot({ path: path.join(SHOTS, `cr-declarer-${mode}.png`) });
        if (W >= 600) {
          dit(L.pertes && L.pertes.c === '4500' && L.pertes.n === '2' && L.pertes.s === '1', 'R4 Déclarer : pertes de l’année, au moins 45 € (2 sorties, 1 sans prix)', L.pertes);
          await capEl(pg, '[data-urssaf-ligne="acre"]', path.join(SHOTS, `cr-acre-${mode}.png`));
          await capEl(pg, '[data-pertes-sorties]', path.join(SHOTS, `cr-pertes-${mode}.png`));
        } else await capEl(pg, '[data-arg-v4-dec-lignes]', path.join(SHOTS, `cr-acre-${mode}.png`));
        dit(L.sw <= L.cw + 1 && !L.interdits.length, 'R5 Déclarer : aucun débordement ni mot interdit', [L.sw, L.cw, L.interdits]);
        dit(!erreurs.length, 'R5 aucune erreur d’app', erreurs.slice(0, 3));
      } catch (e) { dit(false, 'le mode a pu s’exécuter', String(e && e.message).split('\n')[0]); }
      await ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} compta-restes : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
