// ════════════════════════════════════════════════════════════════════════════
//  BANC « FEUILLES DIFFÉRÉES » (10 déc. 2026, lot chargement-rapide)
//
//  Au repos, après l'ouverture, l'app précharge les morceaux des onglets (`prechargerOnglets`). Avant : chaque morceau posait sa
//  feuille de style ACTIVE dans la page (stats, RetraitsPoints, FilsTous, RetoursLitiges…, 0 règle utile au premier écran), et
//  chaque feuille recalculait le style de tout l'écran déjà peint. Maintenant (src/chargementSur.js `sansAppliquerStyle`) : la
//  feuille est téléchargée mais posée sous `media="not all"`, et elle s'applique dès qu'un morceau se rend pour la 1re fois,
//  au premier geste ou à un changement d'écran.
//    F1 · ouverture d'Aujourd'hui, sans geste, après le préchargement au repos : les feuilles des morceaux préchargés sont là
//         (téléchargées) et AUCUNE n'est active ;
//    F2 · on ouvre Messages puis Achats : plus aucune feuille différée, toutes actives ; la liste de Messages porte son style
//         (Vite ne repose jamais une feuille déjà posée : sans l'activation, ces écrans resteraient sans leur style) ;
//    (la copie d’écran ne retient pas une feuille différée : src/copieEcran.js `feuillesDocument`.)
//  MUTATION=activation : la page empêche l'activation (removeAttribute('media') sans effet sur un <link>) ⇒ F2 ROUGE attendu.
//    node scripts/bancs/feuilles-differees.cjs   (BANC_DIST=<dist> · VUE=tel-sombre)
//  Base INVENTÉE (_base-volume), rien ne sort. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const VUE = process.env.VUE || 'tel-sombre';
(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  const J = B.journal('feuilles-differees');
  const base = B.fabriquer({ volumeReel: true, qr: true, ventes: 120, achats: 80, annonces: 80 });
  const { pg, ctx } = await B.ouvrir(nav, VUE, base, { erreursIgnorees: /./ });
  if (process.env.MUTATION === 'activation') await pg.addInitScript(() => { const r0 = Element.prototype.removeAttribute; Element.prototype.removeAttribute = function (n) { if (this.tagName === 'LINK' && n === 'media') return; return r0.call(this, n); }; });
  await pg.goto(`${ICI}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  // le préchargement au repos part 1,5 s après l'écran prêt, morceau après morceau : on attend qu'il soit allé au bout (FilsTous est le dernier)
  const feuilles = () => pg.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => ({ href: (l.getAttribute('href') || '').replace(/^.*\/assets\//, ''), media: l.getAttribute('media') || '', differee: l.hasAttribute('data-vrm-differee'), regles: (() => { try { return l.sheet ? l.sheet.cssRules.length : -1; } catch (_) { return -2; } })() })));
  // (11 déc., budget-stable) sans aucun geste, il ne part qu'une minute après l'écran prêt : deux minutes et demie au plus.
  let l = [];
  for (let k = 0; k < 150; k++) { await pg.waitForTimeout(1000); l = await feuilles(); if (l.some((f) => /^FilsTous-/.test(f.href))) break; }
  await pg.waitForTimeout(1500); l = await feuilles();
  const morceaux = l.filter((f) => /^(FilsTous|RetraitsPoints|RetoursLitiges|AchatsTableau|AnnoncesEgalite)-/.test(f.href));
  J.dit(VUE, 'F1 · les feuilles des morceaux préchargés au repos sont téléchargées', morceaux.length >= 2 && morceaux.every((f) => f.regles > 0), morceaux.map((f) => `${f.href} (${f.regles} règles)`).join(', ') || 'aucune');
  const actives = morceaux.filter((f) => f.media !== 'not all');
  J.dit(VUE, 'F1 · …et aucune n\'est appliquée sans geste', morceaux.length && !actives.length, actives.length ? 'actives : ' + actives.map((f) => f.href).join(', ') : `${morceaux.length} différées`);
  await B.aller(pg, 'messages', 3500);
  await B.aller(pg, 'achats', 3500);
  l = await feuilles();
  const reste = l.filter((f) => f.media === 'not all' || f.differee);
  J.dit(VUE, 'F2 · après Messages puis Achats, plus aucune feuille différée', !reste.length, reste.map((f) => f.href).join(', ') || `${l.length} feuilles actives`);
  await ctx.close(); await nav.close(); srv.close();
  process.exit(J.fin() ? 1 : 0);
})();
