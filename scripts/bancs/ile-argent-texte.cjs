require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  L'ÎLE DE L'ARGENT : AUCUN TEXTE SOUS LES PHOTOS (4 déc., style-ile) — demandé par Julien : surveiller exactement ce
//  défaut (« vendu mercredi 2 décembre · 1 vente » passait SOUS la pile de photos des ventes, à 375 px).
//  L'app RENDUE (dist/), la base INVENTÉE de design-passe (aucune donnée réelle : le dépôt est public).
//  Il juge, à 320, 375 et 390 px, clair et sombre (boîtes rendues, jamais un libellé) :
//    T1 l'île est rendue, avec sa pile de photos (sinon le contrôle ne jugerait rien) ;
//    T2 aucun morceau de texte de l'île (chaque ligne de chaque nœud texte, mesurée par Range) ne touche la boîte d'un
//       élément frère qui n'est ni son parent ni son enfant (la pile, une image, un bouton) ;
//    T3 aucun texte de l'île ne sort de l'île (rien de rogné au bord) ;
//    T4 la carte du mois (Vendu · Reçu · Bénéfice, `.sj-t-mois`) : aucun montant ni mot rogné — chaque ligne de texte
//       reste dans SA case et dans la carte, aucun élément ne cache un débordement (scrollWidth > clientWidth), aucun
//       texte sous le crayon « Modifier » (demandé par Julien : « 183 € » sous Reçu, « manquants » coupé à 320).
//  `BANC_DIST=<dist>` juge un autre build (le code d'avant : rouge attendu), `SHOTS=<dossier>` garde les captures.
//    node scripts/bancs/ile-argent-texte.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const sombre of [false, true]) {
      const { ctx, pg } = await P.ouvrir(nav, { W: 390, sombre, b: P.base(), url: '/?tab=journee', dsf: 2 });
      for (const W of [390, 375, 320]) {
        const T = `${W}-${sombre ? 'sombre' : 'clair'}`;
        console.log(`── ${T}`);
        await pg.setViewportSize({ width: W, height: 844 });
        await pg.waitForFunction(() => !!document.querySelector('.sj-affiche[data-sj-affiche] .vrm-jv2-pile-bouton img'), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect && a.effect.getComputedTiming().endTime)), null, { timeout: 5000 }).catch(() => {});
        const r = await pg.evaluate(() => {
          const ile = document.querySelector('.sj-affiche[data-sj-affiche]');
          if (!ile) return null;
          ile.scrollIntoView({ block: 'center' });
          const vis = (e) => { const c = getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
          const coupe = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          // Les boîtes qui peuvent couvrir un texte : la pile, une image, un bouton, une boîte peinte.
          const peinte = (e) => { const c = getComputedStyle(e); return !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(c.backgroundColor) || c.backgroundImage !== 'none'; };
          const couvreurs = [...ile.querySelectorAll('img, button, .vrm-jv2-pile-bouton, [class*="pile"]')].filter((e) => vis(e) && (e.matches('img, .vrm-jv2-pile-bouton') || peinte(e) || e.querySelector('img')));
          const q = ile.getBoundingClientRect();
          const fautes = [], dehors = [];
          const it = document.createTreeWalker(ile, NodeFilter.SHOW_TEXT);
          for (let n = it.nextNode(); n; n = it.nextNode()) {
            if (!/\S/.test(n.nodeValue)) continue;
            const el = n.parentElement; if (!el || !vis(el) || el.closest('[aria-hidden="true"]') && !el.closest('.vrm-jv2-faits, .vrm-jv2-grand')) continue;
            const c = getComputedStyle(el); if (c.clip && c.clip !== 'auto' || (c.position === 'absolute' && el.getBoundingClientRect().width <= 1)) continue;   // lecteur d'écran seulement
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const b of rg.getClientRects()) {
              if (b.width < 1 || b.height < 1) continue;
              for (const k of couvreurs) {
                if (k.contains(n) ) continue;
                if (coupe(b, k.getBoundingClientRect())) fautes.push(`« ${n.nodeValue.trim().slice(0, 40)} » sous ${k.className || k.tagName}`);
              }
              if (b.right > q.right + 1 || b.left < q.left - 1) dehors.push(`« ${n.nodeValue.trim().slice(0, 40)} » ${Math.round(b.left)}–${Math.round(b.right)} / île ${Math.round(q.left)}–${Math.round(q.right)}`);
            }
          }
          return { pile: !!ile.querySelector('.vrm-jv2-pile-bouton img'), couvreurs: couvreurs.length, fautes: [...new Set(fautes)], dehors: [...new Set(dehors)] };
        });
        const m = await pg.evaluate(() => {
          const carte = document.querySelector('.sj-t-mois');
          if (!carte || !carte.querySelector('.vrm-fu-case')) return null;
          carte.scrollIntoView({ block: 'center' });
          const vis = (e) => { const c = getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
          const coupe = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          const q = carte.getBoundingClientRect();
          const crayon = [...carte.querySelectorAll('.vrm-fu-modifier')].filter(vis).map((e) => e.getBoundingClientRect());
          const fautes = [];
          let n = 0;
          for (const cas of carte.querySelectorAll('.vrm-fu-case')) {
            if (!vis(cas)) continue;
            const k = cas.getBoundingClientRect();
            const it = document.createTreeWalker(cas, NodeFilter.SHOW_TEXT);
            for (let t = it.nextNode(); t; t = it.nextNode()) {
              if (!/\S/.test(t.nodeValue)) continue;
              const el = t.parentElement; if (!el || !vis(el) || el.closest('.vrm-sr-seul')) continue;
              const c = getComputedStyle(el); if (c.clip && c.clip !== 'auto' || parseFloat(c.fontSize) < 1) continue;
              const mot = t.nodeValue.trim().slice(0, 40); n++;
              for (let a = el; a && a !== carte.parentElement; a = a.parentElement) {
                const ca = getComputedStyle(a);
                if (ca.overflowX !== 'visible' && a.scrollWidth > a.clientWidth + 1) { fautes.push(`« ${mot} » rogné par ${a.className || a.tagName} (${a.scrollWidth} > ${a.clientWidth})`); break; }
              }
              const rg = document.createRange(); rg.selectNodeContents(t);
              for (const b of rg.getClientRects()) {
                if (b.width < 1 || b.height < 1) continue;
                if (b.left < k.left - 1 || b.right > k.right + 1) fautes.push(`« ${mot} » ${Math.round(b.left)}–${Math.round(b.right)} hors de sa case ${Math.round(k.left)}–${Math.round(k.right)}`);
                if (b.left < q.left - 1 || b.right > q.right + 1) fautes.push(`« ${mot} » hors de la carte`);
                for (const p of crayon) if (coupe(b, p)) fautes.push(`« ${mot} » sous le crayon`);
              }
            }
          }
          return { n, fautes: [...new Set(fautes)] };
        });
        if (dit(!!m && m.n >= 3, `T4 ${T} : la carte du mois est rendue (${m ? m.n : 0} textes jugés)`, m)) dit(!m.fautes.length, `T4 ${T} : aucun montant ni mot rogné dans la carte du mois`, m.fautes);
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `ile-argent-${T}.png`) }); }
        if (!dit(!!r && r.pile, `T1 ${T} : l’île est rendue avec sa pile de photos`, r)) continue;
        dit(!r.fautes.length, `T2 ${T} : aucun texte de l’île sous une photo ou un frère (${r.couvreurs} boîtes jugées)`, r.fautes);
        dit(!r.dehors.length, `T3 ${T} : aucun texte ne sort de l’île`, r.dehors);
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc ile-argent-texte : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
