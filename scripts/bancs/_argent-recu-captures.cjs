// (15 déc., dates-argent) Captures d'Argent, Combien je déclare (et sa feuille « ? »), Ventes (une fiche) et Aujourd'hui,
// sur la base de démonstration v4 (INVENTÉE), à 390 et 1512 px, en clair et en sombre — pour REGARDER les mots
// « Argent reçu », « en attente », « Vendue le » (CLAUDE.md §6 : regarder la capture fait partie du test).
//   SHOTS=dossier TAILLES=390,1512 THEMES=clair,sombre node scripts/bancs/_argent-recu-captures.cjs
// Écrit aussi le texte de chaque écran (`.txt`) et dit s'il y lit « versement » / « versé ».
'use strict';
// L'app telle qu'elle est livrée (v4), pas le DOM d'échafaudage des vieux bancs (_garde-reseau.cjs).
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'argent-recu');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = { journee: '/?tab=journee', argent: '/?tab=argent', declarer: '/?tab=argent', ventes: '/?tab=ventes' };
// `BANC_URL` (un serveur de développement, quand la compilation ne tient pas en mémoire) : servi par lui, attentes plus longues.
const BASE = process.env.BANC_URL || '';
const LENT = BASE ? 3 : 1;
const MOT = /(?<!\p{L})vers(?:é|ée|ées|és|ement|ements)(?!\p{L})/iu;
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const fautes = [];
  for (const theme of liste('THEMES', 'clair,sombre')) for (const t of liste('TAILLES', '390,1512')) {
    const W = Number(t) < 600 ? 390 : 1512;
    // Une page NEUVE par écran : un onglet qui plante (mémoire) ne coûte que cet écran, dit dans « À regarder ».
    for (const [nom, url] of Object.entries(ECRANS)) {
      if (process.env.ECRANS && !process.env.ECRANS.split(',').includes(nom)) continue;
      let ctx = null;
      try {
        const o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: fabriquerDemo(), url });
        ctx = o.ctx; const pg = o.pg;
        await pg.waitForTimeout(8000 * LENT);
        const lire = async (n) => {
          const txt = await pg.evaluate(() => document.body.innerText.replace(/versement libératoire/gi, ''));
          fs.writeFileSync(path.join(SHOTS, `${n}-${W}-${theme}.txt`), txt);
          const m = txt.split('\n').filter((l) => MOT.test(l));
          if (m.length) fautes.push(`${n}-${W}-${theme} : ${m.slice(0, 3).join(' | ')}`);
        };
        if (nom === 'declarer') {   // la pilule « Déclarer » de la tête d'Argent
          const d = await pg.$('[data-section="declarer"], [data-arg-pilule="declarer"]') || await pg.getByRole('button', { name: /^Déclarer$/ }).first().elementHandle().catch(() => null);
          if (d) { await d.click().catch(() => {}); await pg.waitForTimeout(4000 * LENT); } else fautes.push(`declarer-${W}-${theme} : pilule introuvable`);
        }
        await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${theme}.png`), fullPage: W < 600 });
        await lire(nom);
        if (nom === 'argent') {
          // « Combien je déclare ? » : la question, puis son « ? » (la feuille « Comment c'est calculé »).
          // v4 : les questions vivent dans la feuille « ⋯ » (le rond `data-arg-v4-plus` à l'ordinateur, `vrm:v4-plus` au téléphone).
          const plus = await pg.$('[data-arg-v4-plus]');
          if (plus) await plus.click().catch(() => {});
          else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'argent' } })));
          await pg.waitForTimeout(1500 * LENT);
          const q = await pg.$('[data-arg-q="declare"]');
          if (q) { await q.click().catch(() => {}); await pg.waitForTimeout(2500 * LENT); }
          await pg.screenshot({ path: path.join(SHOTS, `combien-declare-${W}-${theme}.png`), fullPage: W < 600 });
          await lire('combien-declare');
          const aide = await pg.$('[data-arg-aide-recu]');
          if (aide) { await aide.click().catch(() => {}); await pg.waitForTimeout(2000 * LENT); await pg.screenshot({ path: path.join(SHOTS, `pourquoi-declare-${W}-${theme}.png`) }); await lire('pourquoi-declare');
            const vu = await pg.$('[data-arg-pourquoi-mois]'); if (!vu) fautes.push(`pourquoi-declare-${W}-${theme} : phrase absente`); }
          else fautes.push(`combien-declare-${W}-${theme} : « ? » introuvable`);
        }
        if (nom === 'ventes') {
          const v = await pg.$('[data-vn-rang]');
          if (v) { await v.click().catch(() => {}); await pg.waitForTimeout(3000 * LENT); await pg.screenshot({ path: path.join(SHOTS, `vente-fiche-${W}-${theme}.png`), fullPage: W < 600 }); await lire('vente-fiche'); }
          else fautes.push(`vente-fiche-${W}-${theme} : aucune vente à ouvrir`);
        }
      } catch (e) { fautes.push(`${nom}-${W}-${theme} : pas capturé (${String(e.message || e).split('\n')[0]})`); }
      if (ctx) await ctx.close().catch(() => {});
    }
  }
  await nav.close(); P.srv.close();
  console.log('captures : ' + SHOTS);
  console.log(fautes.length ? 'À regarder :\n' + fautes.join('\n') : 'Aucun « versement » lu dans les écrans.');
  process.exit(0);
})();
