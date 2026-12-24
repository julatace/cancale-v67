// ════════════════════════════════════════════════════════════════════════════
//  BANC « REVUE DESIGN 4 » (24 déc., Julien : « regarde toute l'application… tu peux faire beaucoup mieux »)
//  Le vrai build, un vendeur INVENTÉ (_base-volume, rien n'écrit). Il CAPTURE, pour la revue à l'œil :
//  Paramètres (racine, chaque catégorie, chaque sous-page), Abonnement, Comptes, Menu, « Tout va bien ? », eBay —
//  à 390 tactile et 1512, clair et sombre. Et il MESURE, sur chaque écran capturé :
//   C  aucune cible visible (bouton, lien, [role=button], rangée) de moins de 44 px affichés (hauteur) au téléphone ;
//   D  aucun bouton dont le texte déborde de sa boîte (scrollWidth > clientWidth + 1) ;
//   E  aucune erreur de page.
//  VUES=tel,tel-sombre,ordi,ordi-sombre · SORTIE=<dossier> · ECRANS=param,abo,comptes,menu,tvb,ebay · BANC_DIST=<dist d'avant>.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',').filter(Boolean);
const ECRANS = String(process.env.ECRANS || 'param,abo,comptes,menu,tvb,ebay').split(',');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'revue-design-4'); fs.mkdirSync(SORTIE, { recursive: true });
const SOUS = process.env.SOUS !== '0';

// Les défauts mesurables d'un écran (cibles trop petites, texte qui déborde d'un bouton).
const mesurer = (tel) => {
  const vis = (e) => { if (!e.getClientRects().length || e.closest('[hidden],[inert],[aria-hidden="true"]')) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.opacity === '0') return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const nom = (e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) + ' <' + (String(e.className || '').split(' ').filter(Boolean).slice(0, 2).join('.')) + '>';
  const cibles = [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="switch"], input[type="checkbox"], select')].filter(vis);
  const petits = [], deborde = [];
  for (const e of cibles) {
    const r = e.getBoundingClientRect();
    // Une case cachée sous son libellé, un lien dans une phrase : jugés par leur parent cliquable.
    if (e.matches('a') && e.closest('p, li') && !e.matches('[class*="btn"],[class*="touche"]')) continue;
    if (e.matches('input[type="checkbox"]') && e.closest('label')) continue;
    if (tel && r.height < 43.5) {
      // L'élément peut être dans une rangée plus haute qui reçoit le toucher : on garde la boîte du parent touchable.
      const parent = e.parentElement && e.parentElement.closest('button, [role="button"], label, a[href]');
      if (!parent || parent.getBoundingClientRect().height < 43.5) petits.push(nom(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    }
    if (e.matches('button, [role="button"]') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'auto' && getComputedStyle(e).overflowX !== 'scroll') deborde.push(nom(e) + ' ' + e.scrollWidth + '>' + e.clientWidth);
  }
  const debordePage = document.documentElement.scrollWidth > innerWidth + 1;
  return { petits: [...new Set(petits)], deborde: [...new Set(deborde)], debordePage };
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('revue-design-4');
  const rapport = {};
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg, J: JP } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      let n = 0;
      const cap = async (nom) => {
        const f = `${vue}-${String(++n).padStart(3, '0')}-${nom}.png`;
        await pg.screenshot({ path: path.join(SORTIE, f) }).catch(() => {});
        const m = await pg.evaluate(mesurer, tel).catch(() => null);
        if (m) rapport[f] = m;
        return m;
      };
      const toucher = async (sel) => {
        const trouve = (s, defiler) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length > 0 && !x.closest('[hidden],[inert]')); if (!e) return null; if (defiler) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
        if (!(await pg.evaluate(`(${trouve})(${JSON.stringify(sel)}, true)`).catch(() => null))) return false;
        await pg.waitForTimeout(250);
        const p = await pg.evaluate(`(${trouve})(${JSON.stringify(sel)}, false)`).catch(() => null);
        if (!p) return false;
        if (tel) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y);
        await pg.waitForTimeout(900); return true;
      };
      const enHaut = () => pg.evaluate(() => { scrollTo(0, 0); for (const e of document.querySelectorAll('*')) if (e.scrollTop > 0) e.scrollTop = 0; }).catch(() => {});
      // Capture l'écran puis, s'il défile, une seconde et une troisième vue plus bas.
      const capLongue = async (nom) => {
        await enHaut(); await cap(nom);
        for (let i = 1; i <= 3; i++) {
          const bouge = await pg.evaluate(() => {
            const cands = [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main, [data-defile], .n-page, .vrm-pm-volet, [class*="volet"]')].filter(Boolean);
            let best = null; for (const e of cands) if (e.scrollHeight > e.clientHeight + 40 && (!best || e.scrollHeight - e.clientHeight > best.scrollHeight - best.clientHeight)) best = e;
            if (!best) { for (const e of document.querySelectorAll('div,section')) { const s = getComputedStyle(e); if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 300) { best = e; break; } } }
            if (!best) return false; const avant = best.scrollTop; best.scrollTop = avant + best.clientHeight * 0.85; return best.scrollTop > avant + 20;
          }).catch(() => false);
          if (!bouge) break; await pg.waitForTimeout(350); await cap(`${nom}-bas${i}`);
        }
      };
      let charge = false;
      const ouvrirTab = async (tab) => {
        if (!charge) { await B.demarrer(pg, ICI, tab); charge = true; } else { await B.aller(pg, 'journee', 600); await B.aller(pg, tab, 1400); }
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(250);
      };
      const ids = (sel, attr) => pg.evaluate(([s, a]) => [...new Set([...document.querySelectorAll(s)].filter((e) => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]')).map((e) => e.getAttribute(a)))], [sel, attr]);

      if (ECRANS.includes('param')) {
        await ouvrirTab('settings'); await capLongue('parametres');
        const cats = await ids('[data-categories-reglages] [data-categorie-ouvrir], [data-categorie-ouvrir]', 'data-categorie-ouvrir');
        console.log(`   · ${vue} catégories : ${cats.join(', ')}`);
        for (const c of cats) {
          await ouvrirTab('settings');
          if (!(await toucher(`[data-categorie-ouvrir="${c}"]`))) { J.dit(vue, `catégorie ${c} touchable`, false); continue; }
          await capLongue(`cat-${c}`);
          if (!SOUS) continue;
          const sous = await ids('[data-sous-ouvrir]', 'data-sous-ouvrir');
          for (const s of sous) {
            await ouvrirTab('settings'); await toucher(`[data-categorie-ouvrir="${c}"]`);
            if (!(await toucher(`[data-sous-ouvrir="${s}"]`))) continue;
            await capLongue(`cat-${c}--${s}`);
            await pg.keyboard.press('Escape').catch(() => {});
          }
        }
      }
      if (ECRANS.includes('abo')) {
        await pg.goto(`${ICI}/?tab=settings&vue=abonnement`, { waitUntil: 'domcontentloaded' }); charge = true; await pg.waitForTimeout(4500);
        await capLongue('abonnement');
      }
      if (ECRANS.includes('comptes')) { await ouvrirTab('vintedaccounts'); await capLongue('comptes'); }
      if (ECRANS.includes('menu')) { await ouvrirTab('menu'); await capLongue('menu'); }
      if (ECRANS.includes('tvb')) {
        await pg.goto(`${ICI}/?tab=settings&section=toutvabien`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4500);
        await capLongue('toutvabien');
      }
      if (ECRANS.includes('ebay')) { await ouvrirTab('ebay'); await capLongue('ebay'); }
      J.dit(vue, 'E aucune erreur de page', JP.erreurs.length === 0, JP.erreurs.slice(0, 3).join(' | '));
      await ctx.close().catch(() => {});
    }
  } catch (e) { J.dit('*', 'le banc a tourné jusqu’au bout', false, String(e && e.stack || e)); } finally {
    fs.writeFileSync(path.join(SORTIE, 'mesures.json'), JSON.stringify(rapport, null, 1));
    const petits = Object.entries(rapport).filter(([, m]) => m.petits.length), deb = Object.entries(rapport).filter(([, m]) => m.deborde.length || m.debordePage);
    J.dit('*', `C cibles ≥ 44 px au téléphone (${petits.length} écrans en défaut)`, petits.length === 0, petits.slice(0, 4).map(([f, m]) => f + ': ' + m.petits.slice(0, 3).join(' ; ')).join(' | '));
    J.dit('*', `D aucun texte qui déborde d'un bouton ni de la page (${deb.length} écrans en défaut)`, deb.length === 0, deb.slice(0, 4).map(([f, m]) => f + ': ' + m.deborde.slice(0, 3).join(' ; ') + (m.debordePage ? ' [page]' : '')).join(' | '));
    const ko = J.fin(SORTIE);
    await nav.close().catch(() => {}); srv.close();
    process.exit(ko ? 1 : 0);
  }
})();
