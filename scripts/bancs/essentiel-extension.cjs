process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  9,99 € VINTED = L'EXTENSION SEULE — l'app RENDUE (24 déc. 2026 ; règle : api/_lib/plan-regle.js `porteeApp`)
//  Julien : « si jamais il clique sur le moindre onglet autre que son profil, ça lui met : passer à l'offre à 19,99 € » ;
//  « juste en petit pop-up, petit pop-up Dynamic Island ». Réglage « comme Julien » (données inventées), vrai `dist/`.
//  Le faux serveur de `mode=abonnement` rend la VRAIE règle (`droitsDuPlan('extension', 'vinted')`).
//    E1 l'accueil : la carte « Ton VRM est dans l'extension » À LA PLACE de l'écran (aucun écran de données monté) ;
//    E2 Ventes, Achats, Annonces demandés : l'onglet NE s'ouvre PAS (la carte reste, l'adresse ne change pas d'écran) et UNE île ;
//    E3 son toucher ouvre Réglages → Abonnement ;
//    E4 Réglages ouvert : Mon compte, Apparence (langue), Notifications seuls ;
//    E5 19,99 € : Ventes s'ouvre, aucune île.
//  `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'clair,sombre').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const R = await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js'));
  const reponse = (plan, site) => ({ ok: true, proprietaire: false, acces: true, actif: true, statut: 'active', plan, plateformeSolo: site ? { id: site } : null, droits: R.droitsDuPlan(plan, site) });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const aller = (pg, q) => pg.evaluate((d) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: d })), q);
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const suf = `${W}-${theme}`;
      const b = J.base(); b.abonnement = reponse(process.env.BANC_MUTATION === 'offre' ? 'pro' : 'extension', 'vinted');   // BANC_MUTATION=offre : toute l'app ouverte ⇒ E1, E2, E4, E4b doivent rougir
      const o = await P.ouvrir(nav, { W, sombre, dsf: 2, b, url: '/?tab=journee', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      const pg = o.pg;
      try {
        const carte = await pg.waitForSelector('[data-offre-app-ferme]', { timeout: 30000 }).then(() => true).catch(() => false);
        await attendre(800);
        const e1 = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-offre-app-ferme="journee"]'), avantages: document.querySelectorAll('[data-offre-app-avantages] li').length, boutons: document.querySelectorAll('.vrm-offre-ext-btn').length, lien: !!document.querySelector('[data-offre-app-extension]'), ecranVentes: !!document.querySelector('[data-ecran="ventes"],[data-ventes-ecran]') }));
        dit(carte && e1.carte && e1.avantages === 3 && e1.boutons === 1 && e1.lien, `E1 ${suf} l'accueil = la carte (3 avantages, 1 bouton plein, le lien « Ouvrir l'extension »)`, JSON.stringify(e1));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `carte-${suf}.png`) });
        for (const t of ['ventes', 'achats', 'annonces']) await aller(pg, `?tab=${t}`);
        const ile = await pg.waitForSelector('[data-ile-offre-app]', { timeout: 8000 }).then(() => true).catch(() => false);
        await attendre(700);
        const e2 = await pg.evaluate(() => ({ iles: document.querySelectorAll('[data-ile-offre-app]').length, carte: !!document.querySelector('[data-offre-app-ferme="journee"]'), texte: (document.querySelector('[data-ile-offre-app]') || {}).innerText || '' }));
        dit(ile && e2.iles === 1 && e2.carte && /19,99/.test(e2.texte), `E2 ${suf} trois onglets demandés : aucun ne s'ouvre, UNE île « Passer à 19,99 € »`, JSON.stringify(e2));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `ile-${suf}.png`) });
        await pg.click('[data-ile-offre-app]').catch(() => {});
        const e3 = await pg.waitForSelector('[data-reglage-abonnement],[data-abonnement]', { timeout: 15000 }).then(() => true).catch(() => false);
        dit(e3, `E3 ${suf} le toucher de l'île ouvre Réglages → Abonnement`);
        // (1er janv. 2027) La page rechargée : au téléphone, le panneau Abonnement ouvert par E3 couvrait la liste, et E4 jugeait une liste VIDE.
        await pg.goto(new URL('/?tab=settings', pg.url()).href, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-v2-pm-section],[data-pm-cat],[data-v2-pm-cat]', { timeout: 20000 }).catch(() => {});
        await attendre(1500);
        const e4 = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-pm-section],[data-pm-cat],[data-v2-pm-cat]')].map((x) => x.getAttribute('data-v2-pm-section') || x.getAttribute('data-pm-cat') || x.getAttribute('data-v2-pm-cat')));
        // (26 déc., refonte) À l'ordinateur, « Vue générale » ouvre la page d'accueil de Paramètres : ce n'est pas une catégorie, et ce qu'elle
        // montre est jugé comme le reste (E4b) — jamais la carte ni l'état d'un réglage hors de l'offre.
        dit(e4.length > 0 && !e4.some((c) => c && !['accueil', 'compte', 'moi', 'apparence', 'notifications'].includes(c)), `E4 ${suf} Réglages : Mon compte, Apparence, Notifications seuls`, JSON.stringify(e4));
        if (e4.includes('accueil')) {
          await pg.click('[data-pr-accueil-ouvrir]').catch(() => {});
          await pg.waitForSelector('[data-pr-accueil]', { timeout: 8000 }).catch(() => {});
          const v = await pg.evaluate(() => { const r = document.querySelector('[data-pr-accueil]'); const l = (a) => (r ? [...r.querySelectorAll('[' + a + ']')].map((x) => x.getAttribute(a)) : []); return { la: !!r, cartes: l('data-pr-carte'), etats: l('data-pr-etat') }; });
          dit(v.la && v.cartes.length > 0 && v.cartes.every((c) => ['compte', 'apparence', 'notifications'].includes(c)) && v.etats.every((c) => c === 'offre'), `E4b ${suf} « Vue générale » : les mêmes catégories et son offre, rien d'autre`, JSON.stringify(v));
        }
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `reglages-${suf}.png`) });
      } catch (e) { dit(false, `${suf} sans exception`, e && e.message); }
      if (o.erreurs && o.erreurs.length) dit(false, `${suf} aucune erreur de page`, o.erreurs.join(' | '));
      await pg.context().close().catch(() => {});
    }
    // E5 — 19,99 € : rien ne change.
    const b = J.base(); b.abonnement = reponse('pro', 'vinted');
    const o = await P.ouvrir(nav, { W: 1512, sombre: true, dsf: 1, b, url: '/?tab=journee', api: B.apiVolume, ls: J.ls(), vignette: J.vignette });
    await attendre(4000);
    await aller(o.pg, '?tab=ventes');
    await attendre(2500);
    const e5 = await o.pg.evaluate(() => ({ carte: !!document.querySelector('[data-offre-app-ferme]'), iles: document.querySelectorAll('[data-ile-offre-app]').length }));
    dit(!e5.carte && e5.iles === 0, 'E5 19,99 € : Ventes s’ouvre, ni carte ni île', JSON.stringify(e5));
    await o.pg.context().close().catch(() => {});
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ essentiel-extension : ${ko} en échec, ${ok} vert(s).` : `\n✅ essentiel-extension : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
