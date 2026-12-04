// ═════════════════════════════════════════════════════════════════════════════
//  BANC « AUJOURD'HUI : CIBLES ET BARRE » (4 déc., chantier audit-site-1 — le robot chaque-bouton sur Aujourd'hui, Ventes,
//  Colis). Données INVENTÉES (_base-volume.cjs), écritures interceptées, vrai build, 390 tactile et 1512.
//   C1 · les choix « 7 j / 30 j / Mois » du héros font au moins 44 × 44 px au doigt (zone de toucher : le bouton et son
//        `::after`) — ils faisaient 43 px de large au téléphone ;
//   C2 · page défilée (le petit titre apparaît dans la barre), le petit titre ne passe SOUS aucun geste de droite
//        (scanner, loupe, messages, compte) — « Aujourd'hui » passait sous le scanner à 390 px ;
//   C3 · même chose sur Ventes (même barre) ;
//   C5 · « Cartes d'Aujourd'hui » : au CLAVIER, « Descendre · X » (lu par le lecteur d'écran) se montre ≥ 44 px et Entrée déplace ;
//   C4 · Achats (390) : la case « À retirer · 0 » touchée, rien à retirer, section repliée ⇒ « Aucun colis à retirer. » (avant : rien).
//  BANC_DIST=<dist d'avant> pour prouver le rouge.   Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'aujourdhui-cibles-barre');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('aujourdhui-cibles-barre');

// La zone de toucher d'un bouton, comme le robot chaque-bouton : les points où le DOIGT tombe sur lui (elementFromPoint),
// le long de la ligne et de la colonne qui passent par son centre — son `::after` compte, ce que ses voisins recouvrent non.
const MESURER_CHOIX = () => [...document.querySelectorAll('.n-heros-action .n-segmente-choix, [data-journee-pilotage] .n-segmente-choix')].filter((e) => e.getClientRects().length).map((e) => {
  e.scrollIntoView({ block: 'center' });
  const b = e.getBoundingClientRect(); const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
  const sur = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  let l = 0, h = 0; for (let x = b.left - 30; x <= b.right + 30; x++) if (sur(x, cy)) l++; for (let y = b.top - 30; y <= b.bottom + 30; y++) if (sur(cx, y)) h++;
  return { texte: e.textContent.trim(), l, h };
});
const CHEVAUCHE = () => {
  const barres = [...document.querySelectorAll('.n-barre-titre[data-n-reduit]')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height > 0);
  const out = [];
  for (const barre of barres) {
    const c = barre.querySelector('.n-barre-centre'); if (!c || !c.textContent.trim()) continue;
    // la boîte du TEXTE (le centre peut être plus large que son texte)
    const rg = document.createRange(); rg.selectNodeContents(c); const tb = rg.getBoundingClientRect(); const cb = c.getBoundingClientRect();
    const tx = { left: Math.max(tb.left, cb.left), right: Math.min(tb.right, cb.right), top: tb.top, bottom: tb.bottom };
    const gestes = [...barre.querySelectorAll('.n-barre-droite button, .n-barre-droite a, .n-barre-gauche button')].filter((x) => x.getClientRects().length);
    for (const g of gestes) { const b = g.getBoundingClientRect(); const dx = Math.min(tx.right, b.right) - Math.max(tx.left, b.left); const dy = Math.min(tx.bottom, b.bottom) - Math.max(tx.top, b.top);
      if (dx > 1 && dy > 1) out.push({ titre: c.textContent.trim(), geste: g.getAttribute('aria-label') || g.textContent.trim(), dx: Math.round(dx) }); }
    out.push({ ok: true, titre: c.textContent.trim(), gestes: gestes.length });
  }
  return out;
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of ['tel', 'ordi']) {
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, B.fabriquer());
      await B.demarrer(pg, ICI, 'journee');
      await pg.waitForSelector('.n-segmente-choix', { timeout: 20000 }).catch(() => {});
      const choix = await pg.evaluate(MESURER_CHOIX);
      const petits = choix.filter((c) => c.l < 44 || c.h < 44);
      if (vue === 'tel') J.dit(vue, 'C1 · choix de période du héros ≥ 44 × 44 px au doigt', choix.length > 0 && !petits.length, choix.length ? choix.map((c) => `${c.texte} ${c.l}×${c.h}`).join(', ') : 'aucun choix trouvé');
      {   // C5 · « Cartes d'Aujourd'hui » : au CLAVIER, « Descendre · X » (bouton lu) se MONTRE (≥ 44 px) et déplace la carte
        const ouvrir = pg.locator('[data-v2-perso]').first();
        if (!(await ouvrir.count())) J.dit(vue, 'C5 · Cartes d’Aujourd’hui : « Descendre » visible au clavier', false, '« Personnaliser » pas trouvé');
        else {
          await ouvrir.click(); await pg.waitForSelector('[data-v2-feuille-perso] .n-ordre-poignee', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(500);
          const avant = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-feuille-perso] .n-ordre-element .n-ordre-nom')].map((e) => e.textContent).slice(0, 3).join(' / '));
          await pg.evaluate(() => { const p = document.querySelector('[data-v2-feuille-perso] .n-ordre-poignee'); if (p) p.focus(); });
          await pg.keyboard.press('Tab'); await pg.waitForTimeout(250);
          const f = await pg.evaluate(() => { const e = document.activeElement; if (!e) return null; const b = e.getBoundingClientRect(); return { txt: (e.textContent || '').trim(), l: Math.round(b.width), h: Math.round(b.height), lu: e.classList.contains('n-lu-seul'), vu: b.top >= 0 && b.bottom <= innerHeight }; });
          const okVu = !!f && f.lu && /·/.test(f.txt) && f.h >= 44 && f.l >= 44 && f.vu;
          J.dit(vue, 'C5 · Cartes d’Aujourd’hui : « Descendre » visible au clavier (≥ 44 px)', okVu, f ? `« ${f.txt} » ${f.l}×${f.h}` : 'aucun focus');
          if (okVu) await pg.screenshot({ path: path.join(SORTIE, `${vue}-perso-clavier.png`) });
          await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
          const apres = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-feuille-perso] .n-ordre-element .n-ordre-nom')].map((e) => e.textContent).slice(0, 3).join(' / '));
          J.dit(vue, 'C5 · … et Entrée déplace la carte', !!avant && apres !== avant, `${avant} ⇒ ${apres}`);
          await pg.keyboard.press('Enter').catch(() => {});   // la carte revient (Monter n'est pas garanti au même rang) — l'écran est refermé par Échap
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
        }
      }
      for (const [ecran, q] of [['journee', 'C2 · Aujourd’hui'], ['ventes', 'C3 · Ventes']]) {
        if (ecran !== 'journee') await B.aller(pg, ecran, 3500);
        // défiler l'écran (le défileur de la coque, sinon la fenêtre) jusqu'à ce que le petit titre apparaisse
        await pg.evaluate(() => { const d = document.querySelector('.n-coque-ecran'); for (const e of [d, document.scrollingElement]) if (e) e.scrollTop = 900; window.scrollTo(0, 900); });
        await pg.waitForTimeout(900);
        const r = await pg.evaluate(CHEVAUCHE);
        const ko = r.filter((x) => !x.ok); const vus = r.filter((x) => x.ok);
        if (!vus.length) { J.dit(vue, q + ' : petit titre jamais sous un geste', vue === 'ordi', vue === 'ordi' ? 'barre sans petit titre à l’ordinateur (titre dans la page)' : 'petit titre pas apparu (défilement ?)'); continue; }
        J.dit(vue, q + ' : petit titre jamais sous un geste', !ko.length, ko.length ? ko.map((x) => `« ${x.titre} » sous « ${x.geste} » (${x.dx} px)`).join(' ; ') : vus.map((x) => `« ${x.titre} », ${x.gestes} gestes`).join(' ; '));
        await pg.screenshot({ path: path.join(SORTIE, `${vue}-${ecran}-barre.png`) });
      }
      if (vue === 'tel') {   // C4 · Achats : « À retirer · 0 » touché, rien à retirer ⇒ la phrase le dit (avant : rien ne bougeait)
        await B.aller(pg, 'achats', 5000);
        const c = pg.locator('[data-fu-case="retirer"]').first();
        const n = await c.innerText().catch(() => '');
        if (!/(^|\D)0(\D|$)/.test(n)) J.dit(vue, 'C4 · Achats : « À retirer · 0 » dit qu’il n’y a rien', false, 'case pas trouvée ou pas à 0 : « ' + n.replace(/\s+/g, ' ') + ' »');
        else {
          await c.tap().catch(() => {}); await pg.waitForTimeout(700);
          const dit = await pg.evaluate(() => document.body.innerText.includes('Aucun colis à retirer.'));
          J.dit(vue, 'C4 · Achats : « À retirer · 0 » dit qu’il n’y a rien', dit, dit ? 'phrase vue' : 'touché : rien ne change');
          await pg.screenshot({ path: path.join(SORTIE, `${vue}-achats-retirer.png`) });
        }
      }
      const err = JJ.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
      J.dit(vue, 'aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'déroulé', false, e && e.stack); }
  await nav.close(); srv.close();
  process.exitCode = J.fin(SORTIE) ? 1 : 0;
})();
