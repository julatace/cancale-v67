// ════════════════════════════════════════════════════════════════════════════
//  BANC bouton-plein (17 déc., finitions — audit visuel #4)
//
//  Sur la vraie app (design par défaut, base de démonstration v4 inventée), à 390 et 1512, clair et sombre, chaque bouton plein
//  VISIBLE (`.n-v4-plein`, `.n-bouton[data-n-variante="plein"]`) de Aujourd'hui, Ventes, Stock, Connexions, Extension, eBay :
//    B1 · UN rayon : 12 px calculés (21 déc., Julien : « les boutons arrondis comme ça, j'aime pas trop » ; 999 px avant) ;
//    B2 · une hauteur par contexte : 54 pour l'action de la page (écrans v4), 44 en ligne (écrans « autres ») ;
//    B4 · un chiffre de case (`[data-fu-case-chiffre]`, « Bénéfice · mois ») n'est jamais rogné : scrollWidth ≤ clientWidth ;
//    B5 · Brancher VRM : étiquettes d'état et compte branché = tuiles neutres (rayon ≤ 12, sans anneau, sans vert) ;
//         Aujourd'hui : la bande « N alertes » (rayon ≤ 12, sans anneau, pas blanc pur) et le « +N » des piles (rayon ≤ 8) ;
//    B3 · une encre : son fond = le jeton `--n-v3-actif` calculé (jamais le noir pur #000, ni un autre blanc la nuit).
//  Avant (origin/main) : Connexions au téléphone à 8 px, Connexions, Extension et eBay en noir pur le jour.
//  `BANC_DIST=…` pour juger un autre build ; `SHOTS=…` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const OUT = process.env.SHOTS || path.join(__dirname, '..', '..', 'shots', 'bouton-plein');
fs.mkdirSync(OUT, { recursive: true });
const ECRANS = (process.env.ECRANS || 'journee,ventes,garage,connexions,extension,ebay').split(',');
const RAYON = '12px';   // le rayon UNIQUE du bouton plein (= scripts/audit-bouton-plein.cjs)
const LARGEURS = (process.env.BANC_LARGEUR || '390,1512').split(',').map(Number);
let ko = 0, vu = 0, mesures = 0;
const dit = (c, l, d) => { vu++; console.log(`  ${c ? '✅' : '❌'} ${l}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); if (!c) ko++; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const sombre of [false, true]) for (const e of ECRANS) {
    const nom = `${e} ${W} ${sombre ? 'sombre' : 'clair'}`;
    let o = null;
    try {
      if (!nav.isConnected()) nav = await lancer();
      o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/?tab=' + e });
      await P.pret(o.pg).catch(() => {}); await o.pg.waitForTimeout(2500);
      const r = await o.pg.evaluate(() => {
        const main = document.querySelector('.vrm-main');
        const sonde = document.createElement('i'); sonde.style.cssText = 'position:absolute;width:1px;height:1px;background:var(--n-v3-actif)'; (main || document.body).appendChild(sonde);
        const encre = getComputedStyle(sonde).backgroundColor; sonde.remove();
        const vis = (x) => { const b = x.getBoundingClientRect(); const s = getComputedStyle(x); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && b.bottom > 0 && b.top < innerHeight * 2; };
        const autres = !!(main && main.getAttribute('data-espace') === 'autres');
        const pleins = [...document.querySelectorAll('.vrm-main :is(.n-v4-plein, .n-bouton[data-n-variante="plein"])')].filter(vis)
          .filter((x) => !x.disabled && x.getAttribute('aria-disabled') !== 'true' && !x.classList.contains('is-eteint'))
          .map((x) => { const s = getComputedStyle(x); return { c: x.className.toString().slice(0, 40), t: (x.textContent || '').trim().slice(0, 30), r: s.borderTopLeftRadius, h: Math.round(x.getBoundingClientRect().height), bg: s.backgroundColor, v4: x.classList.contains('n-v4-plein') }; });
        // B4 (21 déc., « 578,00 € » coupé au bord, Aujourd'hui 390 clair) : un chiffre de case n'est jamais rogné.
        const coupes = [...document.querySelectorAll('.vrm-main [data-fu-case-chiffre]')].filter(vis).filter((b) => b.scrollWidth > b.clientWidth + 0.5)
          .map((b) => ({ t: b.textContent.trim(), sw: b.scrollWidth, cw: b.clientWidth }));
        // B5 (21 déc., Brancher VRM : « À faire », « Pas su » en capsules à anneau, « atelier_sneakers ✓ » en vert) : une étiquette
        // d'état ou un compte branché = tuile de rayon ≤ 12, sans anneau, sans vert (le vert est réservé à une hausse).
        const vert = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); return m.length >= 3 && m[1] > m[0] + 40 && m[1] > m[2] + 20 && (m[3] == null || m[3] > 0.05); };
        const etiqs = [...document.querySelectorAll('.vrm-main :is([data-br-etiq], [data-tc-etiq], .n-br-logo, .n-br-logo-coche[data-br-ok="1"])')].filter(vis).map((x) => { const s = getComputedStyle(x);
          return { t: (x.textContent || '').trim().slice(0, 20), coche: x.classList.contains('n-br-logo-coche'), r: parseFloat(s.borderTopLeftRadius), anneau: s.boxShadow !== 'none' && /inset/.test(s.boxShadow) || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !x.classList.contains('n-br-logo-coche')), vert: vert(s.backgroundColor) || vert(s.color) || vert(s.borderTopColor) }; })
          .filter((e) => (!e.coche && e.r > 12) || e.anneau || e.vert);
        // B5 suite (21 déc., Aujourd'hui 390 clair) : la bande « N alertes » = tuile de rayon ≤ 12, sans anneau, pas en blanc pur ;
        // le « +N » d'une pile de photos = petite tuile de rayon ≤ 8 (jamais une capsule).
        const blanc = (c) => /^rgba?\(255, 255, 255(, 1)?\)$/.test(c);
        for (const x of [...document.querySelectorAll('.vrm-main .n-groupe[data-alertes-ligne] > .n-groupe-carte')].filter(vis)) { const s = getComputedStyle(x);
          const r = parseFloat(s.borderTopLeftRadius), anneau = (s.boxShadow !== 'none') || (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !/rgba\([^)]*, 0\)$/.test(s.borderTopColor));
          if (r > 12 || anneau || blanc(s.backgroundColor)) etiqs.push({ t: 'bande alertes', r, anneau, bg: s.backgroundColor }); }
        for (const x of [...document.querySelectorAll('.vrm-main .vrm-pile-plus')].filter(vis)) { const s = getComputedStyle(x); const r = parseFloat(s.borderTopLeftRadius);
          if (r > 8) etiqs.push({ t: 'pile ' + (x.textContent || '').trim(), r }); }
        return { encre, autres, pleins, coupes, etiqs };
      });
      for (const b of r.pleins) {
        mesures++;
        const voulu = b.v4 || !r.autres ? 54 : 44;
        dit(b.r === RAYON, `B1 ${nom} « ${b.t} » : rayon ${b.r}`, b);
        dit(b.h === voulu, `B2 ${nom} « ${b.t} » : hauteur ${b.h} (voulu ${voulu}, ${r.autres ? 'en ligne' : 'action de la page'})`, b);
        dit(b.bg === r.encre, `B3 ${nom} « ${b.t} » : encre ${b.bg} = le jeton ${r.encre}`, b);
      }
      dit(!r.etiqs.length, `B5 ${nom} : étiquettes, comptes branchés, bande d'alertes et « +N » en tuiles neutres (rayon ≤ 12, « +N » ≤ 8, sans anneau, sans vert ni blanc pur)`, r.etiqs);
      dit(!r.coupes.length, `B4 ${nom} : aucun chiffre de case rogné (scrollWidth ≤ clientWidth)`, r.coupes);
      if (!r.pleins.length) console.log(`  · ${nom} : aucun bouton plein visible`);
      await o.pg.screenshot({ path: path.join(OUT, `${e}-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
    } catch (x) { dit(false, `${nom} : le banc a tourné`, String(x.message).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  dit(mesures >= 8, `au moins 8 boutons pleins mesurés (${mesures})`);
  console.log(`\n${ko ? '❌' : '✅'} bouton-plein : ${vu - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
