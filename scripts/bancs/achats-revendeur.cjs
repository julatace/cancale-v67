// ════════════════════════════════════════════════════════════════════════════
//  BANC — ACHATS VUS PAR UN REVENDEUR (22 déc., frictions n° 4, 5 et 14 du chantier « regard revendeur »,
//  docs/passation/2026-12-22-regard-revendeur.md). Bases INVENTÉES de `_regard-revendeur-bases.cjs` (Léa : 1 colis à retirer ;
//  Karim : 3 comptes + 3 sites). Sur le vrai `dist/`, garde réseau :
//    R4 « Chercher » est VISIBLE sans défiler (dans le premier écran, au-dessus de tout bloc d'outils) ;
//    R5 UN chiffre « À retirer » : la puce de statut, le bloc du haut et « Chiffres » disent le même nombre (data-*), jamais 0
//       d'un côté et 1 de l'autre ;
//    R14 à 390, après défilement, la rangée des sources collée en haut ne chevauche aucune rangée de la liste (rien sous elle) ;
//    R6 aucun morceau eBay sous les achats (eBay hors d'Achats depuis le 19 déc.) ;
//    R0 aucune erreur de page, rien ne déborde.
//  `DOM=ancien` : le DOM d'échafaudage des bancs (celui que le banc regard-revendeur a mesuré : R4 et R5 y sont rouges, c'est là
//  qu'étaient les frictions n° 4, 5 et 14) ; défaut : l'écran SERVI, où R4, R5, R14 sont verts. R6 : rouge avant le 22 déc.
//  Captures : SORTIE `<qui>-<fen>-<theme>-<etape>.png` — à REGARDER. `QUI=lea,karim` `FENETRES=390,1512` `THEMES=clair,sombre`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const { BASES, apiPour } = require('./_regard-revendeur-bases.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-achats-revendeur');
fs.mkdirSync(SORTIE, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const qui of liste('QUI', 'lea,karim')) for (const fen of liste('FENETRES', '390,1512')) for (const th of liste('THEMES', 'clair,sombre')) {
      const W = Number(fen), tel = W < 600, ou = `${qui} ${fen} ${th}`;
      const b = BASES[qui]();
      // Le CONTENU d'Achats, pas l'offre : Léa en Tout VRM ici (son aperçu à 10 € est la friction n° 1, une décision de Julien).
      b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'pro', configure: true };
      const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=journee', api: apiPour(b) });
      // L'écran SERVI aux vendeurs (la porte des bancs pose le DOM d'avant le 17 nov. — `vrm_banc_dom_ancien` — que personne ne voit).
      if (process.env.DOM !== 'ancien') await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
      else await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_dom_ancien', '1'); } catch (_) {} });
      const erreurs = []; o.pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
      try {
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForSelector('[data-av]', { timeout: 30000 }).catch(() => {});
        await o.pg.waitForTimeout(3500);
        await o.pg.screenshot({ path: path.join(SORTIE, `${qui}-${fen}-${th}-1-haut.png`) });
        const m = await o.pg.evaluate(() => {
          const vis = (e) => e && e.getClientRects().length && !e.closest('[hidden]');
          const ch = [...document.querySelectorAll('[data-av3-chercher], [data-tt-champ], .av3-outils input')].find(vis);
          const r = ch ? ch.getBoundingClientRect() : null;
          const nOnglet = (() => { const e = [...document.querySelectorAll('[data-av3-tuile="retirer"]')].find(vis); return e ? (e.getAttribute('data-av3-n') || (e.textContent.match(/\d+/) || [null])[0]) : null; })();
          const autres = [...document.querySelectorAll('[data-achats-retirer-n], [data-chiffres-retirer], [data-av-retirer-n]')].filter(vis).map((e) => e.getAttribute('data-achats-retirer-n') || e.getAttribute('data-chiffres-retirer') || e.getAttribute('data-av-retirer-n'));
          const textes = [...document.querySelectorAll('main *, .vrm-main *')].filter((e) => vis(e) && e.children.length === 0 && /retirer/i.test(e.textContent || '')).slice(0, 12).map((e) => (e.closest('[data-av3-tuile], section, [class]') || e).className.toString().slice(0, 40) + ' :: ' + (e.parentElement.textContent || '').trim().slice(0, 60));
          return { chercher: r ? { top: Math.round(r.top), bas: Math.round(r.bottom) } : null, vh: innerHeight, nOnglet, autres, textes };
        });
        dit(m.chercher && m.chercher.bas <= m.vh, `R4 ${ou} : « Chercher » visible sans défiler`, m);
        const nums = [m.nOnglet, ...m.autres].filter((x) => x != null).map(Number);
        dit(nums.length >= 1 && new Set(nums).size === 1, `R5 ${ou} : un seul chiffre « À retirer » (${nums.join(' / ')})`, m);
        if (tel) {
          await o.pg.evaluate(() => { window.scrollBy(0, 700); document.querySelectorAll('.n-page, .vrm-main, main').forEach((e) => { e.scrollTop += 700; }); });
          await o.pg.waitForTimeout(800);
          await o.pg.screenshot({ path: path.join(SORTIE, `${qui}-${fen}-${th}-2-defile.png`) });
          const c = await o.pg.evaluate(() => {
            const vis = (e) => e && e.getClientRects().length && !e.closest('[hidden]');
            const colle = [...document.querySelectorAll('.n-fsc-colle, [data-achats-barre]')].filter(vis).map((e) => ({ e, r: e.getBoundingClientRect(), pos: getComputedStyle(e).position }));
            const lignes = [...document.querySelectorAll('[data-av-tuile]')].filter(vis).map((e) => e.getBoundingClientRect());
            const chev = [];
            for (const k of colle) if (k.pos === 'sticky' || k.pos === 'fixed') {
              const fond = getComputedStyle(k.e).backgroundColor;
              for (const l of lignes) if (l.top < k.r.bottom - 1 && l.bottom > k.r.top + 1 && (fond === 'rgba(0, 0, 0, 0)' || fond === 'transparent')) chev.push({ haut: Math.round(k.r.top), bas: Math.round(k.r.bottom), ligne: Math.round(l.top), fond });
            }
            return { colles: colle.map((k) => ({ pos: k.pos, top: Math.round(k.r.top), h: Math.round(k.r.height), fond: getComputedStyle(k.e).backgroundColor })), chev };
          });
          dit(!c.chev.length, `R14 ${ou} : la rangée collée en haut ne chevauche aucune ligne`, c);
        }
        // R6 eBay est hors d'Achats (19 déc.) : aucun morceau eBay sous les achats (Karim a eBay).
        const ebay = await o.pg.evaluate(() => [...document.querySelectorAll('[data-achats-autre="ebay"], [data-achats-site="ebay"]')].filter((e) => e.getClientRects().length).length);
        dit(ebay === 0, `R6 ${ou} : aucun morceau eBay dans Achats`, { ebay });
        const large = await o.pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(large <= 1 && !erreurs.length, `R0 ${ou} : rien ne déborde, aucune erreur`, { large, erreurs });
      } catch (e) { dit(false, `R0 ${ou} : le banc a tourné`, String(e.message || e).slice(0, 300)); }
      finally { await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${verts} ✅ · ${rouges} ❌ — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(1); });
