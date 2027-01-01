// (31 déc., stats-simples) « TOUS TES COMPTES — EN UN COUP D'ŒIL » EN TÊTE DE STATISTIQUES (APP), AU VRAI APPUI.
//  Julien : « des statistiques simples : la valeur du stock que j'ai retiré, combien ça a coûté, combien d'argent arrive » ;
//  « bien mettre en avant que VRM fait les statistiques de tous les comptes, c'est bien global ».
//  La base INVENTÉE de graphes.cjs (rien de réel) + des publications inventées (achats avec leur étape, colis à retirer, stock en vente)
//  posées avant le premier rendu ; le vrai build, 390 (doigt) et 1512 (souris), sombre et clair :
//   · le bloc est AVANT les tuiles Vendu / Bénéfice, titre « Tous tes comptes », N comptes (les comptes de vinted_accounts) ;
//   · chaque tuile = `coupDoeil` (src/coupDoeil.js) sur ce que la page a VRAIMENT lu (localStorage relu au moment du contrôle) ;
//   · toucher une tuile ⇒ la part de CHAQUE compte, et la somme des parts = la tuile ; un second appui referme ;
//   · grille 2 colonnes au téléphone, 3–4 à l'ordinateur, cibles ≥ 44 px ; « — » jamais « 0 € » quand rien n'est lu.
//  npm run build && node scripts/bancs/coup-doeil-app.cjs   (BANC_DIST, VUES=390:sombre,390:clair,1512:sombre,1512:clair, SHOTS=<dossier>)
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const G = fs.readFileSync(path.join(__dirname, 'graphes.cjs'), 'utf8');
const base = new Function('fabriquer', G.slice(G.indexOf('function base(neuf)'), G.indexOf('const lire = (pg)')) + '\nreturn base;')(fabriquer);
const R = path.join(__dirname, '..', '..');
const M = (() => { const o = require(path.join(R, 'node_modules', 'esbuild')).buildSync({ entryPoints: [path.join(R, 'src/coupDoeil.js')], bundle: true, write: false, format: 'cjs', platform: 'node' }).outputFiles[0].text, m = { exports: {} }; new Function('module', 'exports', 'require', o)(m, m.exports, require); return m.exports; })();
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); };
const J = 864e5;
function publications() {
  const now = Date.now(), A = (j, c, cent, et, n = 1) => [now - j * J, 'vinted', c, cent, 'EUR', '', 0, 0, 0, et, n];
  return {
    vrm_achats_stats: JSON.stringify({ v: 1, depuis: 0, at: now, L: [A(1, 'vendeur_1', 4500, 'a'), A(2, 'vendeur_1', null, 'a'), A(3, 'vendeur_2', 12000, 'a', 4), A(2, 'vendeur_2', 3800, 'r'), A(1, 'vendeur_3', null, 'r'), A(4, 'vendeur_1', 2600, 'p'), A(5, 'vendeur_3', 5400, 'a'), [now - 3 * J, 'leboncoin', 'lbc_paris', 1800, 'EUR', '', 0, 0, 0, '', 1]] }),
    vrm_colis_retirer: JSON.stringify({ v: 1, total: 3, at: now }),
    vrm_stats_stock: JSON.stringify({ v: 1, dort: { n: 0 }, parCatalogue: {}, enVente: { n: 46, prix: 0, nPrix: 0, cout: 0, nCout: 0, parCompte: { vendeur_1: [24, 186000, 24, 61000, 19], vendeur_2: [17, 121500, 17, 52000, 17], vendeur_3: [5, 30000, 5, 9000, 5] } }, at: now }),
  };
}
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const v of (process.env.VUES || '390:sombre,1512:sombre,390:clair,1512:clair').split(',')) {
      const [w, th] = v.split(':'), W = Number(w), tel = W < 600, sombre = th !== 'clair', nom = `${W}-${sombre ? 'sombre' : 'clair'}`; console.log('── ' + nom);
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b: base(false), url: '/?tab=dashboard', ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '0', vrm_gx_periode: 'tout' /* (1er janv.) jamais « cette année » : des achats d'il y a deux jours y sont l'an dernier */, ...publications() } });
      try {
        await P.pret(pg);
        await pg.waitForSelector('[data-cg] [data-cg-tuile]', { timeout: 60000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const appui = async (sel) => {
          const q = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); return true; }, sel);
          if (!q) return false; await pg.waitForTimeout(120);
          const r = await pg.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
          if (tel) await pg.touchscreen.tap(r[0], r[1]); else await pg.mouse.click(r[0], r[1]);
          return true;
        };
        const lu = () => pg.evaluate(() => {
          const s = document.querySelector('[data-cg]'); if (!s) return null;
          const T = [...s.querySelectorAll('[data-cg-tuile]')].map((e) => { const b = e.getBoundingClientRect(); return { k: e.getAttribute('data-cg-tuile'), etat: e.getAttribute('data-cg-etat'), c: e.getAttribute('data-cg-c'), n: e.getAttribute('data-cg-n'), am: e.getAttribute('data-cg-au-moins'), km: [e.getAttribute('data-cg-k'), e.getAttribute('data-cg-m')], t: e.innerText.replace(/\s+/g, ' '), w: b.width, h: b.height, x: Math.round(b.left) }; });
          const vit = document.querySelector('.vrm-stats-vitrine');
          const avant = vit ? !!(s.compareDocumentPosition(vit) & Node.DOCUMENT_POSITION_FOLLOWING) : null;
          const d = s.querySelector('[data-cg-detail]'), L = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
          return { T, avant, titre: s.querySelector('h2').textContent, de: Number(s.getAttribute('data-cg-de')), a: Number(s.getAttribute('data-cg-a')), comptes: Number(s.querySelector('[data-cg-comptes]').getAttribute('data-cg-comptes')), texte: s.innerText.replace(/\s+/g, ' '),
            det: d ? { k: d.getAttribute('data-cg-detail'), parts: [...d.querySelectorAll('[data-cg-part]')].map((p) => ({ k: p.getAttribute('data-cg-part'), c: p.getAttribute('data-cg-part-c'), n: Number(p.getAttribute('data-cg-part-n')) })) } : null,
            ls: { achats: L('vrm_achats_stats'), retirer: L('vrm_colis_retirer'), stock: L('vrm_stats_stock'), comptes: L('vinted_accounts') } };
        });
        let x = await lu();
        dit(!!x, `${nom} : le bloc « Tous tes comptes » est monté`); if (!x) continue;
        dit(x.titre === 'Tous tes comptes', `${nom} : titre « Tous tes comptes »`, x.titre);
        dit(x.avant !== false, `${nom} : le bloc est AVANT les tuiles Vendu / Bénéfice`, x.avant);
        const col = new Set(x.T.map((q) => q.x)).size;
        dit(x.T.length === 6 && x.T.every((q) => q.w >= 44 && q.h >= 44), `${nom} : six tuiles, cibles ≥ 44 px`, x.T.map((q) => [q.k, Math.round(q.w), Math.round(q.h)]));
        dit(tel ? col === 2 : col >= 3 && col <= 4, `${nom} : ${col} colonnes (${tel ? '2 au téléphone' : '3–4 à l’ordinateur'})`);
        // LA RÈGLE, sur ce que la page a lu (aVenir vient de la coque : jugé par sa somme seulement)
        const comptes = (Array.isArray(x.ls.comptes) ? x.ls.comptes : []).filter((a) => a && a.vinted_user_id != null).map((a) => ({ uid: String(a.vinted_user_id), login: String(a.login || a.vinted_user_id), site: 'vinted' }));
        const att = M.coupDoeil({ achats: x.ls.achats, retirer: x.ls.retirer, aVenir: null, stock: x.ls.stock && x.ls.stock.dort ? x.ls.stock : null, de: x.de, a: x.a, comptes });
        for (const t of att.tuiles.filter((q) => q.cle !== 'aVenir')) {
          const r = x.T.find((q) => q.k === t.cle) || {}, val = M.valeurTuile(t);
          dit(r.etat === t.etat && r.c === (val ? String(val.c) : '') && r.n === (t.n == null ? '' : String(t.n)) && r.am === (val && val.auMoins ? '1' : '0'), `${nom} : « ${t.cle} » = la règle (${r.etat} · ${r.c || '—'} · n ${r.n}${r.am === '1' ? ' · au moins' : ''})`, [r, { etat: t.etat, c: t.c, n: t.n }]);
          if (r.etat === 'passu' || r.c === '') dit(/—/.test(r.t) && !/0,00\s*€/.test(r.t), `${nom} : « ${t.cle} » pas su ⇒ « — », jamais 0 €`, r.t);
        }
        dit(x.comptes === comptes.length && comptes.length > 0 && new RegExp(`${comptes.length} comptes? Vinted`).test(x.texte), `${nom} : ${x.comptes} comptes Vinted comptés (vinted_accounts)`, [x.comptes, comptes.length]);
        const rec = x.T.find((q) => q.k === 'recupere');
        dit(rec && rec.am === '1' && /avec prix/.test(rec.t), `${nom} : récupéré avec un prix manquant ⇒ « au moins » + « k/m avec prix »`, rec);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `stats-simples-app-${nom}.png`), animations: 'disabled', timeout: 120000 });
        for (const k of ['recupere', 'stock', 'achats']) {
          await appui(`[data-cg-tuile="${k}"]`); await pg.waitForTimeout(400); const y = await lu();
          const t = y.T.find((q) => q.k === k) || {}, sc = y.det ? y.det.parts.reduce((s, p) => s + (Number(p.c) || 0), 0) : -1, sn = y.det ? y.det.parts.reduce((s, p) => s + p.n, 0) : -1;
          dit(y.det && y.det.k === k && y.det.parts.length >= 2 && sc === Number(t.c) && sn === Number(t.n), `${nom} : « ${k} » touchée ⇒ la part de chaque compte (Σ ${sc} = ${t.c}, Σ ${sn} = ${t.n})`, y.det);
          if (k === 'recupere' && SHOTS) { await pg.evaluate(() => { const e = document.querySelector('[data-cg]'); if (e) e.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOTS, `stats-simples-app-${nom}-detail.png`), animations: 'disabled', timeout: 120000 }); }
        }
        await appui('[data-cg-tuile="achats"]'); await pg.waitForTimeout(300); x = await lu();
        dit(!x.det, `${nom} : un second appui referme`);
        dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.slice(0, 3));
      } finally { await ctx.close(); }
    }
  } catch (e) { ko++; console.log('  ❌ ' + e.stack); }
  await nav.close(); P.srv.close();
  console.log(ko ? `\n❌ coup-doeil-app : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ coup-doeil-app : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
