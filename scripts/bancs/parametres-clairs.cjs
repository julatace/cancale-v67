// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES CLAIRS » (6 déc., Paramètres 2/4 — Julien : « que tout soit beaucoup plus clair »)
//  Le vrai build, un vendeur inventé (rien n'écrit). À 390 tactile et à 1512, chaque catégorie de Paramètres ouverte,
//  chaque rangée relevée (`data-reglage-id`) :
//   C1 aucun nom de réglage en double (deux « Mes comptes » qui ne faisaient pas la même chose) ;
//   C2 au téléphone, la ligne d'un réglage (`.vrm-set-desc`) se VOIT (elle était coupée au milieu d'un mot, donc cachée) ;
//      (26 déc., refonte — Julien : « pas beaucoup de phrases ») les phrases se rangent derrière le « Pourquoi ? » de la page
//      (`data-pr-aide`) : UN toucher les montre TOUTES, entières ; au repos, jamais une ligne à moitié (visible et coupée) ;
//   C3 chaque ligne visible tient en 8 mots au plus (CLAUDE.md §7) — sauf une ligne qui dit un ÉTAT (`data-reglage-phrase="alerte"`)
//      et « Dire ce que l'extension capte », dont la ligne est un état (« pas encore répondu ») ;
//   C4 chaque icône de rangée dessine quelque chose (un nom absent d'ICON_PATHS ne dessine rien, sans erreur).
//  VUES=tel-sombre,ordi-sombre   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'parametres-clairs'); fs.mkdirSync(SORTIE, { recursive: true });
const ETAT = new Set(['capte']);
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('parametres-clairs');
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); if (!b) return false; if (tel) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(700); return true; };
      const racine = async () => { await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {}); };
      await racine();
      const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]);
      const R = {};
      for (const c of cats) {
        await racine();
        if (!(await toucher(pg.locator(`[data-categorie-ouvrir="${c}"]:visible`).first()))) { J.dit(vue, `catégorie « ${c} » touchable`, false); continue; }
        const relever = () => pg.evaluate(() => [...document.querySelectorAll('[data-parametres] [data-reglage-id]')].filter((e) => e.getClientRects().length && !e.closest('[hidden]')).map((e) => {
          const d = e.querySelector('small.vrm-set-desc');
          const vis = (x) => { if (!x) return false; const r = x.getBoundingClientRect(); const cs = getComputedStyle(x); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && !/rect\(0(px)?,? 0(px)?/.test(cs.clip); };
          const ic = e.querySelector('.vrm-set-ic svg') || (e.querySelector('.vrm-set-ic') ? document.createElement('svg') : null);
          return { id: e.getAttribute('data-reglage-id'), lib: ((e.querySelector('.vrm-set-lib b') || {}).textContent || '').trim(), desc: d ? d.textContent.trim() : null, phrase: d ? d.getAttribute('data-reglage-phrase') : null, descVue: vis(d), coupee: vis(d) && (d.scrollWidth > d.clientWidth + 1 || d.scrollHeight > d.clientHeight + 2), icone: ic ? ic.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse').length : null };
        }));
        const rs = await relever();
        // Le geste du vendeur : « Pourquoi ? » (un seul par page), puis la même lecture — chaque phrase doit y être, entière.
        const aide = pg.locator('[data-pr-aide]:visible').first();
        if (tel && await aide.count() && await toucher(aide)) {
          const apres = new Map((await relever()).map((r) => [r.id, r]));
          for (const r of rs) { const x = apres.get(r.id); r.apres = x ? { desc: x.desc, descVue: x.descVue, coupee: x.coupee } : null; }
          await pg.screenshot({ path: path.join(SORTIE, `${vue}-${c}-pourquoi.png`) }).catch(() => {});
        }
        for (const r of rs) if (!R[r.id]) R[r.id] = { ...r, cat: c };
        if (tel) await pg.screenshot({ path: path.join(SORTIE, `${vue}-${c}.png`) }).catch(() => {});
      }
      const tous = Object.values(R);
      const parNom = new Map(); for (const r of tous) if (r.lib) parNom.set(r.lib, [...(parNom.get(r.lib) || []), r.id]);
      const doublons = [...parNom].filter(([, ids]) => ids.length > 1);
      J.dit(vue, `C1 aucun nom de réglage en double (${tous.length} réglages)`, doublons.length === 0, doublons.map(([n, ids]) => `« ${n} » : ${ids.join(', ')}`).join(' · '));
      if (tel) {
        const lue = (r) => (r.descVue && !r.coupee) || !!(r.apres && r.apres.descVue && !r.apres.coupee);
        const cachees = tous.filter((r) => (r.desc || (r.apres && r.apres.desc)) && r.phrase !== 'alerte' && !ETAT.has(r.id) && (!lue(r) || r.coupee));
        J.dit(vue, `C2 au téléphone, la ligne de chaque réglage se voit, entière, en un toucher au plus (${tous.filter((r) => r.desc || (r.apres && r.apres.desc)).length} lignes)`, cachees.length === 0, cachees.slice(0, 8).map((r) => r.id).join(', '));
      }
      const longues = tous.filter((r) => r.desc && r.descVue && r.phrase !== 'alerte' && !ETAT.has(r.id) && r.desc.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length > 8);
      J.dit(vue, 'C3 chaque ligne visible tient en 8 mots au plus', longues.length === 0, longues.slice(0, 8).map((r) => `${r.id} « ${r.desc.slice(0, 50)}… »`).join(' · '));
      const vides = tous.filter((r) => r.icone === 0);
      J.dit(vue, 'C4 chaque icône de rangée dessine quelque chose', vides.length === 0, vides.map((r) => r.id).join(', '));
      fs.writeFileSync(path.join(SORTIE, `releve-${vue}.json`), JSON.stringify(R, null, 1));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 200)); }
  await nav.close(); srv.close();
  process.exit(J.fin());
})();
