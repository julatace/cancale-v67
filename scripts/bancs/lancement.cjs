// ═══════════════════════════════════════════════════════════
//  BANC « LANCEMENT » (30 déc. — Julien : « tous les paramètres doivent être parfaits, bien rangés », « tuto pour email,
//  bien ranger les emails », « l'accompagnement pour un Vinted Pro »). Le vrai build, un vendeur inventé (rien n'écrit).
//  À 390 tactile et à 1512, clair et sombre :
//   P1 Paramètres : E-mails est une catégorie (juste après Comptes et sites), « Prix et offres » n'en est plus une ;
//   P2 E-mails ouverte : la boîte et l'adresse VRM y sont ; chaque rangée ≥ 44 px ; au plus un bouton plein ;
//   P3 Argent et factures ouverte : « Mes factures » et « Vinted Pro » ;
//   P4 « Vinted Pro » ouvre SA feuille, quatre étapes dans l'ordre (pays, statut, compte, factures), aucune cochée sans preuve
//      sur ce vendeur neuf (statut jamais choisi) ; chaque étape ≥ 44 px ;
//   P5 « Mes factures » quitte Paramètres pour Argent → Factures ;
//   P6 E-mails (l'écran) au téléphone : « Tout », « Non lus », « Colis », « À traiter » visibles, les mêmes mots qu'à l'ordinateur.
//  Captures : CAPTURE_DIR (défaut : dossier temporaire), lancement-<écran>-<vue>.png — à REGARDER.
//  VUES=tel,tel-sombre,ordi,ordi-sombre   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');
const CAPT = process.env.CAPTURE_DIR || path.join(os.tmpdir(), 'vrm-bancs', 'lancement'); fs.mkdirSync(CAPT, { recursive: true });
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('lancement');
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const shot = (n) => pg.screenshot({ path: path.join(CAPT, `lancement-${n}-${vue}.png`) }).catch(() => {});
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); if (!b) return false; if (tel) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await loc.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900); return true; };
      const racine = async () => { await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {}); };
      const mesure = () => pg.evaluate(() => {
        const vis = (e) => e.getClientRects().length && !e.closest('[hidden]');
        const rs = [...document.querySelectorAll('[data-parametres] [data-reglage-id]')].filter(vis);
        return { ids: rs.map((e) => e.getAttribute('data-reglage-id')), petites: rs.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.getAttribute('data-reglage-id')),
          pleins: [...document.querySelectorAll('[data-parametres] .sb-btn-plein, [data-parametres] [data-n-variante="plein"]')].filter(vis).length };
      });
      await racine();
      await shot('parametres');
      const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]);
      J.dit(vue, 'P1 E-mails est une catégorie, juste après Comptes et sites ; « Prix et offres » n’en est plus une', cats.includes('emails') && cats.indexOf('emails') === cats.indexOf('plateformes') + 1 && !cats.includes('prix'), cats.join(','));
      // P2
      const okE = await toucher(pg.locator('[data-categorie-ouvrir="emails"]:visible').first());
      const mE = okE ? await mesure() : { ids: [], petites: [], pleins: 0 };
      await shot('emails');
      J.dit(vue, 'P2 E-mails : la boîte et l’adresse VRM, rangées ≥ 44 px, au plus un plein', okE && mE.ids.includes('adresses') && mE.ids.includes('adresse-vrm') && !mE.petites.length && mE.pleins <= 1, JSON.stringify(mE));
      // P3
      await racine();
      const okA = await toucher(pg.locator('[data-categorie-ouvrir="argent"]:visible').first());
      const mA = okA ? await mesure() : { ids: [] };
      await shot('argent');
      J.dit(vue, 'P3 Argent et factures : « Mes factures » et « Vinted Pro »', okA && mA.ids.includes('factures-v4') && mA.ids.includes('vinted-pro-v4') && !mA.petites.length, JSON.stringify(mA));
      // P4
      const okP = await toucher(pg.locator('[data-reglage-id="vinted-pro-v4"]:visible').first());
      await pg.waitForTimeout(700);
      const fp = await pg.evaluate(() => { const f = document.querySelector('[data-parcours-vinted-pro]'); if (!f) return null; return { faites: f.getAttribute('data-pro-faites'), etapes: [...f.querySelectorAll('[data-pro-etape]')].map((e) => ({ id: e.getAttribute('data-pro-etape'), etat: e.getAttribute('data-pro-etat'), h: Math.round(e.getBoundingClientRect().height) })) }; });
      await shot('vintedpro');
      J.dit(vue, 'P4 « Vinted Pro » : quatre étapes dans l’ordre, aucune cochée sans preuve, ≥ 44 px', okP && !!fp && fp.etapes.map((e) => e.id).join() === 'pays,statut,compte,factures'
        && fp.etapes.find((e) => e.id === 'statut').etat === 'afaire' && fp.etapes.every((e) => e.etat !== 'fait' || e.id === 'pays') && fp.etapes.every((e) => e.h >= 44), JSON.stringify(fp));
      // P5
      await racine();
      await toucher(pg.locator('[data-categorie-ouvrir="argent"]:visible').first());
      await toucher(pg.locator('[data-reglage-id="factures-v4"]:visible').first());
      await pg.waitForTimeout(1500);
      const ec = await B.ecranMonte(pg);
      J.dit(vue, 'P5 « Mes factures » ouvre Argent → Factures', !(await pg.locator('[data-parametres]:visible').count()) && /compta|invoices|factures|argent/.test(ec || pg.url()), ec || pg.url());
      await shot('factures');
      // P6
      if (tel) {
        await B.demarrer(pg, ICI, 'emails');
        await pg.waitForTimeout(1500);
        const pills = await pg.evaluate(() => [...document.querySelectorAll('[data-mail-filtre-nature]')].filter((e) => e.getClientRects().length).map((e) => ({ k: e.getAttribute('data-mail-filtre-nature'), t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height) })));
        await shot('boite');
        const k = pills.map((p) => p.k).join();
        J.dit(vue, 'P6 E-mails au téléphone : Tout, Non lus, Colis, À traiter (les mots de l’ordinateur)', k === 'tout,nonlus,colis,atraiter' && /À traiter/.test(pills[3] ? pills[3].t : ''), JSON.stringify(pills));
      }
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 200)); }
  await nav.close(); srv.close();
  process.exit(J.fin());
})();
