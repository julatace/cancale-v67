// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE N° D'UNE FACTURE ACCEPTE LES LETTRES » (4 déc., audit-site-3 — robot chaque-bouton, Argent → Factures →
//  « Créer une facture » / « + Nouvelle facture » : le champ « N° d'étiquetage » était `type="number"` ; il refusait « B125 » (un N° d'archive,
//  migration 013, §5) et avalait la virgule).
//  Vrai `dist/`, vendeur inventé (`_base-volume.cjs`). 390 tactile et 1512 : ouvrir la feuille, taper « B125 », puis « 1280 »
//  ⇒ le champ garde exactement ce qui est tapé ; la date de vente est celle du jour, au format du champ (« 04/12/2026 »
//  le laissait vide) ; « 12,50 » garde sa virgule et la facture dit 12,50 € ; le mois de « Facturation électronique » ≥ 44 px. `BANC_DIST=<dist d'avant>` : rouge sur origin/main.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'facture-numero');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('facture-numero');

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const { ctx, pg, J } = await B.ouvrir(nav, vue, B.fabriquer());
      // (30 déc.) Argent attend l'offre LUE (sinon « VRM n'a pas pu lire ton offre », ni Factures ni son formulaire) : ce banc joue
      // Julien, le PROPRIÉTAIRE abonné — la réponse d'abonnement que son serveur rend (avec `plan`), après la route générique.
      await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);
      try {
        await B.demarrer(pg, ICI, 'argent');
        // Le segment « Factures » d'Argent (comme un toucher).
        // (8 déc., Argent v3) au téléphone, les pages d'Argent sont la liste sous le panneau (`data-arg-page-v3`), plus un segment.
        // (9 déc., v4) La pilule « Factures » de la v3 (dès 760 px) ; au téléphone, la rangée « Factures » de la feuille « ⋯ » d'Argent.
        const SEG = 'button[role="radio"]:has-text("Factures"):visible, [data-arg-page-v3="factures"]:visible, [data-arg-pilule="page"][data-section="factures"]:visible';
        // (10 déc. après-midi, Argent v4 à l'ordinateur) Le même « ⋯ » est posé à droite des pilules d'Argent (`data-arg-v4-plus`) :
        // Factures s'y ouvre comme au téléphone (même feuille, même rangée) — la garantie est la même : Factures joignable, son formulaire juste.
        let seg = await pg.waitForSelector(`${SEG}, [data-v4-rond="menu"]:visible, [data-arg-v4-plus]:visible`, { timeout: 20000 }).catch(() => null);
        if (seg && await seg.evaluate((e) => e.matches('[data-v4-rond="menu"], [data-arg-v4-plus]'))) {
          await seg.click().catch(() => {});
          seg = await pg.waitForSelector('[data-arg-v4-feuille] [data-arg-page-v3="factures"]:visible', { timeout: 10000 }).catch(() => null);
        }
        // (20 déc.) Chaque geste attend son ÉTAT (l'écran, la feuille, le texte), plus un délai fixe : sur une machine chargée, 2,5 s ne
        // suffisaient pas toujours (une fois sur trois). Les règles jugées sont les mêmes.
        if (seg) { await seg.click().catch(() => {}); await pg.waitForSelector('[data-fac-v4-autre="electronique"]:visible, button:has-text("Facturation électronique"):visible', { timeout: 30000 }).catch(() => {}); }
        // (9 déc., maquette v4 15) Au téléphone, la facturation électronique s'ouvre de SA rangée de Factures (feuille) ; la même carte.
        const rangeeFe = await pg.$('[data-fac-v4-autre="electronique"]:visible');
        if (rangeeFe) { await rangeeFe.click().catch(() => {}); }
        // « Facturation électronique » : le choix du mois fait 44 px au doigt (il en faisait 40).
        const fe = await pg.waitForSelector('button:has-text("Facturation électronique"):visible', { timeout: 30000 }).catch(() => null);
        if (fe) {
          await fe.click(); const sel = await pg.waitForSelector('[data-fe-mois]', { timeout: 10000 }).catch(() => null);
          const h = sel ? await sel.evaluate((e) => Math.round(e.getBoundingClientRect().height)) : null;
          dit(vue, 'Facturation électronique : le choix du mois fait au moins 44 px', h != null && h >= 44, String(h));
          const x = await pg.$('.n-portail button[aria-label^="Fermer"]:visible, [role="dialog"] button[aria-label^="Fermer"]:visible, .n-feuille button[aria-label^="Fermer"]:visible');
          if (x) await x.click().catch(() => {}); else await pg.keyboard.press('Escape').catch(() => {});
          await pg.waitForSelector('[data-fe-mois]', { state: 'detached', timeout: 5000 }).catch(() => {});
          if (await pg.$('[data-fe-mois]')) { await pg.evaluate(() => history.back()); await pg.waitForSelector('[data-fe-mois]', { state: 'detached', timeout: 5000 }).catch(() => {}); }
        } else dit(vue, 'Argent → Factures : « Facturation électronique » est là', false);
        // (9 déc., v4) La feuille de la facturation électronique (ouverte de SA rangée) se referme, comme Julien, avant le « + ».
        for (let i = 0; i < 3 && await pg.locator('[data-fac-v4-electronique-feuille]:visible').count(); i++) {
          const xf = await pg.$('[data-fac-v4-electronique-feuille] .n-feuille-croix:visible');
          if (xf) await xf.click().catch(() => {}); else await pg.keyboard.press('Escape').catch(() => {});
          await pg.waitForSelector('[data-fac-v4-electronique-feuille]', { state: 'hidden', timeout: 5000 }).catch(() => {});
        }
        // (9 déc., maquette v4 15) au téléphone, « Créer une facture » est le rond « + » de la tête de Factures (le même formulaire).
        const bouton = await pg.waitForSelector('button:has-text("Créer une facture"):visible, button[data-fac-v4-nouvelle]:visible', { timeout: 30000 }).catch(() => null);
        dit(vue, 'Argent → Factures : « Créer une facture » est là', !!bouton);
        if (!bouton) continue;
        await bouton.click();
        const champ = await pg.waitForSelector('[role="dialog"] input >> nth=0', { timeout: 10000 }).catch(() => null);
        dit(vue, 'la feuille « Nouvelle facture » s’ouvre avec son premier champ (le N°)', !!champ);
        if (!champ) continue;
        for (const texte of ['B125', '1280']) {
          await champ.fill('').catch(() => {});
          await champ.click(); await pg.keyboard.type(texte, { delay: 20 });
          const v = await champ.inputValue().catch(() => null);
          dit(vue, `taper « ${texte} » dans le N° ⇒ le champ garde « ${texte} »`, v === texte, JSON.stringify(v));
        }
        // La date de vente : le jour même, au format du champ (sinon il s'affiche vide).
        const date = await pg.evaluate(() => { const i = document.querySelector('[role="dialog"] input[type="date"]'); return i ? i.value : null; });
        const d = new Date(), jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        dit(vue, 'la date de vente est pré-remplie (le jour même, lisible par le champ date)', date === jour, JSON.stringify({ date, jour }));
        // Le prix de vente « 12,50 » (virgule française) garde sa décimale, et la facture créée dit 12,50 €.
        const prix = await pg.$('[role="dialog"] [data-facture-prix], [role="dialog"] input[placeholder="38.00"], [role="dialog"] input[placeholder="38,00"]');
        if (prix) { await prix.fill('').catch(() => {}); await prix.click(); await pg.keyboard.type('12,50', { delay: 20 }); }
        const vp = prix ? await prix.inputValue().catch(() => null) : null;
        dit(vue, 'taper « 12,50 » dans le prix de vente ⇒ la virgule reste', vp === '12,50', JSON.stringify(vp));
        await pg.screenshot({ path: path.join(SORTIE, `facture-${vue}.png`) }).catch(() => {});
        const champs = await pg.$$('[role="dialog"] input');
        if (champs[1]) { await champs[1].fill('Baskets de test'); }
        await champ.fill('1280');
        const creer = await pg.$('[role="dialog"] button:has-text("Créer la facture")');
        if (creer) { await creer.click(); await pg.waitForSelector('[role="dialog"] button:has-text("Créer la facture")', { state: 'detached', timeout: 15000 }).catch(() => {}); }
        const ouverte = await pg.$('[role="dialog"] button:has-text("Créer la facture")');
        // (9 déc., v4 au téléphone, maquette 15) La page Factures liste les pièces ÉMISES ; une facture créée à la main vit dans
        // « Factures reçues » (sa rangée ouvre SA feuille, la même liste qu'hier) : on y va comme Julien, puis la même règle.
        if (!ouverte) { const r = pg.locator('[data-fac-v4-autre="recues"]').filter({ visible: true }).first();
          if (await r.count()) { await r.click().catch(() => {}); await pg.waitForSelector('[data-fac-v4-recues-feuille]', { state: 'visible', timeout: 15000 }).catch(() => {}); } }
        await pg.waitForFunction(() => /12,50\s*€|1\s?250,00\s*€/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        const montre = await pg.evaluate(() => /12,50\s*€/.test(document.body.innerText) && !/1\s?250,00\s*€/.test(document.body.innerText));
        dit(vue, 'la facture est créée à 12,50 € (jamais 1 250 €)', !ouverte && montre, JSON.stringify({ ouverte: !!ouverte, montre }));
        const err = J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
        dit(vue, 'aucune erreur de page', err.length === 0, err.join(' ¦ '));
      } finally { await ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exitCode = fin(SORTIE) ? 1 : 0;
}
main().catch((e) => { console.error('facture-numero : ' + (e && e.stack || e)); process.exitCode = 2; });
