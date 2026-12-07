// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE HAUT DE PARAMÈTRES » (6 déc., Paramètres 3/4 — Julien : « que tout soit beaucoup plus clair, réorganise »)
//  Le vrai build, un vendeur inventé (rien n'écrit). À 390 tactile et à 1512, le premier écran de Paramètres :
//   H1 en tête, la carte du COMPTE : l'adresse de connexion se lit, un toucher ouvre « Mon compte » ;
//   H2 juste après, « Tout va bien ? » (rien à signaler dans ce jeu) : un toucher ouvre SON panneau ;
//   H3 les catégories sous trois rubriques, dans l'ordre — Au quotidien (plateformes, extension, ventes, argent,
//      notifications) · Affichage (apparence) · Plus rarement (sécurité et données, aide) —, chacune UNE fois ;
//   H4 dans « Mon compte », ce qui n'est pas encore proposé (Google, Discord, Apple) tient en UNE rangée « Bientôt ».
//  Les règles se jugent sur les data-* (jamais un libellé). VUES=tel-sombre,ordi   BANC_DIST=<dist d'avant> pour le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel-sombre,ordi').split(',');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'parametres-haut'); fs.mkdirSync(SORTIE, { recursive: true });
const ATTENDU = [['quotidien', ['plateformes', 'extension', 'ventes', 'argent', 'notifications']], ['affichage', ['apparence']], ['rarement', ['securite-donnees', 'aide']]];
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('parametres-haut');
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); if (!b) return false; if (tel) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(800); return true; };
      const racine = async () => { await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); };
      await racine();
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-racine.png`) }).catch(() => {});
      // Le premier écran, dans l'ordre du document : les rangées de catégorie, la rangée « Tout va bien ? », les rubriques.
      const r = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
        const zone = document.querySelector('[data-categories-reglages]'); if (!zone) return null;
        const suite = [...zone.querySelectorAll('[data-categorie-ouvrir], [data-pm-toutvabien], [data-pm-section]')].filter(vis).map((e) => e.hasAttribute('data-pm-section') ? { sec: e.getAttribute('data-pm-section') } : e.hasAttribute('data-pm-toutvabien') ? { tvb: true } : { cat: e.getAttribute('data-categorie-ouvrir'), adresse: ((e.querySelector('[data-moi-adresse]') || {}).textContent || '').trim() });
        return { suite };
      });
      const suite = r ? r.suite : [];
      const premier = suite[0] || {};
      J.dit(vue, 'H1 en tête, la carte du compte porte l’adresse de connexion', premier.cat === 'compte' && premier.adresse === 'banc@vrm.test', JSON.stringify(premier));
      J.dit(vue, 'H2 juste après, « Tout va bien ? »', !!(suite[1] && suite[1].tvb), JSON.stringify(suite.slice(0, 3)));
      // H3 : les rubriques et ce qu'elles rangent.
      const vu = []; let cour = null;
      for (const x of suite) { if (x.sec) { cour = [x.sec, []]; vu.push(cour); } else if (x.cat && x.cat !== 'compte' && cour) cour[1].push(x.cat); }
      const horsRubrique = suite.filter((x) => x.cat && x.cat !== 'compte').length - vu.reduce((n, [, cs]) => n + cs.length, 0);
      J.dit(vue, 'H3 trois rubriques dans l’ordre, chaque catégorie une fois', JSON.stringify(vu) === JSON.stringify(ATTENDU) && horsRubrique === 0, JSON.stringify({ vu, horsRubrique }));
      // H1 (geste) : la carte ouvre « Mon compte ».
      const carte = pg.locator('[data-categories-reglages] [data-categorie-ouvrir="compte"]:visible').first();
      const okCarte = await toucher(carte) && await pg.evaluate((t) => t ? document.querySelector('[data-parametres]').getAttribute('data-categorie-ouverte') === 'compte' : !!document.querySelector('[data-categorie-ecran="compte"]'), tel);
      J.dit(vue, 'H1 un toucher sur la carte ouvre « Mon compte »', okCarte);
      // H4 : « Bientôt » une fois (les fournisseurs pas encore ouverts dans ce jeu : tous).
      const b = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0;
        const indispo = [...document.querySelectorAll('[data-connexion-indispo]')].filter(vis);
        const rangees = new Set(indispo.map((e) => e.closest('[data-connexion-compte]')).filter(Boolean));
        return { fournisseurs: indispo.map((e) => e.getAttribute('data-connexion-indispo')), rangees: rangees.size };
      });
      if (tel) await pg.locator('[data-connexion-indispo]').first().scrollIntoViewIfNeeded().catch(() => {});
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-compte.png`) }).catch(() => {});
      J.dit(vue, `H4 « Bientôt » en UNE rangée (${b.fournisseurs.join(', ')})`, b.fournisseurs.length >= 2 && b.rangees === 1, JSON.stringify(b));
      // H2 (geste) : « Tout va bien ? » ouvre son panneau.
      await racine();
      const okTvb = await toucher(pg.locator('[data-pm-toutvabien]:visible').first()) && await pg.evaluate(() => document.querySelector('[data-parametres]').getAttribute('data-sous-ecran-ouvert') === 'toutvabien');
      J.dit(vue, 'H2 un toucher sur « Tout va bien ? » ouvre son panneau', okTvb);
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 200)); }
  await nav.close(); srv.close();
  process.exit(J.fin());
})();
