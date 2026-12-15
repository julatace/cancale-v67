// (15 déc., dates-argent) Captures d'Argent, Combien je déclare (et sa feuille « ? »), Ventes (une fiche) et Aujourd'hui,
// sur la base de démonstration v4 (INVENTÉE), à 390 et 1512 px, en clair et en sombre — pour REGARDER les mots
// « Argent reçu », « en attente », « Vendue le » (CLAUDE.md §6 : regarder la capture fait partie du test).
//   SHOTS=dossier TAILLES=390,1512 THEMES=clair,sombre node scripts/bancs/_argent-recu-captures.cjs
// Écrit aussi le texte de chaque écran (`.txt`) et dit s'il y lit « versement » / « versé ».
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'argent-recu');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = { journee: '/?tab=journee', argent: '/?tab=argent', declarer: '/?tab=argent_declarer', ventes: '/?tab=ventes' };
const MOT = /(?<!\p{L})vers(?:é|ée|ées|és|ement|ements)(?!\p{L})/iu;
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const fautes = [];
  for (const theme of liste('THEMES', 'clair,sombre')) for (const t of liste('TAILLES', '390,1512')) {
    const W = Number(t) < 600 ? 390 : 1512;
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: fabriquerDemo(), url: '/?tab=journee' });
    await pg.waitForTimeout(8000);
    const lire = async (nom) => {
      const txt = await pg.evaluate(() => document.body.innerText.replace(/versement libératoire/gi, ''));
      fs.writeFileSync(path.join(SHOTS, `${nom}-${W}-${theme}.txt`), txt);
      const m = txt.split('\n').filter((l) => MOT.test(l));
      if (m.length) fautes.push(`${nom}-${W}-${theme} : ${m.slice(0, 3).join(' | ')}`);
    };
    for (const [nom, url] of Object.entries(ECRANS)) {
      if (process.env.ECRANS && !process.env.ECRANS.split(',').includes(nom)) continue;
      await pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
      await pg.screenshot({ path: path.join(SHOTS, `${nom}-${W}-${theme}.png`), fullPage: W < 600 });
      await lire(nom);
      if (nom === 'argent') {
        // « Combien je déclare ? » : la question, puis son « ? » (la feuille « Comment c'est calculé »).
        const q = await pg.$('[data-arg-question="declare"], [data-arg-question-titre="declare"]');
        if (q) { await q.click().catch(() => {}); await pg.waitForTimeout(2500); }
        await pg.screenshot({ path: path.join(SHOTS, `combien-declare-${W}-${theme}.png`), fullPage: W < 600 });
        await lire('combien-declare');
        const aide = await pg.$('[data-arg-aide-recu]');
        if (aide) { await aide.click().catch(() => {}); await pg.waitForTimeout(2000); await pg.screenshot({ path: path.join(SHOTS, `pourquoi-declare-${W}-${theme}.png`) }); await lire('pourquoi-declare');
          const vu = await pg.$('[data-arg-pourquoi-mois]'); if (!vu) fautes.push(`pourquoi-declare-${W}-${theme} : phrase absente`);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(800); }
        else fautes.push(`combien-declare-${W}-${theme} : « ? » introuvable`);
      }
      if (nom === 'ventes') {
        const v = await pg.$('[data-vente-id], [data-vente], .n-vente-ligne, [data-v4-vente]');
        if (v) { await v.click().catch(() => {}); await pg.waitForTimeout(3000); await pg.screenshot({ path: path.join(SHOTS, `vente-fiche-${W}-${theme}.png`), fullPage: W < 600 }); await lire('vente-fiche'); }
        else fautes.push(`vente-fiche-${W}-${theme} : aucune vente à ouvrir`);
      }
    }
    await ctx.close();
  }
  await nav.close(); P.srv.close();
  console.log('captures : ' + SHOTS);
  console.log(fautes.length ? 'À regarder :\n' + fautes.join('\n') : 'Aucun « versement » lu dans les écrans.');
  process.exit(0);
})();
