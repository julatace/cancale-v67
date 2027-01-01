// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCESSIBILITÉ DES FEUILLES ET DES SOUS-ÉCRANS » (16 nov., lot bancs-rouges-b, mission 55)
//  Suite d'`accessibilite.cjs` (2026-11-11-accessibilite.md) et du reste dit par
//  2026-11-14-ergonomie-gestes.md (« Focus et retour au même défilement après une feuille : pas mesurés »).
//  Socle `_a11y.cjs` : données INVENTÉES (un compte Vinted, quatre annonces, ventes, une annonce
//  Leboncoin / eBay / Vestiaire), aucune fx/, aucune écriture réelle. 390 px tactile et 1512 px, clair ET sombre.
//
//  A. axe-core (WCAG 2.0/2.1 A et AA + aria-allowed-role, aria-dialog-name ; « serious »/« critical » ROUGES)
//     DANS : l'atelier Republier (Annonces → Republier), « Publier ailleurs » (Leboncoin), une catégorie de
//     Paramètres (« Ventes et colis ») et la feuille d'un de ses réglages, le centre d'aide (`vrm:aide`).
//  F. Fermer rend la main là où elle était : la fiche d'une annonce ouverte depuis la liste défilée, puis fermée
//     (croix au doigt, Échap au clavier) ⇒ le défilement est le même (± 4 px) et le focus revient sur la
//     rangée touchée ; même chose pour une catégorie de Paramètres et son « ‹ Paramètres ».
//  BANC_PORT, BANC_DIST, BANC_CAPTURES, BANC_LARGEUR=390|1512, BANC_SEUL=A|F, BANC_DUMP=1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const SEUL = process.env.BANC_SEUL || '';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const dialogues = (pg) => pg.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length);
const toucher = async (pg, sel, tel) => { const l = pg.locator(sel).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); if (tel) await l.tap({ timeout: 10000 }); else await l.click({ timeout: 10000 }); };

// A — les feuilles et vues à passer à axe.
const CIBLES = [
  // (29 nov., finitions-29) L'atelier Republier vit dans le panneau de l'extension depuis le 20 nov. (« Toute action se fait
  // dans l'extension », docs/passation/2026-11-20-actions-extension.md : ateliers retirés de l'app) ; ce qui en reste dans
  // l'app est le segment « Republier » d'Annonces (src/natif/ecrans/Annonces.jsx, `data-eg-segment="arepublier"`), qui
  // choisit les annonces et ouvre l'atelier de l'extension. C'est LUI qu'on passe à axe.
  { id: 'republier', nom: 'Annonces · segment « Republier »', tab: 'annonces', ctx: '.vrm-main',
    // À l'ordinateur, le tableau de travail porte ce choix dans son filtre « Ancienneté » (AnnoncesEgalite.jsx, `dort:arepublier`).
    ouvrir: async (pg, tel) => {
      if (tel) await toucher(pg, '[data-eg-segment="arepublier"]', tel);
      // (21 déc., niveau Revolut) le filtre « Ancienneté » vit dans le menu « Filtres » unique quand il existe.
      else { await toucher(pg, (await pg.locator('[data-tt-ouvre="filtres"]').count()) ? '[data-tt-ouvre="filtres"]' : '[data-tt-filtre="dort"]', false); await toucher(pg, '[data-tt-filtre-choix="dort:arepublier"]', false); }
      await pg.waitForSelector('[data-eg-ecran][data-eg-etat="arepublier"]', { timeout: 15000 });
    },
    pret: (pg) => pg.evaluate(() => !!document.querySelector('[data-eg-ecran][data-eg-etat="arepublier"]')) },
  { id: 'publier-ailleurs', nom: '« Publier ailleurs » (Leboncoin)', tab: 'annonces', ctx: '[role="dialog"]',
    ouvrir: (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:publier-ailleurs', { detail: { site: 'leboncoin' } }))) },
  { id: 'parametres-categorie', nom: 'Paramètres · catégorie « Ventes et colis »', tab: 'settings', ctx: '.vrm-main', seulTel: true,
    ouvrir: async (pg, tel) => { await toucher(pg, '[data-categorie-ouvrir="ventes"]', tel); await pg.waitForSelector('[data-categorie-ouverte]:not([data-categorie-ouverte=""])', { timeout: 10000 }); },
    pret: (pg) => pg.evaluate(() => !!document.querySelector('[data-categorie-ouverte]:not([data-categorie-ouverte=""])')) },
  // (Paramètres, 15 nov. : un réglage s'ouvre dans SON sous-écran, pas une feuille.)
  { id: 'parametres-reglage', nom: 'Paramètres · sous-écran « Imprimante et bordereaux »', tab: 'settings', ctx: '.vrm-main',
    ouvrir: async (pg, tel) => {
      if (tel) { await toucher(pg, '[data-categorie-ouvrir="ventes"]', tel); await pg.waitForSelector('[data-categorie-ouverte]:not([data-categorie-ouverte=""])', { timeout: 10000 }); }
      // (17 déc., accessibilite-17dec A-12) Le v4 nomme la rangée « Imprimante » : le texte « Imprimante et bordereaux » ne
      // trouvait plus rien (fin du délai, sous-écran jamais mesuré). Sa clé `data-sous-ouvrir="imprimante"` d'abord, le texte en repli.
      const b = pg.locator('.vrm-main [data-sous-ouvrir="imprimante"], .vrm-main button:has-text("Imprimante et bordereaux")').filter({ visible: true }).first();
      await b.scrollIntoViewIfNeeded().catch(() => {}); if (tel) await b.tap(); else await b.click();
      await pg.waitForSelector('[data-sous-ecran-ouvert]:not([data-sous-ecran-ouvert=""])', { timeout: 10000 });
    },
    pret: (pg) => pg.evaluate(() => !!document.querySelector('[data-sous-ecran-ouvert]:not([data-sous-ecran-ouvert=""])')) },
  { id: 'centre-aide', nom: 'centre d’aide', tab: 'journee', ctx: '[role="dialog"]',
    ouvrir: (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aide', { detail: { ecran: 'journee' } }))) },
];

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  const largeurs = [390, 1512].filter((l) => !process.env.BANC_LARGEUR || String(l) === process.env.BANC_LARGEUR);
  try {
    for (const largeur of largeurs) for (const sombre of [false, true]) {
      const tel = largeur < 700;
      const T = `${tel ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}`;
      if (!SEUL || SEUL === 'A') for (const C of CIBLES) {
        if (C.seulTel && !tel) continue;
        await essaie(`${T} ${C.nom}`, async () => {
          const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: C.tab, attente: 6000 });
          try {
            await pg.waitForSelector('.vrm-main', { timeout: 90000 }).catch(() => {});   // machine chargée : l'app d'abord
            await dormir(1500);
            const avant = await dialogues(pg);
            await C.ouvrir(pg, tel);
            await dormir(1500);
            const ouverte = C.pret ? await C.pret(pg) : (await dialogues(pg)) > avant;
            dit(ouverte, `${T} A ${C.nom} s’ouvre`);
            await A.capture(pg, `feuilles-${C.id}-${largeur}-${sombre ? 'sombre' : 'clair'}`);
            if (ouverte) A.juger(T, C.nom, await A.axe(pg, C.ctx));
            // 44 px au doigt DANS la feuille (l'écran dessous a son propre banc ; la plaque N° des rangées d'Annonces
            // est un point « à trancher » par Julien, 15 nov.).
            if (ouverte && tel && !sombre && C.ctx === '[role="dialog"]') {
              const p = (await A.petitesCibles(pg, '[role="dialog"]'));
              dit(p.length === 0, `${T} ${C.nom} · chaque bouton de la feuille offre 44 × 44 px au doigt`, `${p.length} : ` + p.slice(0, 5).join(' ║ '));
            }
            // (17 déc., accessibilite-17dec A-20) Le sous-écran Imprimante aussi : ses choix S / L (texte du tampon) faisaient 40 et 38 px.
            if (ouverte && tel && !sombre && C.id === 'parametres-reglage') {
              // Mesuré en haut, puis la section du tampon amenée à l'écran (à ~2 500 px, hors de la zone que petitesCibles regarde).
              const racine = '[data-sous-ecran-ouvert]:not([data-sous-ecran-ouvert=""])';
              const p1 = await A.petitesCibles(pg, racine);
              await pg.evaluate(() => { const e = document.querySelector('[data-tampons-texte]'); if (e) e.scrollIntoView({ block: 'center' }); });
              await dormir(400);
              const p = [...new Set([...p1, ...(await A.petitesCibles(pg, racine))])];
              dit(p.length === 0, `${T} ${C.nom} · chaque bouton du sous-écran offre 44 × 44 px au doigt`, `${p.length} : ` + p.slice(0, 5).join(' ║ '));
            }
            dit(errs.length === 0, `${T} ${C.nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
          } finally { await ctx.close(); }
        });
      }
      if (sombre || (SEUL && SEUL !== 'F')) continue;
      // F1 — la fiche d'une annonce, ouverte depuis la liste DÉFILÉE, puis fermée.
      await essaie(`${T} F1 fiche d’une annonce`, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'annonces', attente: 6000 });
        try {
          await pg.waitForSelector('.vrm-main', { timeout: 90000 }).catch(() => {});
          // (29 nov., finitions-29) Annonces est l'écran natif « à égalité » depuis le 19 nov. (src/ecrans/AnnoncesEgalite.jsx) :
          // une rangée = `[data-eg-article]`, son corps (le bouton qui ouvre la fiche) = `.n-ar-corps`.
          const rangee = '[data-eg-article][data-eg-sites*="vinted"]';
          await pg.waitForSelector(rangee, { timeout: 20000 });
          // La DERNIÈRE rangée, amenée au milieu : la page est défilée (une liste courte : on fait de la place en bas).
          const avant = await pg.evaluate((q) => { const l = [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 30); const e = l[l.length - 1];
            const pied = document.createElement('div'); pied.style.height = '1600px'; pied.setAttribute('data-banc-pied', ''); (document.querySelector('.vrm-main') || document.body).appendChild(pied);
            e.setAttribute('data-banc-rangee', ''); e.scrollIntoView({ block: 'center' }); return { y: Math.round(scrollY), y2: Math.round((document.scrollingElement || document.documentElement).scrollTop), mainY: Math.round(((document.querySelector('.vrm-main') || {}).scrollTop) || 0) }; }, rangee);
          await dormir(400);
          const defile = () => { const m = document.querySelector('.vrm-main'); return Math.round(Math.max(scrollY, (document.scrollingElement || document.documentElement).scrollTop, m ? m.scrollTop : 0)); };
          const pos0 = await pg.evaluate((f) => ({ y: (0, eval)(f)(), top: Math.round(document.querySelector('[data-banc-rangee]').getBoundingClientRect().top) }), defile.toString());
          const d0 = await dialogues(pg);
          // Le corps de la rangée (son titre), au doigt ou à la souris : c'est le geste de Julien.
          // Téléphone : le corps de la carte (`.n-ar-corps`) ; ordinateur : la ligne du tableau de travail elle-même.
          const cible = tel ? pg.locator('[data-banc-rangee] .n-ar-corps') : pg.locator('[data-banc-rangee]');
          const dessus = await cible.evaluate((e) => { const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h ? (h === e || e.contains(h) ? 'elle' : String(h.className || h.tagName).slice(0, 80)) : 'rien'; }).catch(() => '?');
          if (dessus !== 'elle') console.log('     (F1) au point de la rangée : ' + dessus);
          await A.capture(pg, `feuilles-F1-avant-${largeur}`);
          // Toucher le TITRE de la rangée (en haut, au milieu : ni la photo, ni le prix, ni la plaque N° qui est un bouton).
          const bb = await cible.boundingBox();
          if (tel) await cible.tap({ position: { x: Math.round(bb.width * 0.45), y: Math.round(bb.height * 0.3) } }); else await pg.mouse.click(bb.x + bb.width * 0.45, bb.y + bb.height * 0.3);
          const ouverte = await pg.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).length > n, d0, { timeout: 25000 }).then(() => true).catch(() => false);
          // (1er janv.) La FICHE, pas n'importe quelle fenêtre : toucher la photo d'une carte ouvrait la photo en grand, et ce contrôle restait vert.
          const quoi = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).map((e) => (e.matches('.n-fiche, .n-poussee') ? 'fiche' : e.getAttribute('aria-label') || e.className)).join(' · '));
          dit(ouverte && /fiche/.test(quoi), `${T} F1 toucher la rangée ouvre la fiche`, quoi || JSON.stringify(avant));
          if (!ouverte) return;
          await dormir(600);
          // La fiche est une page poussée (`n-poussee`, role=dialog) : son retour est « ‹ » dans SA barre.
          if (tel) await toucher(pg, '[role="dialog"] [data-feuille-croix], [role="dialog"] .n-barre-retour', true); else await pg.keyboard.press('Escape');
          await pg.waitForFunction((n) => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length).length <= n, d0, { timeout: 8000 }).catch(() => {});
          await dormir(700);
          const apres = await pg.evaluate(() => { const r = document.querySelector('[data-banc-rangee]'); const a = document.activeElement;
            const m = document.querySelector('.vrm-main');
            return { y: Math.round(Math.max(scrollY, (document.scrollingElement || document.documentElement).scrollTop, m ? m.scrollTop : 0)), top: r ? Math.round(r.getBoundingClientRect().top) : null, focus: !!(r && a && (a === r || r.contains(a))), actif: a ? (a.outerHTML || '').replace(/\s+/g, ' ').slice(0, 90) : '' }; });
          // Le MÊME défilement : la position de défilement est rendue (± 4 px) — une rangée qui a bougé parce que
          // du contenu AU-DESSUS a changé pendant que la fiche était ouverte (lectures) n'est pas un défilement perdu.
          dit(Math.abs(apres.y - pos0.y) <= 4 || Math.abs(apres.top - pos0.top) <= 4, `${T} F1 fermée, la liste est au MÊME défilement (± 4 px)`, JSON.stringify({ avant: pos0, apres: { y: apres.y, top: apres.top } }));
          dit(apres.focus, `${T} F1 fermée, le focus revient sur la rangée touchée`, apres.actif);
          await A.capture(pg, `feuilles-F1-${largeur}`);
          dit(errs.length === 0, `${T} F1 aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); }
      });
      // F2 — une catégorie de Paramètres (téléphone : un sous-écran), puis « ‹ Paramètres ».
      if (tel) await essaie(`${T} F2 catégorie de Paramètres`, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'settings', attente: 6000 });
        try {
          await pg.waitForSelector('.vrm-main', { timeout: 90000 }).catch(() => {});
          const cat = '[data-categorie-ouvrir="donnees"], [data-categorie-ouvrir]';
          await pg.waitForSelector('[data-categorie-ouvrir]', { timeout: 15000 });
          const pos0 = await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length); const e = l[l.length - 1]; e.setAttribute('data-banc-cat', ''); e.scrollIntoView({ block: 'center' }); return null; });
          void pos0; void cat;
          await dormir(400);
          const p0 = await pg.evaluate(() => ({ y: Math.round(scrollY), top: Math.round(document.querySelector('[data-banc-cat]').getBoundingClientRect().top), cle: document.querySelector('[data-banc-cat]').getAttribute('data-categorie-ouvrir') }));
          await pg.locator('[data-banc-cat]').tap();
          await pg.waitForSelector('[data-categorie-ouverte]:not([data-categorie-ouverte=""])', { timeout: 10000 });
          await dormir(500);
          // (29 nov.) Le retour d'une catégorie est dans la barre du haut (`data-n-retour-reglages`, App.jsx, 24 nov. : la page
          // est une entrée d'historique) ; celui de la page (`data-categorie-retour`) n'est plus montré au téléphone.
          await toucher(pg, '[data-categorie-retour], .n-barre-retour[data-n-retour-reglages]', true);
          await pg.waitForFunction(() => !document.querySelector('[data-categorie-ouverte]:not([data-categorie-ouverte=""])'), null, { timeout: 8000 }).catch(() => {});
          await dormir(700);
          const ap = await pg.evaluate((cle) => { const r = document.querySelector(`[data-categorie-ouvrir="${cle}"]`); const a = document.activeElement;
            return { y: Math.round(scrollY), top: r ? Math.round(r.getBoundingClientRect().top) : null, focus: !!(r && a && (a === r || r.contains(a))), actif: a ? (a.outerHTML || '').replace(/\s+/g, ' ').slice(0, 90) : '' }; }, p0.cle);
          dit(ap.top != null && Math.abs(ap.top - p0.top) <= 4, `${T} F2 « ‹ Paramètres » revient au MÊME défilement (la catégorie « ${p0.cle} » au même endroit, ± 4 px)`, JSON.stringify({ avant: p0, apres: { y: ap.y, top: ap.top } }));
          dit(ap.focus, `${T} F2 et le focus revient sur la catégorie ouverte`, ap.actif);
          await A.capture(pg, `feuilles-F2-${largeur}`);
          dit(errs.length === 0, `${T} F2 aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); }
      });
    }
  } finally { await b.close(); A.srv.close(); }
  const { ok, ko } = A.compte();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
