// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA FICHE PORTE LE TITRE DE SON ANNONCE » (29 nov. 2026, lot finitions-29)
//
//  Une fiche numérotée sans titre (la numérotation automatique n'en écrit pas) s'ouvrait sur « Sans titre » alors que SON
//  annonce Vinted (même identifiant) est lue et montrée juste dessous. Le titre vient maintenant de cette annonce, par
//  identité (§5 : jamais par ressemblance). Données inventées du socle `_a11y.cjs` : les N° 5, 12 et 13 ont une fiche sans
//  titre et une annonce Vinted en ligne. 390 et 1512.
//   F1. la fiche du N° s'ouvre ; F2. son titre est celui de SON annonce (jamais « Sans titre ») ; F3. aucune erreur de page.
//  BANC_PORT, BANC_DIST, BANC_CAPTURES ; `node scripts/bancs/fiche-titre-annonce.cjs`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const ATTENDU = { 5: 'Salomon XT-6 noir taille 41', 12: 'Adidas Handball Spezial taille 43', 13: 'Nike P-6000 noir taille 44' };

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of [390, 1512]) {
      const T = largeur < 700 ? '📱' : '🖥️';
      const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre: false, tab: 'annonces', attente: 6000 });
      try {
        await pg.waitForSelector('[data-eg-ecran]', { timeout: 60000 });
        for (const [num, titre] of Object.entries(ATTENDU)) {
          await essaie(`${T} N°${num}`, async () => {
            await pg.evaluate((n) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(n) })), num);
            const ok = await pg.waitForSelector('[data-fiche-paire]', { timeout: 15000 }).then(() => true, () => false);
            dit(ok, `${T} F1 la fiche du N°${num} s'ouvre`);
            if (!ok) return;
            await pg.waitForTimeout(2500);
            const t = await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-fiche-paire]')].filter((e) => e.getClientRects().length).pop(); return f ? f.innerText.replace(/\s+/g, ' ') : ''; });
            dit(t.includes(titre) && !/Sans titre/.test(t), `${T} F2 la fiche du N°${num} porte le titre de SON annonce (« ${titre} »)`, t.slice(0, 120));
            if (num === '5') await A.capture(pg, `fiche-titre-${largeur}`);
            await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
          });
        }
        dit(errs.length === 0, `${T} F3 aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } finally { await ctx.close(); }
    }
  } finally { await b.close(); A.srv.close(); }
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(n.ko ? 1 : 0);
}
main();
