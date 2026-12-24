// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES : ÉCHAP NE FERME QUE LA COUCHE DU DESSUS » (4 déc., chantier audit-site-1 — trouvé par le robot chaque-bouton,
//  « retour-ailleurs »). Données INVENTÉES (_base-volume.cjs), écritures interceptées, vrai build.
//   E1 · (1512) une vente ouverte dans le volet, « Où est-elle ? » ouvre sa feuille ; Échap ferme la FEUILLE, la vente reste
//        ouverte ; un second Échap ferme le volet. (Avant : le volet, écouté en capture, se fermait avec la feuille.)
//   E2 · (1512 et 390) « Relier un achat à … » ouvre l'atelier ; un achat touché pose la question « Relier N°… ? » ; Échap
//        ferme la QUESTION, l'atelier reste ouvert (comme « Annuler »). (Avant : tout l'atelier se fermait, le choix perdu.)
//   E3 · (1512) dans l'atelier, Filtres → prix « De » : « 12,50 » tapé au clavier reste « 12,50 » (avant : « 1250 », la virgule
//        mangée à chaque frappe par le nettoyage du choix).
//  BANC_DIST=<dist d'avant> pour prouver le rouge.   Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'ventes-echap-couches');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('ventes-echap-couches');

const COUCHES = () => [...document.querySelectorAll('.n-feuille,[role=dialog],[role=alertdialog],[aria-modal=true]')]
  .filter((e) => e.getBoundingClientRect().height > 40 && !e.closest('[hidden],[inert]') && getComputedStyle(e).visibility !== 'hidden')
  .map((e) => (e.getAttribute('role') || 'feuille') + ':' + (e.getAttribute('aria-label') || (e.querySelector('h1,h2,h3') || {}).textContent || '').trim().slice(0, 40));
const VENTE_OUVERTE = () => [...document.querySelectorAll('#vrm-contenu [aria-current=page],#vrm-contenu [aria-current=true]')].length > 0;

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of ['ordi', 'tel']) {
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, B.fabriquer());
      await B.demarrer(pg, ICI, 'ventes'); await pg.waitForTimeout(2500);
      if (vue === 'ordi') {   // E1
        await pg.locator('tr', { hasText: 'New Balance xt-6' }).first().locator('td').nth(2).click().catch(() => {}); await pg.waitForTimeout(1200);
        const ouverte = await pg.evaluate(VENTE_OUVERTE);
        const ou = pg.locator('button', { hasText: 'Où est l’article ?' }).first();
        if (!ouverte || !(await ou.count())) J.dit(vue, 'E1 · Échap ferme « Où est le N° », la vente reste ouverte', false, 'vente pas ouverte dans le volet ou « Où est-elle ? » absent');
        else {
          await ou.click(); await pg.waitForTimeout(1200);
          const avec = await pg.evaluate(COUCHES);
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(1000);
          const apres = await pg.evaluate(COUCHES), reste = await pg.evaluate(VENTE_OUVERTE);
          J.dit(vue, 'E1 · Échap ferme « Où est le N° », la vente reste ouverte', avec.length > 0 && apres.length === 0 && reste, `ouvert : ${avec.join(', ') || 'rien'} ⇒ après Échap : ${apres.join(', ') || 'aucune feuille'}, vente ${reste ? 'toujours ouverte' : 'FERMÉE'}`);
          await pg.screenshot({ path: path.join(SORTIE, `${vue}-E1.png`) });
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
          const ferme = !(await pg.evaluate(VENTE_OUVERTE));
          J.dit(vue, 'E1 · … et un second Échap ferme la vente', ferme, ferme ? 'volet fermé' : 'volet resté ouvert');
        }
      }
      {   // E2
        const relier = pg.locator('button[aria-label^="Relier un achat à"]').first();
        if (!(await relier.count())) { J.dit(vue, 'E2 · Échap ferme la question, l’atelier reste', vue === 'tel', vue === 'tel' ? 'pas de « Relier un achat à » sur la liste du téléphone (le geste vit dans la fiche)' : '« Relier un achat à » absent'); }
        else {
          await relier.scrollIntoViewIfNeeded().catch(() => {}); await relier.click(); await pg.waitForTimeout(1500);
          const achat = pg.locator('[role=dialog] button', { hasText: 'vendeur_1' }).first();
          if (!(await achat.count())) J.dit(vue, 'E2 · Échap ferme la question, l’atelier reste', false, 'aucun achat dans l’atelier : ' + (await pg.evaluate(COUCHES)).join(', '));
          else {
            await achat.click(); await pg.waitForTimeout(900);
            const q = await pg.evaluate(() => !!document.querySelector('[data-glisser-question]'));
            await pg.screenshot({ path: path.join(SORTIE, `${vue}-E2-question.png`) });
            await pg.keyboard.press('Escape'); await pg.waitForTimeout(900);
            const r = await pg.evaluate(() => ({ q: !!document.querySelector('[data-glisser-question]'), atelier: [...document.querySelectorAll('[role=dialog]')].some((d) => /Relier achats et ventes/.test(d.getAttribute('aria-label') || d.textContent)) }));
            J.dit(vue, 'E2 · Échap ferme la question, l’atelier reste', q && !r.q && r.atelier, `question posée : ${q ? 'oui' : 'NON'} ⇒ après Échap : question ${r.q ? 'encore là' : 'fermée'}, atelier ${r.atelier ? 'ouvert' : 'FERMÉ'}`);
            if (vue === 'ordi' && r.atelier) {   // E3 · Filtres de l'atelier : « 12,50 » tapé reste « 12,50 »
              const f = pg.locator('[data-rf-ouvrir], [role=dialog] button', { hasText: 'Filtres' }).first();
              await f.click().catch(() => {}); await pg.waitForTimeout(700);
              const champ = pg.locator('[data-rf-prix="min"]').first();
              if (!(await champ.count())) J.dit(vue, 'E3 · Filtre prix : « 12,50 » reste « 12,50 »', false, 'champ « De » absent');
              else { await champ.click(); await champ.pressSequentially('12,50', { delay: 40 }); await pg.waitForTimeout(400);
                const v = await champ.inputValue();
                J.dit(vue, 'E3 · Filtre prix : « 12,50 » reste « 12,50 »', v === '12,50', `tapé « 12,50 » ⇒ le champ montre « ${v} »`); }
            }
          }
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
