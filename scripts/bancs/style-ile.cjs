// Le DESIGN de l'app (data-design="v2"), pas le DOM d'échafaudage d'avant le 17 nov. (src/designV2/reglage.js).
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  STYLE « PILULES COMPACTES » (3 déc. 2026, variante F choisie par Julien : « le F est vraiment bien, prends ce style, ne change
//  pas les boutons et applique-le à tout le site »). Base INVENTÉE de design-passe (trois comptes, rien de réel), 390 tactile
//  sombre (le défaut) et 390 clair. Mesures RENDUES (styles calculés et géométrie, jamais un libellé) :
//    P1 chaque rangée d'un groupe natif est SA pilule : fond noir #000 la nuit, rayon ≥ 24 px, ≥ 4 px d'air entre deux rangées
//       (plus une carte grise découpée par des filets) ;
//    P2 l'ancienne liste des messages : chaque fil est sa pilule (fond de l'île, rayon ≥ 24, air entre deux) ;
//    P3 la liste d'Annonces : chaque article est sa pilule (case au rayon ≥ 24, la liste sans fond) ;
//    P4 le « + » est DANS la pilule de la barre d'onglets et centré dans sa hauteur (± 2 px) ;
//    P5 le vert ne dit que l'argent gagné : aucun TEXTE de la couleur `--n-argent` (#5BD68F la nuit, résolue dans la page) hors
//       d'un chiffre d'argent (`.vrm-argent-w-n`, `.vrm-jv2-grand`), ni sur Aujourd'hui ni sur Argent ;
//    P6 (4 déc., contenu de main) le Stock : ses compteurs (`[data-et-statut-filtre]`, « Tout · En ligne · À poster · Vendu ») sont
//       des pilules (rayon ≥ 22), sur UNE rangée, chiffre et mot entiers (rien rogné), fond quasi noir la nuit sauf le choisi ;
//    P7 (4 déc., contenu de main) le héros d'Aujourd'hui (`[data-v2-ecran="aujourdhui"] .n-heros`) est l'île ouverte : rayon ≥ 40 px,
//       fond quasi noir la nuit (#000 ou la carte #0E0E10).
//  Rouge sur main (les rangées y sont des cartes grises #2E3339 à filets) : voir la passation
//  docs/passation/2026-12-03-style-ile.md. « Un banc ne meurt pas, il rapporte. »
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-style-ile');
fs.mkdirSync(SHOTS, { recursive: true });
const MUT = process.env.MUTATION || '';   // vert | heros | puce : un défaut posé en ligne (la CSP refuse une feuille) ⇒ P5 | P7 | P6 rouges
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').map((x) => x.trim()).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

// P5 : la couleur de l'argent (`--n-argent`) RÉSOLUE dans la page ; tout TEXTE visible de cette couleur hors d'un chiffre d'argent
// (et hors des boutons, qui ne changent pas) est une faute.
const VERT = `(() => {
  window.__vertArgent = () => { const t = document.createElement('i'); t.style.color = 'var(--n-argent)'; (document.querySelector('.vrm-main') || document.body).appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c && c !== 'rgba(0, 0, 0, 0)' ? c : null; };
  window.__fautesVert = (vert) => { const f = []; if (!vert) return f;
    for (const e of document.querySelectorAll('.vrm-main *')) {
      if (e.closest('.vrm-argent-w-n, .vrm-jv2-grand, button.sb-btn-plein, .sb-btn-plein, .n-bouton, .sb-touche, .sb-rond, .sb-lien, svg')) continue;
      const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!t || !e.getClientRects().length) continue;
      if (getComputedStyle(e).color === vert) f.push((typeof e.className === 'string' ? e.className : e.tagName) + ' « ' + e.textContent.trim().slice(0, 30) + ' »'); }
    return f.slice(0, 8); };
})()`;

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const th of THEMES) {
      const sombre = th === 'sombre';
      console.log(`\n── style pilules · 390 · ${th}`);
      // ── Aujourd'hui : pilules, « + », vert, héros
      {
        const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=journee' });
        await attendre(pg, () => !!document.querySelector('.vrm-main [data-v2-ecran="aujourdhui"] .n-heros') && !!document.querySelector('.vrm-main .n-groupe-carte > .n-rangee'));
        await pg.evaluate(VERT);
        await pg.waitForTimeout(1500);
        if (MUT === 'vert') await pg.evaluate(() => { const e = document.querySelector('.vrm-main .n-rangee-titre'); if (e) e.style.setProperty('color', 'var(--n-argent)', 'important'); });
        if (MUT === 'heros') await pg.evaluate(() => { const e = document.querySelector('.vrm-main .n-heros'); if (e) e.style.setProperty('border-radius', '8px', 'important'); });
        const r = await pg.evaluate(() => {
          const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
          const groupes = [...document.querySelectorAll('.vrm-main .n-groupe-carte')].filter((g) => !g.closest('.n-gestes'));
          const rangees = groupes.flatMap((g) => [...g.children].filter((e) => e.classList.contains('n-rangee'))).filter((e) => e.getBoundingClientRect().height > 0);
          const pil = rangees.map((e) => { const cs = getComputedStyle(e); return { bg: rgb(cs.backgroundColor), r: parseFloat(cs.borderTopLeftRadius) }; });
          let ecarts = [];
          for (const g of groupes) { const k = [...g.children].filter((e) => e.classList.contains('n-rangee') && e.getBoundingClientRect().height > 0); for (let i = 1; i < k.length; i++) ecarts.push(Math.round(k[i].getBoundingClientRect().top - k[i - 1].getBoundingClientRect().bottom)); }
          const nav = document.querySelector('.n-onglets'), d = document.querySelector('.n-onglet-plus-disque');
          const rn = nav && nav.getBoundingClientRect(), rd = d && d.getBoundingClientRect();
          const avant = nav ? getComputedStyle(nav, '::before') : null;
          const pilule = rn && avant ? { top: rn.top + parseFloat(avant.top), h: parseFloat(avant.height), l: rn.left + parseFloat(avant.left), r: rn.right - parseFloat(avant.right) } : null;
          const vert = window.__vertArgent(), fautes = window.__fautesVert(vert);
          const h = document.querySelector('.vrm-main [data-v2-ecran="aujourdhui"] .n-heros'); const hs = h && getComputedStyle(h);
          return { n: rangees.length, pil, ecarts, pilule, disque: rd && { cx: rd.left + rd.width / 2, top: rd.top, bas: rd.bottom }, W: innerWidth, vert, fautes: fautes.slice(0, 8), heros: hs && { r: parseFloat(hs.borderTopLeftRadius), bg: rgb(hs.backgroundColor) } };
        });
        const noir = (c) => c && c[0] <= 16 && c[1] <= 16 && c[2] <= 16 && (c[3] === undefined || c[3] > .9);   // (4 déc.) #000 ou la carte #0E0E10
        dit(r.n >= 1 && r.pil.every((p) => p.r >= 24 && (!sombre || noir(p.bg))), `P1 ${r.n} rangée(s) native(s) en pilules (rayon ≥ 24${sombre ? ', fond #000' : ''})`, r.pil.slice(0, 4));
        dit(!r.ecarts.length || r.ecarts.every((e) => e >= 4), `P1 de l'air entre deux pilules (${r.ecarts.slice(0, 6).join(',') || 'une seule rangée par groupe'} px)`, r.ecarts);
        dit(!!r.pilule && !!r.disque && r.disque.cx > r.pilule.l + 25 && r.disque.cx < r.pilule.r - 25 && Math.abs((r.disque.top + r.disque.bas) / 2 - (r.pilule.top + r.pilule.h / 2)) <= 2, `P4 le « + » est dans la pilule et centré dans sa hauteur (${r.disque && Math.round((r.disque.top + r.disque.bas) / 2)} / ${r.pilule && Math.round(r.pilule.top + r.pilule.h / 2)})`, { pilule: r.pilule, disque: r.disque });
        dit(!!r.vert && r.fautes.length === 0, `P5 Aujourd'hui : le vert (${r.vert}) ne dit que l'argent gagné`, r.fautes);
        dit(!!r.heros && r.heros.r >= 40 && (!sombre || noir(r.heros.bg)), `P7 le héros d'Aujourd'hui est l'île ouverte (rayon ${r.heros && r.heros.r})`, r.heros);
        await pg.screenshot({ path: path.join(SHOTS, `journee-390-${th}.png`) });
        dit(!erreurs.length, 'aucune erreur de page (Aujourd\'hui)', erreurs.slice(0, 3));
        await ctx.close();
      }
      // ── Messages : chaque fil est sa pilule
      {
        const { ctx, pg } = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=messages' });
        await attendre(pg, () => document.querySelectorAll('.vrm-msg-list > .vg-fil, .vg-ms-liste > .vg-fil').length >= 2);
        const r = await pg.evaluate(() => {
          const f = [...document.querySelectorAll('.vrm-msg-list > .vg-fil, .vg-ms-liste > .vg-fil')].slice(0, 6);
          const l = f[0] && f[0].parentElement, ls = l && getComputedStyle(l);
          return { n: f.length, r: f.map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)), ecart: f.length > 1 ? Math.round(f[1].getBoundingClientRect().top - f[0].getBoundingClientRect().bottom) : null, listeFond: ls && ls.backgroundColor };
        });
        dit(r.n >= 2 && r.r.every((x) => x >= 24) && r.ecart >= 4 && /rgba\(0, 0, 0, 0\)|transparent/.test(r.listeFond), `P2 Messages : chaque fil est sa pilule (rayons ${r.r.join(',')}, air ${r.ecart} px, liste sans fond)`, r);
        await pg.screenshot({ path: path.join(SHOTS, `messages-390-${th}.png`) });
        await ctx.close();
      }
      // ── Annonces : chaque article est sa pilule
      {
        const { ctx, pg } = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=annonces' });
        await attendre(pg, () => document.querySelectorAll('.n-inv-liste > .n-inv-case').length >= 2);
        const r = await pg.evaluate(() => {
          const c = [...document.querySelectorAll('.n-inv-liste > .n-inv-case')].slice(0, 4);
          const l = c[0] && c[0].parentElement;
          return { n: c.length, r: c.map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)), ecart: c.length > 1 ? Math.round(c[1].getBoundingClientRect().top - c[0].getBoundingClientRect().bottom) : null, listeFond: l && getComputedStyle(l).backgroundColor };
        });
        dit(r.n >= 2 && r.r.every((x) => x >= 24) && r.ecart >= 4 && /rgba\(0, 0, 0, 0\)|transparent/.test(r.listeFond), `P3 Annonces : chaque article est sa pilule (rayons ${r.r.join(',')}, air ${r.ecart} px)`, r);
        await ctx.close();
      }
      // ── Argent : le vert n'y dit que l'argent (P5)
      {
        const { ctx, pg } = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=compta' });
        await attendre(pg, () => document.querySelector('.vrm-main') && document.querySelector('.vrm-main').getAttribute('data-ecran') === 'compta' && document.querySelectorAll('.vrm-main .n-rangee, .vrm-main .vrm-argent-w-n').length > 0);
        await pg.waitForTimeout(1200); await pg.evaluate(VERT);
        const r = await pg.evaluate(() => { const vert = window.__vertArgent(); return { vert, fautes: window.__fautesVert(vert) }; });
        dit(!!r.vert && r.fautes.length === 0, `P5 Argent : le vert (${r.vert}) ne dit que l'argent gagné`, r.fautes);
        await ctx.close();
      }
      // ── Stock (contenu de main) : les compteurs sont des pilules, sur une rangée, rien de rogné
      {
        const { ctx, pg } = await ouvrir(nav, { W: 390, sombre, b: base(), url: '/?tab=garage' });
        await attendre(pg, () => document.querySelectorAll('.vrm-main [data-et-statut-filtre]').length >= 2);
        await pg.waitForTimeout(800);
        if (MUT === 'puce') await pg.evaluate(() => { const e = document.querySelector('.vrm-main [data-et-statut-filtre]'); if (e) e.style.setProperty('border-radius', '4px', 'important'); });
        const r = await pg.evaluate(() => {
          const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
          const p = [...document.querySelectorAll('.vrm-main [data-et-statut-filtre]')].filter((e) => e.getClientRects().length);
          return { n: p.length, tops: [...new Set(p.map((e) => Math.round(e.getBoundingClientRect().top)))],
            puces: p.map((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect();
              const rogne = [e, ...e.querySelectorAll('*')].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible');
              return { cle: e.getAttribute('data-et-statut-filtre'), choisi: e.getAttribute('aria-pressed') === 'true', r: Math.min(parseFloat(cs.borderTopLeftRadius), r.height / 2), bg: rgb(cs.backgroundColor), rogne, droite: r.right <= innerWidth + .5 }; }) };
        });
        const noir = (c) => c && c[0] <= 16 && c[1] <= 16 && c[2] <= 16;
        dit(r.n >= 3 && r.tops.length === 1 && r.puces.every((x) => x.r >= 22 && !x.rogne && x.droite && (!sombre || x.choisi || noir(x.bg))),
          `P6 Stock : ${r.n} compteurs en pilules sur une rangée, rien de rogné${sombre ? ', fond quasi noir (sauf le choisi)' : ''}`, r);
        await pg.screenshot({ path: path.join(SHOTS, `stock-390-${th}.png`) });
        await ctx.close();
      }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
