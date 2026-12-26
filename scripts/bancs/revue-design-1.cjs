process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DESIGN 1 (24 déc.) — LES CAPTURES d'Aujourd'hui, Annonces et Ventes, à REGARDER (pas un juge : il rapporte).
//  Julien : « regarde toute l'application, les défauts de cohérence, les bugs visuels… c'est une application que les gens
//  payeront ». Réglage « comme Julien » (_comme-julien.cjs : SA barre du bas, trois comptes, photos de baskets dessinées),
//  données INVENTÉES seulement, vrai `dist/`, 390 tactile et 1512, clair ET sombre.
//
//  États : `plein` (base de démonstration v4), `vide` (aucun compte, aucune ligne), `chargement` (base tenue 60 s,
//  BANC_LENT), `erreur` (base en 503, BANC_PANNE). `fiche` : la première rangée de la liste touchée (fiche d'annonce,
//  détail d'une vente), puis la capture de la feuille.
//
//  Variables : `SHOTS=<dossier>` (obligatoire), `ECRANS=journee,annonces,ventes`, `ETATS=plein,vide,chargement,erreur`,
//  `LARGEURS=390,1512`, `THEMES=clair,sombre`, `PLEINE=1` (aussi la page entière), `FICHE=1` (la feuille d'une rangée),
//  `ATTENTE=ms` (après le premier rendu, 4000 par défaut), `BANC_DIST=…` (avant/après).
//  Une capture déjà écrite n'est pas refaite (reprise après une coupure), sauf `REFAIRE=1`.
//  Commande : SHOTS=/tmp/revue1 FICHE=1 node scripts/bancs/revue-design-1.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const OUT = process.env.SHOTS;
if (!OUT) { console.log('SHOTS=<dossier> manque'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const ECRANS = liste('ECRANS', 'journee,annonces,ventes');  // (24 déc.) « paires » n'ouvre aucun écran (resté sur Aujourd'hui) : l'onglet est « annonces »
const ETATS = liste('ETATS', 'plein,vide,chargement,erreur');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ATTENTE = Number(process.env.ATTENTE || 4000);
const LANCER = { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] };

// Aucun compte, aucune ligne : les réglages d'affichage de Julien seulement (sa barre du bas, l'accueil déjà vu).
function baseVide() {
  const b = J.base(); const m = b.main[0].data; const garder = {};
  for (const k of ['vrm_onglets_barre', 'vrm_bienvenue_vue', 'vrm_visite_vue', 'vrm_configuration', 'vrm_parcours', 'vrm_bilan_minute', 'vrm_je_vends']) if (m[k] !== undefined) garder[k] = m[k];
  b.rows = []; b.accounts = []; b.main = [{ id: 'main', data: garder }];
  return b;
}
// La première rangée visible de la liste (tableau de l'ordinateur, liste du téléphone).
const RANGEE = '[data-eg-article], [data-vn-num], .n-ar-corps';

let rapport = 0;
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch(LANCER);
  try {
    for (const etat of ETATS) for (const th of THEMES) for (const W of LARGEURS) for (const ecran of ECRANS) {
      const nom = `${ecran}-${etat}-${W}-${th}`;
      if (fs.existsSync(path.join(OUT, nom + '.png')) && !process.env.REFAIRE) continue;
      delete process.env.BANC_LENT; delete process.env.BANC_PANNE;
      if (etat === 'chargement') process.env.BANC_LENT = '60000';
      if (etat === 'erreur') process.env.BANC_PANNE = '1';
      const ctxTel = W < 600 ? { deviceScaleFactor: 1, userAgent: ((pw.devices || {})['iPhone 13'] || {}).userAgent } : null;
      const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', dsf: 1, b: etat === 'vide' ? baseVide() : J.base(), url: `/?tab=${ecran}`, api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: ctxTel });
      if (etat === 'chargement') await o.pg.waitForTimeout(3000);
      else { await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE); }
      await o.pg.screenshot({ path: path.join(OUT, nom + '.png') }).catch(() => {});
      if (process.env.PLEINE) await o.pg.screenshot({ path: path.join(OUT, nom + '-pleine.png'), fullPage: true }).catch(() => {});
      if (process.env.FICHE && etat === 'plein' && ecran !== 'journee') {
        const r = o.pg.locator(RANGEE).first();
        if (await r.count()) {
          await (o.tel ? r.tap({ timeout: 8000 }) : r.click({ timeout: 8000 })).catch(() => {});
          await o.pg.waitForTimeout(2000);
          await o.pg.screenshot({ path: path.join(OUT, nom + '-fiche.png') }).catch(() => {});
        } else console.log(`· ${nom} : aucune rangée à ouvrir`);
      }
      // Ce qui se mesure sans juger : erreurs de page, débordement horizontal, cibles de moins de 44 px affichés.
      const m = await o.pg.evaluate((tel) => {
        const deborde = document.documentElement.scrollWidth > window.innerWidth + 1;
        const petites = [...document.querySelectorAll('.vrm-main button, .vrm-main [role="button"], .vrm-main a[href]')].filter((e) => {
          const r = e.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight && (r.height < 44 || r.width < 44) && getComputedStyle(e).visibility !== 'hidden';
        }).slice(0, 6).map((e) => `${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
        return { deborde, petites: tel ? petites : [] };
      }, o.tel).catch(() => ({ deborde: null, petites: [] }));
      if (o.erreurs.length) { rapport++; console.log(`· ${nom} : erreurs de page ${o.erreurs.slice(0, 2).join(' | ')}`); }
      if (m.deborde) { rapport++; console.log(`· ${nom} : la page déborde à droite`); }
      if (m.petites.length) { rapport++; console.log(`· ${nom} : cibles < 44 px (bord de la zone de toucher, à vérifier sur la capture) : ${m.petites.join(' ; ')}`); }
      console.log(`✓ ${nom}`);
      await o.ctx.close().catch(() => {});
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(`\nrevue-design-1 : captures dans ${OUT} (${rapport} relevé(s) à regarder)`);
  process.exit(0);
})();
