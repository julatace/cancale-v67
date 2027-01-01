// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE HAUT DE PARAMÈTRES » (6 déc., Paramètres 3/4 — Julien : « que tout soit beaucoup plus clair, réorganise »)
//  Le vrai build, un vendeur inventé (rien n'écrit). À 390 tactile et à 1512, le premier écran de Paramètres :
//   H1 en tête, la carte du COMPTE : l'adresse de connexion se lit, un toucher ouvre « Mon compte » ;
//   H2 (9 déc., maquette v4 25 VALIDÉE : plus de rangée « Tout va bien ? » en tête) « Tout va bien ? » reste joignable en DEUX
//      touchers : Aide, puis sa première rangée, qui ouvre SON panneau ;
//   H3 (9 déc., maquette v4 25 : plus de rubriques ; DIX catégories depuis les 21 et 30 déc.) toutes les catégories dans l'ordre décidé —
//      plateformes, e-mails, automatisations, colis, stock, argent, notifications, apparence, sécurité et données, aide —, chacune UNE fois,
//      aucune rubrique (un titre ou une phrase posé entre les rangées ; les trois cadres nus du 26 déc. n'en sont pas une) ;
//   H4 dans « Mon compte › Connexion et sécurité », ce qui n'est pas encore proposé (Google, Discord, Apple) NE SE MONTRE PAS (12 déc.,
//      parametres-propres : la rangée « Bientôt » ne faisait rien) — la page est bien ouverte (e-mail, mot de passe), aucune rangée
//      « Bientôt », aucune rangée « Connexions » quand aucun fournisseur n'est ouvert (tous fermés dans ce jeu).
//  Les règles se jugent sur les data-* (jamais un libellé). VUES=tel-sombre,ordi   BANC_DIST=<dist d'avant> pour le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel-sombre,ordi').split(',');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'parametres-haut'); fs.mkdirSync(SORTIE, { recursive: true });
// (1er janv., v20) L'ordre décidé les 21 et 30 déc. (src/parametres/categoriesV4.js `ORDRE_V4`) : « Ventes et colis » est coupé en deux pages
// (`ventes`, `rangement`) et les e-mails ont la leur (Julien, 30 déc. : « bien ranger les e-mails ») ⇒ DIX catégories.
const ATTENDU = ['plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide'];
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
        // (26 déc., refonte) Au téléphone la liste est posée en trois cadres SANS titre : une rubrique est un cadre qui ÉCRIT autre chose que ses rangées.
        const titres = [...zone.querySelectorAll('[data-pm-section]')].filter(vis).map((s) => { const c = s.cloneNode(true); c.querySelectorAll('[data-categorie-ouvrir]').forEach((x) => x.remove()); return c.textContent.trim(); }).filter(Boolean)
          .concat([...zone.querySelectorAll('.pr-listes > :not([data-pm-section]), h2, h3, h4')].filter(vis).filter((h) => !h.closest('[data-categorie-ouvrir], .pr-carte, [data-pr-carte]')).map((h) => h.textContent.trim()).filter(Boolean));
        return { suite, titres };
      });
      const suite = r ? r.suite : [];
      const premier = suite[0] || {};
      J.dit(vue, 'H1 en tête, la carte du compte porte l’adresse de connexion', premier.cat === 'compte' && premier.adresse === 'banc@vrm.test', JSON.stringify(premier));

      // H3 : une liste, les dix catégories dans l'ordre, chacune une fois, aucune rubrique.
      const cats = suite.filter((x) => x.cat && x.cat !== 'compte').map((x) => x.cat);
      const rubriques = r ? r.titres : ['?'];
      J.dit(vue, 'H3 une liste : les dix catégories dans leur ordre, chacune une fois, aucune rubrique', JSON.stringify(cats) === JSON.stringify(ATTENDU) && rubriques.length === 0, JSON.stringify({ cats, rubriques }));
      // H1 (geste) : la carte ouvre « Mon compte ».
      const carte = pg.locator('[data-categories-reglages] [data-categorie-ouvrir="compte"]:visible').first();
      const okCarte = await toucher(carte) && await pg.evaluate((t) => t ? document.querySelector('[data-parametres]').getAttribute('data-categorie-ouverte') === 'compte' : !!document.querySelector('[data-categorie-ecran="compte"]'), tel);
      J.dit(vue, 'H1 un toucher sur la carte ouvre « Mon compte »', okCarte);
      // H4 : rien pour ce qui n'est pas proposé (les fournisseurs pas encore ouverts dans ce jeu : tous) — dans « Connexion et sécurité ».
      await toucher(pg.locator('[data-sous-ouvrir="connexion-securite"]:visible').first());
      const b = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0;
        const indispo = [...document.querySelectorAll('[data-connexion-indispo], [data-connexion-compte="bientot"]')].filter(vis);
        const page = ['email', 'motdepasse'].filter((id) => vis([...document.querySelectorAll(`[data-reglage-id="${id}"]`)].find(vis))).length;
        const google = [...document.querySelectorAll('[data-reglage-id="google"], [data-connexion-compte]')].filter(vis).length;
        return { page, indispo: indispo.length, google };
      });
      if (tel) await pg.locator('[data-connexion-indispo]').first().scrollIntoViewIfNeeded().catch(() => {});
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-compte.png`) }).catch(() => {});
      J.dit(vue, 'H4 Connexion et sécurité ouverte, et rien pour ce qui n’est pas proposé (ni « Bientôt », ni rangée Connexions)', b.page === 2 && b.indispo === 0 && b.google === 0, JSON.stringify(b));
      // H2 (geste) : « Tout va bien ? » ouvre son panneau.
      await racine();
      // Deux touchers : « Aide », puis sa PREMIÈRE rangée (« Tout va bien ? ») ⇒ son panneau.
      const t1 = await toucher(pg.locator('[data-categories-reglages] [data-categorie-ouvrir="aide"]:visible').first());
      const premiere = await pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); const l = [...document.querySelectorAll('[data-pm4-liste] .vrm-set-ligne, [data-pm4-liste] [data-sous-ouvrir]')].filter(vis)[0]; return l ? (l.getAttribute('data-sous-ouvrir') || l.getAttribute('data-reglage-id') || '') : ''; });
      const t2 = t1 && await toucher(pg.locator('[data-sous-ouvrir="toutvabien"]:visible').first());
      const okTvb = t2 && await pg.evaluate(() => document.querySelector('[data-parametres]').getAttribute('data-sous-ecran-ouvert') === 'toutvabien');
      J.dit(vue, 'H2 « Tout va bien ? » est la première rangée d’Aide et s’ouvre en deux touchers', okTvb && premiere === 'toutvabien', JSON.stringify({ t1, premiere, okTvb }));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 200)); }
  await nav.close(); srv.close();
  process.exit(J.fin());
})();
